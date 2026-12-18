'use strict';
/* Listes et grilles virtualisées (seuls les éléments visibles sont dans le DOM : fluide même avec 20 000 chaînes)
   + navigation spatiale pour les écrans simples. */

function VList(el, o) {
  var self = { items: [], index: 0, top: 0, active: false, selected: -1 };
  var rows = o.rows, ih = o.itemHeight;
  el.className += ' vlist'; el.__list = self;
  var inner = document.createElement('div'); inner.className = 'vl-inner';
  var bar = document.createElement('div'); bar.className = 'vl-bar';
  var thumb = document.createElement('div'); thumb.className = 'vl-thumb'; bar.appendChild(thumb);
  var empty = document.createElement('div'); empty.className = 'vl-empty'; empty.textContent = o.empty || '';
  el.appendChild(inner); el.appendChild(bar); el.appendChild(empty);
  var slots = [];
  for (var i = 0; i < rows; i++) {
    var s = document.createElement('div');
    s.className = 'vl-row'; s.style.height = (ih - 8) + 'px'; s.style.marginBottom = '8px';
    inner.appendChild(s); slots.push({ el: s, idx: -1, item: null });
  }
  function fix() {
    var n = self.items.length;
    if (self.index < self.top + 1) self.top = Math.max(0, self.index - 1);
    if (self.index > self.top + rows - 2) self.top = Math.min(Math.max(0, n - rows), self.index - rows + 2);
    if (self.top > Math.max(0, n - rows)) self.top = Math.max(0, n - rows);
    if (self.top < 0) self.top = 0;
  }
  /* Quand la liste défile, on réutilise les lignes déjà dessinées (on les déplace) au lieu de tout redessiner. */
  function draw() {
    var n = self.items.length, need = [], free = [], byIdx = {}, i, s;
    for (i = 0; i < slots.length; i++) {
      s = slots[i];
      if (s.idx >= self.top && s.idx < self.top + rows && s.item === self.items[s.idx] && !byIdx[s.idx]) byIdx[s.idx] = s;
      else free.push(s);
    }
    for (i = 0; i < rows; i++) {
      var idx = self.top + i, it = self.items[idx];
      s = byIdx[idx];
      if (!s) {
        s = free.shift();
        s.idx = idx; s.item = it;
        s.el.innerHTML = it ? o.render(it, idx) : '';
        s.el.style.visibility = it ? '' : 'hidden';
      }
      s.el.__idx = idx;
      need.push(s);
      var cls = 'vl-row' + (it && idx === self.index ? (self.active ? ' focus' : ' cur') : '') + (it && idx === self.selected ? ' sel' : '');
      if (s.el.className !== cls) s.el.className = cls;
    }
    for (i = 0; i < need.length; i++) {
      if (inner.children[i] !== need[i].el) inner.insertBefore(need[i].el, inner.children[i] || null);
    }
    slots = need;
    empty.style.display = n ? 'none' : 'block';
    if (n > rows) {
      bar.style.display = 'block';
      thumb.style.height = Math.max(6, rows / n * 100) + '%';
      thumb.style.top = (self.top / n * 100) + '%';
    } else bar.style.display = 'none';
  }
  self.setItems = function (items, index) {
    self.items = items || [];
    self.index = Math.max(0, Math.min(index || 0, self.items.length - 1));
    self.top = 0;
    slots.forEach(function (s) { s.idx = -1; });
    fix(); draw();
  };
  self.setIndex = function (i) { if (i < 0 || i >= self.items.length) return; self.index = i; fix(); draw(); };
  self.move = function (d) {
    var n = self.items.length; if (!n) return false;
    var ni = self.index + d;
    if (ni < 0 || ni >= n) {
      if (Math.abs(d) === 1) return false;
      ni = ni < 0 ? 0 : n - 1;
      if (ni === self.index) return false;
    }
    self.index = ni; fix(); draw();
    if (o.onFocus) o.onFocus(self.items[ni], ni);
    return true;
  };
  self.page = function (dir) { return self.move(dir * (rows - 1)); };
  self.current = function () { return self.items[self.index]; };
  self.setActive = function (a) { self.active = a; draw(); };
  self.setSelected = function (i) { self.selected = i; draw(); };
  self.refresh = function () { slots.forEach(function (s) { s.idx = -1; }); draw(); };
  self.setEmpty = function (t) { empty.textContent = t; };
  draw();
  return self;
}

function VGrid(el, o) {
  var self = { items: [], index: 0, topRow: 0, active: false };
  var cols = o.cols, rows = o.rows, full = o.fullRows || rows;
  el.className += ' vgrid'; el.__list = self; self.isGrid = true;
  var inner = document.createElement('div'); inner.className = 'vg-inner';
  var empty = document.createElement('div'); empty.className = 'vl-empty'; empty.textContent = o.empty || '';
  el.appendChild(inner); el.appendChild(empty);
  var slots = [];
  for (var i = 0; i < cols * rows; i++) {
    var s = document.createElement('div'); s.className = 'card';
    inner.appendChild(s); slots.push({ el: s, idx: -1, item: null });
  }
  function fix() {
    var r = Math.floor(self.index / cols);
    if (r < self.topRow) self.topRow = r;
    if (r > self.topRow + full - 1) self.topRow = r - full + 1;
  }
  function draw() {
    var total = cols * rows, start = self.topRow * cols, need = [], free = [], byIdx = {}, i, s;
    for (i = 0; i < slots.length; i++) {
      s = slots[i];
      if (s.idx >= start && s.idx < start + total && s.item === self.items[s.idx] && !byIdx[s.idx]) byIdx[s.idx] = s;
      else free.push(s);
    }
    for (i = 0; i < total; i++) {
      var idx = start + i, it = self.items[idx];
      s = byIdx[idx];
      if (!s) {
        s = free.shift();
        s.idx = idx; s.item = it;
        s.el.innerHTML = it ? o.render(it, idx) : '';
        s.el.style.visibility = it ? '' : 'hidden';
      }
      s.el.__idx = idx;
      need.push(s);
      var cls = 'card' + (it && idx === self.index && self.active ? ' focus' : '');
      if (s.el.className !== cls) s.el.className = cls;
    }
    for (i = 0; i < need.length; i++) {
      if (inner.children[i] !== need[i].el) inner.insertBefore(need[i].el, inner.children[i] || null);
    }
    slots = need;
    empty.style.display = self.items.length ? 'none' : 'block';
  }
  self.setItems = function (items, index) {
    self.items = items || [];
    self.index = Math.max(0, Math.min(index || 0, self.items.length - 1));
    self.topRow = 0; slots.forEach(function (s) { s.idx = -1; });
    fix(); draw();
  };
  self.move = function (dx, dy) {
    var n = self.items.length; if (!n) return false;
    var col = self.index % cols, ni = self.index;
    if (dx) {
      if ((dx < 0 && col === 0) || (dx > 0 && (col === cols - 1 || ni + 1 >= n))) return false;
      ni += dx;
    }
    if (dy) {
      ni = self.index + dy * cols;
      if (ni < 0) { if (Math.abs(dy) > 1 && self.index >= cols) ni = col; else return false; }
      if (ni >= n) {
        var lastRow = Math.floor((n - 1) / cols);
        if (Math.floor(self.index / cols) < lastRow) ni = n - 1; else return false;
      }
    }
    self.index = ni; fix(); draw();
    if (o.onFocus) o.onFocus(self.items[ni], ni);
    return true;
  };
  self.current = function () { return self.items[self.index]; };
  self.setIndex = function (i) { if (i < 0 || i >= self.items.length) return; self.index = i; fix(); draw(); };
  self.setActive = function (a) { self.active = a; draw(); };
  self.refresh = function () { slots.forEach(function (s) { s.idx = -1; }); draw(); };
  self.setEmpty = function (t) { empty.textContent = t; };
  draw();
  return self;
}

/* Navigation spatiale : trouve l'élément .f le plus proche dans la direction demandée */
var Spatial = {
  list: function (root) {
    return Array.prototype.slice.call(root.querySelectorAll('.f')).filter(function (e) { return e.offsetParent !== null; });
  },
  move: function (root, cur, dir) {
    var list = Spatial.list(root);
    if (!cur || list.indexOf(cur) < 0) return list[0] || null;
    var a = cur.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    var best = null, bs = Infinity;
    list.forEach(function (e) {
      if (e === cur) return;
      var b = e.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2, main, cross;
      if (dir === 'left' || dir === 'right') {
        main = dir === 'left' ? ax - bx : bx - ax;
        var ov = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        cross = ov > 0 ? 0 : Math.abs(by - ay);
      } else {
        main = dir === 'up' ? ay - by : by - ay;
        var ovx = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        cross = ovx > 0 ? Math.abs(bx - ax) * 0.3 : Math.abs(bx - ax);
      }
      if (main <= 2) return;
      var sc = main + cross * 3;
      if (sc < bs) { bs = sc; best = e; }
    });
    return best;
  }
};

function withSpatial(s) {
  s.fEl = null;
  s.focus = function (el) {
    if (!el) return;
    if (s.fEl) s.fEl.classList.remove('focus');
    s.fEl = el; el.classList.add('focus');
    var p = el.parentNode;
    while (p && p !== document.body) {
      if (p.classList && p.classList.contains('scroll')) {
        var et = el.offsetTop - p.offsetTop;
        if (et < p.scrollTop) p.scrollTop = et - 10;
        else if (et + el.offsetHeight > p.scrollTop + p.clientHeight) p.scrollTop = et + el.offsetHeight - p.clientHeight + 10;
        break;
      }
      p = p.parentNode;
    }
  };
  s.blurAll = function () { if (s.fEl) s.fEl.classList.remove('focus'); };
  s.navigate = function (dir, root) {
    var n = Spatial.move(root || s.el, s.fEl, dir);
    if (n) { s.focus(n); return true; }
    return false;
  };
  s.focusFirst = function (root) { var l = Spatial.list(root || s.el); if (l.length) s.focus(l[0]); };
  s.focusAct = function (act, root) {
    var e = (root || s.el).querySelector('[data-act="' + act + '"]');
    if (e) s.focus(e); else s.focusFirst(root);
  };
  return s;
}
