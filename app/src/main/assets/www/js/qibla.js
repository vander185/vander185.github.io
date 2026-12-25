'use strict';
/* KMS Adhan – boussole de la Qibla */
var Qibla = (function () {
  var KAABA = [21.422487, 39.826206], K = null, heading = null, acc = null, src = null, aligned = false, raf = 0, shown = 0;
  var dr = Math.PI / 180;
  function bearing(lat, lon) {
    var p1 = lat * dr, p2 = KAABA[0] * dr, dl = (KAABA[1] - lon) * dr;
    var b = Math.atan2(Math.sin(dl) * Math.cos(p2), Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl)) / dr;
    return (b + 360) % 360;
  }
  function distance(lat, lon) {
    var p1 = lat * dr, p2 = KAABA[0] * dr, dp = p2 - p1, dl = (KAABA[1] - lon) * dr;
    var a = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }
  function dirName(b) { return ['nord', 'nord-est', 'est', 'sud-est', 'sud', 'sud-ouest', 'ouest', 'nord-ouest'][Math.round(b / 45) % 8]; }

  function dial(q) {
    var ticks = '';
    for (var i = 0; i < 72; i++) {
      var a = i * 5, big = a % 30 === 0, r1 = big ? 128 : 134;
      ticks += '<line x1="150" y1="' + (150 - r1) + '" x2="150" y2="12" transform="rotate(' + a + ' 150 150)" style="stroke:var(--' + (big ? 'mut' : 'key') + ')" stroke-width="' + (big ? 2 : 1) + '"/>';
    }
    var lab = [['N', 0, 'nord'], ['E', 90, 'txt'], ['S', 180, 'txt'], ['O', 270, 'txt']].map(function (x) {
      var a = x[1] * dr, X = 150 + 104 * Math.sin(a), Y = 150 - 104 * Math.cos(a) + 7;
      return '<text x="' + X.toFixed(1) + '" y="' + Y.toFixed(1) + '" text-anchor="middle" font-size="20" font-weight="700" style="fill:var(--' + x[2] + ')">' + x[0] + '</text>';
    }).join('');
    var a = q * dr, kx = 150 + 72 * Math.sin(a), ky = 150 - 72 * Math.cos(a);
    return '<svg viewBox="0 0 300 300" class="qb-svg" aria-hidden="true"><g id="qbRose">' +
      '<circle cx="150" cy="150" r="146" style="fill:var(--dial);stroke:var(--line)" stroke-width="2"/>' + ticks + lab +
      '<line x1="150" y1="150" x2="' + kx.toFixed(1) + '" y2="' + ky.toFixed(1) + '" style="stroke:var(--acc)" stroke-width="5" stroke-linecap="round"/>' +
      '<g transform="translate(' + (kx - 15).toFixed(1) + ' ' + (ky - 15).toFixed(1) + ')"><rect width="30" height="30" rx="4" fill="#0B0B0B" stroke="#F6C76A" stroke-width="2"/><rect y="8" width="30" height="4" fill="#F6C76A"/></g>' +
      '<circle cx="150" cy="150" r="8" style="fill:var(--acc)"/></g>' +
      '<path d="M150 2 L140 22 L160 22 Z" style="fill:var(--acc)"/></svg>';
  }

  function render() {
    K.setView('qibla', key);
    var L = K.loc();
    if (!L) { K.render('<div class="qb"><p>Position inconnue : ouvrez les réglages pour la trouver.</p></div>' + K.tabs('qibla'), 'qb-screen'); return; }
    var q = bearing(L.lat, L.lon), dist = Math.round(distance(L.lat, L.lon));
    var live = !K.tv;
    K.render('<div class="qb">' +
      '<div class="q-top"><button class="q-btn f" data-k="back" aria-label="Retour">' + K.icon('back') + '</button><div class="q-ttl"><b>Qibla</b><span>' + (L.city || 'Ma position') + '</span></div></div>' +
      '<div class="qb-dial' + (live ? ' live' : '') + '" id="qbDial">' + dial(q) + '</div>' +
      '<div class="qb-state" id="qbState">' + (live ? 'Tenez le téléphone à plat…' : 'La TV n\'a pas de boussole') + '</div>' +
      '<div class="qb-info"><div><b>' + Math.round(q) + '°</b><span>depuis le nord (' + dirName(q) + ')</span></div><div><b>' + dist.toLocaleString('fr-FR') + ' km</b><span>jusqu\'à La Mecque</span></div></div>' +
      '<p class="qb-hint" id="qbHint">' + (live ? 'Tournez-vous jusqu\'à ce que la Kaaba soit en haut, sous le petit triangle.' :
        'Repérez le nord (par exemple avec la boussole de votre téléphone), puis tournez-vous de ' + Math.round(q) + '° vers la droite : vous êtes face à la Qibla (' + dirName(q) + ').') + '</p>' +
      '</div>' + K.tabs('qibla'), 'qb-screen');
    if (live) start(q);
  }

  /* ---------- Capteurs ---------- */
  function onHeading(h, a) { heading = (h + 360) % 360; acc = a; if (!raf) raf = requestAnimationFrame(paint); }
  window.KMSCompass = function (h, a) { src = 'native'; onHeading(h, a); };
  function onOrient(e) {
    if (src === 'native') return;
    var h = null;
    if (typeof e.webkitCompassHeading === 'number') h = e.webkitCompassHeading;
    else if (e.absolute && e.alpha != null) h = 360 - e.alpha;
    if (h != null) { src = 'web'; onHeading(h, null); }
  }
  var qNow = 0;
  function start(q) {
    qNow = q; heading = null; aligned = false; shown = Date.now();
    var N = window.KMSAdhanNative;
    if (N && N.startCompass) { try { N.startCompass(); } catch (e) {} }
    window.addEventListener('deviceorientationabsolute', onOrient);
    window.addEventListener('deviceorientation', onOrient);
    setTimeout(function () {
      if (K.view === 'qibla' && heading === null) {
        var s = document.getElementById('qbState');
        if (s) s.textContent = 'Boussole indisponible sur cet appareil : orientez-vous à ' + Math.round(qNow) + '° depuis le nord.';
      }
    }, 4000);
  }
  function stop() {
    var N = window.KMSAdhanNative;
    if (N && N.stopCompass) { try { N.stopCompass(); } catch (e) {} }
    window.removeEventListener('deviceorientationabsolute', onOrient);
    window.removeEventListener('deviceorientation', onOrient);
  }
  function paint() {
    raf = 0;
    if (K.view !== 'qibla' || heading === null) return;
    var rose = document.getElementById('qbRose'), st = document.getElementById('qbState'), dl = document.getElementById('qbDial');
    if (rose) rose.setAttribute('transform', 'rotate(' + (-heading).toFixed(1) + ' 150 150)');
    var diff = ((qNow - heading + 540) % 360) - 180, ok = Math.abs(diff) <= 4;
    if (dl) dl.classList.toggle('ok', ok);
    if (st) st.textContent = ok ? 'Vous êtes face à la Qibla' : (diff > 0 ? 'Tournez à droite de ' : 'Tournez à gauche de ') + Math.round(Math.abs(diff)) + '°';
    if (ok && !aligned && navigator.vibrate) { try { navigator.vibrate(60); } catch (e) {} }
    aligned = ok;
    var hint = document.getElementById('qbHint');
    if (hint && acc !== null && acc < 2) hint.textContent = 'Boussole imprécise : faites quelques « 8 » en l\'air avec le téléphone, loin des objets métalliques.';
  }
  function key(k) { if (k === 'back') { stop(); K.home(); return true; } }
  return { init: function (k) { K = k; }, open: render, stop: stop, act: function (k) { if (k === 'back') { stop(); K.home(); } } };
})();
