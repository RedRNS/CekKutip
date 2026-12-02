import { motion } from 'motion/react'
import { NavLink } from 'react-router-dom'
import { FORMAT_PAGE_ENABLED } from '../features'
import { useI18n } from '../i18n'
import { LangSwitch } from './LangSwitch'
import { ThemeToggle } from './ThemeToggle'

export function Header() {
  const { t } = useI18n()
  const items = [
    { to: '/', label: t.nav.check, end: true },
    ...(FORMAT_PAGE_ENABLED ? [{ to: '/format', label: t.nav.format, end: false }] : []),
    { to: '/how-it-works', label: t.nav.how },
    { to: '/evaluation', label: t.nav.evaluation },
    { to: '/extension', label: t.nav.extension },
    { to: '/about', label: t.nav.about },
  ]

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <NavLink to="/" className="wordmark" end>
          <svg
            className="wordmark__logo"
            width="24"
            height="20"
            viewBox="2 5 26 22"
            aria-hidden="true"
          >
            <path
              d="M15 9.5A7.5 7.5 0 1 0 15 22.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
            <path
              d="M15.5 16.5l3.2 3.2 6-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>CekKutip</span>
        </NavLink>
        <nav className="site-nav" aria-label={t.nav.label}>
          <ul>
            {items.map((i) => (
              <li key={i.to}>
                <NavLink to={i.to} end={i.end}>
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <motion.span
                          layoutId="nav-pill"
                          className="nav-pill"
                          aria-hidden="true"
                          transition={{ type: 'spring', stiffness: 520, damping: 40 }}
                        />
                      )}
                      <span className="site-nav__text">{i.label}</span>
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="site-header__tools">
          <LangSwitch />
          <ThemeToggle />
        </div>
      </div>
    </header>
  )
}
