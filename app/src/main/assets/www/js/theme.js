'use strict';
/* Apparence personnalisable : couleurs, ambiance, photo de fond, tuiles (le nom et le logo KMS ne changent pas) */
var Theme = (function () {
  var ACCENTS = {
    turquoise: ['Turquoise', '#5EE0D0', '#33b8c8', '94, 224, 208', '#0B1424'],
    rouge: ['Rouge', '#FF4D6D', '#E0284F', '255, 77, 109', '#1A0610'],
    dore: ['Doré', '#FFC83D', '#F29F1D', '255, 200, 61', '#1E1404'],
    violet: ['Violet', '#A78BFA', '#7C5CF0', '167, 139, 250', '#140B2E'],
    bleu: ['Bleu', '#4DA3FF', '#2B78E4', '77, 163, 255', '#06142A'],
    vert: ['Vert', '#4ADE80', '#22B35E', '74, 222, 128', '#06210F'],
    orange: ['Orange', '#FF8A3D', '#F06418', '255, 138, 61', '#220E02'],
    rose: ['Rose', '#FF6FB5', '#E8459A', '255, 111, 181', '#2A0717']
  };
  var AMBIANCES = {
    nuit: ['Bleu nuit', '#1B2540', '#131A2D', '#0B1020', '#0F1526', '52, 96, 170'],
    noir: ['Noir', '#1C1C21', '#111114', '#060608', '#0C0C0F', '90, 90, 105'],
    bordeaux: ['Bordeaux', '#2E1420', '#1C0B13', '#0E0509', '#170910', '150, 40, 70'],
    foret: ['Vert forêt', '#13281F', '#0B1A14', '#04100B', '#08140F', '30, 120, 80'],
    violet: ['Violet', '#241A40', '#160F2B', '#0B0718', '#120C22', '110, 70, 200']
  };
  var BGS = { none: 'Aucune', aurore: 'Aurore', vagues: 'Vagues', neon: 'Néon', cinema: 'Cinéma', perso: 'Ma photo' };
  var TILE_COLORS = {
    turquoise: ['Turquoise', '#2cc5b5', '#126e86'], dore: ['Doré', '#f2b84b', '#e0703a'], bleu: ['Bleu', '#4a74e8', '#1e2f7a'],
    rouge: ['Rouge', '#ff5a6e', '#9b1230'], violet: ['Violet', '#9d7bff', '#4b2a9e'], vert: ['Vert', '#3fd47f', '#127a45'],
    orange: ['Orange', '#ff9a4d', '#c2410c'], rose: ['Rose', '#ff7ac0', '#a3195f'], noir: ['Noir', '#3a3d46', '#15161a']
  };
  var TILES = {
    live: { name: 'TV en direct', sub: 'Chaînes & guide TV', color: 'turquoise', icon: 'live' },
    movies: { name: 'Films', sub: 'Vidéo à la demande', color: 'dore', icon: 'movie' },
    series: { name: 'Séries', sub: 'Saisons & épisodes', color: 'bleu', icon: 'series' }
  };
  var SMALL = { search: 'Rechercher', continue: 'Reprendre', playlists: 'Playlists', reload: 'Actualiser', settings: 'Paramètres', exit: 'Quitter' };
  var RAILS = { cont: 'Reprendre', movies: 'Films récents', series: 'Séries récentes', live: 'Chaînes récentes' };

  function defaults() {
    return {
      v: 2, accent: 'turquoise', ambiance: 'nuit', bg: 'none', dim: 55, posters: false, compact: false,
      rails: { cont: true, movies: true, series: true, live: true },
      small: { search: true, continue: true, playlists: true, reload: true, settings: true, exit: true },
      tiles: { live: {}, movies: {}, series: {} }
    };
  }
  /* Réglages de la 1.0.3 : on revient à un accueil propre (sans affiches, sans nom/logo perso) */
  function migrate() {
    var u = Store.get('ui', null);
    if (!u || u.v >= 2) return;
    u.v = 2; u.posters = false; u.compact = false; delete u.brand;
    if (u.bg === 'aurore') u.bg = 'none';
    Store.set('ui', u);
    try { Store.cacheSet(imgKey('logo'), null); } catch (e) {}
  }
  function ui() {
    var d = defaults(), u = Store.get('ui', {}) || {};
    for (var k in u) if (u[k] != null) d[k] = u[k];
    ['rails', 'small', 'tiles'].forEach(function (k) { var b = defaults()[k]; d[k] = d[k] || {}; for (var x in b) if (d[k][x] == null) d[k][x] = b[x]; });
    return d;
  }
  function save(u) { Store.set('ui', u); apply(); }

  /* Images personnelles (gardées sur l'appareil) */
  /* Les photos sont gardées en data-URL dans IndexedDB, mais affichées via une URL blob (bien plus léger pour l'affichage) */
  var img = { bg: null, live: null, movies: null, series: null };
  function imgKey(k) { return 'ui~img~' + k; }
  function toUrl(data) {
    if (!data) return null;
    try {
      var i = data.indexOf(','), mime = data.slice(5, data.indexOf(';')), bin = atob(data.slice(i + 1)), a = new Uint8Array(bin.length);
      for (var j = 0; j < bin.length; j++) a[j] = bin.charCodeAt(j);
      return URL.createObjectURL(new Blob([a], { type: mime || 'image/jpeg' }));
    } catch (e) { return data; }
  }
  function setOne(k, data) {
    if (img[k] && img[k].indexOf('blob:') === 0) { try { URL.revokeObjectURL(img[k]); } catch (e) {} }
    img[k] = toUrl(data);
  }
  function setImg(k, data) {
    setOne(k, data);
    Store.cacheSet(imgKey(k), data || null);
    apply();
  }
  function init() {
    migrate();
    apply();
    return Promise.all(Object.keys(img).map(function (k) {
      return Store.cacheGet(imgKey(k)).then(function (c) { setOne(k, c && c.v ? c.v : null); });
    })).then(apply, apply);
  }

  function apply() {
    var u = ui(), a = ACCENTS[u.accent] || ACCENTS.turquoise, m = AMBIANCES[u.ambiance] || AMBIANCES.nuit, st = document.documentElement.style;
    st.setProperty('--acc', a[1]); st.setProperty('--acc2', a[2]); st.setProperty('--acc-rgb', a[3]); st.setProperty('--on-acc', a[4]);
    st.setProperty('--bg1', m[1]); st.setProperty('--bg2', m[2]); st.setProperty('--bg3', m[3]); st.setProperty('--bg-hdr', m[4]); st.setProperty('--glow-rgb', m[5]);
  }
  function brandText() { return CONFIG.name + ' ' + CONFIG.product; }
  function brandHtml() {
    var t = brandText(), i = t.indexOf(' ');
    return i < 0 ? '<b>' + U.esc(t) + '</b>' : U.esc(t.slice(0, i)) + ' <b>' + U.esc(t.slice(i + 1)) + '</b>';
  }
  function logo() { return 'img/logo.png'; }
  function bgUrl() {
    var u = ui();
    if (u.bg === 'perso') return img.bg;
    if (u.bg && u.bg !== 'none') return 'img/bg_' + u.bg + '.jpg';
    return null;
  }
  function tile(k) {
    var u = ui(), t = u.tiles[k] || {}, d = TILES[k];
    var c = TILE_COLORS[t.color || d.color] || TILE_COLORS[d.color];
    return { name: t.name || d.name, sub: d.sub, icon: d.icon, color: t.color || d.color, grad: 'linear-gradient(140deg, ' + c[1] + ' 0%, ' + c[2] + ' 100%)', img: img[k] };
  }

  /* Choisir une photo : sélecteur Android, sinon depuis le téléphone (QR) */
  function pickImage(kind, title, done) {
    if (window.KMSNative && KMSNative.pickImage) {
      window.KMSImagePicked = function (d) { window.KMSImagePicked = null; if (d) done(d); };
      try { if (KMSNative.pickImage(kind)) return; } catch (e) {}
      window.KMSImagePicked = null;
    }
    App.go('qrimg', { kind: kind, title: title, done: done });
  }

  return {
    ACCENTS: ACCENTS, AMBIANCES: AMBIANCES, BGS: BGS, TILE_COLORS: TILE_COLORS, TILES: TILES, SMALL: SMALL, RAILS: RAILS,
    ui: ui, save: save, defaults: defaults, init: init, apply: apply, setImg: setImg, img: img,
    brandHtml: brandHtml, brandText: brandText, logo: logo, bgUrl: bgUrl, tile: tile, pickImage: pickImage
  };
})();
