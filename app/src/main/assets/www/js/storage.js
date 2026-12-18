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
  function set(k, v) { C[k] = v; try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} }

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
