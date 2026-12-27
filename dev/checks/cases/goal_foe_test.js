// goal-foe-v1 (jacob 12-24 22:42 KST): our goals and goals against are picked apart, in the settings page, in the 👁 window and in the coin shop.
// usage: node dev/checks/cases/goal_foe_test.js [repo root]   SHOT=<folder> also saves pictures
'use strict';
const { chromium } = require('playwright'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || path.join(__dirname, '../../..')), shot = process.env.SHOT;
const eds = ['ai/SeasonRecapAI', 'basic/SeasonRecap'], read = (ed, f) => fs.readFileSync(path.join(root, ed, f), 'utf8');
for (const f of ['live/mod-goalpick.js', 'live/mod-goalfx.js', 'live/mod-infmset.js', 'live/mod-ovck.js', 'live/mod-shop2.js', 'src/SeasonReview/ReportPanel.InFmGoalFoe.cs', 'src/SeasonReview/ReportPanel.InFmGoalFx.cs', 'src/SeasonReview/BoardArt.Line.cs'])
  assert.equal(read(eds[0], f), read(eds[1], f), f + ' differs between the editions');
for (const ed of eds) {   // the switch each side reads, and that both sides know the same scenes
  const goal = read(ed, 'src/SeasonReview/ReportPanel.InFmGoal.cs'), fx = read(ed, 'src/SeasonReview/GoalFxArt.cs'), pick = read(ed, 'live/mod-goalpick.js');
  assert(/GetBool\("goal", "ours", true\)/.test(goal) && /theirs \? _goalTheirs : _goalOurs/.test(goal) && /GetStr\("goal", "against", "line"\)/.test(read(ed, 'src/SeasonReview/ReportPanel.InFmGoalFoe.cs')));
  const ids = /Ids\s*=[^{]*\{([^}]+)\}/.exec(fx)[1].match(/"(\w+)"/g).map(x => x.slice(1, -1)).sort(), web = /var FX = \/\^\(([^)]+)\)/.exec(pick)[1].split('|').filter(x => !x.includes('\\')).sort();
  assert.deepEqual(web, ids, 'the scenes FM knows');
}
const live = path.join(root, eds[0], 'live'), W = 1000;
async function open(b, opts) {
  const p = await b.newPage({ viewport: { width: opts.w || 1280, height: opts.h || 900 }, deviceScaleFactor: +process.env.DPR || 1, locale: 'ko-KR' });
  const css = opts.shop || opts.app ? '<link rel="stylesheet" href="/app.css">' : '';
  await p.route('**/*', r => {
    const u = new URL(r.request().url()), n = u.pathname.slice(1);
    if (u.origin !== 'http://goal.test') return r.abort();
    if (!n) return r.fulfill({ contentType: 'text/html; charset=utf-8', body: '<!doctype html><html lang="ko"><head><meta charset="utf-8">' + css + '</head><body class="v6" style="margin:0"><main id="main" class="st-infmset" style="padding:16px"></main><button id="b" style="position:fixed;right:10px;top:4px">o</button></body></html>' });
    const f = /\.bin$/.test(n) ? path.join(live, '../infm', n) : path.join(live, n);
    return fs.existsSync(f) && !n.includes('/') ? r.fulfill({ path: f }) : r.fulfill({ status: 404, body: '' });
  });
  await p.addInitScript(({ own, eq, cfg }) => {
    const d = { career: 'C|1', club: 'Bradford City', season: '2027/28', gameDate: '2027-10-20', color: '#1b4fc0', color2: '#f4b540', squad: [], recent: [], next: [], table: [], liveMatch: { match: { live: false } } };
    window.errs = []; window.posts = []; window.cfg = cfg;
    const paid = {}; own.forEach((k, i) => { paid[k] = [2000000, 10 + i]; });
    localStorage.setItem('yagobi.fanclub.C|1', JSON.stringify({ fans: {}, shop: { v2: 1, v3: 1, earned: 90000000, spent: 9000000, own: Object.fromEntries(own.map(k => [k, 1])), paid, eq, wish: {}, log: [], sea: {} } }));
    window.fetch = (f => (u, o) => { if (!/\/api\/infm\/config/.test(u)) return f(u, o);
      if (window.offline) return Promise.reject(Error('off'));
      if (o && o.method === 'POST') { const x = JSON.parse(o.body); window.posts.push(x); window.cfg = JSON.parse(o.body); }
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(Object.assign({ ok: true, moved: [], sizes: {} }, { cfg: JSON.parse(JSON.stringify(window.cfg)) })) }); })(window.fetch);
    window.chrome = { webview: { postMessage() { } } };
    const M = {};
    function loadMod(n, done, failed) { if (M[n] === true) { done && done(); return true; } if (!M[n]) { M[n] = []; const s = document.createElement('script'); s.src = '/mod-' + n + '.js'; s.onload = () => { const q = M[n]; M[n] = true; q.forEach(x => x[0] && x[0]()); }; s.onerror = () => { const q = M[n]; delete M[n]; q.forEach(x => x[1] && x[1]()); }; document.head.appendChild(s); } M[n].push([done, failed]); return false; }
    const web = { on: true };
    window.YG = { state: { data: d }, mods: {}, loadMod, ourCast: () => ({ id: '', gk: 'GK', men: [9, 8, 18, 14, 11].map(no => ({ real: false, full: 'P', n: 'P', no, g: 0, a: 0 })) }), jos: (w, a, b) => w + b, careerKey: (d, w) => 'yagobi.' + w + '.' + d.career, records: { get: k => localStorage.getItem(k), set: (k, r) => { localStorage.setItem(k, r); return true; } },
      loadJson: (k, f) => { try { return JSON.parse(localStorage.getItem(k)) ?? f; } catch { return f; } }, saveJson: (k, v) => { localStorage.setItem(k, JSON.stringify(v)); return true; },
      esc: s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]), num: n => String(n), toast() { }, onNote() { }, diag: (k, e) => errs.push(k + e), rerender() { },
      ovck: { rows: ['on'], lines: () => 8, is: k => !!web[k], set: (k, v) => { web[k] = v; }, count: () => 1, allOff() { }, back() { }, flash() { }, cur: () => 'm', opt() { }, reset() { }, moveAll() { }, prev: () => null, settings() { } } };
    addEventListener('error', e => errs.push(e.message)); addEventListener('unhandledrejection', e => errs.push(String(e.reason)));
  }, { own: opts.own || [], eq: opts.eq || {}, cfg: opts.cfg });
  await p.goto('http://goal.test/'); return p;
}
const base = goal => ({ on: true, set: 'muk', goallook: 'h', ui: { quick: true }, pieces: { board: { on: true }, goal: Object.assign({ on: true, hold: 7 }, goal), scorer: { on: true }, keep: { me: 1 } }, extra: 5 });
const last = async p => { await p.waitForFunction(() => window.posts.length > (window.seen || 0), null, { timeout: 3000 }); return p.evaluate(() => { window.seen = posts.length; return posts[posts.length - 1]; }); };
const now = p => p.evaluate(() => ['us', 'foe'].map(s => document.querySelector('[data-gpk="' + s + '"].on')?.getAttribute('data-v')));
const fits = async (p, what) => assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('.gpk, .gpk *')].filter(e => { const r = e.getBoundingClientRect(), q = e.closest('.gpk').getBoundingClientRect(); return r.width && !e.closest('svg') && (r.right > q.right + 1 || r.left < q.left - 1 || e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline'); }).map(e => e.outerHTML.slice(0, 90))), [], what);
const OWN = ['ovgoal.crst', 'ovgoal.fcut', 'ovgoal.glass'];
(async () => {
  const b = await chromium.launch(); let n = 0; const ok = s => console.log('ok ' + (++n) + ' ' + s), pic = async (p, f) => { if (shot) await p.screenshot({ path: path.join(shot, f + '.png') }); };
  const settings = async o => { const p = await open(b, o); await p.evaluate(() => YG.loadMod('infmset', () => YG.mods.infmset.mount(document.getElementById('main'), null))); await p.waitForSelector('[data-gpk="foe"][data-v="' + (o.wait || 'crst') + '"]'); await p.waitForTimeout(500); return p; };
  // --- the settings page
  let p = await settings({ own: OWN, eq: { ovgoal: 'crst' }, cfg: base({}), app: 1, w: 1500 });
  assert.deepEqual(await now(p), ['crst', 'line']); assert.equal(await p.locator('[data-ifs="pbool"][data-k="goal.theirs"]').count(), 0); await fits(p, 'settings 1500'); await pic(p, 'set-1500'); ok('an old profile: ours as worn, goals against = the thin line');
  await p.click('[data-gpk="foe"][data-v="club"]'); let c = await last(p);
  assert.deepEqual([c.pieces.goal.against, c.pieces.goal.theirs !== false, c.pieces.goal.on, c.pieces.keep.me, c.extra, c.pieces.goal.hold], ['club', true, true, 1, 5, 7]); assert.deepEqual(await now(p), ['crst', 'club']); ok('a pick is saved, unknown fields stay');
  await p.click('[data-gpk="foe"][data-v="fcut"]'); c = await last(p); assert.equal(c.pieces.goal.against, 'fcut'); assert.deepEqual(await now(p), ['crst', 'fcut']);
  await p.click('[data-gpk="us"][data-v="glass"]'); await p.waitForTimeout(400); assert.deepEqual(await now(p), ['glass', 'fcut']); assert.match(await p.evaluate(() => localStorage.getItem('yagobi.ovparts')), /ovgoal-glass/); ok('two different shop scenes at once');
  await p.click('[data-gpk="us"][data-v="off"]'); c = await last(p); assert.deepEqual([c.pieces.goal.on, c.pieces.goal.ours, c.pieces.goal.theirs !== false], [true, false, true]); assert.deepEqual(await now(p), ['off', 'fcut']);
  await p.click('[data-gpk="foe"][data-v="off"]'); c = await last(p); assert.deepEqual([c.pieces.goal.on, c.pieces.goal.ours, c.pieces.scorer.theirs], [false, true, false]); assert.deepEqual(await now(p), ['off', 'off']);
  await p.click('[data-gpk="us"][data-v="base"]'); c = await last(p); assert.deepEqual([c.pieces.goal.on, c.pieces.goal.ours, c.pieces.goal.theirs], [true, true, false]); await p.waitForTimeout(300); assert.deepEqual(await now(p), ['base', 'off']); ok('off per side, both off = the piece is off, the first pick wakes only its side');
  await p.click('[data-gpk="foe"][data-v="fcut"]'); await last(p); await p.click('[data-gpkplay="foe"]'); await p.waitForSelector('.gpk-big canvas'); await p.waitForTimeout(2600); await pic(p, 'set-play'); await fits(p, 'preview'); await p.click('[data-gpkplay="foe"]'); assert.equal(await p.locator('.gpk-big').count(), 0); ok('the large preview opens and closes');
  await p.evaluate(() => YG.mods.infmset.takeGoal({ on: true, ours: true, theirs: true, against: 'grey' })); assert.deepEqual(await now(p), ['base', 'grey']); ok('a save from the shop shows here');
  assert.deepEqual(await p.evaluate(() => errs), []); await p.close();
  for (const [g, want] of [[{ theirs: false }, ['base', 'off']], [{ on: false }, ['off', 'off']], [{ against: 'crst' }, ['base', 'crst']], [{ against: '<b>' }, ['base', 'line']]]) {
    p = await settings({ own: [], wait: 'line', cfg: base(g), app: 1, w: 420 }); assert.deepEqual(await now(p), want); await fits(p, 'settings 420'); if (g.theirs === false) await pic(p, 'set-420'); assert.deepEqual(await p.evaluate(() => errs), []); await p.close();
  }
  ok('someone who had goals against off keeps them off; a scene from another career is shown as it is; narrow screen');
  // --- the 👁 window
  p = await open(b, { own: OWN, eq: { ovset: 'crst' }, cfg: base({ against: 'grey' }), h: 760 });
  await p.evaluate(() => new Promise(r => YG.loadMod('fanchat', () => YG.loadMod('shop2', () => YG.loadMod('ovck', r))))); await p.evaluate(() => { YG.shop.__x.ensure(); YG.mods.ovck.toggleMc(document.getElementById('b')); }); await p.waitForTimeout(300); await p.click('[data-ovstab="look"]'); await p.click('[data-ovslook="goal"]');
  const foe = () => p.evaluate(() => (document.querySelector('.ovs [data-gpk="foe"].on') || {}).dataset?.v || document.querySelector('.ovs [data-ovsfoe]').value);
  await p.waitForSelector('.ovs [data-gpk="us"]'); await p.waitForSelector('.ovs [data-ovsfoe]'); assert.equal(await foe(), 'grey');
  await p.click('.ovs [data-gpk="foe"][data-v="line"]'); c = await last(p); assert.deepEqual([c.pieces.goal.against, c.pieces.goal.on, c.pieces.goal.hold, c.extra], ['line', true, 7, 5]); await p.waitForTimeout(100); assert.equal(await foe(), 'line');
  await p.selectOption('.ovs [data-ovsfoe]', 'crst'); c = await last(p); assert.equal(c.pieces.goal.against, 'crst'); await p.waitForTimeout(100); assert.equal(await foe(), 'crst'); assert.deepEqual(await p.evaluate(() => errs), []); ok('the 👁 window saves the same choice'); await p.close();
  // --- the coin shop
  const shop = async (o, key) => { const p = await open(b, Object.assign({ shop: 1 }, o)); await p.evaluate(() => new Promise(r => YG.loadMod('fanchat', r))); await p.evaluate(k => { YG.shop.__x.ensure(); YG.shop.open(k); }, key); await p.waitForSelector('#ys2 .ys2-detail'); await p.waitForTimeout(900); return p; };
  const ownNow = p => p.evaluate(() => { const s = YG.shop.__x.shop(); return [!!s.own['ovgoal.glass'], s.eq.ovgoal]; });
  for (const [to, eq, against] of [['foe', 'crst', 'glass'], ['both', 'glass', 'glass'], ['us', 'glass', undefined]]) {
    p = await shop({ own: ['ovgoal.crst'], eq: { ovgoal: 'crst' }, cfg: base({}) }, 'ovgoal.glass');
    await p.click('#ys2 .ys2-cta'); await p.waitForSelector('[data-do="goalfor"]'); if (to !== 'us') await p.click('[data-do="goalfor"][data-val="' + to + '"]');
    assert.equal(await p.locator('[data-do="goalfor"][aria-pressed="true"]').getAttribute('data-val'), to); if (to === 'both') await pic(p, 'shop-buy');
    await p.click('[data-do="accept"]'); if (against) assert.equal((await last(p)).pieces.goal.against, against); else { await p.waitForTimeout(300); assert.equal(await p.evaluate(() => posts.length), 0); }
    assert.deepEqual(await ownNow(p), [true, eq]); assert.deepEqual(await p.evaluate(() => errs), []);
    if (to === 'both') {
      await p.waitForSelector('[data-do="goaluse"]'); await p.waitForTimeout(200); assert.deepEqual(await p.$$eval('[data-do="goaluse"]', a => a.map(x => x.getAttribute('aria-pressed'))), ['true', 'true']); await pic(p, 'shop-own');
      await p.click('[data-do="goaluse"][data-val="foe"]'); assert.equal((await last(p)).pieces.goal.against, 'line'); await p.click('[data-do="goaluse"][data-val="foe"]'); assert.equal((await last(p)).pieces.goal.against, 'glass');
      await p.waitForTimeout(200); await p.click('[data-do="refund"]'); await p.click('[data-do="accept"]'); assert.equal((await last(p)).pieces.goal.against, 'line'); assert.equal((await ownNow(p))[0], false); ok('a refund takes it off the goals against');
    }
    await p.close(); ok('bought for: ' + to);
  }
  // FM not connected: the purchase works as before, and nothing promises more
  p = await open(b, { shop: 1, own: [], cfg: base({}) }); await p.evaluate(() => { window.offline = true; return new Promise(r => YG.loadMod('fanchat', r)); }); await p.evaluate(() => { YG.shop.__x.ensure(); YG.shop.open('ovgoal.glass'); }); await p.waitForSelector('#ys2 .ys2-detail'); await p.waitForTimeout(600);
  await p.click('#ys2 .ys2-cta'); assert.equal(await p.locator('[data-do="goalfor"]').count(), 0); await p.click('[data-do="accept"]'); assert.deepEqual(await ownNow(p), [true, 'glass']); assert.deepEqual(await p.evaluate(() => errs), []); ok('without FM'); await p.close();
  // 코인샵에서 더 보기
  p = await settings({ own: OWN, cfg: base({}), app: 1 }); await p.click('[data-gpkshop]'); await p.waitForFunction(() => document.querySelectorAll('#ys2 canvas[data-gx]').length > 3, null, { timeout: 5000 }); await p.waitForTimeout(600); await pic(p, 'shop-list'); assert.deepEqual(await p.evaluate(() => errs), []); ok('more scenes in the shop'); await p.close();
  await b.close(); console.log('goal_foe_test ok ' + n);
})().catch(e => { console.error(e); process.exit(1); });
