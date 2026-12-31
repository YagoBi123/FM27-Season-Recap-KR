// sess-pics-v1: '오늘 한 판' opens when FM is gone, and still shows the opponent's crest and the faces.
// usage: node dev/checks/cases/sess_pics_test.js <live dir> <port> [shot.png]
'use strict';
const { chromium } = require('playwright'), fs = require('fs'), os = require('os'), path = require('path'), { spawn } = require('child_process');
const LIVE = process.argv[2], PORT = process.argv[3], SHOT = process.argv[4], RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'sesspics-')), sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const club=require('./r2_mock.cjs').fixture();
  const recent=club.recent.map((g,i)=>({...g,logo:61100+i}));
  fs.writeFileSync(RUN + '/applog.txt', ''); fs.writeFileSync(RUN + '/ctl.json', JSON.stringify({ mode: 'idle', patch:{recent} }));
  const srv = spawn('python3', [path.join(__dirname, '../../perf/mock/srv.py'), PORT, LIVE, RUN], { stdio: 'ignore' }), b = await chromium.launch(), errs = []; let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t); };
  try {
    await sleep(1500); const pg = await b.newPage({ viewport: { width: 1500, height: 1000 } }); pg.on('pageerror', e => errs.push(String(e)));
    await pg.addInitScript(() => localStorage.setItem('yagobi.whatsnew', '9.9.9')); await pg.goto('http://127.0.0.1:' + PORT + '/'); await pg.waitForFunction(() => window.YG && YG.qol && YG.qol._ss().start && YG.state.data, null, { timeout: 40000 });
    const n = await pg.evaluate(() => { const s = YG.qol._ss(), d = YG.state.data, r = d.recent[0]; s.start.gd = r.date; window.__opp = r.opp; return r.logo; }); ok(n != null, 'the last match has a crest id ' + n);
    fs.writeFileSync(RUN + '/ctl.json', JSON.stringify({ mode: 'idle', bump: 9, patch:{recent} }));
    const kept = await pg.waitForFunction(() => { const p = YG.qol._ss().pic; return p && Object.values(p).some(x => x) && Object.keys(p).length; }, null, { timeout: 30000 }).then(h => h.jsonValue(), () => 0); ok(kept > 0, 'pictures kept while FM is on: ' + kept);
    await pg.route('**/img/**', r => r.abort()); await pg.evaluate(() => YG.qol.session()); await sleep(600);
    const g = await pg.evaluate(() => [...document.querySelectorAll('#yqSess .yq-gcm .logo')].map(i => i.tagName + (i.naturalWidth || 0))); ok(g.length && g.every(x => /^IMG[1-9]/.test(x)), 'opponent crests with FM gone: ' + g.join(' '));
    const f = await pg.evaluate(() => [...document.querySelectorAll('#yqSess .face')].filter(i => i.tagName === 'IMG').map(i => i.naturalWidth)); ok(f.every(x => x > 0), 'faces with FM gone: ' + (f.join(' ') || 'no report here')); ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
    if (SHOT) await pg.screenshot({ path: SHOT });
  } catch (e) { ok(false, String(e).slice(0, 300)); }
  await b.close(); srv.kill(); fs.rmSync(RUN, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
})();
