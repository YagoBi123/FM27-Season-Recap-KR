// lag-v1 (GPT 2차 ② 렉 3갈래, mock): 야고비 창 시간 + 오래 켜 두기. usage: node lag.js <live dir> <port> <label> [idleMin]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const REPO = '/home/user/fm27-season-recap-kr';
const LIVE = process.argv[2], PORT = +process.argv[3], LABEL = process.argv[4], IDLE = +(process.argv[5] || 3);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'lag-')); const SRV = REPO + '/dev/perf/mock/srv.py';
const BASE = JSON.parse(fs.readFileSync(REPO + '/dev/livetest/live_v52.json', 'utf8'));
const AK = ['Pace','Acceleration','Stamina','WorkRate','Tackling','Marking','Positioning','Anticipation','Concentration','Crossing','Passing','Decisions','Composure','FirstTouch','Vision','Technique','Dribbling','Heading','JumpingReach','Strength','Bravery','Teamwork','Movement','Finishing','Reflexes','Handling','OneOnOnes','AerialReach','CommandOfArea','Agility','Kicking','Communication','Aggression','LongShots','Flair','Balance','NaturalFitness','Leadership','Determination','RushingOut','Throwing'];
const AT = (b, i) => { const o = {}; AK.forEach((k, j) => { o[k] = Math.max(3, Math.min(20, b + ((i * 7 + j * 3) % 7) - 3)); }); return o; };
const SQ = BASE.squad.map((p, i) => Object.assign({}, p, { attrs: AT(10, i), wage: 3000 + i * 100 }));
const CG = [['D (R)','FB'],['D (L)','FB'],['D (C)','CB'],['DM','DM'],['M (C)','CM'],['AM (C)','AM'],['AM (L)','W'],['AM (R)','W'],['ST (C)','ST'],['GK','GK']];
const SCO = []; for (let i = 0; i < 1000; i++) { const [pos, g] = CG[i % 10]; SCO.push({ id: 900000 + i, name: 'Cand ' + i, club: 'Club ' + (i % 60), nation: '잉글랜드', division: ['리그 원','챔피언십','리그 투'][i % 3], pos, group: g, age: 17 + (i % 18), apps: i % 30, starts: i % 25, goals: i % 7, assists: i % 5, minutes: (i % 30) * 80, rating: 6.4 + (i % 9) / 10, valueMin: '£' + (100 + i % 900) + 'K', valueMax: '£' + (200 + i % 900) + 'K', contract: '2029-06-30', wage: 1500 + (i % 40) * 100, attrs: AT(6 + (i % 12), i) }); }
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', gdate: '2027-10-20', season: '2027/28', patch: { seasonComplete: false, squad: SQ, scouting: SCO } }, o)));
ctl({});
const sleep = ms => new Promise(r => setTimeout(r, ms)); const out = { label: LABEL };
const INIT = `(() => { const I = new Set(); const si = setInterval, ci = clearInterval; window.setInterval = function () { const id = si.apply(this, arguments); I.add(id); return id; }; window.clearInterval = function (id) { I.delete(id); return ci.apply(this, arguments); };
  let L = 0; const ae = EventTarget.prototype.addEventListener, re = EventTarget.prototype.removeEventListener; const W = new WeakMap();
  EventTarget.prototype.addEventListener = function (t, f, o) { if (f) { let m = W.get(this); if (!m) W.set(this, m = new Set()); const k = t + '|' + (typeof o === 'object' ? !!(o && o.capture) : !!o); if (!m.has(f) || !m.has(k + f)) { } const key = f; const s = (this.__lk = this.__lk || new Map()); const ks = s.get(k) || new Set(); if (!ks.has(f)) { ks.add(f); s.set(k, ks); if (this === window || this === document || this === document.body || this === document.documentElement) L++; } } return ae.apply(this, arguments); };
  EventTarget.prototype.removeEventListener = function (t, f, o) { const k = t + '|' + (typeof o === 'object' ? !!(o && o.capture) : !!o); const s = this.__lk && this.__lk.get(k); if (s && s.delete(f) && (this === window || this === document || this === document.body || this === document.documentElement)) L--; return re.apply(this, arguments); };
  window.__lag = () => ({ iv: I.size, gl: L }); })();`;
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const exe = undefined; const b = await chromium.launch({ args: ['--js-flags=--expose-gc'] });
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(`try{localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1')}catch(e){}` + INIT);
  const pg = await ctx.newPage(); const errs = []; pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
  const reqs = []; pg.on('requestfinished', async r => { try { const s = await r.sizes(); reqs.push({ u: r.url().replace(/^https?:\/\/[^/]+/, '').split('?')[0], q: r.url().includes('?'), b: s.responseBodySize, t: Date.now() }); } catch (e) { } });
  const cdp = await ctx.newCDPSession(pg);
  const heap = async () => { await pg.evaluate(() => { try { gc(); gc(); } catch (e) { } }); const m = (await cdp.send('Runtime.getHeapUsage')).usedSize; const n = await pg.evaluate(() => document.getElementsByTagName('*').length); const l = await pg.evaluate(() => window.__lag()); return { mb: +(m / 1048576).toFixed(2), nodes: n, iv: l.iv, gl: l.gl }; };
  // ① first launch → first click lands (click 선수단 then 이적시장 tab; done when the view is shown)
  const t0 = Date.now(); await pg.goto('http://127.0.0.1:' + PORT + '/', { waitUntil: 'commit' });
  let tPaint = null, tClick = null;
  for (let i = 0; i < 400 && tClick == null; i++) {
    const r = await pg.evaluate(() => { const s = document.querySelector('#subs .sub[data-view="squad"]'); if (!s || !window.YG) return 0; const ok = !!document.querySelector('#view-now *'); if (!ok) return 1; s.click(); const v = document.getElementById('view-squad'); return v && v.offsetParent && v.children.length ? 3 : 2; }).catch(() => 0);
    if (r >= 1 && tPaint == null) tPaint = Date.now() - t0; if (r === 3) tClick = Date.now() - t0; else await sleep(20);
  }
  out.firstPaint = tPaint; out.firstClick = tClick; await sleep(2500);
  // ② 1,000 candidates: open 이적시장 › 추천 (rank), purpose change (re-sort), 후보 전체 sort, kw pos filter
  const timeIt = async (fn) => pg.evaluate(async (src) => { const t = performance.now(); (0, eval)(src)(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return +(performance.now() - t).toFixed(1); }, '(' + fn + ')');
  out.scList = await pg.evaluate(() => { try { return YG.scModel ? YG.scModel(window.__d || null) && 0 : 0; } catch (e) { return -1; } });
  out.openScout = await timeIt(() => document.querySelector('#subs .sub[data-view="scout"]').click());
  out.scRows = await pg.evaluate(() => document.querySelectorAll('#view-scout [data-scp]').length);
  out.purpose = [];
  for (const p of ['future', 'now', 'future', 'now']) out.purpose.push(await pg.evaluate(async (p) => { const b = document.querySelector('#view-scout [data-scpur="' + p + '"],#view-scout [data-purpose="' + p + '"]'); if (!b) return null; const t = performance.now(); b.click(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return +(performance.now() - t).toFixed(1); }, p));
  out.poolOpen = await timeIt(() => document.querySelector('#view-scout [data-sctab="pool"]').click());
  out.poolRows = await pg.evaluate(() => document.querySelectorAll('#view-scout tr, #view-scout .pl-row').length);
  out.poolSort = [];
  for (const s of ['new', 'deal', 'score']) out.poolSort.push(await pg.evaluate(async (s) => { const b = document.querySelector('#view-scout [data-plsort="' + s + '"]'); if (!b) return null; const t = performance.now(); b.click(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return +(performance.now() - t).toFixed(1); }, s));
  out.kwOpen = await timeIt(() => document.querySelector('#view-scout [data-sctab="kw"]').click());
  out.kwPos = await pg.evaluate(async () => { const b = document.querySelectorAll('#view-scout [data-sckpos]')[2]; if (!b) return null; const t = performance.now(); b.click(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return +(performance.now() - t).toFixed(1); });
  await timeIt(() => document.querySelector('#view-scout [data-sctab="rank"]').click());
  // ③ status checks while nothing changes: 30 s on 이적시장 (requests, bytes, scouting DOM rewrites)
  await pg.evaluate(() => { window.__mut = 0; new MutationObserver(m => { window.__mut += m.length; }).observe(document.getElementById('view-scout'), { childList: true, subtree: true }); });
  const r0 = reqs.length, tq = Date.now(); await sleep(30000);
  const rq = reqs.slice(r0); const by = {}; rq.forEach(r => { const k = r.u; by[k] = by[k] || { n: 0, kb: 0 }; by[k].n++; by[k].kb += r.b / 1024; }); Object.values(by).forEach(v => v.kb = +v.kb.toFixed(1));
  out.idle30 = { req: rq.length, kb: +(rq.reduce((s, r) => s + r.b, 0) / 1024).toFixed(1), by, scMut: await pg.evaluate(() => window.__mut) };
  // ③b one real change (version bump with same list): does the list get resent / table rewritten?
  await pg.evaluate(() => { window.__mut = 0; }); const r1 = reqs.length; ctl({ bump: 1 }); await sleep(6000);
  out.bump = { req: reqs.length - r1, kb: +(reqs.slice(r1).reduce((s, r) => s + r.b, 0) / 1024).toFixed(1), scMut: await pg.evaluate(() => window.__mut) };
  // ④ long run: 50 tab round trips (all menu views), 20 overlay open/close, idle
  const views = await pg.evaluate(() => [...document.querySelectorAll('#subs .sub[data-view]')].map(x => x.getAttribute('data-view')));
  out.views = views.length; out.h0 = await heap();
  const sw = [];
  for (let i = 0; i < 50; i++) for (const v of [views[i % views.length], 'now']) sw.push(await pg.evaluate(async (v) => { const s = document.querySelector('#subs .sub[data-view="' + v + '"]'); if (!s) return 0; const t = performance.now(); s.click(); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); return [v, performance.now() - t]; }, v));
  const pv = {}; sw.forEach(([v, x]) => { if (v) (pv[v] = pv[v] || []).push(+x.toFixed(0)); }); out.perView = pv; const sw2 = sw.map(x => x[1]); sw2.sort((a, c) => a - c); out.sw = { n: sw2.length, p50: +sw2[sw2.length >> 1].toFixed(1), p95: +sw2[Math.floor(sw2.length * .95)].toFixed(1), max: +sw2[sw2.length - 1].toFixed(1) };
  out.h50 = await heap();
  // overlay page: open → 6 s → close, 20× (each is what Yagobi.exe does when an overlay window opens); main page heap after
  const ov = []; for (let i = 0; i < 20; i++) { const o = await ctx.newPage(); await o.goto('http://127.0.0.1:' + PORT + '/?overlay=1&cap=1'); await sleep(i < 2 ? 3000 : 1200); if (i === 0 || i === 19) ov.push(await o.evaluate(() => { try { gc(); } catch (e) { } return { mb: +(performance.memory.usedJSHeapSize / 1048576).toFixed(2), ...window.__lag() }; })); await o.close(); }
  out.overlay = ov; out.hOv = await heap();
  // overlay hide/show inside one page (visibility) 20× → timers must not pile up
  const o2 = await ctx.newPage(); await o2.goto('http://127.0.0.1:' + PORT + '/?overlay=1&cap=1'); await sleep(3000); const oa = await o2.evaluate(() => window.__lag());
  for (let i = 0; i < 20; i++) { await o2.evaluate((h) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => h }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => h ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); }, i % 2 === 0); await sleep(300); }
  out.ovVis = { before: oa, after: await o2.evaluate(() => window.__lag()) }; await o2.close();
  // idle with a live match running (dashboard), IDLE min
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 6 });
  await pg.evaluate(() => document.querySelector('#subs .sub[data-view="now"]').click());
  const rL = reqs.length; const hs = []; for (let m = 0; m <= IDLE; m++) { if (m) await sleep(60000); hs.push(await heap()); }
  out.idleLive = hs; { const rq = reqs.slice(rL); const by = {}; rq.forEach(r => { by[r.u] = by[r.u] || { n: 0, kb: 0 }; by[r.u].n++; by[r.u].kb += r.b / 1024; }); Object.values(by).forEach(v => v.kb = +v.kb.toFixed(0)); out.liveReq = { min: IDLE, req: rq.length, kb: +(rq.reduce((s, r) => s + r.b, 0) / 1024).toFixed(0), by }; } out.errs = errs.slice(0, 8); out.errN = errs.length;
  fs.writeFileSync((process.env.OUT || '/tmp/lag') + '/' + LABEL + '.json', JSON.stringify(out, null, 1)); console.log(JSON.stringify(out));
  await b.close(); srv.kill();
})().catch(e => { console.error(e); process.exit(1); });
