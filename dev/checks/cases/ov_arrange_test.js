// arrange-v1 '배치 바꾸기': one button in the settings, frames on the web pieces without Alt, the fan chat's own move mode with size buttons,
// and one end for all of them. usage: node dev/checks/cases/ov_arrange_test.js [live dir] [port] [shot dir]
const fs = require('fs'), path = require('path'), assert = require('assert'), cp = require('child_process'), os = require('os');
const live = path.resolve(process.argv[2] || 'ai/SeasonRecapAI/live'), PORT = +(process.argv[3] || 27451), SHOT = process.argv[4] || '';
const { chromium } = require('playwright');
const src = f => fs.readFileSync(path.join(live, f), 'utf8'), KEY = 'yagobi.arrange';
let n = 0; const ok = s => console.log('ok ' + (++n) + ' ' + s);
const SET = `<!doctype html><html><body><button id="b" style="position:fixed;right:10px;top:4px">o</button><script>
window.chrome={webview:{postMessage(){}}};window.posts=[];window.moved=0;window.FMON=true;
const cfg=()=>({on:FMON,goallook:'h',lookv:1,pieces:{board:{on:FMON},goal:{on:FMON},scorer:{on:FMON}},ui:{quick:true}});
window.fetch=(u,o)=>Promise.resolve({ok:true,json:()=>{if(o&&o.method==='POST'){posts.push(JSON.parse(o.body));return Promise.resolve({ok:true,moved:[]});}return Promise.resolve(Object.assign({moved:[],sizes:{},arrangeUp:true},cfg()));}});
const web={on:true};window.YG={mods:{},ovck:{rows:['on'],lines:()=>8,is:k=>!!web[k],set:(k,v)=>{web[k]=v},count:()=>1,allOff(){},back(){},flash(){},cur:()=>'m',opt(){},reset(){},moveAll(){moved++},prev:()=>null,settings(){}}};
</script></body></html>`;
(async () => {
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: SHOT ? 2 : 1 });
  await ctx.route('http://ar.test/set', r => r.fulfill({ contentType: 'text/html', body: SET }));
  await ctx.route('http://ar.test/st', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html class="overlay"><body></body></html>' }));
  // the stage window, open the whole time
  const st = await ctx.newPage(); await st.goto('http://ar.test/st');
  await st.evaluate(() => { window.sent = []; window.YG = { mods: { chatboard: { sync(h) { if (!h.firstElementChild) h.innerHTML = '<div id="ovBoard" style="background:#223;color:#fff;padding:20px">정보판</div>'; }, why() { return 'ok'; } } } }; });
  await st.addScriptTag({ content: src('mod-ovstage.js') });
  const tick = () => st.evaluate(() => YG.mods.ovstage.tick({ liveMatch: { match: { live: true, date: 'd', home: 'a', away: 'b' } } }, m => sent.push(m)));
  const framed = () => st.evaluate(() => document.getElementById('stRoot').classList.contains('alt')), hot = () => st.evaluate(() => sent.filter(m => m.startsWith('ov:hot:')).pop());
  await tick(); assert.equal(await framed(), false);
  // the settings
  const p = await ctx.newPage(); await p.goto('http://ar.test/set'); await p.addScriptTag({ content: src('mod-ovck.js') });
  await p.evaluate(src => { YG.loadMod = (name, done) => { if (src[name] && !YG.mods[name]) (0, eval)(src[name]); if (src[name] && done) done(); }; }, { ovstudio: src('mod-ovstudio.js') });
  const openSet = async () => { await p.evaluate(() => YG.mods.ovck.toggleMc(document.getElementById('b'))); await p.waitForTimeout(300); await p.click('[data-ovstab="place"]'); await p.waitForSelector('.ovs [data-ovkar]'); };
  await openSet();
  assert.match(await p.textContent('[data-ovkar]'), /배치 바꾸기/); assert.ok(await p.$('[data-ovsfirst]'));
  if (SHOT) await p.screenshot({ path: path.join(SHOT, 'set-1280.png') });
  for (const w of [960, 1920]) { await p.setViewportSize({ width: w, height: w === 960 ? 540 : 1080 }); await p.waitForTimeout(80);
    const r = await p.$eval('[data-ovkar]', e => { const q = e.getBoundingClientRect(); return [q.left >= 0, q.right <= innerWidth, e.scrollWidth <= e.clientWidth + 1]; }); assert.deepEqual(r, [true, true, true], w + ' ' + r); }
  await p.setViewportSize({ width: 1280, height: 720 }); ok('the button is whole at 960, 1280 and 1920');
  await p.click('[data-ovkar]'); await p.waitForTimeout(400);
  assert.deepEqual(await p.evaluate(() => posts[posts.length - 1]), {arrange:true}); assert.equal(await p.evaluate(() => moved), 0); ok('one press: the FM tray is asked, without opening the old move-all bar');
  assert.equal(await framed(), true); assert.match(await hot(), /ov:hot:\d/); ok('web pieces: frames and mouse without Alt');
  await st.evaluate(() => { __ovAlt(true); __ovAlt(false); }); assert.equal(await framed(), true); ok('letting go of Alt does not end it');
  const m0 = await st.$eval('#ovBoard', e => e.getBoundingClientRect().left); await st.mouse.move(m0 + 60, 25); await st.mouse.down(); await st.mouse.move(m0 + 200, 200); await st.mouse.up();
  assert.ok(await st.evaluate(() => JSON.parse(localStorage.getItem('yagobi.stage.pos')).board[1] > .1)); ok('a web piece is pulled');
  await openSet(); assert.match(await p.textContent('[data-ovkar]'), /다 됐어요/); await p.click('[data-ovkar]'); await p.waitForTimeout(400);
  assert.equal((await p.evaluate(() => posts[posts.length - 1])).arrange, false); assert.equal(await framed(), false); assert.equal(await hot(), 'ov:hot:'); ok('the same button ends it everywhere');
  assert.ok((await p.evaluate(() => posts)).every(x => !('arrangeUp' in x))); ok('the report is never posted back');
  await st.evaluate(k => localStorage.setItem(k, String(Date.now() - 299000)), KEY); await tick(); await st.evaluate(() => __ovAlt(false)); assert.equal(await framed(), true);
  await st.waitForTimeout(1300); await tick(); assert.equal(await framed(), false); ok('left alone it ends after five minutes');
  await st.evaluate(k => localStorage.removeItem(k), KEY);
  // The tray is also how disabled FM pieces are re-enabled.
  await p.evaluate(() => { FMON = false; posts.length = 0; }); await p.reload(); await p.evaluate(() => { FMON = false; }); await p.addScriptTag({ content: src('mod-ovck.js') }); await p.evaluate(src => { YG.loadMod = (name, done) => { if (src[name] && !YG.mods[name]) (0, eval)(src[name]); if (src[name] && done) done(); }; }, { ovstudio: src('mod-ovstudio.js') });
  await openSet(); await p.click('[data-ovkar]'); await p.waitForTimeout(400); assert.ok((await p.evaluate(() => posts)).some(x => x.arrange)); assert.equal(await p.evaluate(() => moved), 0); ok('all FM pieces off: still opens the shared tray');
  await ctx.close();

  // the fan chat window on the mock server
  const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'arr-')), U = 'http://127.0.0.1:' + PORT, errs = [];
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 8, start: 64, date: '2029-04-21', opp: '옥스포드' }));
  const srv = cp.spawn('python3', [path.resolve(__dirname, '../../perf/mock/srv.py'), String(PORT), live, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: path.resolve(__dirname, '../../livetest/live_desk8_bfd.json') }) });
  try {
    for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await new Promise(r => setTimeout(r, 250)); }
    const c2 = await b.newContext({ viewport: { width: 480, height: 420 }, deviceScaleFactor: SHOT ? 2 : 1 }), c = await c2.newPage(); c.on('pageerror', e => errs.push(String(e)));
    let up = true; const asked = [];
    await c.route('**/api/infm/config', r => { if (r.request().method() === 'POST') { asked.push(r.request().postDataJSON()); up = false; } return r.fulfill({ json: { on: true, moved: [], sizes: {}, arrangeUp: up } }); });
    await c.addInitScript(() => { window.__sent = []; window.chrome = window.chrome || {}; window.chrome.webview = { postMessage: m => __sent.push(m), addEventListener() { } }; window.__ovAll = 1; window.__ovGrip = 1; window.__ovBar = 1; if (!sessionStorage.i) { sessionStorage.i = 1; localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true })); } });
    await c.goto(U + '/?overlay=1'); await c.waitForTimeout(4000);
    await c.evaluate(k => { localStorage.setItem(k, String(Date.now())); __ovMove(true); }, KEY); await c.waitForSelector('[data-ovsz="1"]', { timeout: 8000 });
    const bar = await c.$eval('.ov-move', e => { const q = e.getBoundingClientRect(); return { right: Math.max(...[...e.querySelectorAll('button,span')].map(x => x.getBoundingClientRect().right)), w: innerWidth, h: q.height }; });
    if (SHOT) await c.screenshot({ path: path.join(SHOT, 'chat-bar.png') });
    assert.ok(bar.right <= bar.w, JSON.stringify(bar)); assert.ok(bar.h < 90, JSON.stringify(bar)); ok('fan chat: size buttons in its bar, nothing cut (' + Math.round(bar.h) + 'px)');
    await c.click('[data-ovsz="1"]'); await c.click('[data-ovsz="1"]'); await c.click('[data-ovsz="-1"]'); await c.waitForTimeout(100);
    assert.equal(await c.evaluate(() => __sent.filter(m => m.startsWith('ov:zoom:')).pop()), 'ov:zoom:110'); assert.equal(await c.evaluate(() => JSON.parse(localStorage.getItem('yagobi.ovzoom')).chat), 1.1); ok('fan chat: + + − = 110 %, kept');
    await c.click('[data-ovdone]'); await c.waitForTimeout(500);
    assert.deepEqual(asked, [{ arrange: false }]); assert.equal(await c.evaluate(k => localStorage.getItem(k), KEY), null); ok('모두 완료 in the chat ends FM\'s too');
    // FM ended it: the key goes away in another window
    await c.evaluate(k => { __ovMoved(0, 0, 0); localStorage.setItem(k, '1'); __ovMove(true); __sent.length = 0; }, KEY); const o = await c2.newPage(); await o.goto(U + '/api/version'); await o.evaluate(k => localStorage.removeItem(k), KEY); await c.waitForTimeout(400);
    assert.ok(await c.evaluate(() => __sent.includes('ov:alldone'))); assert.equal(asked.length, 1); ok('다 됐어요 in FM ends the chat\'s move mode');
    assert.deepEqual(errs, []); ok('no page errors');
  } finally { srv.kill(); }
  await b.close(); console.log('PASS ov_arrange ' + n + '/' + n);
})().catch(e => { console.log('FAIL ' + e.message + '\n' + (e.stack || '').split('\n')[1]); process.exit(1); });
