'use strict';
/*
 * KMS Player – démarrage et mises à jour à distance.
 *
 * L'appli installée contient une copie complète du code (copie de secours).
 * Au démarrage, si une version plus récente a déjà été téléchargée depuis
 * https://vander185.github.io/kms/player/, c'est elle qui est lancée ; sinon la copie installée.
 * Une fois l'appli lancée, on vérifie en arrière-plan s'il existe une nouvelle version :
 * elle est téléchargée et appliquée au démarrage suivant (ou au retour dans l'appli).
 * Si une version téléchargée ne démarre pas, elle est écartée et la copie installée reprend la main.
 */
(function () {
  var SHELL = '1.0.16';                                   /* version de l'appli installée (copie de secours) */
  var BASE = 'https://vander185.github.io/kms/player/';
  var CSS = 'css/style.css';
  var FILES = ['js/util.js', 'js/keys.js', 'js/storage.js', 'js/theme.js', 'js/api.js', 'js/remote.js', 'js/player.js',
    'js/components.js', 'js/screens.js', 'js/screens2.js', 'js/screens3.js', 'js/app.js', 'js/touch.js', 'js/priere.js'];
  var K_BUNDLE = 'kmsp_code', K_BAD = 'kmsp_code_bad', K_BOOT = 'kmsp_code_booting', K_APK = 'kmsp_apk_ask';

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
          var sc = document.createElement('script'); sc.textContent = bundle.js + '\n//# sourceURL=kmsp-' + bundle.v + '.js';
          document.body.appendChild(sc);
          if (window.App && window.App.init) return;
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
        if (window.App && App.toast) App.toast('Mise à jour ' + v + ' téléchargée : elle sera appliquée au prochain démarrage');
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

  /* Android : nouvelle version de l'APK (seulement si l'appli native elle-même a changé) */
  function apkCheck(apk) {
    var N = window.KMSNative;
    if (!apk || !N || !N.versionCode || !N.installApk) return;
    var cur = 0;
    try { cur = Number(N.versionCode()) || 0; } catch (e) { return; }
    if (!(apk.code > cur) || !apk.url) return;
    var last = ls(K_APK) || '', today = new Date().toDateString();
    if (last === apk.code + '|' + today) return;
    ls(K_APK, apk.code + '|' + today);
    if (!window.App || !App.dialog) return;
    App.dialog({
      title: 'Nouvelle version de KMS Player',
      msg: 'La version ' + (apk.version || '') + ' de l\'appli est disponible. Voulez-vous l\'installer maintenant ? Vos playlists sont conservées.',
      buttons: [
        { label: 'Installer', primary: true, fn: function () { B.installApk(apk.url); } },
        { label: 'Plus tard' }
      ]
    });
  }
  B.installApk = function (url) {
    if (window.App && App.loading) App.loading('Téléchargement de la mise à jour…');
    window.KMSApkProgress = function (pct) { var t = document.getElementById('loaderText'); if (t) t.textContent = 'Téléchargement de la mise à jour… ' + pct + ' %'; };
    window.KMSApkDone = function (err) {
      if (window.App && App.loaded) App.loaded();
      if (err && window.App) App.dialog({ title: 'Mise à jour impossible', msg: err, buttons: [{ label: 'OK', primary: true }] });
    };
    try { window.KMSNative.installApk(url); } catch (e) { window.KMSApkDone('Erreur : ' + e.message); }
  };

  B.css();
})();
