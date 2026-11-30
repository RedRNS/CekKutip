import { resultNotes } from '@cekkutip/shared'
import type { ReferenceResult, StreamEvent } from '@cekkutip/shared'
import { describe, expect, it, vi } from 'vitest'
import type { GeminiClient } from '../src/clients/gemini.js'
import { ServiceUnavailableError } from '../src/lib/http.js'
import { planBatches, runPipeline } from '../src/pipeline/run.js'
import { DEFAULT_OPTIONS, applyAblation } from '../src/pipeline/types.js'
import type { PipelineOptions } from '../src/pipeline/types.js'
import { fixtureText, ok, status, urlHas } from './helpers.js'
import type { Rule } from './helpers.js'
import {
  CORE_HAS_JEMBER,
  CORE_NOTHING,
  CORE_OTHER_TITLE,
  DATACITE_DUBEY,
  DOAJ_HAS_JITSI,
  DOAJ_NOTHING,
  DOI,
  DUBEY_TITLE,
  FAKE_JOURNAL,
  FIXTURE_RULES,
  REF_ARXIV_ID_ONLY,
  REF_ARXIV_OK,
  REF_ARXIV_WRONG_YEAR,
  REF_DATACITE,
  GARUDA_HAS_WANTORO,
  GARUDA_NOTHING,
  JITSI_TITLE,
  NOTHING_IN_CROSSREF_AND_OPENALEX,
  REF_FAKE_DOI,
  REF_JITSI,
  REF_OK,
  REF_WANTORO,
  REF_WITH_DOI,
  REF_WRONG,
  THESIS,
  THESIS_JEMBER,
  WALTERS_TITLE,
  world,
} from './world.js'

const regexOptions = (over: Partial<PipelineOptions> = {}): PipelineOptions => ({
  ...DEFAULT_OPTIONS,
  parseMode: 'regex',
  ...over,
})

async function check(
  references: string[],
  w = world(),
  options: PipelineOptions = regexOptions(),
  extra: { signal?: AbortSignal; concurrency?: number; retryFailedAfterMs?: number } = {},
) {
  const events: StreamEvent[] = []
  const summary = await runPipeline(
    {
      references,
      options,
      parseBatchSize: 8,
      retrievalConcurrency: extra.concurrency ?? 3,
      retryFailedAfterMs: extra.retryFailedAfterMs,
      toolVersion: 'test',
      signal: extra.signal,
      onEvent: (e) => void events.push(e),
    },
    w.deps,
  )
  const results = events
    .filter((e): e is Extract<StreamEvent, { type: 'result' }> => e.type === 'result')
    .map((e) => e.result)
    .sort((a, b) => a.index - b.index)
  return { events, results, summary, w }
}

const only = async (ref: string, w = world(), options = regexOptions()) => {
  const { results } = await check([ref], w, options)
  return results[0] as ReferenceResult
}

describe('verdicts from recorded API responses', () => {
  it('Verified: a correct reference without a DOI is found by title search', async () => {
    const r = await only(REF_OK)
    expect(r).toMatchObject({ status: 'verified', reasons: ['verified_all_match'] })
    expect(r.record).toMatchObject({ source: 'crossref', doi: DOI, year: 2023 })
    expect(r.scores).toMatchObject({ title: 1, authors: 1, yearDiff: 0 })
  })

  it('Verified: the same reference with its DOI is found through the DOI', async () => {
    const w = world()
    const r = await only(REF_WITH_DOI, w)
    expect(r.status).toBe('verified')
    expect(w.calls.some((c) => c.url.includes('/works/10.1038'))).toBe(true)
    expect(w.calls.some((c) => c.url.includes('query.bibliographic'))).toBe(false)
  })

  it('Mismatch: right title and authors, wrong year and journal (read by a model)', async () => {
    const gemini: GeminiClient = {
      extract: async (items) => ({
        usage: { inputTokens: 0, outputTokens: 0 },
        results: items.map((it) => ({
          i: it.i,
          authors: ['Walters', 'Wilder'],
          hasEtAl: false,
          year: 2021,
          title: WALTERS_TITLE,
          venue: 'Nature Communications',
          volume: null,
          issue: null,
          pages: null,
          doi: null,
          type: 'journal_article',
        })),
      }),
    }
    const r = await only(REF_WRONG, world(FIXTURE_RULES, gemini), {
      ...DEFAULT_OPTIONS,
      parseMode: 'llm',
    })
    expect(r.status).toBe('mismatch')
    expect(r.reasons).toEqual(['mismatch_year', 'mismatch_venue'])
    expect(r.parsed.parseMode).toBe('llm')
    expect(r.record?.venue).toBe('Scientific Reports')
    const byField = Object.fromEntries(r.comparison.map((c) => [c.field, c.state]))
    expect(byField).toEqual({
      title: 'agree',
      authors: 'agree',
      year: 'differs',
      venue: 'differs',
      doi: 'not_cited',
    })
  })

  it('Suspect: a DOI that is registered nowhere', async () => {
    const r = await only(REF_FAKE_DOI)
    expect(r).toMatchObject({ status: 'suspect', reasons: ['suspect_doi_not_found'], record: null })
  })

  it('Verified: an arXiv preprint is found through DataCite by its DOI', async () => {
    const w = world()
    const r = await only(REF_ARXIV_OK, w)
    expect(r).toMatchObject({ status: 'verified', reasons: ['verified_all_match'] })
    expect(r.record).toMatchObject({
      source: 'datacite',
      title: 'Attention Is All You Need',
      year: 2017,
      venue: null,
    })
    // Crossref was asked first, then doi.org, then DataCite, and no title search was made.
    const hosts = w.calls.map((c) => new URL(c.url).hostname)
    expect(hosts).toEqual(['api.crossref.org', 'doi.org', 'api.datacite.org'])
  })

  it('Mismatch: the same preprint cited with the wrong year', async () => {
    const r = await only(REF_ARXIV_WRONG_YEAR)
    expect(r).toMatchObject({ status: 'mismatch', reasons: ['mismatch_year'] })
    expect(r.record).toMatchObject({ source: 'datacite', year: 2017 })
  })

  it('Mismatch: a DataCite DOI that leads to a different work', async () => {
    const r = await only(REF_DATACITE)
    expect(r).toMatchObject({ status: 'mismatch', reasons: ['mismatch_doi_other_work'] })
    expect(r.record?.source).toBe('datacite')
  })

  it('Out-of-index: a DOI that belongs to a registry we do not search', async () => {
    const r = await only(
      'Rossi, M. (2018). Un articolo di esempio. Rivista Esempio, 2(1), 1-9. https://doi.org/10.1285/i20705948v12n1p1',
      world([
        {
          repeat: true,
          match: urlHas('api.crossref.org/works/10.1285'),
          respond: () => status(404),
        },
        {
          repeat: true,
          match: urlHas('doi.org/doiRA/10.1285'),
          respond: () => ok([{ DOI: '10.1285/i20705948v12n1p1', RA: 'mEDRA' }]),
        },
      ]),
    )
    expect(r).toMatchObject({ status: 'out_of_index', reasons: ['out_of_index_other_registry'] })
  })

  it('Out-of-index: a thesis whose title is only similar to indexed works', async () => {
    const r = await only(THESIS)
    expect(r).toMatchObject({
      status: 'out_of_index',
      reasons: ['out_of_index_type'],
      record: null,
    })
    expect(r.parsed.type).toBe('thesis')
    expect(r.scores.title).toBeGreaterThan(0.6) // a near miss existed...
    expect(r.scores.title).toBeLessThan(0.9) // ...but it was not the same work
  })

  it('Suspect: the same title cited like a journal article, with no matching record', async () => {
    const r = await only(FAKE_JOURNAL)
    expect(r).toMatchObject({ status: 'suspect', reasons: ['suspect_no_record_journal'] })
  })

  it('Out-of-index: too little detail to search, and no request is made', async () => {
    const w = world()
    const r = await only('Doe. 2020.', w)
    expect(r).toMatchObject({ status: 'out_of_index', reasons: ['out_of_index_insufficient_data'] })
    expect(w.calls).toHaveLength(0)
  })

  it('consults OpenAlex only when no Crossref candidate reaches TAU_L', async () => {
    const w = world()
    await only(THESIS, w) // Crossref has a 0.7x candidate: no OpenAlex
    expect(w.calls.some((c) => c.url.includes('openalex'))).toBe(false)

    const w2 = world([
      {
        repeat: true,
        match: urlHas('query.bibliographic'),
        respond: () => ok({ message: { items: [] } }),
      },
      {
        repeat: true,
        match: urlHas('api.openalex.org'),
        respond: () => ok(fixtureText('openalex-search-walters.json')),
      },
    ])
    const r = await only(REF_OK, w2)
    expect(w2.calls.some((c) => c.url.includes('openalex'))).toBe(true)
    expect(r).toMatchObject({ status: 'verified', record: { source: 'openalex', doi: DOI } })
  })

  it('A2 (no OpenAlex): never calls OpenAlex', async () => {
    const w = world([
      {
        repeat: true,
        match: urlHas('query.bibliographic'),
        respond: () => ok({ message: { items: [] } }),
      },
      GARUDA_NOTHING, // A2 leaves Garuda on, and Garuda has nothing here either
    ])
    const r = await only(REF_OK, w, applyAblation(regexOptions(), 'a2'))
    expect(w.calls.some((c) => c.url.includes('openalex'))).toBe(false)
    expect(r.status).toBe('suspect')
  })

  it('A1 (no abstain): the thesis becomes Suspect', async () => {
    const r = await only(THESIS, world(), applyAblation(regexOptions(), 'a1'))
    expect(r.status).toBe('suspect')
  })
})

describe('Garuda, the third source for Indonesian journals', () => {
  const garudaCalls = (w: ReturnType<typeof world>) =>
    w.calls.filter((c) => c.url.includes('garuda.kemdiktisaintek.go.id'))

  it('Verified: an article only Garuda holds is found, and the record says where it came from', async () => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, GARUDA_HAS_WANTORO])
    const r = await only(REF_WANTORO, w)
    expect(r).toMatchObject({
      status: 'verified',
      reasons: ['verified_all_match'],
      record: {
        source: 'garuda',
        doi: null,
        url: 'https://garuda.kemdiktisaintek.go.id/documents/detail/5105249',
        venue: 'Jurnal Informatika Polinema',
        volume: '11',
        issue: '3',
        year: 2025,
      },
    })
    // Crossref and OpenAlex were asked first, and Garuda after them.
    const hosts = w.calls.map((c) => new URL(c.url).hostname)
    expect(hosts.indexOf('api.crossref.org')).toBeLessThan(hosts.indexOf('api.openalex.org'))
    expect(hosts.indexOf('api.openalex.org')).toBeLessThan(
      hosts.indexOf('garuda.kemdiktisaintek.go.id'),
    )
  })

  it('Suspect: still the answer when Garuda has no such title either', async () => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, GARUDA_NOTHING])
    const r = await only(FAKE_JOURNAL, w)
    expect(r).toMatchObject({ status: 'suspect', reasons: ['suspect_no_record_journal'] })
    expect(garudaCalls(w).length).toBeGreaterThan(0)
  })

  it('is not asked when Crossref already has a candidate that reaches TAU_L', async () => {
    const w = world()
    const r = await only(REF_OK, w)
    expect(r.status).toBe('verified')
    expect(garudaCalls(w)).toHaveLength(0)
  })

  it('is not asked when OpenAlex already supplies a candidate that reaches TAU_L', async () => {
    const w = world([
      { repeat: true, match: urlHas('query.bibliographic'), respond: () => ok({ message: { items: [] } }) },
      { repeat: true, match: urlHas('api.openalex.org'), respond: () => ok(fixtureText('openalex-search-walters.json')) },
    ])
    const r = await only(REF_OK, w)
    expect(r).toMatchObject({ status: 'verified', record: { source: 'openalex' } })
    expect(garudaCalls(w)).toHaveLength(0)
  })

  it('is not asked about a thesis, which would end as Out-of-index whatever Garuda said', async () => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, GARUDA_NOTHING])
    const r = await only(THESIS, w)
    expect(r).toMatchObject({ status: 'out_of_index', reasons: ['out_of_index_type'] })
    expect(garudaCalls(w)).toHaveLength(0)
  })

  it('is not asked for a reference that carries a DOI', async () => {
    const w = world()
    const r = await only(REF_FAKE_DOI, w)
    expect(r.status).toBe('suspect')
    expect(garudaCalls(w)).toHaveLength(0)
  })

  it('A5 (no Garuda): never asked, and the same reference stays Suspect', async () => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, GARUDA_HAS_WANTORO])
    const r = await only(REF_WANTORO, w, applyAblation(regexOptions(), 'a5'))
    expect(garudaCalls(w)).toHaveLength(0)
    expect(r).toMatchObject({ status: 'suspect', reasons: ['suspect_no_record_journal'] })
  })

  it('a server with Garuda switched off behaves the same way', async () => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, GARUDA_HAS_WANTORO], undefined, {
      garuda: false,
    })
    const r = await only(REF_WANTORO, w)
    expect(garudaCalls(w)).toHaveLength(0)
    expect(r.status).toBe('suspect')
  })

  it('A2 (no OpenAlex) still asks Garuda after Crossref', async () => {
    const w = world([
      { repeat: true, match: urlHas('query.bibliographic'), respond: () => ok({ message: { items: [] } }) },
      GARUDA_HAS_WANTORO,
    ])
    const r = await only(REF_WANTORO, w, applyAblation(regexOptions(), 'a2'))
    expect(w.calls.some((c) => c.url.includes('openalex'))).toBe(false)
    expect(r).toMatchObject({ status: 'verified', record: { source: 'garuda' } })
  })

  it('Mismatch: Garuda holds the work but the cited year is wrong (no year filter hides it)', async () => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, GARUDA_HAS_WANTORO])
    const r = await only(REF_WANTORO.replace('(2025)', '(2022)'), w)
    expect(r).toMatchObject({ status: 'mismatch', record: { source: 'garuda' } })
    expect(r.reasons).toContain('mismatch_year')
  })

  it('check_failed, not suspect: Garuda cannot be reached after the other two found nothing', async () => {
    const w = world([
      ...NOTHING_IN_CROSSREF_AND_OPENALEX,
      { repeat: true, match: urlHas('garuda.kemdiktisaintek.go.id'), respond: () => status(503) },
    ])
    const r = await only(REF_WANTORO, w)
    expect(r).toMatchObject({
      status: 'check_failed',
      reasons: ['check_failed_network'],
      record: null,
    })
    expect(w.errors).toEqual(['server_error'])
  })

  it('check_failed, not suspect: Garuda refuses programs (403)', async () => {
    const w = world([
      ...NOTHING_IN_CROSSREF_AND_OPENALEX,
      { repeat: true, match: urlHas('garuda.kemdiktisaintek.go.id'), respond: () => status(403, 'Forbidden') },
    ])
    expect((await only(REF_WANTORO, w)).status).toBe('check_failed')
    expect(w.errors).toEqual(['blocked'])
  })

  it('check_failed, not suspect: Garuda answers with a page that is not a result page', async () => {
    const w = world([
      ...NOTHING_IN_CROSSREF_AND_OPENALEX,
      { repeat: true, match: urlHas('garuda.kemdiktisaintek.go.id'), respond: () => ok('<html>Maintenance</html>') },
    ])
    expect((await only(REF_WANTORO, w)).status).toBe('check_failed')
    expect(w.errors).toEqual(['bad_response'])
  })

  it('a Garuda failure costs only the references that needed Garuda', async () => {
    const w = world([
      { repeat: true, match: urlHas('garuda.kemdiktisaintek.go.id'), respond: () => status(503) },
      ...FIXTURE_RULES,
      ...NOTHING_IN_CROSSREF_AND_OPENALEX, // after the fixtures: what Crossref and OpenAlex say about Wantoro
    ])
    const { results } = await check([REF_OK, REF_WANTORO], w)
    expect(results.map((r) => r.status)).toEqual(['verified', 'check_failed'])
  })

  it('never sends more than the title to Garuda', async () => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, GARUDA_NOTHING])
    await only(REF_WANTORO, w)
    for (const c of garudaCalls(w)) {
      const url = new URL(c.url)
      expect([...url.searchParams.keys()].sort()).toEqual(['q', 'select'])
      expect(c.url).not.toMatch(/Wantoro|Polinema|2025/i)
    }
  })
})

describe('DOAJ, the fourth source', () => {
  const doajCalls = (w: ReturnType<typeof world>) =>
    w.calls.filter((c) => new URL(c.url).hostname === 'doaj.org')
  /** Crossref, OpenAlex and Garuda all say they have nothing. */
  const NOTHING_BEFORE_DOAJ = [...NOTHING_IN_CROSSREF_AND_OPENALEX, GARUDA_NOTHING]

  it('Verified: an article only DOAJ holds is found, and the record says where it came from', async () => {
    const w = world([...NOTHING_BEFORE_DOAJ, DOAJ_HAS_JITSI])
    const r = await only(REF_JITSI, w)
    expect(r).toMatchObject({
      status: 'verified',
      reasons: ['verified_all_match'],
      record: {
        source: 'doaj',
        doi: '10.62527/jitsi.7.2.620',
        url: 'https://jurnal-itsi.org/index.php/jitsi/article/view/620',
        venue: 'Jurnal Ilmiah Teknologi Sistem Informasi',
        volume: '7',
        issue: '2',
        year: 2026,
      },
    })
    // Crossref, OpenAlex and Garuda were asked first, and DOAJ after them.
    const hosts = w.calls.map((c) => new URL(c.url).hostname)
    expect(hosts.indexOf('api.crossref.org')).toBeLessThan(hosts.indexOf('api.openalex.org'))
    expect(hosts.indexOf('api.openalex.org')).toBeLessThan(
      hosts.indexOf('garuda.kemdiktisaintek.go.id'),
    )
    expect(hosts.indexOf('garuda.kemdiktisaintek.go.id')).toBeLessThan(hosts.indexOf('doaj.org'))
  })

  it('Suspect: still the answer when DOAJ has no such title either', async () => {
    const w = world([...NOTHING_BEFORE_DOAJ, DOAJ_NOTHING])
    const r = await only(REF_JITSI, w)
    expect(r).toMatchObject({ status: 'suspect', reasons: ['suspect_no_record_journal'] })
    expect(doajCalls(w).length).toBeGreaterThan(0)
  })

  it('is not asked when Crossref already has a candidate that reaches TAU_L', async () => {
    const w = world()
    const r = await only(REF_OK, w)
    expect(r.status).toBe('verified')
    expect(doajCalls(w)).toHaveLength(0)
  })

  it('is not asked when OpenAlex already supplies a candidate that reaches TAU_L', async () => {
    const w = world([
      {
        repeat: true,
        match: urlHas('query.bibliographic'),
        respond: () => ok({ message: { items: [] } }),
      },
      {
        repeat: true,
        match: urlHas('api.openalex.org'),
        respond: () => ok(fixtureText('openalex-search-walters.json')),
      },
    ])
    const r = await only(REF_OK, w)
    expect(r).toMatchObject({ status: 'verified', record: { source: 'openalex' } })
    expect(doajCalls(w)).toHaveLength(0)
  })

  it('is not asked when Garuda already supplies a candidate that reaches TAU_L', async () => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, GARUDA_HAS_WANTORO])
    const r = await only(REF_WANTORO, w)
    expect(r).toMatchObject({ status: 'verified', record: { source: 'garuda' } })
    expect(doajCalls(w)).toHaveLength(0)
  })

  it('is not asked for a reference that carries a DOI', async () => {
    const w = world()
    const r = await only(REF_FAKE_DOI, w)
    expect(r.status).toBe('suspect')
    expect(doajCalls(w)).toHaveLength(0)
  })

  it('is not asked about a thesis, which would end as Out-of-index whatever DOAJ said', async () => {
    const w = world([...NOTHING_BEFORE_DOAJ, DOAJ_HAS_JITSI])
    const r = await only(THESIS, w)
    expect(r).toMatchObject({ status: 'out_of_index', reasons: ['out_of_index_type'] })
    expect(doajCalls(w)).toHaveLength(0)
  })

  it('A6 (no DOAJ): never asked, and the same reference ends as Suspect', async () => {
    const w = world([...NOTHING_BEFORE_DOAJ, DOAJ_HAS_JITSI])
    const r = await only(REF_JITSI, w, applyAblation(regexOptions(), 'a6'))
    expect(doajCalls(w)).toHaveLength(0)
    expect(r).toMatchObject({ status: 'suspect', reasons: ['suspect_no_record_journal'] })
  })

  it('a server with DOAJ switched off behaves the same way', async () => {
    const w = world([...NOTHING_BEFORE_DOAJ, DOAJ_HAS_JITSI], undefined, { doaj: false })
    const r = await only(REF_JITSI, w)
    expect(doajCalls(w)).toHaveLength(0)
    expect(r).toMatchObject({ status: 'suspect', reasons: ['suspect_no_record_journal'] })
  })

  it('A5 (no Garuda) still asks DOAJ after Crossref and OpenAlex', async () => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, DOAJ_HAS_JITSI])
    const r = await only(REF_JITSI, w, applyAblation(regexOptions(), 'a5'))
    expect(w.calls.some((c) => c.url.includes('garuda'))).toBe(false)
    expect(r).toMatchObject({ status: 'verified', record: { source: 'doaj' } })
  })

  it('Mismatch: DOAJ holds the work but the cited year is wrong (no year filter hides it)', async () => {
    const w = world([...NOTHING_BEFORE_DOAJ, DOAJ_HAS_JITSI])
    const r = await only(REF_JITSI.replace('(2026)', '(2023)'), w)
    expect(r).toMatchObject({ status: 'mismatch', record: { source: 'doaj', year: 2026 } })
    expect(r.reasons).toContain('mismatch_year')
  })

  it('check_failed, not suspect: DOAJ cannot be reached after the other three found nothing', async () => {
    const w = world([
      ...NOTHING_BEFORE_DOAJ,
      { repeat: true, match: urlHas('doaj.org'), respond: () => status(503) },
    ])
    const r = await only(REF_JITSI, w)
    expect(r).toMatchObject({
      status: 'check_failed',
      reasons: ['check_failed_network'],
      record: null,
    })
    expect(w.errors).toEqual(['server_error'])
  })

  it('check_failed, not suspect: DOAJ refuses programs (403)', async () => {
    const w = world([
      ...NOTHING_BEFORE_DOAJ,
      { repeat: true, match: urlHas('doaj.org'), respond: () => status(403, 'Forbidden') },
    ])
    expect((await only(REF_JITSI, w)).status).toBe('check_failed')
    expect(w.errors).toEqual(['blocked'])
  })

  it('check_failed, not suspect: DOAJ answers with a page that is not a result list', async () => {
    const w = world([
      ...NOTHING_BEFORE_DOAJ,
      { repeat: true, match: urlHas('doaj.org'), respond: () => ok('<html>Maintenance</html>') },
    ])
    expect((await only(REF_JITSI, w)).status).toBe('check_failed')
    expect(w.errors).toEqual(['bad_response'])
  })

  it('a DOAJ failure costs only the references that needed DOAJ', async () => {
    const w = world([
      { repeat: true, match: urlHas('doaj.org'), respond: () => status(503) },
      ...FIXTURE_RULES,
      ...NOTHING_IN_CROSSREF_AND_OPENALEX, // after the fixtures: what Crossref and OpenAlex say about JITSI
    ])
    const { results } = await check([REF_OK, REF_JITSI], w)
    expect(results.map((r) => r.status)).toEqual(['verified', 'check_failed'])
  })

  it('never sends more than the title to DOAJ', async () => {
    const w = world([...NOTHING_BEFORE_DOAJ, DOAJ_NOTHING])
    await only(REF_JITSI, w)
    expect(doajCalls(w).length).toBeGreaterThan(0)
    for (const c of doajCalls(w)) {
      const url = new URL(c.url)
      expect(url.pathname.startsWith('/api/search/articles/')).toBe(true)
      expect([...url.searchParams.keys()]).toEqual(['pageSize'])
      const query = decodeURIComponent(url.pathname.slice('/api/search/articles/'.length))
      const phrase = /^bibjson\.title:"([^"]+)"$/.exec(query)?.[1]
      expect(phrase, `unexpected DOAJ query: ${query}`).toBeDefined()
      expect(JITSI_TITLE.startsWith(phrase as string)).toBe(true)
      // Decoded: an encoded URL would hold %20 where the venue has a space, and never match its words.
      expect(decodeURIComponent(c.url)).not.toMatch(
        /Aprilianti|Nurhayati|Jusmawati|Jurnal Ilmiah|2026|203/i,
      )
    }
  })
})

describe('CORE, the fifth source, for theses', () => {
  const coreCalls = (w: ReturnType<typeof world>) =>
    w.calls.filter((c) => new URL(c.url).hostname === 'api.core.ac.uk')
  const withCore = { core: true }

  it('Verified: a thesis only CORE holds is found, with no journal to disagree about', async () => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, CORE_HAS_JEMBER], undefined, withCore)
    const r = await only(THESIS_JEMBER, w)
    expect(r).toMatchObject({
      status: 'verified',
      reasons: ['verified_all_match'],
      record: {
        source: 'core',
        doi: null,
        url: 'https://core.ac.uk/works/302891963',
        venue: null,
        year: 2024,
      },
    })
    expect(r.reasons).not.toContain('mismatch_venue')
    // Crossref and OpenAlex were asked first, and CORE after them. A thesis is not asked of Garuda or DOAJ.
    const hosts = w.calls.map((c) => new URL(c.url).hostname)
    expect(hosts.indexOf('api.crossref.org')).toBeLessThan(hosts.indexOf('api.openalex.org'))
    expect(hosts.indexOf('api.openalex.org')).toBeLessThan(hosts.indexOf('api.core.ac.uk'))
    expect(hosts).not.toContain('garuda.kemdiktisaintek.go.id')
    expect(hosts).not.toContain('doaj.org')
  })

  it.each([
    ['other works (what CORE really answers for a title it does not hold)', CORE_OTHER_TITLE],
    ['an empty list', CORE_NOTHING],
  ])('Out-of-index: a thesis stays one when CORE answers with %s', async (_name, rule) => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, rule], undefined, withCore)
    const r = await only(THESIS, w)
    expect(r).toMatchObject({
      status: 'out_of_index',
      reasons: ['out_of_index_type'],
      record: null,
    })
    expect(coreCalls(w).length).toBeGreaterThan(0)
  })

  it('is never asked on a server where CORE is off (the default)', async () => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, CORE_HAS_JEMBER])
    const r = await only(THESIS_JEMBER, w)
    expect(r).toMatchObject({ status: 'out_of_index', reasons: ['out_of_index_type'] })
    expect(coreCalls(w)).toHaveLength(0)
  })

  it('A7 (no CORE): never asked, and the same thesis stays Out-of-index', async () => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, CORE_HAS_JEMBER], undefined, withCore)
    const r = await only(THESIS_JEMBER, w, applyAblation(regexOptions(), 'a7'))
    expect(coreCalls(w)).toHaveLength(0)
    expect(r).toMatchObject({ status: 'out_of_index', reasons: ['out_of_index_type'] })
  })

  it('is not asked about a journal article', async () => {
    const w = world(
      [...NOTHING_IN_CROSSREF_AND_OPENALEX, GARUDA_NOTHING, DOAJ_NOTHING, CORE_HAS_JEMBER],
      undefined,
      withCore,
    )
    const r = await only(REF_JITSI, w)
    expect(r).toMatchObject({ status: 'suspect', reasons: ['suspect_no_record_journal'] })
    expect(coreCalls(w)).toHaveLength(0)
  })

  it('is not asked when Crossref already has a candidate that reaches TAU_L', async () => {
    // Depends on the fixture's title score for THESIS staying at or above the frozen TAU_L.
    const w = world([...FIXTURE_RULES, CORE_HAS_JEMBER], undefined, withCore)
    const r = await only(THESIS, w) // Crossref has a 0.7x candidate for this title
    expect(r).toMatchObject({ status: 'out_of_index', reasons: ['out_of_index_type'] })
    expect(coreCalls(w)).toHaveLength(0)
  })

  it('is not asked for a reference that carries a DOI', async () => {
    const w = world([...FIXTURE_RULES, CORE_HAS_JEMBER], undefined, withCore)
    const r = await only(REF_FAKE_DOI, w)
    expect(r.status).toBe('suspect')
    expect(coreCalls(w)).toHaveLength(0)
  })

  it('check_failed, not out_of_index: CORE refuses with 429 (its allowance is used up)', async () => {
    const w = world(
      [
        ...NOTHING_IN_CROSSREF_AND_OPENALEX,
        {
          repeat: true,
          match: urlHas('api.core.ac.uk'),
          respond: () => status(429, '<html>Too Many Requests</html>'),
        },
      ],
      undefined,
      withCore,
    )
    const r = await only(THESIS_JEMBER, w)
    expect(r).toMatchObject({
      status: 'check_failed',
      reasons: ['check_failed_network'],
      record: null,
    })
    expect(w.errors).toEqual(['rate_limited'])
  })

  it('check_failed, not out_of_index: CORE answers 200 with something that is not a result list', async () => {
    const w = world(
      [
        ...NOTHING_IN_CROSSREF_AND_OPENALEX,
        { repeat: true, match: urlHas('api.core.ac.uk'), respond: () => ok({}) },
      ],
      undefined,
      withCore,
    )
    expect((await only(THESIS_JEMBER, w)).status).toBe('check_failed')
    expect(w.errors).toEqual(['bad_response'])
  })

  it('a CORE failure costs only the references that needed CORE', async () => {
    const w = world(
      [
        { repeat: true, match: urlHas('api.core.ac.uk'), respond: () => status(429) },
        ...FIXTURE_RULES,
        ...NOTHING_IN_CROSSREF_AND_OPENALEX, // after the fixtures: what Crossref and OpenAlex say about the thesis
      ],
      undefined,
      withCore,
    )
    const { results } = await check([REF_OK, THESIS_JEMBER], w)
    expect(results.map((r) => r.status)).toEqual(['verified', 'check_failed'])
  })

  it('never sends more than the title to CORE, and no key in the address', async () => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, CORE_OTHER_TITLE], undefined, withCore)
    await only(THESIS_JEMBER, w)
    expect(coreCalls(w).length).toBeGreaterThan(0)
    for (const c of coreCalls(w)) {
      const url = new URL(c.url)
      expect([...url.searchParams.keys()].sort()).toEqual(['limit', 'q'])
      const phrase = /^title:"([^"]+)"$/.exec(url.searchParams.get('q') ?? '')?.[1]
      expect(phrase, `unexpected CORE query: ${url.searchParams.get('q')}`).toBeDefined()
      expect(THESIS_JEMBER.includes(phrase as string)).toBe(true)
      expect(c.url).not.toMatch(/Mandalika|Jember|2024|Skripsi/i)
    }
  })
})

describe('an arXiv ID without a DOI (DECISIONS 146)', () => {
  const dataciteCalls = (w: ReturnType<typeof world>) =>
    w.calls.filter((c) => c.url.includes('api.datacite.org'))
  const unavailable = (match: Rule['match']): Rule => ({
    repeat: true,
    match,
    respond: () => status(503),
  })

  it('Verified: the paper is found in DataCite through the DOI that follows from the ID', async () => {
    const w = world([DATACITE_DUBEY, ...NOTHING_IN_CROSSREF_AND_OPENALEX, ...FIXTURE_RULES])
    const r = await only(REF_ARXIV_ID_ONLY, w)
    expect(r).toMatchObject({ status: 'verified', reasons: ['verified_all_match'] })
    expect(r.record).toMatchObject({
      source: 'datacite',
      title: DUBEY_TITLE,
      year: 2024,
      authors: ['Vatsal', 'Dubey'],
    })
    // The version "v2" is not part of the DOI.
    expect(dataciteCalls(w).map((c) => c.url)).toEqual([
      'https://api.datacite.org/dois/10.48550/arXiv.2407.12994',
    ])
    // The reference named no DOI, so it is not read as having cited one.
    expect(r.parsed.doi).toBeNull()
    expect(r.comparison.find((c) => c.field === 'doi')?.state).toBe('not_cited')
  })

  it('Verified: also when a search finds only a poor candidate (the reference was Out-of-index before)', async () => {
    const w = world([
      DATACITE_DUBEY,
      { repeat: true, match: urlHas('query.bibliographic'), respond: () => ok({ message: { items: [] } }) },
      // OpenAlex answers with an unrelated paper, as a title search can.
      { repeat: true, match: urlHas('api.openalex.org'), respond: () => ok(fixtureText('openalex-search-walters.json')) },
      ...FIXTURE_RULES,
    ])
    const r = await only(REF_ARXIV_ID_ONLY, w)
    expect(r.status).toBe('verified')
    expect(r.record?.source).toBe('datacite')
    expect(r.record?.title).toBe(DUBEY_TITLE)
  })

  it('works the same when a model read the fields: the ID is taken from the reference text itself', async () => {
    const gemini: GeminiClient = {
      extract: async (items) => ({
        usage: { inputTokens: 0, outputTokens: 0 },
        results: items.map((it) => ({
          i: it.i,
          authors: ['Dubey', 'Vatsal'],
          hasEtAl: false,
          year: 2024,
          title: DUBEY_TITLE,
          venue: 'arXiv',
          volume: null,
          issue: null,
          pages: null,
          doi: null,
          type: 'other',
        })),
      }),
    }
    const w = world([DATACITE_DUBEY, ...NOTHING_IN_CROSSREF_AND_OPENALEX, ...FIXTURE_RULES], gemini)
    const r = await only(REF_ARXIV_ID_ONLY, w, { ...DEFAULT_OPTIONS, parseMode: 'llm' })
    expect(r).toMatchObject({ status: 'verified' })
    expect(r.parsed.parseMode).toBe('llm')
  })

  it('a wrong year is still a Mismatch: the record is compared like any other', async () => {
    const w = world([DATACITE_DUBEY, ...NOTHING_IN_CROSSREF_AND_OPENALEX, ...FIXTURE_RULES])
    const r = await only(REF_ARXIV_ID_ONLY.replace('(2024)', '(2019)'), w)
    expect(r).toMatchObject({ status: 'mismatch', reasons: ['mismatch_year'] })
  })

  it('an ID that DataCite does not know changes nothing: Out-of-index, not Suspect', async () => {
    const w = world([
      { repeat: true, match: urlHas('api.datacite.org'), respond: () => status(404) },
      ...NOTHING_IN_CROSSREF_AND_OPENALEX,
      ...FIXTURE_RULES,
    ])
    const r = await only(REF_ARXIV_ID_ONLY, w)
    expect(r).toMatchObject({ status: 'out_of_index', reasons: ['out_of_index_type'], record: null })
  })

  it('an ID that leads to a different paper does not make the reference match', async () => {
    // The reference says arXiv:1706.03762 (Attention is all you need) but names the Dubey title.
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, ...FIXTURE_RULES])
    const r = await only(REF_ARXIV_ID_ONLY.replace('2407.12994v2', '1706.03762'), w)
    expect(r.status).toBe('out_of_index')
    expect(r.record).toBeNull()
  })

  it('DataCite down for this lookup gives check_failed, never Out-of-index or Suspect', async () => {
    const w = world([
      unavailable(urlHas('api.datacite.org')),
      ...NOTHING_IN_CROSSREF_AND_OPENALEX,
      ...FIXTURE_RULES,
    ])
    const r = await only(REF_ARXIV_ID_ONLY, w)
    expect(r).toMatchObject({ status: 'check_failed', record: null })
    expect(w.errors).toEqual(['server_error'])
  })

  it('is not asked when a search already found the work with a title that agrees', async () => {
    const w = world()
    const r = await only(`${REF_OK} arXiv:2301.00001`, w)
    expect(r.status).toBe('verified')
    expect(dataciteCalls(w)).toHaveLength(0)
  })

  it('is not asked when the reference wrote a DOI: the DOI is looked up as it was written', async () => {
    const w = world()
    const r = await only(`${REF_WITH_DOI} arXiv:2407.12994`, w)
    expect(r.status).toBe('verified')
    expect(dataciteCalls(w)).toHaveLength(0)
  })

  it('a reference with no arXiv ID causes no extra DataCite request', async () => {
    const w = world([...NOTHING_IN_CROSSREF_AND_OPENALEX, ...FIXTURE_RULES])
    await only(REF_ARXIV_ID_ONLY.replace('arXiv preprint arXiv:2407.12994v2.', 'arXiv preprint.'), w)
    expect(dataciteCalls(w)).toHaveLength(0)
  })
})

describe('service failures are never verdicts', () => {
  const down = (match: Rule['match']): Rule => ({ repeat: true, match, respond: () => status(503) })

  it('Crossref search down, and OpenAlex too, gives check_failed, not suspect', async () => {
    // OpenAlex is asked when Crossref cannot be (DECISIONS 155), so for the outage to be total it is down too.
    const w = world([down(urlHas('api.crossref.org')), down(urlHas('api.openalex.org'))])
    const r = await only(FAKE_JOURNAL, w)
    expect(r).toMatchObject({
      status: 'check_failed',
      reasons: ['check_failed_network'],
      record: null,
    })
    expect(w.errors).toEqual(['server_error'])
  })

  it('Crossref DOI lookup down gives check_failed even for a DOI that is fake', async () => {
    const r = await only(REF_FAKE_DOI, world([down(urlHas('api.crossref.org'))]))
    expect(r.status).toBe('check_failed')
  })

  it('doi.org down after Crossref says 404 gives check_failed, not suspect_doi_not_found', async () => {
    const r = await only(
      REF_FAKE_DOI,
      world([
        {
          repeat: true,
          match: urlHas('api.crossref.org/works/10.9999'),
          respond: () => status(404),
        },
        down(urlHas('doi.org/doiRA')),
      ]),
    )
    expect(r.status).toBe('check_failed')
  })

  it('OpenAlex down after Crossref found nothing gives check_failed, not suspect', async () => {
    const r = await only(
      FAKE_JOURNAL,
      world([
        {
          repeat: true,
          match: urlHas('query.bibliographic'),
          respond: () => ok({ message: { items: [] } }),
        },
        down(urlHas('api.openalex.org')),
      ]),
    )
    expect(r.status).toBe('check_failed')
  })

  it('a timeout gives check_failed', async () => {
    const r = await only(
      REF_OK,
      world([
        {
          repeat: true,
          match: () => true,
          respond: () => new DOMException('slow', 'TimeoutError'),
        },
      ]),
    )
    expect(r.status).toBe('check_failed')
  })

  it('a rate limit with a long Retry-After gives check_failed', async () => {
    const r = await only(
      REF_OK,
      world([
        {
          repeat: true,
          match: () => true,
          respond: () => status(429, '', { 'retry-after': '9999' }),
        },
      ]),
    )
    expect(r.status).toBe('check_failed')
  })

  it('DataCite down after doi.org named it gives check_failed, not a verdict', async () => {
    const w = world([down(urlHas('api.datacite.org')), ...FIXTURE_RULES])
    const r = await only(REF_ARXIV_OK, w)
    expect(r).toMatchObject({ status: 'check_failed', record: null })
    expect(w.errors).toEqual(['server_error'])
  })

  it('doi.org saying DataCite holds a DOI that DataCite lacks gives check_failed (we cannot tell why)', async () => {
    const r = await only(
      REF_ARXIV_OK,
      world([
        {
          repeat: true,
          match: urlHas('api.datacite.org'),
          respond: () => status(404),
        },
        ...FIXTURE_RULES,
      ]),
    )
    expect(r.status).toBe('check_failed')
  })

  it('doi.org saying Crossref holds a DOI that Crossref lacks gives check_failed (we cannot tell why)', async () => {
    const r = await only(
      REF_WITH_DOI,
      world([
        {
          repeat: true,
          match: urlHas('api.crossref.org/works/10.1038'),
          respond: () => status(404),
        },
        {
          repeat: true,
          match: urlHas('doi.org/doiRA'),
          respond: () => ok(fixtureText('doira-crossref.json')),
        },
      ]),
    )
    expect(r.status).toBe('check_failed')
  })

  it('an unexpected exception in a client is contained as check_failed, not thrown', async () => {
    const w = world()
    w.deps.retrieve.crossref.search = async () => {
      throw new TypeError('bug in a client')
    }
    const r = await only(REF_OK, w)
    expect(r.status).toBe('check_failed')
    expect(w.errors).toEqual(['internal'])
  })

  it('one failing reference does not affect the others', async () => {
    const w = world([
      // Only the Fabrication title search fails, at Crossref and at OpenAlex (which is asked when Crossref
      // cannot be, DECISIONS 155); everything else answers from fixtures.
      {
        repeat: true,
        match: (u) => u.includes('query.bibliographic') && u.includes('Fabrication'),
        respond: () => status(503),
      },
      {
        repeat: true,
        match: (u) => u.includes('api.openalex.org') && u.includes('Fabrication'),
        respond: () => status(503),
      },
      ...FIXTURE_RULES,
    ])
    const { results, summary } = await check([REF_OK, THESIS, REF_FAKE_DOI], w)
    expect(results.map((r) => r.status)).toEqual(['check_failed', 'out_of_index', 'suspect'])
    expect(summary).toMatchObject({ checkFailed: 1, outOfIndex: 1, suspect: 1, total: 3 })
  })
})

describe('streaming and summary', () => {
  it('emits started first, then one result per reference, then done last', async () => {
    const { events, results } = await check([REF_OK, REF_FAKE_DOI, THESIS, 'Doe. 2020.'])
    expect(events[0]).toEqual({ type: 'started', total: 4 })
    expect(events.at(-1)?.type).toBe('done')
    expect(events.filter((e) => e.type === 'result')).toHaveLength(4)
    expect(results.map((r) => r.index)).toEqual([0, 1, 2, 3])
    expect(events.slice(1, -1).every((e) => e.type === 'result')).toBe(true)
  })

  it('counts every status in the summary and records the thresholds and tool version', async () => {
    const { summary } = await check([REF_OK, REF_FAKE_DOI, THESIS, 'Doe. 2020.', REF_WITH_DOI])
    expect(summary).toMatchObject({
      total: 5,
      verified: 2,
      mismatch: 0,
      suspect: 1,
      outOfIndex: 2,
      checkFailed: 0,
      toolVersion: 'test',
      thresholds: DEFAULT_OPTIONS.thresholds,
    })
    expect(summary.medianLatencyMs).toBeGreaterThanOrEqual(0)
    expect(
      summary.verified +
        summary.mismatch +
        summary.suspect +
        summary.outOfIndex +
        summary.checkFailed,
    ).toBe(summary.total)
  })

  it('emits results as they finish, not in input order', async () => {
    const slowThenFast = (): Rule[] => [
      { repeat: true, match: urlHas('api.crossref.org/works/10.9999'), respond: () => status(404) },
      {
        repeat: true,
        match: urlHas('doi.org/doiRA'),
        respond: () => ok(fixtureText('doira-notfound.json')),
      },
      {
        repeat: true,
        match: urlHas('query.bibliographic'),
        respond: async () => {
          await new Promise((r) => setTimeout(r, 60))
          return ok(fixtureText('crossref-search-walters.json'))
        },
      },
    ]
    const { events } = await check([REF_OK, REF_FAKE_DOI], world(slowThenFast()))
    const order = events
      .filter((e) => e.type === 'result')
      .map((e) => (e as { result: ReferenceResult }).result.index)
    expect(order).toEqual([1, 0]) // the DOI lookup (index 1) finishes before the slow title search (index 0)
  })

  it('never has more lookups in flight than the concurrency limit', async () => {
    let active = 0
    let peak = 0
    const w = world([
      {
        repeat: true,
        match: urlHas('query.bibliographic'),
        respond: async () => {
          active++
          peak = Math.max(peak, active)
          await new Promise((r) => setTimeout(r, 15))
          active--
          return ok(fixtureText('crossref-search-walters.json'))
        },
      },
    ])
    const refs = Array.from({ length: 10 }, (_, i) =>
      REF_OK.replace('(2023)', `(2023) ${'x'.repeat(i)}`),
    )
    await check(refs, w, regexOptions(), { concurrency: 3 })
    expect(peak).toBeLessThanOrEqual(3)
    expect(peak).toBeGreaterThan(1)
  })

  it('stops without a done event when the client goes away', async () => {
    const controller = new AbortController()
    const events: StreamEvent[] = []
    const w = world()
    const refs = Array.from({ length: 6 }, (_, i) => REF_OK.replace('13(1)', `13(${i + 1})`))
    await runPipeline(
      {
        references: refs,
        options: regexOptions(),
        parseBatchSize: 2,
        retrievalConcurrency: 1,
        toolVersion: 'test',
        signal: controller.signal,
        onEvent: (e) => {
          events.push(e)
          if (e.type === 'result') controller.abort()
        },
      },
      w.deps,
    )
    expect(events.some((e) => e.type === 'done')).toBe(false)
    expect(events.filter((e) => e.type === 'result').length).toBeLessThan(6)
  })

  it('works with an empty list', async () => {
    const { events, summary } = await check([])
    expect(events.map((e) => e.type)).toEqual(['started', 'done'])
    expect(summary.total).toBe(0)
  })
})

describe('T1 and T2: namesakes and reposts in Crossref', () => {
  const VASWANI =
    'Vaswani, A., Shazeer, N., & Polosukhin, I. (2017). Attention is all you need. Advances in Neural Information Processing Systems, 30.'
  const WHO =
    'World Health Organization. (2021). Obesity and overweight. https://www.who.int/news-room/fact-sheets/detail/obesity-and-overweight'

  const crossrefItems = (items: unknown[]) => ok({ message: { items } })
  const repost = {
    DOI: '10.65215/repost1',
    type: 'posted-content',
    title: ['Attention Is All You Need'],
    author: [
      { family: 'Vaswani', given: 'Ashish' },
      { family: 'Shazeer', given: 'Noam' },
      { family: 'Polosukhin', given: 'Illia' },
    ],
    issued: { 'date-parts': [[2025]] },
  }
  const original = {
    id: 'https://openalex.org/W1',
    doi: null,
    title: 'Attention is All you Need',
    publication_year: 2017,
    authorships: [
      { author: { display_name: 'Ashish Vaswani' } },
      { author: { display_name: 'Noam Shazeer' } },
      { author: { display_name: 'Illia Polosukhin' } },
    ],
    primary_location: {
      landing_page_url: 'https://example.org/attention',
      source: { display_name: 'Neural Information Processing Systems' },
    },
    biblio: { volume: '30' },
  }
  const namesake = {
    DOI: '10.1000/other-obesity',
    title: ['Obesity and overweight'],
    author: [{ family: 'Smith', given: 'Jo' }],
    issued: { 'date-parts': [[2005]] },
    'container-title': ['Some Medical Journal'],
  }

  it('T2: a repost in Crossref with the wrong year is overruled by a full match in OpenAlex', async () => {
    const w = world([
      {
        repeat: true,
        match: urlHas('query.bibliographic'),
        respond: () => crossrefItems([repost]),
      },
      {
        repeat: true,
        match: urlHas('api.openalex.org'),
        respond: () => ok({ results: [original] }),
      },
    ])
    const r = await only(VASWANI, w)
    expect(r).toMatchObject({ status: 'verified', record: { source: 'openalex', year: 2017 } })
    expect(w.calls.filter((c) => c.url.includes('openalex'))).toHaveLength(1)
  })

  it('T2: without a full match in OpenAlex the Crossref mismatch stands', async () => {
    const w = world([
      {
        repeat: true,
        match: urlHas('query.bibliographic'),
        respond: () => crossrefItems([repost]),
      },
      { repeat: true, match: urlHas('api.openalex.org'), respond: () => ok({ results: [] }) },
    ])
    const r = await only(VASWANI, w)
    expect(r).toMatchObject({
      status: 'mismatch',
      reasons: ['mismatch_year'],
      record: { source: 'crossref' },
    })
  })

  it('T2: if the second look fails, the first answer stands and the failure is reported as a code', async () => {
    const w = world([
      {
        repeat: true,
        match: urlHas('query.bibliographic'),
        respond: () => crossrefItems([repost]),
      },
      { repeat: true, match: urlHas('api.openalex.org'), respond: () => status(503) },
    ])
    const r = await only(VASWANI, w)
    expect(r.status).toBe('mismatch')
    expect(w.errors).toEqual(['second_look_server_error'])
  })

  it('T2: A2 (no OpenAlex) takes no second look', async () => {
    const w = world([
      {
        repeat: true,
        match: urlHas('query.bibliographic'),
        respond: () => crossrefItems([repost]),
      },
    ])
    const r = await only(VASWANI, w, applyAblation(regexOptions(), 'a2'))
    expect(r.status).toBe('mismatch')
    expect(w.calls.some((c) => c.url.includes('openalex'))).toBe(false)
  })

  it('T1: a web page whose title matches another work is abstained on, not called a mismatch', async () => {
    const w = world([
      {
        repeat: true,
        match: urlHas('query.bibliographic'),
        respond: () => crossrefItems([namesake]),
      },
      { repeat: true, match: urlHas('api.openalex.org'), respond: () => ok({ results: [] }) },
    ])
    const r = await only(WHO, w)
    expect(r).toMatchObject({
      status: 'out_of_index',
      reasons: ['out_of_index_type'],
      record: null,
    })
    expect(r.parsed.type).toBe('web_page')
    // The namesake triggers a second look in OpenAlex.
    expect(w.calls.some((c) => c.url.includes('openalex'))).toBe(true)
  })

  it("T1': a long, specific title with wholly wrong authors is the same work cited wrongly (Mismatch)", async () => {
    const wrongAuthors = `Doe, J., & Roe, R. (2023). ${WALTERS_TITLE}. Scientific Reports, 13(1), 14045.`
    const r = await only(wrongAuthors)
    expect(r).toMatchObject({
      status: 'mismatch',
      reasons: ['mismatch_authors'],
      record: { doi: DOI },
    })
  })

  it('T1: among candidates, one with a cited author beats a namesake with a better title score', async () => {
    const real = {
      DOI: '10.1000/real-obesity',
      title: ['Obesity and overweight: fact sheet'],
      author: [{ name: 'World Health Organization' }],
      issued: { 'date-parts': [[2021]] },
    }
    const w = world([
      {
        repeat: true,
        match: urlHas('query.bibliographic'),
        respond: () => crossrefItems([namesake, real]),
      },
    ])
    const r = await only(WHO, w)
    expect(r).toMatchObject({ status: 'verified', record: { doi: '10.1000/real-obesity' } })
  })
})

/**
 * The retraction note (DECISIONS: retraction note) reads a field of the record and nothing else changes: the
 * same reference, against the same answers with and without the retraction, gets the same status, reasons,
 * scores, and comparison. The variants are the recorded Walters answers with the field added, so the only
 * difference between the two runs of a case is the retraction.
 */
describe('a retraction record never changes a verdict', () => {
  const UPDATED_BY = [
    {
      DOI: '10.1016/s0140-6736(10)60175-4',
      type: 'retraction',
      source: 'retraction-watch',
      updated: { 'date-time': '2010-02-06T00:00:00Z', timestamp: 1265414400000 },
    },
  ]
  const isWalters = (doi: unknown) => String(doi).toLowerCase().endsWith(DOI)

  const crossrefWork = (retracted: boolean): Rule => {
    const body = JSON.parse(fixtureText('crossref-work-walters.json')) as {
      message: Record<string, unknown>
    }
    if (retracted) body.message['updated-by'] = UPDATED_BY
    return { repeat: true, match: urlHas('api.crossref.org/works/10.1038'), respond: () => ok(body) }
  }
  const crossrefSearch = (retracted: boolean): Rule => {
    const body = JSON.parse(fixtureText('crossref-search-walters.json')) as {
      message: { items: Record<string, unknown>[] }
    }
    if (retracted)
      for (const item of body.message.items) if (isWalters(item.DOI)) item['updated-by'] = UPDATED_BY
    return {
      repeat: true,
      match: (u) => u.includes('query.bibliographic') && u.includes('Fabrication'),
      respond: () => ok(body),
    }
  }
  const crossrefEmpty: Rule = {
    repeat: true,
    match: urlHas('query.bibliographic'),
    respond: () => ok({ message: { items: [] } }),
  }
  const openalexSearch = (retracted: boolean): Rule => {
    const body = JSON.parse(fixtureText('openalex-search-walters.json')) as {
      results: Record<string, unknown>[]
    }
    if (retracted) for (const w of body.results) if (isWalters(w.doi)) w.is_retracted = true
    return { repeat: true, match: urlHas('api.openalex.org'), respond: () => ok(body) }
  }

  const cases = [
    {
      name: 'Verified through a DOI, in Crossref',
      ref: REF_WITH_DOI,
      rules: (r: boolean): Rule[] => [crossrefWork(r), ...FIXTURE_RULES],
      status: 'verified',
      source: 'crossref',
    },
    {
      name: 'Mismatch through a title search, in Crossref',
      ref: REF_WRONG,
      rules: (r: boolean): Rule[] => [crossrefSearch(r), ...FIXTURE_RULES],
      status: 'mismatch',
      source: 'crossref',
    },
    {
      name: 'Verified in OpenAlex, when Crossref has nothing',
      ref: REF_OK,
      rules: (r: boolean): Rule[] => [crossrefEmpty, openalexSearch(r), ...FIXTURE_RULES],
      status: 'verified',
      source: 'openalex',
    },
  ] as const

  it.each(cases)('$name: same verdict, reasons, scores, and comparison', async (c) => {
    const plain = await only(c.ref, world(c.rules(false)))
    const retracted = await only(c.ref, world(c.rules(true)))
    expect(plain.status).toBe(c.status)
    expect(retracted.status).toBe(c.status)
    expect(retracted.reasons).toEqual(plain.reasons)
    expect(retracted.scores).toEqual(plain.scores)
    expect(retracted.comparison).toEqual(plain.comparison)
    expect(plain.record).not.toHaveProperty('retraction')
    expect(retracted.record?.retraction).toMatchObject({ source: c.source })
    const rest = { ...retracted.record } as Record<string, unknown>
    delete rest.retraction
    expect(rest).toEqual(plain.record)
  })
})

/**
 * A known limit of the retraction note, pinned so the documentation about it has evidence (DECISIONS 151).
 * Found by title search, the retracted Lancet article of 1998 loses to a correspondence with exactly the same
 * title: Crossref's record of the retracted article starts with "RETRACTED:", which lowers its title score
 * (0.912), and the letter scores 1.0. The letter has no retraction, so there is no note. A DOI in the
 * reference leads to the retracted article itself and does get the note. How title matching should treat the
 * prefix is a decision for the dev set before the freeze, not for this feature: when it changes, this test
 * changes with it.
 */
describe('the retraction note, for a retracted work found by title search (a known limit)', () => {
  const WAKEFIELD_TITLE =
    'Ileal-lymphoid-nodular hyperplasia, non-specific colitis, and pervasive developmental disorder in children'
  const rules: Rule[] = [
    {
      repeat: true,
      match: (u) => u.includes('query.bibliographic') && u.includes('Ileal'),
      respond: () => ok(fixtureText('crossref-search-retracted.json')),
    },
    ...FIXTURE_RULES,
  ]
  const REF = `Wakefield, A. J., Murch, S. H., Anthony, A., Linnell, J., Casson, D. M., Malik, M., Berelowitz, M., Dhillon, A. P., Thomson, M. A., Harvey, P., Valentine, A., Davies, S. E., & Walker-Smith, J. A. (1998). ${WAKEFIELD_TITLE}. The Lancet, 351(9103), 637-641.`

  it('is matched to the same-titled letter, which has no retraction, and so gets no note', async () => {
    const r = await only(REF, world(rules))
    expect(r).toMatchObject({ status: 'mismatch', reasons: ['mismatch_authors'] })
    expect(r.record).toMatchObject({ doi: '10.1016/s0140-6736(05)77837-5' })
    expect(r.record).not.toHaveProperty('retraction')
    expect(resultNotes([r]).get(r.index)?.some((n) => n.code === 'retracted') ?? false).toBe(false)
  })
})

describe('planBatches', () => {
  it.each([
    [0, 8, []],
    [1, 8, [1]],
    [8, 8, [8]],
    [9, 8, [5, 4]],
    [10, 8, [5, 5]],
    [16, 8, [8, 8]],
    [17, 8, [6, 6, 5]],
    [40, 8, [8, 8, 8, 8, 8]],
    [3, 1, [1, 1, 1]],
  ])('%i references with at most %i per batch', (total, max, sizes) => {
    const plan = planBatches(total, max)
    expect(plan.map((b) => b.size)).toEqual(sizes)
    expect(plan.every((b) => b.size <= max)).toBe(true)
    // Batches are contiguous and cover every reference exactly once.
    let next = 0
    for (const b of plan) {
      expect(b.start).toBe(next)
      next += b.size
    }
    expect(next).toBe(total)
  })
})

describe('parsing in the pipeline', () => {
  it('reads batches in parallel, at most three at a time, and keeps every reference in its place', async () => {
    let active = 0
    let peak = 0
    const sizes: number[] = []
    const gemini: GeminiClient = {
      extract: async (items) => {
        active++
        peak = Math.max(peak, active)
        sizes.push(items.length)
        await new Promise((r) => setTimeout(r, 30))
        active--
        // An empty answer makes every reference fall back to the regex parser after one retry.
        return { results: [], usage: { inputTokens: 0, outputTokens: 0 } }
      },
    }
    const refs = Array.from({ length: 34 }, (_, i) => `Doe. 20${String(i).padStart(2, '0')}.`)
    const { results } = await check(refs, world(FIXTURE_RULES, gemini), {
      ...DEFAULT_OPTIONS,
      parseMode: 'llm',
    })
    expect(sizes.filter((n) => n > 1)).toEqual([7, 7, 7, 7, 6]) // 34 references, five even batches
    expect(peak).toBeGreaterThan(1)
    expect(peak).toBeLessThanOrEqual(3)
    expect(results.map((r) => r.raw)).toEqual(refs)
  })

  it('falls back to the regex parser for every reference when the model service is down', async () => {
    const gemini: GeminiClient = {
      extract: vi.fn(async () => {
        throw new ServiceUnavailableError('gemini', 'server_error', 503)
      }),
    }
    const { results } = await check([REF_OK, THESIS], world(FIXTURE_RULES, gemini), {
      ...DEFAULT_OPTIONS,
      parseMode: 'llm',
    })
    expect(results.map((r) => r.parsed.parseMode)).toEqual(['regex', 'regex'])
    expect(results[0]?.status).toBe('verified')
    expect(gemini.extract).toHaveBeenCalledTimes(1)
  })

  it('uses the regex parser, and never the model, in regex mode', async () => {
    const gemini: GeminiClient = { extract: vi.fn() }
    await check([REF_OK], world(FIXTURE_RULES, gemini), regexOptions())
    expect(gemini.extract).not.toHaveBeenCalled()
  })

  it('A3 (regex instead of the model) flips the parse mode', () => {
    expect(applyAblation({ ...DEFAULT_OPTIONS, parseMode: 'llm' }, 'a3').parseMode).toBe('regex')
  })

  it('the language model has no say in the verdict: a model that answers "verified" changes nothing', async () => {
    const gemini: GeminiClient = {
      extract: async (items) => ({
        usage: { inputTokens: 0, outputTokens: 0 },
        results: items.map((it) => ({
          i: it.i,
          authors: ['Doe'],
          hasEtAl: false,
          year: 2022,
          title: 'A made-up article about nothing',
          venue: 'Journal of Nothing',
          volume: '1',
          issue: '1',
          pages: '1-2',
          doi: '10.9999/this-doi-does-not-exist-12345',
          type: 'journal_article',
          verdict: 'verified',
          exists: true,
        })),
      }),
    }
    const r = await only(REF_FAKE_DOI, world(FIXTURE_RULES, gemini), {
      ...DEFAULT_OPTIONS,
      parseMode: 'llm',
    })
    expect(r.status).toBe('suspect')
  })
})

describe('what the result exposes', () => {
  it('shows the record only when the verdict is about that record', async () => {
    const { results } = await check([REF_OK, REF_FAKE_DOI, THESIS, FAKE_JOURNAL])
    expect(results.map((r) => r.record !== null)).toEqual([true, false, false, false])
  })

  it('reports not_found for every field when no record is shown', async () => {
    const r = await only(THESIS)
    expect(r.comparison.find((c) => c.field === 'title')).toMatchObject({
      state: 'not_found',
      found: null,
    })
    expect(r.comparison.every((c) => c.found === null)).toBe(true)
  })

  it('keeps the original text and the reasons as codes only (no prose)', async () => {
    const r = await only(REF_OK)
    expect(r.raw).toBe(REF_OK)
    expect(r.reasons.every((c) => /^[a-z_]+$/.test(c))).toBe(true)
  })
})

describe('a lookup that fails is asked again once, at the end (DECISIONS 154)', () => {
  // One chain of requests is three attempts, so a blip that outlasts them takes three failures in a row.
  const blip = (times: number): Rule[] =>
    Array.from({ length: times }, () => ({
      match: urlHas('query.bibliographic'),
      respond: () => status(503),
    }))
  const crossrefDown: Rule = {
    repeat: true,
    match: urlHas('query.bibliographic'),
    respond: () => status(503),
  }
  // No OpenAlex, so that these tests are about the second try and not about the rescue below.
  const noRescue = () => regexOptions({ useOpenAlex: false })
  const searches = (w: ReturnType<typeof world>) =>
    w.calls.filter((c) => c.url.includes('query.bibliographic')).length

  it('is Verified on the second try when Crossref was only briefly down, and shown once', async () => {
    const w = world([...blip(3), ...FIXTURE_RULES])
    const { results, events } = await check([REF_OK], w, noRescue(), { retryFailedAfterMs: 3000 })
    expect(results).toHaveLength(1)
    expect(results[0]).toMatchObject({ status: 'verified', record: { source: 'crossref' } })
    expect(events.filter((e) => e.type === 'result')).toHaveLength(1)
    expect(w.sleeps).toEqual([3000])
    expect(w.errors).toEqual(['server_error']) // the first failure, still logged
  })

  it('stays check_failed, shown once, when the service is still down', async () => {
    const w = world([crossrefDown, ...FIXTURE_RULES])
    const { results, events, summary } = await check([REF_OK], w, noRescue(), {
      retryFailedAfterMs: 3000,
    })
    expect(results[0]).toMatchObject({ status: 'check_failed', reasons: ['check_failed_network'] })
    expect(events.filter((e) => e.type === 'result')).toHaveLength(1)
    expect(summary.checkFailed).toBe(1)
    expect(searches(w)).toBe(6) // three attempts, then three more
  })

  it('does nothing extra when it is not switched on, which is how the evaluation and the older tests run', async () => {
    const w = world([crossrefDown, ...FIXTURE_RULES])
    const { results } = await check([REF_OK], w, noRescue())
    expect(results[0]?.status).toBe('check_failed')
    expect(searches(w)).toBe(3)
    expect(w.sleeps).toEqual([])
  })

  it('also does nothing for a switch of 0', async () => {
    const w = world([crossrefDown, ...FIXTURE_RULES])
    await check([REF_OK], w, noRescue(), { retryFailedAfterMs: 0 })
    expect(searches(w)).toBe(3)
    expect(w.sleeps).toEqual([])
  })

  it('asks only the references that failed, and leaves the others as they were', async () => {
    const w = world([...blip(3), ...FIXTURE_RULES])
    const { results } = await check([REF_OK, REF_OK.replace('14045', '14046')], w, noRescue(), {
      concurrency: 1,
      retryFailedAfterMs: 3000,
    })
    expect(results.map((r) => r.status)).toEqual(['verified', 'verified'])
  })

  it('gives up on the rest once two second tries in a row have failed, instead of doubling the wait', async () => {
    const w = world([crossrefDown, ...FIXTURE_RULES])
    const refs = Array.from({ length: 8 }, (_, i) => REF_OK.replace('14045', String(14100 + i)))
    const { results } = await check(refs, w, noRescue(), { retryFailedAfterMs: 3000 })
    expect(results).toHaveLength(8)
    expect(results.every((r) => r.status === 'check_failed')).toBe(true)
    // 8 references x 3 attempts, then second tries that stop early: fewer than all 8 are asked again.
    expect(searches(w)).toBeGreaterThanOrEqual(24 + 6)
    expect(searches(w)).toBeLessThan(24 + 24)
  })

  it('does not ask again, and emits nothing, once the client has gone', async () => {
    const controller = new AbortController()
    const w = world([crossrefDown, ...FIXTURE_RULES])
    w.deps.sleep = async () => controller.abort()
    const { events } = await check([REF_OK], w, noRescue(), {
      signal: controller.signal,
      retryFailedAfterMs: 3000,
    })
    expect(searches(w)).toBe(3)
    expect(events.filter((e) => e.type === 'result')).toHaveLength(0)
  })
})

describe('Crossref cannot be asked: OpenAlex is asked instead, and only a full match counts (DECISIONS 155)', () => {
  const crossrefDown: Rule = {
    repeat: true,
    match: urlHas('query.bibliographic'),
    respond: () => status(503),
  }

  it('is Verified from OpenAlex when OpenAlex holds the work', async () => {
    const w = world([crossrefDown, ...FIXTURE_RULES])
    const r = await only(REF_OK, w)
    expect(r).toMatchObject({ status: 'verified', record: { source: 'openalex' } })
    expect(w.errors).toEqual(['crossref_server_error']) // the outage is logged with its code, never the text
  })

  it('is check_failed, not Mismatch, when OpenAlex finds the work but the details differ', async () => {
    // Crossref might hold a better record, so a difference found elsewhere is not evidence yet.
    const w = world([crossrefDown, ...FIXTURE_RULES])
    const r = await only(REF_WRONG, w)
    expect(r).toMatchObject({ status: 'check_failed', reasons: ['check_failed_network'], record: null })
  })

  it('is check_failed, not Suspect, when nothing else has the work either', async () => {
    const down = world([crossrefDown, ...FIXTURE_RULES])
    expect(await only(FAKE_JOURNAL, down)).toMatchObject({ status: 'check_failed', record: null })
    // The same reference with Crossref up is Suspect: that is the verdict the outage must not produce.
    expect((await only(FAKE_JOURNAL)).status).toBe('suspect')
  })

  it('is check_failed when OpenAlex is down too', async () => {
    const w = world([
      crossrefDown,
      { repeat: true, match: urlHas('api.openalex.org'), respond: () => status(503) },
      ...FIXTURE_RULES,
    ])
    expect((await only(REF_OK, w)).status).toBe('check_failed')
  })

  it('does not turn to OpenAlex when it is switched off (ablation A2), and the failure stands', async () => {
    const w = world([crossrefDown, ...FIXTURE_RULES])
    const r = await only(REF_OK, w, regexOptions({ useOpenAlex: false }))
    expect(r.status).toBe('check_failed')
    expect(w.calls.some((c) => c.url.includes('api.openalex.org'))).toBe(false)
  })

  it('does not change the way a reference with a DOI is looked up', async () => {
    const w = world([
      { repeat: true, match: urlHas('api.crossref.org/works/10.1038'), respond: () => status(503) },
      ...FIXTURE_RULES,
    ])
    expect((await only(REF_WITH_DOI, w)).status).toBe('check_failed')
    expect(w.calls.some((c) => c.url.includes('api.openalex.org'))).toBe(false)
  })
})
