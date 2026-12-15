/* 📺 야고비 중계 노트 (pnote-v1 → note-v2, jacob 2026-12-05/06). Lab switch 'yagobi.lab.pnote', default OFF.
   Runs only in its own window over FM ("?overlay=1&note=1"): one small broadcast-style card at a time, flush to the top
   edge of FM's picture, centred; it fades out like the 비서 (jacob: "떳다가 흐려지는건어때 비서말처럼"), or stays (항상).
   · What: situation cards first (our goal → 득점왕 레이스 / 시즌 몇 호골 / 순위, their goal → 실점한 경기 성적, sub → that
     player's record, 경고 · 퇴장, early 상대 전적 · 라이벌, 42′ 전반 요약, late 체력 · 다음 경기…), otherwise a random card
     (FM's own match numbers, 15-minute flow, season · league · mood · money · cup …), each at most once a match.
   · Only what 야고비 already reads; nothing a single player's today-stats card would show (FM27 Player Stats does that);
     the chat's number strip (점유율 · 슈팅 · 유효 · xG) is not repeated while it is on.
   · When: as a 3D highlight starts, after a goal once FM27 Match Portraits' post-goal card has gone (25 s), and in
     quiet spells; never ~25′ / ~70′ (PLAYER FOCUS); ≥3 game minutes apart. No spoilers: every number is ≥15 s old.
   · 그래픽 (default, jacob 12-06 "그래픽이좋다") or 심플 (two lines of text); ⤢ switches, ✥ moves every window, ✕ closes
     (a second ✕ turns it off for that match). Writes only 'yagobi.pnote' (settings), 'yagobi.pnote.m' (per match) and 'yagobi.pnote.ts' (final team numbers of the
     last 12 matches, for the right-hand 평소 대비 panel). Every card has a right-hand 보조 정보 panel when the data is there. */
(function () {
  'use strict';
  var Y = window.YG = window.YG || {};
  var H = null, S = { id: '', n: 0, last: -99, lastAt: 0, shown: {}, x: 0, off: 0, buf: [], sbuf: [], flow: {}, q: [], on3d: 0, off3dAt: 0, on3dAt: 0, goalAt: 0, vis: '', cur: null, hover: 0, facts: null, gl: null, seen: null, yel: {}, red: {} };
  var FADE_MS = 1200, GAP = 3, MAX = 30, SKIP = [[24, 30], [69, 75]];
  var STYLES = ['gfx', 'simple'];
  var CATS = [['sit', '상황'], ['num', '경기 숫자'], ['season', '시즌·리그'], ['opp', '상대팀'], ['rival', '라이벌·징크스'], ['goal', '도전·업적'], ['race', '시즌 레이스'], ['mood', '약속·분위기'], ['money', '이적·가치'], ['cup', '컵·스타일·신문'], ['player', '선수 노트'], ['mem', '기억']];
  function cfg() { var c = H.loadJson('yagobi.pnote', {}) || {}; return { st: STYLES.indexOf(c.st) >= 0 ? c.st : 'gfx', off: c.off || {}, op: (function () { var o = +((H.loadJson('yagobi.overlay', {}) || {}).op), L = [70, 86, 100]; return L.indexOf(o) >= 0 ? o : L.indexOf(+c.op) >= 0 ? +c.op : 86; })() }; }
  var CSS = 'html.notewin,html.notewin body{background:var(--uin8, #0e1729)!important;margin:0;overflow:hidden}html.notewin body>*:not(#ovRoot){display:none!important}html.notewin #ovRoot::before,html.notewin #ovRoot::after,html.notewin body::before,html.notewin body::after,html.notewin::before,html.notewin::after{display:none!important}html.notewin #ovRoot{background:none!important;border:0!important;box-shadow:none!important;padding:0!important;margin:0!important;border-radius:0!important;width:auto!important;max-width:none!important;min-height:0!important;position:fixed;left:0;top:0;z-index:2147483000;display:inline-block;font-family:"Noto Sans KR","Malgun Gothic",sans-serif;color:var(--uin38, #e8ecf4)}'
    + '.nx{display:inline-block;width:460px;background:var(--uin8, #0e1729);border:1px solid var(--uic9_7_0, #2c3d5e);border-top:0;border-radius:0 0 12px 12px;overflow:hidden;font-feature-settings:"tnum"}.nx.simple{width:auto;min-width:300px;max-width:520px}.nx.sd{width:600px}'
    + '.nx-sd{flex:none;width:150px;align-self:stretch;margin:5px 0 5px auto;border-left:1px solid var(--uin13, #22304f);padding:0 0 0 11px;display:flex;flex-direction:column;justify-content:center;min-width:0}.nx-sd span{font-size:10.5px;font-weight:800;color:var(--uin27, #8b97ab);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nx-sd b{font-size:15.5px;font-weight:900;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;line-height:1.2}.nx-sd i{font-style:normal;font-size:11px;color:var(--uin30, #9fb0cc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.nx-hd{display:flex;align-items:stretch;height:22px;font-size:11.5px;font-weight:900;background:var(--uin10, #16213a)}.nx-hd .c{background:var(--uic3_17_1, #ffcf4a);color:var(--uin8, #1b1400);display:flex;align-items:center;padding:0 14px 0 9px;clip-path:polygon(0 0,100% 0,calc(100% - 7px) 100%,0 100%);white-space:nowrap}.nx-hd .t{flex:1;display:flex;align-items:center;padding:0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.nx-hd .m{display:flex;align-items:center;padding:0 6px;color:var(--uin27, #8b97ab);font-weight:800}'
    + '.nx-hd button{width:20px;border:0;background:none;color:var(--uin27, #8b97ab);font-size:11px;cursor:pointer;padding:0}.nx-hd button:hover{color:#fff;background:var(--uic9_7_0, #2c3d5e)}'
    + '.nx-bd{height:56px;display:flex;align-items:center;gap:10px;padding:0 12px}.nx.simple .nx-bd{height:auto;padding:6px 12px 7px}.nx-tx{min-width:0;flex:1}.nx-l1{font-size:15px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nx-l1 em,.nx-tx em{font-style:normal;color:var(--uic3_17_1, #ffcf4a)}.nx-l2{font-size:12px;color:var(--uin30, #9fb0cc);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:1px}'
    + '.nx-ph{width:38px;height:38px;border-radius:50%;flex:none;overflow:hidden;box-shadow:0 0 0 2px var(--uic3_17_1, #ffcf4a);background:linear-gradient(135deg,var(--uic9_8_0, #34466e),var(--uin13, #22304f));display:flex;align-items:center;justify-content:center;font-weight:900;font-size:12px}.nx-ph img{width:100%;height:100%;object-fit:cover}.nx-ic{font-size:19px}'
    + '.nx-tm{display:flex;align-items:center;gap:4px;font-weight:900;font-size:13px;color:var(--uin34, #c9d2e3);white-space:nowrap}.nx-tm i{width:4px;height:18px;border-radius:2px;display:inline-block}.nx-big{font-size:20px;font-weight:900;min-width:44px;text-align:center}.nx-up{font-weight:900;color:var(--uic5_17_1, #6fe3a0)}.nx-up.dn{color:var(--uic1_15_1, #ff8a7a)}'
    + '.nx-bar{flex:1;min-width:90px}.nx-bar div{font-size:10.5px;color:var(--uin30, #9fb0cc);text-align:center;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nx-bar p{display:flex;height:6px;border-radius:3px;overflow:hidden;gap:2px;margin:3px 0 0}.nx-bar p i{display:block}'
    + '.nx-dots{display:flex;gap:3px}.nx-dots i{width:18px;height:18px;border-radius:50%;font-style:normal;font-size:10px;font-weight:900;display:flex;align-items:center;justify-content:center;color:var(--uin8, #0e1729)}.nx-dots i.w{background:var(--uic5_17_1, #6fe3a0)}.nx-dots i.d{background:var(--uin34, #c9d2e3)}.nx-dots i.l{background:var(--uic1_14_2, #ff6b6b)}.nx-dots i.y{background:var(--uic3_17_1, #ffcf4a);width:12px;height:12px}.nx-dots i.o{background:var(--uin13, #22304f);width:12px;height:12px}'
    + '.nx-gauge{width:110px;height:7px;border-radius:4px;background:var(--uin13, #22304f);position:relative;flex:none}.nx-gauge i{position:absolute;left:0;top:0;bottom:0;border-radius:4px;background:var(--uic3_17_1, #ffcf4a)}.nx-gauge u{position:absolute;top:-4px;width:2px;height:15px;background:#fff}'
    + '.nx-rk{display:flex;flex-direction:column;gap:1px;font-size:11.5px;flex:1}.nx-rk div{display:flex;align-items:center;gap:5px}.nx-rk b{width:14px;color:var(--uin27, #8b97ab)}.nx-rk span{width:110px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nx-rk u{height:5px;border-radius:3px;background:var(--uic9_9_0, #3a4e78);display:block}.nx-rk .me span{color:var(--uic3_17_1, #ffcf4a);font-weight:800}.nx-rk .me u{background:var(--uic3_17_1, #ffcf4a)}.nx-rk i{font-style:normal;font-weight:900}'
    + '.nx-sp{display:flex;align-items:flex-end;gap:2px;height:34px}.nx-sp i{width:8px;border-radius:2px 2px 0 0;display:block}.nx-pie{width:36px;height:36px;border-radius:50%;flex:none;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:900;position:relative}.nx-pie:after{content:"";position:absolute;inset:7px;border-radius:50%;background:var(--uin8, #0e1729)}.nx-pie span{position:relative;z-index:1}'
    + '.nx-bw{display:flex;flex-direction:column;align-items:center;gap:2px}.nx-bw span{font-size:10.5px;color:var(--uin30, #9fb0cc);white-space:nowrap}.nx-bw .nx-sp{height:32px}'
    + '.nx-card{width:14px;height:19px;border-radius:2px;background:var(--uic3_17_1, #ffcf4a);flex:none}.nx-card.r{background:var(--uic1_13_2, #ff4d4d)}svg{flex:none}'
    + '.nx-bye{padding:6px 12px;font-size:12px;color:var(--uin35, #c8d4e8);white-space:nowrap}.pnt-mv{display:flex;gap:6px;justify-content:center;padding:5px 8px;border-top:1px dashed var(--uic3_17_1, #f2c94c);background:var(--uin8, #0e1729)}.pnt-mv button{font:600 12px sans-serif;padding:3px 10px;border-radius:7px;border:0;background:var(--uic3_17_1, #f2c94c);color:var(--uin7, #111);cursor:pointer}';
  function esc(s) { return H.esc(String(s == null ? '' : s)); }
  function num(v) { return Math.round(v * 10) / 10; }

  // ── what 야고비 knows about each of our players (for the 선수 노트 card) ──
  // ── what 야고비 knows about each of our players (worked out once a match from FM's season stats + 야고비's match log) ──
  function buildFacts(d, m, mh) {
    var F = {}, sq = d.squad || [], P = {}, opp = H.cleanName(mh ? m.away : m.home);
    try { P = H.perfAll(d) || {}; } catch (e) { P = {}; }
    var G = (P.games || []).filter(function (g) { return g && !g.multi; });
    var bestG = 0, bestA = 0; sq.forEach(function (p) { if (p) { bestG = Math.max(bestG, p.goals || 0); bestA = Math.max(bestA, p.assists || 0); } });
    sq.forEach(function (p) {
      if (!p || !p.name) return; var k = H.cleanName(p.name), f = F[k] = { k: k, name: p.name, id: p.id, num: p.number, pos: H.posName ? H.posName(p.pos) || '' : (p.pos || ''), age: p.age, avg: p.rating > 0 ? p.rating : null, form: [], h2h: null, off: null, chase: null, streak: 0, score: 0, keeper: !!p.keeper };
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

  // ── a card's lines ──
  function chips(f, oppName) {
    var c = [];
    if (f.chase) c.push('📒 <b>' + chaseTxt(f) + '</b> = 시즌 ' + f.chase.M + '호' + (f.chase.first ? ', 팀에서 처음' : ''));
    if (f.streak >= 2) c.push('🔥 ' + f.streak + '경기 연속 골');
    if (f.h2h) c.push('⚔ ' + esc(oppName) + '전 ' + f.h2h.n + '경기 ' + (f.h2h.g ? f.h2h.g + '골' : f.h2h.a ? f.h2h.a + '도움' : '평균 ' + (f.h2h.r ? num(f.h2h.r).toFixed(1) : '-')));
    return c;
  }
  function chaseTxt(f) { return f.chase ? f.chase.left + f.chase.w + ' 더' : ''; }
  function sayLine(f, oppName, cond) {
    var nm = f.name.split(' ').slice(-1)[0], J = H.jos;
    if (f.h2h && f.h2h.g >= 2) return esc(oppName) + '만 만나면 터지네요. ' + (cond != null && cond < 65 ? '체력이 걱정이지만 조금 더 볼까요?' : '오늘도 믿어 봐요.');
    if (f.chase) return esc(nm) + ', 시즌 ' + f.chase.M + '호까지 ' + chaseTxt(f) + '예요. ' + (f.off && cond != null && cond < 70 ? '보통 ' + f.off + '분쯤 빼는데, 조금 더 둘까요?' : '찬스 오면 이 선수 쪽으로요.');
    if (f.streak >= 2) return esc(J(nm, '이', '가')) + ' ' + f.streak + '경기 연속 골 중이에요. 기록 이어 가 봐요.';
    if (cond != null && cond < 62 && f.off) return esc(nm) + ' 체력이 ' + cond + '%예요. 보통 ' + f.off + '분쯤 바꿔 왔어요.';
    return esc(nm) + ' 오늘 흐름 괜찮아요. 계속 지켜볼게요.';
  }
  function view(f, now, cond, oppName) {
    var d = now != null && f.avg ? now - f.avg : null;
    return { f: f, now: now, cond: cond, d: d, chips: chips(f, oppName), say: sayLine(f, oppName, cond), opp: oppName };
  }
  function sample() { var t = Date.now(), old = null; for (var i = 0; i < S.buf.length; i++) { if (t - S.buf[i].t >= 15000) old = S.buf[i]; } return old || S.buf[0] || null; }
  function pick(d, m, mh, min) {
    if (!S.facts || S.factsFor !== S.id) { S.facts = buildFacts(d, m, mh); S.factsFor = S.id; }
    var men = (mh ? m.hMen : m.aMen) || [], old = sample(), held = {};
    if (old) men.forEach(function (p) { if (p && p.name && (p.goals | 0) > ((old.g[p.name]) | 0)) held[p.name] = 1; });   // a goal FM has not shown yet: not this player
    var oppName = H.cleanName(mh ? m.away : m.home);
    var c = men.filter(function (p) { return p && p.name && !p.red && !held[p.name] && !S.shown[H.cleanName(p.name)] && S.facts[H.cleanName(p.name)] && !S.facts[H.cleanName(p.name)].keeper; })
      .map(function (p) { var f = S.facts[H.cleanName(p.name)], r = old && old.r[p.name] != null ? old.r[p.name] : null; return { p: p, f: f, r: r, s: f.score + (r != null && f.avg && r - f.avg >= 0.6 ? 1.5 : 0) + (p.cond != null && p.cond < 66 && f.off ? 1 : 0) }; })
      .filter(function (o) { return o.s >= 1.5 || (o.r != null && o.f.avg && o.r - o.f.avg >= 0.8); })
      .sort(function (a, b) { return b.s - a.s || (b.r || 0) - (a.r || 0); })[0];
    if (!c) return null;
    S.shown[c.f.k] = 1;
    var cond = old && old.c[c.p.name] != null ? old.c[c.p.name] : (c.p.cond != null ? Math.round(c.p.cond) : null);
    return view(c.f, c.r, cond, oppName);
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
  /* jinx-short-v1 (jacob's photo 12-11: '이기면 계속 이겨요 — 승리 다음 경기 승점 2.40…' cut off, hard to read): FM report sentences are split into
     a short headline + one plain line 'X 평균 승점 2.4 · 평소 1.6', and a finding that fits today's match (after a win/loss, rest, weekday) goes first */
  var JX = [
    [/승리 다음|after a win/i, 'afterwin', '이긴 다음 경기', '이기면 계속 이겨요', '이기면 방심해요'],
    [/패배 다음|after a loss|after a defeat/i, 'afterloss', '진 다음 경기', '지면 바로 반등해요', '지면 연패 조심'],
    [/휴식 후|쉬고|break|rest/i, 'afterbreak', '10일 넘게 쉬고 온 날', '쉬고 오면 강해요', '쉬고 오면 무거워요'],
    [/3일 안에|빡빡한|tight|congest/i, 'tight', '3일 안에 또 뛰는 날', '빡빡해도 강해요', '빡빡하면 지쳐요'],
    [/컵 경기|cup/i, 'aftercup', '컵 경기 다음 리그', '컵 다음엔 더 강해요', '컵 다음엔 무거워요'],
    [/주중|midweek/i, 'midweek', '주중 경기', '주중 경기 강자', '주중엔 무거워요'],
    [/주말|weekend/i, 'weekend', '주말 경기', '주말의 지배자', '주말 징크스']];
  var JDAY = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
  function jinxOne(s) {
    s = String(s || ''); if (s.indexOf('—') < 0) return s ? { raw: s, k: 'raw', head: s, lab: '', ppg: null } : null;   /* an older/odd line: shown as it is */
    var pg = /([\d]+(?:\.\d+)?)\s*(?:\(|points|$)/.exec(s.replace(/.*승점\s*/, '')), r = /\((\d+)-(\d+)-(\d+)\)/.exec(s), bad = /징크스|무거|방심|연패|후유증|바닥|조심|jinx|complacent|heavy|tired|hangover/i.test(s), k = null, lab = '', head = '';
    for (var i = 0; i < JX.length; i++) if (JX[i][0].test(s)) { k = JX[i]; break; }
    if (k) { lab = k[2]; head = k[bad ? 4 : 3]; }
    else { var dy = JDAY.filter(function (d) { return s.indexOf(d) >= 0; })[0]; if (!dy) return null; lab = dy + ' 경기'; head = dy + (bad ? ' 징크스' : ' 강자'); k = [0, 'day' + JDAY.indexOf(dy)]; }
    return { k: k[1], lab: lab, head: head, bad: bad, ppg: pg ? Math.round(+pg[1] * 10) / 10 : null, n: r ? +r[1] + +r[2] + +r[3] : 0 };
  }
  function jinxToday(c) {
    var today = Date.parse(c.m.date || c.d.gameDate || ''), on = {}; if (isNaN(today)) return on;
    var dw = new Date(today).getUTCDay(); on['day' + dw] = 1; if (dw === 0 || dw === 6) on.weekend = 1; else if (dw >= 2 && dw <= 4) on.midweek = 1;
    var p = (c.d.recent || []).filter(function (g) { return g && g.date && Date.parse(g.date) < today; })[0];
    if (p) { if (p.res === 'W') on.afterwin = 1; if (p.res === 'L') on.afterloss = 1; var gap = Math.round((today - Date.parse(p.date)) / 864e5); if (gap >= 10) on.afterbreak = 1; if (gap >= 1 && gap <= 3) on.tight = 1; if (p.league === false) on.aftercup = 1; }
    return on;
  }
  function jinxCard(c) {
    var J = (c.d.extras || {}).jinx; if (!J || !J.length) return null;
    var F = J.map(jinxOne).filter(Boolean); if (!F.length) return null;
    var on = jinxToday(c), hit = F.filter(function (f) { return on[f.k]; }), f = hit[0] || F[0];
    var R = c.d.records || {}, h = R.home || {}, a = R.away || {}, P = (h.played || 0) + (a.played || 0), avg = P >= 5 ? Math.round(((h.won || 0) * 3 + (h.drawn || 0) + (a.won || 0) * 3 + (a.drawn || 0)) / P * 10) / 10 : null;
    return { tag: '징크스', t: hit.length ? '오늘이 딱 그날' : '이 팀의 징크스', g: icon(f.bad ? '🔮' : '🍀'),
      l1: '<em' + (f.bad ? ' class="bad"' : '') + '>' + E(f.head) + '</em>',
      l2: f.raw ? '' : E(f.lab) + (f.ppg != null ? ' 평균 승점 ' + f.ppg.toFixed(1) : '') + (avg != null && f.ppg != null ? ' · 평소 ' + avg.toFixed(1) : '') };
  }
  function memCard(c) { var Y0 = window.YG; if (!Y0.coHist) { if (!S.chAsk && window.YG_FM) { S.chAsk = 1; try { window.YG_FM().loadMod('cohist'); } catch (e) { } } return null; } try { return Y0.coHist.strip(c.d, c.m, c.mh, icon); } catch (e) { return null; } }   // cohist-v1
  function icon(t) { return '<div class="nx-ph nx-ic">' + t + '</div>'; }
  function tmc(c, us, right) { var t = us ? c.U : c.T; return '<div class="nx-tm">' + (right ? E(t.s) + '<i style="background:' + t.col + '"></i>' : '<i style="background:' + t.col + '"></i>' + E(t.s)) + '</div>'; }
  function vs(c, a, b, lb, fa, fb) { return tmc(c, 1) + '<b class="nx-big">' + (fa != null ? fa : a) + '</b><div class="nx-bar"><div>' + lb + '</div><p><i style="width:' + pct(a, b).toFixed(0) + '%;background:' + c.U.col + '"></i><i style="flex:1;background:' + c.T.col + '"></i></p></div><b class="nx-big">' + (fb != null ? fb : b) + '</b>' + tmc(c, 0, 1); }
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
  function firstRec(c, us) { var o = { n: 0, w: 0, d: 0, l: 0, res: [] }; recs(c).forEach(function (r) { var mh = r.mineHome != null ? !!r.mineHome : r.home === c.d.club, f = null; r.ev.forEach(function (e) { var t = gMin(e); if (e && e.k === 'goal' && t && (!f || t < f.t)) f = { t: t, us: !!e.home === mh }; }); if (!f || f.us !== !!us) return;
    var a = +(mh ? r.hs : r['as']), b = +(mh ? r['as'] : r.hs), x = a > b ? 'W' : a < b ? 'L' : 'D'; o.n++; o[x === 'W' ? 'w' : x === 'D' ? 'd' : 'l']++; o.res.push(x); }); return o; }
  // fj-note-v1 helpers
  function lgBoard(c, re) { var B = ((c.d.stats || {}).league || []).filter(function (b) { return b && re.test(String(b.title || '')) && !/평균|기대|90|당|xG|%/i.test(String(b.title || '')); })[0]; return B && Array.isArray(B.rows) && B.rows.length ? B : null; }
  function preCar(c) { var pre = H.loadJson('yagobi.fj.pre', {}) || {}; return pre.car && H.cleanName(pre.club || '') === H.cleanName(c.d.club || '') ? pre.car : null; }
  function manOf(c, n) { var k = H.cleanName(n); return ((c.mh ? c.m.hMen : c.m.aMen) || []).filter(function (p) { return p && H.cleanName(p.name) === k; })[0] || null; }
  function fji(id) {   // fj-note-v1: the 방송 패널 icon set (v6-art-fj.css, lazy, ~100 KB) as the card's picture
    try { if (!document.getElementById('fja-css')) { var l = document.createElement('link'); l.id = 'fja-css'; l.rel = 'stylesheet'; l.href = '/v6-art-fj.css'; document.head.appendChild(l); } } catch (e) { }
    return '<div class="nx-ph nx-ic nx-fji"><i class="fji fji-' + id + '" style="--fjs:30px"></i></div>';
  }
  function fjStar(c, half) {   // PLAYER FOCUS 대신: ≥10 min on the pitch with a rating of 7.0+, or a goal / assist; numbers ≥15 s old; once a half
    var old = sample(); if (!old) return null; var men = (c.mh ? c.m.hMen : c.m.aMen) || [], pk = H.pick ? H.pick() : null, best = null;
    men.forEach(function (p) { if (!p || !p.name || p.red || S.shown['fjs:' + p.name]) return; var r = (old.r || {})[p.name], g = (old.g || {})[p.name] | 0, held = (p.goals | 0) > g, a = held ? 0 : p.assists | 0;
      if (r == null || (p.min != null && p.min < 10)) return; if (!(r >= 7.0 || g + a > 0)) return; var sc = r + g * 0.8 + a * 0.5 + (pk && H.cleanName(pk.name) === H.cleanName(p.name) ? 0.15 : 0); if (!best || sc > best.sc) best = { p: p, r: r, g: g, a: a, sc: sc }; });
    if (!best) return null; var p = best.p, sp = sq(c, p.name) || {}, avg = sp.rating > 0 ? +sp.rating : null, d = avg ? best.r - avg : null; S.shown['fjs:' + p.name] = 1;
    var f = (S.facts || {})[H.cleanName(p.name)], form = f && f.form ? f.form.slice(-4) : [], isPk = pk && H.cleanName(pk.name) === H.cleanName(p.name);
    var st = [best.g ? best.g + '골' : '', best.a ? best.a + '도움' : '', p.shots > 0 ? '슈팅 ' + p.shots : '', p.keyPasses > 0 ? '키패스 ' + p.keyPasses : '', p.tackles > 0 ? '태클 ' + p.tackles : '', p.saves > 0 ? '선방 ' + p.saves : '', p.passes >= 10 && p.passesOk != null ? '패스 ' + Math.round(p.passesOk / p.passes * 100) + '%' : ''].filter(Boolean).slice(0, 4);
    return { tag: '주인공', t: half + ' 주인공' + (isPk ? ' · ★ 내가 찍은 선수' : ''), g: face(c, p.name, sp.id) + (form.length >= 2 ? spark(form.concat([best.r])) : ''),
      l1: '<em>' + E(ln(p.name)) + '</em> 평점 ' + f1(best.r) + (d != null && Math.abs(d) >= 0.2 ? ' · 시즌 평균 ' + f1(avg) + ' <span class="nx-up' + (d < 0 ? ' dn' : '') + '">' + (d > 0 ? '▲' : '▼') + f1(Math.abs(d)) + '</span>' : ''), l2: st.join(' · ') };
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
  var CARDS = [
    // ── 상황 카드 ──
    { id: 'race', cat: 'sit', sit: ['goal_us'], make: function (c) {
      var b = (((c.d.stats || {}).league) || []).filter(function (x) { return x && /득점|골|goal/i.test(x.title || ''); })[0], who = c.ev && c.ev.name; if (!b || !who) return null;
      var rows = b.rows || [], k = H.cleanName(who), at = -1; rows.forEach(function (r, i) { if (at < 0 && H.cleanName(r.name) === k) at = i; }); if (at < 0) return null;
      var top = rows.slice(0, 3), R = top.map(function (r, i) { return { n: i + 1, name: ln(r.name), v: r.value, me: H.cleanName(r.name) === k }; }); if (at > 2) R[2] = { n: at + 1, name: ln(who), v: rows[at].value, me: 1 };
      var gap = at === 0 && rows[1] ? (rows[0].value - rows[1].value) : rows[0] ? rows[0].value - rows[at].value : 0;
      return { tag: '리그', t: '득점왕 레이스', g: face(c, who) + rank(R), l1: '<em>' + E(ln(who)) + '</em> ' + rows[at].value + '골 · 리그 ' + (at + 1) + '위', l2: at === 0 ? '2위와 ' + gap + '골 차' : '1위와 ' + gap + '골 차' };
    } },
    { id: 'tally', cat: 'sit', sit: ['goal_us'], make: function (c) {
      var who = c.ev && c.ev.name, p = who && sq(c, who); if (!p) return null; var n = (p.goals || 0) + (c.ev.today || 1);
      var G = games(c).slice(0, 10).reverse(), k = H.cleanName(who), per = G.map(function (g) { var x = (g.ps || []).filter(function (q) { return H.cleanName(q.n) === k; })[0]; return x ? x.g || 0 : 0; }), td = c.ev.today || 1, l5 = per.slice(-4).reduce(function (t, v) { return t + v; }, 0) + td;   /* tally-today-v1 (jacob's photo 12-09 'Powell 3호 · 최근 5경기 0골'): today's goal counts, 5 bars = the last 4 games + today, with a label */
      return { tag: '기록', t: E(ln(who)) + ' 시즌 ' + n + '호', g: face(c, who) + (per.length >= 3 ? '<div class="nx-bw">' + bars(per.slice(-4).concat([td]), '#5d74a8', Math.min(4, per.length)) + '<span>경기별 골 · 끝이 오늘</span></div>' : ''), l1: '<em>' + n + '골</em>' + (n === 10 ? ' · 두 자릿수 득점!' : n % 5 === 0 ? ' · ' + n + '골 고지' : ''), l2: per.length >= 3 ? '오늘 포함 최근 ' + (Math.min(4, per.length) + 1) + '경기 ' + l5 + '골' : '이번 시즌 ' + (p.apps || 0) + '경기' };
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
      var who = c.ev && c.ev.name, p = who && sq(c, who); if (!p) return null; var k = H.cleanName(who), G = games(c), sub = G.filter(function (g) { return (g.ps || []).some(function (q) { return H.cleanName(q.n) === k && q.m > 0 && q.m <= 35; }); });
      var gs = sub.reduce(function (t, g) { return t + ((g.ps || []).filter(function (q) { return H.cleanName(q.n) === k; })[0].g || 0); }, 0);
      return { tag: '교체', t: E(ln(who)) + ' 투입', g: face(c, who), l1: '<em>' + E(ln(who)) + '</em> · 시즌 ' + (p.apps || 0) + '경기 ' + (p.goals || 0) + '골' + (p.assists ? ' ' + p.assists + '도움' : ''), l2: sub.length ? '교체로 짧게 뛴 ' + sub.length + '경기 ' + gs + '골' : p.rating > 0 ? '시즌 평점 ' + f1(p.rating) : '' };
    } },
    { id: 'yellow', cat: 'sit', sit: ['yellow'], make: function (c) {
      var who = c.ev && c.ev.name; if (!who) return null;
      return { tag: '경고', t: '경고 받은 선수', g: face(c, who) + '<div class="nx-card"></div>', l1: '<em>' + E(ln(who)) + '</em> · 한 장 더면 퇴장', l2: c.min >= 60 ? '바꿔 줄지 고민할 때예요' : '거친 태클은 조심해야 해요' };
    } },
    { id: 'rednext', cat: 'sit', sit: ['red_us'], make: function (c) {
      var who = c.ev && c.ev.name, n = nextGame(c); if (!who || !n) return null;
      return { tag: '퇴장', t: E(ln(who)) + ' 퇴장', g: face(c, who) + '<div class="nx-card r"></div>', l1: '다음 <em>' + (n.home ? '홈' : '원정') + ' · ' + E(H.cleanName(n.opp)) + '</em>에 못 나와요', l2: '대신 뛸 선수를 생각해 둘 때예요' };
    } },
    // ── 시간에 맞는 카드 ──
    { id: 'h2h', cat: 'sit', at: [2, 18], make: function (c) {
      var n = (c.d.next || []).filter(function (g) { return g && H.cleanName(g.opp) === H.cleanName(c.oppName); })[0], M = (n && n.meetings) || [];
      var G = M.length ? M.map(function (g) { return g.res; }) : games(c).filter(function (g) { return H.cleanName(g.opp) === H.cleanName(c.oppName); }).map(function (g) { return g.res; }); if (!G.length) return null;
      var w = G.filter(function (r) { return r === 'W'; }).length, dr = G.filter(function (r) { return r === 'D'; }).length;
      return { tag: '상대 전적', t: E(c.oppName) + ' 상대 최근 ' + G.length + '경기', g: dots(G.slice(0, 6).reverse()), l1: '<em>' + w + '승 ' + dr + '무 ' + (G.length - w - dr) + '패</em>', l2: '' };
    } },
    { id: 'rival', cat: 'rival', at: [2, 30], make: function (c) {
      var r = (c.d.extras || {}).rival; if (!r || H.cleanName(r.team) !== H.cleanName(c.oppName) || !r.played) return null;
      return { tag: '라이벌', t: E(r.subtitle || r.title || '라이벌전'), g: '<div class="nx-pie" style="background:conic-gradient(var(--uic5_17_1, #6fe3a0) 0 ' + pct(r.won, r.played - r.won) + '%,#c9d2e3 0 ' + pct(r.won + r.drawn, r.lost) + '%,#ff6b6b 0)"><span>' + r.played + '</span></div>', l1: '<em>' + r.won + '승 ' + r.drawn + '무 ' + r.lost + '패</em>', l2: E(r.verdict || '') + (r.gf != null ? ' · 득실 ' + r.gf + ':' + r.ga : '') };
    } },
    { id: 'oppform', cat: 'opp', at: [3, 30], make: function (c) {
      var o = oppRow(c); if (!o) return null; var f = String(o.form || '').split('').slice(-5);
      return { tag: '상대팀', t: '오늘 상대 ' + E(c.oppName), g: f.length ? dots(f) : '', l1: '<em>' + o.pos + '위</em> · 승점 ' + o.points, l2: '득점 ' + o.gf + ' · 실점 ' + o.ga };
    } },
    { id: 'half', cat: 'num', at: [42, 45], make: function (c) {
      var x = pair(c, 'ExpectedGoals'), s = pair(c, 'TotalShots'), p = pair(c, 'TotalPossession'); if (!x || !s) return null;
      return { tag: '전반', t: '전반 요약', g: vs(c, x[0], x[1], '슈팅 ' + s[0] + ' : ' + s[1] + (p ? ' · 점유 ' + Math.round(p[0]) + '%' : ''), f2(x[0]), f2(x[1])), l1: 'xG <em>' + f2(x[0]) + '</em> : ' + f2(x[1]), l2: '슈팅 ' + s[0] + ' : ' + s[1] };
    } },
    { id: 'goalobj', cat: 'season', at: [52, 70], make: function (c) {
      var ms = (c.d.missions || []).filter(function (x) { return x && x.category === '순위' && x.state !== 1; })[0], me = myRow(c); if (!ms || !me) return null; var P = proj(c);
      return { tag: '시즌 목표', t: E(ms.name), g: icon('🎯'), l1: '지금 <em>' + (P ? P.to : me.pos) + '위</em>' + (P && P.from != null && P.to !== me.pos ? ' (경기 전 ' + me.pos + '위)' : ''), l2: E(ms.status || '') + (ms.how ? ' · ' + E(ms.how) : '') };
    } },
    { id: 'tired', cat: 'sit', at: [58, 85], make: function (c) {
      var o = c.old; if (!o) return null; var low = null; Object.keys(o.c).forEach(function (n) { var v = o.c[n]; if (v != null && v < 70 && !c.gone[n] && (!low || v < low.v)) low = { n: n, v: v }; }); if (!low) return null;
      var f = c.facts && c.facts[H.cleanName(low.n)];
      return { tag: '체력', t: '가장 지친 선수', g: face(c, low.n) + gauge(low.v, f && f.off ? 100 * f.off / 90 : null, low.v < 62 ? '#ff6b6b' : '#ff9b6a'), l1: '<em>' + E(ln(low.n)) + '</em> ' + low.v + '%', l2: f && f.off ? '평소 ' + f.off + '분쯤 교체' : '교체 고민할 때예요' };
    } },
    { id: 'onegoal', cat: 'sit', at: [80, 93], make: function (c) {
      if (c.sc.us - c.sc.th !== 1) return null; var G = games(c), one = G.filter(function (g) { return g.res === 'W' && g.gf - g.ga === 1; }).length; if (G.length < 4) return null;
      return { tag: '기록', t: '한 골 차 리드', g: icon('🛡'), l1: '이번 시즌 1골 차 승리 <em>' + one + '번</em>', l2: '조금만 버티면 돼요' };
    } },
    { id: 'next', cat: 'season', at: [80, 93], make: function (c) {
      var n = nextGame(c); if (!n) return null; var days = c.d.gameDate && n.date ? Math.round((Date.parse(n.date) - Date.parse(c.d.gameDate)) / 864e5) : null; if (days != null && (days < 0 || days > 60)) days = null; var o = (c.d.table || []).filter(function (r) { return H.cleanName(r.team) === H.cleanName(n.opp); })[0];
      return { tag: '다음 경기', t: days != null ? days + '일 뒤' : E(n.comp || ''), g: o && o.form ? dots(String(o.form).split('').slice(-5)) : icon('📅'), l1: '<em>' + (n.home ? '홈' : '원정') + ' · ' + E(H.cleanName(n.opp)) + '</em>', l2: E(n.comp || '') + (o ? ' · 상대 ' + o.pos + '위' : '') };
    } },
    // ── fj-note-v1: '야고비가 다' cards (방송 플러그인 주요 선수·기록 패널 대신, jacob 12-12 16:30 KST OK). fj: 1 = only in that mode ──
    { id: 'fjstar1', cat: 'sit', fj: 1, at: [25, 29], make: function (c) { return fjStar(c, '전반'); } },
    { id: 'fjstar2', cat: 'sit', fj: 1, at: [70, 74], make: function (c) { return fjStar(c, '후반'); } },
    { id: 'fjdanger', cat: 'opp', fj: 1, at: [3, 20], make: function (c) {
      var b = lgBoard(c, /득점|골|goal/i); if (!b) return null; var at = -1; b.rows.some(function (r, i) { if (r && H.cleanName(r.team || '') === H.cleanName(c.oppName)) { at = i; return true; } return false; }); if (at < 0) return null;
      var r = b.rows[at], om = ((c.mh ? c.m.aMen : c.m.hMen) || []).filter(function (p) { return p && H.cleanName(p.name) === H.cleanName(r.name); })[0] ;
      var td = om && om.shots > 0 ? '슈팅 ' + om.shots + (om.onTarget > 0 ? ' (유효 ' + om.onTarget + ')' : '') : '';
      return { tag: '상대 경계', t: E(c.oppName) + ' 공격의 핵심', g: fji('g04'), l1: '<em>' + E(ln(r.name)) + '</em> 리그 ' + E(r.value) + '골 · 득점 ' + (at + 1) + '위', l2: om ? (td ? '오늘 ' + td : '오늘 선발로 뛰는 중') : '오늘은 벤치 또는 결장' };
    } },
    { id: 'fjclub', cat: 'goal', fj: 1, make: function (c) {
      var car = preCar(c); if (!car) return null; var best = null, ls = S.lastSc && Date.now() - S.lastSc.at < 150000 ? S.lastSc.n : '';   // fj-dedup-v1: the goal card just showed the scorer's 구단 통산 (방송 패널 rule: one story, once)
      Object.keys(car).forEach(function (k) { var v = car[k], nm = c.onPitch[k]; if (!nm || !v || !(v[1] >= 5) || best || (ls && H.cleanName(nm) === H.cleanName(ls))) return; var g = v[1], rk = v[2], up = rk > 1 ? Object.keys(car).filter(function (x) { return car[x][2] === rk - 1; })[0] : null, ug = up ? car[up][1] : null, ns = (Math.floor(g / 25) + 1) * 25;
        if (up && ug - g <= 2 && ug - g >= 0) best = { n: nm, g: g, rk: rk, l2: (ug === g ? '<em>' + E(ln(up)) + '</em>와 공동 ' + (rk - 1) + '위 · 한 골이면 단독' : (rk - 1) + '위 ' + E(ln(up)) + ' (' + ug + '골)까지 ' + (ug - g) + '골'), w: rk <= 3 ? '구단 레전드 도전' : '구단 기록 도전' };
        else if (g >= 20 && ns - g <= 2) best = { n: nm, g: g, rk: rk, l2: '구단 통산 ' + ns + '골까지 ' + (ns - g) + '골', w: '구단 이정표' }; });
      if (!best) return null;
      return { tag: '구단 기록', t: best.w, g: face(c, best.n) + fji('g11'), l1: '<em>' + E(ln(best.n)) + '</em> 구단 통산 ' + best.g + '골' + (best.rk ? ' · 역대 ' + best.rk + '위' : ''), l2: best.l2 };
    } },
    /* fj-apps-v1 (PC capture m11 'MILESTONE 커리어 200번째 경기'): a player on the pitch playing his 50th / 100th / 150th … game for the club
       (야고비's 구단 기록: apps before today + 1), early in the match */
    { id: 'fjapps', cat: 'season', fj: 1, at: [2, 12], make: function (c) {
      var car = preCar(c); if (!car) return null; var hit = null;
      Object.keys(car).forEach(function (k) { var v = car[k], nm = c.onPitch[k]; if (hit || !nm || !v) return; var n = (v[0] | 0) + 1; if (n >= 50 && n % 50 === 0) hit = { n: nm, a: n, g: v[1] | 0, rk: v[2] }; });
      if (!hit) return null;
      return { tag: '이정표', t: '구단 ' + hit.a + '번째 경기', g: face(c, hit.n) + fji('a07'), l1: '<em>' + E(ln(hit.n)) + '</em> 오늘 구단 ' + hit.a + '경기째', l2: (hit.g > 0 ? '구단 통산 ' + hit.g + '골' + (hit.rk ? ' · 역대 ' + hit.rk + '위' : '') + ' · ' : '') + '야고비 기록 기준' };
    } },
    { id: 'fjback', cat: 'season', fj: 1, make: function (c) {
      var G = games(c); if (G.length < 5) return null; var pick = null;
      Object.keys(c.onPitch).some(function (k) { var idx = -1; for (var i = 0; i < Math.min(G.length, 20); i++) { if ((G[i].ps || []).some(function (q) { return q && H.cleanName(q.n) === k && (q.m || 0) > 0; })) { idx = i; break; } } if (idx >= 3) { var x = (G[idx].ps || []).filter(function (q) { return H.cleanName(q.n) === k; })[0]; pick = { n: c.onPitch[k], gap: idx, r: x && x.r }; return true; } return false; });
      if (!pick) return null; var inj = (c.d.injuries || []).some(function (i) { return i && H.cleanName(i.player) === H.cleanName(pick.n); });
      return { tag: '복귀', t: '돌아온 선수', g: face(c, pick.n), l1: '<em>' + E(ln(pick.n)) + '</em> ' + pick.gap + '경기 만에 출전', l2: pick.r ? '마지막 출전 평점 ' + f1(pick.r) + (inj ? ' · 부상 기록 있음' : '') : '오랜만에 그라운드로' };
    } },
    { id: 'fjsign', cat: 'money', fj: 1, make: function (c) {
      var A = ((c.d.market || {}).arrivals || []).filter(function (x) { return x && x.player && c.onPitch[H.cleanName(x.player)]; }); if (!A.length) return null;
      var o = A.map(function (x) { var p = sq(c, x.player); return p ? { x: x, p: p, s: (p.goals || 0) * 2 + (p.assists || 0) + (p.rating || 0) } : null; }).filter(function (o) { return o && (o.p.apps || 0) >= 2; }).sort(function (a, b) { return b.s - a.s; })[0]; if (!o) return null;
      var p = o.p, fee = o.x.fee || o.x.feeText || '';
      return { tag: '영입', t: '이번 시즌 영입', g: face(c, p.name), l1: '<em>' + E(ln(p.name)) + '</em> 우리 팀에서 ' + (p.apps || 0) + '경기 ' + (p.goals || 0) + '골 ' + (p.assists || 0) + '도움', l2: (p.rating > 0 ? '평균 평점 ' + f2(p.rating) : '') + (fee && typeof fee === 'string' ? (p.rating > 0 ? ' · ' : '') + E(fee) : '') };
    } },
    { id: 'fjlast', cat: 'season', fj: 1, make: function (c) {
      var pre = H.loadJson('yagobi.fj.pre', {}) || {}, L = pre.last, me = myRow(c); if (!L || !L.pos || !me || H.cleanName(pre.club || '') !== H.cleanName(c.d.club || '')) return null;
      var up = L.pos - (+me.pos || 0), same = !L.div || /championship|챔피언십/i.test(L.div) === /championship|챔피언십/i.test(c.d.division || L.div);
      return { tag: '지난 시즌', t: '지난 시즌 최종 순위와 비교', g: '<b class="nx-big" style="color:var(--uin27, #8b97ab)">' + L.pos + '</b><span class="nx-up ' + (up >= 0 ? '' : 'dn') + '">' + (up > 0 ? '▲' + up : up < 0 ? '▼' + (-up) : '–') + '</span><b class="nx-big" style="color:var(--uic3_17_1, #ffcf4a)">' + me.pos + '위</b>', l1: '지난 시즌 <em>' + L.pos + '위</em>' + (L.div && !same ? ' (' + E(L.div) + ')' : '') + ' → 지금 <em>' + me.pos + '위</em>', l2: L.out ? E(String(L.out).slice(0, 40)) : (up > 0 ? '작년보다 높은 곳에 있어요' : up < 0 ? '작년보다 아래예요' : '작년과 같은 자리') };
    } },
    // event strips (방송 플러그인 이벤트 띠 대신): answered on our goal, after the card for it; or in their minute window
    { id: 'fjsuper', cat: 'sit', fj: 1, sit: ['goal_us'], make: function (c) { var n = c.ev && c.ev.name, sm = n && (S.subMin || {})[n]; if (sm == null) return null; return { tag: '이벤트', t: '슈퍼 서브', g: face(c, n) + fji('g06'), l1: '<em>' + E(ln(n)) + '</em> 교체 ' + Math.max(1, c.min - sm) + '분 만에 골', l2: sm + '′ 투입' }; } },
    { id: 'fjdbl', cat: 'sit', fj: 1, sit: ['goal_us'], make: function (c) { var n = c.ev && c.ev.name, p = n && manOf(c, n); if (!p || !(p.assists > 0)) return null; return { tag: '이벤트', t: '골 + 도움', g: face(c, n), l1: '<em>' + E(ln(n)) + '</em> 오늘 ' + (c.ev.today || 1) + '골 ' + p.assists + '도움', l2: '공격 포인트 ' + ((c.ev.today || 1) + p.assists) + '개' }; } },
    { id: 'fjhatw', cat: 'sit', fj: 1, at: [55, 86], make: function (c) { var old = sample(); if (!old) return null; var n = Object.keys(old.g || {}).filter(function (k) { return old.g[k] === 2 && !c.gone[k]; })[0]; if (!n) return null; return { tag: '이벤트', t: '해트트릭 도전', g: face(c, n) + fji('g05'), l1: '<em>' + E(ln(n)) + '</em> 오늘 2골 · 한 골 더면 해트트릭', l2: '남은 시간 ' + Math.max(1, 90 - c.min) + '분' }; } },
    { id: 'fjsaves', cat: 'sit', fj: 1, at: [60, 88], make: function (c) { var k = ((c.mh ? c.m.hMen : c.m.aMen) || []).filter(function (p) { return p && p.saves >= 5 && !p.red; })[0]; if (!k) return null; return { tag: '이벤트', t: '선방 쇼', g: face(c, k.name) + fji('g07'), l1: '<em>' + E(ln(k.name)) + '</em> 오늘 선방 ' + k.saves + '회', l2: c.sc.th === 0 ? '아직 무실점' : '실점 ' + c.sc.th + ' · 막아낸 게 더 많아요' }; } },
    { id: 'fjplay', cat: 'sit', fj: 1, at: [50, 88], make: function (c) { var old = sample(), held = 0; ((c.mh ? c.m.hMen : c.m.aMen) || []).forEach(function (p) { if (p && old && (p.goals | 0) > ((old.g || {})[p.name] | 0)) held = 1; }); if (held) return null; var k = ((c.mh ? c.m.hMen : c.m.aMen) || []).filter(function (p) { return p && p.assists >= 2; })[0]; if (!k) return null; return { tag: '이벤트', t: '플레이메이커', g: face(c, k.name) + icon('🎯'), l1: '<em>' + E(ln(k.name)) + '</em> 오늘 ' + k.assists + '도움', l2: k.keyPasses > 0 ? '키패스 ' + k.keyPasses + '회' : '' }; } },
    // ── 경기 숫자 (랜덤) ──
    { id: 'pass', cat: 'num', make: function (c) { var p = pair(c, 'PassCompletionPercentage'), n = pair(c, 'PassCompleted'); if (!p) return null; return { tag: '경기 숫자', t: '패스 성공률', g: vs(c, p[0], p[1], n ? '패스 ' + n[0] + ' : ' + n[1] : '', Math.round(p[0]) + '%', Math.round(p[1]) + '%'), l1: '패스 <em>' + Math.round(p[0]) + '%</em> : ' + Math.round(p[1]) + '%', l2: n ? '패스 ' + n[0] + ' : ' + n[1] : '' }; } },
    { id: 'prog', cat: 'num', make: function (c) { var p = pair(c, 'ProgressivePasses'); if (!p || p[0] + p[1] < 4) return null; return { tag: '경기 숫자', t: '전진 패스', g: vs(c, p[0], p[1], '앞으로 나간 패스'), l1: '전진 패스 <em>' + p[0] + '</em> : ' + p[1], l2: '앞으로 나간 패스' }; } },
    { id: 'final3', cat: 'num', make: function (c) { var p = pair(c, 'FinalThirdPasses'); if (!p || p[0] + p[1] < 4) return null; return { tag: '경기 숫자', t: '상대 진영 패스', g: vs(c, p[0], p[1], '공격 3분의 1 지역'), l1: '상대 진영 패스 <em>' + p[0] + '</em> : ' + p[1], l2: '공격 3분의 1 지역' }; } },
    { id: 'dist', cat: 'num', make: function (c) { var p = pair(c, 'DistanceRan'); if (!p || p[0] <= 0) return null; var k = function (v) { return v > 500 ? v / 1000 : v; }; return { tag: '경기 숫자', t: '뛴 거리 · 팀 합계', g: vs(c, k(p[0]), k(p[1]), k(p[0]) >= k(p[1]) ? '오늘 더 많이 뛰었어요' : '상대가 더 많이 뛰었어요', f1(k(p[0])), f1(k(p[1]))), l1: '뛴 거리 <em>' + f1(k(p[0])) + 'km</em> : ' + f1(k(p[1])) + 'km', l2: '팀 합계' }; } },
    { id: 'avgr', cat: 'num', make: function (c) { var p = pair(c, 'AverageRatingFloat'); if (!p || p[0] <= 0) return null; return { tag: '경기 숫자', t: '팀 평균 평점', g: vs(c, p[0], p[1], '', f2(p[0]), f2(p[1])), l1: '팀 평균 평점 <em>' + f2(p[0]) + '</em> : ' + f2(p[1]), l2: '' }; } },
    { id: 'cc', cat: 'num', make: function (c) { var p = pair(c, 'ChancesCreated'); if (!p || p[0] + p[1] < 2) return null; return { tag: '경기 숫자', t: '만든 찬스', g: vs(c, p[0], p[1], '슈팅으로 이어진 패스'), l1: '만든 찬스 <em>' + p[0] + '</em> : ' + p[1], l2: '슈팅으로 이어진 패스' }; } },
    { id: 'corner', cat: 'num', make: function (c) { var p = pair(c, 'Corners'), x = pair(c, 'CrossesCompleted'), y = pair(c, 'CrossAttempts'); if (!p || p[0] + p[1] < 2) return null; return { tag: '경기 숫자', t: '코너 · 크로스', g: vs(c, p[0], p[1], p[0] >= p[1] + 3 ? '세트피스 기회 우세' : p[1] >= p[0] + 3 ? '상대 세트피스 많음 · 박스 안 집중' : x && y ? '크로스 성공 ' + x[0] + '/' + y[0] : '코너킥'), l1: '코너킥 <em>' + p[0] + '</em> : ' + p[1], l2: x && y ? '크로스 성공 ' + x[0] + '/' + y[0] + ' · 상대 ' + x[1] + '/' + y[1] : '' }; } },
    { id: 'long', cat: 'num', make: function (c) { var p = pair(c, 'LongShots'); if (!p || p[0] + p[1] < 2) return null; return { tag: '경기 숫자', t: '중거리 슈팅', g: vs(c, p[0], p[1], '박스 밖 슈팅'), l1: '중거리 슈팅 <em>' + p[0] + '</em> : ' + p[1], l2: '박스 밖 슈팅' }; } },
    { id: 'block', cat: 'num', make: function (c) { var v = stat(c, 'ShotsBlockedDefending', 1); if (!v) return null; return { tag: '경기 숫자', t: '막아낸 슈팅', g: icon('🧱'), l1: '몸으로 막은 슈팅 <em>' + v + '</em>개', l2: E(c.oppName) + ' 슈팅을 막아냈어요' }; } },
    { id: 'wood', cat: 'num', make: function (c) { var p = pair(c, 'ShotHitWoodwork'); if (!p || p[0] + p[1] < 1) return null; return { tag: '경기 숫자', t: '골대 맞힘', g: icon('🥅'), l1: '골대 <em>' + p[0] + '</em> : ' + p[1], l2: p[0] > p[1] ? '오늘 운이 없네요' : '운이 따랐어요' }; } },
    { id: 'tackle', cat: 'num', make: function (c) { var a = pair(c, 'TackleCompleted'), b = pair(c, 'TackleAttempts'); if (!a || !b || !b[0]) return null; var p0 = a[0] / b[0] * 100, p1 = b[1] ? a[1] / b[1] * 100 : 0; return { tag: '경기 숫자', t: '태클 성공', g: pie(p0, '#ffcf4a', Math.round(p0) + '%') + pie(p1, c.T.col, Math.round(p1) + '%'), l1: '태클 <em>' + a[0] + '/' + b[0] + '</em> (' + Math.round(p0) + '%)', l2: '상대 ' + Math.round(p1) + '%' }; } },
    { id: 'foul', cat: 'num', make: function (c) { var p = pair(c, 'FoulsMade'), y = pair(c, 'YellowCards'); if (!p || p[0] + p[1] < 4) return null; return { tag: '경기 숫자', t: '파울 · 경고', g: vs(c, p[0], p[1], y ? '경고 ' + y[0] + ' : ' + y[1] : '파울'), l1: '파울 <em>' + p[0] + '</em> : ' + p[1], l2: y ? '경고 ' + y[0] + ' : ' + y[1] : '' }; } },
    { id: 'offside', cat: 'num', make: function (c) { var p = pair(c, 'Offsides'); if (!p || p[0] + p[1] < 2) return null; return { tag: '경기 숫자', t: '오프사이드', g: vs(c, p[0], p[1], p[1] > p[0] ? '상대가 자꾸 걸려요' : '침투 타이밍 조심'), l1: '오프사이드 <em>' + p[0] + '</em> : ' + p[1], l2: '' }; } },
    { id: 'flow', cat: 'num', make: function (c) {
      var a = c.flowAt(c.min - 15), o = c.old; if (!a || !o) return null; var s0 = (o.us.TotalShots || 0) - (a.us.TotalShots || 0), s1 = (o.th.TotalShots || 0) - (a.th.TotalShots || 0), x0 = (o.us.ExpectedGoals || 0) - (a.us.ExpectedGoals || 0), x1 = (o.th.ExpectedGoals || 0) - (a.th.ExpectedGoals || 0); if (s0 + s1 < 2) return null;
      var per = c.flowBins(); return { tag: '흐름', t: '최근 15분', g: (per ? bars(per[0], c.U.col) + bars(per[1], c.T.col) : ''), l1: '최근 15분 슈팅 <em>' + s0 + ' : ' + s1 + '</em>', l2: 'xG ' + f2(x0) + ' : ' + f2(x1) + (s0 >= s1 + 3 ? ' · ' + H.jos(c.U.n, '이', '가') + ' 밀어붙여요' : s1 >= s0 + 3 ? ' · 상대가 밀어붙여요' : '') };
    } },
    { id: 'sotr', cat: 'num', make: function (c) { var s = pair(c, 'TotalShots'), t = pair(c, 'ShotsOnTarget'); if (!s || !t || s[0] < 4) return null; var p0 = t[0] / s[0] * 100, p1 = s[1] ? t[1] / s[1] * 100 : 0; return { tag: '경기 숫자', t: '유효슈팅 비율', g: pie(p0, '#ffcf4a', Math.round(p0) + '%') + pie(p1, c.T.col, Math.round(p1) + '%'), l1: '유효슈팅 비율 <em>' + Math.round(p0) + '%</em>', l2: '슈팅 ' + s[0] + '개 중 ' + t[0] + '개 · 상대 ' + Math.round(p1) + '%' }; } },
    { id: 'xgg', cat: 'num', make: function (c) { var x = stat(c, 'ExpectedGoals', 1); if (x == null || x < 0.6) return null; var g = c.sc.us, d = g - x; return { tag: '경기 숫자', t: 'xG와 실제 골', g: pie(Math.min(100, g / Math.max(x, 0.01) * 100), '#ffcf4a', g + '골'), l1: 'xG <em>' + f2(x) + '</em> · ' + g + '골', l2: Math.abs(d) < 0.3 ? '기대만큼 넣고 있어요' : d < 0 ? '기대보다 ' + f1(-d) + '골 덜 넣었어요' : '기대보다 ' + f1(d) + '골 더 넣었어요' }; } },
    { id: 'basic', cat: 'num', strip: 1, make: function (c) { var x = pair(c, 'ExpectedGoals'), s = pair(c, 'TotalShots'), p = pair(c, 'TotalPossession'); if (!x || !s) return null; return { tag: '경기 숫자', t: 'xG · 슈팅', g: vs(c, x[0], x[1], '슈팅 ' + s[0] + ' : ' + s[1] + (p ? ' · 점유 ' + Math.round(p[0]) + '%' : ''), f2(x[0]), f2(x[1])), l1: 'xG <em>' + f2(x[0]) + '</em> : ' + f2(x[1]), l2: '슈팅 ' + s[0] + ' : ' + s[1] + (p ? ' · 점유 ' + Math.round(p[0]) + '%' : '') }; } },
    // ── 시즌·리그 (랜덤) ──
    { id: 'topg', cat: 'season', make: function (c) { var s = (c.d.squad || []).slice().sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); }), p = s[0]; if (!p || (p.goals || 0) < 2) return null; return { tag: '시즌', t: '팀 득점 1위', g: face(c, p.name, p.id) + rank(s.slice(0, 3).map(function (q, i) { return { n: i + 1, name: ln(q.name), v: q.goals || 0, me: !i }; })), l1: '', l2: '' }; } },
    { id: 'topa', cat: 'season', make: function (c) { var s = (c.d.squad || []).slice().sort(function (a, b) { return (b.assists || 0) - (a.assists || 0); }), p = s[0]; if (!p || (p.assists || 0) < 2) return null; return { tag: '시즌', t: '팀 도움 1위', g: face(c, p.name, p.id), l1: '<em>' + E(ln(p.name)) + '</em> ' + p.assists + '도움', l2: s[1] ? '2위 ' + E(ln(s[1].name)) + ' ' + (s[1].assists || 0) + '도움' : '' }; } },
    { id: 'form', cat: 'season', make: function (c) { var R = (c.d.recent || []).slice(0, 5); if (R.length < 3) return null; var pts = R.reduce(function (t, g) { return t + (g.res === 'W' ? 3 : g.res === 'D' ? 1 : 0); }, 0); return { tag: '폼', t: '최근 ' + R.length + '경기', g: dots(R.slice().reverse().map(function (g) { return g.res; })), l1: '승점 <em>' + pts + '</em>/' + R.length * 3, l2: streakTxt(c) }; } },
    { id: 'homeaway', cat: 'season', make: function (c) { var r = c.d.records || {}, h = r.home, a = r.away; if (!h || !a || h.played + a.played < 4) return null; return { tag: '시즌', t: '홈 vs 원정', g: pie(h.played ? h.won / h.played * 100 : 0, '#6fe3a0', '홈') + pie(a.played ? a.won / a.played * 100 : 0, '#8b97ab', '원정'), l1: '홈 <em>' + rec(h) + '</em>', l2: '원정 ' + rec(a) }; } },
    { id: 'clean', cat: 'season', make: function (c) { var r = c.d.records || {}; if (r.cleanSheets == null) return null; return { tag: '시즌', t: '클린시트', g: icon('🧤'), l1: '무실점 <em>' + r.cleanSheets + '</em>경기', l2: c.sc.th === 0 ? '오늘 지키면 ' + (r.cleanSheets + 1) + '경기' : '' }; } },
    { id: 'teamrace', cat: 'season', make: function (c) { var T = (c.d.table || []).slice().sort(function (a, b) { return (b.gf || 0) - (a.gf || 0); }), at = -1; T.forEach(function (r, i) { if (r.mine && at < 0) at = i; }); if (at < 0 || T.length < 4) return null; var R = T.slice(0, 2).map(function (r, i) { return { n: i + 1, name: r.mine ? c.U.n : H.cleanName(r.team), v: r.gf, me: r.mine }; }); if (at > 1) R.push({ n: at + 1, name: c.U.n, v: T[at].gf, me: 1 }); else R.push({ n: 3, name: H.cleanName(T[2].team), v: T[2].gf }); return { tag: '리그', t: '팀 득점 순위', g: rank(R), l1: '', l2: '' }; } },
    { id: 'posflow', cat: 'season', make: function (c) { var R = (c.d.chart && c.d.chart.rounds || []).map(function (r) { return +r.pos; }).filter(function (v) { return v > 0; }); if (R.length < 4) return null; var best = Math.min.apply(null, R); return { tag: '시즌', t: '라운드별 순위', g: spark(R, 1), l1: '지금 <em>' + R[R.length - 1] + '위</em>', l2: '최고 ' + best + '위 · ' + R.length + '라운드' }; } },
    { id: 'injury', cat: 'season', make: function (c) { var I = (c.d.injuries || []).filter(function (x) { return x && x.player; }); if (!I.length) return null; var s = I.slice().sort(function (a, b) { return (a.days || 99) - (b.days || 99); })[0]; return { tag: '선수단', t: '부상자 ' + I.length + '명', g: face(c, s.player), l1: '복귀 가장 빠른 <em>' + E(ln(s.player)) + '</em>', l2: E(s.what || '') + (s.duration ? ' · ' + E(s.duration) : '') }; } },
    { id: 'best', cat: 'season', make: function (c) { var r = c.d.records || {}; if (!r.longestWin && !r.longestUnbeaten) return null; return { tag: '기록', t: '시즌 최고 기록', g: icon('🏅'), l1: '최다 연승 <em>' + (r.longestWin || 0) + '</em> · 무패 <em>' + (r.longestUnbeaten || 0) + '</em>', l2: streakTxt(c) }; } },
    { id: 'career', cat: 'season', make: function (c) { var S0 = (c.d.careerSeasons || []).filter(function (s) { return s && H.cleanName(s.club) === H.cleanName(c.d.club); }); if (!S0.length) return null; var up = S0.filter(function (s) { return s.tone === 'up'; }).length, tr = S0.filter(function (s) { return s.trophies; }).length; return { tag: '감독', t: E(c.d.club) + '에서', g: icon('🧢'), l1: '<em>' + (S0.length + 1) + '번째 시즌</em>', l2: (up ? '승격 ' + up + '번' : '') + (tr ? (up ? ' · ' : '') + '우승 있는 시즌 ' + tr : '') }; } },
    { id: 'xgtop', cat: 'season', make: function (c) { var P = ((c.d.stats || {}).players || []).filter(function (p) { return p && p.s && p.s.xg > 0; }).sort(function (a, b) { return b.s.xg - a.s.xg; })[0]; if (!P) return null; var p = sq(c, P.name) || {}; return { tag: '시즌', t: '시즌 xG 1위', g: face(c, P.name, P.id), l1: '<em>' + E(ln(P.name)) + '</em> xG ' + f1(P.s.xg), l2: p.goals != null ? '실제 ' + p.goals + '골 · ' + (p.goals >= P.s.xg ? '기대보다 잘 넣어요' : '기대보다 덜 넣었어요') : '' }; } },
    { id: 'month', cat: 'race', make: function (c) { var M = (c.d.months || []).filter(function (x) { return x && x.current; })[0]; if (!M || !(M.players || []).length) return null; var p = M.players.slice().sort(function (a, b) { return (b.goals * 2 + b.assists) - (a.goals * 2 + a.assists) || (b.rating || 0) - (a.rating || 0); })[0]; return { tag: '이달의 선수', t: '이번 달 팀 안', g: face(c, p.name, p.id), l1: '<em>' + E(ln(p.name)) + '</em> ' + p.apps + '경기 ' + p.goals + '골 ' + p.assists + '도움', l2: p.rating ? '평점 ' + f2(p.rating) : '' }; } },
    { id: 'mvp', cat: 'race', make: function (c) { var M = (c.d.extras || {}).mvp; if (!M || M.length < 2) return null; return { tag: 'MVP 레이스', t: E((c.d.extras || {}).mvpTitle || '시즌 MVP'), g: rank(M.slice(0, 3).map(function (p, i) { return { n: i + 1, name: ln(p.name), v: p.share, t: p.share + '%', me: !i }; })), l1: '', l2: '' }; } },
    { id: 'jinx', cat: 'rival', make: jinxCard },   /* jinx-short-v1 */
    { id: 'mission', cat: 'goal', make: function (c) { var ms = (c.d.missions || []).filter(function (x) { return x && x.state !== 1 && /^\s*\d+\s*\/\s*\d+\s*$/.test(x.status || ''); }); ms = ms.filter(function (x) { var q0 = x.status.split('/').map(function (v) { return +v; }); return q0[1] > 0 && q0[0] / q0[1] >= 0.75; });   /* card-trim-v1 (audit 12-09): '0 / 2' says nothing mid-match, only a mission that is nearly done */ if (!ms.length) return null; var x = ms[Math.floor(Math.random() * ms.length)], q = x.status.split('/').map(function (v) { return +v; }); return { tag: '미션', t: E(x.name), g: gauge(q[0] / q[1] * 100), l1: '<em>' + q[0] + ' / ' + q[1] + '</em>', l2: E(x.category || '') + ' 미션 · ' + E(x.goal || '') }; } },
    { id: 'level', cat: 'goal', make: function (c) { var L = c.d.level; if (!L || !L.levelText || !((L.progress || 0) >= 0.85)) return null;   /* card-trim-v1: only close to the next level */ return { tag: '감독', t: E(L.levelText + ' ' + (L.title || '')), g: gauge((L.progress || 0) * 100), l1: E(L.next || ''), l2: E(L.gained || '') }; } },
    { id: 'promise', cat: 'mood', make: function (c) { var P = (c.d.promises || []).filter(function (x) { return x && x.ongoing && x.target && c.onPitch[H.cleanName(x.target)]; })[0]; if (!P) return null; return { tag: '약속', t: E(ln(P.target)) + '에게', g: face(c, P.target) + gauge(P.pct || 0), l1: E(P.title) + ' <em>' + (P.pct || 0) + '%</em>', l2: (P.daysLeft != null ? P.daysLeft + '일 남음 · ' : '') + '오늘 뛰고 있어요' }; } },
    { id: 'issue', cat: 'mood', make: function (c) { var I = (c.d.issues || []).filter(function (x) { return x && x.player; })[0]; if (!I) return null; return { tag: '분위기', t: '선수단 불만', g: face(c, I.player), l1: '<em>' + E(ln(I.player)) + '</em> · ' + E(I.text || ''), l2: c.onPitch[H.cleanName(I.player)] ? '오늘 뛰고 있으니 풀릴 수도' : '교체로 넣으면 풀릴 수도' }; } },
    { id: 'stock', cat: 'money', make: function (c) { var S0 = ((c.d.extras || {}).stocks || []).filter(function (x) { return x && x.change > 0; }).sort(function (a, b) { return b.change - a.change; })[0]; if (!S0) return null; return { tag: '영입', t: '영입 가성비', g: face(c, S0.name), l1: '<em>' + E(ln(S0.name)) + '</em> ' + E(S0.buy) + ' → ' + E(S0.now), l2: '+' + (Math.round(S0.change * 10) / 10) + '% · ' + E(S0.grade || '') }; } },
    { id: 'arrive', cat: 'money', make: function (c) { var A = ((c.d.market || {}).arrivals || []).filter(function (x) { return x && x.player; }); if (!A.length) return null; var on = A.filter(function (x) { return c.onPitch[H.cleanName(x.player)]; }), g = A.reduce(function (t, x) { var p = sq(c, x.player); return t + (p ? p.goals || 0 : 0); }, 0); if (!on.length) return null;   /* card-trim-v1: '0명 출전 중' is no news */ return { tag: '영입', t: '이번 시즌 영입생', g: '<div class="nx-dots">' + A.slice(0, 11).map(function (x) { return '<i class="' + (c.onPitch[H.cleanName(x.player)] ? 'y' : 'o') + '"></i>'; }).join('') + '</div>', l1: '<em>' + on.length + '명</em> 출전 중', l2: '영입생 합계 ' + g + '골' }; } },
    { id: 'fans', cat: 'mood', make: function (c) { var F = c.d.fans; if (!F || F.mood == null) return null; return { tag: '팬', t: '팬 분위기', g: gauge(F.mood, null, F.mood >= 60 ? '#6fe3a0' : F.mood < 40 ? '#ff6b6b' : null), l1: '<em>' + E(F.label || '') + '</em> ' + F.mood, l2: (F.trends || []).slice(0, 2).map(function (t) { return '#' + E(String(t).replace(/^#+/, '')); }).join(' ') }; } },
    /* cohist-v1 (jacob 12-11 '위에 정보 더 늘려 · 몇시즌해도 새롭게'): career-memory cards from mod-cohist, up to 2 a match (the 비서 gets the others), each a different fact that rests ~a season */
    // ── top-more-v1 (jacob 12-12 "위에 나오는 정보도 더 넣고"): goal minutes from this season's watched matches, stakes, milestones, keeper ──
    { id: 'gtime', cat: 'season', at: [74, 88], make: function (c) { var G = goalsT(c, 1); if (G.length < 8) return null; var B = [0, 0, 0, 0, 0, 0]; G.forEach(function (t) { B[Math.min(5, Math.floor((t - 1) / 15))]++; }); var late = B[5], p = Math.round(late / G.length * 100); if (p < 30) return null;
      return { tag: '시즌', t: '우리 골 나오는 시간', g: '<div class="nx-bw">' + bars(B, '#5d74a8', 5) + '<span>0~90분 · 15분 단위</span></div>', l1: '76분 이후 <em>' + p + '%</em>', l2: '본 경기 골 ' + G.length + '개 중 ' + late + '개 · 지금부터' }; } },
    { id: 'first', cat: 'sit', sit: ['goal_us', 'goal_them'], make: function (c) { var u = c.sc.us, t = c.sc.th; if (u + t !== 1) return null; var R = firstRec(c, u === 1); if (!R || R.n < 4) return null;
      return { tag: '기록', t: u ? '선제골 넣은 경기' : '먼저 실점한 경기', g: dots(R.res.slice(-6)), l1: '<em>' + R.w + '승 ' + R.d + '무 ' + R.l + '패</em>', l2: u ? (R.l ? '선제골 넣고도 ' + R.l + '번 놓쳤어요' : '선제골 넣고 진 적 없어요') : (R.w + R.d ? '뒤집거나 따라간 적 ' + (R.w + R.d) + '번' : '오늘 첫 반격을 써 봐요') }; } },
    { id: 'mile', cat: 'season', make: function (c) { var best = null; (c.d.squad || []).forEach(function (p) { if (!p || !p.name || !c.onPitch[H.cleanName(p.name)]) return; var td = ((c.mh ? c.m.hMen : c.m.aMen) || []).filter(function (q) { return q && H.cleanName(q.name) === H.cleanName(p.name); })[0], n = (+p.goals || 0) + (td ? +td.goals || 0 : 0), nx = [5, 10, 15, 20, 25, 30, 40, 50].filter(function (v) { return v === n + 1; })[0]; if (nx && (!best || nx > best.nx)) best = { p: p, nx: nx }; }); if (!best) return null;
      var L0 = [0, 5, 10, 15, 20, 25, 30, 40, 50], fr0 = L0[Math.max(0, L0.indexOf(best.nx) - 1)];   /* ic2-v1: the record card draws it as a bar from the last mark */
      return { tag: '이정표', t: '한 골이면 시즌 ' + best.nx + '호', pr: { v: best.nx - 1, from: fr0, to: best.nx, lab: '시즌 ' + best.nx + '호' }, g: face(c, best.p.name, best.p.id), l1: '<em>' + E(ln(best.p.name)) + '</em> 지금 ' + (best.nx - 1) + '골', l2: best.nx === 10 ? '두 자릿수 득점까지 1골' : best.nx + '골 고지까지 1골' }; } },
    { id: 'stake', cat: 'season', at: [20, 85], make: function (c) { var R = (c.d.recent || []).filter(function (g) { return g && g.res && !/친선|friendl/i.test(String(g.comp || '')); }), w = 0, u = 0, i; for (i = 0; i < R.length && R[i].res === 'W'; i++) w++; for (i = 0; i < R.length && R[i].res !== 'L'; i++) u++; var ahead = c.sc.us > c.sc.th, lose = c.sc.us < c.sc.th;
      if (w >= 2 && ahead) return { tag: '연속 기록', t: '이대로 끝나면', g: icon('🔥'), l1: '<em>' + (w + 1) + '연승</em>', l2: '지금 ' + w + '연승 중' };
      if (u >= 4 && !lose) return { tag: '연속 기록', t: '안 지면', g: icon('🧱'), l1: '<em>' + (u + 1) + '경기 무패</em>', l2: '지금 ' + u + '경기 무패 중' }; return null; } },
    { id: 'gk', cat: 'num', make: function (c) { if (c.min < 25) return null; var men = (c.mh ? c.m.hMen : c.m.aMen) || [], k = men.filter(function (p) { return p && +p.saves > 0; }).sort(function (a, b) { return b.saves - a.saves; })[0]; if (!k || k.saves < 3) return null; var on = pair(c, 'ShotsOnTarget');
      return { tag: '경기 숫자', t: '오늘 우리 키퍼', g: face(c, k.name) + icon('🧤'), l1: '<em>' + E(ln(k.name)) + '</em> 선방 ' + k.saves + '개', l2: on && on[1] >= k.saves ? '상대 유효 슈팅 ' + on[1] + '개 중' : '' }; } },
    { id: 'lateconc', cat: 'sit', at: [80, 89], make: function (c) { if (c.sc.us <= c.sc.th) return null; var G = goalsT(c, 0), n = G.filter(function (t) { return t >= 80; }).length; if (G.length < 5 || n < 3) return null;
      return { tag: '주의보', t: '막판 실점', g: icon('⏳'), l1: '80분 이후 실점 <em>' + n + '골</em>', l2: '본 경기 실점 ' + G.length + '골 중 · 끝까지 집중' }; } },
    { id: 'lgrank', cat: 'season', at: [12, 48], make: function (c) { return pmCard(c, 'lgrank'); } },
    { id: 'mlead', cat: 'season', at: [31, 68], make: function (c) { return pmCard(c, 'mlead'); } },
    { id: 'potmc', cat: 'race', at: [54, 89], make: function (c) { return pmCard(c, 'potmc'); } },
    { id: 'mem1', cat: 'mem', make: memCard }, { id: 'mem2', cat: 'mem', make: memCard },
    { id: 'board', cat: 'mood', make: function (c) { var B = c.d.board; if (!B || !B.overall) return null; var o = bgist(B.overall), m = bgist(B.matches); return { tag: '보드', t: '보드 평가', g: icon('🏛'), l1: '전체 <em>' + E(o) + '</em>' + (m && m !== o ? ' · 경기 <em>' + E(m) + '</em>' : ''), l2: '' }; } },   /* bd-short-v1: FM's sentences → one short line */
    { id: 'cup', cat: 'cup', make: function (c) { var C = (c.d.cupRuns || []).filter(function (x) { return x && x.status === 'alive' && x.next && H.cleanName(x.next.opp) !== H.cleanName(c.oppName); })[0]; if (!C) return null; var n = C.next, days = c.d.gameDate && n.date ? Math.round((Date.parse(n.date) - Date.parse(c.d.gameDate)) / 864e5) : null; return { tag: '컵', t: E(C.name + (n.stage ? ' ' + n.stage : '')), g: icon('🏆'), l1: '<em>' + (n.home ? '홈' : '원정') + ' · ' + E(H.cleanName(n.opp)) + '</em>', l2: (days != null && days >= 0 && days <= 60 ? days + '일 뒤 · ' : '') + (C.objective ? '목표 ' + E(C.objective) : '') }; } },
    { id: 'style', cat: 'cup', make: function (c) { var St = (c.d.extras || {}).style, p = stat(c, 'TotalPossession', 1); if (!St || !St.axes || !St.axes[0] || p == null) return null; var ax = St.axes[0], v = Math.round((ax.rightWins ? 1 - ax.value : ax.value) * 100); return { tag: '스타일', t: E(St.name || ''), g: gauge(v, p), l1: '평소 ' + E(ax.left) + ' 성향 <em>' + (v >= 60 ? '강한 편' : v <= 40 ? '약한 편' : '보통') + '</em>', l2: '오늘 점유 ' + Math.round(p) + '%' + (v <= 40 && p >= 55 ? ' · 평소보다 더 쥐었어요' : v >= 60 && p <= 45 ? ' · 평소보다 덜 쥐었어요' : '') }; } },   /* style-word-v1: the bare axis number (30) read like a percentage */
    { id: 'nextg', cat: 'season', make: function (c) { if (c.min >= 76) return null;   /* the 'next' card owns the last minutes */ var from = Date.parse(c.m.date || c.d.gameDate || ''); if (isNaN(from)) return null; var n = (c.d.next || []).filter(function (x) { return x && x.date && x.opp && Date.parse(x.date) > from; })[0]; if (!n) return null; var dd = Math.round((Date.parse(n.date) - from) / 864e5); if (!(dd >= 1 && dd <= 14)) return null; return { tag: '일정', t: '다음 경기', g: icon('📅'), l1: '<em>' + dd + '일 뒤</em> · ' + E(H.cleanName(n.opp)) + (n.home === true ? ' 홈' : n.home === false ? ' 원정' : ''), l2: dd <= 4 ? '쉴 날이 짧아요 · 많이 뛴 주전은 일찍 쉬게' : dd >= 6 ? '쉴 날이 넉넉해요 · 오늘 다 쏟아도 돼요' : E(n.comp || '') }; } },   /* card-new-v1 (audit 12-09) */
    { id: 'paper', cat: 'cup', make: function (c) { var P = c.d.paper; if (!P || !P.headline) return null; return { tag: '신문', t: E(P.masthead || '신문'), g: icon('📰'), l1: '<em>' + E(P.headline) + '</em>', l2: E(P.subhead || '') }; } },
    { id: 'crowd', cat: 'season', make: function (c) { var C0 = c.d.crowd; if (!C0 || !C0.average) return null; return { tag: '관중', t: '시즌 홈 관중', g: icon('🏟'), l1: '평균 <em>' + Math.round(C0.average).toLocaleString() + '</em>명', l2: C0.best ? '최다 ' + Math.round(C0.best).toLocaleString() + '명' + (C0.bestOpp ? ' (' + E(H.cleanName(C0.bestOpp)) + '전)' : '') : '' }; } },
    { id: 'pnote', cat: 'player', make: function (c) { var v = pick(c.d, c.m, c.mh, c.min); if (!v) return null; var f = v.f; return { tag: '선수 노트', t: E(ln(f.name)) + ' · ' + E(f.pos || ''), g: face(c, f.name, f.id) + (f.form.length >= 2 ? bars(f.form.concat(v.now != null ? [v.now - 5] : []).map(function (r) { return Math.max(0.3, r - 5); }), '#3a4e78', v.now != null ? f.form.length : -1) : ''), l1: [v.now != null ? '지금 <em>' + v.now.toFixed(1) + '</em>' : '', f.avg ? '시즌 ' + f.avg.toFixed(1) : ''].filter(Boolean).join(' · '), l2: v.chips.slice(0, 2).map(function (x) { return x.replace(/<[^>]+>/g, ''); }).join(' · ') || (f.off ? '보통 ' + f.off + '분쯤 교체' : '') }; } },
    { id: 'with', cat: 'player', make: function (c) {
      var G = games(c); if (G.length < 8) return null; var best = null;
      Object.keys(c.onPitch).forEach(function (k) { var w = G.filter(function (g) { return (g.ps || []).some(function (q) { return H.cleanName(q.n) === k && q.m >= 45; }); }), wo = G.filter(function (g) { return !(g.ps || []).some(function (q) { return H.cleanName(q.n) === k && q.m > 0; }); }); if (w.length < 4 || wo.length < 3) return; var a = w.filter(function (g) { return g.res === 'W'; }).length / w.length, b = wo.filter(function (g) { return g.res === 'W'; }).length / wo.length; if (!best || a - b > best.d) best = { k: k, d: a - b, a: a, b: b, w: w, wo: wo }; });
      if (!best || best.d < 0.15) return null; var nm = c.onPitch[best.k];
      return { tag: '선수 효과', t: E(H.jos(ln(nm), '이', '가')) + ' 뛸 때', g: face(c, nm) + pie(best.a * 100, '#ffcf4a', Math.round(best.a * 100) + '%') + pie(best.b * 100, '#8b97ab', Math.round(best.b * 100) + '%'), l1: '뛸 때 승률 <em>' + Math.round(best.a * 100) + '%</em> · 안 뛸 때 ' + Math.round(best.b * 100) + '%', l2: '뛴 ' + best.w.length + '경기 · 못 뛴 ' + best.wo.length + '경기' };
    } }
  ];
  function nextGame(c) { return (c.d.next || []).filter(function (g) { return g && !(H.cleanName(g.opp) === H.cleanName(c.oppName) && g.date === c.d.gameDate) && (!c.d.gameDate || g.date > c.d.gameDate); })[0] || null; }
  function streakTxt(c) { var R = c.d.recent || [], w = 0, u = 0; for (var i = 0; i < R.length && R[i].res === 'W'; i++) w++; for (var j = 0; j < R.length && R[j].res !== 'L'; j++) u++; return w >= 2 ? '이기면 ' + (w + 1) + '연승' : u >= 3 ? '지지 않으면 ' + (u + 1) + '경기 무패' : ''; }
  // ── 보조 정보 (jacob 12-06: "옆에 다른 정보 넣는건 어때, 관련 있거나 비슷한 류") ──
  // SIDE[id](c, r) → [label, value, sub] for the right-hand panel; null = no panel (the card still shows, just narrower).
  function bgist(t) { var Y = window.YG; return Y && Y.boardGist ? Y.boardGist(t) : String(t || '').slice(0, 10); }   // bd-short-v1
  function sd(a, b, s) { return b == null || b === '' ? null : [a, String(b), s || '']; }
  function oneOf(c, n) { var k = H.cleanName(n); return (c.d.table || []).filter(function (r) { return r && H.cleanName(r.team) === k; })[0] || null; }
  function left(c) { var me = myRow(c), T = c.d.table || []; if (!me || T.length < 4) return null; return Math.max(0, (T.length - 1) * 2 - (+me.played || 0)); }
  function lead(c, n) { var b = (((c.d.stats || {}).league) || []).filter(function (x) { return x && /득점|골|goal/i.test(x.title || ''); })[0], k = H.cleanName(n), at = -1; if (!b) return null; (b.rows || []).forEach(function (r, i) { if (at < 0 && H.cleanName(r.name) === k) at = i; }); return at < 0 ? null : { at: at, v: b.rows[at].value }; }
  function winp(G) { return G.length ? Math.round(G.filter(function (g) { return g.res === 'W'; }).length / G.length * 100) : null; }
  // 평소 대비: FM's final team numbers of earlier matches ('yagobi.pnote.ts', last 12 matches, saved by this window)
  var RATE = { PassCompletionPercentage: 1, TotalPossession: 1, AverageRatingFloat: 1 };
  function usual(c, k) {
    var T = H.loadJson('yagobi.pnote.ts', {}) || {}, v = []; Object.keys(T).forEach(function (id) { var g = T[id]; if (id !== S.id && g && g.s && g.s[k] != null && g.min >= 80) v.push(RATE[k] ? g.s[k] : g.s[k] * 90 / g.min); });
    if (v.length < 3) return null; var a = v.reduce(function (t, x) { return t + x; }, 0) / v.length; return { a: a, n: v.length };
  }
  function vsUsual(c, k, lb, unit, dp) {
    var u = usual(c, k), x = stat(c, k, 1); if (!u || x == null || c.min < 15) return null; var exp = RATE[k] ? u.a : u.a * c.min / 90, fm = function (v) { return dp ? v.toFixed(dp) : Math.round(v); };
    var d = x - exp, big = Math.abs(d) >= (RATE[k] ? 3 : Math.max(1, exp * 0.15));
    if (+fm(Math.abs(d)) === 0) return sd('평소 대비', '평소만큼', (RATE[k] ? '평소 ' : '이 시간 평소 ') + fm(exp) + (unit || ''));
    return sd('평소 대비', (d >= 0 ? '+' : '−') + fm(Math.abs(d)) + (unit || ''), (RATE[k] ? '평소 ' : '이 시간 평소 ') + fm(exp) + (unit || '') + (big ? '' : ' · 비슷해요'));
  }
  function alt(c, k, lb, fm) { var p = pair(c, k); return p ? sd(lb, (fm ? fm(p[0]) : p[0]) + ' : ' + (fm ? fm(p[1]) : p[1]), '우리 : 상대') : null; }
  // fn-dup-v1: renamed from a second `function num` that hoisted over num(v) → the ⚔ 맞대결 평균 line threw (num(r).toFixed)
  function vsNum(k, lb, unit, dp, ak, al, af) { return function (c) { return vsUsual(c, k, lb, unit, dp) || (ak ? alt(c, ak, al, af) : null); }; }
  var SIDE = {
    race: function (c) { var who = c.ev && c.ev.name, L = lead(c, who), me = myRow(c), T = c.d.table || []; if (!L || !me || !(+me.played)) return null; var tot = (T.length - 1) * 2; return sd('시즌 페이스', '약 ' + Math.round(L.v / me.played * tot) + '골', tot + '경기 기준'); },
    tally: function (c) { var who = c.ev && c.ev.name, p = who && sq(c, who), me = myRow(c); if (!p || !me || !(+me.gf)) return null; var n = (p.goals || 0) + (c.ev.today || 1); return sd('팀 골 중', Math.round(n / (me.gf + c.sc.us) * 100) + '%', '팀 ' + (me.gf + c.sc.us) + '골 중 ' + n + '골'); },
    proj: function (c) { var n = left(c); return n == null ? null : sd('남은 리그 경기', n + '경기', '오늘 포함'); },
    mini: function (c) { var P = proj(c); if (!P || !P.at) return sd('1위', '지금 1위', P ? '2위와 ' + (P.T[0].pts - (P.T[1] || P.T[0]).pts) + '점 차' : ''); return sd('1위와', P.T[0].pts - P.T[P.at].pts + '점 차', H.cleanName(P.T[0].team)); },
    concede: function (c) { var r = c.d.records || {}; return r.cleanSheets == null ? null : sd('무실점 경기', r.cleanSheets + '경기', '이번 시즌'); },
    subrec: function (c) { var p = c.ev && sq(c, c.ev.name); return p && p.rating > 0 ? sd('시즌 평점', f2(p.rating), (p.starts != null ? '선발 ' + p.starts + '경기' : '')) : null; },
    yellow: function (c) { var y = pair(c, 'YellowCards'); return y ? sd('오늘 경고', y[0] + ' : ' + y[1], '우리 : 상대') : null; },
    rednext: function (c) { var n = nextGame(c), dd = n && c.d.gameDate && n.date ? Math.round((Date.parse(n.date) - Date.parse(c.d.gameDate)) / 864e5) : null; return dd != null && dd >= 0 && dd <= 60 ? sd('다음 경기까지', dd + '일', (n.comp || '')) : null; },
    h2h: function (c) { var o = oppRow(c); return o ? sd('상대 순위', o.pos + '위', '승점 ' + o.points + ' · 최근 ' + String(o.form || '').slice(-3)) : null; },
    rival: function (c) { var g = ((c.d.extras || {}).rival || {}).games; if (!g || !g[0]) return null; var p = String(g[0]).split('|')[0].split(' · '); return sd('지난 맞대결', p[2] || '', (p[1] || '') + ' · ' + (p[0] || '')); },
    oppform: function (c) { var b = (((c.d.stats || {}).league) || []).filter(function (x) { return x && /득점|골|goal/i.test(x.title || ''); })[0], k = H.cleanName(c.oppName), r = b && (b.rows || []).filter(function (x) { return H.cleanName(x.team) === k; })[0]; if (r) return sd('상대 득점 1위', ln(r.name), r.value + '골'); var o = oppRow(c); return o && +o.played ? sd('경기당 실점', f1(o.ga / o.played), '상대 ' + o.played + '경기') : null; },
    half: function (c) { return alt(c, 'PassCompletionPercentage', '패스 성공률', function (v) { return Math.round(v) + '%'; }) || alt(c, 'ShotsOnTarget', '유효슈팅'); },
    goalobj: function (c) { var n = left(c); return n == null ? null : sd('남은 리그 경기', n + '경기', '오늘 포함'); },
    tired: function (c) { var o = c.old; if (!o || !o.c) return null; var v = Object.keys(o.c).filter(function (n) { return !c.gone[n] && o.c[n] != null; }).map(function (n) { return o.c[n]; }); if (v.length < 6) return null; return sd('팀 평균 체력', Math.round(v.reduce(function (t, x) { return t + x; }, 0) / v.length) + '%', '70% 밑 ' + v.filter(function (x) { return x < 70; }).length + '명'); },
    onegoal: function (c) { var r = c.d.records || {}; return c.sc.th === 0 && r.cleanSheets != null ? sd('이대로 끝나면', '무실점 ' + (r.cleanSheets + 1) + '번째', '이번 시즌') : sd('시즌 승률', winp(games(c)) + '%', games(c).length + '경기'); },
    next: function (c) { var n = nextGame(c), m2 = n && (c.d.next || []).filter(function (g) { return g && g.date > n.date; })[0]; return m2 ? sd('그다음', (m2.home ? '홈 · ' : '원정 · ') + H.cleanName(m2.opp), (m2.comp || '')) : null; },
    pass: vsNum('PassCompletionPercentage', '패스 성공률', '%', 0, 'TotalPossession', '점유율', function (v) { return Math.round(v) + '%'; }),
    prog: vsNum('ProgressivePasses', '전진 패스', '', 0, 'FinalThirdPasses', '상대 진영 패스'),
    final3: vsNum('FinalThirdPasses', '상대 진영 패스', '', 0, 'ChancesCreated', '만든 찬스'),
    dist: function (c) { var p = pair(c, 'DistanceRan'), u = usual(c, 'DistanceRan'); if (!p || !u || c.min < 15) return null; var k = function (v) { return v > 500 ? v / 1000 : v; }, e = k(u.a) * c.min / 90; return sd('평소 대비', (k(p[0]) >= e ? '+' : '−') + f1(Math.abs(k(p[0]) - e)) + 'km', '이 시간 평소 ' + f1(e) + 'km'); },
    avgr: vsNum('AverageRatingFloat', '평균 평점', '', 2),
    cc: vsNum('ChancesCreated', '만든 찬스', '', 0, 'ShotsOnTarget', '유효슈팅'),
    corner: vsNum('Corners', '코너킥', '', 0, 'CrossesCompleted', '크로스 성공'),
    long: vsNum('LongShots', '중거리 슈팅', '', 0, 'TotalShots', '전체 슈팅'),
    block: function (c) { var s = stat(c, 'TotalShots', 0); return s == null ? null : sd('상대 슈팅', s, '그중 유효 ' + (stat(c, 'ShotsOnTarget', 0) || 0)); },
    wood: function (c) { return alt(c, 'ShotsOnTarget', '유효슈팅'); },
    tackle: vsNum('TackleCompleted', '태클 성공', '', 0, 'FoulsMade', '파울'),
    foul: vsNum('FoulsMade', '파울', '', 0, 'TackleCompleted', '태클 성공'),
    offside: function (c) { return alt(c, 'FinalThirdPasses', '상대 진영 패스'); },
    flow: function (c) { var a = c.flowAt(c.min - 15), o = c.old; if (!a || !o) return null; var k0 = (o.us.Corners || 0) - (a.us.Corners || 0), k1 = (o.th.Corners || 0) - (a.th.Corners || 0); return sd('최근 15분 코너', k0 + ' : ' + k1, '우리 : 상대'); },
    sotr: function (c) { var x = stat(c, 'ExpectedGoals', 1), s = stat(c, 'TotalShots', 1); return x != null && s ? sd('슈팅당 xG', f2(x / s), s >= 1 && x / s >= 0.12 ? '좋은 자리에서 찼어요' : '먼 거리 슈팅이 많아요') : null; },
    xgg: function (c) { var x = stat(c, 'ExpectedGoals', 0); return x == null ? null : sd('상대 xG', f2(x), '실점 ' + c.sc.th); },
    basic: function (c) { return alt(c, 'ShotsOnTarget', '유효슈팅'); },
    topg: function (c) { var s = (c.d.squad || []).slice().sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); }), L = s[0] && lead(c, s[0].name); return L ? sd('리그 득점', L.at + 1 + '위', ln(s[0].name) + ' ' + L.v + '골') : s[0] && s[0].apps ? sd('경기당 골', f2((s[0].goals || 0) / s[0].apps), ln(s[0].name) + ' · ' + s[0].apps + '경기') : null; },
    topa: function (c) { var s = (c.d.squad || []).slice().sort(function (a, b) { return ((b.goals || 0) + (b.assists || 0)) - ((a.goals || 0) + (a.assists || 0)); })[0]; return s ? sd('공격 포인트 1위', ln(s.name), (s.goals || 0) + '골 ' + (s.assists || 0) + '도움') : null; },
    form: function (c) { var me = myRow(c); return me ? sd('리그 순위', me.pos + '위', '승점 ' + me.points + ' · ' + me.played + '경기') : null; },
    homeaway: function (c) { var r = (c.d.records || {})[c.mh ? 'home' : 'away']; return r ? sd('오늘은 ' + (c.mh ? '홈' : '원정'), '득실 ' + r.gf + ':' + r.ga, r.cleanSheets != null ? '무실점 ' + r.cleanSheets + '번' : '') : null; },
    clean: function (c) { var T = (c.d.table || []).slice().sort(function (a, b) { return (a.ga || 0) - (b.ga || 0); }), at = -1; T.forEach(function (r, i) { if (r.mine && at < 0) at = i; }); return at < 0 ? null : sd('최소 실점', at + 1 + '위', T[at].ga + '실점'); },
    teamrace: function (c) { var me = myRow(c); return me && +me.played ? sd('경기당 득점', f1(me.gf / me.played), me.gf + '골 · ' + me.played + '경기') : null; },
    posflow: function (c) { var T = c.d.table || [], me = myRow(c); if (!me || !T[1]) return null; return T[0].mine ? sd('2위와', (T[0].points - T[1].points) + '점 차', '1위 지키는 중') : sd('1위와', (T[0].points - me.points) + '점 차', H.cleanName(T[0].team)); },
    injury: function (c) { var I = (c.d.injuries || []).filter(function (x) { return x && x.player; }).sort(function (a, b) { return (b.days || 0) - (a.days || 0); })[0]; return I ? sd('가장 오래', ln(I.player), I.duration || (I.days ? I.days + '일' : '')) : null; },
    best: function (c) { var R = c.d.recent || [], w = 0, u = 0; for (var i = 0; i < R.length && R[i].res === 'W'; i++) w++; for (var j = 0; j < R.length && R[j].res !== 'L'; j++) u++; return w >= 2 ? sd('지금', w + '연승 중', '무패 ' + u + '경기') : u >= 2 ? sd('지금', u + '경기 무패', '') : R[0] ? sd('지난 경기', R[0].res === 'W' ? '승' : R[0].res === 'D' ? '무' : '패', (R[0].gf != null ? R[0].gf + ':' + R[0].ga + ' · ' : '') + H.cleanName(R[0].opp || '')) : null; },
    career: function (c) { var S0 = (c.d.careerSeasons || []).filter(function (s) { return s && H.cleanName(s.club) === H.cleanName(c.d.club); }), L = S0[S0.length - 1]; return L ? sd('지난 시즌', L.position || '', (L.division || '') + (L.outcome ? ' · ' + L.outcome : '')) : null; },
    xgtop: function (c) { var P = ((c.d.stats || {}).players || []).filter(function (p) { return p && p.s && p.s.xg > 0; }), x = P.reduce(function (t, p) { return t + p.s.xg; }, 0), me = myRow(c); return x > 0 && me ? sd('팀 xG 합계', f1(x), '실제 ' + me.gf + '골') : null; },
    month: function (c) { var M = (c.d.months || []).filter(function (x) { return x && x.current; })[0], m0 = M && M.from, G = m0 ? games(c).filter(function (g) { return g.date >= m0; }) : []; return G.length ? sd('이번 달 팀', G.filter(function (g) { return g.res === 'W'; }).length + '승 ' + G.filter(function (g) { return g.res === 'D'; }).length + '무 ' + G.filter(function (g) { return g.res === 'L'; }).length + '패', G.length + '경기') : null; },
    mvp: function (c) { var M = (c.d.extras || {}).mvp; return M && M[1] ? sd('1·2위 차이', (M[0].share - M[1].share) + '%p', ln(M[1].name) + ' 추격 중') : null; },
    jinx: function (c) { var r = (c.d.records || {})[c.mh ? 'home' : 'away']; return r && r.played ? sd((c.mh ? '홈' : '원정') + ' 승률', Math.round(r.won / r.played * 100) + '%', r.played + '경기') : null; },
    mission: function (c) { var ms = (c.d.missions || []).filter(Boolean); return ms.length ? sd('미션 완료', ms.filter(function (x) { return x.state === 1; }).length + ' / ' + ms.length, '이번 시즌') : null; },
    level: function (c) { var L = c.d.level; return L && L.progress != null ? sd('다음 레벨까지', Math.round((1 - L.progress) * 100) + '%', (L.specialty || '')) : null; },
    promise: function (c) { var P = (c.d.promises || []).filter(function (x) { return x && x.ongoing; }); return P.length > 1 ? sd('진행 중 약속', P.length + '개', '') : null; },
    issue: function (c) { var F = c.d.fans; return F && F.mood != null ? sd('팬 분위기', F.mood, (F.label || '')) : null; },
    stock: function (c) { var A = ((c.d.market || {}).arrivals || []).filter(Boolean); return A.length ? sd('이번 시즌 영입', A.length + '명', (c.d.market || {}).paid ? '지출 ' + (c.d.market.paid) : '') : null; },
    arrive: function (c) { var M0 = c.d.market || {}; return M0.paid ? sd('이적료 지출', (M0.paid), M0.net ? '이적 수지 ' + (Y.tfNet ? Y.tfNet(c.d, M0.netRaw).v : M0.net) : '') : null; },
    fans: function (c) { var B = c.d.board; return B && B.overall ? sd('보드 평가', bgist(B.overall), '') : null; },
    board: function (c) { var F = c.d.fans; return F && F.mood != null ? sd('팬 분위기', F.mood, (F.label || '')) : null; },
    cup: function (c) { var C = (c.d.cupRuns || []).filter(Boolean); return C.length ? sd('컵 대회', C.filter(function (x) { return x.status === 'alive'; }).length + '개 남음', '전체 ' + C.length + '개') : null; },
    style: function (c) { return alt(c, 'PassCompletionPercentage', '패스 성공률', function (v) { return Math.round(v) + '%'; }); },
    paper: function (c) { var me = myRow(c); return me ? sd('리그 순위', me.pos + '위', '승점 ' + me.points) : null; },
    crowd: function (c) { var C0 = c.d.crowd; return C0 && C0.last ? sd('지난 홈경기', Math.round(C0.last).toLocaleString() + '명', C0.expected ? '예상 ' + Math.round(C0.expected).toLocaleString() : '') : null; },
    pnote: function (c) { var v = pick(c.d, c.m, c.mh, c.min), p = v && sq(c, v.f.name); return p ? sd('시즌', (p.goals || 0) + '골 ' + (p.assists || 0) + '도움', (p.apps || 0) + '경기') : null; },
    with: function (c) { var G = games(c); return G.length ? sd('팀 시즌 승률', winp(G) + '%', G.length + '경기') : null; }
  };

  // ── the window ──
  var root = null, sent = '';
  function rootEl() { if (!root) { root = document.getElementById('ovRoot'); if (!root) { root = document.createElement('div'); root.id = 'ovRoot'; document.body.appendChild(root); } root.className = 'pnote'; } return root; }
  function fit() {
    var el = root && root.firstElementChild; if (!el) return;
    var r = el.getBoundingClientRect(), w = Math.ceil(r.width), h = Math.ceil(r.height);
    H.host('ov:shape:r,0,0,' + w + ',' + Math.max(1, Math.floor(h / 2)) + ',0;r,0,0,' + w + ',' + h + ',12');
    var msg = 'ov:show:' + w + 'x' + h; if (msg !== sent) { sent = msg; H.host(msg); }
  }
  function hide() { if (root) root.innerHTML = ''; S.cur = null; S.vis = ''; if (sent !== 'ov:hide') { sent = 'ov:hide'; H.host('ov:hide'); } }
  function holdMs() { var h = (H.loadJson('yagobi.pnote', {}) || {}).hd; if (h == null || h === 'co') { h = (H.loadJson('yagobi.overlay', {}) || {}).hold; if (h == null) h = 15; } h = +h; if (h === 0) return Infinity; return ([7, 15, 30].indexOf(h) >= 0 ? h : 15) * 1000; }
  function fadeOut() {
    var cur = S.cur, op = cfg().op, t0 = Date.now(); if (!cur || S.fading) return; S.fading = 1; window.__pnFade = 1;
    var done = function () { clearInterval(iv); S.fading = 0; setTimeout(function () { window.__pnFade = 0; H.host('ov:op:' + op); }, 120); };
    var iv = setInterval(function () { var k = (Date.now() - t0) / FADE_MS;
      if (S.cur !== cur || S.hover) { if (S.cur === cur) cur.at = Date.now() - holdMs() + 2500; done(); return; }
      if (k >= 1) { hide(); done(); return; } H.host('ov:op:' + Math.max(4, Math.round(op * (1 - k)))); }, 90);
  }
  var BTN = '<button type="button" data-pnmv="1" title="위치 옮기기 (FM 위 창 전부)">✥</button><button type="button" data-pnsz="1" title="모양 바꾸기: 그래픽 ↔ 심플">⤢</button><button type="button" data-pnx="1" title="닫기">✕</button>';
  function cardHtml(k, st, min, btn) {
    var tx = '<div class="nx-tx">' + (k.l1 ? '<div class="nx-l1">' + k.l1 + '</div>' : '') + (k.l2 ? '<div class="nx-l2">' + k.l2 + '</div>' : '') + '</div>';
    var simple = st === 'simple' || !k.g;
    if (simple && !k.l1) { var t = String(k.g || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(); tx = '<div class="nx-tx"><div class="nx-l1">' + esc(t).slice(0, 80) + '</div></div>'; }
    var side = !simple && k.s ? '<div class="nx-sd"><span>' + esc(k.s[0]) + '</span><b>' + esc(k.s[1]) + '</b>' + (k.s[2] ? '<i>' + esc(k.s[2]) + '</i>' : '') + '</div>' : '';
    return '<div class="nx' + (simple ? ' simple' : side ? ' sd' : '') + '"><div class="nx-hd"><span class="c">' + k.tag + '</span><span class="t">' + (k.t || '') + '</span><span class="m">' + (min != null ? min + '′' : '') + '</span>' + (btn === false ? '' : BTN) + '</div><div class="nx-bd">' + (simple ? '' : k.g) + ((k.l1 || k.l2 || simple) && !(side && /nx-bar/.test(k.g)) ? tx : '') + side + '</div></div>';   // a 우리 vs 상대 bar already holds the numbers
  }
  function show(k, min) {
    rootEl(); S.vis = 'card'; S.cur = { k: k, min: min, at: Date.now() };
    root.innerHTML = cardHtml(k, cfg().st, min); H.host('ov:op:' + cfg().op); fit();
  }
  window.__noteHover = function (on) { S.hover = on ? 1 : 0; var c = S.cur; if (!c) return; if (!on) c.at = Math.max(c.at, Date.now() - holdMs() + 2500); };   // a hover keeps it; after, 2.5 s more
  document.addEventListener('click', function (e) {
    if (!S.cur || !root) return;
    if (e.target.closest('[data-pnx]')) {
      S.x++; var M = H.loadJson('yagobi.pnote.m', {}) || {}; M[S.id] = { x: S.x, n: S.n }; H.saveJson('yagobi.pnote.m', M);
      if (S.x >= 2) { S.off = 1; root.innerHTML = '<div class="nx"><div class="nx-bye">📺 이번 경기는 중계 노트를 그만 띄울게요</div></div>'; fit(); S.cur = { at: Date.now(), bye: 1 }; setTimeout(function () { if (S.cur && S.cur.bye) hide(); }, 2600); return; }
      hide(); return;
    }
    if (e.target.closest('[data-pnmv]')) { hide(); H.host('ov:moveall'); return; }   // jacob 12-06: 위치 옮기기 (same 위치 조정 as Ctrl+Shift+Y)
    if (e.target.closest('[data-pnsz]')) { var pc = H.loadJson('yagobi.pnote', {}) || {}; pc.st = cfg().st === 'gfx' ? 'simple' : 'gfx'; H.saveJson('yagobi.pnote', pc); if (S.cur && S.cur.k) { root.innerHTML = cardHtml(S.cur.k, pc.st, S.cur.min); fit(); } return; }
  });

  // ── when, and which card ──

  function okNow(min, now, sit) {
    if (S.off || S.n >= MAX || min == null || min < 2 || min > 93) return false;
    if (SKIP.some(function (w) { return min >= w[0] && min <= w[1]; })) return false;
    if (min - S.last < (sit ? 1 : GAP)) return false;
    if (now - S.goalAt < 25000) return false;
    return true;
  }
  function ctxOf(d, m, mh, min) {
    var c = { d: d, m: m, mh: mh, min: min, oppName: H.cleanName(mh ? m.away : m.home), old: null, gone: {}, onPitch: {}, facts: S.facts };
    var sp = { hs: 0, as: 0 }; try { sp = H.spoilSc(m, 1); } catch (e) { } c.sc = { us: mh ? sp.hs : sp.as, th: mh ? sp.as : sp.hs };
    c.U = { n: H.cleanName(d.club || (mh ? m.home : m.away)), s: sh(mh ? m.home : m.away), col: /^#[0-9a-f]{6}$/i.test(d.color || '') ? d.color : '#2a5bdc' };
    c.T = { n: c.oppName, s: sh(mh ? m.away : m.home), col: '#8b97ab' };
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
      return { _id: 'my' + i, tag: '내 카드', t: E(MY_SIT[R.sit][0]) + ' · ' + (+R.from || 0) + '′부터', g: icon('📌') + '<b class="nx-big">' + E(v[0]) + '</b>', l1: E(MY_SIT[R.sit][1]), l2: v[1] }; }
    return null;
  }
  function stripOn() { var o = H.loadJson('yagobi.overlay', {}) || {}, f = H.loadJson('yagobi.fanchat', {}) || {}; return o.strip !== false && (o.on != null ? o.on === true : f.ov !== false); }
  // card-log-v1 (PC 183: 내 카드 not provable by sampling): one events.log line per card shown (each card shows once a match anyway),
  // and once a match per rule why a 내 카드 whose minute + score fit is still waiting for its number.
  function plog(t) { try { fetch('/api/log', { method: 'POST', cache: 'no-store', body: '[pnote] ' + t }); } catch (e) { } }
  function choose(c, now, ev) { var k = choose0(c, now, ev); if (k) plog('show ' + (k._id || '?') + ' ' + c.min + '′ ' + (BMODE ? 'board' : 'note') + (ev ? ' on ' + ev.k : '') + ' · ' + String(k.t || '').replace(/<[^>]*>/g, '').slice(0, 40)); return k; }
  function choose0(c, now, ev) {
    var off = cfg().off, strip = stripOn(), fjOn = !!(H.fj && H.fj()), ok = function (k) { return !off[k.cat] && !(k.strip && strip) && !(BMODE && (BX[k.id] || k.cat === 'player')) && (!k.fj || fjOn) && !(fjOn && FJ_SKIP[k.id]); }, tryK = function (k, key) { if (!ok(k) || S.shown[key || k.id]) return null; var r = null; try { r = k.make(c); } catch (e) { r = null; } if (r && BMODE && !r.l1) r = null;   /* board-v1: picture-only cards (rank lists) have no line to show */
      if (r) { r._id = k.id; S.shown[key || k.id] = 1; if (SIDE[k.id] && r.s === undefined) { try { r.s = SIDE[k.id](c, r); } catch (e) { r.s = null; } } } return r; };
    if (ev) { c.ev = ev; for (var i = 0; i < CARDS.length; i++) { var k = CARDS[i]; if (k.sit && k.sit.indexOf(ev.k) >= 0) { var r = tryK(k, k.id + ':' + (ev.name || '') + ':' + c.min); if (r) return r; } } c.ev = null; return null; }
    var mine = myCard(c); if (mine) return mine;   // my-card-v1
    var timed = CARDS.filter(function (k) { return k.at && c.min >= k.at[0] && c.min <= k.at[1]; });
    for (var j = 0; j < timed.length; j++) { var r2 = tryK(timed[j]); if (r2) return r2; }
    var pool = CARDS.filter(function (k) { return !k.sit && !k.at && !S.shown[k.id]; });
    for (var n = pool.length - 1; n > 0; n--) { var x = Math.floor(Math.random() * (n + 1)), tmp = pool[n]; pool[n] = pool[x]; pool[x] = tmp; }
    if (BMODE) { var seenL = []; try { seenL = H.loadJson('yagobi.pnote.seen', []) || []; } catch (e) { } pool = pool.filter(function (k) { return seenL.indexOf(k.id) < 0; }).concat(pool.filter(function (k) { return seenL.indexOf(k.id) >= 0; }).sort(function (x, y) { return seenL.indexOf(x.id) - seenL.indexOf(y.id); })); }
    for (var q = 0; q < pool.length; q++) { var r3 = tryK(pool[q]); if (r3) return r3; }
    return null;
  }
  var KEYS = ['TotalShots', 'ShotsOnTarget', 'ExpectedGoals', 'TotalPossession', 'PassCompletionPercentage', 'PassCompleted', 'PassAttempts', 'ProgressivePasses', 'FinalThirdPasses', 'DistanceRan', 'AverageRatingFloat', 'ChancesCreated', 'Corners', 'CrossesCompleted', 'CrossAttempts', 'LongShots', 'ShotsBlockedDefending', 'ShotHitWoodwork', 'TackleCompleted', 'TackleAttempts', 'FoulsMade', 'YellowCards', 'Offsides'];
  function pickStats(o) { var r = {}; o = o || {}; KEYS.forEach(function (k) { if (o[k] != null && !isNaN(+o[k])) r[k] = +o[k]; }); if (r.FoulsMade == null && o.Fouls != null) r.FoulsMade = +o.Fouls; return r; }
  // board-v1: the match memory (15 s old numbers, subs · cards · goals as events) is kept by feed(), for the card window and for the info board alike
  function feed(d, m, mh, now, min) {
    var id = H.mcId(m);
    if (S.id !== id) { S.boardN = 0; S.pmWatch = null; S.pmAsk = 0;
      var M0 = (H.loadJson('yagobi.pnote.m', {}) || {})[id] || {}; S.id = id; S.n = M0.n || 0; S.x = M0.x || 0; S.off = S.x >= 2 ? 1 : 0; S.last = -99; S.shown = {}; S.buf = []; S.sbuf = []; S.flow = {}; S.q = []; S.facts = null; S.goalAt = 0; S.vis0 = null; S.gl = null; S.seen = null; S.yel = {}; S.red = {}; S.subOut = {}; S.subMin = {}; if (!S.bd) hide(); }   /* board-v1: the board never sends the card window's ov:hide */
    if (!S.facts) { try { S.facts = buildFacts(d, m, mh); S.factsFor = S.id; } catch (e) { S.facts = {}; } }
    // numbers from ≥15 s ago (FM's data runs ahead of its highlight)
    var men = (mh ? m.hMen : m.aMen) || [], snap = { t: now, r: {}, c: {}, g: {} };
    men.forEach(function (p) { if (p && p.name) { if (p.rating > 0) snap.r[p.name] = +p.rating; if (p.cond != null) snap.c[p.name] = Math.round(p.cond); snap.g[p.name] = p.goals | 0; } });
    if (S.pmWatch === S.id && !(S.shown.mlead && S.shown.potmc)) snap.pm = pmSnapshot(m, mh, men);
    S.buf.push(snap); while (S.buf.length && now - S.buf[0].t > 40000) S.buf.shift();
    var ss = { t: now, min: min, us: pickStats(mh ? m.hStats : m.aStats), th: pickStats(mh ? m.aStats : m.hStats) };
    if (min != null && min >= 1 && now - (S.tsAt || 0) > 30000) { S.tsAt = now; try { var TS = H.loadJson('yagobi.pnote.ts', {}) || {}; TS[S.id] = { min: Math.min(min, 90), s: ss.us }; var tk = Object.keys(TS); while (tk.length > 12) delete TS[tk.shift()]; H.saveJson('yagobi.pnote.ts', TS); } catch (e) { } }
    S.sbuf.push(ss); while (S.sbuf.length && now - S.sbuf[0].t > 40000) S.sbuf.shift();
    var o15 = null; for (var i = 0; i < S.sbuf.length; i++) if (now - S.sbuf[i].t >= 15000) o15 = S.sbuf[i]; if (o15 && o15.min != null) S.flow[o15.min] = o15;
    // events: subs (a new name), cards (first seen ≥15 s later), goals (when the score FM shows changes)
    var names = {}; men.forEach(function (p) { if (p && p.name) names[p.name] = p; });
    if (!S.seen) { S.seen = {}; Object.keys(names).forEach(function (n) { S.seen[n] = 1; if (names[n].yellow) S.yel[n] = 1; if (names[n].red) S.red[n] = 1; }); }
    Object.keys(names).forEach(function (n) { var p = names[n];
      if (!S.seen[n]) { S.seen[n] = 1; S.q.push({ k: 'sub_in', name: n, at: now }); (S.subMin = S.subMin || {})[n] = min; }
      if (p.yellow && !S.yel[n]) { S.yel[n] = 1; if (!p.red) S.q.push({ k: 'yellow', name: n, at: now }); }
      if (p.red && !S.red[n]) { S.red[n] = 1; S.q.push({ k: 'red_us', name: n, at: now }); } });
    try { var sp = H.spoilSc(m, 1), vis = sp.hs + '-' + sp.as, gl = {}; men.forEach(function (p) { if (p && p.name) gl[p.name] = p.goals | 0; });
      if (S.vis0 != null && vis !== S.vis0) { S.goalAt = now; if (S.cur) hide(); var us = mh ? sp.hs : sp.as, th = mh ? sp.as : sp.hs, was = S.vis0.split('-').map(Number), usWas = mh ? was[0] : was[1], thWas = mh ? was[1] : was[0];
        if (us > usWas) { var who = Object.keys(gl).filter(function (n) { return gl[n] > ((S.gl || {})[n] | 0); })[0]; S.q.push({ k: 'goal_us', name: who || '', today: who ? gl[who] : 0, at: now - 20000 }); if (who) S.lastSc = { n: who, at: now }; } else if (+th > +thWas) S.q.push({ k: 'goal_them', at: now - 20000 }); else { S.q = S.q.filter(function (e) { return e.k !== (+us < +usWas ? 'goal_us' : 'goal_them'); }); if (+us < +usWas) S.lastSc = null; }   /* gs-var-v2 (PC 221: after a VAR-cancelled goal the next card was '교체 27분 만에 골'): a goal taken back drops its queued goal cards */ S.gl = gl; }
      if (S.vis0 == null) S.gl = gl; S.vis0 = vis; } catch (e) { }
    S.q = S.q.filter(function (e) { return now - e.at < 240000; });
  }
  // board-v1 (jacob 12-08 22:31–22:34 KST "정보는 전에 엄청 많은 종류 만들지 않았어?" · "그걸 어떤 식으로 이용해야 잘 이용할지" → card A '상황 먼저 + 나머지 무작위'):
  // the info board over FM asks for one card per highlight. mode 'feed' only keeps the memory, 'sit' answers a goal · sub · card that is
  // 15 s old, 'any' gives the card of this minute window or else a random one that has something to say. Once a match each; cards seen in
  // the last matches come last. Not for the board: what it already has (flow, half), the numbers row, single-player cards, condition, ratings.
  var FJ_SKIP = { race: 1, tally: 1, proj: 1, mini: 1 };   // fj-note-v1: '야고비가 다' = the goal card already shows the race, the season tally and the live table line
  var BMODE = 0, BX = { flow: 1, half: 1, basic: 1, tired: 1, avgr: 1, mini: 1 };
  function board(d, mode) {
    H = Y.pnoteH; if (!H) return null; var m = d && d.liveMatch && d.liveMatch.match; if (!m || !m.live || m.done) return null;
    var now = Date.now(), mh = H.mineHome(d, m), min = H.mcMinute(m); if (min == null) return null;
    S.bd = 1;
    if (now - (S.feedAt || 0) > 900) { S.feedAt = now; try { feed(d, m, mh, now, min); } catch (e) { } }
    if (mode === 'feed') return null;
    if (!S.facts) { try { S.facts = buildFacts(d, m, mh); S.factsFor = S.id; } catch (e) { S.facts = {}; } }
    var c = ctxOf(d, m, mh, min), k = null, kind = 'rand';
    BMODE = 1; try {
      if (mode === 'sit') { var ready = S.q.filter(function (e) { return now - e.at >= 15000; }); if (ready.length) { var ev = ready[0]; S.q.splice(S.q.indexOf(ev), 1); k = choose(c, now, ev); kind = 'sit'; } }
      else k = choose(c, now, null);
    } catch (e) { k = null; } BMODE = 0;
    if (!k) return null;
    S.boardN = (S.boardN || 0) + 1;   // board() does not pass through put(); count its selections for the POTM limit.
    var l1 = k.l1 || '', l2 = k.l2 || ''; if (!l1) { l1 = esc(String(k.g || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()).slice(0, 60); if (!l1) return null; }
    try { if (k._id) { var seen = H.loadJson('yagobi.pnote.seen', []) || []; seen = seen.filter(function (x) { return x !== k._id; }); seen.push(k._id); while (seen.length > 30) seen.shift(); H.saveJson('yagobi.pnote.seen', seen); } } catch (e) { }
    return { id: k._id || '', kind: kind, tag: k.tag || '', t: k.t || '', l1: l1, l2: l2, g: k.l1 ? k.g || '' : '' };   /* skin-fix-v1 (Fable review 12-09): the card's picture goes to the board's right slot */
  }
  function tick(d) {
    H = Y.pnoteH; if (!H) return;
    try { if (!document.getElementById('pnt-css')) { var st = document.createElement('style'); st.id = 'pnt-css'; st.textContent = CSS; document.head.appendChild(st); document.documentElement.classList.add('notewin'); } } catch (e) { }
    var m = d && d.liveMatch && d.liveMatch.match, live = !!(m && m.live && !m.done), now = Date.now();
    var fg = 'ov:fg:' + H.fg(); if (S.fgSent !== fg) { S.fgSent = fg; H.host(fg); }
    if (H.moving()) { rootEl(); if (!root.querySelector('.pnt-mv')) { root.innerHTML = cardHtml({ tag: '중계 노트', t: '위치 옮기기', g: '<div class="nx-ph nx-ic">📺</div>', l1: '끌어서 옮기세요', l2: '채팅 · 비서 · 골 연출과 같이 움직여요' }, 'gfx', null, false).replace(/<\/div>$/, '<div class="pnt-mv">' + H.mvBtns() + '</div></div>'); S.vis = 'mv'; } fit(); return; }
    if (S.vis === 'mv') hide();
    if (!live || !H.labOn('pnote')) { if (S.cur) hide(); return; }
    var mh = H.mineHome(d, m), min = H.mcMinute(m); feed(d, m, mh, now, min);
    // the card's time; hover keeps it
    if (S.cur && !S.cur.bye && !S.hover && !S.fading && now - S.cur.at > holdMs() - FADE_MS) fadeOut();
    var on3d = m.highlight === 'True' && m.overview !== 'True', start = false;
    if (on3d && !S.on3d && now - S.off3dAt > 1500) start = true;
    if (on3d && !S.on3d) S.on3dAt = now; if (!on3d && S.on3d) S.off3dAt = now; S.on3d = on3d;
    var ready = S.q.filter(function (e) { return now - e.at >= 15000; });
    var quiet = !start && m.playing === 'True' && now - (S.lastAt || 0) > 45000 && (on3d ? now - S.on3dAt > 60000 : now - S.off3dAt > 45000);
    var free = !S.cur || holdMs() === Infinity && now - S.cur.at > 20000;
    if (!free) return;
    if (ready.length && okNow(min, now, 1)) {
      var ev = ready[0]; S.q.splice(S.q.indexOf(ev), 1); var c0 = ctxOf(d, m, mh, min), k0 = choose(c0, now, ev); if (k0) return put(k0, min, now);
    }
    if ((start || quiet) && okNow(min, now, 0)) { var c1 = ctxOf(d, m, mh, min), k1 = choose(c1, now, null); if (k1) put(k1, min, now); }
  }
  function put(k, min, now) { S.n++; S.last = min; S.lastAt = now; var M = H.loadJson('yagobi.pnote.m', {}) || {}; M[S.id] = { x: S.x, n: S.n }; var ks = Object.keys(M); if (ks.length > 12) delete M[ks[0]]; H.saveJson('yagobi.pnote.m', M); show(k, min); }
  // main window: the settings row (설정 → 실험실)
  function lj(k) { try { return JSON.parse(localStorage.getItem(k) || 'null') || {}; } catch (e) { return {}; } }
  function opts(el) {
    var pc = lj('yagobi.pnote'), off = pc.off || {}, sel = function (k, o, v) { return '<select data-pnsel="' + k + '">' + o.map(function (x) { return '<option value="' + x[0] + '"' + (String(v) === String(x[0]) ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>'; };
    el.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;font-size:12.5px;color:var(--muted);margin:2px 0 4px">📺 중계 노트: 모양 ' + sel('st', [['gfx', '그래픽'], ['simple', '심플']], pc.st === 'simple' ? 'simple' : 'gfx') + ' 떠 있는 시간 ' + sel('hd', [['co', '비서와 같게'], [7, '7초'], [15, '15초'], [30, '30초'], [0, '항상']], pc.hd == null ? 'co' : pc.hd) + ' <span style="opacity:.8">· 진하기는 \'FM 위 창 진하기\' 하나로 같이 바뀌어요</span></div>'
      + '<div style="display:flex;flex-wrap:wrap;gap:4px 10px;font-size:12px;color:var(--muted);margin:0 0 8px">보여 줄 종류 ' + CATS.map(function (x) { return '<label style="display:inline-flex;gap:3px;align-items:center;cursor:pointer"><input type="checkbox" data-pncat="' + x[0] + '"' + (off[x[0]] ? '' : ' checked') + '>' + x[1] + '</label>'; }).join('') + '</div>'
      + '<div data-d10my></div>';   // my-card-v1: 내 카드 editor (mod-desk10, loaded here only)
    try { if (Y.loadMod) Y.loadMod('desk10', function () { var m0 = el.querySelector('[data-d10my]'); if (m0 && Y.mods.desk10) m0.innerHTML = Y.mods.desk10.rules(); }); } catch (e) { }
    [].forEach.call(el.querySelectorAll('select'), function (x) { x.style.cssText = 'font:inherit;font-size:12px;padding:2px 6px;border-radius:7px;border:1px solid var(--line);background:var(--panel);color:var(--ink)'; });
    if (!el.__pn) { el.__pn = 1; el.addEventListener('change', function (e) { var t = e.target, k = t.getAttribute && t.getAttribute('data-pnsel'), ct = t.getAttribute && t.getAttribute('data-pncat'); if (!k && !ct) return; e.stopPropagation(); var c = lj('yagobi.pnote'); if (k) c[k] = t.value; else { c.off = c.off || {}; if (t.checked) delete c.off[ct]; else c.off[ct] = 1; } try { localStorage.setItem('yagobi.pnote', JSON.stringify(c)); } catch (er) { } try { Y.toast('📺', '중계 노트 설정을 바꿨어요', '다음 카드부터 적용돼요'); } catch (er) { } }); }
  }
  if (!/[?&]overlay=1/.test(location.search) && !Y.__pnGo) { Y.__pnGo = 1; window.addEventListener('storage', function (e) { if (e.key !== 'yagobi.pnote.go' || !e.newValue) return; try { var g = JSON.parse(e.newValue); if (g && g.n && Date.now() - (g.at || 0) < 10000) { Y.hostMessage('pop:on'); Y.openPlayer(g.n); } } catch (er) { } }); }
  Y.mods = Y.mods || {}; Y.mods.pnote = { board: board, tick: tick, hide: hide, opts: opts, _S: S, _facts: buildFacts, _cards: CARDS, _html: cardHtml, _ctx: ctxOf, _side: SIDE, _my: { sit: MY_SIT, show: MY_SHOW, html: cardHtml } };
})();
