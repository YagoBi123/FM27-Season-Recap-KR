// 골 순간 띠 창(?overlay=1&note=1) 경기 중 무게: CPU · 스크립트 · 메모리, 30초. usage: node gs_cpu.js <live dir> [port] [off]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27272), OFF = process.argv[4] === 'off', NOLIVE = process.argv[4] === 'nolive';
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'gsc-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 1.0, start: 5, date: '2027-10-20' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 700, height: 120 } }); const p = await ctx.newPage();
  await p.goto('http://127.0.0.1:' + PORT + '/api/version'); if (OFF) await p.evaluate(() => localStorage.setItem('yagobi.overlay', JSON.stringify({ gstrip: false }))); if (NOLIVE) await p.evaluate(() => localStorage.setItem('yagobi.overlay', JSON.stringify({ gslive: false })));
  await p.goto('http://127.0.0.1:' + PORT + '/?overlay=1&note=1'); await sleep(6000);
  const s = await ctx.newCDPSession(p); await s.send('Performance.enable');
  const g = async () => { const m = (await s.send('Performance.getMetrics')).metrics, o = {}; m.forEach(x => o[x.name] = x.value); return o; };
  const a = await g(), t0 = Date.now(); await sleep(30000); const z = await g(), sec = (Date.now() - t0) / 1000;
  const shown = await p.evaluate(() => document.querySelectorAll('#ovRoot .gs').length);
  console.log(JSON.stringify({ off: OFF, cpuPct: +((z.TaskDuration - a.TaskDuration) / sec * 100).toFixed(2), scriptMsPerS: +((z.ScriptDuration - a.ScriptDuration) * 1000 / sec).toFixed(2), styleMsPerS: +((z.RecalcStyleDuration - a.RecalcStyleDuration) * 1000 / sec).toFixed(2), heapMB: +(z.JSHeapUsedSize / 1048576).toFixed(1), stripSeenAtEnd: shown }));
  await b.close(); srv.kill();
})();
