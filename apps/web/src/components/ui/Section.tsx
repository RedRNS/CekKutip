import { Link2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useI18n } from '../../i18n'

interface Props {
  /** Anchor id. The heading gets `${id}-title`, and the table of contents links to `#${id}`. */
  id: string
  title: string
  className?: string
  children: ReactNode
}

/** A titled section of a long page, with a link to itself that appears on hover or focus. */
export function Section({ id, title, className, children }: Props) {
  const { t } = useI18n()
  return (
    <section
      id={id}
      className={className ? `section doc-section ${className}` : 'section doc-section'}
      aria-labelledby={`${id}-title`}
    >
      <div className="doc-section__head">
        <h2 id={`${id}-title`}>{title}</h2>
        <a className="doc-section__anchor" href={`#${id}`} aria-label={`${t.ui.sectionLink}: ${title}`}>
          <Link2 size={16} aria-hidden="true" />
        </a>
      </div>
      {children}
    </section>
  )
}
