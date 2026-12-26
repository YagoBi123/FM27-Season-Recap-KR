// Delayed match stories for the FM information panel. No WebView or host commands.
(function () {
  'use strict';
  var Y = window.YG = window.YG || {};
  var H=null,S={id:'',n:0,last:-99,lastAt:0,shown:{},x:0,off:0,buf:[],sbuf:[],flow:{},q:[],on3d:0,off3dAt:0,on3dAt:0,goalAt:0,vis:'',cur:null,hover:0,facts:null,gl:null,seen:null,yel:{},red:{}};
  var MAX = 30;
  function chW(ch, fs) {
    var c = ch.charCodeAt(0);
    if (c === 32) return fs * 0.28;
    if (c >= 0xAC00 && c <= 0xD7A3 || c >= 0x3130 && c <= 0x318F || c >= 0x4E00 && c <= 0x9FFF) return fs * 0.93;
    if (ch === '·' || ch === ':' || ch === '.' || ch === ',' || ch === '′' || ch === "'") return fs * 0.36;
    return fs * 0.61;
  }
  function strPx(s, fs) { var w = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) w += chW(s.charAt(i), fs); return w; }
  function xiWords(n) { return String(n || '').trim().toLowerCase().replace(/[.…]+$/, '').split(/\s+/); }
  function xiKey(n) { var w = xiWords(n); return (w.length > 1 ? w[0].charAt(0) + ' ' : '') + w[w.length - 1]; }
  function xiMark(n) { var w = xiWords(n), sur = w[w.length - 1]; S.xiL[xiKey(n)] = 1; S.xiL['any:' + sur] = 1; if (w.length === 1) S.xiL['one:' + sur] = 1; }
  // sub-real-v2 + Fable c26 S-2: a starter is the same initial+surname, or a surname where either side shows the surname alone
  function isXi(n) { var L = S.xiL || {}, w = xiWords(n), sur = w[w.length - 1]; return !!(L[xiKey(n)] || L['one:' + sur] || (w.length === 1 && L['any:' + sur])); }
  function cfg() { var c = H.loadJson('yagobi.pnote', {}) || {}; return { off: c.off || {} }; }
  function esc(s) { s = String(s == null ? '' : s); return H && H.esc ? H.esc(s) : s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function num(v) { return Math.round(v * 10) / 10; }

  // ── what 야고비 knows about each of our players (for the 선수 노트 card) ──
  // ── what 야고비 knows about each of our players (worked out once a match from FM's season stats + 야고비's match log) ──
  function buildFacts(d, m, mh) {
    var F = {}, sq = d.squad || [], P = {}, opp = H.cleanName(mh ? m.away : m.home);
    try { P = H.perfAll(d) || {}; } catch (e) { P = {}; }
    var G = (P.games || []).filter(function (g) { return g && !g.multi; });
    var bestG = 0, bestA = 0; sq.forEach(function (p) { if (p) { bestG = Math.max(bestG, p.goals || 0); bestA = Math.max(bestA, p.assists || 0); } });
    sq.forEach(function (p) {
      if (!p || !p.name) return;var k=H.cleanName(p.name),f=F[k]={k:k,name:p.name,id:p.id,num:p.number,pos:H.posName ? H.posName(p.pos) || '':(p.pos || ''),age:p.age,avg:p.rating >0 ? p.rating:null,form:[],h2h:null,off:null,chase:null,streak:0,score:0,keeper:!!p.keeper};
      var mine = G.map(function (g) { var x = (g.ps || []).filter(function (q) { return q && H.cleanName(q.n) === k; })[0]; return x ? { g: g, x: x } : null; }).filter(Boolean);
      f.form = mine.filter(function (o) { return o.x.r > 0; }).slice(0, 4).map(function (o) { return o.x.r; }).reverse();
      var st = 0; for (var i = 0; i < mine.length; i++) { if (mine[i].x.g > 0) st++; else break; } f.streak = st;
      var hh = mine.filter(function (o) { return H.cleanName(o.g.opp) === opp; });
      if (hh.length >= 2) { var rs = hh.filter(function (o) { return o.x.r > 0; }); f.h2h = { n: hh.length, g: hh.reduce(function (t, o) { return t + (o.x.g || 0); }, 0), a: hh.reduce(function (t, o) { return t + (o.x.a || 0); }, 0), r: rs.length ? rs.reduce(function (t, o) { return t + o.x.r; }, 0) / rs.length : null }; }
      var offs = mine.slice(0, 12).map(function (o) { return o.x.m; }).filter(function (v) { return v >= 50 && v <= 87; }).sort(function (a, b) { return a - b; });
      if (offs.length >= 3) f.off = offs[Math.floor(offs.length / 2)];
      [['goals', 'g', '골', bestG], ['assists', 'a', '도움', bestA]].forEach(function (c) {
        var v = p[c[0]] || 0; if (f.chase || v < 3) return;
        [5, 10, 15, 20, 25, 30, 40, 50].some(function (M) { var left = M - v; if (left === 1 || left === 2) { f.chase = { left: left, M: M, w: c[2], first: c[3] < M }; return true; } return false; });
      });
      f.score = (f.chase ? 3 : 0) + (f.streak >= 2 ? 3 : 0) + (f.h2h && (f.h2h.g + f.h2h.a > 0 || f.h2h.r >= 7) ? 2 : f.h2h ? 1 : 0) + (f.form.length >= 3 ? 1 : 0) + (f.off ? 0.5 : 0);
    });
    return F;
  }

  // ── 중계 노트 cards (ov-uni-v1 / note-v2, jacob 12-06: "실제 축구에서도 그런 정보들 팝업으로 띄우자나") ──
  // Each card: { id, cat, sit (event keys it answers) | at (minute window) | rand, make(c) → { tag, t, g, l1, l2 } | null }.
  // Only what 야고비 already reads (FM's own match numbers, 야고비's records); a card with no data returns null and is skipped.
  // Never a single player's today-stats card (FM27 Player Stats does that).
  function E(s) { return esc(s); }
  function ln(n) { n = H.cleanName(n || ''); return n.split(' ').slice(-1)[0] || n; }
  function sh(n) { n = H.cleanName(n || ''); var w = n.split(' '); return w.length > 1 && /^[A-Za-z]/.test(n) ? n.replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).slice(-1)[0].slice(0, 3).toUpperCase() : n.slice(0, 3); }
  function pct(a, b) { return a + b > 0 ? a / (a + b) * 100 : 50; }
  function f1(v) { return (Math.round(v * 10) / 10).toFixed(1); }
  function f2(v) { return (Math.round(v * 100) / 100).toFixed(2); }
  function sq(c, name) { var k = H.cleanName(name); return (c.d.squad || []).filter(function (p) { return p && H.cleanName(p.name) === k; })[0] || null; }
  function face(c, name, id) { var p = sq(c, name) || {}; return '<div class="nx-ph">' + (H.faceHtml ? H.faceHtml(id != null ? id : p.id, name, 'pnt-fimg') : E(ln(name).slice(0, 2))) + '</div><!--ph-->'; }
  function icon(t) { return '<div class="nx-ph nx-ic">' + t + '</div>'; }

  function dots(rs) { return '<div class="nx-dots">' + rs.map(function (r) { r = String(r || '').toUpperCase(); return '<i class="' + (r === 'W' ? 'w' : r === 'D' ? 'd' : 'l') + '">' + (r === 'W' ? '승' : r === 'D' ? '무' : '패') + '</i>'; }).join('') + '</div>'; }
  function gauge(p, mark, col) { return '<div class="nx-gauge"><i style="width:' + Math.max(2, Math.min(100, p)).toFixed(0) + '%' + (col ? ';background:' + col : '') + '"></i>' + (mark != null ? '<u style="left:' + Math.max(0, Math.min(100, mark)).toFixed(0) + '%"></u>' : '') + '</div>'; }
  function rank(rows) { var mx = Math.max.apply(null, rows.map(function (r) { return +r.v || 0; }).concat([1])); return '<div class="nx-rk">' + rows.map(function (r) { return '<div class="' + (r.me ? 'me' : '') + '"><b>' + r.n + '</b><span>' + E(r.name) + '</span><u style="width:' + Math.round(8 + (+r.v || 0) / mx * 92) + 'px"></u><i>' + E(r.t != null ? r.t : r.v) + '</i></div>'; }).join('') + '</div>'; }
  function spark(pts, inv) { if (pts.length < 3) return ''; var w = 120, h = 36, mx = Math.max.apply(null, pts), mn = Math.min.apply(null, pts), xy = pts.map(function (v, i) { var y = (v - mn) / (mx - mn || 1); if (inv) y = 1 - y; return [Math.round(i * (w / (pts.length - 1))), Math.round(h - 4 - y * (h - 8))]; }); var L = xy[xy.length - 1]; return '<svg width="' + w + '" height="' + h + '"><polyline fill="none" stroke="#3a4e78" stroke-width="2" points="' + xy.map(function (p) { return p.join(','); }).join(' ') + '"/><circle cx="' + L[0] + '" cy="' + L[1] + '" r="4" fill="#ffcf4a"/></svg>'; }
  function bars(vals, col, hi) { var mx = Math.max.apply(null, vals.concat([1])); return '<div class="nx-sp">' + vals.map(function (v, i) { return '<i style="height:' + Math.round(4 + v / mx * 28) + 'px;background:' + (hi === i ? 'var(--uic3_17_1, #ffcf4a)' : col) + '"></i>'; }).join('') + '</div>'; }
  function pie(p, col, lb) { return '<div class="nx-pie" style="background:conic-gradient(' + col + ' 0 ' + p.toFixed(0) + '%,#22304f 0)"><span>' + lb + '</span></div>'; }
  function rec(o) { return o.won + '승 ' + o.drawn + '무 ' + o.lost + '패'; }
  function games(c) { if (c._g) return c._g; var P = {}; try { P = H.perfAll(c.d) || {}; } catch (e) { } c._g = (P.games || []).filter(function (g) { return g && !g.multi && g.res; }); return c._g; }
  function myRow(c) { return (c.d.table || []).filter(function (r) { return r && r.mine; })[0] || null; }
  function oppRow(c) { var k = H.cleanName(c.oppName); return (c.d.table || []).filter(function (r) { return r && H.cleanName(r.team) === k; })[0] || null; }
  // where we would finish this round if it ended now (other matches as they stood before kick-off)
  function proj(c) {
    var T = (c.d.table || []).map(function (r) { return { team: r.team, pts: +r.points || 0, gd: +r.gd || 0, gf: +r.gf || 0, mine: r.mine, pos: r.pos, pl: +r.played || 0 }; }); if (T.length < 4) return null;
    var pre = T.every(function (r) { return !r.pl && !r.gf; });   // md1-arrow-v1: matchday 1 — FM's 0-point order is no place to move from
    var me = T.filter(function (r) { return r.mine; })[0]; if (!me) return null; var op = T.filter(function (r) { return H.cleanName(r.team) === H.cleanName(c.oppName); })[0];
    var us = c.sc.us, th = c.sc.th; me.pts += us > th ? 3 : us === th ? 1 : 0; me.gd += us - th; me.gf += us; if (op) { op.pts += th > us ? 3 : us === th ? 1 : 0; op.gd += th - us; op.gf += th; }
    T.sort(function (a, b) { return b.pts - a.pts || b.gd - a.gd || b.gf - a.gf; }); var at = T.indexOf(me);
    return { from: pre ? null : me.pos, to: at + 1, T: T, at: at };
  }
  function stat(c, k, us) { var o = c.old; if (!o) return null; var v = (us ? o.us : o.th)[k]; return v == null || isNaN(v) ? null : +v; }
  function pair(c, k) { var a = stat(c, k, 1), b = stat(c, k, 0); return a == null || b == null ? null : [a, b]; }
  // top-more-v1: this season's watched matches (only those Yagobi saw live carry goal minutes), cached per card pass
  function recs(c) { if (c._r) return c._r; var L = []; try { L = (H.mcThisSeason && H.mcThisSeason(c.d)) || []; } catch (e) { L = []; } var id = [c.m.date || '', c.m.home || '', c.m.away || ''].join('|'); c._r = L.filter(function (r) { if (!r || r.id === id || !Array.isArray(r.ev)) return false; var n = r.ev.filter(function (e) { return e && e.k === 'goal'; }).length; return n > 0 && n === (+r.hs || 0) + (+r['as'] || 0); });   /* only matches watched from the start (every goal in ev) */ return c._r; }
  function gMin(e) { var t = parseInt(e && e.t, 10); return t > 0 && t < 130 ? t : null; }
  function goalsT(c, us) { var o = []; recs(c).forEach(function (r) { var mh = r.mineHome != null ? !!r.mineHome : r.home === c.d.club; r.ev.forEach(function (e) { if (e && e.k === 'goal' && (!!e.home === mh) === !!us) { var t = gMin(e); if (t) o.push(t); } }); }); return o; }
  function firstRec(c,us) {var o={n:0,w:0,d:0,l:0,res:[]};recs(c).forEach(function (r) {var mh=r.mineHome!=null ? !!r.mineHome:r.home===c.d.club,f=null;r.ev.forEach(function (e) {var t=gMin(e);if (e && e.k==='goal' && t && (!f || t <f.t)) f={t:t,us:!!e.home===mh};});if (!f || f.us!==!!us) return;
    var a = +(mh ? r.hs : r['as']), b = +(mh ? r['as'] : r.hs), x = a > b ? 'W' : a < b ? 'L' : 'D'; o.n++; o[x === 'W' ? 'w' : x === 'D' ? 'd' : 'l']++; o.res.push(x); }); return o; }
  // fj-note-v1 helpers

  function manOf(c, n) { var k = H.cleanName(n); return ((c.mh ? c.m.hMen : c.m.aMen) || []).filter(function (p) { return p && H.cleanName(p.name) === k; })[0] || null; }
  var MILE_MARKS = [5, 10, 15, 20, 25, 30, 40, 50];
  function mileKey(name, n) { return 'mile:' + H.cleanName(name) + ':' + n; }
  function mileBest(c) {
    var best = null;
    (c.d.squad || []).forEach(function (p) {
      if (!p || !p.name || !c.onPitch[H.cleanName(p.name)]) return;
      var td = manOf(c, p.name), nx = (+p.goals || 0) + (td && +td.goals || 0) + 1, key = mileKey(p.name, nx);
      if (MILE_MARKS.includes(nx) && !S.shown[key] && (!best || nx > best.nx)) best = { p:p, nx:nx, key:key };
    });
    return best;
  }
  function appBest(c,car) {
    for (var k of Object.keys(car)) {
      var v = car[k], nm = c.onPitch[k], a = v && (v[0] | 0) + 1;
      if (nm && a >= 50 && a % 50 === 0 && !S.shown['apps:'+k+':'+a])
        return { n:nm, a:a, g:v[1] | 0, rk:v[2] };
    }
    return null;
  }
  function nearMile(c) {
    if (!(c.min >= 0 && c.min <= 30) || c.m.replay === 'True' || c.m.replay === true) return null;
    var sp = H.spoilSc(c.m, 1);
    if (sp.wait || sp.ft) return null;
    var history, reserved = !S.shown.mile && mileBest(c), L = [], fj = H.fj && H.fj();
    var pre = H.loadJson('yagobi.fj.pre', {}) || {};
    var car = (!pre.season || pre.season === c.d.season) && (!pre.at || pre.at === c.d.gameDate) &&
      H.cleanName(pre.club || '') === c.U.n && pre.car;
    var club = fj && car && c.min <= 12 && !S.shown.fjapps && appBest(c,car);
    Object.keys(c.onPitch).forEach(function (k) {
      var name = c.onPitch[k], q = manOf(c, name), p = sq(c, name);
      if (!k || !p || !q || q.red || q.gone || q._mtOff === true || q.off != null && !isNaN(q.off) ||
          c.gone[name] || S.shown[k] || p.id != null && q.id != null && p.id != q.id) return;
      var short = ln(name);
      if (!short) return;
      function add(rank, key, label, target, end, left) {
        if (!S.shown[key] && (!reserved || key !== reserved.key))
          L.push({rank, key, k, name, short, id:p.id != null ? p.id : q.id, label, target, end, left});
      }
      var a = car && car[k] && +car[k][0] + 1, f = (c.facts || {})[k];
      if ((!club || club.n !== name) && a >= 50 && a % 50 === 0) add(2, 'apps:'+k+':'+a, '구단 ', a+'경기', '째', '오늘');
      if (f && f.streak >= 2 && (q.goals == 0 || !c.sc.us && q.goals == null)) {
        // Verify consecutive appearances; a combined report cannot prove a streak.
        if (!history) history = (H.perfAll(c.d) || {}).games || [];
        var run = 0;
        for (var g of history) {
          if (!g || g.multi || !Array.isArray(g.ps)) break;
          if (g.date && g.date >= (c.m.date || c.d.gameDate)) continue;
          var r = g.ps.find(v => v && H.cleanName(v.n) === k);
          if (!r) continue;
          if (!(r.g > 0) || r.id != null && p.id != null && r.id != p.id) break;
          run++;
        }
        if (run >= 2) add(3, 'run:'+k, '', (run+1)+'경기', ' 연속골 도전', '1골');
      }
      ['goals','assists'].forEach(function (stat,i) {
        if (p[stat] == null || !String(p[stat]).trim() || c.sc.us && (q[stat] == null || !String(q[stat]).trim())) return;
        var unit = i ? '도움' : '골', n = +p[stat] + (q[stat] == null ? 0 : +q[stat]);
        if (!Number.isInteger(n) || n < 3 || !Number.isInteger(+p[stat]) || +p[stat] < 0 || n < +p[stat] || n - p[stat] > c.sc.us) return;
        var M = MILE_MARKS.find(v => v > n), gap = M - n;
        if (gap === 1 || gap === 2) add(gap === 1 ? (i ? 4 : 1) : 5+i, i ? 'assist:'+k+':'+M : mileKey(k,M),
          '시즌 ', M+unit, '까지 '+gap+unit, gap+unit);
      });
    });
    var list = [], used = new Set(), top = '';
    L.sort((a,b)=>a.rank-b.rank).some(function (x) {
      if (used.has(x.short)) return false;
      if (list.length) {
        var t = top + (top ? ' · ' : '') + x.short + ' ' + x.label + x.target + x.end;
        if (strPx(t,12) > 231) return false;
        top = t;
      }
      used.add(x.short); list.push(x); return list.length === 3;
    });
    if (list.length < 2) return null;
    list.forEach(x => { S.shown[x.key] = S.shown[x.k] = 1; });
    var x = list[0];
    return { tag:'기록', t:E(top), l1:E(x.short)+' '+x.label+'<em>'+x.target+'</em>'+x.end,
      pic:{ type:'chips', players:true, list:list.map(x=>({id:x.id, name:x.name, left:x.left})) } };
  }
  function fji() { return ''; }

  // subform-v1. Keep only the first useful snapshot once a substitute reaches 10'.
  // A starter's MatchTime can mean a booking. Like mcMarkMt, never infer "on" from that.
  function sfOn() { return (H.loadJson('yagobi.overlay', {}) || {}).subform !== false && !((H.loadJson('yagobi.pnote', {}) || {}).off || {}).sit; }
  function sfNumber(v) {
    if (typeof v !== 'number' && !(typeof v === 'string' && /^\d+(\.\d+)?$/.test(v.trim()))) return null;
    return isFinite(+v) && +v >= 0 ? +v : null;
  }
  function sfCount(v) { var n = sfNumber(v); return n != null && n <= 999 && n === Math.floor(n) ? n : null; }
  function sfStats(p) {
    var r = sfNumber(p.rating), sh = sfCount(p.shots), tk = sfCount(p.tackles), pa = sfCount(p.passes), ok = sfCount(p.passesOk);
    var stats = [], zero = [];
    function add(label, n, v) { if (n != null) (n ? stats : zero).push([label, v == null ? String(n) : v]); }
    add('슛', sh); add('태클', tk);
    add('패스', pa, pa && ok != null && ok <= pa ? ok + '/' + pa : null);
    // sub-zero-v1 (jacob PC 12-23 83', a midfielder's row read '슛 0'): a figure of 0 says nothing about a man who just came on, so
    // it is left out; a row may be the rating alone. Without a rating a 0 fills in only to reach two figures.
    r = r >= 1 && r <= 10 ? num(r) : null;
    if (r != null) stats = stats.slice(0, 2).concat([['평점', f1(r)]]);
    else stats = stats.concat(zero);
    return (r != null ? stats.length < 1 : stats.length < 2) ? null : { items: stats, tone: r >= 7 ? 'good' : r != null && r < 6.5 ? 'low' : '' };
  }
  function sfFeed(m, men, min, now) {
    if (!sfOn()) { S.sf = null; return; }
    if (m.replay === true || m.replay === 'True') return;
    var f = S.sf;
    if (!f || f.id !== S.id) f = S.sf = { id: S.id, ready: [], seen: Object.create(null), complete: false, next: 0 };
    if (!Array.isArray(men) || !men.length || m._menOld != null || !min || min < 1) return;
    var k = 0;
    men.forEach(function (p) {
      if (!p || !p.name) return;
      var n = p.name, came = ++k > 11 || p._cameOn === true, a = f.seen[n];
      if (!a) a = f.seen[n] = { at: f.complete && (came || men.length === 11) ? min : null };
      if (a.done || p.red || p.gone || p._mtOff || sfNumber(p.off) != null) return;
      var on = p.on != null ? sfNumber(p.on) : came && p.x ? sfNumber(p.x.MatchTime) : null;
      // Only use first sight as a fallback after a complete XI, never a mid-match cold start.
      if (on == null && p.on == null) on = a.at;
      if (!(on > 0)) return;
      on = Math.round(on);
      var elapsed = min - on;
      if (elapsed < 10 || elapsed > 15 || a.pending) return;
      var row = sfStats(p); if (!row) return;
      row.name = n; row.on = on; row.elapsed = elapsed; row.readyAt = now + 15000;
      a.pending = 1; f.ready.push(row);
    });
    if (k >= 11) f.complete = true;
  }
  // potm-v1: the normal timed pool owns the per-match keys, category switches and event priority.
  // Keep only our side's numbers in the existing 40 s buffer, only while a last-match card is pending.
  function pmSnapshot(m, mh, men) {
    var x = { date: m.date, home: m.home, away: m.away, comp: m.comp, stage: m.stage, time: m.time, minute: m.minute,
      hs: m.hs, as: m.as, mineHome: mh, live: true };
    x[mh ? 'hMen' : 'aMen'] = men.filter(Boolean).map(function (p) {
      return { id: p.id, name: p.name, no: p.no, pos: p.pos, mins: p.mins, minutes: p.minutes, on: p.on, off: p.off, _cameOn: p._cameOn, _mtOff: p._mtOff,
        x: { MatchTime: (p.x || {}).MatchTime }, rating: p.rating, goals: p.goals, assists: p.assists, keyPasses: p.keyPasses,
        tackles: p.tackles, interceptions: p.interceptions, saves: p.saves, dribbles: p.dribbles, km: p.km };
    });
    return x;
  }
  function pmPicture(kind, p) {
    var id = /^\d+$/.test(String(p.id)) ? p.id : null;
    return '<span class="pm-note pm-note-' + kind + ' nx-ph">' + (H.faceHtml ? H.faceHtml(id, p.n, 'pm-note-fig') : E(ln(p.n).slice(0, 2))) + '</span>';
  }
  function pmRank(c, P) {
    var best = null;
    ['kp', 'g', 'a', 'tk', 'r'].forEach(function (key) {
      var top = P.lgTop(c.d, key); if (!top) return;
      var rows = top.rows || [];
      rows.forEach(function (p) {
        if (!p.us || !p.n || !(p.value > 0) || !(p.rank > 0)) return;
        // One more ties the next value; with equal scores the next rank need not be rank-1.
        var up = key !== 'r' && rows.find(function (x) { return +x.value === +p.value + 1 && x.rank < p.rank; });
        if (!up && p.rank > 3) return;
        var pri = (top.league ? 8 : 0) + (p.rank <= 3 ? 4 : 0) + (up ? 2 : 0) + (c.onPitch && c.onPitch[H.cleanName(p.n)] ? 1 : 0);
        if (!best || pri > best.pri) best = { pri: pri, p: p, top: top, up: up };
      });
    });
    if (!best) return null;
    var p = best.p, t = best.top, val = t.key === 'r' ? f2(+p.value) : +p.value + '개';
    return { tag: '기록', t: t.league ? '리그 순위' : '팀 안 순위', g: pmPicture('lgrank', p),
      l1: E(ln(p.n)) + ' ' + E(t.label) + ' <em>' + (+p.rank) + '위</em>',
      l2: val + (best.up ? ' · 1개 더면 공동 ' + (+best.up.rank) + '위' : ' · 이번 시즌') };
  }
  function pmCard(c, kind) {
    var m = c.m, d = c.d;
    if (!m || !m.live || m.done || S.n + (S.boardN || 0) >= MAX || (Y.isFriendlyComp && Y.isFriendlyComp(m.comp))) return null;
    var P = Y.potm, ym = String(m.date || d.gameDate || '').slice(0, 7);
    if (!P) {
      if (!S.pmAsk && Y.loadMod) { S.pmAsk = 1; Y.loadMod('potm'); }
      return null;
    }
    var last = /^\d{4}-\d\d$/.test(ym) && P.isLast(d, ym, m);
    if (last) S.pmWatch = S.id;
    if (kind === 'lgrank') return pmRank(c, P);
    if (!last) return null;
    var now = Date.now(), old = null, mo = +ym.slice(5) + '월';
    for (var j = S.buf.length - 1; j >= 0; j--) {
      if (S.buf[j].pm && S.buf[j].pm.date === m.date && now - S.buf[j].t >= 15000) { old = S.buf[j].pm; break; }
    }
    // With no delayed sample yet, use completed games only. Never add the current live values.
    if (kind === 'mlead') {
      var order = ['tk', 'kp', 'g', 'a', 'it', 'sv', 'dr', 'km'];
      var L = P.leaders(d, ym, old).filter(function (p) { return p.n && p.value > 0; })
        .sort(function (a, b) { return order.indexOf(a.key) - order.indexOf(b.key); });
      if (!L.length) return null;
      var line = function (p) { return E(p.label) + ' ' + E(ln(p.n)) + ' ' + E(p.value) + (p.key === 'km' ? 'km' : ''); };
      return { tag: '기록', t: mo + ' 리더', g: pmPicture(kind, L[0]), l1: line(L[0]), l2: L[1] ? line(L[1]) : '우리 팀 공식 경기' };
    }
    var M = P.month(d, ym, old), q = M && M.cand && M.cand[0];
    if (!q || !q.n || !q.stat) return null;
    return { tag: '이달의 선수', t: '이달의 선수 후보 · ' + mo, g: pmPicture(kind, q), l1: E(ln(q.n)) + ' <em>' + E(q.stat) + '</em>',
      l2: (+q.c) + '경기 · 평균 평점 ' + f2(+q.r) };
  }
  function sfTake(m, mh, min, now, compact) {
    var f = S.sf;
    if (!f || f.id !== S.id || !f.ready.length || now < f.next || now < f.ready[0].readyAt || (S.goalAt && now - S.goalAt < 25000) || m._menOld != null) return null;
    if (!sfOn() || m.replay === true || m.replay === 'True') return null;
    var sp = H.spoilSc(m, 1); if (sp.wait || sp.ft) return null;
    if (S.q.some(function (e) { return e.goal || /^red/.test(e.k) && now - e.at >= 15000; })) return null;
    var men = (mh ? m.hMen : m.aMen) || [], rows = [], saved = H.loadJson('yagobi.pnote.sf', {}) || {};
    var used = saved.id === S.id && Array.isArray(saved.names) ? saved.names : [];
    f.ready = f.ready.filter(function (r) {
      var a = f.seen[r.name], key = H.cleanName(r.name);
      if (a.done || used.indexOf(key) >= 0 || S.shown['fjs:' + r.name] || S.shown[key] || min - r.on > 18) return false;
      if (rows.length >= (compact ? 1 : 2) || now < r.readyAt || min < r.on + r.elapsed) return true;
      var p = men.filter(function (q) { return q && q.name === r.name; })[0];
      if (!p) return true;
      if (p.red || p.gone || p._mtOff || sfNumber(p.off) != null) return false;
      if (p.on != null && Math.round(+p.on) !== r.on) { a.pending = 0; return false; }
      // sub-now-v1 (jacob PC 12-22, 74': '56′ 투입 Doumbia · 10분' = figures and minutes from 66′): a note that waited its turn says the
      // minutes played and the figures as they are when it is shown
      try { var fresh = sfStats(p), el = min - r.on; if (fresh && el >= r.elapsed && el <= 40) { r.items = fresh.items; r.tone = fresh.tone; r.elapsed = el; } } catch (e) { }
      a.done = true; used.push(key); rows.push(r);
      S.shown['fjs:' + r.name] = S.shown[key] = 1;
      return false;
    });
    if (!rows.length) return null;
    f.next = now + 12000;
    H.saveJson('yagobi.pnote.sf', { id: S.id, names: used.slice(-20) });
    // Keep an expired sub_in from describing the same substitution on the next clip.
    S.q = S.q.filter(function (e) { return e.k !== 'sub_in' || !rows.some(function (r) { return e.name === r.name; }); });
    var same = rows.length === 2 && ln(rows[0].name) === ln(rows[1].name);
    var title = '', lines = rows.map(function (r) {
      r.label = same ? H.cleanName(r.name) : ln(r.name);
      if ((compact || rows.length > 1) && r.items.length > 2) r.items.splice(1, 1);
      var who = r.on + '′ 투입 ' + E(r.label);
      if (compact) title = who;
      return (compact ? '' : who + ' · ') + r.elapsed + '분 · ' + r.items.map(function (z) { return z.join(' '); }).join(' · ') + (r.tone === 'good' ? ' ▲' : r.tone === 'low' ? ' ▼' : '');
    });
    return { id: 'subform', sfAt: now, kind: 'sit', tag: '교체 효과', t: title, l1: lines[0], l2: lines[1] || '', sf: rows };
  }

  // Keep the original order, event priorities, minute windows and shuffle. A disabled
  // category, a feed tick or a match with no card request cannot load this file.
  var rareBook, retryRare = 0, rareUntil = 0, pendingTurn = null;
  function rareSettled() {
    rareUntil = 0;
    // This is only a redraw request. Do not keep an old match snapshot in a callback.
    if (pendingTurn && H && H.rareReady) { try { H.rareReady(); } catch (_) {} }
  }
  function waiting() { return !!pendingTurn; }
  function cancelWait() { pendingTurn = null; }
  function needRare() {
    if (rareBook) return rareBook;
    try {
      if (!Y.mods.pnoterare && Y.loadMod && Date.now() >= retryRare) {
        retryRare = Date.now() + 4100;
        rareUntil = Date.now() + 900;
        Y.loadMod('pnoterare', rareSettled, rareSettled);
      }
      if (Y.mods.pnoterare) {
        rareBook = Y.mods.pnoterare({
          S, E, appBest, bars, bgist, buildFacts, dots, esc, f1, f2, face, fji, gMin, games, gauge, goalsT, icon, lead, left, ln, myRow, nextGame, num, pair, pct, pie, proj, rank, recs, sd, spark, sq, stat
        });
        Object.assign(SIDE, rareBook.side);
      }
    } catch (_) { rareUntil = 0; /* leave the common cards available */ }
    return rareBook;
  }
  function rare(id, cat, flags) {
    function make(c) {
      var book = needRare();
      return book ? book.make[id](c) : null;
    }
    make.rare = true;
    return Object.assign({ id: id, cat: cat, make: make }, flags);
  }

  var CARDS = [
    // ── 상황 카드 ──
    { id: 'race', cat: 'sit', sit: ['goal_us'], make: function (c) {
      var b = (((c.d.stats || {}).league) || []).filter(function (x) { return x && /득점|골|goal/i.test(x.title || ''); })[0], who = c.ev && c.ev.name; if (!b || !who) return null;
      var rows = b.rows || [], k = H.cleanName(who), at = -1; rows.forEach(function (r, i) { if (at < 0 && H.cleanName(r.name) === k) at = i; }); if (at < 0) return null;
      if (rows.length <2 || rows.some(function (r) {return !r || !r.name || sfCount(r.value)==null;})) return null;var top=rows.slice(0,3),R=top.map(function (r,i) {return {n:i + 1,name:ln(r.name),v:r.value,me:H.cleanName(r.name)===k};});if (at >2) R[2]={n:at + 1,name:ln(who),v:rows[at].value,me:1};
      var gap = at === 0 && rows[1] ? (rows[0].value - rows[1].value) : rows[0] ? rows[0].value - rows[at].value : 0;
      return { tag: '리그', t: '득점왕 레이스', g: face(c, who) + rank(R), l1: '<em>' + E(ln(who)) + '</em> ' + rows[at].value + '골 · 리그 ' + (at + 1) + '위', l2: at === 0 ? '2위와 ' + gap + '골 차' : '1위와 ' + gap + '골 차' };
    } },
    { id: 'tally', cat: 'sit', sit: ['goal_us'], make: function (c) {
      var who = c.ev && c.ev.name, p = who && sq(c, who); if (!p || sfCount(p.goals) == null || !isCount(c.ev.today) || !c.ev.today || c.ev.today > c.sc.us) return null; var n = +p.goals + c.ev.today;
      var G = games(c).slice(0, 10).reverse(), k = H.cleanName(who), per = G.map(function (g) { var x = (g.ps || []).filter(function (q) { return H.cleanName(q.n) === k; })[0]; return x ? sfCount(x.g) : null; }); if (per.slice(-4).some(function (v) { return v == null; })) per = []; var td = c.ev.today, l5 = per.slice(-4).reduce(function (t, v) { return t + v; }, 0) + td;   /* tally-today-v1 (jacob's photo 12-09 'Powell 3호 · 최근 5경기 0골'): today's goal counts, 5 bars = the last 4 games + today, with a label */
      return { tag: '기록', t: E(ln(who)) + ' 시즌 ' + n + '호', g: face(c, who) + (per.length >= 3 ? '<div class="nx-bw">' + bars(per.slice(-4).concat([td]), '#5d74a8', Math.min(4, per.length)) + '<span>경기별 골 · 끝이 오늘</span></div>' : ''), l1: '<em>' + n + '골</em>' + (n === 10 ? ' · 두 자릿수 득점!' : n % 5 === 0 ? ' · ' + n + '골 고지' : ''), l2: per.length >= 3 ? '오늘 포함 최근 ' + (Math.min(4, per.length) + 1) + '경기 ' + l5 + '골' : sfCount(p.apps) == null ? '' : '이번 시즌 ' + p.apps + '경기' };
    } },
    { id: 'proj', cat: 'sit', sit: ['goal_us', 'goal_them'], make: function (c) {
      var P = proj(c); if (!P || P.from == null || P.from === P.to && c.ev) return null; var up = P.from - P.to, T = P.T, nb = T[P.at - 1];
      var R = (c.d.chart && c.d.chart.rounds || []).slice(-8).map(function (r) { return +r.pos; }).filter(function (v) { return v > 0; }).concat([P.to]);
      return { tag: '순위', t: '지금 이대로 끝나면', g: '<b class="nx-big" style="color:var(--uin27, #8b97ab)">' + P.from + '</b><span class="nx-up ' + (up >= 0 ? '' : 'dn') + '">' + (up > 0 ? '▲' + up : up < 0 ? '▼' + (-up) : '–') + '</span><b class="nx-big" style="color:var(--uic3_17_1, #ffcf4a)">' + P.to + '위</b>' + spark(R, 1), l1: '', l2: nb ? E(H.cleanName(nb.team)) + (nb.pts - T[P.at].pts ? H.jos(H.cleanName(nb.team), '과', '와').slice(-1) + ' 승점 ' + (nb.pts - T[P.at].pts) + ' 차' : H.jos(H.cleanName(nb.team), '과', '와').slice(-1) + ' 승점 같아요') : '1위예요!' };
    } },
    { id: 'mini', cat: 'sit', sit: ['goal_us'], make: function (c) {
      var P = proj(c); if (!P) return null; var a = Math.max(0, Math.min(P.T.length - 3, P.at - 1)), R = P.T.slice(a, a + 3).map(function (r, i) { return { n: a + i + 1, name: r.mine ? c.U.n : H.cleanName(r.team), v: r.pts, me: r.mine }; });
      return { tag: '리그', t: '바로 위아래 (지금 스코어 기준)', g: rank(R), l1: '', l2: '' };
    } },
    { id: 'concede', cat: 'sit', sit: ['goal_them'], make: function (c) {
      var G = games(c).filter(function (g) { return g.ga > 0; }); if (G.length < 3) return null; var w = G.filter(function (g) { return g.res === 'W'; }).length, dr = G.filter(function (g) { return g.res === 'D'; }).length, l = G.length - w - dr;
      return { tag: '기록', t: '이번 시즌 실점한 경기', g: dots(G.slice(0, 6).reverse().map(function (g) { return g.res; })), l1: '<em>' + w + '승 ' + dr + '무 ' + l + '패</em>', l2: w > l || (3 * w + dr) / Math.max(1, w + dr + l) >= 1.5 ? '실점해도 잘 버텨 왔어요' : l > w + dr ? '실점한 날은 진 경기가 더 많았어요' : w + dr >= l ? '실점한 날은 절반쯤 승점을 챙겼어요' : '먼저 맞으면 어려웠어요' };   /* conc-honest-v1 (PC 12-09: 3승 3무 5패 read as '잘 버텨 왔어요'): praise only when wins ≥ losses or 1.5 points a game */
    } },
    { id: 'subrec', cat: 'sit', sit: ['sub_in'], make: function (c) {
      var who = c.ev && c.ev.name, p = who && sq(c, who); if (!p || sfCount(p.apps) == null || sfCount(p.goals) == null) return null; var k = H.cleanName(who), G = games(c), sub = G.filter(function (g) { return (g.ps || []).some(function (q) { return H.cleanName(q.n) === k && q.m > 0 && q.m <= 35 && sfCount(q.g) != null; }); });
      var gs = sub.reduce(function (t, g) { return t + +(g.ps || []).filter(function (q) { return H.cleanName(q.n) === k; })[0].g; }, 0);
      return { tag: '교체', t: E(ln(who)) + ' 투입', g: face(c, who), l1: '<em>' + E(ln(who)) + '</em> · 시즌 ' + (p.apps || 0) + '경기 ' + (p.goals || 0) + '골' + (p.assists ? ' ' + p.assists + '도움' : ''), l2: sub.length ? '교체로 짧게 뛴 ' + sub.length + '경기 ' + gs + '골' : p.rating > 0 ? '시즌 평점 ' + f1(p.rating) : '' };
    } },
    { id: 'yellow', cat: 'sit', sit: ['yellow'], make: function (c) {
      var who = c.ev && c.ev.name; if (!who) return null;
      return { tag: '경고', t: '경고 받은 선수', g: face(c, who) + '<div class="nx-card"></div>', l1: '<em>' + E(ln(who)) + '</em> · 한 장 더면 퇴장', l2: c.min >= 60 ? '교체 고민' : '태클 조심' };
    } },
    { id: 'rednext', cat: 'sit', sit: ['red_us'], make: function (c) {
      var who = c.ev && c.ev.name, n = nextGame(c); if (!who || !n) return null;
      return { tag: '퇴장', t: E(ln(who)) + ' 퇴장', g: face(c, who) + '<div class="nx-card r"></div>', l1: '<em>퇴장</em> · 경기 마감', l2: '다음 경기 출전 여부는 징계 확인 후' };
    } },
    // ── 시간에 맞는 카드 ──
    { id: 'nearmile', cat: 'season', at: [0, 30], make: nearMile },
    { id: 'h2h', cat: 'sit', at: [2, 18], make: function (c) {
      var n = (c.d.next || []).filter(function (g) { return g && H.cleanName(g.opp) === H.cleanName(c.oppName); })[0], M = (n && n.meetings) || [];
      var G = M.length ? M.map(function (g) { return g.res; }) : games(c).filter(function (g) { return H.cleanName(g.opp) === H.cleanName(c.oppName); }).map(function (g) { return g.res; }); if (!G.length) return null;
      var w = G.filter(function (r) { return r === 'W'; }).length, dr = G.filter(function (r) { return r === 'D'; }).length;
      return { tag: '상대 전적', t: E(c.oppName) + ' 상대 최근 ' + G.length + '경기', g: dots(G.slice(0, 6).reverse()), l1: '<em>' + w + '승 ' + dr + '무 ' + (G.length - w - dr) + '패</em>', l2: '' };
    } },
    rare('rival', 'rival', { at: [2, 30] }),
    { id: 'oppform', cat: 'opp', at: [3, 30], make: function (c) {
      var o = oppRow(c); if (!o || !(+o.played >= 1)) return null; var f = String(o.form || '').split('').slice(-5);
      return { tag: '상대팀', t: '오늘 상대 ' + E(c.oppName), g: f.length ? dots(f) : '', l1: '<em>' + o.pos + '위</em> · 승점 ' + o.points, l2: '득점 ' + o.gf + ' · 실점 ' + o.ga };
    } },
    rare('half', 'num', { at: [42, 45] }),
    rare('now', 'live', { at: [60, 89] }),
    rare('goalobj', 'season', { at: [52, 70] }),
    rare('tired', 'sit', { at: [58, 85] }),
    rare('onegoal', 'sit', { at: [80, 93] }),
    rare('next', 'season', { at: [80, 93] }),
    rare('fjstar1', 'sit', { fj: 1, at: [25, 29] }),
    rare('fjstar2', 'sit', { fj: 1, at: [70, 74] }),
    rare('fjdanger', 'opp', { fj: 1, at: [3, 20] }),
    rare('fjclub', 'goal', { fj: 1 }),
    /* fj-apps-v1 (PC capture m11 'MILESTONE 커리어 200번째 경기'): a player on the pitch playing his 50th / 100th / 150th … game for the club
       (야고비's 구단 기록: apps before today + 1), early in the match */
    rare('fjapps', 'season', { fj: 1, at: [2, 12] }),
    rare('fjback', 'season', { fj: 1 }),
    rare('fjsign', 'money', { fj: 1 }),
    rare('fjlast', 'season', { fj: 1 }),
    // event strips (방송 플러그인 이벤트 띠 대신): answered on our goal, after the card for it; or in their minute window
    {id:'fjsuper',cat:'sit',fj:1,sit:['goal_us'],make:function (c) {var n=c.ev && c.ev.name,sm=n && (S.subMin || {})[n];if (!n || sm==null || !(sm >0) || isXi(n) || c.ev.goalMin==null || sm >c.ev.goalMin) return null;return {tag:'이벤트',t:'슈퍼 서브',g:face(c,n) + fji('g06'),l1:'<em>' + E(ln(n)) + '</em> 교체 ' + Math.max(1,c.ev.goalMin - sm) + '분 만에 골',l2:sm + '′ 투입'};}},
    { id: 'fjdbl', cat: 'sit', fj: 1, sit: ['goal_us'], make: function (c) { var n = c.ev && c.ev.name, p = n && manOf(c, n); if (!p || !(p.assists > 0)) return null; return { tag: '이벤트', t: '골 + 도움', g: face(c, n), l1: '<em>' + E(ln(n)) + '</em> 오늘 ' + (c.ev.today || 1) + '골 ' + p.assists + '도움', l2: '공격 포인트 ' + ((c.ev.today || 1) + p.assists) + '개' }; } },
    rare('fjhatw', 'sit', { fj: 1, at: [55, 86] }),
    rare('fjsaves', 'sit', { fj: 1, at: [60, 88] }),
    rare('fjplay', 'sit', { fj: 1, at: [50, 88] }),
    // ── 경기 숫자 (랜덤) ──
    rare('pass', 'num'),
    rare('duels', 'num', { opta4: true }),
    rare('keeper', 'num', { opta4: true }),
    rare('prog', 'num'),
    rare('final3', 'num'),
    rare('dist', 'num'),
    rare('avgr', 'num'),
    rare('cc', 'num'),
    rare('corner', 'num'),
    rare('long', 'num'),
    rare('block', 'num'),
    rare('wood', 'num'),
    rare('tackle', 'num'),
    rare('foul', 'num'),
    rare('offside', 'num'),
    rare('flow', 'num'),
    rare('sotr', 'num'),
    rare('xgg', 'num'),
    rare('basic', 'num'),
    // ── 시즌·리그 (랜덤) ──
    rare('topg', 'season'),
    { id: 'topa', cat: 'season', make: function (c) { var s = (c.d.squad || []).slice().sort(function (a, b) { return (b.assists || 0) - (a.assists || 0); }), p = s[0]; if (!p || (p.assists || 0) < 2) return null; return { tag: '시즌', t: '팀 도움 1위', g: face(c, p.name, p.id), l1: '<em>' + E(ln(p.name)) + '</em> ' + p.assists + '도움', l2: s[1] ? '2위 ' + E(ln(s[1].name)) + ' ' + (s[1].assists || 0) + '도움' : '' }; } },
    {id:'form',cat:'season',make:function (c) {var R=(c.d.recent || []).slice(0,5);if (R.length <3) return null;var pts=R.reduce(function (t,g) {return t + (g.res==='W' ? 3:g.res==='D' ? 1:0);},0);return {tag:'폼',t:'최근 ' + R.length + '경기',g:dots(R.slice().reverse().map(function (g) {return g.res;})),l1:'승점 <em>' + pts + '</em>/' + R.length * 3,l2:streakTxt(c)};}},
    { id: 'homeaway', cat: 'season', make: function (c) { var r = c.d.records || {}, h = r.home, a = r.away; if (!h || !a || h.played + a.played < 4) return null; return { tag: '시즌', t: '홈 vs 원정', g: pie(h.played ? h.won / h.played * 100 : 0, '#6fe3a0', '홈') + pie(a.played ? a.won / a.played * 100 : 0, '#8b97ab', '원정'), l1: '홈 <em>' + rec(h) + '</em>', l2: '원정 ' + rec(a) }; } },
    { id: 'clean', cat: 'season', make: function (c) { var r = c.d.records || {}; if (!(+r.cleanSheets >= 1)) return null;   /* zero-skip-v1 (jacob PC 12-22 '무실점 0 경기'): nothing to show at 0; one word for it */ return { tag: '시즌', t: '무실점 경기', g: icon('🧤'), l1: '이번 시즌 <em>' + r.cleanSheets + '</em>경기', l2: c.sc.th === 0 ? '오늘 지키면 ' + (r.cleanSheets + 1) + '경기' : '' }; } },
    rare('teamrace', 'season'),
    { id: 'posflow', cat: 'season', make: function (c) { var R = (c.d.chart && c.d.chart.rounds || []).map(function (r) { return +r.pos; }).filter(function (v) { return v > 0; }); if (R.length < 4) return null; var best = Math.min.apply(null, R); return { tag: '시즌', t: '라운드별 순위', g: spark(R, 1), l1: '지금 <em>' + R[R.length - 1] + '위</em>', l2: '최고 ' + best + '위 · ' + R.length + '라운드' }; } },
    rare('injury', 'season'),
    { id: 'best', cat: 'season', make: function (c) { var r = c.d.records || {}; if (!r.longestWin && !r.longestUnbeaten) return null; return { tag: '기록', t: '시즌 최고 기록', g: icon('🏅'), l1: '최다 연승 <em>' + (r.longestWin || 0) + '</em> · 무패 <em>' + (r.longestUnbeaten || 0) + '</em>', l2: streakTxt(c) }; } },
    rare('career', 'season'),
    rare('xgtop', 'season'),
    rare('month', 'race'),
    rare('mvp', 'race'),
    rare('jinx', 'rival'),   /* jinx-short-v1 */
    rare('mission', 'goal'),
    rare('level', 'goal'),
    rare('promise', 'mood'),
    rare('issue', 'mood'),
    { id: 'stock', cat: 'money', make: function (c) { var S0 = ((c.d.extras || {}).stocks || []).filter(function (x) { return x && x.change > 0; }).sort(function (a, b) { return b.change - a.change; })[0]; if (!S0) return null; return { tag: '영입', t: '영입 가성비', g: face(c, S0.name), l1: '<em>' + E(ln(S0.name)) + '</em> ' + E(S0.buy) + ' → ' + E(S0.now), l2: '+' + (Math.round(+S0.change * 10) / 10) + '% · ' + E(S0.grade || '') }; } },
    rare('arrive', 'money'),
    { id: 'fans', cat: 'mood', make: function (c) { var F = c.d.fans; if (!F || F.mood == null) return null; return { tag: '팬', t: '팬 분위기', g: gauge(F.mood, null, F.mood >= 60 ? '#6fe3a0' : F.mood < 40 ? '#ff6b6b' : null), l1: '<em>' + E(F.label || '') + '</em> ' + F.mood, l2: (F.trends || []).slice(0, 2).map(function (t) { return '#' + E(String(t).replace(/^#+/, '')); }).join(' ') }; } },
    /* cohist-v1 (jacob 12-11 '위에 정보 더 늘려 · 몇시즌해도 새롭게'): career-memory cards from mod-cohist, up to 2 a match (the 비서 gets the others), each a different fact that rests ~a season */
    // ── top-more-v1 (jacob 12-12 "위에 나오는 정보도 더 넣고"): goal minutes from this season's watched matches, stakes, milestones, keeper ──
    { id: 'gtime', cat: 'season', at: [74, 88], make: function (c) { var G = goalsT(c, 1); if (G.length < 8) return null; var B = [0, 0, 0, 0, 0, 0]; G.forEach(function (t) { B[Math.min(5, Math.floor((t - 1) / 15))]++; }); var late = B[5], p = Math.round(late / G.length * 100); if (p < 30) return null;
      return { tag: '시즌', t: '우리 골 나오는 시간', g: '<div class="nx-bw">' + bars(B, '#5d74a8', 5) + '<span>0~90분 · 15분 단위</span></div>', l1: '76분 이후 <em>' + p + '%</em>', l2: '본 경기 골 ' + G.length + '개 중 ' + late + '개 · 지금부터' }; } },
    { id: 'first', cat: 'sit', sit: ['goal_us', 'goal_them'], make: function (c) { var u = c.sc.us, t = c.sc.th; if (u + t !== 1) return null; var R = firstRec(c, u === 1); if (!R || R.n < 4) return null;
      return { tag: '기록', t: u ? '선제골 넣은 경기' : '먼저 실점한 경기', g: dots(R.res.slice(-6)), l1: '<em>' + R.w + '승 ' + R.d + '무 ' + R.l + '패</em>', l2: u ? (R.l ? '선제골 넣고도 ' + R.l + '번 놓쳤어요' : '선제골 넣고 진 적 없어요') : (R.w + R.d ? '뒤집거나 따라간 적 ' + (R.w + R.d) + '번' : '오늘 첫 반격을 써 봐요') }; } },
    { id: 'mile', cat: 'season', make: function (c) {
      var best = mileBest(c); if (!best) return null;
      S.shown[best.key] = 1;
      var L0 = [0, 5, 10, 15, 20, 25, 30, 40, 50], fr0 = L0[Math.max(0, L0.indexOf(best.nx) - 1)];   /* ic2-v1: the record card draws it as a bar from the last mark */
      return { tag: '이정표', t: '한 골이면 시즌 ' + best.nx + '호', pr: { v: best.nx - 1, from: fr0, to: best.nx, lab: '시즌 ' + best.nx + '호' }, g: face(c, best.p.name, best.p.id), l1: '<em>' + E(ln(best.p.name)) + '</em> 지금 ' + (best.nx - 1) + '골', l2: best.nx === 10 ? '두 자릿수 득점까지 1골' : best.nx + '골 고지까지 1골' }; } },
    {id:'stake',cat:'season',at:[20,85],make:function (c) {var R=(c.d.recent || []).filter(function (g) {return g && g.res && !/친선|friendl/i.test(String(g.comp || ''));}),w=0,u=0,i;for (i=0;i <R.length && R[i].res==='W';i++) w++;for (i=0;i <R.length && R[i].res!=='L';i++) u++;var ahead=c.sc.us >c.sc.th,lose=c.sc.us <c.sc.th;
      if (w >= 2 && ahead) return { tag: '연속 기록', t: '이대로 끝나면', g: icon('🔥'), l1: '<em>' + (w + 1) + '연승</em>', l2: '지금 ' + w + '연승 중' };
      if (u >= 4 && !lose) return { tag: '연속 기록', t: '안 지면', g: icon('🧱'), l1: '<em>' + (u + 1) + '경기 무패</em>', l2: '지금 ' + u + '경기 무패 중' }; return null; } },
    { id: 'gk', cat: 'num', make: function (c) { if (c.min < 25) return null; var men = (c.mh ? c.m.hMen : c.m.aMen) || [], k = men.filter(function (p) { return p && +p.saves > 0; }).sort(function (a, b) { return b.saves - a.saves; })[0]; if (!k || k.saves < 3) return null; var on = pair(c, 'ShotsOnTarget');
      return { tag: '경기 숫자', t: '오늘 우리 키퍼', g: face(c, k.name) + icon('🧤'), l1: '<em>' + E(ln(k.name)) + '</em> 선방 ' + k.saves + '개', l2: on && on[1] >= k.saves ? '상대 유효 슈팅 ' + on[1] + '개 중' : '' }; } },
    // sit-cards-v1 ⑪ added time: what this season's games have brought after the 90th minute, for and against
    { id: 'addedg', cat: 'sit', at: [90, 99], make: function (c) { var F = goalsT(c, 1).filter(function (t) { return t >= 90; }).length, A = goalsT(c, 0).filter(function (t) { return t >= 90; }).length; if (F + A < 2) return null;
      return { tag: '추가 시간', t: '90분 뒤', g: icon('⏱'), l1: '90분 뒤 득점 <em>' + F + '골</em>', l2: '90분 뒤 실점 ' + A + '골 · 이번 시즌' }; } },
    { id: 'lateconc', cat: 'sit', at: [80, 89], make: function (c) { if (c.sc.us <= c.sc.th) return null; var G = goalsT(c, 0), n = G.filter(function (t) { return t >= 80; }).length; if (G.length < 5 || n < 3) return null;
      return { tag: '주의보', t: '막판 실점', g: icon('⏳'), l1: '80분 이후 실점 <em>' + n + '골</em>', l2: '본 경기 실점 ' + G.length + '골 중 · 끝까지 집중' }; } },
    { id: 'lgrank', cat: 'season', at: [12, 48], make: function (c) { return pmCard(c, 'lgrank'); } },
    { id: 'mlead', cat: 'season', at: [31, 68], make: function (c) { return pmCard(c, 'mlead'); } },
    { id: 'potmc', cat: 'race', at: [54, 89], make: function (c) { return pmCard(c, 'potmc'); } },
    rare('mem1', 'mem'), rare('mem2', 'mem'),
    rare('board', 'mood'),   /* bd-short-v1: FM's sentences → one short line */
    rare('cup', 'cup'),
    rare('style', 'cup'),   /* style-word-v1: the bare axis number (30) read like a percentage */
    rare('nextg', 'season'),   /* card-new-v1 (audit 12-09) */
    rare('paper', 'cup'),
    rare('crowd', 'season'),
    rare('pnote', 'player'),
    rare('with', 'player')
  ];
  var extraDone = 0; function syncExtra() { if (!extraDone && Array.isArray(Y.pnExtra) && Y.pnExtra.length) { extraDone = 1; CARDS.push.apply(CARDS, Y.pnExtra); } } syncExtra();
  function nextGame(c) { return (c.d.next || []).filter(function (g) { return g && !(H.cleanName(g.opp) === H.cleanName(c.oppName) && g.date === c.d.gameDate) && (!c.d.gameDate || g.date > c.d.gameDate); })[0] || null; }
  function streakTxt(c) { var R = c.d.recent || [], w = 0, u = 0; for (var i = 0; i < R.length && R[i].res === 'W'; i++) w++; for (var j = 0; j < R.length && R[j].res !== 'L'; j++) u++; return w >= 2 ? '이기면 ' + (w + 1) + '연승' : u >= 3 ? '지지 않으면 ' + (u + 1) + '경기 무패' : ''; }
  // ── 보조 정보 (jacob 12-06: "옆에 다른 정보 넣는건 어때, 관련 있거나 비슷한 류") ──
  // SIDE[id](c, r) → [label, value, sub] for the right-hand panel; null = no panel (the card still shows, just narrower).
  function bgist(t) { var Y = window.YG; return Y && Y.boardGist ? Y.boardGist(t) : String(t || '').slice(0, 10); }   // bd-short-v1
  function sd(a, b, s) { return b == null || b === '' ? null : [a, String(b), s || '']; }

  function left(c) { var me = myRow(c), T = c.d.table || []; if (!me || T.length < 4) return null; return Math.max(0, (T.length - 1) * 2 - (+me.played || 0)); }
  function lead(c, n) { var b = (((c.d.stats || {}).league) || []).filter(function (x) { return x && /득점|골|goal/i.test(x.title || ''); })[0], k = H.cleanName(n), at = -1; if (!b) return null; (b.rows || []).forEach(function (r, i) { if (at < 0 && H.cleanName(r.name) === k) at = i; }); return at < 0 ? null : { at: at, v: b.rows[at].value }; }

  var SIDE = {
    race: function (c) { var who = c.ev && c.ev.name, L = lead(c, who), me = myRow(c), T = c.d.table || []; if (!L || !me || !(+me.played)) return null; var tot = (T.length - 1) * 2; return sd('시즌 페이스', '약 ' + Math.round(L.v / me.played * tot) + '골', tot + '경기 기준'); },
    tally: function (c) { var who = c.ev && c.ev.name, p = who && sq(c, who), me = myRow(c); if (!p || !me || !(+me.gf)) return null; var n = +p.goals + c.ev.today; return sd('팀 골 중', Math.round(n / (+me.gf + c.sc.us) * 100) + '%', '팀 ' + (+me.gf + c.sc.us) + '골 중 ' + n + '골'); },
    proj: function (c) { var n = left(c); return n == null ? null : sd('남은 리그 경기', n + '경기', '오늘 포함'); },
    mini: function (c) { var P = proj(c); if (!P || !P.at) return sd('1위', '지금 1위', P ? '2위와 ' + (P.T[0].pts - (P.T[1] || P.T[0]).pts) + '점 차' : ''); return sd('1위와', P.T[0].pts - P.T[P.at].pts + '점 차', H.cleanName(P.T[0].team)); },
    concede: function (c) { var r = c.d.records || {}; return !(+r.cleanSheets >= 1) ? null : sd('무실점 경기', r.cleanSheets + '경기', '이번 시즌'); },
    subrec: function (c) { var p = c.ev && sq(c, c.ev.name); return p && p.rating > 0 ? sd('시즌 평점', f2(p.rating), (p.starts != null ? '선발 ' + p.starts + '경기' : '')) : null; },
    yellow: function (c) { var y = pair(c, 'YellowCards'); return y ? sd('오늘 경고', y[0] + ' : ' + y[1], '우리 : 상대') : null; },
    rednext: function (c) { var n = nextGame(c), dd = n && c.d.gameDate && n.date ? Math.round((Date.parse(n.date) - Date.parse(c.d.gameDate)) / 864e5) : null; return dd != null && dd >= 0 && dd <= 60 ? sd('다음 경기까지', dd + '일', (n.comp || '')) : null; },
    h2h: function (c) { var o = oppRow(c); return o && +o.played >= 1 ? sd('상대 순위', o.pos + '위', '승점 ' + o.points + ' · 최근 ' + String(o.form || '').slice(-3)) : null; },
    oppform: function (c) { var b = (((c.d.stats || {}).league) || []).filter(function (x) { return x && /득점|골|goal/i.test(x.title || ''); })[0], k = H.cleanName(c.oppName), r = b && (b.rows || []).filter(function (x) { return H.cleanName(x.team) === k; })[0]; if (r) return sd('상대 득점 1위', ln(r.name), r.value + '골'); var o = oppRow(c); return o && +o.played ? sd('경기당 실점', f1(o.ga / o.played), '상대 ' + o.played + '경기') : null; },
    topa: function (c) { var s = (c.d.squad || []).slice().sort(function (a, b) { return ((b.goals || 0) + (b.assists || 0)) - ((a.goals || 0) + (a.assists || 0)); })[0]; return s && (s.goals || 0) + (s.assists || 0) >= 1 ? sd('공격 포인트 1위', ln(s.name), (s.goals || 0) + '골 ' + (s.assists || 0) + '도움') : null; },
    form: function (c) { var me = myRow(c); return me && +me.played >= 1 ? sd('리그 순위', me.pos + '위', '승점 ' + me.points + ' · ' + me.played + '경기') : null; },
    homeaway: function (c) { var r = (c.d.records || {})[c.mh ? 'home' : 'away']; return r ? sd('오늘은 ' + (c.mh ? '홈' : '원정'), '득실 ' + r.gf + ':' + r.ga, +r.cleanSheets >= 1 ? '무실점 ' + r.cleanSheets + '번' : '') : null; },
    clean: function (c) { var T = (c.d.table || []).slice().sort(function (a, b) { return (a.ga || 0) - (b.ga || 0); }), at = -1; T.forEach(function (r, i) { if (r.mine && at < 0) at = i; }); return at < 0 || !(+T[at].played >= 1) ? null : sd('최소 실점', at + 1 + '위', T[at].ga + '실점'); },
    posflow: function (c) { var T = c.d.table || [], me = myRow(c); if (!me || !T[1]) return null; return T[0].mine ? sd('2위와', (T[0].points - T[1].points) + '점 차', '1위 지키는 중') : sd('1위와', (T[0].points - me.points) + '점 차', H.cleanName(T[0].team)); },
    best:function (c) {var R=c.d.recent || [],w=0,u=0;for (var i=0;i <R.length && R[i].res==='W';i++) w++;for (var j=0;j <R.length && R[j].res!=='L';j++) u++;return w >=2 ? sd('지금',w + '연승 중','무패 ' + u + '경기'):u >=2 ? sd('지금',u + '경기 무패',''):R[0] ? sd('지난 경기',R[0].res==='W' ? '승':R[0].res==='D' ? '무':'패',(R[0].gf!=null ? R[0].gf + ':' + R[0].ga + ' · ':'') + H.cleanName(R[0].opp || '')):null;},
    stock: function (c) { var A = ((c.d.market || {}).arrivals || []).filter(Boolean); return A.length ? sd('이번 시즌 영입', A.length + '명', (c.d.market || {}).paid ? '지출 ' + (c.d.market.paid) : '') : null; },
    fans: function (c) { var B = c.d.board; return B && B.overall ? sd('보드 평가', bgist(B.overall), '') : null; }
  };

  function pnScore(m) { return sfCount(m.hs) != null && sfCount(m.as) != null; }
  function ctxOf(d, m, mh, min) {
    var c = { d: d, m: m, mh: mh, min: min, oppName: H.cleanName(mh ? m.away : m.home), old: null, gone: {}, onPitch: {}, facts: S.facts };
    var sp = { hs: null, as: null }; try { if (pnScore(m)) sp = H.spoilSc(m, 1); } catch (e) { } c.scoreHeld = sp.wait || sp.ft; c.changed = sp.mn; c.sc = { us: mh ? sp.hs : sp.as, th: mh ? sp.as : sp.hs };
    var uc = /^#[0-9a-f]{6}$/i.test(d.color || '') ? d.color : '#7a1f3d';
    uc = (mh ? m.hcol : m.acol) || uc;
    var ocRaw = mh ? (m.acol || m.awayColor || m.aColor) : (m.hcol || m.homeColor || m.hColor);
    var oc = /^#[0-9a-f]{6}$/i.test(ocRaw || '') ? ocRaw : '#4a5568';
    S.col = uc; S.oppCol = oc;
    c.U = { n: H.cleanName(d.club || (mh ? m.home : m.away)), s: sh(mh ? m.home : m.away), col: uc };
    c.T = { n: c.oppName, s: sh(mh ? m.away : m.home), col: oc };
    var t = Date.now(); for (var i = 0; i < S.sbuf.length; i++) if (t - S.sbuf[i].t >= 15000) c.old = S.sbuf[i]; if (!c.old) c.old = null;
    var men = (mh ? m.hMen : m.aMen) || []; men.forEach(function (p) { if (p && p.name && !p.red) c.onPitch[H.cleanName(p.name)] = p.name; if (p && p.red) c.gone[p.name] = 1; });
    var ob = S.buf.filter(function (b) { return t - b.t >= 15000; }).pop(); if (ob) { c.old = c.old || { us: {}, th: {} }; c.old.c = ob.c; } else if (c.old) c.old.c = {};
    if (S.subOut) Object.keys(S.subOut).forEach(function (n) { c.gone[n] = 1; });
    c.flowAt = function (mn) { var best = null; Object.keys(S.flow).forEach(function (k) { if (+k <= mn && (!best || +k > best.k)) best = { k: +k, v: S.flow[k] }; }); return best && mn - best.k <= 3 ? best.v : null; };
    c.flowBins = function () { var o = c.old; if (!o) return null; var a = [], b = []; for (var j = 3; j >= 1; j--) { var p0 = c.flowAt(o.min - j * 5), p1 = c.flowAt(o.min - (j - 1) * 5) || (j === 1 ? o : null); if (!p0 || !p1) return null; a.push(Math.max(0, (p1.us.TotalShots || 0) - (p0.us.TotalShots || 0))); b.push(Math.max(0, (p1.th.TotalShots || 0) - (p0.th.TotalShots || 0))); } return [a, b]; };
    return c;
  }
  // my-card-v1 (desk10 ㉑ 내 중계 카드, jacob 'Addon 21–27' 12-09): up to 3 rules of the manager's own, made in 설정 › 중계 노트 › 내 카드.
  // A rule = from which minute + our score situation + one number to show; once a match each, ahead of the random pool. Reads the
  // same ≥15 s old numbers as every other card (no spoilers). Store 'yagobi.pnote.my' { L: [{ from, sit, show, on }] }.
  var MY_SIT = { any: ['언제든', '지금 볼 숫자'], lead1: ['한 골 차 리드', '한 골 차, 잠가야 할 시간'], lead: ['이기고 있을 때', '리드 지키는 중'], level: ['동점일 때', '동점, 한 골이 갈라요'], behind1: ['한 골 차로 질 때', '한 골이면 따라가요'], behind: ['지고 있을 때', '따라가야 할 시간'] };
  // my-flow-v1 (PC 181: highlight mode jumps minutes, so a flow point exactly 10′ back within 3′ is often missing and the rule never fired):
  // take the newest kept point 7–14′ back, else the oldest one at least 5′ back, and say how many minutes it really covers.
  function myBack(c) { var o = c.old; if (!o || o.min == null) return null; var K = Object.keys(S.flow).map(Number).filter(function (k) { return k <= o.min - 5; }); if (!K.length) return null;
    var w = K.filter(function (k) { return k >= o.min - 14 && k <= o.min - 7; }), k = w.length ? Math.max.apply(null, w) : Math.max.apply(null, K.filter(function (x) { return x >= o.min - 14; }).concat([-1])); if (k < 0) k = Math.max.apply(null, K);
    return { a: S.flow[k], o: o, n: Math.max(1, o.min - k) }; }
  var MY_SHOW = {
    oppShots10: ['최근 10분 상대 슈팅', function (c) { var b = myBack(c); if (!b) return null; var n = Math.max(0, (b.o.th.TotalShots || 0) - (b.a.th.TotalShots || 0)); return [n + '회', '최근 ' + b.n + '분 상대 슈팅 <em>' + n + '회</em>']; }],
    ourShots10: ['최근 10분 우리 슈팅', function (c) { var b = myBack(c); if (!b) return null; var n = Math.max(0, (b.o.us.TotalShots || 0) - (b.a.us.TotalShots || 0)); return [n + '회', '최근 ' + b.n + '분 우리 슈팅 <em>' + n + '회</em>']; }],
    corners10: ['최근 10분 코너킥', function (c) { var b = myBack(c); if (!b) return null; var x = Math.max(0, (b.o.us.Corners || 0) - (b.a.us.Corners || 0)), y = Math.max(0, (b.o.th.Corners || 0) - (b.a.th.Corners || 0)); return [x + ' : ' + y, '최근 ' + b.n + '분 코너킥 우리 <em>' + x + '</em> : 상대 <em>' + y + '</em>']; }],
    oppSot: ['상대 유효슈팅', function (c) { var v = stat(c, 'ShotsOnTarget', 0); return v == null ? null : [v + '회', '오늘 상대 유효슈팅 <em>' + v + '회</em>']; }],
    xg: ['기대 득점 (xG)', function (c) { var p = pair(c, 'ExpectedGoals'); return p ? [f2(p[0]) + ' : ' + f2(p[1]), '기대 득점 우리 <em>' + f2(p[0]) + '</em> : 상대 <em>' + f2(p[1]) + '</em>'] : null; }],
    yel: ['경고 받은 우리 선수', function (c) { var L = Object.keys(S.yel || {}).filter(function (n) { return !c.gone[n] && !(S.red || {})[n]; }).map(ln); return [L.length + '명', L.length ? '경고 안고 뛰는 중: <em>' + E(L.slice(0, 3).join(' · ')) + '</em>' + (L.length > 3 ? ' 외 ' + (L.length - 3) + '명' : '') : '경고 받은 우리 선수 <em>없음</em>']; }]
  };
  function mySit(k, us, th) { var g = us - th; return k === 'any' || (k === 'lead1' && g === 1) || (k === 'lead' && g > 0) || (k === 'level' && g === 0) || (k === 'behind1' && g === -1) || (k === 'behind' && g < 0); }
  function myRules() { var M = H.loadJson('yagobi.pnote.my', {}) || {}; return (Array.isArray(M.L) ? M.L : []).slice(0, 3); }
  function myCard(c) {
    var L = myRules(); for (var i = 0; i < L.length; i++) { var R = L[i]; if (!R || R.on === 0 || !MY_SIT[R.sit] || !MY_SHOW[R.show] || S.shown['my' + i] || c.min < (+R.from || 0) || !mySit(R.sit, c.sc.us, c.sc.th)) continue;
      var v = null; try { v = MY_SHOW[R.show][1](c); } catch (e) { v = null; } if (!v) { if (!S.shown['myw' + i]) { S.shown['myw' + i] = 1; plog('my-card ' + i + ' waits ' + c.min + '′: no number for ' + R.show + ' (old ' + (c.old && c.old.min) + ' · flow ' + Object.keys(S.flow || {}).join(',').slice(-60) + ')'); } continue; } S.shown['my' + i] = 1;
      var mk = { _id: 'my' + i, _cat: 'sit', _col: c.U.col, _opp: c.T.col, tag: '내 카드', t: E(MY_SIT[R.sit][0]) + ' · ' + (+R.from || 0) + '′부터', g: icon('📌') + '<b class="nx-big">' + E(v[0]) + '</b>', l1: E(MY_SIT[R.sit][1]), l2: v[1], s: [MY_SHOW[R.show][0], String(v[0]), c.min + '′ 기준'] };
      return mk; }
    return null;
  }
  function plog(t) { try { fetch('/api/log', { method: 'POST', cache: 'no-store', body: '[pnote] ' + t }); } catch (e) { } }
  function choose(c, now, ev, key) { var k = choose0(c, now, ev, key); if (k) plog('show ' + (k._id || '?') + ' ' + c.min + '′ ' + (BMODE ? 'board' : 'note') + (ev ? ' on ' + ev.k : '') + ' · ' + String(k.t || '').replace(/<[^>]*>/g, '').slice(0, 40)); return k; }
  // notes that live on our league's table, its scorers, our next league match or another cup
  var LG_NOTE = { race: 1, proj: 1, mini: 1, oppform: 1, form: 1, posflow: 1, teamrace: 1, lgrank: 1, goalobj: 1, next: 1, nextg: 1, cup: 1, xgtop: 1 };
  function choose0(c, now, ev, turnKey) {
    syncExtra();
    var off = cfg().off, fjOn = !!(H.fj && H.fj()), cup = Y.cupDay ? Y.cupDay(c.d, c.m) : null, lg = function (r) { return !!(cup && r && Y.lgTalk([r.tag, r.t, r.l1, r.l2].join(' '), cup.name)); },   // cup-talk-v1: a cup night has no league notes
      ok = function (k) { return !(cup && LG_NOTE[k.id]) && !off[k.cat] && !(BMODE && (BX[k.id] || k.cat === 'player')) && (!k.fj || fjOn) && !(fjOn && FJ_SKIP[k.id]); }, tryK = function (k, key) { if (!ok(k) || S.shown[key || k.id]) return null; var r = null; try { r = k.make(c); } catch (e) { r = null; } if (r && BMODE && !r.l1) r = null;   /* board-v1: picture-only cards (rank lists) have no line to show */
      if (!r || lg(r)) return null;
      r._id = k.id; r._cat = k.cat;
      if (ev && ev.goal) { r.goal = ev.goal; r.goalMin = ev.goalMin; }
      r.them = k.cat === 'opp' || !!(ev && ev.k === 'goal_them');
      r._col = r.them ? c.T.col : c.U.col;
      r._opp = c.T.col;
      S.shown[key || k.id] = 1;
      if (SIDE[k.id] && r.s === undefined) { try { r.s = SIDE[k.id](c, r); } catch (e) { r.s = null; } if (cup && r.s && (/^(h2h|clean|tally|topg|next)$/.test(k.id) || Y.lgTalk(r.s.join(' '), cup.name))) r.s = null; }
      return r;
    };
    var resume = pendingTurn;
    pendingTurn = null;
    var book = Y.mods.talk3;
    if (ev) {
      if (c.scoreHeld || !pnScore(c.m) || c.m.replay === true || c.m.replay === 'True') return null;
      if (ev.goal && (!ev.one || ev.hs !== (c.mh ? c.sc.us : c.sc.th) || ev.as !== (c.mh ? c.sc.th : c.sc.us))) return null;
      if (ev.k === 'yellow' || ev.k === 'sub_in' || ev.k === 'red_us') {
        var men = (c.mh ? c.m.hMen : c.m.aMen) || [];
        if (!men.some(function (p) {
          return p && p.name === ev.name && (ev.k === 'red_us' ? p.red === true || p.red === 1 :
            !p.gone && !p.red && !p._mtOff && p.off == null &&
            (ev.k === 'yellow' ? p.yellow === true || p.yellow === 1 : +p.on > 0 && +p.on <= c.min));
        })) return null;
      }
      if (book && book.card) try { var hit = book.card(c,ev,S,H,off,fjOn); if (hit && !lg(hit)) return hit; } catch (_) {}
    }
    if (ev) { c.ev = ev; for (var i = 0; i < CARDS.length; i++) { var k = CARDS[i]; if (k.sit && k.sit.indexOf(ev.k) >= 0) { var r = tryK(k, k.id + ':' + (ev.name || '') + ':' + c.min); if (r) return r; } } c.ev = null; return null; }
    // Only an owner that can hold this turn supplies a key. Preserve the exact
    // remaining order while the first rare factory is in flight. No speculative
    // make(), seen write or stale snapshot on completion. Fail open on timeout.
    if (resume && (turnKey !== resume.key || S.id !== resume.match || c.min !== resume.min ||
        c.sc.us !== resume.us || c.sc.th !== resume.th)) resume = null;
    function deal(list, random) {
      for (var i = 0; i < list.length; i++) {
        var item = list[i];
        if (turnKey != null && item.make.rare && ok(item) && !S.shown[item.id] &&
            !needRare() && Date.now() < rareUntil) {
          pendingTurn = { key: turnKey, match: S.id, min: c.min, us: c.sc.us, th: c.sc.th,
            random: random, list: list.slice(i) };
          return null;
        }
        var card = tryK(item);
        if (card) return card;
      }
      return null;
    }
    if (c.scoreHeld || c.m.replay === true || c.m.replay === 'True') return null;
    if (!pnScore(c.m)) return book && book.card ? book.card(c,null,S,H,off,fjOn) : null;
    if (resume && resume.random) return deal(resume.list, true);
    if (!resume) { var mine = myCard(c); if (mine) return mine; }   // my-card-v1
    if (!resume && book && book.card) try { var line = book.card(c,null,S,H,off,fjOn); if (line && !lg(line)) return line; } catch (_) {}
    var timed = resume ? resume.list : CARDS.filter(function (k) { return k.at && c.min >= k.at[0] && c.min <= k.at[1]; });
    var immediate = deal(timed, false);
    if (immediate || pendingTurn) return immediate;
    var pool = CARDS.filter(function (k) { return !k.sit && !k.at && !S.shown[k.id]; });
    for (var n = pool.length - 1; n > 0; n--) { var x = Math.floor(Math.random() * (n + 1)), tmp = pool[n]; pool[n] = pool[x]; pool[x] = tmp; }
    if (BMODE) { var seenL = []; try { seenL = H.loadJson('yagobi.pnote.seen', []) || []; } catch (e) { } pool = pool.filter(function (k) { return seenL.indexOf(k.id) < 0; }).concat(pool.filter(function (k) { return seenL.indexOf(k.id) >= 0; }).sort(function (x, y) { return seenL.indexOf(x.id) - seenL.indexOf(y.id); })); }
    // Keep the category rotation. The first numerical turn leads with the shot comparison.
    var first = pool.findIndex(function (k) { return k.cat === 'num'; });
    var core = pool.findIndex(function (k) { return k.id === 'basic'; });
    if (core > first && first >= 0) pool.splice(first, 0, pool.splice(core, 1)[0]);
    return deal(pool, true);
  }
  var KEYS = ['TotalShots', 'ShotsOnTarget', 'ExpectedGoals', 'TotalPossession', 'PassCompletionPercentage', 'PassCompleted', 'PassAttempts', 'ProgressivePasses', 'FinalThirdPasses', 'DistanceRan', 'AverageRatingFloat', 'ChancesCreated', 'Corners', 'CrossesCompleted', 'CrossAttempts', 'LongShots', 'ShotsBlockedDefending', 'ShotHitWoodwork', 'TackleCompleted', 'TackleAttempts', 'FoulsMade', 'YellowCards', 'Offsides'];
  function pickStats(o) { var r = {}; o = o || {}; KEYS.forEach(function (k) { if ((typeof o[k] === 'number' || typeof o[k] === 'string' && o[k].trim()) && Number.isFinite(+o[k]) && +o[k] >= 0) r[k] = +o[k]; }); if (r.FoulsMade == null && o.Fouls != null) r.FoulsMade = +o.Fouls; return r; }
  function isCount(v) { return Number.isSafeInteger(v) && v >= 0; }
  function passRate(s) {
    var p = s.PassCompletionPercentage, n = s.PassAttempts, a = s.PassCompleted;
    if (Number.isFinite(p) && p >= 0 && p <= 100) return p;
    return isCount(a) && isCount(n) && n && a <= n ? 100 * a / n : null;
  }
  function aerialRate(men) {
    var won = 0, total = 0;
    if (!Array.isArray(men)) return null;
    for (var p of men) {
      if (!p || !isCount(p.aerial) || !isCount(p.aerialOk) || p.aerialOk > p.aerial) return null;
      won += p.aerialOk;
      total += p.aerial;
    }
    return total ? 100 * won / total : null;
  }
  // Only live xG prevented for the same keeper, never season figures or team xG.
  function keeperStats(men) {
    for (var p of men) {
      if (!p || typeof p.name !== 'string' || !p.name.trim() || !isCount(p.saves)) continue;
      var mask = p.x && p.x.Position;
      if (p.keeper === false || (p.pos && p.pos !== 'GK') || (mask && !(mask & 1))) continue;
      var xgp = p.ExpectedGoalsPrevented;
      if (xgp == null) xgp = p.xgp;
      if (xgp == null && p.x) xgp = p.x.ExpectedGoalsPrevented;
      if (Number.isFinite(xgp) && (p.saves || xgp || mask || p.keeper || p.pos === 'GK'))
        return {name:p.name, saves:p.saves, xgp:xgp};
    }
  }

  // A board turn may come much later than the score. Date the event, never the turn.
  function goalMinute(m, home, score) {
    var inc = H.gwIncGoal && H.gwIncGoal(m, home, +score);
    return inc && (inc.min ? H.mcMinute({ time: inc.min }) : inc.mn);
  }
  function queueGoal(m, home, score, sp, now, min, ev) {
    var minute = goalMinute(m, home, score);
    if (minute == null) minute = sp.mn != null ? sp.mn : min;
    if (minute == null) return;
    S.goalMin = ev.goalMin = minute;
    ev.goal = { id: S.id, ours: ev.k === 'goal_us', n: +score, at: now };
    ev.at = now;
    ev.hs = sp.hs; ev.as = sp.as;
    S.q.unshift(ev);  // visible goals have already passed spoilSc; don't wait behind old subs
  }
  function staleGoal(ev, min) {
    return ev && ev.goalMin != null && min != null && (min < ev.goalMin || min - ev.goalMin > 3);
  }
  function trimEvents(min, now, m, mh) {
    if (!S.q.length) return;
    S.q = S.q.filter(function (e) {
      if (now - e.at >= 240000 || staleGoal(e, min)) return false;
      // A late incident may predate the observed score. It can shorten but never restart the window.
      if (e.goal && (m.hInc || m.aInc)) {
        var actual = goalMinute(m, e.goal.ours ? mh : !mh, e.goal.n);
        if (actual != null && actual < e.goalMin) e.goalMin = actual;
      }
      return !staleGoal(e, min);
    });
  }
  function readyEvents(now) {
    return S.q.filter(function (e) { return e.goal || now - e.at >= 15000; });
  }

  // board-v1: the match memory (15 s old numbers, subs · cards · goals as events) is kept by feed(), for the card window and for the info board alike
  function feed(d, m, mh, now, min) {
    var id = H.mcId(m);
    // talk3-board. Only the running clock asks for the book, even with chat and coach off.
    if (!Y.mods.talk3 && Y.loadMod && now >= (S.bookAt || 0) && min > 0 && m.time && (min > 1 || m.time !== '0:00' && m.time !== '00:00')) {
      S.bookAt = now + 15000;
      try { Y.loadMod('talk3'); } catch (_) {}
    }
    if (S.id!==id) {pendingTurn=null;S.boardN=0;S.pmWatch=null;S.pmAsk=0;var M0=(H.loadJson('yagobi.pnote.m',{}) || {})[id] || {};S.id=id;S.n=M0.n || 0;S.x=M0.x || 0;S.off=S.x >=2 ? 1:0;S.last=-99;S.shown={};S.buf=[];S.sbuf=[];S.flow={};S.q=[];S.facts=null;S.goalAt=0;S.goalMin=null;S.vis0=null;S.gl=null;S.seen=null;S.yel={};S.red={};S.subOut={};S.subMin={};}
    if (!S.facts) { try { S.facts = buildFacts(d, m, mh); S.factsFor = S.id; } catch (e) { S.facts = {}; } }
    // numbers from ≥15 s ago (FM's data runs ahead of its highlight)
    var men = (mh ? m.hMen : m.aMen) || [], snap = { t: now, r: {}, c: {}, g: {} };
    men.forEach(function (p) { if (p && p.name) { if (p.rating > 0) snap.r[p.name] = +p.rating; if (p.cond != null) snap.c[p.name] = Math.round(p.cond); snap.g[p.name] = p.goals | 0; } });
    if (S.pmWatch === S.id && !(S.shown.mlead && S.shown.potmc)) snap.pm = pmSnapshot(m, mh, men);
    sfFeed(m, men, min, now);
    S.buf.push(snap); while (S.buf.length && now - S.buf[0].t > 40000) S.buf.shift();
    var ss = { t: now, min: min, us: pickStats(mh ? m.hStats : m.aStats), th: pickStats(mh ? m.aStats : m.hStats) };
    if (min != null && min >= 1 && now - (S.tsAt || 0) > 30000) { S.tsAt = now; try { var TS = H.loadJson('yagobi.pnote.ts', {}) || {}; TS[S.id] = { min: Math.min(min, 90), s: ss.us }; var tk = Object.keys(TS); while (tk.length > 12) delete TS[tk.shift()]; H.saveJson('yagobi.pnote.ts', TS); } catch (e) { } }
    // Preserve missing values for this card; legacy pickStats coerces blank strings to zero.
    var raw = (mh ? m.hStats : m.aStats) || {}, opp = (mh ? m.aStats : m.hStats) || {};
    ss.pass = [passRate(raw), passRate(opp)];
    ss.duels = [aerialRate(men), aerialRate(mh ? m.aMen : m.hMen)];
    ss.keeper = keeperStats(men);
    ss.nowMissing = ['TotalShots','ShotsOnTarget','ExpectedGoals'].some(k => raw[k] == null || !String(raw[k]).trim());
    ss.oppMissing = opp.ExpectedGoals == null || !String(opp.ExpectedGoals).trim();
    S.sbuf.push(ss); while (S.sbuf.length && now - S.sbuf[0].t > 40000) S.sbuf.shift();
    var o15 = null; for (var i = 0; i < S.sbuf.length; i++) if (now - S.sbuf[i].t >= 15000) o15 = S.sbuf[i]; if (o15 && o15.min != null) S.flow[o15.min] = o15;
    // events: subs (a new name), cards (first seen ≥15 s later), goals (when the score FM shows changes)
    var names = {}; men.forEach(function (p) { if (p && p.name) names[p.name] = p; });
    if (!S.seen) { S.seen = {}; S.xiL = {}; Object.keys(names).forEach(function (n) { S.seen[n] = 1; xiMark(n); if (names[n].yellow) S.yel[n] = 1; if (names[n].red) S.red[n] = 1; }); }
    Object.keys(names).forEach(function (n) { var p = names[n];
      if (!S.seen[n]) { S.seen[n] = 1; if (+p.on > 0 && !isXi(n)) { S.q.push({ k: 'sub_in', name: n, at: now }); (S.subMin = S.subMin || {})[n] = +p.on; } }   // sub-real-v1 (PC c23: starters Bird/Stansfield got '슈퍼 서브'): only FM's own 'came on' minute makes a sub (a late-read or renamed starter is not one)
      if (p.yellow && !S.yel[n]) { S.yel[n] = 1; if (!p.red) S.q.push({ k: 'yellow', name: n, at: now }); }
      if (p.red && !S.red[n]) { S.red[n] = 1; S.q.push({ k: 'red_us', name: n, at: now }); } });
    if (!pnScore(m)) return; // Never compare a missing score to the last released one.
    try { var sp = H.spoilSc(m, 1), vis = sp.hs + '-' + sp.as, gl = {}; men.forEach(function (p) { if (p && p.name) gl[p.name] = p.goals | 0; });
      if (!sp.wait && !sp.ft && isCount(sp.hs) && isCount(sp.as)) {
        ss.mh = mh;
        ss.usGoals = mh ? sp.hs : sp.as;
        ss.theirGoals = mh ? sp.as : sp.hs;
      }
      if (S.vis0 != null && vis !== S.vis0) { S.goalAt = now; S.goalMin = min;  var us = mh ? sp.hs : sp.as, th = mh ? sp.as : sp.hs, was = S.vis0.split('-').map(Number), usWas = mh ? was[0] : was[1], thWas = mh ? was[1] : was[0];
        if (us > usWas) {
          var scorers = Object.keys(gl).filter(function (n) { return gl[n] > ((S.gl || {})[n] | 0); });
          var one = us === usWas + 1 && th === thWas;
          var who = one && scorers.length === 1 && gl[scorers[0]] <= us ? scorers[0] : '';
          queueGoal(m, mh, us, sp, now, min, { k: 'goal_us', one: one, name: who || '', today: who ? gl[who] : 0 });
          if (who) S.lastSc = { n: who, at: now };
        } else if (+th > +thWas) queueGoal(m, !mh, th, sp, now, min, { k: 'goal_them', one: th === thWas + 1 && us === usWas });
        else { // VAR: remove queued cards for the side whose goal was taken back
          S.q = S.q.filter(function (e) { return e.k !== (+us < +usWas ? 'goal_us' : 'goal_them'); });
          if (+us < +usWas) S.lastSc = null;
        }
        S.gl = gl;
      }
      if (S.vis0 == null) S.gl = gl; S.vis0 = vis; } catch (e) { }
  }
  // the info board over FM asks for one card per highlight. mode 'feed' only keeps the memory, 'sit' answers a goal · sub · card that is
  // 15 s old, 'any' gives the card of this minute window or else a random one that has something to say. Once a match each; cards seen in
  // the last matches come last. Not for the board: what it already has (flow, half), the numbers row, single-player cards, condition, ratings.
  var FJ_SKIP = { race: 1, tally: 1, proj: 1, mini: 1 };   // fj-note-v1: '야고비가 다' = the goal card already shows the race, the season tally and the live table line
  var BMODE = 0, BX = { flow: 1, half: 1, tired: 1, avgr: 1, mini: 1 };
  function board(d, mode, turnKey) {
    H = Y.pnoteH; if (!H) return null; var m = d && d.liveMatch && d.liveMatch.match; if (!m || !m.live || m.done) return null;
    var now = Date.now(), mh = H.mineHome(d, m), min = H.mcMinute(m); if (min == null) return null;
    S.bd = 1;
    var due = S.id !== H.mcId(m) || now - (S.feedAt || 0) > 900;
    try {
      // Never miss a short clip's only situation turn because the last feed was <900 ms ago.
      if (!due && mode === 'sit' && pnScore(m)) {
        var visible = H.spoilSc(m, 1);
        due = S.vis0 !== visible.hs + '-' + visible.as;
      }
      if (due) { feed(d, m, mh, now, min); S.feedAt = now; }
    } catch (e) { return null; }
    trimEvents(min, now, m, mh);  // even between feeds the FM clock may jump forward
    if (mode === 'subform' || mode === 'subform1') return S.id === H.mcId(m) ? sfTake(m, mh, min, now, mode === 'subform1') : null;
    if (mode === 'feed') return null;
    if (!S.facts) { try { S.facts = buildFacts(d, m, mh); S.factsFor = S.id; } catch (e) { S.facts = {}; } }
    var c = ctxOf(d, m, mh, min), k = null, kind = 'rand';
    BMODE = 1; try {
      if (mode === 'sit') { var ready = readyEvents(now); if (ready.length) { var ev = ready[0]; S.q.splice(S.q.indexOf(ev), 1); k = choose(c, now, ev); kind = 'sit'; } }
      else k = choose(c, now, null, turnKey);
    } catch (e) { k = null; } BMODE = 0;
    if (!k) return null;
    S.boardN = (S.boardN || 0) + 1;   // board() does not pass through put(); count its selections for the POTM limit.
    var l1 = k.l1 || '', l2 = k.l2 || ''; if (!l1) { l1 = esc(String(k.g || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 60); if (!l1) return null; }
    try { if (k._id) { var seen = H.loadJson('yagobi.pnote.seen', []) || []; seen = seen.filter(function (x) { return x !== k._id; }); seen.push(k._id); while (seen.length > 30) seen.shift(); H.saveJson('yagobi.pnote.seen', seen); } } catch (e) { }
    // Identity belongs to this selection. Neither the display minute nor the page index is unique.
    var pushEvent;
    if (k._id && S.id && k.goal && k.goal.id === S.id && k.goal.n > 0 && k.goal.at > 0)
      pushEvent = JSON.stringify([k._id, k.goal.ours, k.goal.n, k.goal.at, ev && ev.name || '']);
    else if (!k.goal && S.id && /^(fjstar1|fjstar2|fjclub|fjapps|mile|tally)$/.test(k._id))
      pushEvent = JSON.stringify([k._id, now, S.boardN]);
    return { id: k._id || '', pushEvent:pushEvent, pushMatch:pushEvent ? S.id : undefined, goal:k.goal, goalMin:k.goalMin, op4:k.op4, _cat:k._cat, them:k.them, kind: kind, tag: k.tag || '', t: k.t || '', l1: l1, l2: l2, g: k.l1 ? k.g || '' : '', pic: k.pic || null };   /* skin-fix-v1 (Fable review 12-09): the card's picture goes to the board's right slot */
  }
  Y.mods = Y.mods || {};
  Y.mods.pnote = { board, waiting, cancelWait, _S:S, _facts:buildFacts, _cards:CARDS,
    _ctx:ctxOf, _side:SIDE, _my:{sit:MY_SIT,show:MY_SHOW} };
})();
