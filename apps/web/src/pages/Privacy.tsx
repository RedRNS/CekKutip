import { FORMAT_PAGE_ENABLED } from '../features'
import { usePageTitle } from '../hooks'
import { useI18n } from '../i18n'

export default function Privacy() {
  const { t } = useI18n()
  usePageTitle('privacy')

  // The sentence about the Format page is shown only while that page exists. It follows the
  // sentence about files read in the browser (the fifth).
  const FORMAT_SENTENCE_AT = 5
  const items = FORMAT_PAGE_ENABLED
    ? [
        ...t.privacy.items.slice(0, FORMAT_SENTENCE_AT),
        t.privacy.formatItem,
        ...t.privacy.items.slice(FORMAT_SENTENCE_AT),
      ]
    : t.privacy.items

  return (
    <>
      <div className="page-head">
        <h1>{t.privacy.h1}</h1>
        <p className="lede">{t.privacy.lede}</p>
      </div>

      <section className="section">
        <ul className="plain-list plain-list--spaced">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <p className="section__more">
          <a href="https://ai.google.dev/gemini-api/terms">{t.privacy.googleTerms}</a>
        </p>
      </section>
    </>
  )
}
