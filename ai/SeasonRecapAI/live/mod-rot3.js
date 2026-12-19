/* 야고비 6 · 선수단 🔄 다음 3경기 선발 계획 (mod-rot3.js, rot3-v1; GPT 아이디어 ③, jacob 12-08 "ㅇㅇ 그 위 gpt아이디어도")
 * 선수단 › 스쿼드, 피치 아래 한 카드. 다음 3경기(FM 일정)를 나란히 놓고 두 가지 선발 계획을 비교한다:
 *   A안 주전 그대로 : 가장 많이 쓴 선발 11명(d.lineup)이 3경기 다 뛴다. 못 뛰는 선수만 같은 자리 대체 선수로.
 *   B안 한 경기 쉬어 가기 : 세 경기 중 '쉬어 가기 좋은 경기'(리그 아닌 대회 · 앞뒤 간격이 짧은 경기) 하나에서
 *                          지친 주전(체력 · 선발 비중 · 나이)을 최대 4명 쉬게 하고, 출전이 적거나 출전 불만이 있는 선수에게 선발을 준다.
 * 못 뛰는 선수는 ✅ 경기 전 확인(mod-precheck outList)과 같은 목록을 경기 날짜별로 쓴다 (한 계산기).
 * 읽기 · 안내만: FM 선발은 FM에서 정한다 (NO FM COMMANDS). 시작할 때는 불러오지 않고, 경기 중(시계가 돌 때)에는 그리지 않는다.
 * 쓰는 저장 값 없음.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.rot3) return;
  var S = { cssOn: false, ask: 0 };
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cn = function (n) { try { return Y.cleanName ? Y.cleanName(n || '') : String(n || '').trim(); } catch (e) { return String(n || ''); } };
  var ln = function (n) { try { return Y.lastName ? Y.lastName(cn(n)) : cn(n).split(' ').pop(); } catch (e) { return cn(n); } };
  var day = function (s) { return String(s || '').slice(0, 10); };
  var dnum = function (s) { var t = Date.parse(day(s)); return isNaN(t) ? null : Math.round(t / 864e5); };
  // 같은 자리 대체: 먼저 같은 묶음, 없으면 가까운 묶음
  var NEAR = { GK: ['GK'], CB: ['CB', 'DM', 'FB'], FB: ['FB', 'W', 'CB'], DM: ['DM', 'CM', 'CB'], CM: ['CM', 'DM', 'AM'], AM: ['AM', 'CM', 'W'], W: ['W', 'AM', 'ST', 'FB'], ST: ['ST', 'W', 'AM'] };
  // 자리 묶음: 스쿼드의 group(GK · CB · FB · DM · CM · AM · W · ST)이 있으면 그것, 없으면 포지션 글자로 (Fable 검수: MC → CM, AML/AMR → W)
  var POS2G = function (pos) { var p = String(pos || '').toUpperCase().replace(/\s+/g, '');
    if (/GK/.test(p)) return 'GK'; if (/^(CDM|DM|DMC)$/.test(p)) return 'DM'; if (/^(CB|DC|DCL|DCR|SW)$/.test(p)) return 'CB'; if (/^(LB|RB|DL|DR|LWB|RWB|WBL|WBR)$/.test(p)) return 'FB';
    if (/^(CAM|AMC)$/.test(p)) return 'AM'; if (/^(LW|RW|AML|AMR|LM|RM|ML|MR)$/.test(p)) return 'W'; if (/^(ST|CF|STC|FC)$/.test(p)) return 'ST'; return 'CM'; };
  var GOF = function (p, pos) { var g = p && p.group; return g && NEAR[g] ? g : POS2G(pos || (p && p.pos)); };

  function css() {
    if (S.cssOn || document.getElementById('r3Css')) { S.cssOn = true; return; } S.cssOn = true;
    var c = document.createElement('style'); c.id = 'r3Css';
    c.textContent = '.rt3 .r3-cap{font-size:11px;font-weight:700;padding:0 4px;border-radius:5px;background:rgba(var(--uic2_16_1r, 245, 165, 36), .2);color:var(--warn,var(--uic2_16_1, #f5a524))}.rt3.card{padding:14px 18px;container-type:inline-size}.rt3>h3{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.rt3 .rt3-say{font-size:13px;color:var(--muted);margin:2px 0 10px}.rt3 .rt3-say b{color:var(--ink)}'
      + '.rt3-t{width:100%;border-collapse:collapse;font-size:13px;table-layout:fixed}.rt3-t th,.rt3-t td{padding:6px 6px;border-bottom:1px solid var(--line);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.rt3-t th{font-size:12px;font-weight:700;color:var(--ink)}.rt3-t th small{display:block;font-weight:500;color:var(--faint);font-size:12px}.rt3-t th.rg{background:rgba(var(--acc-rgb),.12);border-radius:6px 6px 0 0}'
      + '.rt3-t td:first-child,.rt3-t th:first-child{text-align:left;width:34%}.rt3-t td:first-child{cursor:pointer}.rt3-t td:first-child i{font-style:normal;color:var(--faint);font-size:12px;margin-left:6px}'
      + '.rt3-t .on{color:var(--ok,var(--uic5_14_1, #3fbf7f));font-weight:700}.rt3-t .rest{color:var(--faint)}.rt3-t .out{color:var(--bad,var(--uic1_13_2, #e5604f));font-weight:700}.rt3-t .b{color:var(--faint)}.rt3-t td.rg{background:rgba(var(--acc-rgb),.06)}'
      + '.rt3-t tr.pl td{font-size:12px;font-weight:800;color:var(--faint);letter-spacing:.3px;background:var(--soft)}'
      + '.rt3-vs{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}.rt3-vs div{background:var(--soft);border-radius:8px;padding:8px 10px;font-size:12.5px;line-height:1.5}.rt3-vs b{display:block;font-size:13px}.rt3-vs .g{color:var(--ok,var(--uic5_14_1, #3fbf7f))}.rt3-vs .w{color:var(--warn,var(--uic3_15_1, #e0a63a))}'
      + '.rt3 .rt3-ft{font-size:12px;color:var(--faint);margin:8px 0 0}@container (max-width:560px){.rt3-vs{grid-template-columns:1fr}.rt3-t td:first-child i{display:none}}';
    document.head.appendChild(c);
  }
  function pc() {
    var P = Y.mods && Y.mods.precheck; if (P && P.outList) return P;
    if (Y.loadMod && Date.now() - S.ask > 60000) { S.ask = Date.now(); Y.loadMod('precheck', function () { try { if (Y.state && Y.state.view === 'squad' && Y.rerender) Y.rerender(); } catch (e) { } }); }
    return null;
  }
  // Fable 검수: 앱이 쓰는 경기 중 표시는 d.liveMatch.match.live (경기 중엔 이 카드를 그리지도 계산하지도 않는다)
  function live(d) { try { var m = d.liveMatch && d.liveMatch.match; return !!(m && m.live && !m.done); } catch (e) { return false; } }
  /* 쉬게 할 이유 점수 = 홈 🔄 로테이션 경고판과 같은 계산기 (YG.restRank: 체력 · 연속 풀타임 과부하 · 노장 과부하 · 경기력).
     그 점수가 0인 주전끼리는 선발 비중으로만 줄 세운다 (컵 경기에서 '많이 뛴 주전'을 먼저 쉬게). */
  function restMap(d) { var o = {}; try { (Y.restRank ? Y.restRank(d) : []).forEach(function (x) { if (x && x.p) o[cn(x.p.name)] = x; }); } catch (e) { } return o; }
  function tired(p, maxSt, RM) {
    var r = RM[cn(p.name)], share = (p.starts || 0) / Math.max(1, maxSt), sc = r ? r.sc : 0;
    var why = r && r.why && r.why[0] ? r.why[0][0] : '선발 ' + Math.round(share * 100) + '%';
    return { s: sc, share: share, why: why };
  }
  // 쉬어 가기 좋은 경기에서 빼는 대회 · 단계: 녹아웃 후반 · 두 경기 승부 · 플레이오프 · 유럽 대회 · 친선
  var BIG = /결승|준결승|4강|8강|final|semi|quarter|플레이오프|play-?off|1차전|2차전|leg/i, EURO = /UEFA|챔피언스|유로파|컨퍼런스|Champions|Europa|Conference|슈퍼컵|Super Cup|커뮤니티 실드|Community Shield/i;
  function friendly(g) { try { return window.YG_IN ? !!window.YG_IN().isFriendlyComp(g.comp) : /친선|friendly/i.test(String(g.comp || '')); } catch (e) { return false; } }
  function plan(d) {
    var fx = (d.next || []).filter(function (g) { return g && g.opp && g.date && !friendly(g); }).slice(0, 3); if (fx.length < 2) return null;
    var sq = {}, all = (d.squad || []).filter(function (p) { return p && p.name && !p.loanedOut; }); all.forEach(function (p) { sq[cn(p.name)] = p; });
    var XI = (d.lineup || []).map(function (x) { var p = sq[cn(x && x.name)]; return p ? { p: p, g: GOF(p, x.pos), pos: x.pos || p.pos } : null; }).filter(Boolean);
    if (XI.length < 10) return null;
    var inXI = {}; XI.forEach(function (x) { inXI[cn(x.p.name)] = 1; });
    var P = pc(), outs = fx.map(function (g) { var o = {}; try { (P ? P.outList(d, g) : []).forEach(function (x) { if (x.lv === 'r') o[x.n] = x; }); } catch (e) { } return o; });
    var iss = {}; (d.issues || []).forEach(function (i) { if (i && i.player && /출전|시간|기회/.test(String(i.text || ''))) iss[cn(i.player)] = 1; });
    var maxSt = Math.max(1, Math.max.apply(null, all.map(function (p) { return p.starts || 0; })));
    // 쉬어 가기 좋은 경기: 리그 아닌 대회 +3 · 앞 경기와 3일 이내 +2 · 뒤 경기까지 3일 이내 +1 · 우리보다 순위가 훨씬 낮은 리그 상대는 따로 보지 않는다(한 계산기: 중요도는 기록실 몫)
    var gd = (function () { var L = (d.recent || []).map(function (m) { return dnum(m && m.date); }).filter(function (v) { return v != null && v <= dnum(d.gameDate); }); return L.length ? Math.max.apply(null, L) : null; })(), gaps = fx.map(function (g, i) { var a = i ? dnum(fx[i - 1].date) : gd, b = dnum(g.date); return a == null || b == null ? null : b - a; });
    var big = function (g) { return BIG.test(String(g.stage || '') + ' ' + String(g.comp || '')) || EURO.test(String(g.comp || '')); };
    var sc = fx.map(function (g, i) { if (big(g)) return -9; var s = 0; if (!g.league) s += 3; if (gaps[i] != null && gaps[i] <= 3) s += 2; var nx = fx[i + 1]; if (nx) { var k = dnum(nx.date) - dnum(g.date); if (k <= 3) s += 1; } return s; });
    var R = 0; sc.forEach(function (v, i) { if (v > sc[R]) R = i; });
    var cupR = !fx[R].league && !big(fx[R]), best = sc[R], RM = restMap(d);
    // 대체 선수: 그 경기에 뛸 수 있고 XI 밖, 같은(가까운) 자리 · 평점 높은 순 · 출전 불만 / 출전 적은 선수 가산
    var used = {};
    var backup = function (g, gi, avoid) {
      var C = all.filter(function (p) { var n = cn(p.name); return !inXI[n] && !outs[gi][n] && !avoid[n] && !p.injured; });
      var pick = null;
      (NEAR[g] || [g]).some(function (gg, k) {
        var L = C.filter(function (p) { return GOF(p) === gg; }).map(function (p) { var v = (+p.rating || 6.4) + (iss[cn(p.name)] ? 0.6 : 0) + ((p.starts || 0) / maxSt < 0.25 ? 0.25 : 0) - k * 0.4; return { p: p, v: v }; }).sort(function (a, b) { return b.v - a.v; });
        if (L.length) { pick = L[0].p; return true; } return false;
      });
      return pick;
    };
    var mk = function (restAt, restN) {   // per game: { name → 'on' | 'rest' | 'out' } for XI + incoming backups
      var G = fx.map(function () { return {}; }), rested = [], incoming = {};
      fx.forEach(function (g, gi) {
        var avoid = {}, swap = [];
        XI.forEach(function (x) { var n = cn(x.p.name); if (outs[gi][n]) { G[gi][n] = 'out'; swap.push(x); } else G[gi][n] = 'on'; });
        if (gi === restAt && restN) {
          // 리그 경기: 경고판 점수(지침)가 있는 주전만 · 컵 경기: 그에 더해 선발 비중 70% 넘는 주전도 (아무도 안 지쳤으면 리그는 0명)
          var T = XI.filter(function (x) { return x.g !== 'GK' && G[gi][cn(x.p.name)] === 'on'; }).map(function (x) { var t = tired(x.p, maxSt, RM); return { x: x, s: t.s, share: t.share, why: t.why }; })
            .filter(function (t) { return t.s > 0 || (cupR && t.share >= 0.7); }).sort(function (a, b) { return (b.s - a.s) || (b.share - a.share); });
          T.slice(0, restN).forEach(function (t) { G[gi][cn(t.x.p.name)] = 'rest'; rested.push(t); swap.push(t.x); });
        }
        swap.forEach(function (x) { var b = backup(x.g, gi, avoid); if (!b) return; var n = cn(b.name); avoid[n] = 1; G[gi][n] = 'in'; incoming[n] = { p: b, for: x }; });
      });
      return { G: G, rested: rested, incoming: incoming };
    };
    var X0tired = function () { return XI.some(function (x) { var r = RM[cn(x.p.name)]; return x.g !== 'GK' && r && r.sc > 0; }); };
    var A = mk(-1, 0), anyT = X0tired(), restN = best < 0 ? 0 : cupR ? 4 : (best >= 2 || anyT) ? 3 : 0, B = restN ? mk(R, restN) : null;
    if (B && !B.rested.length) B = null;
    return { fx: fx, XI: XI, A: A, B: B, R: R, gaps: gaps, iss: iss, outs: outs, sq: sq, maxSt: maxSt, cupR: cupR, best: best };
  }
  function colHead(d, g, i, R, gaps, isB) {
    var dd = dnum(g.date) - dnum(d.gameDate), comp = String(g.comp || '').replace(/^EFL\s*/, '').slice(0, 9);
    return '<th class="' + (isB && i === R ? 'rg' : '') + '" title="' + esc((g.comp || '') + ' · ' + (g.home ? '홈' : '원정') + (gaps[i] != null ? ' · 앞 경기와 ' + gaps[i] + '일' : '')) + '">' + esc(ln(g.opp).length > 9 ? String(g.opp).slice(0, 9) : g.opp) + '<small>' + esc(comp) + ' · ' + (g.home ? '홈' : '원정') + ' · ' + (dd > 0 ? 'D-' + dd : '오늘') + '</small></th>';
  }
  function cell(st, isR) {
    var c = st === 'on' || st === 'in' ? ['on', '선발'] : st === 'rest' ? ['rest', '쉼'] : st === 'out' ? ['out', '못 뜀'] : ['b', '벤치'];
    return '<td class="' + c[0] + (isR ? ' rg' : '') + '">' + c[1] + '</td>';
  }
  // med-v1 (6.2 ③): ⏱ minutes cap of a player just back from injury — the same rule as 🩺 부상 · 복귀 관리 (mod-med, loaded only when the medical read exists)
  function medCap(d, n) { var m = Y.mods.med; if (!m) { if (d && d.medical && Y.loadMod) Y.loadMod('med'); return null; } try { return m.cap(d, n); } catch (e) { return null; } }
  function card(d) {
    if (!d || live(d)) return '';
    var X = null; try { X = plan(d); } catch (e) { X = null; } if (!X) return '';
    css();
    var fx = X.fx, R = X.R, B = X.B, rows = '', nm = function (p, tag) { var cap = medCap(d, p.name); return '<td data-pid="' + esc(p.name) + '">' + esc(ln(p.name)) + (cap ? ' <b class="r3-cap" title="부상에서 막 돌아왔어요 · 🩺 부상 · 복귀 관리 (선수단 › 훈련)">⏱' + cap + '′</b>' : '') + (tag ? '<i>' + esc(tag) + '</i>' : '') + '</td>'; };
    // 바뀌는 선수만 (같은 사람이 3경기 다 선발인 줄은 접는다)
    var namesA = {}, namesB = {};
    X.XI.forEach(function (x) { var n = cn(x.p.name); fx.forEach(function (g, i) { if (X.A.G[i][n] !== 'on') namesA[n] = x.p; if (B && B.G[i][n] !== 'on') namesB[n] = x.p; }); });
    Object.keys(X.A.incoming).forEach(function (n) { namesA[n] = X.A.incoming[n].p; }); if (B) Object.keys(B.incoming).forEach(function (n) { namesB[n] = B.incoming[n].p; });
    var line = function (M, n, p, isB) { var tag = M.incoming[n] ? '↔ ' + ln(M.incoming[n].for.p.name) + (X.iss[n] ? ' · 출전 불만' : '') : X.iss[n] ? '출전 불만' : (function () { var r = (M.rested || []).filter(function (t) { return cn(t.x.p.name) === n; })[0]; return r ? r.why : ''; })();
      return '<tr>' + nm(p, tag) + fx.map(function (g, i) { return cell(M.G[i][n], isB && i === R); }).join('') + '</tr>'; };
    var same = X.XI.length - Object.keys(namesA).filter(function (n) { return X.XI.some(function (x) { return cn(x.p.name) === n; }); }).length;
    rows += '<tr class="pl"><td colspan="' + (fx.length + 1) + '">A안 · 주전 그대로 (' + same + '명은 ' + fx.length + '경기 다 선발)</td></tr>';
    var kA = Object.keys(namesA); rows += kA.length ? kA.slice(0, 6).map(function (n) { return line(X.A, n, namesA[n], false); }).join('') : '<tr><td colspan="' + (fx.length + 1) + '" class="b" style="text-align:left">바뀌는 선수 없음 · ' + same + '명이 ' + fx.length + '경기 다 뛰어요</td></tr>';
    if (B) {   // B안은 A안과 다른 줄만 (못 뛰는 선수 · 그 대체는 A안에 이미 있다): 쉬는 주전 → 그 자리에 나오는 선수
      var diff = Object.keys(namesB).filter(function (n) { return fx.some(function (g, i) { return (B.G[i][n] || '') !== (X.A.G[i][n] || ''); }); });
      diff.sort(function (a, b) { var r = function (n) { return B.G[R][n] === 'rest' ? 0 : 1; }; return r(a) - r(b); });
      rows += '<tr class="pl"><td colspan="' + (fx.length + 1) + '">B안 · ' + esc(fx[R].opp) + '전에서 쉬어 가기 (A안과 다른 선수만)</td></tr>' + diff.slice(0, 10).map(function (n) { return line(B, n, namesB[n], true); }).join(''); }
    // 비교 두 칸
    var same2 = same;
    var lowC = X.XI.map(function (x) { return x.p; }).filter(function (p) { return p.cond != null; }).sort(function (a, b) { return a.cond - b.cond; })[0];
    var issIn = function (M) { return Object.keys(M.incoming).filter(function (n) { return X.iss[n]; }).map(function (n) { return ln(M.incoming[n].p.name); }); };
    var aTxt = '<b>A안</b>' + (lowC ? (lowC.cond >= 90 ? '<span class="g">주전 체력 ' + lowC.cond + '% 이상 · 무리 없어요</span>' : '<span class="w">가장 지친 ' + esc(ln(lowC.name)) + ' 체력 ' + lowC.cond + '%로 ' + fx.length + '경기</span>') : '주전 ' + same + '명이 ' + fx.length + '경기 연속 선발')
      + (function () { var inX = {}; X.XI.forEach(function (x) { inX[cn(x.p.name)] = 1; }); var L = Object.keys(X.iss).filter(function (n) { return !inX[n] && !X.A.incoming[n]; }); return L.length ? '<br><span class="w">출전 불만 ' + L.map(ln).slice(0, 2).map(esc).join(' · ') + ' 계속 벤치</span>' : ''; })();
    var bTxt = B ? '<b>B안</b><span>' + esc(fx[R].opp) + '전에 ' + B.rested.length + '명 쉼 (' + B.rested.map(function (t) { return esc(ln(t.x.p.name)); }).join(' · ') + ')</span>'
      + (fx[R + 1] ? '<br><span class="g">' + esc(fx[R + 1].opp) + '전에 쉬고 나와요</span>' : '') + (issIn(B).length ? '<br><span class="g">' + esc(issIn(B).join(' · ')) + ' 출전 불만 줄일 기회</span>' : '')
      : '<b>B안</b><span>' + (X.best < 0 ? (fx.length === 3 ? '세 경기 모두 중요해서 주전에게 휴식을 주기 어렵겠어요.' : '두 경기 모두 중요해서 주전에게 휴식을 주기 어렵겠어요.') : '이번 ' + fx.length + '경기는 쉬어 갈 이유가 적어요 (지친 주전이 없고 간격도 넉넉해요).') + '</span>';
    var why = B ? (X.cupR ? fx[R].comp + ' 경기' : '앞뒤 간격 ' + (X.gaps[R] != null ? X.gaps[R] + '일' : '짧음')) : '';
    var say = B ? '쉬어 가기 좋은 경기는 <b>' + esc(fx[R].opp) + '전</b>이에요 (' + esc(why) + ').' : '다음 ' + fx.length + '경기는 주전 그대로 가도 괜찮아 보여요.';
    return '<div class="card rt3"><h3>🔄 다음 ' + fx.length + '경기 선발 계획<small>가장 많이 쓴 선발 기준 · 바뀌는 선수만</small></h3><p class="rt3-say">🧑‍💼 ' + say + '</p>'
      + '<table class="rt3-t"><tr><th></th>' + fx.map(function (g, i) { return colHead(d, g, i, R, X.gaps, !!B); }).join('') + '</tr>' + rows + '</table>'
      + '<div class="rt3-vs"><div>' + aTxt + '</div><div>' + bTxt + '</div></div>'
      + '<p class="rt3-ft">못 뛰는 선수는 ✅ 경기 전 확인과 같은 목록이에요. 선발은 FM에서 정해요 · 이 카드는 안내만 해요.</p></div>';
  }
  Y.mods.rot3 = { card: card, _t: { plan: plan, POS2G: POS2G } };
})();
