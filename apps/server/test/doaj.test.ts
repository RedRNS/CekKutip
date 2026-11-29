import { describe, expect, it } from 'vitest'
import { createDoajClient, doajPhraseQuery, mapDoajArticle } from '../src/clients/doaj.js'
import { parseGarudaAuthor } from '../src/clients/garuda.js'
import { parseAuthorName } from '../src/lib/author-name.js'
import { RetrievalCache } from '../src/lib/cache.js'
import { ServiceUnavailableError } from '../src/lib/http.js'
import { leadingWords } from '../src/lib/lead-words.js'
import { Scheduler } from '../src/lib/scheduler.js'
import { fixtureJson, ok, settleWithin, status, stubFetch, testHttp } from './helpers.js'

const instant = () => new Scheduler({ maxConcurrent: 5, minIntervalMs: 0 })
const BASE = 'https://doaj.org/api/search/articles'

const T =
  'Model Klasifikasi Diabetes Menggunakan XGBoost Dengan Optimasi Seleksi Fitur Dan Hyperparameter Berbasis PSO'

const hitPage = () => fixtureJson<{ results: unknown[] }>('doaj-search-jitsi.json')
const hit = () => hitPage().results[0] as Record<string, unknown>
const hitBody = () => ok(hitPage())
const nothing = () => ok(fixtureJson('doaj-search-nomatch.json'))

/** The query a recorded request carried, decoded: only this part of the URL can hold user text. */
const queryOf = (url: string) => {
  const m = new RegExp(`^${BASE.replace(/[.]/g, '\\.')}/([^?]+)\\?pageSize=5$`).exec(url)
  expect(m, `unexpected DOAJ URL shape: ${url}`).not.toBeNull()
  return decodeURIComponent((m as RegExpExecArray)[1] as string)
}

/** A copy of the recorded hit with some bibjson fields changed. `undefined` removes a field. */
function withBib(over: Record<string, unknown>): unknown {
  const item = structuredClone(hit()) as { bibjson: Record<string, unknown> }
  for (const [k, v] of Object.entries(over)) {
    if (v === undefined) delete item.bibjson[k]
    else item.bibjson[k] = v
  }
  return item
}

describe('mapDoajArticle on a recorded hit', () => {
  it('reads the JITSI article that Crossref and OpenAlex did not have under this title', () => {
    expect(mapDoajArticle(hit())).toEqual({
      source: 'doaj',
      doi: '10.62527/jitsi.7.2.620',
      url: 'https://jurnal-itsi.org/index.php/jitsi/article/view/620',
      title: T,
      authors: ['aprilianti', 'Sah', 'Nurhayati', 'Rasna', 'Jusmawati'],
      authorsFull: [
        'Sheila putri aprilianti',
        'Andrian Sah',
        'Siti Nurhayati',
        'Rasna',
        'Jusmawati',
      ],
      year: 2026,
      venue: 'Jurnal Ilmiah Teknologi Sistem Informasi',
      volume: '7',
      issue: '2',
      pages: '203-210',
    })
  })

  it('has the shape the reader depends on: year is a string and the DOI is typed "doi"', () => {
    // If DOAJ changes either, this fails first and says why, instead of a silent null in production.
    const bib = (hit() as { bibjson: { year: unknown; identifier: { type: string }[] } }).bibjson
    expect(typeof bib.year).toBe('string')
    expect(bib.identifier.some((i) => i.type === 'doi')).toBe(true)
  })
})

describe('mapDoajArticle fields', () => {
  it.each([
    ['a year with a letter in it', '20x6'],
    ['a two-digit year', '26'],
    ['a five-digit year', '20260'],
    ['an empty year', ''],
    ['a year that is not text', { y: 2026 }],
    ['a missing year', undefined],
  ])('gives no year for %s', (_name, year) => {
    expect(mapDoajArticle(withBib({ year }))).toMatchObject({ year: null })
  })

  it('accepts a four-digit year as text, with spaces around it', () => {
    expect(mapDoajArticle(withBib({ year: ' 2019 ' }))).toMatchObject({ year: 2019 })
  })

  it('uses the journal title as the venue, and volume and number as volume and issue', () => {
    const journal = { title: 'Jurnal X', volume: '12', number: '3' }
    expect(mapDoajArticle(withBib({ journal }))).toMatchObject({
      venue: 'Jurnal X',
      volume: '12',
      issue: '3',
    })
    expect(mapDoajArticle(withBib({ journal: undefined }))).toMatchObject({
      venue: null,
      volume: null,
      issue: null,
    })
  })

  it.each([
    ['a range', { start_page: '203', end_page: '210' }, '203-210'],
    ['the same start and end', { start_page: '203', end_page: '203' }, '203'],
    ['an empty end', { start_page: '203', end_page: '' }, '203'],
    ['no end', { start_page: '203', end_page: undefined }, '203'],
    ['an end and no start', { start_page: undefined, end_page: '210' }, null],
    ['no pages', { start_page: undefined, end_page: undefined }, null],
  ])('pages: %s', (_name, over, pages) => {
    expect(mapDoajArticle(withBib(over))).toMatchObject({ pages })
  })

  describe('url', () => {
    const noLink = { link: undefined }
    const httpOnly = { link: [{ type: 'fulltext', url: 'http://example.org/a' }] }
    const wrongKind = { link: [{ type: 'homepage', url: 'https://example.org/home' }] }
    const unsafe = { link: [{ type: 'fulltext', url: 'javascript:alert(1)' }] }
    const second = {
      link: [
        { type: 'fulltext', url: 'http://example.org/a' },
        { type: 'fulltext', url: 'https://example.org/b' },
      ],
    }
    const noDoi = { identifier: [{ type: 'pissn', id: '2722-4619' }] }

    it('is the full text link when it is https', () => {
      expect(mapDoajArticle(withBib(second))).toMatchObject({ url: 'https://example.org/b' })
    })

    it.each([
      ['no link', noLink],
      ['a link that is not http-secure', httpOnly],
      ['a link that is not the full text', wrongKind],
      ['a link that is not a web address', unsafe],
    ])('is the DOI address when there is %s', (_name, over) => {
      expect(mapDoajArticle(withBib(over))).toMatchObject({
        url: 'https://doi.org/10.62527/jitsi.7.2.620',
      })
    })

    it('is null with no DOI and no full text link', () => {
      expect(mapDoajArticle(withBib({ ...noLink, ...noDoi }))).toMatchObject({
        doi: null,
        url: null,
      })
      expect(mapDoajArticle(withBib({ ...unsafe, ...noDoi }))).toMatchObject({
        doi: null,
        url: null,
      })
    })
  })

  describe('doi', () => {
    const ids = (...id: { type: string; id: unknown }[]) => ({ identifier: id })

    it('is read from the identifier typed doi, in any case, and a doi.org address is stripped', () => {
      expect(
        mapDoajArticle(withBib(ids({ type: 'DOI', id: ' https://doi.org/10.1234/Abc.5 ' }))),
      ).toMatchObject({ doi: '10.1234/Abc.5' })
    })

    it.each([
      ['only other identifiers', ids({ type: 'eissn', id: '2722-4600' })],
      ['a DOI that is not text', ids({ type: 'doi', id: 12345 })],
      ['something that is not a DOI', ids({ type: 'doi', id: 'see the website' })],
      ['no identifiers at all', { identifier: undefined }],
    ])('is null for %s', (_name, over) => {
      expect(mapDoajArticle(withBib(over))).toMatchObject({ doi: null })
    })
  })

  describe('authors', () => {
    it('gives the last word of each name as the family name, and keeps the whole name', () => {
      const author = [{ name: 'Siti Nurhayati' }, { name: 'Doe, Jane' }, { name: 'Rasna' }]
      expect(mapDoajArticle(withBib({ author }))).toMatchObject({
        authors: ['Nurhayati', 'Doe', 'Rasna'],
        authorsFull: ['Siti Nurhayati', 'Jane Doe', 'Rasna'],
      })
    })

    it('skips an author without a readable name, and gives none when there is no list', () => {
      const author = [
        { name: 'Rasna' },
        { affiliation: 'Universitas X' },
        { name: '  ' },
        'Jusmawati',
        null,
      ]
      expect(mapDoajArticle(withBib({ author }))).toMatchObject({
        authors: ['Rasna'],
        authorsFull: ['Rasna'],
      })
      expect(mapDoajArticle(withBib({ author: undefined }))).toMatchObject({
        authors: [],
        authorsFull: [],
      })
      expect(mapDoajArticle(withBib({ author: 'Rasna' }))).toMatchObject({ authors: [] })
    })
  })

  describe('title', () => {
    it.each([
      ['a missing title', withBib({ title: undefined })],
      ['an empty title', withBib({ title: '  ' })],
      ['a title that is not text', withBib({ title: 42 })],
      ['no bibjson', { id: 'x' }],
      ['bibjson that is not an object', { bibjson: 'x' }],
      ['something that is not an object', 'x'],
      ['null', null],
    ])('is null for %s', (_name, item) => {
      expect(mapDoajArticle(item)).toBeNull()
    })

    it('has markup taken out of it', () => {
      expect(
        mapDoajArticle(withBib({ title: 'Efek <i>in vitro</i> &amp; lainnya' })),
      ).toMatchObject({
        title: 'Efek in vitro & lainnya',
      })
    })
  })
})

describe('doajPhraseQuery', () => {
  it('asks for the title as one phrase in the title field', () => {
    expect(doajPhraseQuery('Judul yang biasa')).toBe('bibjson.title:"Judul yang biasa"')
  })

  it('takes out quotes and backslashes, which would end the phrase, and tidies the spaces', () => {
    expect(doajPhraseQuery('He said "hi" \\ AND x:(y)')).toBe(
      'bibjson.title:"He said hi AND x:(y)"',
    )
  })

  it('cuts a long title to 300 characters, without leaving a space at the end', () => {
    const long = `${'a'.repeat(299)} bbbb`
    const q = doajPhraseQuery(long)
    expect(q).toBe(`bibjson.title:"${'a'.repeat(299)}"`)
    expect(doajPhraseQuery('x'.repeat(500))).toBe(`bibjson.title:"${'x'.repeat(300)}"`)
  })
})

describe('leadingWords', () => {
  it('gives the first n words as written', () => {
    expect(leadingWords('Model Klasifikasi Diabetes Menggunakan XGBoost Dengan Optimasi', 6)).toBe(
      'Model Klasifikasi Diabetes Menggunakan XGBoost Dengan',
    )
    expect(leadingWords('a b c d e f g', 6)).toBe('a b c d e f')
  })

  it('gives null when the title is not longer than n words', () => {
    expect(leadingWords('a b c d e f', 6)).toBeNull() // exactly n: nothing to cut
    expect(leadingWords('a b c', 6)).toBeNull()
    expect(leadingWords('', 6)).toBeNull()
    expect(leadingWords('   ', 6)).toBeNull()
  })

  it('does not count extra spaces as words', () => {
    expect(leadingWords('  a   b  c d e f  g ', 6)).toBe('a b c d e f')
  })
})

describe('parseAuthorName', () => {
  it('is what Garuda uses: parseGarudaAuthor is the same function', () => {
    expect(parseGarudaAuthor).toBe(parseAuthorName)
    expect(parseAuthorName('  Wantoro,   Agus ')).toEqual({
      family: 'Wantoro',
      full: 'Agus Wantoro',
    })
    expect(parseAuthorName('Suwanda Aditya Aaputra')).toEqual({
      family: 'Aaputra',
      full: 'Suwanda Aditya Aaputra',
    })
    expect(parseAuthorName(' , ')).toBeNull()
  })
})

describe('DOAJ client', () => {
  function make(
    rules: Parameters<typeof stubFetch>[0],
    extra: { now?: () => number; pauseMs?: number } = {},
  ) {
    const { fetchImpl, calls } = stubFetch(rules)
    const client = createDoajClient({
      http: testHttp(fetchImpl),
      cache: new RetrievalCache(),
      scheduler: instant(),
      ...extra,
    })
    return { client, calls }
  }

  it('asks for five hits with the title as a phrase, and puts nothing but the title in the URL', async () => {
    const { client, calls } = make([{ match: () => true, respond: hitBody }])
    const found = await client.searchTitle(T)

    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({ source: 'doaj', doi: '10.62527/jitsi.7.2.620', year: 2026 })
    expect(calls).toHaveLength(1)
    // The whole path after /articles/ is the query, and the query is the phrase: no author, no year, no key.
    expect(calls[0]?.url).toBe(`${BASE}/${encodeURIComponent(`bibjson.title:"${T}"`)}?pageSize=5`)
    expect(queryOf(calls[0]?.url as string)).toBe(`bibjson.title:"${T}"`)
  })

  it('keeps a user title with quotes inside one phrase, so it cannot add terms to the query', async () => {
    const { client, calls } = make([{ match: () => true, respond: nothing, repeat: true }])
    await client.searchTitle('Ada "kutipan" \\ dan OR bibjson.year:1900')
    expect(queryOf(calls[0]?.url as string)).toBe(
      'bibjson.title:"Ada kutipan dan OR bibjson.year:1900"',
    )
  })

  it('does not ask for an empty phrase', async () => {
    const { client, calls } = make([])
    expect(await client.searchTitle('  "" \\ ')).toEqual([])
    expect(calls).toHaveLength(0)
  })

  it('answers a second identical search from the cache', async () => {
    const { client, calls } = make([{ match: () => true, respond: hitBody }])
    await client.searchTitle(T)
    await client.searchTitle(T)
    expect(calls).toHaveLength(1)
  })

  describe('a shorter second search', () => {
    it('uses the first six words when the whole title finds nothing', async () => {
      const { client, calls } = make([
        { match: (u) => decodeURIComponent(u).includes('Hyperparameter'), respond: nothing },
        { match: (u) => !decodeURIComponent(u).includes('Hyperparameter'), respond: hitBody },
      ])
      const found = await client.searchTitle(T)
      expect(calls).toHaveLength(2)
      expect(queryOf(calls[1]?.url as string)).toBe(
        'bibjson.title:"Model Klasifikasi Diabetes Menggunakan XGBoost Dengan"',
      )
      expect(found).toHaveLength(1)
    })

    it('is not made when the whole title already found something', async () => {
      const { client, calls } = make([{ match: () => true, respond: hitBody, repeat: true }])
      await client.searchTitle(T)
      expect(calls).toHaveLength(1)
    })

    it('is not made for a title of six words or fewer, which has nothing to cut', async () => {
      const { client, calls } = make([{ match: () => true, respond: nothing, repeat: true }])
      expect(await client.searchTitle('Dampak Media Sosial Prestasi Belajar Mahasiswa')).toEqual([])
      expect(calls).toHaveLength(1)
    })

    it('gives an empty list when neither search finds anything', async () => {
      const { client, calls } = make([{ match: () => true, respond: nothing, repeat: true }])
      expect(await client.searchTitle(T)).toEqual([])
      expect(calls).toHaveLength(2)
    })
  })

  describe('failures are failures, never an empty answer', () => {
    it.each([
      ['a 403', () => status(403, 'Forbidden'), 'blocked'],
      ['a 429', () => status(429, 'slow down'), 'rate_limited'],
      ['a 503', () => status(503, 'busy'), 'server_error'],
      ['a 404', () => status(404, 'not found'), 'bad_response'],
      ['an HTML page with status 200', () => ok('<html>Maintenance</html>'), 'bad_response'],
      ['an empty object', () => ok({}), 'bad_response'],
      ['JSON null', () => ok('null'), 'bad_response'],
      ['results that is not a list', () => ok({ total: 1, results: 'x' }), 'bad_response'],
      ['results that is an object', () => ok({ total: 1, results: {} }), 'bad_response'],
      [
        'a list holding something unreadable',
        () => ok({ total: 2, results: [hit(), { id: 'x' }] }),
        'bad_response',
      ],
    ])('throws ServiceUnavailableError for %s', async (_name, respond, code) => {
      const { client } = make([{ match: () => true, respond, repeat: true }])
      await expect(client.searchTitle(T)).rejects.toMatchObject({ service: 'doaj', code })
      await expect(client.searchTitle(T)).rejects.toBeInstanceOf(ServiceUnavailableError)
    })

    it.each([
      ['a 429', () => status(429, 'slow down')],
      ['a 503', () => status(503, 'busy')],
      ['a page that is not JSON', () => ok('<html>Maintenance</html>')],
    ])('says nothing about the URL or the title in the message of %s', async (_name, respond) => {
      const { client } = make([{ match: () => true, respond, repeat: true }])
      const err = (await client.searchTitle(T).catch((e: unknown) => e)) as Error
      expect(err).toBeInstanceOf(ServiceUnavailableError)
      expect(err.message).toMatch(/^doaj unavailable \(/)
      for (const leak of ['http', 'doaj.org', 'bibjson', 'Model', 'Diabetes', 'XGBoost']) {
        expect(err.message).not.toContain(leak)
      }
    })

    it('does not make an unreadable second search look like an empty one', async () => {
      const { client } = make([
        { match: (u) => decodeURIComponent(u).includes('Hyperparameter'), respond: nothing },
        { match: () => true, respond: () => ok({}) },
      ])
      await expect(client.searchTitle(T)).rejects.toMatchObject({
        service: 'doaj',
        code: 'bad_response',
      })
    })

    it('does not cache a failure: after the pause the next search asks again', async () => {
      let now = 1_000
      const { client, calls } = make(
        [
          { match: () => true, respond: () => status(403, 'Forbidden') },
          { match: () => true, respond: hitBody },
        ],
        { now: () => now },
      )
      await expect(client.searchTitle(T)).rejects.toBeInstanceOf(ServiceUnavailableError)
      now += 60_001
      expect(await client.searchTitle(T)).toHaveLength(1)
      expect(calls).toHaveLength(2)
    })
  })

  describe('pause after a failure', () => {
    it('stops asking DOAJ for 60 seconds, answering at once with the same kind of failure', async () => {
      let now = 1_000
      const { client, calls } = make(
        [{ match: () => true, respond: () => status(403, 'Forbidden'), repeat: true }],
        { now: () => now },
      )
      await expect(client.searchTitle(T)).rejects.toMatchObject({ code: 'blocked' })
      const asked = calls.length

      now += 59_000
      await expect(
        client.searchTitle('Judul lain sama sekali tentang hal yang berbeda'),
      ).rejects.toMatchObject({
        service: 'doaj',
        code: 'blocked',
      })
      expect(calls).toHaveLength(asked) // no request went out
    })

    it('asks again once pauseMs has passed', async () => {
      let now = 1_000
      const { client, calls } = make(
        [
          { match: () => true, respond: () => status(403, 'Forbidden') },
          { match: () => true, respond: nothing, repeat: true },
        ],
        { now: () => now, pauseMs: 5_000 },
      )
      await expect(client.searchTitle(T)).rejects.toBeInstanceOf(ServiceUnavailableError)
      const asked = calls.length
      now += 4_999
      await expect(client.searchTitle('Judul kedua yang lain')).rejects.toBeInstanceOf(
        ServiceUnavailableError,
      )
      expect(calls).toHaveLength(asked)
      now += 2
      expect(await client.searchTitle('Judul kedua yang lain')).toEqual([])
      expect(calls.length).toBeGreaterThan(asked)
    })

    it('is not made longer by the requests it turns away', async () => {
      let now = 1_000
      const { client, calls } = make(
        [
          { match: () => true, respond: () => status(403, 'Forbidden') },
          { match: () => true, respond: nothing, repeat: true },
        ],
        { now: () => now },
      )
      await expect(client.searchTitle(T)).rejects.toBeInstanceOf(ServiceUnavailableError)
      now = 31_000 // inside the pause: turned away
      await expect(
        client.searchTitle('Judul kedua yang berbeda sama sekali'),
      ).rejects.toBeInstanceOf(ServiceUnavailableError)
      now = 61_001 // 60 s after the real failure, not after the turned-away request
      expect(await client.searchTitle('Judul ketiga lagi')).toEqual([])
      expect(calls.length).toBeGreaterThan(1)
    })

    it('still answers from the cache during the pause', async () => {
      let now = 1_000
      const { client } = make(
        [
          { match: () => true, respond: hitBody },
          { match: () => true, respond: () => status(403, 'Forbidden'), repeat: true },
        ],
        { now: () => now },
      )
      expect(await client.searchTitle(T)).toHaveLength(1) // cached
      await expect(client.searchTitle('Judul lain yang belum ada di cache')).rejects.toBeInstanceOf(
        ServiceUnavailableError,
      )
      now += 5_000
      expect(await client.searchTitle(T)).toHaveLength(1) // the pause does not hide what is cached
    })

    it('is already in force for requests that were queued behind a slow failure', async () => {
      // The failing request takes longer than minIntervalMs, so the next one in the queue is free to start
      // the moment the slot is released. The pause must be started before that, not after.
      const slowForbidden = async () => {
        await new Promise((resolve) => setTimeout(resolve, 50))
        return status(403, 'Forbidden')
      }
      const { fetchImpl, calls } = stubFetch([
        { match: () => true, respond: slowForbidden, repeat: true },
      ])
      const client = createDoajClient({
        http: testHttp(fetchImpl),
        cache: new RetrievalCache(),
        scheduler: new Scheduler({ maxConcurrent: 1, minIntervalMs: 10 }),
      })
      const results = await Promise.allSettled([
        client.searchTitle('Judul pertama tentang hal yang satu'),
        client.searchTitle('Judul kedua tentang hal yang lain'),
        client.searchTitle('Judul ketiga tentang hal yang berbeda'),
      ])
      expect(calls).toHaveLength(1) // the two queued requests were turned away, not sent
      for (const r of results) {
        expect(r).toMatchObject({
          status: 'rejected',
          reason: { service: 'doaj', code: 'blocked' },
        })
      }
    })

    describe('with a paced turn far longer than the test', () => {
      // A request that waited for its turn would not settle within the test: 60 seconds against 0.5.
      const slow = () => new Scheduler({ maxConcurrent: 1, minIntervalMs: 60_000 })
      const forbidden = () =>
        stubFetch([{ match: () => true, respond: () => status(403, 'Forbidden'), repeat: true }])

      it('turns a request away at once during the pause, without waiting for its turn', async () => {
        let now = 1_000
        const { fetchImpl, calls } = forbidden()
        const client = createDoajClient({
          http: testHttp(fetchImpl),
          cache: new RetrievalCache(),
          scheduler: slow(),
          now: () => now,
          pauseMs: 60_000,
        })
        // The first request has its turn at once (nothing went before it) and starts the pause.
        await expect(client.searchTitle(T)).rejects.toMatchObject({ code: 'blocked' })
        const asked = calls.length

        now += 1_000
        const second = client.searchTitle('Judul lain sama sekali tentang hal yang berbeda')
        expect(await settleWithin(second)).toBe('settled')
        await expect(second).rejects.toMatchObject({ service: 'doaj', code: 'blocked' })
        expect(calls).toHaveLength(asked) // no request went out
      })

      it('still serves a cached title during the pause, without waiting for its turn', async () => {
        const cache = new RetrievalCache()
        const warm = stubFetch([{ match: () => true, respond: hitBody }])
        const cached = await createDoajClient({
          http: testHttp(warm.fetchImpl),
          cache,
          scheduler: instant(),
        }).searchTitle(T)
        expect(cached).toHaveLength(1)

        let now = 1_000
        const { fetchImpl, calls } = forbidden()
        const client = createDoajClient({
          http: testHttp(fetchImpl),
          cache,
          scheduler: slow(),
          now: () => now,
          pauseMs: 60_000,
        })
        await expect(
          client.searchTitle('Judul lain yang belum ada di cache'),
        ).rejects.toMatchObject({
          code: 'blocked',
        })
        const asked = calls.length

        now += 1_000
        const served = client.searchTitle(T)
        expect(await settleWithin(served)).toBe('settled')
        await expect(served).resolves.toEqual(cached) // the guard is after the cache, not before it
        expect(calls).toHaveLength(asked)
      })
    })
  })

  it('paces its own requests when no scheduler is given: at least 600 ms apart', async () => {
    const stamps: number[] = []
    const { fetchImpl } = stubFetch([
      {
        match: () => true,
        respond: () => {
          stamps.push(Date.now())
          return nothing()
        },
        repeat: true,
      },
    ])
    const client = createDoajClient({ http: testHttp(fetchImpl), cache: new RetrievalCache() })
    await Promise.all([
      client.searchTitle('Judul pertama yang pendek'),
      client.searchTitle('Judul kedua yang pendek'),
    ])
    expect(stamps).toHaveLength(2)
    expect((stamps[1] as number) - (stamps[0] as number)).toBeGreaterThanOrEqual(590)
  })
})
