import { DOI_PATTERN } from '@cekkutip/shared'
import type { MatchedRecord } from '@cekkutip/shared'
import { parseAuthorName } from '../lib/author-name.js'
import { RetrievalCache, hashKey } from '../lib/cache.js'
import { HttpClient, ServiceUnavailableError } from '../lib/http.js'
import { leadingWords } from '../lib/lead-words.js'
import { createPause } from '../lib/pause.js'
import { Scheduler } from '../lib/scheduler.js'
import { asText, firstString } from '../lib/text.js'

// The trailing slash is required: without it CORE answers 301.
const BASE = 'https://api.core.ac.uk/v3/search/works/'

/**
 * CORE (core.ac.uk) collects the contents of open access repositories, among them university
 * repositories, so it holds theses that Crossref, OpenAlex and Garuda do not. It is asked only for a
 * reference that is a thesis, and only when CORE_ENABLED says yes (DECISIONS 148). The client asks for one
 * exact phrase in the title field and nothing else, and reads the answer as strictly as the DOAJ and
 * Garuda clients: an answer that does not have the expected shape is a failure (`bad_response`), never
 * "no results".
 *
 * What CORE does, as read on 29 Nov 2026 from its documentation (https://api.core.ac.uk/docs/v3) and from
 * answers, all fetched with an honest `CekKutip` client:
 * - `GET /v3/search/works/?q=<query>&limit=5`. The query is Lucene syntax, the documentation shows
 *   `title:"..."`. The answer is `{ totalHits, limit, offset, results: [...] }`, and each result has
 *   `title`, `authors[].name`, `yearPublished`, `publishedDate`, `doi`, `id`, `documentType`, `dataProviders`.
 * - The API key goes in the header `Authorization: Bearer [API_KEY]`. The documentation calls this the
 *   preferred form and says the key may also be sent as the query parameter `api_key=`. This client never
 *   does that: a URL can end up in a log, and the key must not.
 * - CORE is nearly useless without a key. Its documentation says a request costs "tokens" (a simple query
 *   1, a more complex one 3 to 5) and each client gets a number of tokens per day and a maximum per
 *   minute: without a key 100 and 10, a registered personal key 1,000 and 25, a registered academic key
 *   not at a supporting institution 5,000 and 10. A title search cost about 3 tokens when measured on
 *   29 Nov 2026 (`x-ratelimit-remaining` went from 10 to 7), so without a key that is about 30 searches
 *   a day and 3 a minute. Over the allowance CORE answers 429 (an HTML page with the headers
 *   `x-ratelimit-limit`, `x-ratelimit-remaining` and `x-ratelimit-retry-after`, a date ten minutes ahead,
 *   not the `Retry-After` header that the HTTP client reads) and locks the client out for about ten
 *   minutes; on the recording day it went on refusing for up to 20 minutes after the last request.
 *   The defaults come from that, and an explicit `scheduler` or `pauseMs` option wins over them:
 *   - one request at a time, one every 6 seconds with a key (10 a minute) and one every 20 seconds
 *     without (3 a minute, the 10 tokens a minute at about 3 tokens each). Six seconds is still above
 *     the per-minute allowance of a personal key (about 8 searches) and of an academic key (about 3), so
 *     a burst can get a 429; the pause below covers that.
 *   - after any failure CORE is not asked again for ten minutes, which is what
 *     `x-ratelimit-retry-after` says. A pause of a minute would send a probe (which the HTTP client
 *     retries twice) into the lock-out every minute, and on the recording day each refused request
 *     moved the retry date ahead.
 *   A 429 is a `check_failed`, never a verdict.
 * - The search is loose: the phrase query for one thesis title reported 1,084,338 hits (the thesis was
 *   the first of five, and the same thesis came twice, under two ids), and the query for an invented
 *   title reported 3,314,362 hits and returned five works about other things. An empty answer is
 *   therefore rare, and the shorter second search below is rarely made. The only thing that decides
 *   whether a result is the cited work is the title match and the thresholds that `decide()` already has.
 * - `documentType` is not used. It cannot be trusted: the thesis above is typed `review` (other works
 *   are `research article`, or null).
 *
 * Acknowledging CORE (https://core.ac.uk/terms section 3 says CORE data may be used for free by an
 * individual in a personal capacity, or by a public research organisation for research producing a
 * paper or public report, "AND You will acknowledge the use of CORE as described", and the link goes to
 * https://core.ac.uk/acknowledge). The page "How to acknowledge the use of CORE" says, verbatim:
 *
 *   "If you use CORE in your work, you should acknowledge it as follows:
 *   1. In research papers: provide an explicit citation to one or more of our relevant research outputs.
 *      Please, do not just provide a URL to CORE in a footnote.
 *   2. A website using/powered by CORE: we expect an attribution at the project's main page by using
 *      CORE's logo or the powered by CORE.
 *   3. Where CORE feeds individual resources, e.g. research articles, into a third party system: provide
 *      a provenance link back to the relevant CORE entity. We also encourage the use of the CORE's logo
 *      or the powered by CORE.
 *   You authorise us to use the logo of your project on our website and mentioning our support to you.
 *   We reserve the right to withdraw our approval for use of CORE at any time by giving you a 30-day
 *   notice."
 *
 * "CORE's logo" is /resources/core-logo.png on core.ac.uk, "powered by CORE" is
 * /resources/powered-by-core-orange.png, and "research outputs" is https://core.ac.uk/about/research-outputs.
 * The page gives no fixed sentence to print. So the About page names CORE in plain words and, being a
 * website that uses CORE, says so on a main page; each CORE record's `url` below is the provenance link
 * back to its CORE entity (item 3). Whether the free licence covers this product is for the product owner
 * to confirm with CORE; that is why CORE is off by default.
 */
export interface CoreClient {
  /** Search by title. Up to 5 hits. Throws ServiceUnavailableError when CORE cannot give a usable answer. */
  searchTitle(title: string): Promise<MatchedRecord[]>
}

export interface CoreOptions {
  http: HttpClient
  /** Optional key. It goes only in the `Authorization` header: never in a URL, an error, or a log. */
  apiKey?: string
  cache?: RetrievalCache
  /** Default: one request at a time, one every 6 seconds with a key and one every 20 seconds without. */
  scheduler?: Scheduler
  now?: () => number
  /** After a failure CORE is not asked again for this long. Default ten minutes (see the top comment). */
  pauseMs?: number
}

const bad = () => new ServiceUnavailableError('core', 'bad_response')

type Json = Record<string, unknown>
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

/** How many words the second, shorter search uses. */
const SHORT_QUERY_WORDS = 6
/** A title longer than this is cut before it goes into a URL. */
const MAX_QUERY_CHARS = 300
const LIMIT = 5
/** The gap between two requests when the key is given, and when it is not (see the top comment). */
const GAP_WITH_KEY_MS = 6_000
const GAP_WITHOUT_KEY_MS = 20_000
/** How long CORE is left alone after a failure: the ten minutes CORE says to wait. */
const PAUSE_MS = 600_000

/** The title as it goes into the phrase: no quote or backslash (they would end it), spaces tidied, cut. */
function phraseText(title: string): string {
  return title.replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY_CHARS).trim()
}

/**
 * The query for an exact phrase in the title field. Quotes and backslashes are taken out so the title
 * cannot end the phrase and add terms of its own. Inside the phrase, `:`, `(` and words such as AND are
 * plain text.
 */
export function corePhraseQuery(title: string): string {
  return `title:"${phraseText(title)}"`
}

/** The DOI of the record, or null when CORE gives none that looks like one. */
function readDoi(item: Json): string | null {
  const value = asText(item.doi)?.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '') ?? null
  return value !== null && DOI_PATTERN.test(value) ? value : null
}

/** The year the work was published: `yearPublished`, else the first four digits of `publishedDate`. */
function readYear(item: Json): number | null {
  const year = asText(item.yearPublished)
  if (year !== null && /^\d{4}$/.test(year)) return Number(year)
  // A date is text such as "2024-05-20T00:00:00"; a number there is not read as one.
  const date = typeof item.publishedDate === 'string' ? item.publishedDate.trim() : ''
  const lead = /^\d{4}/.exec(date)
  return lead === null ? null : Number(lead[0])
}

/**
 * The page of the work on CORE, which is also the provenance link CORE asks for. Only a plain number is
 * built into an address; anything else gives no link.
 */
function readUrl(item: Json): string | null {
  const id = asText(item.id)
  return id !== null && /^\d+$/.test(id) ? `https://core.ac.uk/works/${id}` : null
}

/**
 * One CORE work as a matched record. Null when it is not an object or has no title: without a title
 * there is nothing to match. A work from a repository has no journal, so there is no venue (the
 * repository's name is not a venue), and no volume, issue or pages.
 */
export function mapCoreWork(item: unknown): MatchedRecord | null {
  if (!isObject(item)) return null
  const title = firstString(item.title)
  if (title === null) return null

  const authors = (Array.isArray(item.authors) ? item.authors : [])
    .map((a) => (isObject(a) && typeof a.name === 'string' ? parseAuthorName(a.name) : null))
    .filter((a): a is { family: string; full: string } => a !== null)

  return {
    source: 'core',
    doi: readDoi(item),
    url: readUrl(item),
    title,
    authors: authors.map((a) => a.family),
    authorsFull: authors.map((a) => a.full),
    year: readYear(item),
    venue: null,
    volume: null,
    issue: null,
    pages: null,
  }
}

export function createCoreClient(opts: CoreOptions): CoreClient {
  const { http, cache = new RetrievalCache(), now = Date.now, pauseMs = PAUSE_MS } = opts
  // The key is trimmed; an empty one is no key. It is read here once and used only as a header value.
  const token = opts.apiKey?.trim()
  const headers = token ? { authorization: `Bearer ${token}` } : undefined
  // One request at a time, and slowly: CORE's allowance is a few searches a minute (top comment).
  const scheduler =
    opts.scheduler ??
    new Scheduler({
      maxConcurrent: 1,
      minIntervalMs: token ? GAP_WITH_KEY_MS : GAP_WITHOUT_KEY_MS,
    })
  const pause = createPause({ now, pauseMs })

  async function query(q: string): Promise<MatchedRecord[]> {
    const url = `${BASE}?q=${encodeURIComponent(q)}&limit=${LIMIT}`
    // Checked before the request queues for its turn: during a pause it is turned away at once, not
    // after waiting 20 seconds (6 with a key) behind the others. `query` runs only when the cache has no
    // answer, so a cached title is still served during a pause. This guard only reads the pause.
    pause.guard('core')
    return scheduler.run(async () => {
      // Checked again when the turn comes, for a request that queued before the pause began (a failure
      // ahead of it started the pause while it waited). It still waits for its turn, and is then turned
      // away without sending anything.
      pause.guard('core')
      try {
        const res = await http.getJson(url, { service: 'core', headers })
        // A 404 gives null here, and so does any answer that is not the expected shape: a failure, not "none".
        if (!isObject(res.json) || !Array.isArray(res.json.results)) throw bad()
        return res.json.results.map((item) => {
          const record = mapCoreWork(item)
          // A result that cannot be read is not skipped: a changed answer must not look like fewer hits.
          if (record === null) throw bad()
          return record
        })
      } catch (err) {
        // Noted here, before the slot is released: a request waiting behind this one gets its turn the
        // moment the slot is free, and its guard must already see the pause.
        pause.note(err)
        throw err
      }
    })
  }

  return {
    async searchTitle(title) {
      if (phraseText(title) === '') return [] // nothing to ask about
      const key = hashKey('core', 'title', title)
      return cache.wrap<MatchedRecord[]>(key, async () => {
        const records = await query(corePhraseQuery(title))
        if (records.length > 0) return records
        // The whole title has to be in the phrase as written, so one differing word finds nothing.
        // Try the opening words.
        const short = leadingWords(phraseText(title), SHORT_QUERY_WORDS)
        return short === null ? records : await query(corePhraseQuery(short))
      })
    },
  }
}
