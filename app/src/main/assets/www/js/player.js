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
    subSel = -1; showSub('', 0);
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
          onevent: function () {}, ondrmevent: function () {},
          onsubtitlechange: function (d, text) { if (my === token) showSub(text, Number(d) || 3000); }
        });
        applyRect();
        applyAspect();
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
      applyAspect();
    }
  }
  /* ---------- Format d'image ---------- */
  var MODES = { fit: 'PLAYER_DISPLAY_MODE_LETTER_BOX', fill: 'PLAYER_DISPLAY_MODE_FULL_SCREEN', zoom: 'PLAYER_DISPLAY_MODE_CROPPED_FULL' };
  function applyAspect() {
    var m = Store.settings().aspect || 'fit';
    if (AV) {
      try { AV.setDisplayMethod(MODES[m]); }
      catch (e) { try { AV.setDisplayMethod(m === 'zoom' ? MODES.fill : MODES.fit); } catch (e2) {} }
    } else if (video) video.style.objectFit = m === 'fill' ? 'fill' : m === 'zoom' ? 'cover' : 'contain';
  }
  function setAspect(m) { var st = Store.settings(); st.aspect = m; Store.saveSettings(st); if (cur) applyAspect(); }

  /* ---------- Pistes audio et sous-titres ---------- */
  var LANG = { fra: 'Français', fre: 'Français', fr: 'Français', eng: 'Anglais', en: 'Anglais', ara: 'Arabe', ar: 'Arabe', spa: 'Espagnol', es: 'Espagnol',
    deu: 'Allemand', ger: 'Allemand', de: 'Allemand', ita: 'Italien', it: 'Italien', nld: 'Néerlandais', dut: 'Néerlandais', nl: 'Néerlandais',
    por: 'Portugais', pt: 'Portugais', tur: 'Turc', tr: 'Turc', rus: 'Russe', ru: 'Russe', pol: 'Polonais', pl: 'Polonais' };
  function langName(code, i, kind) {
    var c = String(code || '').toLowerCase();
    if (LANG[c]) return LANG[c];
    if (c && c !== 'und' && c !== 'unknown') return c.toUpperCase();
    return (kind === 'AUDIO' ? 'Piste ' : 'Sous-titres ') + (i + 1);
  }
  var subSel = -1;
  function tracks() {
    var out = { audio: [], text: [], curAudio: -1, curText: subSel };
    if (!cur) return out;
    if (AV) {
      try {
        var all = AV.getTotalTrackInfo() || [];
        for (var i = 0; i < all.length; i++) {
          var t = all[i], x = {};
          try { x = JSON.parse(t.extra_info || '{}'); } catch (e) {}
          if (t.type === 'AUDIO') out.audio.push({ index: t.index, label: langName(x.language || x.lang, out.audio.length, 'AUDIO') });
          else if (t.type === 'TEXT' || t.type === 'SUBTITLE') out.text.push({ index: t.index, label: langName(x.track_lang || x.language, out.text.length, 'TEXT') });
        }
        var curInfo = AV.getCurrentStreamInfo() || [];
        for (var j = 0; j < curInfo.length; j++) if (curInfo[j].type === 'AUDIO') out.curAudio = curInfo[j].index;
      } catch (e) {}
    } else if (hls) {
      (hls.audioTracks || []).forEach(function (t, i) { out.audio.push({ index: i, label: langName(t.lang, i, 'AUDIO') }); });
      out.curAudio = hls.audioTrack;
      (hls.subtitleTracks || []).forEach(function (t, i) { out.text.push({ index: i, label: langName(t.lang, i, 'TEXT') }); });
      out.curText = hls.subtitleTrack;
    }
    return out;
  }
  function selectTrack(kind, index) {
    if (!cur) return;
    if (AV) {
      try {
        if (kind === 'TEXT') {
          subSel = index;
          if (index < 0) { AV.setSilentSubtitle(true); showSub('', 0); }
          else { AV.setSelectTrack('TEXT', index); AV.setSilentSubtitle(false); }
        } else AV.setSelectTrack('AUDIO', index);
      } catch (e) {}
    } else if (hls) {
      if (kind === 'TEXT') { hls.subtitleTrack = index; subSel = index; } else hls.audioTrack = index;
    }
  }
  var subT = null;
  function showSub(text, ms) {
    var el = document.getElementById('subs'); if (!el) return;
    clearTimeout(subT);
    if (!text || subSel < 0) { el.innerHTML = ''; el.className = ''; return; }
    el.innerHTML = '<span>' + U.esc(String(text).replace(/<[^>]+>/g, '')).replace(/\n/g, '<br>') + '</span>';
    el.className = 'on';
    subT = setTimeout(function () { el.innerHTML = ''; el.className = ''; }, ms || 3000);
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
    showSub('', 0);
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
    tracks: tracks, selectTrack: selectTrack, setAspect: setAspect,
    setHandlers: function (h) { H = h || {}; },
    isActive: function () { return !!cur; },
    isTV: !!AV
  };
})();
