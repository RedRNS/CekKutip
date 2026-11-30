import { describe, expect, it } from 'vitest'
import type { MatchedRecord, ParsedReference, ReferenceResult } from './index.js'
import { resultNotes } from './notes.js'

const parsed = (over: Partial<ParsedReference> = {}): ParsedReference => ({
  raw: 'x',
  authors: ['Walters', 'Wilder'],
  hasEtAl: false,
  year: 2023,
  title: 'Fabrication and errors',
  venue: null,
  volume: null,
  issue: null,
  pages: null,
  doi: null,
  type: 'journal_article',
  parseMode: 'regex',
  ...over,
})

const record = (over: Partial<MatchedRecord> = {}): MatchedRecord => ({
  source: 'crossref',
  doi: '10.1038/s41598-023-41032-5',
  url: null,
  title: 'Fabrication and errors',
  authors: ['Walters', 'Wilder'],
  year: 2023,
  venue: 'Scientific Reports',
  volume: null,
  issue: null,
  pages: null,
  ...over,
})

let next = 0
const result = (
  over: Partial<Omit<ReferenceResult, 'parsed' | 'record'>> & {
    parsed?: Partial<ParsedReference>
    record?: Partial<MatchedRecord> | null
  } = {},
): ReferenceResult => {
  const { parsed: p, record: r, ...rest } = over
  const index = next++
  return {
    index,
    raw: 'x',
    status: 'verified',
    reasons: ['verified_all_match'],
    parsed: parsed(p),
    // Each result leads to a record of its own unless a test says otherwise.
    record: r === null ? null : record({ doi: `10.1000/r${index}`, ...r }),
    comparison: [],
    scores: { title: 1, authors: 1, yearDiff: 0, venue: 0 },
    latencyMs: 1,
    ...rest,
  }
}

const notesOf = (results: ReferenceResult[]) => resultNotes(results)

describe('resultNotes: the year', () => {
  it('says so when a verified reference is a year away from the record', () => {
    const r = result({ parsed: { year: 2023 }, record: { year: 2022 } })
    expect(notesOf([r]).get(r.index)).toEqual([{ code: 'year_differs', cited: 2023, found: 2022 }])
  })

  it('says nothing when the years are the same, or when one is missing', () => {
    const same = result()
    const noCited = result({ parsed: { year: null } })
    const noFound = result({ record: { year: null } })
    expect(notesOf([same, noCited, noFound]).size).toBe(0)
  })

  it('says nothing about the year for a result that is not Verified: its own reasons say what differs', () => {
    const r = result({ status: 'mismatch', reasons: ['mismatch_authors'], parsed: { year: 2023 }, record: { year: 2022 } })
    expect(notesOf([r]).has(r.index)).toBe(false)
  })
})

describe('resultNotes: authors that were not compared', () => {
  // Matching leaves out a name with no word longer than one letter, so "Verified: authors agree" does not
  // cover it. The note says so, and which names.
  it('names an author written only as initials, for a Verified result', () => {
    const r = result({
      parsed: { authors: ['R. A. S.', 'Yamasari'] },
      record: { authors: ['S.', 'Yamasari'] },
    })
    expect(notesOf([r]).get(r.index)).toEqual([{ code: 'initials_only', names: ['R. A. S.'] }])
  })

  it('treats a lone letter, as a model may write it, the same way', () => {
    const r = result({ parsed: { authors: ['S', 'Yamasari'] }, record: { authors: ['S.', 'Yamasari'] } })
    expect(notesOf([r]).get(r.index)).toEqual([{ code: 'initials_only', names: ['S'] }])
  })

  it('lists at most three names', () => {
    const r = result({
      parsed: { authors: ['A. B.', 'C. D.', 'E. F.', 'G. H.'] },
      record: { authors: ['A', 'C', 'E', 'G'] },
    })
    expect(notesOf([r]).get(r.index)).toEqual([
      { code: 'initials_only', names: ['A. B.', 'C. D.', 'E. F.'] },
    ])
  })

  it('says nothing when every name has a word longer than one letter, or for a result that is not Verified', () => {
    const fine = result({ parsed: { authors: ['Li', 'Wang'] }, record: { authors: ['Li', 'Wang'] } })
    const mismatch = result({
      status: 'mismatch',
      reasons: ['mismatch_authors'],
      parsed: { authors: ['R. A. S.'] },
    })
    expect(notesOf([fine, mismatch]).size).toBe(0)
  })

  it('comes after the note about a short author list', () => {
    const r = result({
      parsed: { authors: ['R. A. S.'] },
      record: { authors: ['S.', 'Yamasari', 'Wei'] },
    })
    expect(notesOf([r]).get(r.index)?.map((n) => n.code)).toEqual(['authors_partial', 'initials_only'])
  })
})

describe('resultNotes: a seminar or conference paper that no index holds', () => {
  const suspect = (p: Partial<ParsedReference>, reasons: ReferenceResult['reasons'] = ['suspect_no_record_journal']) =>
    result({ status: 'suspect', reasons, record: null, parsed: p })

  it('says so for a conference paper, with no record to go on', () => {
    const r = suspect({ type: 'conference_paper', venue: 'Some Proceedings' })
    expect(notesOf([r]).get(r.index)).toEqual([{ code: 'seminar_paper' }])
  })

  it.each([
    'Prosiding Seminar Nasional Darmajaya',
    'Semin. Nas. Has. Penelit. dan Pengabdi. Masy. 2023',
    'Proceedings of the 5th International Conference',
    'Konferensi Nasional Teknologi Informasi',
    'Workshop on Machine Translation',
  ])('says so when a model took the type for an article but the venue reads like %j', (venue) => {
    const r = suspect({ type: 'journal_article', venue })
    expect(notesOf([r]).get(r.index)).toEqual([{ code: 'seminar_paper' }])
  })

  it('says nothing for an article with the name of a journal', () => {
    const r = suspect({ type: 'journal_article', venue: 'Jurnal Informatika Polinema' })
    expect(notesOf([r]).size).toBe(0)
  })

  it('says nothing when Suspect rests on another reason, or the result is not Suspect', () => {
    const doi = suspect({ type: 'conference_paper', venue: 'Some Proceedings' }, ['suspect_doi_not_found'])
    const out = result({
      status: 'out_of_index',
      reasons: ['out_of_index_type'],
      record: null,
      parsed: { type: 'conference_paper', venue: 'Some Proceedings' },
    })
    expect(notesOf([doi, out]).size).toBe(0)
  })
})

describe('resultNotes: volume, issue and pages', () => {
  it('says which of the three differ, with both values, for a Verified result', () => {
    const r = result({
      parsed: { volume: '12', issue: '3', pages: '12-18' },
      record: { volume: '13', issue: '3', pages: '12-20' },
    })
    expect(notesOf([r]).get(r.index)).toEqual([
      {
        code: 'details_differ',
        fields: [
          { field: 'volume', cited: '12', found: '13' },
          { field: 'pages', cited: '12-18', found: '12-20' },
        ],
      },
    ])
  })

  it('reads leading zeros, dashes of any length and a "pp." as the same', () => {
    const r = result({
      parsed: { volume: '06', issue: '01', pages: 'pp. 12–18' },
      record: { volume: '6', issue: '1', pages: '12-18' },
    })
    expect(notesOf([r]).size).toBe(0)
  })

  it('says nothing when either side is missing, or is not a plain number', () => {
    const rows = [
      result({ parsed: { volume: null }, record: { volume: '13' } }),
      result({ parsed: { volume: '12' }, record: { volume: null } }),
      result({ parsed: { volume: 'XII' }, record: { volume: '12' } }),
      result({ parsed: { issue: 'Special' }, record: { issue: '3' } }),
      result({ parsed: { pages: 'e35179' }, record: { pages: '14045' } }),
      result({ parsed: { pages: '12-18' }, record: { pages: 'S12-S18' } }),
    ]
    expect(notesOf(rows).size).toBe(0)
  })

  it('compares a single page, and a last page only when both have as many digits', () => {
    const same = result({ parsed: { pages: '14045' }, record: { pages: '14045' } })
    const other = result({ parsed: { pages: '14045' }, record: { pages: '14046' } })
    // "123-8" is "123-128" written short, so it is not a difference.
    const short = result({ parsed: { pages: '123-8' }, record: { pages: '123-128' } })
    const last = result({ parsed: { pages: '123-128' }, record: { pages: '123-129' } })
    const out = notesOf([same, other, short, last])
    expect(out.has(same.index)).toBe(false)
    expect(out.has(short.index)).toBe(false)
    expect(out.get(other.index)).toEqual([
      { code: 'details_differ', fields: [{ field: 'pages', cited: '14045', found: '14046' }] },
    ])
    expect(out.get(last.index)).toEqual([
      { code: 'details_differ', fields: [{ field: 'pages', cited: '123-128', found: '123-129' }] },
    ])
  })

  it('says nothing for a result that is not Verified: its own reasons say what differs', () => {
    const r = result({
      status: 'mismatch',
      reasons: ['mismatch_year'],
      parsed: { volume: '12' },
      record: { volume: '13' },
    })
    expect(notesOf([r]).has(r.index)).toBe(false)
  })

  it('comes after the notes about the year and the authors', () => {
    const r = result({
      parsed: { year: 2023, authors: ['Wei'], volume: '12' },
      record: { year: 2022, authors: ['Wei', 'Wang'], volume: '13' },
    })
    expect(notesOf([r]).get(r.index)?.map((n) => n.code)).toEqual([
      'year_differs',
      'authors_partial',
      'details_differ',
    ])
  })
})

describe('resultNotes: how many authors are written', () => {
  it('says so when fewer authors are written than the record has, and there is no "et al."', () => {
    const r = result({
      parsed: { authors: ['Wei'] },
      record: { authors: ['Wei', 'Wang', 'Schuurmans', 'Bosma'] },
    })
    expect(notesOf([r]).get(r.index)).toEqual([{ code: 'authors_partial', cited: 1, found: 4 }])
  })

  it('says nothing with "et al.", with every author written, or with none written', () => {
    const etAl = result({ parsed: { authors: ['Wei'], hasEtAl: true }, record: { authors: ['Wei', 'Wang', 'Bosma'] } })
    const all = result({ parsed: { authors: ['Wei', 'Wang'] }, record: { authors: ['Wei', 'Wang'] } })
    const none = result({ parsed: { authors: [] }, record: { authors: ['Wei', 'Wang'] } })
    expect(notesOf([etAl, all, none]).size).toBe(0)
  })

  it('does not count a long list that APA 7 shortens to 20 names as a short one', () => {
    const names = Array.from({ length: 20 }, (_, i) => `Author${i}`)
    const long = result({ parsed: { authors: names }, record: { authors: [...names, 'More', 'Others'] } })
    expect(notesOf([long]).has(long.index)).toBe(false)
  })

  it('says nothing for a result that is not Verified, or has no record', () => {
    const mismatch = result({ status: 'mismatch', reasons: ['mismatch_authors'], parsed: { authors: ['Wei'] }, record: { authors: ['Wei', 'Wang'] } })
    const none = result({ status: 'out_of_index', reasons: ['out_of_index_type'], parsed: { authors: ['Wei'] }, record: null })
    expect(notesOf([mismatch, none]).size).toBe(0)
  })
})

describe('resultNotes: two references, one record', () => {
  it('tells each of them about the other, by the numbers shown (from 1)', () => {
    next = 0
    const a = result({ record: { doi: '10.52202/068431-1800' } })
    const b = result({ record: { doi: '10.9999/other' } })
    const c = result({ record: { doi: '10.52202/068431-1800' } })
    const notes = notesOf([a, b, c])
    expect(notes.get(a.index)).toEqual([{ code: 'same_record', others: [3] }])
    expect(notes.get(c.index)).toEqual([{ code: 'same_record', others: [1] }])
    expect(notes.has(b.index)).toBe(false)
  })

  it('lists every other reference when there are three', () => {
    next = 0
    const rs = [0, 1, 2].map(() => result({ record: { doi: '10.1000/x' } }))
    expect(notesOf(rs).get(1)).toEqual([{ code: 'same_record', others: [1, 3] }])
  })

  it('takes a DOI written in capitals or as an address as the same DOI', () => {
    next = 0
    const a = result({ record: { doi: '10.1109/ACCESS.2021.3087913' } })
    const b = result({ record: { doi: 'https://doi.org/10.1109/access.2021.3087913' } })
    expect(notesOf([a, b]).get(0)).toEqual([{ code: 'same_record', others: [2] }])
  })

  it('does not depend on the order the results came in', () => {
    next = 0
    const a = result({ record: { doi: '10.1000/x' } })
    const b = result({ record: { doi: '10.1000/x' } })
    expect(notesOf([b, a]).get(0)).toEqual([{ code: 'same_record', others: [2] }])
    expect(notesOf([b, a]).get(1)).toEqual([{ code: 'same_record', others: [1] }])
  })

  it('uses the record address when it has no DOI, and nothing when it has neither', () => {
    next = 0
    const a = result({ record: { source: 'garuda', doi: null, url: 'https://garuda.example/view/1' } })
    const b = result({ record: { source: 'garuda', doi: null, url: 'https://garuda.example/view/1' } })
    const c = result({ record: { source: 'openalex', doi: null, url: null } })
    const d = result({ record: { source: 'openalex', doi: null, url: null } })
    const notes = notesOf([a, b, c, d])
    expect(notes.get(0)).toEqual([{ code: 'same_record', others: [2] }])
    expect(notes.has(2)).toBe(false)
    expect(notes.has(3)).toBe(false)
  })

  it('counts only results with a record that was found, not suspect or failed ones', () => {
    next = 0
    const a = result({ record: { doi: '10.1000/x' } })
    const b = result({ status: 'out_of_index', reasons: ['out_of_index_type'], record: null })
    const c = result({ status: 'check_failed', reasons: ['check_failed_network'], record: null })
    expect(notesOf([a, b, c]).size).toBe(0)
  })

  it('still tells a Mismatch that it points at the same record as another reference', () => {
    next = 0
    const a = result({ record: { doi: '10.1609/icwsm.v19i1.35923' } })
    const b = result({ status: 'mismatch', reasons: ['mismatch_authors'], record: { doi: '10.1609/icwsm.v19i1.35923' } })
    expect(notesOf([a, b]).get(1)).toEqual([{ code: 'same_record', others: [1] }])
  })

  it('keeps the notes of one result in one order: year, authors, then the record', () => {
    next = 0
    const a = result({
      parsed: { year: 2023, authors: ['Wei'] },
      record: { year: 2022, authors: ['Wei', 'Wang'], doi: '10.1000/x' },
    })
    const b = result({ record: { doi: '10.1000/x' } })
    expect(notesOf([a, b]).get(0)?.map((n) => n.code)).toEqual(['year_differs', 'authors_partial', 'same_record'])
  })
})

describe('resultNotes: a retraction', () => {
  const retraction = {
    source: 'crossref',
    date: '2010-02-06',
    noticeDoi: '10.1016/s0140-6736(10)60175-4',
  } as const
  const retracted = { code: 'retracted', ...retraction }

  it('says so for a Verified reference whose record is listed as retracted, with what the service said', () => {
    next = 0
    const r = result({ record: { retraction } })
    expect(notesOf([r]).get(r.index)).toEqual([retracted])
  })

  it('says so for a Mismatch too: its record is the work that was cited', () => {
    next = 0
    const r = result({ status: 'mismatch', reasons: ['mismatch_authors'], record: { retraction } })
    expect(notesOf([r]).get(r.index)).toEqual([retracted])
  })

  it('says nothing when the DOI leads to another work: that record is not the work cited', () => {
    next = 0
    const r = result({ status: 'mismatch', reasons: ['mismatch_doi_other_work'], record: { retraction } })
    expect(notesOf([r]).has(r.index)).toBe(false)
  })

  it('says nothing without the field, or for a result that is neither Verified nor Mismatch', () => {
    next = 0
    const plain = result()
    const outOfIndex = result({ status: 'out_of_index', reasons: ['out_of_index_type'], record: { retraction } })
    const suspect = result({ status: 'suspect', reasons: ['suspect_no_record_journal'], record: null })
    const failed = result({ status: 'check_failed', reasons: ['check_failed_network'], record: null })
    expect(notesOf([plain, outOfIndex, suspect, failed]).size).toBe(0)
  })

  it('comes before the other notes of the same result', () => {
    next = 0
    const a = result({
      parsed: { year: 2023, authors: ['Wei'] },
      record: { year: 2022, authors: ['Wei', 'Wang'], doi: '10.1000/x', retraction },
    })
    const b = result({ record: { doi: '10.1000/x', retraction } })
    expect(notesOf([a, b]).get(0)?.map((n) => n.code)).toEqual([
      'retracted',
      'year_differs',
      'authors_partial',
      'same_record',
    ])
  })

  it('goes to both references that lead to the same retracted record, each with the note about the other', () => {
    next = 0
    const a = result({ record: { doi: '10.1000/x', retraction } })
    const b = result({ record: { doi: '10.1000/x', retraction } })
    const notes = notesOf([a, b])
    expect(notes.get(0)).toEqual([retracted, { code: 'same_record', others: [2] }])
    expect(notes.get(1)).toEqual([retracted, { code: 'same_record', others: [1] }])
  })

  it('carries OpenAlex as the source, with no date and no notice', () => {
    next = 0
    const r = result({ record: { retraction: { source: 'openalex', date: null, noticeDoi: null } } })
    expect(notesOf([r]).get(r.index)).toEqual([
      { code: 'retracted', source: 'openalex', date: null, noticeDoi: null },
    ])
  })
})
