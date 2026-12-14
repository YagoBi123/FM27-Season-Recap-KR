/* mod-pptab.js — pp-tab-v1 (jacob 12-12 13:20 KST, FM코리아 'FM24 스타일 경기 중 선수 통계' 글 "이런느낌으로 · 포지션 이름 골 어시 xg xa 평점
 * 컨디션 체력" → card 'A + B 둘 다' 13:29 KST; 13:30 "제목줄 끌어서 순서" · 13:31 "항목은 누르면 고를수있게 · 더 여러가지").
 * One compact player stats table, two places:
 *   A  매치센터 › 지금 평점 (표 보기): our side, the other side folded under it; a press on a row opens a small menu
 *      (선수 카드 · 교체 = 야고비, the rest = how to do it in FM; FM takes no outside signal for roles/instructions/shouts/tweaks).
 *   B  FM 위 선수 기록 판 (?overlay=1&pp=1): view only; title strip moves it, the corner resizes it (Yagobi.exe), 3D clips only by default.
 * Columns: 포지션 · 이름 stay first; every stat column can be turned on/off (항목) and dragged along the header row. One setting for
 * both places (localStorage 'yagobi.pp' = { cols: [...keys in order, shown ones], fold: {opp, all} }).
 * Only numbers 야고비 already reads for the 지금 평점 list (no new reads, nothing sent to FM except the existing 교체). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, cleanName = Y.cleanName;
  var KEY = 'yagobi.pp';
  function n0(v) { return v == null || isNaN(v) ? null : +v; }
  function xv(p, k) { var x = p && p.x; if (!x) return null; return x[k] != null ? +x[k] : 0; }   // the game sends only extras above zero
  function pct(a, b) { return b > 0 ? Math.round(a / b * 100) : null; }
  function f2(v) { return v == null ? null : (Math.round(v * 100) / 100).toFixed(2); }
  function f1(v) { return v == null ? null : (Math.round(v * 10) / 10).toFixed(1); }
  // [key, header, full name, group, value(p) → number|null, text(p) → string (optional)]
  var C = [
    ['g', '골', '골', '공격', function (p) { return n0(p.goals); }],
    ['a', '도움', '도움', '패스', function (p) { return n0(p.assists); }],
    ['xg', 'xG', '기대 득점 (xG)', '공격', function (p) { return n0(p.xg); }, function (p) { return f2(n0(p.xg)); }],
    ['xa', 'xA', '기대 도움 (xA)', '패스', function (p) { return n0(p.xa); }, function (p) { return f2(n0(p.xa)); }],
    ['rt', '평점', 'FM 평점', '기본', function (p) { return n0(p.rating); }],
    ['body', '컨디션', '컨디션 (FM 표정 · 오늘 경기력)', '기본', function (p) { return p.body ? 1 : null; }],
    ['cond', '체력', '체력 (남은 %)', '기본', function (p) { return n0(p.cond); }],
    ['sh', '슈팅', '슈팅', '공격', function (p) { return n0(p.shots); }],
    ['sot', '유효', '유효 슈팅', '공격', function (p) { return n0(p.onTarget); }],
    ['ccc', '결정적', '결정적 기회', '공격', function (p) { return xv(p, 'ClearCutChances'); }],
    ['ww', '골대', '골대 맞힘', '공격', function (p) { return xv(p, 'ShotHitWoodwork'); }],
    ['ch', '기회', '기회 창출', '패스', function (p) { return xv(p, 'ChancesCreated'); }],
    ['kp', '키패스', '키패스', '패스', function (p) { return n0(p.keyPasses); }],
    ['ps', '패스', '패스 성공 / 시도', '패스', function (p) { return p.passes ? +p.passes : null; }, function (p) { return p.passes ? (p.passesOk || 0) + '/' + p.passes : null; }],
    ['pp', '패스%', '패스 성공률', '패스', function (p) { return pct(p.passesOk || 0, p.passes); }, function (p) { var v = pct(p.passesOk || 0, p.passes); return v == null ? null : v + '%'; }],
    ['prog', '전진', '전진 패스', '패스', function (p) { return xv(p, 'ProgressivePasses'); }],
    ['f3', '파이널', '파이널 서드 패스', '패스', function (p) { return xv(p, 'OpenPlayFinalThirdPasses'); }],
    ['cr', '크로스', '크로스 성공 / 시도', '패스', function (p) { return xv(p, 'CrossAttempts'); }, function (p) { var t = xv(p, 'CrossAttempts'); return t ? (xv(p, 'CrossesCompleted') || 0) + '/' + t : t == null ? null : '0'; }],
    ['dr', '드리블', '드리블 성공', '기타', function (p) { return n0(p.dribbles); }],
    ['tk', '태클', '태클 성공', '수비', function (p) { return n0(p.tackles); }],
    ['ktk', '핵심 태클', '중요한 태클', '수비', function (p) { return xv(p, 'KeyTackles'); }],
    ['int', '가로채기', '가로채기', '수비', function (p) { return n0(p.interceptions); }],
    ['clr', '걷어내기', '걷어내기', '수비', function (p) { return xv(p, 'Clearances'); }],
    ['blk', '차단', '슈팅 차단', '수비', function (p) { return xv(p, 'ShotsBlockedDefending'); }],
    ['air', '공중볼', '공중볼 이김 / 시도', '수비', function (p) { return xv(p, 'AerialDuelsAttempted'); }, function (p) { var t = xv(p, 'AerialDuelsAttempted'); return t ? (xv(p, 'AerialDuelsCompleted') || 0) + '/' + t : t == null ? null : '0'; }],
    ['kh', '핵심 헤더', '중요한 헤더', '수비', function (p) { return xv(p, 'KeyHeaders'); }],
    ['pw', '볼 획득', '볼 획득', '수비', function (p) { return xv(p, 'PossessionWon'); }],
    ['lost', '볼 잃음', '볼 잃음', '기타', function (p) { return n0(p.lost); }],
    ['fo', '파울', '파울', '기타', function (p) { return n0(p.fouls); }],
    ['fa', '파울 당함', '파울 당함', '기타', function (p) { return xv(p, 'FoulsAgainst'); }],
    ['km', '거리', '뛴 거리 (km)', '기타', function (p) { return n0(p.km); }, function (p) { return f1(n0(p.km)); }],
    ['spr', '스프린트', '스프린트', '기타', function (p) { return xv(p, 'Sprints'); }],
    ['sv', '선방', '선방 (키퍼)', '키퍼', function (p) { return n0(p.saves); }],
    ['svh', '잡은 선방', '잡아낸 선방 (키퍼)', '키퍼', function (p) { return xv(p, 'SavesHeld'); }],
    ['sf', '받은 슈팅', '받은 슈팅 (키퍼)', '키퍼', function (p) { return xv(p, 'ShotsFaced'); }],
    ['con', '실점', '실점 (키퍼)', '키퍼', function (p) { return xv(p, 'Conceded'); }],
    ['err', '실점 실수', '실점으로 이어진 실수', '기타', function (p) { return xv(p, 'GoalMistakes'); }]
  ];
  var BY = {}; C.forEach(function (c) { BY[c[0]] = c; });
  // pp-slim-v1 (오버레이 업그레이드 12-13, jacob picked '선수 기록 판 날씬하게' + 22:36 KST '체력숫자로'): 체력 · 평점 only by default. Goals and
  // assists already show as ⚽ / A beside the name, the team's xG · xA in the line under the table, and FM's body word as a dot beside the name
  // when it is a worry (every row said '보통' before). Every column can still be switched on in 항목.
  var DEF = ['g', 'a', 'cond', 'rt'], DEF_SLIM = ['cond', 'rt'], DEF_OLD = ['g', 'a', 'xg', 'xa', 'rt', 'cond', 'body'];   // cond-body-swap-v1 (jacob 12-13 16:27 KST '체력이랑 컨디션 위치 바꿔'): 체력 before 컨디션
  var GROUPS = ['기본', '공격', '패스', '수비', '키퍼', '기타'];
  function cfg() { var c = Y.loadJson(KEY, null) || {}, cols = (c.cols || DEF).filter(function (k) { return BY[k]; });
    if (!c.sl1 && c.cols) { var oldSet = c.cols.length === DEF_OLD.length && c.cols.every(function (k) { return DEF_OLD.indexOf(k) >= 0; });   /* Fable U2: only the exact old set */ if (oldSet) cols = DEF.slice(); c.cols = cols; c.sl1 = 1; try { Y.saveJson(KEY, c); } catch (e) { } }   /* pp-slim-v1: a saved list that is still the old default (any order) takes the new one, once */
    if (!c.ga1 && c.cols) { if (c.cols.length === DEF_SLIM.length && c.cols.every(function (k, i) { return k === DEF_SLIM[i]; })) cols = DEF.slice(); c.cols = cols; c.ga1 = 1; try { Y.saveJson(KEY, c); } catch (e) { } }   /* pp-ga-def-v1 (Fable FIX-1 on pp-marks-v2): no G/A marks by names any more → the untouched slim default takes 골·도움 columns, once */
    if (!c.sw1 && c.cols) { var ib = cols.indexOf('body'), ic = cols.indexOf('cond'); if (ib >= 0 && ic === ib + 1) { cols[ib] = 'cond'; cols[ic] = 'body'; } c.cols = cols; c.sw1 = 1; try { Y.saveJson(KEY, c); } catch (e) { } }   /* cond-body-swap-v1: a saved order with 컨디션 right before 체력 swaps once */ return { cols: cols.length ? cols : DEF.slice(), fold: c.fold || {}, look: c.look === 'b' ? 'b' : 'a' }; }
  function save(c) { Y.saveJson(KEY, { cols: c.cols, fold: c.fold, sw1: 1, sl1: 1, ga1: 1, look: c.look === 'b' ? 'b' : 'a' }); }   // pp-look-v1 (jacob 12-13 'b로도 바꿀수있게'): look a = 먹빛 표 (default) · b = 중계 그래픽

  // FM-style position codes (the mockup jacob picked)
  var POS = { GK: 'GK', SW: 'SW', CB: 'DC', LB: 'DL', RB: 'DR', LWB: 'WBL', RWB: 'WBR', CDM: 'DM', CM: 'MC', LM: 'ML', RM: 'MR', CAM: 'AMC', LW: 'AML', RW: 'AMR', ST: 'ST' };
  // 컨디션 = FM's own body-language word; colour from the word (Korean or English game text)
  function bodyTone(t) { t = String(t || ''); if (/부진|나쁨|좋지 않|형편|poor|bad|awful|불만|불안|화남|화가|분노|짜증|실망|위축|긴장|겁|unhappy|nervous|angry|frustrat|annoy|anxious|subdued/i.test(t)) return 'bad';   /* Fable S-2 (12-14): negatives first ('불만족', 'unhappy'), no bare '화' */ if (/좋음|훌륭|뛰어|good|excellent|great/i.test(t)) return 'ok';   /* cond-live-v1: FM's one-word performance (the negative first: '매우 좋지 않음' holds 좋) */ if (/의욕|자신|좋아|집중|침착|당당|기뻐|만족|motivat|confident|focus|happy|calm|delight/i.test(t)) return 'ok'; if (/불안|화|분노|짜증|실망|위축|긴장|겁|nervous|angry|frustrat|annoy|anxious|subdued/i.test(t)) return 'bad'; if (/지쳐|피곤|답답|힘들|무기력|tired|fatigu|jaded|listless/i.test(t)) return 'warn'; return ''; }
  function rtCls(r) { return r == null ? '' : r >= 7.5 ? 'hi' : r >= 7 ? 'ok' : r < 6.5 ? 'lo' : ''; }   // cons-rt-v1 bands (7.5 · 7.0 · 6.5), same as every other screen
  function ftCls(v) { return v == null ? '' : v <= 65 ? 'r' : v <= 72 ? 'o' : v <= 80 ? 'y' : ''; }   // the 지금 평점 list's 체력 bands

  function cell(k, p, d, live) {
    var c = BY[k], v = c[4](p), z = '<span class="z">–</span>';
    if (k === 'rt') return '<td class="c-rt"><span class="pp-rt ' + rtCls(v) + (v != null && v >= 8 ? ' r8' : '') + (v != null ? ' fr' + (v < 6 ? 0 : v < 7 ? 6 : v < 8 ? 7 : 8) : '') + '">' + (v != null ? f1(v) : '–') + '</span></td>';
    if (k === 'body') { var t = String(p.body || p.perf || ''), tn = bodyTone(t); return '<td class="c-body">' + (t ? '<span class="pp-bl ' + tn + '" title="' + esc(p.body ? 'FM 표정: ' + p.body : 'FM이 보는 오늘 경기력: ' + t) + (p.bodyCh ? ' · ' + esc(p.bodyCh) : '') + '"><i></i>' + esc(t.length > 6 ? t.slice(0, 6) + '…' : t) + '</span>' : z) + '</td>'; }
    if (k === 'cond') { if (v == null) return '<td class="c-cond">' + z + '</td>'; var dd = null; try { dd = live && !p._gone && Y.mcCondDrop ? Y.mcCondDrop(d, p, v) : null; } catch (e) { } return '<td class="c-cond"><span class="pp-ft ' + ftCls(v) + ' fq' + (v >= 82 ? 'g' : v >= 75 ? 'l' : v >= 65 ? 'y' : v >= 55 ? 'o' : 'r') + '" title="체력 ' + v + '%' + (dd > 0 ? ' · 이 경기에서 ' + dd + '% 떨어짐' : '') + '"><b>' + v + '</b></span></td>'; }   /* ft-nodd-v1 (jacob 12-13 16:30 KST '체력빠진표시는 안나와도될듯'): no ▼ mark; the drop stays in the hover title */   // ft-nobar-v1 (jacob 12-13 16:26 KST '막대그래프는 없게'): number (coloured by level) + ▼ drop only
    var tx = c[5] ? c[5](p) : v != null ? String(Math.round(v * 100) / 100) : null;
    if (tx == null || tx === '0' || tx === '0.00' || tx === '0.0') return '<td>' + z + '</td>';   // pp-zero-v1 (jacob 12-13 18:12 KST '0이면 -이렇게'): an empty count reads as – (ratios like 0/3 stay)
    return '<td' + (v === 0 ? ' class="zv"' : '') + '>' + esc(tx) + '</td>';
  }
  // pp-name-v3 (PC 8e1: web board 'Dael F...' while in-FM showed 'Fry'): Y.lastName is not on every page, so fall back to the last word
  function ppLast(n) { n = cleanName(n || ''); try { if (Y.lastName) return Y.lastName(n); } catch (e) { } var w = n.trim().split(/\s+/); return w[w.length - 1] || n; }
  function nameCell(p, dot) {
    var ic = '';   // pp-marks-v2 (jacob 12-14 'g나 a ... 골 도움 칸있어서 저거없어도될듯' + '대신 카드랑 부상만 나오게'): next to the name only card + ✚, never G/A (even with the 골/도움 columns off)
    if (p.red) ic += '<i class="pp-rc" title="퇴장"></i>'; else if (p.yellow) ic += '<i class="pp-yc" title="경고"></i>';
    if (p._inj && !p._gone) ic += '<i class="pp-inj" title="부상">✚</i>';
    /* pp-marks-v2: the old 컨디션-worry dot is gone too (card + injury only) */
    var sub = ''; try { var x = p.x || {}, mt = p._gone ? (p.off != null ? p.off : x.MatchTime) : p._came ? (p.on != null ? p.on : x.MatchTime) : null; if (mt != null && !isNaN(mt) && (p._gone || p._came)) sub = '<i class="pp-sb ' + (p._gone ? 'off' : 'on') + '" title="' + Math.round(+mt) + '분 ' + (p._gone ? '교체 아웃' : '투입') + '">' + (p._gone ? '↓' : '↑') + Math.round(+mt) + '\'</i>'; } catch (e) { }
    return '<td class="c-nm"><span class="pp-nw">' + (p.no != null && p.no !== '' ? '<u>' + p.no + '</u>' : '') + '<b>' + esc(ppLast(p.name)) + '</b>' + (ic || sub ? '<span class="pp-mks">' + ic + sub + '</span>' : '') + '</span></td>';   // nm-fix-v1: name cell is a fixed box; marks keep their place, the name is cut with '…'
  }
  function lineOf(c) { c = String(c || ''); return c === 'GK' ? 0 : /^(DM|M[CLR]?)$/.test(c) ? 2 : /^(D|WB|SW)/.test(c) ? 1 : /^(AM|ST|F)/.test(c) ? 3 : null; }
  function posOf(p) { var b = ''; try { b = Y.mcBitPos(p) || p._ps || ''; } catch (e) { b = p._ps || ''; } return POS[b] || b || ''; }
  // the table for one side; opts: { live, menu (rows answer a press), ov (overlay: men taken off left out) }
  function table(d, list, opts) {
    opts = opts || {}; var c = cfg(), cols = opts.ov ? c.cols.slice(0, OV_MAX) : c.cols, O = null, SB = opts.ov && opts.mine ? opts.sb : null;   // pp-sub-v1: our rows over FM take a press (교체) when 실험 기능 is on   // the panel over FM keeps to OV_MAX stat columns (wider would run off the window)
    try { O = Y.mcOrder(list || [], 16, d); } catch (e) { O = { men: (list || []).slice() }; }
    var men = (O.men || []).filter(function (p) { return p && p.name && !(opts.ov && p._gone); });
    if (!men.length) return '<p class="pp-none">FM이 선수 기록을 보여 주면 여기에 나와요.</p>';
    if (cols.indexOf('body') >= 0 && !men.some(function (p) { return p.body || p.perf; })) cols = cols.filter(function (k) { return k !== 'body'; });   // body-skip-v1 (PC 222 B3): no FM word for anyone yet (first match after a load) → no column of dashes
    var best = null, bi = -1; men.forEach(function (p, i) { var r = n0(p.rating); if (r != null && !p._gone && (best == null || r > best)) { best = r; bi = i; } });   // pp-look-v1 B: the best player's row is marked, the lines (GK · 수비 · 미드 · 공격) get a thin rule between them
    var head = '<tr><th class="c-pos">포지션</th><th class="c-nm">이름</th>' + cols.map(function (k) { return '<th data-ppcol="' + k + '" title="' + esc(BY[k][2]) + ' · 끌어서 순서 바꾸기">' + esc(BY[k][1]) + '</th>'; }).join('') + '</tr>';
    var lastG = null;
    var rows = men.map(function (p, i) {
      var g = lineOf(posOf(p)), sep = i > 0 && g != null && lastG != null && g !== lastG; if (g != null) lastG = g;
      return '<tr class="' + (p._gone ? 'gone' : '') + (p._came ? ' came' : '') + (i === bi && men.length > 2 ? ' best' : '') + (sep ? ' gsep' : '') + '"' + (opts.menu ? ' data-ppman="' + esc(cleanName(p.name)) + '"' : '') + (SB ? SB.rowAttr(p) : '') + '><td class="c-pos">' + esc(posOf(p)) + '</td>' + (SB ? nameCell(p, cols.indexOf('body') < 0).replace(/<\/td>$/, SB.rowTag(p) + '</td>') : nameCell(p, cols.indexOf('body') < 0)) + cols.map(function (k) { return cell(k, p, d, opts.live); }).join('') + '</tr>' + (SB ? SB.after(p, cols.length + 2, d) : '');
    }).join('');
    return '<table class="pp-t"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table>';
  }
  function picker(ov) {
    var c = cfg(), on = {}; c.cols.forEach(function (k) { on[k] = 1; });
    return '<div class="pp-pick"><div class="pp-pkh"><b>보일 항목</b><small>' + c.cols.length + '개 켜짐 · 제목 줄을 끌면 순서가 바뀌어요' + (ov || c.cols.length > OV_MAX ? ' · FM 위 판에는 앞의 ' + OV_MAX + '개까지' : '') + '</small><span class="pp-lk"><button type="button" data-pplook="a" class="' + (c.look === 'b' ? '' : 'on') + '">먹빛 표</button><button type="button" data-pplook="b" class="' + (c.look === 'b' ? 'on' : '') + '">중계 그래픽</button></span><button type="button" data-ppdef="1">기본으로</button><button type="button" data-pppick="0">닫기</button></div>'
      + GROUPS.map(function (g) { var L = C.filter(function (x) { return x[3] === g; }); return '<div class="pp-pkg"><h6>' + g + '</h6>' + L.map(function (x) { return '<label class="' + (on[x[0]] ? 'on' : '') + '"><input type="checkbox" data-ppon="' + x[0] + '"' + (on[x[0]] ? ' checked' : '') + '>' + esc(x[2]) + '</label>'; }).join('') + '</div>'; }).join('') + '</div>';
  }
  var S = { pick: false }, OV_MAX = 12;
  // pp-mk-v1: one quiet line under the table over FM: the team's xG · xA, and for our side the substitutions FM still allows (when known)
  function foot(list, m) {
    var xg = 0, xa = 0, any = false; (list || []).forEach(function (p) { if (!p) return; var g = numOf(p, 'xg'), a = numOf(p, 'xa'); if (g != null) { xg += g; any = true; } if (a != null) { xa += a; any = true; } });
    var subs = m && m.qsSubs != null && !isNaN(+m.qsSubs) ? +m.qsSubs : null;
    if (!any && subs == null) return '';
    return '<div class="pp-foot">' + (any ? '팀 xG <b>' + xg.toFixed(2) + '</b><i>·</i>xA <b>' + xa.toFixed(2) + '</b>' : '') + (any && subs != null ? '<span></span>' : '') + (subs != null ? '교체 <b>' + subs + '명</b> 남음' : '') + '</div>';
  }
  function numOf(p, k) { var v = k === 'xg' ? (p.xg != null ? p.xg : p.x && p.x.ExpectedGoals) : (p.xa != null ? p.xa : p.x && p.x.ExpectedAssists); v = v == null || v === '' ? null : +v; return v == null || isNaN(v) ? null : v; }
  function sideHtml(d, m, mineHome, opts) {
    opts = opts || {};
    var c = cfg(), mine = (mineHome ? m.hMen : m.aMen) || [], theirs = (mineHome ? m.aMen : m.hMen) || [], opp = mineHome ? m.away : m.home, us = mineHome ? m.home : m.away;
    var oppOpen = !!c.fold.opp;
    return '<div class="ppt' + (opts.ov ? ' ppt-ov' : '') + '">'
      + (S.pick ? picker(opts.ov) : '')
      + (opts.ov && (S.pick || oppOpen) ? '' : '<div class="pp-wrap">' + table(d, mine, { live: opts.live, menu: !opts.ov && opts.live, ov: opts.ov, mine: 1, sb: opts.sb }) + '</div>' + (opts.ov ? foot(mine, m) : ''))   // over FM: one table at a time (the window stays under FM's height), the list hides it while picking
      + (theirs.length ? '<div class="pp-opp"><button type="button" class="pp-oh" data-ppopp="1"><span>' + esc(opp || '상대 팀') + '</span><small>선수 기록</small><em>' + (oppOpen ? (opts.ov ? '◂ 우리 팀' : '▾ 접기') : opts.ov ? '▸ 보기' : '▸ 펼치기') + '</em></button>'
        + (oppOpen && !(opts.ov && S.pick) ? '<div class="pp-wrap">' + table(d, theirs, { live: opts.live, ov: opts.ov }) + '</div>' + (opts.ov ? foot(theirs, null) : '') : '') + '</div>' : '')
      + '</div>';
  }
  // ── A: 매치센터 › 지금 평점, 표 보기 ──
  function deskHtml(d, m, mineHome) { css(); if (fourOn()) return deskFour(d, m, mineHome); return '<div class="pp-tools"><button type="button" class="pp-bt" data-pppick="' + (S.pick ? 0 : 1) + '">항목 ' + (S.pick ? '▴' : '▾') + '</button><small>선수를 누르면 선수 카드</small></div>' + sideHtml(d, m, mineHome, { live: m.live && !m.done }); }

  // row menu (A): what 야고비 can do itself, and what only FM can do (with where to find it in FM)
  var FMONLY = [
    ['선수 교체', 'FM 경기 화면 아래 「교체」 · 나갈 선수와 들어갈 선수를 고르고 「확인」'],   // subs-fm-only-v1
    ['역할 바꾸기', 'FM 경기 화면에서 이 선수를 누르고 「역할」 · 포지션을 바꿔요'],
    ['선수 지침', 'FM에서 선수를 누르고 「선수 지침」 · 태클 · 압박 같은 걸 바꿔요'],
    ['터치라인 외침', 'FM 경기 화면 위쪽 「외침」 · 선수를 누른 뒤 고르면 그 선수에게만'],
    ['전술 조정', 'FM 경기 화면 위쪽 「전술 조정」 · 템포 · 라인 높이 같은 팀 단위 조정']
  ];
  // subs-fm-only-v1 (jacob 12-14 21:36 KST "선수교체기능은 넣지말자 · 그런거는 에펨 원래기능쓰는걸로"): the pp board is view-only; no 선수 교체 row,
  // mod-ppsub.js never loads, whatever 🧪 경기 중 FM 조작 says (code kept)
  var SUBS_FM_ONLY = true;
  function closeMenu() { var o = document.getElementById('ppMenu'); if (o) o.remove(); }
  function openMenu(row) {
    closeMenu();
    var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match; if (!m) return;
    var name = row.getAttribute('data-ppman'), mh = m.mineHome != null ? !!m.mineHome : m.home === d.club, p = ((mh ? m.hMen : m.aMen) || []).filter(function (x) { return x && cleanName(x.name) === name; })[0]; if (!p) return;
    var lab = false;   // no-fm-cmd-v1
    var stop = String(m.playing) === 'False', subs = Y.mods && Y.mods.subs, can = lab && subs && subs.pick && !p._gone && !p.red;
    var subNote = !lab ? '' : stop ? 'FM이 멈춰 있어요 · 경기를 다시 진행한 뒤 눌러 주세요' : p._gone ? '이미 나간 선수예요' : '';
    var box = document.createElement('div'); box.id = 'ppMenu'; box.className = 'pp-menu';
    box.innerHTML = '<div class="pp-mw"><b>' + esc(p.name) + '</b><small>' + esc([posOf(p), p.rating != null ? '평점 ' + f1(+p.rating) : '', p.cond != null ? '체력 ' + p.cond : '', p.body || ''].filter(Boolean).join(' · ')) + '</small></div>'
      + '<button type="button" class="pp-mr" data-ppcard="' + esc(p.name) + '"><span>선수 카드 · 오늘 기록</span><i class="ok">야고비</i></button>'
      // no-fm-cmd-v1 (Fable FIX-1): no 선수 교체 row and no note pointing at the removed lab setting; subs are made in FM
      + FMONLY.map(function (x) { return '<button type="button" class="pp-mr fm" data-ppfm="' + esc(x[1]) + '"><span>' + esc(x[0]) + '</span><i>FM에서</i></button>'; }).join('')
      + '<p class="pp-mn pp-mfm" hidden></p>';
    document.body.appendChild(box);
    var r = row.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, x = Math.min(window.innerWidth - w - 8, Math.max(8, r.left + 160)), y = r.top; if (y + h > window.innerHeight - 8) y = Math.max(8, window.innerHeight - h - 8);
    box.style.left = x + 'px'; box.style.top = y + 'px'; box.__row = row;
  }
  // ── header drag (both places) ──
  var DR = null;
  document.addEventListener('pointerdown', function (e) {
    var th = e.target.closest && e.target.closest('.ppt th[data-ppcol]'); if (!th || e.button !== 0) return;
    var tr = th.parentNode; DR = { k: th.getAttribute('data-ppcol'), tr: tr, x: e.clientX, moved: false, to: null }; try { th.setPointerCapture(e.pointerId); } catch (er) { }
    e.preventDefault();
  });
  document.addEventListener('pointermove', function (e) {
    if (!DR) return; if (!DR.moved && Math.abs(e.clientX - DR.x) < 6) return; DR.moved = true;
    var ths = [].slice.call(DR.tr.querySelectorAll('th[data-ppcol]')), to = null;
    ths.forEach(function (t) { var r = t.getBoundingClientRect(); t.classList.remove('pp-dl', 'pp-dr'); if (e.clientX >= r.left && e.clientX < r.right) { var before = e.clientX < r.left + r.width / 2; to = { k: t.getAttribute('data-ppcol'), before: before }; t.classList.add(before ? 'pp-dl' : 'pp-dr'); } });
    DR.to = to; DR.tr.classList.add('pp-drag');
  });
  document.addEventListener('pointerup', function () {
    if (!DR) return; var D = DR; DR = null; try { D.tr.classList.remove('pp-drag'); [].forEach.call(D.tr.querySelectorAll('.pp-dl,.pp-dr'), function (t) { t.classList.remove('pp-dl', 'pp-dr'); }); } catch (e) { }
    if (!D.moved || !D.to || D.to.k === D.k) return;
    var c = cfg(), L = c.cols.filter(function (k) { return k !== D.k; }), i = L.indexOf(D.to.k); if (i < 0) return; L.splice(D.to.before ? i : i + 1, 0, D.k); c.cols = L; save(c); redraw();
  });
  function redraw() { try { if (/[?&]overlay=1/.test(location.search)) { if (Y.ppOvRedraw) Y.ppOvRedraw(); } else Y.rerender(); } catch (e) { } }
  document.addEventListener('change', function (e) {
    var b = e.target.closest && e.target.closest('[data-ppon]'); if (!b) return;
    var c = cfg(), k = b.getAttribute('data-ppon'); c.cols = c.cols.filter(function (x) { return x !== k; }); if (b.checked) c.cols.push(k); if (!c.cols.length) c.cols = ['rt']; save(c); redraw();
  });
  document.addEventListener('click', function (e) {
    var t = e.target, b;
    if ((b = t.closest && t.closest('[data-pppick]'))) { e.preventDefault(); S.pick = b.getAttribute('data-pppick') === '1'; redraw(); return; }
    if ((b = t.closest && t.closest('[data-pplook]'))) { e.preventDefault(); var cl = cfg(); cl.look = b.getAttribute('data-pplook') === 'b' ? 'b' : 'a'; save(cl); redraw(); return; }   // pp-look-v1
    if ((b = t.closest && t.closest('[data-ppdef]'))) { e.preventDefault(); var c0 = cfg(); c0.cols = DEF.slice(); save(c0); redraw(); return; }
    if ((b = t.closest && t.closest('[data-ppopp]'))) { e.preventDefault(); var c1 = cfg(); c1.fold.opp = !c1.fold.opp; save(c1); redraw(); return; }
    if ((b = t.closest && t.closest('[data-ppoff]'))) { e.preventDefault(); try { var oc = JSON.parse(localStorage.getItem('yagobi.overlay') || '{}') || {}; oc.pp = false; localStorage.setItem('yagobi.overlay', JSON.stringify(oc)); } catch (er) { } OV.sent = 'ov:hide'; try { window.chrome.webview.postMessage('ov:hide'); } catch (er) { } return; }   // pp-on-v1 FIX-P2: ✕ turns the panel off (same switch as 설정)
    if ((b = t.closest && t.closest('[data-ppall]'))) { e.preventDefault(); var c2 = cfg(); c2.fold.all = !c2.fold.all; save(c2); redraw(); return; }
    var mn = document.getElementById('ppMenu');
    if (mn && t.closest && t.closest('#ppMenu')) {
      if ((b = t.closest('[data-ppfm]'))) { var q = mn.querySelector('.pp-mfm'); q.hidden = false; q.textContent = b.getAttribute('data-ppfm'); return; }
      if ((b = t.closest('[data-ppsub]')) && !b.disabled) { var row = mn.__row, who = b.getAttribute('data-ppsub'); closeMenu(); setTimeout(function () { try { var su = Y.mods.subs, d = Y.state.data, m = d.liveMatch.match; if (!su._state.ctx) su._state.ctx = su.ctx(d, m, m.mineHome != null ? !!m.mineHome : m.home === d.club); var el = document.createElement('div'); el.setAttribute('data-man', who); el.getBoundingClientRect = function () { return row.getBoundingClientRect(); }; su.pick(el); } catch (er) { } }, 0); return; }   // after every click handler: the bench picker's own outside-click close must not catch this click
      if ((b = t.closest('[data-ppcard]'))) { var row2 = mn.__row, who2 = b.getAttribute('data-ppcard'); closeMenu(); setTimeout(function () { try { Y.mcCardOpen(who2, row2); } catch (er) { } }, 0); return; }
      return;
    }
    if (mn) closeMenu();
    if ((b = t.closest && t.closest('.ppt tr[data-ppman]'))) { e.preventDefault(); e.stopPropagation(); openMenu(b); }
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeMenu(); if (S.pick) { S.pick = false; redraw(); } } });

  // ── B: FM 위 선수 기록 판 ──
  // show: the host page decided (3D clip / whole match per 보이는 때); send: hostMessage
  var OV = { sent: '', hot: '' };
  // pp-sub-v1: mod-ppsub.js (교체 from this panel) loads only in the panel's window, with 🧪 경기 중 FM 조작 on, during our live match
  function sbOn(d) {
    if (!/[?&]pp=1/.test(location.search)) return null; return null;   // no-fm-cmd-v1: no 교체 from this panel
    var X = Y.mods && Y.mods.ppsub; if (!X) { if (Y.loadMod) Y.loadMod('ppsub', redraw); return null; }
    try { return X.on(d) ? X : null; } catch (e) { return null; }
  }
  function ovTick(d, show, send, inf, mg) {   // pp-merge-v1: inf = the info board's html (A card on top · B line in the head), from the host page
    css();
    var root = document.getElementById('ovRoot'); if (!root) { root = document.createElement('div'); root.id = 'ovRoot'; document.body.appendChild(root); }
    var r4 = fourOn(); if (!r4) root.className = 'ppwin' + (cfg().look === 'b' ? ' pp-b' : '') + (inf ? ' pp-mg pp-mg-' + (mg === 'line' ? 'l' : 'c') : '');   // pp-look-v1 · pp-merge-v1
    var m = d && d.liveMatch && d.liveMatch.match;
    // One gate for both teams and the substitution tab, including a direct redraw.
    // deskHtml (Match Centre) does not pass through this overlay-only path.
    if (show && m && Y.ppAside && Y.ppAside(d)) show = false;
    if (!show || !m) { OV.hot = ''; if (OV.sent !== 'ov:hide') { OV.sent = 'ov:hide'; send('ov:hide'); } return; }
    if (r4) return overlayFour(root, d, m, send, inf, mg);
    if (root._four) root._four = null;
    var SB = sbOn(d);   // pp-sub-v1
    var mh = m.mineHome != null ? !!m.mineHome : m.home === d.club, c = cfg(), us = (mh ? !c.fold.opp : c.fold.opp) ? m.home : m.away;   // the title names the team whose table is shown
    var pc = c.fold.opp ? null : clubTone(d.color || '#7a1f2b');   // Fable 616 FIX-P1: ink or white text by brightness; very dark colours lifted so the edge/plate still shows
    root.style.setProperty('--ppc', pc ? pc.c : '#3a3a3a'); root.style.setProperty('--ppt', pc ? pc.t : '#ededed'); root.style.setProperty('--ppr', pc ? pc.r : '#3a3a3a');
    root.classList.toggle('pp-nar', (window.innerWidth || 999) < 360);   root.classList.toggle('pp-sl', c.cols.length <= 3 && !c.fold.opp);   // pp-slim-v1: few columns → the title line keeps to the table's width (no '선수 기록' label, long club names cut)   // FIX-P2: a narrowed window drops the '선수 기록' label   // pp-mk-v1 (jacob 12-13 17:21 KST picked A 먹빛 정돈): the club strip on the left, like every window of the overlay set
    var mn = m.time ? String(m.time).split(':')[0] : '';
    var html = (inf ? '<div class="pp-info">' + inf + '</div>' : '') + '<div class="pp-hd"><span class="pp-grab" title="끌어서 옮기기 · 끝이나 모서리를 끌면 크기"><small class="pp-lb">선수 기록</small><b><span>' + esc(us || '') + '</span></b>' + (mn ? '<span class="pp-min">' + esc(mn) + '′</span>' : '') + '</span><span class="pp-btns">' + (SB ? SB.tabBtn() : '') + '<button type="button" data-pppick="' + (S.pick ? 0 : 1) + '">항목</button><button type="button" data-ppall="1" title="' + (c.fold.all ? '펼치기' : '접기') + '">' + (c.fold.all ? '+' : '–') + '</button>' + (function () { try { return window.YG && window.YG.ovGear ? window.YG.ovGear('pp', 'pp-gear') : ''; } catch (e) { return ''; } })() + '<button type="button" data-ppoff="1" title="끄기 · 다시 켜기: 설정 › 경기 볼 때 › 선수 기록 판">✕</button></span></div>'
      + (c.fold.all ? '' : SB && SB.tabOn() ? SB.body(d) + SB.status() : sideHtml(d, m, mh, { live: true, ov: true, sb: SB }) + (SB ? SB.status() : ''));   // pp-sub-v1: 「교체」 tab = two columns instead of the table
    if (root.__h !== html) { root.__h = html; root.innerHTML = html; }
    var w = Math.ceil(root.offsetWidth), h = Math.ceil(root.offsetHeight), msg = 'ov:show:' + Math.max(240, w) + 'x' + Math.max(32, h);
    if (msg !== OV.sent) { OV.sent = msg; send(msg); }
    // the parts that take the mouse (everything else lets clicks through to FM): title strip, buttons, header rows, the 항목 list, the opponent bar
    var R = [], add = function (el) { if (!el) return; var r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0) R.push([Math.round(r.left), Math.round(r.top), Math.ceil(r.width), Math.ceil(r.height)].join(':')); };
    add(root.querySelector('.pp-info')); add(root.querySelector('.pp-hd')); if (root.scrollHeight > root.clientHeight + 2) add(root);   /* ov-edge-v1: a shortened panel scrolls with the wheel */ if (SB) SB.hot(root, add); [].forEach.call(root.querySelectorAll(SB ? '.pp-opp .pp-t thead' : '.pp-t thead'), add);   /* pp-sub-v1: our whole table takes the mouse (its header with it) */ add(root.querySelector('.pp-pick')); add(root.querySelector('.pp-oh'));
    var hm = 'ov:hot:' + R.slice(0, 8).join(';'); if (hm !== OV.hot) { OV.hot = hm; send(hm); }
  }
  document.addEventListener('pointerdown', function (e) { if (!/[?&]pp=1/.test(location.search)) return; var g = e.target.closest && e.target.closest('.pp-grab'); if (!g || e.button !== 0) return; try { window.chrome.webview.postMessage('ov:grab'); } catch (er) { } });

  function clubTone(h) {
    var m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(String(h || '').trim()); if (!m) return { c: '#7a1f2b', t: '#fff', r: '#7a1f2b' };
    var x = m[1].length === 3 ? m[1].replace(/./g, '$&$&') : m[1], R = parseInt(x.slice(0, 2), 16), G = parseInt(x.slice(2, 4), 16), B = parseInt(x.slice(4, 6), 16);
    var L = function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }, lum = .2126 * L(R) + .7152 * L(G) + .0722 * L(B);
    if (lum < .02) { var k = function (v) { return Math.round(v + (110 - v) * .6); }; R = k(R); G = k(G); B = k(B); lum = .2126 * L(R) + .7152 * L(G) + .0722 * L(B); }   // near-black clubs: lift toward grey so it parts from the #141414 ground
    var c = '#' + [R, G, B].map(function (v) { return ('0' + v.toString(16)).slice(-2); }).join(''), mx = Math.max(R, G, B), mn = Math.min(R, G, B), amb = mx > 150 && R >= G && G > B && (R - B) > 90 && mx - mn > 80;
    return { c: c, t: lum > .30 ? '#14100a' : '#fff', r: amb ? '#5a5a5a' : c };   // R-4: amber-like clubs keep grey rules so the amber highlights stay apart
  }

  // fotmob4 — one shadow tree per surface. The match centre morphs the surrounding
  // HTML on every poll, so keep the live rows out of the host's string diff.
  function fourOn() {
    try { return localStorage.getItem('yagobi.opta4') !== '0' && !!window.customElements; }
    catch (e) { return !!window.customElements; }
  }
  var desk4, deskView, G4 = ['골키퍼', '수비', '미드필드', '공격', '포지션 미확인', '교체되어 나감'];
  var css4 = `
    :host{display:block;color-scheme:dark;text-align:left;letter-spacing:normal;min-width:0;max-width:100%;font-family:inherit}
    *{box-sizing:border-box;min-width:0} [hidden]{display:none!important}
    .panel{container-type:inline-size;display:flex;flex-direction:column;color:#eef1f5;background:rgba(22,22,24,.97);font-size:12.5px;font-weight:500;font-variant-numeric:tabular-nums;line-height:1.2;border:1px solid #ffffff12;border-radius:16px;overflow:hidden;user-select:none}
    button{font:inherit;color:inherit;cursor:pointer;padding:0;background:none;border:0;text-align:inherit}
    button:focus-visible{outline:2px solid #2ee6c5;outline-offset:-2px}
    small,button,span,b{font-variant-numeric:tabular-nums}b{font-weight:720}
    small,.minor,.extra,.cap,.ticker,.badges,.tools,.tabs,.pod,.usage,.scorers{font-size:11px}
    .cut,.scorers span,.extra,.badges,.pod b,.ticker span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    .header{flex:none;padding:9px 12px 7px;background:linear-gradient(135deg,var(--club),transparent 66%)}
    :host([ov]) .header{cursor:move}
    .score,.scorers,.pod,.chip,.tabs,.group,.row,.extra,.usage,.ticker,.line,.tools,.config,.out{display:flex;align-items:center;gap:7px}
    .score,.club,.rating,.pill,.avatar,.mark,.dots{flex:none}
    .club,.avatar{position:relative;display:grid;place-items:center;border-radius:50%;font-size:11px;font-weight:850}
    .club{width:26px;height:26px;background:var(--badge);color:#fff;border:2px solid var(--trim,#ffffffaa);text-shadow:0 1px 3px #000}
    .avatar{width:30px;height:30px;background:radial-gradient(ellipse at 50% 20%,var(--badge),#270e18);border:1px solid #ffffff30;color:#f4d9a0}
    .club img,.avatar img{position:absolute;width:100%;height:100%;object-fit:cover;background:#202022;border-radius:50%}
    .club:has(img:not([hidden])){background:none;border:none;color:transparent}
    .club img{object-fit:contain;background:none;border-radius:0}
    .avatar u{position:absolute;right:-4px;bottom:-3px;padding:0 3px;text-decoration:none;border-radius:6px;background:#111;color:#ddd;font-weight:650;font-size:11px}
    .score strong{flex:none;font-size:20px;font-weight:850;letter-spacing:-.02em}
    .score .them{color:#cfcfcf;font-weight:600}.pill{font-size:11px;font-weight:800;border-radius:15px;padding:3px 8px;background:#1ec85324;color:#47de7a;margin-left:auto}
    .pill.live:before{content:"";display:inline-block;width:6px;height:6px;background:#ff4d4d;vertical-align:1px;border-radius:50%;margin-right:5px}
    .scorers,.usage,.group,.config{justify-content:space-between}.scorers{color:#dedede;margin-top:4px}
    .mom{display:block;width:100%;height:26px;margin-top:6px}
    .pod{padding:7px 10px;border-top:1px solid #262626;gap:5px;flex:none}
    .chip{display:grid;grid-template-columns:24px 1fr auto;grid-template-rows:14px 16px;background:#202022;flex:1;padding:5px;border-radius:10px;gap:1px 4px;color:#a9a9ae}.chip .avatar{grid-row:1/3}.chip b{grid-column:2/4}.chip .rating{grid-column:3;padding:1px 0}.chip .star:after{top:0;left:-16px;border:0}.marker .star:after{top:-11px;right:-5px}
    .pod b{display:block;font-size:11.5px;color:#eef1f5}.pod .avatar{width:23px;height:23px}
    .chip .rating{margin-left:auto;width:26px;font-size:11px}
    .tabs{padding:4px 10px 7px;gap:4px;flex:none}
    .tabs button,.tools button,.config button{font-weight:650;white-space:nowrap;border-radius:14px;color:#cfcfd3;background:#2a2a2c;padding:4px 8px}
    .tabs button[aria-pressed="true"],.tools button.on,.config button:hover{background:#fff;color:#111}
    .tools{margin-left:auto;gap:3px}.tools button{padding:4px 6px}
    .tabs button:hover,.tools button:hover{filter:brightness(1.3)}
    .tabs.fold{padding-top:6px}.tabs.fold .nav{display:none}
    .body,.picker{overflow:auto;scrollbar-width:thin;scrollbar-color:#505057 transparent;overscroll-behavior:contain}
    .group{padding:4px 12px 3px;background:#1c1c1e;font-weight:780;letter-spacing:.05em;font-size:11px;color:#a2a2a8}
    .group small{letter-spacing:0;font-weight:550}.row{gap:8px;min-height:40px;padding:5px 12px;border-top:1px solid #252527;width:100%}
    .row:hover,.entry.expanded{background:#1e1e21}.row:disabled{cursor:default}.card{font-size:11px;color:#9ac0ff;padding:4px 8px;text-align:center}
    .entry.off{opacity:.6}.entry.off:hover,.entry.off.expanded{opacity:1}
    .name{flex:1}.line{gap:4px}.minor{display:block;color:#a0a0a7;margin-top:1px}.badges{flex:none;max-width:60%}
    .badges span,.stamp{display:inline-block;border-radius:6px;padding:1px 4px;background:#173d24;color:#7fe0a0;font-weight:760}
    .badges span+span{margin-left:2px}.badges .a,.sub{background:#1d2c45;color:#8ab4ff}
    .badges .y,.yellow{background:#433a12;color:#f5c518}.badges .r,.red,.badges .down{background:#3d1717;color:#ff8a8a}
    .spark{width:34px;height:16px;flex:none}.ring{position:relative;flex:none;width:25px;height:25px;display:grid;place-items:center;font-size:11px;font-weight:750}
    .ring svg{position:absolute;inset:0;width:100%;height:100%}
    .rating{display:block;text-align:center;width:34px;color:#fff;border-radius:7px;padding:3px 0;font-size:12px;font-weight:850;position:relative}
    .star:after{content:"★";position:absolute;background:#2f6fed;color:#fff;top:-7px;right:-6px;border-radius:50%;font-size:11px;width:14px;height:14px;line-height:14px;border:1px solid #161618}
    .detail{display:flex;gap:4px;padding:0 12px 7px 47px}.detail span{flex:1;border-radius:6px;padding:3px 0;text-align:center;background:#28282b;color:#b4b4bd;font-size:11px}
    .detail b{display:block;color:#fff;font-size:11.5px}.extra{display:block;color:#cfcece;overflow:auto;scrollbar-width:thin;margin:0 12px 6px 50px}
    .ticker,.usage{flex:none;border-top:1px solid #2b2b30;padding:7px 12px;color:#bcbcc1}.usage{color:#c1c1c5}
    .ticker{background:#1a1a1c}.stamp,.ticker b{flex:none}.ticker b{color:#fff}.usage button{color:#ccd6e8}
    .picker{font-size:12px;padding:4px 12px 12px}.config{padding:6px 0;position:sticky;top:0;background:#161618;z-index:1}
    .picker h5{font-size:11px;color:#a1afbb;margin:7px 0}.pickGroup{display:grid;grid-template-columns:repeat(2,1fr);gap:5px}
    .picker label{display:flex;align-items:center;cursor:pointer;gap:4px}.picker input{accent-color:#2ee6c5}
    .out{flex-wrap:wrap;padding:5px 0;gap:4px}.out button{padding:4px 6px;border-radius:6px;background:#2c2d30;font-size:11px}
    .empty{padding:20px 12px;color:#c5c5c9;font-size:12px}
    .pitch{margin:2px 10px 10px;position:relative;border:1px solid #adcfc54d;border-radius:8px;background:repeating-linear-gradient(0deg,#153731 0 10%,#183d35 10% 20%);overflow:hidden}
    .pitch svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
    .marker{position:absolute;transform:translate(-50%,-50%);display:grid;justify-items:center;gap:3px;font-size:11px;color:#fff;text-shadow:0 1px 3px #000}
    .marker b{max-width:100%;padding:2px 3px;border-radius:3px;background:#071e1bb0}.marker .rating{position:absolute;width:26px;top:14px;left:50%;padding:1px 0;font-size:11px}
    @container (max-width:330px){.tabs button{padding:4px 6px}.tabs .tools button{padding:4px}.chip{grid-template-columns:0 1fr auto}.chip .avatar{visibility:hidden}.tabs{gap:3px}.row{padding:5px 8px;gap:5px}.score{gap:5px}.pod{gap:4px}}
    @container (max-width:285px){.tabs{flex-wrap:wrap}.chip{padding:4px 2px}.score{flex-wrap:wrap}.spark{display:none}}
  `;
  function txt(el, value) {
    value = value == null ? '' : String(value);
    if (el.textContent !== value) el.textContent = value;
  }
  function attr(el, name, value) { if (el.getAttribute(name) !== String(value)) el.setAttribute(name, value); }
  function visible(el, on) { if (el.hasAttribute('hidden') === !!on) el.toggleAttribute('hidden', !on); }
  function num4(n) { return n == null || n === '' || !isFinite(n) ? null : +n; }
  function valid4(p) { return p && p.name && p.name !== '?'; }
  function initial4(n) {
    var words = cleanName(n || '').trim().split(/\s+/);
    return (words[0].slice(0, 1) + (words.length > 1 ? words[words.length - 1][0] : words[0].slice(1, 2))).toUpperCase();
  }
  function face4(el, name, src, shirt) {
    txt(el.firstChild, initial4(name));
    var img = el.querySelector('img'), no = el.querySelector('u');
    if (no) { txt(no, shirt); visible(no, shirt > 0); }
    if (img._src === src) return;
    img._src = src; img.hidden = true;
    if (src) { img.onload = function () { img.hidden = false; }; img.onerror = function () { img.hidden = true; }; img.src = src; }
    else img.removeAttribute('src');
  }
  function rate4(el, v, best) {
    var r = v > 0 ? +f1(v) : 0;
    var bg = !r ? '#36363b' : best ? '#2f6fed' : r >= 8 ? '#1f8a4c' : r >= 7 ? '#3c9a5f' : r >= 6 ? '#5a606b' : '#c8423c';
    if (el._bg !== bg) { el.style.backgroundColor = bg; el._bg = bg; }
    el.classList.toggle('star', best); txt(el, r ? f1(r) : '–');
  }
  function ring4(el, v) {
    if (el._v === v) return;
    el._v = v; var c = el.querySelector('circle:last-child');
    attr(c, 'stroke-dasharray', (v == null ? 0 : Math.max(0, Math.min(100, v))) + ' 100');
    attr(c, 'stroke', v >= 82 ? '#4cc35a' : v >= 75 ? '#a7c53a' : v >= 65 ? '#e6bf3c' : v >= 55 ? '#f08a3a' : '#ef4f4f');
    txt(el.lastChild, v == null ? '–' : Math.round(v)); el.title = v == null ? '' : '체력 ' + Math.round(v) + '%';
  }
  function spark4(el, values) {
    var a = Array.isArray(values) ? values.slice(-20).filter(function (v) { return v > 0 && v <= 10; }) : [];
    var key = a.join('|'); if (key === el._key) return;
    el._key = key;
    var points = a.length < 2 ? '' : a.map(function (v, i) { return (1 + i * 32 / (a.length - 1)).toFixed(1) + ',' + Math.max(1, Math.min(15, 15 - (v - 5.5) * 3.5)).toFixed(1); }).join(' ');
    attr(el.firstChild, 'points', points);
    var r = a[a.length - 1];
    attr(el.firstChild, 'stroke', r >= 8 ? '#468aff' : r >= 7 ? '#1ec853' : r >= 6 ? '#f08c00' : '#e5484d');
  }
  function momentum4(el, m, home, minute, goals) {
    var bars = m.ppMomentum || [], last = Math.min(minute || 0, 150), end = last <= 90 ? 90 : Math.max(120, last);
    var key = [home, last, bars.join(','), goals.map(function (e) { return e.t + ':' + e.home; }).join(',')].join('|');
    if (el._key === key) return;
    el._key = key;
    var x = function (t) { return (t * 330 / end + 1).toFixed(1); }, up = '', down = '', dots = '';
    for (var i = 1; i < bars.length && i <= last; i++) {
      var v = +bars[i] * (home ? 1 : -1);
      if (!isFinite(v) || !v) continue;
      var d = 'M' + x(i - .5) + ' 13v' + (-Math.sign(v) * (1 + 11 * Math.min(1, Math.abs(v)))).toFixed(1);
      if (v > 0) up += d; else down += d;
    }
    goals.forEach(function (e) { if (e.t != null) dots += 'M' + x(e.t) + ' ' + (home === e.home ? 3 : 23) + 'h.1'; });
    attr(el.children[1], 'd', up); attr(el.children[2], 'd', down);
    attr(el.children[3], 'd', 'M' + x(45) + ' 0v26');
    attr(el.children[4], 'd', last ? 'M' + x(last) + ' 0v26' : ''); attr(el.children[5], 'd', dots);
    visible(el, last > 0 && (bars.length > 1 || !!dots));
  }
  // All incidents respect the clock, playback slice and the existing score hold.
  function events4(m, minute, score) {
    var out = [], used = [0, 0], slices = [m.cs, m.lcs].filter(function (x) { return num4(x) != null && x >= 0; });
    var current = m.live && !m.done && slices.length ? Math.min.apply(null, slices) : null;
    [m.hInc, m.aInc].forEach(function (list, side) {
      (list || []).forEach(function (i) {
        if (!i || !i.p || /disallow|cancel|overturn|withdraw|no.?goal|miss|취소|무효|실축/i.test(i.type || '')) return;
        var k = Y.mcIncKind(i.type), t = Y.mcIncMin(i), added = /(\d+)\s*\+\s*(\d+)/.exec(i.time);
        var label = added ? added[1] + '+' + added[2] : t;
        // 45+4 belongs before 46 once the second half has started. While the
        // first half is still in play, keep the actual clock gate for added time.
        if (added) {
          var afterBreak = +added[1] === 45 && (/second|half.?time|후반|하프타임|extra|연장/i.test(m.period || '') || minute > 60 || m.done);
          t = +added[1] + +added[2] / (afterBreak ? 100 : 1);
        }
        if (!/^(goal|og|yellow|red|sub)$/.test(k) || t == null || (m.live && !m.done && minute != null && t > minute) || (current != null && num4(i.slice) != null && +i.slice > current)) return;
        var o = k === 'og', home = !side, scorer = cleanName(i.p);
        // An own goal can be filed with the scorer's team or the beneficiary.
        if (o) {
          var opposite = (home ? m.aMen : m.hMen) || [], reserves = (home ? m.aBench : m.hBench) || [];
          if (!opposite.concat(reserves).some(p => valid4(p) && cleanName(p.name) === scorer)) home = !home;
        }
        out.push({ t: t, label: label, k: o ? 'goal' : k, own: o, home: home, name: scorer, help: !o && i.p2 && i.p2 !== i.p ? cleanName(i.p2) : '' });
      });
    });
    [m.hMen, m.aMen].forEach(function (list, side) {
      (list || []).forEach(function (p) {
        if (!valid4(p)) return;
        var t = num4(p.on != null ? p.on : p._came && p.x ? p.x.MatchTime : null);
        if (t > 0 && (minute == null || t <= minute) && !out.some(function (e) { return e.t === t && e.k === 'sub' && e.name === cleanName(p.name); }))
          out.push({ t: t, k: 'sub', home: !side, name: cleanName(p.name), help: p._for && cleanName(p._for.name) });
      });
    });
    return out.sort(function (a, b) { return a.t - b.t; }).filter(function (e) {
      return e.k !== 'goal' || ++used[e.home ? 0 : 1] <= +(e.home ? score.hs : score.as);
    });
  }
  function scorers4(ev, home) {
    var by = new Map();
    ev.forEach(function (e) {
      if (e.home !== home) return;
      var n = ppLast(e.name) + (e.own ? ' (자책)' : '');
      by.set(n, (by.get(n) || '') + ' ' + e.label + '′');
    });
    return Array.from(by).map(function (a) { return a[0] + a[1]; }).join(' · ');
  }
  function spot4(p, q) {
    var raw = (p._came && p._ps) || posOf(p) || p.pos || (q && (q.bestPos || q.pos)) || '';
    var ps = String(raw).toUpperCase().split(/[ ,/]/)[0];
    return POS[ps] || ps;
  }
  function group4(ps, off) {
    return off ? 5 : ps === 'GK' ? 0 : /^(DM|M|AM)/.test(ps) ? 2 : /^(D|WB|SW)/.test(ps) ? 1 : /^(F|ST|CF)/.test(ps) ? 3 : 4;
  }
  function byRating4(a, b) {
    return (b.rating || 0) - (a.rating || 0) || (b.p.goals || 0) - (a.p.goals || 0) || (b.p.assists || 0) - (a.p.assists || 0);
  }
  function model4(d, m, mh, opp) {
    var home = opp ? !mh : mh, list = ((home ? m.hMen : m.aMen) || []).filter(valid4), squad = new Map(), played = new Set();
    if (!opp) (d.squad || []).filter(valid4).forEach(function (q) { squad.set(cleanName(q.name), q); });
    // mcOrder fills substitution and injury flags on its input. Keep the raw payload pristine.
    var men = list.map(function (p) { return Object.assign({}, p); });
    try { men = Y.mcOrder(men, men.length, d).men; } catch (e) { }
    function item(p) {
      var name = cleanName(p.name), q = squad.get(name), id = p.id || (q && q.id), ps = spot4(p, q);
      var off = p.off != null || (!p.red && (p._gone || p.gone === true));
      return { key: [home, name, p.no || ''].join('|'), p: p, name: name, face: id && /^\d+$/.test(id) ? '/img/face/' + id : '',
        pos: ps, g: group4(ps, off), off: !!off, rating: num4(p.rating), cond: num4(p.cond) };
    }
    var active = men.map(item).sort(function (a, b) { return a.g - b.g; });
    active.forEach(function (x) { played.add(x.name); });
    var bench = ((home ? m.hBench : m.aBench) || []).filter(function (p) { return valid4(p) && !played.has(cleanName(p.name)); }).map(item);
    var ranked = active.filter(function (x) { return x.rating > 0; }).sort(byRating4);
    var minute = Y.mcMinute(m), score = Y.spoilSc ? Y.spoilSc(m) : m;
    var ev = events4(home ? Object.assign({}, m, { hMen: men }) : Object.assign({}, m, { aMen: men }), minute, score);
    return { home: home, list: active, bench: bench, ranked: ranked, minute: minute, score: score, ev: ev, goals: ev.filter(function (e) { return e.k === 'goal'; }) };
  }

  var avatar4 = '<span class="avatar"><span></span><img hidden alt=""><u hidden></u></span>';
  var ringHtml4 = '<span class="ring"><svg viewBox="0 0 25 25" fill="none" stroke-width="2.4"><circle cx="12.5" cy="12.5" r="11" stroke="#38383d"/><circle cx="12.5" cy="12.5" r="11" pathLength="100" transform="rotate(-90 12.5 12.5)" stroke-linecap="round"/></svg><b></b></span>';
  function part4(cls, html, tag) {
    var el = document.createElement(tag || 'div'); el.className = cls; el.innerHTML = html;
    if (tag === 'button') el.type = 'button';
    return el;
  }
  function stat4(x) {
    var p = x.p, extra = p.x || {}, pair = function (a, b) { return num4(a) != null && num4(b) != null ? a + '/' + b : ''; };
    return [pair(p.shots, p.onTarget), f2(numOf(p, 'xg')), pair(p.passesOk, p.passes),
      pair(p.aerialOk != null ? p.aerialOk : extra.AerialDuelsCompleted, p.aerial != null ? p.aerial : extra.AerialDuelsAttempted)];
  }
  function hint4(x) {
    var p = x.p, v = p.x || {}, a = [x.pos];
    if (x.off) a.push('교체 아웃');
    else if (p.on != null || p._came) a.push('교체 투입');
    if (p.saves) a.push('선방 ' + p.saves);
    if (p.shots) a.push('슛 ' + p.shots);
    if (p.shots && numOf(p, 'xg') != null) a.push('xG ' + f2(numOf(p, 'xg')));
    if (p.keyPasses) a.push('키패스 ' + p.keyPasses);
    if (p.dribbles) a.push('돌파 ' + p.dribbles);
    if (v.Clearances) a.push('클리어 ' + v.Clearances);
    if (p.tackles) a.push('태클 ' + p.tackles);
    if (p.interceptions) a.push('가로채기 ' + p.interceptions);
    if (p.passes > 0 && p.passesOk != null) a.push('패스 ' + pct(p.passesOk, p.passes) + '%');
    return a.filter(Boolean).slice(0, 3).join(' · ');
  }
  function newEntry4() {
    var node = part4('entry', '<button type="button" class="row">' + avatar4 +
      '<span class="name"><span class="line"><b class="cut"></b><span class="badges"><span></span><span class="a"></span><span></span><span class="r"></span><span></span></span></span><span class="minor cut"></span></span>' +
      ringHtml4 + '<svg class="spark" viewBox="0 0 34 16" fill="none"><polyline stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg><span class="rating"></span></button>' +
      '<div class="extra"></div><div class="detail">' + ['슛/유효', 'xG', '패스', '공중볼'].map(function (s) { return '<span><b></b>' + s + '</span>'; }).join('') + '<button type="button" class="card" data-act="card" hidden>선수 카드 ›</button></div>');
    return node;
  }
  function updateEntry4(node, x, model, cols, selected, bench, deskCard) {
    var p = x.p, q = function (s) { return node.querySelector(s); }, set = function (s, v) { visible(s, !!v); txt(s, v); };
    node._x = x;
    node.classList.toggle('off', x.off || !!p.red);
    var b = q('.row'), marks = q('.badges').children, stats = bench ? [] : stat4(x), can = stats.some(Boolean) || (deskCard && !bench);
    if (b.disabled === can) b.disabled = !can; attr(b, 'aria-expanded', can && selected);
    attr(b, 'title', x.name + (can ? ' · 상세 기록' : ''));
    face4(q('.avatar'), x.name, x.face, p.no); txt(q('.name b'), x.name); txt(q('.minor'), hint4(x));
    var time = p[x.off ? 'off' : 'on'];
    if (time == null && p.x && (x.off || p._came)) time = p.x.MatchTime;
    var clock = time > 0 ? Math.round(time) + '′' : '', goal = '', assist = '';
    var when = function (k, key) {
      return model.ev.filter(function (e) { return e.home === model.home && e.k === k && !e.own && e[key] === x.name; }).map(function (e) { return e.label + '′'; });
    };
    if (!model.score.wait) {
      var goals = when('goal', 'name'), helps = when('goal', 'help');
      if (+p.goals > 0) goal = goals.length === +p.goals && goals.length <= 3 ? '⚽ ' + goals.join(' ') : '골 ' + p.goals;
      if (+p.assists > 0) assist = helps.length === +p.assists && helps.length <= 2 ? 'A ' + helps.join(' ') : '도움 ' + p.assists;
    }
    set(marks[0], cols.includes('g') ? goal : ''); set(marks[1], cols.includes('a') ? assist : '');
    var card = p.red ? '퇴장' : p.yellow ? '경고' : '';
    attr(marks[2], 'class', p.red ? 'r' : 'y'); set(marks[2], card ? when(p.red ? 'red' : 'yellow', 'name')[0] || card : ''); attr(marks[2], 'title', card);
    set(marks[3], p._inj && !x.off ? '✚' : '');
    attr(marks[4], 'class', x.off ? 'down' : ''); set(marks[4], x.off ? '↓' + clock : p._came || p.on != null ? '↑' + clock : '');
    var showRating = !bench && cols.includes('rt'), showCond = cols.includes('cond');
    visible(q('.ring'), showCond); if (showCond) ring4(q('.ring'), x.cond);
    visible(q('.spark'), showRating); visible(q('.rating'), showRating);
    if (showRating) { spark4(q('.spark'), p.ratingHistory); rate4(q('.rating'), x.rating, x === model.ranked[0]); }
    var extra = bench ? '' : cols.filter(function (k) { return DEF.indexOf(k) < 0; }).map(function (k) {
      var c = BY[k], v = k === 'body' ? (p.body || p.perf) : c[5] ? c[5](p) : c[4](p);
      return v == null || v === '' ? '' : c[1] + ' ' + v;
    }).filter(Boolean).join('　');
    set(q('.extra'), extra); attr(q('.extra'), 'title', extra);
    var open = can && selected; node.classList.toggle('expanded', open); visible(q('.detail'), open);
    if (open) visible(q('.card'), deskCard && !bench);
    if (open) stats.forEach(function (v, i) { var c = q('.detail').children[i]; visible(c, !!v); txt(c.firstChild, v); });
  }
  function place4(root, nodes) {
    // Move existing nodes on changes of rank or position; never replace all rows.
    nodes.forEach(function (n, i) { if (root.children[i] !== n) root.insertBefore(n, root.children[i] || null); });
    while (root.children.length > nodes.length) root.lastChild.remove();
  }
  function pitch4(view, model) {
    var lines = [[], [], [], [], [], []], nodes = [];
    model.list.forEach(function (x) {
      if (x.off || x.g === 4 || x.p.red) return;
      var line = x.g === 0 ? 0 : x.g === 1 ? 1 : x.g === 3 ? 5 : /^DM/.test(x.pos) ? 2 : /^AM/.test(x.pos) ? 4 : 3;
      var pair = Math.floor((+(x.p.x || {}).Position || 0) / 1048576) % 4;
      x.side = /L$/.test(x.pos) ? -2 : /R$/.test(x.pos) ? 2 : pair === 1 ? -1 : pair === 2 ? 1 : 0;
      lines[line].push(x);
    });
    lines = lines.filter(function (row) { return row.length; });
    var field = view.q('.pitch');
    visible(field, lines.length); field.style.height = Math.max(350, lines.length * 65) + 'px';
    lines.forEach(function (row, i) {
      row.sort(function (a, b) { return a.side - b.side; }).forEach(function (x, j) {
        var v = view.pins.get(x.key);
        if (!v) { v = part4('marker', avatar4 + '<span class="rating"></span><b class="cut"></b>'); view.pins.set(x.key, v); }
        v.style.width = (100 / row.length) + '%'; v.style.left = ((j + .5) * 100 / row.length) + '%'; v.style.bottom = 'auto';
        v.style.top = (100 - (i + .5) * 100 / lines.length) + '%';
        face4(v.firstChild, x.name, x.face); rate4(v.children[1], x.rating, model.ranked[0] === x);
        txt(v.lastChild, ppLast(x.name)); attr(v, 'title', x.pos + ' · ' + x.name);
        nodes.push(v);
      });
    });
    place4(view.q('.pins'), nodes);
    return nodes.length;
  }
  function picker4(view, cols) {
    var root = view.q('.picker'), key = cols.join(',');
    if (root._key === key) return;
    if (!root.firstChild) {
      root.innerHTML = '<div class="config"><b>보일 항목</b><button data-act="reset">기본으로</button><button data-act="pick">닫기</button></div><small>추가 항목을 누르면 한 칸 앞으로 이동해요.</small><div class="out"></div>' +
        GROUPS.map(function (g) { return '<h5>' + g + '</h5><div class="pickGroup">' + C.filter(function (c) { return c[3] === g; }).map(function (c) {
          return '<label><input type="checkbox" value="' + c[0] + '">' + esc(c[2]) + '</label>';
        }).join('') + '</div>'; }).join('');
    }
    root._key = key;
    root.querySelectorAll('input').forEach(function (i) { i.checked = cols.includes(i.value); });
    view.q('.out').innerHTML = cols.filter(function (k) { return !DEF.includes(k); }).map(function (k) { return '<button data-move="' + k + '">‹ ' + esc(BY[k][1]) + '</button>'; }).join('');
  }
  function create4(ov) {
    var crest = '<span class="club"><span></span><img alt="" hidden></span>';
    var box = part4('panel',
      '<div class="header"><div class="score">' + crest + '<b class="us cut"></b><strong></strong><b class="them cut"></b>' + crest + '<span class="pill"></span></div>' +
      '<div class="scorers"><span></span><span></span></div>' +
      '<svg class="mom" viewBox="0 0 332 26" preserveAspectRatio="none" fill="none" aria-label="경기 흐름"><path d="M0 13h332" stroke="#ffffff20"/><path stroke="#f2b134" stroke-width="2.5"/><path stroke="#6d7cff" stroke-width="2.5"/><path stroke="#aaa" stroke-dasharray="2 2"/><path stroke="#1ec853" stroke-width="2"/><path stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg></div>' +
      '<div class="pod" aria-label="평점 TOP 3">' + [1,2,3].map(function (rank) { return '<div class="chip">' + avatar4 + '<b></b><span>' + rank + '위</span><span class="rating"></span></div>'; }).join('') + '</div>' +
      '<div class="tabs">' + ['선발', '평점순', '포메이션', '후보'].map(function (s, i) { return '<button class="nav" data-tab="' + i + '">' + s + '</button>'; }).join('') +
      '<div class="tools"><button data-act="pick">항목</button>' + (ov ? '<button data-act="fold">−</button><slot></slot>' : '') + '</div></div>' +
      '<div class="body"><div class="entries"></div><div class="pitch" hidden><svg viewBox="0 0 300 380" preserveAspectRatio="none" fill="none" stroke="#d9ffe24d"><path d="M0 190H300M70 0V53H230V0M110 0V19H190V0M70 380V327H230V380M110 380V361H190V380"/><circle cx="150" cy="190" r="32"/></svg><div class="pins"></div></div><div class="empty"></div></div>' +
      '<div class="picker" hidden></div><div class="usage"><span></span><button data-act="team"></button></div>' +
      '<div class="ticker"><span class="stamp"></span><b></b><span></span></div>');
    var q = function (s) { return box.querySelector(s); };
    var v = { q: q, ov: ov, box: box, tab: 0, pick: false, rows: new Map(), pins: new Map(), groups: G4.map(function (g) { return part4('group', '<span>' + g + '</span><small></small>'); }) };
    function refresh() {
      paint4(v, v.d, v.m, v.mh);
      if (ov) size4(v.box.getRootNode().host.parentNode, v.send);
    }
    if (ov) {
      q('.header').title = '끌어서 옮기기 · 모서리에서 크기 조절';
      q('.header').addEventListener('pointerdown', function (e) {
        if (!e.button) try { window.chrome.webview.postMessage('ov:grab'); } catch (e) { }
      });
    }
    box.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var act = b.dataset.act, c = cfg();
      if (b.dataset.tab != null) { v.tab = +b.dataset.tab; v.pick = false; v.open = null; }
      else if (b.classList.contains('row')) { var k = b.parentNode._x.key; v.open = v.open === k ? null : k; }
      else if (act === 'card') { Y.mcCardOpen(b.closest('.entry')._x.name, b); return; }
      else if (act === 'pick') { v.pick = !v.pick; if (ov && c.fold.all) { c.fold.all = false; save(c); } }
      else if (act === 'fold') { c.fold.all = !c.fold.all; v.pick = false; save(c); }
      else if (act === 'team') { c.fold.opp = !c.fold.opp; save(c); }
      else if (act === 'reset') { c.cols = DEF.slice(); save(c); }
      else if (b.dataset.move) {
        var i = c.cols.indexOf(b.dataset.move), j = i - 1;
        while (j >= 0 && DEF.includes(c.cols[j])) j--;
        if (j >= 0) { c.cols.splice(j, 0, c.cols.splice(i, 1)[0]); save(c); }
      } else return;
      if (!b.classList.contains('row')) q('.body').scrollTop = 0;
      refresh();
    });
    box.addEventListener('change', function (e) {
      if (!e.target.matches('input')) return;
      var c = cfg(), key = e.target.value;
      c.cols = c.cols.filter(function (k) { return k !== key; });
      if (e.target.checked) c.cols.push(key);
      if (!c.cols.length) { e.target.checked = true; return; }
      save(c); refresh();
    });
    box.addEventListener('keydown', function (e) { if (e.key === 'Escape') { v.pick = false; v.open = null; refresh(); } });
    return v;
  }

  function paint4(v, d, m, mh) {
    var q = v.q, c = cfg(), hasOpp = !!((mh ? m.aMen : m.hMen) || []).length, opp = hasOpp && !!c.fold.opp;
    var id = [m.date, m.home, m.away, opp, mh].join('|');
    if (v.id !== id) { v.id = id; v.rows.clear(); v.pins.clear(); v.tab = 0; v.open = null; q('.body').scrollTop = 0; }
    v.d = d; v.m = m; v.mh = mh;
    var model = model4(d, m, mh, opp), home = model.home, sc = model.score, fold = v.ov && !!c.fold.all;
    var us = home ? m.home : m.away, them = home ? m.away : m.home, team = clubTone((home ? m.hcol : m.acol) || (!opp && d.color) || '#8a1f30');
    var other = clubTone((home ? m.acol : m.hcol) || (opp && d.color) || '#2a4fa8');
    v.box.style.setProperty('--club', team.c + (team.t === '#fff' ? 'd9' : '66'));
    v.box.style.setProperty('--badge', team.c);
    var crests = q('.score').querySelectorAll('.club');
    [us, them].forEach(function (name, i) {
      var badge = crests[i], lid = ((i === 0) === home) ? m.homeLogo : m.awayLogo;
      badge.style.setProperty('--badge', i ? other.c : team.c); badge.style.setProperty('--trim', i ? '#ffffffcc' : '#f2b134');
      face4(badge, name, Y.logoSrc && Y.logoSrc(lid, name));
    });
    txt(q('.us'), us); txt(q('.them'), them);
    txt(q('.score strong'), num4(m.hs) != null && num4(m.as) != null ? [home ? sc.hs : sc.as, home ? sc.as : sc.hs].join(' – ') : '·');
    var time = m.done ? '종료' : /HalfTime/i.test(m.period) ? 'HT' : model.minute != null ? model.minute + '′' : '';
    txt(q('.pill'), time); visible(q('.pill'), time); q('.pill').classList.toggle('live', !!m.live && !m.done);
    q('.tabs').classList.toggle('fold', fold);
    if (v.ov) {
      txt(q('[data-act=fold]'), fold ? '+' : '−');
      attr(q('[data-act=fold]'), 'title', fold ? '펼치기' : '접기');
    }
    visible(q('.scorers'), !fold && model.goals.length); visible(q('.body'), !fold && !v.pick);
    visible(q('.pod'), !fold && !v.pick && model.ranked.length); visible(q('.picker'), !fold && v.pick);
    visible(q('.usage'), !fold && !v.pick); visible(q('.ticker'), !fold && !v.pick && model.ev.length);
    if (fold) { visible(q('.mom'), false); q('.mom')._key = null; return; }
    var a = scorers4(model.goals, home), b = scorers4(model.goals, !home);
    txt(q('.scorers span'), a ? '⚽ ' + a : ''); txt(q('.scorers span:last-child'), b ? b + ' ⚽' : '');
    attr(q('.scorers'), 'title', [a, b].filter(Boolean).join(' / '));
    momentum4(q('.mom'), m, home, model.minute, model.goals);
    q('.tabs').querySelectorAll('.nav').forEach(function (btn, i) { attr(btn, 'aria-pressed', !v.pick && i === v.tab); });
    txt(q('[data-tab="3"]'), '후보 ' + model.bench.length); q('[data-act=pick]').classList.toggle('on', v.pick);
    if (v.pick) { picker4(v, c.cols); return; }
    q('.pod').querySelectorAll('.chip').forEach(function (chip, i) {
      var x = model.ranked[i]; visible(chip, x); if (!x) return;
      face4(chip.firstChild, x.name, x.face); txt(chip.querySelector('b'), ppLast(x.name)); attr(chip, 'title', x.name);
      rate4(chip.lastChild, x.rating, i === 0);
    });
    var entries = q('.entries'), count = 0;
    visible(entries, v.tab !== 2); visible(q('.pitch'), v.tab === 2);
    if (v.tab === 2) count = pitch4(v, model);
    else {
      var list = v.tab === 3 ? model.bench : model.list;
      if (v.tab === 1) list = model.list.slice().sort(function (a, b) { return (a.off - b.off) || byRating4(a, b); });
      var last = -1, nodes = [], labels = [];
      if (c.cols.includes('cond')) labels.push('체력');
      if (c.cols.includes('rt')) labels.push('흐름', '평점');
      list.forEach(function (x) {
        if ((v.tab === 0 || (v.tab === 1 && x.off)) && last !== x.g) {
          var head = v.groups[x.g]; txt(head.lastChild, !nodes.length ? labels.join(' · ') : ''); nodes.push(head); last = x.g;
        }
        var n = v.rows.get(x.key);
        if (!n) { n = newEntry4(); v.rows.set(x.key, n); }
        updateEntry4(n, x, model, c.cols, v.open === x.key, v.tab === 3, !v.ov && !opp && !!Y.mcCardOpen);
        nodes.push(n);
      });
      place4(entries, nodes); count = list.length;
    }
    visible(q('.empty'), !count);
    if (!count) txt(q('.empty'), v.tab === 3 ? '남은 후보 기록이 없어요.' : v.tab === 2 ? '선수 위치를 기다리고 있어요.' : '선수 기록을 기다리고 있어요.');
    var budget = [];
    if (!opp) {
      if (num4(m.qsSubs) != null && m.qsSubs >= 0) budget.push('교체 ' + m.qsSubs + '/' + Math.max(5, +m.qsSubs));
      if (num4(m.qsStops) != null && m.qsStops >= 0) budget.push('기회 ' + m.qsStops + '/' + Math.max(3, +m.qsStops));
    }
    txt(q('.usage span'), budget.length ? '남음　' + budget.join(' · ') : '');
    visible(q('.usage'), budget.length || hasOpp); visible(q('[data-act=team]'), hasOpp); txt(q('[data-act=team]'), opp ? '우리 팀 ›' : '상대 팀 ›');
    var e = model.ev[model.ev.length - 1];
    if (e) {
      var label = e.own ? '자책골' : ({ goal: '골!', yellow: '경고', red: '퇴장', sub: '교체' })[e.k];
      var countGoals = model.goals.filter(function (g) { return g.home === e.home && g.name === e.name && !g.own; }).length;
      var note = ppLast(e.name) + (e.k === 'goal' && !e.own && countGoals === 3 ? ' 해트트릭' : '');
      if (e.help && (e.k === 'goal' || e.k === 'sub')) note += (e.k === 'goal' ? ' · 도움 ' : ' ↔ ') + ppLast(e.help);
      attr(q('.stamp'), 'class', 'stamp ' + e.k); txt(q('.stamp'), (e.label || e.t) + '′'); txt(q('.ticker b'), label); txt(q('.ticker span:last-child'), note);
    }
  }
  function mount4(host, view) {
    if (!host.shadowRoot) {
      var shadow = host.attachShadow({ mode: 'open' }), style = document.createElement('style');
      style.textContent = css4; shadow.appendChild(style);
    }
    if (view.box.parentNode !== host.shadowRoot) host.shadowRoot.appendChild(view.box);
  }
  if (window.customElements && !customElements.get('yg-pp-four')) customElements.define('yg-pp-four', class extends HTMLElement {
    connectedCallback() {
      if (this.hasAttribute('ov') || !desk4) return;
      deskView = deskView || create4(false);
      mount4(this, deskView); paint4(deskView, desk4.d, desk4.m, desk4.mh);
    }
  });
  function deskFour(d, m, mh) {
    desk4 = { d: d, m: m, mh: mh };
    if (deskView && deskView.box.isConnected) paint4(deskView, d, m, mh);
    return '<yg-pp-four></yg-pp-four>';
  }
  function size4(root, send) {
    if (!root || !send) return;
    var w = Math.ceil(root.offsetWidth), h = Math.ceil(root.offsetHeight), msg = 'ov:show:' + Math.max(240, w) + 'x' + Math.max(32, h);
    if (msg !== OV.sent) { OV.sent = msg; send(msg); }
    var r = root.getBoundingClientRect(), hot = 'ov:hot:' + [Math.round(r.left), Math.round(r.top), Math.ceil(r.width), Math.ceil(r.height)].join(':');
    if (hot !== OV.hot) { OV.hot = hot; send(hot); }
  }
  function overlayFour(root, d, m, send, inf, mg) {
    if (!root._four) {
      root.innerHTML = '<div class="pp-info" hidden></div><yg-pp-four ov>' + (Y.ovGear ? Y.ovGear('pp', 'pp-gear') : '') +
        '<button type="button" data-ppoff="1" title="선수 기록 판 끄기">✕</button></yg-pp-four>';
      root._four = create4(true); mount4(root.lastChild, root._four); root.__h = null;
    }
    var v = root._four, info = root.firstChild;
    v.send = send;
    var cls = 'ppwin pp4win' + (inf ? ' pp-mg pp-mg-' + (mg === 'line' ? 'l' : 'c') : '');
    if (root.className !== cls) root.className = cls;
    visible(info, inf);
    if (info._html !== inf) { info._html = inf; info.innerHTML = inf || ''; }
    var limit = Math.max(300, Math.min(+window.__ovMax || Infinity, (screen.availHeight || 1080) - 145) - (inf ? info.offsetHeight : 0));
    v.box.style.maxHeight = Math.floor(limit) + 'px';
    paint4(v, d, m, m.mineHome != null ? !!m.mineHome : m.home === d.club);
    size4(root, send);
  }
  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement('style'); s.id = 'ppCss';
    s.textContent = [
      'yg-pp-four + .mtc-bench{display:none}html.overlay #ovRoot.ppwin.pp4win{width:356px;min-width:0;border:0;background:none;border-radius:16px;overflow:hidden}html.overlay #ovRoot.ppwin.pp4win.pp-mg{width:480px}html.overlay #ovRoot.ppwin.pp4win yg-pp-four>button{display:inline-block;background:#2a2a2c;color:#ddd;border:0;border-radius:12px;padding:3px 5px;font-size:11px;cursor:pointer}',
      '.ppt{font-variant-numeric:tabular-nums}',
      '.pp-tools{display:flex;align-items:center;gap:8px;margin:0 0 6px}.pp-tools small{color:var(--muted,#8b95a4);font-size:11.5px}',
      '.pp-bt{font-size:12px;padding:2px 9px;border-radius:4px;border:1px solid var(--line,#2a3039);background:transparent;color:inherit;cursor:pointer}',
      '.pp-wrap{overflow-x:auto}',
      '.pp-t{border-collapse:collapse;width:100%;font-size:13px;line-height:1.2}',
      '.pp-t th{height:22px;font-size:11px;font-weight:600;color:var(--muted,#8b95a4);text-align:center;padding:0 5px;border-bottom:1px solid var(--line,rgba(255,255,255,.08));white-space:nowrap;user-select:none}',
      '.pp-t th[data-ppcol]{cursor:grab}.pp-t tr.pp-drag th[data-ppcol]{cursor:grabbing}.pp-t th.pp-dl{box-shadow:inset 2px 0 0 #e9c46a}.pp-t th.pp-dr{box-shadow:inset -2px 0 0 #e9c46a}',
      '.pp-t th.c-nm{text-align:left}',
      '.pp-t td{height:26px;text-align:center;padding:0 5px;white-space:nowrap}',
      '.pp-t tbody tr:nth-child(even) td{background:rgba(127,127,127,.06)}',
      '.pp-t tr[data-ppman]{cursor:pointer}.pp-t tr[data-ppman]:hover td{background:rgba(233,196,106,.10)}',
      '.pp-t tr.gone td{opacity:.5}',
      '.pp-t td.c-pos{color:var(--muted,#8b95a4);font-size:11.5px;font-weight:600;width:40px}',
      '.pp-t td.c-nm{text-align:left;font-weight:600;width:1%}.pp-t td.c-nm u{text-decoration:none;color:var(--muted,#8b95a4);font-weight:500;font-size:11px;display:inline-block;min-width:18px;text-align:right;margin-right:6px}',
      '.pp-t .z,.pp-t td.zv{color:var(--muted,#8b95a4);opacity:.7}',
      '.pp-gi{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:50%;background:#f2f4f7;color:#111;font-size:9px;font-style:normal;margin-left:4px;vertical-align:1px}',
      '.ppt-ai{display:inline-flex;align-items:center;justify-content:center;width:15px;height:15px;border-radius:3px;background:#3a4252;color:#dfe5ee;font-size:9.5px;font-weight:800;font-style:normal;margin-left:4px;vertical-align:1px}',
      '.pp-yc,.pp-rc{display:inline-block;width:8px;height:11px;border-radius:1.5px;background:#f2c94c;margin-left:5px;vertical-align:-1px}.pp-rc{background:#e5484d}',
      '.pp-inj{font-style:normal;color:#f39c4a;font-weight:800;margin-left:4px;font-size:11px}',
      'html.overlay #ovRoot.ppwin.pp-sl .pp-lb{display:none}html.overlay #ovRoot.ppwin.pp-sl .pp-hd b span{display:inline-block;max-width:118px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom}html.overlay #ovRoot.ppwin.pp-sl{min-width:0}html.overlay #ovRoot.ppwin.pp-sl .pp-t td.c-cond,html.overlay #ovRoot.ppwin.pp-sl .pp-t td.c-rt{padding:0 8px}',
      '.pp-nw{display:flex;align-items:center;min-width:0}.pp-nw b{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pp-mks{flex:none;display:inline-flex;align-items:center;white-space:nowrap}.ppt-ai{width:auto;min-width:15px;padding:0 2px;box-sizing:border-box}',
      'html.overlay #ovRoot.ppwin .pp-t td.c-nm{width:140px;min-width:140px;max-width:140px;overflow:hidden}html.overlay #ovRoot.ppwin .pp-mks .pp-gi,html.overlay #ovRoot.ppwin .pp-mks .ppt-ai{margin-left:3px}html.overlay #ovRoot.ppwin .pp-mks .pp-sb{margin-left:4px;font-size:10px}',
      '.pp-bd{display:inline-block;width:7px;height:7px;border-radius:50%;margin-left:6px;vertical-align:1px;background:#f39c4a}.pp-bd.bad{background:#ff6b6b}',
      '.pp-sb{font-style:normal;font-size:10.5px;font-weight:700;margin-left:5px}.pp-sb.on{color:#4ade80}.pp-sb.off{color:#ff6b6b}',
      '.pp-rt{display:inline-block;min-width:36px;padding:1px 0;border-radius:3px;font-weight:800;border:1px solid transparent}',
      '.pp-rt.hi{background:#1f9d55;border-color:#2fbf6c;color:#fff}.pp-rt.ok{border-color:#2f8f57;color:#6fd99a}.pp-rt.lo{border-color:#b33a3a;color:#ff8a8a}',
      '.pp-bl{display:inline-flex;align-items:center;gap:5px;font-size:12px}.pp-bl i{width:8px;height:8px;border-radius:50%;background:#8b95a4;flex:none}.pp-bl.ok i{background:#4ade80}.pp-bl.warn i{background:#f39c4a}.pp-bl.bad i{background:#ff6b6b}',
      '.pp-ft{display:inline-flex;align-items:center;gap:4px;justify-content:flex-end;min-width:28px}.pp-ft b{font-weight:700;min-width:22px;text-align:right}',
      '[data-theme="light"] .pp-rt.ok{color:#1d7a45;border-color:#1d7a45}[data-theme="light"] .pp-ft.y b{color:#9a6a00}[data-theme="light"] .pp-ft.o b{color:#b4540d}[data-theme="light"] .pp-ft.r b{color:#c62828}[data-theme="light"] .pp-rt.lo{color:#c62828;border-color:#c62828}',
      '.pp-ft.y b{color:#e9b93c}.pp-ft.o b{color:#f39c4a}.pp-ft.r b{color:#ff6b6b}',
      '.pp-opp{margin-top:6px;border-top:1px solid var(--line,rgba(255,255,255,.08))}',
      '.pp-oh{display:flex;align-items:center;gap:8px;width:100%;height:28px;padding:0 6px;border:0;background:transparent;color:inherit;font:inherit;font-size:12.5px;cursor:pointer;text-align:left}.pp-oh span{font-weight:700}.pp-oh small{color:var(--muted,#8b95a4)}.pp-oh em{margin-left:auto;font-style:normal;font-size:11.5px;color:var(--muted,#8b95a4)}',
      '.pp-none{margin:6px 0;color:var(--muted,#8b95a4);font-size:12.5px}',
      '.pp-pick{border:1px solid var(--line,rgba(255,255,255,.1));border-radius:4px;padding:8px 10px;margin:0 0 8px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px 14px;font-size:12px}',
      '.pp-pkh{grid-column:1/-1;display:flex;align-items:center;gap:8px}.pp-pkh small{color:var(--muted,#8b95a4);flex:1}.pp-pkh button{font-size:11.5px;padding:1px 8px;border-radius:3px;border:1px solid var(--line,rgba(255,255,255,.18));background:transparent;color:inherit;cursor:pointer}',
      '.pp-pkg h6{margin:4px 0 2px;font-size:11px;color:var(--muted,#8b95a4);font-weight:700}.pp-pkg label{display:flex;align-items:center;gap:5px;padding:1px 0;cursor:pointer;min-width:0;line-height:1.3}.pp-pkg label.on{color:inherit}.pp-pkg label:not(.on){opacity:.75}',
      '.pp-menu{position:fixed;z-index:9999;width:270px;background:var(--panel,#1a1e25);color:var(--ink,#e8ecf2);border:1px solid var(--line,#2c323c);border-radius:6px;box-shadow:0 12px 30px rgba(0,0,0,.5);font-size:13px;overflow:hidden}',
      '.pp-mw{padding:9px 12px;border-bottom:1px solid var(--line,#2a3039)}.pp-mw b{display:block;font-size:13.5px}.pp-mw small{color:var(--muted,#8b95a4);font-size:11.5px}',
      '.pp-mr{display:flex;align-items:center;gap:8px;width:100%;height:32px;padding:0 12px;border:0;border-top:1px solid var(--line,#232831);background:transparent;color:inherit;font:inherit;cursor:pointer;text-align:left}.pp-mr span{flex:1}.pp-mr:hover:not([disabled]){background:rgba(127,127,127,.12)}',
      '.pp-mr i{font-style:normal;font-size:10.5px;font-weight:700;border-radius:3px;padding:0 6px;border:1px solid var(--line,#3a414c);color:var(--muted,#aeb6c2)}.pp-mr i.ok{background:#4ade80;border-color:#4ade80;color:#0d1a12}',
      '.pp-mr.fm span{color:var(--muted,#9aa4b2)}.pp-mr.na{opacity:.55;cursor:default}',
      '.pp-mn{margin:0;padding:5px 12px 7px;font-size:11.5px;color:var(--muted,#8b95a4);line-height:1.45}.pp-mfm{background:rgba(127,127,127,.08);color:inherit}',
      /* B: the window over FM (dark, compact, like the reference post) */
      'html.overlay #ovRoot.ppwin{display:inline-block;position:absolute;left:0;top:0;width:max-content;max-width:none;min-width:240px;background:rgba(13,16,20,.96);color:#e8ecf2;font-size:13px}',
      'html.overlay #ovRoot.ppwin .pp-hd{display:flex;align-items:center;gap:8px;height:30px;padding:0 6px 0 10px;border-bottom:1px solid rgba(255,255,255,.08)}',
      'html.overlay #ovRoot.ppwin .pp-grab{flex:1;display:flex;align-items:center;gap:7px;min-width:0;cursor:move;height:100%}.pp-cr{width:12px;height:12px;border-radius:50%;background:#7a1f1a;flex:none;box-shadow:0 0 0 1px rgba(255,255,255,.25)}',
      'html.overlay #ovRoot.ppwin .pp-grab b{font-size:13px}html.overlay #ovRoot.ppwin .pp-grab small{color:#9aa4b2;font-size:12px}',
      'html.overlay #ovRoot.ppwin .pp-btns{display:flex;gap:4px}html.overlay #ovRoot.ppwin .pp-btns button{font-size:11.5px;padding:1px 8px;border-radius:3px;border:1px solid rgba(255,255,255,.16);background:transparent;color:#c4ccd8;cursor:pointer}',
      'html.overlay #ovRoot.ppwin .pp-pick{width:480px;box-sizing:border-box}html.overlay #ovRoot.ppwin .ppt{padding:0 4px 4px}html.overlay #ovRoot.ppwin .pp-pick{margin:6px 4px}html.overlay #ovRoot.ppwin .pp-wrap{overflow:visible}',
      'html.overlay #ovRoot.ppwin .pp-t th{color:#7d8796;border-color:rgba(255,255,255,.07)}html.overlay #ovRoot.ppwin .pp-t td{color:#cdd3dc;height:25px}html.overlay #ovRoot.ppwin .pp-t td.c-nm b{color:#f1f3f6}',
      'html.overlay #ovRoot.ppwin .pp-t tbody tr:nth-child(even) td{background:rgba(255,255,255,.025)}',
      /* pp-mk-v1 (jacob 12-13 17:21 KST picked A 먹빛 정돈): the overlay set's clothes — 먹빛 ground, club strip, amber only for the numbers that matter */
      'html.overlay #ovRoot.ppwin::before{display:none!important}html.overlay #ovRoot.ppwin .pp-lb{flex:none;white-space:nowrap}html.overlay #ovRoot.ppwin .pp-grab>b{min-width:0;overflow:hidden}html.overlay #ovRoot.ppwin .pp-grab>b>span{display:block;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}html.overlay #ovRoot.pp-nar .pp-lb{display:none}',   /* Fable 616 FIX-P2 + R-2 */
      'html.overlay #ovRoot.ppwin{background:#161616;border:1px solid #2e2e2e;border-left:4px solid var(--ppc,#7a1f2b);border-radius:3px;color:#ededed;font-feature-settings:"tnum"}',
      'html.overlay #ovRoot.ppwin .pp-hd{height:34px;padding:0 8px 0 12px;border-bottom:1px solid #2a2a2a}html.overlay #ovRoot.ppwin .pp-grab{gap:8px}',
      'html.overlay #ovRoot.ppwin .pp-lb{font-size:11px;font-weight:800;letter-spacing:.08em;color:#8a8a8a}html.overlay #ovRoot.ppwin .pp-grab b{font-size:14px;font-weight:800;color:#ededed}',
      'html.overlay #ovRoot.ppwin .pp-min{flex:none;white-space:nowrap;background:#f2b134;color:#14100a;font-weight:800;font-size:12px;border-radius:2px;padding:0 6px;line-height:19px}',
      'html.overlay #ovRoot.ppwin .pp-btns button{background:#242424;border:0;color:#b4b4b4;font-weight:700;height:22px;padding:0 8px}html.overlay #ovRoot.ppwin .pp-btns button:hover{color:#ededed}',
      'html.overlay #ovRoot.ppwin .ppt{padding:0}html.overlay #ovRoot.ppwin .pp-t th{background:#121212;color:#8a8a8a;font-size:11px;font-weight:800;letter-spacing:.04em;height:22px}',
      'html.overlay #ovRoot.ppwin .pp-t td{height:26px;color:#cfcfcf;font-weight:600;border-top:1px solid #1f1f1f}html.overlay #ovRoot.ppwin .pp-t td.c-nm b{color:#ededed;font-weight:700}html.overlay #ovRoot.ppwin .pp-t td.c-pos{color:#8a8a8a;font-weight:800;font-size:11.5px;padding-left:12px}',
      'html.overlay #ovRoot.ppwin .pp-t tbody tr:nth-child(even) td{background:rgba(255,255,255,.022)}html.overlay #ovRoot.ppwin .pp-t td.zv{color:#4a4a4a;opacity:1}',
      'html.overlay #ovRoot.ppwin .pp-rt{border:0;background:none;color:#ededed;min-width:0;font-weight:700}html.overlay #ovRoot.ppwin .pp-rt.r8{color:#f2b134;font-weight:900}html.overlay #ovRoot.ppwin .pp-rt.lo{color:#e5675a}',
      'html.overlay #ovRoot.ppwin .pp-ft b{color:#ededed;font-weight:800}html.overlay #ovRoot.ppwin .pp-ft.o b{color:#f39c4a}html.overlay #ovRoot.ppwin .pp-ft.r b{color:#e5675a}',
      'html.overlay #ovRoot.ppwin .pp-bl{color:#b4b4b4;font-weight:600;font-size:12.5px;gap:6px}html.overlay #ovRoot.ppwin .pp-bl i{width:6px;height:6px}html.overlay #ovRoot.ppwin .pp-bl.ok i{background:#5fd38a}html.overlay #ovRoot.ppwin .pp-bl.bad i{background:#e5675a}html.overlay #ovRoot.ppwin .pp-bl i{background:#6e6e6e}',
      'html.overlay #ovRoot.ppwin .pp-gi{font-size:0;width:auto;height:15px;border-radius:2px;background:#f2b134;padding:0 4px;margin-left:5px}html.overlay #ovRoot.ppwin .pp-gi::after{content:"G" attr(data-n);font-size:10px;font-weight:900;color:#14100a}',
      'html.overlay #ovRoot.ppwin .ppt-ai{background:#3a3a3a;color:#ededed;border-radius:2px;border:0}',
      'html.overlay #ovRoot.ppwin .pp-foot{height:26px;display:flex;align-items:center;gap:5px;padding:0 12px;font-size:12px;color:#8a8a8a;font-weight:700;border-top:1px solid #2a2a2a;background:#121212;white-space:nowrap}html.overlay #ovRoot.ppwin .pp-foot b{color:#ededed}html.overlay #ovRoot.ppwin .pp-foot span{flex:1;min-width:12px}html.overlay #ovRoot.ppwin .pp-foot i{font-style:normal}',
      'html.overlay #ovRoot.ppwin .pp-opp{margin-top:0;border-top:0}html.overlay #ovRoot.ppwin .pp-opp .pp-oh{background:#121212;border-top:1px solid #2a2a2a;color:#b4b4b4}',
      '.pp-lk{display:inline-flex;margin-left:auto}.pp-lk button{border-radius:0!important}.pp-lk button:first-child{border-radius:3px 0 0 3px!important}.pp-lk button:last-child{border-radius:0 3px 3px 0!important;margin-left:-1px}.pp-lk button.on{background:#f2b134!important;color:#14100a!important;border-color:#f2b134!important;font-weight:800}',
      /* pp-look-v1 B 중계 그래픽 (jacob 12-13 'b로도 바꿀수있게'): club plate, boxed ratings, the best row lit, thin rules between the lines */
      'html.overlay #ovRoot.ppwin.pp-b{border-left-width:1px;border-left-color:#2e2e2e;background:#141414}html.overlay #ovRoot.pp-b .pp-hd{padding:0 8px 0 0;height:36px;border-bottom:2px solid var(--ppr,#7a1f2b)}',
      'html.overlay #ovRoot.pp-b .pp-grab b{order:-1;display:flex;align-items:center;height:100%;padding:0 22px 0 14px;max-width:230px;box-sizing:border-box;background:var(--ppc,#7a1f2b);color:var(--ppt,#fff);font-size:14.5px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;clip-path:polygon(0 0,100% 0,calc(100% - 12px) 100%,0 100%)}',
      'html.overlay #ovRoot.pp-b .pp-lb{color:#9a9a9a;flex:0 50 auto;min-width:0;overflow:hidden;text-overflow:clip}html.overlay #ovRoot.pp-b .pp-t th{background:#0e0e0e;color:#9a9a9a;height:24px;border-bottom:1px solid #2a2a2a}',
      'html.overlay #ovRoot.pp-b .pp-t td{border-top:0;border-bottom:0}html.overlay #ovRoot.pp-b .pp-t tr.gsep td{border-top:1px solid #555}',
      'html.overlay #ovRoot.pp-b .pp-rt{background:#262626;min-width:34px;padding:2px 0;border-radius:2px;color:#ededed}html.overlay #ovRoot.pp-b .pp-rt.r8{background:#f2b134;color:#14100a}html.overlay #ovRoot.pp-b .pp-rt.lo{color:#ff8a7e}',
      'html.overlay #ovRoot.pp-b .pp-t tr.best td{background:rgba(242,177,52,.12)}html.overlay #ovRoot.pp-b .pp-t tr.best td.c-pos{box-shadow:inset 3px 0 0 #f2b134;color:#f2b134}',
      'html.overlay #ovRoot.pp-b .pp-foot{background:#1d1d1d;border-top:2px solid var(--ppr,#7a1f2b);color:#9a9a9a}html.overlay #ovRoot.pp-b .pp-foot b{color:#f2b134}',
      /* fm-col-v1 (jacob 12-13 18:13 KST '평점색도 원래 fm이랑 같은색 · 체력도'): over FM the numbers wear FM's own colours (match-screen bottom bar, PC captures 12-07/12-12): 평점 pill grey 6.x · olive 7.x · green 8+ · red under 6; 체력 green 82+ · lime 75+ · yellow 65+ · orange 55+ · red */
      'html.overlay #ovRoot.ppwin .pp-rt[class*=" fr"]{display:inline-block;min-width:34px;padding:1px 0;border-radius:9px;font-weight:800;color:#fff;background:#5d605c}html.overlay #ovRoot.ppwin .pp-rt.fr7{background:#5f7d05}html.overlay #ovRoot.ppwin .pp-rt.fr8{background:#27873a}html.overlay #ovRoot.ppwin .pp-rt.fr0{background:#b3261e}',
      'html.overlay #ovRoot.pp-b .pp-rt[class*=" fr"]{border-radius:2px}',
      /* pp-merge-v1: the info card sits on top inside the same frame (A) or as one line in the head (B); the panel's club edge stands for the card's own */
      'html.overlay #ovRoot.pp-mg{min-width:400px}html.overlay #ovRoot.pp-mg .pp-info{border-bottom:1px solid #2a2a2a}html.overlay #ovRoot.pp-mg .pp-info .gt-pr{animation-duration:4s}',
      'html.overlay #ovRoot.pp-mg .pp-info .gs.gs-live.gt.gt2{width:100%!important;min-width:398px;border:0!important;border-radius:0!important;box-shadow:none!important;background:#161616!important;padding-left:12px!important}html.overlay #ovRoot.pp-mg .pp-info .gt2 .g2-r{padding-right:0}',
      'html.overlay #ovRoot.pp-mg-l .pp-info{border-bottom:0}html.overlay #ovRoot.pp-mg-l .pp-hd{border-top:1px solid #2a2a2a}',
      'html.overlay #ovRoot.ppwin .pp-ft.fqg b{color:#4cc35a}html.overlay #ovRoot.ppwin .pp-ft.fql b{color:#a7c53a}html.overlay #ovRoot.ppwin .pp-ft.fqy b{color:#e6bf3c}html.overlay #ovRoot.ppwin .pp-ft.fqo b{color:#f08a3a}html.overlay #ovRoot.ppwin .pp-ft.fqr b{color:#ef4f4f}'
    ].join('\n');
    document.head.appendChild(s);
  }
  Y.mods.pptab = { deskHtml: deskHtml, table: table, ovTick: ovTick, cfg: cfg, cols: function () { return C.map(function (c) { return c[0]; }); }, _S: S };
})();
