import {
  ISSUES_URL,
  LICENSE_URL,
  NOTICE_URL,
  PRIVACY_URL,
  RELEASES_URL,
  REPO_URL,
  SOCIALS,
} from '../data/content'
import { useI18n } from '../lib/i18n'
import Icon from './Icon'
import Logo from './Logo'

const FOOTER_NAV = [
  { href: '#features', key: 'features' },
  { href: '#screens', key: 'screens' },
  { href: '#mood', key: 'mood' },
  { href: '#download', key: 'download' },
]

export default function Footer({ onOpenSettings, onStartTour, onReplayIntro }) {
  const { t } = useI18n()

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand" data-reveal>
            <Logo size={38} />
            <p>{t.footer.tagline}</p>
            <span className="footer-brand-desc">{t.footer.desc}</span>
            <div className="footer-socials">
              {SOCIALS.map((social) => (
                <a
                  key={social.id}
                  href={social.href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${social.name}: ${social.handle}`}
                  title={`${social.name} · ${social.handle}`}
                >
                  <Icon name={social.id} size={16} />
                </a>
              ))}
            </div>
          </div>

          <div className="footer-cols">
            <div className="footer-col">
              <h3>{t.footer.productCol}</h3>
              {FOOTER_NAV.map((link) => (
                <a key={link.href} href={link.href}>
                  {t.nav[link.key]}
                </a>
              ))}
              <a href={RELEASES_URL} target="_blank" rel="noreferrer">
                {t.footer.allReleases}
              </a>
            </div>

            <div className="footer-col">
              <h3>{t.footer.projectCol}</h3>
              <a href={REPO_URL} target="_blank" rel="noreferrer">
                GitHub
              </a>
              <a href={ISSUES_URL} target="_blank" rel="noreferrer">
                Issues
              </a>
              <a href={LICENSE_URL} target="_blank" rel="noreferrer">
                {t.footer.license}
              </a>
              <a href={PRIVACY_URL} target="_blank" rel="noreferrer">
                {t.footer.privacy}
              </a>
            </div>

            <div className="footer-col">
              <h3>{t.footer.customizeCol}</h3>
              <button type="button" onClick={onOpenSettings}>
                {t.footer.appearance}
              </button>
              <button type="button" onClick={onStartTour}>
                {t.footer.takeTour}
              </button>
              <button type="button" onClick={onReplayIntro}>
                {t.footer.intro}
              </button>
            </div>
          </div>
        </div>

        <div className="footer-bottom">
          <span>© 2026 Noctra · MIT</span>
          <span className="footer-credit">
            {t.footer.basedOn}{' '}
            <a href="https://github.com/rootscripts/riff" target="_blank" rel="noreferrer">
              Riff
            </a>{' '}
            ·{' '}
            <a href={NOTICE_URL} target="_blank" rel="noreferrer">
              NOTICE
            </a>
          </span>
          <span>{t.footer.trademarks}</span>
        </div>

        <div className="footer-wordmark" aria-hidden="true">
          noctra
        </div>
      </div>
    </footer>
  )
}
