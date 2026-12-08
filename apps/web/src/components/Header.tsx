import { ArrowUpRight } from 'lucide-react'
import { motion } from 'motion/react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { FORMAT_PAGE_ENABLED } from '../features'
import { useI18n } from '../i18n'
import { LangSwitch } from './LangSwitch'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'

export function Header() {
  const { t } = useI18n()
  // The button leads to the Extension page, so it is not offered on that page.
  const onExtensionPage = useLocation().pathname.startsWith('/extension')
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
          <Logo size={34} />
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
          {!onExtensionPage && (
            <Link className="btn btn--outline site-header__cta" to="/extension">
              {t.nav.getExtension}
              <ArrowUpRight size={18} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
