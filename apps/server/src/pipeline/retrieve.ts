import { arxivDoi, extractArxivId } from '@cekkutip/shared'
import type { MatchedRecord, ParsedReference } from '@cekkutip/shared'
import type { CoreClient } from '../clients/core.js'
import type { CrossrefClient } from '../clients/crossref.js'
import type { DataciteClient } from '../clients/datacite.js'
import type { DoajClient } from '../clients/doaj.js'
import type { GarudaClient } from '../clients/garuda.js'
import type { DoiClient } from '../clients/doi.js'
import type { OpenAlexClient } from '../clients/openalex.js'
import { ServiceUnavailableError } from '../lib/http.js'
import { normalizeText } from '../lib/normalize.js'
import { titleSimilarity } from '../lib/similarity.js'
import { isCitedLikeAJournalArticle } from './decide.js'
import type { PipelineOptions, Retrieval } from './types.js'

export interface RetrieveDeps {
  crossref: CrossrefClient
  openalex: OpenAlexClient
  datacite: DataciteClient
  doi: DoiClient
  /** Absent when Garuda is switched off (GARUDA_ENABLED=false). */
  garuda?: GarudaClient
  /** Absent when DOAJ is switched off (DOAJ_ENABLED=false). */
  doaj?: DoajClient
  /** Absent unless CORE is switched on (CORE_ENABLED=true): it is off by default. */
  core?: CoreClient
}

/** A title shorter than this (after normalization) is too little to search with. */
const MIN_TITLE_CHARS = 4

const recordKey = (r: MatchedRecord) =>
  r.doi ? `doi:${r.doi.toLowerCase()}` : `t:${normalizeText(r.title)}:${r.year ?? ''}`

/**
 * Look the work up (brief section 6.3).
 * - With a DOI: Crossref by DOI. If Crossref has no record, ask doi.org who registered it;
 *   a DataCite DOI (arXiv, Zenodo) is then fetched from DataCite.
 * - Without a DOI: Crossref bibliographic search; then, for a reference that names an arXiv ID, the
 *   DataCite record of that paper (DECISIONS 146); OpenAlex only when no candidate's title reaches
 *   TAU_L; then Garuda (the national index of Indonesian journals), only when none has one, and only
 *   for a reference cited like a journal article (DECISIONS 140); then DOAJ (open access journals) on
 *   the same two conditions; then CORE (repository theses), only when none has one and only for a
 *   reference that is a thesis (DECISIONS 148 and 149). Each of the last three is asked for the title
 *   alone.
 *
 * Throws ServiceUnavailableError when a service fails. The caller reports `check_failed`;
 * a service failure is never turned into "not found". One exception to throwing: when only the Crossref
 * title search fails, the cascade goes on without it and marks the answer `crossrefFailure`, and the caller
 * lets a full match stand and turns everything else into `check_failed` (DECISIONS 155).
 */
export async function retrieve(
  parsed: ParsedReference,
  deps: RetrieveDeps,
  opts: Pick<PipelineOptions, 'useOpenAlex' | 'useGaruda' | 'useDoaj' | 'useCore' | 'thresholds'>,
): Promise<Retrieval> {
  if (parsed.doi) {
    const found = await deps.crossref.getByDoi(parsed.doi)
    if (found.found) return { kind: 'doi_record', record: found.record }

    const agency = await deps.doi.getAgency(parsed.doi)
    if (agency.kind === 'not_registered') return { kind: 'doi_not_registered' }
    if (agency.agency.toLowerCase() === 'crossref') {
      // doi.org says Crossref holds it, but Crossref has no record. We cannot tell why, so we do not guess.
      throw new ServiceUnavailableError('crossref', 'bad_response')
    }
    if (agency.agency.toLowerCase() === 'datacite') {
      const dc = await deps.datacite.getByDoi(parsed.doi)
      if (dc.found) return { kind: 'doi_record', record: dc.record }
      // doi.org says DataCite holds it, but DataCite has no record: same contradiction as above.
      throw new ServiceUnavailableError('datacite', 'bad_response')
    }
    // Other agencies (mEDRA, JaLC, ...): not searched, so the tool says so.
    return { kind: 'doi_other_registry', agency: agency.agency }
  }

  const title = parsed.title
  if (title === null || normalizeText(title).length < MIN_TITLE_CHARS)
    return { kind: 'insufficient' }

  let candidates: MatchedRecord[]
  let crossrefFailure: string | undefined
  try {
    candidates = await deps.crossref.search({
      title,
      firstAuthor: parsed.authors[0] ?? null,
      year: parsed.year,
    })
  } catch (err) {
    // Crossref could not be asked. The others still can, and a full match there is evidence whatever
    // Crossref would have said. Nothing else is (checkOne): without Crossref's answer, "not found" and
    // "the details differ" are things we cannot say. Without OpenAlex (ablation A2) there is nothing to
    // turn to, so the failure stands. DECISIONS 155.
    if (!(err instanceof ServiceUnavailableError) || !opts.useOpenAlex) throw err
    candidates = []
    crossrefFailure = err.code
  }

  const bestTitle = (list: MatchedRecord[]) =>
    list.reduce((m, c) => Math.max(m, titleSimilarity(title, c.title)), 0)
  const merge = (have: MatchedRecord[], extra: MatchedRecord[]) => {
    const seen = new Set(have.map(recordKey))
    return [...have, ...extra.filter((r) => !seen.has(recordKey(r)))]
  }

  let all = candidates
  let openAlexUsed = false
  // The reference names an arXiv paper ("arXiv:2407.12994v2") but writes no DOI. Its DOI follows from the
  // ID and DataCite holds it, so look it up there as one more candidate, unless a search already found a
  // title that agrees. The ID is never taken as a DOI the reference cited: a wrong or unknown ID just adds
  // no candidate, and a DataCite outage throws like any other (check_failed, never a verdict).
  const arxivId = extractArxivId(parsed.raw)
  if (arxivId !== null && bestTitle(all) < opts.thresholds.tauT) {
    const found = await deps.datacite.getByDoi(arxivDoi(arxivId))
    if (found.found) all = merge(all, [found.record])
  }
  // No Crossref candidate reaches the minimum: try OpenAlex.
  if (opts.useOpenAlex && bestTitle(all) < opts.thresholds.tauL) {
    all = merge(all, await deps.openalex.searchTitle(title))
    openAlexUsed = true
  }
  // Still none: a journal article that Crossref and OpenAlex do not hold may be in Garuda. A failure
  // here throws, so the reference becomes check_failed and never a suspect.
  if (
    opts.useGaruda &&
    deps.garuda !== undefined &&
    isCitedLikeAJournalArticle(parsed) &&
    bestTitle(all) < opts.thresholds.tauL
  ) {
    all = merge(all, await deps.garuda.searchTitle(title))
  }
  // Same for DOAJ, after Garuda: a journal article that Crossref, OpenAlex and Garuda do not hold. It fails
  // the same way.
  if (
    opts.useDoaj &&
    deps.doaj !== undefined &&
    isCitedLikeAJournalArticle(parsed) &&
    bestTitle(all) < opts.thresholds.tauL
  ) {
    all = merge(all, await deps.doaj.searchTitle(title))
  }
  // A thesis is in none of those, but a university repository may hold it, and CORE collects those. Only a
  // thesis is asked, and only when the server enables CORE. A failure throws: check_failed, never "not found".
  if (
    opts.useCore &&
    deps.core !== undefined &&
    parsed.type === 'thesis' &&
    bestTitle(all) < opts.thresholds.tauL
  ) {
    all = merge(all, await deps.core.searchTitle(title))
  }
  return {
    kind: 'candidates',
    candidates: all,
    openAlexUsed,
    ...(crossrefFailure !== undefined ? { crossrefFailure } : {}),
  }
}
