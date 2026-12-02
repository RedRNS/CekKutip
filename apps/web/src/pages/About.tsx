import { Link } from 'react-router-dom'
import { Disclosure } from '../components/ui/Disclosure'
import { DocLayout } from '../components/ui/DocLayout'
import { Section } from '../components/ui/Section'
import { usePageTitle } from '../hooks'
import { useI18n } from '../i18n'
import { isRealValue, siteConfig } from '../site.config'

function MaybeLink({ href, children }: { href: string; children: string }) {
  return isRealValue(href) ? <a href={href}>{children}</a> : <span>{children}</span>
}

export default function About() {
  const { t, lang } = useI18n()
  usePageTitle('about')

  return (
    <>
      <div className="page-head">
        <h1>{t.about.h1}</h1>
        <p className="lede">{t.about.lede}</p>
      </div>

      <DocLayout
        toc={[
          { id: 'story', label: t.about.storyTitle },
          { id: 'team', label: t.about.teamTitle },
          { id: 'about-limits', label: t.about.limitsTitle },
          { id: 'contact', label: t.about.contactTitle },
          { id: 'services', label: t.about.servicesTitle },
        ]}
      >
        <Section id="story" title={t.about.storyTitle}>
          <p>{t.about.story}</p>
        </Section>

        <Section id="team" title={t.about.teamTitle}>
          <p className="team-name">{siteConfig.teamName}</p>
          <ul className="member-list">
            {siteConfig.members.map((m) => (
              <li key={m.name}>
                <span className="member-list__name">{m.name}</span>
                <span className="member-list__program">
                  {lang === 'en' && m.program === 'Teknik Informatika'
                    ? 'Informatics Engineering'
                    : m.program}
                </span>
              </li>
            ))}
          </ul>
          <dl className="facts">
            <div>
              <dt>{t.about.supervisorTitle}</dt>
              <dd>{siteConfig.supervisor}</dd>
            </div>
            <div>
              <dt>{t.about.universityTitle}</dt>
              <dd>{siteConfig.university}</dd>
            </div>
            <div>
              <dt>{t.about.competitionTitle}</dt>
              <dd>{t.about.competition}</dd>
            </div>
          </dl>
        </Section>

        <Section id="about-limits" title={t.about.limitsTitle}>
          <p>
            {t.about.limits} <Link to="/how-it-works">{t.about.limitsLink}</Link>
          </p>
        </Section>

        <Section id="contact" title={t.about.contactTitle}>
          <ul className="plain-list plain-list--tight">
            <li>
              {t.about.contactEmail}:{' '}
              {isRealValue(siteConfig.contactEmail) ? (
                <a href={`mailto:${siteConfig.contactEmail}`}>{siteConfig.contactEmail}</a>
              ) : (
                siteConfig.contactEmail
              )}
            </li>
            <li>
              <MaybeLink href={siteConfig.githubUrl}>{t.about.github}</MaybeLink>
            </li>
            <li>
              <MaybeLink href={siteConfig.demoUrl}>{t.about.demo}</MaybeLink>
            </li>
          </ul>
        </Section>

        <Section id="services" title={t.about.servicesTitle}>
          <Disclosure title={t.ui.sourcesToggle} hint={t.ui.sourcesHint(t.about.services.length)}>
            <dl className="facts">
              {t.about.services.map((s) => (
                <div key={s.name}>
                  <dt>
                    <a href={s.url}>{s.name}</a>
                  </dt>
                  <dd>{s.text}</dd>
                </div>
              ))}
            </dl>
          </Disclosure>
        </Section>
      </DocLayout>
    </>
  )
}
