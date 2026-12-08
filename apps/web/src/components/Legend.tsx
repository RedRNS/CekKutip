import type { Verdict } from '@cekkutip/shared'
import { createContext, useContext } from 'react'
import { useI18n } from '../i18n'
import { VerdictLabel } from './VerdictLabel'

export const VERDICT_ORDER: Verdict[] = ['verified', 'mismatch', 'suspect', 'out_of_index']

/** A painted image: where it is and how big it really is. */
export interface ArtImage {
  src: string
  width: number
  height: number
}

/**
 * The painted scene of each verdict. The website provides them (App.tsx); the browser extension does not,
 * so its side panel stays small and shows the label and the sentence alone.
 */
export const VerdictArtContext = createContext<Partial<Record<Verdict, ArtImage>>>({})

/** Definition list of the four verdicts, shown in the empty results panel. */
export function Legend() {
  const { t } = useI18n()
  const art = useContext(VerdictArtContext)
  return (
    <dl className="legend">
      {VERDICT_ORDER.map((v) => {
        const image = art[v]
        return (
          <div className={image ? 'legend__item legend__item--art' : 'legend__item'} key={v}>
            {image && (
              <img
                className="art legend__art"
                src={image.src}
                width={image.width}
                height={image.height}
                alt=""
                aria-hidden="true"
                decoding="async"
                loading="lazy"
              />
            )}
            <dt>
              <VerdictLabel status={v} />
            </dt>
            <dd>{t.verdictDefinitions[v]}</dd>
          </div>
        )
      })}
    </dl>
  )
}
