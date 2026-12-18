'use strict';
/* Écrans ajoutés : Replay, Guide TV, Recherche globale */

/* ===================== Replay (revoir une émission) ===================== */
Screens.replay = function (params) {
  var s = withSpatial({}), P = App.provider, ch = params.ch, days = [], byDay = {}, progs = [], zone = 'days';
  s.el = mkScreen('scr-replay', header('Replay', ch.name) +
    '<div class="col cats"><div class="col-h">Jours</div><div class="lst" id="rd"></div></div>' +
    '<div class="rp-main"><div class="col-h" id="rpt"></div><div class="lst" id="rp"></div></div>');

  var dayList = VList(q(s.el, '#rd'), {
    rows: 12, itemHeight: 72, empty: '',
    render: function (d) { return '<div class="cat-row">' + U.icon('history') + '<span class="nm">' + U.esc(d.label) + '</span><span class="cnt">' + d.n + '</span></div>'; },
    onFocus: function (d) { showDay(d); }
  });
  var progList = VList(q(s.el, '#rp'), {
    rows: 9, itemHeight: 96, empty: 'Aucune émission disponible en replay pour ce jour.',
    render: function (p) {
      return '<div class="rp-row' + (p.ok ? '' : ' off') + '"><span class="rp-time">' + U.hhmm(p.start) + ' – ' + U.hhmm(p.end) + '</span>' +
        '<span class="rp-tx"><span class="rp-t">' + U.esc(p.title || 'Sans titre') + '</span><span class="rp-d">' + U.esc((p.desc || '').slice(0, 140)) + '</span></span>' +
        (p.ok ? U.icon('replay', 'rp-ic') : '<em>Indisponible</em>') + '</div>';
    }
  });
  function showDay(d) {
    progs = d ? byDay[d.key] : [];
    progList.setItems(progs, Math.max(0, progs.length - 1));
    q(s.el, '#rpt').textContent = d ? d.label + ' · ' + progs.length + ' émission' + (progs.length > 1 ? 's' : '') : '';
  }
  function setZone(z) { zone = z; dayList.setActive(z === 'days'); progList.setActive(z === 'progs'); }
  function playProg(p) {
    if (!p) return;
    if (!p.ok) { App.toast('Cette émission n\'est pas disponible en replay'); return; }
    App.go('player', { kind: 'url', url: P.catchupUrl(ch, p), title: ch.name, sub: U.dayLabel(p.start) + ' · ' + U.hhmm(p.start) + ' · ' + (p.title || '') });
  }
  s.show = function () {
    App.loading('Chargement du replay…');
    P.epgDay(ch).then(function (list) {
      App.loaded();
      var now = Date.now(), from = now - (ch.archive || 3) * 86400000;
      var anyFlag = list.some(function (p) { return p.archive; });
      list.filter(function (p) { return p.end.getTime() <= now && p.start.getTime() >= from; }).forEach(function (p) {
        var c = {}; for (var k in p) c[k] = p[k];
        c.ok = anyFlag ? !!p.archive : true;
        var d = new Date(p.start); d.setHours(0, 0, 0, 0);
        var key = String(d.getTime());
        if (!byDay[key]) { byDay[key] = []; days.push({ key: key, label: U.dayLabel(d), n: 0, t: d.getTime() }); }
        byDay[key].push(c);
      });
      days.sort(function (a, b) { return b.t - a.t; });
      days.forEach(function (d) { d.n = byDay[d.key].length; });
      dayList.setItems(days, 0);
      showDay(days[0]);
      setZone(days.length ? 'progs' : 'days');
      if (!days.length) progList.setEmpty('Aucune émission passée n\'est disponible en replay sur cette chaîne.');
    }).catch(function (e) {
      App.loaded();
      App.alert('Replay indisponible', 'Le programme de cette chaîne n\'a pas pu être chargé : ' + e.message, function () { App.back(); });
    });
  };
  s.tapList = function (L, idx) {
    if (L === dayList) { dayList.setIndex(idx); showDay(days[idx]); setZone('days'); return true; }
    if (L === progList) { progList.setIndex(idx); setZone('progs'); playProg(progs[idx]); return true; }
    return false;
  };
  s.key = function (k) {
    if (zone === 'days') {
      if (k === 'up' || k === 'down') { dayList.move(k === 'up' ? -1 : 1); return true; }
      if (k === 'right' || k === 'enter') { if (progs.length) setZone('progs'); return true; }
      return k === 'left';
    }
    if (k === 'up' || k === 'down') { progList.move(k === 'up' ? -1 : 1); return true; }
    if (k === 'chup' || k === 'chdown') { progList.page(k === 'chup' ? -1 : 1); return true; }
    if (k === 'left') { setZone('days'); return true; }
    if (k === 'enter') { playProg(progList.current()); return true; }
    return false;
  };
  return s;
};

/* ===================== Guide TV (grille chaînes × heures) ===================== */
Screens.guide = function (params) {
  var s = {}, P = App.provider, list = params.list || [], ROWS = 8, RH = 100, PX = 520 / 3600000; /* 520 px par heure */
  var W = 1500, SPAN = W / PX, row = 0, top = 0, t = Date.now(), ws = 0, epg = {}, nowT = null;
  s.el = mkScreen('scr-guide', header('Guide TV', params.title || '') +
    '<div class="gd-ruler" id="gr"></div><div class="gd-rows" id="gw"></div>' +
    '<div class="gd-info" id="gi"></div><div class="gd-hint">▲▼ Chaînes · ◀ ▶ Émissions · OK Regarder / Replay · ↩ Retour</div>');
  (function () { var i = list.indexOf(params.current); row = i < 0 ? 0 : i; top = Math.max(0, Math.min(row - 2, list.length - ROWS)); })();

  function halfHour(ms) { var d = new Date(ms); d.setMinutes(d.getMinutes() < 30 ? 0 : 30, 0, 0); return d.getTime(); }
  ws = halfHour(Date.now()) - 1800000;

  function load(ch) {
    if (epg[ch.id]) return;
    epg[ch.id] = 'loading';
    (P.epgDay ? P.epgDay(ch) : P.epg(ch)).then(function (l) { epg[ch.id] = l || []; draw(); })
      .catch(function () { epg[ch.id] = []; draw(); });
  }
  function progAt(ch, ms) {
    var l = epg[ch.id]; if (!Array.isArray(l)) return null;
    for (var i = 0; i < l.length; i++) if (l[i].start.getTime() <= ms && l[i].end.getTime() > ms) return { p: l[i], i: i };
    return null;
  }
  function focused() { var ch = list[row]; return ch ? progAt(ch, t) : null; }
  function ensureVisible() {
    if (row < top) top = row;
    if (row >= top + ROWS) top = row - ROWS + 1;
    if (t < ws) ws = halfHour(t);
    if (t >= ws + SPAN) ws = halfHour(t) - SPAN + 3600000;
  }
  function draw() {
    var r = q(s.el, '#gr'), h = '<div class="gd-ch-h">' + U.esc(U.dayLabel(new Date(ws + SPAN / 2))) + '</div>';
    for (var k = 0; k < SPAN / 1800000; k++) {
      var tt = ws + k * 1800000;
      h += '<div class="gd-tick" style="left:' + (300 + (tt - ws) * PX) + 'px">' + U.hhmm(new Date(tt)) + '</div>';
    }
    r.innerHTML = h;
    var out = '', now = Date.now(), f = focused();
    for (var i = top; i < Math.min(list.length, top + ROWS); i++) {
      var ch = list[i]; load(ch);
      out += '<div class="gd-row' + (i === row ? ' cur' : '') + '" style="top:' + ((i - top) * RH) + 'px">' +
        '<div class="gd-ch" data-row="' + i + '"><span class="num">' + ch.num + '</span><span class="nm">' + U.esc(ch.name) + '</span>' + (ch.archive ? U.icon('replay', 'arc') : '') + '</div><div class="gd-line">';
      var l = epg[ch.id];
      if (l === 'loading') out += '<div class="gd-msg">Chargement…</div>';
      else if (!l.length) out += '<div class="gd-msg">Pas de programme</div>';
      else l.forEach(function (p, pi) {
        var a = p.start.getTime(), b = p.end.getTime();
        if (b <= ws || a >= ws + SPAN) return;
        var x = Math.max(0, (a - ws) * PX), w = Math.min(W, (b - ws) * PX) - x;
        var isF = i === row && f && f.p === p, live = a <= now && b > now, past = b <= now;
        out += '<div class="gd-p' + (isF ? ' focus' : '') + (live ? ' live' : '') + (past ? ' past' : '') + '" data-row="' + i + '" data-t="' + (a + 1) + '" style="left:' + x + 'px;width:' + Math.max(4, w - 6) + 'px">' +
          '<span>' + U.esc(p.title || '') + '</span></div>';
      });
      out += '</div></div>';
    }
    out += '<div class="gd-now" style="left:' + (300 + (now - ws) * PX) + 'px;' + (now < ws || now > ws + SPAN ? 'display:none' : '') + '"></div>';
    q(s.el, '#gw').innerHTML = out;
    var info = q(s.el, '#gi'), ch2 = list[row];
    if (f) {
      var p2 = f.p, st = p2.end.getTime() <= now ? (ch2.archive ? 'Replay disponible · OK pour revoir' : 'Déjà diffusé') : p2.start.getTime() > now ? 'À venir' : 'En direct · OK pour regarder';
      info.innerHTML = '<div class="gi-t">' + U.esc(p2.title || '') + '</div><div class="gi-m">' + U.esc(ch2.name) + ' · ' + U.dayLabel(p2.start) + ' · ' + U.hhmm(p2.start) + ' – ' + U.hhmm(p2.end) + ' · <b>' + st + '</b></div>' +
        '<div class="gi-d">' + U.esc((p2.desc || '').slice(0, 260)) + '</div>';
    } else info.innerHTML = ch2 ? '<div class="gi-t">' + U.esc(ch2.name) + '</div><div class="gi-m">OK pour regarder la chaîne</div>' : '';
  }
  function moveProg(d) {
    var f = focused(), ch = list[row];
    if (!f) { t += d * 1800000; return; }
    var l = epg[ch.id], n = l[f.i + d];
    if (n) t = Math.max(n.start.getTime(), Math.min(n.end.getTime() - 1, d > 0 ? n.start.getTime() + 1 : n.start.getTime() + 1));
    else t += d * 1800000;
  }
  function pick() {
    var ch = list[row]; if (!ch) return;
    var f = focused(), now = Date.now();
    if (f && f.p.end.getTime() <= now) {
      if (!ch.archive || !P.catchupUrl) { App.toast('Cette émission est déjà passée'); return; }
      if (f.p.archive === false && (epg[ch.id] || []).some(function (x) { return x.archive; })) { App.toast('Pas disponible en replay'); return; }
      App.go('player', { kind: 'url', url: P.catchupUrl(ch, f.p), title: ch.name, sub: U.dayLabel(f.p.start) + ' · ' + U.hhmm(f.p.start) + ' · ' + (f.p.title || '') });
      return;
    }
    if (f && f.p.start.getTime() > now) { App.toast('Cette émission commence à ' + U.hhmm(f.p.start)); return; }
    if (params.onPick) params.onPick(ch);
    App.back();
  }
  s.show = function () { ensureVisible(); draw(); nowT = setInterval(draw, 60000); };
  s.resume = function () { draw(); };
  s.destroy = function () { clearInterval(nowT); };
  s.tap = function (x, y, el) {
    var b = el && el.closest && el.closest('[data-row]');
    if (!b) return false;
    row = Number(b.getAttribute('data-row'));
    if (b.getAttribute('data-t')) t = Number(b.getAttribute('data-t'));
    else t = Math.max(t, Date.now());
    ensureVisible(); draw(); pick();
    return true;
  };
  s.key = function (k) {
    if (k === 'up' && row > 0) row--;
    else if (k === 'down' && row < list.length - 1) row++;
    else if (k === 'chup') row = Math.max(0, row - ROWS);
    else if (k === 'chdown') row = Math.min(list.length - 1, row + ROWS);
    else if (k === 'left') moveProg(-1);
    else if (k === 'right') moveProg(1);
    else if (k === 'enter') { pick(); return true; }
    else if (k === 'blue') { App.back(); return true; }
    else if (k !== 'up' && k !== 'down') return false;
    ensureVisible(); draw();
    return true;
  };
  return s;
};

/* ===================== Recherche globale (chaînes, films, séries) ===================== */
Screens.search = function () {
  var s = withSpatial({}), P = App.provider, res = [], zone = 'btn', data = null, lastQ = '';
  s.el = mkScreen('scr-search', header('Rechercher') +
    '<div class="sr-top">' + btn('q', 'search', 'Nouvelle recherche', true) + '<span class="sr-sum" id="ss"></span></div><div class="sr-list" id="sl"></div>');
  var KIND = { live: ['live', 'Chaîne'], movie: ['movie', 'Film'], series: ['series', 'Série'] };
  var resList = VList(q(s.el, '#sl'), {
    rows: 8, itemHeight: 100, empty: 'Tapez un nom de chaîne, de film ou de série.',
    render: function (r) {
      return '<div class="sr-row"><span class="sr-img">' + (r.img ? '<img src="' + U.esc(r.img) + '" onerror="this.style.display=\'none\'">' : '') + U.icon(KIND[r.kind][0]) + '</span>' +
        '<span class="sr-tx"><span class="sr-n">' + U.esc(r.name) + '</span><span class="sr-k">' + KIND[r.kind][1] + '</span></span></div>';
    }
  });
  function setZone(z) {
    zone = z; resList.setActive(z === 'list');
    if (z === 'btn') s.focusAct('q'); else s.blurAll();
  }
  function loadAll() {
    if (data) return data;
    var safe = function (pr) { return pr.catch(function () { return []; }); };
    data = Promise.all([safe(P.liveCategories()), safe(P.live()), safe(P.vodCategories()), safe(P.vod()), safe(P.seriesCategories()), safe(P.series())]);
    return data;
  }
  function blocked(cats) {
    var mode = Store.settings().adult, b = {};
    if (mode === 'show' || (mode === 'pin' && App.pinOk)) return b;
    cats.forEach(function (c) { if (Api.isAdult(c.name)) b[c.id] = 1; });
    return b;
  }
  function run(v) {
    v = (v || '').trim(); if (!v) return;
    lastQ = v;
    App.loading('Recherche de « ' + v + ' »…');
    loadAll().then(function (r) {
      App.loaded();
      var n = U.norm(v), out = [];
      var add = function (list, cats, kind) {
        var b = blocked(cats), c = 0;
        for (var i = 0; i < list.length && c < 200; i++) {
          var x = list[i];
          if (!b[x.cat] && U.norm(x.name).indexOf(n) >= 0) { out.push({ kind: kind, name: x.name, img: x.logo || x.poster || '', item: x }); c++; }
        }
      };
      add(r[1], r[0], 'live'); add(r[3], r[2], 'movie'); add(r[5], r[4], 'series');
      res = out;
      resList.setItems(res, 0);
      q(s.el, '#ss').textContent = res.length ? res.length + ' résultat' + (res.length > 1 ? 's' : '') + ' pour « ' + v + ' »' : 'Aucun résultat pour « ' + v + ' »';
      setZone(res.length ? 'list' : 'btn');
    });
  }
  function ask() {
    App.prompt({ title: 'Rechercher une chaîne, un film ou une série', value: lastQ, placeholder: 'Nom', ok: 'Rechercher' }, run);
  }
  function open(r) {
    if (!r) return;
    if (r.kind === 'live') App.go('live', { playId: r.item.id });
    else if (r.kind === 'movie') App.go('movie', { item: r.item });
    else App.go('serie', { item: r.item });
  }
  s.show = function () { setZone('btn'); ask(); loadAll(); };
  s.resume = function () { setZone(zone); };
  s.tapList = function (L, idx) { resList.setIndex(idx); setZone('list'); open(res[idx]); return true; };
  s.key = function (k) {
    if (zone === 'btn') {
      if (k === 'enter') { ask(); return true; }
      if (k === 'down') { if (res.length) setZone('list'); return true; }
      return isNav(k);
    }
    if (k === 'up') { if (!resList.move(-1)) setZone('btn'); return true; }
    if (k === 'down') { resList.move(1); return true; }
    if (k === 'chup' || k === 'chdown') { resList.page(k === 'chup' ? -1 : 1); return true; }
    if (k === 'enter') { open(resList.current()); return true; }
    return k === 'left' || k === 'right';
  };
  return s;
};
