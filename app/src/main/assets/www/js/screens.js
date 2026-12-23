'use strict';
/* Écrans de l'application */
var Screens = {};

function mkScreen(cls, html) { var el = document.createElement('div'); el.className = 'screen ' + cls; el.innerHTML = html || ''; return el; }
function q(root, sel) { return root.querySelector(sel); }
/* Listes de réglages : si les lignes sont les mêmes, on ne change que les textes modifiés ;
   sinon on refait la liste en gardant sa position (plus de saut ni d'écran reconstruit). */
function setRows(s, title, rows) {
  var box = s.el.querySelector('.set-list'), tmp, a, b, i, same;
  if (!box) { s.el.innerHTML = header(title) + '<div class="set-list scroll">' + rows + '</div>'; s.fEl = null; App.tick(); return; }
  tmp = document.createElement('div'); tmp.innerHTML = rows; a = box.children; b = tmp.children;
  same = a.length === b.length;
  for (i = 0; same && i < a.length; i++) if (a[i].getAttribute('data-act') !== b[i].getAttribute('data-act')) same = false;
  if (same) {
    for (i = 0; i < a.length; i++) {
      if (!a[i].getAttribute('data-act')) continue;
      ['.lbl', '.val'].forEach(function (c) { var x = a[i].querySelector(c), y = b[i].querySelector(c); if (x && y && x.innerHTML !== y.innerHTML) x.innerHTML = y.innerHTML; });
    }
    return;
  }
  var top = box.scrollTop; box.innerHTML = rows; box.scrollTop = top; s.fEl = null;
}
function isNav(k) { return k === 'left' || k === 'right' || k === 'up' || k === 'down'; }

function header(title, sub) {
  return '<div class="hdr"><div class="brand"><img class="logo-mark" src="' + Theme.logo() + '" alt="">' +
    '<div class="brand-name">' + Theme.brandHtml() + '</div></div>' +
    '<div class="hdr-title">' + U.esc(title || '') + (sub ? '<span class="hdr-sub">' + U.esc(sub) + '</span>' : '') + '</div>' +
    '<div class="hdr-right"><div class="clock"></div><div class="date"></div></div></div>';
}
function posterHtml(url, name) {
  return '<div class="ph" style="' + U.phStyle(name) + '"><span>' + U.esc(U.initials(name)) + '</span></div>' +
    (url ? '<img src="' + U.esc(url) + '" onerror="this.style.display=\'none\'">' : '');
}
function btn(act, ic, label, primary) {
  return '<div class="btn f' + (primary ? ' primary' : '') + '" data-act="' + act + '">' + U.icon(ic) + '<span>' + U.esc(label) + '</span></div>';
}
function epgNowNext(list) {
  var now = Date.now(), cur = null, next = null;
  for (var i = 0; i < list.length; i++) {
    if (list[i].start.getTime() <= now && list[i].end.getTime() > now) { cur = list[i]; next = list[i + 1] || null; break; }
  }
  if (!cur && list.length && list[0].start.getTime() > now) next = list[0];
  return { cur: cur, next: next };
}
function epgHtml(list, full) {
  if (!list) return '<div class="epg-empty">Chargement du guide…</div>';
  var h24 = Store.settings().clock24, nn = epgNowNext(list), html = '';
  if (!nn.cur && !nn.next) return '<div class="epg-empty">Aucune information de programme</div>';
  if (nn.cur) {
    var pct = U.clamp((Date.now() - nn.cur.start) / (nn.cur.end - nn.cur.start) * 100, 0, 100);
    html += '<div class="epg-now"><span class="tag live">EN COURS</span><span class="epg-time">' + U.hhmm(nn.cur.start, h24) + ' – ' + U.hhmm(nn.cur.end, h24) + '</span>' +
      '<div class="epg-title">' + U.esc(nn.cur.title) + '</div><div class="prog"><i style="width:' + pct + '%"></i></div>' +
      (full && nn.cur.desc ? '<div class="epg-desc">' + U.esc(nn.cur.desc) + '</div>' : '') + '</div>';
  }
  if (nn.next) html += '<div class="epg-next"><span class="tag">À SUIVRE</span><span class="epg-time">' + U.hhmm(nn.next.start, h24) + '</span><span class="epg-t2">' + U.esc(nn.next.title) + '</span></div>';
  return html;
}

/* ===================== Playlists ===================== */
/* Options de lecture : format d'image, langue audio, sous-titres */
var ASPECTS = { fit: 'Adapter', fill: 'Remplir', zoom: 'Zoom' };
function cycleAspect() {
  var order = ['fit', 'fill', 'zoom'], cur = Store.settings().aspect, n = order[(order.indexOf(cur) + 1) % 3];
  Player.setAspect(n); App.toast('Format d\'image : ' + ASPECTS[n]);
}
function openOptions() {
  var tr = Player.tracks(), st = Store.settings(), items = [];
  items.push({ label: 'Format d\'image : ' + ASPECTS[st.aspect], icon: 'tune', fn: cycleAspect });
  if (tr.audio.length > 1) tr.audio.forEach(function (a) {
    items.push({ label: 'Langue : ' + a.label, icon: 'volume', on: a.index === tr.curAudio, fn: function () { Player.selectTrack('AUDIO', a.index); App.toast('Langue : ' + a.label); } });
  });
  if (tr.text.length) {
    items.push({ label: 'Sans sous-titres', icon: 'subs', on: tr.curText < 0, fn: function () { Player.selectTrack('TEXT', -1); App.toast('Sous-titres désactivés'); } });
    tr.text.forEach(function (t) {
      items.push({ label: 'Sous-titres : ' + t.label, icon: 'subs', on: t.index === tr.curText, fn: function () { Player.selectTrack('TEXT', t.index); App.toast('Sous-titres : ' + t.label); } });
    });
  }
  if (tr.audio.length <= 1 && !tr.text.length) items.push({ label: 'Pas d\'autre langue ni de sous-titres ici', icon: 'info' });
  App.menu('Options de lecture', items);
}

Screens.playlists = function () {
  var s = withSpatial({});
  s.el = mkScreen('scr-playlists');
  function find(id) { return Store.playlists().filter(function (p) { return p.id === id; })[0]; }
  function render() {
    var pls = Store.playlists();
    s.el.innerHTML = '<div class="pl-left"><img class="logo-big" src="' + Theme.logo(true) + '" alt=""><h1>' + Theme.brandHtml() + '</h1>' +
      '<p class="tagline">Votre lecteur IPTV pour Samsung Smart TV</p><div class="feat"><span>Xtream Codes</span><span>M3U</span><span>Guide TV</span><span>Films &amp; Séries</span></div>' +
      '<p class="legal">Lecteur multimédia uniquement : aucun contenu n\'est fourni avec l\'application.</p></div>' +
      '<div class="pl-right"><h2>Mes playlists</h2><div class="pl-list scroll">' +
      pls.map(function (p) {
        return '<div class="pl-row"><div class="pl-item f" data-act="open" data-id="' + p.id + '"><div class="pl-ic">' + U.icon(p.type === 'm3u' ? 'list' : 'tv') + '</div>' +
          '<div class="pl-txt"><div class="pl-name">' + U.esc(p.name) + '</div><div class="pl-meta">' + (p.type === 'm3u' ? 'Lien M3U · ' + U.esc(U.host(p.url)) : 'Xtream Codes · ' + U.esc(U.host(p.server))) + '</div></div></div>' +
          '<div class="icbtn f" data-act="edit" data-id="' + p.id + '">' + U.icon('edit') + '</div><div class="icbtn f" data-act="del" data-id="' + p.id + '">' + U.icon('del') + '</div></div>';
      }).join('') +
      (pls.length ? '' : '<div class="pl-empty">Aucune playlist pour l\'instant.<br>Ajoutez votre abonnement IPTV pour commencer.</div>') +
      '</div><div class="pl-actions">' + btn('add', 'add', 'Ajouter une playlist', true) + btn('qr', 'qr', 'Par téléphone') + btn('demo', 'play', 'Mode démo') + '</div></div>';
  }
  s.show = function () {
    render();
    var last = Store.get('active');
    var el = last && s.el.querySelector('[data-act=open][data-id="' + last + '"]');
    if (el) s.focus(el); else s.focusAct(Store.playlists().length ? 'open' : 'add');
  };
  s.resume = s.show;
  s.key = function (k) {
    if (isNav(k)) { s.navigate(k); return true; }
    if (k !== 'enter' || !s.fEl) return false;
    var a = s.fEl.getAttribute('data-act'), id = s.fEl.getAttribute('data-id'), p = id && find(id);
    if (a === 'open' && p) App.connect(p);
    else if (a === 'add') App.go('form', {});
    else if (a === 'qr') App.go('qr');
    else if (a === 'edit' && p) App.go('form', { playlist: p });
    else if (a === 'demo') App.connect({ id: 'demo', name: 'Démo', type: 'demo' });
    else if (a === 'del' && p) {
      App.dialog({ title: 'Supprimer la playlist ?', msg: '« ' + p.name + ' » sera retirée de cette TV.', buttons: [
        { label: 'Supprimer', danger: true, fn: function () {
          Store.savePlaylists(Store.playlists().filter(function (x) { return x.id !== p.id; }));
          if (Store.get('active') === p.id) Store.set('active', null);
          s.show();
        } }, { label: 'Annuler' }] });
    }
    return true;
  };
  return s;
};

/* ===================== Ajout / modification de playlist ===================== */
Screens.form = function (params) {
  var s = withSpatial({}), pl = params.playlist || null;
  var type = pl && pl.type === 'm3u' ? 'm3u' : 'xtream';
  var vals = { name: pl ? pl.name : '', server: pl ? pl.server || '' : '', user: pl ? pl.user || '' : '', pass: pl ? pl.pass || '' : '', url: pl ? pl.url || '' : '', epg: pl ? pl.epgUrl || '' : '' };
  s.el = mkScreen('scr-form');
  function field(k, label, ph, t) {
    return '<label class="fld"><span>' + label + '</span><input class="inp f" data-k="' + k + '" type="' + (t || 'text') + '" value="' + U.esc(vals[k]) +
      '" placeholder="' + U.esc(ph) + '" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"></label>';
  }
  function collect() { Array.prototype.forEach.call(s.el.querySelectorAll('input[data-k]'), function (i) { vals[i.getAttribute('data-k')] = i.value.trim(); }); }
  function render(focusAct) {
    s.el.innerHTML = header(pl ? 'Modifier la playlist' : 'Ajouter une playlist') + '<div class="form-card">' +
      '<div class="seg-row"><div class="seg f' + (type === 'xtream' ? ' on' : '') + '" data-act="t-xtream">' + U.icon('tv') + 'Xtream Codes API</div>' +
      '<div class="seg f' + (type === 'm3u' ? ' on' : '') + '" data-act="t-m3u">' + U.icon('list') + 'Lien M3U</div></div>' +
      field('name', 'Nom de la playlist', 'Ex. : Mon abonnement') +
      (type === 'xtream'
        ? field('server', 'Adresse du serveur', 'http://exemple.com:8080') + '<div class="two">' + field('user', 'Nom d\'utilisateur', '') + field('pass', 'Mot de passe', '', 'password') + '</div>'
        : field('url', 'Lien de la playlist M3U', 'http://…/get.php?username=…&password=…&type=m3u_plus') + field('epg', 'Lien du guide TV (XMLTV, facultatif)', 'http://…/epg.xml')) +
      '<div class="form-actions">' + btn('save', 'check', pl ? 'Enregistrer et se connecter' : 'Enregistrer', true) + (pl ? '' : btn('qr', 'phone', 'Saisir sur le téléphone')) + btn('cancel', 'exit', 'Annuler') + '</div>' +
      '<p class="form-hint">OK sur un champ pour ouvrir le clavier de la TV.</p></div>';
    s.focusAct(focusAct || 't-' + type);
  }
  function save() {
    collect();
    if (type === 'xtream' && (!vals.server || !vals.user || !vals.pass)) { App.toast('Remplissez le serveur, l\'utilisateur et le mot de passe'); return; }
    if (type === 'm3u' && !/^https?:\/\//i.test(vals.url)) { App.toast('Entrez un lien M3U commençant par http:// ou https://'); return; }
    var p = { id: pl ? pl.id : 'p' + Date.now(), type: type, name: vals.name || U.host(type === 'xtream' ? vals.server : vals.url) || 'Ma playlist' };
    if (type === 'xtream') { p.server = Api.normServer(vals.server); p.user = vals.user; p.pass = vals.pass; } else { p.url = vals.url; if (vals.epg) p.epgUrl = vals.epg; }
    var l = Store.playlists().filter(function (x) { return x.id !== p.id; });
    l.push(p); Store.savePlaylists(l);
    App.connect(p);
  }
  s.show = function () { render(); };
  s.inputDone = function () { s.key('down'); };
  s.key = function (k) {
    if (isNav(k)) {
      var fromInput = s.fEl && s.fEl.tagName === 'INPUT';
      s.navigate(k);
      /* En descendant depuis le dernier champ, on arrive toujours sur « Enregistrer » */
      if (k === 'down' && fromInput && s.fEl && s.fEl.parentNode && s.fEl.parentNode.classList.contains('form-actions')) s.focusAct('save');
      return true;
    }
    if (k !== 'enter' || !s.fEl) return false;
    if (s.fEl.tagName === 'INPUT') { s.fEl.focus(); return true; }
    var a = s.fEl.getAttribute('data-act');
    if (a === 't-xtream' || a === 't-m3u') { collect(); type = a.slice(2); render(a); }
    else if (a === 'save') save();
    else if (a === 'qr') App.go('qr');
    else if (a === 'cancel') App.back();
    return true;
  };
  return s;
};

/* ===================== Ajout par téléphone (QR code) ===================== */
Screens.qr = function () {
  var s = withSpatial({}), stop = null, sess = null, errs = 0;
  s.el = mkScreen('scr-qr');
  function render() {
    sess = Remote.session(); errs = 0;
    s.el.innerHTML = header('Ajouter par téléphone') + '<div class="qr-card">' +
      '<div class="qr-box" id="qrBox">' + Remote.qrSvg(sess.url) + '</div>' +
      '<div class="qr-txt"><h2>Scannez avec votre téléphone</h2>' +
      '<ol><li>Ouvrez l\'appareil photo de votre téléphone et visez le QR code.</li>' +
      '<li>Touchez le lien qui apparaît : la page <b>KMS Player</b> s\'ouvre.</li>' +
      '<li>Choisissez <b>Xtream Codes</b> ou <b>Lien M3U</b>, remplissez, puis touchez <b>Envoyer à la TV</b>.</li></ol>' +
      '<div class="qr-wait" id="qrWait"><div class="spinner sm"></div><span>En attente du téléphone…</span></div>' +
      '<p class="qr-note">' + U.icon('info') + 'Vos identifiants sont chiffrés sur le téléphone et ne peuvent être lus que par cette TV.</p>' +
      '<div class="form-actions">' + btn('new', 'qr', 'Nouveau code') + btn('form', 'edit', 'Saisir sur la TV') + btn('cancel', 'exit', 'Retour') + '</div></div></div>';
    s.focusAct('cancel');
    if (stop) stop();
    stop = Remote.poll(sess, received, function () {
      errs++;
      if (errs === 3) q(s.el, '#qrWait').innerHTML = U.icon('info') + '<span>Connexion Internet de la TV indisponible, nouvel essai…</span>';
    });
  }
  function received(p) {
    stop = null;
    var l = Store.playlists(); l.push(p); Store.savePlaylists(l);
    App.toast('Playlist « ' + p.name + ' » reçue !');
    App.connect(p);
  }
  s.show = function () { render(); };
  s.destroy = function () { if (stop) stop(); stop = null; };
  s.pause = s.destroy;
  s.resume = function () { render(); };
  s.key = function (k) {
    if (isNav(k)) { s.navigate(k); return true; }
    if (k !== 'enter' || !s.fEl) return false;
    var a = s.fEl.getAttribute('data-act');
    if (a === 'new') { render(); s.focusAct('new'); }
    else if (a === 'form') App.go('form', {});
    else if (a === 'cancel') App.back();
    return true;
  };
  return s;
};

/* ===================== Accueil ===================== */
Screens.home = function () {
  var s = withSpatial({}), P = App.provider, pid = App.pid;
  var acc = App.account || {}, pl = App.playlist || {}, u = Theme.ui();
  var foot = ['Playlist : <b>' + U.esc(pl.name) + '</b>'];
  if (acc.demo) foot.push('Mode démo – flux de test publics');
  if (acc.exp) foot.push('Expire le <b>' + U.dateShort(acc.exp) + '</b>');
  else if (pl.type === 'xtream') foot.push('Abonnement <b>sans date d\'expiration</b>');
  if (acc.maxCon) foot.push('Connexions : <b>' + (acc.active || 0) + ' / ' + acc.maxCon + '</b>');
  var railData = {};
  s.el = mkScreen('scr-home');

  function big(act) {
    var t = Theme.tile(act);
    return '<div class="tile big f t-' + act + (t.img ? ' has-img' : '') + '" data-act="' + act + '" style="background:' + (t.img ? 'url(' + t.img + ') center/cover no-repeat' : t.grad) + '">' +
      (t.img ? '<i class="tile-shade"></i>' : '<i class="deco d1"></i><i class="deco d2"></i>') +
      '<div class="tile-ic">' + U.icon(t.icon) + '</div><div class="tile-t">' + U.esc(t.name) + '</div><div class="tile-s">' + t.sub + '</div></div>';
  }
  function small(act, ic) { return u.small[act] ? '<div class="tile small f" data-act="' + act + '">' + U.icon(ic) + '<span>' + Theme.SMALL[act] + '</span></div>' : ''; }
  function card(kind, it, i) {
    if (kind === 'live') {
      return '<div class="hc hc-live f" data-rail="live" data-i="' + i + '"><span class="hc-num">' + it.num + '</span><span class="hc-logo"><b>' + U.esc(U.initials(it.name)) + '</b>' +
        (it.logo ? '<img src="' + U.esc(it.logo) + '" onerror="this.style.display=\'none\'">' : '') + '</span><span class="hc-n">' + U.esc(it.name) + '</span></div>';
    }
    var pct = it.dur && it.pos ? Math.min(100, it.pos / it.dur * 100) : 0;
    return '<div class="hc hc-poster f" data-rail="' + kind + '" data-i="' + i + '"><div class="poster">' + posterHtml(it.poster, it.name) +
      (pct > 1 ? '<span class="pb"><i style="width:' + pct + '%"></i></span>' : '') + '</div><div class="ttl">' + U.esc(it.name) + '</div></div>';
  }
  function railHtml(key) {
    var l = railData[key];
    if (!l || !l.length) return '';
    return '<div class="rail" data-rail-box="' + key + '"><div class="rail-h">' + Theme.RAILS[key] + '</div><div class="rail-track">' +
      l.map(function (it, i) { return card(key === 'live' ? 'live' : key, it, i); }).join('') + '</div></div>';
  }
  /* L'accueil n'est redessiné que si quelque chose a changé : le retour depuis un menu est immédiat, sans clignoter */
  var drawn = null;
  function sign() {
    return JSON.stringify([Theme.ui(), Theme.bgUrl(), Theme.img, foot, ['cont', 'movies', 'series', 'live'].map(function (k) {
      return (railData[k] || []).map(function (x) { return [x.id, x.name, x.poster || x.logo, x.dur ? Math.floor((x.pos || 0) / x.dur * 100) : 0]; });
    })]);
  }
  function render(keepAct) {
    var sg = sign(); if (sg === drawn) return; drawn = sg;
    u = Theme.ui();
    var bg = Theme.bgUrl();
    s.el.className = 'screen scr-home' + (u.compact ? ' compact' : '') + (u.posters ? ' with-rails' : '');
    s.el.innerHTML = (bg ? '<div class="home-bg" style="background-image:url(' + bg + ')"></div><div class="home-dim" style="opacity:' + (u.dim / 100) + '"></div>' : '') +
      header('') + '<div class="home-scroll"><div class="home-inner" id="hin">' +
      '<div class="home-main">' + big('live') + big('movies') + big('series') + '</div>' +
      '<div class="home-row">' + small('search', 'search') + small('continue', 'history') + small('playlists', 'list') + small('reload', 'refresh') +
small('settings', 'settings') + small('exit', 'exit') + '</div>' +
      (u.posters ? ['cont', 'movies', 'series', 'live'].filter(function (k) { return u.rails[k]; }).map(railHtml).join('') : '') +
      '<div class="home-foot">' + foot.join('<i>•</i>') + '</div></div></div>';
    App.tick();
    s.fEl = null;
    var el = keepAct && s.el.querySelector(keepAct);
    s.focus(el || s.el.querySelector('[data-act=live]'));
  }
  /* Garde l'élément choisi visible. Les positions viennent de la mise en page (offset…) et non de l'écran :
     elles restent justes même si on appuie vite, pendant que l'accueil est encore en train de glisser. */
  function slide(el, axis, v) {
    if (Number(el.getAttribute('data-' + axis) || 0) === v) return;
    el.setAttribute('data-' + axis, v);
    var t = 'translate3d(' + (axis === 'x' ? v + 'px,0,0)' : '0,' + v + 'px,0)'); el.style.webkitTransform = t; el.style.transform = t;
  }
  var baseFocus = s.focus;
  s.focus = function (el) {
    if (!el) return;
    var par = el.parentNode, track = par && par.classList && par.classList.contains('rail-track') ? par : null, inner = q(s.el, '#hin'), ox = 0, oy = 0, box, x, y;
    if (track) {
      ox = Number(track.getAttribute('data-x') || 0); x = 80 + el.offsetLeft - track.children[0].offsetLeft;
      if (x + el.offsetWidth + ox > 1840) ox = 1840 - x - el.offsetWidth;
      if (x + ox < 80) ox = 80 - x;
      ox = Math.min(0, ox);
    }
    if (inner) {
      oy = Number(inner.getAttribute('data-y') || 0); box = track ? track.parentNode : par;
      if (box.classList.contains('home-main')) oy = 0;
      else {
        y = 110 + box.offsetTop;
        if (y + box.offsetHeight + oy > 1040) oy = 1040 - y - box.offsetHeight;
        if (y + oy < 150) oy = 150 - y;
        oy = Math.min(0, oy);
      }
    }
    baseFocus(el);
    if (track) slide(track, 'x', ox);
    if (inner) slide(inner, 'y', oy);
  };
  var sorted = {};
  function loadRails() {
    if (!u.posters) return Promise.resolve();
    var safe = function (pr) { return pr.catch(function () { return []; }); };
    var mode = Store.settings().adult;
    function blockedCats(cats) { var b = {}; if (mode === 'show' || (mode === 'pin' && App.pinOk)) return b; cats.forEach(function (c) { if (Api.isAdult(c.name)) b[c.id] = 1; }); return b; }
    /* le tri de tout le catalogue n'est refait que si la liste ou les catégories visibles ont changé */
    function recent(k, list, cats) {
      var vis = mode + (App.pinOk ? 1 : 0), m = sorted[k];
      if (!m || m.list !== list || m.vis !== vis) m = sorted[k] = { list: list, vis: vis, out: pickRecent(list, cats) };
      return m.out;
    }
    function pickRecent(list, cats) {
      var b = blockedCats(cats), l = list.filter(function (x) { return !b[x.cat]; });
      if (l.some(function (x) { return x.added > 0; })) l = l.slice().sort(function (a, c) { return c.added - a.added; });
      return l.slice(0, 20);
    }
    railData.cont = Store.history(pid).filter(function (h) { return !(h.kind === 'movie' && h.dur && h.pos >= h.dur * 0.95); }).slice(0, 20);
    var jobs = [];
    if (u.rails.movies) jobs.push(Promise.all([safe(P.vodCategories()), safe(P.vod())]).then(function (r) { railData.movies = recent('movies', r[1], r[0]); }));
    if (u.rails.series) jobs.push(Promise.all([safe(P.seriesCategories()), safe(P.series())]).then(function (r) { railData.series = recent('series', r[1], r[0]); }));
    if (u.rails.live) jobs.push(Promise.all([safe(P.liveCategories()), safe(P.live())]).then(function (r) {
      var m = {}, b = blockedCats(r[0]); r[1].forEach(function (x) { if (!b[x.cat]) m[x.id] = x; });
      railData.live = Store.recents(pid).map(function (id) { return m[id]; }).filter(Boolean);
    }));
    return Promise.all(jobs);
  }
  function openCard(el) {
    var k = el.getAttribute('data-rail'), it = railData[k][Number(el.getAttribute('data-i'))];
    if (!it) return;
    if (k === 'live') App.go('live', { playId: it.id });
    else if (k === 'movies') App.go('movie', { item: it });
    else if (k === 'series') App.go('serie', { item: it });
    else App.go(it.kind === 'movie' ? 'movie' : 'serie', { item: it });
  }
  function cur() {
    var e = s.fEl; if (!e) return null;
    var a = e.getAttribute('data-act'), r = e.getAttribute('data-rail');
    return a ? '[data-act="' + a + '"]' : r ? '[data-rail="' + r + '"][data-i="' + e.getAttribute('data-i') + '"]' : null;
  }
  s.show = function () {
    render();
    if (u.posters) loadRails().then(function () { if (App.top() === s) render(cur()); });
  };
  s.resume = function () {
    P = App.provider;
    render(cur());
    if (u.posters) loadRails().then(function () { if (App.top() === s) render(cur()); });
  };
  s.key = function (k) {
    if (isNav(k)) { s.navigate(k); return true; }
    if (k === 'back') { App.confirmExit(); return true; }
    if (k !== 'enter' || !s.fEl) return false;
    if (s.fEl.getAttribute('data-rail')) { openCard(s.fEl); return true; }
    var a = s.fEl.getAttribute('data-act');
    if (a === 'live') App.go('live');
    else if (a === 'movies' || a === 'series') App.go('vod', { section: a });
    else if (a === 'settings') App.go('settings');
    else if (a === 'search') App.go('search');
    else if (a === 'custom') App.go('custom');
    else if (a === 'playlists') App.go('playlists');
    else if (a === 'exit') App.confirmExit();
    else if (a === 'reload') { App.reloadProvider(); P = App.provider; App.toast('Listes actualisées'); }
    else if (a === 'continue') {
      var h = Store.history(App.pid)[0];
      if (!h) App.toast('Rien à reprendre pour l\'instant');
      else App.go(h.kind === 'movie' ? 'movie' : 'serie', { item: h });
    }
    return true;
  };
  return s;
};

/* ===================== TV en direct ===================== */
Screens.live = function (params) {
  params = params || {};
  var s = withSpatial({}), P = App.provider, pid = App.pid;
  var cats = [], byCat = {}, all = [], chList = [], curCat = null, playing = null, zone = 'chans', fs = false;
  var osdT = null, numBuf = '', numT = null, epgI = null, searchRes = [], lastQuery = '', livePaused = false, pausedAt = 0, hardPause = false;
  var rawCats = [], rawStreams = [], retries = 0, retryT = null;
  s.el = mkScreen('scr-live', header('TV en direct') +
    '<div class="col cats"><div class="col-h">Catégories</div><div class="lst" id="lc"></div></div>' +
    '<div class="col chans"><div class="col-h" id="chTitle">Chaînes</div><div class="lst" id="lch"></div></div>' +
    '<div class="col prev"><div class="hole" id="hole"><div class="hole-msg" id="holeMsg">' + U.icon('live') + '<div>Sélectionnez une chaîne</div></div>' +
    '<div class="buf hidden" id="buf"><div class="spinner"></div></div><div class="live-pause hidden" id="lpz">' + U.icon('pause') + '<span>EN PAUSE</span></div></div>' +
    '<div class="pinfo"><div class="pi-top"><div class="pi-logo" id="piLogo"></div><div class="pi-txt"><div class="pi-name" id="piName">Aucune chaîne</div><div class="pi-num" id="piNum"></div></div></div>' +
    '<div class="epg" id="epg"></div><div class="pi-actions" id="acts"></div></div></div>' +
    '<div class="fs-list" id="fsl"><div class="fsl-h"><span id="fslTitle"></span></div><div class="lst" id="fslList"></div>' +
    '<div class="fsl-hint">OK Regarder · ◀ Catégories · ▶ Fermer</div></div>' +
    '<div class="fs-pause">' + U.icon('pause') + '</div>' + '<div class="osd" id="osd"><div class="osd-logo" id="oLogo"></div><div class="osd-main"><div class="osd-top"><span class="osd-num" id="oNum"></span><span class="osd-name" id="oName"></span></div><div class="osd-epg" id="oEpg"></div></div>' +
    '<div class="osd-right"><div class="osd-chips"><div class="osd-pp osd-opt" id="oOpt">' + U.icon('tune') + '<span>Options</span></div><div class="osd-pp" id="oPP">' + U.icon('pause') + '<span>Pause</span></div></div><div class="clock"></div>' +
    '<div class="osd-hint">◀ Chaînes · OK Pause · ▲▼ Zapper · Vert Options · ↩ Liste</div></div></div>');

  var catList = VList(q(s.el, '#lc'), {
    rows: 12, itemHeight: 72,
    render: function (c) { return '<div class="cat-row">' + (c.icon ? U.icon(c.icon) : '') + '<span class="nm">' + U.esc(c.name) + '</span>' + (c.count != null ? '<span class="cnt">' + c.count + '</span>' : '') + '</div>'; },
    onFocus: function (c) { queueCat(c); }
  });
  var chanList = VList(q(s.el, '#lch'), {
    rows: 11, itemHeight: 80, empty: 'Aucune chaîne',
    render: chRow
  });
  /* Liste des chaînes par-dessus la vidéo en plein écran (touche ◀) */
  var fsl = false, fslT = null;
  var fsList = VList(q(s.el, '#fslList'), { rows: 11, itemHeight: 84, empty: 'Aucune chaîne', render: chRow });
  function chRow(ch) {
    return '<div class="ch-row"><span class="num">' + ch.num + '</span><span class="lg"><b>' + U.esc(U.initials(ch.name)) + '</b>' +
      (ch.logo ? '<img src="' + U.esc(ch.logo) + '" onerror="this.style.display=\'none\'">' : '') + '</span><span class="nm">' + U.esc(ch.name) + '</span>' +
      (Store.isFav(pid, 'live', ch.id) ? U.icon('star', 'fav') : '') + (ch === playing ? '<span class="eq"><i></i><i></i><i></i></span>' : '') + '</div>';
  }
  function fslSource() { return chList.length && chList.indexOf(playing) >= 0 ? chList : (chList.length ? chList : all); }
  function openFsl() {
    if (!fs || !playing) return;
    flushCat();
    var l = fslSource(), i = l.indexOf(playing);
    q(s.el, '#fslTitle').textContent = (l === all ? 'Toutes les chaînes' : (curCat ? curCat.name : 'Chaînes')) + ' · ' + l.length;
    fsList.setItems(l, Math.max(0, i));
    fsList.setSelected(i);
    fsList.setActive(true);
    fsl = true; s.el.classList.add('fsl-on');
    q(s.el, '#osd').classList.remove('on');
    armFsl();
  }
  function closeFsl() { fsl = false; s.el.classList.remove('fsl-on'); clearTimeout(fslT); }
  function armFsl() { clearTimeout(fslT); fslT = setTimeout(closeFsl, 12000); }

  function build(cl, streams) {
    rawCats = cl; rawStreams = streams;
    var mode = Store.settings().adult, hidden = {}, locked = {};
    var vis = cl.filter(function (c) {
      if (Api.isAdult(c.name)) {
        if (mode === 'hide') { hidden[c.id] = 1; return false; }
        if (mode === 'pin' && !App.pinOk) locked[c.id] = 1;
      }
      return true;
    });
    all = streams.filter(function (x) { return !hidden[x.cat] && !locked[x.cat]; });
    byCat = {};
    streams.forEach(function (x) { if (!hidden[x.cat]) (byCat[x.cat] = byCat[x.cat] || []).push(x); });
    cats = [{ id: '_search', name: 'Rechercher', icon: 'search' }, { id: '_fav', name: 'Favoris', icon: 'star', count: Store.favs(pid, 'live').length },
      { id: '_all', name: 'Toutes les chaînes', icon: 'live', count: all.length },
      { id: '_recent', name: 'Récentes', icon: 'history', count: Store.recents(pid).length }];
    vis.forEach(function (c) { if (byCat[c.id]) cats.push({ id: c.id, name: c.name, count: byCat[c.id].length, locked: !!locked[c.id], icon: locked[c.id] ? 'lock' : null }); });
  }
  function listFor(c) {
    if (c.id === '_all') return all;
    if (c.id === '_search') return searchRes;
    if (c.id === '_fav' || c.id === '_recent') {
      var m = {}; all.forEach(function (x) { m[x.id] = x; });
      return (c.id === '_fav' ? Store.favs(pid, 'live') : Store.recents(pid)).map(function (id) { return m[id]; }).filter(Boolean);
    }
    if (c.locked) return [];
    return byCat[c.id] || [];
  }
  /* Changer de catégorie en maintenant ▲▼ : on attend que la sélection se pose avant de recharger la liste */
  var catT = null, pendingCat = null;
  function queueCat(c) { pendingCat = c; clearTimeout(catT); catT = setTimeout(flushCat, 160); }
  function flushCat() { clearTimeout(catT); if (pendingCat) { var c = pendingCat; pendingCat = null; showCat(c); } }
  function showCat(c, idx) {
    curCat = c; chList = listFor(c);
    if (idx == null) { idx = playing ? chList.indexOf(playing) : 0; if (idx < 0) idx = 0; }
    chanList.setItems(chList, idx);
    chanList.setSelected(playing ? chList.indexOf(playing) : -1);
    chanList.setEmpty(c.locked ? 'Catégorie protégée : appuyez sur OK et entrez le code parental.' : c.id === '_fav' ? 'Aucun favori. Ajoutez des chaînes avec le bouton « Favori ».' : c.id === '_recent' ? 'Les dernières chaînes regardées apparaîtront ici.' : c.id === '_search' ? 'Appuyez sur OK sur « Rechercher » pour saisir un nom.' : 'Aucune chaîne');
    catList.setSelected(cats.indexOf(c));
    q(s.el, '#chTitle').textContent = (c.id === '_search' && lastQuery ? 'Résultats « ' + lastQuery + ' »' : c.name) + ' · ' + chList.length;
    if (c.id !== '_search') Store.set('liveCat_' + pid, c.id);
  }
  function unlock(c) {
    App.askPin(function () {
      var ci = catList.index; build(rawCats, rawStreams);
      catList.setItems(cats, ci); showCat(cats[ci]); if (chList.length) setZone('chans');
    });
  }
  function setZone(z) {
    zone = z;
    catList.setActive(z === 'cats');
    chanList.setActive(z === 'chans');
    if (z === 'act') s.focusAct('fs', q(s.el, '#acts')); else s.blurAll();
  }
  function fit() { if (fs) Player.setRect(0, 0, 1920, 1080); else Player.fitEl(q(s.el, '#hole')); }
  function logoHtml(ch) { return '<b>' + U.esc(U.initials(ch.name)) + '</b>' + (ch.logo ? '<img src="' + U.esc(ch.logo) + '" onerror="this.style.display=\'none\'">' : ''); }
  function updateInfo(ch) {
    q(s.el, '#piLogo').innerHTML = logoHtml(ch);
    q(s.el, '#piName').textContent = ch.name;
    q(s.el, '#piNum').textContent = 'Chaîne ' + ch.num;
    q(s.el, '#oLogo').innerHTML = logoHtml(ch);
    q(s.el, '#oNum').textContent = ch.num;
    q(s.el, '#oName').textContent = ch.name;
    renderActs();
    renderEpg();
  }
  function renderActs() {
    var ch = playing; if (!ch) return;
    var fav = Store.isFav(pid, 'live', ch.id), cur = s.fEl && q(s.el, '#acts').contains(s.fEl) ? s.fEl.getAttribute('data-act') : null;
    q(s.el, '#acts').innerHTML = btn('fs', 'fullscreen', 'Plein écran', true) + btn('pp', livePaused ? 'play' : 'pause', livePaused ? 'Lecture' : 'Pause') +
      (ch.archive && P.catchupUrl ? btn('replay', 'replay', 'Replay') : '') + (P.epgDay ? btn('guide', 'guide', 'Guide TV') : '') +
      btn('fav', 'star', fav ? 'Retirer' : 'Favori');
    if (fav) q(s.el, '[data-act=fav]').classList.add('on');
    if (cur && zone === 'act') s.focusAct(cur, q(s.el, '#acts'));
  }
  function openGuide() {
    flushCat();
    App.go('guide', { list: chList.length ? chList : all, title: curCat ? curCat.name : '', current: playing,
      onPick: function (ch) { playing = ch; var i = chList.indexOf(ch); if (i >= 0) chanList.setIndex(i); chanList.setSelected(i); chanList.refresh(); updateInfo(ch); Store.pushRecent(pid, ch.id); } });
  }
  function openReplay() { if (playing && playing.archive) App.go('replay', { ch: playing }); }
  function renderEpg() {
    if (!playing) return;
    q(s.el, '#epg').innerHTML = epgHtml(playing._epg, true);
    q(s.el, '#oEpg').innerHTML = epgHtml(playing._epg, false);
  }
  function play(ch, keepRetry) {
    playing = ch;
    if (!keepRetry) { retries = 0; clearTimeout(retryT); }
    Store.set('liveCh_' + pid, ch.id);
    Store.pushRecent(pid, ch.id);
    chanList.setSelected(chList.indexOf(ch));
    chanList.refresh();
    q(s.el, '#holeMsg').classList.add('hidden');
    updateInfo(ch);
    fit();
    setPaused(false);
    lastTimeAt = Date.now(); bufSince = Date.now();
    Player.play(P.liveUrl(ch), { live: true });
    if (!ch._epg || Date.now() - (ch._epgT || 0) > 300000) {
      ch._epg = null; renderEpg();
      P.epg(ch).then(function (l) { ch._epg = l; ch._epgT = Date.now(); if (playing === ch) renderEpg(); })
        .catch(function () { ch._epg = []; if (playing === ch) renderEpg(); });
    }
  }
  function setPaused(v) {
    livePaused = v;
    q(s.el, '#lpz').classList[v ? 'remove' : 'add']('hidden');
    s.el.classList[v ? 'add' : 'remove']('paused');
    var b = q(s.el, '[data-act=pp]');
    if (b) b.innerHTML = U.icon(v ? 'play' : 'pause') + '<span>' + (v ? 'Lecture' : 'Pause') + '</span>';
    var o = q(s.el, '#oPP');
    if (o) o.innerHTML = U.icon(v ? 'play' : 'pause') + '<span>' + (v ? 'Lecture' : 'Pause') + '</span>';
    if (!v) hardPause = false;
  }
  /* Pause / reprise du direct. Après plus de 30 s de pause, on relance le flux pour revenir au direct. */
  function togglePauseLive(force) {
    if (!playing) return;
    if (force === 'play' && !livePaused) return;
    if (force === 'pause' && livePaused) return;
    if (!livePaused) {
      Player.togglePause();
      pausedAt = Date.now(); hardPause = false;
      setPaused(true);
      App.toast('Pause');
      /* Certains flux en direct refusent la pause : on coupe alors le flux et on le relance à la reprise */
      var ch = playing;
      setTimeout(function () {
        if (livePaused && playing === ch && !Player.isPaused()) { hardPause = true; Player.stop(); }
      }, 700);
    } else if (hardPause || Date.now() - pausedAt > 30000) {
      setPaused(false);
      fit();
      Player.play(P.liveUrl(playing), { live: true });
      App.toast('Retour au direct');
    } else {
      Player.togglePause();
      setPaused(false);
      App.toast('Lecture');
    }
    if (fs) showOsd();
  }
  function showOsd() {
    var o = q(s.el, '#osd'); o.classList.add('on');
    clearTimeout(osdT); osdT = setTimeout(function () { if (!livePaused) o.classList.remove('on'); }, 5000);
  }
  function enterFs() { if (!playing) return; fs = true; s.el.classList.add('fs'); fit(); showOsd(); }
  function exitFs() { closeFsl(); fs = false; s.el.classList.remove('fs'); q(s.el, '#osd').classList.remove('on'); fit(); setZone('chans'); }
  function zap(d) {
    var list = chList.indexOf(playing) >= 0 ? chList : all;
    if (!list.length) return;
    var i = list.indexOf(playing), ni = ((i < 0 ? 0 : i + d) + list.length) % list.length;
    if (list === chList) chanList.setIndex(ni);
    play(list[ni]);
    if (fs) showOsd();
  }
  function toggleFav(ch) {
    if (!ch) return;
    var on = Store.toggleFav(pid, 'live', ch.id);
    App.toast(on ? '★ Ajoutée aux favoris' : 'Retirée des favoris');
    cats[1].count = Store.favs(pid, 'live').length; catList.refresh();
    if (curCat && curCat.id === '_fav') showCat(curCat, Math.min(chanList.index, Math.max(0, listFor(curCat).length - 1)));
    else chanList.refresh();
    if (ch === playing) updateInfo(ch);
  }
  function digit(d) {
    numBuf = (numBuf + d).slice(-4);
    var nb = document.getElementById('numBox');
    nb.textContent = numBuf; nb.classList.remove('hidden');
    clearTimeout(numT);
    numT = setTimeout(function () {
      nb.classList.add('hidden');
      var n = Number(numBuf), ch = null; numBuf = '';
      for (var i = 0; i < all.length; i++) if (all[i].num === n) { ch = all[i]; break; }
      if (!ch) { App.toast('Chaîne ' + n + ' introuvable'); return; }
      if (chList.indexOf(ch) < 0) { catList.setIndex(2); showCat(cats[2]); }
      chanList.setIndex(chList.indexOf(ch));
      play(ch);
      if (fs) showOsd();
    }, 1500);
  }
  function doSearch() {
    App.prompt({ title: 'Rechercher une chaîne', value: lastQuery, placeholder: 'Nom de la chaîne', ok: 'Rechercher' }, function (v) {
      v = (v || '').trim(); if (!v) return;
      lastQuery = v;
      var n = U.norm(v);
      searchRes = all.filter(function (x) { return U.norm(x.name).indexOf(n) >= 0; }).slice(0, 1000);
      showCat(cats[0], 0);
      if (searchRes.length) setZone('chans'); else App.toast('Aucune chaîne trouvée');
    });
  }

  /* Reconnexion automatique quand une chaîne coupe ou se fige (5 essais) */
  var lastTimeAt = 0, bufSince = 0, wdI = null, okT = null, MAXR = 5;
  function reconnect(why) {
    if (!playing || livePaused) return;
    if (retries >= MAXR) {
      q(s.el, '#buf').classList.add('hidden');
      var m = q(s.el, '#holeMsg'); m.innerHTML = U.icon('info') + '<div>Flux indisponible</div>'; m.classList.remove('hidden');
      App.toast('Cette chaîne ne répond pas');
      return;
    }
    retries++;
    App.toast((why === 'fige' ? 'Image figée, reconnexion… (' : 'Reconnexion… (') + retries + '/' + MAXR + ')');
    clearTimeout(retryT);
    var ch = playing;
    q(s.el, '#buf').classList.remove('hidden');
    retryT = setTimeout(function () {
      retryT = null;
      if (playing === ch) { fit(); lastTimeAt = Date.now(); bufSince = Date.now(); Player.play(P.liveUrl(ch), { live: true }); }
    }, retries === 1 ? 300 : 1200 * (retries - 1));
  }
  /* Surveillance : chargement trop long ou image qui n'avance plus → reconnexion */
  function watchdog() {
    if (!playing || livePaused || retryT || !Player.isActive() || Player.isPaused()) return;
    var now = Date.now();
    if (bufSince && now - bufSince > 12000) { bufSince = 0; reconnect('fige'); return; }
    if (!bufSince && lastTimeAt && now - lastTimeAt > 9000) { lastTimeAt = now; reconnect('fige'); }
  }
  function handlers() {
    lastTimeAt = Date.now(); bufSince = 0;
    clearInterval(wdI); wdI = setInterval(watchdog, 2000);
    Player.setHandlers({
      buffering: function (b) {
        q(s.el, '#buf').classList[b ? 'remove' : 'add']('hidden');
        if (b) { if (!bufSince) bufSince = Date.now(); } else { bufSince = 0; lastTimeAt = Date.now(); }
      },
      time: function () { lastTimeAt = Date.now(); bufSince = 0; if (retries && !retryT && !okT) okT = setTimeout(function () { okT = null; if (Date.now() - lastTimeAt < 3000) retries = 0; }, 20000); },
      end: function () { reconnect(); },
      error: function () { reconnect(); }
    });
  }
  s.show = function () {
    handlers();
    App.loading('Chargement des chaînes…');
    Promise.all([P.liveCategories(), P.live()]).then(function (r) {
      App.loaded();
      build(r[0], r[1]);
      var lc = Store.get('liveCat_' + pid), ci = 2;
      cats.forEach(function (c, i) { if (c.id === lc) ci = i; });
      catList.setItems(cats, ci);
      showCat(cats[ci]);
      var lastId = params.playId || Store.get('liveCh_' + pid), last = null;
      all.forEach(function (x) { if (x.id === lastId) last = x; });
      if (params.playId && last && chList.indexOf(last) < 0) { catList.setIndex(2); showCat(cats[2]); }
      if (last) { var li = chList.indexOf(last); if (li >= 0) chanList.setIndex(li); play(last); }
      setZone(chList.length ? 'chans' : 'cats');
      epgI = setInterval(renderEpg, 30000);
    }).catch(function (e) {
      App.loaded();
      App.alert('Chargement impossible', 'Les chaînes n\'ont pas pu être chargées : ' + e.message, function () { App.back(); });
    });
  };
  s.pause = function () { clearTimeout(retryT); retryT = null; retries = 0; clearInterval(wdI); closeFsl(); };
  s.resume = function () {
    handlers();
    if (cats.length) { cats[1].count = Store.favs(pid, 'live').length; cats[3].count = Store.recents(pid).length; catList.refresh(); }
    if (playing) { setPaused(false); fit(); Player.play(P.liveUrl(playing), { live: true }); }
    if (fs) showOsd();
  };
  s.destroy = function () { Player.stop(); clearTimeout(retryT); clearInterval(wdI); clearInterval(epgI); clearTimeout(osdT); clearTimeout(numT); clearTimeout(catT); clearTimeout(fslT); };
  s.key = function (k) {
    if (k !== 'up' && k !== 'down' && k !== 'chup' && k !== 'chdown') flushCat();
    if (/^d\d$/.test(k)) { digit(k.charAt(1)); return true; }
    if (k === 'playpause') { togglePauseLive(); return true; }
    if (k === 'play' || k === 'pause') { togglePauseLive(k); return true; }
    if (fs && fsl) {
      armFsl();
      if (k === 'up' || k === 'down') fsList.move(k === 'up' ? -1 : 1);
      else if (k === 'chup' || k === 'chdown') fsList.page(k === 'chup' ? -1 : 1);
      else if (k === 'enter') {
        var pick = fsList.current();
        if (!pick || pick === playing) closeFsl();
        else {
          play(pick);
          var ci = chList.indexOf(pick); if (ci >= 0) chanList.setIndex(ci);
          fsList.setSelected(fsList.items.indexOf(pick)); fsList.refresh();
        }
      }
      else if (k === 'left') { closeFsl(); exitFs(); setZone('cats'); }
      else if (k === 'right' || k === 'back' || k === 'stop') closeFsl();
      else if (k === 'yellow') { toggleFav(fsList.current()); fsList.refresh(); }
      return true;
    }
    if (k === 'blue') { openGuide(); return true; }
    if (fs) {
      if (k === 'left') { openFsl(); return true; }
      if (k === 'green' || k === 'info') { openOptions(); return true; }
      if (k === 'red') { cycleAspect(); return true; }
      if (k === 'back' || k === 'stop') exitFs();
      else if (k === 'up' || k === 'chdown') zap(-1);
      else if (k === 'down' || k === 'chup') zap(1);
      else if (k === 'yellow') toggleFav(playing);
      else if (k === 'enter') togglePauseLive();
      else showOsd();
      return true;
    }
    if (k === 'yellow') { toggleFav(zone === 'chans' ? chanList.current() : playing); return true; }
    if (zone === 'cats') {
      if (k === 'up' || k === 'down') { catList.move(k === 'up' ? -1 : 1); return true; }
      if (k === 'chup' || k === 'chdown') { catList.page(k === 'chup' ? -1 : 1); return true; }
      if (k === 'right') { if (chList.length) setZone('chans'); return true; }
      if (k === 'enter') { var cc = catList.current(); if (cc.id === '_search') doSearch(); else if (cc.locked) unlock(cc); else if (chList.length) setZone('chans'); return true; }
      return k !== 'back' && k !== 'left' ? false : (k === 'left');
    }
    if (zone === 'chans') {
      if (k === 'up' || k === 'down') { chanList.move(k === 'up' ? -1 : 1); return true; }
      if (k === 'chup' || k === 'chdown') { chanList.page(k === 'chup' ? -1 : 1); return true; }
      if (k === 'left') { setZone('cats'); return true; }
      if (k === 'right') { if (playing) setZone('act'); return true; }
      if (k === 'enter') { var ch = chanList.current(); if (ch) { if (ch === playing) enterFs(); else play(ch); } return true; }
      if (k === 'info') { enterFs(); return true; }
      return false;
    }
    if (zone === 'act') {
      if (k === 'left') { if (!s.navigate('left', q(s.el, '#acts'))) setZone('chans'); return true; }
      if (k === 'right') { s.navigate('right', q(s.el, '#acts')); return true; }
      if (k === 'up' || k === 'down') return true;
      if (k === 'back') { setZone('chans'); return true; }
      if (k === 'enter' && s.fEl) {
        var a = s.fEl.getAttribute('data-act');
        if (a === 'fs') enterFs(); else if (a === 'pp') togglePauseLive(); else if (a === 'replay') openReplay(); else if (a === 'guide') openGuide(); else toggleFav(playing);
        return true;
      }
      if (k === 'chup' || k === 'chdown') { zap(k === 'chup' ? 1 : -1); return true; }
    }
    return false;
  };
  /* Toucher (téléphone / tablette) */
  s.tapList = function (L, idx) {
    if (L === fsList) { fsList.setIndex(idx); armFsl(); s.key('enter'); return true; }
    if (L === catList) {
      catList.setIndex(idx); pendingCat = null; showCat(cats[idx]);
      if (cats[idx].id === '_search') { setZone('cats'); doSearch(); }
      else if (cats[idx].locked) { setZone('cats'); unlock(cats[idx]); }
      else setZone(chList.length ? 'chans' : 'cats');
      return true;
    }
    if (L === chanList) { chanList.setIndex(idx); setZone('chans'); s.key('enter'); return true; }
    return false;
  };
  s.tapEl = function (el) {
    if (q(s.el, '#acts').contains(el)) { setZone('act'); s.focus(el); s.key('enter'); return true; }
    return false;
  };
  s.tap = function (x, y, el) {
    if (fs) {
      if (fsl) { if (x > 640) closeFsl(); return true; }
      if (x < 480) { openFsl(); return true; }
      if (el && el.closest && el.closest('#oPP')) { togglePauseLive(); return true; }
      if (el && el.closest && el.closest('#oOpt')) { openOptions(); return true; }
      if (q(s.el, '#osd').classList.contains('on')) togglePauseLive(); else showOsd();
      return true;
    }
    if (el && el.closest && el.closest('#hole') && playing) { enterFs(); return true; }
    return false;
  };
  return s;
};

/* ===================== Films / Séries (grille) ===================== */
Screens.vod = function (params) {
  var sec = params.section, isMov = sec === 'movies', P = App.provider, pid = App.pid;
  var s = {}, cats = [], byCat = {}, all = [], map = {}, items = [], curCat = null, zone = 'grid', searchRes = [], lastQuery = '', rawC = [], rawL = [];
  s.el = mkScreen('scr-vod', header(isMov ? 'Films' : 'Séries') +
    '<div class="col cats"><div class="col-h">Catégories</div><div class="lst" id="vc"></div></div>' +
    '<div class="grid-h"><span id="gt"></span><span class="gc" id="gc"></span></div><div class="grid" id="grid"></div>');

  var catList = VList(q(s.el, '#vc'), {
    rows: 12, itemHeight: 72,
    render: function (c) { return '<div class="cat-row">' + (c.icon ? U.icon(c.icon) : '') + '<span class="nm">' + U.esc(c.name) + '</span>' + (c.count != null ? '<span class="cnt">' + c.count + '</span>' : '') + '</div>'; },
    onFocus: function (c) { queueCat(c); }
  });
  var grid = VGrid(q(s.el, '#grid'), {
    cols: 6, rows: 3, fullRows: 2, empty: 'Aucun contenu dans cette catégorie',
    render: function (it) {
      var pr = isMov ? Store.progress(pid, 'm' + it.id) : null;
      var pct = pr && pr.d ? Math.min(100, pr.p / pr.d * 100) : 0;
      return '<div class="poster">' + posterHtml(it.poster, it.name) +
        (it.rating > 0 && it.rating <= 10 ? '<span class="rt">' + U.icon('star') + it.rating.toFixed(1) + '</span>' : '') +
        (Store.isFav(pid, sec, it.id) ? '<span class="fv">' + U.icon('star') + '</span>' : '') +
        (pct > 1 ? '<span class="pb"><i style="width:' + pct + '%"></i></span>' : '') + '</div><div class="ttl">' + U.esc(it.name) + '</div>';
    }
  });

  function hist() {
    return Store.history(pid).filter(function (h) {
      if (isMov) return h.kind === 'movie' && !(h.dur && h.pos >= h.dur * 0.95);
      return h.kind === 'series';
    }).map(function (h) { return map[h.id] || h; });
  }
  function listFor(c) {
    if (c.id === '_all') return all;
    if (c.id === '_search') return searchRes;
    if (c.id === '_cont') return hist();
    if (c.id === '_fav') return Store.favs(pid, sec).map(function (id) { return map[id]; }).filter(Boolean);
    if (c.id === '_new') return all.slice().sort(function (a, b) { return b.added - a.added; }).slice(0, 120);
    if (c.locked) return [];
    return byCat[c.id] || [];
  }
  function build(cl, list) {
    rawC = cl; rawL = list;
    var mode = Store.settings().adult, hidden = {}, locked = {};
    var vis = cl.filter(function (c) {
      if (Api.isAdult(c.name)) {
        if (mode === 'hide') { hidden[c.id] = 1; return false; }
        if (mode === 'pin' && !App.pinOk) locked[c.id] = 1;
      }
      return true;
    });
    all = list.filter(function (x) { return !hidden[x.cat] && !locked[x.cat]; });
    byCat = {}; map = {};
    list.forEach(function (x) { if (!hidden[x.cat]) { map[x.id] = x; (byCat[x.cat] = byCat[x.cat] || []).push(x); } });
    cats = [{ id: '_search', name: 'Rechercher', icon: 'search' }, { id: '_cont', name: 'Continuer à regarder', icon: 'history' },
      { id: '_fav', name: 'Favoris', icon: 'star' }];
    if (all.some(function (x) { return x.added > 0; })) cats.push({ id: '_new', name: 'Ajoutés récemment', icon: 'add' });
    cats.push({ id: '_all', name: isMov ? 'Tous les films' : 'Toutes les séries', icon: isMov ? 'movie' : 'series', count: all.length });
    vis.forEach(function (c) { if (byCat[c.id]) cats.push({ id: c.id, name: c.name, count: byCat[c.id].length, locked: !!locked[c.id], icon: locked[c.id] ? 'lock' : null }); });
    counts();
  }
  function counts() {
    cats.forEach(function (c) { if (c.id === '_fav' || c.id === '_cont') c.count = listFor(c).length; });
  }
  /* Changer de catégorie en maintenant ▲▼ : on attend que la sélection se pose avant de recharger la liste */
  var catT = null, pendingCat = null;
  function queueCat(c) { pendingCat = c; clearTimeout(catT); catT = setTimeout(flushCat, 160); }
  function flushCat() { clearTimeout(catT); if (pendingCat) { var c = pendingCat; pendingCat = null; showCat(c); } }
  function showCat(c, idx) {
    curCat = c; items = listFor(c);
    grid.setItems(items, idx || 0);
    grid.setEmpty(c.locked ? 'Catégorie protégée : appuyez sur OK et entrez le code parental.' : c.id === '_search' ? 'Appuyez sur OK sur « Rechercher » pour saisir un titre.' : c.id === '_fav' ? 'Aucun favori pour l\'instant.' : c.id === '_cont' ? 'Rien en cours de lecture.' : 'Aucun contenu dans cette catégorie');
    catList.setSelected(cats.indexOf(c));
    q(s.el, '#gt').textContent = c.id === '_search' && lastQuery ? 'Résultats « ' + lastQuery + ' »' : c.name;
    q(s.el, '#gc').textContent = items.length + (isMov ? ' film' : ' série') + (items.length > 1 ? 's' : '');
    if (c.id !== '_search') Store.set(sec + 'Cat_' + pid, c.id);
  }
  function setZone(z) { zone = z; catList.setActive(z === 'cats'); grid.setActive(z === 'grid'); }
  function open(it) { App.go(isMov ? 'movie' : 'serie', { item: it }); }
  function doSearch() {
    App.prompt({ title: isMov ? 'Rechercher un film' : 'Rechercher une série', value: lastQuery, placeholder: 'Titre', ok: 'Rechercher' }, function (v) {
      v = (v || '').trim(); if (!v) return;
      lastQuery = v;
      var n = U.norm(v);
      searchRes = all.filter(function (x) { return U.norm(x.name).indexOf(n) >= 0; }).slice(0, 600);
      showCat(cats[0]);
      if (searchRes.length) setZone('grid'); else App.toast('Aucun résultat');
    });
  }

  s.show = function () {
    App.loading(isMov ? 'Chargement des films…' : 'Chargement des séries…');
    Promise.all(isMov ? [P.vodCategories(), P.vod()] : [P.seriesCategories(), P.series()]).then(function (r) {
      App.loaded();
      build(r[0], r[1]);
      var lc = Store.get(sec + 'Cat_' + pid), ci = -1;
      cats.forEach(function (c, i) { if (c.id === lc) ci = i; if (ci < 0 && c.id === '_all') ci = i; });
      catList.setItems(cats, ci);
      showCat(cats[ci]);
      setZone(items.length ? 'grid' : 'cats');
    }).catch(function (e) {
      App.loaded();
      App.alert('Chargement impossible', e.message, function () { App.back(); });
    });
  };
  s.resume = function () {
    counts(); catList.refresh();
    if (curCat && (curCat.id === '_fav' || curCat.id === '_cont')) showCat(curCat, Math.min(grid.index, Math.max(0, listFor(curCat).length - 1)));
    else grid.refresh();
  };
  s.key = function (k) {
    if (k !== 'up' && k !== 'down' && k !== 'chup' && k !== 'chdown') flushCat();
    if (zone === 'cats') {
      if (k === 'up' || k === 'down') { catList.move(k === 'up' ? -1 : 1); return true; }
      if (k === 'chup' || k === 'chdown') { catList.page(k === 'chup' ? -1 : 1); return true; }
      if (k === 'right') { if (items.length) setZone('grid'); return true; }
      if (k === 'enter') {
        var cc = catList.current();
        if (cc.id === '_search') doSearch();
        else if (cc.locked) App.askPin(function () { var ci = catList.index; build(rawC, rawL); catList.setItems(cats, ci); showCat(cats[ci]); if (items.length) setZone('grid'); });
        else if (items.length) setZone('grid');
        return true;
      }
      return k === 'left';
    }
    if (k === 'left') { if (!grid.move(-1, 0)) setZone('cats'); return true; }
    if (k === 'right') { grid.move(1, 0); return true; }
    if (k === 'up') { grid.move(0, -1); return true; }
    if (k === 'down') { grid.move(0, 1); return true; }
    if (k === 'chup' || k === 'chdown') { grid.move(0, k === 'chup' ? -2 : 2); return true; }
    if (k === 'enter') { var it = grid.current(); if (it) open(it); return true; }
    if (k === 'yellow') {
      var c = grid.current(); if (!c) return true;
      App.toast(Store.toggleFav(pid, sec, c.id) ? '★ Ajouté aux favoris' : 'Retiré des favoris');
      s.resume(); return true;
    }
    if (k === 'back') { setZone('cats'); return true; }
    return false;
  };
  s.tapList = function (L, idx) {
    if (L === catList) {
      catList.setIndex(idx); pendingCat = null; showCat(cats[idx]);
      setZone('cats'); if (cats[idx].id === '_search' || cats[idx].locked) s.key('enter');
      return true;
    }
    if (L === grid) { grid.setIndex(idx); setZone('grid'); var it = grid.current(); if (it) open(it); return true; }
    return false;
  };
  return s;
};

/* ===================== Fiche film ===================== */
Screens.movie = function (params) {
  var it = params.item, P = App.provider, pid = App.pid, s = withSpatial({}), d = null;
  s.el = mkScreen('scr-det', '<div class="det-bg" id="bg"></div><div class="det-shade"></div>' + header('') + '<div class="det" id="det"></div>');
  function merged() {
    var o = {}, k;
    for (k in it) o[k] = it[k];
    if (d) for (k in d) if (d[k]) o[k] = d[k];
    return o;
  }
  function render(keep) {
    var m = merged(), act = keep && s.fEl ? s.fEl.getAttribute('data-act') : null;
    var pr = Store.progress(pid, 'm' + it.id), resume = pr && pr.p > 30 && pr.p < pr.d * 0.95;
    var meta = [];
    if (m.year) meta.push(m.year);
    if (m.duration) meta.push(U.fmtDuration(m.duration));
    if (m.rating > 0 && m.rating <= 10) meta.push('<span class="star">' + U.icon('star') + Number(m.rating).toFixed(1) + '</span>');
    var genres = String(m.genre || '').split(/[,\/]/).map(U.clean).filter(Boolean).slice(0, 4);
    var fav = Store.isFav(pid, 'movies', it.id);
    q(s.el, '#bg').style.backgroundImage = m.backdrop || m.poster ? 'url("' + (m.backdrop || m.poster) + '")' : 'none';
    q(s.el, '#det').innerHTML = '<div class="det-poster">' + posterHtml(m.poster, m.name) + '</div><div class="det-info">' +
      '<h1>' + U.esc(m.name) + '</h1><div class="det-meta">' + meta.join('<i>•</i>') + '</div>' +
      (genres.length ? '<div class="pills">' + genres.map(function (g) { return '<span>' + U.esc(g) + '</span>'; }).join('') + '</div>' : '') +
      (m.plot ? '<div class="det-plot">' + U.esc(m.plot) + '</div>' : '') +
      (m.director ? '<div class="det-cred"><b>Réalisation :</b> ' + U.esc(m.director) + '</div>' : '') +
      (m.cast ? '<div class="det-cred"><b>Avec :</b> ' + U.esc(m.cast) + '</div>' : '') +
      (resume ? '<div class="det-prog"><div class="prog"><i style="width:' + (pr.p / pr.d * 100) + '%"></i></div><span>' + U.fmtTime(pr.p) + ' / ' + U.fmtTime(pr.d) + '</span></div>' : '') +
      '<div class="det-actions">' + (resume ? btn('resume', 'play', 'Reprendre', true) + btn('play', 'replay', 'Depuis le début') : btn('play', 'play', 'Lecture', true)) +
      btn('fav', 'star', fav ? 'Retirer des favoris' : 'Ajouter aux favoris') + '</div></div>';
    if (fav) q(s.el, '[data-act=fav]').classList.add('on');
    s.fEl = null;
    s.focusAct(act || (resume ? 'resume' : 'play'));
  }
  function play(from) {
    var m = merged();
    App.go('player', { kind: 'movie', item: { id: it.id, name: m.name, poster: m.poster, ext: it.ext, url: it.url }, startAt: from });
  }
  s.show = function () {
    render();
    P.vodInfo(it.id).then(function (info) { d = info; render(true); }).catch(function () {});
  };
  s.resume = function () { render(true); };
  s.key = function (k) {
    if (isNav(k)) { s.navigate(k); return true; }
    if (k === 'play' || k === 'playpause') { play(0); return true; }
    if (k !== 'enter' || !s.fEl) return false;
    var a = s.fEl.getAttribute('data-act');
    if (a === 'play') play(0);
    else if (a === 'resume') play((Store.progress(pid, 'm' + it.id) || {}).p || 0);
    else if (a === 'fav') { App.toast(Store.toggleFav(pid, 'movies', it.id) ? '★ Ajouté aux favoris' : 'Retiré des favoris'); render(true); }
    return true;
  };
  return s;
};

/* ===================== Fiche série ===================== */
Screens.serie = function (params) {
  var it = params.item, P = App.provider, pid = App.pid, s = withSpatial({}), d = null, sIdx = 0, zone = 'btns';
  s.el = mkScreen('scr-det scr-ser', '<div class="det-bg" id="bg"></div><div class="det-shade"></div>' + header('') +
    '<div class="ser"><div class="det-poster" id="sp"></div><div class="ser-right"><h1 id="sn"></h1><div class="det-meta" id="sm"></div>' +
    '<div class="det-plot sm" id="spl"></div><div class="det-actions" id="sa"></div>' +
    '<div class="tabs" id="tabs"><div class="tabs-in" id="tabsIn"></div></div><div class="eps" id="eps"></div></div></div>');

  var epList = VList(q(s.el, '#eps'), {
    rows: 4, itemHeight: 104, empty: 'Chargement des épisodes…',
    render: function (e) {
      var pr = Store.progress(pid, 'e' + e.id), pct = pr && pr.d ? Math.min(100, pr.p / pr.d * 100) : 0, seen = pct >= 92;
      var t = e.title && !/^(episode|épisode)\s*\d+$/i.test(e.title) ? e.title : '';
      return '<div class="ep-row"><span class="ep-th">' + (e.poster ? '<img src="' + U.esc(e.poster) + '" onerror="this.style.display=\'none\'">' : '') + '<b>' + e.num + '</b></span>' +
        '<span class="ep-tx"><span class="ep-t">Épisode ' + e.num + (t ? ' · ' + U.esc(t) : '') + '</span>' +
        '<span class="ep-m">' + (e.duration ? U.fmtDuration(e.duration) : '') + (seen ? '<em>' + U.icon('check') + 'Vu</em>' : pct > 1 ? '<em>En cours</em>' : '') + '</span>' +
        (pct > 1 && !seen ? '<span class="prog"><i style="width:' + pct + '%"></i></span>' : '') + '</span></div>';
    }
  });
  function lastEntry() { return Store.history(pid).filter(function (h) { return h.kind === 'series' && String(h.id) === String(it.id); })[0]; }
  function seasons() { return (d && d.seasons) || []; }
  function locate(epId) {
    var ss = seasons();
    for (var i = 0; i < ss.length; i++) for (var j = 0; j < ss[i].episodes.length; j++) if (ss[i].episodes[j].id === epId) return { s: i, e: j };
    return null;
  }
  function renderTop() {
    var m = d || it, name = (d && d.name) || it.name, poster = (d && d.poster) || it.poster;
    q(s.el, '#sp').innerHTML = posterHtml(poster, name);
    q(s.el, '#sn').textContent = name;
    var meta = [];
    if (m.year) meta.push(m.year);
    if (seasons().length) meta.push(seasons().length + ' saison' + (seasons().length > 1 ? 's' : ''));
    if (m.genre) meta.push(U.esc(m.genre));
    if (m.rating > 0 && m.rating <= 10) meta.push('<span class="star">' + U.icon('star') + Number(m.rating).toFixed(1) + '</span>');
    q(s.el, '#sm').innerHTML = meta.join('<i>•</i>');
    q(s.el, '#spl').textContent = (d && d.plot) || it.plot || '';
    var bg = (d && (d.backdrop || d.poster)) || it.poster;
    q(s.el, '#bg').style.backgroundImage = bg ? 'url("' + bg + '")' : 'none';
    renderBtns();
  }
  function renderBtns() {
    var act = zone === 'btns' && s.fEl ? s.fEl.getAttribute('data-act') : null;
    var h = lastEntry(), loc = h && h.epId ? locate(h.epId) : null;
    var fav = Store.isFav(pid, 'series', it.id);
    var label = loc ? 'Reprendre S' + seasons()[loc.s].num + ' · É' + seasons()[loc.s].episodes[loc.e].num : 'Lecture S1 · É1';
    q(s.el, '#sa').innerHTML = (seasons().length ? btn('resume', 'play', label, true) : '') + btn('fav', 'star', fav ? 'Retirer des favoris' : 'Ajouter aux favoris');
    if (fav) q(s.el, '#sa [data-act=fav]').classList.add('on');
    if (zone === 'btns') { s.fEl = null; s.focusAct(act || 'resume', q(s.el, '#sa')); }
  }
  function renderTabs() {
    var tin = q(s.el, '#tabsIn');
    tin.innerHTML = seasons().map(function (se, i) {
      return '<div class="tab' + (i === sIdx ? ' on' : '') + (i === sIdx && zone === 'tabs' ? ' focus' : '') + '" data-season="' + i + '">Saison ' + se.num + '</div>';
    }).join('');
    var t = tin.children[sIdx], box = q(s.el, '#tabs');
    if (t) {
      if (t.offsetLeft + t.offsetWidth > box.scrollLeft + box.clientWidth) box.scrollLeft = t.offsetLeft + t.offsetWidth - box.clientWidth + 20;
      if (t.offsetLeft < box.scrollLeft) box.scrollLeft = Math.max(0, t.offsetLeft - 20);
    }
  }
  function showSeason(i, epIdx) {
    sIdx = i; renderTabs();
    var se = seasons()[i];
    epList.setItems(se ? se.episodes : [], epIdx || 0);
    epList.setEmpty('Aucun épisode');
  }
  function setZone(z) {
    zone = z;
    epList.setActive(z === 'eps');
    if (z === 'btns') s.focusAct('resume', q(s.el, '#sa')); else s.blurAll();
    renderTabs();
  }
  function playEp(si, ei, from) {
    App.go('player', { kind: 'episode', series: { id: it.id, name: (d && d.name) || it.name, poster: (d && d.poster) || it.poster }, seasons: seasons(), s: si, e: ei, startAt: from || 0 });
  }
  function resumePlay() {
    var h = lastEntry(), loc = h && h.epId ? locate(h.epId) : null;
    if (!loc) { if (seasons().length) playEp(0, 0, 0); return; }
    var ep = seasons()[loc.s].episodes[loc.e], pr = Store.progress(pid, 'e' + ep.id);
    if (pr && pr.d && pr.p >= pr.d * 0.92) {
      var ns = loc.s, ne = loc.e + 1;
      if (ne >= seasons()[ns].episodes.length) { ns++; ne = 0; }
      if (ns < seasons().length) { playEp(ns, ne, 0); return; }
    }
    playEp(loc.s, loc.e, pr ? pr.p : 0);
  }
  s.show = function () {
    renderTop();
    App.loading('Chargement de la série…');
    P.seriesInfo(it.id).then(function (info) {
      App.loaded(); d = info;
      var h = lastEntry(), loc = h && h.epId ? locate(h.epId) : null;
      renderTop();
      showSeason(loc ? loc.s : 0, loc ? loc.e : 0);
      if (!seasons().length) epList.setEmpty('Aucun épisode disponible');
    }).catch(function (e) {
      App.loaded(); epList.setEmpty('Impossible de charger les épisodes : ' + e.message);
    });
  };
  s.resume = function () { renderBtns(); epList.refresh(); };
  s.key = function (k) {
    if (zone === 'btns') {
      if (k === 'left' || k === 'right') { s.navigate(k, q(s.el, '#sa')); return true; }
      if (k === 'down') { if (seasons().length) setZone('tabs'); return true; }
      if (k === 'up') return true;
      if (k === 'enter' && s.fEl) {
        if (s.fEl.getAttribute('data-act') === 'resume') resumePlay();
        else { App.toast(Store.toggleFav(pid, 'series', it.id) ? '★ Ajoutée aux favoris' : 'Retirée des favoris'); renderBtns(); }
        return true;
      }
      return false;
    }
    if (zone === 'tabs') {
      if (k === 'left' && sIdx > 0) { showSeason(sIdx - 1); return true; }
      if (k === 'right' && sIdx < seasons().length - 1) { showSeason(sIdx + 1); return true; }
      if (k === 'up') { setZone('btns'); return true; }
      if (k === 'down' || k === 'enter') { if (epList.items.length) setZone('eps'); return true; }
      if (k === 'back') { setZone('btns'); return true; }
      return true;
    }
    if (zone === 'eps') {
      if (k === 'up') { if (!epList.move(-1)) setZone('tabs'); return true; }
      if (k === 'down') { epList.move(1); return true; }
      if (k === 'chup' || k === 'chdown') { epList.page(k === 'chup' ? -1 : 1); return true; }
      if (k === 'enter') {
        var ep = epList.current(); if (!ep) return true;
        var pr = Store.progress(pid, 'e' + ep.id);
        playEp(sIdx, epList.index, pr && pr.p < pr.d * 0.92 ? pr.p : 0);
        return true;
      }
      if (k === 'left' || k === 'right') return true;
      if (k === 'back') { setZone('tabs'); return true; }
    }
    return false;
  };
  s.tapList = function (L, idx) {
    if (L === epList) { epList.setIndex(idx); setZone('eps'); s.key('enter'); return true; }
    return false;
  };
  s.tapEl = function (el) {
    var t = el.closest && el.closest('[data-season]');
    if (t) { showSeason(Number(t.getAttribute('data-season'))); setZone('tabs'); return true; }
    if (q(s.el, '#sa').contains(el)) { setZone('btns'); s.focus(el); s.key('enter'); return true; }
    return false;
  };
  return s;
};

/* ===================== Lecteur plein écran (films / épisodes) ===================== */
Screens.player = function (p) {
  var s = {}, P = App.provider, pid = App.pid;
  var cur = null, osdT = null, saveT = 0, dur = 0, pos = 0, seekTarget = null, seekT = null, paused = false;
  s.el = mkScreen('scr-player', '<div class="pl-top"><div class="pl-title" id="pt"></div><div class="pl-sub" id="ps"></div><div class="pl-opt" id="popt">' + U.icon('tune') + '<span>Langue · Sous-titres · Format</span></div></div>' +
    '<div class="pl-center"><div class="buf hidden" id="pbuf"><div class="spinner"></div></div><div class="pl-state hidden" id="pst">' + U.icon('pause') + '</div></div>' +
    '<div class="pl-bot"><div class="pl-seek hidden" id="psk"></div><div class="pl-bar"><div class="pl-fill" id="pf"></div><div class="pl-knob" id="pk"></div></div>' +
    '<div class="pl-times"><span id="pc">0:00</span><span class="pl-hint">OK Pause · ◀ ▶ −/+10 s · ▲ Langue et sous-titres · ↩ Quitter</span><span id="pd">0:00</span></div></div>');

  function setup() {
    if (p.kind === 'url') {
      cur = { url: p.url, key: null, title: p.title || '', sub: p.sub || '', hist: null };
    } else if (p.kind === 'movie') {
      cur = { url: P.vodUrl(p.item), key: 'm' + p.item.id, title: p.item.name, sub: '',
        hist: { kind: 'movie', id: p.item.id, name: p.item.name, poster: p.item.poster, ext: p.item.ext, url: p.item.url } };
    } else {
      var se = p.seasons[p.s], ep = se.episodes[p.e];
      var t = ep.title && !/^(episode|épisode)\s*\d+$/i.test(ep.title) && ep.title.indexOf(p.series.name) < 0 ? ' · ' + ep.title : '';
      cur = { url: P.episodeUrl(ep), key: 'e' + ep.id, title: p.series.name, sub: 'Saison ' + se.num + ' · Épisode ' + ep.num + t,
        hist: { kind: 'series', id: p.series.id, name: p.series.name, poster: p.series.poster, epId: ep.id, sNum: se.num, eNum: ep.num } };
    }
    q(s.el, '#pt').textContent = cur.title;
    q(s.el, '#ps').textContent = cur.sub;
    dur = 0; pos = 0;
  }
  function start(at) {
    paused = false; q(s.el, '#pst').classList.add('hidden');
    Player.setRect(0, 0, 1920, 1080);
    Player.play(cur.url, { startAt: at });
    pos = at || 0; drawBar(); showOsd();
    if (cur.hist) Store.pushHistory(pid, cur.hist);
  }
  function save() {
    if (cur && cur.key && dur > 0 && pos > 0) {
      Store.saveProgress(pid, cur.key, pos, dur);
      var h = cur.hist; h.pos = pos; h.dur = dur; Store.pushHistory(pid, h);
    }
    saveT = Date.now();
  }
  function drawBar() {
    var t = seekTarget != null ? seekTarget : pos, pct = dur ? U.clamp(t / dur * 100, 0, 100) : 0;
    q(s.el, '#pf').style.width = pct + '%';
    q(s.el, '#pk').style.left = pct + '%';
    q(s.el, '#pc').textContent = U.fmtTime(t);
    q(s.el, '#pd').textContent = dur ? U.fmtTime(dur) : '--:--';
    var sk = q(s.el, '#psk');
    if (seekTarget != null) { sk.textContent = (seekTarget >= pos ? '⏩ ' : '⏪ ') + U.fmtTime(seekTarget); sk.style.left = pct + '%'; sk.classList.remove('hidden'); }
    else sk.classList.add('hidden');
  }
  function showOsd() {
    s.el.classList.add('osd-on');
    clearTimeout(osdT);
    osdT = setTimeout(function () { if (!paused && seekTarget == null) s.el.classList.remove('osd-on'); }, 4000);
  }
  function seek(delta) {
    if (!dur) dur = Player.duration();
    if (!dur) { showOsd(); return; }
    if (seekTarget == null) seekTarget = pos;
    seekTarget = U.clamp(seekTarget + delta, 0, Math.max(0, dur - 3));
    drawBar(); showOsd();
    clearTimeout(seekT);
    seekT = setTimeout(function () { Player.seekTo(seekTarget); pos = seekTarget; seekTarget = null; drawBar(); showOsd(); }, 700);
  }
  function togglePause() {
    paused = Player.togglePause();
    q(s.el, '#pst').innerHTML = U.icon(paused ? 'pause' : 'play');
    q(s.el, '#pst').classList[paused ? 'remove' : 'add']('hidden');
    showOsd();
    if (paused) save();
  }
  function nextEp() {
    if (p.kind !== 'episode') return null;
    var si = p.s, ei = p.e + 1;
    if (ei >= p.seasons[si].episodes.length) { si++; ei = 0; }
    return si < p.seasons.length ? { s: si, e: ei } : null;
  }
  function exit() { save(); App.back(); }

  /* Films / séries : reprise automatique si la lecture se bloque (3 essais) */
  var vRetry = 0, vBufSince = 0, vLastT = 0, vWd = null, vRT = null, vOk = null;
  function vResume(why) {
    if (vRT) return true;
    if (vRetry >= 3) return false;
    vRetry++; App.toast('Reconnexion… (' + vRetry + '/3)');
    q(s.el, '#pbuf').classList.remove('hidden');
    vRT = setTimeout(function () { vRT = null; vBufSince = Date.now(); vLastT = Date.now(); start(Math.max(0, pos - 2)); }, 600 * vRetry);
    return true;
  }
  function vWatch() {
    if (vRT || paused || !Player.isActive() || Player.isPaused() || seekTarget != null) return;
    var now = Date.now();
    if (vBufSince && now - vBufSince > 15000) { vBufSince = 0; vResume('fige'); }
    else if (!vBufSince && vLastT && now - vLastT > 12000) { vLastT = now; vResume('fige'); }
  }
  s.show = function () {
    setup();
    clearInterval(vWd); vWd = setInterval(vWatch, 2000); vLastT = Date.now(); vBufSince = Date.now();
    Player.setHandlers({
      time: function (t) {
        vLastT = Date.now(); vBufSince = 0; if (vRetry && !vOk) vOk = setTimeout(function () { vOk = null; if (Date.now() - vLastT < 3000) vRetry = 0; }, 20000);
        pos = t; var d2 = Player.duration(); if (d2) dur = d2;
        if (seekTarget == null) drawBar();
        if (Date.now() - saveT > 10000) save();
      },
      buffering: function (b) { q(s.el, '#pbuf').classList[b ? 'remove' : 'add']('hidden'); if (b) { if (!vBufSince) vBufSince = Date.now(); } else { vBufSince = 0; vLastT = Date.now(); } },
      end: function () {
        if (dur && pos < dur - 60 && vResume('fin')) return;   /* coupure avant la fin : on reprend */
        if (dur && cur.key) Store.saveProgress(pid, cur.key, dur, dur);
        var n = nextEp();
        if (n) { App.toast('Épisode suivant…'); p.s = n.s; p.e = n.e; setup(); start(0); }
        else App.back();
      },
      error: function (msg) {
        if (pos > 5 && vResume('erreur')) return;
        q(s.el, '#pbuf').classList.add('hidden');
        App.dialog({ title: 'Lecture impossible', msg: 'Ce contenu ne peut pas être lu pour le moment (' + msg + ').', buttons: [
          { label: 'Réessayer', primary: true, fn: function () { start(pos); } },
          { label: 'Retour', fn: function () { App.back(); } }], onCancel: function () { App.back(); } });
      }
    });
    start(p.startAt || 0);
  };
  s.destroy = function () { clearTimeout(osdT); clearTimeout(seekT); clearInterval(vWd); clearTimeout(vRT); Player.stop(); };
  s.key = function (k) {
    if (k === 'enter' || k === 'playpause') togglePause();
    else if (k === 'play') { if (paused) togglePause(); }
    else if (k === 'pause') { if (!paused) togglePause(); }
    else if (k === 'left') seek(-10);
    else if (k === 'right') seek(10);
    else if (k === 'rw') seek(-30);
    else if (k === 'ff') seek(30);
    else if (k === 'back' || k === 'stop') exit();
    else if (k === 'chup' && nextEp()) { save(); var n = nextEp(); p.s = n.s; p.e = n.e; setup(); start(0); }
    else if (k === 'up' || k === 'green' || k === 'info') openOptions();
    else if (k === 'red') cycleAspect();
    else showOsd();
    return true;
  };
  s.tap = function (x, y, el) {
    if (el && el.closest && el.closest('#popt')) { openOptions(); return true; }
    var bar = el && el.closest && el.closest('.pl-bar');
    if (bar && dur) {
      var r = bar.getBoundingClientRect(), sc = App.scale || 1, fx = (x * sc + q(document, '#stage').getBoundingClientRect().left - r.left) / r.width;
      showOsd(); seek(Math.max(0, Math.min(1, fx)) * dur - pos); return true;
    }
    if (s.el.classList.contains('osd-on')) togglePause(); else showOsd();
    return true;
  };
  return s;
};

/* ===================== Bouton « Mettre à jour » : vérifie tout de suite et applique ===================== */
var updBusy = false;
function updCmp(x, y) {
  x = String(x || '0').split('.'); y = String(y || '0').split('.');
  for (var i = 0; i < Math.max(x.length, y.length); i++) { var p = parseInt(x[i] || 0, 10) || 0, q = parseInt(y[i] || 0, 10) || 0; if (p !== q) return p > q ? 1 : -1; }
  return 0;
}
function updGet(url, done) {
  var x = new XMLHttpRequest();
  try {
    x.open('GET', url + '?t=' + Date.now(), true); x.timeout = 25000;
    x.onload = function () { var j = null; if (x.status === 200) { try { j = JSON.parse(x.responseText); } catch (e) {} } done(j); };
    x.onerror = x.ontimeout = function () { done(null); };
    x.send();
  } catch (e) { done(null); }
}
function checkUpdate() {
  if (updBusy) return;
  var B = window.KMSBoot || {}, base = B.base || 'https://vander185.github.io/kms/player/';
  updBusy = true; App.toast('Recherche d\u2019une mise à jour…');
  updGet(base + 'manifest.json', function (m) {
    if (!m) { updBusy = false; App.toast('Pas de connexion au serveur de mise à jour'); return; }
    /* 1. Nouvelle version de l'appli Android (APK) */
    var N = window.KMSNative, cur = 0;
    try { cur = N && N.versionCode ? Number(N.versionCode()) || 0 : 0; } catch (e) {}
    if (m.apk && m.apk.url && cur && m.apk.code > cur && N.installApk && B.installApk) { updBusy = false; B.installApk(m.apk.url); return; }
    /* 2. Nouveau code en ligne : téléchargé et appliqué tout de suite */
    var running = B.running || CONFIG.version;
    if (m.version && m.file && updCmp(m.version, running) > 0 && updCmp(B.shell || CONFIG.version, m.shell || '0') >= 0) {
      App.toast('Téléchargement de la version ' + m.version + '…');
      updGet(base + m.file, function (b) {
        updBusy = false;
        if (!b || b.v !== m.version || !b.js || b.js.length < 5000 || !b.css) { App.toast('Mise à jour impossible, réessaie plus tard'); return; }
        b.shell = m.shell || B.shell;
        try { localStorage.removeItem('kmsp_code_bad'); localStorage.setItem('kmsp_code', JSON.stringify(b)); } catch (e) { App.toast('Mémoire pleine : mise à jour impossible'); return; }
        App.toast('Version ' + m.version + ' installée, redémarrage…');
        setTimeout(function () { location.reload(); }, 900);
      });
      return;
    }
    updBusy = false;
    App.toast('KMS Player est à jour (version ' + running + ')');
  });
}

/* ===================== Paramètres ===================== */
Screens.settings = function () {
  var s = withSpatial({});
  s.el = mkScreen('scr-settings');
  function row(act, label, val, ic) {
    return '<div class="set-row f" data-act="' + act + '">' + U.icon(ic) + '<span class="lbl">' + label + '</span>' + (val != null ? '<span class="val">' + val + '</span>' : '') + '</div>';
  }
  function render() {
    var st = Store.settings(), act = s.fEl ? s.fEl.getAttribute('data-act') : null;
    setRows(s, 'Paramètres',
      row('update', '⟳ Mettre à jour l\'appli', 'Version ' + ((window.KMSBoot && KMSBoot.running) || CONFIG.version), 'refresh') +
      row('custom', 'Personnaliser l\'accueil', 'Couleurs, photos, tuiles…', 'image') +
      row('fmt', 'Format des chaînes en direct', st.liveFormat === 'ts' ? 'MPEG-TS (recommandé TV)' : 'HLS (m3u8)', 'live') +
      row('adult', 'Catégories adultes', st.adult === 'hide' ? 'Masquées' : st.adult === 'pin' ? 'Protégées par code' : 'Affichées', 'lock') +
      (st.adult === 'pin' ? row('pin', 'Changer le code parental', '', 'lock') : '') +
      row('aspect', 'Format d\'image', ASPECTS[st.aspect], 'tune') +
      row('clock', 'Format de l\'heure', st.clock24 ? '24 h' : '12 h', 'history') +
      row('reload', 'Recharger les listes', '', 'refresh') +
      row('hist', 'Effacer l\'historique et la progression', '', 'del') +
      row('pls', 'Gérer les playlists', App.playlist ? App.playlist.name : '', 'list') +
      row('about', 'À propos', 'Version ' + ((window.KMSBoot && KMSBoot.running) || CONFIG.version), 'tv'));
    if (!s.fEl) s.focusAct(act || 'custom');
  }
  function setPin(done) {
    App.dialog({ title: 'Nouveau code parental', msg: 'Choisissez un code de 4 chiffres. Il sera demandé pour ouvrir les catégories adultes.',
      input: { type: 'password', placeholder: '••••' },
      buttons: [{ label: 'Enregistrer', primary: true, fn: function (v) {
        v = String(v || '').trim();
        if (!/^\d{4,8}$/.test(v)) { App.toast('Le code doit contenir 4 chiffres'); return; }
        var st2 = Store.settings(); st2.pinHash = U.hash(v); Store.saveSettings(st2); App.pinOk = false;
        if (done) done();
      } }, { label: 'Annuler' }] });
  }
  s.show = render; s.resume = render;
  s.key = function (k) {
    if (isNav(k)) { s.navigate(k); return true; }
    if (k !== 'enter' || !s.fEl) return false;
    var a = s.fEl.getAttribute('data-act'), st = Store.settings();
    if (a === 'fmt') { st.liveFormat = st.liveFormat === 'ts' ? 'm3u8' : 'ts'; Store.saveSettings(st); render(); }
    else if (a === 'adult') {
      var next = st.adult === 'hide' ? 'pin' : st.adult === 'pin' ? 'show' : 'hide';
      var applyMode = function () { st.adult = next; Store.saveSettings(st); App.pinOk = false; App.reloadProvider(); render(); };
      if (next === 'pin' && !st.pinHash) setPin(function () { st = Store.settings(); applyMode(); });
      else if (st.adult === 'pin' && st.pinHash) App.askPin(applyMode);
      else applyMode();
    }
    else if (a === 'pin') App.askPin(function () { setPin(function () { App.toast('Code parental modifié'); }); });
    else if (a === 'aspect') { cycleAspect(); render(); }
    else if (a === 'custom') App.go('custom');
    else if (a === 'clock') { st.clock24 = !st.clock24; Store.saveSettings(st); render(); App.tick(); }
    else if (a === 'reload') { App.reloadProvider(); App.toast('Les listes seront rechargées'); }
    else if (a === 'hist') App.dialog({ title: 'Effacer l\'historique ?', msg: 'La progression des films et séries sera remise à zéro.', buttons: [
      { label: 'Effacer', danger: true, fn: function () { Store.clearHistory(App.pid); App.toast('Historique effacé'); } }, { label: 'Annuler' }] });
    else if (a === 'pls') App.go('playlists');
    else if (a === 'update') checkUpdate();
    else if (a === 'about') App.alert(CONFIG.name + ' ' + CONFIG.product + ' ' + ((window.KMSBoot && KMSBoot.running) || CONFIG.version),
      'Lecteur IPTV pour Samsung Smart TV et Android. Compatible Xtream Codes et M3U.\n\nCette application est uniquement un lecteur : elle ne fournit aucune chaîne ni aucun contenu. Utilisez-la avec un abonnement légal.\n\nÉditeur : Ahmed El Farissi\nSite : www.kmsgen.com\nE-mail : contact@kmsgen.com');
    return true;
  };
  return s;
};
