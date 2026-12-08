import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { art } from './assets/illustrations'
import { DevBanner } from './components/DevBanner'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { VerdictArtContext } from './components/Legend'
import { FORMAT_PAGE_ENABLED } from './features'
import { useI18n } from './i18n'
import { warmWhenLoaded } from './lib/warm-art'
import About from './pages/About'
import Evaluation from './pages/Evaluation'
import Extension from './pages/Extension'
import Format from './pages/Format'
import Home from './pages/Home'
import HowItWorks from './pages/HowItWorks'
import NotFound from './pages/NotFound'
import Privacy from './pages/Privacy'

/*
 * Pages are bundled with the app, not split. Each page is only a few KB, and splitting them made a
 * direct visit wait for two requests in a row (app, then page). That pushed the Largest Contentful
 * Paint from 0.8 s to about 2.7 s on the lab's mobile profile, and let the footer jump when the page
 * arrived (layout shift 0.2 on About). See docs/DECISIONS.md.
 */

/** Each verdict has its own painted scene, shown beside its definition. */
const VERDICT_ART = {
  verified: art.verified,
  mismatch: art.mismatch,
  suspect: art.suspect,
  out_of_index: art['out-of-index'],
}

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

export default function App() {
  const { t } = useI18n()
  // After the first page has loaded, fetch the other pages' pictures in the background (see warm-art.ts).
  useEffect(() => {
    warmWhenLoaded()
  }, [])
  return (
    <div className="app">
      <a className="skip-link" href="#main">
        {t.nav.skip}
      </a>
      <DevBanner />
      <Header />
      <main id="main" className="main" tabIndex={-1}>
        <div className="container">
          <ScrollToTop />
          <VerdictArtContext.Provider value={VERDICT_ART}>
            <Routes>
              <Route path="/" element={<Home />} />
              {FORMAT_PAGE_ENABLED && <Route path="/format" element={<Format />} />}
              <Route path="/how-it-works" element={<HowItWorks />} />
              <Route path="/evaluation" element={<Evaluation />} />
              <Route path="/extension" element={<Extension />} />
              <Route path="/about" element={<About />} />
              <Route path="/privacy" element={<Privacy />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </VerdictArtContext.Provider>
        </div>
      </main>
      <Footer />
    </div>
  )
}
