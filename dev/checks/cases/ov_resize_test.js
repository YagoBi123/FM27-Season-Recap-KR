// st-resize-v1: each stage piece (정보판 · 비서 · 득점 카드) is pulled wider / taller while Alt is held; the size is kept and can be reset.
// usage: node dev/checks/cases/ov_resize_test.js [live dir]
const fs = require('fs'), path = require('path'), assert = require('assert');
const live = path.resolve(process.argv[2] || 'ai/SeasonRecapAI/live');
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 900 } });
  await p.route('http://st.test/', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html class="overlay"><body></body></html>' }));
  await p.goto('http://st.test/');
  await p.evaluate(() => {
    window.sent = [];
    window.YG = { mods: { chatboard: { sync(host) {
      if (!host.firstElementChild) host.innerHTML = '<div id="ovBoard" style="background:#223;color:#fff;padding:10px;border-radius:14px">점유율 58 : 42 · 슈팅 7 : 3 · 유효 슈팅 4 : 1 · 기대 득점 1.21 : 0.34</div>';
      const c = document.getElementById('ovCapS'); if (!c.firstElementChild) c.innerHTML = '<div class="cw"><div class="cs"><div class="bd"><div class="k"><span>비서</span></div><div class="t">상대 왼쪽 수비가 지쳤어요. 오른쪽 윙을 더 써 보세요.</div></div></div></div>';
      const s = document.getElementById('ovScorer'); if (!s.firstElementChild) s.innerHTML = '<div class="cx" style="background:#223;color:#fff;padding:12px;border-radius:14px">⚽ 23′ 김야고 · 시즌 9호 골 · 최근 5경기 4골</div>';
    }, why() { return 'ok'; } } } };
  });
  await p.addScriptTag({ content: fs.readFileSync(path.join(live, 'mod-ovstage.js'), 'utf8') });
  const tick = () => p.evaluate(() => { YG.mods.ovstage.tick({ liveMatch: { match: { live: true, date: 'd', home: 'a', away: 'b' } } }, m => sent.push(m)); });
  const box = id => p.evaluate(i => { const e = document.querySelector(i), r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom }; }, id);
  const pull = async (x, y, dx, dy) => { await p.mouse.move(x, y); await p.mouse.down(); await p.mouse.move(x + dx / 2, y + dy / 2); await p.mouse.move(x + dx, y + dy); await p.mouse.up(); };
  const size = () => p.evaluate(() => JSON.parse(localStorage.getItem('yagobi.stage.size') || '{}'));
  await tick();
  let n = 0; const ok = (name) => console.log('ok ' + (++n) + ' ' + name);

  // 1 without Alt nothing moves and no click zone is named
  const s0 = await box('#ovScorer .cx');
  await pull(s0.r - 4, s0.y + s0.h / 2, 120, 0);
  assert.deepEqual(await size(), {}); assert.ok(!(await p.evaluate(() => sent.some(m => /^ov:hot:\d/.test(m)))));
  ok('no Alt: no pull, no click zone');

  await p.evaluate(() => window.__ovAlt(true));
  assert.ok(await p.evaluate(() => sent.some(m => /^ov:hot:\d/.test(m))));
  // 2 right edge = width only (left edge stays, scale 1)
  await pull(s0.r - 4, s0.y + s0.h / 2, 150, 0);
  let s1 = await box('#ovScorer .cx'), sz = await size();
  assert.ok(Math.abs(s1.w - (s0.w + 150)) <= 2, 'scorer width ' + s0.w + ' → ' + s1.w); assert.ok(Math.abs(s1.x - s0.x) <= 1); assert.equal(sz.scorer[1], 1);
  ok('right edge: wider by the pull, left edge kept');
  // 3 bottom edge = taller (scale up), seen width kept
  await pull(s1.x + s1.w / 2, s1.b - 3, 0, 20);
  let s2 = await box('#ovScorer'); sz = await size();
  assert.ok(sz.scorer[1] > 1.2, 'scale ' + sz.scorer[1]); assert.ok(Math.abs(s2.w - s1.w) <= 2, 'width kept ' + s1.w + ' → ' + s2.w); assert.ok(s2.h > s1.h + 10);
  ok('bottom edge: taller, same width');
  // 4 corner = both, limits hold (scale ≤ 1.6, width ≤ 820)
  await pull(s2.r - 3, s2.b - 3, 900, 600);
  sz = await size(); assert.equal(sz.scorer[1], 1.6); assert.ok(sz.scorer[0] <= 820);
  await pull((await box('#ovScorer')).r - 3, (await box('#ovScorer')).b - 3, -1500, -900);
  sz = await size(); assert.equal(sz.scorer[1], 0.7); assert.ok(sz.scorer[0] >= 210 && sz.scorer[0] / 0.7 >= 300);
  ok('corner: both ways, stops at scale 0.7–1.6, never laid out under 300 or seen over 820');
  // 5 the middle still moves the piece and keeps its size
  const m0 = await box('#ovScorer'); await pull(m0.x + m0.w / 2, m0.y + m0.h / 2, 200, 100);
  const m1 = await box('#ovScorer'); assert.ok(Math.abs(m1.x - m0.x - 200) <= 2 && Math.abs(m1.y - m0.y - 100) <= 2); assert.ok(Math.abs(m1.w - m0.w) <= 1);
  ok('middle: moves, size kept');
  // 6 the centred board grows on both sides; the outline sent to the window follows
  const b0 = await box('#ovBoard'); await pull(b0.r - 3, b0.y + b0.h / 2, 60, 0);
  const b1 = await box('#ovBoard'); assert.ok(Math.abs(b1.w - b0.w - 120) <= 3, 'board ' + b0.w + ' → ' + b1.w); assert.ok(Math.abs((b1.x + b1.r) - (b0.x + b0.r)) <= 3);
  const shape = await p.evaluate(() => sent.filter(m => m.indexOf('ov:shape:') === 0).pop());
  assert.ok(shape.includes(',' + Math.ceil(b1.w) + ','), shape);
  ok('board: grows from its centre, outline follows');
  // 7 caption: width pull, text never cut (no overflow)
  const c0 = await box('#ovCapS'); await pull(c0.r - 3, c0.y + c0.h / 2, -200, 0);
  assert.ok(await p.evaluate(() => { const t = document.querySelector('#ovCapS .t'); return t.scrollWidth <= t.clientWidth + 1; }));
  ok('caption: narrower, words wrap inside');
  // 8 pieces stay inside the page at every size
  for (const id of ['#stBoard', '#ovCapS', '#ovScorer']) { const r = await box(id); assert.ok(r.x >= 0 && r.y >= 0 && r.r <= 1601 && r.b <= 901, id + ' ' + JSON.stringify(r)); }
  ok('all pieces inside the page');
  // 9 reset from the settings window (another window removes the key) → first sizes again
  await p.evaluate(() => { localStorage.removeItem('yagobi.stage.size'); window.dispatchEvent(new StorageEvent('storage', { key: 'yagobi.stage.size' })); });
  const s9 = await box('#ovScorer .cx'); assert.ok(Math.abs(s9.w - s0.w) <= 1, 'back to ' + s0.w + ', got ' + s9.w);
  assert.equal(await p.evaluate(() => document.getElementById('ovScorer').style.transform), '');
  ok('reset: first size again');
  // 10 Alt released: click zones gone
  await p.evaluate(() => window.__ovAlt(false));
  assert.equal(await p.evaluate(() => sent.filter(m => m.indexOf('ov:hot:') === 0).pop()), 'ov:hot:');
  ok('Alt up: every click back to FM');
  // see-v1: one opacity for the window, told only when it changes; whole while Alt is held
  const see = v => p.evaluate(v => { sent.length = 0; v ? localStorage.setItem('yagobi.stage.op', v) : localStorage.removeItem('yagobi.stage.op'); for (let i = 0; i < 3; i++) window.dispatchEvent(new StorageEvent('storage', { key: 'yagobi.stage.op' })); return sent.filter(m => /^ov:op:/.test(m)).join(); }, v);
  assert.equal(await see('60'), 'ov:op:60'); assert.equal(await see('5'), 'ov:op:40'); assert.equal(await see(''), 'ov:op:100'); assert.equal(await see(''), ''); ok('투명도 of the window: once per change, 40 to 100');
  // 11 settings: one button puts places and sizes back, in the window pieces and (resetSize) inside FM
  const ck = fs.readFileSync(path.join(live, 'mod-ovck.js'), 'utf8');
  assert.ok(ck.includes("stageDel(['yagobi.stage.pos', 'yagobi.stage.size']); if (canFm()) schedule({ rsz: true }, true);"));
  assert.ok(ck.includes("payload.resetSize = ['board', 'cap', 'info', 'pp', 'goal', 'scorer', 'subcard', 'pktrack'].concat(MO_ID);") && ck.includes("payload.resetPlace = payload.resetSize.concat('quick', 'cast');")); assert.ok(ck.includes('↺ 처음 자리 · 크기'));
  ok('settings: 처음 자리 · 크기 clears the saved size and asks FM to reset its pieces');
  await b.close(); console.log('PASS ov_resize ' + n + '/' + n);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
