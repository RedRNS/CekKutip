import { motion, useScroll, useSpring } from 'motion/react'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useI18n } from '../../i18n'

export interface TocItem {
  id: string
  label: string
}

/** The id of the section that is being read: the last one whose top has passed the upper third. */
function useActiveSection(ids: string[]): string {
  const [active, setActive] = useState(ids[0] ?? '')
  const key = ids.join('|')

  useEffect(() => {
    const els = key
      .split('|')
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null)
    if (els.length === 0 || typeof IntersectionObserver === 'undefined') return

    const visible = new Set<string>()
    const pick = () => {
      // Of the sections on screen, the first in page order; if none, keep the last one.
      const first = els.find((el) => visible.has(el.id))
      if (first) setActive(first.id)
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) visible.add(e.target.id)
          else visible.delete(e.target.id)
        }
        pick()
      },
      // A band in the upper part of the screen, under the sticky header.
      { rootMargin: '-96px 0px -60% 0px' },
    )
    els.forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [key])

  return active
}

/** "On this page": a sticky outline on wide screens, a row of chips on narrow ones. */
export function PageToc({ items }: { items: TocItem[] }) {
  const { t } = useI18n()
  const active = useActiveSection(items.map((i) => i.id))

  return (
    <nav className="toc" aria-label={t.ui.toc}>
      <p className="toc__title">{t.ui.toc}</p>
      <ul className="toc__list">
        {items.map((i) => (
          <li key={i.id}>
            <a href={`#${i.id}`} className="toc__link" aria-current={active === i.id ? 'location' : undefined}>
              {active === i.id && (
                <motion.span layoutId="toc-marker" className="toc__marker" aria-hidden="true" />
              )}
              <span className="toc__text">{i.label}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** A thin bar under the header that fills as the page is read. Decorative. */
function ReadingProgress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 220, damping: 32, restDelta: 0.001 })
  return <motion.div className="reading-progress print-hide" style={{ scaleX }} aria-hidden="true" />
}

/**
 * The layout of a long, text-heavy page: a table of contents beside a comfortable reading column.
 * The depth of the text is unchanged; the outline lets a reader jump to what they came for.
 */
export function DocLayout({ toc, children }: { toc: TocItem[]; children: ReactNode }) {
  return (
    <div className="doc">
      <ReadingProgress />
      <PageToc items={toc} />
      <div className="doc__body">{children}</div>
    </div>
  )
}
