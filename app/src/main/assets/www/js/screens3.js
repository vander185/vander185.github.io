'use strict';
/* Personnalisation de l'accueil + envoi d'une photo depuis le téléphone */

Screens.custom = function () {
  var s = withSpatial({});
  s.el = mkScreen('scr-settings scr-custom');
  function row(act, label, val, ic) {
    return '<div class="set-row f" data-act="' + act + '">' + U.icon(ic) + '<span class="lbl">' + label + '</span>' + (val != null ? '<span class="val">' + val + '</span>' : '') + '</div>';
  }
  function render() {
    var u = Theme.ui(), act = s.fEl ? s.fEl.getAttribute('data-act') : null;
    var on = function (o) { var n = 0; for (var k in o) if (o[k]) n++; return n; };
    s.el.innerHTML = header('Personnaliser l\'accueil') + '<div class="set-list scroll">' +
      '<div class="set-sec">Couleurs</div>' +
      row('accent', 'Couleur principale', '<i class="sw" style="background:' + Theme.ACCENTS[u.accent][1] + '"></i>' + Theme.ACCENTS[u.accent][0], 'tune') +
      row('ambiance', 'Ambiance de fond', Theme.AMBIANCES[u.ambiance][0], 'tune') +
      '<div class="set-sec">Photo de fond de l\'accueil</div>' +
      row('bg', 'Photo de fond', Theme.BGS[u.bg] || 'Aucune', 'image') +
      (u.bg !== 'none' ? row('dim', 'Assombrir la photo', u.dim + ' %', 'image') : '') +
      '<div class="set-sec">Affiches et tuiles</div>' +
      row('posters', 'Affiches à l\'accueil (comme Netflix)', u.posters ? 'Oui' : 'Non', 'movie') +
      (u.posters ? row('rails', 'Rangées d\'affiches', on(u.rails) + ' sur 4', 'list') : '') +
      row('compact', 'Taille des grandes tuiles', u.compact ? 'Compactes' : 'Grandes', 'tv') +
      row('tile:live', 'Tuile « ' + U.esc(Theme.tile('live').name) + ' »', tileVal('live'), 'live') +
      row('tile:movies', 'Tuile « ' + U.esc(Theme.tile('movies').name) + ' »', tileVal('movies'), 'movie') +
      row('tile:series', 'Tuile « ' + U.esc(Theme.tile('series').name) + ' »', tileVal('series'), 'series') +
      row('small', 'Petites tuiles affichées', on(u.small) + ' sur 6', 'list') +
      '<div class="set-sec">Nom et logo</div>' +
      row('brand', 'Nom en haut de l\'écran', U.esc(Theme.brandText()), 'edit') +
      row('logo', 'Logo', Theme.img.logo ? 'Ma photo' : 'KMS (par défaut)', 'image') +
      '<div class="set-sec"></div>' +
      row('reset', 'Tout remettre par défaut', '', 'refresh') + '</div>';
    s.fEl = null; s.focusAct(act || 'accent');
  }
  function tileVal(k) { var t = Theme.tile(k); return (t.img ? 'Photo' : Theme.TILE_COLORS[t.color][0]); }
  function upd(fn) { var u = Theme.ui(); fn(u); Theme.save(u); render(); }
  function choose(title, map, cur, labelIdx, apply) {
    App.menu(title, Object.keys(map).map(function (k) {
      var lab = Array.isArray(map[k]) ? map[k][labelIdx || 0] : map[k];
      return { label: lab, on: k === cur, fn: function () { apply(k); } };
    }));
  }
  function toggles(title, map, getObj, key) {
    var u = Theme.ui(), o = u[key];
    App.menu(title, Object.keys(map).map(function (k) {
      return { label: map[k], on: !!o[k], icon: o[k] ? 'check' : null, fn: function () {
        upd(function (x) { x[key][k] = !x[key][k]; });
        setTimeout(function () { toggles(title, map, getObj, key); }, 0);
      } };
    }), function () {});
  }
  function pick(kind, title, then) {
    Theme.pickImage(kind, title, function (data) { then(data); render(); App.toast('Photo enregistrée'); });
  }
  function tileMenu(k) {
    var t = Theme.tile(k);
    var items = [
      { label: 'Changer le nom', icon: 'edit', fn: function () {
        App.prompt({ title: 'Nom de la tuile', value: t.name, placeholder: Theme.TILES[k].name, ok: 'Enregistrer' }, function (v) {
          upd(function (u) { u.tiles[k] = u.tiles[k] || {}; u.tiles[k].name = (v || '').trim().slice(0, 24); });
        });
      } },
      { label: 'Couleur : ' + Theme.TILE_COLORS[t.color][0], icon: 'tune', fn: function () {
        choose('Couleur de la tuile', Theme.TILE_COLORS, t.color, 0, function (c) { upd(function (u) { u.tiles[k] = u.tiles[k] || {}; u.tiles[k].color = c; }); });
      } },
      { label: 'Mettre une photo…', icon: 'image', fn: function () { pick('tile', 'Photo de la tuile « ' + t.name + ' »', function (d) { Theme.setImg(k, d); }); } }
    ];
    if (t.img) items.push({ label: 'Retirer la photo', icon: 'del', fn: function () { Theme.setImg(k, null); render(); } });
    items.push({ label: 'Remettre par défaut', icon: 'refresh', fn: function () { Theme.setImg(k, null); upd(function (u) { u.tiles[k] = {}; }); } });
    App.menu('Tuile « ' + t.name + ' »', items);
  }
  s.show = render; s.resume = render;
  s.key = function (k) {
    if (isNav(k)) { s.navigate(k); return true; }
    if (k !== 'enter' || !s.fEl) return false;
    var a = s.fEl.getAttribute('data-act'), u = Theme.ui();
    if (a === 'accent') choose('Couleur principale', Theme.ACCENTS, u.accent, 0, function (c) { upd(function (x) { x.accent = c; }); });
    else if (a === 'ambiance') choose('Ambiance de fond', Theme.AMBIANCES, u.ambiance, 0, function (c) { upd(function (x) { x.ambiance = c; }); });
    else if (a === 'bg') {
      var items = Object.keys(Theme.BGS).filter(function (b) { return b !== 'perso'; }).map(function (b) {
        return { label: Theme.BGS[b], on: u.bg === b, fn: function () { upd(function (x) { x.bg = b; }); } };
      });
      if (Theme.img.bg) items.push({ label: 'Ma photo', on: u.bg === 'perso', fn: function () { upd(function (x) { x.bg = 'perso'; }); } });
      items.push({ label: 'Choisir une nouvelle photo…', icon: 'image', fn: function () {
        pick('bg', 'Photo de fond de l\'accueil', function (d) { Theme.setImg('bg', d); var x = Theme.ui(); x.bg = 'perso'; Theme.save(x); });
      } });
      App.menu('Photo de fond', items);
    }
    else if (a === 'dim') upd(function (x) { var l = [30, 45, 55, 70]; x.dim = l[(l.indexOf(x.dim) + 1) % l.length]; });
    else if (a === 'posters') upd(function (x) { x.posters = !x.posters; });
    else if (a === 'rails') toggles('Rangées d\'affiches', Theme.RAILS, null, 'rails');
    else if (a === 'compact') upd(function (x) { x.compact = !x.compact; });
    else if (a.indexOf('tile:') === 0) tileMenu(a.slice(5));
    else if (a === 'small') toggles('Petites tuiles affichées', Theme.SMALL, null, 'small');
    else if (a === 'brand') App.prompt({ title: 'Nom en haut de l\'écran', value: Theme.brandText(), placeholder: 'KMS Player', ok: 'Enregistrer' }, function (v) {
      upd(function (x) { x.brand = (v || '').trim().slice(0, 28); });
    });
    else if (a === 'logo') App.menu('Logo', [
      { label: 'Logo KMS (par défaut)', on: !Theme.img.logo, fn: function () { Theme.setImg('logo', null); render(); } },
      { label: 'Choisir une photo…', icon: 'image', fn: function () { pick('sq', 'Logo en haut de l\'écran', function (d) { Theme.setImg('logo', d); }); } }
    ]);
    else if (a === 'reset') App.dialog({ title: 'Tout remettre par défaut ?', msg: 'Couleurs, photos, tuiles, nom et logo reprendront leur apparence d\'origine.', buttons: [
      { label: 'Remettre par défaut', danger: true, fn: function () {
        ['bg', 'logo', 'live', 'movies', 'series'].forEach(function (k) { Theme.setImg(k, null); });
        Theme.save(Theme.defaults()); render(); App.toast('Apparence d\'origine rétablie');
      } }, { label: 'Annuler' }] });
    return true;
  };
  return s;
};

/* Recevoir une photo depuis le téléphone (QR code) */
Screens.qrimg = function (params) {
  var s = withSpatial({}), stop = null, sess = null;
  s.el = mkScreen('scr-qr');
  var shape = params.kind === 'bg' ? 'en paysage (format TV)' : params.kind === 'sq' ? 'carrée' : 'en paysage';
  function render() {
    sess = Remote.session(params.kind || 'bg');
    s.el.innerHTML = header(params.title || 'Envoyer une photo') + '<div class="qr-card">' +
      '<div class="qr-box">' + Remote.qrSvg(sess.url) + '</div>' +
      '<div class="qr-txt"><h2>Choisissez une photo sur votre téléphone</h2>' +
      '<ol><li>Scannez ce QR code avec l\'appareil photo du téléphone.</li>' +
      '<li>Touchez <b>Choisir une photo</b> et sélectionnez-la dans votre galerie.</li>' +
      '<li>Touchez <b>Envoyer à la TV</b>. La photo sera recadrée ' + shape + '.</li></ol>' +
      '<div class="qr-wait"><div class="spinner sm"></div><span>En attente de la photo…</span></div>' +
      '<p class="qr-note">' + U.icon('info') + 'La photo est chiffrée et reste sur cet appareil.</p>' +
      '<div class="form-actions">' + btn('new', 'qr', 'Nouveau code') + btn('cancel', 'exit', 'Retour') + '</div></div></div>';
    s.focusAct('cancel');
    if (stop) stop();
    stop = Remote.poll(sess, function (data) {
      stop = null;
      App.back();
      if (params.done) params.done(data);
    });
  }
  s.show = function () { render(); };
  s.destroy = function () { if (stop) stop(); stop = null; };
  s.key = function (k) {
    if (isNav(k)) { s.navigate(k); return true; }
    if (k !== 'enter' || !s.fEl) return false;
    var a = s.fEl.getAttribute('data-act');
    if (a === 'new') { render(); s.focusAct('new'); } else App.back();
    return true;
  };
  return s;
};
