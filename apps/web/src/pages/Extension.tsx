import { Link } from 'react-router-dom'
import { DocLayout } from '../components/ui/DocLayout'
import { Section } from '../components/ui/Section'
import { usePageTitle } from '../hooks'
import { fmt, useI18n } from '../i18n'
import { isRealValue, siteConfig } from '../site.config'
import { PageHead } from '../components/PageHead'

/** The file the web build writes next to the site (scripts/package-extension.ts --site). */
export const EXTENSION_ZIP = '/downloads/cekkutip-extension.zip'

/** Shows `text between backticks` in the monospace face: addresses and file names. */
function InlineCode({ text }: { text: string }) {
  return (
    <>
      {text.split('`').map((part, i) =>
        i % 2 === 1 ? (
          <span key={i} className="mono">
            {part}
          </span>
        ) : (
          part
        ),
      )}
    </>
  )
}

export default function Extension() {
  const { t } = useI18n()
  usePageTitle('extension')
  const x = t.extensionPage
  // Names of things in the extension, taken from the extension's own texts so they cannot differ.
  const copyNames = { menu: t.extension.menuTitle, autofill: t.extension.autoFillLabel }

  return (
    <>
      <PageHead title={x.h1} lede={x.lede} art="web-and-phone" />

      <DocLayout
        toc={[
          { id: 'get', label: x.getTitle },
          { id: 'install', label: x.installTitle },
          { id: 'use', label: x.useTitle },
          { id: 'access', label: x.accessTitle },
          { id: 'update', label: x.updateTitle },
        ]}
      >
        <Section id="get" title={x.getTitle}>
          <div className="download-panel">
            <a className="btn btn--primary" href={EXTENSION_ZIP} download>
              {x.download}
            </a>
            <p className="download-panel__note">{x.getNote}</p>
          </div>
        </Section>

        <Section id="install" title={x.installTitle}>
          <ol className="example-steps">
            {x.installSteps.map((s, i) => (
              <li key={s.name}>
                <h3>
                  <span className="mono example-steps__num">{String(i + 1).padStart(2, '0')}</span>{' '}
                  {s.name}
                </h3>
                <p>
                  <InlineCode text={s.text} />
                </p>
              </li>
            ))}
          </ol>
          <p className="muted">{x.installNote}</p>
        </Section>

        <Section id="use" title={x.useTitle}>
          <ul className="callout-list">
            {x.useItems.map((item) => (
              <li key={item}>{fmt(item, copyNames)}</li>
            ))}
          </ul>
        </Section>

        <Section id="access" title={x.accessTitle}>
          <ul className="callout-list">
            {x.accessItems.map((item) => (
              <li key={item}>{fmt(item, copyNames)}</li>
            ))}
          </ul>
          <ul className="plain-list plain-list--tight section__more">
            <li>
              <Link to="/privacy">{x.privacyLink}</Link>
            </li>
            {isRealValue(siteConfig.githubUrl) && (
              <li>
                <a href={`${siteConfig.githubUrl}/tree/main/extension`}>{x.sourceLink}</a>
              </li>
            )}
          </ul>
        </Section>

        <Section id="update" title={x.updateTitle}>
          <ul className="callout-list">
            {x.updateItems.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Section>
      </DocLayout>
    </>
  )
}
