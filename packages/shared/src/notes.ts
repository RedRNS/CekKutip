import { normalizeDoi } from './doi.js'
import type { MatchedRecord, ParsedReference, ReferenceResult, Retraction } from './index.js'

/**
 * A note next to a result: something the verdict does not say, found by looking at the result (and, for
 * a repeated record, at the other results of the same list). A note never changes a verdict and is never
 * written by a language model. The text comes from fixed templates in the client, one per code.
 */
export type ResultNote =
  /**
   * A service lists the work found as retracted. For Verified, and for Mismatch unless the DOI led to another
   * work (then the record is not the work cited). It says what the service said and where, nothing more.
   */
  | ({ code: 'retracted' } & Retraction)
  /** Verified, but the year written is a year away from the record's. */
  | { code: 'year_differs'; cited: number; found: number }
  /** Verified, but fewer authors are written than the record has, and there is no "et al.". */
  | { code: 'authors_partial'; cited: number; found: number }
  /**
   * Verified, but some author is written only as initials (or one letter). Matching leaves such a name
   * out, so "the authors agree" does not cover it. `names` are as written, at most three.
   */
  | { code: 'initials_only'; names: string[] }
  /**
   * Verified, but the volume, issue, or pages written are not the record's. Said only of values that are
   * plain numbers on both sides; a record can be wrong too, and the sentence says to check the journal page.
   */
  | { code: 'details_differ'; fields: DetailDifference[] }
  /**
   * Suspect because no index holds it, but the reference reads like a seminar or conference paper, and
   * proceedings are often missing from the indexes searched. Said of a result with no record.
   */
  | { code: 'seminar_paper' }
  /** Another reference in the list leads to the same record. `others` are numbers as shown, from 1. */
  | { code: 'same_record'; others: number[] }

/** APA 7 writes at most 20 names (19, an ellipsis, and the last), so a list that long is not a short one. */
const APA_LISTED_NAMES = 20

export interface DetailDifference {
  field: 'volume' | 'issue' | 'pages'
  /** As written in the reference, and as held by the record. */
  cited: string
  found: string
}

/** A plain whole number ("12", "06"), nothing else: "XII", "Special" and "S12" are not compared. */
function wholeNumber(value: string | null): number | null {
  const m = /^\s*(\d{1,6})\s*$/.exec(value ?? '')
  return m === null ? null : Number(m[1])
}

/** "14045", "12-18", "12–18", "pp. 12-18": the first page, and the last when there is one. Else null. */
function pageRange(value: string | null): { first: number; last: string | null } | null {
  const m = /^\s*(?:pp?\.?\s*)?(\d{1,6})(?:\s*[-–—]\s*(\d{1,6}))?\s*$/i.exec(value ?? '')
  return m === null ? null : { first: Number(m[1]), last: m[2] ?? null }
}

/**
 * Volume, issue and pages that are written and that the record holds, where both are plain numbers and
 * they are not the same. A last page counts only when both have as many digits: "123-8" is "123-128".
 */
function detailDifferences(p: ParsedReference, rec: MatchedRecord): DetailDifference[] {
  const out: DetailDifference[] = []
  for (const field of ['volume', 'issue'] as const) {
    const cited = wholeNumber(p[field])
    const found = wholeNumber(rec[field])
    if (cited !== null && found !== null && cited !== found) {
      out.push({ field, cited: (p[field] as string).trim(), found: (rec[field] as string).trim() })
    }
  }
  const cited = pageRange(p.pages)
  const found = pageRange(rec.pages)
  if (cited !== null && found !== null) {
    const lastDiffers =
      cited.last !== null &&
      found.last !== null &&
      cited.last.length === found.last.length &&
      Number(cited.last) !== Number(found.last)
    if (cited.first !== found.first || lastDiffers) {
      out.push({
        field: 'pages',
        cited: (p.pages as string).trim(),
        found: (rec.pages as string).trim(),
      })
    }
  }
  return out
}

/** At most this many names are listed in a note about names. */
const MOST_NAMES_LISTED = 3

/**
 * A name with no word longer than one letter ("R. A. S.", "S"). The same test matching uses to leave a
 * cited name out of the comparison (apps/server match.ts, citedSurnameTokens).
 */
function isInitialsOnly(name: string): boolean {
  const lead = name.replace(/^(?:&|and|dan)\s+/i, '').split(',')[0] ?? ''
  const words = lead.split(/[^\p{L}\p{N}]+/u).filter((w) => w !== '')
  return words.length > 0 && words.every((w) => w.length === 1)
}

/** Words that say a venue is a seminar, conference, or proceedings, spelled out or abbreviated ("Semin. Nas."). */
const SEMINAR_CUE =
  /\b(?:prosiding|proceedings?|proc\.|conference|konferensi|konf\.|symposium|simposium|workshop|lokakarya|seminar|semin\.|semnas)/i

function readsLikeSeminarPaper(p: ParsedReference): boolean {
  return p.type === 'conference_paper' || (p.venue !== null && SEMINAR_CUE.test(p.venue))
}

/** The record a result leads to, as a key; null when it has no record or nothing to tell it apart by. */
function recordKey(r: ReferenceResult): string | null {
  const rec = r.record
  if (rec === null) return null
  if (rec.doi !== null) {
    const doi = normalizeDoi(rec.doi)
    if (doi !== null) return `doi:${doi.toLowerCase()}`
  }
  return rec.url !== null && rec.url !== '' ? `url:${rec.source}:${rec.url}` : null
}

/**
 * Notes for a list of results, by result index. Results with nothing to note are left out.
 * Works on whatever has arrived so far, so a note about a repeated record appears when the second of
 * the two results does, whichever order they came in.
 */
export function resultNotes(results: readonly ReferenceResult[]): Map<number, ResultNote[]> {
  const out = new Map<number, ResultNote[]>()
  const add = (index: number, note: ResultNote) => out.set(index, [...(out.get(index) ?? []), note])

  for (const r of results) {
    // Said of a result that has no record, so it comes before the test for one.
    if (
      r.status === 'suspect' &&
      r.reasons.includes('suspect_no_record_journal') &&
      readsLikeSeminarPaper(r.parsed)
    ) {
      add(r.index, { code: 'seminar_paper' })
    }
    const rec = r.record
    if (rec === null) continue
    // First of the notes of a result. The record is the work that was cited, except when the DOI led elsewhere.
    const isCitedWork =
      r.status === 'verified' ||
      (r.status === 'mismatch' && !r.reasons.includes('mismatch_doi_other_work'))
    if (isCitedWork && rec.retraction !== undefined) {
      const { source, date, noticeDoi } = rec.retraction
      add(r.index, { code: 'retracted', source, date, noticeDoi })
    }
    if (r.status !== 'verified') continue
    const { year } = r.parsed
    if (year !== null && rec.year !== null && year !== rec.year) {
      add(r.index, { code: 'year_differs', cited: year, found: rec.year })
    }
    const cited = r.parsed.authors.length
    if (!r.parsed.hasEtAl && cited > 0 && cited < APA_LISTED_NAMES && rec.authors.length > cited) {
      add(r.index, { code: 'authors_partial', cited, found: rec.authors.length })
    }
    const uncompared = r.parsed.authors.filter(isInitialsOnly)
    if (uncompared.length > 0) {
      add(r.index, { code: 'initials_only', names: uncompared.slice(0, MOST_NAMES_LISTED) })
    }
    const differing = detailDifferences(r.parsed, rec)
    if (differing.length > 0) add(r.index, { code: 'details_differ', fields: differing })
  }

  const byRecord = new Map<string, ReferenceResult[]>()
  for (const r of results) {
    if (r.status !== 'verified' && r.status !== 'mismatch') continue
    const key = recordKey(r)
    if (key !== null) byRecord.set(key, [...(byRecord.get(key) ?? []), r])
  }
  for (const group of byRecord.values()) {
    if (group.length < 2) continue
    for (const r of group) {
      const others = group
        .filter((o) => o !== r)
        .map((o) => o.index + 1)
        .sort((a, b) => a - b)
      add(r.index, { code: 'same_record', others })
    }
  }
  return out
}
