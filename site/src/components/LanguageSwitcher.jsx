import { useEffect, useId, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n'
import Icon from './Icon'

export function LanguageMenu({ align = 'right', className = '' }) {
  const { lang, setLang, langMeta, languages, t } = useI18n()
  const [open, setOpen] = useState(false)
  const wrapRef = useRef(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return undefined
    const handlePointerDown = (event) => {
      if (!wrapRef.current?.contains(event.target)) setOpen(false)
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div className={`lang-menu ${className}`} ref={wrapRef}>
      <button
        type="button"
        className="lang-trigger"
        onClick={() => setOpen((value) => !value)}
        aria-label={t.nav.chooseLanguage}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls={menuId}
        title={`${t.nav.language}: ${langMeta.name}`}
      >
        <Icon name="globe" size={15} />
        <span className="lang-trigger-code">{langMeta.short}</span>
        <Icon name="chevronDown" size={13} className={`lang-chevron ${open ? 'is-open' : ''}`} />
      </button>

      {open ? (
        <div
          id={menuId}
          className={`lang-popover lang-popover--${align}`}
          role="listbox"
          aria-label={t.nav.chooseLanguage}
        >
          {languages.map((item) => {
            const active = item.code === lang
            return (
              <button
                key={item.code}
                type="button"
                role="option"
                aria-selected={active}
                className="lang-option"
                data-selected={active}
                onClick={() => {
                  setLang(item.code)
                  setOpen(false)
                }}
              >
                <span className="lang-option-code">{item.short}</span>
                <span className="lang-option-name">{item.name}</span>
                {active ? <Icon name="check" size={14} className="lang-option-check" /> : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

export function LanguagePicker({ compact = false }) {
  const { lang, setLang, languages, t } = useI18n()
  const name = useId()

  return (
    <fieldset className={`picker ${compact ? 'picker--compact' : ''}`}>
      <legend className="picker-legend">{t.preferences.languageLegend}</legend>
      <div className="lang-grid">
        {languages.map((item) => {
          const selected = item.code === lang
          return (
            <label className="lang-pill" data-selected={selected} key={item.code}>
              <input
                type="radio"
                name={name}
                value={item.code}
                checked={selected}
                onChange={() => setLang(item.code)}
              />
              <span className="lang-pill-code">{item.short}</span>
              <span className="lang-pill-name">{item.name}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
