'use strict';
/* Utilisation au doigt (téléphone, tablette) : toucher = sélectionner + valider, glisser = faire défiler les listes.
   Sans effet sur une TV pilotée à la télécommande. */
(function () {
  function stagePoint(cx, cy) {
    var st = document.getElementById('stage').getBoundingClientRect(), sc = App.scale || 1;
    return { x: (cx - st.left) / sc, y: (cy - st.top) / sc };
  }
  function closest(el, sel) {
    while (el && el.nodeType === 1) {
      if (el.matches ? el.matches(sel) : el.webkitMatchesSelector(sel)) return el;
      el = el.parentNode;
    }
    return null;
  }

  /* ---------- Toucher ---------- */
  document.addEventListener('click', function (ev) {
    if (App.isLoading()) return;
    var t = ev.target;
    var d = App.topDialog();
    if (d) {
      var b = closest(t, '.f');
      if (b && d.el.contains(b)) {
        if (b.tagName === 'INPUT') return;
        d.focus(b); d.key('enter');
      } else if (!closest(t, '.dlg')) d.key('back');
      return;
    }
    var s = App.top(); if (!s) return;
    var p = stagePoint(ev.clientX, ev.clientY);

    var inp = closest(t, 'input');
    if (inp) { if (s.focus) s.focus(inp); return; }

    var row = closest(t, '.vl-row, .card');
    if (row && row.__idx != null) {
      var box = closest(row, '.vlist, .vgrid'), L = box && box.__list;
      if (L && s.tapList && s.tapList(L, row.__idx)) return;
      if (L) { L.setIndex(row.__idx); if (s.key) s.key('enter'); return; }
    }
    if (s.tapEl && s.tapEl(t)) return;
    var f = closest(t, '.f');
    if (f && s.focus && s.el.contains(f)) { s.focus(f); s.key('enter'); return; }
    if (s.tap) s.tap(p.x, p.y, t);
  });

  /* ---------- Glisser pour faire défiler ---------- */
  var drag = null, pan = null;
  function setPan(el, axis, v) {
    el.setAttribute(axis === 'x' ? 'data-x' : 'data-y', v);
    var t = axis === 'x' ? 'translateX(' + v + 'px)' : 'translateY(' + v + 'px)';
    el.style.transform = t; el.style.webkitTransform = t;
  }
  document.addEventListener('touchstart', function (ev) {
    pan = null;
    var tr = closest(ev.target, '.rail-track'), hin = closest(ev.target, '.home-inner');
    if ((tr || hin) && ev.touches.length === 1) {
      pan = { tr: tr, hin: hin, x: ev.touches[0].clientX, y: ev.touches[0].clientY, axis: null,
        ox: tr ? Number(tr.getAttribute('data-x') || 0) : 0, oy: hin ? Number(hin.getAttribute('data-y') || 0) : 0 };
      drag = null; return;
    }
    var box = closest(ev.target, '.vlist, .vgrid, .scroll');
    if (!box || ev.touches.length !== 1) { drag = null; return; }
    drag = { box: box, y: ev.touches[0].clientY, moved: false };
  }, { passive: true });
  document.addEventListener('touchmove', function (ev) {
    if (pan) {
      var sc0 = App.scale || 1, dx = (ev.touches[0].clientX - pan.x) / sc0, dy = (ev.touches[0].clientY - pan.y) / sc0;
      if (!pan.axis && Math.abs(dx) + Math.abs(dy) > 12) pan.axis = pan.tr && Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      if (pan.axis === 'x') {
        var maxX = Math.min(0, 1840 - 80 - pan.tr.scrollWidth);
        setPan(pan.tr, 'x', Math.max(maxX, Math.min(0, pan.ox + dx)));
      } else if (pan.axis === 'y' && pan.hin) {
        var maxY = Math.min(0, (pan.hin.parentNode.clientHeight || 970) - pan.hin.scrollHeight);
        setPan(pan.hin, 'y', Math.max(maxY, Math.min(0, pan.oy + dy)));
      }
      return;
    }
    if (!drag) return;
    var y = ev.touches[0].clientY, sc = App.scale || 1, L = drag.box.__list;
    var step = (L && L.isGrid ? 420 : 80) * sc;
    var dy = y - drag.y;
    if (drag.box.classList.contains('scroll') && !L) {
      drag.box.scrollTop -= dy / sc; drag.y = y; drag.moved = true; return;
    }
    while (Math.abs(dy) >= step) {
      var dir = dy > 0 ? -1 : 1;
      if (L) { if (L.isGrid) L.move(0, dir); else L.move(dir); }
      drag.y += dy > 0 ? step : -step;
      dy = y - drag.y; drag.moved = true;
    }
  }, { passive: true });
  document.addEventListener('touchend', function () { drag = null; pan = null; }, { passive: true });
})();
