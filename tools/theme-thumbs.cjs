#!/usr/bin/env node
// Refresh picker artwork from the real Today page and the Bradford fixture.
// node tools/theme-thumbs.cjs   (Playwright + Chromium, Korean fonts)
// Set YAGOBI_CHROME to an existing browser binary if required.
// The default run intercepts *all* requests locally; it needs no server.
// Optional --mock r9sideidle uses an already running fixture on 127.0.0.1:28701.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const {chromium} = require('playwright');
const root = path.resolve(__dirname, '..');
const editions = ['ai/SeasonRecapAI', 'basic/SeasonRecap'].map(d => path.join(root, d));
const live = path.join(editions[0], 'live');
const mock = path.join(root, 'dev/livetest');
const data = JSON.parse(fs.readFileSync(path.join(mock, 'live_desk8_bfd.json'), 'utf8'));
delete data.liveMatch;
Object.assign(data, {phase: 'season', seasonComplete: false});
const origin = 'http://127.0.0.1:28701';
const stage = process.argv[2] === '--mock' && process.argv[3];
if (process.argv[2] && !stage) throw Error('Usage: node tools/theme-thumbs.cjs [--mock X-Gfx-stage]');
function ids(dir) {
  const picker = fs.readFileSync(path.join(dir, 'live/mod-uiskin.js'), 'utf8');
  const list = JSON.parse(picker.match(/\/\*SKINS:BEGIN\*\/\s*var SKINS\s*=\s*(\[.*?\]);/s)[1]);
  return ['yagobi-seven', 'yg6-legacy', 'default', ...list.map(s => s.id)];
}
const skins = ids(editions[0]);
if (new Set(skins).size !== skins.length || skins.some(id => !/^[a-z0-9-]+$/.test(id)))
  throw Error('Duplicate or invalid theme id');
for (const dir of editions) {
  if (JSON.stringify(ids(dir)) !== JSON.stringify(skins)) throw Error('Picker lists differ');
  const host = fs.readFileSync(path.join(dir, 'src/SeasonReview/LiveServer.cs'), 'utf8');
  for (const id of skins) if (!host.includes('case "/theme-' + id + '.webp":'))
    throw Error('Register /theme-' + id + '.webp in both LiveServer.cs files first');
}
async function serve(route) {
  const req = route.request(), url = new URL(req.url()), p = url.pathname;
  if (url.origin !== origin) return route.abort();
  if (req.method() !== 'GET') return route.fulfill({json:{}});
  if (p === '/api/live') return route.fulfill({json:data});
  if (p === '/api/version') return route.fulfill({json:{version:data.version,report:true}});
  if (p === '/api/update') return route.fulfill({json:{available:false,checking:false,current:'7.0',latest:'7.0'}});
  if (p === '/api/ai') return route.fulfill({json:{edition:true,pieces:true,state:'idle',ready:true}});
  if (p.startsWith('/api/')) return route.fulfill({json:{}});
  if (p.startsWith('/img/')) {
    const file = p.startsWith('/img/face/') ? 'face' : /^\/img\/(club\/|crest)/.test(p) ? 'logo' : 'cup';
    return route.fulfill({path:path.join(mock, 'mock_' + file + '.png')});
  }
  if (p !== '/' && !/^\/[\w-]+\.[\w.-]+$/.test(p)) return route.fulfill({status:404});
  if (stage) return route.continue();
  const file = path.join(live,p === '/' ? 'index.html' : p.slice(1));
  return fs.existsSync(file) ? route.fulfill({path:file}) : route.fulfill({status:404});
}
async function render(browser, id) {
  const legacy = id === 'yg6-legacy';
  const state = {ui: legacy ? 'claude-classic' : id === 'yagobi-seven' ? 'default' : id,
                 skin: legacy ? 'legacy' : id};
  const ctx = await browser.newContext({viewport:{width:1920,height:1080},deviceScaleFactor:1,
    locale:'ko-KR',serviceWorkers:'block',extraHTTPHeaders:stage ? {'X-Gfx': stage} : {}});
  try {
    await ctx.route('**/*', serve);
    await ctx.addInitScript(({ui,skin}) => {
      window.__yagobiZoom = true;
      const prefs = {'yg5.release':'7',yg5:skin === 'legacy' ? '0' : '1','yg5.skin':skin,
        uiskin:ui,whatsnew:'9.9.9','v6.tour':'1',v6:'1'};
      for (const [k,v] of Object.entries(prefs)) localStorage.setItem('yagobi.' + k,v);
    }, state);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(origin + '/', {waitUntil:'domcontentloaded'});
    await page.waitForFunction(({ui,skin}) => {
      const ds = document.documentElement.dataset;
      return window.YG?.state?.data?.club === '브래드포드 시티' && YG.state.view === 'now' &&
        ds.y7skin === skin && (ds.uiskin || 'default') === ui &&
        document.getElementById('view-now')?.innerText.trim().length > 20 &&
        (skin !== 'yagobi-seven' || document.getElementById('y7style')?.sheet != null);
    }, state, {timeout:12000});
    await page.waitForLoadState('networkidle');
    await page.evaluate(async () => {
      // Skip onboarding/announcements only. Leave all dashboard artwork and content intact.
      document.querySelectorAll('#y5Guide,.celebrate,.walk,.ik-ov,.tw-ov,.toast,.co-toast').forEach(el => el.remove());
      await document.fonts.ready;
      await Promise.all([...document.images].filter(i => i.currentSrc).map(i => i.decode().catch(() => {})));
    });
    if (errors.length) throw Error(errors.join('; '));
    const png = await page.screenshot({animations:'disabled',type:'png'});
    const webp = await page.evaluate(async base64 => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + base64;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = 320; canvas.height = 180;
      const g = canvas.getContext('2d', {alpha:false});
      g.imageSmoothingQuality = 'high';
      g.drawImage(image,0,0,320,180);
      for (let quality = 96; quality >= 40; quality -= 2) {
        const url = canvas.toDataURL('image/webp', quality/100);
        if (url.startsWith('data:image/webp;') && atob(url.split(',')[1]).length <= 25000)
          return url.split(',')[1];
      }
      throw Error('Cannot encode WebP within 25,000 bytes');
    }, png.toString('base64'));
    return Buffer.from(webp, 'base64');
  } catch (e) {
    throw Error(id + ': ' + e.message);
  } finally { await ctx.close(); }
}
(async () => {
  const browser = await chromium.launch({executablePath:process.env.YAGOBI_CHROME,headless:true,
    args:['--disable-background-networking','--disable-component-update']});
  try {
    const outputs = new Map();
    for (let i = 0; i < skins.length; i += 2) {
      const pair = skins.slice(i, i+2);
      const buffers = await Promise.all(pair.map(id => render(browser,id)));
      pair.forEach((id,j) => {
        const buf = buffers[j];
        for (const [name, prev] of outputs) if (buf.equals(prev)) throw Error(id + ' duplicates ' + name);
        outputs.set(id,buf);
        console.log(id, buf.length);
      });
    }
    for (const dir of editions) for (const [id, buf] of outputs)
      fs.writeFileSync(path.join(dir,'live','theme-' + id + '.webp'),buf);
  } finally { await browser.close(); }
})().catch(e => {console.error(e); process.exitCode=1;});
