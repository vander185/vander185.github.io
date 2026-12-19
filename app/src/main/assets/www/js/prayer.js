'use strict';
/* Calcul des horaires de prière (formules astronomiques classiques, type PrayTimes).
   Renvoie des instants UTC (ms) : [Fajr, Chourouk, Duhr, Asr, Maghrib, Isha]. */
var Prayer = (function () {
  var NAMES = [
    { k: 'fajr', fr: 'Fajr', ar: 'الفجر' }, { k: 'sunrise', fr: 'Chourouk', ar: 'الشروق' },
    { k: 'dhuhr', fr: 'Duhr', ar: 'الظهر' }, { k: 'asr', fr: 'Asr', ar: 'العصر' },
    { k: 'maghrib', fr: 'Maghrib', ar: 'المغرب' }, { k: 'isha', fr: 'Isha', ar: 'العشاء' }
  ];
  var METHODS = {
    '12': { label: '12° (UOIF, France)', fajr: 12, isha: 12 },
    '15': { label: '15° (mosquées de Bruxelles)', fajr: 15, isha: 15 },
    '18': { label: '18° / 17° (Ligue islamique mondiale, Belgique)', fajr: 18, isha: 17 },
    '19': { label: '19° / 90 min (Oumm al-Qura)', fajr: 18.5, ishaMin: 90 },
    'maroc': { label: '19° / 17° (Maroc)', fajr: 19, isha: 17 }
  };
  var dr = Math.PI / 180;
  function s(x) { return Math.sin(x * dr); } function c(x) { return Math.cos(x * dr); } function t(x) { return Math.tan(x * dr); }
  function as(x) { return Math.asin(x) / dr; } function ac(x) { return Math.acos(Math.max(-1, Math.min(1, x))) / dr; }
  function a2(y, x) { return Math.atan2(y, x) / dr; } function fx(a, b) { a = a - b * Math.floor(a / b); return a < 0 ? a + b : a; }

  /* y, m (1-12), d : date locale ; lat, lon ; o = { method, asr (1 Shafi'i / 2 Hanafi), adj: {fajr: min, ...} } */
  function times(y, m, d, lat, lon, o) {
    o = o || {};
    var me = METHODS[o.method] || METHODS['12'], fac = o.asr === 2 ? 2 : 1;
    var Y = y, M = m;
    if (M <= 2) { Y -= 1; M += 12; }
    var A = Math.floor(Y / 100), B = 2 - A + Math.floor(A / 4);
    var jd = Math.floor(365.25 * (Y + 4716)) + Math.floor(30.6001 * (M + 1)) + d + B - 1524.5 - lon / 360;
    function sun(j) {
      var D = j - 2451545, g = fx(357.529 + 0.98560028 * D, 360), q = fx(280.459 + 0.98564736 * D, 360),
        L = fx(q + 1.915 * s(g) + 0.02 * s(2 * g), 360), e = 23.439 - 0.00000036 * D, RA = fx(a2(c(e) * s(L), c(L)) / 15, 24);
      return { dec: as(s(e) * s(L)), eq: q / 15 - RA };
    }
    function noon(tt) { return fx(12 - sun(jd + tt).eq, 24); }
    function ang(a, tt, ccw) { var dec = sun(jd + tt).dec, T = ac((-s(a) - s(dec) * s(lat)) / (c(dec) * c(lat))) / 15; return noon(tt) + (ccw ? -T : T); }
    function asr(tt) { var dec = sun(jd + tt).dec; return ang(-Math.atan(1 / (fac + t(Math.abs(lat - dec)))) / dr, tt); }
    var sunrise = ang(0.833, 6 / 24, true), sunset = ang(0.833, 18 / 24);
    var fajr = ang(me.fajr, 5 / 24, true), isha = me.ishaMin ? sunset + me.ishaMin / 60 : ang(me.isha, 18 / 24);
    /* Hautes latitudes (nuits courtes en été, quand l'angle n'est jamais atteint) :
       méthode « angle » — Fajr au plus tôt (angle/60) de la nuit avant le lever, Isha au plus tard (angle/60) de la nuit après le coucher */
    var night = 24 - (sunset - sunrise);
    var pf = me.fajr / 60 * night;
    if (isNaN(fajr) || sunrise - fajr > pf) fajr = sunrise - pf;
    if (!me.ishaMin) { var pi = me.isha / 60 * night; if (isNaN(isha) || isha - sunset > pi) isha = sunset + pi; }
    var h = [fajr, sunrise, noon(0.5), asr(13 / 24), sunset, isha];
    var base = Date.UTC(y, m - 1, d), adj = o.adj || {};
    return h.map(function (x, i) {
      var ms = base + Math.round((x - lon / 15) * 60) * 60000;
      return ms + (adj[NAMES[i].k] || 0) * 60000;
    });
  }
  /* Horaires pour le jour local de « date » */
  function forDate(date, lat, lon, o) { return times(date.getFullYear(), date.getMonth() + 1, date.getDate(), lat, lon, o); }

  /* Date hégirienne (Intl si possible, sinon calcul arithmétique).
     ADJ : décalage choisi par l'utilisateur (−2 à +2 jours) pour suivre sa mosquée / l'observation de la lune */
  var HM = ['Mouharram', 'Safar', 'Rabi al-Awwal', 'Rabi al-Thani', 'Joumada al-Oula', 'Joumada al-Thania', 'Rajab', 'Chaabane', 'Ramadan', 'Chawwal', 'Dhou al-Qi\'da', 'Dhou al-Hijja'];
  var HM_AR = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  var ADJ = 0;
  try { ADJ = parseInt(localStorage.getItem('kmsadhan_hadj'), 10) || 0; } catch (e) { ADJ = 0; }
  var FMT = null, FMT_OK = null;
  /* { d, m (1-12), y } pour le jour local de « date » */
  function hijriParts(date) {
    var dd = new Date(date.getFullYear(), date.getMonth(), date.getDate() + ADJ, 12, 0, 0, 0);
    if (FMT_OK !== false) {
      try {
        if (!FMT) { FMT = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' }); FMT_OK = FMT.resolvedOptions().calendar.indexOf('islamic') === 0 && !!FMT.formatToParts; }
        if (FMT_OK) {
          var p = {}; FMT.formatToParts(dd).forEach(function (x) { p[x.type] = x.value; });
          var mi = parseInt(p.month, 10), yy = parseInt(p.year, 10), da = parseInt(p.day, 10);
          if (mi >= 1 && mi <= 12 && yy > 1400 && da >= 1 && da <= 30) return { d: da, m: mi, y: yy };
        }
      } catch (e) { FMT_OK = false; }
    }
    var jd = Math.floor(Date.UTC(dd.getFullYear(), dd.getMonth(), dd.getDate()) / 86400000 + 2440587.5) + 1, l = jd - 1948440 + 10632, n = Math.floor((l - 1) / 10631);
    l = l - 10631 * n + 354;
    var j = Math.floor((10985 - l) / 5316) * Math.floor(50 * l / 17719) + Math.floor(l / 5670) * Math.floor(43 * l / 15238);
    l = l - Math.floor((30 - j) / 15) * Math.floor(17719 * j / 50) - Math.floor(j / 16) * Math.floor(15238 * j / 43) + 29;
    var mo = Math.floor(24 * l / 709), da2 = l - Math.floor(709 * mo / 24), ye = 30 * n + j - 30;
    return { d: da2, m: mo, y: ye };
  }
  function hijri(date) { var p = hijriParts(date); return p.d + ' ' + HM[p.m - 1] + ' ' + p.y; }
  function getAdj() { return ADJ; }
  function setAdj(n) { ADJ = Math.max(-2, Math.min(2, n | 0)); try { localStorage.setItem('kmsadhan_hadj', String(ADJ)); } catch (e) {} }
  return { NAMES: NAMES, METHODS: METHODS, times: times, forDate: forDate, hijri: hijri, hijriParts: hijriParts, HM: HM, HM_AR: HM_AR, getAdj: getAdj, setAdj: setAdj };
})();
if (typeof module !== 'undefined') module.exports = Prayer;
