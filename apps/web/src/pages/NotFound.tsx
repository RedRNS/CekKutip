import { Link } from 'react-router-dom'
import { PageHead } from '../components/PageHead'
import { usePageTitle } from '../hooks'
import { useI18n } from '../i18n'

export default function NotFound() {
  const { t } = useI18n()
  usePageTitle('notFound')
  return (
    <PageHead title={t.notFound.h1} lede={t.notFound.text} art="out-of-index">
      <p className="section__more">
        <Link className="btn btn--primary" to="/">
          {t.notFound.link}
        </Link>
      </p>
    </PageHead>
  )
}
