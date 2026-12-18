'use strict';
/* KMS Adhan – écran des horaires, réglages et alertes */
(function () {
  var VERSION = '1.6.0';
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
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'
  };
  function ic(n) { return '<svg class="ic2" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>'; }
  function tabsHtml(active) {
    if (tv) return '';
    return '<nav class="tabs">' + [['main', 'clock', 'Horaires'], ['quran', 'book', 'Coran'], ['qibla', 'compass', 'Qibla'], ['settings', 'gear', 'Réglages']].map(function (t) {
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
    Platform.schedule(events(), { method: opts().method, asr: S.asr, adj: S.adj || {}, mosque: on ? { uuid: S.mosque.uuid, name: S.mosque.name } : null, mcal: on ? MC.cal : null, mcy: on ? MC.y : 0, mct: on ? MC.t : 0, mw: S.mw && S.mw.token ? { token: S.mw.token } : null, alerts: S.alerts, remind: S.remind, duration: S.duration }, L);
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
      root.innerHTML = tv ? '<div id="stage"><div class="tv" style="align-items:center;justify-content:center;gap:30px"><div class="brand"><img class="logo" src="' + LOGO + '" alt=""><h1>KMS <b>Adhan</b></h1></div><div style="font-size:34px;color:#B9C7DD">Recherche de votre position…</div></div></div>'
        : '<div class="ph" style="justify-content:center;align-items:center"><div class="brand"><div class="ic" style="width:48px;height:48px;border-radius:14px">' + icon(ICON, 28) + '</div><h1 style="font-size:26px">KMS <b>Adhan</b></h1></div><div style="color:#B9C7DD">Recherche de votre position…</div></div>';
      stage = document.getElementById('stage'); fit();
      return;
    }
    var now = Date.now(), n = nextPrayer(now), d = new Date();
    if (tv) {
      var cards = NAMES.map(function (p, i) {
        var at = n.tomorrowNext && i === 0 ? n.tomorrow[0] : n.today[i];
        var cls = i === n.idx ? 'on' : (!n.tomorrowNext && n.today[i] <= now) || n.tomorrowNext ? 'past' : '';
        return '<div class="pc ' + cls + '"><div class="h"><span>' + p.fr + '</span><span class="ar">' + p.ar + '</span></div><div class="t num">' + hm(at) + '</div>' + (S.alerts[p.k] ? '' : BELL_OFF.replace('width="20" height="20"', 'class="off"')) + '</div>';
      }).join('');
      root.innerHTML = '<div id="stage"><div class="tv">' +
        '<svg class="deco" viewBox="0 0 100 100" aria-hidden="true"><g fill="none" stroke="#5EE0D0" stroke-width=".6"><rect x="20" y="20" width="60" height="60"/><rect x="20" y="20" width="60" height="60" transform="rotate(45 50 50)"/><circle cx="50" cy="50" r="18"/><circle cx="50" cy="50" r="42"/></g></svg>' +
        '<div class="top"><div class="brand"><img class="logo" src="' + LOGO + '" alt=""><h1>KMS <b>Adhan</b></h1></div><div class="tvnav">' +
          [['place', 'pin', 'Mosquée'], ['quran', 'book', 'Coran'], ['qibla', 'compass', 'Qibla'], ['settings', 'gear', 'Réglages']].map(function (b, i) { return '<button class="btn' + (i === tvBtn ? ' f' : '') + '" data-act="' + b[0] + '">' + (b[1] === 'pin' ? icon(PIN, 26) : ic(b[1])) + '<span>' + b[2] + '</span></button>'; }).join('') + '</div></div>' +
        '<div class="mid"><div><div class="clock"><span class="hm num" id="hm"></span><span class="ss num" id="ss"></span></div><div class="date" id="dt">' + dateFr(d, true) + '</div><div class="hij" id="hj">' + Prayer.hijri(d) + ' H</div></div>' +
        '<div class="next"><div class="lb">Prochaine prière</div><div class="nm"><span>' + NAMES[n.idx].fr + '</span><span class="ar">' + NAMES[n.idx].ar + '</span></div><div class="at">à ' + hm(n.at) + (n.tomorrowNext ? ' (demain)' : '') + '</div><div class="cd num" id="cd"></div></div></div>' +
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
      root.innerHTML = '<div class="ph"><div class="top"><h1><img class="logo" src="' + LOGO + '" alt="">KMS <span class="acc">Adhan</span></h1><button class="loc" data-act="place" aria-label="Ma position et ma mosquée">' + icon(PIN, 16) + '<span>' + esc(mosqueTimes(new Date()) && S.mosque.name ? S.mosque.name : (L.city || 'Ma position')) + '</span><svg class="chev" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 9l6 6 6-6"/></svg></button></div>' +
        '<div><div class="dt" id="dt">' + dateFr(d) + '</div><div class="hj">' + Prayer.hijri(d) + ' H</div></div>' +
        '<div class="nx"><div class="lb">Prochaine prière</div><div class="r"><span>' + NAMES[n.idx].fr + '</span><span class="num">' + hm(n.at) + '</span></div><div class="cd" id="cd"></div></div>' +
        rows + '</div>' + tabsHtml('main');
      stage = null;
    }
    live = { next: n };
    tick();
  }
  function tick() {
    if (view !== 'main' || !L) return;
    var now = Date.now(), d = new Date();
    if (live.next && now >= live.next.at) return renderMain();
    var el = document.getElementById('hm'); if (el) el.textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
    el = document.getElementById('ss'); if (el) el.textContent = pad(d.getSeconds());
    var left = Math.max(0, Math.floor((live.next.at - now) / 1000));
    el = document.getElementById('cd');
    if (el) el.textContent = tv ? '− ' + pad(Math.floor(left / 3600)) + ':' + pad(Math.floor(left / 60) % 60) + ':' + pad(left % 60)
      : 'dans ' + (left >= 3600 ? Math.floor(left / 3600) + ' h ' : '') + pad(Math.floor(left / 60) % 60) + ' min ' + pad(left % 60) + ' s';
    if (d.getHours() === 0 && d.getMinutes() === 0 && d.getSeconds() === 0) renderMain();
  }
  setInterval(tick, 1000);

  /* ---------- Réglages ---------- */
  var setItems = [], fIdx = 0;
  function renderSettings(focusAct) {
    view = 'settings'; modKey = null; if (window.Qibla) Qibla.stop();
    var m = opts().method;
    var items = [
      ['update', '⟳ Mettre à jour l’appli', 'Version ' + (window.KMSBoot && KMSBoot.running || VERSION)],
      ['sec', 'Position'],
      ['locate', 'Actualiser ma position', L ? esc(L.city || 'Position trouvée') : '—'],
      ['city', 'Choisir une ville', L && L.src === 'manual' ? esc(L.city) : 'Automatique'],
      ['sec', 'Ma mosquée (horaires officiels Mawaqit)'],
      ['mosque', S.mw && S.mw.token ? 'Mosquée' : 'Connecter Mawaqit (gratuit)', esc(mosqueLabel())],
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
    if (tv) items.push(['dur', 'Durée d\'affichage sur la TV', S.duration + ' s']);
    var ov = Platform.overlayState();
    if (ov !== null) items.push(['overlay', 'Bannière par-dessus les autres applis', ov ? 'Autorisée' : 'À autoriser']);
    items.push(['test', 'Voir un exemple de notification', '']);
    items.push(['sec', '']);
    items.push(['back', tv ? 'Retour aux horaires' : 'Retour', 'KMS Adhan ' + VERSION]);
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
    if (a === 'mosque') { mosqFrom = 'settings'; if (!S.mw || !S.mw.token) return renderLogin(); return openMosques(); }
    if (view === 'cities') {
      var back = function () { if (citiesFrom === 'mosques') renderMosques('p:city'); else renderSettings('city'); };
      if (a === 'auto') { L = L && L.src === 'manual' ? null : L; locate(true); back(); return; }
      var c = CITIES[+a.slice(2)];
      L = { lat: c[1], lon: c[2], city: c[0], cc: c[3], src: 'manual', t: Date.now() };
      saveAll(); reschedule(); toast('Horaires pour ' + c[0]); nearby = []; back(); return;
    }
    if (a === 'update') return checkUpdate();
    if (a === 'settings') return renderSettings();
    if (a === 'quran') return goTab('quran');
    if (a === 'qibla') return goTab('qibla');
    if (a === 'locate') { if (L && L.src === 'manual') L.src = 'old'; locate(true); return; }
    if (a === 'city') { citiesFrom = 'settings'; return renderCities(); }
    if (a === 'back') return renderMain();
    if (a === 'method') { var ks = Object.keys(Prayer.METHODS); S.method = ks[(ks.indexOf(opts().method) + 1) % ks.length]; }
    else if (a === 'asr') S.asr = S.asr === 2 ? 1 : 2;
    else if (a.indexOf('al:') === 0) S.alerts[a.slice(3)] = !S.alerts[a.slice(3)];
    else if (a === 'remind') S.remind = !S.remind;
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
    if (tv) {
      var wrap = document.createElement('div');
      wrap.innerHTML = '<div class="alertbg"></div><div class="alert' + (rem ? ' rem' : '') + '" role="status" aria-live="polite"><div class="ring"><svg width="138" height="138" viewBox="0 0 138 138"><circle cx="69" cy="69" r="63" fill="none" stroke="#1E2C47" stroke-width="7"/><circle class="rc" cx="69" cy="69" r="63" fill="none" stroke="' + (rem ? '#F6C76A' : '#5EE0D0') + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="396" style="animation-duration:' + dur + 'ms"/></svg><div class="ico">' + icon(ICON, 54) + '</div></div>' +
        '<div class="bd"><span class="eb">' + (rem ? 'Dans 10 minutes' : 'C\'est l\'heure de la prière') + '</span><div class="nm"><span>' + p.fr + '</span><span class="ar">' + p.ar + '</span></div>' +
        '<div class="meta"><span class="chip num">' + hm(prayerAt) + '</span><span>' + esc(L && L.city || '') + '</span><span class="ok"><i>OK</i>fermer</span></div></div></div>';
      (stage || root).appendChild(wrap); alertEl = wrap;
    } else {
      var a = document.createElement('div');
      a.className = 'ph-alert'; a.setAttribute('role', 'status');
      a.innerHTML = '<div style="width:40px;height:40px;flex-shrink:0;border-radius:12px;background:#0B1424;display:flex;align-items:center;justify-content:center">' + icon(ICON, 22, '#5EE0D0') + '</div><div style="display:flex;flex-direction:column;gap:2px;min-width:0"><span style="font-size:12px;color:#4A5872">KMS Adhan · exemple</span><b style="font-size:16px">' + (rem ? p.fr + ' dans 10 minutes' : p.fr + ' · ' + hm(prayerAt)) + '</b><span style="font-size:14px;color:#33415C">' + (rem ? 'Prière à ' + hm(prayerAt) : 'C\'est l\'heure de la prière') + (L && L.city ? ' à ' + esc(L.city) : '') + '</span></div>';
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
      var map = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'ok' };
      if (map[k]) { e.preventDefault(); modKey(map[k]); }
      return;
    }
    if (view === 'main') {
      if (k === 37 || k === 39) { e.preventDefault(); tvBtn = (tvBtn + (k === 39 ? 1 : 3)) % 4; Array.prototype.forEach.call(root.querySelectorAll('.tvnav .btn'), function (b, i) { b.classList.toggle('f', i === tvBtn); }); }
      else if (k === 13) { e.preventDefault(); act(['place', 'quran', 'qibla', 'settings'][tvBtn]); }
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
    if (mk) { var kk = mk.getAttribute('data-k'); if (view === 'qibla') Qibla.act(kk); else Quran.act(kk); return; }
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
    if (ev && ev.at !== (window.__lastAlertAt || 0)) { window.__lastAlertAt = ev.at; showAlert(ev, true); }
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
      toast('KMS Adhan est à jour (version ' + running + ')');
    });
  }

  /* ---------- Ma mosquée : API officielle Mawaqit (compte gratuit de l'utilisateur) ---------- */
  var MW = 'https://mawaqit.net/api';
  var nearby = [], busy = false;
  function mwActive() { return !!(S.mw && S.mw.token && S.mosque && S.mosque.mode !== 'off'); }
  function mwReq(method, path, extra, done) {
    var h = { Accept: 'application/json' };
    if (S.mw && S.mw.token) h['Api-Access-Token'] = S.mw.token;
    for (var k in (extra || {})) h[k] = extra[k];
    Platform.http(method, MW + path, h, function (st, body) { var j = null; try { j = JSON.parse(body); } catch (e) {} done(st, j); });
  }
  function b64(s) { try { return btoa(unescape(encodeURIComponent(s))); } catch (e) { return btoa(s); } }
  function mwError(st) {
    if (st === 0) return Platform.kind === 'android' && !Platform.hasHttp ? 'Installe la nouvelle version de l’appli pour Mawaqit' : 'Mawaqit injoignable (connexion internet ?)';
    if (st === 401) return 'Compte Mawaqit refusé : reconnecte-toi';
    if (st === 403 || st === 429) return 'Limite d’appels Mawaqit atteinte, réessaie plus tard';
    return 'Erreur Mawaqit (' + st + ')';
  }
  function mwLogin(email, pass, done) {
    mwReq('POST', '/2.0/me', { Authorization: 'Basic ' + b64(email + ':' + pass) }, function (st, j) {
      if (st === 200 && j && j.apiAccessToken) { S.mw = { token: j.apiAccessToken, email: email }; S.mosque = S.mosque && S.mosque.mode === 'manual' ? S.mosque : { mode: 'auto' }; saveAll(); done(true); }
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
    if (!S.mw || !S.mw.token) return 'Non connecté';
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
    if (!S.mw || !S.mw.token) {
      items.push(['sec', 'Ma mosquée (horaires officiels Mawaqit)']);
      items.push(['m:login', 'Connecter mon compte Mawaqit (gratuit)', '']);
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
    items.push(['sec', 'Compte Mawaqit']);
    items.push(['m:logout', 'Se déconnecter', esc(S.mw && S.mw.email || '')]);
    items.push(['sec', '']);
    items.push(['m:back', mosqFrom === 'main' ? 'Retour aux horaires' : 'Retour', '']);
    renderList('Position et mosquée', items, focus || (auto ? 'm:auto' : 'm:reload'));
  }
  function openMosques(focus) {
    if (!S.mw || !S.mw.token || nearby.length || !L) return renderMosques(focus);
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
    if (tn === 'quran') { Quran.openIndex(); return; }
    if (tn === 'qibla') { Qibla.open(); return; }
  }
  var Core = {
    root: root, tv: tv, toast: toast, icon: ic, tabs: tabsHtml,
    loc: function () { return L; },
    home: function () { renderMain(); },
    setView: function (name, keyFn) { view = name; modKey = keyFn; Core.view = name; },
    render: function (html, cls) {
      root.innerHTML = tv ? '<div id="stage"><div class="tvx ' + cls + '">' + html + '</div></div>' : '<div class="ph ' + cls + '">' + html + '</div>';
      stage = document.getElementById('stage'); fit();
    }
  };
  if (window.Quran) Quran.init(Core);
  if (window.Qibla) Qibla.init(Core);

  /* ---------- Démarrage ---------- */
  Platform.registerKeys();
  renderMain();
  locate(false);
  if (L) { reschedule(); syncMosque(false, function (ok) { if (ok && view === 'main') renderMain(); }); }
  var ev0 = Platform.launchAlert();
  if (ev0) { window.__lastAlertAt = ev0.at; showAlert(ev0, Platform.kind === 'tizen'); }
  if (window.KMSBoot) KMSBoot.ready();
  window.KMSAdhan = { version: VERSION, showAlert: showAlert, settings: function () { return S; }, loc: function () { return L; }, events: events };
})();
