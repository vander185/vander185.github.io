/* KMS TV – lecteur : flux YouTube directs (DASH via Shaka, sinon HLS, sinon fichier simple) */
var Player = (function () {
  'use strict';
  var box = document.getElementById('player'), video = document.getElementById('video');
  var bar = document.getElementById('pbar'), spin = document.getElementById('pspin');
  var sk = null, cur = null, hideT = null, onClose = null, tickT = null;

  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmt(s) { s = Math.max(0, Math.floor(s || 0)); var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (x < 10 ? '0' : '') + x; }

  /* Fabrique un manifeste DASH à partir des formats séparés image / son (mp4) */
  function mpd(sd, dur) {
    var af = (sd.adaptiveFormats || []).filter(function (f) { return f.url && f.indexRange && f.initRange && /mp4/.test(f.mimeType); });
    var vids = af.filter(function (f) { return /^video\/mp4/.test(f.mimeType) && /avc1/.test(f.mimeType) && (f.height || 0) <= 1080; });
    var auds = af.filter(function (f) { return /^audio\/mp4/.test(f.mimeType); });
    var def = auds.filter(function (f) { return !f.audioTrack || f.audioTrack.audioIsDefault; });
    if (def.length) auds = def;
    if (!vids.length || !auds.length) return null;
    dur = dur || (+(af[0].approxDurationMs || 0) / 1000);
    function rep(f, isV) {
      var codecs = (/codecs="([^"]+)"/.exec(f.mimeType) || [])[1] || '';
      return '<Representation id="' + f.itag + '" bandwidth="' + (f.bitrate || 100000) + '" codecs="' + codecs + '"' +
        (isV ? ' width="' + f.width + '" height="' + f.height + '"' + (f.fps ? ' frameRate="' + f.fps + '"' : '') : ' audioSamplingRate="' + (f.audioSampleRate || 44100) + '"') + '>' +
        '<BaseURL>' + esc(f.url) + '</BaseURL><SegmentBase indexRange="' + f.indexRange.start + '-' + f.indexRange.end + '">' +
        '<Initialization range="' + f.initRange.start + '-' + f.initRange.end + '"/></SegmentBase></Representation>';
    }
    return '<?xml version="1.0" encoding="UTF-8"?><MPD xmlns="urn:mpeg:dash:schema:mpd:2011" type="static" minBufferTime="PT2S" ' +
      'profiles="urn:mpeg:dash:profile:isoff-on-demand:2011" mediaPresentationDuration="PT' + dur.toFixed(3) + 'S"><Period>' +
      '<AdaptationSet mimeType="video/mp4" subsegmentAlignment="true">' + vids.map(function (f) { return rep(f, true); }).join('') + '</AdaptationSet>' +
      '<AdaptationSet mimeType="audio/mp4" subsegmentAlignment="true">' + auds.map(function (f) { return rep(f, false); }).join('') + '</AdaptationSet>' +
      '</Period></MPD>';
  }

  function showBar() {
    bar.classList.remove('off'); clearTimeout(hideT);
    hideT = setTimeout(function () { if (!video.paused) bar.classList.add('off'); }, 4000);
  }
  function tick() {
    var d = video.duration && isFinite(video.duration) ? video.duration : (cur && cur.dur) || 0;
    document.getElementById('pcur').textContent = fmt(video.currentTime);
    document.getElementById('pdur').textContent = cur && cur.live ? 'DIRECT' : fmt(d);
    var pc = d ? Math.min(100, video.currentTime / d * 100) : 0;
    document.getElementById('pfill').style.width = pc + '%';
    document.getElementById('pdot').style.left = pc + '%';
    document.getElementById('pico').innerHTML = video.paused ? '<path d="M8 5v14l11-7z"/>' : '<path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/>';
  }
  function stopAll() {
    clearInterval(tickT);
    try { video.pause(); } catch (e) {}
    if (sk) { try { sk.destroy(); } catch (e) {} sk = null; }
    video.removeAttribute('src'); try { video.load(); } catch (e) {}
  }

  /* Essais successifs : DASH (HD) -> HLS -> fichier simple 360p */
  function start(s, report) {
    var tries = [];
    var m = s.sd && !s.live ? mpd(s.sd, s.dur) : null;
    if (m && window.shaka && shaka.Player.isBrowserSupported()) tries.push(['dash', m]);
    if (s.sd.hlsManifestUrl) tries.push(['hls', s.sd.hlsManifestUrl]);
    (s.sd.formats || []).filter(function (f) { return f.url; }).sort(function (a, b) { return (b.height || 0) - (a.height || 0); })
      .forEach(function (f) { tries.push(['mp4', f.url]); });
    var log = [];
    (function next(i) {
      if (i >= tries.length) { report('échec lecture', log.join(' | ')); return fail('Cette vidéo ne peut pas être lue pour le moment.'); }
      var t = tries[i];
      stopAll();
      function bad(why) { log.push(t[0] + ': ' + why); next(i + 1); }
      if (t[0] === 'dash') {
        sk = new shaka.Player();
        sk.attach(video).then(function () {
          sk.configure({ streaming: { bufferingGoal: 30, rebufferingGoal: 3 }, abr: { enabled: true, restrictions: { maxHeight: 1080 } } });
          sk.addEventListener('error', function (e) { if (cur && cur.mode === 'dash') { cur.mode = null; bad('err ' + (e.detail && e.detail.code)); } });
          cur.mode = 'dash';
          return sk.load('data:application/dash+xml;base64,' + btoa(unescape(encodeURIComponent(t[1]))));
        }).then(function () { return video.play(); }).then(function () { ok(t[0]); }, function (e) { if (cur && cur.mode === 'dash') { cur.mode = null; bad(e && (e.code || e.message || e.name)); } });
      } else {
        cur.mode = t[0];
        var done = false;
        video.onerror = function () { if (done) return; done = true; bad('code ' + (video.error && video.error.code)); };
        video.src = t[1];
        var p = video.play();
        if (p && p.then) p.then(function () { if (!done) { done = true; ok(t[0]); } }, function (e) { if (!done) { done = true; bad(e && e.name); } });
      }
    })(0);
    function ok(mode) {
      try { var T = JSON.parse(localStorage.getItem('kmstv_t') || '{}'); if (!cur.live && T[cur.id] > 20) { video.currentTime = T[cur.id]; App.toast('Reprise là où tu t\u2019étais arrêté'); } } catch (e) {}
      spin.classList.remove('on'); video.onerror = null; report('lecture OK', mode + ' via ' + s.client); tickT = setInterval(tick, 500); showBar(); }
  }
  function fail(msg) { spin.classList.remove('on'); App.toast(msg); close(); }

  function open(item, closed, report) {
    onClose = closed;
    cur = { id: item.id, dur: 0, live: !!item.live, mode: null };
    document.getElementById('ptitle').textContent = item.title || '';
    document.getElementById('pchan').textContent = item.channel || '';
    box.classList.remove('hidden'); spin.classList.add('on'); showBar(); tick();
    YT.streams(item.id, function (s, why) {
      if (!cur || cur.id !== item.id) return;
      if (!s) { report('pas de flux', why); return fail('Vidéo indisponible (' + (why || 'réseau') + ')'); }
      cur.dur = s.dur; cur.live = s.live;
      start(s, report);
    });
  }
  function savePos() {
    try {
      if (!cur || cur.live) return;
      var d = video.duration && isFinite(video.duration) ? video.duration : cur.dur, t = video.currentTime || 0;
      var P = JSON.parse(localStorage.getItem('kmstv_pos') || '{}'), T = JSON.parse(localStorage.getItem('kmstv_t') || '{}');
      if (d && t > 20 && t < d - 30) { P[cur.id] = Math.round(t / d * 100); T[cur.id] = Math.floor(t); } else { delete P[cur.id]; delete T[cur.id]; }
      var ks = Object.keys(T); if (ks.length > 80) ks.slice(0, ks.length - 80).forEach(function (k) { delete T[k]; delete P[k]; });
      localStorage.setItem('kmstv_pos', JSON.stringify(P)); localStorage.setItem('kmstv_t', JSON.stringify(T));
    } catch (e) {}
  }
  function close() {
    savePos(); stopAll(); cur = null; box.classList.add('hidden'); spin.classList.remove('on');
    if (onClose) { var f = onClose; onClose = null; f(); }
  }
  function seek(d) { if (!cur || cur.live) return; var t = Math.max(0, (video.currentTime || 0) + d); video.currentTime = t; tick(); showBar(); }

  video.addEventListener('waiting', function () { if (cur) spin.classList.add('on'); });
  video.addEventListener('playing', function () { spin.classList.remove('on'); });
  video.addEventListener('ended', function () { close(); });

  function key(k) {
    if (box.classList.contains('hidden')) return false;
    if (k === 'back') { close(); return true; }
    if (k === 'ok' || k === 'playpause') { if (video.paused) video.play(); else video.pause(); tick(); showBar(); return true; }
    if (k === 'play') { video.play(); showBar(); return true; }
    if (k === 'pause') { video.pause(); showBar(); return true; }
    if (k === 'left' || k === 'rew') { seek(-10); return true; }
    if (k === 'right' || k === 'ff') { seek(10); return true; }
    if (k === 'up') { seek(-60); return true; }
    if (k === 'down') { seek(60); return true; }
    showBar(); return true;
  }
  return { open: open, close: close, key: key, isOpen: function () { return !box.classList.contains('hidden'); } };
})();
