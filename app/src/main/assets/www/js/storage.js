'use strict';
/* Stockage local : playlists, favoris, progression, historique, réglages */
var Store = (function () {
  var P = 'kmsp_';
  /* Cache en mémoire : on ne relit pas (JSON.parse) le stockage à chaque ligne affichée */
  var C = {};
  function get(k, d) {
    if (Object.prototype.hasOwnProperty.call(C, k)) return C[k] == null ? d : C[k];
    var v = null;
    try { var raw = localStorage.getItem(P + k); v = raw == null ? null : JSON.parse(raw); } catch (e) { v = null; }
    C[k] = v;
    return v == null ? d : v;
  }
  function set(k, v) { C[k] = v; try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} if (window.Cloud) Cloud.changed(); }

  var dbp = null;
  function idb() {
    if (dbp) return dbp;
    dbp = new Promise(function (res) {
      try {
        if (!window.indexedDB) return res(null);
        var r = indexedDB.open('kmsp_cache', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('c'); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { res(null); };
        r.onblocked = function () { res(null); };
        setTimeout(function () { res(null); }, 3000);
      } catch (e) { res(null); }
    });
    return dbp;
  }

  var S = {
    get: get, set: set,
    playlists: function () { return get('playlists', []); },
    savePlaylists: function (l) { set('playlists', l); },

    settings: function () {
      var s = get('settings', {});
      var tv = !!(window.webapis && window.webapis.avplay);
      var adult = s.adult || (s.hideAdult === false ? 'show' : 'hide');
      return {
        liveFormat: s.liveFormat || (tv ? 'ts' : 'm3u8'),
        adult: adult,                       /* hide | pin | show */
        hideAdult: adult === 'hide',
        pinHash: s.pinHash || '',
        aspect: s.aspect || 'fit',          /* fit | fill | zoom */
        clock24: s.clock24 !== false
      };
    },
    saveSettings: function (s) { set('settings', s); },

    favs: function (pid, sec) { return get('fav_' + pid + '_' + sec, []); },
    isFav: function (pid, sec, id) { return S.favs(pid, sec).indexOf(String(id)) >= 0; },
    toggleFav: function (pid, sec, id) {
      var l = S.favs(pid, sec), i = l.indexOf(String(id));
      if (i >= 0) l.splice(i, 1); else l.unshift(String(id));
      set('fav_' + pid + '_' + sec, l);
      return i < 0;
    },

    progress: function (pid, key) { var p = get('prog_' + pid, {}); return p[key] || null; },
    saveProgress: function (pid, key, pos, dur) {
      var p = get('prog_' + pid, {});
      p[key] = { p: Math.floor(pos), d: Math.floor(dur), t: Date.now() };
      var keys = Object.keys(p);
      if (keys.length > 400) {
        keys.sort(function (a, b) { return p[a].t - p[b].t; });
        for (var i = 0; i < keys.length - 400; i++) delete p[keys[i]];
      }
      set('prog_' + pid, p);
    },

    recents: function (pid) { return get('rec_' + pid, []); },
    pushRecent: function (pid, id) {
      var l = S.recents(pid).filter(function (x) { return x !== String(id); });
      l.unshift(String(id));
      set('rec_' + pid, l.slice(0, 20));
    },

    /* ---------- Cache des listes (IndexedDB) ---------- */
    cacheGet: function (key) {
      return idb().then(function (db) {
        if (!db) return null;
        return new Promise(function (res) {
          try {
            var r = db.transaction('c', 'readonly').objectStore('c').get(key);
            r.onsuccess = function () { res(r.result || null); };
            r.onerror = function () { res(null); };
          } catch (e) { res(null); }
        });
      });
    },
    cacheSet: function (key, v) {
      idb().then(function (db) {
        if (!db) return;
        try { db.transaction('c', 'readwrite').objectStore('c').put({ t: Date.now(), v: v }, key); } catch (e) {}
      });
    },
    cacheClear: function (pid) {
      return idb().then(function (db) {
        if (!db) return;
        return new Promise(function (res) {
          try {
            var st = db.transaction('c', 'readwrite').objectStore('c'), r = st.openCursor();
            r.onsuccess = function () {
              var c = r.result;
              if (!c) return res();
              if (!pid || String(c.key).indexOf(pid + ':') === 0) c.delete();
              c.continue();
            };
            r.onerror = function () { res(); };
          } catch (e) { res(); }
        });
      });
    },

    history: function (pid) { return get('hist_' + pid, []); },
    pushHistory: function (pid, e) {
      var h = S.history(pid).filter(function (x) { return !(x.kind === e.kind && String(x.id) === String(e.id)); });
      var c = {}; for (var k in e) c[k] = e[k];
      c.t = Date.now();
      h.unshift(c);
      set('hist_' + pid, h.slice(0, 40));
    },
    clearHistory: function (pid) { set('hist_' + pid, []); set('prog_' + pid, {}); }
  };
  return S;
})();

/* ---------- Sauvegarde en ligne automatique (playlists, réglages, favoris) ----------
   Après une mise à jour ou une réinstallation qui aurait vidé la mémoire de l'appli,
   tout est remis automatiquement. Les données sont chiffrées sur l'appareil avec une clé
   tirée de l'identifiant de l'appareil : le serveur ne peut pas les lire. */
var Cloud = (function () {
  var API = 'https://vmhznuivhwwfphmypsic.supabase.co/functions/v1/kms-sauvegarde';
  var SKIP = /^kmsp_(code|apk_ask|cloud)/, BULKY = /^kmsp_(prog|hist|rec)_/;
  var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function utf8(s) { return unescape(encodeURIComponent(s)); }
  /* SHA-256 d'une chaîne d'octets → tableau de 32 octets */
  /* onEnd : version découpée (8 ms de travail à la fois), pour ne jamais bloquer la télécommande */
  function slices(step, onEnd) { (function go() { var t = Date.now(); while (Date.now() - t < 8) if (!step()) return onEnd(); setTimeout(go, 12); })(); }
  function sha256(m, onEnd) {
    var h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var l = m.length, w = [], i, j;
    m += '\x80'; while (m.length % 64 !== 56) m += '\x00';
    var bits = l * 8;
    m += String.fromCharCode(0, 0, 0, 0, (bits >>> 24) & 255, (bits >>> 16) & 255, (bits >>> 8) & 255, bits & 255);
    i = 0;
    function block() {
      if (i >= m.length) return false;
      for (j = 0; j < 16; j++) w[j] = (m.charCodeAt(i + j * 4) << 24) | (m.charCodeAt(i + j * 4 + 1) << 16) | (m.charCodeAt(i + j * 4 + 2) << 8) | m.charCodeAt(i + j * 4 + 3);
      for (j = 16; j < 64; j++) {
        var a0 = w[j - 15], a1 = w[j - 2];
        var s0 = ((a0 >>> 7) | (a0 << 25)) ^ ((a0 >>> 18) | (a0 << 14)) ^ (a0 >>> 3);
        var s1 = ((a1 >>> 17) | (a1 << 15)) ^ ((a1 >>> 19) | (a1 << 13)) ^ (a1 >>> 10);
        w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
      }
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], k = h[7];
      for (j = 0; j < 64; j++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var t1 = (k + S1 + ((e & f) ^ (~e & g)) + K[j] + w[j]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var t2 = (S0 + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        k = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
      h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + k) | 0;
      i += 64; return true;
    }
    function end() { var out = []; for (var z = 0; z < 8; z++) out.push((h[z] >>> 24) & 255, (h[z] >>> 16) & 255, (h[z] >>> 8) & 255, h[z] & 255); return out; }
    if (onEnd) return slices(block, function () { onEnd(end()); });
    while (block()) {}
    return end();
  }
  function hex(b) { var s = ''; for (var i = 0; i < b.length; i++) s += (b[i] < 16 ? '0' : '') + b[i].toString(16); return s; }
  /* Chiffrement : flot de clé SHA-256 en mode compteur, appliqué par XOR */
  function crypt(bin, key) {
    var out = [], blk = null;
    for (var i = 0; i < bin.length; i++) {
      if (i % 32 === 0) blk = sha256(key + ':' + (i / 32));
      out.push(String.fromCharCode(bin.charCodeAt(i) ^ blk[i % 32]));
      if (out.length > 4096) { out = [out.join('')]; }
    }
    return out.join('');
  }
  function cryptSlow(bin, key, onEnd) {
    var out = [], n = 0;
    slices(function () {
      if (n * 32 >= bin.length) return false;
      var blk = sha256(key + ':' + n), s = '';
      for (var j = n * 32; j < Math.min(bin.length, n * 32 + 32); j++) s += String.fromCharCode(bin.charCodeAt(j) ^ blk[j % 32]);
      out.push(s); n++; return true;
    }, function () { onEnd(out.join('')); });
  }
  /* Identifiants stables de l'appareil (ils ne changent pas avec une mise à jour) */
  function ids() {
    var o = [];
    try { if (window.KMSNative && KMSNative.deviceId) { var a = KMSNative.deviceId(); if (a) o.push(['android', String(a)]); } } catch (e) {}
    try { if (window.webapis && webapis.productinfo && webapis.productinfo.getDuid) { var d = webapis.productinfo.getDuid(); if (d) o.push(['duid', String(d)]); } } catch (e) {}
    try { if (window.tizen && tizen.systeminfo && tizen.systeminfo.getCapability) { var t = tizen.systeminfo.getCapability('http://tizen.org/system/tizenid'); if (t) o.push(['tizenid', String(t)]); } } catch (e) {}
    return o;
  }
  function dump() {
    var d = {}, n = 0, k, i;
    try {
      for (i = 0; i < localStorage.length; i++) {
        k = localStorage.key(i);
        if (k && k.indexOf('kmsp_') === 0 && !SKIP.test(k)) { d[k] = localStorage.getItem(k); n += d[k].length; }
      }
    } catch (e) {}
    if (n > 200000) for (k in d) if (BULKY.test(k)) delete d[k];
    return JSON.stringify(d);
  }
  function hasPlaylists() { try { var p = JSON.parse(localStorage.getItem('kmsp_playlists') || '[]'); return !!(p && p.length); } catch (e) { return false; } }
  function xhr(method, url, body, done) {
    try {
      var x = new XMLHttpRequest(); x.open(method, url, true); x.timeout = 20000;
      if (body) x.setRequestHeader('Content-Type', 'application/json');
      x.onload = function () { done(x.status, x.responseText); };
      x.onerror = x.ontimeout = function () { done(0, null); };
      x.send(body || null);
    } catch (e) { done(0, null); }
  }
  var timer = null, last = null;
  try { last = localStorage.getItem('kmsp_cloud_last'); } catch (e) {}
  var busy = false, lastKey = 0;
  document.addEventListener('keydown', function () { lastKey = Date.now(); }, true);
  function upload() {
    timer = null;
    if (!hasPlaylists()) return;            /* jamais écraser une sauvegarde par une appli vide */
    if (busy || Date.now() - lastKey < 4000) return changed();
    var list = ids(); if (!list.length) return;
    busy = true;
    var txt = utf8(dump());
    sha256(txt, function (d) {
      var sig = hex(d), bin = 'KMS1' + txt, ok = false;
      if (sig === last) { busy = false; return; }
      (function next(i) {
        if (i >= list.length) { busy = false; if (ok) { last = sig; try { localStorage.setItem('kmsp_cloud_last', sig); } catch (e) {} } return; }
        var it = list[i], id = hex(sha256(utf8('kmsp-id:' + it[1]))), key = hex(sha256(utf8('kmsp-key:' + it[1])));
        cryptSlow(bin, key, function (out) {
          xhr('POST', API, JSON.stringify({ id: id, kind: it[0], data: btoa(out) }), function (st) { if (st === 200) ok = true; next(i + 1); });
        });
      })(0);
    });
  }
  function changed() { if (timer) clearTimeout(timer); timer = setTimeout(upload, 5000); }
  /* Mémoire vide (après une mise à jour ou une réinstallation) : on remet la sauvegarde */
  function restore(done) {
    var list = ids();
    (function next(i) {
      if (i >= list.length) { done(false); return; }
      var id = hex(sha256(utf8('kmsp-id:' + list[i][1]))), key = hex(sha256(utf8('kmsp-key:' + list[i][1])));
      xhr('GET', API + '?id=' + id, null, function (st, body) {
        try {
          if (st !== 200) throw 0;
          var bin = crypt(atob(JSON.parse(body).data), key);
          if (bin.slice(0, 4) !== 'KMS1') throw 0;
          var d = JSON.parse(decodeURIComponent(escape(bin.slice(4)))), n = 0;
          for (var k in d) if (k.indexOf('kmsp_') === 0 && !SKIP.test(k) && localStorage.getItem(k) == null) { localStorage.setItem(k, d[k]); n++; }
          done(n > 0);
        } catch (e) { next(i + 1); }
      });
    })(0);
  }
  function init() {
    if (hasPlaylists()) { setTimeout(upload, 8000); return; }
    var again = false; try { again = sessionStorage.getItem('kmsp_restored') === '1'; } catch (e) {}
    if (again) return;
    restore(function (ok) {
      if (!ok) return;
      try { sessionStorage.setItem('kmsp_restored', '1'); } catch (e) {}
      location.reload();
    });
  }
  setTimeout(init, 300);
  return { changed: changed, upload: upload, restore: restore, ids: ids, sha256: sha256, hex: hex };
})();
