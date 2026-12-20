'use strict';
/* KMS Adhan – écran des horaires, réglages et alertes */
(function () {
  var VERSION = '1.9.0';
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
    items.push(['sound', 'Son de la notification', SOUNDS[S.sound || 'carillon']]);
    if (S.sound !== 'off') items.push(['soundtest', '▶ Écouter le son', '']);
    if (Platform.kind === 'tizen') items.push(['tvopen', 'À l\'heure de la prière', S.tvOpen ? 'Ouvrir KMS Athan en plein écran' : 'Bandeau dans KMS Player et KMS TV']);
    if (tv) items.push(['dur', 'Durée d\'affichage sur la TV', S.duration + ' s']);
    var ov = Platform.overlayState();
    if (ov !== null) items.push(['overlay', 'Bannière par-dessus les autres applis', ov ? 'Autorisée' : 'À autoriser']);
    items.push(['test', 'Voir un exemple de notification', '']);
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
      var map = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'ok' };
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
      toast('KMS Athan est à jour (version ' + running + ')');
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
  if (L) { reschedule(); syncMosque(false, function (ok) { if (ok && view === 'main') renderMain(); }); }
  var ev0 = Platform.launchAlert();
  /* Ancienne alarme encore enregistrée sur la TV : on rend tout de suite la main à l'appli regardée */
  if (ev0 && Platform.kind === 'tizen' && !S.tvOpen && !ev0.demo) { window.__lastAlertAt = ev0.at; Platform.backToPrevious(); }
  else if (ev0) { window.__lastAlertAt = ev0.at; showAlert(ev0, Platform.kind === 'tizen'); }
  if (window.KMSBoot) KMSBoot.ready();
  window.KMSAdhan = { version: VERSION, showAlert: showAlert, settings: function () { return S; }, loc: function () { return L; }, events: events };
})();
