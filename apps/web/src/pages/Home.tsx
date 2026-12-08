import { ArrowRight, ArrowUpRight } from 'lucide-react'
import type { MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import type { ArtName } from '../assets/illustrations'
import { Art } from '../components/Art'
import { Workbench } from '../components/Workbench'
import { usePageTitle } from '../hooks'
import { useI18n } from '../i18n'

/** One painted scene per step of a check: reading, looking up, comparing, deciding. */
const STEP_ART: ArtName[] = ['parse', 'retrieve', 'compare', 'verified-stamp']

/** The hero button goes to the tool and puts the cursor in the box, so the next key typed is a reference. */
function goToTool(event: MouseEvent<HTMLAnchorElement>) {
  const tool = document.getElementById('check')
  if (!tool) return
  event.preventDefault()
  tool.scrollIntoView()
  tool.querySelector<HTMLTextAreaElement>('textarea')?.focus({ preventScroll: true })
}

export default function Home() {
  const { t } = useI18n()
  usePageTitle('home')

  return (
    <>
      <section className="hero print-hide" aria-labelledby="hero-title">
        <div className="hero__text">
          <h1 id="hero-title">{t.home.h1}</h1>
          <p className="hero__lede">{t.home.intro}</p>
          <a className="btn btn--primary btn--lg" href="#check" onClick={goToTool}>
            {t.home.heroCta}
            <ArrowUpRight size={20} aria-hidden="true" />
          </a>
        </div>
        <Art name="hero-band" eager className="hero__band" />
      </section>

      <div id="check" className="tool-anchor">
        <Workbench />
      </div>

      <section className="section print-hide" aria-labelledby="how-title">
        <div className="section-head">
          <h2 id="how-title">{t.home.howTitle}</h2>
          <Link className="link-arrow" to="/how-it-works">
            {t.home.howMore}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <ol className="step-grid">
          {t.home.steps.map((s, i) => (
            <li key={s.name} className="step-grid__cell">
              <Art name={STEP_ART[i] ?? 'parse'} className="step-grid__art" />
              <h3>
                <span className="step-grid__num mono" aria-hidden="true">
                  {i + 1}
                </span>
                <span className="visually-hidden">{i + 1} </span>
                {s.name}
              </h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="band band--tint print-hide" aria-labelledby="ext-title">
        <div className="band__text">
          <h2 id="ext-title">{t.home.extTitle}</h2>
          <p>{t.home.extText}</p>
          <Link className="btn btn--outline" to="/extension">
            {t.home.extLink}
            <ArrowUpRight size={18} aria-hidden="true" />
          </Link>
        </div>
        <Art name="web-and-phone" className="band__art" />
      </section>

      <section className="band band--plain print-hide" aria-labelledby="not-title">
        <Art name="out-of-index" className="band__art band__art--small" />
        <div className="band__text">
          <h2 id="not-title">{t.home.notTitle}</h2>
          <ul className="plain-list">
            {t.home.notItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
