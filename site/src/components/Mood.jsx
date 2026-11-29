import { useI18n } from '../lib/i18n'
import Icon from './Icon'
import { AccentPicker, AtmospherePicker, MoodPreview } from './PreferencesControls'

export default function Mood({ onOpenSettings }) {
  const { t } = useI18n()

  return (
    <section className="section mood" id="mood">
      <div className="container mood-grid">
        <div className="mood-copy" data-reveal>
          <span className="eyebrow">{t.mood.eyebrow}</span>
          <h2>
            {t.mood.headingBefore}
            <em>{t.mood.headingEm}</em>
            {t.mood.headingAfter}
          </h2>
          <p>{t.mood.lead}</p>

          <div className="mood-controls" data-tour="mood">
            <AccentPicker />
            <AtmospherePicker />
          </div>

          <div className="mood-foot">
            <span className="mood-note">
              <Icon name="check" size={13} />
              {t.mood.autoSaved}
            </span>
            <button type="button" className="text-link" onClick={onOpenSettings}>
              {t.mood.moreSettings}
              <Icon name="arrowUpRight" size={15} />
            </button>
          </div>
        </div>

        <div className="mood-preview-wrap" data-reveal style={{ '--reveal-delay': '120ms' }}>
          <MoodPreview />
          <div className="mood-preview-caption">
            <span>
              <Icon name="info" size={14} />
              {t.mood.previewCaption}
            </span>
            <span>{t.mood.livePreview}</span>
          </div>
        </div>
      </div>
    </section>
  )
}
