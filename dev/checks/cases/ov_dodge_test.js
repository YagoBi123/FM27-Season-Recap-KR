// dodge-v1: a stage piece (정보판 · 비서 · 득점 카드) that would lie on another piece, on the fan chat window or on FM's GOAL scene stands in the
// nearest free spot and goes back later; the saved places never change. Sizes: FM at 1366×768, 1080p, 1200p and 1440p as the page sees them.
// usage: node dev/checks/cases/ov_dodge_test.js [live dir]
const fs = require('fs'), path = require('path'), assert = require('assert');
const live = path.resolve(process.argv[2] || 'ai/SeasonRecapAI/live');
const { chromium } = require('playwright');
const SIZES = [[1707, 960], [1920, 1080], [2048, 1152], [1920, 1200], [2560, 1440]], G = '|g';
let n = 0; const ok = name => console.log('ok ' + (++n) + ' ' + name);
const cut = (a, b) => Math.min(a.r, b.r) - Math.max(a.x, b.x) > 2 && Math.min(a.b, b.b) - Math.max(a.y, b.y) > 2;
const R = (x, y, r, b) => ({ x, y, r, b });
async function open(b, W, H) {
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.route('http://st.test/', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><html class="overlay"><body></body></html>' }));
  await p.goto('http://st.test/');
  await p.evaluate(() => {
    let off = 0; const real = Date.now.bind(Date); Date.now = () => real() + off; window.skip = ms => { off += ms; };
    window.sent = []; window.cap = true; window.card = true; window.score = [0, 0];
    window.YG = { mods: { chatboard: { sync(host) {
      if (!host.firstElementChild) host.innerHTML = '<div id="ovBoard" style="background:#223;height:106px"></div>';
      document.getElementById('ovCapS').innerHTML = cap ? '<div class="cw"><div class="cs"><div class="ph"></div><div class="pn"><div class="bd"><div class="t">한 줄</div></div></div></div></div>' : '';
      document.getElementById('ovScorer').innerHTML = card ? '<div class="cx" style="background:#223;width:550px;height:239px"></div>' : '';
    }, why() { return 'ok'; } } } };
  });
  await p.addScriptTag({ content: fs.readFileSync(path.join(live, 'mod-ovstage.js'), 'utf8') });
  p.tick = ms => p.evaluate(ms => { skip(ms || 0); YG.mods.ovstage.tick({ liveMatch: { match: { live: true, date: 'd', home: 'a', away: 'b', hs: score[0], as: score[1] } } }, m => sent.push(m)); }, ms);
  p.box = id => p.evaluate(i => { const r = document.querySelector(i).getBoundingClientRect(); return { x: r.left, y: r.top, r: r.right, b: r.bottom }; }, id);
  p.all = async () => ({ board: await p.box('#ovBoard'), scorer: await p.box('#ovScorer'), cap: await p.box('#ovCapS') });
  p.set = (k, v) => p.evaluate(a => a[1] == null ? localStorage.removeItem(a[0]) : localStorage.setItem(a[0], a[1]), [k, v]);
  return p;
}
const free = (o, what) => { const k = Object.keys(o); k.forEach((a, i) => k.slice(i + 1).forEach(c => assert.ok(!cut(o[a], o[c]), what + ': ' + a + ' on ' + c + ' ' + JSON.stringify(o)))); };
const ui = (W, H) => [R(0, 0, .177 * W, .055 * H), R(.655 * W, 0, W, .055 * H), R(.1 * W, .815 * H, .9 * W, H)];
(async () => {
  const b = await chromium.launch();
  await Promise.all(SIZES.map(async ([W, H]) => {
    const at = W + '×' + H, p = await open(b, W, H);
    await p.set('yagobi.stage.want', '1' + G);
    await p.tick(); let o = await p.all(); free(o, at);
    for (const k in o) assert.ok(o[k].x >= 0 && o[k].y >= 0 && o[k].r <= W && o[k].b <= H, at + ' inside ' + k);
    const first = o;
    // a big caption dragged onto the middle: GOAL comes, it steps aside, never onto FM's own buttons; then it goes home
    await p.set('yagobi.stage.pos', JSON.stringify({ cap: [0.5, 0.5] })); await p.tick(); const home = (await p.all()).cap;
    await p.evaluate(() => { score = [1, 0]; }); await p.tick(1000); o = await p.all(); free(o, at + ' goal');
    const goal = R(W * .25, H * .37, W * .75, H * .63);
    assert.ok(!cut(o.cap, goal), at + ' cap off GOAL ' + JSON.stringify(o.cap)); ui(W, H).forEach(u => assert.ok(!cut(o.cap, u), at + ' cap on FM buttons'));
    const aside = o.cap; await p.tick(1000); assert.deepEqual((await p.all()).cap, aside, at + ' stays put while aside');
    await p.tick(8000); assert.deepEqual((await p.all()).cap, aside, at + ' waits a moment'); await p.tick(1300);
    assert.deepEqual((await p.all()).cap, home, at + ' back home');
    assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.getItem('yagobi.stage.pos'))), { cap: [0.5, 0.5] });
    // chat window over the caption
    await p.evaluate(() => __ovChat('0.45,0.4,0.3,0.45')); o = await p.all(); free({ ...o, chat: R(.45 * W, .4 * H, .75 * W, .85 * H) }, at + ' chat');
    await p.evaluate(() => __ovChat('')); await p.tick(10); await p.tick(1300); assert.deepEqual((await p.all()).cap, home);
    // Alt: own places; off: own places
    await p.evaluate(() => __ovChat('0.45,0.4,0.3,0.45')); await p.evaluate(() => __ovAlt(true)); assert.deepEqual((await p.all()).cap.x, home.x);
    await p.evaluate(() => __ovAlt(false)); assert.ok(cut(home, R(.45 * W, .4 * H, .75 * W, .85 * H)) && !cut((await p.all()).cap, R(.45 * W, .4 * H, .75 * W, .85 * H)));
    await p.set('yagobi.stage.dodge', 'off'); await p.tick(); assert.deepEqual((await p.all()).cap, home);
    await p.set('yagobi.stage.dodge', null); await p.evaluate(() => __ovChat(''));
    // half-time: pieces under FM's bar and still apart
    await p.set('yagobi.stage.want', '1' + G + '|ht'); await p.set('yagobi.stage.pos', null); await p.tick(); await p.tick(1300); o = await p.all(); free(o, at + ' ht');
    for (const k in o) assert.ok(o[k].y >= .057 * H - 1, at + ' ht ' + k);
    // free-place-v1: put into a corner by hand, a piece stays there, in the break too
    await p.set('yagobi.stage.goal', 'moved');
    for (const pos of [{ board: [1, 0], cap: [0, 1] }, { board: [0, 0], cap: [1, 1] }]) for (const w of ['1|g|ht', '1|g']) {
      await p.set('yagobi.stage.pos', JSON.stringify(pos)); await p.set('yagobi.stage.want', w); await p.tick(); await p.tick(1300); await p.tick(1300); o = await p.all();
      assert.ok(o.board.y < 1 && (pos.board[0] ? Math.abs(o.board.r - W) < 2 : o.board.x < 1), at + ' board corner ' + w + JSON.stringify(o.board));
      assert.ok(Math.abs(o.cap.b - H) < 2 && (pos.cap[0] ? Math.abs(o.cap.r - W) < 2 : o.cap.x < 1), at + ' cap corner ' + w + JSON.stringify(o.cap));
    }
    await p.set('yagobi.stage.goal', null);
    // GOAL scene switched off, or moved by the user: nothing moves on a goal
    await p.set('yagobi.stage.pos', JSON.stringify({ cap: [0.5, 0.5] })); await p.set('yagobi.stage.want', '1'); await p.evaluate(() => { score = [2, 0]; }); await p.tick(20000); await p.tick(1300); assert.deepEqual((await p.all()).cap, home);
    await p.set('yagobi.stage.want', '1|g'); await p.set('yagobi.stage.goal', 'moved'); await p.evaluate(() => { score = [3, 0]; }); await p.tick(1000); assert.deepEqual((await p.all()).cap, home);
    // a goal taken back does not start it
    await p.set('yagobi.stage.goal', null); await p.tick(20000); await p.evaluate(() => { score = [2, 0]; }); await p.tick(1000); assert.deepEqual((await p.all()).cap, home);
    // no room anywhere: own place
    await p.evaluate(() => __ovChat('0,0,1,1')); assert.deepEqual((await p.all()).cap, home);
    ok(at + ' · card ' + Math.round(first.scorer.x) + ',' + Math.round(first.scorer.y) + ' · board ' + Math.round(first.board.x) + ',' + Math.round(first.board.y) + ' · goal: cap ' + Math.round(home.x) + ',' + Math.round(home.y) + ' → ' + Math.round(aside.x) + ',' + Math.round(aside.y));
  }));
  await b.close(); console.log('PASS ov_dodge ' + n + '/' + SIZES.length);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
