import { useEffect, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n'
import { usePreferences } from '../lib/preferences'
import { useBodyLock } from '../lib/useBodyLock'
import { useDialogFocus } from '../lib/useDialogFocus'
import Icon from './Icon'
import { LanguageMenu } from './LanguageSwitcher'
import Logo from './Logo'
import { AccentPicker, AtmospherePicker, GuidePicker, MoodPreview } from './PreferencesControls'

export default function Welcome({ onDone }) {
  const [step, setStep] = useState(0)
  const { preferences } = usePreferences()
  const { t } = useI18n()
  const steps = t.welcome.steps
  const panelRef = useRef(null)
  const headingRef = useRef(null)

  useBodyLock(true)
  useDialogFocus(true, () => onDone({ tour: false }), panelRef, headingRef)

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [step])

  const finish = () => onDone({ tour: preferences.guide !== 'silent' })

  return (
    <div className="welcome" role="dialog" aria-modal="true" aria-labelledby="welcome-title" ref={panelRef}>
      <div className="welcome-backdrop" aria-hidden="true" />
      <div className="welcome-top container">
        <Logo size={30} />
        <div className="welcome-top-actions">
          <LanguageMenu />
          <button className="welcome-skip" type="button" onClick={() => onDone({ tour: false })}>
            {t.welcome.skip}
          </button>
        </div>
      </div>

      <div className="welcome-shell container">
        <div className="welcome-copy">
          <span className="welcome-kicker">{steps[step].kicker}</span>
          <div className="welcome-step" key={step}>
            <h2 id="welcome-title" tabIndex={-1} ref={headingRef}>
              {steps[step].title}
            </h2>
            <p>{steps[step].text}</p>

            <div className="welcome-control">
              {step === 0 ? <GuidePicker /> : null}
              {step === 1 ? <AccentPicker /> : null}
              {step === 2 ? <AtmospherePicker /> : null}
            </div>
          </div>

          <div className="welcome-actions">
            <div className="welcome-progress" aria-label={t.welcome.stepAria(step + 1)}>
              {steps.map((item, index) => (
                <span key={item.kicker} data-active={index === step} data-done={index < step} />
              ))}
              <small>0{step + 1} / 03</small>
            </div>

            <div className="welcome-buttons">
              {step > 0 ? (
                <button className="btn btn-ghost" type="button" onClick={() => setStep(step - 1)}>
                  {t.welcome.back}
                </button>
              ) : null}
              {step < steps.length - 1 ? (
                <button className="btn btn-primary" type="button" onClick={() => setStep(step + 1)}>
                  {t.welcome.next}
                  <Icon name="arrowRight" size={16} />
                </button>
              ) : (
                <button className="btn btn-primary" type="button" onClick={finish}>
                  {t.welcome.start}
                  <Icon name="arrowRight" size={16} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="welcome-aside">
          <MoodPreview />
          <div className="welcome-aside-note">
            <Icon name="check" size={13} />
            {t.welcome.note}
          </div>
        </div>
      </div>
    </div>
  )
}
