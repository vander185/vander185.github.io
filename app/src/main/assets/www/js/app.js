'use strict';
/* Routeur d'écrans, dialogues, touches, horloge */
var App = (function () {
  var stage, appEl, stack = [], dialogs = [], loadingOn = false, toastT = null;
  var A = { provider: null, pid: null, playlist: null, account: null, scale: 1 };

  function top() { return stack[stack.length - 1]; }

  /* Mise à l'échelle de l'écran 1920×1080. Quand le clavier de la TV s'ouvre, la fenêtre rapetisse :
     on garde alors la taille normale et on remonte l'écran pour que le champ reste visible au-dessus du clavier. */
  var fullW = 0, fullH = 0;
  function fit() {
    var w = window.innerWidth, h = window.innerHeight, ae = document.activeElement;
    var kb = !!(ae && ae.tagName === 'INPUT' && fullH && h < fullH * 0.92);
    if (!kb) { fullW = w; fullH = h; }
    var W = kb ? fullW : w, H = kb ? fullH : h;
    var sc = Math.min(W / 1920, H / 1080) || 1;
    var left = Math.round((W - 1920 * sc) / 2), top = Math.round((H - 1080 * sc) / 2);
    if (kb) {
      var sr = stage.getBoundingClientRect(), r = ae.getBoundingClientRect(), cur = A.scale || sc;
      var inTop = (r.top - sr.top) / cur, inBot = (r.bottom - sr.top) / cur;
      var shift = (h - 40) - (top + inBot * sc);
      if (shift < 0) top = Math.max(top + shift, 30 - inTop * sc);
    }
    A.scale = sc;
    stage.style.transform = 'scale(' + sc + ')';
    stage.style.webkitTransform = 'scale(' + sc + ')';
    stage.style.left = left + 'px';
    stage.style.top = top + 'px';
  }
  A.fit = fit;

  A.tick = function () {
    var now = new Date(), h24 = Store.settings().clock24;
    var c = document.querySelectorAll('.clock'), d = document.querySelectorAll('.date'), i;
    for (i = 0; i < c.length; i++) c[i].textContent = U.hhmm(now, h24);
    for (i = 0; i < d.length; i++) d[i].textContent = U.dateLong(now);
  };

  /* ---------- Navigation entre écrans ---------- */
  A.go = function (name, params) {
    var prev = top();
    if (prev) { prev.el.classList.add('hidden'); if (prev.pause) prev.pause(); }
    var scr = Screens[name](params || {});
    scr.name = name;
    appEl.appendChild(scr.el);
    stack.push(scr);
    A.tick();
    if (scr.show) scr.show(params || {});
  };
  A.back = function () {
    if (stack.length <= 1) { A.confirmExit(); return; }
    var cur = stack.pop();
    if (cur.destroy) cur.destroy();
    appEl.removeChild(cur.el);
    var t = top();
    t.el.classList.remove('hidden');
    A.tick();
    if (t.resume) t.resume();
  };
  A.reset = function (name, params) {
    while (stack.length) { var s = stack.pop(); if (s.destroy) s.destroy(); appEl.removeChild(s.el); }
    A.go(name, params);
  };

  A.top = function () { return top(); };
  A.topDialog = function () { return dialogs[dialogs.length - 1] || null; };
  A.isLoading = function () { return loadingOn; };

  /* ---------- Connexion à une playlist ---------- */
  A.connect = function (pl, auto) {
    A.loading('Connexion à « ' + pl.name + ' »…');
    var prov = Api.create(pl);
    prov.login().then(function (acc) {
      A.loaded();
      A.provider = prov; A.pid = pl.id; A.playlist = pl; A.account = acc || {};
      Store.set('active', pl.id);
      A.reset('home');
    }).catch(function (e) {
      A.loaded();
      if (auto) A.reset('playlists');
      A.alert('Connexion impossible', (e && e.message ? e.message : String(e)) + '\n\nVérifiez l\'adresse du serveur, vos identifiants et la connexion Internet de la TV.');
    });
  };
  A.reloadProvider = function () { Store.cacheClear(A.pid); if (A.playlist) A.provider = Api.create(A.playlist); };

  /* ---------- Chargement / messages ---------- */
  A.loading = function (t) {
    loadingOn = true;
    document.getElementById('loaderText').textContent = t || 'Chargement…';
    document.getElementById('loader').classList.remove('hidden');
  };
  A.loaded = function () { loadingOn = false; document.getElementById('loader').classList.add('hidden'); };
  A.toast = function (msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove('on'); }, 2600);
  };

  /* ---------- Dialogues ---------- */
  A.dialog = function (o) {
    var d = withSpatial({});
    var buttons = o.buttons && o.buttons.length ? o.buttons : [{ label: 'OK', primary: true }];
    d.el = document.createElement('div');
    d.el.className = 'dlg-wrap' + (o.menu ? ' menu' : '');
    d.el.innerHTML = '<div class="dlg"><h3>' + U.esc(o.title || '') + '</h3>' + (o.msg ? '<p>' + U.esc(o.msg).replace(/\n/g, '<br>') + '</p>' : '') +
      (o.input ? '<input class="inp f dlg-in" type="' + (o.input.type || 'text') + '"' + (o.input.type === 'password' ? ' inputmode="numeric" maxlength="8"' : '') + ' value="' + U.esc(o.input.value || '') + '" placeholder="' + U.esc(o.input.placeholder || '') + '" autocomplete="off" spellcheck="false">' : '') +
      '<div class="dlg-btns' + (o.menu ? ' scroll' : '') + '">' + buttons.map(function (b, i) {
        return '<div class="btn f' + (b.primary ? ' primary' : '') + (b.danger ? ' danger' : '') + (b.on ? ' on' : '') + '" data-i="' + i + '">' +
          (b.icon ? U.icon(b.icon) : '') + '<span>' + U.esc(b.label) + '</span>' + (b.on ? U.icon('check', 'chk') : '') + '</div>';
      }).join('') + '</div></div>';
    stage.appendChild(d.el);
    dialogs.push(d);
    var input = q(d.el, 'input');
    function close() {
      if (input) input.blur();
      dialogs.splice(dialogs.indexOf(d), 1);
      if (d.el.parentNode) d.el.parentNode.removeChild(d.el);
    }
    function fire(i) { close(); var b = buttons[i]; if (b && b.fn) b.fn(input ? input.value : undefined); }
    d.inputDone = function () { var pi = 0; buttons.forEach(function (b, i) { if (b.primary) pi = i; }); fire(pi); };
    d.key = function (k) {
      if (isNav(k)) { d.navigate(k, d.el); return; }
      if (k === 'back') { close(); if (o.onCancel) o.onCancel(); return; }
      if (k === 'enter' && d.fEl) {
        if (d.fEl.tagName === 'INPUT') { d.fEl.focus(); return; }
        fire(Number(d.fEl.getAttribute('data-i')));
      }
    };
    if (input) { d.focus(input); setTimeout(function () { try { input.focus(); } catch (e) {} }, 50); }
    else if (o.focus != null && q(d.el, '[data-i="' + o.focus + '"]')) d.focus(q(d.el, '[data-i="' + o.focus + '"]'));
    else d.focusFirst(q(d.el, '.dlg-btns'));
    return d;
  };
  /* Menu vertical : items {label, icon, on, fn} */
  A.menu = function (title, items, onCancel, at) {
    var f = 0; if (at != null) f = at; else items.forEach(function (it, i) { if (it.on) f = i; });
    return A.dialog({ title: title, menu: true, buttons: items, focus: f, onCancel: onCancel });
  };
  /* Code parental : demande le code puis appelle ok() */
  A.pinOk = false;
  A.askPin = function (ok) {
    var st = Store.settings();
    if (!st.pinHash || A.pinOk) { A.pinOk = true; ok(); return; }
    A.dialog({ title: 'Code parental', msg: 'Entrez le code pour ouvrir cette catégorie.', input: { type: 'password', placeholder: '••••' },
      buttons: [{ label: 'Valider', primary: true, fn: function (v) {
        if (U.hash(String(v || '').trim()) === st.pinHash) { A.pinOk = true; ok(); } else A.toast('Code incorrect');
      } }, { label: 'Annuler' }] });
  };
  A.alert = function (title, msg, cb) { A.dialog({ title: title, msg: msg, buttons: [{ label: 'OK', primary: true, fn: cb }], onCancel: cb }); };
  A.prompt = function (o, cb) {
    A.dialog({ title: o.title, input: { value: o.value, placeholder: o.placeholder },
      buttons: [{ label: o.ok || 'Valider', primary: true, fn: cb }, { label: 'Annuler' }] });
  };
  A.confirmExit = function () {
    A.dialog({ title: 'Quitter ' + CONFIG.name + ' ' + CONFIG.product + ' ?', buttons: [
      { label: 'Quitter', primary: true, fn: A.exit }, { label: 'Annuler' }] });
  };
  A.exit = function () {
    Player.stop();
    try { tizen.application.getCurrentApplication().exit(); } catch (e) { A.toast('Fermez l\'onglet pour quitter'); }
  };

  /* ---------- Clavier / télécommande ---------- */
  function onKey(e) {
    var ae = document.activeElement, c = e.keyCode;
    if (ae && ae.tagName === 'INPUT') {
      if (c === 13 || c === 65376 || c === 65385 || c === 10009 || c === 27) {
        e.preventDefault();
        ae.blur();
        if (c === 13 || c === 65376) {
          var target = dialogs.length ? dialogs[dialogs.length - 1] : top();
          if (target && target.inputDone) target.inputDone(ae);
        }
        return;
      }
      if (c === 38 || c === 40) ae.blur(); else return;
    }
    var k = Keys.name(e);
    if (!k) return;
    e.preventDefault();
    if (k === 'exit') return;
    if (loadingOn) return;
    if (dialogs.length) { dialogs[dialogs.length - 1].key(k); return; }
    var t = top(); if (!t) return;
    var handled = t.key ? t.key(k) : false;
    if (!handled && k === 'back') A.back();
  }

  A.init = function () {
    stage = document.getElementById('stage');
    appEl = document.getElementById('app');
    fit();
    window.addEventListener('resize', fit);
    document.addEventListener('focusin', function () { setTimeout(fit, 300); });
    document.addEventListener('focusout', function () { setTimeout(fit, 300); });
    Player.init();
    Keys.register();
    document.addEventListener('keydown', onKey);
    document.addEventListener('visibilitychange', function () { if (document.hidden) Player.suspend(); else Player.restore(); });
    A.tick(); setInterval(A.tick, 10000);

    Theme.init().then(start, start);
  };
  function start() {
    var act = Store.get('active'), pl = null;
    if (act === 'demo') pl = { id: 'demo', name: 'Démo', type: 'demo' };
    else Store.playlists().forEach(function (p) { if (p.id === act) pl = p; });
    if (pl) { A.reset('playlists'); A.connect(pl, true); }
    else A.reset('playlists');
    if (window.KMSBoot) KMSBoot.ready();
  };
  return A;
})();

if (document.readyState === 'complete') setTimeout(App.init, 0); else window.addEventListener('load', App.init);
