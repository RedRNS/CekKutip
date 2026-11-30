import type { MatchedRecord, Scores, Thresholds } from '@cekkutip/shared'
import { DEFAULT_THRESHOLDS } from '../config/thresholds.js'

/**
 * What the pipeline does. The same code serves the product and the evaluation harness:
 * the ablations (A1 to A7) are switches here, not copies of the code.
 */
export interface PipelineOptions {
  parseMode: 'llm' | 'regex'
  /** A2 turns this off: Crossref only (and Garuda, DOAJ and CORE, which come after both). */
  useOpenAlex: boolean
  /** A5 turns this off: Garuda, the national index of Indonesian journals, is not asked. */
  useGaruda: boolean
  /** A6 turns this off: DOAJ, the directory of open access journals, is not asked. */
  useDoaj: boolean
  /** A7 turns this off: CORE, which holds repository theses, is not asked. (Without CORE_ENABLED it never is.) */
  useCore: boolean
  /** A1 turns this off: Out-of-index is folded into Suspect. */
  abstain: boolean
  /** A4 turns this off: authors are neither compared nor used in the decision. */
  checkAuthors: boolean
  thresholds: Thresholds
}

export const DEFAULT_OPTIONS: PipelineOptions = {
  parseMode: 'llm',
  useOpenAlex: true,
  useGaruda: true,
  useDoaj: true,
  useCore: true,
  abstain: true,
  checkAuthors: true,
  thresholds: DEFAULT_THRESHOLDS,
}

export type AblationName = 'a1' | 'a2' | 'a3' | 'a4' | 'a5' | 'a6' | 'a7'
export const ABLATIONS: readonly AblationName[] = ['a1', 'a2', 'a3', 'a4', 'a5', 'a6', 'a7']

export function applyAblation(options: PipelineOptions, name: AblationName): PipelineOptions {
  switch (name) {
    case 'a1':
      return { ...options, abstain: false }
    case 'a2':
      return { ...options, useOpenAlex: false }
    case 'a3':
      return { ...options, parseMode: 'regex' }
    case 'a4':
      return { ...options, checkAuthors: false }
    case 'a5':
      return { ...options, useGaruda: false }
    case 'a6':
      return { ...options, useDoaj: false }
    case 'a7':
      return { ...options, useCore: false }
  }
}

/** What the lookup stage found. Failures are not an outcome here: they throw ServiceUnavailableError. */
export type Retrieval =
  | { kind: 'service_failed' }
  | { kind: 'insufficient' }
  | { kind: 'doi_not_registered' }
  | { kind: 'doi_other_registry'; agency: string }
  | { kind: 'doi_record'; record: MatchedRecord }
  | {
      kind: 'candidates'
      candidates: MatchedRecord[]
      openAlexUsed: boolean
      /**
       * Crossref could not be asked (the code of the failure), so these candidates come from the others.
       * Only a full match from them stands (DECISIONS 155): "not found" and "details differ" both rest on
       * a question that was half asked.
       */
      crossrefFailure?: string
    }

/** Which cited fields were present and comparable. A field that was not written is never held against the reference. */
export interface MatchFlags {
  titleCited: boolean
  authorsCited: boolean
  yearCited: boolean
  /** Venue was cited and the record has one, so the two could be compared. */
  venueCompared: boolean
}

export interface Scored {
  record: MatchedRecord
  scores: Scores
  flags: MatchFlags
}
