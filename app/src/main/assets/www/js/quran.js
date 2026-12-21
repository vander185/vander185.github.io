'use strict';
/* KMS Athan – Coran : plusieurs lectures (Warsh, Hafs, Qâlûn, Shu‘ba, Ad-Dûrî, As-Sûsî, Al-Bazzî, Qunbul),
   lecture par page comme un moushaf. Textes et polices : Complexe du Roi Fahd (KFGQPC), sans modification. */
var Quran = (function () {
  var REMOTE = 'https://vander185.github.io/kms/adhan/';
  var RECITERS_W = {
    dosary: ['Ibrahim Al-Dosary', 'https://everyayah.com/data/warsh/warsh_ibrahim_aldosary_128kbps/'],
    jazaery: ['Yassin Al-Jazaery', 'https://everyayah.com/data/warsh/warsh_yassin_al_jazaery_64kbps/'],
    basit: ['Abdul Basit (Warsh)', 'https://everyayah.com/data/warsh/warsh_Abdul_Basit_128kbps/']
  };
  var RECITERS_H = {
    alafasy: ['Mishary Alafasy', 'https://everyayah.com/data/Alafasy_128kbps/'],
    husary: ['Mahmoud Al-Husary', 'https://everyayah.com/data/Husary_128kbps/'],
    basith: ['Abdul Basit', 'https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/'],
    sudais: ['Abdurrahman As-Sudais', 'https://everyayah.com/data/Abdurrahmaan_As-Sudais_192kbps/'],
    minshawi: ['Al-Minshawi', 'https://everyayah.com/data/Minshawy_Murattal_128kbps/']
  };
  /* Lectures (riwâyât). rec : récitations verset par verset disponibles (sinon pas de bouton écouter) */
  var RIW = [
    ['warsh', 'Warsh ‘an Nâfi‘', 'ورش عن نافع', 'Maghreb, Afrique de l’Ouest'],
    ['hafs', 'Hafs ‘an ‘Âsim', 'حفص عن عاصم', 'La plus répandue dans le monde'],
    ['qaloon', 'Qâlûn ‘an Nâfi‘', 'قالون عن نافع', 'Libye, Tunisie'],
    ['shouba', 'Shu‘ba ‘an ‘Âsim', 'شعبة عن عاصم', ''],
    ['doori', 'Ad-Dûrî ‘an Abî ‘Amr', 'الدوري عن أبي عمرو', 'Soudan, Afrique de l’Est'],
    ['soosi', 'As-Sûsî ‘an Abî ‘Amr', 'السوسي عن أبي عمرو', ''],
    ['bazzi', 'Al-Bazzî ‘an Ibn Kathîr', 'البزي عن ابن كثير', ''],
    ['qumbul', 'Qunbul ‘an Ibn Kathîr', 'قنبل عن ابن كثير', '']
  ];
  /* Écritures (polices). « uth » = écriture othmanie du Mushaf de Médine (police KFGQPC propre à chaque lecture) */
  var FONTS = [
    ['magh', 'Maghribi (moushaf marocain)', 'مغربي', 'KFX_magh', 1.2],
    ['uth', 'Médine (othmani)', 'مصحف المدينة', '', 1],
    ['amiri', 'Amiri', 'أميري', 'Amiri Quran', 1],
    ['scheh', 'Schéhérazade', 'شهرزاد', 'KFX_scheh', 1.05],
    ['naskh', 'Naskh', 'نسخ', 'KFX_naskh', 0.95],
    ['lateef', 'Lateef', 'لطيف', 'KFX_lateef', 1.3]
  ];
  var FONT_FILES = { scheh: 'scheherazade', naskh: 'naskh', lateef: 'lateef', magh: 'aalmaghribi' };
  function font() { for (var i = 0; i < FONTS.length; i++) if (FONTS[i][0] === st.font) return FONTS[i]; return FONTS[0]; }
  function riw(k) { for (var i = 0; i < RIW.length; i++) if (RIW[i][0] === k) return RIW[i]; return RIW[0]; }
  function reciters() { return st.riw === 'warsh' ? RECITERS_W : st.riw === 'hafs' ? RECITERS_H : null; }
  function recKey() { var R = reciters(); if (!R) return null; var k = st.riw === 'hafs' ? st.recH : st.reciter; return R[k] ? k : Object.keys(R)[0]; }
  function pages() { return (D && D.n) || 604; }
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return AR[+d]; }); }
  function pad3(n) { return ('00' + n).slice(-3); }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function store(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var D = null, K = null, tab = 'sura', fIdx = 0, items = [];
  var st = load('kmsadhan_quran', null) || { page: 1, size: 0, night: false, reciter: 'dosary', last: null };
  if (!st.riw) st.riw = 'warsh';
  /* Écriture par défaut : maghribi (moushaf marocain) */
  if (!st.font || st.fontV !== 2) { st.font = 'magh'; st.fontV = 2; }
  if (!st.lastBy) st.lastBy = { warsh: st.last || null };
  st.last = st.lastBy[st.riw] || null;
  var fontsDone = {};
  function addFont(k, fam) {
    if (fontsDone[fam]) return;
    fontsDone[fam] = 1;
    var css = document.createElement('style');
    css.textContent = "@font-face { font-family: '" + fam + "'; src: url(fonts/" + k + ".woff2) format('woff2'), url(" + REMOTE + 'fonts/' + k + ".woff2) format('woff2'); font-display: block; }";
    document.head.appendChild(css);
  }
  function loadFonts() {
    var f = font();
    if (f[0] === 'uth') addFont(st.riw, 'KFG_' + st.riw);
    else if (FONT_FILES[f[0]]) addFont(FONT_FILES[f[0]], f[3]);
  }

  function ensure(done) {
    var k = st.riw, g = k === 'warsh' ? 'KMSQuranData' : 'KMSQuran_' + k, f = k === 'warsh' ? 'data/quran.js' : 'data/q-' + k + '.js';
    loadFonts();
    if (window[g]) { D = window[g]; return done(); }
    K.toast('Chargement du Coran (' + riw(k)[1] + ')…');
    function add(src, fail) {
      var s = document.createElement('script'); s.src = src;
      s.onload = function () { if (window[g]) { D = window[g]; done(); } else fail(); };
      s.onerror = fail; document.body.appendChild(s);
    }
    add(f, function () { add(REMOTE + f, function () { K.toast('Impossible de charger le Coran (connexion ?)'); }); });
  }
  function setRiw(k) {
    stop();
    st.lastBy[st.riw] = st.last;
    st.riw = k; st.last = st.lastBy[k] || null; store('kmsadhan_quran', st);
    tab = 'sura';
    ensure(function () { K.toast('Lecture : ' + riw(k)[1]); index('s1'); });
  }
  /* page -> liste de [sourate, verset] */
  function pageVerses(p) {
    var a = D.p[p - 1], b = D.p[p] || [115, 1], out = [], s = a[0], v = a[1];
    while (s < b[0] || (s === b[0] && v < b[1])) {
      out.push([s, v]);
      v++; if (v > D.s[s - 1][3]) { s++; v = 1; }
      if (s > 114) break;
    }
    return out;
  }
  function pageOf(s, v) { var lo = 1; for (var i = 0; i < D.p.length; i++) { var x = D.p[i]; if (x[0] < s || (x[0] === s && x[1] <= v)) lo = i + 1; else break; } return lo; }
  function juzOf(p) { var a = D.p[p - 1], j = 1; for (var i = 0; i < D.j.length; i++) { var x = D.j[i]; if (x[0] < a[0] || (x[0] === a[0] && x[1] <= a[1])) j = i + 1; } return j; }

  /* ---------- Index ---------- */
  function index(focusKey) {
    K.setView('qindex', keyIndex);
    var last = st.last, list;
    if (tab === 'riw') list = RIW.map(function (x) { return { key: 'r:' + x[0], n: x[0] === st.riw ? '✓' : '', ar: x[2], fr: x[1], sub: (x[3] ? x[3] + ' · ' : '') + (x[0] === 'warsh' || x[0] === 'hafs' ? 'avec récitation' : 'lecture seulement'), go: function () { setRiw(x[0]); } }; });
    else if (tab === 'sura') list = D.s.map(function (x, i) { return { key: 's' + (i + 1), n: i + 1, ar: x[0], fr: x[1], sub: (x[2] === 'M' ? 'Mecquoise' : 'Médinoise') + ' · ' + x[3] + ' versets', go: function () { open(pageOf(i + 1, 1)); } }; });
    else list = D.j.map(function (x, i) { return { key: 'j' + (i + 1), n: i + 1, ar: 'الجزء ' + arNum(i + 1), fr: 'Juz ' + (i + 1), sub: 'Commence à ' + D.s[x[0] - 1][1] + ', verset ' + x[1], go: function () { open(pageOf(x[0], x[1])); } }; });
    items = [];
    if (last) items.push({ key: 'cont', go: function () { open(last.page); } });
    items.push({ key: 'tab:sura', go: function () { tab = 'sura'; index('tab:sura'); } }, { key: 'tab:juz', go: function () { tab = 'juz'; index('tab:juz'); } }, { key: 'tab:riw', go: function () { tab = 'riw'; index('tab:riw'); } });
    items = items.concat(list);
    var html = '<div class="q-wrap"><div class="q-top"><button class="q-btn f0" data-k="back" aria-label="Retour">' + K.icon('back') + '</button><div class="q-ttl"><b class="ar">القرآن الكريم</b><span>Lecture ' + riw(st.riw)[1] + '</span></div></div>' +
      (last ? '<button class="q-cont" data-k="cont"><span>Reprendre la lecture</span><b>' + D.s[last.s - 1][1] + ' · page ' + last.page + '</b></button>' : '') +
      '<div class="q-tabs"><button data-k="tab:sura" class="' + (tab === 'sura' ? 'on' : '') + '">Sourates</button><button data-k="tab:juz" class="' + (tab === 'juz' ? 'on' : '') + '">Juz</button><button data-k="tab:riw" class="' + (tab === 'riw' ? 'on' : '') + '">Lectures</button></div>' +
      '<div class="q-list" id="qlist">' + list.map(function (it) {
        return '<button class="q-it" data-k="' + it.key + '"><span class="q-n">' + it.n + '</span><span class="q-t"><b>' + it.fr + '</b><small>' + it.sub + '</small></span><span class="q-ar ar">' + it.ar + '</span></button>';
      }).join('') + '</div></div>' + K.tabs('quran');
    K.render(html, 'q-screen');
    fIdx = Math.max(0, items.map(function (x) { return x.key; }).indexOf(focusKey || (tab === 'riw' ? 'r:' + st.riw : last ? 'cont' : 's1')));
    focus();
  }
  function focus() {
    if (!K.tv) return;
    var els = K.root.querySelectorAll('[data-k]'), key = items[fIdx] && items[fIdx].key;
    Array.prototype.forEach.call(els, function (e) { e.classList.toggle('f', e.getAttribute('data-k') === key); });
    var el = K.root.querySelector('[data-k="' + key + '"].f');
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }
  function keyIndex(k) {
    if (k === 'back') return K.home();
    if (k === 'up' || k === 'down' || k === 'left' || k === 'right') {
      var key = items[fIdx].key;
      var keys = items.map(function (x) { return x.key; }), first = keys.indexOf(tab === 'sura' ? 's1' : tab === 'juz' ? 'j1' : 'r:' + RIW[0][0]), grid = K.tv ? 2 : 1;
      if (key.indexOf('tab:') === 0) {
        var TB = ['tab:sura', 'tab:juz', 'tab:riw'], ti = TB.indexOf(key);
        if (k === 'left' || k === 'right') fIdx = keys.indexOf(TB[(ti + (k === 'right' ? 1 : 2)) % 3]);
        else if (k === 'down') fIdx = first;
        else if (k === 'up' && keys[0] === 'cont') fIdx = 0;
      } else if (key === 'cont') { if (k === 'down') fIdx = keys.indexOf('tab:sura'); }
      else {
        var pos = fIdx - first;
        if (k === 'down') fIdx = Math.min(items.length - 1, fIdx + grid);
        else if (k === 'up') fIdx = pos - grid < 0 ? keys.indexOf('tab:' + tab) : fIdx - grid;
        else if (grid > 1 && k === 'right') fIdx = Math.min(items.length - 1, fIdx + 1);
        else if (grid > 1 && k === 'left') fIdx = Math.max(first, fIdx - 1);
      }
      focus(); return true;
    }
    if (k === 'ok') { items[fIdx].go(); return true; }
  }

  /* ---------- Lecture ---------- */
  var page = 1, audio = null, playing = null, bar = true, barF = -1;
  function size() { return st.size || (K.tv ? 46 : 27); }
  function open(p) { page = Math.max(1, Math.min(pages(), p)); read(); }
  function read() {
    K.setView('qread', keyRead);
    var vs = pageVerses(page), s0 = vs[0][0], html = '', F = font(), uth = F[0] === 'uth';
    loadFonts();
    vs.forEach(function (x) {
      var s = x[0], v = x[1];
      if (v === 1) {
        html += '<div class="q-head"><span>' + D.s[s - 1][0] + '</span></div>';
        if (s !== 9 && !(s === 1 && (!D.k || D.b1))) html += '<div class="q-basm">' + (D.b || D.t[0][0]) + '</div>';
      }
      /* Écriture othmanie : la police KFGQPC dessine elle-même le numéro en rosette.
         Autres écritures : texte sans numéro + rosette ۝ classique. */
      var tx = D.t[s - 1][v - 1], num;
      if (uth) num = D.k ? '' : ' ' + arNum(v);
      else {
        if (D.k) tx = tx.split('\u00a0')[0];
        /* Police maghribi : le yâ final sans points (ے) s'écrit avec ى ; la rosette reste en Amiri */
        /* + tanwîn « ouvert » dessiné par la police avec le signe de tanwîn habituel */
        if (F[0] === 'magh') tx = tx.replace(/\u06D2/g, '\u0649').replace(/\u08F0/g, '\u064B').replace(/\u08F1/g, '\u064C').replace(/\u08F2/g, '\u064D');
        num = ' <span class="q-m"' + (F[0] === 'magh' ? ' style="font-family:\'Amiri Quran\';font-size:.8em"' : '') + '>\u06DD' + arNum(v) + '</span>';
      }
      html += '<span class="q-v" id="v' + s + '_' + v + '">' + tx + num + '</span> ';
    });
    st.last = { s: s0, page: page }; st.lastBy[st.riw] = st.last; store('kmsadhan_quran', st);
    var RC = reciters(), rec = RC ? RC[recKey()] : null;
    var ff = "font-family:'" + (uth ? 'KFG_' + st.riw : F[3]) + "','Amiri Quran',serif;";
    K.render('<div class="q-read' + (st.night ? ' night' : '') + (bar ? '' : ' nobar') + '">' +
      '<div class="q-bar"><button class="q-btn" data-k="back" aria-label="Sourates">' + K.icon('back') + '</button>' +
      '<div class="q-bt"><b>' + D.s[s0 - 1][1] + '</b><span>' + riw(st.riw)[1] + ' · Juz ' + juzOf(page) + ' · page ' + page + ' / ' + pages() + '</span></div>' +
      (rec ? '<button class="q-btn" data-k="play" aria-label="Écouter">' + K.icon(playing ? 'pause' : 'play') + '</button>' : '') +
      '<button class="q-btn" data-k="minus" aria-label="Texte plus petit">A−</button><button class="q-btn" data-k="plus" aria-label="Texte plus grand">A+</button>' +
      '<button class="q-btn" data-k="night" aria-label="Mode nuit">' + K.icon(st.night ? 'sun' : 'moon') + '</button>' +
      '<button class="q-btn q-rec q-riw" data-k="riwsel">✎ ' + riw(st.riw)[1] + '</button>' +
      '<button class="q-btn q-rec q-riw" dir="rtl" data-k="font">الخط : ' + F[2] + '</button>' +
      (rec ? '<button class="q-btn q-rec" data-k="rec">' + rec[0] + '</button>' : '') + '</div>' +
      '<div class="q-page" id="qpage"><div class="q-frame"><div class="q-txt ar" style="' + ff + 'font-size:' + Math.round(size() * F[4]) + 'px">' + html + '</div>' +
      '<div class="q-pn">' + arNum(page) + '</div></div></div>' +
      (K.tv ? '<div class="q-hint">◀ page suivante · ▶ page précédente · ▲▼ défiler · ▲ tout en haut : options (taille, écriture, nuit…) · OK : écouter / pause · Retour : sourates</div>' : '') +
      '</div>' + (K.tv ? '' : ''), 'q-screen');
    if (playing) markPlaying();
    var pg = document.getElementById('qpage');
    if (pg) pg.scrollTop = 0;
    barFocus();
  }
  /* Télécommande : ▲ en haut de la page monte sur la barre d'options ; ◀ ▶ pour choisir, OK pour valider, ▼ pour revenir au texte */
  function barBtns() { return K.root.querySelectorAll('.q-bar [data-k]'); }
  function barFocus() {
    if (!K.tv) return;
    var b = barBtns();
    if (barF >= b.length) barF = b.length - 1;
    Array.prototype.forEach.call(b, function (e, i) { e.classList.toggle('f', i === barF); });
  }
  function turn(d) { if (page + d < 1 || page + d > pages()) return; page += d; read(); }
  function keyRead(k) {
    var pg = document.getElementById('qpage');
    if (barF >= 0) {
      var b = barBtns();
      if (k === 'left') { barF = Math.max(0, barF - 1); barFocus(); return true; }
      if (k === 'right') { barF = Math.min(b.length - 1, barF + 1); barFocus(); return true; }
      if (k === 'down' || k === 'up') { if (k === 'down') { barF = -1; barFocus(); } return true; }
      if (k === 'ok') {
        var key = b[barF] && b[barF].getAttribute('data-k');
        if (key === 'back' || key === 'riwsel') barF = -1;
        if (key) act(key);
        return true;
      }
      if (k === 'back') { barF = -1; barFocus(); return true; }
    }
    if (k === 'up' && (!pg || pg.scrollTop <= 0)) { barF = Math.min(2, barBtns().length - 1); barFocus(); return true; }
    if (k === 'back') { stop(); index(); return true; }
    if (k === 'left') { turn(1); return true; }
    if (k === 'right') { turn(-1); return true; }
    if (k === 'up' || k === 'down') { if (pg) pg.scrollTop += (k === 'down' ? 1 : -1) * (K.tv ? 220 : 120); return true; }
    if (k === 'ok') { toggle(); return true; }
    if (k === 'red') { act('font'); return true; }
    if (k === 'green') { act('riwsel'); return true; }
  }
  function act(k) {
    if (k === 'back') return K.view === 'qread' ? (stop(), index()) : K.home();
    if (k === 'play') return toggle();
    if (k === 'riwsel') { stop(); tab = 'riw'; return index('r:' + st.riw); }
    if (k === 'font') {
      var fi = 0; for (var i = 0; i < FONTS.length; i++) if (FONTS[i][0] === font()[0]) fi = i;
      st.font = FONTS[(fi + 1) % FONTS.length][0]; store('kmsadhan_quran', st);
      K.toast('Écriture : ' + font()[1] + ' · ' + font()[2]); loadFonts();
      return read();
    }
    if (k === 'minus' || k === 'plus') { st.size = Math.max(16, Math.min(80, size() + (k === 'plus' ? 2 : -2))); store('kmsadhan_quran', st); return read(); }
    if (k === 'night') { st.night = !st.night; store('kmsadhan_quran', st); return read(); }
    if (k === 'rec') {
      var RC = reciters(); if (!RC) return;
      var ks = Object.keys(RC), nk = ks[(ks.indexOf(recKey()) + 1) % ks.length];
      if (st.riw === 'hafs') st.recH = nk; else st.reciter = nk;
      store('kmsadhan_quran', st); K.toast('Récitateur : ' + RC[nk][0]); if (playing) { var p = playing; stop(); play(p[0], p[1]); } return read();
    }
    if (k === 'cont' || k.indexOf('tab:') === 0 || k.indexOf('r:') === 0 || /^[sj]\d+$/.test(k)) {
      for (var i = 0; i < items.length; i++) if (items[i].key === k) { fIdx = i; return items[i].go(); }
    }
  }

  /* ---------- Récitation (verset par verset, la page tourne toute seule) ---------- */
  function toggle() {
    if (!reciters()) { K.toast('Pas de récitation verset par verset pour cette lecture'); return; }
    if (playing) stop(); else { var vs = pageVerses(page); play(vs[0][0], vs[0][1]); } read();
  }
  function play(s, v) {
    if (!audio) {
      audio = new Audio();
      audio.addEventListener('ended', next);
      audio.addEventListener('error', function () { K.toast('Récitation indisponible (connexion ?)'); stop(); if (K.view === 'qread') read(); });
    }
    playing = [s, v];
    var RC = reciters(); if (!RC) return stop();
    audio.src = RC[recKey()][1] + pad3(s) + pad3(v) + '.mp3';
    var pr = audio.play(); if (pr && pr.catch) pr.catch(function () {});
    var p = pageOf(s, v);
    if (K.view === 'qread' && p !== page) { page = p; read(); } else markPlaying();
  }
  function next() {
    if (!playing) return;
    var s = playing[0], v = playing[1] + 1;
    if (v > D.s[s - 1][3]) { s++; v = 1; }
    if (s > 114) return stop();
    play(s, v);
  }
  function stop() { if (audio) { try { audio.pause(); } catch (e) {} } playing = null; markPlaying(); }
  function markPlaying() {
    Array.prototype.forEach.call(K.root.querySelectorAll('.q-v.cur'), function (e) { e.classList.remove('cur'); });
    if (!playing) return;
    var el = document.getElementById('v' + playing[0] + '_' + playing[1]);
    if (el) { el.classList.add('cur'); if (el.scrollIntoView) el.scrollIntoView({ block: 'center' }); }
  }

  /* Glisser pour tourner la page (téléphone) ; toucher le texte pour cacher la barre */
  var tx = null, ty = 0;
  document.addEventListener('touchstart', function (e) { if (K && K.view === 'qread' && e.touches.length === 1) { tx = e.touches[0].clientX; ty = e.touches[0].clientY; } }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (tx === null || !K || K.view !== 'qread') return;
    var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) turn(dx > 0 ? 1 : -1);
  }, { passive: true });

  return {
    init: function (k) { K = k; },
    openIndex: function () { ensure(function () { index(); }); },
    act: act,
    stop: stop
  };
})();
