import { ChevronDown } from 'lucide-react'
import { useId, useState } from 'react'
import type { ReactNode } from 'react'

interface Props {
  /** The always-visible row: what is inside, in a few words. */
  title: ReactNode
  /** A short second line under the title (a count, "evaluated in order"). */
  hint?: ReactNode
  defaultOpen?: boolean
  children: ReactNode
}

/**
 * Progressive disclosure for dense content. The full text is always in the page (so it prints,
 * is found by the browser's search once opened, and is read in full by assistive technology when
 * opened); closed, it is collapsed with a grid-row transition and made `inert`, so it cannot be
 * tabbed into or read by accident. No script drives the animation, so it costs nothing to load and
 * `prefers-reduced-motion` switches it off in base.css.
 */
export function Disclosure({ title, hint, defaultOpen = false, children }: Props) {
  const [open, setOpen] = useState(defaultOpen)
  const buttonId = useId()
  const panelId = useId()

  return (
    <div className="disclosure" data-open={open}>
      <h3 className="disclosure__heading">
        <button
          type="button"
          id={buttonId}
          className="disclosure__button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((v) => !v)}
        >
          <span className="disclosure__label">
            <span className="disclosure__title">{title}</span>
            {hint && <span className="disclosure__hint">{hint}</span>}
          </span>
          <ChevronDown size={20} aria-hidden="true" className="disclosure__chevron" />
        </button>
      </h3>
      <div
        id={panelId}
        className="disclosure__panel"
        role="region"
        aria-labelledby={buttonId}
        inert={!open}
      >
        <div className="disclosure__inner">{children}</div>
      </div>
    </div>
  )
}
