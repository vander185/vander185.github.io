'use strict';
/* Version Android : l'appli Android fournit window.KMSNative (lecteur ExoPlayer sous l'interface).
   Ce fichier l'habille comme l'API AVPlay de Samsung, pour que tout le reste du code reste identique.
   Sur une TV Samsung (Tizen) ou dans un navigateur, il ne fait rien. */
(function () {
  var N = window.KMSNative;
  if (!N) return;
  document.documentElement.className += ' android';

  var listener = {}, state = 'NONE', pending = null, last = [0, 0, 1920, 1080];

  function toPx(x, y, w, h) {
    var st = document.getElementById('stage');
    var r = st ? st.getBoundingClientRect() : { left: 0, top: 0 };
    var sc = (window.App && App.scale) || 1, d = window.devicePixelRatio || 1;
    return [Math.round((r.left + x * sc) * d), Math.round((r.top + y * sc) * d), Math.round(w * sc * d), Math.round(h * sc * d)];
  }
  function cb(name, a) { var f = listener[name]; if (typeof f === 'function') { try { f(a); } catch (e) {} } }

  var avplay = {
    open: function (url) { state = 'IDLE'; N.open(String(url)); },
    setListener: function (l) { listener = l || {}; },
    setDisplayRect: function (x, y, w, h) {
      last = [x, y, w, h];
      var p = toPx(x, y, w, h);
      N.setRect(p[0], p[1], p[2], p[3]);
    },
    setDisplayMethod: function (m) {
      var r = /CROPPED/.test(m) ? 'zoom' : /FULL_SCREEN/.test(m) ? 'fill' : 'fit';
      if (N.setResize) N.setResize(r);
    },
    getTotalTrackInfo: function () {
      var l = [];
      try { l = JSON.parse(N.getTracks() || '[]'); } catch (e) {}
      return l.map(function (t) {
        return { index: t.index, type: t.type, extra_info: JSON.stringify({ language: t.lang, track_lang: t.lang, label: t.label }) };
      });
    },
    getCurrentStreamInfo: function () {
      var l = [];
      try { l = JSON.parse(N.getTracks() || '[]'); } catch (e) {}
      return l.filter(function (t) { return t.selected; }).map(function (t) { return { index: t.index, type: t.type }; });
    },
    setSelectTrack: function (type, index) { N.selectTrack(type, index); },
    setSilentSubtitle: function (off) { if (off) N.selectTrack('TEXT', -1); },
    prepareAsync: function (ok, err) { pending = { ok: ok, err: err }; state = 'IDLE'; N.prepare(); },
    play: function () { N.play(); state = 'PLAYING'; },
    pause: function () { N.pause(); state = 'PAUSED'; },
    stop: function () { N.stop(); state = 'IDLE'; },
    close: function () { N.close(); state = 'NONE'; },
    getState: function () { return state; },
    getDuration: function () { return Number(N.getDuration()) || 0; },
    getCurrentTime: function () { return Number(N.getPosition()) || 0; },
    seekTo: function (ms, ok) { N.seekTo(Math.max(0, Math.floor(ms))); if (ok) setTimeout(ok, 0); },
    suspend: function () {}, restore: function () {}
  };

  /* Événements envoyés par Android */
  window.KMSNativeEvent = function (type, a) {
    if (type === 'prepared') { state = 'READY'; var p = pending; pending = null; if (p && p.ok) p.ok(); }
    else if (type === 'bufferingStart') cb('onbufferingstart');
    else if (type === 'bufferingEnd') cb('onbufferingcomplete');
    else if (type === 'time') cb('oncurrentplaytime', a);
    else if (type === 'ended') cb('onstreamcompleted');
    else if (type === 'error') {
      var q = pending; pending = null;
      if (q && q.err) q.err({ name: a || 'erreur de lecture' }); else cb('onerror', a || 'erreur de lecture');
    }
  };

  /* Touches de la télécommande envoyées par Android (codes Samsung) */
  window.KMSKey = function (code) {
    var e = document.createEvent('Event');
    e.initEvent('keydown', true, true);
    try { Object.defineProperty(e, 'keyCode', { get: function () { return code; } }); } catch (x) { e.keyCode = code; }
    (document.activeElement || document).dispatchEvent(e);
  };

  window.webapis = { avplay: avplay };
  window.tizen = { application: { getCurrentApplication: function () { return { exit: function () { N.exit(); } }; } } };

  /* La vidéo suit l'interface quand l'écran change de taille */
  window.addEventListener('resize', function () {
    setTimeout(function () { if (state !== 'NONE') avplay.setDisplayRect(last[0], last[1], last[2], last[3]); }, 60);
  });
})();
