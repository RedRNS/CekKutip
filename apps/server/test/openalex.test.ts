import { describe, expect, it } from 'vitest'
import { createOpenAlexClient, mapOpenAlexWork } from '../src/clients/openalex.js'
import { RetrievalCache } from '../src/lib/cache.js'
import { Scheduler } from '../src/lib/scheduler.js'
import { fixtureText, ok, stubFetch, testHttp } from './helpers.js'
import type { Rule } from './helpers.js'

function setup(rules: Rule[]) {
  const { fetchImpl, calls } = stubFetch(rules)
  const client = createOpenAlexClient({
    http: testHttp(fetchImpl),
    cache: new RetrievalCache(),
    scheduler: new Scheduler({ maxConcurrent: 5, minIntervalMs: 0 }),
  })
  return { client, calls }
}

describe('mapOpenAlexWork: is_retracted', () => {
  const work = (over: Record<string, unknown>) => mapOpenAlexWork({ title: 'T', ...over })

  it('reads is_retracted: true, with no date and no notice (OpenAlex has neither)', () => {
    expect(work({ is_retracted: true })?.retraction).toEqual({
      source: 'openalex',
      date: null,
      noticeDoi: null,
    })
  })

  it('says nothing for false, a missing field, or a value that is not exactly the boolean true', () => {
    for (const value of [false, undefined, null, 'true', 1, 'yes', [true], {}]) {
      const r = work({ is_retracted: value })
      expect(r, String(value)).not.toHaveProperty('retraction')
      expect(r).toEqual(work({}))
    }
  })
})

describe('OpenAlexClient.searchTitle: retraction', () => {
  it('asks for is_retracted', async () => {
    const { client, calls } = setup([{ match: () => true, respond: () => ok({ results: [] }) }])
    await client.searchTitle('Any title')
    expect(new URL(calls[0]?.url as string).searchParams.get('select')).toContain('is_retracted')
  })

  it('maps the recorded answer for a retracted work (asked with filter=is_retracted:true)', async () => {
    const { client } = setup([
      { match: () => true, respond: () => ok(fixtureText('openalex-search-retracted.json')) },
    ])
    const found = await client.searchTitle('Ileal-lymphoid-nodular hyperplasia')
    expect(found).toHaveLength(1)
    expect(found[0]).toMatchObject({
      source: 'openalex',
      doi: '10.1016/s0140-6736(97)11096-0',
      retraction: { source: 'openalex', date: null, noticeDoi: null },
    })
  })

  it('gives no retraction to the works of an answer recorded before the field was asked for', async () => {
    const { client } = setup([
      { match: () => true, respond: () => ok(fixtureText('openalex-search-walters.json')) },
    ])
    const found = await client.searchTitle('Fabrication and errors in the bibliographic citations')
    expect(found.length).toBeGreaterThan(0)
    expect(found.every((r) => !('retraction' in r))).toBe(true)
  })
})
