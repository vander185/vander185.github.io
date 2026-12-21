/* KMS TV – nouvelle appli : accueil par rubriques, recherche, lecture sans pub */
var App = (function () {
  'use strict';
  var root = document.getElementById('app');
  var ROWS = [
    { t: 'Musique', q: 'clip officiel nouveauté' },
    { t: 'Actualités', q: 'actualités journal' },
    { t: 'Dessins animés', q: 'dessin animé complet en français' },
    { t: 'Sport', q: 'résumé match football' },
    { t: 'Cuisine', q: 'recette facile' },
    { t: 'Documentaires', q: 'documentaire complet français' }
  ];
  function ls(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  /* ---------- Rapport (pour que l'assistant voie ce qui marche sur la télé) ---------- */
  var LOG = { v: '1.0.0', steps: [] };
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

  function card(it) {
    return '<div class="card"><div class="th" style="background-image:url(' + it.thumb + ')">' + (it.len ? '<span class="du">' + esc(it.len) + '</span>' : '') +
      '</div><div class="tx"><div class="t">' + esc(it.title) + '</div><div class="c">' + esc(it.channel) + (it.views ? ' · ' + esc(it.views) : '') + '</div></div></div>';
  }
  function history() { return ls('kmstv_hist') || []; }
  function addHistory(it) {
    var h = history().filter(function (x) { return x.id !== it.id; });
    h.unshift({ id: it.id, title: it.title, channel: it.channel, len: it.len, thumb: it.thumb, live: it.live });
    ls('kmstv_hist', h.slice(0, 30));
  }
  function play(it) {
    addHistory(it);
    report('ouverture', it.id + ' ' + it.title);
    Player.open(it, function () { if (view === 'home') { rows[0] = { t: 'Déjà vu', items: history() }; drawHome(); } }, report);
  }

  /* ---------- Accueil ---------- */
  var view = 'home', rows = [], fr = 0, fc = [], loaded = 0;
  function home() {
    view = 'home';
    var recent = (ls('kmstv_q') || []).slice(0, 2).map(function (q) { return { t: 'Recherche : ' + q, q: q }; });
    rows = [{ t: 'Déjà vu', items: history() }].concat(recent, ROWS).map(function (r) { return { t: r.t, q: r.q, items: r.items || null }; });
    fc = rows.map(function () { return 0; });
    fr = -1;
    drawHome();
    rows.forEach(function (r, i) {
      if (!r.q) return;
      YT.search(r.q, function (list, st) {
        r.items = list || []; if (!list) r.err = st;
        if (++loaded === 1 && list) report('accueil chargé', r.t + ' : ' + list.length + ' vidéos');
        if (!list && i === 1) report('accueil erreur', 'code ' + st);
        if (view === 'home') drawHome();
      });
    });
  }
  function visibleRows() { return rows.filter(function (r) { return r.items === null || r.items.length || r.err; }); }
  function drawHome() {
    var vr = visibleRows();
    if (fr >= vr.length) fr = vr.length - 1;
    root.innerHTML = '<div class="top"><img src="logo.png" alt=""><h1>KMS TV</h1><span class="sp"></span>' +
      '<span class="btn' + (fr === -1 ? ' f' : '') + '">🔍 Rechercher</span></div>' +
      '<div class="rows"><div class="rows-in" id="rin">' + vr.map(function (r, i) {
        var ri = rows.indexOf(r);
        var inner = r.items === null ? '<div class="empty">Chargement…</div>' : r.err ? '<div class="empty">Pas de connexion à YouTube (code ' + r.err + ')</div>' :
          '<div class="strip" style="transform:translateX(' + (-Math.max(0, fc[ri] - 1) * 428) + 'px)">' + r.items.map(card).join('') + '</div>';
        return '<div class="row"><h2>' + esc(r.t) + '</h2>' + inner + '</div>';
      }).join('') + '</div></div>';
    var rin = document.getElementById('rin');
    if (fr >= 0) {
      var row = rin.children[fr], ri = rows.indexOf(vr[fr]), cards = row.querySelectorAll('.card');
      if (cards[fc[ri]]) cards[fc[ri]].classList.add('f');
      rin.style.transform = 'translateY(' + (-Math.max(0, row.offsetTop - 10)) + 'px)';
    }
  }
  function keyHome(k) {
    var vr = visibleRows();
    if (k === 'back') { try { tizen.application.getCurrentApplication().exit(); } catch (e) {} return; }
    if (fr === -1) {
      if (k === 'ok') return searchView();
      if (k === 'down' && vr.length) fr = 0;
      return drawHome();
    }
    var r = vr[fr], ri = rows.indexOf(r), n = r.items ? r.items.length : 0;
    if (k === 'up') fr = fr - 1;
    else if (k === 'down') fr = Math.min(vr.length - 1, fr + 1);
    else if (k === 'left') fc[ri] = Math.max(0, fc[ri] - 1);
    else if (k === 'right') fc[ri] = Math.min(Math.max(0, n - 1), fc[ri] + 1);
    else if (k === 'ok' && n) return play(r.items[fc[ri]]);
    drawHome();
  }

  /* ---------- Recherche ---------- */
  var sq = '', sres = [], sf = -1, scont = null, sbusy = false;
  var COLS = 4;
  function searchView() {
    view = 'search'; sf = -1;
    root.innerHTML = '<div class="top"><img src="logo.png" alt=""><h1>Rechercher</h1></div>' +
      '<div class="search"><input id="q" type="text" placeholder="Que veux-tu regarder ?" value="' + esc(sq) + '"></div>' +
      '<div class="res"><div class="grid" id="grid">' + (sres.length ? sres.map(card).join('') : '<div class="msg">Appuie sur OK pour écrire, puis valide.</div>') + '</div></div>';
    var q = document.getElementById('q');
    q.addEventListener('keydown', function (e) {
      if (e.keyCode === 13 || e.keyCode === 65376) { e.preventDefault(); doSearch(q.value); q.blur(); }
      else if (e.keyCode === 65385) { q.blur(); }
    });
    drawSearch();
  }
  function doSearch(v) {
    v = String(v || '').trim(); if (!v) return;
    sq = v; sres = []; scont = null; sf = -1;
    var h = (ls('kmstv_q') || []).filter(function (x) { return x !== v; }); h.unshift(v); ls('kmstv_q', h.slice(0, 5));
    document.getElementById('grid').innerHTML = '<div class="msg">Recherche…</div>';
    YT.search(v, function (list, st) {
      if (!list) { document.getElementById('grid').innerHTML = '<div class="msg">Pas de connexion à YouTube (code ' + st + ')</div>'; report('recherche erreur', st); return; }
      sres = list; scont = list.cont; report('recherche', v + ' : ' + list.length);
      document.getElementById('grid').innerHTML = list.length ? list.map(card).join('') : '<div class="msg">Aucun résultat</div>';
      if (list.length) sf = 0;
      drawSearch();
    });
  }
  function more() {
    if (!scont || sbusy) return; sbusy = true;
    YT.search(null, function (list) {
      sbusy = false; if (!list) return;
      scont = list.cont; sres = sres.concat(list);
      document.getElementById('grid').insertAdjacentHTML('beforeend', list.map(card).join(''));
      drawSearch();
    }, scont);
  }
  function drawSearch() {
    var q = document.getElementById('q'), cards = document.querySelectorAll('#grid .card'), g = document.getElementById('grid');
    q.classList.toggle('f', sf === -1);
    Array.prototype.forEach.call(cards, function (c, i) { c.classList.toggle('f', i === sf); });
    var rowN = sf < 0 ? 0 : Math.floor(sf / COLS);
    g.style.transform = 'translateY(' + (-Math.max(0, rowN - 1) * 345) + 'px)';
    if (sf >= sres.length - COLS * 2) more();
  }
  function keySearch(k) {
    var q = document.getElementById('q');
    if (k === 'back') { if (document.activeElement === q) { q.blur(); return; } return home(); }
    if (sf === -1) {
      if (k === 'ok') { q.focus(); return; }
      if (k === 'down' && sres.length) { q.blur(); sf = 0; }
      return drawSearch();
    }
    if (k === 'up') sf = sf - COLS < 0 ? -1 : sf - COLS;
    else if (k === 'down') sf = Math.min(sres.length - 1, sf + COLS);
    else if (k === 'left') sf = Math.max(0, sf - 1);
    else if (k === 'right') sf = Math.min(sres.length - 1, sf + 1);
    else if (k === 'ok') return play(sres[sf]);
    drawSearch();
  }

  /* ---------- Télécommande ---------- */
  var KEYS = { 37: 'left', 38: 'up', 39: 'right', 40: 'down', 13: 'ok', 10009: 'back', 8: 'back', 27: 'back',
    10252: 'playpause', 415: 'play', 19: 'pause', 412: 'rew', 417: 'ff', 413: 'back' };
  try { ['MediaPlayPause', 'MediaPlay', 'MediaPause', 'MediaRewind', 'MediaFastForward', 'MediaStop'].forEach(function (n) { tizen.tvinputdevice.registerKey(n); }); } catch (e) {}
  document.addEventListener('keydown', function (e) {
    var k = KEYS[e.keyCode]; if (!k) return;
    var q = document.getElementById('q');
    if (q && document.activeElement === q && k !== 'back') return;   /* le clavier de la télé gère la saisie */
    e.preventDefault();
    if (Player.isOpen()) { Player.key(k); return; }
    if (view === 'home') keyHome(k); else keySearch(k);
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && Player.isOpen()) Player.close(); });

  report('démarrage', navigator.userAgent);
  home();
  return { toast: toast };
})();
