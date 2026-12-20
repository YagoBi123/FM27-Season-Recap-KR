// Measures ONE 야고비 build against the mock server (no FM). Called by gate.sh, once per build per round.
// usage: node measure.js <port> <run dir> <seed.json> <out.json> [secs per live screen]
// Sections: boot (first start after update + 5 restarts), live (4 in-match windows), idle, views (screen switches), errors.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const os = require('os');
const [PORT, RUN, SEED, OUT] = process.argv.slice(2, 6); const SECS = +(process.argv[6] || 30); const BASE = 'http://127.0.0.1:' + PORT;
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(o)); const sleep = ms => new Promise(r => setTimeout(r, ms));
const med = a => { const s = a.slice().sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
const r1 = x => Math.round(x * 10) / 10;
const PROFILE = fs.mkdtempSync(path.join(os.tmpdir(), 'ygate-'));
const EXE = fs.existsSync('/opt/pw-browsers/chromium') && process.env.YG_SYSTEM_CHROMIUM ? '/opt/pw-browsers/chromium' : undefined;
// Same quiet start for every build: no "what's new" popup.
const INIT = "try{localStorage.setItem('yagobi.whatsnew','9.9.9')}catch(e){}" +
  // 야고비 6: GATE_LS='{"yagobi.v6":"1",...}' 를 주면 그 값으로 켜고 잰다 (gate.sh 의 --v6 이 새 버전 쪽에만 준다)
  (process.env.GATE_LS ? ";try{var L=" + process.env.GATE_LS + ";for(var k in L)localStorage.setItem(k,L[k])}catch(e){}" : '');
// Long tasks (>50 ms) and dropped frames (rAF gap > 50 ms), counted from page start.
const PROBE = `(function(){var w=window;w.__lt=[];w.__gap=[];try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){w.__lt.push([e.startTime,e.duration])})}).observe({type:'longtask',buffered:true})}catch(e){}
 var last=0;function f(t){if(last&&t-last>50)w.__gap.push(t-last);last=t;requestAnimationFrame(f)}requestAnimationFrame(f)})();`;
const errs = { boot: [], live: [], idle: [], views: [] };
const NOISE = /favicon|net::ERR_|Failed to load resource|ERR_ABORTED|ResizeObserver loop/;
let section = 'boot';
async function openCtx(seed) {
  const ctx = await chromium.launchPersistentContext(PROFILE, { viewport: { width: 1920, height: 1080 }, executablePath: EXE });
  if (seed) await ctx.addInitScript({ content: 'if(!localStorage.getItem("yagobi.__seed")){var S=' + fs.readFileSync(SEED, 'utf8') + ';for(var k in S)try{localStorage.setItem(k,S[k])}catch(e){};localStorage.setItem("yagobi.__seed","1")}' });
  await ctx.addInitScript(INIT); await ctx.addInitScript(PROBE);
  return ctx;
}
function watch(pg) {
  pg.on('pageerror', e => errs[section].push('pageerror: ' + String(e.message || e).split('\n')[0].slice(0, 200)));
  pg.on('console', m => { if (m.type() === 'error' && !NOISE.test(m.text())) errs[section].push('console: ' + m.text().slice(0, 200)); });
}
async function metrics(cdp) { const r = await cdp.send('Performance.getMetrics'); const o = {}; r.metrics.forEach(m => o[m.name] = m.value); return o; }
async function newPage(ctx, vp) { const pg = await ctx.newPage(); if (vp) await pg.setViewportSize(vp); watch(pg); const cdp = await ctx.newCDPSession(pg); await cdp.send('Performance.enable'); return { pg, cdp }; }
// Keep resize after the other samples. A fresh, settled home has identical starting
// geometry on both builds. These are renderer times, not native WM_SIZE latency.
async function resizeProbe(ctx) {
  const { pg, cdp } = await newPage(ctx, { width: 1280, height: 720 });
  await pg.goto(BASE + '/');
  await pg.waitForSelector('#view-now .card, .yd-kpis', { state: 'attached', timeout: 45000 });
  await sleep(3000);
  const steps = [];
  for (let width = 1536; width <= 2560; width += 256) {
    const height = width * 9 / 16;
    const k = await pg.evaluate(() => window.__lt.length);
    const before = await metrics(cdp);
    await pg.setViewportSize({ width, height });
    await pg.evaluate(() => new Promise(ok => requestAnimationFrame(() => requestAnimationFrame(() => ok()))));
    await sleep(300); // include debounced resize work
    const after = await metrics(cdp);
    const delta = key => (after[key] - before[key]) * 1000;
    const style = delta('RecalcStyleDuration'), layout = delta('LayoutDuration');
    const tasks = await pg.evaluate(n => window.__lt.slice(n).map(t => t[1]), k);
    steps.push({ width, height, style_ms: r1(style), layout_ms: r1(layout), style_layout_ms: r1(style + layout),
      task_ms: r1(delta('TaskDuration')), worst_task_ms: Math.max(0, ...tasks) });
  }
  await pg.close();
  return { from_width: 1280, steps };
}
(async () => {
  const out = { secs: SECS, when: new Date().toISOString() };
  // weight on disk (LIVE_DIR = the build's live folder)
  if (process.env.LIVE_DIR) { const F = fs.readdirSync(process.env.LIVE_DIR).filter(f => /\.(js|css|html)$/.test(f)), kb = f => Math.round(fs.statSync(path.join(process.env.LIVE_DIR, f)).size / 1024);
    out.files = { 'app.js': kb('app.js'), 'app.css': kb('app.css'), mods: F.filter(f => /^mod-/.test(f)).reduce((a, f) => a + kb(f), 0), total_kb: F.reduce((a, f) => a + kb(f), 0) }; }
  // ---------- boot ----------
  ctl({ mode: 'idle' });
  const boots = [];
  for (let i = 0; i < 6; i++) {
    const ctx = await openCtx(i === 0); const { pg, cdp } = await newPage(ctx);
    const t0 = Date.now(); await pg.goto(BASE + '/'); await pg.waitForSelector('#view-now .card, .yd-kpis', { state: 'attached', timeout: 45000 }); /* 7.0: hidden full home is deferred; the 5-room desk (.yd-kpis) is the ready mark */ const ready = Date.now() - t0;
    await sleep(3000); const m = await metrics(cdp); const lt = await pg.evaluate('window.__lt.reduce(function(a,e){return a+e[1]},0)');
    boots.push({ ready, script: m.ScriptDuration * 1000, task: m.TaskDuration * 1000, heap: m.JSHeapUsedSize / 1e6, nodes: m.Nodes, lt });
    await ctx.close();
  }
  const first = boots[0], rest = boots.slice(1);
  out.boot = { first_ready_ms: first.ready, first_busy_ms: Math.round(first.task), ready_ms: med(rest.map(x => x.ready)), busy_ms: Math.round(med(rest.map(x => x.task))), script_ms: Math.round(med(rest.map(x => x.script))),
    longtask_ms: Math.round(med(rest.map(x => x.lt))), heap_mb: r1(med(rest.map(x => x.heap))), dom_nodes: Math.round(med(rest.map(x => x.nodes))) };
  // ---------- live (match on, data every second) ----------
  section = 'live'; out.live = {};
  const ctx = await openCtx(false);
  for (const [name, url, view, vp] of [['main_now', '/', 'now', null], ['main_game', '/', 'game', null], ['overlay', '/?overlay=1&cap=1', null, { width: 1920, height: 1080 }], ['mini', '/?mini=1', null, { width: 520, height: 300 }]]) {
    ctl({ mode: 'live', t0: Date.now() / 1000, speed: 1, start: 20 });
    const { pg, cdp } = await newPage(ctx, vp); await pg.goto(BASE + url); await sleep(3500);
    // Kick-off can open the match centre on either page. Check both ends of the sampling window.
    const assertRoom = async () => {
      const actual = await pg.evaluate(() => {
        const active = document.querySelectorAll('#main .view.on');
        if (active.length !== 1 || !active[0].firstElementChild) return 'missing, empty or ambiguous';
        return active[0].id;
      });
      if (actual !== 'view-' + view) throw new Error(name + ': expected view-' + view + ', got ' + actual);
    };
    if (view) {
      await pg.evaluate(v => {
        const b = document.querySelector('[data-view="' + v + '"]') || document.querySelector('[data-go="' + v + '"]');
        if (!b) throw new Error('missing view control: ' + v);
        b.click();
      }, view);
      await sleep(2000);
      await assertRoom();
    }
    const m0 = await metrics(cdp), k0 = await pg.evaluate('[window.__lt.length,window.__gap.length]'), t0 = Date.now();
    await sleep(SECS * 1000);
    const el = (Date.now() - t0) / 1000, m1 = await metrics(cdp);
    const lt = await pg.evaluate(n => window.__lt.slice(n).map(e => e[1]), k0[0]), gaps = await pg.evaluate(n => window.__gap.slice(n), k0[1]);
    const d = k => m1[k] - m0[k];
    out.live[name] = { cpu_pct: r1(d('TaskDuration') / el * 100), script_ms_s: r1(d('ScriptDuration') / el * 1000), style_ms_s: r1(d('RecalcStyleDuration') / el * 1000), layout_ms_s: r1(d('LayoutDuration') / el * 1000),
      longtasks: lt.length, longtask_ms: Math.round(lt.reduce((a, b) => a + b, 0)), worst_task_ms: Math.round(Math.max(0, ...lt)), janky_frames: gaps.length,
      heap_mb: r1(m1.JSHeapUsedSize / 1e6), heap_growth_mb: r1(d('JSHeapUsedSize') / 1e6), dom_nodes: m1.Nodes,
      anims: (await pg.evaluate("document.getAnimations().filter(function(a){return a.playState=='running'}).length")) };
    if (view) await assertRoom();
    await pg.close();
  }
  // ---------- idle (no match, data unchanged) ----------
  section = 'idle'; out.idle = {}; ctl({ mode: 'idle' });
  for (const [name, url, vp] of [['main', '/', null], ['overlay', '/?overlay=1&cap=1', null]]) {
    const { pg, cdp } = await newPage(ctx, vp); await pg.goto(BASE + url); await sleep(5000);
    const m0 = await metrics(cdp), t0 = Date.now(); await sleep(Math.max(10, SECS * 2 / 3) * 1000); const el = (Date.now() - t0) / 1000, m1 = await metrics(cdp);
    out.idle[name] = { cpu_pct: r1((m1.TaskDuration - m0.TaskDuration) / el * 100), style_ms_s: r1((m1.RecalcStyleDuration - m0.RecalcStyleDuration) / el * 1000), heap_mb: r1(m1.JSHeapUsedSize / 1e6) };
    await pg.close();
  }
  // ---------- screen switches (after a finished match, full store) ----------
  section = 'views'; ctl({ mode: 'idle', res: [2, 1], date: '2027-10-20' });
  {
    const { pg, cdp } = await newPage(ctx); await pg.goto(BASE + '/'); await sleep(6000);
    const views = await pg.evaluate(() => { const seen = {}; return [...document.querySelectorAll('[data-view]')].map(e => e.getAttribute('data-view')).filter(v => v && !seen[v] && (seen[v] = 1)); });
    const per = {}; const heaps = [];
    for (let pass = 0; pass < 3; pass++) {
      for (const v of views) {
        const n0 = await pg.evaluate('window.__lt.length');
        const sync = await pg.evaluate(v => { const b = document.querySelector('[data-view="' + v + '"]'); if (!b) return -1; const t = performance.now(); b.click(); return performance.now() - t; }, v);
        await sleep(1200);
        const lt = await pg.evaluate(n => window.__lt.slice(n).map(e => e[1]), n0);
        (per[v] = per[v] || []).push({ sync, lt: lt.reduce((a, b) => a + b, 0), worst: Math.max(0, ...lt) });
      }
      await cdp.send('HeapProfiler.collectGarbage'); heaps.push((await metrics(cdp)).JSHeapUsedSize / 1e6);
    }
    out.views = {}; let sum = 0, worst = ['', 0];
    for (const v of views) { const a = per[v].filter(x => x.sync >= 0); if (!a.length) continue;
      // median of 3 passes (first_ms = the very first, coldest switch, shown but not gated)
      const fr = a.map(x => Math.max(x.sync, x.worst)), freeze = med(fr), lt = med(a.map(x => x.lt));
      out.views[v] = { first_ms: Math.round(fr[0]), sync_ms: Math.round(med(a.map(x => x.sync))), longtask_ms: Math.round(lt), freeze_ms: Math.round(freeze) };
      sum += lt; if (freeze > worst[1]) worst = [v, Math.round(freeze)]; }
    out.views_total = { longtask_ms: Math.round(sum), worst_view: worst[0], worst_freeze_ms: worst[1], heap_after_gc_mb: r1(heaps[heaps.length - 1]), heap_leak_mb: r1(heaps[heaps.length - 1] - heaps[0]), count: Object.keys(out.views).length };
    await pg.close();
  }
  out.resize = await resizeProbe(ctx);
  await ctx.close();
  // ---------- app's own error log (POST /api/log) ----------
  let applog = []; try { applog = fs.readFileSync(path.join(RUN, 'applog.txt'), 'utf8').split('\n').filter(l => /error|오류|exception|TypeError|ReferenceError|실패/i.test(l)).map(l => l.slice(0, 200)); } catch (e) { }
  const uniq = a => [...new Set(a)];
  out.errors = { boot: uniq(errs.boot), live: uniq(errs.live), idle: uniq(errs.idle), views: uniq(errs.views), applog: uniq(applog).slice(0, 20) };
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); console.log('measure: ' + OUT);
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { }
})().catch(e => { console.error(e); process.exit(1); });
