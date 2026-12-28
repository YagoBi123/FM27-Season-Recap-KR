/* 야고비 6 — 아이디어 7탄 (mod-deep.js, jacob 12-06 "356789 맘에 들긴 한데 겹치는 거 없는지" → "추천대로 (8 빼기)" + "더 업그레이드해서")
   Loaded only when one of its pieces is drawn (modPiece). Never during a live match, nothing at start-up, nothing written to FM.
   · ➕➖ 온·오프 득실   선수 프로필 › 📊 스탯 (onoff) · 선수단 › 스쿼드 '시즌 한눈에' (fold)
       그 선수가 뛴 시간 / 빠진 시간의 90분당 (득점 − 실점), 그가 아예 빠진 경기의 승·무·패.
       경기 기록(mcStore)의 출전·교체 시간(mcMarkMt)과 골 시간(ev)만 쓴다. 골 시간이 다 있는 경기만 센다.
   · 🌡️ 평점 히트맵 (시즌)  선수단 › 스쿼드 '시즌 한눈에' (fold). 클럽하우스 › 이주의 팀의 최근 10경기 히트맵을 옮겨 왔다.
       최근 10경기 ↔ 시즌 전체, 부상으로 빠진 경기는 ✚ (부상 일지 injlog), 칸을 누르면 그 경기 리포트.
   · 💹 팔 타이밍     선수단 › 스쿼드 플랜 · 계약 › 계약 센터의 '계약 결정이 필요한 선수' 줄마다 (sig)
       🟢 지킬 때 · 🟡 지켜볼 때 · 🔴 팔 때 + 이유 한 줄 (FM의 재계약 거부 · 남은 계약 · 나이 · 출전 비중 · 몸값 흐름 · 같은 자리 대체자).
   · 🏃 같은 시점 페이스  기록실 › 시즌 전망 (pace)
       N경기째 승점: 올해 · 지난 시즌 · 구단 최고 (시즌 끝 보관본 rvsnaps). 끝 숫자는 시즌 전망 계산기(getSim) 그대로.
   Store: 'yagobi.deep.*' UI choices only (fold open, heat range). */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y || Y.mods.deep)return;
var esc = Y.esc;
function cn(n){try{return Y.cleanName(n);}catch(e){return String(n || '');}}
function ln(n){try{return Y.lastName(n);}catch(e){var p = String(n || '').split(' ');return p[p.length - 1];}}
function f1(v){return(v > 0 ? '+':v < 0 ? '−':'±')+ Math.abs(v).toFixed(1);}
function isFriendly(c){try{var F = window.YG_IN ? window.YG_IN().isFriendlyComp:null;return F ? F(c):/친선|friendly/i.test(String(c || ''));}catch(e){return /친선|friendly/i.test(String(c || ''));}}
function lsGet(k, def) { try { var v = localStorage.getItem('yagobi.deep.' + k); return v == null ? def : v; } catch (e) { return def; } }
  function lsSet(k, v) { try { localStorage.setItem('yagobi.deep.' + k, v); } catch (e) { } }
  var D10 = function (s) { return String(s || '').slice(0, 10); };
  function joinDay(d) { return D10(d.clubJoined || ''); }

  // ── this club, this season, competitive: the match archive (line-ups + goal minutes) ──
  function seasonArchive(d) {
    if (Y.mcSeason) return Y.mcSeason(d);   // sfa-v1: the same filter now lives next to mcStore (app.js); this copy stays for an older app.js
    var J = joinDay(d), log = [];
    try { log = (Y.recordMatches(d) || []).filter(function (m) { return m && m.date && (!m.club || m.club === d.club) && (!d.season || !m.season || m.season === d.season); }); } catch (e) { log = []; }
    var first = log.length ? log.map(function (m) { return D10(m.date); }).sort()[0] : '';
    var L = []; try { L = (Y.mcStore(d).list || []).slice(); } catch (e) { L = []; }
    return L.filter(function (r) {
      if (!r || !r.date || r.hs == null || isFriendly(r.comp)) return false;
      var dt = D10(r.date); if (J && dt < J) return false; if (first && dt < first) return false;
      if (r.season && d.season && r.season !== d.season) return false;
      var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club; return (mh ? r.home : r.away) === d.club || !d.club;
    }).sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
  }

  // ════ ➕➖ 온·오프 ════
  var OOC = { k: '', v: null };
  function onoffAll(d) {
    var M = seasonArchive(d), k = (d.career || d.club || '') + '|' + d.season + '|' + M.length + '|' + (M.length ? M[M.length - 1].id : '');
    if (OOC.k === k && OOC.v) return OOC.v;
    var P = {}, T = { n: 0, min: 0, gf: 0, ga: 0, all: M.length }, games = [];
    M.forEach(function (r) {
      var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, us = +(mh ? r.hs : r['as']) || 0, th = +(mh ? r['as'] : r.hs) || 0;
      var G = (r.ev || []).filter(function (e) { return e && e.k === 'goal' && e.t != null && !isNaN(e.t); });
      var gu = G.filter(function (e) { return !!e.home === mh; }), gt = G.filter(function (e) { return !!e.home !== mh; });
      var men = []; try { men = JSON.parse(JSON.stringify((mh ? r.hMen : r.aMen) || [])); Y.mcMarkMt(men); } catch (e) { men = []; }
      men = men.filter(function (x) { return x && x.name; });
      var played = {}; men.forEach(function (x) { played[cn(x.name)] = 1; });
      games.push({ date: r.date, res: us > th ? 'W' : us < th ? 'L' : 'D', played: played });
      if (gu.length !== us || gt.length !== th || men.length < 11) return;   // a goal without its minute: this game is not counted
      var end = 90; G.forEach(function (e) { if (+e.t > end) end = Math.min(125, +e.t); }); if (r.et || /연장|extra/i.test(String(r.stage || ''))) end = Math.max(end, 120);
      T.n++; T.min += end; T.gf += us; T.ga += th;
      men.forEach(function (x, i) {
        var mt = x.x && +x.x.MatchTime > 0 ? +x.x.MatchTime : null;
        var on = i < 11 && !x._cameOn ? 0 : (x.on != null && !isNaN(x.on) ? +x.on : mt);
        if (on == null) return;
        var off = x._mtOff ? (x.off != null && !isNaN(x.off) ? +x.off : mt) : x.red ? (mt != null && mt > on ? mt : end) : end;
        if (off == null || off <= on) off = on < end ? end : on; off = Math.min(off, end);
        var q = P[cn(x.name)] = P[cn(x.name)] || { n: cn(x.name), min: 0, gf: 0, ga: 0, g: 0 };
        q.min += off - on; q.g++;
        gu.forEach(function (e) { if (+e.t > on && +e.t <= off) q.gf++; }); gt.forEach(function (e) { if (+e.t > on && +e.t <= off) q.ga++; });
      });
    });
    var rows = Object.keys(P).map(function (n) {
      var q = P[n], offMin = T.min - q.min, offGf = T.gf - q.gf, offGa = T.ga - q.ga;
      q.on = q.min ? (q.gf - q.ga) * 90 / q.min : 0; q.off = offMin >= 90 ? (offGf - offGa) * 90 / offMin : null; q.offMin = offMin;
      q.diff = q.off == null ? null : q.on - q.off;
      var miss = games.filter(function (g) { return !g.played[n]; }); q.miss = { n: miss.length, w: 0, d: 0, l: 0 }; miss.forEach(function (g) { q.miss[g.res.toLowerCase()]++; });
      return q;
    });
    OOC.k = k; OOC.v = { T: T, rows: rows, games: games.length };
    return OOC.v;
  }
  function ooEnough(q) { return q && q.min >= 270 && q.offMin >= 180 && q.diff != null; }
  function wdl(m) { return m.w + '승 ' + m.d + '무 ' + m.l + '패'; }
  function onoff(d, p) {
    css(); var A = onoffAll(d), n = cn(p.name), q = A.rows.filter(function (r) { return r.n === n; })[0];
    var head = '<div class="card dp-card"><h3>➕➖ 온·오프 득실<small>90분당 (득점 − 실점) · 이번 시즌 이 클럽 공식전</small></h3>';
    if (!A.T.n || q && q.min >= 270 && !ooEnough(q)) return '';   // pl-stat-v1: nothing to compare with yet, or he hardly ever leaves the pitch (a keeper with 3870 minutes was told to play 270)
    if (!q || !ooEnough(q)) return head + '<p class="empty">' + esc(ln(p.name)) + ' 선수는 아직 ' + (q ? Math.round(q.min) + '분' : '기록이 없어요') + (q ? ' 뛰었어요. 270분 넘게 뛰면 나와요.' : '.') + '</p></div>';
    var rank = A.rows.filter(ooEnough).sort(function (a, b) { return b.diff - a.diff; }), at = rank.indexOf(q) + 1;
    var mx = Math.max(1, Math.abs(q.on), Math.abs(q.off || 0));
    var bar = function (v, lab, cls) { var w = Math.round(Math.abs(v) / mx * 50); return '<div class="dp-oo"><span>' + lab + '</span><div class="dp-oob"><i class="' + (v >= 0 ? 'pos' : 'neg') + ' ' + cls + '" style="width:' + w + '%;' + (v >= 0 ? 'left:50%' : 'right:50%') + '"></i><u></u></div><b class="' + (v >= 0 ? 'pos' : 'neg') + '">' + f1(v) + '</b></div>'; };
    var verdict = q.diff >= 0.8 ? '있으면 팀이 확실히 강해져요' : q.diff >= 0.3 ? '있을 때 조금 더 좋아요' : q.diff > -0.3 ? '있으나 없으나 비슷해요' : q.diff > -0.8 ? '있을 때 조금 밀려요' : '있을 때 많이 밀려요 · 자리나 역할을 확인해 봐요';
    return head + '<div class="dp-oohead"><b class="' + (q.diff >= 0 ? 'pos' : 'neg') + '">' + f1(q.diff) + '</b><span>' + verdict + '<small>팀 ' + rank.length + '명 중 ' + at + '위 · ' + Math.round(q.min) + '분 · ' + A.T.n + '경기 기준</small></span></div>'
      + bar(q.on, '뛸 때', '') + bar(q.off, '빠졌을 때', '')
      + (q.miss.n ? '<p class="dp-note">아예 안 나온 경기 ' + q.miss.n + '번: <b>' + wdl(q.miss) + '</b></p>' : '')
      + '<p class="dp-note">득점은 팀 전체 골이에요. 혼자 만든 숫자가 아니라 "그가 뛸 때 팀이 어땠나"예요.</p></div>';
  }
  function onoffTop(d) {
    var A = onoffAll(d), R = A.rows.filter(ooEnough).sort(function (a, b) { return b.diff - a.diff; });
    if (R.length < 4) return '<p class="empty">골 시간이 남은 경기가 ' + A.T.n + '번이에요. 270분 넘게 뛴 선수가 4명 이상이면 순위가 나와요.</p>';
    var pick = R.slice(0, 4).concat(R.length > 6 ? R.slice(-2) : []), byN = {}; ((d.squad) || []).forEach(function (p) { byN[cn(p.name)] = p; });
    var row = function (q) { var sp = byN[q.n] || {}; return '<tr data-pid="' + esc(sp.name || q.n) + '"><td class="dp-nm">' + esc(ln(q.n)) + '<small>' + esc(Y.fm642 ? fmtPos642(sp.pos) || '' : '') + '</small></td><td class="r">' + Math.round(q.min) + '′</td><td class="r">' + f1(q.on) + '</td><td class="r">' + f1(q.off) + '</td><td class="r"><b class="' + (q.diff >= 0 ? 'pos' : 'neg') + '">' + f1(q.diff) + '</b></td></tr>'; };
    var top = R[0], miss = top.miss.n ? ' · 그가 빠진 ' + top.miss.n + '경기 ' + wdl(top.miss) : '';
    return '<table class="dp-tab"><thead><tr><th>선수</th><th class="r">뛴 시간</th><th class="r">있을 때</th><th class="r">없을 때</th><th class="r">차이</th></tr></thead><tbody>' + pick.slice(0, 4).map(row).join('') + (pick.length > 4 ? '<tr class="dp-gap"><td colspan="5">⋯ 아래쪽</td></tr>' + pick.slice(4).map(row).join('') : '') + '</tbody></table>'
      + '<p class="dp-note">💡 <b>' + esc(ln(top.n)) + '</b>가 뛸 때 90분당 ' + f1(top.on) + ', 없을 때 ' + f1(top.off) + miss + ' · 골 시간이 남은 ' + A.T.n + '경기 기준</p>';
  }

  // ════ 🌡️ 평점 히트맵 (시즌) ════
  function injSpans(d) {
    var S = {}; try { S = Y.loadJson(Y.careerKey(d, 'injlog'), {}) || {}; } catch (e) { S = {}; }
    var out = {}; (S.list || []).forEach(function (x) { if (x && x.p) (out[cn(x.p)] = out[cn(x.p)] || []).push([D10(x.start), D10(x.end)]); });
    Object.keys(S.open || {}).forEach(function (n) { (out[cn(n)] = out[cn(n)] || []).push([D10(S.open[n].start), '9999']); });
    return out;
  }
  function hmCls(r) { return r >= 8.5 ? 'e' : r >= 7.5 ? 'g' : r >= 7.0 ? 'ok' : r >= 6.5 ? 'm' : 'b'; }
  function grassData(d, all) {
    var J = joinDay(d), log = {}, first = '';
    try { (Y.recordMatches(d) || []).forEach(function (m) { if (m && m.date && (!m.club || m.club === d.club) && (!d.season || !m.season || m.season === d.season)) { log[D10(m.date) + '|' + m.opp] = m; if (!first || D10(m.date) < first) first = D10(m.date); } }); } catch (e) { }
    var P = { games: [] }; try { P = Y.perfAll(d) || P; } catch (e) { }
    var G = (P.games || []).filter(function (g) { return g && g.date && !g.multi && !isFriendly(g.comp) && (!J || D10(g.date) >= J) && (!first || D10(g.date) >= first) && (log[D10(g.date) + '|' + g.opp] || !Object.keys(log).length); }).slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    if (!all) G = G.slice(-10);
    var hp = {}; G.forEach(function (g, gi) { (g.ps || []).forEach(function (x) { var q = hp[x.n] = hp[x.n] || { n: x.n, id: x.id, m: 0, rs: 0, c: 0, g: 0, a: 0, cells: {} }; q.m += x.m || 0; q.g += x.g || 0; q.a += x.a || 0; if (x.r) { q.rs += x.r; q.c++; } q.cells[gi] = x; }); });
    var inSq = {}; (d.squad || []).forEach(function (p) { inSq[cn(p.name)] = p; });
    var rows = Object.keys(hp).map(function (n) { return hp[n]; }).filter(function (q) { return inSq[cn(q.n)] && q.c >= 1; }).sort(function (a, b) { return b.m - a.m; }).slice(0, 18);
    return { G: G, rows: rows, inj: injSpans(d), sq: inSq };
  }
  function grass(d, whole) {   // whole: the 선수단 폼 card carries the length switch itself
    css(); var all = whole || lsGet('heat', 'season') === 'season', H = grassData(d, all), G = H.G;
    var seg = whole ? '' : '<span class="dp-seg"><button type="button" data-dpheat="10" class="' + (all ? '' : 'on') + '">최근 10경기</button><button type="button" data-dpheat="season" class="' + (all ? 'on' : '') + '">시즌 전체</button></span>';
    if (G.length < 2 || !H.rows.length) return '<div class="dp-hh">' + seg + '</div><p class="empty">경기가 두 번 이상 쌓이면 선수별 평점이 색으로 나와요.</p>';
    var oppS = function (o) { o = String(o || ''); var k = G.length > 12 ? 2 : 3; return o.length > k + 1 ? o.slice(0, k) : o; };
    var nar = G.length > 20 ? 2 : G.length > 12 ? 1 : 0, cols = 'grid-template-columns:minmax(104px,140px) 44px repeat(' + G.length + ',minmax(' + [34, 28, 16][nar] + 'px,1fr))';   // 평균은 이름 바로 옆: 경기가 많아 옆으로 밀어도 늘 보인다
    var hd = '<span class="dp-hc"></span><span class="dp-hc t">평균</span>' + G.map(function (g) { return '<a class="dp-hc r' + (g.res || '') + '" data-dpgame="' + esc(D10(g.date) + '|' + g.opp) + '" title="' + esc((Y.md ? Y.md(g.date) : D10(g.date)) + ' ' + (g.home ? '홈 ' : '원정 ') + g.opp + ' ' + g.gf + '-' + g.ga + (g.comp ? ' · ' + g.comp : '') + ' · 누르면 경기 리포트') + '"><b>' + esc(oppS(g.opp)) + '</b><small>' + g.gf + '-' + g.ga + '</small></a>'; }).join('');
    var injAt = function (n, dt) { return (H.inj[cn(n)] || []).some(function (s) { return dt >= s[0] && dt <= s[1]; }); };
    var body = H.rows.map(function (q) {
      var avg = q.rs / q.c, sp = H.sq[cn(q.n)] || {};
      return '<b class="dp-hn" data-pid="' + esc(sp.name || q.n) + '" title="' + esc(q.n) + '">' + esc(ln(q.n)) + '<small>' + (q.g ? q.g + '골 ' : '') + (q.a ? q.a + '도움' : '') + '</small></b>' + '<em class="dp-c a ' + hmCls(avg) + '">' + avg.toFixed(2) + '</em>'
        + G.map(function (g, gi) { var x = q.cells[gi], dt = D10(g.date);
          if (x && x.r) return '<i class="dp-c ' + hmCls(x.r) + '" title="' + esc(q.n + ' · ' + g.opp + ' · ' + x.r.toFixed(2) + (x.g ? ' · ' + x.g + '골' : '') + (x.a ? ' · ' + x.a + '도움' : '') + (x.m ? ' · ' + x.m + '분' : '')) + '">' + (nar === 2 ? '' : x.r.toFixed(1)) + (x.g || x.a ? '<u>' + (x.g ? '●' : '') + (x.a ? '○' : '') + '</u>' : '') + '</i>';
          if (x) return '<i class="dp-c p" title="' + esc(q.n + ' · ' + g.opp + ' · 뛰었지만 평점 없음') + '">·</i>';
          return injAt(q.n, dt) ? '<i class="dp-c inj" title="' + esc(q.n + ' · 부상으로 결장') + '">✚</i>' : '<i class="dp-c no" title="' + esc(q.n + ' · 안 뛰었어요 (벤치 · 명단 제외)') + '"></i>'; }).join('');
    }).join('');
    return '<div class="dp-hh">' + seg + '<span class="dp-key"><i class="dp-c e"></i>8.5+ <i class="dp-c g"></i>7.5+ <i class="dp-c ok"></i>7.0+ <i class="dp-c m"></i>6.5+ <i class="dp-c b"></i>6.5 미만 · ● 골 ○ 도움 · <i class="dp-c inj">✚</i> 부상 · 빈칸 안 뛴 경기</span></div>'
      + '<div class="dp-hwrap"><div class="dp-hm' + (nar ? ' n' + nar : '') + '" style="' + cols + '">' + hd + body + '</div></div>';
  }

  // ════ 선수단 › 스쿼드: 시즌 한눈에 (fold) ════
  function squadFold(d) {
    css(); var open = lsGet('fold', '1') === '1', A = null, top = null;
    try { A = onoffAll(d); top = A.rows.filter(ooEnough).sort(function (a, b) { return b.diff - a.diff; })[0]; } catch (e) { }
    var sum = top ? '있을 때 가장 강한 선수 <b>' + esc(ln(top.n)) + ' ' + f1(top.diff) + '</b>' : '평점 히트맵 · 온·오프 득실';
    if (document.body.classList.contains('v6')) return '<details class="card dp-fold"' + (open ? ' open' : '') + ' data-dpfold="1"><summary><b>온·오프 득실</b><span>' + (top ? sum : '') + '</span><small>뛸 때와 빠졌을 때 · 90분당 득실</small></summary>' + onoffTop(d) + '</details>';   // tabs-49-v1: the season's ratings are in 선수단 폼
    return '<details class="card dp-fold"' + (open ? ' open' : '') + ' data-dpfold="1"><summary><b>📋 시즌 한눈에</b><span>' + sum + '</span><small>평점 히트맵 · 온·오프 득실</small></summary>'
      + '<div class="dp-fg"><div class="dp-fl"><h4>🌡️ 평점 히트맵<small>누가 꾸준하고, 언제 쉬었고, 어디가 부상 공백인지</small></h4>' + grass(d) + '</div>'
      + '<div class="dp-fr"><h4>➕➖ 온·오프 득실<small>뛸 때 vs 빠졌을 때 · 90분당 득실</small></h4>' + onoffTop(d) + '</div></div></details>';
  }
  // 클럽하우스 › 이주의 팀: the heat map moved to 선수단 (one place); this line points there
  function heatMoved() { css(); return '<p class="dp-moved"><span>🌡️ 평점 히트맵은 <b>' + (document.body.classList.contains('v6') ? '선수단 › 선수 목록 › 선수단 폼의 시즌 전체' : '선수단 › 스쿼드 › 📋 시즌 한눈에') + '</b>로 옮겼어요</span><button type="button" class="dp-go" ' + (document.body.classList.contains('v6') ? 'data-nav="squad@list"' : 'data-go="squad"') + '>선수단에서 보기 →</button></p>'; }   // moved-slim-v1 (jacob 12-10 사진): one line, not a whole card; readable button on every skin

  // ════ 💹 팔 타이밍 (계약 센터 줄마다) ════
  function grp(p) { var s = String((Y.posName ? Y.posName(p.pos) : p.pos) || p.pos || ''); return /GK|골키퍼/.test(s) ? 'G' : /^(D|CB|LB|RB|WB|SW)|수비|풀백|센터백|윙백/.test(s) ? 'D' : /ST|CF|공격수|스트라이커/.test(s) ? 'A' : 'M'; }
  function valTrend(d, p) {
    try { var H = Y.loadJson(Y.careerKey(d, 'valhist'), null); if (!H) return null; var row = H[cn(p.name)] || H[p.id] || null; var L = Array.isArray(row) ? row : row && row.list; if (!L || L.length < 2) return null; var a = +(L[Math.max(0, L.length - 7)].v || L[Math.max(0, L.length - 7)][1] || 0), b = +(L[L.length - 1].v || L[L.length - 1][1] || 0); return a > 0 && b > 0 ? (b - a) / a : null; } catch (e) { return null; }
  }
  function sig(d, p, cw) {
    css(); var days = Math.round((Date.parse(p.contract) - Date.parse(d.gameDate)) / 86400000), mo = Math.max(0, Math.round(days / 30));
    var sq = (d.squad || []).filter(function (x) { return x && !x.loanedIn; }), maxApps = Math.max(1, Math.max.apply(null, sq.map(function (x) { return x.starts || 0; }))), share = (p.starts || 0) / maxApps;   // 선발 비중: 교체로 자주 나온 선수는 핵심이 아니다
    var G = grp(p), alt = sq.filter(function (x) { return x !== p && cn(x.name) !== cn(p.name) && grp(x) === G && (x.apps || 0) >= 3 && (x.rating || 0) >= (p.rating || 0) - 0.25; }).sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); })[0];
    var core = (p.starts || 0) >= 10 || ((p.rating || 0) >= 7 && (p.apps || 0) >= 8) || share >= 0.6, vt = valTrend(d, p), oo = null;
    try { var A = onoffAll(d); oo = A.rows.filter(function (r) { return r.n === cn(p.name) && ooEnough(r); })[0] || null; } catch (e) { }
    var why = [], k;
    if (cw && days <= 400) { k = 'r'; why.push('FM: 재계약 안 함', '계약 ' + mo + '개월 남음'); why.push(alt ? '대체 ' + ln(alt.name) : '대체자부터 구하기'); why.push('이번 창이 마지막 제값'); }
    else if (p.age >= 31 && share < 0.45) { k = 'r'; why.push(p.age + '세', '선발 ' + Math.round(share * 100) + '%'); if (vt != null && vt < -0.05) why.push('몸값 ' + Math.round(vt * 100) + '%'); why.push('더 내려가기 전'); }
    else if (vt != null && vt <= -0.15 && !core) { k = 'r'; why.push('몸값 ' + Math.round(vt * 100) + '% (6달)', '선발 ' + Math.round(share * 100) + '%'); }
    else if (core && days <= 400) { k = 'y'; why.push(mo ? '핵심인데 계약 ' + mo + '개월' : '핵심인데 계약이 곧 끝나요'); why.push(cw ? 'FM: 떠날 생각' : '재계약 먼저, 안 되면 매각'); }
    else if (!core && (p.apps || 0) <= 3 && (p.age || 30) <= 21) { k = 'y'; why.push(p.age + '세 · 출전 ' + (p.apps || 0) + '경기', '임대로 키우기'); }
    else if (!core && (p.apps || 0) <= 3) { k = 'r'; why.push('출전 ' + (p.apps || 0) + '경기'); why.push(alt ? '같은 자리 ' + ln(alt.name) : '자리 없음'); }
    else if (core) { k = 'g'; why.push(p.age >= 30 ? '아직 주전' : '주전'); if (oo && oo.diff >= 0.3) why.push('온·오프 ' + f1(oo.diff)); if (vt != null && vt >= 0.1) why.push('몸값 +' + Math.round(vt * 100) + '%'); if (days > 400) why.push('계약 ' + String(p.contract).slice(0, 4) + '년까지'); }
    else { k = 'y'; why.push('로테이션 · 선발 ' + Math.round(share * 100) + '%'); why.push('조건 보고 결정'); }
    if (oo && k !== 'g' && Math.abs(oo.diff) >= 0.5) why.push('온·오프 ' + f1(oo.diff));
    var lab = { g: '🟢 지킬 때', y: '🟡 지켜볼 때', r: '🔴 팔 때' }[k];
    return '<span class="dp-sig ' + k + '" title="야고비 판단 · 결정과 협상은 FM에서 해요"><b>' + lab + '</b><em>' + esc(why.slice(0, 4).join(' · ')) + '</em></span>';
  }

  // ════ 🏃 같은 시점 페이스 ════
  function rounds(c) { return (c && c.rounds || []).filter(function (r) { return r && r.round != null && r.points != null; }).sort(function (a, b) { return a.round - b.round; }); }
  function pace(d) {
    css(); var cur = rounds(d.chart); if (cur.length < 2) return '<div class="card dp-card"><h3>🏃 같은 시점 페이스</h3><p class="empty">리그 2경기를 치르면 나와요.</p></div>';
    var n = cur[cur.length - 1].round, pts = cur[cur.length - 1].points, len = (d.chart && d.chart.length) || Math.max(n, 38);
    var snaps = []; try { snaps = (Y.loadJson(Y.careerKey(d, 'rvsnaps'), []) || []).filter(function (x) { return x && x.d && x.d.chart && x.season !== d.season; }); } catch (e) { snaps = []; }
    var past = snaps.map(function (x) { var r = rounds(x.d.chart); return { s: x.season, club: x.club || x.d.club, r: r, fin: r.length ? r[r.length - 1].points : 0, same: (x.club || x.d.club) === d.club }; }).filter(function (p) { return p.r.length >= 2; });
    var mine = past.filter(function (p) { return p.same; }), last = mine.length ? mine[mine.length - 1] : past[past.length - 1] || null;
    var best = mine.slice().sort(function (a, b) { return b.fin - a.fin; })[0] || null; if (best && last && best.s === last.s) best = mine.length > 1 ? mine.slice().sort(function (a, b) { return b.fin - a.fin; })[1] || null : null;
    var at = function (P) { var x = P.r.filter(function (r) { return r.round <= n; }); return x.length ? x[x.length - 1].points : null; };
    var J = joinDay(d), joinR = null; if (J) { var jr = cur.filter(function (r) { return r.date && D10(r.date) >= J; })[0]; if (jr && jr.round > 1) joinR = jr.round - 1; }
    var exp = null; try { var sim = (window.YG_IN ? window.YG_IN().getSim(d) : null) || []; var me = sim.filter(function (x) { return x.mine; })[0]; if (me && me.exp != null) exp = Math.round(me.exp); } catch (e) { }
    var W = 560, Hh = 190, L = 30, R = 12, T = 10, B = 22, maxP = Math.max(pts, exp || 0, best ? best.fin : 0, last ? last.fin : 0, len * 1.6, 10);
    var x = function (r) { return L + r / len * (W - L - R); }, y = function (p) { return Hh - B - p / maxP * (Hh - T - B); };
    var path = function (R0, from, to) { return R0.filter(function (r) { return (from == null || r.round >= from) && (to == null || r.round <= to); }).map(function (r, i) { return (i ? 'L' : 'M') + x(r.round).toFixed(1) + ' ' + y(r.points).toFixed(1); }).join(' '); };
    var grid = ''; [0.25, 0.5, 0.75].forEach(function (f) { var v = Math.round(maxP * f / 5) * 5; grid += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" class="dp-gl"/><text x="' + (L - 4) + '" y="' + (y(v) + 3) + '" text-anchor="end">' + v + '</text>'; });
    var lines = '';
    if (best) lines += '<path d="' + path(best.r) + '" class="dp-ln best"/>';
    if (last) lines += '<path d="' + path(last.r) + '" class="dp-ln last"/>';
    if (joinR) { lines += '<path d="' + path(cur, null, joinR) + '" class="dp-ln before"/><path d="' + path(cur, joinR) + '" class="dp-ln now"/><line x1="' + x(joinR) + '" x2="' + x(joinR) + '" y1="' + T + '" y2="' + (Hh - B) + '" class="dp-jl"/><text x="' + (x(joinR) + 3) + '" y="' + (T + 9) + '" class="dp-jt">부임</text>'; }
    else lines += '<path d="' + path(cur) + '" class="dp-ln now"/>';
    if (exp != null && n < len) lines += '<line x1="' + x(n) + '" y1="' + y(pts) + '" x2="' + x(len) + '" y2="' + y(exp) + '" class="dp-ln proj"/><circle cx="' + x(len) + '" cy="' + y(exp) + '" r="3" class="dp-pj"/>';
    lines += '<circle cx="' + x(n) + '" cy="' + y(pts) + '" r="4" class="dp-dot"/>';
    var axis = (x(n) - L < 40 ? '' : '<text x="' + L + '" y="' + (Hh - 6) + '">0</text>') + (x(len) - x(n) < 44 ? '<text x="' + (W - R) + '" y="' + (Hh - 6) + '" text-anchor="end">' + n + '경기' + (n < len ? ' / ' + len : '') + '</text>'
      : '<text x="' + x(n) + '" y="' + (Hh - 6) + '" text-anchor="middle">' + n + '경기</text><text x="' + (W - R) + '" y="' + (Hh - 6) + '" text-anchor="end">' + len + '</text>');   // late in the season '44경기' and '46' sat on each other
    var cmp = function (P, lab) { var v = at(P); if (v == null) return ''; var df = pts - v; return '<div class="dp-pk"><span>' + lab + '</span><b>' + v + '</b><em class="' + (df > 0 ? 'pos' : df < 0 ? 'neg' : '') + '">' + (df > 0 ? '+' : df < 0 ? '−' : '±') + Math.abs(df) + '</em><small>' + esc(P.s + (P.same ? '' : ' · ' + (P.club || ''))) + ' · 최종 ' + P.fin + '</small></div>'; };
    var ppg = pts / Math.max(1, n), kpis = '<div class="dp-pk me"><span>올해 ' + n + '경기</span><b>' + pts + '</b><em>' + ppg.toFixed(2) + '/경기</em><small>' + (exp != null ? '시즌 전망 ' + exp + '점' : n >= len ? '리그 끝' : '이 페이스면 ' + Math.round(ppg * len) + '점') + '</small></div>' + (last ? cmp(last, '지난 시즌') : '') + (best ? cmp(best, '구단 최고') : '');
    if (joinR) { var bj = cur.filter(function (r) { return r.round === joinR; })[0], b0 = bj ? bj.points : 0, aft = pts - b0, an = n - joinR; kpis += '<div class="dp-pk"><span>부임 전 → 후</span><b>' + (b0 / Math.max(1, joinR)).toFixed(2) + ' → ' + (aft / Math.max(1, an)).toFixed(2) + '</b><em>경기당</em><small>' + joinR + '경기 ' + b0 + '점 · ' + an + '경기 ' + aft + '점</small></div>'; }
    var line = last ? (at(last) == null ? '' : pts > at(last) ? '지난 시즌 같은 시점보다 ' + (pts - at(last)) + '점 앞서요' : pts < at(last) ? '지난 시즌 같은 시점보다 ' + (at(last) - pts) + '점 뒤져요' : '지난 시즌 같은 시점과 똑같아요') : '지난 시즌 기록이 쌓이면 같은 시점끼리 나란히 그려져요';
    if (best && at(best) != null) line += pts > at(best) ? ' · 구단 최고 페이스보다 빨라요' : ' · 구단 최고 페이스까지 ' + (at(best) - pts) + '점';
    return '<div class="card dp-card dp-pace"><h3>🏃 같은 시점 페이스<small>N경기째 승점 · 리그</small></h3><div class="dp-pks">' + kpis + '</div>'
      + '<svg class="dp-svg" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="같은 시점 승점 비교">' + grid + lines + axis + '</svg>'
      + '<div class="dp-leg"><span class="now">━ 올해</span>' + (joinR ? '<span class="before">━ 부임 전</span>' : '') + (last ? '<span class="last">━ 지난 시즌</span>' : '') + (best ? '<span class="best">┅ 구단 최고</span>' : '') + (exp != null ? '<span class="proj">┅ 시즌 전망</span>' : '') + '</div>'
      + '<p class="dp-note">' + line + '</p></div>';
  }

  // ── events (one listener) ──
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    var b = t.closest('[data-dpheat]'); if (b) { lsSet('heat', b.getAttribute('data-dpheat')); var box = b.closest('.dp-fl'); if (box) { var d = Y.state && Y.state.data; if (d) { var h4 = box.querySelector('h4'); box.innerHTML = (h4 ? h4.outerHTML : '') + grass(d); } } return; }
    var g = t.closest('[data-dpgame]'); if (g) { try { var st = Y.state; st.mcSel = null; var k = g.getAttribute('data-dpgame').split('|'); var r = (Y.mcStore(st.data).list || []).filter(function (x) { return x && D10(x.date) === k[0] && (x.home === k[1] || x.away === k[1]); })[0]; if (r) st.mcSel = r.id; if (Y.go) Y.go('matches'); } catch (er) { } return; }
  });
  document.addEventListener('toggle', function (e) { var t = e.target; if (t && t.getAttribute && t.getAttribute('data-dpfold')) lsSet('fold', t.open ? '1' : '0'); }, true);

  var CSS_DONE = false;
  function css() {
    if (CSS_DONE) return; CSS_DONE = true;
    var s = document.createElement('style'); s.id = 'dp-css';
    s.textContent = [
      '.dp-card h3 small,.dp-fold h4 small{font-weight:500;color:var(--muted);font-size:12px;margin-left:6px}',
      '.dp-note{color:var(--muted);font-size:13px;margin:8px 0 0;line-height:1.45}.dp-note b{color:var(--ink)}',
      '.pos{color:var(--win,var(--uic5_15_1, #34c98a))}.neg{color:var(--loss,var(--uic1_13_2, #ef5350))}',
      '.dp-oohead{display:flex;gap:12px;align-items:center;margin:2px 0 8px}.dp-oohead>b{font-size:26px;font-weight:800;font-variant-numeric:tabular-nums}.dp-oohead span{font-size:14px;font-weight:600}.dp-oohead small{display:block;color:var(--muted);font-weight:500;font-size:12px}',
      '.dp-oo{display:grid;grid-template-columns:72px 1fr 44px;gap:8px;align-items:center;font-size:13px;margin:4px 0}.dp-oo>b{text-align:right;font-variant-numeric:tabular-nums}',
      '.dp-oob{position:relative;height:10px;border-radius:5px;background:rgba(var(--ov,255,255,255),.05)}.dp-oob u{position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:var(--line)}.dp-oob i{position:absolute;top:0;bottom:0;border-radius:5px}.dp-oob i.pos{background:var(--win,var(--uic5_15_1, #34c98a))}.dp-oob i.neg{background:var(--loss,var(--uic1_13_2, #ef5350))}',
      '.dp-fold>summary{display:flex;gap:10px;align-items:baseline;cursor:pointer;list-style:none;flex-wrap:wrap}.dp-fold>summary::-webkit-details-marker{display:none}.dp-fold>summary::before{content:"▸";color:var(--muted)}.dp-fold[open]>summary::before{content:"▾"}.dp-fold>summary span{font-size:13px;color:var(--muted)}.dp-fold>summary span b{color:var(--ink)}.dp-fold>summary small{margin-left:auto;color:var(--muted);font-size:12px}',
      '.dp-fg{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(300px,1fr);gap:14px;margin-top:10px}@container (max-width:900px){.dp-fg{grid-template-columns:1fr}}@media (max-width:1180px){.dp-fg{grid-template-columns:1fr}}',
      '.dp-fg h4{margin:0 0 6px;font-size:14px}',
      '.dp-hh{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:6px}.dp-seg{display:inline-flex;border:1px solid var(--line);border-radius:8px;overflow:hidden}.dp-seg button{border:0;background:none;color:var(--muted);font:inherit;font-size:12px;padding:4px 10px;cursor:pointer}.dp-seg button.on{background:rgba(var(--acc-rgb,80,140,255),.18);color:var(--ink);font-weight:700}',
      '.dp-key{font-size:12px;color:var(--muted);display:flex;gap:4px;align-items:center;flex-wrap:wrap}.dp-key .dp-c{display:inline-block;width:14px;height:11px;min-height:0;line-height:11px;font-size:9px;vertical-align:-1px}',
      '.dp-hwrap{overflow-x:auto;padding-bottom:2px}.dp-hm{display:grid;gap:3px;align-items:stretch;font-variant-numeric:tabular-nums;min-width:min-content}',
      '.dp-hc{display:flex;flex-direction:column;align-items:center;justify-content:end;font-size:11px;color:var(--muted);text-decoration:none;border-bottom:3px solid transparent;padding-bottom:2px;cursor:pointer;line-height:1.15}.dp-hc b{font-weight:700;color:var(--ink);font-size:11px;white-space:nowrap}.dp-hc.rW{border-color:var(--win,var(--uic5_15_1, #34c98a))}.dp-hc.rD{border-color:var(--draw,var(--uin28, #9aa3ad))}.dp-hc.rL{border-color:var(--loss,var(--uic1_13_2, #ef5350))}.dp-hc.t{cursor:default}',
      '.dp-hn{font-size:13px;display:flex;flex-direction:column;justify-content:center;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dp-hn small{font-weight:500;color:var(--muted);font-size:11px}',
      '.dp-c{display:grid;place-items:center;min-height:26px;border-radius:5px;font-style:normal;font-size:12px;font-weight:700;background:rgba(var(--ov,255,255,255),.05);position:relative;line-height:1}.dp-c u{position:absolute;right:2px;top:1px;text-decoration:none;font-size:7.5px;letter-spacing:-1px}',
      '.dp-c.no{background:rgba(var(--ov,255,255,255),.02)}.dp-c.p{color:var(--muted)}.dp-c.m{color:var(--muted);background:rgba(var(--ov,255,255,255),.07)}.dp-c.ok{background:rgba(var(--uic5_14_2r, 34, 197, 94), .16);color:var(--ink)}.dp-c.g{background:rgba(var(--uic5_14_2r, 34, 197, 94), .45);color:#fff}.dp-c.e{background:linear-gradient(135deg,var(--uic6_14_1, #14b8a6),var(--uic9_12_2, #6366f1));color:#fff}.dp-c.b{background:rgba(var(--uic1_13_2r, 239, 68, 68), .36);color:#fff}.dp-c.inj{background:rgba(var(--uic1_13_2r, 239, 68, 68), .08);color:var(--uic1_14_2, #ef6b6b);font-size:12px}.dp-c.a{font-size:11px}.dp-hm.n1 .dp-c{font-size:11px;min-height:24px}.dp-hm.n2 .dp-c{min-height:20px;border-radius:3px}.dp-hm.n2 .dp-c.a{font-size:11px}.dp-hm.n1 .dp-hc b{font-size:9.5px}.dp-hm.n2 .dp-hc b,.dp-hm.n2 .dp-hc small{display:none}.dp-hm.n2 .dp-hc{min-height:10px;justify-content:end}',
      'html[data-theme="light"] .dp-c.g{color:var(--uic5_6_0, #0b3d1f)}html[data-theme="light"] .dp-c.b{color:var(--uic1_6_1, #5c0d0d)}html[data-theme="light"] .dp-c.inj{color:var(--uic1_11_2, #c62828)}',
      '.dp-tab{width:100%;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}.dp-tab th{font-size:12px;color:var(--muted);font-weight:600;text-align:left;padding:3px 6px;border-bottom:1px solid var(--line)}.dp-tab td{padding:5px 6px;border-top:1px solid var(--hair,rgba(var(--uin24r, 127, 127, 127), .12))}.dp-tab .r{text-align:right}.dp-tab tr[data-pid]{cursor:pointer}.dp-nm small{color:var(--muted);margin-left:5px;font-size:11px}.dp-gap td{color:var(--muted);font-size:11px;text-align:center;padding:2px}',
      '.dp-moved{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;font-size:13px;color:var(--muted);margin:6px 0;padding:8px 12px;border:1px dashed var(--line);border-radius:10px}.dp-moved b{color:var(--ink)}.dp-moved .dp-go{margin-left:auto;font:inherit;font-weight:700;color:var(--ink);background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:4px 10px;cursor:pointer}.dp-moved .dp-go:hover{border-color:var(--acc);color:var(--acc-t, var(--acc))}',
      '.dc-hint .dp-sig,.dp-sig{display:flex;flex-direction:column;gap:1px;min-width:0}.dp-sig b{font-size:13px;white-space:nowrap}.dp-sig em{font-style:normal;font-size:12px;color:var(--muted);line-height:1.35}.dp-sig.r b{color:var(--loss,var(--uic1_13_2, #ef5350))}.dp-sig.y b{color:var(--warn,var(--uic3_15_1, #e0a83a))}.dp-sig.g b{color:var(--win,var(--uic5_15_1, #34c98a))}.dc-row .dc-hint{display:none}.dc-row .dp-sig{grid-column:1/-1;flex-direction:row;flex-wrap:wrap;align-items:baseline;gap:2px 8px;padding-left:39px}',
      '.dp-pks{display:grid;grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:8px;margin:4px 0 6px}.dp-pk{border:1px solid var(--line);border-radius:8px;padding:6px 8px;display:grid;grid-template-columns:1fr auto;align-items:baseline;gap:0 6px}.dp-pk span{grid-column:1/-1;font-size:12px;color:var(--muted)}.dp-pk b{font-size:19px;font-weight:800;font-variant-numeric:tabular-nums}.dp-pk em{font-style:normal;font-size:12px;font-weight:700;text-align:right}.dp-pk small{grid-column:1/-1;font-size:11px;color:var(--muted)}.dp-pk.me{border-color:rgba(var(--acc-rgb,80,140,255),.55)}',
      '.dp-svg{width:100%;height:auto;max-height:220px;display:block}.dp-svg text{fill:var(--muted);font-size:10px}.dp-gl{stroke:var(--line);stroke-width:1}.dp-ln{fill:none;stroke-width:2;stroke-linejoin:round}.dp-ln.now{stroke:var(--acc);stroke-width:3}.dp-ln.before{stroke:var(--muted);stroke-width:2.5;opacity:.75}.dp-ln.last{stroke:var(--muted);opacity:.65}.dp-ln.best{stroke:var(--uic3_16_1, #e8b84a);stroke-dasharray:5 4}.dp-ln.proj{stroke:var(--acc);stroke-dasharray:3 4;opacity:.7}.dp-dot{fill:var(--acc)}.dp-pj{fill:none;stroke:var(--acc)}.dp-jl{stroke:var(--muted);stroke-dasharray:2 3}.dp-jt{font-size:10px}',
      '.dp-leg{display:flex;gap:12px;flex-wrap:wrap;font-size:12px;color:var(--muted)}.dp-leg .now{color:var(--acc)}.dp-leg .best{color:var(--uic3_14_1, #c9962a)}html:not([data-theme="light"]) .dp-leg .best{color:var(--uic3_16_1, #e8b84a)}'
    ].join('\n');
    document.head.appendChild(s);
  }

  Y.mods.deep = { onoff: onoff, onoffTop: onoffTop, grass: grass, squadFold: squadFold, heatMoved: heatMoved, sig: sig, pace: pace, _: { onoffAll: onoffAll, grassData: grassData, seasonArchive: seasonArchive } };
})();
