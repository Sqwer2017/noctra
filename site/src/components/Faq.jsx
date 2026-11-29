import { ISSUES_URL } from '../data/content'
import { useI18n } from '../lib/i18n'
import Icon from './Icon'

export default function Faq() {
  const { t } = useI18n()

  return (
    <section className="section faq" id="faq">
      <div className="container faq-grid">
        <div className="faq-intro" data-reveal>
          <span className="eyebrow">{t.faq.eyebrow}</span>
          <h2>
            {t.faq.headingBefore}
            <em>{t.faq.headingEm}</em>
            {t.faq.headingAfter}
          </h2>
          <p>{t.faq.lead}</p>
          <a className="text-link" href={ISSUES_URL} target="_blank" rel="noreferrer">
            {t.faq.ask}
            <Icon name="arrowUpRight" size={15} />
          </a>
        </div>

        <div className="faq-list">
          {t.faq.items.map((item, index) => (
            <details
              className="faq-item"
              key={`${index}-${item.q}`}
              name="noctra-faq"
              open={index === 0}
              data-reveal
              style={{ '--reveal-delay': `${Math.min(index, 4) * 40}ms` }}
            >
              <summary>
                <span>{item.q}</span>
                <span className="faq-plus" aria-hidden="true">
                  <Icon name="plus" size={16} />
                </span>
              </summary>
              <div className="faq-answer">
                <p>{item.a}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
