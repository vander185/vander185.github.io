'use strict';
/* KMS Adhan – écran des horaires, réglages et alertes */
(function () {
  var VERSION = '1.9.13';
  /* Version à montrer : sur Android celle de l'appli installée (l'APK), pas celle du code reçu en ligne */
  var APK_CODE = 24, APK_NAME = '1.9.12';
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
  var ICON = '<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="{c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3c2.5 2 4 4 4 6.5a4 4 0 0 1-8 0C8 7 9.5 5 12 3z"/><path d="M4 21V12h16v9"/><path d="M9 21v-4a3 3 0 0 1 6 0v4"/></svg>';
  var PIN = '<svg width="{s}" height="{s}" viewBox="0 0 24 24" fill="none" stroke="#5EE0D0" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>';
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
  function icon(tpl, s, c) { return tpl.replace(/\{s\}/g, s).replace('{c}', c || '#0B1424'); }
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
    Platform.schedule(events(), { method: opts().method, asr: S.asr, adj: S.adj || {}, mosque: on ? { uuid: S.mosque.uuid, name: S.mosque.name } : null, mcal: on ? MC.cal : null, mcy: on ? MC.y : 0, mct: on ? MC.t : 0, mw: S.mw && S.mw.token ? { token: S.mw.token } : null, sound: S.sound || 'carillon', alerts: S.alerts, remind: S.remind, duration: S.duration, tvOpen: !!S.tvOpen }, L);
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
      root.innerHTML = tv ? '<div id="stage"><div class="tv" style="align-items:center;justify-content:center;gap:30px"><div class="brand"><img class="logo" src="' + LOGO + '" alt=""><h1>KMS <b>Athan</b></h1></div><div style="font-size:34px;color:#B9C7DD">Recherche de votre position…</div></div></div>'
        : '<div class="ph" style="justify-content:center;align-items:center"><div class="brand"><div class="ic" style="width:48px;height:48px;border-radius:14px">' + icon(ICON, 28) + '</div><h1 style="font-size:26px">KMS <b>Athan</b></h1></div><div style="color:#B9C7DD">Recherche de votre position…</div></div>';
      stage = document.getElementById('stage'); fit();
      return;
    }
    var now = Date.now(), n = nextPrayer(now), d = new Date(), evLine = window.Calendar ? Calendar.nextEventLine() : '';
    if (tv) {
      var cards = NAMES.map(function (p, i) {
        var at = n.tomorrowNext && i === 0 ? n.tomorrow[0] : n.today[i];
        var cls = i === n.idx ? 'on' : (!n.tomorrowNext && n.today[i] <= now) || n.tomorrowNext ? 'past' : '';
        return '<div class="pc ' + cls + '"><div class="h"><span>' + p.fr + '</span><span class="ar">' + p.ar + '</span></div><div class="t num">' + hm(at) + '</div>' + (S.alerts[p.k] ? '' : BELL_OFF.replace('width="20" height="20"', 'class="off"')) + '</div>';
      }).join('');
      root.innerHTML = '<div id="stage"><div class="tv">' +
        '<svg class="deco" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="#5EE0D0" stroke-width=".6"><rect x="20" y="20" width="60" height="60"/><rect x="20" y="20" width="60" height="60" transform="rotate(45 50 50)"/><circle cx="50" cy="50" r="18"/><circle cx="50" cy="50" r="42"/></g></svg>' +
        '<div class="top"><div class="brand"><img class="logo" src="' + LOGO + '" alt=""><h1>KMS <b>Athan</b></h1></div><div class="tvnav">' +
          [['place', 'pin', 'Mosquée'], ['calendar', 'cal', 'Calendrier'], ['quran', 'book', 'Coran'], ['qibla', 'compass', 'Qibla'], ['settings', 'gear', 'Réglages']].map(function (b, i) { return '<button class="btn' + (i === tvBtn ? ' f' : '') + '" data-act="' + b[0] + '">' + (b[1] === 'pin' ? icon(PIN, 26) : ic(b[1])) + '<span>' + b[2] + '</span></button>'; }).join('') + '</div></div>' +
        '<div class="mid"><div><div class="clock"><span class="hm num" id="hm"></span><span class="ss num" id="ss"></span></div><div class="date" id="dt">' + dateFr(d, true) + '</div><div class="hij" id="hj">' + Prayer.hijri(d) + ' H</div>' + (evLine ? '<div class="evl">' + esc(evLine) + '</div>' : '') + '</div>' +
        '<div class="next"><div class="lb">Prochaine prière</div><div class="nm"><span>' + NAMES[n.idx].fr + '</span><span class="ar">' + NAMES[n.idx].ar + '</span></div><div class="at">à ' + hm(n.at) + (n.tomorrowNext ? ' (demain)' : '') + '</div><div class="cdl">Temps restant</div><div class="cd num" id="cd"></div></div></div>' +
        '<div class="row6">' + cards + '</div>' +
        '<div class="tvbar"><span>' + icon(PIN, 20).replace('<svg', '<svg style="vertical-align:-3px"') + ' ' + esc(locLabel()) + ' · ' + (mosqueTimes(new Date()) ? 'Horaires officiels Mawaqit' : Prayer.METHODS[opts().method].label + (S.asr === 2 ? ' · Asr hanafite' : '')) + '</span><span>◀ ▶ : choisir · OK : ouvrir · Retour : quitter</span></div>' +
        '</div></div>';
      stage = document.getElementById('stage'); fit();
    } else {
      var rows = NAMES.map(function (p, i) {
        var at = n.tomorrowNext && i === 0 ? n.tomorrow[0] : n.today[i];
        var cls = i === n.idx ? 'on' : (!n.tomorrowNext && n.today[i] <= now) || n.tomorrowNext ? 'past' : '';
        var on = S.alerts[p.k];
        return '<div class="pr ' + cls + '"><div class="n"><b>' + p.fr + '</b><span class="ar">' + p.ar + '</span></div><span class="tm num">' + hm(at) + '</span>' +
          '<button class="bell' + (on ? '' : ' mute') + '" data-bell="' + p.k + '" aria-label="' + (on ? 'Désactiver' : 'Activer') + ' la notification de ' + p.fr + '">' + (on ? BELL : BELL_OFF) + '</button></div>';
      }).join('');
      root.innerHTML = '<div class="ph"><div class="top"><h1><img class="logo" src="' + LOGO + '" alt="">KMS <span class="acc">Athan</span></h1><button class="loc" data-act="place" aria-label="Ma position et ma mosquée">' + icon(PIN, 16) + '<span>' + esc(mosqueTimes(new Date()) && S.mosque.name ? S.mosque.name : (L.city || 'Ma position')) + '</span><svg class="chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button></div>' +
        '<button class="dtb" data-tab="calendar" aria-label="Ouvrir le calendrier islamique"><div><div class="dt" id="dt">' + dateFr(d) + '</div><div class="hj">' + Prayer.hijri(d) + ' H</div>' + (evLine ? '<div class="evl">' + esc(evLine) + '</div>' : '') + '</div>' + ic('cal') + '</button>' +
        '<div class="nx"><div class="lb">Prochaine prière' + (n.tomorrowNext ? ' (demain)' : '') + '</div><div class="r"><span>' + NAMES[n.idx].fr + ' <span class="ar">' + NAMES[n.idx].ar + '</span></span><span class="num">' + hm(n.at) + '</span></div><div class="cdl">Temps restant</div><div class="cd num" id="cd"></div></div>' +
        rows + '</div>' + tabsHtml('main');
      stage = null;
    }
    live = { next: n };
    tick();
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
    var el = document.getElementById('hm'); if (el) el.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
    el = document.getElementById('ss'); if (el) el.textContent = pad(d.getSeconds());
    var left = Math.max(0, Math.floor((live.next.at - now) / 1000));
    el = document.getElementById('cd');
    if (el) el.textContent = tv ? pad(Math.floor(left / 3600)) + ':' + pad(Math.floor(left / 60) % 60) + ':' + pad(left % 60)
      : (left >= 3600 ? Math.floor(left / 3600) + ':' : '') + pad(Math.floor(left / 60) % 60) + ':' + pad(left % 60);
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
    items.push(['sound', 'Son de la notification', SOUNDS[S.sound || 'carillon']]);
    if (S.sound !== 'off') items.push(['soundtest', '▶ Écouter le son', '']);
    if (Platform.kind === 'tizen') items.push(['tvopen', 'À l\'heure de la prière', S.tvOpen ? 'Ouvrir KMS Athan en plein écran' : 'Bandeau dans KMS Player et KMS TV']);
    if (tv) items.push(['dur', 'Durée d\'affichage sur la TV', S.duration + ' s']);
    var ov = Platform.overlayState();
    if (ov !== null) items.push(['overlay', 'Bannière par-dessus les autres applis', ov ? 'Autorisée' : 'À autoriser']);
    items.push(['test', 'Voir un exemple de notification', '']);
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
    var body = '<div class="set"><h2>' + title + '</h2><div class="list"><div class="in" id="lin">' + html + '</div></div>' + (tv ? '<div class="hint">▲ ▼ : choisir · OK : modifier · ◀ ▶ : ajuster les minutes · Retour : revenir</div>' : '') + '</div>';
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
    var prayerAt = rem ? ev.at + 600000 : ev.at;
    if (S.sound !== 'off' && window.KMSSounds && !(Platform.kind === 'android' && !ev.demo)) KMSSounds.play(rem ? 'rappel' : (S.sound || 'carillon'));
    if (tv) {
      var wrap = document.createElement('div');
      wrap.innerHTML = '<div class="alertbg"></div><div class="alert' + (rem ? ' rem' : '') + '" role="status" aria-live="polite"><div class="ring"><svg width="138" height="138" viewBox="0 0 138 138"><circle cx="69" cy="69" r="63" fill="none" stroke="#1E2C47" stroke-width="7"/><circle class="rc" cx="69" cy="69" r="63" fill="none" stroke="' + (rem ? '#F6C76A' : '#5EE0D0') + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="396" style="animation-duration:' + dur + 'ms"/></svg><div class="ico">' + icon(ICON, 54) + '</div></div>' +
        '<div class="bd"><span class="eb">' + (rem ? 'Dans 10 minutes' : 'C\'est l\'heure de la prière') + '</span><div class="nm"><span>' + p.fr + '</span><span class="ar">' + p.ar + '</span></div>' +
        '<div class="meta"><span class="chip num">' + hm(prayerAt) + '</span><span>' + esc(L && L.city || '') + '</span><span class="ok"><i>OK</i>fermer</span></div></div></div>';
      (stage || root).appendChild(wrap); alertEl = wrap;
    } else {
      var a = document.createElement('div');
      a.className = 'ph-alert'; a.setAttribute('role', 'status');
      a.innerHTML = '<div style="width:40px;height:40px;flex-shrink:0;border-radius:12px;background:#0B1424;display:flex;align-items:center;justify-content:center">' + icon(ICON, 22, '#5EE0D0') + '</div><div style="display:flex;flex-direction:column;gap:2px;min-width:0"><span style="font-size:12px;color:#4A5872">KMS Athan · exemple</span><b style="font-size:16px">' + (rem ? p.fr + ' dans 10 minutes' : p.fr + ' · ' + hm(prayerAt)) + '</b><span style="font-size:14px;color:#33415C">' + (rem ? 'Prière à ' + hm(prayerAt) : 'C\'est l\'heure de la prière') + (L && L.city ? ' à ' + esc(L.city) : '') + '</span></div>';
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
      MC = { uuid: m.uuid, y: new Date().getFullYear(), cal: j.calendar, t: Date.now() };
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
    var fresh = MC && MC.uuid === S.mosque.uuid && MC.y === new Date().getFullYear() && Date.now() - MC.t < 7 * 86400000;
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
