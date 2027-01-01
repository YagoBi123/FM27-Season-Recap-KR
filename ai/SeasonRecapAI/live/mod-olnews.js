/* paper-news-v1 (jacob 01-02, card '세 가지 다'; seen in FM코리아 'FM Follow'): three things the papers did not carry.
   1 밖에서 온 소식 (y5 of the Daily): men who left us, ★ followed ones, old team-mates at the next opponent: what changed since the paper before.
   2 주인공 바꿔 읽기: the front-page report of the same match, written round one player.
   3 주간 신문: a week without a match of ours still gets one sheet, from the league table then and now.
   Nothing is read from FM for this: d.gone, d.table and the follow log are there already. Other clubs' scores and opponents are NOT known,
   so an article says only totals ('지난 신문 뒤 두 경기 세 골'). No invented quotes or acts.
   Store: careerKey 'olnews' {v,c club,s season,d day,b base since the last paper,bi its match,i issues (8),w base of this week,wk newest weekly}. */
(function () {
'use strict';
var Y = window.YG; if (!Y) return;
var esc = Y.esc, KEEP = 8, MAXG = 60;
var day = function (x) { return String(x || '').slice(0, 10); }, n0 = function (x) { return +x || 0; };
var gap = function (a, b) { return Math.round((Date.parse(day(b)) - Date.parse(day(a))) / 864e5); };
var mon = function (t) { var x = new Date(day(t) + 'T00:00:00Z'); return isNaN(x) ? '' : new Date(x - ((x.getUTCDay() + 6) % 7) * 864e5).toISOString().slice(0, 10); };
var han = function (n) { return ['영', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉'][n] || String(n); };
var f1 = function (x) { return (Math.round(x * 10) / 10).toFixed(1); }, f2 = function (x) { return (Math.round(x * 100) / 100).toFixed(2); };
function key(d) { return Y.careerKey(d, 'olnews'); }
var MEM = null, MK = '';
function load(d) { var k = key(d); if (MK !== k || !MEM) { MK = k; MEM = Y.loadJson(k, null); if (!MEM || MEM.v !== 1) MEM = null; } return MEM; }
function save(d, F) { MK = key(d); MEM = F; Y.saveJson(MK, F); }
function LG() { return window.YG_LG ? window.YG_LG() : null; }
function gid(g) { return g.id != null ? 'i' + g.id : 'n' + Y.cleanName(g.name); }
function last(d) { return (d.recent || []).filter(function (g) { return g && g.gf != null && g.date; })[0] || null; }
function goneNow(d) { // newest move first; a man who came back is no news from outside
  var us = {}; (d.squad || []).forEach(function (p) { if (p) { us['i' + p.id] = us['n' + Y.cleanName(p.name)] = 1; } });
  return (d.gone || []).filter(function (g) { return g && g.name && g.nowClub && /[A-Za-z가-힣À-ɏ]/.test(g.name) && (g.loan || !us['i' + g.id] && !us['n' + Y.cleanName(g.name)]); }).slice(0, MAXG);
}
function snapG(d) { var o = {}; goneNow(d).forEach(function (g) { o[gid(g)] = [n0(g.nowApps), n0(g.nowGoals), n0(g.nowAssists), g.nowClubId != null ? g.nowClubId : g.nowClub]; }); return o; }
function snapT(d) { var o = {}; (d.table || []).forEach(function (r) { if (r && r.team) o[r.team] = [+r.pos, n0(r.points), n0(r.played)]; }); return o; }

// what each of them did since the snapshot; `all` = the first paper, which has nothing to compare with (season totals only)
function diff(d, B, all) {
  var out = []; goneNow(d).forEach(function (g) {
    var b = B && B[gid(g)], a = n0(g.nowApps), go = n0(g.nowGoals), x = n0(g.nowAssists), c = g.nowClubId != null ? g.nowClubId : g.nowClub;
    var r = { k: gid(g), id: g.id, n: Y.cleanName(g.name), c: g.nowClub, ci: g.nowClubId, a: a, g: go, x: x, r: g.nowRating > 0 ? +(+g.nowRating).toFixed(2) : null, p: g.nowPos || '', ag: g.nowAge || null,
      ln: g.loan ? 1 : 0, fee: g.fee || null, v: /[1-9]/.test(g.nowVmax || '') ? g.nowVmax : /[1-9]/.test(g.nowVmin || '') ? g.nowVmin : null };
    if (b && a >= b[0]) { r.da = a - b[0]; r.dg = Math.max(0, go - b[1]); r.dx = Math.max(0, x - b[2]); }   // fewer games than before = his season began again
    if (b && b[3] !== c && !r.ln) r.mv = 1;
    if (all ? a > 0 : r.da > 0 || r.mv || r.da === 0 && r.ln) out.push(r);
  });
  var sc = function (r) { return (r.mv ? 9 : 0) + n0(r.dg) * 4 + n0(r.dx) * 2 + (r.da ? 1 : 0) + (r.da == null ? r.g * 0.5 + r.x * 0.3 + (r.a >= 5 && r.r ? (r.r - 6.5) * 3 : 0) : 0); };
  return out.sort(function (p, q) { return sc(q) - sc(p); }).slice(0, 7);
}
var FK = { match: '경기', mile: '기록', res: '결과', rank: '순위', streak: '흐름', move: '이적', inj: '부상', back: '복귀', val: '몸값', free: '계약', ext: '재계약', news: 'FM 뉴스' };
function plain(x) { return String(x || '').replace('리그 선두로 올라섰어요', '리그 선두').replace(/으로 떨어졌어요$/, '').replace('부상에서 돌아왔어요', '부상에서 복귀').replace(/ 중$/, ''); }
function followed(d, from, skip) { // the follow log already holds what changed; news from before this paper's span stays out
  var F = Y.loadJson(Y.careerKey(d, 'follow'), null), L = (F && F.log || []).filter(function (e) { return e && FK[e.k] && day(e.t) > day(from) && day(e.t) <= day(d.gameDate) && (e.big || !e.low); }), seen = {};
  return L.reverse().sort(function (a, b) { return n0(b.big) - n0(a.big); }).filter(function (e) { var k = e.w + e.key; if (seen[k] || skip[Y.cleanName(e.n)]) return false; seen[k] = 1; return true; }).slice(0, 5)
    .map(function (e) { var f = ((e.w === 'c' ? F.c : F.p) || {})[e.key] || {}; return { n: Y.cleanName(e.n), w: e.w, c: e.w === 'c' ? '' : f.c || '', k: FK[e.k], x: plain(e.x), up: e.k === 'val' || e.k === 'rank' ? (e.up ? 1 : -1) : e.k === 'inj' ? -1 : 0, id: f.id }; });
}
function weekly(d, W) { // the week that ended: only when we did not play in it and the league (or one of the men who left) did
  var span = gap(W.d, d.gameDate); if (!(span >= 5 && span <= 20)) return null;
  if ((d.recent || []).some(function (g) { return g && g.gf != null && day(g.date) >= day(W.d) && day(g.date) < day(d.gameDate); })) return null;
  var back = false, mv = 0, rows = (d.table || []).filter(function (r) { return r && r.team && W.t[r.team]; }).map(function (r) { var b = W.t[r.team], x = [r.team, b[0], +r.pos, b[1], n0(r.points), b[2], n0(r.played), r.mine ? 1 : 0]; if (x[6] < x[5]) back = true; if (x[6] > x[5]) mv++; return x; });
  var g = diff(d, W.g, false).filter(function (r) { return r.da > 0 || r.mv; }), first = !rows.some(function (x) { return x[5] > 0; });   // before the first round the places are only the alphabet
  if (back || first || !rows.some(function (x) { return x[7]; }) || mv < 2 && !g.some(function (r) { return r.dg || r.mv; })) return null;
  return { a: day(W.d), b: day(d.gameDate), q: mv < 2 ? 1 : 0, t: rows, g: g.slice(0, mv < 2 ? 6 : 3) };
}
function tick(d) {
  if (!d || d.archive || !d.club || !d.gameDate || d.phase === 'review' || d.seasonComplete || isNaN(Date.parse(d.gameDate))) return;
  var F = load(d), L = last(d), id = L ? day(L.date) + '|' + L.opp : '', now = day(d.gameDate);
  if (F && F.c === d.club && F.s === d.season && F.d === now && F.bi === id) return;
  if (!F || F.c !== d.club || F.s !== d.season || F.d > now) { // new, another club or season, or an older save was loaded
    F = { v: 1, c: d.club, s: d.season, d: now, b: snapG(d), bd: now, bi: id, i: [], w: { d: now, t: snapT(d), g: snapG(d) }, wk: null };
    if (id) { var g0 = diff(d, null, true); if (g0.length) F.i.push({ id: id, a: 1, g: g0, f: [] }); }
    save(d, F); return;
  }
  if (id && id !== F.bi) {
    var g = diff(d, F.b, false), sk = {}; g.forEach(function (r) { sk[r.n] = 1; });
    var fo = followed(d, F.bd, sk);
    F.i = F.i.filter(function (x) { return x.id !== id; }); if (g.some(function (r) { return r.da > 0 || r.mv; }) || fo.length) F.i.push({ id: id, g: g, f: fo });
    F.i = F.i.slice(-KEEP); F.b = snapG(d); F.bd = now; F.bi = id;
  }
  if (mon(now) !== mon(F.w.d)) { var W = weekly(d, F.w); if (W) F.wk = W; F.w = { d: now, t: snapT(d), g: snapG(d) }; }
  F.d = now; save(d, F);
}

// ── shared bits ──
function css() {
  if (document.getElementById('jn-css')) return; var s = document.createElement('style'); s.id = 'jn-css';
  s.textContent = [
    '.jg .jn-h{font-size:42px;line-height:1.24}.jg .jn-p p{font-size:17px;line-height:1.8;margin-bottom:13px}.jg .jn-p{margin-top:18px}.jn-top{margin-top:18px}.jn-top .jn-p{margin-top:0}',
    '.jn-n{display:grid;grid-template-columns:1fr 1fr;border:1px solid var(--ln,#d6d2c6)}.jn-n>div{padding:12px 15px;line-height:1.35;border-bottom:1px solid var(--ln,#d6d2c6);min-width:0}.jn-n>div:nth-child(odd){border-right:1px solid var(--ln,#d6d2c6)}.jn-n>div:nth-last-child(1),.jn-n>div:nth-last-child(2):nth-child(odd){border-bottom:0}.jn-n>div:last-child:nth-child(odd){grid-column:1/-1;border-right:0}.jn-n b{display:block;font-size:27px;font-weight:800;overflow-wrap:anywhere}.jg .jn-n small{font-size:14.5px;color:#555}',
    '.jn-b{display:grid;grid-template-columns:auto 1fr auto;gap:8px 12px;align-items:center;margin-top:14px;font-size:15px;line-height:1.3}.jn-b i{display:block;height:18px;background:currentColor;opacity:.3}.jn-b i.on{background:var(--p-ac,#a3231d);opacity:1}.jn-b b{text-align:right;font-weight:800}.jg .jn-b small{grid-column:1/-1;font-size:14px;color:#666}',
    '.jn-l li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 14px;align-items:center;padding:10px 0;border-bottom:1px solid var(--ln,#e2ded2);line-height:1.4;font-size:16px}.jn-l.fc li{grid-template-columns:42px minmax(0,1fr) auto}.jn-l .jg-face{width:42px;height:42px;border-radius:50%;background:#ece7da}.jn-l b{font-weight:800;font-size:17px}.jg .jn-l small{display:block;font-size:14.5px;color:#666}.jg .jn-l em{font-style:normal;font-weight:800;text-align:right;max-width:210px;color:#1b1b1b}.jg.jg .jn-up.jn-up{color:var(--p-w,#1c7040)}.jg.jg .jn-dn.jn-dn{color:var(--p-l,#b3261e)}',
    '.jg .jn-g{background:#17382a;color:#fff;padding:17px 24px;margin-top:24px;display:grid;grid-template-columns:auto minmax(0,1fr);gap:8px 24px;align-items:center;line-height:1.5}.jg.jg.jg .jn-g small{display:block;color:#ffd54a;font-size:15px;font-weight:800}html .jg.jg.jg.jg .jn-g b{color:#fff!important;font-size:21px;font-weight:800}.jg.jg.jg .jn-g p{color:#fff;font-size:16.5px;line-height:1.6}',
    '.jn-t{display:flex;flex-wrap:wrap;gap:6px;margin-top:16px}.jn-t button{border:1.5px solid currentColor;background:transparent;color:inherit;border-radius:4px;padding:7px 14px;font:700 15.5px/1.3 inherit;font-family:inherit;cursor:pointer}.jg .jn-t button.on{background:#1b1b1b;border-color:#1b1b1b;color:#fff}html .jg.jg-daily .jn-t button.on{background:var(--p-hb,#1b1b1b);border-color:var(--p-hb,#1b1b1b);color:var(--p-hi,#fff)}.jn-t button:focus-visible,.jn-o button:focus-visible{outline:3px solid #2b7bd0;outline-offset:2px}',
    '.jn-o button{display:grid;grid-template-columns:130px minmax(0,1fr) auto;gap:14px;align-items:baseline;width:100%;padding:12px 0;border:0;border-bottom:1px solid var(--ln,#e2ded2);background:none;color:inherit;text-align:left;font:inherit;font-size:16px;line-height:1.4;cursor:pointer}.jn-o button:hover{background:rgba(127,127,127,.12)}.jn-o b{font-weight:800}.jn-o q{quotes:none;font-size:18.5px;font-weight:800}.jn-o em{font-style:normal;font-weight:800}',
    '.jn-e{position:relative;margin:18px 12px 6px}.jn-e>u{position:absolute;left:0;right:0;height:2px;background:currentColor}.jn-e>i{position:absolute;width:14px;height:14px;margin:-6px 0 0 -7px;border-radius:50%;background:#77746b}.jn-e>i.us{background:var(--p-w,#1c7040)}.jn-e>span{position:absolute;transform:translateX(-50%);white-space:nowrap;font-size:14.5px;line-height:20px;font-weight:700;color:inherit}.jn-e>span.a{transform:none}.jn-e>span.z{transform:translateX(-100%)}.jg .jn-e>span.me{color:var(--p-ac,#a3231d)}',
    '.jn-s{display:grid;grid-template-columns:96px minmax(0,1fr);align-items:stretch}.jn-s>.jg-face{width:96px;height:100%;min-height:112px;background:#ece7da}.jn-s .jn-n{border-left:0}',
    '.jn-w svg{display:block;width:100%;height:auto;max-width:520px}.jn-w text{font-family:inherit;fill:currentColor}',
    '@container jg (max-width:800px){.jn-week .jg-cols{grid-template-columns:minmax(0,1fr)}}',
    '@container jg (max-width:640px){.jg .jn-h{font-size:31px}.jg .jn-g{grid-template-columns:minmax(0,1fr)}.jn-o button{grid-template-columns:minmax(0,1fr) auto}.jn-o q{grid-column:1/-1;grid-row:2}}'
  ].join('\n'); document.head.appendChild(s);
}
function seeded(s) { var k = Y.seedOf(s), n = 0; return function (L) { return L[(k + 7 * n++) % L.length]; }; }
function tiles(L) { L = L.filter(Boolean).slice(0, 4); return L.length ? '<div class="jn-n">' + L.map(function (t) { return '<div><b>' + esc(String(t[0])) + '</b><small>' + esc(t[1]) + '</small></div>'; }).join('') + '</div>' : ''; }
function paras(L) { return '<div class="jn-p">' + L.filter(Boolean).map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>'; }
function face(r) { return '<span class="jg-face">' + (Y.faceHtml ? Y.faceHtml(r.id, r.n, 'face') : '') + '</span>'; }
function ga(g, x) { return [g ? g + '골' : '', x ? x + '도움' : ''].filter(Boolean).join(' '); }
function did(r) { return r.mv ? '새 팀으로 이적' : r.da == null ? r.a + '경기 ' + (ga(r.g, r.x) || (r.r ? '평점 ' + f2(r.r) : '출전')) : !r.da ? '출전 없음' : r.da + '경기 ' + (ga(r.dg, r.dx) || '출전'); }

// ── 1 밖에서 온 소식 ──
function issueOf(d, id) { var F = load(d); return F && F.c === d.club && F.s === d.season && F.i.filter(function (x) { return x.id === id; })[0] || null; }
function idOf(f) { return day(f.date) + '|' + f.opp; }
function has(f) { return !f.fz && !!issueOf(f.d, idOf(f)); }
function lead(I, F, id) { // the same man does not lead three papers in a row, unless he scored twice or moved
  var at = F.i.indexOf(I), was = F.i.slice(Math.max(0, at - 2), at).map(function (x) { var q = x.g[0]; return q && q.k; }), L = I.g.filter(function (r) { return r.mv || r.da > 0 || r.da == null; });
  return L.filter(function (r) { return r.mv || r.dg >= 2 || was.indexOf(r.k) < 0; })[0] || L[0] || null;
}
function outside(f, H) {
  css(); var d = f.d, F = load(d), I = issueOf(d, idOf(f)); if (!I) return '';
  var r = lead(I, F), say = seeded(I.id + 'out'), jo = H.jo, h = '', lg = LG(), G = [];
  try { G = lg ? lg.gnList(d) : []; } catch (e) { }
  var of = function (q) { return G.filter(function (x) { return x.k === q.k || Y.cleanName(x.e.n) === q.n; })[0] || null; };
  if (r) {
    var nm = H.sur(r.n), X = of(r), us = X && X.us, cl = H.shortClub(f.club), who = r.ln ? '임대 간 ' + nm : '떠난 ' + nm, t, dek = [], P = [];
    if (r.mv) t = nm + ', 이번엔 ' + r.c + H.ro(r.c);
    else if (r.da == null) t = r.g ? who + ', 새 팀에서 ' + r.g + '골' : who + ', ' + (r.r ? '평점 ' + f2(r.r) : r.a + '경기 출전');
    else if (r.dg) t = who + ', ' + (r.da === 1 ? '한 경기에서 ' : han(r.da) + ' 경기에서 ') + (r.dg === 1 ? '한 골' : han(r.dg) + ' 골');
    else if (r.dx) t = who + ', ' + (r.dx === 1 ? '도움 하나를 보탰다' : '도움 ' + r.dx + '개를 쌓았다');
    else t = who + ', ' + r.c + '에서 ' + r.a + '경기째';
    dek.push(r.c + (r.ln ? '에서 임대 중' : ' 소속') + ', 이번 시즌 ' + r.a + '경기' + (ga(r.g, r.x) ? ' ' + ga(r.g, r.x) : ''));
    var base = '이번 시즌 기록은 ' + r.a + '경기 ' + (ga(r.g, r.x) || '무득점') + (r.r ? ', 평점 ' + f2(r.r) : '') + '이다.';
    if (r.mv) P.push(nm + jo(nm, '이', '가') + ' ' + r.c + H.ro(r.c) + ' 팀을 옮겼다. ' + cl + jo(cl, '을', '를') + ' 떠난 뒤 또 한 번의 이적이다.', base);
    else if (r.da == null) P.push(cl + jo(cl, '을', '를') + ' 떠난 ' + nm + H.jo(nm, '은', '는') + ' 지금 ' + r.c + '에서 뛰고 있다. ' + base);
    else {
      var done = ga(r.dg, r.dx).replace(' ', '과 ');
      P.push(r.dg || r.dx ? say([nm + jo(nm, '이', '가') + ' 지난 신문이 나온 뒤 ' + r.da + '경기에서 ' + done + jo(done, '을', '를') + ' 기록했다. ', '지난 신문 뒤로 ' + nm + '의 기록에 ' + done + jo(done, '이', '가') + ' 더해졌다. 그사이 나선 경기는 ' + r.da + '경기다. '])
        : nm + jo(nm, '은', '는') + ' 지난 신문이 나온 뒤 ' + r.da + '경기에 나섰다. 골과 도움은 없었다. ', base);
    }
    var bars = '';
    if (us && us.apps >= 10) {
      P.push(say(['우리 팀에서는 ' + us.apps + '경기 ' + (ga(us.goals, us.assists) || '무득점') + '이었다.', cl + ' 유니폼을 입고 남긴 기록은 ' + us.apps + '경기 ' + (ga(us.goals, us.assists) || '무득점') + '이다.']));
      if (r.a >= 5 && n0(us.goals) + r.g >= 4) { var a = n0(us.goals) / us.apps, b = r.g / r.a, mx = Math.max(a, b) || 1; bars = '<div class="jn-b"><span>우리 팀에서</span><i style="width:' + Math.round(a / mx * 100) + '%"></i><b>' + f2(a) + '</b><span>지금 팀에서</span><i class="on" style="width:' + Math.round(b / mx * 100) + '%"></i><b>' + f2(b) + '</b><small>경기당 골</small></div>'; }
    }
    var fee = !r.ln && r.fee && /[1-9]/.test(r.fee) ? r.fee : '', m0 = fee && lg && lg.gnMoney(fee), m1 = r.v && lg && lg.gnMoney(r.v);
    if (fee && r.v) P.push('우리는 ' + fee + '에 팔았고, 지금 FM이 보여 주는 가치는 최대 ' + r.v + jo(r.v, '이', '') + '다.' + (m0 && m1 ? m1 > m0 * 1.25 ? ' 판 값보다 비싼 선수가 됐다.' : m1 < m0 * 0.75 ? ' 판 값이 지금 가치보다 높다.' : '' : ''));
    h += '<p class="jg-kick">' + (r.ln ? '임대 간 선수' : '우리를 떠난 선수') + '</p><h2 class="jg-h1 jn-h">' + esc(t) + '</h2><p class="jg-dek">' + esc(dek.join('')) + '</p><div class="jg-cols w jn-top">' + paras(P) + '<div>' + tiles([[r.g + '골', '이번 시즌 ' + r.a + '경기'], r.r ? [f2(r.r), '평점'] : null, fee ? [fee, '판 값'] : r.x ? [r.x, '도움'] : null, fee && r.v ? [r.v, '지금 가치(최대)'] : null]) + bars + '</div></div>';
  } else h += '<p class="jg-kick">밖에서 온 소식</p><h2 class="jg-h1 jn-h">' + esc(I.f[0] ? I.f[0].n + ', ' + I.f[0].x : '다른 팀 소식') + '</h2>';
  var R = I.g.filter(function (q) { return q !== r; }).slice(0, 6), A = R.length ? H.sec('떠난 선수들', I.a ? '이번 시즌' : '지난 신문 뒤로') + '<ul class="jn-l fc">' + R.map(function (q) { return '<li>' + face(q) + '<span><b>' + H.ko(q.n) + '</b><small>' + esc(q.c + (q.ln ? ' · 임대' : '')) + '</small></span><em class="' + (q.dg || q.dx ? 'jn-up' : q.da === 0 ? 'jn-dn' : '') + '">' + esc(did(q)) + '</em></li>'; }).join('') + '</ul>' : '';
  var B = I.f.length ? H.sec('★ 팔로우한 소식') + '<ul class="jn-l">' + I.f.map(function (q) { return '<li><span><b>' + esc(q.w === 'c' ? q.n : H.sur(q.n)) + '</b><small>' + esc([q.c, q.k].filter(Boolean).join(' · ')) + '</small></span><em class="' + (q.up > 0 ? 'jn-up' : q.up < 0 ? 'jn-dn' : '') + '">' + esc(q.x) + '</em></li>'; }).join('') + '</ul>' : '';
  if (A || B) h += A && B ? '<div class="jg-cols"><div>' + A + '</div><div>' + B + '</div></div>' : A + B;
  var nx = f.latest && f.next && !f.next.past ? f.next : null, same = function (q) { return q.nowClubId != null && nx.clubId != null ? String(q.nowClubId) === String(nx.clubId) : Y.cleanName(q.nowClub) === Y.cleanName(nx.opp); }, old = nx ? goneNow(d).filter(same) : [];
  if (old.length) { old.sort(function (a, b) { return n0(b.nowApps) - n0(a.nowApps); }); var o = old[0], on = H.sur(Y.cleanName(o.name)), vs = of({ k: gid(o), n: Y.cleanName(o.name) }), met = vs && vs.vs && vs.vs.length, z = ga(n0(o.nowGoals), n0(o.nowAssists));
    h += '<div class="jn-g"><div><small>다음 상대에 옛 동료</small><b>' + esc(nx.opp + '전, ' + on) + (old.length > 1 ? ' 외 ' + (old.length - 1) + '명' : '') + '</b></div><p>' + esc(H.ymd(nx.date) + ' ' + (nx.home ? '홈' : '원정') + '경기 상대는 ' + nx.opp + '. ' + on + H.jo(on, '은', '는') + ' 이번 시즌 그곳에서 ' + n0(o.nowApps) + '경기' + (z ? ' ' + z : '') + (met ? '. 떠난 뒤 우리와 이미 ' + met + '번 만났다.' : '. 기록에 남은 맞대결은 아직 없다.')) + '</p></div>'; }
  return h;
}

// ── 2 주인공 바꿔 읽기 ──
function T(e) { var m = parseInt(e.m, 10); return e.x ? (m <= 45 ? '전반' : '후반') + ' 추가시간' : m + '분'; }
function cast(f, H) { // up to three men with a story of their own in this match, best first
  if (f._cast) return f._cast;
  var R = (H.ctx(f).r || {}), ev = R.ev || [], ok = H.goals(f).ok, out = [], put = function (x, o) { if (x && x.n && !out.some(function (q) { return q.n === H.sur(x.n); })) { o.n = H.sur(x.n); o.row = x; out.push(o); } };
  var rows = f.rowsPos && f.rowsPos.length ? f.rowsPos : f.rows || [], row = function (n) { return rows.filter(function (x) { return H.sur(x.n) === n; })[0] || null; }, dup = {};
  rows.forEach(function (x) { var n = H.sur(x.n); dup[n] = (dup[n] || 0) + 1; }); rows = rows.filter(function (x) { return dup[H.sur(x.n)] === 1; });   // two men of one surname: no telling whose goal it was
  var mine = ev.filter(function (e) { return e.us; }), win = ok && f.res === 'W' ? mine[f.ga] : ok && f.res === 'D' && f.ga && ev.length && ev[ev.length - 1].us ? ev[ev.length - 1] : null;
  if (win && !win.og) put(row(win.n), { a: f.res === 'W' ? 'win' : 'eq', e: win });
  rows.slice().sort(function (a, b) { return n0(b.g) - n0(a.g) || b.r - a.r; }).forEach(function (x) { if (x.g) put(x, { a: 'goal', e: mine.filter(function (e) { return e.n === H.sur(x.n) && !e.og; })[0] || null }); });
  var gk = rows.filter(function (x) { return x.on == null && /^G|골키퍼/i.test(x.pos || ''); })[0], m = gk && H.man(f, gk.n), sv = m && m.saves != null && m.saves !== '' ? +m.saves : null;
  if (gk && (sv >= 3 || f.clean)) out.splice(Math.min(1, out.length), 0, { n: H.sur(gk.n), row: gk, a: 'gk', sv: sv });
  rows.forEach(function (x) { if (x.a) put(x, { a: x.on != null ? 'sub' : 'ast', e: mine.filter(function (e) { return e.as === H.sur(x.n); })[0] || null }); });
  if (f.star && f.star.r >= 7.5) put(row(H.sur(f.star.n)), { a: 'star' });
  return (f._cast = out.slice(0, 3));
}
function headOf(f, q, H) {
  var x = q.row, e = q.e, mn = e && e.m != null ? T(e) : '', in_ = x.on != null && e && e.m >= x.on ? e.m - x.on : null;
  if (x.g >= 3) return q.n + ', 혼자 ' + han(x.g) + ' 골을 넣었다';
  if (x.g === 2) return q.n + ', ' + (f.gf === 2 ? '우리 골은 모두 그의 몫이었다' : '두 골로 ' + f.opp + ' 골문을 열었다');
  if (q.a === 'win') return in_ != null && in_ <= 30 ? q.n + ', 들어간 지 ' + Math.max(1, in_) + '분 만에 결승골' : q.n + ', ' + mn + ' 결승골로 끝냈다';
  if (q.a === 'eq') return q.n + ', ' + mn + ' 동점골로 승점을 지켰다';
  if (q.a === 'goal') return q.n + ', ' + (mn ? mn + '에 ' : '') + (f.res === 'L' ? '넣은 골은 승점이 되지 못했다' : e && (H.ctx(f).r.ev || [])[0] === e && H.goals(f).ok ? '먼저 골문을 열었다' : '골을 보탰다');
  if (q.a === 'gk') { var so = f.st && f.st.osot; return q.sv >= 3 && so != null && so === q.sv + f.ga ? q.n + ', ' + so + '번 중 ' + q.sv + '번을 막았다' : f.clean ? q.n + ', 골문을 끝까지 잠갔다' : q.n + ', 선방 ' + q.sv + '개로 버텼다'; }
  if (q.a === 'sub' || q.a === 'ast') return in_ != null && in_ <= 30 ? q.n + ', 들어간 지 ' + Math.max(1, in_) + '분 만에 도움' : q.n + ', ' + (x.a > 1 ? '도움 ' + x.a + '개를 올렸다' : e ? e.n + '의 골을 도왔다' : '골을 도왔다');
  return q.n + ', 평점 ' + f1(x.r) + H.ro(f1(x.r)) + ' 팀에서 가장 높았다';
}
function bar(f, H, cur) { var C = cast(f, H); if (!C.length) return ''; css(); return '<div class="jn-t" role="group" aria-label="누구의 기사로 읽을까요"><button type="button" data-olhero=""' + (cur ? '' : ' class="on"') + ' aria-pressed="' + !cur + '">팀 기사</button>' + C.map(function (q) { return '<button type="button" data-olhero="' + esc(q.n) + '"' + (cur === q.n ? ' class="on"' : '') + ' aria-pressed="' + (cur === q.n) + '">' + esc(q.n) + '</button>'; }).join('') + '</div>'; }
function line(f, H, me) { // the goals on the ninety minutes; labels step up when they would touch
  var ev = (H.ctx(f).r || {}).ev || []; if (!H.goals(f).ok || !ev.length) return '';
  var end = Math.max(90, Math.max.apply(null, ev.map(function (e) { return e.m; }))), lv = { 1: [], 0: [] };
  var P = ev.map(function (e) { var x = e.m / end * 100, s = e.us ? 1 : 0, l = 0; while (lv[s][l] != null && x - lv[s][l] < 21) l++; lv[s][l] = x; return { e: e, x: x, s: s, l: l }; });
  var up = Math.max(1, lv[1].length) * 21 + 6, dn = Math.max(1, lv[0].length) * 21 + 10;
  return '<div class="jn-e" style="height:' + (up + dn) + 'px"><u style="top:' + up + 'px"></u>' + P.map(function (p) { var c = (p.s && p.e.n === me ? 'me ' : '') + (p.x < 9 ? 'a' : p.x > 91 ? 'z' : ''); return '<i class="' + (p.s ? 'us' : '') + '" style="left:' + p.x.toFixed(1) + '%;top:' + up + 'px"></i><span class="' + c + '" style="left:' + p.x.toFixed(1) + '%;top:' + (p.s ? up - 29 - p.l * 21 : up + 9 + p.l * 21) + 'px">' + esc(T(p.e) + ' ' + (p.e.og ? '자책골' : p.e.n)) + '</span>'; }).join('') + '</div>';
}
function hero(f, name, H) {
  var C = cast(f, H), q = C.filter(function (x) { return x.n === name; })[0]; if (!q) return null; css();
  var x = q.row, jo = H.jo, m = H.man(f, x.n) || {}, st = f.st || {}, R = H.ctx(f).r || {}, ev = R.ev || [], P = [], n = q.n, gk = q.a === 'gk', cl = H.shortClub(f.club), say = seeded(f.date + f.opp + n);
  var all = H.goals(f).ok, mine = ev.filter(function (e) { return e.us && !e.og && e.n === n; }), helped = ev.filter(function (e) { return e.us && e.as === n; });
  var vs = f.opp + H.wa(f.opp) + '의 ' + (f.home ? '홈' : '원정') + '경기', sc = f.gf + '-' + f.ga, res = { W: '이겼다', L: '졌다', D: '비겼다' }[f.res];
  P.push(say([cl + jo(cl, '은', '는') + ' ' + vs + '에서 ' + sc + H.ro(f.ga) + ' ' + res + '. ', vs + '는 ' + sc + H.ro(f.ga) + ' 끝났다. ']) + (x.on != null ? n + jo(n, '은', '는') + ' ' + x.on + '분에 교체로 들어갔다.' : x.m != null && x.m < 85 ? n + jo(n, '은', '는') + ' 선발로 나서 ' + x.m + '분을 뛰었다.' : n + jo(n, '은', '는') + ' 선발로 나서 끝까지 뛰었다.'));
  if (gk) {
    if (q.sv != null && st.osot != null && st.osot === q.sv + f.ga) P.push('상대의 유효 슈팅은 ' + st.osot + '개였다. ' + n + jo(n, '은', '는') + ' 그중 ' + q.sv + '개를 막았다.'); else if (q.sv) P.push(n + jo(n, '이', '가') + ' 기록한 선방은 ' + q.sv + '개다.');
    if (f.clean) P.push(say(['무실점으로 경기를 마쳤다.', '골문은 끝까지 열리지 않았다.']) + (st.osh ? ' 상대는 슈팅 ' + st.osh + '개를 시도했다.' : ''));
    else if (all) { var L = ev.filter(function (e) { return !e.us; }), z = L[L.length - 1]; if (z) P.push('마지막 실점은 ' + T(z) + '이었다.' + (90 - z.m >= 15 ? ' 그 뒤로는 골을 내주지 않았다.' : '')); }
  } else {
    if (mine.length && all) { var g = mine[0], before = ev.slice(0, ev.indexOf(g)), u = before.filter(function (e) { return e.us; }).length, v = before.length - u; P.push((mine.length > 1 ? '첫 골은 ' + T(g) + '에 나왔다. ' : '골은 ' + T(g) + '에 나왔다. ') + (u === v ? (u ? u + '-' + v + '로 맞선 상황이었고, 이 골로 다시 앞섰다.' : '두 팀 통틀어 첫 골이었다.') : u < v ? (v - u === 1 ? '한 골 뒤진 상황에서 균형을 맞췄다.' : '점수를 ' + (u + 1) + '-' + v + '로 좁혔다.') : '점수는 ' + (u + 1) + '-' + v + '로 벌어졌다.') + (g.as ? ' 도움은 ' + g.as + '의 몫이었다.' : '')); if (mine.length > 1) P.push('이어 ' + mine.slice(1).map(T).join(', ') + '에도 골을 넣었다.'); }
    else if (x.g) P.push(n + jo(n, '은', '는') + ' 이 경기에서 ' + x.g + '골을 넣었다.');
    if (helped.length) P.push(helped.map(function (e) { return T(e) + ' ' + e.n; }).join(', ') + '의 골을 도왔다.'); else if (x.a) P.push('도움도 ' + x.a + '개 기록했다.');
  }
  var w = [], pas = m.passes >= 10 && m.passesOk != null ? Math.round(m.passesOk * 100 / m.passes) : null; if (!gk && m.shots) w.push('슈팅 ' + m.shots + '개'); if (pas != null) w.push('패스 성공률 ' + pas + '%'); if (m.tackles) w.push('태클 ' + m.tackles + '개'); if (m.distance) w.push('이동 거리 ' + f1(+m.distance) + 'km');
  if (w.length >= 2) P.push('그 밖의 기록은 ' + w.join(', ') + jo(w[w.length - 1].replace(/%$/, '퍼센트').replace(/km$/, '킬로미터'), '이', '') + '다.');
  var rk = (f.rows || []).slice().sort(function (a, b) { return b.r - a.r; }).map(function (y) { return H.sur(y.n); }).indexOf(n), s = f.latest ? (f.d.squad || []).filter(function (p) { return p && p.name && H.sur(p.name) === n; }) : []; s = s.length === 1 ? s[0] : null;
  if (x.r) P.push('평점은 ' + f1(x.r) + (rk === 0 ? H.ro(f1(x.r)) + ' 팀 안에서 가장 높았다.' : rk > 0 && rk < 4 ? H.ro(f1(x.r)) + ' 팀 안에서 ' + han(rk + 1) + ' 번째였다.' : '점이다.') + (s && s.rating > 0 && s.apps >= 5 ? ' 이번 시즌 평균은 ' + f2(+s.rating) + '이다.' : ''));
  if (s && s.goals > 0 && x.g) P.push('시즌 득점은 ' + s.goals + '골이 됐다.');
  var L2 = [x.r ? [f1(x.r), '평점'] : null, gk && q.sv != null ? [q.sv + '개', '선방'] : x.g ? [x.g + '골', '득점'] : x.a ? [x.a + '개', '도움'] : null, gk ? [f.ga ? f.ga + '골' : '무실점', '실점'] : m.shots ? [m.shots + '개', '슈팅'] : null, gk && st.osot != null ? [st.osot + '개', '상대 유효 슈팅'] : x.g && x.a ? [x.a + '개', '도움'] : pas != null ? [pas + '%', '패스 성공률'] : x.m ? [x.m + '분', '출전'] : null];
  var rest = C.filter(function (y) { return y !== q; });
  return { head: headOf(f, q, H), gk: gk, side: tiles(L2), body: line(f, H, n) + paras(P), more: rest.length ? H.sec('같은 경기, 다른 주인공') + '<div class="jn-o">' + rest.map(function (y) { return '<button type="button" data-olhero="' + esc(y.n) + '"><b>' + esc(y.n) + '</b><q>' + esc(headOf(f, y, H).replace(y.n + ', ', '')) + '</q><em>' + (y.row.r ? '평점 ' + f1(y.row.r) : '') + '</em></button>'; }).join('') + '</div>' : '' };
}

// ── 3 주간 신문 ──
function weekOf(d) { var F = load(d); return F && F.c === d.club && F.s === d.season && F.wk || null; }
function fresh(d) { var W = weekOf(d), L = last(d); return !!W && (!L || W.b > day(L.date)); }
function week(d, H) {
  var W = weekOf(d); if (!W) return ''; css(); var R = W.t.slice().sort(function (a, b) { return a[2] - b[2]; }), me = R.filter(function (x) { return x[7]; })[0], cl = H.shortClub(d.club), top = R[0], jo = H.jo, t, dek, dn = me[2] - me[1];
  var passed = R.filter(function (x) { return !x[7] && (dn > 0 ? x[1] > me[1] && x[2] < me[2] : x[1] < me[1] && x[2] > me[2]); }), pn = passed[0] && passed[0][0];
  if (W.q) { var w0 = W.g[0]; t = '떠난 ' + H.sur(w0.n) + (w0.dg ? ', 한 주에 ' + (w0.dg === 1 ? '한 골' : han(w0.dg) + ' 골') : ', ' + w0.c + H.ro(w0.c)); dek = '우리 리그가 쉬어 간 한 주였다.'; }
  else if (dn > 0) { t = '쉬는 동안 ' + me[1] + '위에서 ' + me[2] + '위로'; dek = pn ? pn + (passed.length > 1 ? ' 등 ' + passed.length + '팀이' : jo(pn, '이', '가')) + ' ' + cl + jo(cl, '을', '를') + ' 넘어섰다.' : ''; }
  else if (dn < 0) { t = '뛰지 않고 ' + me[1] + '위에서 ' + me[2] + '위로'; dek = pn ? pn + (passed.length > 1 ? ' 등 ' + passed.length + '팀이' : jo(pn, '이', '가')) + ' 아래로 내려갔다.' : ''; }
  else if (top[1] !== 1) { t = top[0] + ', 새 선두에 올랐다'; dek = cl + jo(cl, '은', '는') + ' ' + me[2] + '위를 지켰다.'; }
  else { t = cl + ', 쉬면서도 ' + me[2] + '위를 지켰다'; dek = top[0] + jo(top[0], '이', '가') + ' 승점 ' + top[4] + '점으로 선두다.'; }
  var n = R.length, i = R.indexOf(me), a = Math.max(0, Math.min(n - 10, i - 5)), lo = a + 1, hi = Math.min(n, a + 10), S = R.filter(function (x) { return x[1] >= lo && x[1] <= hi || x[2] >= lo && x[2] <= hi; }), y = function (p) { return 22 + (p - lo) * 36; }, cut = function (s) { return s.length > 11 ? s.slice(0, 10) + '…' : s; }, h = (hi - lo + 1) * 36 + 8;
  var svg = '<svg viewBox="0 0 480 ' + h + '" role="img" aria-label="한 주 동안의 순위 변화">' + S.map(function (x) { var c = x[7] ? 'var(--p-ac,#a3231d)' : x[2] < x[1] ? 'var(--p-w,#1c7040)' : 'currentColor', w = x[7] ? 800 : 600, l = x[1] >= lo && x[1] <= hi, r = x[2] >= lo && x[2] <= hi, st = x[7] ? ' style="fill:var(--p-ac,#a3231d)"' : '';
    return '<path d="M180 ' + y(x[1]) + 'C250 ' + y(x[1]) + ' 260 ' + y(x[2]) + ' 330 ' + y(x[2]) + '" fill="none" stroke="' + c + '" stroke-width="' + (x[7] ? 4 : x[1] !== x[2] ? 3 : 1.5) + '"' + (c === 'currentColor' ? ' opacity=".4"' : '') + '/>' + (l ? '<text x="170" y="' + (y(x[1]) + 6) + '" text-anchor="end" font-size="16" font-weight="' + w + '"' + st + '>' + esc(cut(x[0])) + ' ' + x[1] + '</text>' : '') + (r ? '<text x="340" y="' + (y(x[2]) + 6) + '" font-size="16" font-weight="' + w + '"' + st + '>' + x[2] + '위 · ' + x[4] + '점</text>' : ''); }).join('') + '</svg>';
  var one = R.every(function (x) { return x[6] - x[5] <= 1; }), pl = R.filter(function (x) { return x[6] > x[5]; }), win = pl.filter(function (x) { return x[4] - x[3] === 3; }).length, dr = pl.filter(function (x) { return x[4] - x[3] === 1; }).length, li = function (b, s, e, c) { return '<li><span><b>' + esc(b) + '</b>' + (s ? '<small>' + esc(s) + '</small>' : '') + '</span><em class="' + (c || '') + '">' + esc(e) + '</em></li>'; };
  var climb = R.slice().sort(function (p, q) { return (q[1] - q[2]) - (p[1] - p[2]); })[0], fall = R.slice().sort(function (p, q) { return (q[2] - q[1]) - (p[2] - p[1]); })[0], sec = R[1];
  var res = li(top[0], '선두' + (sec ? ', 2위와 ' + (top[4] - sec[4]) + '점 차' : ''), top[4] + '점') + (one ? li('이긴 팀', '', win + '팀') + (dr % 2 ? '' : li('비긴 경기', '', dr / 2 + '경기')) : li('경기를 치른 팀', '', pl.length + '팀')) + (climb[1] - climb[2] > 1 ? li(climb[0], '가장 많이 올라간 팀', climb[1] + '위 → ' + climb[2] + '위', 'jn-up') : '') + (fall[2] - fall[1] > 1 ? li(fall[0], '가장 많이 내려간 팀', fall[1] + '위 → ' + fall[2] + '위', 'jn-dn') : '');
  var nx = (d.next || [])[0], q = nx && R.filter(function (x) { return Y.cleanName(x[0]) === Y.cleanName(nx.opp); })[0], lg = q && (nx.league || nx.comp === d.division), g3 = me[4] + 3;
  var L = W.g.map(function (r) { return li(H.sur(r.n), r.c, did(r), r.dg || r.dx ? 'jn-up' : ''); }).join('');
  if (W.q) res = li(top[0], '선두' + (sec ? ', 2위와 ' + (top[4] - sec[4]) + '점 차' : ''), top[4] + '점') + (me === top ? '' : li(me[0], '우리 팀, 선두와 ' + (top[4] - me[4]) + '점 차', me[2] + '위 · ' + me[4] + '점'));
  return '<p class="jg-kick">우리 경기가 없던 주</p><h2 class="jg-h1 jn-h">' + esc(t) + '</h2>' + (dek ? '<p class="jg-dek">' + esc(dek + ' ' + cl + '의 승점은 ' + me[4] + '점이다.') + '</p>' : '')
    + '<div class="jg-cols w"><div class="jn-w">' + (W.q ? H.sec('떠난 선수들', '한 주 동안') + '<ul class="jn-l">' + L + '</ul>' : H.sec('한 주의 순위', esc((d.division || '리그') + ' ' + lo + '위부터 ' + hi + '위')) + svg) + '</div><div>' + H.sec(W.q ? '지금 순위' : '한 주의 결과') + '<ul class="jn-l">' + res + '</ul>' + (L && !W.q ? H.sec('떠난 선수') + '<ul class="jn-l">' + L + '</ul>' : '') + '</div></div>'
    + (nx ? '<div class="jn-g"><div><small>다음 경기</small><b>' + esc(nx.opp + '전 · ' + (nx.home ? '홈' : '원정')) + '</b></div><p>' + esc(H.ymd(nx.date) + (nx.comp ? ', ' + nx.comp : '') + '. ') + esc(lg ? nx.opp + jo(nx.opp, '은', '는') + ' ' + q[2] + '위, 승점 ' + q[4] + '점이다.' + (q[2] < me[2] && g3 > q[4] ? ' 이기면 ' + g3 + '점으로 앞선다.' : ' 이기면 승점 ' + g3 + '점이 된다.') : '') + '</p></div>' : '');
}
Y.mods = Y.mods || {}; Y.mods.olnews = { tick: tick, has: has, outside: outside, bar: bar, hero: hero, weekOf: weekOf, fresh: fresh, week: week, stamp: function (d) { var F = load(d); return F ? F.bi + F.i.length : ''; }, _test: { mon: mon, diff: diff, weekly: weekly } };
})();
