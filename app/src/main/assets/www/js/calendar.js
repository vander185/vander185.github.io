'use strict';
/* KMS Athan – calendrier islamique (hégirien) : mois, fêtes, Ramadan */
var Calendar = (function () {
  var K = null, off = 0;
  var DAY = 86400000;
  var WD = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
  var MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var DAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  /* [mois hégirien, jour, nom, nom arabe, fête majeure] */
  var EVENTS = [
    [1, 1, 'Nouvel an hégirien', 'رأس السنة الهجرية', 0],
    [1, 10, 'Achoura', 'عاشوراء', 0],
    [3, 12, 'Mawlid (naissance du Prophète ﷺ)', 'المولد النبوي', 0],
    [7, 27, 'Isra et Miraj', 'الإسراء والمعراج', 0],
    [8, 15, 'Nuit du milieu de Chaabane', 'ليلة النصف من شعبان', 0],
    [9, 1, 'Début du Ramadan', 'بداية رمضان', 1],
    [9, 21, 'Début des 10 dernières nuits', 'العشر الأواخر', 0],
    [9, 27, 'Laylat al-Qadr (nuit du 26 au 27)', 'ليلة القدر', 1],
    [10, 1, 'Aïd al-Fitr', 'عيد الفطر', 1],
    [12, 1, 'Début des 10 jours de Dhou al-Hijja', 'العشر من ذي الحجة', 0],
    [12, 8, 'Jour de Tarwiya', 'يوم التروية', 0],
    [12, 9, 'Jour d\'Arafat', 'يوم عرفة', 1],
    [12, 10, 'Aïd al-Adha', 'عيد الأضحى', 1],
    [12, 11, 'Jours de Tachriq (11 au 13)', 'أيام التشريق', 0]
  ];

  function noon(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12, 0, 0, 0); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12, 0, 0, 0); }
  function daysBetween(a, b) { return Math.round((noon(b) - noon(a)) / DAY); }
  function hp(d) { return Prayer.hijriParts(d); }
  function today() { return noon(new Date()); }

  /* Date grégorienne (midi) du 1er jour du mois hégirien (y, m) */
  function firstDay(y, m) {
    var t = today(), p = hp(t);
    var est = addDays(t, Math.round(((y - p.y) * 12 + (m - p.m)) * 29.5306) - (p.d - 1));
    for (var k = 0; k <= 6; k++) {
      var c = [addDays(est, k), addDays(est, -k)];
      for (var i = 0; i < 2; i++) { var q = hp(c[i]); if (q.y === y && q.m === m && q.d === 1) return c[i]; }
    }
    return est;
  }
  function norm(y, m) { while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return { y: y, m: m }; }
  function monthLen(y, m) { var n = norm(y, m + 1); return daysBetween(firstDay(y, m), firstDay(n.y, n.m)); }
  function evDate(y, e) { return addDays(firstDay(y, e[0]), e[1] - 1); }

  /* Prochaines fêtes à partir d'aujourd'hui */
  function upcoming(max) {
    var t = today(), p = hp(t), out = [];
    [p.y, p.y + 1].forEach(function (y) {
      EVENTS.forEach(function (e) {
        var d = evDate(y, e), n = daysBetween(t, d);
        if (n >= 0) out.push({ e: e, d: d, n: n, y: y });
      });
    });
    out.sort(function (a, b) { return a.n - b.n; });
    return out.slice(0, max || 6);
  }
  function inTxt(n) { return n === 0 ? 'aujourd\'hui' : n === 1 ? 'demain' : 'dans ' + n + ' jours'; }
  function gDate(d, year) { return d.getDate() + ' ' + MONTHS[d.getMonth()] + (year ? ' ' + d.getFullYear() : ''); }
  function gDay(d) { var s = DAYS[d.getDay()]; return s.charAt(0).toUpperCase() + s.slice(1) + ' ' + gDate(d, true); }

  /* Ramadan : en cours (jour n) ou dans combien de jours */
  function ramadan() {
    var t = today(), p = hp(t);
    if (p.m === 9) { var len = monthLen(p.y, 9); return { now: true, day: p.d, left: len - p.d + 1, eid: firstDay(p.y, 10) }; }
    var y = p.m < 9 ? p.y : p.y + 1, d = firstDay(y, 9);
    return { now: false, start: d, n: daysBetween(t, d), y: y };
  }
  /* Petite ligne pour l'écran principal */
  function nextEventLine() {
    try {
      var r = ramadan();
      if (r.now) return 'Ramadan · jour ' + r.day + ' · Aïd dans ' + r.left + ' j';
      var u = upcoming(1)[0];
      if (!u) return '';
      if (r.n <= 60 && r.n <= u.n + 30) return 'Ramadan ' + inTxt(r.n);
      return u.e[2] + ' ' + inTxt(u.n);
    } catch (e) { return ''; }
  }

  function ic(n) { return K.icon(n); }
  function render() {
    K.setView('calendar', key);
    var t = today(), p = hp(t), cur = norm(p.y, p.m + off), y = cur.y, m = cur.m;
    var f = firstDay(y, m), len = monthLen(y, m), last = addDays(f, len - 1);
    var lead = (f.getDay() + 6) % 7;
    var cells = '';
    for (var i = 0; i < lead; i++) cells += '<div class="cl-c x"></div>';
    var monthEv = [];
    for (var dd = 1; dd <= len; dd++) {
      var g = addDays(f, dd - 1), isT = daysBetween(t, g) === 0, ev = null;
      for (var j = 0; j < EVENTS.length; j++) if (EVENTS[j][0] === m && EVENTS[j][1] === dd) { ev = EVENTS[j]; monthEv.push({ e: ev, d: g, n: daysBetween(t, g) }); }
      var white = dd >= 13 && dd <= 15 && m !== 9;
      cells += '<div class="cl-c' + (isT ? ' t' : '') + (ev ? (ev[4] ? ' big' : ' ev') : '') + (m === 9 ? ' ram' : '') + (g.getDay() === 5 ? ' fri' : '') + '"' + (ev ? ' title="' + ev[2] + '"' : '') + '>' +
        '<b>' + dd + '</b><small>' + g.getDate() + (g.getDate() === 1 ? ' ' + MONTHS[g.getMonth()].slice(0, 4) + '.' : '') + '</small>' + (white ? '<i class="wd"></i>' : '') + '</div>';
    }
    var gSpan = MONTHS[f.getMonth()] + (f.getFullYear() !== last.getFullYear() ? ' ' + f.getFullYear() : '') + (f.getMonth() !== last.getMonth() ? ' – ' + MONTHS[last.getMonth()] : '') + ' ' + last.getFullYear();
    var r = ramadan(), L = K.loc(), tt = K.times ? K.times() : null, hm = K.hm;
    var ramHtml = r.now
      ? '<div class="cl-ram on"><div class="lb">Ramadan Moubarak · رمضان مبارك</div><div class="big num">Jour ' + r.day + '</div><div class="sub">Aïd al-Fitr dans ' + r.left + ' jour' + (r.left > 1 ? 's' : '') + ' (' + gDate(r.eid, true) + ')</div>' +
        (tt && hm ? '<div class="iftar"><span>Suhour jusqu\'à <b class="num">' + hm(tt[0]) + '</b></span><span>Iftar à <b class="num">' + hm(tt[4]) + '</b></span></div>' : '') + '</div>'
      : '<div class="cl-ram"><div class="lb">Ramadan ' + r.y + '</div><div class="big num">' + (r.n === 0 ? 'Aujourd\'hui' : r.n === 1 ? 'Demain' : r.n + ' jours') + '</div><div class="sub">' + (r.n > 1 ? 'avant le début, prévu le ' : 'début prévu le ') + gDay(r.start).toLowerCase() + '</div></div>';
    var up = upcoming(K.tv ? 4 : 8).map(function (u) {
      return '<div class="cl-ev' + (u.e[4] ? ' big' : '') + '"><div class="nm"><b>' + u.e[2] + '</b><span class="ar">' + u.e[3] + '</span></div><div class="dt"><span>' + gDay(u.d) + ' · ' + u.e[1] + ' ' + Prayer.HM[u.e[0] - 1] + ' ' + u.y + '</span><em>' + inTxt(u.n) + '</em></div></div>';
    }).join('');
    var mEv = monthEv.length ? monthEv.map(function (u) { return '<div class="cl-mev"><span class="dot' + (u.e[4] ? ' big' : '') + '"></span><b>' + u.e[1] + ' ' + Prayer.HM[m - 1] + '</b> · ' + u.e[2] + ' <span class="g">(' + gDate(u.d) + ')</span></div>'; }).join('') : '';
    var adj = Prayer.getAdj();
    var grid = '<div class="cl-cal">' +
      '<div class="cl-nav"><button class="q-btn' + (K.tv ? ' f' : '') + '" data-k="prev" aria-label="Mois précédent">‹</button><div class="cl-mt"><b>' + Prayer.HM[m - 1] + ' ' + y + '</b><span class="ar">' + Prayer.HM_AR[m - 1] + ' ' + y + ' هـ</span><small>' + gSpan + '</small></div><button class="q-btn" data-k="next" aria-label="Mois suivant">›</button></div>' +
      '<div class="cl-wd">' + WD.map(function (w) { return '<span>' + w + '</span>'; }).join('') + '</div>' +
      '<div class="cl-grid">' + cells + '</div>' +
      (mEv ? '<div class="cl-mevs">' + mEv + '</div>' : '') +
      '<div class="cl-leg"><span><i class="sq t"></i>Aujourd\'hui</span><span><i class="sq big"></i>Fête</span><span><i class="sq ev"></i>Date importante</span>' + (m !== 9 ? '<span><i class="wd"></i>Jours blancs</span>' : '') + '</div>' +
      '</div>';
    var side = '<div class="cl-side">' + ramHtml + '<div class="cl-h">Prochaines dates</div><div class="cl-evs">' + up + '</div>' +
      '<div class="cl-adj"><span>Décalage du calendrier : <b>' + (adj > 0 ? '+' : adj < 0 ? '−' : '') + Math.abs(adj) + ' j</b></span>' + (K.tv ? '<span>▲ ▼ pour ajuster</span>' : '<span class="b"><button class="q-btn" data-k="adj-" aria-label="Un jour plus tôt">−1 j</button><button class="q-btn" data-k="adj+" aria-label="Un jour plus tard">+1 j</button>' + (off ? '<button class="q-btn" data-k="today">Aujourd\'hui</button>' : '') + '</span>') + '</div>' +
      '<p class="cl-note">Dates calculées (calendrier Oumm al-Qura). Elles peuvent varier d\'un jour selon l\'observation de la lune : utilisez le décalage pour suivre votre mosquée.</p></div>';
    K.render('<div class="cl">' +
      '<div class="q-top"><button class="q-btn" data-k="back" aria-label="Retour">' + ic('back') + '</button><div class="q-ttl"><b>Calendrier islamique</b><span>Aujourd\'hui : ' + Prayer.hijri(t) + ' H · ' + gDay(t).toLowerCase() + '</span></div></div>' +
      '<div class="cl-body">' + grid + side + '</div>' +
      (K.tv ? '<div class="hint cl-hint">◀ ▶ : changer de mois · ▲ ▼ : décaler d\'un jour · OK : revenir à aujourd\'hui · Retour : horaires</div>' : '') +
      '</div>' + K.tabs('calendar'), 'cl-screen');
  }
  function act(k) {
    if (k === 'back') { K.home(); return; }
    if (k === 'prev') off--;
    else if (k === 'next') off++;
    else if (k === 'today') off = 0;
    else if (k === 'adj-' || k === 'adj+') { Prayer.setAdj(Prayer.getAdj() + (k === 'adj+' ? 1 : -1)); K.toast('Calendrier décalé de ' + Prayer.getAdj() + ' jour(s)'); }
    render();
  }
  function key(k) {
    if (k === 'back') { K.home(); return true; }
    if (k === 'left') act('prev'); else if (k === 'right') act('next');
    else if (k === 'up') act('adj+'); else if (k === 'down') act('adj-');
    else if (k === 'ok') act('today');
    return true;
  }
  return { init: function (k) { K = k; }, open: function () { off = 0; render(); }, act: act, nextEventLine: nextEventLine, upcoming: upcoming, ramadan: ramadan };
})();
