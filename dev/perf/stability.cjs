'use strict';
// Run only against an isolated dev/perf/mock/srv.py. Usage: node stability.cjs port runDir out.json [minutes] [seed.json]
// This probes the renderer's event loop. The native WebView2 dispatcher requires a separate PC A/B.
const fs = require('node:fs'), path = require('node:path');
const { chromium } = require('playwright');
const [port, dir, file, minutes = '30', seed] = process.argv.slice(2);
if (!/^\d+$/.test(port) || !file || !(Number(minutes) > 0)) throw Error('port runDir out.json [minutes] [seed.json]');
const origin = 'http://127.0.0.1:' + port;
const ctrl = x => fs.writeFileSync(path.join(dir, 'ctl.json'), JSON.stringify(x));
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const result = { engine: 'Chromium', minutes: Number(minutes), steps: 0, rooms: {}, errors: [], complete: false };
async function run() {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' });
    await ctx.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    const p = await ctx.newPage();
    p.on('pageerror', e => result.errors.push(String(e)));
    p.on('requestfailed', r => {
      if (r.failure()?.errorText !== 'net::ERR_ABORTED') result.errors.push(new URL(r.url()).pathname + ' ' + r.failure()?.errorText);
    });
    p.on('console', m => { if (m.type() === 'error') result.errors.push(m.text()); });
    await p.addInitScript(s => {
      for (const k in s) try { localStorage.setItem(k, s[k]); } catch {}
      localStorage.setItem('yagobi.whatsnew', '9.9.9');
    }, seed ? JSON.parse(fs.readFileSync(seed, 'utf8')) : {});
    ctrl({ mode: 'live', t0: Date.now() / 1000, speed: 30, start: 5, more: true, subs: true });
    await p.goto(origin + '/');
    await p.waitForSelector('#view-game.on > *, #view-now.on > *, .yd-kpis', { state: 'attached', timeout: 45000 });
    await pause(5000);
    await p.evaluate(() => {
      const o = window.__stability = { longTasks: 0, worstTaskMs: 0, over300: [], worstFrameGapMs: 0 };
      new PerformanceObserver(list => list.getEntries().forEach(t => {
        o.longTasks++;
        o.worstTaskMs = Math.max(o.worstTaskMs, t.duration);
        if (t.duration > 300) o.over300.push({ ms: t.duration, at: Math.round(t.startTime), width: innerWidth,
          room: document.querySelector('#main .view.on')?.id });
      })).observe({ type: 'longtask' });
      let last;
      function frame(t) {
        if (last) o.worstFrameGapMs = Math.max(o.worstFrameGapMs, Math.round(t - last));
        last = t;
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    });
    const start = Date.now(), widths = [1536, 1792, 2048, 2304, 2560, 1280], views = ['now', 'game', 'squad', 'matches'];
    result.started = new Date(start).toISOString();
    do {
      const v = views[result.steps % views.length];
      await p.evaluate(view => {
        const button = document.querySelector('[data-view="' + view + '"]');
        if (!button) throw Error('Missing room button ' + view);
        button.click();
      }, v);
      for (const width of widths) {
        await p.setViewportSize({ width, height: width * 9 / 16 });
        await pause(320);
      }
      const room = await p.evaluate(() => document.querySelector('#main .view.on')?.id);
      if (room !== 'view-' + v) result.errors.push('expected ' + v + ', active ' + room);
      result.rooms[room] = (result.rooms[room] || 0) + 1;
      result.steps++;
      await pause(2900);
      result.elapsedMs = Date.now() - start;
      result.metrics = await p.evaluate(() => window.__stability);
      fs.writeFileSync(file, JSON.stringify(result, null, 2));
    } while (result.elapsedMs < Number(minutes) * 60000);
    result.complete = true;
    if (result.metrics.over300.length || result.errors.length) process.exitCode = 1;
  } finally {
    fs.writeFileSync(file, JSON.stringify(result, null, 2));
    ctrl({ mode: 'idle' });
    await browser.close();
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
