/* KMS TV – ce que la personne regarde d'habitude, d'après les titres de son historique (qui reste sur la télé).
   Sert à proposer d'autres vidéos sur les mêmes sujets, et à écarter celles qui n'ont rien à voir. */
var Gouts = (function () {
  'use strict';
  var ENOUGH = 0.45, STOP = {};
  var MARKS = /[\u0300-\u036f\u0610-\u061a\u0640\u064b-\u065f\u0670\u06d6-\u06ed]/g;
  var SPLIT = /[^0-9A-Za-z\u00c0-\u024f\u0300-\u036f\u0370-\u052f\u0591-\u05f4\u0610-\u061a\u0620-\u0669\u066e-\u06d3\u06d5-\u06ed\u06fa-\u06ff\u0750-\u077f\u1e00-\u1eff\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]+/;

  /* un mot sans majuscule, accent, voyelle arabe, article « al » ni pluriel : « Recettes » = « recette » */
  function simple(w) {
    var p = w.toLowerCase(); try { p = p.normalize('NFD'); } catch (e) {}
    p = p.replace(MARKS, '').replace(/œ/g, 'oe').replace(/æ/g, 'ae').replace(/\u0629/g, '\u0647').replace(/\u0649/g, '\u064a');
    if (p.length >= 5 && p.slice(0, 2) === '\u0627\u0644') p = p.slice(2);
    if (p.length >= 5 && /[sx]$/.test(p) && !/ss$/.test(p)) p = p.slice(0, -1);
    return p;
  }
  /* mots qui ne disent rien du sujet : français, anglais, néerlandais, espagnol, arabe, darija */
  ('les des une aux dans sur sous avec sans pour par pas plus moins que qui quoi dont cet cette ces ses son mes mon tes ton nos notre vos votre leur leurs elle elles nous vous ils est sont etre etait avoir avez avons ont fait faire fais faite comme comment pourquoi quand tout toute tous toutes tres trop bien mal bon bonne bons bonnes mieux meilleur meilleure meilleurs meilleures nouveau nouvelle nouveaux nouvelles premier premiere dernier derniere encore jamais toujours vraiment ici voici voila cela celui celle chez entre vers depuis avant apres pendant contre aussi mais donc car non oui vais vont veut peut peux faut dois doit voir regarde regardez moi toi lui eux soi rien aucun aucune chaque quel quelle quels quelles autre autres meme deux trois quatre cinq dix jour jours fois chose choses gens monde facile facilement rapide rapidement simple simplement incroyable vraie vrai vrais ' +
    'the and for from with without you your are was were been being its this that these those they them their our ours his hers her him what why how when where who which not yes does did done doing can could will would should just more most very too than then there here all any some best top new first last one two three into onto over under out off about after before again ever never only also get got make made making let lets see watch easy quick amazing insane crazy things thing way ways people day days time ' +
    'het een van voor met zonder naar uit niet geen wel ook maar als dan dat die dit deze hoe wat waarom wanneer waar wie jij hij zij wij jullie mijn jouw ons onze meer meest beste nieuw nieuwe zijn wordt worden heeft hebben kan kun kunt moet alle alles door bij ' +
    'los las una unos unas del con sin por para como cuando donde quien ser era muy mas menos mejor mejores nuevo nueva todo toda todos todas este esta estos estas hacer ' +
    'في من على الى إلى عن مع هذا هذه ذلك التي الذي ما لا لم لن ان إن أن او أو ثم كل بعد قبل كيف لماذا متى اين أين هل هو هي نحن انت أنت انا أنا كان يا قد بين عند غير حتى اذا إذا كما ايضا جدا لكن فقط كامل كاملة حلقة الحلقة فيديو ' +
    'dyal dial lli hada hadi hadchi kifach wach chno chnou ana nta nti hna bach had kayn kayna ' +
    'video videos official officiel officielle clip audio lyrics lyric paroles hd uhd full complet complete integral integrale version episode episodes partie part saison season live direct replay extrait trailer teaser bande annonce short shorts reel reels viral virale trending trend fyp foryou foryoupage pourtoi tiktok youtube youtuber ytshorts youtubeshorts shortvideo shortsvideo shortsfeed subscribe subscribed abonne abonnez abonnement like likes feat prod vlog omg wow lol')
    .split(' ').forEach(function (w) { STOP[simple(w)] = 1; });

  /* mots utiles d'un titre, dans l'ordre : k = simplifié, w = tel qu'il est écrit */
  function words(t) {
    var out = [], seen = {}, s = String(t || ''), shout = s === s.toUpperCase() && s !== s.toLowerCase();
    s.split(SPLIT).forEach(function (w) {
      if (!w || /^\d+$/.test(w)) return;
      var k = simple(w);
      if (k.length < 3 && !(k.length === 2 && /\d/.test(k)) && !(!shout && /^[A-Z]{2}$/.test(w))) return;
      if (STOP[k] === 1 || seen[k] === 1) return;
      seen[k] = 1; out.push({ k: k, w: w });
    });
    return out;
  }
  /* alphabets d'un titre, pour ne rien proposer dans une langue qu'on ne lit pas */
  function alpha(t) {
    var n = {}, all = 0, s = String(t || ''), i, c, z;
    for (i = 0; i < s.length; i++) {
      c = s.charCodeAt(i);
      z = (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || (c >= 0xc0 && c <= 0x24f) || (c >= 0x1e00 && c <= 0x1eff) ? 'latin' :
        (c >= 0x620 && c <= 0x64a) || (c >= 0x671 && c <= 0x6d3) || (c >= 0x750 && c <= 0x77f) ? 'arabe' : c >= 0x400 && c <= 0x52f ? 'cyrillique' :
        (c >= 0x3040 && c <= 0x30ff) || (c >= 0x4e00 && c <= 0x9fff) ? 'asie' : (c >= 0x370 && c <= 0x3ff) || (c >= 0x590 && c <= 0x5ff) || (c >= 0x700 && c <= 0x1dff) || (c >= 0xac00 && c <= 0xd7af) ? 'x' + (c >> 7) : '';
      if (z) { n[z] = (n[z] || 0) + 1; all++; }
    }
    return Object.keys(n).filter(function (k) { return n[k] * 3 >= all; });
  }
  function secs(l) { var a = String(l || '').split(':'), s = 0; if (!/^\d+(:\d\d)+$/.test(l || '')) return 0; a.forEach(function (x) { s = s * 60 + (+x); }); return s; }
  function strength(v) { return v ? v / (v + 1) : 0; }
  function key(n) { return String(n || '').trim().toLowerCase(); }

  /* hist : vidéos regardées, de la plus récente à la plus ancienne */
  function of(hist) {
    var I = Object.create(null), C = Object.create(null), CH = Object.create(null), seen = Object.create(null), al = {}, reels = 0, vids = 0, cache = Object.create(null);
    var docs = hist.map(function (v) {
      var s = secs(v.len), short = s > 0 && s <= 180, d = { v: v, ws: words(v.title), g: short ? 0.4 * Math.pow(0.5, reels++ / 40) : Math.pow(0.5, vids++ / 25), has: Object.create(null) };
      seen[v.id] = 1; alpha(v.title).forEach(function (a) { al[a] = 1; });
      d.ws.forEach(function (w) { d.has[w.k] = 1; I[w.k] = (I[w.k] || 0) + d.g; C[w.k] = (C[w.k] || 0) + 1; });
      CH[key(v.channel)] = (CH[key(v.channel)] || 0) + d.g;
      return d;
    });

    /* ressemblance avec ce qui est regardé ; négative : dans une langue jamais regardée */
    function score(it) {
      var t = it.title || '', s = cache[t];
      if (!docs.length) return 0;
      if (s === undefined) {
        var a = alpha(t);
        s = a.length && !a.some(function (x) { return al[x]; }) ? -1 : words(t).reduce(function (n, w) { var k = strength(I[w.k]); return n + ((C[w.k] || 0) >= 2 ? k : k * 0.6); }, 0);
        cache[t] = s;
      }
      return s < 0 ? s : s + strength(CH[key(it.channel)]) * 1.2;
    }

    function topic(d, ks) { var a = d.ws.filter(function (w) { return ks.indexOf(w.k) >= 0; }); return { q: a.map(function (w) { return w.w; }).join(' '), words: a.map(function (w) { return w.k; }) }; }
    function best(d, max, but) {
      return d.ws.map(function (w, i) { return { k: w.k, n: (I[w.k] || 0) + Math.min(w.k.length, 8) * 0.05 - i * 0.04 }; }).filter(function (x) { return x.k !== but; })
        .sort(function (a, b) { return b.n - a.n; }).slice(0, max).map(function (x) { return x.k; });
    }
    function pick(from, max) {
      if (from.length <= max) return from;
      var r = from.slice(), out = [];
      while (out.length < max) { var n = r.length, i = Math.floor(Math.min(Math.random(), Math.random(), Math.random()) * n); out.push(r.splice(i, 1)[0]); }
      return out;
    }
    /* sujets à chercher : d'abord ceux qui reviennent dans plusieurs vidéos, puis des vidéos seules parmi les dernières */
    function topics(max) {
      var shared = [], used = [], limit = docs.length >= 10 ? Math.floor(docs.length * 0.6) : docs.length;
      Object.keys(I).filter(function (k) { return C[k] >= 2 && C[k] <= limit; }).sort(function (a, b) { return I[b] - I[a]; }).forEach(function (k) {
        if (shared.length >= max * 2) return;
        var m = docs.filter(function (d) { return d.has[k]; }), fresh = m.filter(function (d) { return used.indexOf(d) < 0; }).length;
        if (m.length < 2 || fresh * 2 <= m.length) return;
        var near = Object.create(null); m.forEach(function (d) { d.ws.forEach(function (w) { if (w.k !== k) near[w.k] = (near[w.k] || 0) + 1; }); });
        var pals = Object.keys(near).filter(function (x) { return near[x] >= 2 && near[x] * 3 >= m.length; }).sort(function (a, b) { return near[b] - near[a] || I[b] - I[a]; }).slice(0, 2);
        var model = m.filter(function (d) { return pals.every(function (x) { return d.has[x]; }); })[0] || m[0];
        shared.push(topic(model, pals.length ? pals.concat(k) : m.length >= 3 && k.length >= 5 ? [k] : [k].concat(best(model, 2, k))));
        used = used.concat(m);
      });
      var alone = docs.filter(function (d) { return used.indexOf(d) < 0 && d.ws.length; }).sort(function (a, b) { return b.g - a.g; }).slice(0, max * 2).map(function (d) { return topic(d, best(d, 3)); });
      var a = pick(shared, max - Math.min(alone.length, Math.floor(max / 3))), b = pick(alone, max - a.length), out = [], had = {};
      for (var i = 0; i < Math.max(a.length, b.length); i++) [a[i], b[i]].forEach(function (t) { var n = t && t.words.join(' '); if (n && !had[n]) { had[n] = 1; out.push(t); } });
      return out.slice(0, max);
    }

    /* note d'une vidéo trouvée ; null = rien à voir. ws : les mots cherchés */
    function rate(it, place, ws) {
      var s = score(it); if (s < 0) return null;
      var h = {}; words(it.title).forEach(function (w) { h[w.k] = 1; });
      var f = ws.length ? ws.filter(function (k) { return h[k] === 1; }).length / ws.length : 1;
      if (s < ENOUGH && f < 0.5 && place >= 6) return null;
      return Math.min(s, 1.6) + f * 0.5 - place * 0.02;
    }
    /* mélange les résultats : un sujet après l'autre, deux vidéos au plus par chaîne, jamais une vidéo déjà regardée */
    function mix(lists, max) {
      var good = lists.map(function (x) {
        return x.l.map(function (it, i) { var s = secs(it.len); return { it: it, n: seen[it.id] || it.live || (s && s < 120) ? null : rate(it, i, x.words) }; })
          .filter(function (x) { return x.n !== null; }).sort(function (a, b) { return b.n - a.n; }).map(function (x) { return x.it; });
      }), out = [], ids = {}, per = {};
      for (var r = 0; r < 20; r++) good.forEach(function (l) {
        var it = l[r], c = it && key(it.channel); if (!it || out.length >= max || ids[it.id] || (per[c] || 0) >= 2) return;
        ids[it.id] = 1; per[c] = (per[c] || 0) + 1; out.push(it);
      });
      return out;
    }
    /* parmi les vidéos que YouTube place à côté d'une vidéo, celles qui ont un rapport avec elle ou avec ce qu'on regarde */
    function near(it, list) {
      var h = {}; words(it.title).forEach(function (w) { h[w.k] = 1; });
      return list.filter(function (x) {
        if (key(x.channel) && key(x.channel) === key(it.channel)) return true;
        var s = score(x); return s >= 0 && (s >= ENOUGH || words(x.title).some(function (w) { return h[w.k] === 1; }));
      });
    }
    return { topics: topics, score: score, mix: mix, near: near, seen: function (id) { return seen[id] === 1; } };
  }
  return { of: of, words: words };
})();
