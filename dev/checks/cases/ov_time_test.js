// ov-time-v1 + ov-set-wide-v1: the 👁 settings window (left menu · page · live picture) and the per-piece times.
// usage: node dev/checks/cases/ov_time_test.js [live dir]
const fs = require('fs'), path = require('path'), assert = require('assert');
const live = path.resolve(process.argv[2] || 'ai/SeasonRecapAI/live');
const { chromium } = require('playwright');
const PAGE = `<!doctype html><html><body><button id="b" style="position:fixed;right:10px;top:4px">o</button><script>
window.chrome={webview:{postMessage(){}}};window.posts=[];
let cfg={on:true,goallook:'h',lookv:1,pieces:{board:{on:true,web:true},cap:{on:true,where:'board'},scorer:{on:true,web:true},pp:{on:true},goal:{on:true,hold:7},info:{on:false}},ui:{quick:true}};
window.fetch=(u,o)=>{if(o&&o.method==='POST'){const b=JSON.parse(o.body);posts.push(b);cfg=JSON.parse(o.body);if('testGoal' in cfg)window.tgUp=cfg.testGoal;delete cfg.testGoal;delete cfg.setSize;delete cfg.resetSize;delete cfg.resetPlace;return Promise.resolve({ok:true,json:()=>Promise.resolve({ok:true,moved:[]})});}
  return Promise.resolve({ok:true,json:()=>Promise.resolve(Object.assign({moved:[],sizes:{goal:1.2},testGoal:!!window.tgUp},JSON.parse(JSON.stringify(cfg))))});};
const web={on:true};window.YG={mods:{},ovck:{rows:['on'],lines:()=>8,is:k=>!!web[k],set:(k,v)=>{web[k]=v},count:()=>1,allOff(){},back(){},flash(){},cur:()=>'m',opt(){},reset(){},moveAll(){},prev:()=>null,settings(){}}};
</script></body></html>`;
(async () => {
  const b = await chromium.launch(); let n = 0; const ok = s => console.log('ok ' + (++n) + ' ' + s);
  const open = async (w, pre) => { const p = await b.newPage({ viewport: { width: w, height: 720 } });
    await p.route('http://ck.test/', r => r.fulfill({ contentType: 'text/html', body: PAGE })); await p.goto('http://ck.test/');
    await p.addScriptTag({ content: fs.readFileSync(path.join(live, 'mod-ovck.js'), 'utf8') });
    if (pre) await p.evaluate(pre);
    await p.evaluate(() => YG.mods.ovck.toggleMc(document.getElementById('b'))); await p.waitForTimeout(300); return p; };
  const last = p => p.evaluate(() => posts[posts.length - 1]);
  let p = await open(1280);
  // 1 wide layout: menu, page, picture; nothing spills
  assert.deepEqual(await p.$$eval('.ovk-nav button', a => a.map(x => x.textContent)), ['켜고 끄기', '테마 · 장면', '자리 · 크기', '시간']);
  assert.ok(await p.$('.ovk-pv .ovk-map')); const r = await p.$eval('.ovk-w', e => { const q = e.getBoundingClientRect(); return [q.left, q.right, q.bottom]; });
  assert.ok(r[0] >= 0 && r[1] <= 1280 && r[2] <= 720, r.join()); ok('wide window: menu · page · picture inside the screen');
  // 2 the first page keeps the switches (frequent things first)
  assert.ok(await p.$('[data-ovkk="on"]')); assert.ok(await p.$('[data-ovkmode="web"]')); ok('켜고 끄기 is the first page');
  // 3 시간 page: six rows with their first values
  await p.click('[data-ovktab="time"]'); await p.waitForTimeout(50);
  assert.deepEqual(await p.$$eval('.ovk-tm output', a => a.map(x => x.textContent)), ['8초', '15초', '15초', '7초', '6초', '20초']); ok('시간: 6 rows, first values');
  // 4 one preset → pieces.cap.hold saved, mirror written, other fields kept (lookv)
  await p.click('[data-ovktp="cap"][data-v="22"]'); await p.waitForTimeout(700);
  let c = await last(p); assert.equal(c.pieces.cap.hold, 22); assert.equal(c.pieces.cap.where, 'board'); assert.equal(c.lookv, 1);
  assert.equal(JSON.parse(await p.evaluate(() => localStorage.getItem('yagobi.ovtime'))).cap, 22); ok('길게: pieces.cap.hold 22 saved + mirror');
  // 5 the board's time is pieces.board.rot; the slider saves on release, inside its limits
  await p.$eval('[data-ovkt="board"]', e => { e.value = '99'; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }); await p.waitForTimeout(700);
  c = await last(p); assert.equal(c.pieces.board.rot, 30); assert.equal(c.pieces.board.hold, undefined); ok('slider: pieces.board.rot, capped at 30');
  // 6 all at once, then first values again (fields removed, not zeroed)
  await p.click('[data-ovkta="0"]'); await p.waitForTimeout(700); c = await last(p);
  assert.deepEqual([c.pieces.board.rot, c.pieces.cap.hold, c.pieces.scorer.hold, c.pieces.goal.hold, c.pieces.notice.hold, c.pieces.mcard.hold], [5, 10, 10, 5, 4, 12]);
  await p.click('[data-ovkta="reset"]'); await p.waitForTimeout(700); c = await last(p);
  assert.ok(!('rot' in c.pieces.board) && !('hold' in c.pieces.cap) && !('hold' in c.pieces.goal)); assert.equal(c.pieces.board.web, true);
  assert.deepEqual(await p.$$eval('.ovk-tm output', a => a.map(x => x.textContent)), ['8초', '15초', '15초', '7초', '6초', '20초']); ok('한 번에 짧게 → 처음 값으로');
  // 7 the picture follows: time labels on the map and the bars
  await p.click('[data-ovktp="goal"][data-v="10"]'); await p.waitForTimeout(100);
  assert.match(await p.$eval('.ovk-pv [data-ovkm="goal"]', e => e.textContent), /10초/); assert.match(await p.$eval('.ovk-tl', e => e.textContent), /골 장면10초/); ok('preview shows the new time at once');
  // 7b ov-set-show-v1: pointing at a control names its piece in the picture (no click), a moment-only piece appears, the time page plays
  await p.hover('[data-ovkt="scorer"]'); await p.waitForTimeout(80);
  assert.equal(await p.$eval('.ovk-map button.hl', e => e.getAttribute('data-ovkm')), 'scorer'); assert.match(await p.$eval('.ovk-tell', e => e.textContent), /득점 카드.*야고비 창.*15초.*득점자/);
  assert.match(await p.$eval('.ovk-map', e => e.className), /play/); assert.match(await p.$eval('.ovk-pv [data-ovkm="goal"]', e => e.getAttribute('style')), /animation:ovkpv-goal/);
  await p.hover('[data-ovkt="notice"]'); await p.waitForTimeout(80); assert.equal(await p.$eval('.ovk-map [data-ovkm="notice"]', e => getComputedStyle(e).display), 'flex');
  await p.hover('[data-ovkt="board"]'); await p.waitForTimeout(80); assert.equal(await p.$eval('.ovk-map [data-ovkm="notice"]', e => getComputedStyle(e).display), 'none');
  await p.click('[data-ovktab="on"]'); await p.waitForTimeout(50); await p.hover('[data-ovkk="info"]'); await p.waitForTimeout(80);
  assert.match(await p.$eval('.ovk-tell', e => e.textContent), /경기 기록.*채팅 위.*xG.*팬 채팅이 켜져 있을 때 채팅 위에 보여요/); assert.doesNotMatch(await p.$eval('.ovk-map', e => e.className), /play/); ok('pointing shows the piece: highlight, what it is, moment pieces, playback on 시간');
  // 8 테마 · 장면: scene language saved as pieces.goal.lang; the style chips are here
  await p.click('[data-ovktab="look"]'); await p.waitForTimeout(50); assert.equal((await p.$$('[data-ovkst]')).length, 4);   // style-4-v1
  await p.click('[data-ovklang="en"]'); await p.waitForTimeout(400); c = await last(p); assert.equal(c.pieces.goal.lang, 'en'); assert.equal(c.pieces.goal.hold, 10); ok('장면 글자 English saved, time kept');
  // 8b ov-set-shop-v1: owned shop themes / scenes are listed and worn through the shop module (stubbed here; the real one is in shop2_test mineWear)
  await p.evaluate(() => { window.worn = []; YG.shop = { __x: {}, open() { window.shopOpened = 1; } };
    YG.mods.shop2 = { mine: cs => Object.fromEntries(cs.map(c => [c, c === 'ovset' ? [{ key: 'ovset.base', name: '먹빛', wear: !worn.length }, { key: 'ovset.terrace', name: '테라스', wear: !!worn.length }] : [{ key: c + '.base', name: '기본', wear: true }]])), wear: k => { worn.push(k); return true; } }; });
  await p.click('[data-ovktab="time"]'); await p.click('[data-ovktab="look"]'); await p.waitForTimeout(50);
  // style-4-v1: the owned theme sits in the style row (base theme = the styles themselves), scenes stay below
  assert.equal((await p.$$('[data-ovkwear]')).length, 5);   // goal-foe-v1: the goal scenes moved to their own picker (goal_foe_test)
  assert.ok(await p.$('.ovk-st [data-ovkwear="ovset.terrace"]')); assert.equal(await p.$('[data-ovkwear="ovset.base"]'), null);
  assert.equal(await p.$eval('[data-ovkst="h"]', e => e.className), 'on');
  await p.click('[data-ovkwear="ovset.terrace"]'); await p.waitForTimeout(50);
  assert.deepEqual(await p.evaluate(() => worn), ['ovset.terrace']); assert.equal(await p.$eval('[data-ovkwear="ovset.terrace"]', e => e.className), 'th on');
  assert.equal(await p.$eval('[data-ovkst="h"]', e => e.className), ''); assert.match(await p.$eval('.ovk-stn', e => e.textContent), /테마를 벗고/);
  await p.click('[data-ovkst="a"]'); await p.waitForTimeout(500); c = await last(p); assert.equal(c.goallook, 'a'); assert.deepEqual(await p.evaluate(() => worn), ['ovset.terrace', 'ovset.base']);
  await p.evaluate(() => { worn.length = 0; }); await p.click('[data-ovktab="time"]'); await p.click('[data-ovktab="look"]'); await p.waitForTimeout(50); assert.equal(await p.$eval('[data-ovkst="a"]', e => e.className), 'on'); ok('상점에서 산 테마 · 장면: listed, worn by the shop module');
  // 9 자리 · 크기: reset button and place choices live here
  await p.click('[data-ovktab="place"]'); await p.waitForTimeout(50); assert.ok(await p.$('[data-ovkrs]')); assert.ok(await p.$('[data-ovkcap="solo"]')); assert.ok(await p.$('[data-ovkpl="scorer"]')); ok('자리 · 크기 page');
  // 10 the page chosen is remembered
  assert.equal(await p.evaluate(() => localStorage.getItem('yagobi.ovcktab')), 'place'); ok('last page remembered');
  await p.close();
  // 11 a small window: menu on top, no picture, 372 wide, nothing spills sideways
  p = await open(900); await p.click('[data-ovktab="time"]'); await p.waitForTimeout(50);
  const w = await p.$eval('.ovk-w', e => [e.getBoundingClientRect().width, e.querySelector('.ovk').scrollWidth - e.querySelector('.ovk').clientWidth]);
  assert.equal(w[0], 372); assert.ok(w[1] <= 0); assert.equal(await p.$eval('.ovk-pv', e => getComputedStyle(e).display), 'block');
  const bt = await p.$eval('.ovk-w', e => e.getBoundingClientRect().bottom); assert.ok(bt <= 720, 'bottom ' + bt); ok('small window: 372 wide, menu on top, picture kept, inside the screen');
  // 12 the web pieces read the times: source contracts
  const im = fs.readFileSync(path.join(live, 'mod-infm.js'), 'utf8'), cb = fs.readFileSync(path.join(live, 'mod-chatboard.js'), 'utf8'), is = fs.readFileSync(path.join(live, 'mod-infmset.js'), 'utf8');
  assert.ok(im.includes("CAP.until = Math.max(at + ovTime('cap', 15, 5, 30) * 1000, now + capRead(txt))")); assert.ok(im.includes("function scorerMs() { return ovTime('scorer', 15, 5, 30) * 1000; }")); assert.ok(!im.includes('SCORER_MS'));
  assert.ok(im.includes("ttl: ovTime('notice', 6, 3, 20)")); assert.ok(im.includes("ttl: ovTime('mcard', 20, 8, 40)")); assert.ok(cb.includes("localStorage.getItem('yagobi.ovtime')")); assert.ok(!/const TURN = 8000/.test(cb));
  assert.ok(is.includes('Number.isInteger(s.hold) && s.hold >= 3 && s.hold <= 20')); ok('pieces read the times (비서 · 골 선수 · 알림 · 경기 카드 · 정보판)');
  // 15 ov-set-real-v1: the piece under the pointer is shown as it really looks (a photograph read once, on demand); the worn concept
  // theme brings its own picture; a piece only FM draws says its picture is an example; 시간 plays the board's two cards in one fixed box
  p = await open(1280);
  await p.evaluate(src => { window.asked = []; YG.loadMod = (name, done) => { asked.push(name); setTimeout(() => { (0, eval)(src[name]); done(); }, 20); }; },
    { ovckart: fs.readFileSync(path.join(live, 'mod-ovckart.js'), 'utf8'), ovtart: fs.readFileSync(path.join(live, 'mod-ovtart.js'), 'utf8') });
  await p.hover('[data-ovkk="board"]'); await p.waitForTimeout(150);
  const base = await p.$eval('.ovk-tell .ovk-pic img', e => e.src); assert.match(base, /^data:image\/webp;base64,/); assert.equal(base, await p.evaluate(() => YG.ovckArt.board));
  await p.hover('[data-ovkk="on"]'); await p.waitForTimeout(80); assert.equal(await p.$eval('.ovk-tell .ovk-pic img', e => e.src), await p.evaluate(() => YG.ovckArt.chat));
  assert.match(await p.$eval('.ovk-tell', e => e.textContent), /맨 위에 경기 기록 · 선수 기록이 같이 보여요/);
  await p.hover('[data-ovkk="goal"]'); await p.waitForTimeout(80); assert.match(await p.$eval('.ovk-tell .ovk-pic.sk', e => e.textContent), /그림은 예시예요/);
  await p.evaluate(() => localStorage.setItem('yagobi.ovset', 'arcade')); await p.hover('[data-ovkk="scorer"]'); await p.waitForTimeout(150);
  assert.equal(await p.$eval('.ovk-tell .ovk-pic img', e => e.src), await p.evaluate(() => YG.ovtArt.arcade.ovfjc)); assert.deepEqual(await p.evaluate(() => asked), ['ovckart', 'ovtart']);
  await p.evaluate(() => localStorage.removeItem('yagobi.ovset')); await p.click('[data-ovktab="time"]'); await p.waitForTimeout(80); await p.hover('[data-ovkt="board"]'); await p.waitForTimeout(80);
  assert.equal(await p.$$eval('.ovk-tell .ovk-pic.play img', a => a.length), 2); assert.ok(await p.$('.ovk-tell .ovk-pic .pg'));
  assert.doesNotMatch(await p.$eval('.ovk-pv [data-ovkm="cap"]', e => e.getAttribute('style')), /animation/, 'the 비서 box stays, only its line changes'); ok('real pictures: on demand, theme, example note, fixed boxes on 시간');
  // 16 goal-size-v1: 자리 · 크기 › 가운데 GOAL. Nothing is kept in the config: the size is a one-shot setSize {goal: percent} (read back
  // from sizes.goal), the sample GOAL a one-shot testGoal true / false, 처음 값으로 = resetPlace + resetSize; the picture grows with the slider
  p = await open(1280); await p.click('[data-ovktab="place"]'); await p.waitForTimeout(60);
  assert.equal(await p.$eval('[data-ovkz="goal"]', e => e.value), '120', 'the size FM reports (sizes.goal 1.2)'); assert.equal(await p.$$eval('[data-ovkpl="goal"]', a => a.length), 0);
  await p.$eval('[data-ovkz="goal"]', e => { e.value = 150; e.dispatchEvent(new Event('input', { bubbles: true })); });
  assert.equal(await p.$eval('[data-ovkzo="goal"]', e => e.textContent), '150%'); assert.match(await p.$eval('.ovk-pv [data-ovkm="goal"]', e => e.style.transform), /scale\(1\.2\)/);
  await p.$eval('[data-ovkz="goal"]', e => e.dispatchEvent(new Event('change', { bubbles: true }))); await p.waitForTimeout(300); c = await last(p);
  assert.equal(await p.$eval('[data-ovkz="goal"]', e => e.value), '120', 'what the core kept is shown, not what was asked (sizes.goal read back)');
  assert.deepEqual(c.setSize, { goal: 150 }); assert.ok(!('zoom' in c.pieces.goal)); assert.ok(!c.resetSize); assert.equal(c.pieces.goal.hold, 7); assert.equal(c.lookv, 1);
  await p.click('[data-ovkgz="test"]'); await p.waitForTimeout(300); c = await last(p); assert.equal(c.testGoal, true); assert.ok(!c.setSize, 'one-shot words are not sent twice');
  assert.match(await p.$eval('[data-ovkgz="test"]', e => e.textContent), /끄기/, 'the core says it is up'); await p.click('[data-ovkgz="test"]'); await p.waitForTimeout(300); c = await last(p); assert.equal(c.testGoal, false);
  await p.click('[data-ovkgz="reset"]'); await p.waitForTimeout(300); c = await last(p);
  assert.equal(c.resetPlace, 'goal'); assert.deepEqual(c.resetSize, ['goal']); assert.ok(!('testGoal' in c) && !c.setSize);
  ok('가운데 GOAL: size, sample GOAL on / off, first values');
  // 17 style-4-v1: a style that left moves once to the one it merged into; the chat colour that came with G goes too
  for (const [from, to] of [['g', 'c'], ['d', 'c'], ['f', 'a'], ['b', 'e']]) {
    const q = await open(1280, `cfg.goallook='${from}';` + (from === 'g' ? 'cfg.setchat=true;cfg.gAuto=true;' : '')); await q.waitForTimeout(300); c = await last(q);
    assert.equal(c.goallook, to, from + ' moves to ' + to); assert.equal(c.lookv, 1); assert.equal(c.pieces.goal.hold, 7); if (from === 'g') assert.equal(c.setchat, false);
    await q.click('[data-ovktab="look"]'); await q.waitForTimeout(50); assert.equal(await q.$eval('[data-ovkst="' + to + '"]', e => e.className), 'on'); assert.equal(await q.evaluate(() => posts.length), 1); await q.close();
  }
  const k = await open(1280, "cfg.goallook='c';"); await k.waitForTimeout(300); assert.equal(await k.evaluate(() => posts.length), 0, 'a kept style writes nothing'); await k.close();
  ok('빠진 스타일은 합쳐진 스타일로 한 번 옮겨짐');
  await b.close(); console.log('PASS ov_time ' + n + '/' + n);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
