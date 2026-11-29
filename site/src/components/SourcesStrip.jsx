import { sourcePlatforms } from '../data/content'
import { useI18n } from '../lib/i18n'
import Icon from './Icon'

export default function SourcesStrip() {
  const { t } = useI18n()

  return (
    <div className="container">
      <div className="sources" data-tour="sources" data-reveal>
        <span className="sources-label">{t.sources.label}</span>
        <div className="sources-row">
          {sourcePlatforms.map((platform) => (
            <span className="source-item" key={platform.id}>
              <span className="source-logo">
                <img src={platform.logo} alt={platform.name} loading="lazy" />
              </span>
              <span>{platform.name}</span>
            </span>
          ))}
          <span className="source-item source-item--local">
            <span className="source-logo source-logo--local">
              <Icon name="folder" size={18} />
            </span>
            <span>{t.sources.localFiles}</span>
          </span>
        </div>
      </div>
    </div>
  )
}
