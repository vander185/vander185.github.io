'use strict';
/* Ajout d'une playlist depuis le téléphone (QR code).
   La TV crée un canal privé (nom aléatoire) sur le relais KMS (Firebase Realtime Database)
   et une clé de chiffrement.
   Le QR code ouvre la page web KMS sur le téléphone ; la clé reste dans le # de l'adresse
   (jamais envoyée au serveur). Le téléphone chiffre la playlist (AES-GCM) et l'envoie
   dans le canal ; la TV la récupère, la déchiffre puis efface le canal. */
var Remote = (function () {
  var RELAY = 'https://kms-player-default-rtdb.europe-west1.firebasedatabase.app/qr/';
  var PAGE = 'https://vander185.github.io/kms/ajout/';

  function rnd(n) {
    var a = new Uint8Array(n);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return a;
  }
  function b64u(bytes) {
    var s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64u(str) {
    str = str.replace(/-/g, '+').replace(/_/g, '/');
    while (str.length % 4) str += '=';
    var s = atob(str), a = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a;
  }
  function hasSubtle() {
    try { return !!(window.crypto && crypto.subtle && crypto.subtle.importKey); } catch (e) { return false; }
  }
  function topicName() {
    var abc = 'abcdefghijklmnopqrstuvwxyz0123456789', b = rnd(22), t = 'kmsp';
    for (var i = 0; i < b.length; i++) t += abc.charAt(b[i] % abc.length);
    return t;
  }

  /* Crée une session : canal + clé + adresse pour le QR */
  function session(img) {
    var s = { topic: topicName(), key: null, img: img || null };
    if (hasSubtle()) s.key = rnd(32);
    s.url = PAGE + '?v=' + s.topic.slice(4, 10) + '#t=' + s.topic + (s.key ? '&k=' + b64u(s.key) : '') + (img ? '&m=img&s=' + img : '');
    return s;
  }

  function decrypt(s, msg) {
    if (msg.charAt(0) === '{') return Promise.resolve(JSON.parse(msg)); /* envoi non chiffré (TV sans WebCrypto) */
    if (!s.key || msg.indexOf('.') < 0) return Promise.reject(new Error('format'));
    var parts = msg.split('.');
    return crypto.subtle.importKey('raw', s.key, { name: 'AES-GCM' }, false, ['decrypt']).then(function (k) {
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64u(parts[0]) }, k, unb64u(parts[1]));
    }).then(function (buf) {
      return JSON.parse(new TextDecoder().decode(buf));
    });
  }

  /* Vérifie et met en forme la playlist reçue */
  function toPlaylist(d) {
    if (!d || typeof d !== 'object') return null;
    var p = { id: 'p' + Date.now(), name: String(d.name || '').slice(0, 60).trim() };
    if (d.type === 'm3u') {
      var url = String(d.url || '').trim();
      if (!/^https?:\/\//i.test(url)) return null;
      p.type = 'm3u'; p.url = url;
      p.name = p.name || U.host(url) || 'Ma playlist';
    } else {
      var server = String(d.server || '').trim(), user = String(d.user || '').trim(), pass = String(d.pass || '').trim();
      if (!server || !user || !pass) return null;
      p.type = 'xtream'; p.server = Api.normServer(server); p.user = user; p.pass = pass;
      p.name = p.name || U.host(p.server) || 'Ma playlist';
    }
    return p;
  }

  /* Une photo arrive en plusieurs morceaux : topic + 'c' + n° */
  function fetchChunks(s, n) {
    if (!n || n > 900) return Promise.reject(new Error('morceaux'));
    var parts = new Array(n), next = 0;
    function worker() {
      if (next >= n) return Promise.resolve();
      var i = next++, u = RELAY + s.topic + 'c' + i + '.json';
      return fetch(u, { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (v) {
        if (!v || typeof v.d !== 'string') throw new Error('morceau manquant');
        parts[i] = v.d;
        fetch(u, { method: 'DELETE' }).catch(function () {});
      }).then(worker);
    }
    var w = []; for (var k = 0; k < 6; k++) w.push(worker());
    return Promise.all(w).then(function () { return parts.join(''); });
  }
  function toImage(d) {
    var u = d && d.img;
    return typeof u === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(u) ? u : null;
  }

  /* Interroge le relais ; appelle cb(playlist) au premier envoi valide */
  function poll(s, cb, onErr) {
    var stopped = false, timer = null, url = RELAY + s.topic + '.json';
    function tick() {
      if (stopped) return;
      fetch(url, { cache: 'no-store' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .then(function (v) {
          if (!v || typeof v.d !== 'string') return null;
          fetch(url, { method: 'DELETE' }).catch(function () {});
          if (s.img && v.d.indexOf('IMG:') === 0) return fetchChunks(s, Number(v.d.slice(4)) || 0).then(function (c) { return decrypt(s, c); }).then(toImage).catch(function () { return null; });
          return decrypt(s, v.d).then(s.img ? toImage : toPlaylist).catch(function () { return null; });
        })
        .then(function (pl) {
          if (stopped) return;
          if (pl) { stopped = true; cb(pl); return; }
          timer = setTimeout(tick, 2500);
        })
        .catch(function (e) {
          if (stopped) return;
          if (onErr) onErr(e);
          timer = setTimeout(tick, 5000);
        });
    }
    tick();
    return function stop() { stopped = true; clearTimeout(timer); };
  }

  function qrSvg(text) {
    var qr = qrcode(0, 'M');
    qr.addData(text);
    qr.make();
    return qr.createSvgTag({ cellSize: 10, margin: 30, scalable: true });
  }

  return { session: session, poll: poll, qrSvg: qrSvg, page: PAGE };
})();
