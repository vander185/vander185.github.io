'use strict';
/* KMS Adhan – écran des horaires, réglages et alertes */
(function () {
  var VERSION = '1.9.18';
  /* Version à montrer : sur Android celle de l'appli installée (l'APK), pas celle du code reçu en ligne */
  var APK_CODE = 27, APK_NAME = '1.9.18';
  function shownVersion() {
    var N = window.KMSAdhanNative, c = 0;
    try { if (N && N.versionName) return String(N.versionName()); c = N && N.versionCode ? Number(N.versionCode()) || 0 : 0; } catch (e) {}
    if (c === APK_CODE) return APK_NAME;
    if (c && c < APK_CODE) return c === 21 ? '1.9.9' : 'ancienne';
    return window.KMSBoot && KMSBoot.running || VERSION;
  }
  function apkOld() {
    var N = window.KMSAdhanNative;
    try { var c = N && N.versionCode && N.installApk ? Number(N.versionCode()) || 0 : 0; return !!c && c < APK_CODE; } catch (e) { return false; }
  }
  var root = document.getElementById('root');
  var tv = Platform.isTV();
  var NAMES = Prayer.NAMES;
  var CITIES = [
    ['Bruxelles', 50.8503, 4.3517, 'BE'], ['Anvers', 51.2194, 4.4025, 'BE'], ['Liège', 50.6326, 5.5797, 'BE'], ['Charleroi', 50.4108, 4.4446, 'BE'],
    ['Gand', 51.0543, 3.7174, 'BE'], ['Namur', 50.4674, 4.8718, 'BE'], ['Mons', 50.4542, 3.9567, 'BE'], ['Verviers', 50.5891, 5.8622, 'BE'],
    ['Paris', 48.8566, 2.3522, 'FR'], ['Lille', 50.6292, 3.0573, 'FR'], ['Lyon', 45.764, 4.8357, 'FR'], ['Marseille', 43.2965, 5.3698, 'FR'],
    ['Amsterdam', 52.3676, 4.9041, 'NL'], ['Rotterdam', 51.9244, 4.4777, 'NL'], ['Casablanca', 33.5731, -7.5898, 'MA'], ['Rabat', 34.0209, -6.8416, 'MA'],
    ['Tanger', 35.7595, -5.834, 'MA'], ['Tétouan', 35.5889, -5.3626, 'MA'], ['Nador', 35.1681, -2.9335, 'MA'], ['Al Hoceïma', 35.2517, -3.9372, 'MA'],
    ['Oujda', 34.6814, -1.9086, 'MA'], ['Fès', 34.0181, -5.0078, 'MA'], ['Marrakech', 31.6295, -7.9811, 'MA'], ['Agadir', 30.4278, -9.5981, 'MA'],
    ['La Mecque', 21.3891, 39.8579, 'SA'], ['Médine', 24.5247, 39.5692, 'SA']
  ];
  var LOGO = 'data:image/webp;base64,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';
  var ICON = '<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g style="stroke:{c}"><path d="M12 3c2.5 2 4 4 4 6.5a4 4 0 0 1-8 0C8 7 9.5 5 12 3z"/><path d="M4 21V12h16v9"/><path d="M9 21v-4a3 3 0 0 1 6 0v4"/></g></svg>';
  var PIN = '<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g style="stroke:var(--acc)"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></g></svg>';
  var BELL = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/></svg>';
  var BELL_OFF = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 9.3-5"/><path d="M18 8c0 7 3 9 3 9H9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/><path d="M2 2l20 20"/></svg>';
  var ICONS = {
    back: '<path d="M15 18l-6-6 6-6"/>', play: '<path d="M7 4l13 8-13 8z" fill="currentColor"/>', pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor"/>',
    moon: '<path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>', cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><circle cx="12" cy="15" r="1.6" fill="currentColor"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
  };
  function ic(n) { return '<svg class="ic2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>'; }
  function tabsHtml(active) {
    if (tv) return '';
    return '<nav class="tabs">' + [['main', 'clock', 'Horaires'], ['calendar', 'cal', 'Calendrier'], ['quran', 'book', 'Coran'], ['qibla', 'compass', 'Qibla'], ['settings', 'gear', 'Réglages']].map(function (t) {
      return '<button data-tab="' + t[0] + '" class="' + (t[0] === active ? 'on' : '') + '"' + (t[0] === active ? ' aria-current="page"' : '') + '>' + ic(t[1]) + '<span>' + t[2] + '</span></button>';
    }).join('') + '</nav>';
  }
  function icon(tpl, s, c) { return tpl.replace(/\{s\}/g, s).replace('{c}', c || 'var(--on)'); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hm(ms) { var d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  var DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  function dateFr(d, year) { var s = DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + (year ? ' ' + d.getFullYear() : ''); return s.charAt(0).toUpperCase() + s.slice(1); }

  /* ---------- Réglages ---------- */
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var S = load('kmsadhan_settings', null);
  var L = load('kmsadhan_loc', null);
  function defaultMethod(cc) { return cc === 'MA' ? 'maroc' : cc === 'SA' ? '19' : (cc === 'US' || cc === 'CA') ? '15' : (cc === 'FR' || cc === 'CH') ? '12' : cc === 'BE' ? '15' : '18'; }
  if (!S) S = { mosque: { mode: 'auto' }, mw: null, method: null, asr: 1, alerts: { fajr: true, sunrise: false, dhuhr: true, asr: true, maghrib: true, isha: true }, remind: true, duration: 15 };
  function saveAll() { store('kmsadhan_settings', S); store('kmsadhan_loc', L); reschedule(); }

  if (!S.mosque) S.mosque = { mode: 'auto' };
  var SOUNDS = { carillon: 'Carillon', doux: 'Doux', off: 'Aucun (silencieux)' };
  if (!S.sound) S.sound = 'carillon';
  var MC = load('kmsadhan_mcal', null);   /* calendrier annuel de la mosquée (Mawaqit) */
  if (S.madj) delete S.madj;

  /* ---------- Couleurs : [palette (css/style.css, et Th.java pour les widgets), nom, puis pour la vignette : fond, case, grande case] ---------- */
  var THEMES = [
    ['turq', 'Nuit turquoise', '#0B1424', '#23365A', '#5EE0D0'],
    ['vif', 'Turquoise vif', 'radial-gradient(130% 80% at 50% 0%, #0B4486, #031230)', '#1D5FB0', 'linear-gradient(135deg, #2CF5DC, #00BFD8)'],
    ['or', 'Bleu royal et or', 'radial-gradient(130% 80% at 50% 0%, #1A32B8, #060E4A)', '#3350DC', 'linear-gradient(135deg, #FFD633, #FF9D00)'],
    ['vert', 'Émeraude et or', 'radial-gradient(130% 80% at 50% 0%, #00603E, #002417)', '#0A8A5A', 'linear-gradient(135deg, #2BEB8E, #00B862)'],
    ['rubis', 'Rouge rubis et or', 'radial-gradient(130% 80% at 50% 0%, #7E0A2A, #2E000E)', '#B01C49', 'linear-gradient(135deg, #E0163F, #B0002C)'],
    ['violet', 'Violet et rose', 'radial-gradient(130% 80% at 50% 0%, #4417A6, #16053D)', '#6A35D6', 'linear-gradient(135deg, #D41A9E, #7A20E0)'],
    ['noir', 'Noir et orange', 'radial-gradient(130% 80% at 50% 0%, #2E1600, #000000)', '#3A3A40', 'linear-gradient(135deg, #FFAE42, #FF6A00)'],
    ['clair', 'Clair et bleu', 'radial-gradient(130% 80% at 50% 0%, #CFE0FF, #F2F7FF)', '#BDD0F2', 'linear-gradient(135deg, #1E69FF, #0038C7)']
  ];
  function theme() { return THEMES.filter(function (t) { return t[0] === S.theme; })[0] || THEMES[0]; }
  function applyTheme() { document.documentElement.setAttribute('data-th', theme()[0]); }
  function thumb(t) { return '<span class="thp" style="background:' + t[2] + '" aria-hidden="true"><i style="background:' + t[4] + '"></i><i style="background:' + t[3] + '"></i><i style="background:' + t[3] + '"></i></span>'; }
  applyTheme();
  /* L'appli Android installée sait-elle prévenir des dates du calendrier ? (versions d'avant : non) */
  var evOk = false; try { evOk = !!(window.KMSAdhanNative && KMSAdhanNative.testEvent); } catch (e) {}
  function opts() { return { method: S.method || defaultMethod(L && L.cc), asr: S.asr, adj: S.adj || {} }; }
  function day(offset) { var d = new Date(); d.setDate(d.getDate() + offset); d.setHours(12, 0, 0, 0); return d; }
  /* Horaires officiels de la mosquée pour ce jour, ou null */
  function mosqueTimes(d) {
    if (!mwActive() || !MC || !MC.cal || MC.uuid !== S.mosque.uuid || MC.y !== d.getFullYear()) return null;
    var mo = MC.cal[d.getMonth()], row = mo && mo[String(d.getDate())];
    if (!row || row.length < 6) return null;
    if (row.length >= 7) row = row.slice(row.length - 6);
    var adj = S.adj || {}, out = [];
    for (var i = 0; i < 6; i++) {
      var m = /^(\d{1,2}):(\d{2})/.exec(row[i] || ''); if (!m || +m[1] > 23) return null;
      var x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +m[1], +m[2], 0, 0).getTime();
      out.push(x + (adj[NAMES[i].k] || 0) * 60000);
    }
    return out;
  }
  function timesFor(offset) { if (!L) return null; var d = day(offset); return mosqueTimes(d) || Prayer.forDate(d, L.lat, L.lon, opts()); }

  /* ---------- Iqama : délai (« +10 ») ou heure fixe (« 13:30 ») donnés par la mosquée sur Mawaqit ---------- */
  function fixedAt(d, v, at) {
    var m = /^(\d{1,2}):(\d{2})/.exec(v || ''); if (!m || +m[1] > 23 || +m[2] > 59) return 0;
    var x = new Date(d.getFullYear(), d.getMonth(), d.getDate(), +m[1], +m[2], 0, 0).getTime();
    return x < at - 43200000 ? new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, +m[1], +m[2], 0, 0).getTime() : x;   /* Isha tard : iqama après minuit */
  }
  /* Iqama de la prière i du jour d (athan à « at ») : { at, nm } ou null si la mosquée ne la donne pas. Le vendredi à Duhr : l'heure de la Jumu'a. */
  function iqamaOf(d, i, at) {
    if (i === 1 || !at || !mwActive() || !MC || MC.uuid !== S.mosque.uuid) return null;
    if (i === 2 && d.getDay() === 5 && (MC.jd || MC.ju)) {
      var j = MC.jd ? at : fixedAt(d, MC.ju, at);
      return j ? { at: j, nm: 'Jumu’a', ar: 'الجمعة' } : null;
    }
    var mo = MC.iq && MC.iq[d.getMonth()], row = mo && mo[String(d.getDate())];
    if (!row || row.length < 5) return null;
    var v = String(row[row.length >= 6 ? i : i ? i - 1 : 0] || '').trim(), m = /^\+?(\d{1,3})$/.exec(v);
    var x = m ? at + m[1] * 60000 : fixedAt(d, v, at);
    return x > at ? { at: x, nm: 'Iqama', ar: 'الإقامة' } : null;
  }
  /* L'athan est fait, la prière n'a pas encore commencé à la mosquée : { idx, at, athan, nm, today } ou null */
  function iqamaWait(now) {
    var best = null;
    [-1, 0].forEach(function (o) {
      var t = timesFor(o), d = day(o); if (!t) return;
      for (var i = 0; i < 6; i++) {
        var q = t[i] <= now ? iqamaOf(d, i, t[i]) : null;
        if (q && q.at > now && (!best || q.at < best.at)) best = { idx: i, at: q.at, athan: t[i], nm: q.nm, ar: q.ar, today: o === 0 };
      }
    });
    return best;
  }
  function deNom(n) { return (/^[AEIOUYH]/i.test(n) ? 'd’' : 'de ') + n; }
  function iqLine(d, i, at) { var q = iqamaOf(d, i, at); return q ? '<small class="iq num">' + q.nm + ' ' + hm(q.at) + '</small>' : ''; }
  function nextPrayer(now) {
    var t = timesFor(0), tm = timesFor(1);
    for (var i = 0; i < 6; i++) if (i !== 1 && t[i] > now) return { idx: i, at: t[i], today: t, tomorrow: tm, tomorrowNext: false };
    return { idx: 0, at: tm[0], today: t, tomorrow: tm, tomorrowNext: true };
  }
  function events() {
    if (!L) return [];
    var now = Date.now(), out = [];
    [0, 1, 2].forEach(function (o) {
      var t = timesFor(o);
      t.forEach(function (at, i) {
        if (!S.alerts[NAMES[i].k]) return;
        if (at > now) out.push({ kind: 'now', idx: i, at: at });
        if (S.remind && i !== 1 && at - 600000 > now) out.push({ kind: 'remind', idx: i, at: at - 600000 });
      });
    });
    out.sort(function (a, b) { return a.at - b.at; });
    return out.filter(function (e) { return e.at - now < 40 * 3600000; });
  }
  function reschedule() {
    var on = mwActive() && MC && MC.uuid === S.mosque.uuid;
    Platform.schedule(events(), { method: opts().method, asr: S.asr, adj: S.adj || {}, mosque: on ? { uuid: S.mosque.uuid, name: S.mosque.name } : null, mcal: on ? MC.cal : null, mcy: on ? MC.y : 0, mct: on ? MC.t : 0, miq: on ? MC.iq || null : null, mju: on ? MC.ju || '' : '', mjd: !!(on && MC.jd), mw: S.mw && S.mw.token ? { token: S.mw.token } : null, sound: S.sound || 'carillon', alerts: S.alerts, remind: S.remind, events: S.events !== false, theme: theme()[0], duration: S.duration, tvOpen: !!S.tvOpen }, L);
  }

  /* ---------- Mise à l'échelle TV ---------- */
  var stage = null;
  function fit() {
    if (!stage) return;
    var sc = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transform = 'scale(' + sc + ')';
    stage.style.left = Math.round((window.innerWidth - 1920 * sc) / 2) + 'px';
    stage.style.top = Math.round((window.innerHeight - 1080 * sc) / 2) + 'px';
  }
  window.addEventListener('resize', fit);

  function toast(m) { var t = document.getElementById('toast'); if (tv) t.classList.add('tvt'); t.textContent = m; t.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove('on'); }, 2600); }

  /* ---------- Écran principal ---------- */
  var view = 'main', live = {}, tvBtn = 1, modKey = null, mosqFrom = 'settings', citiesFrom = 'settings';
  function locLabel() {
    if (!L) return 'Localisation…';
    if (mosqueTimes(new Date()) && S.mosque.name) return S.mosque.name;
    return (L.city || (L.lat.toFixed(2) + ', ' + L.lon.toFixed(2))) + (L.src === 'gps' ? ' · position de l\'appareil' : L.src === 'ip' ? ' · position approximative' : '');
  }
  function renderMain() {
    view = 'main'; modKey = null;
    if (!L) {
      root.innerHTML = tv ? '<div id="stage"><div class="tv" style="align-items:center;justify-content:center;gap:30px"><div class="brand"><img class="logo" src="' + LOGO + '" alt=""><h1>KMS <b>Athan</b></h1></div><div style="font-size:34px;color:var(--mut)">Recherche de votre position…</div></div></div>'
        : '<div class="ph" style="justify-content:center;align-items:center"><div class="brand"><div class="ic" style="width:48px;height:48px;border-radius:14px">' + icon(ICON, 28) + '</div><h1 style="font-size:26px">KMS <b>Athan</b></h1></div><div style="color:var(--mut)">Recherche de votre position…</div></div>';
      stage = document.getElementById('stage'); fit();
      return;
    }
    var now = Date.now(), n = nextPrayer(now), d = new Date(), evLine = window.Calendar ? Calendar.nextEventLine() : '';
    var w = iqamaWait(now), nq = iqamaOf(day(n.tomorrowNext ? 1 : 0), n.idx, n.at), q = !w && nq && nq.at > n.at ? nq : null;
    var titre = w ? (w.nm === 'Iqama' ? 'Athan ' + deNom(NAMES[w.idx].fr) + ' à ' + hm(w.athan) : 'Vendredi · athan à ' + hm(w.athan))
      : 'Prochaine prière' + (nq && nq.nm !== 'Iqama' ? ' · ' + nq.nm : '') + (!tv && n.tomorrowNext ? ' (demain)' : '');
    var seconde = w ? '<div class="l2"><span>' + NAMES[n.idx].fr + ' ' + hm(n.at) + (n.tomorrowNext ? ' (demain)' : '') + '</span><span>dans <b class="num" id="cd"></b></span></div>'
      : q ? '<div class="l2 or"><span>' + q.nm + ' ' + hm(q.at) + '</span><span>dans <b class="num" id="cq"></b></span></div>' : '';
    /* Case d'une prière : en or entre l'athan et l'iqama, en turquoise si c'est la prochaine */
    var etat = function (i) { return w && w.today && i === w.idx ? 'wt' : i === n.idx && !w ? 'on' : i === n.idx ? '' : (!n.tomorrowNext && n.today[i] <= now) || n.tomorrowNext ? 'past' : ''; };
    if (tv) {
      var cards = NAMES.map(function (p, i) {
        var at = n.tomorrowNext && i === 0 ? n.tomorrow[0] : n.today[i];
        var cls = etat(i), qd = day(n.tomorrowNext && i === 0 ? 1 : 0);
        return '<div class="pc ' + cls + '"><div class="h"><span>' + p.fr + '</span><span class="ar">' + p.ar + '</span></div><div class="t num">' + hm(at) + '</div>' + iqLine(qd, i, at) + (S.alerts[p.k] ? '' : BELL_OFF.replace('width="20" height="20"', 'class="off"')) + '</div>';
      }).join('');
      root.innerHTML = '<div id="stage"><div class="tv">' +
        '<svg class="deco" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" style="stroke:var(--acc)" stroke-width=".6"><rect x="20" y="20" width="60" height="60"/><rect x="20" y="20" width="60" height="60" transform="rotate(45 50 50)"/><circle cx="50" cy="50" r="18"/><circle cx="50" cy="50" r="42"/></g></svg>' +
        '<div class="top"><div class="brand"><img class="logo" src="' + LOGO + '" alt=""><h1>KMS <b>Athan</b></h1></div><div class="tvnav">' +
          [['place', 'pin', 'Mosquée'], ['calendar', 'cal', 'Calendrier'], ['quran', 'book', 'Coran'], ['qibla', 'compass', 'Qibla'], ['settings', 'gear', 'Réglages']].map(function (b, i) { return '<button class="btn' + (i === tvBtn ? ' f' : '') + '" data-act="' + b[0] + '">' + (b[1] === 'pin' ? icon(PIN, 26) : ic(b[1])) + '<span>' + b[2] + '</span></button>'; }).join('') + '</div></div>' +
        '<div class="mid"><div><div class="clock"><span class="hm num" id="hm"></span><span class="ss num" id="ss"></span></div><div class="date" id="dt">' + dateFr(d, true) + '</div><div class="hij" id="hj">' + Prayer.hijri(d) + ' H</div>' + (evLine ? '<div class="evl">' + esc(evLine) + '</div>' : '') + '</div>' +
        '<div class="next' + (w ? ' wt' : '') + '"><div class="lb">' + titre + '</div><div class="nm"><span>' + (w ? w.nm : NAMES[n.idx].fr) + '</span><span class="ar">' + (w ? w.ar : NAMES[n.idx].ar) + '</span></div><div class="at">à ' + hm(w ? w.at : n.at) + (!w && n.tomorrowNext ? ' (demain)' : '') + '</div><div class="cdl">Temps avant ' + (w ? w.nm === 'Iqama' ? 'l’iqama' : 'la Jumu’a' : 'l’athan') + '</div><div class="cd num" id="' + (w ? 'cq' : 'cd') + '"></div>' + seconde + '</div></div>' +
        '<div class="row6">' + cards + '</div>' +
        '<div class="tvbar"><span>' + icon(PIN, 20).replace('<svg', '<svg style="vertical-align:-3px"') + ' ' + esc(locLabel()) + ' · ' + (mosqueTimes(new Date()) ? 'Horaires officiels Mawaqit' : Prayer.METHODS[opts().method].label + (S.asr === 2 ? ' · Asr hanafite' : '')) + '</span><span>◀ ▶ : choisir · OK : ouvrir · Retour : quitter</span></div>' +
        '</div></div>';
      stage = document.getElementById('stage'); fit();
    } else {
      var rows = NAMES.map(function (p, i) {
        var at = n.tomorrowNext && i === 0 ? n.tomorrow[0] : n.today[i];
        var cls = etat(i), qd = day(n.tomorrowNext && i === 0 ? 1 : 0);
        var on = S.alerts[p.k];
        return '<div class="pr ' + cls + '"><div class="n"><b>' + p.fr + '</b><span class="ar">' + p.ar + '</span></div><span class="tc"><span class="tm num">' + hm(at) + '</span>' + iqLine(qd, i, at) + '</span>' +
          '<button class="bell' + (on ? '' : ' mute') + '" data-bell="' + p.k + '" aria-label="' + (on ? 'Désactiver' : 'Activer') + ' la notification de ' + p.fr + '">' + (on ? BELL : BELL_OFF) + '</button></div>';
      }).join('');
      root.innerHTML = '<div class="ph hor"><div class="top"><h1><img class="logo" src="' + LOGO + '" alt="">KMS <span class="acc">Athan</span></h1><button class="loc" data-act="place" aria-label="Ma position et ma mosquée">' + icon(PIN, 16) + '<span>' + esc(mosqueTimes(new Date()) && S.mosque.name ? S.mosque.name : (L.city || 'Ma position')) + '</span><svg class="chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button></div>' +
        '<button class="dtb" data-tab="calendar" aria-label="Ouvrir le calendrier islamique"><div><div class="dt" id="dt">' + dateFr(d) + '</div><div class="hj">' + Prayer.hijri(d) + ' H</div>' + (evLine ? '<div class="evl">' + esc(evLine) + '</div>' : '') + '</div>' + ic('cal') + '</button>' +
        '<div class="nx' + (w ? ' wt' : '') + '"><div class="lb">' + titre + '</div><div class="r"><span>' + (w ? w.nm : NAMES[n.idx].fr) + ' <span class="ar">' + (w ? w.ar : NAMES[n.idx].ar) + '</span></span><span class="num">' + hm(w ? w.at : n.at) + '</span></div><div class="cdl">Temps avant ' + (w ? w.nm === 'Iqama' ? 'l’iqama' : 'la Jumu’a' : 'l’athan') + '</div><div class="cd num" id="' + (w ? 'cq' : 'cd') + '"></div>' + seconde + '</div>' +
        rows + '</div>' + tabsHtml('main');
      stage = null;
    }
    live = { next: n, wait: w, q: w || q };
    tick();
  }
  function duree(ms, big) {
    var s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600);
    return (tv && big ? pad(h) + ':' : h ? h + ':' : '') + pad(Math.floor(s / 60) % 60) + ':' + pad(s % 60);
  }
  function tick() {
    if (view !== 'main' || !L) return;
    var now = Date.now(), d = new Date();
    if (live.next && now >= live.next.at) {
      var nx = live.next;
      renderMain();
      /* TV Samsung, appli ouverte : l'alerte s'affiche ici (plus d'ouverture automatique en plein écran) */
      if (Platform.kind === 'tizen' && !S.tvOpen && now - nx.at < 120000 && S.alerts[NAMES[nx.idx].k]) showAlert({ kind: 'now', idx: nx.idx, at: nx.at }, false);
      return;
    }
    if (live.wait && now >= live.wait.at) { renderMain(); return; }   /* l'iqama est faite : on passe à la prière suivante */
    var el = document.getElementById('hm'); if (el) el.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
    el = document.getElementById('ss'); if (el) el.textContent = pad(d.getSeconds());
    el = document.getElementById('cd'); if (el) el.textContent = duree(live.next.at - now, !live.wait);
    el = document.getElementById('cq'); if (el && live.q) el.textContent = duree(live.q.at - now);
    if (d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0) renderMain();
  }
  setInterval(tick, 1000);

  /* ---------- Réglages ---------- */
  var INFOS = [['Éditeur', 'Ahmed El Farissi'], ['Site web', 'www.kmsgen.com'], ['E-mail', 'contact@kmsgen.com']];
  var setItems = [], fIdx = 0;
  function renderSettings(focusAct) {
    view = 'settings'; modKey = null; if (window.Qibla) Qibla.stop();
    var m = opts().method;
    var items = [
      ['update', '⟳ Mettre à jour l’appli', apkOld() ? shownVersion() + ' → installer ' + APK_NAME : 'Version ' + shownVersion()],
      ['sec', 'Apparence'],
      ['theme', 'Couleurs', '<span class="thv">' + thumb(theme()) + theme()[1] + '</span>'],
      ['sec', 'Position'],
      ['locate', 'Actualiser ma position', L ? esc(L.city || 'Position trouvée') : '—'],
      ['city', 'Choisir une ville', L && L.src === 'manual' ? esc(L.city) : 'Automatique'],
      ['sec', 'Ma mosquée (horaires officiels Mawaqit)'],
      ['mosque', 'Mosquée', esc(mosqueLabel())],
      ['sec', 'Calcul des horaires'],
      ['method', 'Méthode', Prayer.METHODS[m].label],
      ['asr', 'Heure de Asr', S.asr === 2 ? 'Hanafite' : 'Standard (majorité)'],
      ['sec', mosqueTimes(new Date()) ? 'Décaler les horaires de la mosquée (minutes)' : 'Ajuster pour ma mosquée (minutes)']
    ];
    var tdy = timesFor(0) || [];
    NAMES.forEach(function (p, i) { if (i !== 1) items.push(['adj:' + p.k, p.fr + (tdy[i] ? ' · ' + hm(tdy[i]) : ''), adjTxt(p.k)]); });
    items.push(['sec', 'Notifications']);
    NAMES.forEach(function (p) { items.push(['al:' + p.k, p.fr, S.alerts[p.k] ? 'Oui' : 'Non']); });
    items.push(['remind', 'Rappel 10 min avant', S.remind ? 'Oui' : 'Non']);
    if (evOk) items.push(['events', 'Ramadan, Aïd et autres dates<small class="sub">La veille au soir et le matin même</small>', S.events !== false ? 'Oui' : 'Non']);
    items.push(['sound', 'Son de la notification', SOUNDS[S.sound || 'carillon']]);
    if (S.sound !== 'off') items.push(['soundtest', '▶ Écouter le son', '']);
    if (Platform.kind === 'tizen') items.push(['tvopen', 'À l\'heure de la prière', S.tvOpen ? 'Ouvrir KMS Athan en plein écran' : 'Bandeau dans KMS Player et KMS TV']);
    if (tv) items.push(['dur', 'Durée d\'affichage sur la TV', S.duration + ' s']);
    var ov = Platform.overlayState();
    if (ov !== null) items.push(['overlay', 'Bannière par-dessus les autres applis', ov ? 'Autorisée' : 'À autoriser']);
    items.push(['test', 'Voir un exemple de notification', '']);
    if (evOk) items.push(['testev', 'Voir un exemple pour une date', '']);
    items.push(['sec', 'À propos']);
    INFOS.forEach(function (x, i) { items.push(['info:' + i, x[0], x[1]]); });
    items.push(['sec', '']);
    items.push(['back', tv ? 'Retour aux horaires' : 'Retour', 'KMS Athan ' + VERSION]);
    renderList('Réglages', items, focusAct);
  }
  function adjTxt(k) { var v = (S.adj || {})[k] || 0; return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + ' min'; }
  function adjust(k, d) {
    S.adj = S.adj || {}; S.adj[k] = Math.max(-30, Math.min(30, (S.adj[k] || 0) + d)); saveAll();
    renderSettings('adj:' + k);
  }
  function renderThemes() {
    view = 'themes'; modKey = null;
    var items = THEMES.map(function (t) { return ['t:' + t[0], '<span class="thl">' + thumb(t) + t[1] + '</span>', t === theme() ? '✓' : '']; });
    items.push(['sec', ''], ['t:back', 'Retour aux réglages', '']);
    renderList('Couleurs', items, 't:' + theme()[0]);
    Array.prototype.forEach.call(root.querySelectorAll('[data-act^="t:"]'), function (e) { var a = e.getAttribute('data-act'); if (a !== 't:back') { e.classList.add('th'); if (a === 't:' + theme()[0]) e.classList.add('sel'); } });
  }
  function renderCities() {
    view = 'cities'; modKey = null;
    var items = [['auto', 'Position automatique (appareil / Internet)', '']];
    CITIES.forEach(function (c, i) { items.push(['c:' + i, c[0], L && L.src === 'manual' && L.city === c[0] ? '✓' : '']); });
    renderList('Choisir une ville', items, L && L.src === 'manual' ? 'c:' + CITIES.map(function (c) { return c[0]; }).indexOf(L.city) : 'auto');
  }
  function renderList(title, items, focusAct) {
    setItems = items.filter(function (x) { return x[0] !== 'sec'; });
    var html = items.map(function (x) {
      if (x[0] === 'sec') return '<div class="sec">' + x[1] + '</div>';
      if (x[0].indexOf('adj:') === 0) { var k0 = x[0].slice(4);
        return '<div class="item adj" data-act="' + x[0] + '"><span>' + x[1] + '</span><span class="adjc"><button data-adj="' + k0 + ':-1" aria-label="Une minute plus tôt">−</button><span class="v">' + x[2] + '</span><button data-adj="' + k0 + ':1" aria-label="Une minute plus tard">+</button></span></div>'; }
      return '<button class="item" data-act="' + x[0] + '"><span>' + x[1] + '</span><span class="v">' + (x[2] || '') + '</span></button>';
    }).join('');
    var body = '<div class="set"><h2>' + title + '</h2><div class="list"><div class="in" id="lin">' + html + '</div></div>' + (tv ? '<div class="hint">▲ ▼ : choisir · OK : ' + (view === 'themes' ? 'appliquer' : view === 'settings' ? 'modifier · ◀ ▶ : ajuster les minutes' : 'valider') + ' · Retour : revenir</div>' : '') + '</div>';
    root.innerHTML = tv ? '<div id="stage">' + body + '</div>' : '<div class="ph">' + body + '</div>' + tabsHtml('settings');
    stage = document.getElementById('stage'); fit();
    fIdx = Math.max(0, setItems.map(function (x) { return x[0]; }).indexOf(focusAct));
    focusItem();
  }
  function focusItem() {
    var els = root.querySelectorAll('.item');
    Array.prototype.forEach.call(els, function (e, i) { e.classList.toggle('f', i === fIdx && tv); });
    var el = els[fIdx], lin = document.getElementById('lin');
    if (tv && el && lin) {
      var box = lin.parentNode.clientHeight, y = el.offsetTop + el.offsetHeight / 2 - box / 2;
      y = Math.max(0, Math.min(y, lin.scrollHeight - box));
      lin.style.transform = 'translateY(' + (-y) + 'px)';
    }
  }
  function act(a) {
    if (view === 'mosques') return mosqueAct(a);
    if (a === 'place') { mosqFrom = 'main'; return openMosques(); }
    if (a === 'mosque') { mosqFrom = 'settings'; return openMosques(); }
    if (view === 'cities') {
      var back = function () { if (citiesFrom === 'mosques') renderMosques('p:city'); else renderSettings('city'); };
      if (a === 'auto') { L = L && L.src === 'manual' ? null : L; locate(true); back(); return; }
      var c = CITIES[+a.slice(2)];
      L = { lat: c[1], lon: c[2], city: c[0], cc: c[3], src: 'manual', t: Date.now() };
      saveAll(); reschedule(); toast('Horaires pour ' + c[0]); nearby = []; back(); return;
    }
    if (view === 'themes') {
      if (a === 't:back') return renderSettings('theme');
      S.theme = a.slice(2); applyTheme(); saveAll(); renderThemes(); return;
    }
    if (a === 'theme') return renderThemes();
    if (a.indexOf('info:') === 0) { var inf = INFOS[+a.slice(5)]; toast(inf[0] + ' : ' + inf[1]); return; }
    if (a === 'update') return checkUpdate();
    if (a === 'settings') return renderSettings();
    if (a === 'calendar') return goTab('calendar');
    if (a === 'quran') return goTab('quran');
    if (a === 'qibla') return goTab('qibla');
    if (a === 'locate') { if (L && L.src === 'manual') L.src = 'old'; locate(true); return; }
    if (a === 'city') { citiesFrom = 'settings'; return renderCities(); }
    if (a === 'back') return renderMain();
    if (a === 'method') { var ks = Object.keys(Prayer.METHODS); S.method = ks[(ks.indexOf(opts().method) + 1) % ks.length]; }
    else if (a === 'asr') S.asr = S.asr === 2 ? 1 : 2;
    else if (a.indexOf('al:') === 0) S.alerts[a.slice(3)] = !S.alerts[a.slice(3)];
    else if (a === 'remind') S.remind = !S.remind;
    else if (a === 'events') S.events = S.events === false;
    else if (a === 'testev') { try { KMSAdhanNative.testEvent(); toast(tv ? 'Exemple envoyé : la bannière apparaît par-dessus les applis' : 'Exemple envoyé dans vos notifications'); } catch (e) {} return; }
    else if (a === 'tvopen') { S.tvOpen = !S.tvOpen; toast(S.tvOpen ? 'KMS Athan s\'ouvrira en plein écran (l\'appli regardée sera coupée)' : 'Bandeau discret dans KMS Player et KMS TV, sans rien fermer'); }
    else if (a === 'sound') { var so = ['carillon', 'doux', 'off'], ns = so[(so.indexOf(S.sound || 'carillon') + 1) % so.length]; S.sound = ns; if (ns !== 'off' && window.KMSSounds) KMSSounds.play(ns); }
    else if (a === 'soundtest') { if (window.KMSSounds) KMSSounds.play(S.sound || 'carillon'); return; }
    else if (a === 'dur') S.duration = { 10: 15, 15: 20, 20: 30, 30: 10 }[S.duration] || 15;
    else if (a === 'overlay') { Platform.openOverlaySettings(); return; }
    else if (a === 'test') {
      var n = nextPrayer(Date.now()), ev = { kind: 'now', idx: n.idx, at: n.at, demo: true };
      if (Platform.testAlert(ev)) { toast(tv ? 'Exemple envoyé : la bannière apparaît par-dessus les applis' : 'Exemple envoyé dans vos notifications'); return; }
      return showAlert(ev, false);
    }
    saveAll();
    if (view === 'settings') renderSettings(a);
  }

  /* ---------- Localisation ---------- */
  var locating = false;
  function locate(force, precise) {
    if (L && L.src === 'manual' && !force) return;
    if (!force && L && L.t && Date.now() - L.t < 10 * 60000) return;   /* au plus toutes les 10 min, à chaque ouverture */
    if (locating && !force) return;
    locating = true;
    if (force) toast('Recherche de votre position…');
    Platform.locate(function (r) {
      locating = false;
      if (precise && r && !r.approx) toast('Position précise activée (± ' + distTxt(r.acc || 0) + ')');
      if (!r) { if (force || !L) toast('Position introuvable : choisissez une ville dans les réglages'); if (!L) renderCities(); return; }
      var first = !L, far = L && distM(L.lat, L.lon, r.lat, r.lon) > 1500;
      if (L && L.src === 'manual' && !force) return;
      r.t = Date.now();
      if (!r.cc && L && L.cc && Math.abs(L.lat - r.lat) < 1) r.cc = L.cc;
      L = r; saveAll();
      syncMosque(false, function (ok) { if (ok && view === 'main') renderMain(); });
      reschedule();
      if (force) toast('Position : ' + (r.city || 'trouvée'));
      else if (far) toast('Nouvelle position : ' + (r.city || 'mise à jour'));
      if (view === 'main' || first) renderMain(); else if (view === 'settings') renderSettings('locate'); else if (view === 'mosques') { nearby = []; openMosques('p:locate'); }
    }, precise);
  }

  /* ---------- Alerte ---------- */
  var alertEl = null, alertT = null, alertFromLaunch = false;
  function showAlert(ev, fromLaunch) {
    closeAlert(true);
    var late = Date.now() - ev.at;
    if (!ev.demo && (late > 3 * 60000 || late < -3 * 60000)) { if (fromLaunch) Platform.backToPrevious(); return; }
    alertFromLaunch = fromLaunch;
    var p = NAMES[ev.idx] || NAMES[4], rem = ev.kind === 'remind', dur = (tv ? S.duration : 8) * 1000;
    var prayerAt = rem ? ev.at + 600000 : ev.at, iqa = iqamaOf(new Date(prayerAt), ev.idx, prayerAt);
    if (S.sound !== 'off' && window.KMSSounds && !(Platform.kind === 'android' && !ev.demo)) KMSSounds.play(rem ? 'rappel' : (S.sound || 'carillon'));
    if (tv) {
      var wrap = document.createElement('div');
      wrap.innerHTML = '<div class="alertbg"></div><div class="alert' + (rem ? ' rem' : '') + '" role="status" aria-live="polite"><div class="ring"><svg width="138" height="138" viewBox="0 0 138 138"><circle cx="69" cy="69" r="63" fill="none" style="stroke:var(--ring)" stroke-width="7"/><circle class="rc" cx="69" cy="69" r="63" fill="none" stroke-width="7" stroke-linecap="round" stroke-dasharray="396" style="stroke:var(--' + (rem ? 'gold' : 'acc') + ');animation-duration:' + dur + 'ms"/></svg><div class="ico">' + icon(ICON, 54) + '</div></div>' +
        '<div class="bd"><span class="eb">' + (rem ? 'Dans 10 minutes' : 'C\'est l\'heure de la prière') + '</span><div class="nm"><span>' + p.fr + '</span><span class="ar">' + p.ar + '</span></div>' +
        '<div class="meta"><span class="chip num">' + hm(prayerAt) + '</span><span' + (iqa ? ' class="iqa">' + iqa.nm + ' à ' + hm(iqa.at) : '>' + esc(L && L.city || '')) + '</span><span class="ok"><i>OK</i>fermer</span></div></div></div>';
      (stage || root).appendChild(wrap); alertEl = wrap;
    } else {
      var a = document.createElement('div');
      a.className = 'ph-alert'; a.setAttribute('role', 'status');
      a.innerHTML = '<div style="width:40px;height:40px;flex-shrink:0;border-radius:12px;background:#0B1424;display:flex;align-items:center;justify-content:center">' + icon(ICON, 22, '#5EE0D0') + '</div><div style="display:flex;flex-direction:column;gap:2px;min-width:0"><span style="font-size:12px;color:#4A5872">KMS Athan · exemple</span><b style="font-size:16px">' + (rem ? p.fr + ' dans 10 minutes' : p.fr + ' · ' + hm(prayerAt)) + '</b><span style="font-size:14px;color:#33415C">' + (iqa && iqa.at > prayerAt ? (rem ? 'Prière à ' + hm(prayerAt) + ' · ' + iqa.nm + ' à ' + hm(iqa.at) : iqa.nm + ' à ' + hm(iqa.at) + ' (dans ' + Math.round((iqa.at - prayerAt) / 60000) + ' min)') : (rem ? 'Prière à ' + hm(prayerAt) : 'C\'est l\'heure de la prière') + (L && L.city ? ' à ' + esc(L.city) : '')) + '</span></div>';
      document.body.appendChild(a); alertEl = a;
      a.addEventListener('click', function () { closeAlert(); });
    }
    alertT = setTimeout(closeAlert, dur);
  }
  function closeAlert(silent) {
    clearTimeout(alertT);
    if (alertEl && alertEl.parentNode) alertEl.parentNode.removeChild(alertEl);
    var had = !!alertEl; alertEl = null;
    if (had && !silent && alertFromLaunch) { alertFromLaunch = false; Platform.backToPrevious(); }
  }

  /* ---------- Télécommande / clavier / toucher ---------- */
  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    if ((view === 'login' || view === 'find') && !tv) return;
    if (alertEl) { if (k === 13 || k === 10009 || k === 27 || k === 8) { closeAlert(); e.preventDefault(); } return; }
    if (k === 10009 || k === 27 || k === 8) {
      e.preventDefault();
      if (modKey) { modKey('back'); return; }
      if (view === 'cities') { if (citiesFrom === 'mosques') renderMosques('p:city'); else renderSettings('city'); }
      else if (view === 'mosques' || view === 'login') { if (mosqFrom === 'main') renderMain(); else renderSettings('mosque'); }
      else if (view === 'find') renderMosques();
      else if (view === 'themes') renderSettings('theme');
      else if (view === 'settings') renderMain();
      else Platform.exit();
      return;
    }
    if (modKey) {
      var map = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'ok', 403: 'red', 404: 'green' };
      if (map[k]) { e.preventDefault(); modKey(map[k]); }
      return;
    }
    if (view === 'main') {
      if (k === 37 || k === 39) { e.preventDefault(); tvBtn = (tvBtn + (k === 39 ? 1 : 4)) % 5; Array.prototype.forEach.call(root.querySelectorAll('.tvnav .btn'), function (b, i) { b.classList.toggle('f', i === tvBtn); }); }
      else if (k === 13) { e.preventDefault(); act(['place', 'calendar', 'quran', 'qibla', 'settings'][tvBtn]); }
      return;
    }
    if (k === 38 || k === 40) { e.preventDefault(); fIdx = Math.max(0, Math.min(setItems.length - 1, fIdx + (k === 40 ? 1 : -1))); focusItem(); }
    else if ((k === 37 || k === 39) && setItems[fIdx] && setItems[fIdx][0].indexOf('adj:') === 0) { e.preventDefault(); adjust(setItems[fIdx][0].slice(4), k === 39 ? 1 : -1); }
    else if (k === 13) { e.preventDefault(); if (setItems[fIdx][0].indexOf('adj:') !== 0) act(setItems[fIdx][0]); }
  });
  root.addEventListener('click', function (e) {
    var aj = e.target.closest ? e.target.closest('[data-adj]') : null;
    if (aj) { var pr = aj.getAttribute('data-adj').split(':'); adjust(pr[0], +pr[1]); return; }
    var t = e.target.closest ? e.target.closest('[data-tab]') : null;
    if (t) { goTab(t.getAttribute('data-tab')); return; }
    var mk = e.target.closest ? e.target.closest('[data-k]') : null;
    if (mk) { var kk = mk.getAttribute('data-k'); if (view === 'qibla') Qibla.act(kk); else if (view === 'calendar') Calendar.act(kk); else Quran.act(kk); return; }
    var b = e.target.closest ? e.target.closest('[data-act],[data-bell]') : null;
    if (!b) return;
    if (b.getAttribute('data-bell')) { var k = b.getAttribute('data-bell'); S.alerts[k] = !S.alerts[k]; saveAll(); renderMain(); toast(S.alerts[k] ? 'Notification activée' : 'Notification coupée'); return; }
    var a = b.getAttribute('data-act');
    if (tv) { fIdx = Math.max(0, setItems.map(function (x) { return x[0]; }).indexOf(a)); }
    act(a);
  });
  /* Android : l'appli native transmet l'alerte ou le retour d'arrière-plan */
  window.KMSAdhanShowAlert = function (json) { try { showAlert(typeof json === 'string' ? JSON.parse(json) : json, false); } catch (e) {} };
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) return;
    var ev = Platform.launchAlert();
    if (ev && ev.at !== (window.__lastAlertAt || 0)) {
      window.__lastAlertAt = ev.at;
      if (Platform.kind === 'tizen' && !S.tvOpen && !ev.demo) Platform.backToPrevious(); else showAlert(ev, true);
    }
    if (view === 'main') renderMain();
    else if (view === 'qibla' && window.Qibla) Qibla.open();
    locate(false);
    syncMosque(false, function (ok) { if (ok && view === 'main') renderMain(); });
    reschedule();
  });

  /* ---------- Bouton « Mettre à jour » : vérifie tout de suite et applique ---------- */
  var updBusy = false;
  function vcmp(x, y) {
    x = String(x || '0').split('.'); y = String(y || '0').split('.');
    for (var i = 0; i < Math.max(x.length, y.length); i++) { var p = parseInt(x[i] || 0, 10) || 0, q = parseInt(y[i] || 0, 10) || 0; if (p !== q) return p > q ? 1 : -1; }
    return 0;
  }
  function getJson(url, done) {
    var x = new XMLHttpRequest();
    try {
      x.open('GET', url + '?t=' + Date.now(), true); x.timeout = 25000;
      x.onload = function () { var j = null; if (x.status === 200) { try { j = JSON.parse(x.responseText); } catch (e) {} } done(j); };
      x.onerror = x.ontimeout = function () { done(null); };
      x.send();
    } catch (e) { done(null); }
  }
  function checkUpdate() {
    if (updBusy) return;
    var B = window.KMSBoot || {}, base = B.base || 'https://vander185.github.io/kms/adhan/';
    updBusy = true; toast('Recherche d’une mise à jour…');
    getJson(base + 'manifest.json', function (m) {
      if (!m) { updBusy = false; toast('Pas de connexion au serveur de mise à jour'); return; }
      /* 1. Nouvelle version de l'appli Android (APK) */
      var N = window.KMSAdhanNative, cur = 0;
      try { cur = N && N.versionCode ? Number(N.versionCode()) || 0 : 0; } catch (e) {}
      if (m.apk && m.apk.url && cur && m.apk.code > cur && N.installApk) {
        updBusy = false;
        if (B.installApk) B.installApk(m.apk.url); else { toast('Téléchargement de la version ' + m.apk.version + '…'); N.installApk(m.apk.url); }
        return;
      }
      /* 2. Nouveau code en ligne : téléchargé et appliqué tout de suite */
      var running = B.running || VERSION;
      if (m.version && m.file && vcmp(m.version, running) > 0 && vcmp(B.shell || VERSION, m.shell || '0') >= 0) {
        toast('Téléchargement de la version ' + m.version + '…');
        getJson(base + m.file, function (b) {
          updBusy = false;
          if (!b || b.v !== m.version || !b.js || b.js.length < 5000 || !b.css) { toast('Mise à jour impossible, réessaie plus tard'); return; }
          b.shell = m.shell || B.shell;
          try { localStorage.removeItem('kmsa_code_bad'); localStorage.setItem('kmsa_code', JSON.stringify(b)); } catch (e) { toast('Mémoire pleine : mise à jour impossible'); return; }
          toast('Version ' + m.version + ' installée, redémarrage…');
          setTimeout(function () { location.reload(); }, 900);
        });
        return;
      }
      updBusy = false;
      toast('KMS Athan est à jour (version ' + shownVersion() + ')');
    });
  }

  /* ---------- Ma mosquée : API officielle Mawaqit (compte gratuit de l'utilisateur) ---------- */
  var MW = 'https://mawaqit.net/api';
  /* Relais KMS : garde la clé Mawaqit en ligne, pour qu'aucun appareil n'ait à se connecter */
  var RELAY = 'https://vmhznuivhwwfphmypsic.supabase.co/functions/v1/kms-mawaqit';
  var nearby = [], busy = false, relayNo = false;
  function hasTok() { return !!(S.mw && S.mw.token); }
  function mwActive() { return !!(S.mosque && S.mosque.mode !== 'off'); }
  function xhr(method, url, body, done) {
    try {
      var x = new XMLHttpRequest(); x.open(method, url, true); x.timeout = 25000;
      if (body) x.setRequestHeader('Content-Type', 'application/json');
      x.onload = function () { done(x.status, x.responseText); };
      x.onerror = x.ontimeout = function () { done(0, null); };
      x.send(body || null);
    } catch (e) { done(0, null); }
  }
  /* Un appareil déjà connecté partage sa clé avec le relais (une seule fois) */
  function shareTok() {
    if (!hasTok() || S.mw.shared === S.mw.token) return;
    xhr('POST', RELAY, JSON.stringify({ token: S.mw.token }), function (st) { if (st === 200) { S.mw.shared = S.mw.token; relayNo = false; store('kmsadhan_settings', S); } });
  }
  function mwReq(method, path, extra, done) {
    if (!hasTok() && !(extra && extra.Authorization)) {
      xhr('GET', RELAY + '?p=' + encodeURIComponent(path), null, function (st, body) {
        var j = null; try { j = JSON.parse(body); } catch (e) {}
        if (st === 503 && j && j.error === 'no_token') relayNo = true; else if (st === 200) relayNo = false;
        done(st, j);
      });
      return;
    }
    var h = { Accept: 'application/json' };
    if (S.mw && S.mw.token) h['Api-Access-Token'] = S.mw.token;
    for (var k in (extra || {})) h[k] = extra[k];
    Platform.http(method, MW + path, h, function (st, body) { var j = null; try { j = JSON.parse(body); } catch (e) {} done(st, j); });
  }
  function b64(s) { try { return btoa(unescape(encodeURIComponent(s))); } catch (e) { return btoa(s); } }
  function mwError(st) {
    if (st === 0) return Platform.kind === 'android' && !Platform.hasHttp ? 'Installe la nouvelle version de l’appli pour Mawaqit' : 'Mawaqit injoignable (connexion internet ?)';
    if (st === 503 && !hasTok()) return 'Mawaqit à activer une seule fois : Réglages → Mosquée → Connecter';
    if (st === 401) return 'Compte Mawaqit refusé : reconnecte-toi';
    if (st === 403 || st === 429) return 'Limite d’appels Mawaqit atteinte, réessaie plus tard';
    return 'Erreur Mawaqit (' + st + ')';
  }
  function mwLogin(email, pass, done) {
    mwReq('POST', '/2.0/me', { Authorization: 'Basic ' + b64(email + ':' + pass) }, function (st, j) {
      if (st === 200 && j && j.apiAccessToken) { S.mw = { token: j.apiAccessToken, email: email }; S.mosque = S.mosque && S.mosque.mode === 'manual' ? S.mosque : { mode: 'auto' }; saveAll(); shareTok(); done(true); }
      else done(false, st === 401 || st === 403 ? 'E-mail ou mot de passe incorrect' : mwError(st));
    });
  }
  function searchNearby(done) {
    if (!L) { done(false, 'Position inconnue'); return; }
    mwReq('GET', '/2.0/mosque/search?lat=' + L.lat.toFixed(5) + '&lon=' + L.lon.toFixed(5) + '&radius=10&itemsPerPage=50', null, function (st, j) {
      if (st !== 200 || !j || !j.length) { if (st === 200) nearby = []; done(false, st === 200 ? 'Aucune mosquée Mawaqit à moins de 20 km' : mwError(st)); return; }
      nearby = j.filter(function (m) { return m && m.uuid && m.type !== 'HOME'; });
      nearby.forEach(function (m) { if (m.latitude != null && m.longitude != null) m.proximity = Math.round(distM(L.lat, L.lon, +m.latitude, +m.longitude)); });
      nearby.sort(function (a, b) { return (a.proximity == null ? 1e9 : a.proximity) - (b.proximity == null ? 1e9 : b.proximity); });
      S.mosque.at = { lat: L.lat, lon: L.lon };
      done(true);
    });
  }
  function fetchCal(m, done) {
    mwReq('GET', '/2.0/mosque/' + encodeURIComponent(m.uuid) + '/prayer-times', null, function (st, j) {
      if (st !== 200 || !j || !j.calendar || j.calendar.length !== 12) { done(false, mwError(st)); return; }
      MC = { uuid: m.uuid, y: new Date().getFullYear(), cal: j.calendar, t: Date.now(), q: 1,
        iq: j.iqamaEnabled === false ? null : j.iqamaCalendar || null, ju: j.jumua || '', jd: !!j.jumuaAsDuhr };
      store('kmsadhan_mcal', MC);
      S.mosque.uuid = m.uuid; S.mosque.name = (j.label || j.name || m.label || m.name || 'Mosquée').trim();
      if (m.proximity != null) S.mosque.dist = m.proximity;
      saveAll(); done(true);
    });
  }
  function moved() { var a = S.mosque && S.mosque.at; if (!a || !L) return true; return Math.abs(a.lat - L.lat) > 0.01 || Math.abs(a.lon - L.lon) > 0.015; }
  function syncMosque(force, done) {
    done = done || function () {};
    if (!mwActive() || !L || busy) { done(false); return; }
    var fresh = MC && MC.q && MC.uuid === S.mosque.uuid && MC.y === new Date().getFullYear() && Date.now() - MC.t < 7 * 86400000;
    var needSearch = S.mosque.mode === 'auto' && (force || !S.mosque.uuid || moved());
    if (fresh && !needSearch && !force) { done(true); return; }
    busy = true;
    var fin = function (ok, msg) { busy = false; done(ok, msg); };
    if (!needSearch) { fetchCal({ uuid: S.mosque.uuid }, fin); return; }
    searchNearby(function (ok, msg) {
      if (!ok) { fin(false, msg); return; }
      var m = nearby[0];
      if (MC && MC.uuid === m.uuid && fresh && !force) { S.mosque.uuid = m.uuid; S.mosque.dist = m.proximity; saveAll(); fin(true); return; }
      fetchCal(m, fin);
    });
  }
  function distM(a1, o1, a2, o2) { var r = Math.PI / 180, x = Math.sin((a2 - a1) * r / 2), y = Math.sin((o2 - o1) * r / 2), h = x * x + Math.cos(a1 * r) * Math.cos(a2 * r) * y * y; return 12742000 * Math.asin(Math.sqrt(h)); }
  function distTxt(d) { return d == null ? '' : d < 1000 ? d + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km'; }
  function mosqueLabel() {
    if (relayNo && !hasTok()) return 'À activer';
    var m = S.mosque;
    if (!m || m.mode === 'off') return 'Aucune (calcul)';
    if (!m.name || !mosqueTimes(new Date())) return 'Recherche…';
    return m.name + (m.dist != null ? ' · ' + distTxt(m.dist) : '');
  }
  var found = null, findWord = '', preciseTries = 0;
  function mName(m) { return esc((m.label || m.name || 'Mosquée').trim()) + (m.localisation ? '<small class="sub">' + esc(m.localisation) + '</small>' : ''); }
  function findMosque(word, done) {
    mwReq('GET', '/2.0/mosque/search?word=' + encodeURIComponent(word.slice(0, 30)) + '&itemsPerPage=50', null, function (st, j) {
      if (st !== 200) { done(false, mwError(st)); return; }
      found = (j || []).filter(function (m) { return m && m.uuid && m.type !== 'HOME'; });
      done(true);
    });
  }
  /* Recherche par nom, adresse ou commune */
  function renderFind(msg) {
    view = 'find'; setItems = [];
    var body = '<div class="set login"><h2>Chercher une mosquée</h2>' +
      '<p class="lead">Tape le nom de la mosquée, sa rue ou sa commune (ex. « Arrayane », « Molenbeek », « Al Khalil »).</p>' +
      '<label>Nom, rue ou commune<input id="mws" type="search" value="' + esc(findWord) + '"></label>' +
      '<div class="msg" id="mwm">' + (msg ? esc(msg) : '') + '</div>' +
      '<button class="item go" id="mwgo">Chercher</button><button class="item" id="mwback">Retour</button>' +
      (tv ? '<div class="hint">▲ ▼ : choisir · OK : écrire / valider · Retour : revenir</div>' : '') + '</div>';
    root.innerHTML = tv ? '<div id="stage">' + body + '</div>' : '<div class="ph">' + body + '</div>' + tabsHtml('settings');
    stage = document.getElementById('stage'); fit();
    var els = ['mws', 'mwgo', 'mwback'].map(function (id) { return document.getElementById(id); }), li = 0;
    function hl() { els.forEach(function (e, i) { e.classList.toggle('f', tv && i === li); }); }
    function go() {
      var w = els[0].value.trim();
      if (w.length < 2) { document.getElementById('mwm').textContent = 'Tape au moins 2 lettres'; return; }
      findWord = w; document.getElementById('mwm').textContent = 'Recherche…';
      findMosque(w, function (ok, err) {
        if (!ok) { document.getElementById('mwm').textContent = err; return; }
        if (!found.length) { document.getElementById('mwm').textContent = 'Aucune mosquée trouvée pour « ' + w + ' »'; return; }
        renderMosques('f:0');
      });
    }
    els[1].onclick = go; els[2].onclick = function () { renderMosques(); };
    els[0].onkeydown = function (ev) { if (ev.keyCode === 13 && !tv) { ev.preventDefault(); go(); } };
    modKey = !tv ? null : function (k) {
      if (k === 'back') { if (document.activeElement === els[0]) { els[0].blur(); return; } renderMosques(); return; }
      if (k === 'up' || k === 'down') { els[0].blur(); li = Math.max(0, Math.min(2, li + (k === 'down' ? 1 : -1))); hl(); return; }
      if (k === 'ok') { if (li === 0) { if (document.activeElement === els[0]) { els[0].blur(); li = 1; hl(); } else els[0].focus(); } else if (li === 1) go(); else renderMosques(); }
    };
    hl();
    if (!tv) setTimeout(function () { els[0].focus(); }, 50);
  }
  function renderMosques(focus) {
    view = 'mosques'; modKey = null;
    var auto = S.mosque && S.mosque.mode === 'auto', man = S.mosque && S.mosque.mode === 'manual';
    var ago = L && L.t ? Math.round((Date.now() - L.t) / 60000) : null;
    var items = [['sec', 'Ma position'],
      ['p:locate', '📍 ' + esc(L && L.city || 'Position inconnue') + '<small class="sub">' + (L && L.acc ? 'Précision ± ' + distTxt(L.acc) + ' · ' : '') + 'Appuie pour actualiser</small>', L && L.src === 'manual' ? 'Choisie' : ago == null ? '' : ago < 1 ? 'À l’instant' : 'Il y a ' + (ago < 60 ? ago + ' min' : Math.round(ago / 60) + ' h')],
      ['p:city', 'Choisir une ville', L && L.src === 'manual' ? esc(L.city) : 'Automatique']];
    if (L && L.approx && L.src !== 'manual' && Platform.canPrecise()) items.splice(2, 0, ['p:precise', '⚠️ Position approximative' + '<small class="sub">Les distances peuvent être fausses de 1 à 3 km. Appuie pour activer la position précise.</small>', 'Activer']);
    if (!hasTok() && relayNo) {
      items.push(['sec', 'Ma mosquée (horaires officiels Mawaqit)']);
      items.push(['m:login', 'Connecter Mawaqit une seule fois<small class="sub">Ensuite, tous tes appareils KMS Athan ont les horaires, sans compte</small>', '']);
      items.push(['sec', '']);
      items.push(['m:back', mosqFrom === 'main' ? 'Retour aux horaires' : 'Retour', '']);
      renderList('Position et mosquée', items, focus || 'm:login');
      return;
    }
    items.push(['sec', 'Horaires officiels des mosquées (Mawaqit)'],
      ['m:auto', 'La plus proche, automatiquement', auto ? '✓' : ''],
      ['m:off', 'Aucune mosquée (calcul astronomique)', S.mosque && S.mosque.mode === 'off' ? '✓' : '']);
    items.push(['m:find', '🔍 Chercher une mosquée par nom', '']);
    if (found && found.length) {
      items.push(['sec', 'Résultats pour « ' + esc(findWord) + ' »']);
      found.forEach(function (m, i) { items.push(['f:' + i, mName(m), man && S.mosque.uuid === m.uuid ? '✓' : '']); });
    }
    items.push(['sec', 'Mosquées autour de moi' + (L && L.city ? ' (' + esc(L.city) + ')' : '')]);
    nearby.forEach(function (m, i) { items.push(['m:' + i, mName(m), distTxt(m.proximity) + (man && S.mosque.uuid === m.uuid ? ' ✓' : '')]); });
    items.push(['m:reload', nearby.length ? 'Actualiser la liste' : 'Chercher les mosquées autour de moi', '']);
    if (hasTok()) {
      items.push(['sec', 'Compte Mawaqit']);
      items.push(['m:logout', 'Se déconnecter de cet appareil', esc(S.mw && S.mw.email || '')]);
    }
    items.push(['sec', '']);
    items.push(['m:back', mosqFrom === 'main' ? 'Retour aux horaires' : 'Retour', '']);
    renderList('Position et mosquée', items, focus || (auto ? 'm:auto' : 'm:reload'));
  }
  function openMosques(focus) {
    if (nearby.length || !L) return renderMosques(focus);
    renderMosques(focus);
    searchNearby(function (ok, msg) { if (!ok) toast(msg); if (view === 'mosques') renderMosques(focus); });
  }
  function mosqueAct(a) {
    if (a === 'm:logout') { S.mw = null; S.mosque = { mode: 'auto' }; MC = null; store('kmsadhan_mcal', null); nearby = []; saveAll(); toast('Compte Mawaqit déconnecté'); renderSettings('mosque'); return; }
    if (a === 'm:off') { S.mosque = { mode: 'off' }; saveAll(); toast('Horaires calculés (sans mosquée)'); renderSettings('mosque'); return; }
    if (a === 'm:find') return renderFind();
    if (a === 'm:login') return renderLogin();
    if (a === 'm:back') { if (mosqFrom === 'main') renderMain(); else renderSettings('mosque'); return; }
    if (a === 'p:locate') { if (L && L.src === 'manual') L.src = 'old'; locate(true); return; }
    if (a === 'p:city') { citiesFrom = 'mosques'; return renderCities(); }
    if (a === 'p:precise') {
      preciseTries++;
      if (preciseTries > 1) { Platform.openAppSettings(); toast('Autorisations → Position → coche « Utiliser la position exacte »'); return; }
      toast('Choisis « Précise » puis « Lorsque l’appli est utilisée »');
      if (L) L.src = 'old';
      locate(true, true); return;
    }
    if (a === 'm:reload') { toast('Recherche des mosquées…'); searchNearby(function (ok, msg) { if (!ok) toast(msg); renderMosques(); }); return; }
    var m = null;
    if (a === 'm:auto') { S.mosque = { mode: 'auto', at: S.mosque && S.mosque.at }; m = nearby[0]; }
    else { m = a.indexOf('f:') === 0 ? found && found[+a.slice(2)] : nearby[+a.slice(2)]; if (!m) return; S.mosque = { mode: 'manual', uuid: m.uuid, at: S.mosque && S.mosque.at }; if (L && m.latitude != null) m.proximity = Math.round(distM(L.lat, L.lon, m.latitude, m.longitude)); }
    toast('Téléchargement des horaires de la mosquée…');
    var cb = function (ok, msg) { toast(ok ? 'Horaires de ' + S.mosque.name : (msg || 'Mosquée introuvable')); if (ok) renderMain(); else renderMosques(); };
    if (m) fetchCal(m, cb); else syncMosque(true, cb);
  }
  /* Connexion : e-mail + mot de passe saisis par l'utilisateur, envoyés seulement à mawaqit.net.
     Seule la clé d'accès est gardée, jamais le mot de passe. */
  function renderLogin(msg) {
    view = 'login'; setItems = [];
    var body = '<div class="set login"><h2>Compte Mawaqit</h2>' +
      '<p class="lead">Pour trouver les mosquées autour de toi et leurs horaires officiels, connecte ton compte Mawaqit (gratuit). Pas de compte ? Crée-le sur <b>mawaqit.net</b>.</p>' +
      '<label>E-mail<input id="mwe" type="email" autocomplete="username" value="' + esc(S.mw && S.mw.email || '') + '"></label>' +
      '<label>Mot de passe<input id="mwp" type="password" autocomplete="current-password"></label>' +
      '<div class="msg" id="mwm">' + (msg ? esc(msg) : '') + '</div>' +
      '<button class="item go" id="mwgo">Se connecter</button><button class="item" id="mwback">Retour</button>' +
      '<p class="small">Ton mot de passe n’est pas enregistré : l’appli garde seulement la clé d’accès Mawaqit, sur cet appareil.</p>' +
      (tv ? '<div class="hint">▲ ▼ : choisir · OK : écrire / valider · Retour : revenir</div>' : '') + '</div>';
    root.innerHTML = tv ? '<div id="stage">' + body + '</div>' : '<div class="ph">' + body + '</div>' + tabsHtml('settings');
    stage = document.getElementById('stage'); fit();
    var els = ['mwe', 'mwp', 'mwgo', 'mwback'].map(function (id) { return document.getElementById(id); }), li = 0;
    function hl() { els.forEach(function (e, i) { e.classList.toggle('f', tv && i === li); }); }
    function submit() {
      var e = els[0].value.trim(), p = els[1].value;
      if (!e || !p) { document.getElementById('mwm').textContent = 'Entre ton e-mail et ton mot de passe Mawaqit'; return; }
      document.getElementById('mwm').textContent = 'Connexion…';
      mwLogin(e, p, function (ok, err) {
        els[1].value = ''; p = null;
        if (!ok) { document.getElementById('mwm').textContent = err; return; }
        toast('Compte connecté · recherche de ta mosquée…');
        syncMosque(true, function (ok2, m2) { toast(ok2 ? 'Horaires de ' + S.mosque.name : (m2 || 'Aucune mosquée trouvée')); if (ok2) renderMain(); else openMosques(); });
        renderSettings('mosque');
      });
    }
    els[2].onclick = submit; els[3].onclick = function () { renderSettings('mosque'); };
    els[0].onkeydown = els[1].onkeydown = function (ev) { if (ev.keyCode === 13 && !tv) { ev.preventDefault(); if (this === els[0]) els[1].focus(); else submit(); } };
    modKey = function (k) {
      if (k === 'back') { if (document.activeElement && document.activeElement.tagName === 'INPUT') { document.activeElement.blur(); return; } renderSettings('mosque'); return; }
      if (k === 'up' || k === 'down') { if (document.activeElement) document.activeElement.blur(); li = Math.max(0, Math.min(3, li + (k === 'down' ? 1 : -1))); hl(); return; }
      if (k === 'ok') {
        if (li < 2) { if (document.activeElement === els[li]) { els[li].blur(); li++; hl(); } else els[li].focus(); }
        else if (li === 2) submit(); else renderSettings('mosque');
      }
    };
    if (!tv) modKey = null;
    hl();
  }

  function goTab(tn) {
    if (tn !== 'qibla' && window.Qibla) Qibla.stop();
    if (tn === 'main') { renderMain(); return; }
    if (tn === 'settings') { renderSettings(); return; }
    if (tn === 'calendar' && window.Calendar) { Calendar.open(); return; }
    if (tn === 'quran') { Quran.openIndex(); return; }
    if (tn === 'qibla') { Qibla.open(); return; }
  }
  var Core = {
    root: root, tv: tv, toast: toast, icon: ic, tabs: tabsHtml,
    loc: function () { return L; },
    times: function () { return timesFor(0); }, hm: hm,
    home: function () { renderMain(); },
    setView: function (name, keyFn) { view = name; modKey = keyFn; Core.view = name; },
    render: function (html, cls) {
      root.innerHTML = tv ? '<div id="stage"><div class="tvx ' + cls + '">' + html + '</div></div>' : '<div class="ph ' + cls + '">' + html + '</div>';
      stage = document.getElementById('stage'); fit();
    }
  };
  if (window.Quran) Quran.init(Core);
  if (window.Qibla) Qibla.init(Core);
  if (window.Calendar) Calendar.init(Core);

  /* ---------- Démarrage ---------- */
  Platform.registerKeys();
  renderMain();
  locate(false);
  shareTok();
  if (L) { reschedule(); syncMosque(false, function (ok) { if (ok && view === 'main') renderMain(); }); }
  var ev0 = Platform.launchAlert();
  /* Ancienne alarme encore enregistrée sur la TV : on rend tout de suite la main à l'appli regardée */
  if (ev0 && Platform.kind === 'tizen' && !S.tvOpen && !ev0.demo) { window.__lastAlertAt = ev0.at; Platform.backToPrevious(); }
  else if (ev0) { window.__lastAlertAt = ev0.at; showAlert(ev0, Platform.kind === 'tizen'); }
  if (window.KMSBoot) KMSBoot.ready();
  window.KMSAdhan = { version: VERSION, showAlert: showAlert, settings: function () { return S; }, loc: function () { return L; }, events: events };
})();
