// before/after parking on the same build: node boot_cmp.js <port> <run dir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [PORT, RUN] = [process.argv[2], process.argv[3]]; const U = 'http://127.0.0.1:' + PORT + '/';
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(o)); const sleep = ms => new Promise(r => setTimeout(r, ms));
const A = 'Test|2026-07-01', B = '"BIRMINGHAM CITY"|잉글랜드 - 2026년/7월/1일', C = '"CHARLTON ATHLETIC (v03)"|잉글랜드 - 2026년/7월/13일';
function fams(id, mb, salt) { const o = {}; const per = mb * 1024 * 1024 / 2 / 6; const rnd = n => { let s = ''; while (s.length < n) s += Math.random().toString(36).slice(2); return s.slice(0, n); };
  ['matches', 'cards', 'scpool', 'aipc', 'training', 'press'].forEach(f => { o['yagobi.' + f + '.' + id] = JSON.stringify(f === 'matches' ? { list: [{ id: 'm' + salt, date: '2026-09-01', home: 'X', away: 'Y', hs: '1', as: '0', pad: rnd(per) }] } : { pad: rnd(per) }); });
  return o; }
const med = a => a.slice().sort((x, y) => x - y)[a.length >> 1];
(async () => {
  const dir = fs.mkdtempSync('/tmp/pkboot-'); ctl({ mode: 'idle', career: A });
  const open = async () => { const cx = await chromium.launchPersistentContext(dir, { viewport: { width: 1500, height: 950 } }); const pg = cx.pages()[0] || await cx.newPage(); await pg.addInitScript("try{localStorage.setItem('yagobi.whatsnew','9.9.9')}catch(e){}"); return { cx, pg }; };
  let { cx, pg } = await open(); await pg.goto(U); await sleep(4000);
  await pg.evaluate(o => { for (const k in o) localStorage.setItem(k, o[k]); }, Object.assign({}, fams(B, 3.4, 'b'), fams(C, 3.4, 'c'))); await sleep(500); await cx.close();
  const boot = async () => { const r = []; for (let i = 0; i < 5; i++) { const o = await open(); const cdp = await o.cx.newCDPSession(o.pg); await cdp.send('Performance.enable');
      const t0 = Date.now(); await o.pg.goto(U); await o.pg.waitForSelector('#view-now .card', { state: 'attached', timeout: 45000 }); const ready = Date.now() - t0; await sleep(3000);
      const m = {}; (await cdp.send('Performance.getMetrics')).metrics.forEach(x => m[x.name] = x.value);
      const kb = await o.pg.evaluate(() => { let t = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); t += k.length + localStorage.getItem(k).length; } return Math.round(t * 2 / 1024); });
      const scan = await o.pg.evaluate(() => { const t = performance.now(); for (let j = 0; j < 5; j++) { let n = 0; for (let i = 0; i < localStorage.length; i++) n += localStorage.getItem(localStorage.key(i)).length; } return (performance.now() - t) / 5; });
      r.push({ ready, task: m.TaskDuration * 1000, heap: m.JSHeapUsedSize / 1e6, kb, scan }); await o.cx.close(); }
    return { ready: med(r.map(x => x.ready)), busy: Math.round(med(r.map(x => x.task))), heap: +med(r.map(x => x.heap)).toFixed(1), kb: r[0].kb, scan: +med(r.map(x => x.scan)).toFixed(1) }; };
  const before = await boot(); console.log('BEFORE', JSON.stringify(before));
  ({ cx, pg } = await open()); await pg.goto(U); await sleep(4000);
  await pg.evaluate(() => new Promise(r => YG.loadMod('park', () => YG.mods.park.park(YG.data(), r)))); await sleep(500); await cx.close();
  const after = await boot(); console.log('AFTER', JSON.stringify(after));
  // switching to a parked save
  ({ cx, pg } = await open()); await pg.goto(U); await sleep(4000); ctl({ mode: 'idle', career: B }); const t0 = Date.now();
  for (let i = 0; i < 80; i++) { await sleep(100); if (await pg.evaluate(k => localStorage.getItem(k) != null, 'yagobi.cards.' + B)) break; }
  const sw = Date.now() - t0; await sleep(2500); const rendered = await pg.evaluate(() => (YG.data() || {}).career); console.log('SWITCH', sw, 'ms (incl. ~1.5 s poll wait)', rendered === B);
  fs.writeFileSync('/tmp/pt/boot_cmp.json', JSON.stringify({ before, after, switch_ms: sw }));
  await cx.close(); ctl({ mode: 'idle', career: A });
})();
