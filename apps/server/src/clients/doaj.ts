import { DOI_PATTERN } from '@cekkutip/shared'
import type { MatchedRecord } from '@cekkutip/shared'
import { parseAuthorName } from '../lib/author-name.js'
import { RetrievalCache, hashKey } from '../lib/cache.js'
import { HttpClient, ServiceUnavailableError } from '../lib/http.js'
import { leadingWords } from '../lib/lead-words.js'
import { createPause } from '../lib/pause.js'
import { Scheduler } from '../lib/scheduler.js'
import { asText, firstString } from '../lib/text.js'

const BASE = 'https://doaj.org/api/search/articles'

/**
 * DOAJ is the directory of open access journals. Its article search is a documented JSON API that
 * needs no key. This client asks it for one exact phrase in the title field and nothing else, and reads
 * the answer as strictly as the Garuda client does: an answer that does not have the expected shape is a
 * failure (`bad_response`), never "no results". A changed answer must not turn every reference into a
 * suspect (DECISIONS 148).
 *
 * What DOAJ does, as seen in a recorded answer on 29 Nov 2026:
 * - `GET /api/search/articles/<query>?pageSize=5`, the query being Lucene syntax. `bibjson.title:"..."`
 *   finds titles that contain the phrase. The answer is `{ total, page, pageSize, results: [...] }`.
 * - Each result has `bibjson.title`, `bibjson.author[].name`, `bibjson.year` (text, "2026"),
 *   `bibjson.journal.{title,volume,number}`, `start_page`, `end_page`, `identifier[]` (`type: "doi"`),
 *   and `link[]` (`type: "fulltext"`).
 * - The official limit is 2 requests per second.
 */
export interface DoajClient {
  /** Search by title. Up to 5 hits. Throws ServiceUnavailableError when DOAJ cannot give a usable answer. */
  searchTitle(title: string): Promise<MatchedRecord[]>
}

export interface DoajOptions {
  http: HttpClient
  cache?: RetrievalCache
  scheduler?: Scheduler
  now?: () => number
  /** After a failure DOAJ is not asked again for this long. Default 60 seconds. */
  pauseMs?: number
}

const bad = () => new ServiceUnavailableError('doaj', 'bad_response')

type Json = Record<string, unknown>
const isObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

/** How many words the second, shorter search uses. */
const SHORT_QUERY_WORDS = 6
/** A title longer than this is cut before it goes into a URL. */
const MAX_QUERY_CHARS = 300
const PAGE_SIZE = 5

/** The title as it goes into the phrase: no quote or backslash (they would end it), spaces tidied, cut. */
function phraseText(title: string): string {
  return title.replace(/["\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, MAX_QUERY_CHARS).trim()
}

/**
 * The query for an exact phrase in the title field. Quotes and backslashes are taken out so the title
 * cannot end the phrase and add terms of its own. Inside the phrase, `:`, `(` and words such as AND are
 * plain text.
 */
export function doajPhraseQuery(title: string): string {
  return `bibjson.title:"${phraseText(title)}"`
}

/** The DOI of the record, or null when DOAJ gives none that looks like one. */
function readDoi(bib: Json): string | null {
  if (!Array.isArray(bib.identifier)) return null
  for (const id of bib.identifier) {
    if (!isObject(id) || typeof id.type !== 'string' || id.type.toLowerCase() !== 'doi') continue
    const value = asText(id.id)?.replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, '') ?? null
    if (value !== null && DOI_PATTERN.test(value)) return value
  }
  return null
}

/** The first full text link that is a plain https address, or null. */
function readFullTextUrl(bib: Json): string | null {
  if (!Array.isArray(bib.link)) return null
  for (const link of bib.link) {
    if (!isObject(link) || link.type !== 'fulltext') continue
    const raw = asText(link.url)
    if (raw === null) continue
    try {
      const url = new URL(raw)
      if (url.protocol === 'https:' && url.username === '' && url.password === '') return raw
    } catch {
      /* not an address: try the next link */
    }
  }
  return null
}

function readYear(bib: Json): number | null {
  const text = asText(bib.year)
  return text !== null && /^\d{4}$/.test(text) ? Number(text) : null
}

function readPages(bib: Json): string | null {
  const first = asText(bib.start_page)
  const last = asText(bib.end_page)
  if (first === null) return null
  return last !== null && last !== first ? `${first}-${last}` : first
}

/**
 * One DOAJ article as a matched record. Null when it is not an object, has no `bibjson`, or has no title:
 * without a title there is nothing to match. The venue is the journal title. DOAJ gives the year as text.
 */
export function mapDoajArticle(item: unknown): MatchedRecord | null {
  if (!isObject(item) || !isObject(item.bibjson)) return null
  const bib = item.bibjson
  const title = firstString(bib.title)
  if (title === null) return null

  const authors = (Array.isArray(bib.author) ? bib.author : [])
    .map((a) => (isObject(a) && typeof a.name === 'string' ? parseAuthorName(a.name) : null))
    .filter((a): a is { family: string; full: string } => a !== null)
  const journal = isObject(bib.journal) ? bib.journal : null
  const doi = readDoi(bib)

  return {
    source: 'doaj',
    doi,
    url: readFullTextUrl(bib) ?? (doi === null ? null : `https://doi.org/${doi}`),
    title,
    authors: authors.map((a) => a.family),
    authorsFull: authors.map((a) => a.full),
    year: readYear(bib),
    venue: journal ? firstString(journal.title) : null,
    volume: journal ? asText(journal.volume) : null,
    issue: journal ? asText(journal.number) : null,
    pages: readPages(bib),
  }
}

export function createDoajClient(opts: DoajOptions): DoajClient {
  const { http, cache = new RetrievalCache(), now = Date.now, pauseMs = 60_000 } = opts
  // One request at a time and at most about 1.6 per second, under the official 2 per second.
  const scheduler = opts.scheduler ?? new Scheduler({ maxConcurrent: 1, minIntervalMs: 600 })
  const pause = createPause({ now, pauseMs })

  async function query(q: string): Promise<MatchedRecord[]> {
    // Checked before the request queues for its turn: during a pause it is turned away at once. `query`
    // runs only when the cache has no answer, so a cached title is still served during a pause. This
    // guard only reads the pause.
    pause.guard('doaj')
    return scheduler.run(async () => {
      // Checked again when the turn comes, for a request that queued before the pause began (a failure
      // ahead of it started the pause while it waited). It still waits for its turn, and is then turned
      // away without sending anything.
      pause.guard('doaj')
      try {
        const res = await http.getJson(`${BASE}/${encodeURIComponent(q)}?pageSize=${PAGE_SIZE}`, {
          service: 'doaj',
        })
        // A 404 gives null here, and so does any answer that is not the expected shape: a failure, not "none".
        if (!isObject(res.json) || !Array.isArray(res.json.results)) throw bad()
        return res.json.results.map((item) => {
          const record = mapDoajArticle(item)
          // A result that cannot be read is not skipped: a changed answer must not look like fewer hits.
          if (record === null) throw bad()
          return record
        })
      } catch (err) {
        // Noted here, before the slot is released: the next request in the queue starts the moment the
        // slot is free, and its guard must already see the pause. Noted after the slot was released,
        // one request per pause could slip through behind a failure that took longer than the interval.
        pause.note(err)
        throw err
      }
    })
  }

  return {
    async searchTitle(title) {
      if (phraseText(title) === '') return [] // nothing to ask about
      const key = hashKey('doaj', 'title', title)
      return cache.wrap<MatchedRecord[]>(key, async () => {
        const records = await query(doajPhraseQuery(title))
        if (records.length > 0) return records
        // The whole title has to be in the phrase as written, so one differing word finds nothing.
        // Try the opening words.
        const short = leadingWords(phraseText(title), SHORT_QUERY_WORDS)
        return short === null ? records : await query(doajPhraseQuery(short))
      })
    },
  }
}
