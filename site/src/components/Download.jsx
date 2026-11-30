import { RELEASES_URL } from '../data/content'
import { formatCount, useDownloads } from '../lib/downloads'
import { useI18n } from '../lib/i18n'
import { useAnimatedNumber } from '../lib/useAnimatedNumber'
import Icon from './Icon'

const WIN_GUIDE_COPY = {
  en: {
    zipLabel: 'Download Portable ZIP',
    title: 'Windows blocked the installer?',
    intro: 'Noctra is open-source and currently unsigned, so Windows may show a warning:',
    step1Label: 'SmartScreen ("Windows protected your PC"):',
    step1Text: 'Click "More info" → "Run anyway".',
    step2Label: 'Windows 11 Smart App Control (hard block):',
    step2Text: 'Open Windows Security → App & browser control → Smart App Control settings → turn Off, or extract the Portable ZIP instead.',
  },
  ru: {
    zipLabel: 'Скачать Portable ZIP',
    title: 'Windows блокирует установщик?',
    intro: 'У Noctra пока нет платной цифровой подписи, поэтому Windows может показать предупреждение:',
    step1Label: 'SmartScreen («Система Windows защитила ваш компьютер»):',
    step1Text: 'Нажмите «Подробнее» → «Выполнить в любом случае».',
    step2Label: 'Smart App Control в Windows 11 (полная блокировка):',
    step2Text: 'Откройте «Безопасность Windows» → «Управление приложениями и браузером» → «Параметры Smart App Control» → отключите, либо скачайте Portable ZIP.',
  },
  uk: {
    zipLabel: 'Завантажити Portable ZIP',
    title: 'Windows блокує інсталятор?',
    intro: 'Noctra наразі не має платного цифрового підпису, тому Windows може показати попередження:',
    step1Label: 'SmartScreen («Windows захистила ваш ПК»):',
    step1Text: 'Натисніть «Докладніше» → «Виконати в будь-якому разі».',
    step2Label: 'Smart App Control у Windows 11:',
    step2Text: 'Відкрийте «Безпека Windows» → «Керування програмами та браузером» → «Smart App Control» → вимкніть або скористайтеся Portable ZIP.',
  },
  de: {
    zipLabel: 'Portable ZIP herunterladen',
    title: 'Windows blockiert den Installer?',
    intro: 'Noctra ist Open-Source und noch unsigniert, daher kann Windows eine Warnung anzeigen:',
    step1Label: 'SmartScreen:',
    step1Text: 'Auf „Weitere Informationen“ → „Trotzdem ausführen“ klicken.',
    step2Label: 'Windows 11 Smart App Control:',
    step2Text: 'Windows-Sicherheit → App- & Browsersteuerung → Smart App Control deaktivieren oder die Portable ZIP verwenden.',
  },
  es: {
    zipLabel: 'Descargar ZIP portátil',
    title: '¿Windows bloquea el instalador?',
    intro: 'Noctra es de código abierto y no tiene firma de pago, por lo que Windows puede mostrar un aviso:',
    step1Label: 'SmartScreen:',
    step1Text: 'Pulsa «Más información» → «Ejecutar de todas formas».',
    step2Label: 'Smart App Control (Windows 11):',
    step2Text: 'Abre Seguridad de Windows → Control de aplicaciones y navegador → Smart App Control → Desactivar, o usa el ZIP portátil.',
  },
  fr: {
    zipLabel: 'Télécharger le ZIP portable',
    title: 'Windows bloque l’installateur ?',
    intro: 'Noctra est open source et non signé, Windows peut donc afficher un avertissement :',
    step1Label: 'SmartScreen :',
    step1Text: 'Cliquez sur « Informations complémentaires » → « Exécuter quand même ».',
    step2Label: 'Smart App Control (Windows 11) :',
    step2Text: 'Sécurité Windows → Contrôle des applications et du navigateur → Smart App Control → Désactiver, ou utilisez le ZIP portable.',
  },
  pl: {
    zipLabel: 'Pobierz Portable ZIP',
    title: 'Windows blokuje instalator?',
    intro: 'Noctra jest open-source i nie ma płatnego podpisu, więc Windows może pokazać ostrzeżenie:',
    step1Label: 'SmartScreen:',
    step1Text: 'Kliknij „Więcej informacji” → „Uruchom mimo to”.',
    step2Label: 'Smart App Control (Windows 11):',
    step2Text: 'Zabezpieczenia Windows → Kontrola aplikacji i przeglądarki → Smart App Control → Wyłącz, lub użyj wersji Portable ZIP.',
  },
  pt: {
    zipLabel: 'Baixar ZIP portátil',
    title: 'O Windows bloqueou o instalador?',
    intro: 'O Noctra é open-source e não assinado, por isso o Windows pode exibir um aviso:',
    step1Label: 'SmartScreen:',
    step1Text: 'Clique em “Mais informações” → “Executar assim mesmo”.',
    step2Label: 'Smart App Control (Windows 11):',
    step2Text: 'Segurança do Windows → Controle de aplicativos e navegador → Smart App Control → Desativar, ou use o ZIP portátil.',
  },
}

export default function Download() {
  const { device, primary, targets, release, count, start } = useDownloads()
  const { t, lang, locale } = useI18n()
  const animatedCount = useAnimatedNumber(count)
  const deviceLine = t.download.deviceLines[device] ?? t.download.deviceLines.unknown
  const note = t.download.notes[device] ?? t.download.notes.unknown
  const winGuide = WIN_GUIDE_COPY[lang] ?? WIN_GUIDE_COPY.en

  return (
    <section className="section download" id="download">
      <div className="container">
        <div className="download-panel" data-reveal>
          <div className="download-main">
            <span className="eyebrow">{t.download.eyebrow}</span>
            <h2>
              {t.download.headingBefore}
              <em>{t.download.headingEm}</em>
              {t.download.headingAfter}
            </h2>
            <p className="download-line">{deviceLine}</p>

            <div className="download-device">
              <span className="download-device-icon">
                <Icon name={primary.id === 'ios' ? 'smartphone' : primary.icon} size={20} />
              </span>
              <span className="download-device-copy">
                <span>{t.download.detected}</span>
                <strong>{primary.id === 'ios' ? 'iPhone / iPad' : primary.label}</strong>
              </span>
              <span className={`tag tag--${primary.tone}`}>{primary.status}</span>
            </div>

            <div className="download-cta-row">
              <a
                className="btn btn-primary btn-xl download-primary"
                data-tour="download"
                href={primary.href}
                onClick={() => start(primary)}
                target={primary.external ? '_blank' : undefined}
                rel={primary.external ? 'noreferrer' : undefined}
              >
                <Icon name="download" size={19} />
                {primary.actionLabel}
                <Icon name="arrowRight" size={17} className="btn-icon-end" />
              </a>

              {release.zipUrl && (primary.id === 'windows' || device === 'windows') && (
                <a
                  className="btn btn-ghost download-zip-btn"
                  href={release.zipUrl}
                  onClick={() => start({ ...primary, href: release.zipUrl, direct: true })}
                >
                  <Icon name="download" size={15} />
                  {winGuide.zipLabel}
                </a>
              )}
            </div>

            <div className="download-meta">
              <span>
                {release.tag} · {primary.sub}
              </span>
              <span>
                <strong>{formatCount(animatedCount, locale)}</strong> {t.download.downloadsWord}
              </span>
            </div>

            <p className="download-note">
              <Icon name="info" size={14} />
              {note}
            </p>

            <details className="win-smartscreen-guide">
              <summary>
                <Icon name="shield" size={14} />
                <span>{winGuide.title}</span>
              </summary>
              <div className="win-smartscreen-body">
                <p>{winGuide.intro}</p>
                <ul>
                  <li>
                    <strong>{winGuide.step1Label}</strong> {winGuide.step1Text}
                  </li>
                  <li>
                    <strong>{winGuide.step2Label}</strong> {winGuide.step2Text}
                  </li>
                </ul>
              </div>
            </details>
          </div>

          <div className="download-side">
            <div className="download-side-head">
              <span>{t.download.allPlatforms}</span>
              <span>{t.download.statusCol}</span>
            </div>
            <div className="platform-list">
              {targets.map((target) => (
                <a
                  className="platform-row"
                  key={target.id}
                  href={target.href}
                  onClick={() => start(target)}
                  target={target.external ? '_blank' : undefined}
                  rel={target.external ? 'noreferrer' : undefined}
                  data-active={target.id === primary.id}
                >
                  <span className="platform-icon">
                    <Icon name={target.icon} size={18} />
                  </span>
                  <span className="platform-copy">
                    <strong>{target.label}</strong>
                    <small>{target.sub}</small>
                  </span>
                  <span className={`tag tag--${target.tone}`}>{target.status}</span>
                  <Icon name={target.external ? 'arrowUpRight' : 'download'} size={15} />
                </a>
              ))}
            </div>

            <a className="download-all" href={RELEASES_URL} target="_blank" rel="noreferrer">
              {t.download.allReleases}
              <Icon name="arrowUpRight" size={15} />
            </a>

            <div className="download-side-foot">
              <span>
                <Icon name="shield" size={14} />
                {t.download.noAds}
              </span>
              <span>MIT · open source</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
