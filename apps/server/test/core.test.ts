import { describe, expect, it, vi } from 'vitest'
import { corePhraseQuery, createCoreClient, mapCoreWork } from '../src/clients/core.js'
import { RetrievalCache } from '../src/lib/cache.js'
import { ServiceUnavailableError } from '../src/lib/http.js'
import { leadingWords } from '../src/lib/lead-words.js'
import { Scheduler } from '../src/lib/scheduler.js'
import { fixtureJson, ok, settleWithin, status, stubFetch, testHttp } from './helpers.js'

const instant = () => new Scheduler({ maxConcurrent: 5, minIntervalMs: 0 })
const BASE = 'https://api.core.ac.uk/v3/search/works/'
const KEY = 'sekret-123'

const T = 'Klasifikasi penyakit diabetes menggunakan algoritma naivebayes'
/** Longer than six words, so a shorter second search is possible. */
const LONG =
  'Analisis Perbandingan Algoritma Klasifikasi Pada Data Penyakit Diabetes Di Puskesmas Jember'
const LONG_SHORT = 'Analisis Perbandingan Algoritma Klasifikasi Pada Data'

const hitPage = () => fixtureJson<{ results: Record<string, unknown>[] }>('core-search-jember.json')
const hit = () => hitPage().results[0] as Record<string, unknown>
const hitBody = () => ok(hitPage())
/** CORE answers an invented title with other works, not with an empty list: see the recorded page. */
const invented = () => ok(fixtureJson('core-search-nomatch.json'))
/** An answer with no result, in the shape CORE gives (the recorded answers hold more keys). */
const empty = () => ok({ totalHits: 0, limit: 5, offset: 0, results: [] })

/** The query a recorded request carried, decoded: only this part of the URL can hold user text. */
const queryOf = (url: string) => {
  const m = new RegExp(`^${BASE.replace(/[.]/g, '\\.')}\\?q=([^&]+)&limit=5$`).exec(url)
  expect(m, `unexpected CORE URL shape: ${url}`).not.toBeNull()
  return decodeURIComponent((m as RegExpExecArray)[1] as string)
}

/** A copy of the recorded hit with some fields changed. `undefined` removes a field. */
function withWork(over: Record<string, unknown>): unknown {
  const item = structuredClone(hit())
  for (const [k, v] of Object.entries(over)) {
    if (v === undefined) delete item[k]
    else item[k] = v
  }
  return item
}

describe('mapCoreWork on a recorded hit', () => {
  it('reads the Jember thesis: a repository work has no venue, volume, issue, pages or DOI', () => {
    expect(mapCoreWork(hit())).toEqual({
      source: 'core',
      doi: null,
      // CORE's own display link for this work is https://core.ac.uk/works/302891963 (see below).
      url: 'https://core.ac.uk/works/302891963',
      title: T,
      authors: ['Mandalika'],
      authorsFull: ['Edwin Arizal Mandalika'],
      year: 2024,
      venue: null,
      volume: null,
      issue: null,
      pages: null,
    })
  })

  it('builds the work address from the id, and CORE\x27s own display link is the same address', () => {
    // If CORE changes where a work lives, this fails first instead of the About page linking nowhere.
    for (const item of [
      ...hitPage().results,
      ...fixtureJson<{ results: Record<string, unknown>[] }>('core-search-nomatch.json').results,
    ]) {
      const display = (item.links as { type: string; url: string }[]).find(
        (l) => l.type === 'display',
      )
      expect(mapCoreWork(item)?.url).toBe(display?.url)
    }
  })

  it('has the shape the reader depends on: authors are objects with a name, id and year are numbers', () => {
    // If CORE changes any of these, this fails first and says why, instead of a silent null in production.
    for (const item of hitPage().results) {
      const work = item as { authors: { name: unknown }[]; yearPublished: unknown; id: unknown }
      expect(work.authors.every((a) => typeof a.name === 'string')).toBe(true)
      expect(typeof work.yearPublished).toBe('number')
      expect(typeof work.id).toBe('number')
    }
  })

  it('reads every hit of the recorded page, and CORE does not repeat what the recorder cut', () => {
    const page = hitPage()
    expect(page.results).toHaveLength(5)
    for (const item of page.results) {
      expect(mapCoreWork(item)).not.toBeNull()
      for (const cut of ['fullText', 'abstract', 'references', 'outputs', 'sourceFulltextUrls']) {
        expect(item).not.toHaveProperty(cut)
      }
    }
  })

  it('reads a work that has a DOI and an empty publishedDate', () => {
    const withDoi = hitPage().results[2]
    expect(mapCoreWork(withDoi)).toMatchObject({
      doi: '10.31294/inf.v10i2.15989',
      authors: ['Nurussakinah', 'Faisal'],
      authorsFull: ['Nurussakinah Nurussakinah', 'Muhammad Faisal'],
      year: 2023,
    })
    // Some works have an empty publishedDate, so the year can only come from yearPublished.
    expect(withDoi?.publishedDate).toBe('')
  })

  it('does not use documentType: the recorded thesis is typed as a review', () => {
    expect(hit().documentType).toBe('review')
    expect(mapCoreWork(hit())).toMatchObject({ source: 'core' })
  })

  it('reads the five loosely related works that CORE gives for an invented title', () => {
    const page = fixtureJson<{ results: Record<string, unknown>[]; totalHits: number }>(
      'core-search-nomatch.json',
    )
    expect(page.totalHits).toBeGreaterThan(1000) // the search is loose: nothing "matches" nothing
    expect(page.results).toHaveLength(5)
    for (const item of page.results) {
      const record = mapCoreWork(item)
      expect(record).not.toBeNull()
      // Deciding that these are not the cited work is the job of the title match, not of this reader.
      expect(record?.title.toLowerCase()).not.toContain('universitas contoh')
    }
  })
})

describe('mapCoreWork fields', () => {
  describe('year', () => {
    it('is yearPublished, as a number or as text', () => {
      expect(mapCoreWork(withWork({ yearPublished: 2019 }))).toMatchObject({ year: 2019 })
      expect(mapCoreWork(withWork({ yearPublished: ' 2019 ' }))).toMatchObject({ year: 2019 })
    })

    it('is the first four digits of publishedDate when yearPublished gives none', () => {
      for (const yearPublished of [undefined, null, 0, 24, 20240, 'x', '', { y: 2024 }]) {
        expect(
          mapCoreWork(withWork({ yearPublished, publishedDate: '2021-06-30T00:00:00' })),
        ).toMatchObject({ year: 2021 })
      }
    })

    it('reads the recorded publishedDate, with its time zone, when yearPublished is gone', () => {
      expect(hit().publishedDate).toBe('2024-04-06T01:00:00+01:00')
      expect(mapCoreWork(withWork({ yearPublished: undefined }))).toMatchObject({ year: 2024 })
    })

    it('does not let yearPublished lose to publishedDate when both are there', () => {
      expect(
        mapCoreWork(withWork({ yearPublished: 2024, publishedDate: '2021-06-30T00:00:00' })),
      ).toMatchObject({ year: 2024 })
    })

    it.each([
      ['neither field', undefined, undefined],
      ['a date that does not start with four digits', undefined, 'June 2021'],
      ['a date that is not text', undefined, 20210630],
      ['a short date', undefined, '21-06'],
      ['an empty date', '', ''],
    ])('is null for %s', (_name, yearPublished, publishedDate) => {
      expect(mapCoreWork(withWork({ yearPublished, publishedDate }))).toMatchObject({
        year: null,
      })
    })
  })

  describe('doi', () => {
    it('is kept when it is a DOI, and a doi.org address is stripped', () => {
      expect(mapCoreWork(withWork({ doi: '10.1234/Abc.5' }))).toMatchObject({
        doi: '10.1234/Abc.5',
      })
      expect(mapCoreWork(withWork({ doi: ' https://doi.org/10.1234/Abc.5 ' }))).toMatchObject({
        doi: '10.1234/Abc.5',
      })
      expect(mapCoreWork(withWork({ doi: 'http://dx.doi.org/10.1234/Abc.5' }))).toMatchObject({
        doi: '10.1234/Abc.5',
      })
    })

    it.each([
      ['null', null],
      ['a missing field', undefined],
      ['an empty string', ''],
      ['something that is not a DOI', 'see the repository'],
      ['a number', 12345],
    ])('is null for %s', (_name, doi) => {
      expect(mapCoreWork(withWork({ doi }))).toMatchObject({ doi: null })
    })
  })

  describe('url', () => {
    it('is the work page on CORE, which is the provenance link, built from a numeric id', () => {
      expect(mapCoreWork(withWork({ id: '123456789' }))).toMatchObject({
        url: 'https://core.ac.uk/works/123456789',
      })
      expect(mapCoreWork(withWork({ id: 123456789 }))).toMatchObject({
        url: 'https://core.ac.uk/works/123456789',
      })
    })

    it.each([
      ['no id', undefined],
      ['an id with something other than digits', '12/../34'],
      ['an id that is an address', 'https://example.org/x'],
      ['an empty id', ''],
      ['an id that is an object', { n: 1 }],
    ])('is null for %s: an address is never built from anything else', (_name, id) => {
      expect(mapCoreWork(withWork({ id }))).toMatchObject({ url: null })
    })
  })

  it('has no venue, volume, issue or pages, whatever CORE says about journals', () => {
    const record = mapCoreWork(
      withWork({
        journals: [{ title: 'Jurnal X', identifiers: ['1234-5678'] }],
        publisher: 'Universitas Contoh',
        dataProviders: [{ name: 'Repository Universitas Contoh' }],
        volume: '12',
        issue: '3',
        pages: '1-9',
      }),
    )
    expect(record).toMatchObject({ venue: null, volume: null, issue: null, pages: null })
  })

  it('does not use documentType, which cannot be trusted', () => {
    const base = mapCoreWork(withWork({ documentType: undefined }))
    for (const documentType of ['thesis', 'review', 'research', 'unknown', null, 'x']) {
      expect(mapCoreWork(withWork({ documentType }))).toEqual(base)
    }
  })

  describe('authors', () => {
    it('reads "Family, Given" and plain order the same way the other clients do', () => {
      const authors = [{ name: 'Siti Nurhayati' }, { name: 'Doe, Jane' }, { name: 'Rasna' }]
      expect(mapCoreWork(withWork({ authors }))).toMatchObject({
        authors: ['Nurhayati', 'Doe', 'Rasna'],
        authorsFull: ['Siti Nurhayati', 'Jane Doe', 'Rasna'],
      })
    })

    it('skips an author without a readable name, and gives none when there is no list', () => {
      const authors = [
        { name: 'Rasna' },
        { affiliation: 'Universitas X' },
        { name: '  ' },
        'Jusmawati',
        null,
      ]
      expect(mapCoreWork(withWork({ authors }))).toMatchObject({
        authors: ['Rasna'],
        authorsFull: ['Rasna'],
      })
      expect(mapCoreWork(withWork({ authors: undefined }))).toMatchObject({
        authors: [],
        authorsFull: [],
      })
      expect(mapCoreWork(withWork({ authors: 'Rasna' }))).toMatchObject({ authors: [] })
    })
  })

  describe('title', () => {
    it.each([
      ['a missing title', withWork({ title: undefined })],
      ['an empty title', withWork({ title: '  ' })],
      ['a title that is not text', withWork({ title: 42 })],
      ['a null title', withWork({ title: null })],
      ['something that is not an object', 'x'],
      ['a list', [hit()]],
      ['null', null],
    ])('is null for %s', (_name, item) => {
      expect(mapCoreWork(item)).toBeNull()
    })

    it('has markup taken out of it', () => {
      expect(mapCoreWork(withWork({ title: 'Efek <i>in vitro</i> &amp; lainnya' }))).toMatchObject({
        title: 'Efek in vitro & lainnya',
      })
    })
  })
})

describe('corePhraseQuery', () => {
  it('asks for the title as one phrase in the title field', () => {
    expect(corePhraseQuery('Judul yang biasa')).toBe('title:"Judul yang biasa"')
  })

  it('takes out quotes and backslashes, which would end the phrase, and tidies the spaces', () => {
    expect(corePhraseQuery('He said "hi" \\ AND x:(y)')).toBe('title:"He said hi AND x:(y)"')
  })

  it('cuts a long title to 300 characters, without leaving a space at the end', () => {
    const long = `${'a'.repeat(299)} bbbb`
    expect(corePhraseQuery(long)).toBe(`title:"${'a'.repeat(299)}"`)
    expect(corePhraseQuery('x'.repeat(500))).toBe(`title:"${'x'.repeat(300)}"`)
  })
})

describe('CORE client', () => {
  function make(
    rules: Parameters<typeof stubFetch>[0],
    extra: { apiKey?: string; now?: () => number; pauseMs?: number } = {},
  ) {
    const { fetchImpl, calls } = stubFetch(rules)
    const client = createCoreClient({
      http: testHttp(fetchImpl),
      cache: new RetrievalCache(),
      scheduler: instant(),
      ...extra,
    })
    return { client, calls }
  }

  const headersOf = (call: { init: RequestInit | undefined } | undefined) =>
    (call?.init?.headers ?? {}) as Record<string, string>

  it('asks for five hits with the title as a phrase, and puts nothing but the title in the URL', async () => {
    const { client, calls } = make([{ match: () => true, respond: hitBody }])
    const found = await client.searchTitle(T)

    expect(found.length).toBeGreaterThan(0)
    expect(found[0]).toMatchObject({ source: 'core', venue: null })
    expect(calls).toHaveLength(1)
    // The trailing slash after /works is required: without it CORE answers 301.
    expect(calls[0]?.url).toBe(`${BASE}?q=${encodeURIComponent(`title:"${T}"`)}&limit=5`)
    expect(queryOf(calls[0]?.url as string)).toBe(`title:"${T}"`)
  })

  it('keeps a user title with quotes inside one phrase, so it cannot add terms to the query', async () => {
    const { client, calls } = make([{ match: () => true, respond: empty, repeat: true }])
    await client.searchTitle('Ada "kutipan" \\ dan OR yearPublished:1900')
    expect(queryOf(calls[0]?.url as string)).toBe('title:"Ada kutipan dan OR yearPublished:1900"')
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

  describe('the API key', () => {
    it('sends no authorization header without a key', async () => {
      const { client, calls } = make([{ match: () => true, respond: hitBody }])
      await client.searchTitle(T)
      const headers = headersOf(calls[0])
      expect(Object.keys(headers).map((k) => k.toLowerCase())).not.toContain('authorization')
    })

    it('sends none for a key that is only spaces', async () => {
      const { client, calls } = make([{ match: () => true, respond: hitBody }], { apiKey: '   ' })
      await client.searchTitle(T)
      expect(Object.keys(headersOf(calls[0])).map((k) => k.toLowerCase())).not.toContain(
        'authorization',
      )
    })

    it('sends the key as a bearer token, in the header and nowhere else', async () => {
      const { client, calls } = make([{ match: () => true, respond: hitBody, repeat: true }], {
        apiKey: KEY,
      })
      await client.searchTitle(T)
      await client.searchTitle(LONG)

      expect(calls.length).toBeGreaterThan(0)
      for (const call of calls) {
        const headers = headersOf(call)
        expect(headers.authorization).toBe(`Bearer ${KEY}`)
        // Of all the headers, the key is in this one only.
        expect(Object.entries(headers).filter(([, v]) => v.includes(KEY))).toEqual([
          ['authorization', `Bearer ${KEY}`],
        ])
        // Not in the URL, as a query parameter or in any other way.
        expect(call.url).not.toContain(KEY)
        expect(call.url).not.toMatch(/api_?key|authorization|bearer/i)
        // Not in the rest of the request either.
        expect(JSON.stringify({ ...call.init, headers: undefined })).not.toContain(KEY)
      }
    })

    it('trims the key before it is sent', async () => {
      const { client, calls } = make([{ match: () => true, respond: hitBody }], {
        apiKey: `  ${KEY}\n`,
      })
      await client.searchTitle(T)
      expect(headersOf(calls[0]).authorization).toBe(`Bearer ${KEY}`)
    })

    it.each([
      ['a 401', () => status(401, 'bad key')],
      ['a 403', () => status(403, 'Forbidden')],
      ['a 429', () => status(429, 'slow down')],
      ['a 503', () => status(503, 'busy')],
      ['a page that is not JSON', () => ok('<html>Maintenance</html>')],
      ['an empty object', () => ok({})],
      ['a result that cannot be read', () => ok({ results: [{ id: 1 }] })],
    ])('never puts the key, the URL or the title in the message of %s', async (_name, respond) => {
      const { client, calls } = make([{ match: () => true, respond, repeat: true }], {
        apiKey: KEY,
      })
      const err = (await client.searchTitle(T).catch((e: unknown) => e)) as Error
      expect(err).toBeInstanceOf(ServiceUnavailableError)
      expect(err.message).toMatch(/^core unavailable \(/)
      expect(calls.length).toBeGreaterThan(0)
      for (const leak of [KEY, 'Bearer', 'http', 'core.ac.uk', 'title:', 'Klasifikasi', 'naive']) {
        expect(err.message).not.toContain(leak)
      }
      expect(JSON.stringify(err)).not.toContain(KEY)
      expect(String(err.stack ?? '')).not.toContain(KEY)
    })
  })

  describe('a shorter second search', () => {
    it('uses the first six words when the whole title finds nothing', async () => {
      const { client, calls } = make([
        { match: (u) => decodeURIComponent(u).includes('Puskesmas'), respond: empty },
        { match: (u) => !decodeURIComponent(u).includes('Puskesmas'), respond: hitBody },
      ])
      const found = await client.searchTitle(LONG)
      expect(calls).toHaveLength(2)
      expect(leadingWords(LONG, 6)).toBe(LONG_SHORT)
      expect(queryOf(calls[1]?.url as string)).toBe(`title:"${LONG_SHORT}"`)
      expect(found.length).toBeGreaterThan(0)
    })

    it('is not made when the whole title already found something', async () => {
      const { client, calls } = make([{ match: () => true, respond: hitBody, repeat: true }])
      await client.searchTitle(LONG)
      expect(calls).toHaveLength(1)
    })

    it('is not made when CORE gives other works for an invented title, which is what it does', async () => {
      const { client, calls } = make([{ match: () => true, respond: invented, repeat: true }])
      const found = await client.searchTitle(LONG)
      // Whether any of them is the cited work is for the title match to decide, not for this client.
      expect(found).toHaveLength(5)
      expect(calls).toHaveLength(1)
    })

    it('is not made for a title of six words or fewer, which has nothing to cut', async () => {
      const { client, calls } = make([{ match: () => true, respond: empty, repeat: true }])
      expect(await client.searchTitle('Dampak Media Sosial Prestasi Belajar Mahasiswa')).toEqual([])
      expect(calls).toHaveLength(1)
    })

    it('gives an empty list when neither search finds anything', async () => {
      const { client, calls } = make([{ match: () => true, respond: empty, repeat: true }])
      expect(await client.searchTitle(LONG)).toEqual([])
      expect(calls).toHaveLength(2)
    })

    it('sends the key with the second search too', async () => {
      const { client, calls } = make([{ match: () => true, respond: empty, repeat: true }], {
        apiKey: KEY,
      })
      await client.searchTitle(LONG)
      expect(calls).toHaveLength(2)
      expect(headersOf(calls[1]).authorization).toBe(`Bearer ${KEY}`)
      expect(calls[1]?.url).not.toContain(KEY)
    })
  })

  describe('failures are failures, never an empty answer', () => {
    it.each([
      ['a 401', () => status(401, 'bad key'), 'bad_response'],
      ['a 403', () => status(403, 'Forbidden'), 'blocked'],
      ['a 429', () => status(429, 'slow down'), 'rate_limited'],
      ['a 503', () => status(503, 'busy'), 'server_error'],
      ['a 404', () => status(404, 'not found'), 'bad_response'],
      ['an HTML page with status 200', () => ok('<html>Maintenance</html>'), 'bad_response'],
      ['an empty object', () => ok({}), 'bad_response'],
      ['JSON null', () => ok('null'), 'bad_response'],
      ['results that is not a list', () => ok({ totalHits: 1, results: 'x' }), 'bad_response'],
      ['results that is an object', () => ok({ totalHits: 1, results: {} }), 'bad_response'],
      [
        'a list holding something unreadable',
        () => ok({ totalHits: 2, results: [hit(), { id: 'x' }] }),
        'bad_response',
      ],
    ])('throws ServiceUnavailableError for %s', async (_name, respond, code) => {
      const { client } = make([{ match: () => true, respond, repeat: true }])
      await expect(client.searchTitle(T)).rejects.toMatchObject({ service: 'core', code })
      await expect(client.searchTitle(T)).rejects.toBeInstanceOf(ServiceUnavailableError)
    })

    it('does not make an unreadable second search look like an empty one', async () => {
      const { client } = make([
        { match: (u) => decodeURIComponent(u).includes('Puskesmas'), respond: empty },
        { match: () => true, respond: () => ok({}) },
      ])
      await expect(client.searchTitle(LONG)).rejects.toMatchObject({
        service: 'core',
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
        { now: () => now, pauseMs: 60_000 },
      )
      await expect(client.searchTitle(T)).rejects.toBeInstanceOf(ServiceUnavailableError)
      now += 60_001
      expect((await client.searchTitle(T)).length).toBeGreaterThan(0)
      expect(calls).toHaveLength(2)
    })
  })

  describe('pause after a failure', () => {
    it('stops asking CORE for pauseMs, answering at once with the same kind of failure', async () => {
      let now = 1_000
      const { client, calls } = make(
        [{ match: () => true, respond: () => status(403, 'Forbidden'), repeat: true }],
        { now: () => now, pauseMs: 60_000 },
      )
      await expect(client.searchTitle(T)).rejects.toMatchObject({ code: 'blocked' })
      const asked = calls.length

      now += 59_000
      await expect(
        client.searchTitle('Judul lain sama sekali tentang hal yang berbeda'),
      ).rejects.toMatchObject({ service: 'core', code: 'blocked' })
      expect(calls).toHaveLength(asked) // no request went out
    })

    it('lasts ten minutes when pauseMs is not given, which is how long CORE locks a client out', async () => {
      let now = 1_000
      const { client, calls } = make(
        [
          { match: () => true, respond: () => status(403, 'Forbidden') },
          { match: () => true, respond: empty, repeat: true },
        ],
        { now: () => now },
      )
      await expect(client.searchTitle(T)).rejects.toMatchObject({ code: 'blocked' })
      const asked = calls.length

      now = 1_000 + 9 * 60_000 // nine minutes after the failure: still turned away
      await expect(client.searchTitle('Judul kedua yang berbeda')).rejects.toMatchObject({
        service: 'core',
        code: 'blocked',
      })
      now = 1_000 + 600_000 - 1 // one millisecond short of ten minutes
      await expect(client.searchTitle('Judul ketiga yang berbeda')).rejects.toMatchObject({
        code: 'blocked',
      })
      expect(calls).toHaveLength(asked) // no request went out

      now = 1_000 + 600_000 // ten minutes after the failure: the request goes out
      expect(await client.searchTitle('Judul keempat yang berbeda')).toEqual([])
      expect(calls).toHaveLength(asked + 1)
    })

    it('starts after an answer that has the wrong shape, as well as after a refusal', async () => {
      const { client, calls } = make([{ match: () => true, respond: () => ok({}), repeat: true }])
      await expect(client.searchTitle(T)).rejects.toMatchObject({ code: 'bad_response' })
      const asked = calls.length
      await expect(client.searchTitle('Judul kedua yang berbeda')).rejects.toMatchObject({
        service: 'core',
        code: 'bad_response',
      })
      expect(calls).toHaveLength(asked)
    })

    it('asks again once pauseMs has passed', async () => {
      let now = 1_000
      const { client, calls } = make(
        [
          { match: () => true, respond: () => status(403, 'Forbidden') },
          { match: () => true, respond: empty, repeat: true },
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
          { match: () => true, respond: empty, repeat: true },
        ],
        { now: () => now, pauseMs: 60_000 },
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
      expect((await client.searchTitle(T)).length).toBeGreaterThan(0) // cached
      await expect(client.searchTitle('Judul lain yang belum ada di cache')).rejects.toBeInstanceOf(
        ServiceUnavailableError,
      )
      now += 5_000
      expect((await client.searchTitle(T)).length).toBeGreaterThan(0) // the pause does not hide the cache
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
      const client = createCoreClient({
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
          reason: { service: 'core', code: 'blocked' },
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
        const client = createCoreClient({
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
        await expect(second).rejects.toMatchObject({ service: 'core', code: 'blocked' })
        expect(calls).toHaveLength(asked) // no request went out
      })

      it('still serves a cached title during the pause, without waiting for its turn', async () => {
        const cache = new RetrievalCache()
        const warm = stubFetch([{ match: () => true, respond: hitBody }])
        const cached = await createCoreClient({
          http: testHttp(warm.fetchImpl),
          cache,
          scheduler: instant(),
        }).searchTitle(T)
        expect(cached.length).toBeGreaterThan(0)

        let now = 1_000
        const { fetchImpl, calls } = forbidden()
        const client = createCoreClient({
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

  describe('pacing', () => {
    it('uses the scheduler it is given instead of its own default', async () => {
      const stamps: number[] = []
      const { fetchImpl } = stubFetch([
        {
          match: () => true,
          respond: () => {
            stamps.push(Date.now())
            return empty()
          },
          repeat: true,
        },
      ])
      const client = createCoreClient({
        http: testHttp(fetchImpl),
        cache: new RetrievalCache(),
        scheduler: new Scheduler({ maxConcurrent: 1, minIntervalMs: 30 }),
      })
      // With the default gap this test would wait twenty seconds.
      await Promise.all([
        client.searchTitle('Judul pertama yang pendek'),
        client.searchTitle('Judul kedua yang pendek'),
      ])
      expect(stamps).toHaveLength(2)
      expect((stamps[1] as number) - (stamps[0] as number)).toBeGreaterThanOrEqual(25)
    })

    // Fake timers, so the default gap is checked without waiting for it.
    it.each([
      ['with a key', KEY, 6_000],
      ['with a key that has spaces around it', `  ${KEY}\n`, 6_000],
      ['without a key', undefined, 20_000],
      ['with a key that is only spaces', '   ', 20_000],
    ])(
      'sends the second of two searches only after the default gap, %s',
      async (_name, apiKey, gapMs) => {
        vi.useFakeTimers()
        try {
          const { fetchImpl, calls } = stubFetch([
            { match: () => true, respond: empty, repeat: true },
          ])
          const client = createCoreClient({
            http: testHttp(fetchImpl),
            cache: new RetrievalCache(),
            apiKey,
          })
          const both = Promise.all([
            client.searchTitle('Judul pertama yang pendek'),
            client.searchTitle('Judul kedua yang pendek'),
          ])
          await vi.advanceTimersByTimeAsync(0)
          expect(calls).toHaveLength(1) // the first goes at once
          await vi.advanceTimersByTimeAsync(gapMs - 1)
          expect(calls).toHaveLength(1) // not yet: one millisecond short of the gap
          await vi.advanceTimersByTimeAsync(1)
          expect(calls).toHaveLength(2)
          await both
        } finally {
          vi.useRealTimers()
        }
      },
    )

    it('sends one request at a time by default', async () => {
      vi.useFakeTimers()
      try {
        let release: () => void = () => {}
        const gate = new Promise<void>((resolve) => (release = resolve))
        const { fetchImpl, calls } = stubFetch([
          {
            match: () => true,
            respond: async () => {
              await gate
              return empty()
            },
            repeat: true,
          },
        ])
        const client = createCoreClient({
          http: testHttp(fetchImpl),
          cache: new RetrievalCache(),
          apiKey: KEY,
        })
        const both = Promise.all([
          client.searchTitle('Judul pertama yang pendek'),
          client.searchTitle('Judul kedua yang pendek'),
        ])
        await vi.advanceTimersByTimeAsync(60_000) // far beyond the gap, first answer still pending
        expect(calls).toHaveLength(1)
        release()
        await vi.advanceTimersByTimeAsync(6_000)
        expect(calls).toHaveLength(2)
        await both
      } finally {
        vi.useRealTimers()
      }
    })
  })
})
