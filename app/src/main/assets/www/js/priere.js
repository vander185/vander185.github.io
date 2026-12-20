/* KMS – bandeau des heures de prière (TV Samsung) */
(function () {
  'use strict';
  if (window.KMSPriere) return;
  var TIZEN_ONLY = true;
  var NAMES = [
    { k: 'fajr', fr: 'Fajr', ar: 'الفجر' }, { k: 'sunrise', fr: 'Chourouk', ar: 'الشروق' },
    { k: 'dhuhr', fr: 'Duhr', ar: 'الظهر' }, { k: 'asr', fr: 'Asr', ar: 'العصر' },
    { k: 'maghrib', fr: 'Maghrib', ar: 'المغرب' }, { k: 'isha', fr: 'Isha', ar: 'العشاء' }
  ];
  var METHODS = {
    '12': { label: '12° (UOIF, France)', fajr: 12, isha: 12 },
    '15': { label: '15° (mosquées de Bruxelles)', fajr: 15, isha: 15 },
    '18': { label: '18° / 17° (Ligue islamique mondiale, Belgique)', fajr: 18, isha: 17 },
    '19': { label: '19° / 90 min (Oumm al-Qura)', fajr: 18.5, ishaMin: 90 },
    'maroc': { label: '19° / 17° (Maroc)', fajr: 19, isha: 17 }
  };
  var dr = Math.PI / 180;
  function s(x) { return Math.sin(x * dr); } function c(x) { return Math.cos(x * dr); } function t(x) { return Math.tan(x * dr); }
  function as(x) { return Math.asin(x) / dr; } function ac(x) { return Math.acos(Math.max(-1, Math.min(1, x))) / dr; }
  function a2(y, x) { return Math.atan2(y, x) / dr; } function fx(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }

  /* y, m (1-12), d : date locale ; lat, lon ; o = { method, asr (1 Shafi'i / 2 Hanafi), adj: {fajr: min, ...} } */
  function times(y, m, d, lat, lon, o) {
    o = o || {};
    var me = METHODS[o.method] || METHODS['12'], fac = o.asr === 2 ? 2 : 1;
    var Y = y, M = m;
    if (M <= 2) { Y -= 1; M += 12; }
    var A = Math.floor(Y / 100), B = 2 - A + Math.floor(A / 4);
    var jd = Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + B - 1524.5 - lon / 360;
    function sun(j) {
      var D = j - 2451545, g = fx(357.529 + 0.98560028 * D, 360), q = fx(280.459 + 0.98564736 * D, 360),
        L = fx(q + 1.915 * s(g) + 0.02 * s(2 * g), 360), e = 23.439 - 0.00000036 * D, RA = fx(a2(c(e) * s(L), c(L)) / 15, 24);
      return { dec: as(s(e) * s(L)), eq: q / 15 - RA };
    }
    function noon(tt) { return fx(12 - sun(jd + tt).eq, 24); }
    function ang(a, tt, ccw) { var dec = sun(jd + tt).dec, T = ac((-s(a) - s(dec) * s(lat)) / (c(dec) * c(lat))) / 15; return noon(tt) + (ccw ? -T : T); }
    function asr(tt) { var dec = sun(jd + tt).dec; return ang(-Math.atan(1 / (fac + t(Math.abs(lat - dec)))) / dr, tt); }
    var sunrise = ang(0.833, 6 / 24, true), sunset = ang(0.833, 18 / 24);
    var fajr = ang(me.fajr, 5 / 24, true), isha = me.ishaMin ? sunset + me.ishaMin / 60 : ang(me.isha, 18 / 24);
    /* Hautes latitudes (nuits courtes en été, quand l'angle n'est jamais atteint) :
       méthode « angle » — Fajr au plus tôt (angle/60) de la nuit avant le lever, Isha au plus tard (angle/60) de la nuit après le coucher */
    var night = 24 - (sunset - sunrise);
    var pf = me.fajr / 60 * night;
    if (isNaN(fajr) || sunrise - fajr > pf) fajr = sunrise - pf;
    if (!me.ishaMin) { var pi = me.isha / 60 * night; if (isNaN(isha) || isha - sunset > pi) isha = sunset + pi; }
    var h = [fajr, sunrise, noon(0.5), asr(13 / 24), sunset, isha];
    var base = Date.UTC(y, m - 1, d), adj = o.adj || {};
    return h.map(function (x, i) {
      var ms = base + Math.round((x - lon / 15) * 60) * 60000;
      return ms + (adj[NAMES[i].k] || 0) * 60000;
    });
  }
  /* ---------- Bandeau de prière (KMS Player / KMS TV sur TV Samsung) ----------
     Calcule les horaires du jour pour la position de la télé (même calcul par défaut que KMS Athan)
     et affiche un petit bandeau dans le coin de l'écran, par-dessus la vidéo,
     sans mettre en pause ni fermer l'appli. */
  var K_LOC = 'kms_priere_loc', K_SEEN = 'kms_priere_seen', K_OFF = 'kms_priere_off';
  var AR = ['الفجر', 'الشروق', 'الظهر', 'العصر', 'المغرب', 'العشاء'];
  var FR = ['Fajr', 'Chourouk', 'Duhr', 'Asr', 'Maghrib', 'Isha'];
  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) { return null; }
    return true;
  }
  function defaultMethod(cc) { return cc === 'MA' ? 'maroc' : cc === 'SA' ? '19' : (cc === 'US' || cc === 'CA') ? '15' : (cc === 'FR' || cc === 'CH') ? '12' : cc === 'BE' ? '15' : '18'; }
  var loc = null;
  try { loc = JSON.parse(ls(K_LOC) || 'null'); } catch (e) { loc = null; }

  function locate() {
    if (loc && Date.now() - (loc.t || 0) < 3 * 86400000) return;
    var urls = ['https://ipwho.is/?fields=success,latitude,longitude,city,country_code', 'https://ipapi.co/json/'];
    (function next(i) {
      if (i >= urls.length) return;
      var x = new XMLHttpRequest();
      try { x.open('GET', urls[i], true); x.timeout = 10000; } catch (e) { return; }
      x.onload = function () {
        try {
          var j = JSON.parse(x.responseText);
          if (j && j.success !== false && isFinite(j.latitude) && isFinite(j.longitude)) {
            loc = { lat: +j.latitude, lon: +j.longitude, city: j.city || '', cc: j.country_code || '', t: Date.now() };
            ls(K_LOC, JSON.stringify(loc));
            return;
          }
        } catch (e) {}
        next(i + 1);
      };
      x.onerror = x.ontimeout = function () { next(i + 1); };
      try { x.send(); } catch (e) { next(i + 1); }
    })(0);
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hm(ms) { var d = new Date(ms); return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function dayTimes(offset) {
    var d = new Date(); d.setDate(d.getDate() + offset); d.setHours(12, 0, 0, 0);
    return times(d.getFullYear(), d.getMonth() + 1, d.getDate(), loc.lat, loc.lon, { method: defaultMethod(loc.cc), asr: 1 });
  }

  var MOSQUE = '<svg viewBox="0 0 64 64" width="46" height="46" aria-hidden="true"><path fill="#5EE0D0" d="M32 6c1.2 3 4 5 4 8a4 4 0 0 1-8 0c0-3 2.8-5 4-8zM14 30c0-9.4 8-15.6 18-15.6S50 20.6 50 30v4H14v-4zM6 22h5v36H6zM53 22h5v36h-5zM8.5 14l2.5 6H6l2.5-6zM55.5 14l2.5 6h-5l2.5-6zM14 36h36v22H38V46a6 6 0 0 0-12 0v12H14z"/></svg>';
  var el = null, hideT = null;
  function show(idx, at, remind) {
    if (!document.body) return;
    if (!el) {
      el = document.createElement('div');
      el.id = 'kms-priere';
      el.setAttribute('role', 'status');
      el.setAttribute('style', 'position:fixed;top:48px;right:56px;z-index:2147483647;display:flex;align-items:center;gap:22px;' +
        'padding:20px 34px 20px 24px;border-radius:26px;background:rgba(15,24,42,.94);border:3px solid #5EE0D0;' +
        'box-shadow:0 18px 50px rgba(0,0,0,.55);color:#EAF2FF;font-family:"Samsung One",Roboto,Arial,sans-serif;' +
        'transform:translateY(-160%);opacity:0;transition:transform .45s ease,opacity .45s ease;pointer-events:none;max-width:760px');
      document.body.appendChild(el);
    }
    var col = remind ? '#F6C76A' : '#5EE0D0';
    el.style.borderColor = col;
    el.innerHTML = '<div style="width:74px;height:74px;border-radius:50%;background:#1A2842;display:flex;align-items:center;justify-content:center;flex:none">' + MOSQUE + '</div>' +
      '<div><div style="font-size:34px;font-weight:700;line-height:1.15">' + (remind ? FR[idx] + ' dans 10 minutes' : 'C\u2019est l\u2019heure de ' + FR[idx]) +
      '<span style="color:' + col + ';margin-left:14px">' + AR[idx] + '</span></div>' +
      '<div style="font-size:24px;color:#B9C7DD;margin-top:6px">' + (remind ? 'Pri\u00e8re \u00e0 ' : 'Pri\u00e8re de ') + hm(at) + (loc && loc.city ? ' \u00b7 ' + loc.city : '') + ' \u00b7 KMS Athan</div></div>';
    if (el.parentNode !== document.body) document.body.appendChild(el);
    clearTimeout(hideT);
    setTimeout(function () { el.style.transform = 'translateY(0)'; el.style.opacity = '1'; }, 30);
    hideT = setTimeout(function () { el.style.transform = 'translateY(-160%)'; el.style.opacity = '0'; }, remind ? 10000 : 20000);
  }

  function check() {
    if (ls(K_OFF) === '1' || !loc) return;
    var now = Date.now(), seen = ls(K_SEEN) || '';
    var list = [];
    [0, 1].forEach(function (o) {
      var t = dayTimes(o);
      [0, 2, 3, 4, 5].forEach(function (i) {
        list.push({ idx: i, at: t[i], ev: t[i], remind: false });
        list.push({ idx: i, at: t[i], ev: t[i] - 600000, remind: true });
      });
    });
    for (var i = 0; i < list.length; i++) {
      var e = list[i], key = (e.remind ? 'r' : 'n') + e.at;
      /* fenêtre de 2 minutes : si la télé était en veille, on n'affiche pas une vieille alerte */
      if (now >= e.ev && now - e.ev < 120000 && seen.indexOf(key) < 0) {
        ls(K_SEEN, (key + ',' + seen).slice(0, 400));
        show(e.idx, e.at, e.remind);
        return;
      }
    }
  }

  window.KMSPriere = { show: function (idx, remind) { show(idx == null ? 2 : idx, Date.now() + (remind ? 600000 : 0), !!remind); }, check: check,
    off: function (v) { ls(K_OFF, v ? '1' : null); }, times: function () { return loc ? dayTimes(0).map(hm) : null; } };
  if (!TIZEN_ONLY || (typeof window.tizen !== 'undefined' && window.tizen.application)) {
    locate();
    setInterval(locate, 6 * 3600000);
    setTimeout(check, 3000);
    setInterval(check, 15000);
  }
})();
