import { features } from '../data/content'
import { useI18n } from '../lib/i18n'
import Icon from './Icon'

function FeatureVisual({ id, t }) {
  if (id === 'search') {
    return (
      <div className="mini-search" aria-hidden="true">
        <span className="mini-search-field">
          <Icon name="search" size={14} />
          {t.features.miniSearch}
        </span>
        <span className="mini-search-tags">
          <span>YouTube</span>
          <span>YT Music</span>
          <span>SoundCloud</span>
          <span>Deezer</span>
          <span>Apple Music</span>
          <span>{t.features.miniLocal}</span>
        </span>
      </div>
    )
  }

  if (id === 'lyrics') {
    return (
      <div className="mini-lyrics" aria-hidden="true">
        <span>{t.features.miniLyrics[0]}</span>
        <span className="mini-lyrics-active">{t.features.miniLyrics[1]}</span>
        <span>{t.features.miniLyrics[2]}</span>
      </div>
    )
  }

  if (id === 'profile') {
    return (
      <div className="mini-profile" aria-hidden="true">
        <span className="mini-level">6</span>
        <span className="mini-profile-copy">
          <span>{t.features.miniRank}</span>
          <span className="mini-progress">
            <i />
          </span>
        </span>
        <span className="mini-xp">906 / 1 100 XP</span>
      </div>
    )
  }

  if (id === 'sound') {
    return (
      <div className="mini-eq" aria-hidden="true">
        {[32, 62, 44, 78, 54, 88, 38, 68, 48, 72, 30, 58].map((height, index) => (
          <i key={index} style={{ '--bar': `${height}%`, '--delay': `${index * 70}ms` }} />
        ))}
      </div>
    )
  }

  if (id === 'privacy') {
    return (
      <div className="mini-privacy" aria-hidden="true">
        <Icon name="shield" size={20} />
        <span>{t.features.miniPrivacy[0]}</span>
        <span className="mini-privacy-line" />
        <span>{t.features.miniPrivacy[1]}</span>
      </div>
    )
  }

  return (
    <div className="mini-moods" aria-hidden="true">
      <span className="mini-mood active">{t.features.miniMoods[0]}</span>
      <span className="mini-mood">{t.features.miniMoods[1]}</span>
      <span className="mini-mood-hint">{t.features.miniMoods[2]}</span>
    </div>
  )
}

export default function Features() {
  const { t } = useI18n()

  return (
    <section className="section features" id="features">
      <div className="container">
        <div className="section-head" data-reveal>
          <span className="eyebrow">{t.features.eyebrow}</span>
          <h2>
            {t.features.headingBefore}
            <em>{t.features.headingEm}</em>
            {t.features.headingAfter}
          </h2>
          <p>{t.features.lead}</p>
        </div>

        <div className="features-grid">
          {features.map((feature, index) => {
            const copy = t.features.items.find((item) => item.id === feature.id) ?? feature
            return (
              <article
                className={`feature-card ${feature.wide ? 'feature-card--wide' : ''}`}
                key={feature.id}
                data-reveal
                style={{ '--reveal-delay': `${(index % 3) * 60}ms` }}
              >
                <div className="feature-head">
                  <span className="feature-icon">
                    <Icon name={feature.icon} size={18} />
                  </span>
                  <span className="feature-id">0{index + 1}</span>
                </div>
                <div className="feature-body">
                  <h3>{copy.title}</h3>
                  <p>{copy.text}</p>
                </div>
                <FeatureVisual id={feature.id} t={t} />
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
