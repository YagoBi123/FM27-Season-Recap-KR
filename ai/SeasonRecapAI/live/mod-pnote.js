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
  var CATS = [['sit', '상황'], ['live', '지금 상황'], ['num', '경기 숫자'], ['season', '시즌·리그'], ['opp', '상대팀'], ['rival', '라이벌·징크스'], ['goal', '도전·업적'], ['race', '시즌 레이스'], ['mood', '약속·분위기'], ['money', '이적·가치'], ['cup', '컵·스타일·신문'], ['player', '선수 노트'], ['mem', '기억']];
  function cfg() { var c = H.loadJson('yagobi.pnote', {}) || {}; return { st: STYLES.indexOf(c.st) >= 0 ? c.st : 'gfx', off: c.off || {}, op: (function () { var o = +((H.loadJson('yagobi.overlay', {}) || {}).op), L = [70, 86, 100]; return L.indexOf(o) >= 0 ? o : L.indexOf(+c.op) >= 0 ? +c.op : 86; })() }; }
  var SANS = 'Pretendard,"Pretendard Variable","Noto Sans KR","Malgun Gothic",-apple-system,BlinkMacSystemFont,sans-serif';
  var CSS = 'html.notewin,html.notewin body{background:#0f1014!important;margin:0;overflow:hidden}html.notewin body.ysw-ovset{background:var(--os-solid,#14111c)!important}html.notewin body>*:not(#ovRoot){display:none!important}html.notewin #ovRoot::before,html.notewin #ovRoot::after,html.notewin body::before,html.notewin body::after,html.notewin::before,html.notewin::after{display:none!important}'
    + 'html.notewin #ovRoot,html.notewin body.ysw-ovset.ysw-ovset.ysw-ovset.ysw-ovset.ysw-ovset #ovRoot#ovRoot.pnote{background:none!important;background-image:none!important;border:0!important;box-shadow:none!important;outline:0!important;padding:0!important;margin:0!important;border-radius:0!important;width:auto!important;max-width:none!important;min-height:0!important;position:fixed;left:0;top:0;z-index:2147483000;display:inline-block;font-family:' + SANS + '!important;color:#ededed}'
    + '.pnote .nx,.pnote .nx *,html.notewin .nx,html.notewin .nx *,html body.ysw-ovset.ysw-ovset.ysw-ovset.ysw-ovset.ysw-ovset .nx,html body.ysw-ovset.ysw-ovset.ysw-ovset.ysw-ovset.ysw-ovset .nx *{box-sizing:border-box;font-family:' + SANS + '!important;--os-num:' + SANS + '!important;font-variant-numeric:tabular-nums!important;font-feature-settings:"tnum" 1!important}'
    + '.nx{--pn-bg:rgba(18,19,24,.96);--pn-tx:#ededed;--pn-mu:#b8bec8;--pn-mu2:#aeb5c0;--pn-ac:#f2b134;--pn-ln:rgba(255,255,255,.11);--pn-trk:#2b2e35;--pn-dot:#3a3d44;--pn-up:#6fdc93;--pn-dn:#ff857d;--pn-cut:#ff7b88;--pn-bad:#ff7b7b;--pn-sh:inset 0 0 0 1px rgba(255,255,255,.10);width:560px!important;height:64px!important;min-width:560px!important;max-width:560px!important;min-height:64px!important;max-height:64px!important;display:flex!important;align-items:stretch;position:relative;border-radius:5px!important;overflow:hidden!important;background:var(--pn-bg)!important;color:var(--pn-tx)!important;box-shadow:var(--pn-sh)!important;border:0!important}'
    + 'html body.ysw-ovset.ysw-ovset.ysw-ovset.ysw-ovset .nx{--pn-bg:var(--os-bg2,var(--os-solid,rgba(18,19,24,.96)));--pn-tx:var(--os-tx,#eef2f8);--pn-mu:var(--os-mu,#bfc6d2);--pn-mu2:var(--os-mu,#b6becb);--pn-ac:var(--os-ac,#f2c14e);--pn-ln:var(--os-ln,rgba(255,255,255,.18));--pn-trk:rgba(255,255,255,.15);--pn-dot:var(--os-off,rgba(255,255,255,.22));--pn-cut:#ff7b88;--pn-sh:inset 0 0 0 1px var(--os-ln,rgba(255,255,255,.2))}'
    + 'html body.ysk-ovset-hall.ysk-ovset-hall.ysk-ovset-hall.ysk-ovset-hall,html.notewin body.ysk-ovset-hall{background:rgba(18,19,24,.96)!important}'
    + 'html body.ysk-ovset-hall.ysk-ovset-hall.ysk-ovset-hall.ysk-ovset-hall .nx{--pn-bg:rgba(18,19,24,.96);--pn-tx:#eef2f8;--pn-mu:#bfc6d2;--pn-mu2:#b6becb;--pn-ac:#f2c14e;--pn-ln:rgba(214,178,94,.24);--pn-trk:rgba(255,255,255,.15);--pn-dot:rgba(255,255,255,.22);--pn-cut:#ff7b88;--pn-sh:inset 0 0 0 1px rgba(214,178,94,.42)}'
    + 'html body.ysk-ovset-paper.ysk-ovset-paper.ysk-ovset-paper.ysk-ovset-paper .nx,html body.ysk-ovset-day.ysk-ovset-day.ysk-ovset-day.ysk-ovset-day .nx{--pn-bg:var(--os-solid,#efe9dc);--pn-tx:var(--os-tx,#16130f);--pn-mu:var(--os-mu,#463e34);--pn-mu2:var(--os-mu,#463e34);--pn-ac:var(--os-ac,#a50d26);--pn-ln:rgba(22,19,15,.16);--pn-trk:rgba(22,19,15,.13);--pn-dot:rgba(22,19,15,.22);--pn-up:#14532d;--pn-dn:#9e1f18;--pn-cut:#9e1f18;--pn-bad:#9e1f18;--pn-sh:inset 0 0 0 1px var(--os-ln,#16130f)}'
    + '.nx-tg{width:92px;flex:none;background:var(--pn-c1,#6d1a26)!important;border-left:4px solid var(--pn-bar,#c2384a);display:flex;flex-direction:column;justify-content:center;padding:0 10px 0 8px;clip-path:polygon(0 0,100% 0,89% 100%,0 100%);border-bottom:2px solid var(--pn-ac,#f2b134);overflow:hidden}'
    + '.nx-tg small{font-size:11px;letter-spacing:.03em;color:var(--pn-kic,#f0d5d9)!important;font-weight:800;line-height:1.1;white-space:nowrap;overflow:hidden;display:block}'
    + '.nx-tg b{font-size:13.5px;font-weight:900;color:#fff!important;line-height:1.2;white-space:nowrap;overflow:hidden;display:block}.nx-tg b.sm{font-size:12px}'
    + '.gt[data-gk="note:now"] .gt-v{min-height:25px}'
    + '.nx .nx-bd{flex:1;min-width:0;height:64px!important;padding:7px 10px!important;display:flex;flex-direction:column;justify-content:center;gap:3px;background:none!important;overflow:hidden}'
    + '.nx-t{font-size:11.5px;color:var(--pn-mu,#b8bec8)!important;font-weight:700;line-height:1.2;white-space:nowrap;overflow:hidden}'
    + '.nx-v{display:flex;align-items:baseline;gap:6px;font-size:13px;font-weight:800;color:var(--pn-tx,#ededed)!important;line-height:1.15;white-space:nowrap;overflow:hidden;min-width:0}'
    + '.nx-v em{font-style:normal!important;font-size:21px;font-weight:900;color:var(--pn-ac,#f2b134)!important;line-height:1;flex:none}.nx-v em.bad{color:var(--pn-bad,#ff7b7b)!important}'
    + '.nx-v.sm{font-size:12.5px;gap:5px}.nx-v.sm em{font-size:17px}'
    + '.nx-v .nx-up{font-weight:900;color:var(--pn-up,#6fdc93)!important;flex:none}.nx-v .nx-up.dn{color:var(--pn-dn,#ff857d)!important}'
    + '.nx-vz{width:122px;height:64px;flex:none;display:flex;align-items:center;justify-content:center;border-left:1px solid var(--pn-ln,rgba(255,255,255,.11));padding:0 7px;overflow:hidden;position:relative}.nx.simple .nx-vz{display:none!important}'
    + '.nx-pbar{width:100%;min-width:0}.nx-blb{display:flex;justify-content:space-between;font-size:11px;font-weight:800;color:var(--pn-mu,#b8bec8);line-height:1.05;margin-bottom:3px}.nx-blb b{color:var(--pn-tx,#ededed);font-weight:900}'
    + '.nx-btrk{width:100%;height:7px;border-radius:3.5px;background:var(--pn-trk,#2b2e35);display:flex;overflow:hidden}.nx-btrk i{display:block;height:100%}'
    + '.nx-cap{font-size:11px;color:var(--pn-mu,#b8bec8)!important;font-weight:700;line-height:1.15;margin-top:3px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.nx-lad{width:100%;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:1px}.nx-lad div{display:flex;gap:3px;font-size:11px;height:15px;align-items:center;color:var(--pn-mu2,#aeb5c0);font-weight:700;white-space:nowrap;overflow:hidden}'
    + '.nx-lad span{min-width:13px;font-weight:800;flex:none}.nx-lad u{text-decoration:none;overflow:hidden;text-overflow:ellipsis;min-width:0;max-width:64px;flex:1}.nx-lad i{font-style:normal;flex:none;text-align:right}'
    + '.nx-lad .me,.nx-lad .me *{color:var(--pn-ac,#f2b134)!important;font-weight:900}.nx-lad .cut,.nx-lad .cut *{color:var(--pn-cut,#ff7b88)!important;font-weight:800}'
    + '.nx-fw{display:flex;align-items:center;justify-content:center;width:100%;min-width:0}.nx-fw.solo{width:auto}'
    + '.nx-fr{width:42px;height:42px;position:relative;flex:none;display:flex;align-items:center;justify-content:center}'
    + '.nx-face{width:42px;height:42px;border-radius:50%;flex:none;overflow:hidden;position:relative;background:#26282e;border:2px solid var(--pn-ac,#f2b134)}'
    + '.nx-face.ring{width:38px;height:38px;border:0}.nx-face.plus{border-color:#ff6b6b}.nx-face.star{border-color:var(--pn-ac,#f2b134)}'
    + '.nx-fr svg.nx-rarc{position:absolute;inset:0;width:42px;height:42px;pointer-events:none}'
    + '.nx-face img,.nx-face .jback,.nx-face .jback svg{width:100%;height:100%;object-fit:cover;display:block;border-radius:50%}.nx-face [hidden]{display:none!important}'
    + '.nx-fside{flex:1;min-width:0;margin-left:7px}.nx-fside .nx-cap{text-align:left;margin-top:3px}'
    + '.nx-mk{margin-left:6px;font-size:16px;font-weight:900;line-height:1;color:#fff;flex:none}.nx-mk.plus{color:#fff}html body.ysk-ovset-paper .nx-mk.plus,html body.ysk-ovset-day .nx-mk.plus{color:#9e1f18}.nx-mk.star{color:var(--pn-ac,#f2b134);font-size:15px}.nx-mk.inl{margin-left:0;font-size:13px;display:block}.nx-fbdg{position:absolute;right:-2px;bottom:-2px;font-style:normal;font-size:11px;line-height:1;font-weight:900;color:var(--pn-ac,#f2b134)}.nx-fbdg.plus{color:#ff7b7b}'
    + '.nx-chwrap{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;min-width:0}.nx-chips{display:flex;align-items:center;justify-content:center;gap:2px}'
    + '.gt[data-gk="note:nearmile"] .gt-v{min-height:25px}'
    + '.nx-chips.nx-people{width:100%;gap:5px}.nx-person{min-width:30px;display:flex;flex-direction:column;gap:4px;align-items:center}'
    + '.nx-person .nx-face{width:27px!important;height:27px!important;box-shadow:0 0 0 1px var(--pn-ac,#f2b134)}.nx-person b{font-size:10px;line-height:1.2;font-weight:800;color:var(--pn-ac,#f2b134)!important;white-space:nowrap}'
    + '.nx-chip{display:inline-flex;width:18px;height:18px;border-radius:3px;align-items:center;justify-content:center;font-size:11px;font-weight:900;color:#fff!important;flex:none}'
    + '.nx-chips.c6 .nx-chip{width:16px;height:17px;font-size:11px}.nx-chip.w{background:#146c3b}.nx-chip.d{background:#4a505a}.nx-chip.l{background:#a82435}'
    + '.nx-rw{display:flex;align-items:center;gap:6px;width:100%;min-width:0}.nx-rsvg{width:38px;height:38px;flex:none}.nx-rtx{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center}'
    + '.nx-rtx b{font-size:13.5px;font-weight:900;color:var(--pn-ac,#f2b134)!important;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.nx-rtx span{font-size:11px;font-weight:700;color:var(--pn-mu,#b8bec8)!important;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}'
    + '.nx-kv{width:100%;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:1px}'
    + '.nx-kv span{font-size:11px;font-weight:800;color:var(--pn-mu,#b8bec8)!important;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.nx-kv b{font-size:14px;font-weight:900;color:var(--pn-ac,#f2b134)!important;line-height:1.15;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.nx-kv i{font-style:normal;font-size:11px;font-weight:700;color:var(--pn-mu2,#aeb5c0)!important;line-height:1.1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.nx-pg{position:absolute;right:6px;top:5px;display:flex;gap:3px;pointer-events:none;z-index:3;transition:opacity .12s}.nx-pg i{width:4px;height:4px;border-radius:50%;background:var(--pn-dot,#3a3d44);display:block}.nx-pg i.on{background:var(--pn-ac,#f2b134);width:10px;border-radius:2px}'
    + '.nx-ctl{position:absolute;right:4px;top:4px;z-index:5;display:flex;gap:2px;padding:2px;border-radius:4px;background:rgba(12,13,16,.95);border:1px solid rgba(255,255,255,.18);opacity:0;pointer-events:none;transition:opacity .12s}'
    + '.nx:hover .nx-ctl{opacity:1;pointer-events:auto}.nx:hover .nx-pg{opacity:0}'
    + '.nx-ctl button{width:19px;height:19px;border:0;border-radius:3px;background:none;color:#d0d4dc!important;font-size:11px;line-height:1;cursor:pointer;padding:0;display:inline-flex;align-items:center;justify-content:center}.nx-ctl button:hover{color:#fff!important;background:rgba(255,255,255,.16)}'
    + '.pnt-mv{width:560px;box-sizing:border-box;display:flex;gap:6px;justify-content:center;padding:5px 8px;margin-top:2px;border-radius:5px;border:1px dashed #f2b134;background:#121317}.pnt-mv button{font:700 12px ' + SANS + ';padding:3px 10px;border-radius:6px;border:0;background:#f2b134;color:#111;cursor:pointer}';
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
  function firstRec(c, us) { var o = { n: 0, w: 0, d: 0, l: 0, res: [] }; recs(c).forEach(function (r) { var mh = r.mineHome != null ? !!r.mineHome : r.home === c.d.club, f = null; r.ev.forEach(function (e) { var t = gMin(e); if (e && e.k === 'goal' && t && (!f || t < f.t)) f = { t: t, us: !!e.home === mh }; }); if (!f || f.us !== !!us) return;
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
  function fji(id) {   // fj-note-v1: the 방송 패널 icon set (v6-art-fj.css, lazy, ~100 KB) as the card's picture
    try { if (!document.getElementById('fja-css')) { var l = document.createElement('link'); l.id = 'fja-css'; l.rel = 'stylesheet'; l.href = '/v6-art-fj.css'; document.head.appendChild(l); } } catch (e) { }
    return '<div class="nx-ph nx-ic nx-fji"><i class="fji fji-' + id + '" style="--fjs:30px"></i></div>';
  }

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
    stats = stats.concat(zero);
    r = r >= 1 && r <= 10 ? num(r) : null;
    if (r != null) stats = stats.slice(0, 2).concat([['평점', f1(r)]]);
    return stats.length < 2 ? null : { items: stats, tone: r >= 7 ? 'good' : r != null && r < 6.5 ? 'low' : '' };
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
  // 480x64 fixed frame from GS_SZ_CSS. No image lookup or typeface request.
  CSS += '.gt.sf-card .sf-body{display:flex;flex:1;min-width:0;flex-direction:column}'
    + '.gt.sf-card .sf-row{display:flex;align-items:center;flex:1;min-width:0;white-space:nowrap;line-height:1.2;gap:10px;padding-left:12px}'
    + '.gt.sf-card .sf-row+.sf-row{border-top:1px solid var(--pn-ln)}'
    + '.gt.sf-card .sf-who{display:flex;flex:1;min-width:0;flex-direction:column;gap:3px}'
    + '.gt.sf-card .sf-time,.gt.sf-card .sf-lb{font-weight:700;font-size:11px;color:var(--pn-mu)!important}'
    + '.gt.sf-card .sf-name{font-weight:900;font-size:19px;min-width:0;text-overflow:ellipsis;overflow:hidden;color:var(--pn-tx)!important}'
    + '.gt.sf-card .sf-m{display:flex;align-items:center;justify-content:center;gap:3px;flex-direction:column;min-width:42px}'
    + '.gt.sf-card .sf-num{font-size:16px;font-weight:800;color:var(--pn-tx)!important}'
    + '.gt.sf-card .sf-end{min-width:92px;background:var(--pn-sbg);align-self:stretch}'
    + '.gt.sf-card .sf-end .sf-num{font-size:19px;font-weight:900}'
    + '.gt.sf-card .sf-good .sf-end{background:color-mix(in srgb,var(--pn-up) 12%,transparent)}'
    + '.gt.sf-card .sf-good .sf-end .sf-num{color:var(--pn-up)!important}'
    + '.gt.sf-card .sf-low .sf-end .sf-num{color:var(--pn-mu)!important}'
    + '.gt.sf-card .sf-flag{font-size:11px;vertical-align:middle;margin-left:4px}'
    + '.gt.sf-card.sf-pair .sf-who,.gt.sf-card.sf-pair .sf-m{flex-direction:row;align-items:center;gap:6px}'
    + '.gt.sf-card.sf-pair .sf-name{font-size:14px}.gt.sf-card.sf-pair .sf-num{font-size:14px}'
    + '.gt.sf-card.sf-pair .sf-time{font-size:11px}.gt.sf-card.sf-pair .sf-m{min-width:82px}.gt.sf-card.sf-pair .sf-end{min-width:96px}';
  CSS += '.gt.sf-card.sf-long .sf-name{font-size:14px;line-height:15px;letter-spacing:-.025em}'
    + '.gt.sf-card.sf-long.sf-pair .sf-who{flex-direction:column;align-items:flex-start;gap:0;line-height:13px}';
  function sfHtml(k, cv) {
    var R = k.sf, pair = R.length > 1;
    var wide = R.some(r => strPx(r.label,pair ? 14 : 19) > (pair ? 86 : 163));
    return '<div class="gs gs-live gt gbc gt-sz sf-card' + (pair ? ' sf-pair' : '') + (wide ? ' sf-long' : '') + '" data-gk="note:subform" data-glb="교체" style="' + cv + '">'
      + '<span class="gt-tab"><s style="font-size:11px!important">SUBS</s><b>교체 효과</b></span><span class="sf-body">'
      + R.map(function (r) {
        var flag = r.tone === 'good' ? '▲' : r.tone === 'low' ? '▼' : '';
        return '<span class="sf-row sf-' + r.tone + '"><span class="sf-who"><span class="sf-time">' + r.on + '′ 투입 · ' + r.elapsed + '분</span>'
          + '<span class="sf-name">' + E(r.label) + '</span></span>'
          + r.items.map(function (z, i) {
            var last = i === r.items.length - 1;
            return '<span class="sf-m' + (last ? ' sf-end' : '') + '"><span class="sf-lb">' + E(z[0]) + '</span><span class="sf-num">' + E(z[1])
              + (last && flag ? '<span class="sf-flag">' + flag + '</span>' : '') + '</span></span>';
          }).join('') + '</span>';
      }).join('') + '</span></div>';
  }
  Y.pnSubformHtml = sfHtml; Y.pnSubformOn = sfOn;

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
      if (rows.length < 2 || rows.some(function (r) { return !r || !r.name || sfCount(r.value) == null; })) return null; var top = rows.slice(0, 3), R = top.map(function (r, i) { return { n: i + 1, name: ln(r.name), v: r.value, me: H.cleanName(r.name) === k }; }); if (at > 2) R[2] = { n: at + 1, name: ln(who), v: rows[at].value, me: 1 };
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
      var o = oppRow(c); if (!o) return null; var f = String(o.form || '').split('').slice(-5);
      return { tag: '상대팀', t: '오늘 상대 ' + E(c.oppName), g: f.length ? dots(f) : '', l1: '<em>' + o.pos + '위</em> · 승점 ' + o.points, l2: '득점 ' + o.gf + ' · 실점 ' + o.ga };
    } },
    rare('half', 'num', { at: [42, 45] }),
    rare('now', 'live', { at: [60, 89] }),
    rare('goalobj', 'season', { at: [52, 70] }),
    rare('tired', 'sit', { at: [58, 85] }),
    rare('onegoal', 'sit', { at: [80, 93] }),
    rare('next', 'season', { at: [80, 93] }),
    // ── fj-note-v1: '야고비가 다' cards (방송 플러그인 주요 선수·기록 패널 대신, jacob 12-12 16:30 KST OK). fj: 1 = only in that mode ──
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
    { id: 'fjsuper', cat: 'sit', fj: 1, sit: ['goal_us'], make: function (c) { var n = c.ev && c.ev.name, sm = n && (S.subMin || {})[n]; if (!n || sm == null || !(sm > 0) || isXi(n) || c.ev.goalMin == null || sm > c.ev.goalMin) return null; return { tag: '이벤트', t: '슈퍼 서브', g: face(c, n) + fji('g06'), l1: '<em>' + E(ln(n)) + '</em> 교체 ' + Math.max(1, c.ev.goalMin - sm) + '분 만에 골', l2: sm + '′ 투입' }; } },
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
    rare('basic', 'num', { strip: 1 }),
    // ── 시즌·리그 (랜덤) ──
    rare('topg', 'season'),
    { id: 'topa', cat: 'season', make: function (c) { var s = (c.d.squad || []).slice().sort(function (a, b) { return (b.assists || 0) - (a.assists || 0); }), p = s[0]; if (!p || (p.assists || 0) < 2) return null; return { tag: '시즌', t: '팀 도움 1위', g: face(c, p.name, p.id), l1: '<em>' + E(ln(p.name)) + '</em> ' + p.assists + '도움', l2: s[1] ? '2위 ' + E(ln(s[1].name)) + ' ' + (s[1].assists || 0) + '도움' : '' }; } },
    { id: 'form', cat: 'season', make: function (c) { var R = (c.d.recent || []).slice(0, 5); if (R.length < 3) return null; var pts = R.reduce(function (t, g) { return t + (g.res === 'W' ? 3 : g.res === 'D' ? 1 : 0); }, 0); return { tag: '폼', t: '최근 ' + R.length + '경기', g: dots(R.slice().reverse().map(function (g) { return g.res; })), l1: '승점 <em>' + pts + '</em>/' + R.length * 3, l2: streakTxt(c) }; } },
    { id: 'homeaway', cat: 'season', make: function (c) { var r = c.d.records || {}, h = r.home, a = r.away; if (!h || !a || h.played + a.played < 4) return null; return { tag: '시즌', t: '홈 vs 원정', g: pie(h.played ? h.won / h.played * 100 : 0, '#6fe3a0', '홈') + pie(a.played ? a.won / a.played * 100 : 0, '#8b97ab', '원정'), l1: '홈 <em>' + rec(h) + '</em>', l2: '원정 ' + rec(a) }; } },
    { id: 'clean', cat: 'season', make: function (c) { var r = c.d.records || {}; if (r.cleanSheets == null) return null; return { tag: '시즌', t: '클린시트', g: icon('🧤'), l1: '무실점 <em>' + r.cleanSheets + '</em>경기', l2: c.sc.th === 0 ? '오늘 지키면 ' + (r.cleanSheets + 1) + '경기' : '' }; } },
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
    concede: function (c) { var r = c.d.records || {}; return r.cleanSheets == null ? null : sd('무실점 경기', r.cleanSheets + '경기', '이번 시즌'); },
    subrec: function (c) { var p = c.ev && sq(c, c.ev.name); return p && p.rating > 0 ? sd('시즌 평점', f2(p.rating), (p.starts != null ? '선발 ' + p.starts + '경기' : '')) : null; },
    yellow: function (c) { var y = pair(c, 'YellowCards'); return y ? sd('오늘 경고', y[0] + ' : ' + y[1], '우리 : 상대') : null; },
    rednext: function (c) { var n = nextGame(c), dd = n && c.d.gameDate && n.date ? Math.round((Date.parse(n.date) - Date.parse(c.d.gameDate)) / 864e5) : null; return dd != null && dd >= 0 && dd <= 60 ? sd('다음 경기까지', dd + '일', (n.comp || '')) : null; },
    h2h: function (c) { var o = oppRow(c); return o ? sd('상대 순위', o.pos + '위', '승점 ' + o.points + ' · 최근 ' + String(o.form || '').slice(-3)) : null; },
    oppform: function (c) { var b = (((c.d.stats || {}).league) || []).filter(function (x) { return x && /득점|골|goal/i.test(x.title || ''); })[0], k = H.cleanName(c.oppName), r = b && (b.rows || []).filter(function (x) { return H.cleanName(x.team) === k; })[0]; if (r) return sd('상대 득점 1위', ln(r.name), r.value + '골'); var o = oppRow(c); return o && +o.played ? sd('경기당 실점', f1(o.ga / o.played), '상대 ' + o.played + '경기') : null; },
    topa: function (c) { var s = (c.d.squad || []).slice().sort(function (a, b) { return ((b.goals || 0) + (b.assists || 0)) - ((a.goals || 0) + (a.assists || 0)); })[0]; return s ? sd('공격 포인트 1위', ln(s.name), (s.goals || 0) + '골 ' + (s.assists || 0) + '도움') : null; },
    form: function (c) { var me = myRow(c); return me ? sd('리그 순위', me.pos + '위', '승점 ' + me.points + ' · ' + me.played + '경기') : null; },
    homeaway: function (c) { var r = (c.d.records || {})[c.mh ? 'home' : 'away']; return r ? sd('오늘은 ' + (c.mh ? '홈' : '원정'), '득실 ' + r.gf + ':' + r.ga, r.cleanSheets != null ? '무실점 ' + r.cleanSheets + '번' : '') : null; },
    clean: function (c) { var T = (c.d.table || []).slice().sort(function (a, b) { return (a.ga || 0) - (b.ga || 0); }), at = -1; T.forEach(function (r, i) { if (r.mine && at < 0) at = i; }); return at < 0 ? null : sd('최소 실점', at + 1 + '위', T[at].ga + '실점'); },
    posflow: function (c) { var T = c.d.table || [], me = myRow(c); if (!me || !T[1]) return null; return T[0].mine ? sd('2위와', (T[0].points - T[1].points) + '점 차', '1위 지키는 중') : sd('1위와', (T[0].points - me.points) + '점 차', H.cleanName(T[0].team)); },
    best: function (c) { var R = c.d.recent || [], w = 0, u = 0; for (var i = 0; i < R.length && R[i].res === 'W'; i++) w++; for (var j = 0; j < R.length && R[j].res !== 'L'; j++) u++; return w >= 2 ? sd('지금', w + '연승 중', '무패 ' + u + '경기') : u >= 2 ? sd('지금', u + '경기 무패', '') : R[0] ? sd('지난 경기', R[0].res === 'W' ? '승' : R[0].res === 'D' ? '무' : '패', (R[0].gf != null ? R[0].gf + ':' + R[0].ga + ' · ' : '') + H.cleanName(R[0].opp || '')) : null; },
    stock: function (c) { var A = ((c.d.market || {}).arrivals || []).filter(Boolean); return A.length ? sd('이번 시즌 영입', A.length + '명', (c.d.market || {}).paid ? '지출 ' + (c.d.market.paid) : '') : null; },
    fans: function (c) { var B = c.d.board; return B && B.overall ? sd('보드 평가', bgist(B.overall), '') : null; }
  };

  // ── storylook-v1 (GEMINI-60, jacob 12-14 20:55 KST picked A, 480×64 fixed box) ──
  var TAG_EN = {
    '지금': 'LIVE',
    '경기 숫자': 'STATS', '순위': 'LIVE TABLE', '기록': 'RECORD', '구단 기록': 'RECORD', '이정표': 'RECORD', '연속 기록': 'STREAK',
    '상대 전적': 'H2H', '상대팀': 'OPPONENT', '상대 경계': 'DANGER', '라이벌': 'RIVAL', '징크스': 'JINX',
    '부상': 'INJURY', '선수단': 'SQUAD', '팬': 'FANS', '분위기': 'MOOD', '약속': 'PROMISE', '보드': 'BOARD',
    '교체': 'SUBS', '경고': 'CARDS', '퇴장': 'RED CARD', '체력': 'FITNESS', '주의보': 'ALERT',
    '리그': 'LEAGUE', '시즌': 'SEASON', '시즌 목표': 'TARGET', '지난 시즌': 'LAST YR', '복귀': 'RETURN',
    '전반': '1ST HALF', '후반': '2ND HALF', '흐름': 'FLOW', '폼': 'FORM', '다음 경기': 'NEXT', '일정': 'FIXTURE', '관중': 'CROWD',
    '주인공': 'STAR', '이벤트': 'MOMENT', '이달의 선수': 'AWARD', 'MVP 레이스': 'MVP', '미션': 'MISSION', '감독': 'MANAGER',
    '영입': 'SIGNING', '컵': 'CUP', '스타일': 'STYLE', '신문': 'PRESS', '선수 노트': 'PLAYER', '선수 효과': 'IMPACT',
    '내 카드': 'MY CARD', '중계 노트': 'NOTE', '오늘의 기억': 'ARCHIVE', '클럽 득점 순위': 'RECORD', '작년 이맘때': 'ARCHIVE', '시즌 비교': 'SEASON', '감독 이정표': 'RECORD', '기록 도전': 'RECORD', '시즌 페이스': 'PACE'
  };
  var CAT_EN = { sit: 'MOMENT', num: 'STATS', season: 'SEASON', opp: 'H2H', rival: 'RIVAL', goal: 'RECORD', race: 'RACE', mood: 'FANS', money: 'VALUE', cup: 'CUP', player: 'PLAYER', mem: 'ARCHIVE' };
  var TAG_SH = { '이달의 선수': '이달 선수', 'MVP 레이스': 'MVP', '클럽 득점 순위': '구단 기록', '감독 이정표': '이정표', '오늘의 기억': '기억', '작년 이맘때': '작년' };
  function plain(s) { return String(s == null ? '' : s).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"'); }
  function srgbL(c) { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function relLum(r, g, b) { return 0.2126 * srgbL(r) + 0.7152 * srgbL(g) + 0.0722 * srgbL(b); }
  function toHex(r, g, b) { var h = function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }; return '#' + h(r) + h(g) + h(b); }
  function parseHex(h) { var m = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(String(h || '').trim()); if (!m) return null; var s = m[1]; if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2]; var n = parseInt(s, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function clubTheme(col, oppCol) {
    var raw = String(col || '').toLowerCase();
    var oppRgb = parseHex(oppCol), opp = '#6a6f78';
    if (oppRgb && String(oppCol || '').toLowerCase() !== '#4a5568') {
      var oL = relLum(oppRgb[0], oppRgb[1], oppRgb[2]);
      opp = oL < 0.07 ? toHex(oppRgb[0] + (255 - oppRgb[0]) * 0.32, oppRgb[1] + (255 - oppRgb[1]) * 0.32, oppRgb[2] + (255 - oppRgb[2]) * 0.32) : toHex(oppRgb[0], oppRgb[1], oppRgb[2]);
    }
    if (!raw || raw === '#7a1f3d' || raw === '#6d1a26') return { c1: '#6d1a26', c2: '#4a111b', kic: '#e7c4c9', bar: '#c2384a', opp: opp };
    var rgb = parseHex(raw); if (!rgb) return { c1: '#6d1a26', c2: '#4a111b', kic: '#e7c4c9', bar: '#c2384a', opp: opp };
    var r = rgb[0], g = rgb[1], b = rgb[2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), L = relLum(r, g, b);
    if (mx - mn < 18 && L > 0.45) return { c1: '#2d323e', c2: '#1c2028', kic: '#d6dce6', bar: '#949fb1', opp: opp };
    if (L < 0.015) return { c1: '#282b34', c2: '#181a20', kic: '#d4d8e1', bar: '#7c8596', opp: opp };
    var cr = r, cg = g, cb = b;
    if (L > 0.075) {
      var lo = 0, hi = 1;
      for (var it = 0; it < 12; it++) { var md = (lo + hi) / 2; if (relLum(r * md, g * md, b * md) > 0.075) hi = md; else lo = md; }
      cr = r * lo; cg = g * lo; cb = b * lo;
    }
    var c1 = toHex(cr, cg, cb), c2 = toHex(cr * 0.67, cg * 0.67, cb * 0.67);
    var kr = 255 * 0.8 + r * 0.2, kg = 255 * 0.8 + g * 0.2, kb = 255 * 0.8 + b * 0.2;
    while (relLum(kr, kg, kb) < 0.58) { kr = kr + (255 - kr) * 0.25; kg = kg + (255 - kg) * 0.25; kb = kb + (255 - kb) * 0.25; }
    var br = r, bg = g, bb = b;
    if (L < 0.09) { br = r + (255 - r) * 0.28; bg = g + (255 - g) * 0.28; bb = b + (255 - b) * 0.28; }
    return { c1: c1, c2: c2, kic: toHex(kr, kg, kb), bar: toHex(br, bg, bb), opp: opp };
  }
  function tagPair(k) {
    var tg = plain(k.tag || '중계 노트').trim() || '중계 노트';
    if (k._id === 'injury' || (tg === '선수단' && /부상/.test(plain(k.t || '')))) return ['INJURY', '부상'];
    var en = (k.kicker ? String(k.kicker).toUpperCase() : '') || TAG_EN[tg] || CAT_EN[k._cat || k.cat || ''] || 'STORY';
    var ko = TAG_SH[tg] || tg;
    return [en, ko];
  }
  function chW(ch, fs) {
    var c = ch.charCodeAt(0);
    if (c === 32) return fs * 0.28;
    if (c >= 0xAC00 && c <= 0xD7A3 || c >= 0x3130 && c <= 0x318F || c >= 0x4E00 && c <= 0x9FFF) return fs * 0.93;
    if (ch === '·' || ch === ':' || ch === '.' || ch === ',' || ch === '′' || ch === "'") return fs * 0.36;
    return fs * 0.61;
  }
  function strPx(s, fs) { var w = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) w += chW(s.charAt(i), fs); return w; }
  function estLinePx(html, emFs, txFs) {
    var w = 0, parts = 0, re = /<em[^>]*>([\s\S]*?)<\/em>/gi, last = 0, m;
    while ((m = re.exec(html))) {
      var pre = plain(html.slice(last, m.index)).trim();
      if (pre) { w += strPx(pre, txFs); parts++; }
      var inn = plain(m[1]);
      if (inn) { w += strPx(inn, emFs); parts++; }
      last = m.index + m[0].length;
    }
    var tail = plain(html.slice(last)).trim();
    if (tail) { w += strPx(tail, txFs); parts++; }
    return w + Math.max(0, parts - 1) * (emFs <= 17 ? 5 : 6);
  }
  function normOneEm(v) {
    var cnt = 0;
    v = v.replace(/<em(\b[^>]*)>([\s\S]*?)<\/em>/gi, function (all, a, inn) {
      cnt++; return all;
    });
    if (cnt > 1) {
      var keep = /→\s*지금\s*<em/i.test(v) ? 2 : 1, idx = 0;
      v = v.replace(/<em(\b[^>]*)>([\s\S]*?)<\/em>/gi, function (all, a, inn) {
        idx++; return idx === keep ? all : inn;
      });
    }
    v = v.replace(/<em(\b[^>]*)>\s*(\d+)승\s+(\d+무\s+\d+패)\s*<\/em>/i, '<em$1>$2</em>승 $3');
    v = v.replace(/<em(\b[^>]*)>\s*(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)\s*<\/em>/i, '<em$1>$2</em> : $3');
    if (!/<em\b/i.test(v)) {
      if (/\d/.test(plain(v))) v = v.replace(/(\d+(?:[.,]\d+)?(?:%|km|골|도움|위|경기|명|회|점|번|일|주|개월|분|′|연승)?)/, '<em>$1</em>');
      else { var t0 = plain(v).trim(); if (t0) v = '<em>' + esc(t0) + '</em>'; }
    }
    return v;
  }
  function synthEmptyL1(k) {
    var g = String(k.g || '');
    var pm = /<b class="nx-big"[^>]*>([^<]+)<\/b><span class="nx-up([^"]*)">([^<]+)<\/span><b class="nx-big"[^>]*>([^<]+)<\/b>/.exec(g);
    if (pm) return '<em>' + esc(plain(pm[4])) + '</em>' + (plain(pm[3]) && plain(pm[3]) !== '–' ? '<span class="nx-up' + esc(pm[2]) + '">' + esc(plain(pm[3])) + '</span>' : '');
    var rm = /<div class="me"><b>([^<]*)<\/b><span>([^<]*)<\/span><u[^>]*><\/u><i>([^<]*)<\/i><\/div>/.exec(g)
      || /<div><b>([^<]*)<\/b><span>([^<]*)<\/span><u[^>]*><\/u><i>([^<]*)<\/i><\/div>/.exec(g);
    if (rm) return '<em>' + esc(plain(rm[2])) + '</em> ' + esc(plain(rm[3])) + ' · ' + esc(plain(rm[1])) + '위';
    var fb = plain(k.l2 || g).replace(/\s+/g, ' ').trim();
    return fb ? normOneEm(esc(fb)) : '<em>LIVE</em>';
  }
  function buildMid(k, simple) {
    var maxW = simple ? 364 : 242;
    var tRaw = plain(k.t || '').replace(/\s+/g, ' ').trim();
    var l1 = String(k.l1 || '').trim(), l2 = String(k.l2 || '').trim();
    if (!l1 && l2 && (/<em\b/i.test(l2) || /\d/.test(plain(l2)))) { l1 = l2; l2 = ''; }
    else if (l1 && l2 && !/<em\b/i.test(l1) && !/\d/.test(plain(l1)) && /<em\b/i.test(l2)) {
      if (!tRaw) tRaw = plain(l1);
      l1 = l2; l2 = '';
    }
    if (!l1) l1 = synthEmptyL1(k);
    if (tRaw && /^[^<]+<em\b/i.test(l1)) {
      var pre0 = plain(l1.split(/<em\b/i)[0]).trim();
      var tHead = tRaw.split('·')[0].trim();
      if (pre0 && (tRaw.indexOf(pre0) === 0 || pre0 === tHead)) l1 = l1.replace(/^[^<]+(<em\b)/i, '$1');
    }
    var v = normOneEm(l1);
    var emM = /([\s\S]*?)<em\b[^>]*>([\s\S]*?)<\/em>/i.exec(v);
    var preLen = emM ? plain(emM[1]).replace(/[^가-힣A-Za-z]/g, '').length : 0;
    var emKor = emM ? plain(emM[2]).replace(/[^가-힣]/g, '').length : 0;
    var useSm = preLen >= 4 || emKor >= 5 || estLinePx(v, 21, 13) > maxW;
    // The chip and the title have their own rows. Cutting this string early lost whole values.
    return { t: tRaw || plain(k.tag || '중계 노트'), v: v, sm: useSm,
      wrap: estLinePx(v,17,13) > (simple ? 407 : 273) };
  }
  function faceInner(id, name) {
    if (id == null || id === '') return '';
    return H && H.faceHtml ? H.faceHtml(id, name || '', 'pnt-fimg') : '<img class="pnt-fimg" loading="lazy" src="/img/face/' + esc(id) + '" alt="" onerror="this.style.display=\'none\'">';
  }
  function picHtml(pic, th, l1Plain) {
    if (Y.pn4Html && pic && /^(line|split|bars|pitch|pct|ringnum|goal)$/.test(pic.type)) return Y.pn4Html(pic);
    if (!pic || !pic.type) pic = { type: 'kv', k: '중계 노트', v: 'LIVE', sub: '' };
    var t = pic.type;
    if (t === 'bar') {
      var a = Math.max(0, +pic.a || 0), b = Math.max(0, +pic.b || 0), sum = a + b;
      var wa = sum > 0 ? pic.exact ? a / sum * 100 : (a === 0 ? 6 : b === 0 ? 94 : Math.min(88, Math.max(12, Math.round(a / sum * 100)))) : pic.exact ? 0 : 50;
      var la = pic.la != null ? String(pic.la) : '', lb = pic.lb != null ? String(pic.lb) : '', cap = pic.cap != null ? String(pic.cap) : '';
      var showTop = (la || lb) && (!cap || (la && String(l1Plain || '').indexOf(la) < 0));
      return '<div class="nx-pbar">' + (showTop ? '<div class="nx-blb"><b>' + esc(la) + '</b><span>' + esc(lb) + '</span></div>' : '')
        + '<div class="nx-btrk"><i style="width:' + wa + '%;background:' + th.bar + '"></i><i style="width:' + (pic.exact && !sum ? 0 : 100 - wa) + '%;background:' + th.opp + '"></i></div>'
        + (cap ? '<div class="nx-cap">' + esc(cap) + '</div>' : (!showTop && (la || lb) ? '<div class="nx-cap">' + esc(la + ' : ' + lb) + '</div>' : '')) + '</div>';
    }
    if (t === 'ladder') {
      var hasCut = !!(pic.cut && (pic.cut.label || pic.cut.pos != null));
      // lad-3row-v2 (jacob 12-15 'LIVE TABLE 이상하게나옴'): 3 rows max in 64 px (2 + cut line, or 3); keep our row in view
      var lr = (pic.rows || []).slice(), lmax = hasCut ? 2 : 3, lme = -1;
      for (var li = 0; li < lr.length; li++) if (lr[li] && lr[li].me) { lme = li; break; }
      var lst = lme < 0 ? 0 : Math.max(0, Math.min(lme - 1, lr.length - lmax));
      var rows = lr.slice(lst, lst + lmax).map(function (r) {
        return '<div class="' + (r && r.me ? 'me' : '') + '"><span>' + esc(r && r.pos != null ? r.pos : '') + '</span><u>' + esc(r && r.name || '') + '</u>' + (r && r.pts != null ? '<i>' + esc(r.pts) + '</i>' : '') + '</div>';
      });
      if (hasCut) rows.push('<div class="cut"><span>' + esc(pic.cut.pos != null ? pic.cut.pos : '') + '</span><u>' + esc(pic.cut.label || '강등선') + '</u>' + (pic.cut.pts != null ? '<i>' + esc(pic.cut.pts) + '</i>' : '') + '</div>');
      return '<div class="nx-lad">' + rows.join('') + '</div>';
    }
    if (t === 'face') {
      var hasR = pic.ring != null && !isNaN(+pic.ring), rv = hasR ? Math.max(0, Math.min(1, +pic.ring)) : 0;
      var mk = pic.mark === '+' ? 'plus' : pic.mark === '★' ? 'star' : '';
      var capF = pic.cap != null ? String(pic.cap) : '';
      if (hasR) {
        var rc = mk === 'plus' ? '#e5484d' : 'var(--pn-ac,#f2b134)';
        var C = 2 * Math.PI * 20.5, off = (C * (1 - rv)).toFixed(1);
        var rsvg = '<svg class="nx-rarc" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20.5" fill="none" stroke="var(--pn-trk,#2b2e35)" stroke-width="2.2"/><circle cx="22" cy="22" r="20.5" fill="none" stroke="' + rc + '" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off + '" transform="rotate(-90 22 22)"/></svg>';
        var bdg = mk ? '<i class="nx-fbdg ' + mk + '">' + (mk === 'plus' ? '✚' : '★') + '</i>' : '';
        return '<div class="nx-fw"><div class="nx-fr">' + rsvg + '<div class="nx-face ring">' + faceInner(pic.id, pic.name) + '</div>' + bdg + '</div>'
          + '<div class="nx-fside"><div class="nx-btrk"><i style="width:' + Math.round(rv * 100) + '%;background:' + rc + '"></i></div>'
          + (capF ? '<div class="nx-cap">' + esc(capF) + '</div>' : '') + '</div></div>';
      }
      var mkHtml = mk === 'plus' ? '<span class="nx-mk plus">✚</span>' : mk === 'star' ? '<span class="nx-mk star">★</span>' : '';
      var solo = !mkHtml && !capF;
      var rightHtml = mkHtml && capF ? '<div class="nx-fside">' + mkHtml.replace('nx-mk ', 'nx-mk inl ') + '<div class="nx-cap">' + esc(capF) + '</div></div>'
        : mkHtml ? mkHtml : capF ? '<div class="nx-fside"><div class="nx-cap">' + esc(capF) + '</div></div>' : '';
      return '<div class="nx-fw' + (solo ? ' solo' : '') + '"><div class="nx-face' + (mk ? ' ' + mk : '') + '">' + faceInner(pic.id, pic.name) + '</div>' + rightHtml + '</div>';
    }
    if (t === 'chips') {
      var L = (pic.list || []).slice(0, 6);
      if (pic.players) return '<div class="nx-chips nx-people">' + L.slice(0,3).map(function (x) {
        return '<div class="nx-person" title="'+esc(x.name)+'"><div class="nx-face">'+faceInner(x.id,x.name)+'</div><b>'+esc(x.left)+'</b></div>';
      }).join('') + '</div>';
      var ch = L.map(function (x) {
        var u = String(x || '').toUpperCase();
        var cls = (u === 'W' || u === '승') ? 'w' : (u === 'D' || u === '무') ? 'd' : 'l';
        var lb2 = cls === 'w' ? '승' : cls === 'd' ? '무' : '패';
        return '<span class="nx-chip ' + cls + '">' + lb2 + '</span>';
      }).join('');
      return '<div class="nx-chwrap"><div class="nx-chips' + (L.length >= 6 ? ' c6' : '') + '">' + ch + '</div>' + (pic.cap ? '<div class="nx-cap">' + esc(pic.cap) + '</div>' : '') + '</div>';
    }
    if (t === 'gauge') {
      var gv = Math.max(0, Math.min(100, +pic.v || 0));
      var gcol = pic.tone === 'g' ? 'linear-gradient(90deg,#1a8a4a,#34c769)' : pic.tone === 'y' ? 'var(--pn-ac,#f2b134)' : pic.tone === 'r' ? '#e5484d' : 'linear-gradient(90deg,#f2b134,#e5484d)';
      return '<div class="nx-pbar"><div class="nx-btrk"><i style="width:' + Math.round(gv) + '%;background:' + gcol + '"></i></div>' + (pic.cap ? '<div class="nx-cap">' + esc(pic.cap) + '</div>' : '') + '</div>';
    }
    if (t === 'ring') {
      var qv = Math.max(0, Math.min(1, +pic.v || 0)), R0 = 15.5, C0 = 2 * Math.PI * R0, off0 = (C0 * (1 - qv)).toFixed(1);
      var big = pic.big != null ? String(pic.big) : Math.round(qv * 100) + '%';
      return '<div class="nx-rw"><svg class="nx-rsvg" viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="' + R0 + '" fill="none" stroke="var(--pn-trk,#2b2e35)" stroke-width="3.6"/><circle cx="19" cy="19" r="' + R0 + '" fill="none" stroke="var(--pn-ac,#f2b134)" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="' + C0.toFixed(1) + '" stroke-dashoffset="' + off0 + '" transform="rotate(-90 19 19)"/></svg>'
        + '<div class="nx-rtx"><b>' + esc(big) + '</b>' + (pic.cap ? '<span>' + esc(pic.cap) + '</span>' : '') + '</div></div>';
    }
    return '<div class="nx-kv">' + (pic.k ? '<span>' + esc(pic.k) + '</span>' : '') + '<b' + (strPx(pic.v,16)>132 ? ' class="pn-wide"' : '') + '>' + esc(pic.v != null ? pic.v : '–') + '</b>' + (pic.sub ? '<i>' + esc(pic.sub) + '</i>' : '') + '</div>';
  }
  function autoPic(id, c, r) {
    r = r || {};
    if (id === 'nearmile' && r.pic) return r.pic;
    if (r.pr && r.pr.to > 0) {
      var nm0 = plain((/<em[^>]*>([^<]+)<\/em>/.exec(r.l1 || '') || [])[1] || ''), p0 = c && nm0 ? sq(c, nm0) : null;
      var den = Math.max(1, r.pr.to - (r.pr.from || 0));
      return { type: 'face', id: p0 ? p0.id : null, name: p0 ? p0.name : nm0, ring: Math.max(0, Math.min(1, (r.pr.v - (r.pr.from || 0)) / den)), cap: r.pr.v + ' / ' + r.pr.to, mark: '' };
    }
    if (c && (id === 'proj' || id === 'mini' || id === 'goalobj' || id === 'posflow')) {
      var P = proj(c), T = P ? P.T : (c.d && c.d.table || []).map(function (x) { return { team: x.team, pts: +x.points || 0, mine: x.mine, pos: x.pos }; });
      if (T && T.length >= 3) {
        var at = -1; T.forEach(function (x, i) { if (x.mine && at < 0) at = i; }); if (at < 0) at = 0;
        var cut = T.length >= 18 && at >= Math.floor(T.length / 2) ? { pos: T.length - 2, label: '강등선', pts: T[T.length - 3].pts } : null;
        var span = cut ? 3 : 4, st0 = Math.max(0, Math.min(T.length - span, at - 1));
        var rows = T.slice(st0, st0 + span).map(function (x, i) { return { pos: st0 + i + 1, name: x.mine ? c.U.n : H.cleanName(x.team), pts: x.pts, me: !!x.mine }; });
        return { type: 'ladder', rows: rows, cut: cut };
      }
    }
    var g = String(r.g || '');
    if (g.indexOf('nx-dots') >= 0) {
      var dl = [], dm, dre = /<i class="(w|d|l)">/g;
      while ((dm = dre.exec(g))) dl.push(dm[1].toUpperCase());
      if (dl.length) return { type: 'chips', list: dl.slice(-6), cap: '' };
    }
    if (g.indexOf('nx-bar') >= 0) {
      var bm = /<b class="nx-big">([^<]*)<\/b><div class="nx-bar"><div>([\s\S]*?)<\/div><p><i style="width:(\d+)%[\s\S]*?<b class="nx-big">([^<]*)<\/b>/.exec(g);
      if (bm) { var w0 = +bm[3] || 50; return { type: 'bar', a: w0, b: Math.max(0, 100 - w0), la: plain(bm[1]), lb: plain(bm[4]), cap: plain(bm[2]) }; }
    }
    if (id === 'injury' && c) {
      var I = ((c.d && c.d.injuries) || []).filter(function (x) { return x && x.player; }).sort(function (a, b) { return (a.days || 99) - (b.days || 99); })[0];
      var pi = I ? sq(c, I.player) : null;
      return { type: 'face', id: pi ? pi.id : null, name: I ? I.player : '', ring: null, cap: '', mark: '+' };
    }
    if (g.indexOf('nx-gauge') >= 0) {
      var gm = /width:(\d+)%/.exec(g), gv0 = gm ? +gm[1] : 50;
      var tone = id === 'tired' ? (gv0 < 62 ? 'r' : 'y') : id === 'fans' ? '' : 'y';
      return { type: 'gauge', v: gv0, cap: gv0 + (id === 'fans' ? ' / 100' : '%'), tone: tone };
    }
    if (g.indexOf('nx-pie') >= 0) {
      var pm2 = /0 (\d+)%[^>]*><span>([^<]*)<\/span>/.exec(g);
      if (pm2) return { type: 'ring', v: (+pm2[1] || 0) / 100, big: plain(pm2[2]), cap: r.s ? r.s[0] + ' ' + r.s[1] : '' };
    }
    if (g.indexOf('<!--ph-->') > 0 && c) {
      var nm1 = plain((/<em[^>]*>([^<]+)<\/em>/.exec(r.l1 || '') || [])[1] || ''), p1 = nm1 ? sq(c, nm1) : null;
      var mk1 = (id === 'fjstar1' || id === 'fjstar2') ? '★' : (id === 'rednext') ? '+' : '';
      return { type: 'face', id: p1 ? p1.id : null, name: p1 ? p1.name : nm1, ring: null, cap: r.s ? r.s[1] : '', mark: mk1 };
    }
    if (r.s) return { type: 'kv', k: r.s[0], v: r.s[1], sub: r.s[2] || '' };
    return { type: 'kv', k: c && c.min != null ? c.min + '′ 스코어' : plain(r.tag || '중계 노트'), v: c && c.sc ? c.sc.us + ' : ' + c.sc.th : 'LIVE', sub: c && c.oppName ? 'vs ' + c.oppName : '' };
  }

  // 84 · one pre-match card for the active 정보창. No match feed, picture
  // request or rotation slot is needed before the first kick.
  CSS += '.nx.nx-preko,.nx.nx-preko *{box-sizing:border-box;font-family:' + SANS + '!important;font-variant-numeric:tabular-nums}'
    + '.nx-preko .nx-tg{width:88px;clip-path:none;border:0;background:linear-gradient(125deg,#1f4f99,#102e60)!important;gap:2px}'
    + '.nx-preko .nx-tg small,.nx-preko .nx-tg b{color:#ffc253!important}.nx-preko .nx-tg small{font-size:11px;letter-spacing:.06em}.nx-preko .nx-tg b{font-size:16px}'
    + '.nx.nx-preko .nx-bd{gap:2px;padding:5px 11px!important}.nx-preko .nx-t,.nx-preko .nx-v,.nx-preko .nx-fo{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.nx-preko .nx-v{line-height:22px;display:block;font-size:19px;letter-spacing:-.035em;font-weight:900;color:var(--pn-ac)!important}'
    + '.nx-preko .nx-fo{font-size:11px;color:var(--pn-mu);line-height:14px}.nx-preko .nx-fo b{color:var(--pn-tx);font-weight:700}'
    + '.nx-preko .nx-vz{width:138px;flex-direction:column;gap:5px;padding:0 10px}.nx-preko .nx-chips{width:100%;gap:3px}'
    + '.nx-preko .nx-chip{flex:1;height:19px;font-size:11px}.nx-preko .nx-mark{width:100%;display:flex;align-items:center;gap:4px;font-size:11px;white-space:nowrap;line-height:15px}'
    + '.nx-preko .nx-mark small{font-size:11px;color:var(--pn-mu)}.nx-preko .nx-mark b{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}.nx-preko .nx-mark strong{color:var(--pn-ac)}';
  function prekoThreat(boards, opp) {
    var best = null;
    boards.forEach(function (b) {
      if (!b || !Array.isArray(b.rows)) return;
      var t = String(b.title || b.type || '').trim();
      var goal = /^(?:(?:리그|시즌|최다|선수|개인|총|top|most|league)\s*)*(?:골|득점|goals?)(?:\s*(?:수|순위|랭킹|scored))?$/i.test(t);
      if (!goal && !/^(?:(?:리그|시즌|최다|선수|개인|총|top|most|league)\s*)*(?:도움|어시스트|assists?)(?:\s*(?:수|순위|랭킹))?$/i.test(t)) return;
      b.rows.forEach(function (r) {
        if (!r || r.mine || H.cleanName(r.team) !== opp || !String(r.name || '').trim()) return;
        var raw = String(r.value != null ? r.value : r.text || '').trim();
        if (!/^\d{1,3}$/.test(raw) || +raw <= 0) return;
        if (!best || +raw > best.n || +raw === best.n && goal && !best.goal)
          best = { name: H.cleanName(r.name), n: +raw, goal: goal };
      });
    });
    return best;
  }
  function preko(d, cache) {
    H = Y.pnoteH;
    var m = d && d.liveMatch && d.liveMatch.match, boards = d && d.stats && d.stats.league;
    if (!H || !m || !m.live || m.done || !m.home || !m.away || !Array.isArray(d.table) || !Array.isArray(boards)) return '';
    var home = H.mineHome(d, m), opp = H.cleanName(home ? m.away : m.home);
    if (!opp || (m.mineHome == null || d.club) && H.cleanName(home ? m.home : m.away) !== H.cleanName(d.club)) return '';
    var c = { d: d, oppName: opp }, row = oppRow(c), form = String(row && row.form || '').toUpperCase().slice(-5);
    if (!/^[WDL]{5}$/.test(form) || cfg().off.opp) return '';
    var player = prekoThreat(boards, opp); if (!player) return '';
    var day = String(m.date || d.gameDate || '').slice(0, 10);
    var fx = Array.isArray(d.next) && d.next.find(function (g) {
      return g && H.cleanName(g.opp) === opp && (!day || !g.date || String(g.date).slice(0, 10) === day);
    });
    function results(rows, matchOpp) {
      return rows.filter(function (g) {
        return g && (!matchOpp || H.cleanName(g.opp) === opp) && (!day || !g.date || String(g.date).slice(0, 10) < day) && /^[WDL]$/.test(g.res);
      }).map(function (g) { return g.res; }).join('');
    }
    var hh = fx && Array.isArray(fx.meetings) && results(fx.meetings, false);
    if (!hh) {
      if (cache && cache.history == null) cache.history = results(games(c), true);
      hh = cache ? cache.history : results(games(c), true);
    }
    if (!hh) return '';
    function wdl(s) {
      var w = (s.match(/W/g) || []).length, draw = (s.match(/D/g) || []).length;
      return w + '승 ' + draw + '무 ' + (s.length - w - draw) + '패';
    }
    var metric = player.n + (player.goal ? '골' : '도움');
    return '<div class="nx nx-preko"><div class="nx-tg"><small>PREVIEW</small><b>상대</b></div>'
      + '<div class="nx-bd"><div class="nx-t">킥오프 전 · ' + esc(opp) + '</div>'
      + '<div class="nx-v">최근 5경기 ' + wdl(form) + '</div>'
      + '<div class="nx-fo">맞대결 <b>' + wdl(hh) + '</b> · 우리 팀 기준</div></div>'
      + '<div class="nx-vz">' + picHtml({ type: 'chips', list: form.split('') }, {}, '')
      + '<div class="nx-mark" title="경계 선수 · ' + esc(player.name) + ' · 이번 시즌 리그 ' + metric + '"><small>경계</small><b>' + esc(ln(player.name)) + '</b><strong>시즌 ' + metric + '</strong></div></div></div>';
  }

  // ── the window ──
  var root = null, sent = '';
  // W-2. Both the standalone note and the story board use this sheet. Preserve
  // the cascade: size overrides follow the shared rules even if loaded first.
  function ensureCss() {
    try {
      if (document.getElementById('pnt-css')) return;
      var st = document.createElement('style'), size = document.getElementById('storysize-css');
      st.id = 'pnt-css'; st.textContent = CSS;
      if (size && size.parentNode) size.parentNode.insertBefore(st, size);
      else document.head.appendChild(st);
    } catch (_) {}
  }
  function rootEl() { ensureCss(); if (!root) { root = document.getElementById('ovRoot'); if (!root) { root = document.createElement('div'); root.id = 'ovRoot'; document.body.appendChild(root); } root.className = 'pnote'; } return root; }
  function fit() {
    var el = root && root.firstElementChild; if (!el) return;
    var box = root.children.length > 1 ? root : el, r = box.getBoundingClientRect(), w = Math.ceil(r.width) || 560, h = Math.ceil(r.height) || 64;
    var shp = 'ov:shape:r,0,0,' + w + ',' + h + ',5';
    if (shp !== S.shp) { S.shp = shp; H.host(shp); }
    var msg = 'ov:show:' + w + 'x' + h; if (msg !== sent) { sent = msg; H.host(msg); }
  }
  function hide() { if (root) root.innerHTML = ''; S.cur = null; S.vis = ''; S.shp = ''; if (sent !== 'ov:hide') { sent = 'ov:hide'; H.host('ov:hide'); } }
  function holdMs() { var h = (H.loadJson('yagobi.pnote', {}) || {}).hd; if (h == null || h === 'co') { h = (H.loadJson('yagobi.overlay', {}) || {}).hold; if (h == null) h = 15; } h = +h; if (h === 0) return Infinity; return ([7, 15, 30].indexOf(h) >= 0 ? h : 15) * 1000; }
  function fadeOut() {
    var cur = S.cur, op = cfg().op, t0 = Date.now(); if (!cur || S.fading) return; S.fading = 1; window.__pnFade = 1;
    var done = function () { clearInterval(iv); S.fading = 0; setTimeout(function () { window.__pnFade = 0; H.host('ov:op:' + op); }, 120); };
    var iv = setInterval(function () { var k = (Date.now() - t0) / FADE_MS;
      if (S.cur !== cur || S.hover) { if (S.cur === cur) cur.at = Date.now() - holdMs() + 2500; done(); return; }
      if (k >= 1) { hide(); done(); return; } H.host('ov:op:' + Math.max(4, Math.round(op * (1 - k)))); }, 90);
  }
  var BTN = '<button type="button" data-pnmv="1" title="위치 옮기기 (FM 위 창 전부)">✥</button><button type="button" data-pnsz="1" title="모양 바꾸기: 그래픽 ↔ 심플">⤢</button><button type="button" data-pnx="1" title="닫기">✕</button>';
  function dotsPager(k) {
    var idx = k && k._pg != null ? ((+k._pg % 6) + 6) % 6 : Math.max(0, (S.n || 1) - 1) % 6, out = '';
    for (var i = 0; i < 6; i++) out += '<i' + (i === idx ? ' class="on"' : '') + '></i>';
    return '<div class="nx-pg">' + out + '</div>';
  }
  // The page dealer still owns the clock, pin, spoilers and order. This renderer never schedules a poll.
  Y.pn4On = function () {
    try {
      if (localStorage.getItem('yagobi.opta4') === '0') return false;
      return !Y.pnoteH || !Y.pnoteH.loadJson || (Y.pnoteH.loadJson('yagobi.overlay', {}) || {}).tskin !== false;
    } catch (_) { return true; }
  };
  // R6. The opaque base and one flat colour layer keep the tint independent of the pitch.
  CSS += '.pn4,.pn4 *{box-sizing:border-box;font-family:Arial,' + SANS + '!important;font-variant-numeric:tabular-nums}'
    + '.pn4{--pn-ac:#65f3c2;--pn-opp:#508af5;--pn-tx:#fff;--pn-mu:#a8b5cb;--pn-mu2:#c7d2e8;--pn-trk:#303744;--pn-cut:#ff8c90;'
    + 'width:560px;height:64px;flex:none;display:block;position:relative;background:#131418;color:white;border:1px solid var(--edge);'
    + 'border-radius:6px;padding:0;margin:0;white-space:nowrap;line-height:1;overflow:hidden;text-align:left;font-size:12px}'
    + '.pn4-fill{display:flex;width:100%;height:100%;background:var(--tint);border-left:11px solid var(--primary)}'
    + '.pn4-tag{display:flex;flex-direction:column;justify-content:center;align-items:flex-start;gap:6px;flex:none;width:93px;'
    + 'background:var(--plate);border-left:3px solid var(--trim);padding-left:10px;color:var(--ink)}'
    + '.pn4-tag small{display:flex;align-items:center;gap:6px;height:18px;color:var(--label);font-weight:800;font-size:13px}'
    + '.pn4-tag i{font:inherit}.pn4-tag svg{display:block;flex:none}.pn4-tag b{font-size:15px;line-height:19px;letter-spacing:-.055em;font-weight:800;max-width:78px}'
    + '.pn4-tag b.long{font-size:12px}.pn4-tag b,.pn4-ctx,.pn4-main>*{white-space:nowrap;text-overflow:ellipsis;overflow:hidden}'
    + '.pn4 [data-gpin]{cursor:pointer}.pn4-mid{min-width:0;flex:1;display:flex;flex-direction:column;justify-content:center;padding:0 11px;gap:2px}'
    + '.pn4-ctx{font-size:11.5px;line-height:16px;font-weight:700;letter-spacing:-.035em;color:#d4cdd3}'
    + '.pn4-main{display:flex;align-items:baseline;gap:2px;font-weight:800;letter-spacing:-.025em;font-size:16px;height:32px;line-height:32px}'
    + '.pn4-main b{font-weight:800;line-height:32px;letter-spacing:-.045em;color:#fff}.pn4-main b:first-of-type{flex:none;max-width:100%}'
    + '.pn4-main .unit{font-size:17px;line-height:20px;letter-spacing:-.04em;flex:none}.pn4-main u{font-size:22px;line-height:26px;letter-spacing:-.04em;text-decoration:none;color:#9fc4ff}'
    + '.pn4-main .vs{align-self:center;line-height:25px;color:#a29ba5;margin:0 6px}.pn4-main .side{align-self:center;line-height:20px;font-size:15px;letter-spacing:-.06em;padding:0!important;margin:0!important;border:0!important;border-radius:0!important;background:none!important;box-shadow:none!important}'
    + '.pn4-main .side:not(:empty)+b{margin:0 6px;color:#ffca67}.pn4-main.form b:first-of-type{color:#65edbc}.pn4-main.form .unit{color:#dfdbe2;margin-right:9px;font-size:15px}'
    + '.pn4-main .player{letter-spacing:-.035em}.pn4-main :empty{display:none}.pn4-main em{align-self:center;font:700 11.5px/19px Arial,sans-serif;'
    + 'background:#12382f;color:#65f3c2;padding:0 6px;border-radius:4px;margin:2px 0 0 6px;height:20px;letter-spacing:-.01em}'
    + '.pn4-main em.gold{background:#4d3517;color:#ffce68}.pn4-main em.cool{background:#233b64;color:#b0d2ff}'
    + '.pn4-pic{width:186px;flex:none;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.22);'
    + 'border-left:1px solid rgba(255,255,255,.10);overflow:hidden;font-size:11px;color:#d4cdd3;line-height:1.12;font-weight:600}'
    + '.pn4-pic svg{display:block;flex:none}.pn4-pic>div{max-width:172px}.pn4-pic .nx-lad div{height:16px;font-size:11px}'
    + '.pn4-pic .nx-lad u{flex:1;max-width:none}.pn4-pic .nx-lad i{margin-left:auto}.pn4-pic .nx-kv b{font-size:16px}'
    + '.pn4-list{display:grid;gap:3px;width:100%;font-size:11px}.pn4-list>span{display:flex;justify-content:space-between;gap:4px;min-width:0}'
    + '.pn4-list b{max-width:100%;overflow:hidden;text-overflow:ellipsis}.pn4-list .on{color:var(--pn-ac)}'
    + '.pn4-time{position:absolute;left:0;bottom:0;width:100%;height:1px;opacity:.55;background:var(--primary);transform-origin:left;pointer-events:none}'
    + '.pn4-time[hidden]{display:none}@keyframes pn4Fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}'
    + '.pn4:hover .nx-ctl{opacity:1;pointer-events:auto}'
    + '.pn4-nav{position:absolute;bottom:4px;left:4px;display:none;gap:2px;z-index:4}.pn4:hover .pn4-nav:not(:empty){display:flex}.pn4:hover:has(.pn4-nav:not(:empty)) .pn4-tag i{visibility:hidden}'
    + '.pn4-nav button{cursor:pointer;background:#0a0e16df;color:#fff;border:none;border-radius:4px;padding:0;font:700 14px/18px sans-serif;width:18px;height:18px}.pn4-nav button:hover{color:var(--pn-ac)}'
    + '.pn4-nav .pn4-dots{position:absolute;left:88px;bottom:0;background:#0a0e16df;display:flex;border-radius:4px}.pn4-nav [data-gp]{width:14px;background:none}.pn4-nav [data-gp]:after{content:"";display:inline-block;border-radius:3px;width:5px;height:5px;background:#9aafd5;vertical-align:middle}.pn4-nav [aria-current=true]:after,.pn4-nav [data-gp]:hover:after{background:#2ee6c5;width:9px}'
    + '@media(prefers-reduced-motion:reduce){.pn4-time{display:none}}'
    + '@media(prefers-reduced-motion:no-preference){.pn4-time{animation:pn4Fill linear both}.pn4.gold{animation:pn4Open .4s ease-out}'
    + '@keyframes pn4Open{from{clip-path:inset(0 374px 0 0)}to{clip-path:inset(0)}}'
    + '.pn4-pic{animation:pn4Draw .46s ease-out}@keyframes pn4Draw{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}'
    + '.pn4:not(.gold) .pn4-mid{animation:pn4Next .3s ease-out}@keyframes pn4Next{from{transform:translateX(8px);opacity:0}}}'
    + '.pn4-pic .nx-person b{font-size:11px!important}';

  // Sets A–F. Reuse pnt-css for the normal story, simple, preview and substitution cards.
  // A worn broadcast/part owns its own slot, including when ysMark switches the current card.
  (function () {
    var card = ' body:not(.ysw-ovset,[class*="ysk-ovset-"]) :is(.pn4,.nx:has(>.nx-tg),.gt.sf-card)'
      + ':not([data-ys-top] :not(.ys-other),[class*="ovtop-"] :not(.ys-other),[data-ys-other] .ys-other)';
    var base = 'html[data-yg-set]' + card;
    function look(id) { return 'html[data-yg-set="' + id + '"]' + card; }
    CSS += `
      ${base} {
        --pn-bg:var(--yg-paper); --pn-tx:var(--yg-ink); --pn-mu:var(--yg-sub); --pn-mu2:var(--yg-sub);
        --pn-ac:var(--yg-key); --pn-ln:var(--yg-rule); --pn-dot:var(--yg-track); --pn-trk:var(--yg-track);
        --pn-up:var(--yg-good); --pn-dn:var(--yg-bad); --pn-bad:var(--yg-bad); --pn-cut:var(--yg-bad);
        --pn-sbg:var(--yg-inset); --pn-lead:var(--yg-key); --pn-on-lead:var(--yg-inv);
        --pn-rival:var(--yg-assist); --pn-save:var(--yg-good); --pn-chart:var(--yg-key); --pn-chart-ink:var(--yg-ink);
        --pn-chart-sub:var(--yg-sub); --pn-chart-bg:var(--yg-inset); --pn-chart-track:var(--yg-track);
        --pn-chart-bad:var(--yg-bad); --pn-chart-rule:var(--yg-rule);
        background:var(--pn-bg)!important; color:var(--pn-tx)!important;
        border-radius:var(--yg-r)!important; border-color:var(--yg-rim)!important;
        box-shadow:none!important; outline:var(--yg-border) solid var(--yg-rim); outline-offset:calc(-1 * var(--yg-border));
      }
      ${base} .pn4-fill {background:none;border-left:0}
      ${base} :is(.pn4-tag,.nx-tg,.gt-tab) {
        background:var(--pn-lead)!important;color:var(--pn-on-lead)!important;border:0;box-shadow:none;
        align-items:center;justify-content:center;text-align:center;clip-path:none;padding:0;gap:3px
      }
      ${base} .pn4-tag {width:103px}
      ${base} .pn4-mid {gap:0;padding-top:3px}
      ${base} .pn4-ctx.pn-brief {font-size:14px;line-height:19px}
      ${base} :is(.pn4-tag,.nx-tg,.gt-tab) :is(s,b,small) {color:inherit!important;text-shadow:none}
      ${base} .pn4-tag small {font-size:16px;line-height:20px;height:20px}
      ${base} .pn4-tag i {font-style:normal;font-family:var(--yg-num),sans-serif!important}
      ${base} .pn4-tag b {max-width:94px;line-height:22px}
      ${base} .pn4-tag b:not(.long) {font-size:16px}
      ${base} :is(.pn4-ctx,.pn4-main .vs,.pn4-main.form .unit) {color:var(--pn-mu)}
      ${base} .pn4-main {height:37px;line-height:32px;margin-top:0}
      ${base} .pn4-main b {color:var(--pn-tx);line-height:32px;height:37px}
      ${base} .pn4-main :is(b:not(.player),u) {overflow-x:clip;overflow-y:visible}
      ${base} .pn4-main.form b {width:auto;display:block}
      ${base} .pn4-main .unit {line-height:24px}
      ${base} .pn4-main u {color:var(--pn-rival);line-height:29px}
      ${base} .pn4-main .side:not(:empty)+b {color:var(--pn-ac)}
      ${base} .pn4-main.form b:first-of-type {color:var(--pn-up)}
      ${base} .pn4-main em {background:var(--yg-inset);color:var(--pn-ac)}
      ${base} .pn4-main em.cool {color:var(--pn-rival)}
      ${base} .pn4-pic {background:none;color:var(--pn-mu);border-left:1px solid var(--pn-ln)}
      ${base} .pn4-time {background:var(--pn-ac)}
      ${base} .nx-v em {line-height:1.3}
      ${base} .nx-mk.plus {color:var(--pn-bad)}
      ${look("a")} {--pn-lead:#921e39;--pn-on-lead:white}
      ${look("a")} :is(.pn4-tag,.nx-tg,.gt-tab) {box-shadow:inset 8px 0 var(--pn-ac)}
      ${look("a")}::after, ${look("c")}::after {content:"";position:absolute;inset:0 0 auto;height:3px;background:var(--pn-ac);pointer-events:none}
      ${look("b")} {--pn-lead:var(--yg-head);--pn-on-lead:var(--yg-lead);--pn-save:#8d4700}
      ${look("b")} :is(.pn4-tag,.nx-tg,.gt-tab) {box-shadow:inset -4px 0 #65e8c8}
      ${look("d")}, ${look("d")} :is(.pn4-tag,.nx-tg,.gt-tab) {border-radius:34px!important}
      ${look("d")} .pn4-pic {padding-right:12px}
      ${look("d")} .pn4-pic svg[role="img"] {width:164px}
      ${look("e")} {--pn-lead:var(--yg-hot);--pn-rival:#244b77}
      ${look("e")} :is(.pn4-pic,.nx-vz) {border-left:3px double var(--pn-tx)}
      ${look("e")} .pn4-main b.player {font-family:Georgia,"Noto Serif KR",serif!important;font-style:italic;padding-right:3px}
      ${look("g")} {--pn-lead:var(--yg-head);--pn-on-lead:var(--yg-ink);--pn-rival:var(--yg-away)}
      ${look("g")} :is(.pn4-tag,.nx-tg,.gt-tab) {box-shadow:inset -1px 0 var(--yg-rule)}
      ${look("g")} .pn4-tag small {color:var(--yg-key)!important;gap:5px}
      ${look("g")} .pn4-tag small svg {display:none}
      ${look("g")} .pn4-main :is(b,u) {overflow-x:clip;overflow-y:visible}
      ${look("g")} .pn4-tag small::before {content:"";width:28px;height:10px;background:var(--yg-lamps)}
      ${look("g")} .pn4-pic {background:var(--yg-inset)}
      /* Pushes use the current info slot. Keep its episode ID, TTL and pin control. */
      ${look("g")}:is([data-gk=subrec],[data-gk=othergoal],[data-kind=other],[data-kind=rank],.sf-card) {
        --pn-lead:var(--yg-inset);--pn-on-lead:var(--yg-key)
      }
      ${look("g")}:is([data-gk=subrec],[data-gk=othergoal],[data-kind=other],[data-kind=rank],.sf-card) :is(.pn4-tag,.gt-tab) {
        box-shadow:inset 4px 0 var(--yg-key),inset -1px 0 var(--yg-rule)
      }
      ${look("g")}.sf-card .gt-tab s {display:none!important}
      ${look("g")}.sf-card .gt-tab::before {content:"";width:28px;height:10px;background:var(--yg-lamps)}
      ${look("g")}.sf-card .sf-end .sf-num {color:var(--yg-key)!important}
      ${look("g")}.sf-card .sf-low .sf-end .sf-num {color:var(--yg-bad)!important}
      ${look("g")} .pn4-main .side:not(:empty)+b {color:var(--yg-key)}
      ${look("f")} {--pn-lead:#0e1110;--pn-on-lead:var(--pn-ac);outline:1px solid #5b635d;outline-offset:-3px}
      ${look("f")} :is(.pn4-tag,.nx-tg,.gt-tab) {border-right:2px dotted #bd9048}
      ${look("f")}::after {content:"";position:absolute;top:6px;left:6px;width:4px;height:4px;border-radius:50%;background:#797f73;box-shadow:544px 0 #797f73;pointer-events:none}
    `;
  }());

  // One fixed 560×64 host. Keep the original sizes on short values and use the spare line for detail.
  CSS += '.pn4 .pn4-ctx:not(.pn-brief),.pn4 .pn4-main em,.pn4 .pn4-list,.nx .nx-t,.gt.sf-card .sf-row :is(.sf-time,.sf-lb){font-size:12px}'
    + '.pn4[data-kind=stat] .pn4-main:before{content:"기대 득점";font-size:12px;line-height:16px;margin-right:5px;flex:none;align-self:center}'
    + '.pn4:is([data-kind=stat],[data-kind=goal],[data-kind=against]) .pn4-ctx{word-break:keep-all;white-space:normal;overflow-wrap:anywhere;text-wrap:balance}'
    + '.pn4 .pn-long .pn4-ctx{line-height:14px!important;font-size:12px!important;white-space:normal;overflow-wrap:anywhere;flex:none}'
    + '.pn4 .pn-long .pn4-main,.pn4 .pn-long .pn4-main b{height:28px!important;line-height:28px!important}'
    + '.pn4 .pn-long .pn4-main b{font-size:17px!important}'
    + '.pn4 .pn-stack.pn-long .pn4-main{height:31px!important}.pn4 .pn-stack.pn-long .pn4-main b,.pn4 .pn-stack.pn-long .pn4-main .unit{height:15px!important;line-height:15px!important;font-size:13px!important}'
    + '.pn4 .pn-stack .pn4-main{height:37px!important;line-height:19px!important;align-items:center;align-content:center;flex-wrap:wrap;gap:1px}'
    + '.pn4 .pn-stack .pn4-main b,.pn4 .pn-stack .pn4-main .unit{height:19px!important;line-height:19px!important}'
    + '.pn4 .pn-stack .pn4-main em{flex:0 0 100%;padding:0;margin:0;height:16px;line-height:16px;background:none!important}'
    + '.pn4[data-kind="other"] .pn4-list>span{align-items:center}.pn4[data-kind="other"] .pn4-list b:first-child{white-space:normal;line-height:14px;overflow-wrap:anywhere}'
    + '.pn4 .pn4-list b:last-child{flex:none}.pn4 .pn4-list b:first-child{letter-spacing:-.035em}'
    + '.nx .nx-v.nx-wrap{display:block;white-space:normal;overflow-wrap:anywhere;font-size:12px;line-height:16px}.nx .nx-v.nx-wrap em{font-size:13px;line-height:16px!important}'
    + '.nx .nx-vz:has(.nx-lad,.nx-kv,.nx-fw){width:158px}.nx .nx-lad u{max-width:none}'
    + ':is(.pn4,.nx) :is(.nx-blb,.nx-cap,.nx-lad div,.nx-chip,.nx-rtx span,.nx-kv span,.nx-kv i,.nx-person b){font-size:12px!important}'
    + ':is(.pn4,.nx) .nx-kv b{white-space:normal;overflow-wrap:anywhere;line-height:1.1}'
    + ':is(.pn4,.nx) .nx-kv b.pn-wide{font-size:12px}';

  function pn4Rows(rows) {
    return '<div class="pn4-list">' + rows.slice(0, 3).map(function (r) {
      return '<span' + (r.on ? ' class="on"' : '') + '><b>' + esc(r.k) + '</b><b>' + esc(r.v) + '</b></span>';
    }).join('') + '</div>';
  }
  function pn4Note(k) {
    var t = tagPair(k), mid = buildMid(k, false), v = mid.v, hi = /^(.*?)<em\b[^>]*>(.*?)<\/em>(.*)$/i.exec(v);
    var pre = hi && plain(hi[1]).trim(), body = plain(hi ? hi[2] : v).trim(), rest = hi && plain(hi[3]).replace(/^[ ·]+/, '');
    var ctx = mid.t, aux = plain(k.l2).trim();
    if (pre && ctx.indexOf(pre) < 0) ctx = pre.indexOf(ctx) === 0 ? pre : ctx + ' · ' + pre;
    if (!rest && aux && aux !== ctx && aux.indexOf(body) < 0) rest = aux;
    else if (rest && aux && /^(subrec|yellow|rednext)$/.test(k._id)) {
      // Previously a long surname displaced the record and only the fallback was visible.
      rest = k._id === 'rednext' ? '다음 경기 징계 여부 확인' : rest + ' · ' + aux;
    }
    return {lab:t[0],ko:t[1],ctx:ctx,big:body,em:rest};
  }
  // Category art from the supplied R6 reference. Match values never enter SVG attributes as markup.
  var R6_TAG = {
    goal:["득점", "<circle cx=\"10\" cy=\"10\" r=\"8.4\"/><path d=\"M10 6.5l3.5 2.6-1.3 4.1H7.8L6.5 9.1z\" fill=\"currentColor\"/><path d=\"M10 2v5m7.8.5L13 9m2 7.5-3-3.8m-7 3.8 3-3.8M2.2 7.5 7 9\"/>"],
    win:["승리 확률", "<path d=\"M2 15 8 9l3 3 7-8m-6 0h6v6\"/>"],
    stat:["경기 기록", "<path d=\"M3 16V9h3v7zM9 16V3h3v13zM15 16V6h3v10z\"/>"],
    shot:["슈팅 지도", "<circle cx=\"10\" cy=\"10\" r=\"7\"/><circle cx=\"10\" cy=\"10\" r=\"2.8\"/><path d=\"M10 1v5m9 4h-5m-4 9v-5M1 10h5\"/>"],
    flow:["경기 흐름", "<path d=\"M1 10h4l3-7 4 14 3-7h4\"/>"],
    player:["오늘의 선수", "<path d=\"M10 1.5 12.5 7l6 .6-4.5 4 1.2 6L10 14.7l-5.2 2.9L6 11.6l-4.5-4 6-.6Z\"/>"],
    mile:["이정표", "<path d=\"M5 2h10v5q0 6-5 6T5 7zM5 4H2q0 6 4 6m9-6h3q0 6-4 6m-4 3v4m-4 1h8\"/>"],
    against:["실점", "<path d=\"M10 2 3 4v5q0 6 7 9 7-3 7-9V4zM10 6v4m0 3v.2\"/>"],
    other:["다른 구장", "<rect x=\"2\" y=\"3\" width=\"16\" height=\"12\" rx=\"1.5\"/><path d=\"M6 18h8M5 10h2l2-4 2 6 2-4h2\"/>"],
    rank:["실시간 순위", "<path d=\"M2 17V9h5v8m0-8V3h6v14m0-6h5v6M1 17h18\"/>"],
    form:["경기 예고", "<path d=\"M4 18V2m0 1q3-2 6 0t7 0v8q-4 2-7 0t-6 0\"/>"],
    race:["누적 xG", "<path d=\"M2 2v15h16M5 13h4V9h4V5h5\"/>"]
  };
  function pn6Hex(raw, fallback) {
    var rgb = parseHex(raw);
    if (!rgb && /^rgb\(\s*\d+,\s*\d+,\s*\d+\s*\)$/i.test(raw)) rgb = raw.match(/\d+/g).map(Number);
    return rgb ? toHex(...rgb) : fallback;
  }
  function pn6Skin(q) {
    var gold = q.type === 'goal' || q.type === 'mile', away = q.type === 'against';
    var main = away ? q.opp : gold ? q.trim : q.primary, trim = away ? '#aacaff' : gold ? q.primary : q.trim;
    var tint = parseHex(main), a = gold || away ? .10 : .11;
    var plate = parseHex(away ? q.opp : q.primary), b = gold ? .82 : away ? .60 : .61;
    if (away) plate = plate.map((v,i) => Math.round(v * [.76,.70,.635][i]));
    function blend(bg, fg, t) { return fg.map((v,i) => Math.round(v*t+bg[i]*(1-t))); }
    var tag = blend(blend([19,20,24],tint,a),plate,b), lum = relLum(...tag);
    var ink = lum > .17913 ? '#000' : '#fff', label = gold ? '#ffda83' : away ? '#d6e7ff' : '#ffe0a1';
    if (ink === '#000' || (relLum(...parseHex(label))+.05)/(lum+.05) < 4.5) label = ink;
    var edge = gold ? '#aa752f' : away ? '#3e5881' : toHex(...blend([51,76,103],tint,.65));
    if (!gold && !away && main === '#8a1f30') edge = '#6b3642';
    return '--primary:'+main+';--trim:'+trim+';--tint:rgba('+tint+','+a+');--plate:rgba('+plate+','+b+');--edge:'+edge+';--ink:'+ink+';--label:'+label;
  }
  function pn6Icon(type) {
    return '<svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">'+(R6_TAG[type] || R6_TAG.stat)[1]+'</svg>';
  }
  // A page type alone is insufficient: an empty stats page/other-games list has no plot.
  // Only the selected view may ask for art. The queue and its feed stay synchronous.
  function chartNeeded(q, o) {
    if (Y.pn6Art || o.sample) return false;
    if (o.winArt) return true;
    if (!q) return false;
    switch (q.type) {
      case 'stat': return !!(q.stats && q.stats.length);
      case 'other': case 'rank': return !!(q.rows && q.rows.length);
      case 'race': return q.min > (q.from || 0) && !!(q.home && q.home.length && q.away && q.away.length);
      case 'flow': return Array.isArray(q.values) && q.values.some(Number.isFinite);
      case 'goal': return !!(q.goals && q.goals.length || q.season || o.win != null);
      case 'against': return !!(q.score || q.them);
      default: return false;
    }
  }
  function pn4Model(k, min, o) {
    var q = k.r6, a = q || k.op4 || pn4Note(k);
    var type = q && Object.prototype.hasOwnProperty.call(R6_TAG,q.type) ? q.type : 'note';
    var big = String(a.big == null ? '' : a.big), em = String(a.chip || a.em || ''), sub = String(a.sub || '');
    var ko = type === 'note' ? a.ko || '경기 정보' : R6_TAG[type][0], lab = a.lab || type.toUpperCase();
    var c = pn6Hex(a.primary || o.club || o.col || k._col, '#8a1f30');
    var palette = {type:type,primary:c,trim:pn6Hex(a.trim || o.trim,'#f2b134'),opp:pn6Hex(a.opp || o.opp || k._opp,'#3b76f6')};
    if (type === 'note') palette.primary = pn6Hex(o.col || k._col,c);
    var unit = a.unit || '', wdl = type === 'form' && a.wdl, left = a.left || '', right = a.right || '';
    if (wdl) { big = String(wdl[0]); unit = '승'; }
    if (!q && !unit) {
      var n = /^([+-]?\d+(?:\.\d+)?)(%|명|회|점|골|경기|위)$/.exec(big);
      if (n) { big = n[1]; unit = n[2]; }
    }
    var name = type === 'goal' || type === 'against';
    var size = name ? 23 : type === 'other' ? 26 : q || /^[+-]?\d+(\.\d+)?$/.test(big) ? 30 : 22;
    if ((name && (big.length>8 || strPx(big,23)>120)) || !q) {
      var free = 246 - (em ? Math.min(95,strPx(em,12)+22) : 0) - strPx(unit,16) - strPx(sub,18);
      size = Math.max(13,Math.min(size,Math.floor(Math.max(60,free) / Math.max(1,strPx(big,1)))));
    }
    var sideFs = 0;
    if (type === 'other' && (left || right)) { // Preserve distinct clubs in a derby. Never use a bare 'West'.
      var room = 244 - strPx(big, size) - 16;
      var fit = function () { return Math.min(15, Math.floor(room / Math.max(1, strPx(left, 1) + strPx(right, 1)))); };
      sideFs = fit();
      if (sideFs < 13) { var a1 = shortClub(left,right), b1 = shortClub(right,left); if (a1 !== b1) { left = a1; right = b1; sideFs = fit(); } }
      sideFs = Math.max(12, sideFs); if (sideFs >= 15) sideFs = 0;
    }
    // Reserve a second baseline for a long chip. Avoid layout reads in the live update path.
    var stack = !!em && !wdl && !left && !right && !sub &&
      strPx(big,size) + strPx(unit,17) + strPx(em,12) + 24 > 230;
    if (name && strPx(big,size)+strPx(em,12)+33 > 215) stack = !!em;
    if (name && !stack) size = Math.min(size,Math.max(12,Math.floor(216/Math.max(1,strPx(big,1)))));
    if (stack) size = Math.max(12, Math.min(18, Math.floor((225-strPx(unit,16))/Math.max(1,strPx(big,1)))));
    var minute = q && q.min != null ? q.min : min;
    minute = minute == null ? '' : /^\d+(?:\+\d+)?$/.test(minute) ? minute + '′' : String(minute).replace(/'/g,'′');
    var pic = k.pic, html = '', needsArt = chartNeeded(q, o);
    if (needsArt) picture({needsArt:true,key:o.key,pin:o.pin});
    if (q && Y.pn6Art) html = Y.pn6Art(Object.assign({min:parseInt(min,10)},q,palette));
    if (!html && q && q.type==='stat' && !q.stats?.length) html = pn4Rows([{k:'기대 득점',v:big+' – '+sub}]);
    if (!html && q && q.stats && q.stats.length) html = pn4Rows(q.stats.map(x=>({k:x[0],v:x[1]+' – '+x[2]+x[3]})));
    if (!html && q && q.rows && q.rows.length) html = pn4Rows(q.rows.map(x=>x.name?{k:x.name,v:x.pts+'점'}:{k:shortClub(x.h,x.a)+' · '+shortClub(x.a,x.h),v:x.hs+'–'+x.as}));
    if (!html && q && q.type==='race' && q.home && q.home.length && q.away && q.away.length) html = pn4Rows([{k:'xG',v:q.home[q.home.length-1][1]+' – '+q.away[q.away.length-1][1]}]);
    if (!html && q && q.type==='flow') html = pn4Rows([{k:q.us,v:big+'%'},{k:q.them,v:(100-big)+'%'}]);
    if (!html) html = o.html || (pic && picHtml(pic,{bar:'#2ee6c5',opp:'#6d7cff'},big)) || '';
    if (!html) html = pn4Rows([{k:plain(k.l2 || k.t || a.ctx || ko),v:''}]);
    return {key:o.key,needsArt:needsArt,compact:!!(window.screen && screen.height<=800),id:k._id || k.id || type,type:type,lab:lab,ko:ko,ctx:String(a.ctx || ''),big:big,em:em,sub:sub,unit:unit,
      left:left,right:right,sideFs:sideFs,wdl:wdl,tone:['gold','cool'].includes(a.tone) ? a.tone : '',name:name,
      html:html,size:size,stack:stack,c:c,skin:pn6Skin(palette),gold:type==='goal' || type==='mile',
      n:o.n || 0,i:o.i || 0,pin:o.pin,canPin:o.canPin,minute:o.pin ? (minute ? minute+' ⚑' : '고정') : minute,ms:o.ms,start:o.start};
  }
  function pn4Nav(v) {
    var dots = '';
    if (v.n > 1) {
      dots = '<button data-gnav="-1" aria-label="이전">‹</button><button data-gnav="1" aria-label="다음">›</button><span class="pn4-dots">';
      for (var i = 0; i < v.n; i++) dots += '<button data-gp="' + i + '" aria-label="' + (i+1) + '번 카드" aria-current="' + (v.i === i) + '"></button>';
      dots += '</span>';
    }
    return dots;
  }
  function xiWords(n) { return String(n || '').trim().toLowerCase().replace(/[.…]+$/, '').split(/\s+/); }
  function xiKey(n) { var w = xiWords(n); return (w.length > 1 ? w[0].charAt(0) + ' ' : '') + w[w.length - 1]; }
  function xiMark(n) { var w = xiWords(n), sur = w[w.length - 1]; S.xiL[xiKey(n)] = 1; S.xiL['any:' + sur] = 1; if (w.length === 1) S.xiL['one:' + sur] = 1; }
  // sub-real-v2 + Fable c26 S-2: a starter is the same initial+surname, or a surname where either side shows the surname alone
  function isXi(n) { var L = S.xiL || {}, w = xiWords(n), sur = w[w.length - 1]; return !!(L[xiKey(n)] || L['one:' + sur] || (w.length === 1 && L['any:' + sur])); }
  function pn6Main(v) {
    var sf = v.sideFs ? ' style="font-size:'+v.sideFs+'px"' : '';
    return '<span class="side"'+sf+'>'+esc(v.left)+'</span><b class="'+(v.name?'player':'')+'" style="font-size:'+v.size+'px">'+esc(v.big)+'</b>'
      + '<span class="side"'+sf+'>'+esc(v.right)+'</span><span class="unit">'+esc(v.unit)+'</span>'
      + (v.wdl ? '<b style="font-size:30px">'+esc(v.wdl[1])+'</b><span class="unit">무</span><b style="font-size:30px">'+esc(v.wdl[2])+'</b><span class="unit">패</span>' : '')
      + '<span class="vs">'+(v.sub?'–':'')+'</span><u>'+esc(v.sub)+'</u><em class="'+v.tone+'">'+esc(v.em)+'</em>';
  }
  // Enlarge only short context lines. Longer names keep their original metrics.
  function pnBrief(v) { return strPx(v.ctx,14) <= 213; }
  function pnMidClass(v) {
    return 'pn4-mid' + (v.stack ? ' pn-stack' : '') + (strPx(v.ctx,12)>207 ? ' pn-long' : '');
  }
  function pn4Markup(v, now) {
    var pin = v.canPin ? ' data-gpin="1" title="이 카드 고정 / 해제"' : '', dots = pn4Nav(v);
    return '<div class="pn4'+(v.gold?' gold':'')+'" data-kind="'+v.type+'" data-gk="'+esc(v.id)+'" data-glb="'+esc(v.ko)+'" style="'+v.skin+'">'
      + '<div class="pn4-fill"><div class="pn4-tag"'+pin+'><small>'+pn6Icon(v.type)+'<i>'+esc(v.minute)+'</i></small>'
      + '<b class="'+(v.ko.length>6?'long':'')+'">'+esc(v.ko)+'</b></div>'
      + '<div class="'+pnMidClass(v)+'"'+pin+'><div class="pn4-ctx' + (pnBrief(v) ? ' pn-brief' : '') + '">'+esc(v.ctx)+'</div><div class="pn4-main'+(v.wdl?' form':'')+'">'+pn6Main(v)+'</div></div>'
      + '<div class="pn4-pic">'+v.html+'</div></div><div class="pn4-nav">'+dots+'</div>'
      + '<span class="pn4-time"'+(v.ms && !v.pin?' style="animation-duration:'+v.ms+'ms;animation-delay:-'+Math.max(0,now-v.start)+'ms"':' hidden')+'></span></div>';
  }
  function pn4Patch(el, a, b) {
    if (!el || !a || a === b) return;
    function text(sel, key) { if (a[key] !== b[key]) el.querySelector(sel).textContent = b[key]; }
    if (a.type !== b.type) {
      el.dataset.kind = b.type;
      el.classList.toggle('gold',b.gold);
      el.querySelector('.pn4-tag small svg').outerHTML = pn6Icon(b.type);
    }
    if (a.ko !== b.ko) {
      el.dataset.glb = b.ko;
      text('.pn4-tag b','ko');
      el.querySelector('.pn4-tag b').classList.toggle('long',b.ko.length > 6);
    }
    text('.pn4-tag i','minute'); text('.pn4-ctx','ctx');
    if (a.ctx !== b.ctx || a.stack !== b.stack) el.querySelector('.pn4-mid').className = pnMidClass(b);
    if (a.ctx !== b.ctx) el.querySelector('.pn4-ctx').classList.toggle('pn-brief',pnBrief(b));
    if (a.type !== b.type || String(a.wdl) !== String(b.wdl) || a.left !== b.left || a.right !== b.right || a.sideFs !== b.sideFs) {
      var main = el.querySelector('.pn4-main');
      main.classList.toggle('form',!!b.wdl); main.innerHTML = pn6Main(b);
    } else {
      text('.pn4-main b','big'); text('.pn4-main u','sub'); text('.pn4-main em','em'); text('.pn4-main .unit','unit');
      if (!!a.sub !== !!b.sub) el.querySelector('.pn4-main .vs').textContent = b.sub ? '–' : '';
      if (a.tone !== b.tone) el.querySelector('.pn4-main em').className = b.tone;
    }
    if (a.skin !== b.skin) el.style.cssText = b.skin;
    if (a.pin !== b.pin || a.ms !== b.ms || a.start !== b.start) {
      var timer = el.querySelector('.pn4-time');
      timer.hidden = !b.ms || !!b.pin;
      if (!timer.hidden) {
        timer.style.animationDuration = b.ms + 'ms';
        timer.style.animationDelay = -Math.max(0, Date.now() - b.start) + 'ms';
        var clock = timer.getAnimations()[0];
        if (clock) clock.currentTime = 0;
      }
    }
    if (a.n !== b.n || a.i !== b.i) el.querySelector('.pn4-nav').innerHTML = pn4Nav(b);
    if (a.size !== b.size) el.querySelector('.pn4-main b').style.fontSize = b.size + 'px';
    if (a.html !== b.html) {
      // The plot is a small, self-contained SVG or a list. Retain nodes if its shape is unchanged.
      var tpl = document.createElement('template'); tpl.innerHTML = b.html;
      var patch = function (dst, src) {
        if (dst.nodeType !== src.nodeType || dst.nodeName !== src.nodeName) { dst.replaceWith(src); return; }
        if (src.nodeType === 3) { if (dst.data !== src.data) dst.data = src.data; return; }
        if (src.nodeType !== 1) return;
        Array.from(dst.attributes).forEach(function (x) { if (!src.hasAttribute(x.name)) dst.removeAttribute(x.name); });
        Array.from(src.attributes).forEach(function (x) { if (dst.getAttribute(x.name) !== x.value) dst.setAttribute(x.name, x.value); });
        children(dst, src);
      };
      function children(dst, src) {
        var nodes = Array.from(src.childNodes);
        while (dst.childNodes.length > nodes.length) dst.removeChild(dst.lastChild);
        nodes.forEach(function (n,i) { if (dst.childNodes[i]) patch(dst.childNodes[i],n); else dst.appendChild(n); });
      }
      children(el.querySelector('.pn4-pic'),tpl.content);
    }
  }
  // top-cut-v1: '브라이턴 앤 호브 앨비언 / 울버햄프턴 원더러스' did not fit the 246-px line → type word off, then the first word when still long
  function shortClub(n, o) { var cl = function (x) { return H && H.cleanName ? H.cleanName(x || '') : String(x || ''); }, cut = function (x) { x = cl(x); return x.replace(/\s*(FC|AFC|시티|유나이티드|United|City|Town|원더러스|앨비언|Albion|Wanderers|홋스퍼|Hotspur|팰리스|포리스트)$/i, '').trim() || x; };
    n = cl(n); var t = cut(n), w = t.split(' ')[0];   // Fable c54 FIX-2: no bare prefix ('AFC', 'Real', 'West'), and a derby never reads the same on both sides
    if (t.length > 7 && t.indexOf(' ') > 0 && w.length >= 4 && !/^(AFC|FC|Real|West|East|North|South|Sporting|Athletic|Atlético|Club|Inter|Deportivo|레알|웨스트|이스트|노스|사우스|스포르팅|아틀레티코)$/i.test(w)) t = w;
    if (o != null) { var p = cut(o), pw = p.split(' ')[0]; if (t === p || t === pw || cut(n) === p) t = cut(n) === p ? n : cut(n); }
    return t; }
  // Both charts already use club first. Only the score feed is home first.
  function pnPair(us,them,score) {
    var sep = score ? '  '+score+'  ' : ' / ', pair = us+sep+them;
    if (strPx(pair,12)>385) pair = shortClub(us,them)+sep+shortClub(them,us);
    return strPx(pair,12)>385 ? '우리 팀'+sep+'상대 팀' : pair;
  }
  function pn6Page(p, c, d, o) {
    var m = d && d.liveMatch && d.liveMatch.match || {}, tm = c.tm || {};
    var us = tm.us || d && d.club || (o.mineHome ? m.home : m.away) || '우리 팀', them = tm.th || o.them || '상대', r = p.race;
    if (p.t === 'stat' && p.mid) {
      var mid = p.mid, rows = [];
      if (![mid.a,mid.b].every(n => Number.isFinite(n) && n>=0)) return null;
      for (var [key,label] of [['점유','점유율'],['슈팅','슈팅'],['유효','유효 슛']]) {
        var cell = (mid.cells || []).find(x => x && x.k === key);
        if (cell && [cell.a,cell.b].every(n => Number.isFinite(n) && n>=0))
          rows.push([label,cell.a,cell.b,cell.u || '']);
      }
      return {type:'stat',ctx:pnPair(us,them),big:mid.a.toFixed(2),sub:mid.b.toFixed(2),stats:rows};
    }
    if (p.t === 'flow' && p.bar && p.sp > 0 && Array.isArray(p.mo)) {
      var seg = p.bar.seg || [], a = seg[0], b = seg[2];
      if (![a,b].every(n => Number.isFinite(n) && n>=0) || !(a+b>0) || !p.mo.some(Number.isFinite)) return null;
      return {type:'flow',ctx:'최근 '+p.sp+'분 · '+(p.talk3 || '공격 주도권'),big:Math.round(100*a/(a+b)),unit:'%',
        chip:p.cls===' bad'?'상대 우세':p.cls===' even'?'팽팽':'우리 팀 우세',
        values:p.mo,buckets:Math.max(1,Math.ceil(p.sp/5)),us:us,them:them,from:Math.max(0,o.min-p.sp)};
    }
    if (p.t === 'other' && p.rows && p.rows.length) {
      var games = p.rows.filter(g => g && g.h && g.a && [g.hs,g.as].every(x => Number.isInteger(x) && x>=0));
      var g = games[0];
      if (!g) return null;
      function time(t) { var v=String(t || ''), mm=/^(\d+(\+\d+)?)/.exec(v); return mm ? mm[1]+'′' : v; }
      return {type:'other',ctx:[m.comp || '다른 경기장',time(g.tm)].filter(Boolean).join(' · '),big:g.hs+'–'+g.as,left:g.h,right:g.a,
        rows:games.slice(1,3).map(x => ({min:time(x.tm).replace('′',''),h:x.h,a:x.a,hs:x.hs,as:x.as}))};
    }
    if (p.t === 'rank' && p.rows) {
      var me = p.rows.find(x => x.me);
      if (!me || !me.pos) return null;
      var cut = o.cut, delta = p.delta;
      var ctx = cut && Number.isFinite(cut.pts) ? '종료 시 '+cut.label+'과 승점 '+Math.abs(me.pts-cut.pts)+'점 차' : '이대로 종료 시 · '+me.pts+'점';
      return {type:'rank',ctx:shortClub(me.team || us,them)+' · '+ctx,big:me.pos,unit:'위',delta:delta,
        chip:delta==null?'':delta===0?'유지':(delta>0?'▲ ':'▼ ')+Math.abs(delta)+'계단',
        rows:p.rows.map(x => ({pos:x.pos,name:x.team,pts:x.pts,me:x.me,delta:x.me?delta:x.delta}))};
    }
    if (r && r.pts && r.pts.length) {
      // A step means a change in the observed total. Never split a jump into made-up shots.
      var points = r.pts.filter(x => x && x.every(Number.isFinite) && x[0]<=r.min);
      if (!points.length) return null;
      function line(i) { return points.filter((x,j) => j===0 || x[i]!==points[j-1][i]).map(x => [x[0],x[i]]); }
      function marks(minutes,ours) { return (minutes||[]).filter(v => v>=0 && v<=r.min).map(min=>({min,ours})); }
      var last = points[points.length-1], diff = Math.round(last[1]*100) - Math.round(last[2]*100);
      return {type:'race',ctx:us+' · 기대득점 차이',big:(diff>0?'+':'')+(diff/100).toFixed(2),chip:diff>0?'우세':diff<0?'열세':'동률',
        from:points[0][0],min:r.min,us:us,them:them,home:line(1),away:line(2),goals:marks(r.gu,true).concat(marks(r.gt,false)).sort((a,b)=>a.min-b.min)};
    }
    return null;
  }
  function pn4Live(p, c, d, o) {
    if (!p.nk && p.t === 'win' && !Y.pn4Page && d && d.liveMatch && d.liveMatch.match) o = Object.assign({}, o, {winArt:true});
    var k = p.nk || (p.t==='win' && Y.pn4Page && Y.pn4Page(p,c,d)) || {};
    var q = k.r6 || (!p.nk && pn6Page(p,c,d,o)) || (Y.pn6Data && Y.pn6Data(k,p,c,d,o));
    if (q) {
      var display = o.min, extra = /(\d+)\s*\+\s*(\d+)/.exec(o.match && o.match.time);
      // Preserve explicit stoppage notation only for a matching live minute.
      // A delayed page and an incident each keep their own clock.
      if (extra && +extra[1] + +extra[2] === +display) display = extra[1]+'+'+extra[2];
      return pn4Model({id:k.id || p.t,op4:k.op4,r6:q,pic:k.pic},display,o);
    }
    if (p.nk && p.nk.pic && p.nk.pic.observed)
      return pn4Model({id:p.nk.id,op4:{ko:'경기 정보',ctx:'기록 갱신 중',big:'–'}},o.min,o);
    if (p.nk) return pn4Model(p.nk,o.min,o);
    if (k.op4) return pn4Model(Object.assign({id:p.t},k),o.min,o);
    var rows = p.rows || [], x = (p.chips || []).find(t => t.on) || (p.chips || [])[0];
    var a = {}, pic;
    if (p.t === 'rank' && x) {
      a = {ko:'실시간 순위',ctx:plain(x.k),big:plain(x.v)};
      o.html = pn4Rows(p.chips.map(r => ({k:plain(r.k),v:plain(r.v),on:r.on})));
    } else if (p.t === 'stake' && x) {
      a = {ko:'오늘의 기록',ctx:'지금 끝나면 · '+plain(x.k).split(' · ')[0],big:plain(x.v)};
      o.html = pn4Rows((p.tri || p.chips).map(r => ({k:plain(r.k),v:plain(r.v),on:r.on})));
    } else if (p.t === 'card' && rows.length) {
      a = {ko:'경고',ctx:p.talk3 || '한 장 더 받으면 퇴장',big:rows.length+'명',em:'경고 누적 주의'};
      o.html = pn4Rows(rows.map(r => ({k:r.n,v:r.mn==null?r.pos:r.mn+'′'})));
    } else if (p.bar) {
      var b = p.bar, who = plain(b.k).split(' · ');
      a = {ko:p.t==='half'?'후반':'경기 흐름',ctx:who[0],big:who[1]};
      pic = {type:'bar',a:b.seg[0],b:b.seg[2],cap:plain(b.a)+' : '+plain(b.b).replace(/^슈팅\s*/,'')};
    } else return pn4Model({id:p.t,tag:'경기 정보',l1:p.l1,l2:p.l2},o.min,o);
    return pn4Model({id:p.t,op4:a,pic:pic},o.min,o);
  }
  function pn6Goal(sh,o) {
    var m = o.match || {}, home = !!o.mineHome === !!sh.ours, allowed = +(home?sh.hs:sh.as);
    var side = (home?m.hInc:m.aInc) || [], incident, goals = [];
    var who = sh.who && sh.who !== '?' ? sh.who : '', score = sh.hs+'–'+sh.as;
    var minute = parseInt(sh.min,10), clean = v => H && H.cleanName ? H.cleanName(v) : v;
    if (who && !sh.og && Y.mcIncKind && Y.mcIncMin && allowed>0 && Number.isFinite(minute)) {
      // Only released goals for this scorer. The incident stream can be ahead of playback.
      var all = side.filter(i => i && Y.mcIncKind(i.type)==='goal' && Y.mcIncMin(i)!=null && Y.mcIncMin(i)<=minute)
        .sort((x,y)=>Y.mcIncMin(x)-Y.mcIncMin(y));
      if (all.length === allowed) for (var i of all) {
        if (clean(i.p||'')!==clean(who)) continue;
        var mark = {min:Y.mcIncMin(i)};
        if ([i.goalX,i.goalY].every(n=>Number.isFinite(n) && n>=0 && n<=100)) { mark.x=i.goalX;mark.y=i.goalY; }
        goals.push(mark);
        if (mark.min===minute) incident=i;
      }
    }
    if (Number.isFinite(minute) && !incident) goals.push({min:minute});
    var tag = sh.og ? '자책골' : sh.today >= 4 ? '오늘 '+sh.today+'골째' : sh.today === 3 ? '해트트릭' : sh.today === 2 ? '멀티골' : sh.sub ? '교체 '+sh.sub+'분 만에' : '';
    var ast = sh.ast && sh.ast!=='?' ? ln(sh.ast)+' 도움' : '';   // top-cut-v1: surname, the full name cut the line
    var xg = incident && incident.xg;
    var away = o.mineHome === false, h = sh.home || m.home, a = sh.away || m.away;
    var us = (away ? a : h) || '우리 팀', them = (away ? h : a) || o.them || '상대 팀';
    score = sh.hs == null || sh.as == null ? '' : away ? sh.as+'–'+sh.hs : sh.hs+'–'+sh.as;
    var detail = [tag || sh.mean,sh.ours && ast,Number.isFinite(xg) && xg>=0 && xg<=1?'xG '+xg.toFixed(2):''].filter(Boolean);
    while (detail.length>1 && strPx(detail.join(' · '),12)>214) detail.pop();
    var ctx = pnPair(us,them,score);
    return {type:sh.ours?'goal':'against',ctx:ctx,big:who ? sh.ours ? o.name||who : who : sh.mean || score,
      chip:detail.join(' · '),tone:sh.ours?'gold':'cool',
      goals:goals,score:score,season:sh.ours && sh.n>0?sh.n:null,win:o.win,
      min:String(sh.min || '').replace(/['′]$/,''),path:incident && incident.path,attack:incident && incident.attack,them:them};
  }
  function pn4Moment(sh, o) {
    var a, id = sh.kind || (sh.var ? 'var' : 'goal'), pic, min = sh.min, who = sh.who && sh.who !== '?' ? sh.who : '';
    if (id === 'ft') {
      min = 'FT';
      a = {lab:'FULL TIME',ko:'경기 종료',ctx:sh.k,big:sh.v};
      pic = {type:'kv',k:sh.good ? '오늘의 기록' : '경기 결과',v:sh.s || sh.k};
    } else if (id === 'red') {
      a = {lab:'RED CARD',ko:'퇴장',ctx:sh.team,big:who || sh.n + '명',em:sh.y2 ? '경고 누적' : ''};
      pic = {type:'kv',k:sh.ours ? '수적 열세' : '수적 우세',v:sh.n + '명',sub:sh.rest > 0 ? '남은 ' + sh.rest + '분' : ''};
    } else if (sh.var) {
      a = {lab:'VAR',ko:'골 취소',ctx:sh.home + ' · ' + sh.away,big:who || sh.mean};
      pic = {type:'kv',k:'판정 후',v:sh.hs + ' – ' + sh.as};
    } else {
      var q = pn6Goal(sh,o);
      o.html = Y.pn6Art ? '' : pn4Rows([{k:q.score,v:o.win==null?'':'승 '+o.win+'%'},{k:q.season?'시즌':'',v:q.season?q.season+'호':''}]);
      return pn4Model({id:id,r6:q},min,o);
    }
    return pn4Model({id:id,op4:a,pic:pic},min,o);
  }
  // A patch replaces the text node, so a late frame can never overwrite a fresh value.
  function pn4Enter(el) {
    if (!el || !el.classList.contains('pn4') || el.__counted) return;
    el.__counted = true;
    var node = el.querySelector('.pn4-main b').firstChild, end = node && node.data;
    var m = end && /^([+-]?)(\d{1,12}(?:\.(\d{1,6}))?)(%|위|회|골|점|개|명|경기|승|분)?$/.exec(end);
    if (!m || !+m[2]) return;
    var reduce = matchMedia('(prefers-reduced-motion: reduce)'), start = performance.now();
    if (reduce.matches) return;
    function count() {
      if (!node.isConnected) return;
      var t = (performance.now() - start) / 360;
      if (t >= 1 || reduce.matches) { node.data = end; return; }
      var v = (+m[2] * (1 - (1-t)*(1-t))).toFixed((m[3] || '').length);
      var text = m[1] + v + (m[4] || '');
      if (node.data !== text) node.data = text;
      if (text !== end) requestAnimationFrame(count);
    }
    count();
  }
  var opta4 = {live:pn4Live,moment:pn4Moment,markup:pn4Markup,patch:pn4Patch,enter:pn4Enter};

  function cardHtml(k, st, min, btn) {
    k = k || {};
    var simple = st === 'simple';
    var th = clubTheme(k._col || k.col || S.col || '', k._opp || k.oppCol || S.oppCol || '');
    var tp = tagPair(k), mid = buildMid(k, simple);
    var pic = k.pic || (k.s ? { type: 'kv', k: k.s[0], v: k.s[1], sub: k.s[2] } : autoPic(k._id || '', null, k));
    var cVars = ' style="--pn-c1:' + th.c1 + ';--pn-c2:' + th.c2 + ';--pn-kic:' + th.kic + ';--pn-bar:' + th.bar + ';--pn-opp:' + th.opp + '"';
    var koCls = strPx(tp[1], 13.5) > 58 ? ' class="sm"' : '';
    if (!simple && Y.pn4On()) {
      var now = Date.now(), ms = H ? holdMs() : 0;
      var opts = {min:min,start:now,ms:Number.isFinite(ms)?ms:0,col:k._col || k.col || S.col};
      var q = k.r6 || (Y.pn6Data && Y.pn6Data(k,null,{},null,opts));
      var v4 = pn4Model(Object.assign({},k,{pic:pic,r6:q}),min,opts);
      if (S.cur && S.cur.k === k) S.cur.model = v4;
      var card = pn4Markup(v4,now);
      return btn === false ? card : card.slice(0,-6) + '<div class="nx-ctl">' + BTN + '</div></div>';
    }
    var vz = simple ? '' : '<div class="nx-vz">' + picHtml(pic, th, plain(mid.v)) + '</div>';
    var ctl = btn === false ? '' : '<div class="nx-ctl">' + BTN + '</div>';
    var pg = btn === false && k._bye ? '' : dotsPager(k);
    return '<div class="nx' + (simple ? ' simple' : '') + '"' + cVars + '>'
      + '<div class="nx-tg"><small>' + esc(tp[0]) + '</small><b' + koCls + '>' + esc(tp[1]) + '</b></div>'
      + '<div class="nx-bd"><div class="nx-t">' + esc(mid.t) + '</div><div class="nx-v' + (mid.sm ? ' sm' : '') + (mid.wrap ? ' nx-wrap' : '') + '">' + mid.v + '</div></div>'
      + vz + pg + ctl + '</div>';
  }
  // Retry on demand, at most once per 4.1 s. Never replace the selected card.
  var retryPic = 0, chartKey = '', chartAt = 0, PIC_RETRY = 4100;
  function picture(k) {
    if (!k || (!k.needsArt && (!k.pic || !k.pic.type || k.pic.type === 'kv'))) return;
    if (Y.pnPic) {
      if (k && k.draw) { try { k.pic = k.draw() || k.pic; } catch (_) {} k.draw = null; }
      return;
    }
    var now = Date.now();
    if (!Y.loadMod || now < retryPic) return;
    // Rotating live notes already show the data as inline rows. Upgrade a chart
    // only if the same page is still on screen at a later refresh. No timer or
    // work for abandoned cards. Pinned notes and match events stay immediate.
    if (k.key && k.key.indexOf('L4|') === 0 && !k.pin) {
      if (chartKey !== k.key) { chartKey = k.key; chartAt = now; }
      if (now - chartAt < PIC_RETRY || document.hidden) return;
    }
    retryPic = now + PIC_RETRY;
    try { Y.loadMod('pnotepic', pictureReady); } catch (_) { /* keep the inline graphic */ }
  }
  function pictureReady() {
    if (!Y.pnAttach) return;
    Y.pnAttach(); syncExtra();
    var cur = S.cur && S.cur.k, el = root && root.querySelector('.pn4-pic');
    if (cur && el && cur.draw && S.cur.el === el) {
      picture(cur);
      var prev = S.cur.model;
      if (prev) {
        var opts = {min:S.cur.min,col:cur._col,ms:prev.ms,start:prev.start};
        var q = Y.pn6Data && Y.pn6Data(cur,null,{},null,opts);
        var next = pn4Model(Object.assign({},cur,{r6:q}),opts.min,opts);
        pn4Patch(root.firstElementChild,prev,next);
        S.cur.model = next;
      }
    }
  }
  function paint(k, st, min) {
    if (st !== 'simple') picture(k);
    root.innerHTML = cardHtml(k, st, min);
    if (S.cur) S.cur.el = root.querySelector('.pn4-pic');
    if (opta4.enter) opta4.enter(root.firstElementChild);
  }
  function show(k, min) {
    rootEl(); S.vis = 'card'; var now = Date.now(); S.cur = { k: k, min: min, at: now };
    try { if (localStorage.getItem('yagobi.infm') === '1') localStorage.setItem('yagobi.ovnote.hb', String(now)), localStorage.setItem('yagobi.ovnote.cur', JSON.stringify({ at: now, mid: S.id || '', key: 'pn:' + (k._id || k.t || ''), nk: { id: k._id || '', tag: k.tag || '', t: k.t || '', l1: k.l1 || '', l2: k.l2 || '', g: k.g || '', pic: k.pic || null } })); } catch (e) { }
    paint(k, cfg().st, min); H.host('ov:op:100'); fit();   // info-solid-v1
  }
  window.__noteHover = function (on) { S.hover = on ? 1 : 0; var c = S.cur; if (!c) return; if (!on) c.at = Math.max(c.at, Date.now() - holdMs() + 2500); };   // a hover keeps it; after, 2.5 s more
  document.addEventListener('click', function (e) {
    if (!S.cur || !root) return;
    if (e.target.closest('[data-pnx]')) {
      S.x++; var M = H.loadJson('yagobi.pnote.m', {}) || {}; M[S.id] = { x: S.x, n: S.n }; H.saveJson('yagobi.pnote.m', M);
      if (S.x >= 2) { S.off = 1; root.innerHTML = cardHtml({ _bye: 1, tag: '중계 노트', t: '이번 경기 알림 끔', l1: '이번 경기는 <em>그만</em> 띄울게요' }, 'simple', null, false); fit(); S.cur = { at: Date.now(), bye: 1 }; setTimeout(function () { if (S.cur && S.cur.bye) hide(); }, 2600); return; }
      hide(); return;
    }
    if (e.target.closest('[data-pnmv]')) { hide(); H.host('ov:moveall'); return; }   // jacob 12-06: 위치 옮기기 (same 위치 조정 as Ctrl+Shift+Y)
    if (e.target.closest('[data-pnsz]')) { var pc = H.loadJson('yagobi.pnote', {}) || {}; pc.st = cfg().st === 'gfx' ? 'simple' : 'gfx'; H.saveJson('yagobi.pnote', pc); if (S.cur && S.cur.k) { paint(S.cur.k, pc.st, S.cur.min); fit(); } return; }
  });

  // ── when, and which card ──

  function okNow(min, now, sit) {
    if (S.off || S.n >= MAX || min == null || min < 2 || min > 93) return false;
    if (SKIP.some(function (w) { return min >= w[0] && min <= w[1]; })) return false;
    if (min - S.last < (sit ? 1 : GAP)) return false;
    if (now - S.goalAt < 25000) return false;
    return true;
  }
  function pnScore(m) { return sfCount(m.hs) != null && sfCount(m.as) != null; }
  function ctxOf(d, m, mh, min) {
    var c = { d: d, m: m, mh: mh, min: min, oppName: H.cleanName(mh ? m.away : m.home), old: null, gone: {}, onPitch: {}, facts: S.facts };
    var sp = { hs: null, as: null }; try { if (pnScore(m)) sp = H.spoilSc(m, 1); } catch (e) { } c.scoreHeld = sp.wait || sp.ft; c.changed = sp.mn; c.sc = { us: mh ? sp.hs : sp.as, th: mh ? sp.as : sp.hs };
    var uc = /^#[0-9a-f]{6}$/i.test(d.color || '') ? d.color : '#7a1f3d';
    if (Y.pn4On()) uc = (mh ? m.hcol : m.acol) || uc;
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
      var Pm = null; try { Pm = window.YG && YG.pnPic ? YG.pnPic(mk._id, c, mk) : null; } catch (e) { Pm = null; }
      mk.pic = Pm || { type: 'kv', k: mk.s[0], v: mk.s[1], sub: mk.s[2] };
      return mk; }
    return null;
  }
  function stripOn() { var o = H.loadJson('yagobi.overlay', {}) || {}, f = H.loadJson('yagobi.fanchat', {}) || {}; return o.strip !== false && (o.on != null ? o.on === true : f.ov !== false); }
  // card-log-v1 (PC 183: 내 카드 not provable by sampling): one events.log line per card shown (each card shows once a match anyway),
  // and once a match per rule why a 내 카드 whose minute + score fit is still waiting for its number.
  function plog(t) { try { fetch('/api/log', { method: 'POST', cache: 'no-store', body: '[pnote] ' + t }); } catch (e) { } }
  function choose(c, now, ev, key) { var k = choose0(c, now, ev, key); if (k) plog('show ' + (k._id || '?') + ' ' + c.min + '′ ' + (BMODE ? 'board' : 'note') + (ev ? ' on ' + ev.k : '') + ' · ' + String(k.t || '').replace(/<[^>]*>/g, '').slice(0, 40)); return k; }
  function choose0(c, now, ev, turnKey) {
    syncExtra();
    var off = cfg().off, strip = stripOn(), fjOn = !!(H.fj && H.fj()), ok = function (k) { return !off[k.cat] && !(k.strip && strip) && !(BMODE && (BX[k.id] || k.cat === 'player')) && (!k.fj || fjOn) && !(fjOn && FJ_SKIP[k.id]); }, tryK = function (k, key) { if (!ok(k) || S.shown[key || k.id]) return null; var r = null; try { r = k.make(c); } catch (e) { r = null; } if (r && BMODE && !r.l1) r = null;   /* board-v1: picture-only cards (rank lists) have no line to show */
      if (!r) return null;
      r._id = k.id; r._cat = k.cat;
      if (ev && ev.goal) { r.goal = ev.goal; r.goalMin = ev.goalMin; }
      r.them = k.cat === 'opp' || !!(ev && ev.k === 'goal_them');
      r._col = Y.pn4On() && r.them ? c.T.col : c.U.col;
      r._opp = c.T.col;
      S.shown[key || k.id] = 1;
      if (SIDE[k.id] && r.s === undefined) { try { r.s = SIDE[k.id](c, r); } catch (e) { r.s = null; } }
      if (r.op4 && r.pic) return r;
      if (!Y.pnPic) {
        r.pic = autoPic(k.id,c,r);
        // Keep the selected data for just the first chart. Never pick another card on load.
        if (r.pic && r.pic.type !== 'kv') r.draw = function () { return Y.pnPic(k.id,c,r); };
      } else {
        var pic;
        try { pic = Y.pnPic(k.id,c,r); } catch (_) {}
        r.pic = pic || (r.s ? {type:'kv', k:r.s[0], v:r.s[1], sub:r.s[2]} : autoPic(k.id,c,r));
      }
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
      if (book && book.card) try { var hit = book.card(c,ev,S,H,off,fjOn); if (hit) return hit; } catch (_) {}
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
    if (!resume && book && book.card) try { var line = book.card(c,null,S,H,off,fjOn); if (line) return line; } catch (_) {}
    var timed = resume ? resume.list : CARDS.filter(function (k) { return k.at && c.min >= k.at[0] && c.min <= k.at[1]; });
    var immediate = deal(timed, false);
    if (immediate || pendingTurn) return immediate;
    var pool = CARDS.filter(function (k) { return !k.sit && !k.at && !S.shown[k.id] && (!k.opta4 || Y.pn4On()); });
    for (var n = pool.length - 1; n > 0; n--) { var x = Math.floor(Math.random() * (n + 1)), tmp = pool[n]; pool[n] = pool[x]; pool[x] = tmp; }
    if (BMODE) { var seenL = []; try { seenL = H.loadJson('yagobi.pnote.seen', []) || []; } catch (e) { } pool = pool.filter(function (k) { return seenL.indexOf(k.id) < 0; }).concat(pool.filter(function (k) { return seenL.indexOf(k.id) >= 0; }).sort(function (x, y) { return seenL.indexOf(x.id) - seenL.indexOf(y.id); })); }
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
    if (S.id !== id) { pendingTurn = null; S.boardN = 0; S.pmWatch = null; S.pmAsk = 0; var M0 = (H.loadJson('yagobi.pnote.m', {}) || {})[id] || {}; S.id = id; S.n = M0.n || 0; S.x = M0.x || 0; S.off = S.x >= 2 ? 1 : 0; S.last = -99; S.shown = {}; S.buf = []; S.sbuf = []; S.flow = {}; S.q = []; S.facts = null; S.goalAt = 0; S.goalMin = null; S.vis0 = null; S.gl = null; S.seen = null; S.yel = {}; S.red = {}; S.subOut = {}; S.subMin = {}; if (!S.bd) hide(); }   /* board-v1: the board never sends the card window's ov:hide */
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
      if (S.vis0 != null && vis !== S.vis0) { S.goalAt = now; S.goalMin = min; if (S.cur) hide(); var us = mh ? sp.hs : sp.as, th = mh ? sp.as : sp.hs, was = S.vis0.split('-').map(Number), usWas = mh ? was[0] : was[1], thWas = mh ? was[1] : was[0];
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
  // board-v1 (jacob 12-08 22:31–22:34 KST "정보는 전에 엄청 많은 종류 만들지 않았어?" · "그걸 어떤 식으로 이용해야 잘 이용할지" → card A '상황 먼저 + 나머지 무작위'):
  // the info board over FM asks for one card per highlight. mode 'feed' only keeps the memory, 'sit' answers a goal · sub · card that is
  // 15 s old, 'any' gives the card of this minute window or else a random one that has something to say. Once a match each; cards seen in
  // the last matches come last. Not for the board: what it already has (flow, half), the numbers row, single-player cards, condition, ratings.
  var FJ_SKIP = { race: 1, tally: 1, proj: 1, mini: 1 };   // fj-note-v1: '야고비가 다' = the goal card already shows the race, the season tally and the live table line
  var BMODE = 0, BX = { flow: 1, half: 1, basic: 1, tired: 1, avgr: 1, mini: 1 };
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
    return { id: k._id || '', pushEvent:pushEvent, pushMatch:pushEvent ? S.id : undefined, goal:k.goal, goalMin:k.goalMin, op4:k.op4, _cat:k._cat, them:k.them, draw:k.draw, kind: kind, tag: k.tag || '', t: k.t || '', l1: l1, l2: l2, g: k.l1 ? k.g || '' : '', pic: k.pic || null };   /* skin-fix-v1 (Fable review 12-09): the card's picture goes to the board's right slot */
  }
  function tick(d) {
    H = Y.pnoteH; if (!H) return;
    if (d && /^#[0-9a-f]{6}$/i.test(d.color || '')) S.col = d.color;
    try { ensureCss(); document.documentElement.classList.add('notewin'); } catch (e) { }
    var m = d && d.liveMatch && d.liveMatch.match, live = !!(m && m.live && !m.done), now = Date.now();
    var fg = 'ov:fg:' + H.fg(); if (S.fgSent !== fg) { S.fgSent = fg; H.host(fg); }
    if (H.moving()) { rootEl(); if (!root.querySelector('.pnt-mv')) { root.innerHTML = cardHtml({ tag: '중계 노트', t: '위치 옮기기 · 채팅·비서와 함께 이동', l1: '<em>끌어서</em> 옮기세요', pic: { type: 'kv', k: '고정 크기', v: '560×64', sub: '창 위치 조정' } }, 'gfx', null, false) + '<div class="pnt-mv">' + H.mvBtns() + '</div>'; S.vis = 'mv'; } fit(); return; }
    if (S.vis === 'mv') hide();
    if (!live || !H.labOn('pnote')) { if (S.cur) hide(); return; }
    var mh = H.mineHome(d, m), min = H.mcMinute(m); feed(d, m, mh, now, min);
    trimEvents(min, now, m, mh);
    if (S.cur && staleGoal(S.cur.k, min)) hide();
    // the card's time; hover keeps it
    if (S.cur && !S.cur.bye && !S.hover && !S.fading && now - S.cur.at > holdMs() - FADE_MS) fadeOut();
    var on3d = m.highlight === 'True' && m.overview !== 'True', start = false;
    if (on3d && !S.on3d && now - S.off3dAt > 1500) start = true;
    if (on3d && !S.on3d) S.on3dAt = now; if (!on3d && S.on3d) S.off3dAt = now; S.on3d = on3d;
    var ready = readyEvents(now);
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
  Y.mods = Y.mods || {}; Y.mods.pnote = { opta4: opta4, preko: preko, picture: picture, ensureCss: ensureCss, board: board, waiting: waiting, cancelWait: cancelWait, tick: tick, hide: hide, opts: opts, _S: S, _facts: buildFacts, _cards: CARDS, _html: cardHtml, _ctx: ctxOf, _side: SIDE, _css: CSS, _pic: picHtml, _autoPic: autoPic, _theme: clubTheme, _my: { sit: MY_SIT, show: MY_SHOW, html: cardHtml } };
})();
