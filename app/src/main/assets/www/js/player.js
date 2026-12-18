'use strict';
/* Lecteur vidéo : AVPlay (Samsung Tizen) sur TV, <video> + hls.js sur PC pour les tests.
   Événements : time(sec), buffering(bool), end(), error(msg) */
var Player = (function () {
  var AV = (window.webapis && window.webapis.avplay) ? window.webapis.avplay : null;
  var layer = null, video = null, hls = null, H = {}, token = 0, cur = null;
  var rect = { x: 0, y: 0, w: 0, h: 0 };

  function emit(n, a) { if (H[n]) { try { H[n](a); } catch (e) { if (window.console) console.error(e); } } }

  function init() {
    layer = document.getElementById('videoLayer');
    video = document.getElementById('html5video');
    if (AV) {
      video.parentNode.removeChild(video); video = null;
      var o = document.createElement('object');
      o.setAttribute('type', 'application/avplayer');
      o.id = 'avplayer';
      layer.appendChild(o);
      document.body.className += ' tv';
    } else {
      document.body.className += ' browser';
      video.addEventListener('timeupdate', function () { if (cur) emit('time', video.currentTime); });
      video.addEventListener('waiting', function () { if (cur) emit('buffering', true); });
      video.addEventListener('playing', function () { if (cur) emit('buffering', false); });
      video.addEventListener('canplay', function () { if (cur) emit('buffering', false); });
      video.addEventListener('ended', function () { if (cur) emit('end'); });
      video.addEventListener('error', function () { if (cur && video.getAttribute('src')) emit('error', 'format non pris en charge'); });
    }
  }

  function applyRect() {
    layer.style.left = rect.x + 'px'; layer.style.top = rect.y + 'px';
    layer.style.width = rect.w + 'px'; layer.style.height = rect.h + 'px';
    if (AV && cur) { try { AV.setDisplayRect(Math.round(rect.x), Math.round(rect.y), Math.round(rect.w), Math.round(rect.h)); } catch (e) {} }
  }
  function setRect(x, y, w, h) { rect = { x: x, y: y, w: w, h: h }; applyRect(); }
  /* Place la vidéo exactement sous un élément (coordonnées 1920×1080) */
  function fitEl(el) {
    var st = document.getElementById('stage').getBoundingClientRect(), r = el.getBoundingClientRect(), sc = (window.App && App.scale) || 1;
    setRect((r.left - st.left) / sc, (r.top - st.top) / sc, r.width / sc, r.height / sc);
  }

  function play(url, o) {
    o = o || {};
    stop();
    var my = ++token;
    cur = { url: url, live: !!o.live };
    layer.className = 'on';
    emit('buffering', true);
    if (AV) {
      try {
        AV.open(url);
        AV.setListener({
          onbufferingstart: function () { if (my === token) emit('buffering', true); },
          onbufferingprogress: function () {},
          onbufferingcomplete: function () { if (my === token) emit('buffering', false); },
          onstreamcompleted: function () { if (my === token) emit('end'); },
          oncurrentplaytime: function (ms) { if (my === token) emit('time', ms / 1000); },
          onerror: function (e) { if (my === token) emit('error', String(e)); },
          onevent: function () {}, onsubtitlechange: function () {}, ondrmevent: function () {}
        });
        applyRect();
        try { AV.setDisplayMethod('PLAYER_DISPLAY_MODE_LETTER_BOX'); } catch (e) {}
        AV.prepareAsync(function () {
          if (my !== token) return;
          try {
            AV.play();
            if (o.startAt > 5) AV.seekTo(Math.floor(o.startAt * 1000), function () {}, function () {});
          } catch (e) { emit('error', e.message || String(e)); }
          emit('buffering', false);
        }, function (e) { if (my === token) emit('error', (e && (e.name || e.message)) || String(e)); });
      } catch (e) { emit('error', e.message || String(e)); }
    } else {
      var isHls = /\.m3u8(\?|$)/i.test(url);
      if (isHls && window.Hls && Hls.isSupported() && !video.canPlayType('application/vnd.apple.mpegurl')) {
        hls = new Hls({ startPosition: o.startAt > 5 ? o.startAt : -1 });
        hls.loadSource(url);
        hls.attachMedia(video);
        hls.on(Hls.Events.MANIFEST_PARSED, function () { if (my === token) safePlay(); });
        hls.on(Hls.Events.ERROR, function (ev, d) { if (my === token && d && d.fatal) emit('error', d.details || 'erreur HLS'); });
      } else {
        video.src = url;
        if (o.startAt > 5) {
          var f = function () { video.removeEventListener('loadedmetadata', f); if (my === token) video.currentTime = o.startAt; };
          video.addEventListener('loadedmetadata', f);
        }
        safePlay();
      }
    }
  }
  function safePlay() { var pr = video.play(); if (pr && pr.catch) pr.catch(function () {}); }

  function stop() {
    token++;
    if (!cur) return;
    cur = null;
    if (AV) {
      try { AV.stop(); } catch (e) {}
      try { AV.close(); } catch (e) {}
    } else {
      if (hls) { try { hls.destroy(); } catch (e) {} hls = null; }
      try { video.pause(); video.removeAttribute('src'); video.load(); } catch (e) {}
    }
    layer.className = '';
  }

  function isPaused() {
    if (!cur) return true;
    if (AV) { try { return AV.getState() === 'PAUSED'; } catch (e) { return false; } }
    return video.paused;
  }
  function togglePause() {
    if (!cur) return true;
    if (AV) {
      try { if (AV.getState() === 'PLAYING') AV.pause(); else AV.play(); } catch (e) {}
    } else if (video.paused) safePlay(); else video.pause();
    return isPaused();
  }
  function duration() {
    if (!cur) return 0;
    if (AV) { try { return (AV.getDuration() || 0) / 1000; } catch (e) { return 0; } }
    var d = video.duration; return isFinite(d) ? d : 0;
  }
  function currentTime() {
    if (!cur) return 0;
    if (AV) { try { return AV.getCurrentTime() / 1000; } catch (e) { return 0; } }
    return video.currentTime || 0;
  }
  function seekTo(sec) {
    if (!cur) return;
    sec = Math.max(0, sec);
    if (AV) { try { AV.seekTo(Math.floor(sec * 1000), function () {}, function () {}); } catch (e) {} }
    else { try { video.currentTime = sec; } catch (e) {} }
  }
  function suspend() {
    if (!cur) return;
    if (AV) { try { AV.suspend(); } catch (e) {} } else video.pause();
  }
  function restore() {
    if (!cur) return;
    if (AV) { try { AV.restore(); } catch (e) {} } else safePlay();
  }

  return {
    init: init, play: play, stop: stop, setRect: setRect, fitEl: fitEl,
    togglePause: togglePause, isPaused: isPaused, duration: duration, currentTime: currentTime,
    seekTo: seekTo, suspend: suspend, restore: restore,
    setHandlers: function (h) { H = h || {}; },
    isActive: function () { return !!cur; },
    isTV: !!AV
  };
})();
