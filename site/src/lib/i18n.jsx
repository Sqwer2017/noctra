import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { LANGUAGES, SUPPORTED_LANG_CODES, TRANSLATIONS } from '../data/translations'

const STORAGE_KEY = 'noctra:lang'

function normalizeLang(raw) {
  if (!raw || typeof raw !== 'string') return null
  const base = raw.trim().toLowerCase().split(/[-_]/)[0]
  if (SUPPORTED_LANG_CODES.includes(base)) return base
  if (base === 'be' || base === 'kk') return 'ru'
  return null
}

function detectInitialLang() {
  if (typeof window === 'undefined') return 'ru'

  try {
    const queryLang = normalizeLang(new URLSearchParams(window.location.search).get('lang'))
    if (queryLang) return queryLang
  } catch {
    // Ignore malformed search strings.
  }

  try {
    const saved = normalizeLang(window.localStorage.getItem(STORAGE_KEY))
    if (saved) return saved
  } catch {
    // Private browsing or blocked storage.
  }

  try {
    const list = Array.isArray(navigator.languages) && navigator.languages.length
      ? navigator.languages
      : [navigator.language]
    for (const candidate of list) {
      const matched = normalizeLang(candidate)
      if (matched) return matched
    }
  } catch {
    // Ignore navigator access errors.
  }

  return 'en'
}

const I18nContext = createContext(null)

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(detectInitialLang)

  const setLang = useCallback((next) => {
    const normalized = normalizeLang(next)
    if (!normalized) return
    setLangState(normalized)
    try {
      window.localStorage.setItem(STORAGE_KEY, normalized)
    } catch {
      // Storage is optional.
    }
  }, [])

  const langMeta = useMemo(() => LANGUAGES.find((item) => item.code === lang) ?? LANGUAGES[0], [lang])
  const t = useMemo(() => TRANSLATIONS[lang] ?? TRANSLATIONS.en, [lang])

  useEffect(() => {
    document.documentElement.lang = lang
    if (t.meta?.title) document.title = t.meta.title
    const desc = document.querySelector('meta[name="description"]')
    if (desc && t.meta?.description) desc.setAttribute('content', t.meta.description)
  }, [lang, t])

  const value = useMemo(
    () => ({
      lang,
      setLang,
      t,
      locale: langMeta.locale,
      langMeta,
      languages: LANGUAGES,
    }),
    [lang, setLang, t, langMeta],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n() {
  const context = useContext(I18nContext)
  if (!context) throw new Error('useI18n must be used inside I18nProvider')
  return context
}
