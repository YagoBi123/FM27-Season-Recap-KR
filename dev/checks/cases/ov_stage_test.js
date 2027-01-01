// ov-stage-v1: the stage window (web 정보판 · 비서 · 득점 카드, each in its own spot) — source contracts on both editions.
// usage: node dev/checks/cases/ov_stage_test.js [repo root | live]
const fs=require('fs'),path=require('path'),assert=require('assert');
const root=require('./r13_case.cjs').paths().root;
for (const tree of ['ai/SeasonRecapAI','basic/SeasonRecap']) {
  const rd=f=>fs.readFileSync(path.join(root,tree,f),'utf8');
  const ov=rd('src/Yagobi/Overlay.cs'), pg=rd('src/Yagobi/Program.cs'), ms=rd('src/Yagobi/MemSaver.cs');
  const app=rd('live/app.js'), st=rd('live/mod-ovstage.js'), cb=rd('live/mod-chatboard.js'), ck=rd('live/mod-ovck.js');
  // host: one window, FM's whole picture, nothing shown without a named box, never dragged or resized as a window
  assert.match(ov,/_stWin = url != null && url\.IndexOf\("st=1"/);
  assert.match(ov,/var next = _stWin \? area :/);
  assert.match(ov,/if \(_stWin\) \{ var none = Region; Region = new Region\(Rectangle\.Empty\)/);
  assert.match(ov,/bool take = _stWin \? hot : want \|\| grip \|\| hot \|\| bar;/);
  assert.match(ov,/!_ckWin \/\* ov-ck-v1: fixed size \(no corner\/edge\) \*\/ && !_stWin/);
  assert.match(pg,/message == "ovst:on"\) SetStage\(true\)/); assert.match(pg,/message == "ovst:off"\) SetStage\(false\)/);
  assert.equal((pg.match(/OvNew\(_home \+ "\?overlay=1&st=1"\)/g)||[]).length,1);
  assert.match(ms,/OvOpen\(_stage\)/);
  // page: asked for only with the web board on and not placed in the chat window; the stage page never runs the chat window's tick
  // per-piece-v2: the window is asked for by a board lease OR the fresh 'stage wanted' flag (any web piece on), and the stage draws the line and the scorer card with no board
  assert.ok(app.includes("(localStorage.getItem('yagobi.boardchat.v1') || Date.now() - (parseInt(localStorage.getItem('yagobi.stage.want'), 10) || 0) < 10000) && localStorage.getItem('yagobi.stage.where') !== 'chat') stw = 'ovst:on'"));
  { const im = rd('live/mod-infm.js');
    assert.ok(im.includes("hasWord('boardchat') || hasWord('capchat') || hasWord('scorerchat')")); assert.match(im,/var boardMatch\s*=\s*m\s*\|\|\s*finalBoard\(d,\s*now\);\s*stageWant\(boardMatch,\s*now\);\s*if \(boardMatch && boardWord\(\)\) \{\s*if \(m\) collectStrip\(d,\s*m,\s*now,\s*items\);[\s\S]*?relayBoardChat\(boardMatch,\s*now,\s*turn\);/);
    assert.ok(im.includes("else if (due && (WH.since += gap) > 30000) { WH.fail = true; return false; }")); }
  assert.ok(cb.includes("const say = !inChat && (live || ST) && cap && cap.mid === mid &&")); assert.ok(cb.includes("Y.mods.chatboard.ownsCap = (!!live || up) && get(CAPW) !== 'chat';"));
  assert.match(app,/if \(isST\) \{ var SG = YG\.mods && YG\.mods\.ovstage;/);
  assert.ok(app.indexOf('if (isST) {')<app.indexOf('if (isCK) return ckTick(d);'));
  // ovt-v1: the stage window counts as isCK, yet it wears the coin shop's set (board, line, scorer card)
  assert.ok(app.includes('if (!isOverlay || isCK && !isST) return;'));
  // st-lean-v1: the stage never loads the fan chat family
  assert.match(app,/if \(isST && \/\^\(fanchat\|fcclub\|fclines\|fcphase\|fcstory\|fcevt\|fcregs\|chatcast\|talk2\|talk3\)\$\/\.test\(name\)\) \{ if \(failed\) failed\(\); return false; \}/);
  assert.match(app,/function fanTick\(d\) \{\n    if \(isST\) return;/);
  // st-seen-v1: the stage draws while the page counts as hidden (an empty outline is 'hidden' to the browser)
  assert.match(cb,/if \(!host \|\| !mid \|\| \(!ST && \(document\.hidden \|\| !host\.firstElementChild\)\)\) return clear\(\);/);
  assert.ok(st.includes("localStorage.setItem('yagobi.stage.dbg', dg)")); assert.ok(app.includes("hostMessage('log:stage ' + sdg.slice(0, 230))"));
  // st-root-v1: the overlay sheet hides body children other than #ovRoot; the stage root must override it
  assert.ok(st.includes("root.style.setProperty('display', 'block', 'important')")); assert.ok(st.includes('html.overlay.ovstage body>#stRoot{display:block!important}'));
  // st-size-v1: a small (not yet sized) page still asks to be shown; st-diag-v1: the log line carries the page size and the lease verdict
  assert.ok(!st.includes('!boxes.length || window.innerWidth < 200')); assert.ok(st.includes("const sh = small ? '' : 'ov:shape:' + boxes.join(';');"));
  assert.ok(st.includes("' | page ' + window.innerWidth")); assert.ok(cb.includes("why() { return !host ? 'no host'"));
  // st-keep-v1: a short gap in the lease does not close the window
  assert.match(app,/state\.stHost === 'ovst:on' && m && m\.live && !m\.done && localStorage\.getItem\('yagobi\.stage\.where'\) !== 'chat' && Date\.now\(\) - \(state\.stLeaseAt \|\| 0\) < 20000\) stw = 'ovst:on'/);
  // st-ht-v1 + st-font-v1: top pieces drop under FM's bar on its half-time / full-time screen; the stage links its own font file
  assert.ok(st.includes("if (ht && !own(k) && !(drag && drag.k === k) && y < 0.058 * H) y = 0.058 * H;"));
  assert.ok(rd('live/mod-infm.js').includes("localStorage.setItem('yagobi.stage.want', now + ht)"));
  // board-web-v2: hero pictures + one-shot motions in the stage (look w1), a switch to keep cards still, generic hero fields
  assert.ok(cb.includes("function V2() { return ST && look() === 'w1'; }")); assert.ok(cb.includes("if (V2()) return v2(c, d, {"));
  assert.ok(cb.includes("goTill = cid && get('yagobi.stage.anim') !== 'off' ? now + 950 : 0")); assert.ok(cb.includes("if (same !== shown && (!going || !shown)) { box.innerHTML = top; shown = same; }"));
  for (const f of ['c.big', 'c.ring', 'c.scene', 'c.tw', 'c.zones', 'c.pips']) assert.ok(cb.includes(f), f);
  assert.ok(cb.includes('@media (prefers-reduced-motion:reduce){#stBoard #ovBoard.go *')); assert.ok(st.includes("scorer: [0.008, 0.092, 'l']"));
  // min-foot-v1: the clock (mm:ss') is shown as the football minute
  assert.ok(cb.includes("return Math.max(1, +m[1] + (+m[2] > 0 ? 1 : 0)) + '′';")); assert.ok(!cb.includes("esc(d.min || '')"));
  // pieces + messages
  for (const id of ['stBoard','ovCapS','ovScorer']) assert.ok(st.includes('id="'+id+'"'),id);
  for (const m of ["'ov:shape:'","'ov:hot:'","'ov:hide'","'ov:show:800x600'"]) assert.ok(st.includes(m),m);
  assert.match(cb,/if \(up\) \{ clear\(\);/);
  assert.match(ck,/data-ovkmode/); assert.match(ck,/board: \{ web: true \}, scorer: \{ web: true \}, where: .board./); assert.match(ck,/yagobi\.stage\.pos/);
}
console.log('PASS ov_stage · one window · empty without boxes · ask rule · pieces · settings rows');
