'use strict';
// B4 · gate.sh starts the fixture server. This helper is never shipped to WebView2.
const fs = require('node:fs');
const path = require('node:path');
const routes = require('./entry_routes.json');

function track(cdp, origin) {
  const pending = new Map(), calls = [];
  let navigation;
  cdp.on('Network.requestWillBeSent', e => {
    const url = new URL(e.request.url);
    if (url.origin !== origin) return;
    // blob:http://host/<uuid> shares the origin but is an in-page object with a fresh id every run, not a request
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return;
    if (navigation === undefined) {
      if (e.type !== 'Document') return;
      navigation = e.timestamp;
    }
    // Never store request bodies or query strings. Keep repeats instead of deduping cache busters.
    const key = url.pathname.slice(1) || 'index.html';
    const item = { key, ms: (e.timestamp - navigation) * 1000, bytes: 0, status: 0, done: false };
    calls.push(item);
    pending.set(e.requestId, item);
  });
  cdp.on('Network.responseReceived', e => {
    const item = pending.get(e.requestId);
    if (item) item.status = e.response.status;
  });
  cdp.on('Network.dataReceived', e => {
    const item = pending.get(e.requestId);
    if (item) item.bytes += e.dataLength; // decoded body, not headers
  });
  cdp.on('Network.loadingFinished', e => {
    const item = pending.get(e.requestId);
    if (item) item.done = true;
  });
  return cutoff => {
    const modules = Object.create(null), api = Object.create(null);
    const errors = [];
    for (const item of calls) {
      if (item.ms >= cutoff) continue;
      const isApi = item.key.startsWith('api/');
      const rows = isApi ? api : modules;
      const pair = rows[item.key] || (rows[item.key] = [0, 0]);
      pair[0] += item.bytes;
      pair[1]++;
      if (!isApi && (!item.done || item.status < 200 || item.status >= 300)) {
        errors.push(item.key + ' ' + (item.done ? item.status : 'incomplete'));
      }
    }
    return { modules, api, errors };
  };
}

async function probe(browser, origin, name, url, store) {
  const viewport = name === 'mini' ? { width: 520, height: 300 } : { width: 1920, height: 1080 };
  const ctx = await browser.newContext({ viewport, serviceWorkers: 'block' });
  try {
    await ctx.route('**/*', route => new URL(route.request().url()).origin === origin
      ? route.continue() : route.abort());
    await ctx.addInitScript(values => {
      for (const [k, v] of Object.entries(values)) {
        try { localStorage.setItem(k, v); } catch (_) { /* match the existing seed quota fallback */ }
      }
    }, store);
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    const snapshot = track(cdp, origin);
    await page.goto(origin + url, { waitUntil: 'domcontentloaded', timeout: 45000 });
    // The time bucket is based on request start. Let outstanding requests finish before summing.
    await page.waitForTimeout(31000);
    return [snapshot(3000), snapshot(30000)];
  } finally {
    await ctx.close();
  }
}

async function run() {
  const [port, runDir, seed, out] = process.argv.slice(2);
  if (!/^\d+$/.test(port) || !out) throw new Error('usage: entry_probe.cjs mockPort runDir seed.json output.json');
  const origin = 'http://127.0.0.1:' + port;
  const store = { ...JSON.parse(fs.readFileSync(seed, 'utf8')), 'yagobi.whatsnew': '9.9.9',
    ...JSON.parse(process.env.GATE_LS || '{}') };
  const results = [3000, 30000].map(ms => ({ schema: 1, scope: 'cold-' + ms, routes,
    columns: ['decoded_bytes', 'requests'], entries: {}, api: {}, errors: {} }));
  const executablePath = process.env.YG_SYSTEM_CHROMIUM && fs.existsSync('/opt/pw-browsers/chromium')
    ? '/opt/pw-browsers/chromium' : undefined;
  const browser = await require('playwright').chromium.launch({ executablePath });
  const ctl = obj => fs.writeFileSync(path.join(runDir, 'ctl.json'), JSON.stringify(obj));
  try {
    for (const [name, url] of Object.entries(routes)) {
      if (url === null) {
        if (name !== 'recapOnly') throw new Error('unknown no-page entry');
        // No Chromium navigation in recap-only. The separate native source check is mandatory.
        for (const item of results) item.entries[name] = {};
        continue;
      }
      ctl(name === 'main' ? { mode: 'idle' }
        : { mode: 'live', t0: Date.now() / 1000, start: 20, speed: 1e6 });
      const measured = await probe(browser, origin, name, url, store);
      results.forEach((result, i) => {
        result.entries[name] = measured[i].modules;
        result.api[name] = measured[i].api;
        result.errors[name] = measured[i].errors;
      });
    }
  } finally {
    ctl({ mode: 'idle' });
    await browser.close();
  }
  fs.writeFileSync(out, JSON.stringify(results, null, 1) + '\n');
}

module.exports = { track };
if (require.main === module) run().catch(err => { console.error(err); process.exitCode = 1; });
