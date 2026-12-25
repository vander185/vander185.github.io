/* KMS TV – accès direct à YouTube (recherche et flux vidéo), sans pub et sans service caché */
var YT = (function () {
  'use strict';
  var BASE = 'https://www.youtube.com/youtubei/v1/';
  var WEB = { clientName: 'WEB', clientVersion: '2.20251215.01.00', hl: 'fr', gl: 'BE' };
  /* Appareils annoncés à YouTube pour obtenir les vidéos, dans l'ordre. Le premier est celui de KMS Tube (NewPipe, décembre 2026).
     Aucun n'est sûr pour toujours : chaque réponse est vérifiée avant la lecture, et le lecteur passe au suivant si une vidéo se coupe. */
  var CLIENTS = [
    { id: 101, own: true, c: { clientName: 'VISIONOS', clientVersion: '1.04', clientScreen: 'WATCH', platform: 'MOBILE', deviceMake: 'Apple', deviceModel: 'RealityDevice17,1', osName: 'visionOS', osVersion: '26.6.0.23O770', hl: 'fr', gl: 'BE' } },
    { id: 28, c: { clientName: 'ANDROID_VR', clientVersion: '1.62.27', deviceMake: 'Oculus', deviceModel: 'Quest 3', androidSdkVersion: 32, osName: 'Android', osVersion: '12L', hl: 'fr', gl: 'BE' } },
    { id: 5, c: { clientName: 'IOS', clientVersion: '20.10.4', deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.3.2.22D82', hl: 'fr', gl: 'BE' } },
    { id: 85, c: { clientName: 'TVHTML5_SIMPLY_EMBEDDED_PLAYER', clientVersion: '2.0', hl: 'fr', gl: 'BE' }, embed: true }
  ];
  function pref(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  function rand(n) { var a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', t = ''; while (t.length < n) t += a.charAt(Math.floor(Math.random() * 64)); return t; }

  function at(path) { return path.indexOf('http') ? BASE + path + '?prettyPrint=false' : path; }
  function post(path, body, hdr, done) {
    var x = new XMLHttpRequest();
    try {
      x.open('POST', at(path), true);
      x.timeout = 20000;
      x.setRequestHeader('Content-Type', 'application/json');
      if (hdr) for (var k in hdr) { if (k !== '__plain') { try { x.setRequestHeader(k, hdr[k]); } catch (e) {} } }
      x.onload = function () { var j = null; try { j = JSON.parse(x.responseText); } catch (e) {} done(x.status === 200 ? j : null, x.status, j); };
      x.onerror = function () {
        /* certaines télés refusent l'en-tête JSON : on réessaie en texte simple */
        if (!hdr || !hdr.__plain) { var h2 = {}; for (var k2 in (hdr || {})) h2[k2] = hdr[k2]; h2.__plain = 1; return postPlain(path, body, h2, done); }
        done(null, 0);
      };
      x.ontimeout = function () { done(null, -1); };
      x.send(JSON.stringify(body));
    } catch (e) { done(null, -2); }
  }
  function postPlain(path, body, hdr, done) {
    var x = new XMLHttpRequest();
    try {
      x.open('POST', at(path), true); x.timeout = 20000;
      x.setRequestHeader('Content-Type', 'text/plain;charset=UTF-8');
      x.onload = function () { var j = null; try { j = JSON.parse(x.responseText); } catch (e) {} done(x.status === 200 ? j : null, x.status, j); };
      x.onerror = function () { done(null, 0); }; x.ontimeout = function () { done(null, -1); };
      x.send(JSON.stringify(body));
    } catch (e) { done(null, -2); }
  }
  function txt(o) { if (!o) return ''; if (o.simpleText) return o.simpleText; if (o.runs) return o.runs.map(function (r) { return r.text; }).join(''); return ''; }

  /* Parcourt une réponse et récupère toutes les vidéos (videoRenderer et variantes) */
  function collect(node, out, seen) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { for (var i = 0; i < node.length; i++) collect(node[i], out, seen); return; }
    var v = node.videoRenderer || node.gridVideoRenderer || node.compactVideoRenderer;
    if (v && v.videoId && !seen[v.videoId]) {
      seen[v.videoId] = 1;
      var th = v.thumbnail && v.thumbnail.thumbnails || [];
      var len = txt(v.lengthText);
      var live = !len && JSON.stringify(v.badges || v.thumbnailOverlays || '').indexOf('LIVE') >= 0;
      out.push({ id: v.videoId, title: txt(v.title), channel: txt(v.ownerText || v.longBylineText || v.shortBylineText),
        len: len || (live ? 'EN DIRECT' : ''), views: txt(v.shortViewCountText || v.viewCountText), ago: txt(v.publishedTimeText),
        thumb: 'https://i.ytimg.com/vi/' + v.videoId + '/mqdefault.jpg', live: live });
      return;
    }
    if (node.continuationItemRenderer) { var t = node.continuationItemRenderer.continuationEndpoint; if (t && t.continuationCommand) out.cont = t.continuationCommand.token; }
    for (var k in node) if (k !== 'thumbnail') collect(node[k], out, seen);
  }

  function search(q, cb, cont) {
    var body = { context: { client: WEB } };
    if (cont) body.continuation = cont; else body.query = q;
    post('search', body, null, function (j, st) {
      if (!j) return cb(null, st);
      var out = []; out.cont = null; collect(j, out, {});
      cb(out);
    });
  }

  /* Vidéos proposées à côté d'une vidéo (« Suggestions ») ; format récent de YouTube compris */
  function lockups(node, out, seen) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) { for (var i = 0; i < node.length; i++) lockups(node[i], out, seen); return; }
    var v = node.lockupViewModel;
    if (v) {
      if (v.contentType !== 'LOCKUP_CONTENT_TYPE_VIDEO' || !v.contentId || seen[v.contentId]) return;
      seen[v.contentId] = 1;
      var m = (v.metadata || {}).lockupMetadataViewModel || {}, parts = [], rows = (((m.metadata || {}).contentMetadataViewModel || {}).metadataRows) || [];
      rows.forEach(function (r) { (r.metadataParts || []).forEach(function (p) { if (p.text && p.text.content) parts.push(p.text.content); }); });
      var b = /"text":"(\d+(?::\d\d)+)"/.exec(JSON.stringify(v.contentImage || '')), live = !b && JSON.stringify(v.contentImage || '').indexOf('BADGE_STYLE_LIVE') >= 0;
      out.push({ id: v.contentId, title: (m.title || {}).content || '', channel: parts[0] || '', views: parts[1] || '', ago: parts[2] || '', len: b ? b[1] : live ? 'EN DIRECT' : '',
        thumb: 'https://i.ytimg.com/vi/' + v.contentId + '/mqdefault.jpg', live: live });
      return;
    }
    for (var k in node) lockups(node[k], out, seen);
  }
  function related(it, cb) {
    post('next', { context: { client: WEB }, videoId: it.id }, null, function (j) {
      var out = [], seen = {}; seen[it.id] = 1;
      if (j) { var z = ((j.contents || {}).twoColumnWatchNextResults || {}).secondaryResults || j; collect(z, out, seen); lockups(z, out, seen); }
      if (out.length > 2) return cb(out);
      search(it.channel || it.title, function (l) { cb((l || []).filter(function (x) { return x.id !== it.id; })); });
    });
  }

  /* numéro de visiteur : sans lui, YouTube refuse souvent de donner la vidéo */
  function visitor(C, cb) {
    if (C.vd !== undefined) return cb(C.vd);
    post('visitor_id', { context: { client: C.c } }, null, function (j) { C.vd = (j && j.responseContext && j.responseContext.visitorData) || ''; cb(C.vd); });
  }
  /* demandé à l'avance, pour que la première vidéo s'ouvre plus vite */
  function warm() { var l = pref('kmstv_client'); visitor(CLIENTS.filter(function (C) { return C.c.clientName === l; })[0] || CLIENTS[0], function () {}); }
  /* Depuis l'automne 2026, YouTube coupe les fichiers classiques après 1 Mo pour une partie des appareils : la vidéo s'arrête au
     bout de quelques secondes. La même vidéo en HLS (petits morceaux) n'est pas coupée : elle passe devant, comme dans KMS Tube. */
  function list(sd, cb) {
    var x = new XMLHttpRequest(); if (!sd.hlsManifestUrl) return cb(false, 'pas de hls');
    try {
      x.open('GET', sd.hlsManifestUrl, true); x.timeout = 9000;
      x.onload = function () { cb(x.status === 200 && x.responseText.indexOf('#EXTM3U') >= 0, 'hls ' + x.status); };
      x.onerror = function () { cb(false, 'hls bloqué'); }; x.ontimeout = function () { cb(false, 'hls trop long'); }; x.send();
    } catch (e) { cb(false, 'hls erreur'); }
  }
  function check(s, all, cb) {
    list(s.sd, function (ok, why) {
      s.hls = ok; if (ok && !all) return cb(true, why);
      probe(s.sd, s.live, function (good, w) { s.file = good; cb(ok || good, why + ', fichier ' + w); });
    });
  }
  /* on lit quelques octets plus loin que 1 Mo avant de choisir un fichier classique */
  function probe(sd, live, cb) {
    var f = (sd.adaptiveFormats || []).filter(function (x) { return x.url && /^video\/mp4/.test(x.mimeType) && (x.height || 0) <= 1080; }).sort(function (a, b) { return (b.height || 0) - (a.height || 0); })[0] || (sd.formats || []).filter(function (x) { return x.url; })[0];
    if (live || !f) return cb(true, 'direct');
    var n = +(f.contentLength || 0), p = n && n < 2500000 ? Math.max(0, n - 2048) : 2200000, x = new XMLHttpRequest(), over = false;
    function end(ok, why) { if (over) return; over = true; cb(ok, why); }
    try {
      x.open('GET', f.url, true); x.timeout = 9000; x.responseType = 'arraybuffer'; x.setRequestHeader('Range', 'bytes=' + p + '-' + (p + 1023));
      x.onload = function () { end(x.status === 206 || x.status === 200, 'code ' + x.status); }; x.onerror = function () { end(false, 'bloqué'); }; x.ontimeout = function () { end(false, 'trop long'); };
      x.send();
    } catch (e) { end(false, 'erreur'); }
  }

  /* Flux d'une vidéo : essaie les appareils un par un, en commençant par celui qui a marché la dernière fois.
     not : ceux déjà essayés pour cette vidéo ; all : les essayer tous, pour le rapport technique */
  function streams(id, cb, not, all) {
    var tried = [], spare = null, last = pref('kmstv_client'), L = CLIENTS.filter(function (C) { return !not || not.indexOf(C.c.clientName) < 0; });
    L.sort(function (a, b) { return (b.c.clientName === last) - (a.c.clientName === last) || CLIENTS.indexOf(a) - CLIENTS.indexOf(b); });
    (function next(i) {
      if (i >= L.length) return cb(all ? null : spare, tried.join(' | '));
      var C = L[i], n = C.c.clientName;
      visitor(C, function (vd) {
        var c = {}, k, cpn = rand(16); for (k in C.c) c[k] = C.c[k]; if (vd) c.visitorData = vd;
        var body = { context: { client: c }, videoId: id, cpn: cpn, contentCheckOk: true, racyCheckOk: true };
        if (C.embed) body.context.thirdParty = { embedUrl: 'https://www.youtube.com/' };
        post(C.own ? 'https://youtubei.googleapis.com/youtubei/v1/player?prettyPrint=false&t=' + rand(12) + '&id=' + id : 'player', body,
          C.own ? { 'X-Goog-Api-Format-Version': '2' } : { 'X-YouTube-Client-Name': String(C.id), 'X-YouTube-Client-Version': c.clientVersion }, function (j, st, raw) {
            var ps = (j || raw || {}).playabilityStatus || {}, sd = j && j.streamingData;
            var ok = sd && ((sd.adaptiveFormats || []).some(function (f) { return f.url; }) || (sd.formats || []).some(function (f) { return f.url; }) || sd.hlsManifestUrl);
            if (!ok || ps.status !== 'OK') { tried.push(n + (vd ? '' : ' sans visiteur') + ': ' + st + ' ' + (ps.status || '') + ' ' + (ps.reason || '')); return next(i + 1); }
            (sd.adaptiveFormats || []).concat(sd.formats || []).forEach(function (f) { if (f.url) f.url += '&cpn=' + cpn; });
            var d = j.videoDetails || {}, s = { client: n, sd: sd, title: d.title, dur: +d.lengthSeconds || 0, live: !!d.isLive };
            check(s, all, function (good, why) {
              tried.push(n + ': ' + (good ? 'bon' : 'coupé') + ' (' + why + ')');
              if (good && !all) { pref('kmstv_client', n); return cb(s, tried.join(' | ')); }
              spare = spare || s; next(i + 1);
            });
          });
      });
    })(0);
  }

  return { search: search, streams: streams, related: related, warm: warm };
})();
