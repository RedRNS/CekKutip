import { describe, expect, it } from 'vitest'
import {
  CheckRequestSchema,
  DOI_PATTERN,
  MatchedRecordSchema,
  ParsedReferenceSchema,
  StreamEventSchema,
} from './index.js'

const parsed = {
  raw: 'x',
  authors: ['Walters'],
  hasEtAl: false,
  year: 2021,
  title: 'T',
  venue: null,
  volume: null,
  issue: null,
  pages: null,
  doi: null,
  type: 'journal_article',
  parseMode: 'regex',
}

describe('shared schemas', () => {
  it('accepts a valid DOI and rejects a malformed one', () => {
    expect(DOI_PATTERN.test('10.1038/s41598-023-41032-5')).toBe(true)
    expect(DOI_PATTERN.test('doi:10.1038/x')).toBe(false)
    expect(ParsedReferenceSchema.safeParse({ ...parsed, doi: 'not-a-doi' }).success).toBe(false)
    expect(ParsedReferenceSchema.safeParse(parsed).success).toBe(true)
  })

  it('accepts DOAJ and CORE as record sources and rejects an unknown one', () => {
    const record = {
      source: 'crossref',
      doi: null,
      url: null,
      title: 'T',
      authors: [],
      year: null,
      venue: null,
      volume: null,
      issue: null,
      pages: null,
    }
    for (const source of ['crossref', 'openalex', 'datacite', 'garuda', 'doaj', 'core']) {
      expect(MatchedRecordSchema.safeParse({ ...record, source }).success).toBe(true)
    }
    expect(MatchedRecordSchema.safeParse({ ...record, source: 'dblp' }).success).toBe(false)
  })

  it('accepts a retraction on a record, with or without its date and notice, and rejects a bad one', () => {
    const record = {
      source: 'crossref',
      doi: null,
      url: null,
      title: 'T',
      authors: [],
      year: null,
      venue: null,
      volume: null,
      issue: null,
      pages: null,
    }
    const retraction = { source: 'crossref', date: '2010-02-06', noticeDoi: '10.1016/s0140-6736(10)60175-4' }
    expect(MatchedRecordSchema.safeParse(record).success).toBe(true)
    expect(MatchedRecordSchema.safeParse({ ...record, retraction }).success).toBe(true)
    const bare = { source: 'openalex', date: null, noticeDoi: null }
    expect(MatchedRecordSchema.safeParse({ ...record, retraction: bare }).success).toBe(true)
    expect(MatchedRecordSchema.safeParse({ ...record, retraction: { ...retraction, source: 'garuda' } }).success).toBe(false)
    expect(MatchedRecordSchema.safeParse({ ...record, retraction: { date: null, noticeDoi: null } }).success).toBe(false)
  })

  it('defaults parseMode to llm', () => {
    const r = CheckRequestSchema.parse({ references: ['a'] })
    expect(r.options.parseMode).toBe('llm')
  })

  it('discriminates stream events', () => {
    expect(StreamEventSchema.safeParse({ type: 'started', total: 3 }).success).toBe(true)
    expect(StreamEventSchema.safeParse({ type: 'nope' }).success).toBe(false)
  })
})
