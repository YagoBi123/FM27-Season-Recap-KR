#!/usr/bin/env node
// zoom-btn-v1: 🔍 화면 크기 (button, Ctrl + / − / 0, Ctrl + wheel). The page posts "zoom:N"; this test resizes the view like WebView2's ZoomFactor does.
//   python3 dev/perf/mock/srv.py 27031 ai/SeasonRecapAI/live /tmp/run &   then   node dev/checks/zoom_btn.cjs [port]
const { chromium } = require('playwright'), assert = require('node:assert/strict');
const PORT = process.argv[2] || 27031, W = 2203, H = 1390;
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: W, height: H } }), p = await c.newPage(), cdp = await c.newCDPSession(p), errs = [];
  let z = 100; p.on('pageerror', e => errs.push(e.message));
  const fit = () => cdp.send('Emulation.setDeviceMetricsOverride', { width: Math.round(W * 100 / z), height: Math.round(H * 100 / z), deviceScaleFactor: z / 100, mobile: false });
  await c.exposeFunction('__host', async m => { const x = /^zoom:(\d+)$/.exec(m); if (x && +x[1] !== z) { z = +x[1]; await fit(); } });
  await p.addInitScript(() => { window.__yagobiZoom = window.__yagobiZoomWide = window.__yagobiShell = true; window.chrome = window.chrome || {}; window.chrome.webview = { postMessage: m => window.__host(String(m)), addEventListener() { }, removeEventListener() { } }; });
  const at = async () => { await p.waitForTimeout(450); return p.evaluate(() => { const px = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.x * devicePixelRatio), Math.round(r.width * devicePixelRatio)]; }; return { saved: localStorage.getItem('yagobi.zoom'), over: document.documentElement.scrollWidth - innerWidth, page: px('.layout'), top: px('header.top'), pop: px('#zmPop') }; }); };
  const key = async k => { await p.keyboard.press('Control+' + k); return at(); };
  await p.goto(`http://127.0.0.1:${PORT}/`); await p.waitForTimeout(3000);
  let s = await at(); assert.deepEqual(s.page, [0, W], '100% fills the window');
  await p.click('#zmBtn'); const first = (await at()).pop; assert(first, 'the bar opens');
  await p.click('#zmPop [data-zm="-"]'); await p.click('#zmPop [data-zm="-"]'); s = await at();
  assert.equal(s.saved, '80'); assert(Math.abs(s.page[1] - W * .8) < 4 && Math.abs(s.page[0] - W * .1) < 4, '80%: same page, smaller, in the middle ' + s.page); assert.deepEqual(s.page, s.top); assert.equal(s.over, 0);
  assert(Math.abs(s.pop[0] - first[0]) < 4 && Math.abs(s.pop[1] - first[1]) < 4, 'the bar stays under the pointer');
  await p.click('#zmPop .rs'); s = await at(); assert.equal(s.saved, '100'); assert.deepEqual(s.page, [0, W]);
  await p.mouse.click(900, 1380); assert.equal((await at()).pop, null, 'a click outside closes it');
  s = await key('='); assert.equal(s.saved, '110'); s = await key('0'); assert.equal(s.saved, '100'); s = await key('-'); assert.equal(s.saved, '90');
  await p.waitForTimeout(1900); assert.equal((await at()).pop, null, 'after a key the bar goes away by itself');
  await p.keyboard.down('Control'); await p.mouse.wheel(0, 100); await p.keyboard.up('Control'); s = await at(); assert.equal(s.saved, '80', 'Ctrl + wheel');
  for (let i = 0; i < 8; i++) s = await key('-'); assert.equal(s.saved, '50'); assert.equal(s.over, 0);
  await p.reload(); await p.waitForTimeout(2500); assert.equal(z, 50, 'kept after a restart');
  assert.deepEqual(errs, []); console.log('zoom_btn: ok'); await b.close();
})().catch(e => { console.error(e.message); process.exit(1); });
