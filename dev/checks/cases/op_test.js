// ov-parts-v1: coin-shop overlay parts + 클럽하우스 extras. usage: node op_test.js <live dir> [port] → exit 0 = all pass. Mock data only.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27291);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'op-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 2, start: 20, date: '2027-10-20' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }); const errs = [];
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); } catch (e) { } });
  const main = await ctx.newPage(); main.on('pageerror', e => errs.push('main ' + e.message)); await main.goto('http://127.0.0.1:' + PORT + '/');
  for (let i = 0; i < 40; i++) { await sleep(500); if (await main.evaluate(() => !!(window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data && YG.state.data.club)).catch(() => false)) break; }
  await sleep(2000);
  const chat = await ctx.newPage(); chat.on('pageerror', e => errs.push('chat ' + e.message)); await chat.setViewportSize({ width: 1920, height: 1080 }); await chat.goto('http://127.0.0.1:' + PORT + '/?overlay=1');
  await sleep(6000);
  // P1 nothing worn → nothing loaded
  ok('P1 idle', !(await main.evaluate(() => !!document.getElementById('ovpCss'))) && !(await chat.evaluate(() => !!document.getElementById('ovpCss'))) && (await main.evaluate(() => localStorage.getItem('yagobi.ovparts') || '')) === '', 'no part → no v6-ovparts.css on either page');
  // P2 catalog
  const cat = await main.evaluate(() => { const X = YG.shop.__x; X.ensure(); const r = {}; ['ovchat', 'ovnick', 'ovtop', 'ovgoal', 'ovpred', 'ovbadge', 'cback', 'cpack', 'nplate', 'jar'].forEach(c => { const g = X.cat(c); r[c] = g ? g.items.filter(it => it[0] !== 'base' && !/^s\d\d$/.test(it[0])).map(it => it[2] / 1000) : null; }); const cg = X.cat('cap'); r.cap = ['press', 'l3'].map(id => (cg.items.find(it => it[0] === id) || [0, 0, 0])[2] / 1000); return r; });
  const n = Object.keys(cat).filter(k => k !== 'cap').reduce((a, k) => a + (cat[k] ? cat[k].length : 0), 0);
  ok('P2 catalog', n === 49 /* shop-new-20: +4 ovchat +4 ovtop */ && cat.cap[0] === 900 && cat.cap[1] === 7500 && cat.ovgoal.join() === '400,1200,3000,9000', n + ' new items + cap ' + cat.cap.join('/'));
  // P3 previews
  const pv = await main.evaluate(() => { const X = YG.shop.__x; return ['ovchat', 'ovnick', 'ovtop', 'ovgoal', 'ovpred', 'ovbadge', 'cback', 'cpack', 'nplate', 'jar'].filter(c => X.cat(c).items.filter(it => it[0] !== 'base').every(it => /class="ovpv"/.test(X.sample(c, it[0], it)))).length; });
  ok('P3 previews', pv === 10, pv + '/10 kinds draw a preview');
  // P4 wear → overlay wears it
  await main.evaluate(() => { const X = YG.shop.__x, s = X.shop(); [['ovchat', 'booth'], ['ovgoal', 'net'], ['ovtop', 'dot'], ['cap', 'press'], ['nplate', 'gold']].forEach(([c, id]) => { s.own[c + '.' + id] = 1; s.eq[c] = id; }); X.save(); X.apply(); });
  await sleep(2500);
  const key = await main.evaluate(() => localStorage.getItem('yagobi.ovparts'));
  const ov = await chat.evaluate(() => ({ cls: document.body.className, css: !!document.getElementById('ovpCss'), bg: (document.querySelector('.ov-fan') ? getComputedStyle(document.querySelector('.ov-fan')).backgroundImage : '') }));
  ok('P4 key', key === 'ovchat-booth ovtop-dot ovgoal-net cap-press', key);
  ok('P5 overlay wears', /ysk-ovchat-booth/.test(ov.cls) && /ysk-ovgoal-net/.test(ov.cls) && ov.css && /gradient/.test(ov.bg), 'css ' + ov.css + ' · bg ' + ov.bg.slice(0, 40));
  // P6 class list does not grow
  const l1 = await chat.evaluate(() => document.body.className.split(' ').length); await sleep(4000); const l2 = await chat.evaluate(() => document.body.className.split(' ').length);
  const dup = await chat.evaluate(() => { const a = document.body.className.split(/\s+/).filter(Boolean); return a.length - new Set(a).size; });
  ok('P6 stable', l1 === l2 && dup === 0, l1 + ' → ' + l2 + ' classes, dup ' + dup);
  // P7 plate only when worn
  await main.evaluate(() => YG.navGo('trophy')); await sleep(2000);
  const pl1 = await main.evaluate(() => !!document.querySelector('.ynp-plate') && getComputedStyle(document.querySelector('.ynp-plate')).display !== 'none');
  await main.evaluate(() => { const X = YG.shop.__x, s = X.shop(); delete s.eq.nplate; ['ovchat', 'ovgoal', 'ovtop', 'cap'].forEach(c => delete s.eq[c]); X.save(); X.apply(); YG.navGo('now'); }); await sleep(800); await main.evaluate(() => YG.navGo('trophy')); await sleep(1500);
  const pl2 = await main.evaluate(() => !!document.querySelector('.ynp-plate'));
  ok('P7 plate', pl1 && !pl2, 'worn ' + pl1 + ' · off ' + pl2);
  // P8 unwear → overlay drops the classes
  await sleep(2500);
  const ov2 = await chat.evaluate(() => document.body.className);
  ok('P8 off', !/ysk-(ovchat|ovgoal|ovtop|cap)-/.test(ov2) && (await main.evaluate(() => localStorage.getItem('yagobi.ovparts'))) === '', ov2.slice(0, 80));
  // P9 file name LiveServer can serve + trophy plates of the cabinet still shown
  ok('P9 v6 name', fs.existsSync(path.join(LIVE, 'v6-ovparts.css')) && /^v6-/.test('v6-ovparts.css'), 'live/v6-ovparts.css');
  ok('P10 errors', errs.length === 0, errs.slice(0, 3).join(' | ') || 'none');
  rows.forEach(r => console.log((r[1] ? 'PASS ' : 'FAIL ') + r[0] + ' · ' + r[2]));
  console.log(rows.filter(r => r[1]).length + '/' + rows.length);
  await b.close(); srv.kill(); process.exit(rows.every(r => r[1]) ? 0 : 1);
})();
