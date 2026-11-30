// Noctra Encore: counts what you actually listen to (a play counts after 30s, or half of a short song) and
// plays it back: the "On repeat" top 3 on the home page and a story-style recap you can open any time.
// Everything stays locally in storage (and syncs via Google Drive backup between PC and Android).
(() => {
  const KEY = 'muriel_listens_v1';
  const ALT_KEY = 'riff_listens_v1';
  const COUNT_AFTER = 30;
  const PERIODS = { week: 'This week', month: 'This month', year: 'This year', all: 'All time' };
  const FALLBACK_ART = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" rx="14" fill="#1e2028"/><circle cx="40" cy="40" r="18" fill="none" stroke="#a855f7" stroke-opacity=".45" stroke-width="3"/><circle cx="40" cy="40" r="5" fill="#a855f7" fill-opacity=".65"/></svg>');

  const getLang = () => (localStorage.getItem('riff_ui_lang') || localStorage.getItem('muriel_ui_lang') || 'en').toLowerCase().split('-')[0];

  const PC_RU = {
    'This week': 'На этой неделе',
    'This month': 'В этом месяце',
    'This year': 'В этом году',
    'All time': 'Всё время',
    'Week': 'Неделя',
    'Month': 'Месяц',
    'On repeat': 'При повторе',
    "Your most played songs show up here once you've listened for a bit.": 'Ваши самые частые треки появятся здесь, когда вы немного послушаете музыку.',
    'Not much yet': 'Пока недостаточно данных',
    'Play some songs and come back: Encore fills up as you listen.': 'Включите пару песен и загляните позже: Encore наполняется по мере прослушивания.',
    'Night owl': 'Полуночник',
    'Most of your listening happens after 10pm.': 'Больше всего вы слушаете музыку после 22:00.',
    'Early bird': 'Ранняя пташка',
    'You start the day with music.': 'Вы начинаете свой день с музыки.',
    'Daytime regular': 'Дневной меломан',
    'Music keeps your days moving.': 'Музыка сопровождает ваш день.',
    'Evening wind-down': 'Вечерний слушатель',
    'Your evenings have a soundtrack.': 'У ваших вечеров есть собственный саундтрек.',
    '{0}, played back.': '{0}: ваши итоги.',
    'Start': 'Начать',
    'You listened for': 'Вы слушали',
    'Your #1 song': 'Ваш трек #1',
    'Your top songs': 'Ваши главные треки',
    'Top songs': 'Топ треков',
    'Top artists': 'Топ артистов',
    "You're a": 'Ваш ритм',
    'You listened on': 'Дней с музыкой',
    'Minutes': 'Минут',
    'Play my top songs': 'Слушать мой топ',
    'Share': 'Поделиться',
    'Close': 'Закрыть',
    'My Noctra Encore': 'Мой Noctra Encore',
    'My Noctra Encore ({0})': 'Мой Noctra Encore ({0})',
    '{0} minutes of music': '{0} минут музыки',
    'Noctra: free music app, no ads, no login.': 'Noctra: бесплатная музыка без рекламы и лишних ограничений.',
    'Copied your Encore': 'Итоги Encore скопированы',
    'Longest streak: {0} day in a row': 'Рекорд подряд: {0} день',
    'Longest streak: {0} days in a row': 'Рекорд подряд: {0} дн.',
    '{0} play': '{0} прослушивание',
    '{0} plays': '{0} прослушиваний',
    '{0} minute': '{0} минута',
    '{0} minutes': '{0} минут',
    '{0} day': '{0} день',
    '{0} days': '{0} дней',
  };

  // ---------- storage ----------
  let db;
  try { db = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { db = null; }
  if (!db || db.v !== 1 || typeof db.days !== 'object' || Object.keys(db.days || {}).length === 0) {
    try {
      const alt = JSON.parse(localStorage.getItem(ALT_KEY) || 'null');
      if (alt && alt.days && Object.keys(alt.days).length > 0) db = alt;
    } catch (e) {}
  }
  if (!db || db.v !== 1 || typeof db.days !== 'object') db = { v: 1, tracks: {}, days: {} };

  let saveTimer = null;
  const save = () => {
    clearTimeout(saveTimer); saveTimer = null;
    try {
      const json = JSON.stringify(db);
      localStorage.setItem(KEY, json);
      localStorage.setItem(ALT_KEY, json);
      if (window.__RIFF_STORAGE_MAP__) {
        window.__RIFF_STORAGE_MAP__[KEY] = json;
        window.__RIFF_STORAGE_MAP__[ALT_KEY] = json;
      }
      if (window.electronAPI && typeof window.electronAPI.storageSaveSync === 'function' && window.__RIFF_STORAGE_MAP__) {
        try { window.electronAPI.storageSaveSync(window.__RIFF_STORAGE_MAP__); } catch (_) {}
      }
    } catch (e) {}
  };
  const saveSoon = () => { if (!saveTimer) saveTimer = setTimeout(save, 5000); };

  const pad = (n) => String(n).padStart(2, '0');
  const KEEP_DAYS = 400;
  function compact(keepDays = KEEP_DAYS) {
    const d0 = new Date(Date.now() - keepDays * 864e5);
    const cutoff = `${d0.getFullYear()}-${pad(d0.getMonth() + 1)}-${pad(d0.getDate())}`;
    let changed = false;
    for (const [d, b] of Object.entries(db.days)) {
      if (d >= cutoff) continue;
      const old = db.old || (db.old = { k: {}, h: new Array(24).fill(0), days: 0, secs: 0 });
      let any = false;
      for (const [k, [n, sec]] of Object.entries(b.k || {})) {
        if (n || sec > 20) any = true;
        if (!n) { old.secs += sec; continue; }
        const e = old.k[k] || (old.k[k] = [0, 0]);
        e[0] += n; e[1] += sec;
      }
      (b.h || []).forEach((n, i) => { old.h[i] += n; });
      if (any) old.days += 1;
      delete db.days[d];
      changed = true;
    }
    const used = new Set(Object.keys((db.old && db.old.k) || {}));
    for (const b of Object.values(db.days)) for (const k of Object.keys(b.k || {})) used.add(k);
    for (const k of Object.keys(db.tracks)) if (!used.has(k)) { delete db.tracks[k]; changed = true; }
    if (changed) save();
    return changed;
  }

  const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const keyOf = (t) => {
    if (!t) return '';
    const p = t.platform || 'youtube';
    if (t.id) return `${p}:${t.id}`;
    if (t.url) return `${p}:${t.url}`;
    return `${p}:${(t.title || '').trim().toLowerCase()}|${(t.artist || '').trim().toLowerCase()}`;
  };
  const remember = (t) => {
    const k = keyOf(t);
    if (k) db.tracks[k] = { t: t.title || '', a: t.artist || '', th: t.thumbnail || '', id: t.id || '', p: t.platform || 'youtube', u: t.url || '', d: Math.round(Number(t.duration) || 0) };
    return k;
  };
  const bucket = (date) => {
    const k = dayKey(date);
    return db.days[k] || (db.days[k] = { k: {}, h: new Array(24).fill(0) });
  };
  const add = (key, plays, secs, date = new Date()) => {
    if (!key) return;
    const b = bucket(date);
    const e = b.k[key] || (b.k[key] = [0, 0]);
    e[0] += plays; e[1] = Math.round(e[1] + secs);
    if (plays) b.h[date.getHours()] += plays;
    saveSoon();
  };

  function importHistory() {
    let hist = [];
    const C = window.MurielCore;
    if (C && C.state && Array.isArray(C.state.history) && C.state.history.length) hist = C.state.history;
    if (!hist.length) {
      try { hist = JSON.parse(localStorage.getItem('devsize_history') || '[]'); } catch (e) {}
    }
    const daysCount = Object.keys(db.days || {}).length;
    if (daysCount > 0 && db.imported && (db.importedCount || 0) >= (hist.length || 0)) return;

    if (Array.isArray(hist) && hist.length) {
      hist.forEach((t, i) => {
        if (!t) return;
        const played = t.playedAt ? new Date(t.playedAt) : new Date(Date.now() - (i * 3600e3 * 6));
        const dur = Math.round(Number(t.duration) || 180);
        add(remember(t), 1, dur, played);
      });
      db.importedCount = hist.length;
    }

    try {
      const pRaw = localStorage.getItem('riff_profile_v1') || localStorage.getItem('devsize_pc_profile_v1') || localStorage.getItem('muriel_profile_v1');
      if (pRaw) {
        const pObj = JSON.parse(pRaw);
        const prog = pObj && pObj.progression;
        if (prog && prog.tracksByDay && typeof prog.tracksByDay === 'object') {
          for (const [dayKey, count] of Object.entries(prog.tracksByDay)) {
            const num = Number(count) || 0;
            if (num > 0) {
              const dParts = dayKey.split('-').map(Number);
              if (dParts.length === 3) {
                const dayDate = new Date(dParts[0], dParts[1] - 1, dParts[2], 12, 0, 0);
                const b = bucket(dayDate);
                if (b && (!b.k || Object.keys(b.k).length === 0)) {
                  b.k['imported_history'] = [num, Math.round(num * 180)];
                  b.h[12] = (b.h[12] || 0) + num;
                }
              }
            }
          }
        }
      }
    } catch (_) {}

    db.imported = true;
    save();
  }

  // ---------- tracking ----------
  let cur = null;
  function commit() {
    if (cur && cur.pending > 0) { add(cur.key, 0, cur.pending); cur.pending = 0; }
  }
  function start(track) {
    commit();
    const audio = window.MurielCore && window.MurielCore.audio;
    cur = track ? { key: remember(track), track, secs: 0, pending: 0, counted: false, last: audio ? audio.currentTime || 0 : 0, ended: false } : null;
  }
  function needed() {
    const d = Number(cur.track.duration) || 0;
    return d > 0 ? Math.min(COUNT_AFTER, d * 0.5) : COUNT_AFTER;
  }
  function hook() {
    const C = window.MurielCore;
    const audio = C && C.audio;
    if (!audio) return;
    importHistory();
    if (C.state && C.state.currentTrack) start(C.state.currentTrack);
    window.addEventListener('noctra:xp', importHistory);
    window.addEventListener('muriel:account-imported', importHistory);
    window.addEventListener('muriel:track', (e) => { if (!cur || cur.ended || keyOf(e.detail) !== cur.key) start(e.detail); });
    audio.addEventListener('timeupdate', () => {
      if (!cur) return;
      const t = audio.currentTime || 0, d = t - cur.last;
      cur.last = t;
      if (audio.paused || !(d > 0 && d < 3)) return;
      cur.secs += d; cur.pending += d;
      if (!cur.counted && cur.secs >= needed()) { cur.counted = true; add(cur.key, 1, 0); renderHome(); }
      if (cur.pending >= 15) commit();
    });
    audio.addEventListener('seeked', () => { if (cur) cur.last = audio.currentTime || 0; });
    audio.addEventListener('ended', () => { if (cur) { commit(); cur.ended = true; } });
    audio.addEventListener('play', () => { if (cur && cur.ended) start(cur.track); });
    const flush = () => { commit(); save(); };
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
    window.addEventListener('pagehide', flush);
    window.addEventListener('beforeunload', flush);
    renderHome();
  }

  // ---------- stats ----------
  const cleanTitle = (t, a) => {
    const M = window.MurielLyricsMatch;
    if (!M) return { title: t, artist: a };
    const p = M.parseForLyrics(t, a);
    return { title: p.titles[0] || t, artist: p.artists[0] || a };
  };
  function rangeStart(period) {
    const now = new Date();
    if (period === 'week') return new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6);
    if (period === 'month') return new Date(now.getFullYear(), now.getMonth(), now.getDate() - 29);
    if (period === 'year') return new Date(now.getFullYear(), 0, 1);
    return new Date(0);
  }
  const sources = () => [db, ...((window.MurielSync && window.MurielSync.listenDbs && window.MurielSync.listenDbs()) || [])];
  function stats(period) {
    commit();
    const from = dayKey(rangeStart(period));
    const per = {}, hours = new Array(24).fill(0), activeDays = new Set();
    let plays = 0, secs = 0, foldedDays = 0;
    const srcs = sources();
    for (const src of srcs) {
      for (const [d, b] of Object.entries(src.days || {})) {
        if (d < from) continue;
        let any = false;
        for (const [k, [n, s]] of Object.entries(b.k || {})) {
          const e = per[k] || (per[k] = { key: k, plays: 0, secs: 0 });
          e.plays += n; e.secs += s; plays += n; secs += s;
          if (n || s > 20) any = true;
        }
        (b.h || []).forEach((n, i) => { hours[i] += n; });
        if (any) activeDays.add(d);
      }
      if (period === 'all' && src.old) {
        for (const [k, [n, sec]] of Object.entries(src.old.k || {})) {
          const e = per[k] || (per[k] = { key: k, plays: 0, secs: 0 });
          e.plays += n; e.secs += sec; plays += n; secs += sec;
        }
        secs += src.old.secs || 0;
        (src.old.h || []).forEach((n, i) => { hours[i] += n; });
        foldedDays = Math.max(foldedDays, src.old.days || 0);
      }
    }
    const trackOf = (k) => { for (const src of srcs) if (src.tracks && src.tracks[k]) return src.tracks[k]; return null; };
    const songs = Object.values(per).filter((e) => e.plays > 0 && trackOf(e.key))
      .sort((x, y) => y.plays - x.plays || y.secs - x.secs)
      .map((e) => { const t = trackOf(e.key); return { ...e, ...cleanTitle(t.t, t.a), raw: t }; });
    const artists = {};
    songs.forEach((s) => {
      const name = String(s.artist || '').split(/\s*(?:,|&|\bx\b|\bfeat\.?|\bft\.?)\s*/i)[0].trim();
      if (!name) return;
      const k = name.toLowerCase();
      const a = artists[k] || (artists[k] = { name, plays: 0, secs: 0, thumb: s.raw.th });
      a.plays += s.plays; a.secs += s.secs;
    });
    const days = [...activeDays].sort();
    let streak = 0, run = 0, prev = null;
    days.forEach((d) => { const t = Date.parse(d); run = prev !== null && t - prev <= 26 * 3600e3 ? run + 1 : 1; streak = Math.max(streak, run); prev = t; });

    const albums = {};
    songs.forEach((s) => {
      const albName = (s.raw && (s.raw.al || s.raw.album)) || s.album || '';
      const artist = s.artist || '';
      const title = albName || `${s.title} (Single)`;
      const k = `${title.toLowerCase()}::${artist.toLowerCase()}`;
      const a = albums[k] || (albums[k] = { title, artist, plays: 0, secs: 0, thumb: thumb(s) });
      a.plays += s.plays; a.secs += s.secs;
    });
    const topAlbums = Object.values(albums).sort((x, y) => y.plays - x.plays || y.secs - x.secs).slice(0, 3);
    const topArtists = Object.values(artists).sort((x, y) => y.plays - x.plays).slice(0, 5);

    let peakDay = '', peakCount = 0;
    for (const src of srcs) {
      for (const [d, b] of Object.entries(src.days || {})) {
        let cnt = 0;
        for (const [k, [n]] of Object.entries(b.k || {})) cnt += n;
        if (cnt > peakCount) { peakCount = cnt; peakDay = d; }
      }
    }

    let quizOptions = [];
    if (songs.length) {
      const correct = songs[0];
      const others = songs.slice(1, 4);
      quizOptions = [correct, ...others];
      quizOptions.sort(() => Math.random() - 0.5);
    }

    return {
      period, plays, minutes: Math.round(secs / 60), songs,
      artists: Object.values(artists).sort((x, y) => y.plays - x.plays),
      topArtists, topAlbums, peakDay, peakCount, quizOptions,
      hours, days: days.length + foldedDays, streak
    };
  }

  const toTrack = (s) => ({ id: s.raw.id, title: s.raw.t, artist: s.raw.a, thumbnail: s.raw.th, platform: s.raw.p, url: s.raw.u, duration: s.raw.d });
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const translate = (s) => {
    if (window.MurielI18n && typeof window.MurielI18n.T === 'function') return window.MurielI18n.T(s);
    if (getLang() === 'ru' && PC_RU[s]) return PC_RU[s];
    return s;
  };
  const fmt = (s, ...a) => String(translate(s)).replace(/\{(\d)\}/g, (_, i) => (a[i] != null ? a[i] : ''));
  const I18n = window.MurielI18n || {
    T: translate,
    Tf: fmt,
    Tm: fmt,
    Th: (s, ...a) => String(esc(translate(s))).replace(/\{(\d)\}/g, (_, i) => (a[i] != null ? a[i] : ''))
  };
  const Th = (s, ...a) => I18n.Th(s, ...a);
  const unit = (n, one, many) => esc(I18n.Tf(n === 1 ? `{0} ${one}` : `{0} ${many}`, '\u2063').replace('\u2063', '').trim());
  const thumb = (s) => esc((window.MurielCore && window.MurielCore.thumb ? window.MurielCore.thumb(toTrack(s)) : '') || s.raw.th || FALLBACK_ART);

  // ---------- home: "On repeat" ----------
  let homePeriod = (() => { try { return localStorage.getItem('muriel_onrepeat_period') || 'month'; } catch (e) { return 'month'; } })();
  let renderTimer = null;
  function renderHome() {
    clearTimeout(renderTimer);
    renderTimer = setTimeout(() => {
      const box = document.getElementById('section-on-repeat');
      if (!box) return;
      const st = stats(homePeriod);
      const top = st.songs.slice(0, 3);
      const chips = ['week', 'month', 'all'].map((p) => `<button type="button" class="onrepeat-chip${p === homePeriod ? ' active' : ''}" data-p="${p}">${Th(p === 'all' ? 'All time' : p === 'week' ? 'Week' : 'Month')}</button>`).join('');
      box.innerHTML = `
        <div class="onrepeat-head">
          <h3 class="section-title">${Th('On repeat')}</h3>
          <div class="onrepeat-chips">${chips}</div>
          <button type="button" class="onrepeat-encore"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 20V11M12 20V4M18 20v-6"/></svg>Encore</button>
        </div>
        ${top.length ? `<div class="onrepeat-list">${top.map((s, i) => `
          <button type="button" class="onrepeat-row" data-i="${i}">
            <span class="onrepeat-rank">${i + 1}</span>
            <img src="${thumb(s)}" alt="" loading="lazy" decoding="async">
            <span class="onrepeat-meta"><b>${esc(s.title)}</b><span>${esc(s.artist)}</span></span>
            <span class="onrepeat-count">${s.plays}<small>${unit(s.plays, 'play', 'plays')}</small></span>
          </button>`).join('')}</div>` : `<div class="onrepeat-empty">${Th("Your most played songs show up here once you've listened for a bit.")}</div>`}`;
      box.querySelectorAll('.onrepeat-chip').forEach((b) => b.addEventListener('click', () => {
        homePeriod = b.dataset.p;
        try { localStorage.setItem('muriel_onrepeat_period', homePeriod); } catch (e) {}
        renderHome();
      }));
      box.querySelector('.onrepeat-encore').addEventListener('click', () => open(homePeriod === 'all' ? 'all' : homePeriod));
      box.querySelectorAll('.onrepeat-row').forEach((r) => r.addEventListener('click', () => {
        const list = top.map(toTrack);
        window.MurielCore.playTrack(list[+r.dataset.i], list, +r.dataset.i);
      }));
    }, 60);
  }

  // ---------- Encore: the story ----------
  let overlay = null, slide = 0, slides = [], timer = null, raf = 0, current = null;
  const SLIDE_MS = 6500;

  function persona(hours) {
    const sum = (a, b) => hours.slice(a, b).reduce((x, y) => x + y, 0);
    const parts = [
      ['Night owl', 'Most of your listening happens after 10pm.', sum(22, 24) + sum(0, 5)],
      ['Early bird', 'You start the day with music.', sum(5, 10)],
      ['Daytime regular', 'Music keeps your days moving.', sum(10, 18)],
      ['Evening wind-down', 'Your evenings have a soundtrack.', sum(18, 22)],
    ].sort((a, b) => b[2] - a[2]);
    return parts[0];
  }

  function build(st) {
    const isRu = getLang() === 'ru';
    const label = I18n.T(PERIODS[st.period]);
    if (!st.songs.length) {
      return [`<div class="enc-slide enc-center"><h1 class="enc-big">${Th('Not much yet')}</h1><p class="enc-sub">${Th('Play some songs and come back: Encore fills up as you listen.')}</p>${pickers(st.period)}</div>`];
    }
    const s1 = st.songs[0];
    const [pName, pText] = persona(st.hours).map((x) => (typeof x === 'string' ? I18n.T(x) : x));
    const maxH = Math.max(1, ...st.hours);
    const list = (items, fn) => `<ol class="enc-list">${items.map(fn).join('')}</ol>`;
    return [
      `<div class="enc-slide enc-center"><p class="enc-kicker enc-kicker-badge">Noctra Encore</p><h1 class="enc-big">${Th('{0}, played back.', esc(label)).replace(`${esc(label)},`, `${esc(label)},<br>`)}</h1>${pickers(st.period)}<button type="button" class="enc-go" data-next>${Th('Start')}</button></div>`,
      `<div class="enc-slide enc-center"><div class="enc-hero-card"><p class="enc-kicker enc-kicker-badge">${Th('You listened for')}</p><h1 class="enc-num enc-num-glow" data-count="${st.minutes}">0</h1><p class="enc-big enc-sm">${unit(st.minutes, 'minute', 'minutes')}</p><div class="enc-stat-pills"><span class="enc-stat-chip"><b>${st.plays.toLocaleString()}</b> ${esc(isRu ? 'прослушиваний' : 'plays')}</span><span class="enc-stat-chip"><b>${st.songs.length.toLocaleString()}</b> ${esc(isRu ? 'треков' : 'songs')}</span></div></div></div>`,
      (st.quizOptions && st.quizOptions.length > 1) ? `
      <div class="enc-slide enc-center enc-quiz-slide">
        <p class="enc-kicker enc-kicker-badge">${isRu ? 'Викторина' : 'Quiz'}</p>
        <h1 class="enc-big enc-sm">${isRu ? 'Угадайте свой трек #1' : 'Guess your #1 track'}</h1>
        <p class="enc-sub">${isRu ? 'Какую песню вы включали чаще всего?' : 'Which track was your top played?'}</p>
        <div class="enc-quiz-wrap">
          ${st.quizOptions.map((opt) => `
            <button type="button" class="enc-quiz-btn" data-key="${esc(opt.key)}">
              <img class="enc-quiz-thumb" src="${thumb(opt)}" alt="">
              <span class="enc-quiz-meta"><b>${esc(opt.title)}</b><small>${esc(opt.artist)}</small></span>
              <span class="enc-quiz-marker">?</span>
            </button>
          `).join('')}
        </div>
        <p class="enc-quiz-feedback" style="min-height:24px;margin-top:12px;font-size:13px;font-weight:600;"></p>
      </div>` : '',
      `<div class="enc-slide enc-center"><p class="enc-kicker enc-kicker-badge">${Th('Your #1 song')}</p><div class="enc-cover-halo"><img class="enc-cover" src="${thumb(s1)}" alt=""></div><h1 class="enc-big enc-title">${esc(s1.title)}</h1><p class="enc-sub">${esc(s1.artist)}</p><p class="enc-pill">${Th(s1.plays === 1 ? '{0} play' : '{0} plays', s1.plays)}</p></div>`,
      `<div class="enc-slide"><p class="enc-kicker">${Th('Your top songs')}</p>${list(st.songs.slice(0, 5), (s, i) => `<li style="--i:${i}"><span class="enc-rank">${i + 1}</span><img src="${thumb(s)}" alt=""><span><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></span><em>${s.plays}</em></li>`)}</div>`,
      (st.topArtists && st.topArtists.length > 0) ? `
      <div class="enc-slide enc-center">
        <p class="enc-kicker">👑 ${isRu ? 'Топ 5 артистов' : 'Top 5 artists'}</p>
        <h1 class="enc-big enc-sm">${isRu ? 'Ваши любимые исполнители' : 'Your favorite artists'}</h1>
        <div class="enc-artists-top5" style="display:flex;flex-direction:column;gap:8px;width:100%;max-width:340px;margin:12px auto 0;">
          ${st.topArtists.map((a, i) => `
            <div class="enc-artist-item" style="display:flex;align-items:center;gap:12px;padding:8px 12px;border-radius:14px;background:rgba(255,255,255,0.06);text-align:left;">
              <span class="enc-artist-rank" style="font-weight:800;font-size:16px;color:var(--md-sys-color-primary);min-width:20px;">${i + 1}</span>
              <img class="enc-artist-avatar" src="${esc(a.thumb || FALLBACK_ART)}" alt="" style="width:40px;height:40px;border-radius:50%;object-fit:cover;">
              <div style="flex:1;min-width:0;overflow:hidden;">
                <b style="display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:14px;">${esc(a.name)}</b>
                <small style="opacity:0.75;font-size:11px;">${a.plays} ${isRu ? 'прослушиваний' : 'plays'} · ${Math.max(1, Math.round(a.secs / 60))} ${isRu ? 'мин' : 'min'}</small>
              </div>
            </div>
          `).join('')}
        </div>
      </div>` : '',
      (st.topAlbums && st.topAlbums.length > 0) ? `
      <div class="enc-slide enc-center">
        <p class="enc-kicker">💿 ${isRu ? 'Альбомы года' : 'Albums of the year'}</p>
        <h1 class="enc-big enc-sm">${isRu ? 'Главные релизы' : 'Top releases'}</h1>
        <div class="enc-albums-grid">
          ${st.topAlbums.map((alb, i) => `
            <div class="enc-album-item" style="--i:${i}">
              <img class="enc-album-cover" src="${esc(alb.thumb || FALLBACK_ART)}" alt="">
              <span class="enc-album-title">${esc(alb.title)}</span>
              <span class="enc-album-artist">${esc(alb.artist)}</span>
              <span class="enc-pill" style="font-size:10px;padding:2px 8px;margin-top:4px;">${alb.plays} ${isRu ? 'воспр.' : 'plays'}</span>
            </div>
          `).join('')}
        </div>
      </div>` : '',
      `<div class="enc-slide enc-center"><p class="enc-kicker">${Th("You're a")}</p><h1 class="enc-big">${esc(pName)}</h1><p class="enc-sub">${esc(pText)}</p><div class="enc-hours">${st.hours.map((n, i) => `<i style="--h:${(n / maxH).toFixed(3)};--i:${i}" title="${i}:00"></i>`).join('')}</div><div class="enc-hours-axis"><span>0</span><span>6</span><span>12</span><span>18</span><span>24</span></div></div>`,
      `
      <div class="enc-slide enc-center">
        <p class="enc-kicker">✨ ${isRu ? 'ИИ-Архив Noctra' : 'Noctra AI Archive'}</p>
        <h1 class="enc-big enc-sm">${isRu ? 'Сводка нейросети' : 'AI Listening Summary'}</h1>
        <div class="enc-ai-card" style="width:100%;max-width:340px;margin:12px auto 0;background:rgba(255,255,255,0.06);border:1px solid color-mix(in srgb, var(--md-sys-color-primary) 30%, rgba(255,255,255,0.1));border-radius:20px;padding:16px;text-align:left;display:flex;flex-direction:column;gap:12px;box-sizing:border-box;">
          <div style="display:flex;align-items:flex-start;gap:10px;">
            <span style="font-size:20px;">🔥</span>
            <div>
              <b style="font-size:13px;display:block;">${isRu ? 'Пик активности' : 'Peak Day'}</b>
              <p style="font-size:11.5px;opacity:0.8;margin:2px 0 0;">${st.peakDay ? (isRu ? `${st.peakDay} (${st.peakCount} треков за день)` : `${st.peakDay} (${st.peakCount} plays)`) : (isRu ? 'Равномерное прослушивание каждый день' : 'Consistent daily listening')}</p>
            </div>
          </div>
          <div style="display:flex;align-items:flex-start;gap:10px;">
            <span style="font-size:20px;">🎧</span>
            <div>
              <b style="font-size:13px;display:block;">${isRu ? 'Разнообразие вкуса' : 'Diversity Score'}</b>
              <p style="font-size:11.5px;opacity:0.8;margin:2px 0 0;">${isRu ? `Высокое (${Math.min(99, Math.round((st.songs.length / Math.max(1, st.plays)) * 120 + 40))}%) — богатая палитра музыки` : `High (${Math.min(99, Math.round((st.songs.length / Math.max(1, st.plays)) * 120 + 40))}%) — diverse music collection`}</p>
            </div>
          </div>
          <div style="display:flex;align-items:flex-start;gap:10px;">
            <span style="font-size:20px;">🔮</span>
            <div>
              <b style="font-size:13px;display:block;">${isRu ? 'Музыкальный вердикт' : 'AI Verdict'}</b>
              <p style="font-size:11.5px;opacity:0.8;margin:2px 0 0;">${isRu ? 'Глубокое погружение в атмосферу звука без каких-либо рамок.' : 'Deep sonic immersion with limitless exploration.'}</p>
            </div>
          </div>
        </div>
      </div>`,
      `<div class="enc-slide enc-center"><div class="enc-hero-card"><p class="enc-kicker enc-kicker-badge">${Th('You listened on')}</p><h1 class="enc-num enc-num-glow" data-count="${st.days}">0</h1><p class="enc-big enc-sm">${unit(st.days, 'day', 'days')}</p><div class="enc-stat-pills"><span class="enc-stat-chip">${Th(st.streak === 1 ? 'Longest streak: {0} day in a row' : 'Longest streak: {0} days in a row', st.streak)}</span></div></div></div>`,
      `<div class="enc-slide enc-summary"><div class="enc-card"><div class="enc-card-head"><b>Noctra Encore</b><span>${esc(label)}</span></div>
        <div class="enc-card-cols"><div><small>${Th('Top songs')}</small>${st.songs.slice(0, 5).map((s, i) => `<p>${i + 1}. ${esc(s.title)}</p>`).join('')}</div><div><small>${Th('Top artists')}</small>${st.artists.slice(0, 5).map((a, i) => `<p>${i + 1}. ${esc(a.name)}</p>`).join('')}</div></div>
        <div class="enc-card-foot"><div><small>${Th('Minutes')}</small><b>${st.minutes.toLocaleString()}</b></div><div><small>${Th("You're a")}</small><b>${esc(pName)}</b></div></div></div>
        <div class="enc-actions"><button type="button" class="enc-go" data-play>${Th('Play my top songs')}</button><button type="button" class="enc-ghost" data-share>${Th('Share')}</button></div></div>`,
    ].filter(Boolean);
  }

  function fitTitles(root) {
    root.querySelectorAll('.enc-title').forEach((el) => {
      el.style.maxWidth = '100%'; el.style.overflowWrap = 'normal';
      let size = parseFloat(getComputedStyle(el).fontSize) || 48;
      for (let i = 0; i < 30 && el.scrollWidth > el.clientWidth + 1 && size > 22; i++) { size -= 2; el.style.fontSize = `${size}px`; }
      el.style.overflowWrap = '';
    });
  }
  const pickers = (p) => `<div class="enc-periods">${Object.entries(PERIODS).map(([k, v]) => `<button type="button" data-period="${k}" class="${k === p ? 'active' : ''}">${Th(v)}</button>`).join('')}</div>`;

  function countUp(el) {
    const to = +el.dataset.count || 0, t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 1200), e = 1 - Math.pow(1 - k, 3);
      el.textContent = Math.round(to * e).toLocaleString();
      if (k < 1 && overlay) raf = requestAnimationFrame(step);
    };
    cancelAnimationFrame(raf); raf = requestAnimationFrame(step);
  }

  function show(i) {
    if (!overlay) return;
    slide = Math.max(0, Math.min(slides.length - 1, i));
    const els = overlay.querySelectorAll('.enc-slide');
    els.forEach((el, n) => el.classList.toggle('on', n === slide));
    overlay.querySelectorAll('.enc-bar i').forEach((b, n) => { b.className = n < slide ? 'done' : n === slide ? 'run' : ''; });
    const num = els[slide].querySelector('[data-count]');
    if (num) countUp(num);
    clearTimeout(timer);
    if (slide > 0 && slide < slides.length - 1) timer = setTimeout(() => show(slide + 1), SLIDE_MS);
  }

  function shareText(st) {
    const lines = [I18n.Tf('My Noctra Encore ({0})', I18n.T(PERIODS[st.period])), I18n.Tf('{0} minutes of music', st.minutes.toLocaleString())];
    st.songs.slice(0, 5).forEach((s, i) => lines.push(`${i + 1}. ${s.title} - ${s.artist}`));
    lines.push('', `${I18n.T('Noctra: free music app, no ads, no login.')} github.com/Sqwer2017/noctra`);
    return lines.join('\n');
  }
  async function share(st) {
    const text = shareText(st);
    const api = window.electronAPI;
    if (api && api.shareText) { await api.shareText(I18n.T('My Noctra Encore'), text); return; }
    if (navigator.share) { try { await navigator.share({ title: I18n.T('My Noctra Encore'), text }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(text); if (window.MurielCore) window.MurielCore.toast(I18n.Tm('Copied your Encore')); } catch (e) {}
  }

  function render(period) {
    current = stats(period);
    slides = build(current);
    overlay.innerHTML = `<div class="enc-bar">${slides.map(() => '<i></i>').join('')}</div>
      <button type="button" class="enc-close" aria-label="${Th('Close')}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
      <div class="enc-sparkle" style="top:14%;left:12%;animation-delay:0s;"></div>
      <div class="enc-sparkle" style="top:26%;right:15%;animation-delay:1.1s;"></div>
      <div class="enc-sparkle" style="top:65%;left:10%;animation-delay:0.6s;"></div>
      <div class="enc-sparkle" style="top:80%;right:14%;animation-delay:1.7s;"></div>
      ${slides.join('')}`;
    overlay.style.setProperty('--slide-ms', `${SLIDE_MS}ms`);
    fitTitles(overlay);
    show(0);
  }

  function open(period = 'month') {
    if (overlay) return;
    overlay = document.createElement('div');
    overlay.className = 'encore';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-label', 'Noctra Encore');
    overlay.tabIndex = -1;
    returnFocus = document.activeElement;
    document.body.appendChild(overlay);
    render(period);
    try { overlay.focus({ preventScroll: true }); } catch (e) {}
    requestAnimationFrame(() => overlay && overlay.classList.add('open'));
    overlay.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('.enc-close')) return close();
      const p = t.closest('[data-period]');
      if (p) return render(p.dataset.period);
      if (t.closest('[data-next]')) return show(1);
      if (t.closest('[data-play]')) { const list = current.songs.slice(0, 25).map(toTrack); if (list.length) window.MurielCore.playTrack(list[0], list, 0); return close(); }
      if (t.closest('[data-share]')) return share(current);
      const quizBtn = t.closest('.enc-quiz-btn');
      if (quizBtn && current && current.songs.length) {
        const correct = current.songs[0];
        const isRight = quizBtn.dataset.key === correct.key;
        const allBtns = overlay.querySelectorAll('.enc-quiz-btn');
        allBtns.forEach(b => {
          if (b.dataset.key === correct.key) {
            b.classList.add('correct');
            const m = b.querySelector('.enc-quiz-marker');
            if (m) m.textContent = '✓';
          } else if (b === quizBtn) {
            b.classList.add('wrong');
            const m = b.querySelector('.enc-quiz-marker');
            if (m) m.textContent = '✕';
          }
          b.disabled = true;
        });
        const fb = overlay.querySelector('.enc-quiz-feedback');
        const isRu = getLang() === 'ru';
        if (fb) {
          fb.textContent = isRight
            ? (isRu ? '🎉 Точно в цель! Это ваш главный трек.' : '🎉 Spot on! This was your #1 track.')
            : (isRu ? `Почти! На 1 месте: «${correct.title}».` : `Close! Your #1 was "${correct.title}".`);
          fb.style.color = isRight ? '#81c784' : '#ffb4ab';
        }
        setTimeout(() => show(slide + 1), 2200);
        return;
      }
      if (t.closest('button, a')) return;
      if (slide === 0) return;
      if (e.clientX < window.innerWidth * 0.3) show(slide - 1); else show(slide + 1);
    });
    document.addEventListener('keydown', onKey, true);
  }
  function onKey(e) {
    if (!overlay) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); show(slide + 1); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); show(slide - 1); }
  }
  let returnFocus = null;
  function close() {
    if (!overlay) return;
    clearTimeout(timer); cancelAnimationFrame(raf);
    document.removeEventListener('keydown', onKey, true);
    const o = overlay; overlay = null;
    if (returnFocus && returnFocus.focus && document.contains(returnFocus)) { try { returnFocus.focus({ preventScroll: true }); } catch (e) {} }
    returnFocus = null;
    o.classList.remove('open');
    setTimeout(() => o.remove(), 300);
  }

  const reloadFromStorage = () => {
    try {
      const fresh = JSON.parse(localStorage.getItem(KEY) || localStorage.getItem(ALT_KEY) || 'null');
      if (fresh && fresh.v === 1 && typeof fresh.days === 'object') db = fresh;
    } catch (_) {}
    renderHome();
  };
  const own = () => { commit(); return db; };
  window.MurielEncore = { open, stats, close, compact, own, refresh: reloadFromStorage };
  window.addEventListener('muriel:i18n', () => {
    renderHome();
    if (overlay && current) { const at = slide; render(current.period); show(at); }
  });
  try { compact(); } catch (e) {}
  const histBtn = document.getElementById('btn-open-encore');
  if (histBtn) histBtn.addEventListener('click', () => open('month'));
  if (window.MurielCore) hook(); else window.addEventListener('muriel:ready', hook, { once: true });
})();
