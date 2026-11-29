import { useI18n } from '../lib/i18n'
import { useAnimatedNumber } from '../lib/useAnimatedNumber'
import { useInView } from '../lib/useInView'

function Stat({ stat, index }) {
  const [ref, inView] = useInView(0.4)
  const value = useAnimatedNumber(inView ? stat.value ?? 0 : 0, 1200)
  const isText = typeof stat.text === 'string'

  return (
    <div
      className="principle"
      ref={ref}
      data-reveal
      style={{ '--reveal-delay': `${index * 70}ms` }}
    >
      <span className={`principle-value ${isText ? 'principle-value--text' : ''}`}>
        {isText ? stat.text : `${value}${stat.suffix ?? ''}`}
      </span>
      <span className="principle-label">{stat.label}</span>
      <span className="principle-note">{stat.note}</span>
    </div>
  )
}

export default function Principles() {
  const { t } = useI18n()

  return (
    <section className="section principles" id="principles">
      <div className="container">
        <div className="principles-head" data-reveal>
          <span className="eyebrow">{t.principles.eyebrow}</span>
          <h2>
            {t.principles.line1}
            <br />
            <em>{t.principles.line2Em}</em>
            {t.principles.line2After}
          </h2>
          <p>{t.principles.lead}</p>
        </div>

        <div className="principles-stats">
          {t.principles.items.map((stat, index) => (
            <Stat key={`${index}-${stat.label}`} stat={stat} index={index} />
          ))}
        </div>
      </div>
    </section>
  )
}
