import { RELEASES_URL } from '../data/content'
import { formatCount, useDownloads } from '../lib/downloads'
import { useI18n } from '../lib/i18n'
import { useAnimatedNumber } from '../lib/useAnimatedNumber'
import Icon from './Icon'

export default function Download() {
  const { device, primary, targets, release, count, start } = useDownloads()
  const { t, locale } = useI18n()
  const animatedCount = useAnimatedNumber(count)
  const deviceLine = t.download.deviceLines[device] ?? t.download.deviceLines.unknown
  const note = t.download.notes[device] ?? t.download.notes.unknown

  return (
    <section className="section download" id="download">
      <div className="container">
        <div className="download-panel" data-reveal>
          <div className="download-main">
            <span className="eyebrow">{t.download.eyebrow}</span>
            <h2>
              {t.download.headingBefore}
              <em>{t.download.headingEm}</em>
              {t.download.headingAfter}
            </h2>
            <p className="download-line">{deviceLine}</p>

            <div className="download-device">
              <span className="download-device-icon">
                <Icon name={primary.id === 'ios' ? 'smartphone' : primary.icon} size={20} />
              </span>
              <span className="download-device-copy">
                <span>{t.download.detected}</span>
                <strong>{primary.id === 'ios' ? 'iPhone / iPad' : primary.label}</strong>
              </span>
              <span className={`tag tag--${primary.tone}`}>{primary.status}</span>
            </div>

            <a
              className="btn btn-primary btn-xl download-primary"
              data-tour="download"
              href={primary.href}
              onClick={() => start(primary)}
              target={primary.external ? '_blank' : undefined}
              rel={primary.external ? 'noreferrer' : undefined}
            >
              <Icon name="download" size={19} />
              {primary.actionLabel}
              <Icon name="arrowRight" size={17} className="btn-icon-end" />
            </a>

            <div className="download-meta">
              <span>
                {release.tag} · {primary.sub}
              </span>
              <span>
                <strong>{formatCount(animatedCount, locale)}</strong> {t.download.downloadsWord}
              </span>
            </div>

            <p className="download-note">
              <Icon name="info" size={14} />
              {note}
            </p>
          </div>

          <div className="download-side">
            <div className="download-side-head">
              <span>{t.download.allPlatforms}</span>
              <span>{t.download.statusCol}</span>
            </div>
            <div className="platform-list">
              {targets.map((target) => (
                <a
                  className="platform-row"
                  key={target.id}
                  href={target.href}
                  onClick={() => start(target)}
                  target={target.external ? '_blank' : undefined}
                  rel={target.external ? 'noreferrer' : undefined}
                  data-active={target.id === primary.id}
                >
                  <span className="platform-icon">
                    <Icon name={target.icon} size={18} />
                  </span>
                  <span className="platform-copy">
                    <strong>{target.label}</strong>
                    <small>{target.sub}</small>
                  </span>
                  <span className={`tag tag--${target.tone}`}>{target.status}</span>
                  <Icon name={target.external ? 'arrowUpRight' : 'download'} size={15} />
                </a>
              ))}
            </div>

            <a className="download-all" href={RELEASES_URL} target="_blank" rel="noreferrer">
              {t.download.allReleases}
              <Icon name="arrowUpRight" size={15} />
            </a>

            <div className="download-side-foot">
              <span>
                <Icon name="shield" size={14} />
                {t.download.noAds}
              </span>
              <span>MIT · open source</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
