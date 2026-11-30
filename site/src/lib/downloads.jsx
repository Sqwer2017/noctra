import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import {
  ANDROID_APK_URL,
  ANDROID_RELEASES_URL,
  RELEASES_URL,
  SOURCE_URL_EN,
  SOURCE_URL_RU,
} from '../data/content'
import { useI18n } from './i18n'
import { useToast } from '../lib/toast'

const ReleasesContext = createContext(null)
const RELEASE_CACHE = 'noctra:latest-release'
const DOWNLOADS_KEY = 'noctra:downloads'
const FALLBACK_RELEASE = {
  tag: 'v1.0.1',
  exeUrl: 'https://github.com/Sqwer2017/noctra/releases/download/v1.0.1/noctra-1.0.1-win-x64.exe',
  zipUrl: 'https://github.com/Sqwer2017/noctra/releases/download/v1.0.1/noctra-1.0.1-win-x64.zip',
  size: null,
  zipSize: null,
  publishedAt: null,
}

const DEVICE_ICONS = {
  windows: 'monitor',
  android: 'smartphone',
  ios: 'smartphone',
  macos: 'laptop',
  linux: 'terminal',
  unknown: 'monitor',
}

export function detectDevice() {
  if (typeof navigator === 'undefined') return 'unknown'
  const ua = navigator.userAgent
  const touch = navigator.maxTouchPoints > 1
  if (/Android/i.test(ua)) return 'android'
  if (/iPhone|iPad|iPod/i.test(ua)) return 'ios'
  if (/Macintosh/i.test(ua) && touch) return 'ios'
  if (/Windows|Win32|Win64/i.test(ua)) return 'windows'
  if (/Mac OS X|Macintosh/i.test(ua)) return 'macos'
  if (/Linux/i.test(ua)) return 'linux'
  return 'unknown'
}

function buildTarget(id, release, t, lang) {
  const tr = t.download.targets
  const sourceUrl = lang === 'ru' ? SOURCE_URL_RU : SOURCE_URL_EN
  if (id === 'windows') {
    const direct = Boolean(release.exeUrl)
    return {
      id,
      label: 'Windows',
      icon: 'monitor',
      actionLabel: tr.windows.actionLabel,
      sub: release.size ? `${tr.windows.installer} · ${formatSize(release.size, t.download.mbUnit)}` : tr.windows.subFallback,
      href: direct ? release.exeUrl : RELEASES_URL,
      direct,
      external: !direct,
      status: direct ? tr.windows.statusLive : tr.windows.statusGithub,
      tone: direct ? 'live' : 'quiet',
    }
  }
  if (id === 'android') {
    return {
      id,
      label: 'Android',
      icon: 'smartphone',
      actionLabel: tr.android.actionLabel,
      sub: tr.android.sub,
      href: ANDROID_APK_URL,
      direct: true,
      external: false,
      status: tr.android.status,
      tone: 'soft',
    }
  }
  if (id === 'ios') {
    return {
      id,
      label: 'iPhone / iPad',
      icon: 'smartphone',
      actionLabel: tr.ios.actionLabel,
      sub: tr.ios.sub,
      href: ANDROID_APK_URL,
      direct: true,
      external: false,
      status: tr.ios.status,
      tone: 'quiet',
      note: tr.ios.note,
    }
  }
  if (id === 'macos') {
    return {
      id,
      label: 'macOS',
      icon: 'laptop',
      actionLabel: tr.macos.actionLabel,
      sub: tr.macos.sub,
      href: RELEASES_URL,
      direct: false,
      external: true,
      status: tr.macos.status,
      tone: 'quiet',
    }
  }
  return {
    id: 'linux',
    label: 'Linux',
    icon: 'terminal',
    actionLabel: tr.linux.actionLabel,
    sub: tr.linux.sub,
    href: sourceUrl,
    direct: false,
    external: true,
    status: tr.linux.status,
    tone: 'quiet',
  }
}

function formatSize(bytes, unit = 'MB') {
  if (!bytes) return ''
  const megabytes = Math.round(bytes / 1024 / 1024)
  return `${megabytes} ${unit}`
}

export function formatCount(value, locale = 'ru-RU') {
  return new Intl.NumberFormat(locale).format(Math.max(0, Math.round(value)))
}

function readCache() {
  try {
    const raw = window.sessionStorage.getItem(RELEASE_CACHE)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed.data || Date.now() - parsed.time > 30 * 60 * 1000) return null
    return parsed.data
  } catch {
    return null
  }
}

function useLatestRelease() {
  const [release, setRelease] = useState(() => readCache() ?? FALLBACK_RELEASE)
  const [loading, setLoading] = useState(!readCache())

  useEffect(() => {
    if (readCache()) {
      setLoading(false)
      return undefined
    }
    const controller = new AbortController()
    const timeout = window.setTimeout(() => controller.abort(), 7000)

    fetch('https://api.github.com/repos/Sqwer2017/noctra/releases/latest', {
      signal: controller.signal,
      headers: { Accept: 'application/vnd.github+json' },
    })
      .then((response) => {
        if (!response.ok) throw new Error(`GitHub responded ${response.status}`)
        return response.json()
      })
      .then((data) => {
        const asset = data.assets?.find((item) => /\.exe$/i.test(item.name) && !/\.blockmap$/i.test(item.name))
        const zipAsset = data.assets?.find((item) => /\.zip$/i.test(item.name) && /win/i.test(item.name))
          || data.assets?.find((item) => /\.zip$/i.test(item.name))
        const payload = {
          tag: data.tag_name || FALLBACK_RELEASE.tag,
          exeUrl: asset?.browser_download_url || FALLBACK_RELEASE.exeUrl,
          zipUrl: zipAsset?.browser_download_url || FALLBACK_RELEASE.zipUrl,
          size: asset?.size || null,
          zipSize: zipAsset?.size || null,
          publishedAt: data.published_at || null,
        }
        setRelease(payload)
        setLoading(false)
        try {
          window.sessionStorage.setItem(RELEASE_CACHE, JSON.stringify({ time: Date.now(), data: payload }))
        } catch {
          // Cache is optional.
        }
      })
      .catch(() => setLoading(false))
      .finally(() => window.clearTimeout(timeout))

    return () => {
      window.clearTimeout(timeout)
      controller.abort()
    }
  }, [])

  return { release, loading }
}

function readClicks() {
  try {
    const raw = window.localStorage.getItem(DOWNLOADS_KEY)
    const value = Number.parseInt(raw ?? '0', 10)
    return Number.isFinite(value) && value >= 0 ? value : 0
  } catch {
    return 0
  }
}

const listeners = new Set()
let localClicks = typeof window === 'undefined' ? 0 : readClicks()

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return localClicks
}

function registerDownload() {
  localClicks += 1
  try {
    window.localStorage.setItem(DOWNLOADS_KEY, String(localClicks))
  } catch {
    // A failed write still bumps the in-memory counter for this session.
  }
  listeners.forEach((listener) => listener())
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== DOWNLOADS_KEY) return
    localClicks = readClicks()
    listeners.forEach((listener) => listener())
  })
}

// Simulated baseline until the site gets a real download endpoint.
const COUNTER_BASE = 13

function simulatedDownloads() {
  return COUNTER_BASE
}

function useDownloadCount() {
  const clicks = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
  return useMemo(
    () => ({ count: simulatedDownloads() + clicks, register: registerDownload }),
    [clicks],
  )
}

export function DownloadsProvider({ children }) {
  const device = useMemo(() => detectDevice(), [])
  const { release, loading } = useLatestRelease()
  const { t, lang } = useI18n()
  const toast = useToast()

  const targets = useMemo(
    () => ['windows', 'android', 'linux', 'macos'].map((id) => buildTarget(id, release, t, lang)),
    [release, t, lang],
  )
  const primary = useMemo(() => {
    if (device === 'ios') return buildTarget('ios', release, t, lang)
    return targets.find((target) => target.id === device) ?? targets[0]
  }, [device, release, targets, t, lang])
  const deviceMeta = useMemo(() => {
    const info = t.download.deviceMeta[device] ?? t.download.deviceMeta.unknown
    return { ...info, icon: DEVICE_ICONS[device] ?? 'monitor' }
  }, [device, t])
  const { count, register } = useDownloadCount()

  const start = useCallback(
    (target = primary) => {
      const msg = t.download.toasts
      if (target.direct) {
        register()
        if (target.id === 'android') {
          toast({ title: msg.androidStartTitle, text: msg.androidStartText })
        } else if (target.id === 'ios') {
          toast({ title: msg.iosStartTitle, text: msg.iosStartText })
        } else {
          toast({ title: msg.winStartTitle, text: `${msg.winStartText} ${release.tag}.` })
        }
        return
      }

      if (target.id === 'linux') {
        toast({ title: msg.linuxOpenTitle, text: msg.linuxOpenText })
      } else if (target.id === 'android') {
        toast({ title: msg.androidOpenTitle, text: msg.androidOpenText })
      } else {
        toast({ title: msg.githubOpenTitle, text: msg.githubOpenText })
      }
    },
    [primary, register, release.tag, t, toast],
  )

  const value = useMemo(
    () => ({
      device,
      deviceMeta,
      primary,
      targets,
      release,
      loading,
      count,
      start,
      androidReleasesUrl: ANDROID_RELEASES_URL,
    }),
    [device, deviceMeta, primary, targets, release, loading, count, start],
  )

  return <ReleasesContext.Provider value={value}>{children}</ReleasesContext.Provider>
}

export function useDownloads() {
  const context = useContext(ReleasesContext)
  if (!context) throw new Error('useDownloads must be used inside DownloadsProvider')
  return context
}
