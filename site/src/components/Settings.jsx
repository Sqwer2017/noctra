import { useRef } from 'react'
import { useI18n } from '../lib/i18n'
import { usePreferences } from '../lib/preferences'
import { useBodyLock } from '../lib/useBodyLock'
import { useDialogFocus } from '../lib/useDialogFocus'
import { useToast } from '../lib/toast'
import Icon from './Icon'
import { LanguagePicker } from './LanguageSwitcher'
import { AccentPicker, AtmospherePicker, GuidePicker, MoodPreview } from './PreferencesControls'

export default function Settings({ open, onClose, onReplayIntro, onStartTour }) {
  const panelRef = useRef(null)
  const closeRef = useRef(null)
  const { reset } = usePreferences()
  const { t } = useI18n()
  const toast = useToast()

  useBodyLock(open)
  useDialogFocus(open, onClose, panelRef, closeRef)

  if (!open) return null

  const handleReset = () => {
    reset()
    toast({ title: t.settings.resetTitle, text: t.settings.resetText })
  }

  return (
    <div className="drawer">
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />

      <aside className="settings-panel" role="dialog" aria-modal="true" aria-labelledby="settings-title" ref={panelRef}>
        <div className="settings-head">
          <span className="settings-heading">
            <span className="eyebrow">{t.settings.eyebrow}</span>
            <h2 id="settings-title">{t.settings.title}</h2>
          </span>
          <button className="icon-btn" type="button" onClick={onClose} aria-label={t.settings.closeAria} ref={closeRef}>
            <Icon name="close" size={20} />
          </button>
        </div>

        <div className="settings-scroll">
          <div className="settings-preview">
            <MoodPreview compact />
          </div>

          <LanguagePicker compact />
          <GuidePicker />
          <AccentPicker compact />
          <AtmospherePicker compact />

          <div className="settings-links">
            <button type="button" onClick={onStartTour}>
              <span>
                <Icon name="sparkle" size={17} />
                {t.settings.startTour}
              </span>
              <Icon name="arrowRight" size={16} />
            </button>
            <button type="button" onClick={onReplayIntro}>
              <span>
                <Icon name="play" size={17} />
                {t.settings.replayIntro}
              </span>
              <Icon name="arrowRight" size={16} />
            </button>
          </div>
        </div>

        <div className="settings-foot">
          <button className="settings-reset" type="button" onClick={handleReset}>
            <Icon name="refresh" size={15} />
            {t.settings.reset}
          </button>
          <button className="btn btn-primary" type="button" onClick={onClose}>
            {t.settings.done}
          </button>
        </div>
      </aside>
    </div>
  )
}
