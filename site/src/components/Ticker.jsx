import { useI18n } from '../lib/i18n'

function TickerGroup({ phrases }) {
  return (
    <div className="ticker-group">
      {phrases.map((phrase, idx) => (
        <span className="ticker-item" key={`${idx}-${phrase.text}`}>
          {phrase.em ? <em>{phrase.text}</em> : phrase.text}
          <span className="ticker-dot" aria-hidden="true" />
        </span>
      ))}
    </div>
  )
}

export default function Ticker() {
  const { t } = useI18n()

  return (
    <div className="ticker" aria-hidden="true">
      <div className="ticker-track">
        <TickerGroup phrases={t.ticker} />
        <TickerGroup phrases={t.ticker} />
      </div>
    </div>
  )
}
