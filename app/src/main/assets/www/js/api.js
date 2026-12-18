'use strict';
/* Fournisseurs de contenu : Xtream Codes, M3U, Démo.
   Tous renvoient des objets normalisés :
   catégorie {id,name} · chaîne {id,name,logo,cat,num,url?} · film {id,name,poster,cat,rating,ext,added,url?}
   série {id,name,poster,cat,rating,plot,added} */
var Api = (function () {
  var ADULT = /(adult|xxx|porn|18\+|\+18|for adults)/i;

  function http(url, timeout) {
    return new Promise(function (resolve, reject) {
      var x = new XMLHttpRequest();
      x.open('GET', url, true);
      x.timeout = timeout || 30000;
      x.onload = function () {
        if ((x.status >= 200 && x.status < 300) || (x.status === 0 && x.responseText)) resolve(x.responseText);
        else reject(new Error('Erreur serveur (HTTP ' + x.status + ')'));
      };
      x.onerror = function () { reject(new Error('Serveur injoignable')); };
      x.ontimeout = function () { reject(new Error('Le serveur ne répond pas')); };
      x.send();
    });
  }
  function json(url) {
    return http(url).then(function (t) {
      try { return JSON.parse(t); } catch (e) { throw new Error('Réponse invalide du serveur'); }
    });
  }
  function arr(x) {
    if (Array.isArray(x)) return x;
    if (x && typeof x === 'object') return Object.keys(x).map(function (k) { return x[k]; });
    return [];
  }
  function num(v) { var n = parseFloat(v); return isNaN(n) ? 0 : n; }
  function normServer(s) {
    s = String(s || '').trim();
    if (!/^https?:\/\//i.test(s)) s = 'http://' + s;
    return s.replace(/\/(player_api\.php|get\.php).*$/i, '').replace(/\/+$/, '');
  }
  function memo() {
    var c = {};
    return function (key, fn) {
      if (!c[key]) c[key] = fn().catch(function (e) { delete c[key]; throw e; });
      return c[key];
    };
  }

  var timed = {};
  function onceFor(key, ttl, fn) {
    var c = timed[key];
    if (c && Date.now() - c.t < ttl) return c.p;
    var pr = fn().catch(function (e) { delete timed[key]; throw e; });
    timed[key] = { t: Date.now(), p: pr };
    return pr;
  }

  /* ---------- Xtream Codes ---------- */
  function Xtream(cfg) {
    var base = normServer(cfg.server);
    var u = encodeURIComponent(cfg.user), p = encodeURIComponent(cfg.pass);
    var api = base + '/player_api.php?username=' + u + '&password=' + p;
    var once = memo();
    function call(action, extra) { return json(api + (action ? '&action=' + action : '') + (extra || '')); }
    function cats(list) { return arr(list).map(function (c) { return { id: String(c.category_id), name: U.clean(c.category_name) }; }); }

    return {
      type: 'xtream',
      login: function () {
        return call('').then(function (r) {
          if (!r || !r.user_info || String(r.user_info.auth) !== '1') throw new Error('Identifiants incorrects ou compte inactif');
          var ui = r.user_info;
          if (ui.status && ui.status !== 'Active') throw new Error('Compte ' + ui.status);
          return {
            exp: ui.exp_date && Number(ui.exp_date) ? new Date(Number(ui.exp_date) * 1000) : null,
            maxCon: ui.max_connections, active: ui.active_cons, status: ui.status
          };
        });
      },
      liveCategories: function () { return once('lc', function () { return call('get_live_categories').then(cats); }); },
      live: function () {
        return once('ls', function () {
          return call('get_live_streams').then(function (l) {
            return arr(l).map(function (s, i) {
              return { id: String(s.stream_id), name: U.clean(s.name), logo: s.stream_icon || '', cat: String(s.category_id),
                num: Number(s.num) || i + 1, epgId: s.epg_channel_id || '',
                archive: Number(s.tv_archive) === 1 ? (Number(s.tv_archive_duration) || 3) : 0 };
            });
          });
        });
      },
      vodCategories: function () { return once('vc', function () { return call('get_vod_categories').then(cats); }); },
      vod: function () {
        return once('vs', function () {
          return call('get_vod_streams').then(function (l) {
            return arr(l).map(function (s) {
              return { id: String(s.stream_id), name: U.clean(s.name), poster: s.stream_icon || '', cat: String(s.category_id),
                rating: num(s.rating), ext: s.container_extension || 'mp4', added: Number(s.added) || 0 };
            });
          });
        });
      },
      seriesCategories: function () { return once('sc', function () { return call('get_series_categories').then(cats); }); },
      series: function () {
        return once('ss', function () {
          return call('get_series').then(function (l) {
            return arr(l).map(function (s) {
              return { id: String(s.series_id), name: U.clean(s.name), poster: s.cover || '', cat: String(s.category_id),
                rating: num(s.rating), plot: s.plot || '', added: Number(s.last_modified) || 0 };
            });
          });
        });
      },
      seriesInfo: function (id) {
        return once('si' + id, function () {
          return call('get_series_info', '&series_id=' + encodeURIComponent(id)).then(function (r) {
            var info = (r && r.info) || {}, eps = (r && r.episodes) || {};
            var seasons = Object.keys(eps).map(function (k) {
              return {
                num: Number(k) || 0,
                episodes: arr(eps[k]).map(function (e, i) {
                  var inf = e.info || {};
                  return { id: String(e.id), num: Number(e.episode_num) || i + 1, title: U.clean(e.title), ext: e.container_extension || 'mp4',
                    plot: inf.plot || '', duration: Number(inf.duration_secs) || U.parseDuration(inf.duration), poster: inf.movie_image || '' };
                })
              };
            }).filter(function (s) { return s.episodes.length; }).sort(function (a, b) { return a.num - b.num; });
            var bd = info.backdrop_path;
            return { name: info.name, plot: info.plot, poster: info.cover, backdrop: (Array.isArray(bd) ? bd[0] : bd) || '',
              genre: info.genre, cast: info.cast, director: info.director, rating: num(info.rating),
              year: String(info.releaseDate || info.release_date || '').slice(0, 4), seasons: seasons };
          });
        });
      },
      vodInfo: function (id) {
        return once('vi' + id, function () {
          return call('get_vod_info', '&vod_id=' + encodeURIComponent(id)).then(function (r) {
            var i = (r && r.info) || {}, bd = i.backdrop_path;
            return { name: i.name, plot: i.plot || i.description, poster: i.movie_image || i.cover_big, backdrop: (Array.isArray(bd) ? bd[0] : bd) || '',
              genre: i.genre, cast: i.cast || i.actors, director: i.director, rating: num(i.rating),
              year: String(i.releasedate || i.release_date || '').slice(0, 4),
              duration: Number(i.duration_secs) || U.parseDuration(i.duration) };
          });
        });
      },
      epg: function (ch) {
        return call('get_short_epg', '&stream_id=' + encodeURIComponent(ch.id) + '&limit=4').then(function (r) {
          return arr(r && r.epg_listings).map(function (e) {
            return { title: U.b64(e.title), desc: U.b64(e.description),
              start: new Date(Number(e.start_timestamp) * 1000), end: new Date(Number(e.stop_timestamp) * 1000) };
          }).filter(function (e) { return !isNaN(e.start.getTime()); });
        });
      },
      /* Programme complet d'une chaîne (plusieurs jours, avec le replay disponible) */
      epgDay: function (ch) {
        return onceFor('ed' + ch.id, 600000, function () {
          return call('get_simple_data_table', '&stream_id=' + encodeURIComponent(ch.id)).then(function (r) {
            return arr(r && r.epg_listings).map(function (e) {
              return { title: U.b64(e.title), desc: U.b64(e.description), raw: String(e.start || ''),
                start: new Date(Number(e.start_timestamp) * 1000), end: new Date(Number(e.stop_timestamp) * 1000),
                archive: Number(e.has_archive) === 1 };
            }).filter(function (e) { return !isNaN(e.start.getTime()) && e.end > e.start; })
              .sort(function (a, b) { return a.start - b.start; });
          });
        });
      },
      /* Lien de replay : /timeshift/utilisateur/motdepasse/durée(min)/AAAA-MM-JJ:HH-MM/id.ts */
      catchupUrl: function (ch, pr) {
        var dur = Math.max(1, Math.round((pr.end - pr.start) / 60000));
        var m = /^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})/.exec(pr.raw || '');
        var st = m ? m[1] + ':' + m[2] + '-' + m[3] : U.tsStamp(pr.start);
        return base + '/timeshift/' + u + '/' + p + '/' + dur + '/' + st + '/' + ch.id + '.ts';
      },
      liveUrl: function (ch) { return base + '/live/' + u + '/' + p + '/' + ch.id + '.' + (Store.settings().liveFormat === 'm3u8' ? 'm3u8' : 'ts'); },
      vodUrl: function (m) { return base + '/movie/' + u + '/' + p + '/' + m.id + '.' + (m.ext || 'mp4'); },
      episodeUrl: function (e) { return base + '/series/' + u + '/' + p + '/' + e.id + '.' + (e.ext || 'mp4'); }
    };
  }

  /* ---------- M3U ---------- */
  function parseM3U(text) {
    var lines = text.split(/\r?\n/), out = [], cur = null;
    var hm = /^#EXTM3U.*?(?:url-tvg|x-tvg-url)="([^"]+)"/i.exec(lines[0] || '');
    out.epgUrl = hm ? hm[1].split(',')[0].trim() : '';
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].trim();
      if (!l) continue;
      if (l.indexOf('#EXTINF') === 0) {
        cur = { attrs: {}, name: '' };
        var re = /([\w-]+)="([^"]*)"/g, m;
        while ((m = re.exec(l))) cur.attrs[m[1].toLowerCase()] = m[2];
        var q = false, at = -1;
        for (var j = 8; j < l.length; j++) {
          var c = l.charAt(j);
          if (c === '"') q = !q;
          else if (c === ',' && !q) { at = j; break; }
        }
        cur.name = U.clean(at >= 0 ? l.slice(at + 1) : cur.attrs['tvg-name'] || '');
      } else if (l.charAt(0) === '#') {
        if (cur && l.indexOf('#EXTGRP:') === 0 && !cur.attrs['group-title']) cur.attrs['group-title'] = l.slice(8).trim();
      } else if (cur) {
        cur.url = l; out.push(cur); cur = null;
      }
    }
    return out;
  }

  function M3U(cfg) {
    var data = null;
    function build(entries) {
      var d = { lc: [], ls: [], vc: [], vs: [], sc: [], ss: [], eps: {} };
      var lcm = {}, vcm = {}, scm = {}, sm = {};
      function cat(list, map, name) {
        if (!map[name]) { map[name] = String(list.length + 1); list.push({ id: map[name], name: name }); }
        return map[name];
      }
      entries.forEach(function (e, i) {
        var g = U.clean(e.attrs['group-title']) || 'Sans catégorie';
        var low = e.url.toLowerCase().split('?')[0];
        var logo = e.attrs['tvg-logo'] || '';
        var se = /^(.*?)[\s._\-|]*S(\d{1,2})[\s._-]*E(\d{1,3})/i.exec(e.name);
        var isSeries = low.indexOf('/series/') >= 0 || (se && low.indexOf('/live/') < 0);
        var isVod = !isSeries && (low.indexOf('/movie/') >= 0 || /\.(mp4|mkv|avi|mov|m4v|wmv)$/.test(low));
        if (isSeries) {
          var sname = U.clean(se ? se[1] : e.name) || e.name;
          var key = sname + '|' + g;
          if (!sm[key]) {
            sm[key] = 's' + (d.ss.length + 1);
            d.ss.push({ id: sm[key], name: sname, poster: logo, cat: cat(d.sc, scm, g), rating: 0, plot: '', added: 0 });
            d.eps[sm[key]] = {};
          }
          var sn = se ? Number(se[2]) : 1, bucket = d.eps[sm[key]];
          bucket[sn] = bucket[sn] || [];
          bucket[sn].push({ id: 'e' + i, num: se ? Number(se[3]) : bucket[sn].length + 1, title: e.name, url: e.url, poster: logo, plot: '', duration: 0 });
        } else if (isVod) {
          d.vs.push({ id: 'v' + i, name: e.name, poster: logo, cat: cat(d.vc, vcm, g), rating: 0, url: e.url, added: 0 });
        } else {
          d.ls.push({ id: 'l' + i, name: e.name, logo: logo, cat: cat(d.lc, lcm, g), num: Number(e.attrs['tvg-chno']) || d.ls.length + 1, url: e.url,
            epgId: e.attrs['tvg-id'] || '', epgName: e.attrs['tvg-name'] || e.name });
        }
      });
      return d;
    }
    function load() {
      if (!data) {
        data = http(cfg.url, 90000).then(function (t) {
          if (t.indexOf('#EXTINF') < 0) throw new Error('Ce lien ne contient pas de playlist M3U valide');
          var entries = parseM3U(t), d = build(entries);
          d.epgUrl = cfg.epgUrl || entries.epgUrl || '';
          return d;
        }).catch(function (e) { data = null; throw e; });
      }
      return data;
    }
    function pick(k) { return function () { return load().then(function (d) { return d[k]; }); }; }
    return {
      type: 'm3u',
      login: function () { return load().then(function () { return { exp: null }; }); },
      liveCategories: pick('lc'), live: pick('ls'),
      vodCategories: pick('vc'), vod: pick('vs'),
      seriesCategories: pick('sc'), series: pick('ss'),
      seriesInfo: function (id) {
        return load().then(function (d) {
          var s = d.ss.filter(function (x) { return x.id === id; })[0] || {};
          var b = d.eps[id] || {};
          var seasons = Object.keys(b).map(function (k) {
            return { num: Number(k), episodes: b[k].slice().sort(function (a, c) { return a.num - c.num; }) };
          }).sort(function (a, c) { return a.num - c.num; });
          return { name: s.name, poster: s.poster, plot: '', seasons: seasons };
        });
      },
      vodInfo: function (id) {
        return load().then(function (d) { var m = d.vs.filter(function (x) { return x.id === id; })[0] || {}; return { name: m.name, poster: m.poster }; });
      },
      epg: function (ch) { return xmltvFor(ch, true); },
      epgDay: function (ch) { return xmltvFor(ch, false); },
      liveUrl: function (ch) { return ch.url; },
      vodUrl: function (m) { return m.url; },
      episodeUrl: function (e) { return e.url; }
    };
    /* Guide TV XMLTV (lien dans l'en-tête de la playlist ou saisi dans le formulaire) */
    function xmltvFor(ch, short) {
      return load().then(function (d) {
        if (!d.epgUrl) return [];
        if (!d.xmltv) d.xmltv = Xmltv.load(d.epgUrl, d.ls).catch(function () { return {}; });
        return d.xmltv.then(function (idx) {
          var l = idx[ch.epgId] || idx['n:' + U.norm(ch.epgName || ch.name)] || [];
          if (!short) return l;
          var now = Date.now();
          return l.filter(function (e) { return e.end.getTime() > now; }).slice(0, 4);
        });
      });
    }
  }

  /* ---------- Lecture d'un guide XMLTV (garde seulement les chaînes de la playlist, de -1 j à +2 j) ---------- */
  var Xmltv = {
    load: function (url, channels) {
      var gz = /\.gz(\?|$)/i.test(url);
      var get = gz ? (window.DecompressionStream && window.fetch ? fetch(url).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).text();
      }) : Promise.reject(new Error('gzip non pris en charge'))) : http(url, 120000);
      return get.then(function (t) { return Xmltv.parse(t, channels); });
    },
    time: function (v) {
      var m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})?\s*([+-]\d{4})?/.exec(v || '');
      if (!m) return null;
      var t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
      if (m[7]) { var sg = m[7].charAt(0) === '-' ? -1 : 1; t -= sg * (Number(m[7].slice(1, 3)) * 60 + Number(m[7].slice(3, 5))) * 60000; }
      return new Date(t);
    },
    text: function (block, tag) {
      var m = new RegExp('<' + tag + '[^>]*>([\\s\\S]*?)</' + tag + '>').exec(block);
      return m ? m[1].replace(/<!\[CDATA\[|\]\]>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").trim() : '';
    },
    parse: function (t, channels) {
      var want = {}, names = {}, out = {};
      channels.forEach(function (c) { if (c.epgId) want[c.epgId] = 1; names[U.norm(c.epgName || c.name)] = 1; });
      var dn = {}, re = /<channel\s+id="([^"]+)"[^>]*>([\s\S]*?)<\/channel>/g, m;
      while ((m = re.exec(t))) {
        var n = Xmltv.text(m[2], 'display-name');
        if (n && names[U.norm(n)]) dn[m[1]] = 'n:' + U.norm(n);
      }
      var from = Date.now() - 86400000, to = Date.now() + 2 * 86400000;
      var pre = /<programme\s+([^>]*)>([\s\S]*?)<\/programme>/g;
      while ((m = pre.exec(t))) {
        var a = m[1], ch = /channel="([^"]+)"/.exec(a);
        if (!ch) continue;
        var key = want[ch[1]] ? ch[1] : dn[ch[1]];
        if (!key) continue;
        var st = Xmltv.time((/start="([^"]+)"/.exec(a) || [])[1]), en = Xmltv.time((/stop="([^"]+)"/.exec(a) || [])[1]);
        if (!st || !en || en.getTime() < from || st.getTime() > to) continue;
        (out[key] = out[key] || []).push({ title: Xmltv.text(m[2], 'title'), desc: Xmltv.text(m[2], 'desc'), start: st, end: en });
      }
      Object.keys(out).forEach(function (k) {
        out[k].sort(function (x, y) { return x.start - y.start; });
        if (dn && k.indexOf('n:') !== 0) { /* rien */ }
      });
      /* les chaînes trouvées par nom sont aussi accessibles par leur nom */
      Object.keys(dn).forEach(function (id) { if (out[dn[id]] && !out[id]) out[id] = out[dn[id]]; });
      return out;
    }
  };

  /* ---------- Démo (flux de test publics) ---------- */
  function Demo() {
    var G = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/';
    var live = [
      ['Big Buck Bunny', 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8', '1'],
      ['Tears of Steel', 'https://test-streams.mux.dev/tos_ismc/main.m3u8', '1'],
      ['Sintel', 'https://bitdash-a.akamaihd.net/content/sintel/hls/playlist.m3u8', '1'],
      ['Apple BipBop', 'https://devstreaming-cdn.apple.com/videos/streaming/examples/img_bipbop_adv_example_fmp4/master.m3u8', '2'],
      ['Elephants Dream', G + 'ElephantsDream.mp4', '2']
    ].map(function (x, i) { return { id: String(i + 1), name: x[0], logo: '', cat: x[2], num: i + 1, url: x[1], archive: i < 2 ? 2 : 0 }; });
    var films = [
      ['Big Buck Bunny', 'BigBuckBunny', '1', 2008], ['Elephants Dream', 'ElephantsDream', '1', 2006],
      ['Sintel', 'Sintel', '1', 2010], ['Tears of Steel', 'TearsOfSteel', '1', 2012],
      ['For Bigger Blazes', 'ForBiggerBlazes', '2', 2013], ['For Bigger Escapes', 'ForBiggerEscapes', '2', 2013],
      ['For Bigger Fun', 'ForBiggerFun', '2', 2013], ['For Bigger Joyrides', 'ForBiggerJoyrides', '2', 2013],
      ['For Bigger Meltdowns', 'ForBiggerMeltdowns', '2', 2013], ['Subaru Outback', 'SubaruOutbackOnStreetAndDirt', '2', 2014],
      ['Volkswagen GTI Review', 'VolkswagenGTIReview', '2', 2014], ['We Are Going On Bullrun', 'WeAreGoingOnBullrun', '2', 2014]
    ].map(function (x, i) {
      return { id: String(i + 1), name: x[0], poster: G + 'images/' + x[1] + '.jpg', cat: x[2], rating: 6 + (i % 4) * 0.7, year: x[3], url: G + x[1] + '.mp4', added: 1700000000 + i * 1000 };
    });
    var eps = films.slice(0, 4).map(function (f, i) { return { id: 'd' + i, num: i + 1, title: f.name, url: f.url, poster: f.poster, duration: [596, 653, 888, 734][i], plot: 'Court métrage libre de droits de la Blender Foundation.' }; });
    function epgFor(ch) {
      var now = new Date(), h = new Date(now); h.setMinutes(0, 0, 0);
      var t = ['Journal', 'Magazine', 'Documentaire', 'Film', 'Série', 'Sport'];
      return [0, 1, 2].map(function (k) {
        var s = new Date(h.getTime() + k * 3600000);
        return { title: t[(Number(ch.id) + k + h.getHours()) % t.length] + ' (démo)', desc: 'Programme fictif pour tester le guide TV.', start: s, end: new Date(s.getTime() + 3600000) };
      });
    }
    var R = function (v) { return function () { return Promise.resolve(v); }; };
    return {
      type: 'demo',
      login: R({ exp: null, demo: true }),
      liveCategories: R([{ id: '1', name: 'Films libres (HLS)' }, { id: '2', name: 'Flux de test' }]), live: R(live),
      vodCategories: R([{ id: '1', name: 'Blender Open Movies' }, { id: '2', name: 'Courts métrages' }]), vod: R(films),
      seriesCategories: R([{ id: '1', name: 'Démo' }]),
      series: R([{ id: '1', name: 'Open Movies – la série', poster: films[2].poster, cat: '1', rating: 7.8, plot: 'Série de démonstration composée de films libres de la Blender Foundation.' }]),
      seriesInfo: function () { return Promise.resolve({ name: 'Open Movies – la série', poster: films[2].poster, backdrop: films[3].poster, plot: 'Série de démonstration composée de films libres de la Blender Foundation.', genre: 'Animation, Science-fiction', year: '2012', rating: 7.8, seasons: [{ num: 1, episodes: eps.slice(0, 2) }, { num: 2, episodes: eps.slice(2) }] }); },
      vodInfo: function (id) { var f = films[Number(id) - 1] || {}; return Promise.resolve({ name: f.name, poster: f.poster, backdrop: f.poster, plot: 'Film libre de droits utilisé pour la démonstration du lecteur.', genre: 'Démo', year: String(f.year || ''), rating: f.rating, duration: 600 }); },
      epg: function (ch) { return Promise.resolve(epgFor(ch)); },
      epgDay: function (ch) {
        var t = ['Journal', 'Magazine', 'Documentaire', 'Film', 'Série', 'Sport'], out = [];
        var h = new Date(); h.setMinutes(0, 0, 0);
        for (var k = -48; k < 24; k++) {
          var st = new Date(h.getTime() + k * 3600000);
          out.push({ title: t[(Number(ch.id) + k + 96) % t.length] + ' (démo)', desc: 'Programme fictif pour tester le guide et le replay.',
            start: st, end: new Date(st.getTime() + 3600000), archive: !!ch.archive && k < 0 });
        }
        return Promise.resolve(out);
      },
      catchupUrl: function (ch) { return ch.url; },
      liveUrl: function (ch) { return ch.url; }, vodUrl: function (m) { return m.url; }, episodeUrl: function (e) { return e.url; }
    };
  }

  /* Un lien M3U « get.php?username=…&password=… » est en réalité un compte Xtream : on utilise l'API (plus riche). */
  function xtreamFromM3u(url) {
    var m = /^(https?:\/\/[^\/]+(?:\/[^?]*)?)\/get\.php\?(.*)$/i.exec(String(url || '').trim());
    if (!m) return null;
    var q = {};
    m[2].split('&').forEach(function (kv) { var a = kv.split('='); try { q[a[0]] = decodeURIComponent(a[1] || ''); } catch (e) {} });
    return q.username && q.password ? { server: m[1], user: q.username, pass: q.password } : null;
  }

  /* Démarrage rapide : les listes sont gardées 12 h sur l'appareil ; en cas de panne réseau on reprend la dernière copie. */
  var LISTS = ['liveCategories', 'live', 'vodCategories', 'vod', 'seriesCategories', 'series'], FRESH = 12 * 3600000;
  function cached(prov, pid) {
    LISTS.forEach(function (name) {
      var orig = prov[name], mem = null;
      prov[name] = function () {
        if (mem) return mem;
        var key = pid + ':' + name;
        mem = Store.cacheGet(key).then(function (c) {
          if (c && Date.now() - c.t < FRESH) return c.v;
          return orig().then(function (v) { Store.cacheSet(key, v); return v; }, function (e) { if (c) return c.v; throw e; });
        }).catch(function (e) { mem = null; throw e; });
        return mem;
      };
    });
    if (prov.type === 'm3u') {
      var login = prov.login;
      prov.login = function () {
        return Store.cacheGet(pid + ':live').then(function (c) { return c && Date.now() - c.t < FRESH ? { exp: null } : login(); });
      };
    }
    return prov;
  }
  function create(pl) {
    if (pl.type === 'demo') return Demo();
    var prov;
    if (pl.type === 'm3u') { var x = xtreamFromM3u(pl.url); prov = x ? Xtream(x) : M3U(pl); }
    else prov = Xtream(pl);
    return cached(prov, pl.id);
  }

  return { create: create, isAdult: function (n) { return ADULT.test(n || ''); }, normServer: normServer };
})();
