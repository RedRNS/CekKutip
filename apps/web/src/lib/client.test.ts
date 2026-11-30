import type { ReferenceResult, ResultNote, StreamEvent } from '@cekkutip/shared'
import { describe, expect, it } from 'vitest'
import { en } from '../i18n/en'
import { id } from '../i18n/id'
import { checkReducer, countByStatus, initialCheckState } from '../state/check'
import { createLineParser, parseEvent, toClientCode } from './api'
import {
  csvCell,
  noteSentences,
  reasonSentences,
  reasonText,
  recordUrl,
  scholarUrl,
  toCsv,
  toReport,
} from './report'

const result = (over: Partial<ReferenceResult> = {}): ReferenceResult => ({
  index: 0,
  raw: 'Walters, W. H. (2021). A title. Nature Communications.',
  status: 'mismatch',
  reasons: ['mismatch_year', 'mismatch_venue'],
  parsed: {
    raw: 'Walters, W. H. (2021). A title. Nature Communications.',
    authors: ['Walters'],
    hasEtAl: false,
    year: 2021,
    title: 'A title',
    venue: 'Nature Communications',
    volume: null,
    issue: null,
    pages: null,
    doi: null,
    type: 'journal_article',
    parseMode: 'llm',
  },
  record: {
    source: 'crossref',
    doi: '10.1/x',
    url: 'https://doi.org/10.1/x',
    title: 'A title',
    authors: ['Walters'],
    year: 2023,
    venue: 'Scientific Reports',
    volume: '13',
    issue: null,
    pages: null,
  },
  comparison: [],
  scores: { title: 1, authors: 1, yearDiff: 2, venue: 0.14 },
  latencyMs: 10,
  ...over,
})

describe('createLineParser', () => {
  it('emits complete lines even when chunks split them', () => {
    const lines: string[] = []
    const p = createLineParser((l) => lines.push(l))
    p.push('{"a":1}\n{"b"')
    expect(lines).toEqual(['{"a":1}'])
    p.push(':2}\n\n{"c":3}')
    expect(lines).toEqual(['{"a":1}', '{"b":2}'])
    p.flush()
    expect(lines).toEqual(['{"a":1}', '{"b":2}', '{"c":3}'])
  })

  it('handles Windows line endings and ignores blank lines', () => {
    const lines: string[] = []
    const p = createLineParser((l) => lines.push(l))
    p.push('one\r\n\r\ntwo\r\n')
    p.flush()
    expect(lines).toEqual(['one', 'two'])
  })
})

describe('parseEvent', () => {
  it('accepts the three event types', () => {
    expect(parseEvent('{"type":"started","total":3}')).toEqual({ type: 'started', total: 3 })
    expect(parseEvent(JSON.stringify({ type: 'result', result: result() }))?.type).toBe('result')
    expect(parseEvent('{"type":"done","summary":{}}')?.type).toBe('done')
  })

  it('ignores anything else instead of trusting it', () => {
    for (const line of [
      'not json',
      '{}',
      '{"type":"other"}',
      '{"type":"result"}',
      '{"type":"started"}',
      'null',
    ]) {
      expect(parseEvent(line)).toBeNull()
    }
  })
})

describe('toClientCode', () => {
  it('maps server answers to fixed message codes', () => {
    expect(toClientCode(429, 'anything')).toBe('rate_limited')
    expect(toClientCode(413, 'payload_too_large')).toBe('too_many_references')
    expect(toClientCode(400, 'too_many_references')).toBe('too_many_references')
    expect(toClientCode(400, 'no_references')).toBe('no_references')
    expect(toClientCode(500, 'internal_error')).toBe('generic')
    expect(toClientCode(400, undefined)).toBe('generic')
  })
})

describe('checkReducer', () => {
  const started = checkReducer(initialCheckState, {
    type: 'start',
    references: ['a', 'b'],
    parseMode: 'regex',
  })
  const event = (e: StreamEvent) => ({ type: 'event' as const, event: e })

  it('starts clean and remembers what was sent', () => {
    expect(started).toMatchObject({
      phase: 'running',
      references: ['a', 'b'],
      parseMode: 'regex',
      received: 0,
    })
  })

  it('stores results by index, in any order, once each', () => {
    let s = checkReducer(started, event({ type: 'result', result: result({ index: 1 }) }))
    s = checkReducer(s, event({ type: 'result', result: result({ index: 0, status: 'verified' }) }))
    s = checkReducer(s, event({ type: 'result', result: result({ index: 0, status: 'suspect' }) })) // duplicate
    expect(s.received).toBe(2)
    expect(s.results[0]?.status).toBe('verified')
    expect(s.results[1]?.status).toBe('mismatch')
  })

  it('ignores a result whose index is outside the list', () => {
    const s = checkReducer(started, event({ type: 'result', result: result({ index: 7 }) }))
    expect(s.received).toBe(0)
  })

  it('keeps partial results when the check fails', () => {
    let s = checkReducer(started, event({ type: 'result', result: result({ index: 0 }) }))
    s = checkReducer(s, { type: 'fail', code: 'incomplete' })
    expect(s).toMatchObject({ phase: 'error', error: 'incomplete', received: 1 })
    // Late events after a failure change nothing.
    expect(checkReducer(s, event({ type: 'result', result: result({ index: 1 }) }))).toBe(s)
  })

  it('counts results by status', () => {
    const counts = countByStatus({ 0: result(), 1: result({ index: 1, status: 'check_failed' }) })
    expect(counts).toEqual({
      verified: 0,
      mismatch: 1,
      suspect: 0,
      out_of_index: 0,
      check_failed: 1,
    })
  })
})

describe('reason text comes from fixed templates', () => {
  it('fills in the year difference and uses one sentence per reason code', () => {
    expect(reasonSentences(result(), en)).toEqual([
      'This work exists, but the year differs by 2 years.',
      'This work exists, but it was published in a different journal.',
    ])
    expect(reasonText(result(), id)).toContain('tahunnya berbeda 2 tahun')
  })

  it('names the source for a verified result and the type for an abstained one', () => {
    const verified = result({ status: 'verified', reasons: ['verified_all_match'] })
    expect(reasonText(verified, en)).toBe('Found in Crossref. Title, authors, and year agree.')
    const thesis = result({
      status: 'out_of_index',
      reasons: ['out_of_index_type'],
      record: null,
      parsed: { ...result().parsed, type: 'thesis' },
    })
    expect(reasonText(thesis, en)).toContain('This looks like a thesis.')
    expect(reasonText(thesis, id)).toContain('skripsi atau tesis')
  })

  it('never leaves a placeholder unfilled, for any reason code in either language', () => {
    for (const dict of [en, id]) {
      for (const code of Object.keys(dict.reasons) as (keyof typeof dict.reasons)[]) {
        expect(reasonText(result({ reasons: [code] }), dict)).not.toMatch(/[{}]/)
      }
    }
  })
})

describe('CSV export', () => {
  it('quotes cells that need it', () => {
    expect(csvCell('plain')).toBe('plain')
    expect(csvCell('a, b')).toBe('"a, b"')
    expect(csvCell('say "hi"')).toBe('"say ""hi"""')
    expect(csvCell('line\nbreak')).toBe('"line\nbreak"')
    expect(csvCell(null)).toBe('')
    expect(csvCell(2023)).toBe('2023')
  })

  it('neutralises text that a spreadsheet would run as a formula', () => {
    expect(csvCell('=HYPERLINK("http://evil.test")')).toBe('"\'=HYPERLINK(""http://evil.test"")"')
    expect(csvCell('+1')).toBe("'+1")
    expect(csvCell('-1')).toBe("'-1")
    expect(csvCell('@cmd')).toBe("'@cmd")
    expect(csvCell(-1)).toBe('-1') // real numbers are left alone
  })

  it('writes a header and one row per result, starting with a byte order mark', () => {
    const csv = toCsv([result(), result({ index: 1, raw: '=1+1, formula', record: null })], en)
    expect(csv.charCodeAt(0)).toBe(0xfeff)
    const lines = csv.slice(1).trimEnd().split('\r\n')
    expect(lines).toHaveLength(3)
    expect(lines[0]?.split(',')).toHaveLength(23)
    expect(lines[1]).toContain('1,Mismatch,mismatch_year mismatch_venue,')
    expect(lines[1]).toContain(
      'Crossref,A title,Walters,2023,Scientific Reports,10.1/x,https://doi.org/10.1/x',
    )
    expect(lines[2]).toContain('"\'=1+1, formula"')
  })
})

const verifiedYearOff = (over: Partial<ReferenceResult> = {}) =>
  result({
    status: 'verified',
    reasons: ['verified_all_match'],
    scores: { title: 1, authors: 1, yearDiff: 1, venue: 1 },
    parsed: { ...result().parsed, year: 2023 },
    record: { ...(result().record as NonNullable<ReferenceResult['record']>), year: 2022 },
    ...over,
  })

describe('notes next to a result', () => {
  it('are fixed sentences with every placeholder filled, in both languages', () => {
    const year: ResultNote = { code: 'year_differs', cited: 2023, found: 2022 }
    const authors: ResultNote = { code: 'authors_partial', cited: 1, found: 9 }
    const same: ResultNote = { code: 'same_record', others: [5, 13] }
    for (const dict of [en, id]) {
      const lines = noteSentences([year, authors, same], dict)
      expect(lines).toHaveLength(3)
      for (const line of lines) expect(line).not.toMatch(/[{}]/)
    }
    expect(noteSentences([year], en)[0]).toContain('you wrote 2023, the record has 2022')
    expect(noteSentences([authors], id)[0]).toContain('Tertulis 1 penulis, sedangkan record mencatat 9')
    expect(noteSentences([authors], en)[0]).toContain('The record has 9 authors, and you wrote 1,')
    expect(noteSentences([same], en)[0]).toContain('the same record as no. 5 and 13.')
    expect(noteSentences(undefined, en)).toEqual([])
  })

  it('say which names were not compared, and that a seminar paper may simply not be indexed', () => {
    const names: ResultNote = { code: 'initials_only', names: ['R. A. S.', 'J. P. K. B'] }
    const seminar: ResultNote = { code: 'seminar_paper' }
    for (const dict of [en, id]) {
      for (const line of noteSentences([names, seminar], dict)) expect(line).not.toMatch(/[{}]/)
    }
    expect(noteSentences([names], en)[0]).toContain('not compared with the record: R. A. S., J. P. K. B.')
    expect(noteSentences([names], id)[0]).toContain('tidak dibandingkan dengan record: R. A. S., J. P. K. B.')
    expect(noteSentences([seminar], en)[0]).toContain('Proceedings are often missing')
    expect(noteSentences([seminar], id)[0]).toContain('Prosiding sering tidak ada')
  })

  it('say which of volume, issue and pages differ, with both values, in both languages', () => {
    const note: ResultNote = {
      code: 'details_differ',
      fields: [
        { field: 'volume', cited: '12', found: '13' },
        { field: 'pages', cited: '12-18', found: '12-20' },
      ],
    }
    const en1 = noteSentences([note], en)[0] as string
    const id1 = noteSentences([note], id)[0] as string
    expect(en1).toContain('volume: you wrote 12, the record has 13; pages: you wrote 12-18, the record has 12-20.')
    expect(id1).toContain('volume: tertulis 12, record mencatat 13; halaman: tertulis 12-18, record mencatat 12-20.')
    expect(en1).not.toMatch(/[{}]/)
    expect(id1).not.toMatch(/[{}]/)
    expect(noteSentences([{ code: 'details_differ', fields: [{ field: 'issue', cited: '1', found: '2' }] }], id)[0]).toContain(
      'nomor: tertulis 1, record mencatat 2',
    )
  })

  it('put the seminar hint into the CSV and the report of a Suspect result with no record', () => {
    const r = result({
      index: 0,
      status: 'suspect',
      reasons: ['suspect_no_record_journal'],
      record: null,
      parsed: { ...result().parsed, type: 'conference_paper', venue: 'Prosiding Seminar Nasional X' },
    })
    expect(toCsv([r], en)).toContain('Proceedings are often missing')
    expect(toReport([r], null, id, '2026-11-30')).toContain('Catatan: Ini tampak seperti makalah seminar')
  })

  it('writes the numbers of other references the way a person would', () => {
    expect(en.results.numbers([5])).toBe('no. 5')
    expect(en.results.numbers([5, 13])).toBe('no. 5 and 13')
    expect(en.results.numbers([1, 3, 7])).toBe('no. 1, 3 and 7')
    expect(id.results.numbers([1, 3, 7])).toBe('no. 1, 3 dan 7')
  })

  it('go into the CSV in a column of their own, next to the explanation, and into the text report', () => {
    const a = verifiedYearOff({ index: 0 })
    const csv = toCsv([a], en).slice(1).trimEnd().split('\r\n')
    const header = (csv[0] as string).split(',')
    expect(header.indexOf('notes')).toBe(header.indexOf('explanation') + 1)
    expect(csv[1]).toContain('The year is one off: you wrote 2023, the record has 2022.')

    const report = toReport([a], null, en, '2026-11-23')
    expect(report).toContain('   Notes: The year is one off: you wrote 2023, the record has 2022.')
  })

  it('tell both references of a pair about each other, in the CSV and the report', () => {
    const a = result({ index: 4, status: 'verified', reasons: ['verified_all_match'] })
    const b = result({ index: 12, status: 'verified', reasons: ['verified_all_match'] })
    const report = toReport([a, b], null, id, '2026-11-23')
    expect(report).toContain('Catatan: Referensi ini mengarah ke record yang sama dengan no. 13.')
    expect(report).toContain('Catatan: Referensi ini mengarah ke record yang sama dengan no. 5.')
  })

  it('leave a result without notes alone', () => {
    const csv = toCsv([result()], en).slice(1).trimEnd().split('\r\n')
    expect(csv[1]).not.toMatch(/off:|same record|authors and the record/)
    expect(toReport([result()], null, en, 'd')).not.toContain('Notes:')
  })
})

describe('the retraction note', () => {
  const NOTICE = '10.1016/s0140-6736(10)60175-4'
  const note = (over: Partial<Extract<ResultNote, { code: 'retracted' }>> = {}): ResultNote => ({
    code: 'retracted',
    source: 'crossref',
    date: '2010-02-06',
    noticeDoi: NOTICE,
    ...over,
  })
  const line = (n: ResultNote, dict: typeof en) => noteSentences([n], dict)[0] as string

  it('is one fixed sentence, with the service, the date, and the notice, in both languages', () => {
    expect(line(note(), en)).toBe(
      `Crossref lists this work as retracted (recorded 2010-02-06; notice ${NOTICE}). Citing a retracted work can be right, but check that your text says it was retracted.`,
    )
    expect(line(note(), id)).toBe(
      `Crossref mencatat karya ini sebagai karya yang ditarik (dicatat 2010-02-06; pemberitahuan ${NOTICE}). Mengutip karya yang ditarik bisa sah, tetapi periksa apakah tulisanmu menyebutkan penarikannya.`,
    )
  })

  it('leaves out what the service did not give, without empty brackets or a bare placeholder', () => {
    expect(line(note({ noticeDoi: null }), en)).toContain('retracted (recorded 2010-02-06). Citing')
    expect(line(note({ date: null }), en)).toContain(`retracted (notice ${NOTICE}). Citing`)
    expect(line(note({ source: 'openalex', date: null, noticeDoi: null }), en)).toMatch(
      /^OpenAlex lists this work as retracted\. Citing/,
    )
    expect(line(note({ source: 'openalex', date: null, noticeDoi: null }), id)).toMatch(
      /^OpenAlex mencatat karya ini sebagai karya yang ditarik\. Mengutip/,
    )
    for (const dict of [en, id]) {
      for (const n of [note(), note({ date: null }), note({ noticeDoi: null }), note({ date: null, noticeDoi: null })]) {
        expect(line(n, dict)).not.toMatch(/[{}]|\(\)|\( |undefined|null/)
      }
    }
  })

  it('does not name a third party, and does not accuse', () => {
    for (const dict of [en, id]) {
      expect(line(note(), dict)).not.toMatch(/retraction watch|fake|fraud|plagiar|palsu|curang/i)
    }
  })

  it('goes into the CSV notes column and the text report, like any other note', () => {
    const r = result({ record: { ...(result().record as NonNullable<ReferenceResult['record']>), retraction: { source: 'crossref', date: '2010-02-06', noticeDoi: NOTICE } } })
    const sentence = line(note(), en)
    const csv = toCsv([r], en).slice(1).trimEnd().split('\r\n')
    expect(csv[1]).toContain(sentence)
    expect(toReport([r], null, en, '2026-11-30')).toContain(`   Notes: ${sentence}`)
    expect(toReport([r], null, id, '2026-11-30')).toContain(`   Catatan: ${line(note(), id)}`)
  })
})

describe('scores in the CSV', () => {
  const lastFive = (r: ReferenceResult) =>
    (toCsv([r], en).slice(1).trimEnd().split('\r\n')[1] as string).split(',').slice(-5)

  it('are blank for a field that was not written or that the record has nothing to compare with', () => {
    const noVenue = result({
      scores: { title: 1, authors: 1, yearDiff: 0, venue: 0 },
      comparison: [
        { field: 'title', cited: 'A title', found: 'A title', state: 'agree', note: null },
        { field: 'authors', cited: null, found: 'Walters', state: 'not_cited', note: null },
        { field: 'venue', cited: null, found: 'Nature', state: 'not_cited', note: null },
      ],
    })
    expect(lastFive(noVenue)).toEqual(['1.00', '', '0', '', 'llm'])

    const recordHasNoVenue = result({
      scores: { title: 1, authors: 1, yearDiff: 0, venue: 0 },
      comparison: [{ field: 'venue', cited: 'Nature', found: null, state: 'not_found', note: null }],
    })
    expect(lastFive(recordHasNoVenue)[3]).toBe('')
  })

  it('stay as numbers when the field was compared, including a real 0.00', () => {
    const compared = result({
      scores: { title: 0.35, authors: 0, yearDiff: 0, venue: 0 },
      comparison: [
        { field: 'title', cited: 'x', found: 'y', state: 'differs', note: null },
        { field: 'authors', cited: 'Tan', found: 'Yeo', state: 'differs', note: null },
        { field: 'venue', cited: 'Nature', found: 'Science', state: 'differs', note: null },
      ],
    })
    expect(lastFive(compared)).toEqual(['0.35', '0.00', '0', '0.00', 'llm'])
  })

  it('keep the score of the nearest candidate when nothing was found, as before', () => {
    const nothing = result({
      status: 'out_of_index',
      reasons: ['out_of_index_type'],
      record: null,
      scores: { title: 0.62, authors: 1, yearDiff: 2, venue: 0 },
      comparison: [
        { field: 'title', cited: 'x', found: null, state: 'not_found', note: null },
        { field: 'authors', cited: 'Dubey', found: null, state: 'not_found', note: null },
      ],
    })
    expect(lastFive(nothing).slice(0, 3)).toEqual(['0.62', '1.00', '2'])
  })
})

describe('report and links', () => {
  it('builds a plain-text report with totals, cut-offs, and the fixed statement', () => {
    const text = toReport(
      [result()],
      {
        total: 1,
        verified: 0,
        mismatch: 1,
        suspect: 0,
        outOfIndex: 0,
        checkFailed: 0,
        medianLatencyMs: 5,
        thresholds: { tauT: 0.9, tauA: 0.6, tauL: 0.6, tauV: 0.4 },
        toolVersion: '0.1.0',
      },
      en,
      '2026-11-16',
    )
    expect(text).toContain('CekKutip reference check (2026-11-16)')
    expect(text).toContain('1. [Mismatch] Walters, W. H. (2021).')
    expect(text).toContain('Record: https://doi.org/10.1/x')
    expect(text).toContain('Total 1. Verified 0. Mismatch 1.')
    expect(text).toContain(
      'CekKutip 0.1.0. Cut-offs: title 0.9, authors 0.6, low title 0.6, venue 0.4.',
    )
    expect(
      text.trimEnd().endsWith('Verdicts are prompts for review, not findings of misconduct.'),
    ).toBe(true)
  })

  it('links to the DOI when there is one, and only to https addresses otherwise', () => {
    expect(recordUrl(result())).toBe('https://doi.org/10.1/x')
    const noDoi = (url: string | null) =>
      result({ record: { ...result().record!, doi: null, url } })
    expect(recordUrl(noDoi('https://example.org/paper'))).toBe('https://example.org/paper')
    expect(recordUrl(noDoi('javascript:alert(1)'))).toBeNull()
    expect(recordUrl(noDoi('http://example.org/paper'))).toBeNull()
    expect(recordUrl(result({ record: null }))).toBeNull()
  })

  it('builds a Google Scholar search from the title', () => {
    expect(scholarUrl(result())).toBe('https://scholar.google.com/scholar?q=A%20title')
  })
})
