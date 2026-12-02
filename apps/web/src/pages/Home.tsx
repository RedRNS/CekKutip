import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Workbench } from '../components/Workbench'
import { usePageTitle } from '../hooks'
import { useI18n } from '../i18n'

export default function Home() {
  const { t } = useI18n()
  usePageTitle('home')

  return (
    <>
      <div className="page-head page-head--hero print-hide">
        <p className="hero-eyebrow mono">Crossref · OpenAlex · Garuda · DOAJ</p>
        <h1>{t.home.h1}</h1>
        <p className="lede">{t.home.intro}</p>
      </div>

      <Workbench />

      <section className="section print-hide" aria-labelledby="how-title">
        <div className="section-head">
          <h2 id="how-title">{t.home.howTitle}</h2>
          <Link className="link-arrow" to="/how-it-works">
            {t.home.howMore}
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
        <ol className="step-grid">
          {t.home.steps.map((s, i) => (
            <li key={s.name} className="step-grid__cell">
              <span className="step-grid__num mono" aria-hidden="true">
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3>
                <span className="visually-hidden">{i + 1} </span>
                {s.name}
              </h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="home-split print-hide">
        <section className="home-split__col" aria-labelledby="ext-title">
          <h2 id="ext-title">{t.home.extTitle}</h2>
          <p className="muted">{t.home.extText}</p>
          <p className="section__more">
            <Link className="btn btn--secondary" to="/extension">
              {t.home.extLink}
              <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </p>
        </section>

        <section className="home-split__col" aria-labelledby="not-title">
          <h2 id="not-title">{t.home.notTitle}</h2>
          <ul className="plain-list">
            {t.home.notItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>
      </div>
    </>
  )
}
