import { SOCIALS } from '../data/content'
import { useI18n } from '../lib/i18n'
import Icon from './Icon'

export default function Community() {
  const { t } = useI18n()

  return (
    <section className="section community" id="community">
      <div className="container">
        <div className="section-head section-head--split" data-reveal>
          <div>
            <span className="eyebrow">{t.community.eyebrow}</span>
            <h2>
              {t.community.headingBefore}
              <em>{t.community.headingEm}</em>
              {t.community.headingAfter}
            </h2>
          </div>
          <p>{t.community.lead}</p>
        </div>

        <div className="community-grid">
          {SOCIALS.map((social, index) => (
            <a
              className="social-card"
              key={social.id}
              href={social.href}
              target="_blank"
              rel="noreferrer"
              data-reveal
              style={{ '--reveal-delay': `${index * 70}ms` }}
            >
              <span className="social-card-top">
                <span className="social-icon">
                  <Icon name={social.id} size={20} />
                </span>
                <Icon name="arrowUpRight" size={16} />
              </span>
              <span className="social-name">{social.name}</span>
              <span className="social-handle">{social.handle}</span>
              <span className="social-desc">{t.community.socials[social.id] ?? social.description}</span>
            </a>
          ))}
        </div>

        <p className="community-note" data-reveal>
          <Icon name="shield" size={14} />
          {t.community.note}
        </p>
      </div>
    </section>
  )
}
