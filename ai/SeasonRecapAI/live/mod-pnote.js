/* 🧪 야고비 선수 노트 (pnote-v1, jacob 2026-12-05 23:29–23:40 KST). Lab switch 'yagobi.lab.pnote', default OFF.
   Runs only in its own window over FM ("?overlay=1&note=1", Yagobi.exe pnote-v1): a small see-through card or a
   scrolling ticker, flush to the top edge of FM's picture, centred.
   · Only what other plugins do not show: rating now vs season, recent form, 야고비 record chase / streak,
     this opponent in 야고비's match records, fitness + the minute this player is usually taken off, a 비서 line.
   · When: as a 3D highlight starts (goal highlights too), ≤5 a match, ≥6 game minutes apart, never ~25′ / ~70′
     (FM27 Player Stats' PLAYER FOCUS), never within 25 s after a goal shows (FM27 Match Portraits' post-goal card).
     No highlights for a while (commentary only, or the whole match in 3D) → a quiet moment every ~12 minutes.
   · No spoilers: the player is picked by rotation (never someone whose goal FM has not shown yet) and the numbers
     come from ≥15 s before (FM's data runs ahead of the highlight).
   · ✕ closes; a second ✕ in the same match turns it off for that match. Hover (Yagobi.exe tells the page) pauses
     it and opens the card's second part. Reads only what 야고비 keeps; writes 'yagobi.pnote.m' (shown / closed). */
(function () {
  'use strict';
  var Y = window.YG = window.YG || {};
  var H = null, S = { id: '', n: 0, last: -99, shown: {}, x: 0, off: 0, buf: [], on3d: 0, off3dAt: 0, on3dAt: 0, quietAt: -99, goalAt: 0, vis: '', cur: null, hover: 0, facts: null, factsAt: 0 };
  var CARD_MS = 6000, GAP = 6, MAX = 5, SKIP = [[24, 30], [69, 75]];
  var SPEED = { s: 50, m: 70, f: 95 };
  var STYLES = ['card', 'open', 'tick'];
  function cfg() { var c = H.loadJson('yagobi.pnote', {}) || {}; return { st: STYLES.indexOf(c.st) >= 0 ? c.st : 'card', sp: SPEED[c.sp] ? c.sp : 'm', op: c.op >= 40 && c.op <= 100 ? c.op : 86 }; }
  var CSS = 'html.notewin,html.notewin body{background:#0e1729!important;margin:0;overflow:hidden}html.notewin body>*:not(#ovRoot){display:none!important}html.notewin #ovRoot::before,html.notewin #ovRoot::after,html.notewin body::before,html.notewin body::after,html.notewin::before,html.notewin::after{display:none!important}html.notewin #ovRoot{background:none!important;border:0!important;box-shadow:none!important;padding:0!important;margin:0!important;border-radius:0!important;width:auto!important;max-width:none!important;min-height:0!important;position:fixed;left:0;top:0;z-index:2147483000;display:inline-block;font-family:"Noto Sans KR","Malgun Gothic",sans-serif;color:#e6edf7}'
    + '.pn{display:inline-block;background:#0e1729;border:1px solid #2c3d5e;border-top:0;border-radius:0 0 12px 12px;min-width:300px;max-width:440px}'
    + '.pnt-r1{display:flex;align-items:center;gap:6px;padding:4px 6px 2px 5px}.pnt-ph{width:24px;height:24px;border-radius:50%;border:2px solid #ffcf4a;overflow:hidden;flex:none;background:#2a3a5a;display:flex;align-items:center;justify-content:center;font:800 11px sans-serif;color:#dfe9ff}.pnt-ph img{width:100%;height:100%;object-fit:cover}.pnt-ph .initials{font-size:10px}'
    + '.pnt-nm{font-weight:800;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:150px}.pnt-nm small{font-weight:500;color:#8ea0bd;font-size:11px;margin-left:5px}'
    + '.pnt-rt{margin-left:auto;display:flex;align-items:baseline;gap:5px;font-size:11px;color:#8ea0bd;white-space:nowrap;padding-left:8px}.pnt-rt b{font-size:15px;color:#fff;background:#2a2a1c;border-radius:5px;padding:0 5px}.pnt-rt i{font-style:normal;font-weight:800;color:#6fe3a0}.pnt-rt i.dn{color:#ff8a7a}'
    + '.pnt-x{width:18px;height:18px;border-radius:50%;border:0;display:flex;align-items:center;justify-content:center;color:#9fb0cc;font-size:11px;background:#1b2741;margin-left:6px;flex:none;cursor:pointer;padding:0}.pnt-x:hover,.pnt-sz:hover{background:#34445f;color:#fff}.pnt-sz{width:18px;height:18px;border-radius:50%;border:0;display:flex;align-items:center;justify-content:center;color:#9fb0cc;font-size:11px;background:#1b2741;margin-left:6px;flex:none;cursor:pointer;padding:0}'
    + '.pnt-r2{display:flex;gap:4px;padding:0 6px 4px 35px;font-size:12px;color:#c8d4e8;white-space:nowrap}.pnt-r2 span{background:#16223a;border-radius:5px;padding:1px 6px}.pnt-r2 b{color:#ffcf4a;font-weight:700}'
    + '.pnt-more{display:none;border-top:1px solid #22304a;padding:4px 8px 5px;font-size:12px;color:#c8d4e8}.pn.open .pnt-more{display:block}.pnt-f{display:flex;gap:8px;align-items:center;margin-bottom:3px;white-space:nowrap}.pnt-bars{display:flex;align-items:flex-end;gap:3px;height:22px}.pnt-bars i{width:9px;background:#3a4e78;border-radius:2px 2px 0 0}.pnt-bars i.t{background:#ffcf4a}'
    + '.pnt-say{display:flex;gap:7px;align-items:center}.pnt-say .co-av{width:18px;height:18px;border:0;flex:none}.pnt-say .pnt-dot{width:18px;height:18px;border-radius:50%;background:#c58bd8;flex:none}.pnt-go{margin-left:auto;color:#ffcf4a;font-weight:700;white-space:nowrap;cursor:pointer;background:none;border:0;font:inherit;padding:0 0 0 8px}'
    + '.pnt-bye{padding:6px 12px;font-size:12px;color:#c8d4e8;white-space:nowrap}'
    + '.pt{display:flex;align-items:stretch;width:580px;height:26px;background:#0b1322;border:1px solid #2c3d5e;border-top:0;border-radius:0 0 8px 8px;overflow:hidden}'
    + '.pt-lb{flex:none;display:flex;align-items:center;gap:4px;padding:0 8px;background:#ffcf4a;color:#111;font-weight:800;font-size:12px}.pt-run{flex:1;position:relative;overflow:hidden}'
    + '.pt-run>div{position:absolute;left:0;top:0;height:26px;display:flex;align-items:center;gap:16px;white-space:nowrap;font-size:13px;will-change:transform}.pt-run b{color:#ffcf4a}.pt-run i{font-style:normal;color:#6fe3a0;font-weight:800}.pt-run em{font-style:normal;color:#5d6f90}'
    + '.pt .pnt-x,.pt .pnt-sz{width:22px;height:auto;border-radius:0;margin:0;background:#121d33}.pt .pnt-sz{border-right:1px solid #22304a}'
    + '.pnt-mv{display:flex;gap:6px;justify-content:center;padding:5px 8px;border-top:1px dashed #f2c94c;background:#0e1729}.pnt-mv button{font:600 12px sans-serif;padding:3px 10px;border-radius:7px;border:0;background:#f2c94c;color:#111;cursor:pointer}';
  function esc(s) { return H.esc(String(s == null ? '' : s)); }
  function num(v) { return Math.round(v * 10) / 10; }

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
  function cardHtml(v, open) {
    var f = v.f, bars = f.form.concat(v.now != null ? [v.now] : []).slice(-5);
    var ph = H.faceHtml ? H.faceHtml(f.id, f.name, 'pnt-fimg') : '';
    return '<div class="pn' + (open ? ' open' : '') + '"><div class="pnt-r1"><span class="pnt-ph">' + ph + '</span><span class="pnt-nm">' + esc(f.name.split(' ').slice(-1)[0]) + '<small>' + esc(f.pos || '') + ' · 🧪</small></span>'
      + '<span class="pnt-rt">' + (v.now != null ? '지금 <b>' + v.now.toFixed(1) + '</b> ' : '') + (f.avg ? '시즌 ' + f.avg.toFixed(1) + (v.d != null && Math.abs(v.d) >= 0.2 ? ' <i class="' + (v.d < 0 ? 'dn' : '') + '">' + (v.d < 0 ? '▼' : '▲') + Math.abs(num(v.d)).toFixed(1) + '</i>' : '') : '') + '</span>'
      + '<button type="button" class="pnt-sz" data-pnmv="1" title="위치 옮기기 (FM 위 창 전부)">✥</button><button type="button" class="pnt-sz" data-pnsz="1" title="크기 바꾸기: 작은 카드 → 펼친 카드 → 흐르는 띠">⤢</button><button type="button" class="pnt-x" data-pnx="1" title="닫기">✕</button></div>'
      + (v.chips.length ? '<div class="pnt-r2">' + v.chips.slice(0, 2).map(function (c) { return '<span>' + c + '</span>'; }).join('') + '</div>' : '')
      + '<div class="pnt-more">' + (bars.length >= 2 || v.cond != null ? '<div class="pnt-f">' + (bars.length >= 2 ? '<span class="pnt-bars">' + bars.map(function (r, i) { return '<i class="' + (i === bars.length - 1 && v.now != null ? 't' : '') + '" style="height:' + Math.max(3, Math.round((Math.min(9.5, r) - 5.6) * 8)) + 'px"></i>'; }).join('') + '</span><span>최근 ' + (bars.length - (v.now != null ? 1 : 0)) + '경기' + (v.now != null ? ' → 오늘' : '') + '</span>' : '')
      + (v.cond != null ? '<span style="margin-left:auto">🔋 체력 ' + v.cond + '%' + (f.off ? ' · 보통 ' + f.off + '′쯤 교체' : '') + '</span>' : '') + '</div>' : '')
      + '<div class="pnt-say">' + (H.coachAv ? H.coachAv('') : '<span class="pnt-dot"></span>') + '<span>' + v.say + '</span><button type="button" class="pnt-go" data-pngo="' + esc(f.name) + '">선수 보기 ›</button></div></div></div>';
  }
  function tickHtml(v) {
    var f = v.f, nm = esc(f.name.split(' ').slice(-1)[0]), p = [];
    p.push('🔎 <b>' + nm + '</b> ' + esc(f.pos || '') + (v.now != null ? ' · 지금 <b>' + v.now.toFixed(1) + '</b>' : '') + (f.avg ? ' 시즌 ' + f.avg.toFixed(1) + (v.d != null && Math.abs(v.d) >= 0.2 ? ' <i>' + (v.d < 0 ? '▼' : '▲') + Math.abs(num(v.d)).toFixed(1) + '</i>' : '') : ''));
    v.chips.forEach(function (c) { p.push(c.replace(/<\/?b>/g, '')); });
    if (v.cond != null) p.push('🔋 체력 ' + v.cond + '%' + (f.off ? ' · 보통 ' + f.off + '′쯤 교체' : ''));
    p.push('💬 ' + v.say);
    return '<div class="pt"><span class="pt-lb">🔎 야고비 노트 🧪</span><div class="pt-run"><div>' + p.map(function (x) { return '<span>' + x + '</span>'; }).join('<em>│</em>') + '</div></div><button type="button" class="pnt-sz" data-pnmv="1" title="위치 옮기기 (FM 위 창 전부)">✥</button><button type="button" class="pnt-sz" data-pnsz="1" title="크기 바꾸기: 작은 카드 → 펼친 카드 → 흐르는 띠">⤢</button><button type="button" class="pnt-x" data-pnx="1" title="닫기">✕</button></div>';
  }

  // ── the window ──
  var root = null, sent = '', anim = null;
  function rootEl() { if (!root) { root = document.getElementById('ovRoot'); if (!root) { root = document.createElement('div'); root.id = 'ovRoot'; document.body.appendChild(root); } root.className = 'pnote'; } return root; }
  function fit() {
    var el = root && root.firstElementChild; if (!el) return;
    var r = el.getBoundingClientRect(), w = Math.ceil(r.width), h = Math.ceil(r.height);
    var msg = 'ov:show:' + w + 'x' + h; H.host('ov:shape:r,0,0,' + w + ',' + Math.max(1, Math.floor(h / 2)) + ',0;r,0,0,' + w + ',' + h + ',' + (S.vis === 'tick' ? 8 : 12));
    if (msg !== sent) { sent = msg; H.host(msg); }
  }
  function hide() { if (anim) { try { anim.cancel(); } catch (e) { } anim = null; } if (root) root.innerHTML = ''; S.cur = null; S.vis = ''; if (sent !== 'ov:hide') { sent = 'ov:hide'; H.host('ov:hide'); } }
  function show(v, st) {
    rootEl(); S.vis = st; S.cur = { v: v, at: Date.now(), st: st, open: 0 };
    if (anim) { try { anim.cancel(); } catch (e) { } anim = null; }
    root.innerHTML = st === 'tick' ? tickHtml(v) : cardHtml(v, st === 'open');
    H.host('ov:op:' + cfg().op); fit();
    if (st === 'tick') {
      var run = root.querySelector('.pt-run'), tx = run && run.firstElementChild;
      if (tx && tx.animate) {
        var vw = run.clientWidth, tw = tx.scrollWidth, px = SPEED[cfg().sp], cur = S.cur;   // measured once, before anything moves
        tx.style.transform = 'translateX(' + vw + 'px)';
        // jacob 12-05: no stutter at the start: wait until the window is on screen (Yagobi.exe places it), then move by transform only
        setTimeout(function () { requestAnimationFrame(function () { if (S.cur !== cur || !tx.isConnected) return; anim = tx.animate([{ transform: 'translateX(' + vw + 'px)' }, { transform: 'translateX(' + (-tw) + 'px)' }], { duration: Math.round((vw + tw) / px * 1000), easing: 'linear', fill: 'forwards' }); if (S.hover) anim.pause(); anim.onfinish = function () { anim = null; if (S.cur === cur) hide(); }; }); }, 350);
      }
    }
  }
  window.__noteHover = function (on) {
    S.hover = on ? 1 : 0; var c = S.cur; if (!c) return;
    if (c.st === 'tick') { if (anim) { if (on) anim.pause(); else anim.play(); } return; }
    if (on && !c.open && c.st === 'card') { c.open = 1; var el = root.querySelector('.pn'); if (el) el.classList.add('open'); fit(); }
    if (!on) c.at = Math.max(c.at, Date.now() - CARD_MS + 2500);   // after a hover the card stays 2.5 s more
  };
  document.addEventListener('click', function (e) {
    if (!S.cur || !root) return;
    if (e.target.closest('[data-pnx]')) {
      S.x++; var M = H.loadJson('yagobi.pnote.m', {}) || {}; M[S.id] = { x: S.x, n: S.n }; H.saveJson('yagobi.pnote.m', M);
      if (S.x >= 2) { S.off = 1; if (anim) { try { anim.cancel(); } catch (er) { } anim = null; } root.innerHTML = '<div class="' + (S.vis === 'tick' ? 'pt' : 'pn') + '"><div class="pnt-bye">🔎 이번 경기는 선수 노트를 그만 띄울게요</div></div>'; fit(); S.cur = { v: null, at: Date.now() - CARD_MS + 1600, st: 'bye' }; return; }
      hide(); return;
    }
    if (e.target.closest('[data-pnmv]')) { hide(); H.host('ov:moveall'); return; }   // jacob 12-06: 위치 옮기기 (same 위치 조정 as Ctrl+Shift+Y)
    if (e.target.closest('[data-pnsz]')) { var c0 = cfg(), nx = STYLES[(STYLES.indexOf(c0.st) + 1) % STYLES.length], pc = H.loadJson('yagobi.pnote', {}) || {}; pc.st = nx; H.saveJson('yagobi.pnote', pc); if (S.cur && S.cur.v) show(S.cur.v, nx); return; }   // jacob: ⤢ next to ✕ changes the size, and it is remembered
    var go = e.target.closest('[data-pngo]'); if (go) { try { localStorage.setItem('yagobi.pnote.go', JSON.stringify({ n: go.getAttribute('data-pngo'), at: Date.now() })); } catch (er) { } hide(); }
  });

  // ── when ──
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
  function okNow(min, now) {
    if (S.off || S.n >= MAX || min == null || min < 8 || min > 88) return false;
    if (SKIP.some(function (w) { return min >= w[0] && min <= w[1]; })) return false;
    if (min - S.last < GAP) return false;
    if (now - S.goalAt < 25000) return false;
    return true;
  }
  function tick(d) {
    H = Y.pnoteH; if (!H) return;
    try { if (!document.getElementById('pnt-css')) { var st = document.createElement('style'); st.id = 'pnt-css'; st.textContent = CSS; document.head.appendChild(st); document.documentElement.classList.add('notewin'); } } catch (e) { }
    var m = d && d.liveMatch && d.liveMatch.match, live = !!(m && m.live && !m.done), now = Date.now();
    var fg = 'ov:fg:' + H.fg(); if (S.fgSent !== fg) { S.fgSent = fg; H.host(fg); }
    if (H.moving()) { rootEl(); if (!root.querySelector('.pnt-mv')) { var sv = { f: { name: '선수 노트', pos: '위치 옮기기', avg: null, form: [], id: null }, now: null, cond: null, d: null, chips: ['📒 끌어서 옮기세요'], say: '' }; root.innerHTML = (cfg().st === 'tick' ? tickHtml(sv) : cardHtml(sv, false)).replace(/<button[^>]*data-pn(mv|sz|x)="1"[^>]*>[^<]*<\/button>/g, '').replace(/<\/div>$/, '<div class="pnt-mv">' + H.mvBtns() + '</div></div>'); S.vis = 'mv'; } fit(); return; }
    if (S.vis === 'mv') hide();
    if (!live || !H.labOn('pnote')) { if (S.cur) hide(); return; }
    var mh = H.mineHome(d, m), id = H.mcId(m), min = H.mcMinute(m);
    if (S.id !== id) { var M0 = (H.loadJson('yagobi.pnote.m', {}) || {})[id] || {}; S.id = id; S.n = M0.n || 0; S.x = M0.x || 0; S.off = S.x >= 2 ? 1 : 0; S.last = -99; S.shown = {}; S.buf = []; S.facts = null; S.goalAt = 0; S.quietAt = min || 0; S.vis0 = null; hide(); }
    // numbers from ≥15 s ago (FM's data runs ahead of its highlight)
    var men = (mh ? m.hMen : m.aMen) || [], snap = { t: now, r: {}, c: {}, g: {} };
    men.forEach(function (p) { if (p && p.name) { if (p.rating > 0) snap.r[p.name] = +p.rating; if (p.cond != null) snap.c[p.name] = Math.round(p.cond); snap.g[p.name] = p.goals | 0; } });
    S.buf.push(snap); while (S.buf.length && now - S.buf[0].t > 40000) S.buf.shift();
    // a goal now on screen: fold ours and wait for the post-goal cards to go
    try { var sp = H.spoilSc(m), vis = sp.hs + '-' + sp.as; if (S.vis0 != null && vis !== S.vis0) { S.goalAt = now; if (S.cur && S.cur.st !== 'tick') hide(); } S.vis0 = vis; } catch (e) { }
    // the card's time; hover keeps it
    if (S.cur && S.cur.st !== 'tick' && !S.hover && now - S.cur.at > (S.cur.st === 'open' ? CARD_MS + 2500 : CARD_MS)) hide();
    var on3d = m.highlight === 'True' && m.overview !== 'True';
    var start = false;
    if (on3d && !S.on3d && now - S.off3dAt > 1500) start = true;
    if (on3d && !S.on3d) S.on3dAt = now; if (!on3d && S.on3d) S.off3dAt = now; S.on3d = on3d;
    // no highlight edges for a while (commentary only / whole match in 3D): a quiet moment every ~12 minutes
    var quiet = !start && m.playing === 'True' && (on3d ? now - S.on3dAt > 180000 : now - S.off3dAt > 120000 && !S.on3dAt) && min - Math.max(S.last, S.quietAt) >= 12;
    if ((start || quiet) && !S.cur && okNow(min, now)) {
      var v = pick(d, m, mh, min);
      if (v) { S.n++; S.last = min; var M = H.loadJson('yagobi.pnote.m', {}) || {}; M[id] = { x: S.x, n: S.n }; var ks = Object.keys(M); if (ks.length > 12) delete M[ks[0]]; H.saveJson('yagobi.pnote.m', M); show(v, cfg().st); }
      else if (quiet) S.quietAt = min;
    }
  }
  // main window: the settings row (설정 → 실험실) and 선수 보기 › from the note window
  function lj(k) { try { return JSON.parse(localStorage.getItem(k) || 'null') || {}; } catch (e) { return {}; } }
  function opts(el) {
    var pc = lj('yagobi.pnote'), sel = function (k, o, v) { return '<select data-pnsel="' + k + '">' + o.map(function (x) { return '<option value="' + x[0] + '"' + (String(v) === String(x[0]) ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select>'; };
    el.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;font-size:12.5px;color:var(--muted);margin:2px 0 8px">🔎 선수 노트: 모양 ' + sel('st', [['card', '작은 카드'], ['open', '펼친 카드'], ['tick', '흐르는 띠']], pc.st || 'card') + ' 띠 속도 ' + sel('sp', [['s', '느리게'], ['m', '보통'], ['f', '빠르게']], pc.sp || 'm') + ' 진하기 ' + sel('op', [[70, '연하게'], [86, '보통'], [100, '진하게']], pc.op || 86) + '</div>';
    [].forEach.call(el.querySelectorAll('select'), function (x) { x.style.cssText = 'font:inherit;font-size:12px;padding:2px 6px;border-radius:7px;border:1px solid var(--line);background:var(--panel);color:var(--ink)'; });
    if (!el.__pn) { el.__pn = 1; el.addEventListener('change', function (e) { var t = e.target, k = t.getAttribute && t.getAttribute('data-pnsel'); if (!k) return; e.stopPropagation(); var c = lj('yagobi.pnote'); c[k] = k === 'op' ? +t.value : t.value; try { localStorage.setItem('yagobi.pnote', JSON.stringify(c)); } catch (er) { } try { Y.toast('🔎', '선수 노트 설정을 바꿨어요', '다음 노트부터 적용돼요'); } catch (er) { } }); }
  }
  if (!/[?&]overlay=1/.test(location.search) && !Y.__pnGo) { Y.__pnGo = 1; window.addEventListener('storage', function (e) { if (e.key !== 'yagobi.pnote.go' || !e.newValue) return; try { var g = JSON.parse(e.newValue); if (g && g.n && Date.now() - (g.at || 0) < 10000) { Y.hostMessage('pop:on'); Y.openPlayer(g.n); } } catch (er) { } }); }
  Y.mods = Y.mods || {}; Y.mods.pnote = { tick: tick, opts: opts, _S: S, _facts: buildFacts };
})();
