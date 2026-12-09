// in-match cost per second on the main window with a real-size payload (Venezia live 676 KB) vs small; mock
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const REPO = '/home/user/fm27-season-recap-kr'; const LIVE = process.argv[2], PORT = +process.argv[3], BIG = process.argv[4] === 'big', URLQ = process.argv[5] || '/';
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'tk-')); const V = JSON.parse(fs.readFileSync('process.env.VEN || '/tmp/bo/ven_live.json'', 'utf8'));
const patch = {}; if (BIG) for (const k of ['stats', 'youth', 'scouted', 'scoutSearch', 'training', 'past', 'gone', 'legends']) if (V[k] != null) patch[k] = V[k];
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 6, patch }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = cp.spawn('python3', [REPO + '/dev/perf/mock/srv.py', String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(`try{localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1')}catch(e){}`);
  const pg = await ctx.newPage(); let n = 0, kb = 0; pg.on('requestfinished', async r => { if (r.url().includes('/api/live')) { n++; try { kb += (await r.sizes()).responseBodySize / 1024; } catch (e) { } } });
  const cdp = await ctx.newCDPSession(pg); await cdp.send('Performance.enable');
  await pg.goto('http://127.0.0.1:' + PORT + URLQ); await sleep(20000);
  const m = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]));
  const a = await m(); n = 0; kb = 0; await sleep(60000); const z = await m();
  const per = k => +((z[k] - a[k]) * 1000 / 60).toFixed(1);
  console.log(JSON.stringify({ big: BIG, url: URLQ, liveReqPerMin: n, kbPerMin: Math.round(kb), scriptMsPerS: per('ScriptDuration'), taskMsPerS: per('TaskDuration'), styleMsPerS: per('RecalcStyleDuration'), layoutMsPerS: per('LayoutDuration') }));
  await b.close(); srv.kill();
})();
