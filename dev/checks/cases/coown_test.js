// co-own-lazy-v1: mod-coown.js (each personality's own 비서 lines) stays out of an ordinary start and is there in a match.
// usage: node dev/checks/cases/coown_test.js <live dir> [port]
const { chromium } = require('playwright'), fs = require('fs'), cp = require('child_process'), os = require('os'), path = require('path'), assert = require('assert');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27391), sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'coown-')), ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(o));
  ctl({ mode: 'idle', t0: 0, speed: 60, start: 0 });
  const srv = cp.spawn('python3', [path.resolve(__dirname, '../../perf/mock/srv.py'), String(PORT), LIVE, RUN], { stdio: 'ignore' }), b = await chromium.launch();
  try {
    await sleep(1500);
    const open = async tone => { const c = await b.newContext(), p = await c.newPage(); p.asked = 0; p.errs = [];
      p.on('request', r => { if (/mod-coown\.js/.test(r.url())) p.asked++; }); p.on('pageerror', e => p.errs.push(String(e)));
      await p.goto('http://127.0.0.1:' + PORT + '/api/version');
      await p.evaluate(t => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.coach', JSON.stringify({ on: true, tone: t })); }, tone);
      await p.goto('http://127.0.0.1:' + PORT + '/'); await sleep(6000); return p; };
    let p = await open('fire'); assert.equal(p.asked, 0, 'no match: not read'); await p.context().close();
    ctl({ mode: 'live', t0: Date.now() / 1000, speed: 600, start: 3 });
    p = await open('fire'); assert.equal(p.asked, 1, 'a match: read once');
    assert(await p.evaluate(() => !!(YG.mods.coown && YG.mods.coown.fire && YG.mods.coown.sage)), 'table there'); assert.deepEqual(p.errs, []); await p.context().close();
    p = await open('calm'); assert.equal(p.asked, 0, 'a personality without own lines never asks'); await p.context().close();
    console.log('coown PASS ' + LIVE);
  } finally { await b.close(); srv.kill(); }
})().catch(e => { console.error(e); process.exit(1); });
