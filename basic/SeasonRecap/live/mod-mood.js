/* Yagobi v5.17 — 🗺️ 라커룸 분위기 지도: the squad on one map.
   Across: share of the minutes (who plays), up: morale as the game shows it. Four corners tell the story:
   happy core, content bench, tired starters, the corner where trouble starts. Rings mark a complaint, a promise
   or a contract running out; arrows show the morale change since last week (kept in this browser). Below, the
   mood of each line of the team and the warning signs a manager would want to hear first. Visible data only. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var LV = ['최악', '나쁨', '보통', '좋음', '아주 좋음', '최상'];
  var LINE = { GK: 'GK', CB: 'DEF', FB: 'DEF', LB: 'DEF', RB: 'DEF', CDM: 'MID', DM: 'MID', CM: 'MID', AM: 'MID', CAM: 'MID', LW: 'ATT', RW: 'ATT', W: 'ATT', ST: 'ATT' }, LINE_KO = { GK: '골키퍼', DEF: '수비', MID: '미드필드', ATT: '공격' };

  function months(d, iso) { if (!iso || !d.gameDate) return null; var a = new Date(d.gameDate), b = new Date(iso); return isNaN(a) || isNaN(b) ? null : Math.round((b - a) / (30.4 * 864e5)); }
  function lineOf(p) {
    if (p.keeper) return 'GK';
    var k = LINE[p.group] ? p.group : Y.dkKey && (p.pos || p.bestPos || p.poss) ? Y.dkKey(p) : p.pos;
    return LINE[k] || null;
  }
  function snapKey(d) { return Y.careerKey(d, 'moodlog'); }
  // One snapshot of everyone's morale a week; the last eight are kept.
  function snaps(d, list) {
    var L = Y.loadJson(snapKey(d), []) || [], last = L[L.length - 1], now = d.gameDate || '';
    if (now && (!last || (new Date(now) - new Date(last.t)) / 864e5 >= 7)) {
      var m = {}; list.forEach(function (x) { if (x.lv != null) m[x.p.name] = x.lv; });
      if (Object.keys(m).length) { L.push({ t: now, m: m }); if (L.length > 8) L = L.slice(-8); Y.saveJson(snapKey(d), L); }
    }
    return L;
  }

  function build(d) {
    var sq = (d.squad || []).filter(function (p) { return p && p.name; }); if (!sq.length) return null;
    var maxMin = Math.max(0, Math.max.apply(null, sq.map(function (p) { return +p.minutes || 0; })));
    var issues = {}; (d.issues || []).forEach(function (i) { if (i.player) issues[i.player] = i; });
    var proms = {}; (d.promises || []).forEach(function (p) { if (p.target && p.ongoing !== false) proms[p.target] = p; });
    var list = sq.map(function (p) { var lv = Y.moraleLevel(p.morale); return { p: p, lv: lv, share: maxMin ? Math.max(0, +p.minutes || 0) / maxMin : 0, line: lineOf(p), iss: issues[p.name] || null, pr: proms[p.name] || null, mo: p.loanedIn ? null : months(d, p.contract), inj: !!p.injured }; });
    var L = snaps(d, list), prev = null;
    for (var i = L.length - 1; i >= 0; i--) { if (L[i].t !== d.gameDate) { prev = L[i]; break; } }
    list.forEach(function (x) { var o = prev && prev.m[x.p.name]; x.dl = o != null && x.lv != null ? x.lv - o : 0; });
    var known = list.filter(function (x) { return x.lv != null; });
    var avg = known.length ? known.reduce(function (t, x) { return t + x.lv; }, 0) / known.length : null;
    var prevAvg = null; if (prev) { var vs = Object.keys(prev.m).map(function (k) { return prev.m[k]; }); prevAvg = vs.length ? vs.reduce(function (t, v) { return t + v; }, 0) / vs.length : null; }
    return { list: list, known: known, avg: avg, prevAvg: prevAvg, prevT: prev && prev.t, maxMin: maxMin };
  }
  function corner(x) { var hi = x.lv >= 3, play = x.share >= 0.45; return hi && play ? 'core' : hi ? 'bench' : play ? 'tired' : 'risk'; }
  var CORNERS = { core: ['💪', '행복한 핵심', '많이 뛰고 기분도 좋아요'], bench: ['🙂', '만족하는 벤치', '덜 뛰지만 괜찮아요'], tired: ['😓', '지쳐 가는 주전', '뛰고 있는데 기분이 처져요'], risk: ['⚠️', '불만이 자라는 곳', '못 뛰고 기분도 나빠요'] };

  // Share this render's snapshot with the position summary and the map opened later.
  function current(d, room) {
    if (!room) return build(d);
    if (!('model' in room)) room.model = build(d);
    return room.model;
  }
  function minuteShare(B, x) {
    return B.maxMin ? '팀 최다 출전 시간의 ' + Math.round(x.share * 100) + '% · ' + Math.max(0, +x.p.minutes || 0) + '분' : '출전 기록 전';
  }
  function minuteBar(B, x) {
    var text = minuteShare(B, x);
    return (B.maxMin ? '<meter class="rm-min" min="0" max="1" value="' + x.share + '" aria-label="' + text + '"></meter> ' : '') + text;
  }
  function positions(d, room) {
    var B = current(d, room);
    var rows = ['GK', 'DEF', 'MID', 'ATT'].map(function (k) {
      var xs = B && B.known.filter(function (x) { return x.line === k; });
      if (!xs || !xs.length) return '';
      var avg = xs.reduce(function (t, x) { return t + x.lv; }, 0) / xs.length;
      var low = xs.filter(function (x) { return x.lv <= 1; }).length;
      return '<div class="lr-pos-row"><b>' + LINE_KO[k] + '</b><i class="lr-bar" style="--v:' + (avg / 5) + '"></i><em>'
        + LV[Math.round(avg)] + ' · ' + xs.length + '명' + (low ? ' · 처진 선수 ' + low + '명' : '') + '</em></div>';
    }).join('');
    return '<div class="lr-pos">' + (rows || '<p>사기 기록이 없어요.</p>') + '</div>';
  }
  function signs(d, B) {
    var S = [];
    B.list.forEach(function (x) {
      var n = esc(x.p.name), start = S.length;
      if (x.iss) S.push([4 + (x.iss.agree || 0), '😠', n + ' · ' + esc(x.iss.text || '불만') + (x.iss.agree ? ' · 동조하는 선수 ' + x.iss.agree + '명' : ''), x.iss.agree >= 3 ? '동조가 많아 라커룸 전체로 번질 수 있어요' : '면담으로 먼저 풀어 보세요']);
      else if (x.lv != null && x.lv <= 1 && x.share < 0.45) S.push([3, '🪑', n + ' · 사기 ' + LV[x.lv], B.maxMin ? '출전 시간 불만으로 이어지기 쉬워요' : '사기를 확인해 보세요']);
      else if (x.lv != null && x.lv <= 1) S.push([2, '😞', n + ' · 사기 ' + LV[x.lv], '많이 뛰는데도 기분이 나빠요 · 칭찬이나 면담']);
      if (x.dl <= -2) S.push([2.5, '📉', n + ' · 사기가 일주일 새 ' + (-x.dl) + '단계 떨어졌어요', '무슨 일이 있었는지 살펴보세요']);
      if (x.pr && x.pr.daysLeft != null && x.pr.daysLeft <= 30 && (x.pr.pct || 0) < 80) S.push([3.5, '🤝', n + ' · 약속 「' + esc(x.pr.title || '') + '」 ' + x.pr.daysLeft + '일 남음', '지키지 못하면 크게 실망해요']);
      if (x.mo != null && x.mo <= 6 && x.mo >= 0 && x.share >= 0.45) S.push([1.5, '✍️', n + ' · 계약 ' + x.mo + '개월 남은 주전', '재계약 이야기를 꺼낼 때예요']);
      for (var i = start; i < S.length; i++) S[i].player = x;
    });
    var seen = Object.create(null); return S.sort(function (a, b) { return b[0] - a[0]; }).filter(function (x) { var k = x.player.p.id != null ? 'i' + x.player.p.id : 'n' + x.player.p.name; if (seen[k]) return false; seen[k] = 1; return true; }).slice(0, 6);
  }

  function card(d, o) {
    var B = current(d, o && o.room); if (!B || !B.known.length) return '';
    var pts = B.list.filter(function (x) { return x.lv != null; }).map(function (x, i) { return { x: x, l: 10 + x.share * 80, t: Math.max(29, Math.min(80, 84 - (x.lv / 5) * 64 + ((i * 37) % 11 - 5) * 1.3)) }; });
    // nudge apart faces that would sit on top of each other (a few passes are enough for a squad)
    // rm-read-v2 (Fable 12-12: names still collided): a face + name needs ~9% of the width and ~15% of the height; push the pair apart
    // along the axis that needs the shorter move, and keep every dot inside the box and clear of the corner captions
    var cl = function (q) { q.l = Math.max(9, Math.min(93, q.l)); q.t = Math.max(29, Math.min(80, q.t)); };
    for (var it = 0; it < 80; it++) { var moved = false; for (var a = 0; a < pts.length; a++) for (var b = a + 1; b < pts.length; b++) { var A = pts[a], Bp = pts[b], dx = Bp.l - A.l, dy = Bp.t - A.t, ox = 9 - Math.abs(dx), oy = 15 - Math.abs(dy); if (ox > 0 && oy > 0) { if (ox * 1.6 <= oy) { var px = ox / 2 + 0.2, sx = dx >= 0 ? 1 : -1; A.l -= px * sx; Bp.l += px * sx; } else { var py = oy / 2 + 0.2, sy = dy >= 0 ? 1 : -1; A.t -= py * sy; Bp.t += py * sy; } cl(A); cl(Bp); moved = true; } } if (!moved) break; }
    var dots = pts.map(function (q) {
      var x = q.x, left = Math.max(9, Math.min(93, q.l)), top = q.t, cls = [corner(x), x.iss ? 'iss' : '', x.pr ? 'pr' : '', x.inj ? 'inj' : ''].join(' ');
      var tip = x.p.name + ' · 사기 ' + LV[x.lv] + ' · ' + minuteShare(B, x) + (x.dl ? ' · 지난주보다 ' + (x.dl > 0 ? '▲' : '▼') + Math.abs(x.dl) : '') + (x.iss ? ' · 불만: ' + (x.iss.text || '') : '') + (x.pr ? ' · 약속: ' + (x.pr.title || '') : '') + (x.inj ? ' · 부상' : '') + (x.mo != null && x.mo <= 12 ? ' · 계약 ' + x.mo + '개월' : '');
      return '<span class="rm-dot ' + cls + '" data-pid="' + esc(x.p.name) + '" style="left:' + left.toFixed(1) + '%;top:' + Math.max(4, Math.min(94, top)).toFixed(1) + '%" title="' + esc(tip) + '">' + Y.faceHtml(x.p.id, x.p.name, 'face xs') + '<b>' + esc((Y.sqName || Y.lastName)(x.p.name)) + (x.dl ? '<u class="' + (x.dl > 0 ? 'up' : 'dn') + '">' + (x.dl > 0 ? '▲' : '▼') + '</u>' : '') + '</b></span>';
    }).join('');
    var counts = {}; B.known.forEach(function (x) { var c = corner(x); counts[c] = (counts[c] || 0) + 1; });
    var quads = ['bench', 'core', 'risk', 'tired'].map(function (k) { return '<div class="rm-q ' + k + '"><i>' + CORNERS[k][0] + '</i><b>' + CORNERS[k][1] + ' <em>' + (counts[k] || 0) + '</em></b><small>' + CORNERS[k][2] + '</small></div>'; }).join('');
    var S = o && o.room && o.room.signs || signs(d, B), avgLv = Math.round(B.avg), trend = B.prevAvg != null ? B.avg - B.prevAvg : null;
    var head = '<div class="rm-top"><div class="rm-temp b' + avgLv + '"><small>라커룸 온도</small><b>' + LV[avgLv] + '</b><span>' + (trend == null ? '다음 주부터 변화가 보여요' : Math.abs(trend) < 0.15 ? '지난주와 비슷해요' : (trend > 0 ? '▲ 지난주보다 좋아졌어요' : '▼ 지난주보다 처졌어요')) + '</span></div></div>';
    var AI = ''; try { AI = Y.mods.ai && Y.mods.ai.mood ? Y.mods.ai.mood(d, B, S) : ''; } catch (e) { AI = ''; } // v5.18: the coach's report
    return '<div class="card rmood"><h3>🗺️ 라커룸 분위기 지도<small>가로 = 팀 최다 출전 시간 대비 · 세로 = 사기 · 선수를 누르면 자세히</small></h3>' + head
      + '<div class="rm-map"><div class="rm-quads">' + quads + '</div>' + dots + '<span class="rm-ax x">출전 많음 →</span><span class="rm-ax y">사기 좋음 ↑</span></div>'
      + '<p class="rm-key"><span><i class="k iss"></i>불만</span><span><i class="k pr"></i>약속 진행 중</span><span><i class="k inj"></i>부상</span><span>▲▼ 지난주보다</span></p>'
      + (o && o.noSigns ? '' : S.length ? '<h4 class="ca-h">🚨 먼저 챙길 선수<small>불만 · 약속 마감 · 처진 사기 · 계약</small></h4><div class="rm-signs">' + S.map(function (s) { return '<div><i>' + s[1] + '</i><span><b>' + s[2] + '</b><small>' + esc(s[3]) + '</small></span></div>'; }).join('') + '</div>' : '<p class="rb-ok">😊 지금 급히 챙길 선수는 없어요.</p>')
      + AI + '</div>';
  }
  // sq-rooms-v1 (jacob 12-12 A): 선수단 › 한눈에 '먼저 챙길 선수' — the map's warning signs (불만 · 약속 · 사기 · 계약) in one list,
  //   most urgent first. The map card under it is drawn without its own sign tiles (card(d, { noSigns: 1 })).
  function care(d, room) {
    var B = current(d, room) || { list: [] }, S = B.list.length ? signs(d, B) : [];
    if (room) room.signs = S;
    // injuries are not repeated here: 부상자 명단 sits right beside this card (one info, one place)
    var TAG = { '😠': ['r', '불만'], '🪑': ['y', '사기'], '😞': ['y', '사기'], '📉': ['y', '사기 ▼'], '🤝': ['y', '약속'], '✍️': ['', '계약'] };
    var rows = S.map(function (s) {
      var x = s.player, t = TAG[s[1]] || ['', ''], label = s[2].slice(esc(x.p.name).length + 3) + ' · ' + esc(s[3]);
      return '<li data-pid="' + esc(x.p.name) + '"><i>' + s[1] + '</i><b>' + esc(x.p.name) + '</b>'
        + '<span title="' + label + ' · ' + minuteShare(B, x) + '">' + label + '<br>' + minuteBar(B, x) + '</span>'
        + (t[1] ? '<em class="' + t[0] + '">' + t[1] + '</em>' : '') + '</li>';
    });
    if (!rows.length) return '<div class="card rcare"><h3>🚨 먼저 챙길 선수</h3><p class="rb-ok">😊 라커룸에서 급히 챙길 선수는 없어요.' + (B.list.length && !B.maxMin ? ' 출전 기록 전' : '') + '</p></div>';
    return '<div class="card rcare"><h3>🚨 먼저 챙길 선수<small>불만 · 약속 · 사기 · 계약 · 급한 순</small></h3><ul class="rc-l">' + rows.join('') + '</ul></div>';
  }
  (function () { if (document.getElementById('rcareCss')) return; var c = document.createElement('style'); c.id = 'rcareCss';
    c.textContent = '.rcare .rc-l{list-style:none;margin:0;padding:0}.rcare .rc-l li{display:grid;grid-template-columns:24px minmax(110px,max-content) minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 2px;border-top:1px solid var(--line);font-size:13px;cursor:pointer}.rcare .rc-l li:hover{background:var(--soft)}'
      + '.rcare .rc-l i{font-style:normal;font-size:15px;text-align:center}.rcare .rc-l b{white-space:nowrap}.rcare .rc-l b small{color:var(--muted);font-size:11px;font-weight:600;margin-left:3px}.rcare .rc-l span{color:var(--muted);font-size:12.5px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '.rcare .rc-l em{font-style:normal;font-size:11.5px;font-weight:700;padding:2px 9px;border-radius:999px;background:var(--soft);white-space:nowrap}.rcare .rc-l em.r{background:rgba(var(--uic1_12_2r, 220, 60, 50), .16);color:var(--uic1_14_2, #ff6b5e)}.rcare .rc-l em.y{background:rgba(var(--uic2_16_1r, 245, 165, 36), .16);color:var(--warn,var(--uic2_16_1, #f5a524))}';
    document.head.appendChild(c); })();
  Y.mods.mood = { card: card, build: build, care: care, positions: positions };
})();
