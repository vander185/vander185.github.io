'use strict';
/* Différences entre TV Samsung (Tizen), Android (appli native autour de la page) et navigateur */
var Platform = (function () {
  var N = window.KMSAdhanNative || null;
  var tizenOk = typeof window.tizen !== 'undefined' && !!window.tizen.application;
  var P = { kind: tizenOk ? 'tizen' : N ? 'android' : 'web' };

  P.isTV = function () {
    if (P.kind === 'tizen') return true;
    if (N && N.isTV) { try { return !!N.isTV(); } catch (e) {} }
    return window.innerWidth > window.innerHeight && window.innerWidth >= 900;
  };

  /* ---------- Localisation : appareil (GPS / réseau) puis adresse IP ---------- */
  function ipLocate(done) {
    var urls = ['https://ipwho.is/?fields=success,latitude,longitude,city,country_code', 'https://ipapi.co/json/'];
    (function next(i) {
      if (i >= urls.length) return done(null);
      var x = new XMLHttpRequest();
      x.open('GET', urls[i], true); x.timeout = 10000;
      x.onload = function () {
        try {
          var j = JSON.parse(x.responseText);
          if (j && j.success !== false && isFinite(j.latitude) && isFinite(j.longitude))
            return done({ lat: +j.latitude, lon: +j.longitude, city: j.city || '', cc: j.country_code || '', src: 'ip' });
        } catch (e) {}
        next(i + 1);
      };
      x.onerror = x.ontimeout = function () { next(i + 1); };
      x.send();
    })(0);
  }
  P.locate = function (done, precise) {
    var finished = false;
    function end(r) { if (!finished) { finished = true; done(r); } }
    if (N && N.getLocation) {
      window.KMSAdhanLocated = function (j) {
        window.KMSAdhanLocated = null;
        try { j = typeof j === 'string' ? JSON.parse(j) : j; } catch (e) { j = null; }
        if (j && isFinite(j.lat)) { j.src = 'gps'; end(j); } else ipLocate(end);
      };
      try { if (precise && N.askPrecise) N.askPrecise(); else N.getLocation(); return; } catch (e) { window.KMSAdhanLocated = null; }
    }
    if (P.kind === 'web' && navigator.geolocation) {
      var t = setTimeout(function () { ipLocate(end); }, 12000);
      navigator.geolocation.getCurrentPosition(function (p) {
        clearTimeout(t);
        var r = { lat: p.coords.latitude, lon: p.coords.longitude, city: '', src: 'gps' };
        ipLocate(function (ip) { if (ip && Math.abs(ip.lat - r.lat) < 0.6 && Math.abs(ip.lon - r.lon) < 0.6) { r.city = ip.city; r.cc = ip.cc; } end(r); });
      }, function () { clearTimeout(t); ipLocate(end); }, { timeout: 10000, maximumAge: 300000 });
      return;
    }
    ipLocate(end);
  };

  P.canPrecise = function () { return !!(N && N.askPrecise); };
  P.askPrecise = function () { try { N.askPrecise(); return true; } catch (e) { return false; } };
  P.openAppSettings = function () { try { N.openAppSettings(); return true; } catch (e) { return false; } };

  /* ---------- Rappels ---------- */
  P.schedule = function (events, settings, loc) {
    if (N && N.saveSettings) { try { N.saveSettings(JSON.stringify({ settings: settings, loc: loc })); } catch (e) {} return; }
    if (P.kind !== 'tizen' || !tizen.alarm) return;
    try {
      var appId = tizen.application.getCurrentApplication().appInfo.id;
      tizen.alarm.removeAll();
      /* Par défaut sur la TV Samsung : KMS Athan ne s'ouvre plus tout seul en plein écran
         (ça coupait l'appli regardée). Le bandeau s'affiche dans KMS Player et KMS TV. */
      if (!settings || !settings.tvOpen) return;
      events.forEach(function (ev) {
        var ac = new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/default', null, null, null,
          [new tizen.ApplicationControlData('kmsadhan', [JSON.stringify(ev)])]);
        tizen.alarm.add(new tizen.AlarmAbsolute(new Date(ev.at)), appId, ac);
      });
    } catch (e) { console.log('alarm', e); }
  };

  /* Ouvert par une alarme ? -> {kind:'now'|'remind', idx, at} */
  P.launchAlert = function () {
    if (P.kind === 'tizen') {
      try {
        var req = tizen.application.getCurrentApplication().getRequestedAppControl();
        var d = req && req.appControl && req.appControl.data || [];
        for (var i = 0; i < d.length; i++) if (d[i].key === 'kmsadhan' && d[i].value && d[i].value[0]) return JSON.parse(d[i].value[0]);
      } catch (e) {}
      return null;
    }
    var m = /[?&]alert=(now|remind)/.exec(location.search), n = /[?&]idx=(\d)/.exec(location.search);
    return m ? { kind: m[1], idx: n ? +n[1] : 4, at: Date.now() + (m[1] === 'remind' ? 600000 : 0), demo: true } : null;
  };
  /* Renvoie la TV au programme regardé avant l'alerte */
  P.backToPrevious = function () {
    if (P.kind === 'tizen') { try { tizen.application.getCurrentApplication().hide(); return; } catch (e) {} }
  };
  P.exit = function () {
    if (P.kind === 'tizen') { try { tizen.application.getCurrentApplication().exit(); } catch (e) {} }
    else if (N && N.exit) N.exit();
  };
  /* Requête HTTP vers l'API Mawaqit : par l'appli Android (pas de blocage CORS) ou XHR (TV Samsung) */
  var hid = 0, hcb = {};
  P.hasHttp = !!(N && N.http);
  window.KMSHttp = function (id, status, body) { var f = hcb[id]; delete hcb[id]; if (f) f(status, body); };
  P.http = function (method, url, headers, done) {
    if (N && N.http) { var id = 'h' + (++hid); hcb[id] = done; try { N.http(method, url, JSON.stringify(headers || {}), id); return; } catch (e) { delete hcb[id]; } }
    if (P.kind === 'android') { done(0, null); return; }
    var x = new XMLHttpRequest();
    try {
      x.open(method, url, true); x.timeout = 20000;
      for (var k in (headers || {})) x.setRequestHeader(k, headers[k]);
      x.onload = function () { done(x.status, x.responseText); };
      x.onerror = x.ontimeout = function () { done(0, null); };
      x.send();
    } catch (e) { done(0, null); }
  };

  /* Android : vraie notification / bannière de test */
  P.testAlert = function (ev) {
    if (N && N.testAlert) { try { N.testAlert(ev.kind, ev.idx); return true; } catch (e) {} }
    return false;
  };
  P.overlayState = function () {
    if (!(N && N.canOverlay) || !P.isTV()) return null;
    try { return !!N.canOverlay(); } catch (e) { return null; }
  };
  P.openOverlaySettings = function () { if (N && N.openOverlaySettings) N.openOverlaySettings(); };
  P.registerKeys = function () {
    if (P.kind !== 'tizen') return;
    try { ['ColorF0Red', 'ColorF1Green', 'ColorF2Yellow', 'ColorF3Blue'].forEach(function (k) { tizen.tvinputdevice.registerKey(k); }); } catch (e) {}
  };
  return P;
})();
