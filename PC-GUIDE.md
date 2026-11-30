# Noctra PC — разработка, сборка и публикация

## Расположение

- Локально: `C:\dev\riff`
- Репозиторий: https://github.com/Sqwer2017/noctra (`main`)
- Сайт лежит в этом же репозитории: `C:\dev\riff\docs`
- Живой сайт: https://sqwer2017.github.io/noctra/
- Android — отдельно: `C:\dev\noctra-android`, репозиторий `Sqwer2017/noctra-android`

Не путать с `C:\dev\riff-publish` — это отдельная локальная копия, не рабочая папка.

## Структура PC-версии

```text
src/
  main/       — Electron main process, окна, IPC, OAuth, Google Drive, обновления
  renderer/   — интерфейс: index.html, app.js, styles.css, profile.js
  server/     — локальный сервер для стриминга, загрузок и yt-dlp
  shared/     — общие модули путей, логгера, аудио
assets/       — иконки, обложки, ресурсы
docs/         — сайт (GitHub Pages)
scripts/      — вспомогательные скрипты сборки
vendor/       — сторонние JS-библиотеки
test/         — node --test
```

Приложение Electron: `src/main/main.js` + окно `src/renderer/index.html`.
Основная логика интерфейса — `src/renderer/app.js`.

## Требования

- Node.js 22+
- npm
- Windows 10/11 x64
- `gh` CLI для релизов (по желанию)

```powershell
npm ci
```

## Запуск из исходников

```powershell
cd C:\dev\riff
npm start
```

Это запускает `electron .` из исходников. Изменения HTML/CSS/JS рендерера подхватываются после перезапуска окна; main process — после полного перезапуска приложения.

### Google Drive на PC

Windows Desktop OAuth client требует client secret. Он **не хранится в репозитории**; передавай его через переменную окружения при запуске:

```powershell
$env:NOCTRA_GOOGLE_CLIENT_SECRET="НОВЫЙ_СЕКРЕТ"
npm start
```

Client ID Windows уже прописан в `src/main/google-oauth.js` по умолчанию; при необходимости можно переопределить:

```powershell
$env:NOCTRA_GOOGLE_CLIENT_ID="...apps.googleusercontent.com"
```

Секрет не печатать в чат/логи и не коммитить.

## Быстрая сборка для проверки

```powershell
cd C:\dev\riff
npx electron-builder --win dir
```

Получится:

```text
C:\dev\riff\dist\win-unpacked\Noctra.exe
```

Это неупакованный билд — удобен для теста. Он не создаёт установщик.

## Сборка установщика

```powershell
cd C:\dev\riff
npm run dist -- --win nsis --x64 --publish never
```

Результат в `dist`:

```text
noctra-<version>-win-x64.exe
noctra-<version>-win-x64.exe.blockmap
latest.yml
```

`latest.yml` и `.blockmap` нужны автообновлению. Их тоже прикладывают к релизу.

Версия берётся из `package.json`. Перед новой сборкой подними версию:

```powershell
npm version patch --no-git-tag-version
```

`--no-git-tag-version` не создаёт коммит/тег автоматически. После этого собери установщик и проверь версию в имени файла.

## Публикация релиза на GitHub

### Вариант A: вручную через gh (рекомендуется)

1. Собери установщик с новой версией.
2. Создай обычный release (не prerelease), потому что кнопка на сайте использует `/releases/latest`:

```powershell
cd C:\dev\riff
gh release create v0.1.1 `
  "dist\noctra-0.1.1-win-x64.exe" `
  "dist\noctra-0.1.1-win-x64.exe.blockmap" `
  "dist\latest.yml" `
  --repo Sqwer2017/noctra `
  --title "Noctra v0.1.1" `
  --notes "Что нового..."
```

3. Проверить:

```powershell
gh release view v0.1.1 --repo Sqwer2017/noctra
```

Сайт (`docs/index.html`, `downloadUrl`) ведёт на `/releases/latest`, поэтому после нормального релиза кнопка сама начнёт отдавать новый установщик.

### Вариант B: через electron-builder publish

В `package.json` уже есть publish-конфиг на `Sqwer2017/noctra`. Можно отдать публикацию electron-builder:

```powershell
$env:GH_TOKEN = (gh auth token)
npm run dist -- --win nsis --x64 --publish always
```

Это самостоятельно создаст/обновит GitHub Release и приложит `latest.yml` и установщик. Использовать осторожно: версия берётся из `package.json`, а при ошибке конфигурации можно получить лишний черновик/релиз.

### CI

`.github/workflows/build.yml` запускается на push тега `v*` и собирает Windows-артефакты. Сейчас workflow **только загружает artifact**, сам релиз не создаёт. После успешной сборки нужно скачать artifact и приложить файлы к релизу через `gh release create/upload`, либо доработать workflow для публикации.

## Нумерация и теги

- Версия приложения — `package.json` (`version`).
- Установщик получает имя `noctra-<version>-win-x64.exe`.
- Git-тег для релиза: `v<version>`, например `v0.1.1`.
- Сайт ищет последний **нормальный** релиз; `--prerelease` для стабильного Windows-релиза не ставить.

## Что не коммитить

- `node_modules/`, `dist/`, `www/`, `*.exe`, `*.apk`
- `.env`, `google-oauth.enc`, `*.jks`, `*.keystore`
- локальные секреты OAuth и keystore

`.gitignore` уже покрывает основные случаи.

## Git: как пушить изменения

В репозитории часто есть локальные изменения разных частей приложения. Не делай `git add .` без проверки.

```powershell
cd C:\dev\riff
git status

git add src/renderer/app.js src/renderer/styles.css
git commit -m "Fix player layout"
git push origin main
```

Для сайта отдельно:

```powershell
git add docs/index.html docs/styles.css
git commit -m "Update site"
git push origin main
```

GitHub Pages пересобирается после пуша в `main`.

## Подпись Windows

Сейчас установщик **не подписан**. Smart App Control и SmartScreen могут показывать предупреждение. Подпись через SignPath пока не подключена; сертификат и пароль не коммитить. Если появится сертификат, его добавляют в electron-builder через переменные окружения/секреты CI.

## Частые проблемы

- **Запускается старая версия.** Закрой Noctra полностью, включая трей, и запускай `dist\win-unpacked\Noctra.exe` или `npm start`; старый процесс перехватывает запуск.
- **Google Drive: `client_secret is missing`.** Запусти с `NOCTRA_GOOGLE_CLIENT_SECRET`; не используй старый exe без поддержки секрета.
- **Google Drive: 400 Invalid JSON.** Проверь, что используется исправленный `driveUploadBackup` с `/upload/drive/v3/files`.
- **Сайт не обновился.** Pages собирается 20–60 секунд; проверь `gh api repos/Sqwer2017/noctra/pages/builds/latest`.
- **`npm version` падает.** Есть незакоммиченные изменения; либо закоммить их, либо используй `npm version patch --no-git-tag-version`.
- **Сборка без интернета/yt-dlp.** Для установщика нужны зависимости; `npm ci` должен пройти. Ошибки сетевых тестов не всегда означают поломку сборки.

## Быстрый чек-лист

1. `git status` — понять, что уже изменено.
2. `npm start` — проверить UI из исходников.
3. `npx electron-builder --win dir` — быстрый exe для теста.
4. Поднять версию: `npm version patch --no-git-tag-version`.
5. `npm run dist -- --win nsis --x64 --publish never`.
6. Проверить `dist\noctra-<version>-win-x64.exe`.
7. `gh release create v<version> ...` с exe, blockmap и latest.yml.
8. Проверить сайт и `/releases/latest`.
