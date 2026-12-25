'use strict';
/*
 * KMS Adhan – démarrage et mises à jour à distance.
 *
 * L'appli installée contient une copie complète du code (copie de secours).
 * Au démarrage, si une version plus récente a déjà été téléchargée depuis
 * https://vander185.github.io/kms/adhan/, c'est elle qui est lancée ; sinon la copie installée.
 * Une fois l'appli lancée, on vérifie en arrière-plan s'il existe une nouvelle version :
 * elle est téléchargée et appliquée au démarrage suivant (ou au retour dans l'appli).
 * Si une version téléchargée ne démarre pas, elle est écartée et la copie installée reprend la main.
 */
(function () {
  var SHELL = '1.9.19';                                   /* version de l'appli installée (copie de secours) */
  var BASE = 'https://vander185.github.io/kms/adhan/';
  var CSS = 'css/style.css';
  var FILES = ['js/prayer.js', 'js/platform.js', 'js/sounds.js', 'js/quran.js', 'js/qibla.js', 'js/calendar.js', 'js/app.js'];
  var K_BUNDLE = 'kmsa_code', K_BAD = 'kmsa_code_bad', K_BOOT = 'kmsa_code_booting', K_APK = 'kmsa_apk_ask';

  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) { return null; }
    return true;
  }
  function cmp(a, b) {
    a = String(a || '0').split('.'); b = String(b || '0').split('.');
    for (var i = 0; i < Math.max(a.length, b.length); i++) {
      var x = parseInt(a[i] || 0, 10) || 0, y = parseInt(b[i] || 0, 10) || 0;
      if (x !== y) return x > y ? 1 : -1;
    }
    return 0;
  }

  /* Couleurs choisies dans les réglages : posées avant le premier affichage (sinon on voit passer celles de départ) */
  try { var th = (JSON.parse(ls('kmsadhan_settings') || 'null') || {}).theme; if (th) document.documentElement.setAttribute('data-th', th); } catch (e) {}

  /* Une version téléchargée qui n'a pas fini de démarrer la dernière fois est mise de côté */
  var crashed = ls(K_BOOT);
  if (crashed) { ls(K_BAD, crashed); ls(K_BOOT, null); }
  var bad = ls(K_BAD) || '';

  var bundle = null;
  try { bundle = JSON.parse(ls(K_BUNDLE) || 'null'); } catch (e) { bundle = null; }
  if (bundle && !(bundle.v && bundle.js && bundle.css && cmp(bundle.v, SHELL) > 0 && bundle.v !== bad &&
      cmp(SHELL, bundle.shell || '0') >= 0)) bundle = null;

  var B = window.KMSBoot = {
    shell: SHELL, base: BASE, source: bundle ? 'remote' : 'local', running: bundle ? bundle.v : SHELL, pending: null,

    /* Feuille de style : appelée dans <head> */
    css: function () {
      if (bundle) {
        var st = document.createElement('style'); st.id = 'kms-css'; st.textContent = bundle.css;
        document.head.appendChild(st);
      } else document.write('<link rel="stylesheet" href="' + CSS + '">');
    },
    /* Code de l'appli : appelé à la fin de <body> */
    scripts: function () {
      if (bundle) {
        ls(K_BOOT, bundle.v);
        try {
          var sc = document.createElement('script'); sc.textContent = bundle.js + '\n//# sourceURL=kmsa-' + bundle.v + '.js';
          document.body.appendChild(sc);
          if (window.KMSAdhan) return;
        } catch (e) {}
        /* La version téléchargée est cassée : retour immédiat à la copie installée */
        ls(K_BAD, bundle.v); ls(K_BOOT, null);
        location.reload();
        return;
      }
      for (var i = 0; i < FILES.length; i++) document.write('<script src="' + FILES[i] + '"></scr' + 'ipt>');
    },
    /* Appelé par l'appli quand l'accueil (ou la liste des playlists) est affiché */
    ready: function () {
      if (B._ready) return;
      B._ready = true;
      ls(K_BOOT, null);
      setTimeout(check, 5000);
      setInterval(check, 6 * 3600 * 1000);
    },
    check: function () { check(); }
  };

  function get(url, done) {
    var x = new XMLHttpRequest();
    x.open('GET', url + (url.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now(), true);
    x.timeout = 20000;
    x.onload = function () {
      if (x.status !== 200) return done(null);
      try { done(JSON.parse(x.responseText)); } catch (e) { done(null); }
    };
    x.onerror = x.ontimeout = function () { done(null); };
    try { x.send(); } catch (e) { done(null); }
  }

  var checking = false;
  function check() {
    if (checking) return;
    checking = true;
    get(BASE + 'manifest.json', function (m) {
      checking = false;
      if (!m) return;
      apkCheck(m.apk);
      var v = m.version;
      if (!v || !m.file || v === bad || cmp(v, B.pending || B.running) <= 0 || cmp(SHELL, m.shell || '0') < 0) return;
      checking = true;
      get(BASE + m.file, function (b) {
        checking = false;
        if (!b || b.v !== v || !b.js || b.js.length < 5000 || !b.css) return;
        b.shell = m.shell || SHELL;
        var data = JSON.stringify(b);
        if (!ls(K_BUNDLE, data)) { ls(K_BUNDLE, null); if (!ls(K_BUNDLE, data)) return; }
        B.pending = v;
        toast('Mise à jour ' + v + ' téléchargée : elle sera appliquée au prochain démarrage');
      });
    });
  }

  /* Au retour dans l'appli (après au moins 5 min ailleurs), on applique une mise à jour en attente */
  var hiddenAt = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (B.pending && hiddenAt && Date.now() - hiddenAt > 5 * 60 * 1000) location.reload();
    else if (hiddenAt && Date.now() - hiddenAt > 3600 * 1000) check();
  });

  function toast(m) { var t = document.getElementById('toast'); if (!t) return; t.textContent = m; t.classList.add('on'); setTimeout(function () { t.classList.remove('on'); }, 3500); }

  /* Android : nouvelle version de l'APK -> fenêtre « Installer / Plus tard » */
  function apkCheck(apk) {
    var N = window.KMSAdhanNative;
    if (!apk || !N || !N.versionCode || !N.installApk) return;
    var cur = 0;
    try { cur = Number(N.versionCode()) || 0; } catch (e) { return; }
    if (!(apk.code > cur) || !apk.url) return;
    var last = ls(K_APK) || '', today = new Date().toDateString();
    if (last === apk.code + '|' + today) return;
    ls(K_APK, apk.code + '|' + today);
    dialog('Nouvelle version de KMS Athan', 'La version ' + (apk.version || '') + ' est disponible. L\'installer maintenant ? Vos réglages sont conservés.', function () { B.installApk(apk.url); });
  }
  function dialog(title, msg, onYes, yesLabel, noLabel) {
    var w = document.createElement('div');
    w.setAttribute('style', 'position:fixed;inset:0;background:rgba(5,8,15,.7);display:flex;align-items:center;justify-content:center;z-index:100;font-family:inherit');
    w.innerHTML = '<div role="dialog" style="width:min(520px,90vw);background:var(--card,#14213A);border:2px solid var(--line,#23365A);border-radius:24px;padding:26px;color:var(--txt,#EAF2FF)">' +
      '<div class="kd-t" style="font-size:22px;font-weight:700;margin-bottom:10px"></div><div class="kd-m" style="font-size:16px;color:var(--mut,#B9C7DD);line-height:1.45;margin-bottom:22px"></div>' +
      '<div style="display:flex;gap:12px"><button data-y style="flex:1;height:52px;border-radius:26px;border:2px solid var(--acc,#5EE0D0);background:var(--acc,#5EE0D0);color:var(--on,#0B1424);font:700 16px inherit">Installer</button>' +
      '<button data-n style="flex:1;height:52px;border-radius:26px;border:2px solid var(--line,#23365A);background:var(--btn,#1A2842);color:var(--txt,#EAF2FF);font:600 16px inherit">Plus tard</button></div></div>';
    w.querySelector('.kd-t').textContent = title;
    w.querySelector('.kd-m').textContent = msg;
    if (yesLabel) w.querySelector('[data-y]').textContent = yesLabel;
    if (noLabel === '') w.querySelector('[data-n]').style.display = 'none';
    var y = w.querySelector('[data-y]'), n = w.querySelector('[data-n]'), f = y;
    function mark() { y.style.boxShadow = f === y ? '0 0 0 4px rgba(var(--accr,94,224,208),.45)' : 'none'; n.style.boxShadow = f === n ? '0 0 0 4px rgba(var(--accr,94,224,208),.45)' : 'none'; }
    function close() { document.removeEventListener('keydown', key, true); if (w.parentNode) w.parentNode.removeChild(w); }
    function key(e) {
      var k = e.keyCode; e.stopPropagation(); e.preventDefault();
      if ((k === 37 || k === 39) && n.style.display !== 'none') { f = f === y ? n : y; mark(); }
      else if (k === 13) { close(); if (f === y) onYes(); }
      else if (k === 27 || k === 8 || k === 10009) close();
    }
    y.onclick = function () { close(); onYes(); }; n.onclick = close;
    document.addEventListener('keydown', key, true);
    document.body.appendChild(w); mark();
  }
  B.installApk = function (url) {
    toast('Téléchargement de la mise à jour…');
    window.KMSApkProgress = function (pct) { if (pct % 20 === 0) toast('Téléchargement de la mise à jour… ' + pct + ' %'); };
    window.KMSApkDone = function (err) { if (err) dialog('Mise à jour impossible', err, function () {}, 'OK', ''); };
    try { window.KMSAdhanNative.installApk(url); } catch (e) { window.KMSApkDone('Erreur : ' + e.message); }
  };
  B.css();
})();
