/* KMS TV – interface façon appli YouTube pour télé (sans le logo YouTube) */
var App = (function () {
  'use strict';
  var root = document.getElementById('app');
  var CATS = [
    { t: 'Musique', q: 'clip officiel nouveauté' },
    { t: 'Actualités', q: 'actualités journal' },
    { t: 'Dessins animés', q: 'dessin animé complet en français' },
    { t: 'Sport', q: 'résumé match football' },
    { t: 'Jeux vidéo', q: 'jeu vidéo gameplay français' },
    { t: 'Cuisine', q: 'recette facile' },
    { t: 'Documentaires', q: 'documentaire complet français' }
  ];
  var ICON = {
    search: '<path d="M15.5 14h-.79l-.28-.27A6.47 6.47 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z"/>',
    home: '<path d="M4 21V10.08l8-6.96 8 6.96V21h-6v-6h-4v6H4z"/>',
    hist: '<path d="M13 3a9 9 0 0 0-9 9H1l3.89 3.89.07.14L9 12H6c0-3.87 3.13-7 7-7s7 3.13 7 7-3.13 7-7 7c-1.93 0-3.68-.79-4.94-2.06l-1.42 1.42A8.954 8.954 0 0 0 13 21a9 9 0 0 0 0-18zm-1 5v5l4.28 2.54.72-1.21-3.5-2.08V8H12z"/>'
  };
  function svg(n) { return '<svg viewBox="0 0 24 24">' + ICON[n] + '</svg>'; }
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ---------- Rapport (l'assistant voit ce qui marche sur la télé) ---------- */
  var LOG = { v: (window.KMSBoot && KMSBoot.running) || '1.2.0', steps: [] };
  function report(k, v) {
    LOG.steps.push([new Date().toISOString().slice(11, 19), k, String(v || '').slice(0, 600)]);
    if (LOG.steps.length > 40) LOG.steps.shift();
    try {
      var x = new XMLHttpRequest();
      x.open('POST', 'https://vmhznuivhwwfphmypsic.supabase.co/functions/v1/kms-sauvegarde', true);
      x.setRequestHeader('Content-Type', 'application/json');
      x.send(JSON.stringify({ id: '5f2c1e8a9b7d4c3e6a1f0b2d8e9c7a6b5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f0a', kind: 'kmstv2-diag',
        data: btoa(unescape(encodeURIComponent(JSON.stringify(LOG)))) }));
    } catch (e) {}
  }
  var toastT = null;
  function toast(m) { var t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 3500); }

  /* ---------- Vignettes ---------- */
  function card(it) {
    var prog = (ls('kmstv_pos') || {})[it.id];
    var meta = [it.channel, it.views, it.ago].filter(Boolean).map(esc).join(' · ');
    return '<div class="card"><div class="th" style="background-image:url(' + it.thumb + ')">' +
      (it.len ? '<span class="du' + (it.live ? ' live' : '') + '">' + esc(it.len) + '</span>' : '') +
      (prog ? '<span class="pr"><i style="width:' + prog + '%"></i></span>' : '') +
      '</div><div class="t">' + esc(it.title) + '</div><div class="c">' + meta + '</div></div>';
  }
  function history() { return ls('kmstv_hist') || []; }
  function play(it) {
    var h = history().filter(function (x) { return x.id !== it.id; });
    h.unshift({ id: it.id, title: it.title, channel: it.channel, len: it.len, thumb: it.thumb, live: it.live, views: it.views, ago: it.ago });
    ls('kmstv_hist', h.slice(0, 40));
    report('ouverture', it.id + ' ' + it.title);
    Player.open(it, function () { render(); }, report);
  }

  /* ---------- Menu de gauche ---------- */
  var NAV = [['search', 'Rechercher'], ['home', 'Accueil'], ['hist', 'Historique']];
  var view = 'home', zone = 'content', navI = 1;
  function rail() {
    return '<div class="rail' + (zone === 'rail' ? ' open' : '') + '"><div class="logo"><img src="logo.png" alt=""><b>KMS TV</b></div>' +
      NAV.map(function (n, i) {
        return '<div class="it' + (n[0] === view ? ' on' : '') + (zone === 'rail' && navI === i ? ' f' : '') + '">' + svg(n[0]) + '<span>' + n[1] + '</span></div>';
      }).join('') + (zone === 'rail' ? '<div class="infos">Ahmed El Farissi<br>www.kmsgen.com<br>contact@kmsgen.com</div>' : '') + '</div>';
  }
  function go(v) { view = v; zone = 'content'; if (v === 'home') homeInit(); else if (v === 'search') searchInit(); else histInit(); }

  /* ---------- Accueil : filtres + rangées ---------- */
  var chips = ['Tous'].concat(CATS.map(function (c) { return c.t; })), chipOn = 0, chipF = 0;
  var hz = 'shelves', shelves = [], fr = 0, fc = [], grid = null, gf = 0;
  function homeInit() {
    hz = 'shelves'; fr = 0;
    if (chipOn === 0) {
      var recent = (ls('kmstv_q') || []).slice(0, 2).map(function (q) { return { t: 'Pour vous : ' + q, q: q }; });
      shelves = [{ t: 'Reprendre', items: history().slice(0, 15) }].concat(recent, CATS).map(function (r) { return { t: r.t, q: r.q, items: r.items || null }; });
      fc = shelves.map(function () { return 0; });
      shelves.forEach(function (r) {
        if (!r.q) return;
        YT.search(r.q, function (list, st) { r.items = list || []; if (!list) r.err = st; if (view === 'home') render(); });
      });
      grid = null;
    } else {
      var c = CATS[chipOn - 1]; grid = { items: null, cont: null, q: c.q }; gf = 0;
      YT.search(c.q, function (list, st) { grid.items = list || []; grid.cont = list && list.cont; if (!list) grid.err = st; if (view === 'home') render(); });
    }
    render();
  }
  function visShelves() { return shelves.filter(function (r) { return r.items === null || r.items.length || r.err; }); }
  function homeHtml() {
    var h = '<div class="chips">' + chips.map(function (c, i) {
      return '<div class="chip' + (i === chipOn ? ' on' : '') + (zone === 'content' && hz === 'chips' && chipF === i ? ' f' : '') + '">' + esc(c) + '</div>';
    }).join('') + '</div>';
    if (grid) return h + '<div class="shelves"><div class="grid" id="gridEl">' + gridItems(grid, hz === 'grid' && zone === 'content' ? gf : -1) + '</div></div>';
    var vs = visShelves();
    if (fr >= vs.length) fr = Math.max(0, vs.length - 1);
    return h + '<div class="shelves"><div class="shelves-in" id="sin">' + vs.map(function (r, i) {
      var ri = shelves.indexOf(r), focused = zone === 'content' && hz === 'shelves' && i === fr;
      var inner = r.items === null ? '<div class="empty">Chargement…</div>' : r.err ? '<div class="empty">Pas de connexion (code ' + r.err + ')</div>' :
        '<div class="strip" style="transform:translateX(' + (-Math.max(0, fc[ri] - 1) * 480) + 'px)">' +
        r.items.map(function (it, j) { return card(it).replace('class="card"', 'class="card' + (focused && j === fc[ri] ? ' f' : '') + '"'); }).join('') + '</div>';
      return '<div class="shelf"><h2>' + esc(r.t) + '</h2>' + inner + '</div>';
    }).join('') + '</div></div>';
  }
  function gridItems(g, f) {
    if (g.items === null) return '<div class="msg">Chargement…</div>';
    if (g.err) return '<div class="msg">Pas de connexion (code ' + g.err + ')</div>';
    if (!g.items.length) return '<div class="msg">Aucune vidéo</div>';
    return g.items.map(function (it, j) { return card(it).replace('class="card"', 'class="card' + (j === f ? ' f' : '') + '"'); }).join('');
  }
  var COLS = 3;
  function afterRender() {
    var sin = document.getElementById('sin');
    if (sin && hz === 'shelves') { var row = sin.children[fr]; if (row) sin.style.transform = 'translateY(' + (-Math.max(0, row.offsetTop - 6)) + 'px)'; }
    var g = document.getElementById('gridEl'), cur = view === 'home' ? grid : view === 'hist' ? hgrid : null, f = view === 'home' ? gf : hf;
    if (g && cur) {
      g.style.transform = 'translateY(' + (-Math.max(0, Math.floor(f / COLS) - 1) * 380) + 'px)';
      if (cur.cont && cur.items && f >= cur.items.length - COLS * 2) moreGrid(cur);
    }
  }
  function moreGrid(g) {
    if (g.busy || !g.cont) return; g.busy = true;
    YT.search(null, function (list) { g.busy = false; if (!list) return; g.cont = list.cont; g.items = g.items.concat(list); render(); }, g.cont);
  }
  function gridKey(g, f, k, setF, upOut) {
    var n = g.items ? g.items.length : 0;
    if (k === 'up') { if (f - COLS < 0) return upOut(); setF(f - COLS); }
    else if (k === 'down') setF(Math.min(n - 1, f + COLS));
    else if (k === 'left') { if (f % COLS === 0) { zone = 'rail'; navI = NAV.map(function (x) { return x[0]; }).indexOf(view); } else setF(f - 1); }
    else if (k === 'right') setF(Math.min(n - 1, f + 1));
    else if (k === 'ok' && n) return play(g.items[f]);
    render();
  }
  function keyHome(k) {
    if (hz === 'chips') {
      if (k === 'left') { if (chipF === 0) { zone = 'rail'; navI = 1; } else chipF--; }
      else if (k === 'right') chipF = Math.min(chips.length - 1, chipF + 1);
      else if (k === 'ok') { chipOn = chipF; homeInit(); hz = 'chips'; }
      else if (k === 'down') hz = grid ? 'grid' : 'shelves';
      return render();
    }
    if (grid) return gridKey(grid, gf, k, function (v) { gf = v; }, function () { hz = 'chips'; chipF = chipOn; render(); });
    var vs = visShelves(), r = vs[fr]; if (!r) { if (k === 'up') { hz = 'chips'; chipF = chipOn; } return render(); }
    var ri = shelves.indexOf(r), n = r.items ? r.items.length : 0;
    if (k === 'up') { if (fr === 0) { hz = 'chips'; chipF = chipOn; } else fr--; }
    else if (k === 'down') fr = Math.min(vs.length - 1, fr + 1);
    else if (k === 'left') { if (fc[ri] === 0) { zone = 'rail'; navI = 1; } else fc[ri]--; }
    else if (k === 'right') fc[ri] = Math.min(Math.max(0, n - 1), fc[ri] + 1);
    else if (k === 'ok' && n) return play(r.items[fc[ri]]);
    render();
  }

  /* ---------- Recherche : clavier à l'écran + suggestions + résultats ---------- */
  var KEYS = 'abcdefghijklmnopqrstuvwxyz0123456789'.split('').concat(['ESPACE', '⌫', 'EFFACER']);
  var KC = 6, sq = '', sugg = [], sz = 'kbd', kf = 0, sf = 0, res = null, rf = 0, sugT = null, resT = null;
  function searchInit() { sz = 'kbd'; render(); }
  function searchHtml() {
    var kb = '<div class="kbd">' + KEYS.map(function (k, i) {
      var wide = i >= 36;
      return '<div class="key' + (wide ? ' w' : '') + (zone === 'content' && sz === 'kbd' && kf === i ? ' f' : '') + '">' + esc(k) + '</div>';
    }).join('') + '</div>';
    var list = (sq ? sugg : (ls('kmstv_q') || [])).slice(0, 7);
    var sg = '<div class="sugg"><div class="sq">' + (sq ? esc(sq) : '<span class="ph">Rechercher</span>') + '<i class="caret"></i></div>' +
      list.map(function (s, i) { return '<div class="sg' + (zone === 'content' && sz === 'sugg' && sf === i ? ' f' : '') + '">' + svg(sq ? 'search' : 'hist') + '<span>' + esc(s) + '</span></div>'; }).join('') + '</div>';
    var rs = '<div class="sres">' + (res ? '<div class="strip" id="rstrip" style="transform:translateX(' + (-Math.max(0, rf - 1) * 480) + 'px)">' +
      (res.items === null ? '<div class="empty">Recherche…</div>' : res.items.length ? res.items.map(function (it, j) {
        return card(it).replace('class="card"', 'class="card' + (zone === 'content' && sz === 'res' && j === rf ? ' f' : '') + '"');
      }).join('') : '<div class="empty">Aucun résultat</div>') + '</div>' : '') + '</div>';
    return '<div class="search-v">' + kb + sg + '</div>' + rs;
  }
  function typed() {
    clearTimeout(sugT); clearTimeout(resT);
    if (!sq) { sugg = []; return; }
    sugT = setTimeout(suggest, 250);
    resT = setTimeout(function () { runSearch(sq); }, 900);
  }
  function suggest() {
    var q = sq, x = new XMLHttpRequest();
    try {
      x.open('GET', 'https://suggestqueries-clients6.youtube.com/complete/search?client=youtube&ds=yt&hl=fr&gl=be&q=' + encodeURIComponent(q), true);
      x.onload = function () {
        if (q !== sq) return;
        var m = /\((\[.*\])\)\s*$/.exec(x.responseText), a = [];
        try { a = JSON.parse(m ? m[1] : x.responseText)[1].map(function (e) { return e[0]; }); } catch (e) {}
        sugg = a; if (view === 'search') render();
      };
      x.send();
    } catch (e) {}
  }
  function runSearch(q) {
    q = String(q || '').trim(); if (!q) return;
    var h = (ls('kmstv_q') || []).filter(function (x) { return x !== q; }); h.unshift(q); ls('kmstv_q', h.slice(0, 7));
    res = { items: null, q: q }; rf = 0; render();
    YT.search(q, function (list, st) {
      if (!res || res.q !== q) return;
      if (!list) { res.items = []; report('recherche erreur', st); toast('Pas de connexion à YouTube (code ' + st + ')'); }
      else { res.items = list; res.cont = list.cont; report('recherche', q + ' : ' + list.length); }
      if (view === 'search') render();
    });
  }
  function keySearch(k) {
    if (sz === 'kbd') {
      var r = Math.floor(kf / KC), c = kf % KC;
      if (k === 'left') { if (kf > 36) kf--; else if (kf === 36 || c === 0) { zone = 'rail'; navI = 0; } else kf--; }
      else if (k === 'right') { if (kf >= 36) { if (kf < 38) kf++; else sz = 'sugg', sf = 0; } else if (c === KC - 1) { sz = 'sugg'; sf = 0; } else kf++; }
      else if (k === 'up') { if (kf >= 36) kf = 30 + (kf - 36) * 2; else if (r > 0) kf -= KC; }
      else if (k === 'down') { if (kf >= 36) { if (res && res.items && res.items.length) sz = 'res'; } else if (r < 5) kf += KC; else kf = 36 + Math.min(2, Math.floor(c / 2)); }
      else if (k === 'ok') {
        var key = KEYS[kf];
        if (key === 'ESPACE') sq += ' '; else if (key === '⌫') sq = sq.slice(0, -1); else if (key === 'EFFACER') { sq = ''; res = null; } else sq += key;
        typed();
      }
      return render();
    }
    if (sz === 'sugg') {
      var list = (sq ? sugg : (ls('kmstv_q') || [])).slice(0, 7);
      if (k === 'left') sz = 'kbd';
      else if (k === 'up') sf = Math.max(0, sf - 1);
      else if (k === 'down') { if (sf < list.length - 1) sf++; else if (res && res.items && res.items.length) sz = 'res'; }
      else if (k === 'ok' && list[sf]) { sq = list[sf]; clearTimeout(resT); runSearch(sq); suggest(); }
      return render();
    }
    if (sz === 'res') {
      var n = res && res.items ? res.items.length : 0;
      if (k === 'up') sz = 'kbd';
      else if (k === 'left') { if (rf === 0) { zone = 'rail'; navI = 0; } else rf--; }
      else if (k === 'right') { rf = Math.min(n - 1, rf + 1); if (res.cont && rf >= n - 4 && !res.busy) { res.busy = true; YT.search(null, function (l) { res.busy = false; if (l) { res.items = res.items.concat(l); res.cont = l.cont; render(); } }, res.cont); } }
      else if (k === 'ok' && n) return play(res.items[rf]);
      return render();
    }
  }

  /* ---------- Historique ---------- */
  var hgrid = null, hf = 0;
  function histInit() { hgrid = { items: history() }; hf = 0; render(); }
  function histHtml() {
    return '<div class="chips"><div class="chip on">Historique</div></div><div class="shelves"><div class="grid" id="gridEl">' +
      (hgrid.items.length ? gridItems(hgrid, zone === 'content' ? hf : -1) : '<div class="msg">Les vidéos que tu regardes apparaîtront ici.</div>') + '</div></div>';
  }

  /* ---------- Affichage ---------- */
  function render() {
    var body = view === 'home' ? homeHtml() : view === 'search' ? searchHtml() : histHtml();
    root.innerHTML = rail() + '<div class="main">' + body + '</div>';
    afterRender();
  }

  /* ---------- Télécommande ---------- */
  var KM = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'ok', 10009: 'back', 8: 'back', 27: 'back',
    10252: 'playpause', 415: 'play', 19: 'pause', 412: 'rew', 417: 'ff', 413: 'back' };
  try { ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaRewind', 'MediaFastForward', 'MediaStop'].forEach(function (n) { tizen.tvinputdevice.registerKey(n); }); } catch (e) {}
  document.addEventListener('keydown', function (e) {
    var k = KM[e.keyCode]; if (!k) return;
    e.preventDefault();
    if (Player.isOpen()) { Player.key(k); return; }
    if (zone === 'rail') {
      if (k === 'up') navI = Math.max(0, navI - 1);
      else if (k === 'down') navI = Math.min(NAV.length - 1, navI + 1);
      else if (k === 'right' || k === 'back') zone = 'content';
      else if (k === 'ok') return go(NAV[navI][0]);
      return render();
    }
    if (k === 'back') {
      if (view !== 'home') return go('home');
      if (grid || hz !== 'shelves' || fr > 0) { chipOn = 0; chipF = 0; return homeInit(); }
      try { tizen.application.getCurrentApplication().exit(); } catch (e2) {}
      return;
    }
    if (view === 'home') keyHome(k);
    else if (view === 'search') keySearch(k);
    else if (hgrid) gridKey(hgrid, hf, k, function (v) { hf = v; }, function () {});
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && Player.isOpen()) Player.close(); });

  report('démarrage', navigator.userAgent);
  go('home');
  /* ---------- Test automatique, une fois par version : accueil, lien vidéo, début du fichier ---------- */
  function selfTest() {
    if (ls('kmstv_test') === LOG.v) return;
    var rows = shelves.filter(function (r) { return r.q; });
    report('accueil', rows.map(function (r) { return r.t + '=' + (r.items === null ? 'attente' : r.err !== undefined ? 'err' + r.err : r.items.length); }).join(', '));
    var it = null; rows.forEach(function (r) { (r.items || []).forEach(function (x) { if (!it && !x.live) it = x; }); });
    if (!it) return;
    ls('kmstv_test', LOG.v);
    YT.streams(it.id, function (s, why) {
      if (!s) return report('test flux', it.id + ' refusé : ' + why);
      var f = (s.sd.adaptiveFormats || []).concat(s.sd.formats || []).filter(function (x) { return x.url; });
      report('test flux', it.id + ' ' + s.client + ' formats=' + f.length + ' hls=' + !!s.sd.hlsManifestUrl);
      if (!f.length) return;
      var x = new XMLHttpRequest();
      try {
        x.open('GET', f[0].url, true); x.timeout = 15000; x.responseType = 'arraybuffer'; x.setRequestHeader('Range', 'bytes=0-2047');
        x.onload = function () { report('test vidéo', 'code ' + x.status + ', ' + (x.response ? x.response.byteLength : 0) + ' octets'); };
        x.onerror = function () { report('test vidéo', 'bloqué'); }; x.ontimeout = function () { report('test vidéo', 'trop long'); };
        x.send();
      } catch (e) { report('test vidéo', 'erreur ' + e.message); }
    });
  }
  setTimeout(selfTest, 12000);
  if (window.KMSBoot) KMSBoot.ready();
  return { toast: toast };
})();
