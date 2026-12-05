// park-v1 test: node park_test.js <port> <run dir>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [PORT, RUN] = [process.argv[2], process.argv[3]]; const U = 'http://127.0.0.1:' + PORT + '/';
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(o)); const sleep = ms => new Promise(r => setTimeout(r, ms));
const A = 'Test|2026-07-01', B = '"BIRMINGHAM CITY"|잉글랜드 - 2026년/7월/1일', C = '"CHARLTON ATHLETIC (v03)"|잉글랜드 - 2026년/7월/13일';
function fams(id, mb, salt) { const o = {}; const per = mb * 1024 * 1024 / 2 / 6;
  ['matches', 'cards', 'scpool', 'aipc'].forEach((f, i) => { o['yagobi.' + f + '.' + id] = JSON.stringify(f === 'matches' ? { list: [{ id: 'm' + salt, date: '2026-09-01', home: 'X', away: 'Y', hs: '1', as: '0', pad: salt.repeat(per / salt.length | 0) }] } : { pad: (salt + i).repeat(per / (salt.length + 1) | 0) }); });
  o['yagobi.perf.' + id + '|Club|2026/27'] = JSON.stringify({ pad: salt.repeat(per / salt.length | 0) });
  o['yagobi.sgrow.Club.' + id] = JSON.stringify({ pad: salt.repeat(per / salt.length | 0) });
  o['yagobi.fanclub.' + id] = JSON.stringify({ coins: 1234, salt });
  return o; }
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) process.exitCode = 1; };
(async () => {
  const dir = fs.mkdtempSync('/tmp/pkprof-'); ctl({ mode: 'idle', career: A });
  const cx = await chromium.launchPersistentContext(dir, { viewport: { width: 1500, height: 950 } }); const pg = cx.pages()[0] || await cx.newPage();
  pg.on('pageerror', e => console.log('PAGEERR', e.message));
  await pg.addInitScript("try{localStorage.setItem('yagobi.whatsnew','9.9.9')}catch(e){}");
  await pg.goto(U); await sleep(3000);
  const SA = fams(A, 2.5, 'a'), SB = fams(B, 3.5, 'b'), SC = fams(C, 3.5, 'c');
  await pg.evaluate(o => { for (const k in o) localStorage.setItem(k, o[k]); }, Object.assign({}, SA, SB));
  const kb = () => pg.evaluate(() => { let t = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); t += k.length + localStorage.getItem(k).length; } return Math.round(t * 2 / 1024); });
  console.log('desk with A+B', await kb(), 'KB');
  await pg.reload(); await sleep(4000);
  const park = () => pg.evaluate(() => new Promise(r => YG.loadMod('park', () => YG.mods.park.park(YG.data ? YG.data() : null, r))));
  console.log('YG.data?', await pg.evaluate(() => typeof YG.data));
  let t0 = Date.now(); await park(); console.log('park ms', Date.now() - t0);
  const has = ks => pg.evaluate(ks => ks.map(k => localStorage.getItem(k)), ks);
  let v = await has(Object.keys(SB)); ok(v.filter(x => x != null).length === 1, 'B parked (only wallet left): ' + v.map(x => x == null ? 0 : 1).join(''));
  v = await has(Object.keys(SA)); ok(v.every((x, i) => x != null), 'A still on desk'); const SA2 = await pg.evaluate(ks => { const o = {}; ks.forEach(k => o[k] = localStorage.getItem(k)); return o; }, Object.keys(SA));
  console.log('desk after park', await kb(), 'KB');
  // C arrives (would not fit next to A+B before)
  await pg.evaluate(o => { for (const k in o) localStorage.setItem(k, o[k]); }, SC); ok(true, 'C written next to A (total A+B+C ~9.5MB+)');
  await park(); v = await has(Object.keys(SC)); ok(v.filter(x => x != null).length === 1, 'C parked');
  const idx = await pg.evaluate(() => JSON.parse(localStorage.getItem('yagobi.park.idx') || '{}')); ok(idx[B] && idx[C], 'index lists B and C: ' + JSON.stringify(Object.values(idx).map(x => x.name + ' ' + x.kb + 'KB')));
  // FM loads save B
  ctl({ mode: 'idle', career: B }); t0 = Date.now();
  for (let i = 0; i < 40; i++) { await sleep(250); const b0 = await pg.evaluate(k => localStorage.getItem(k) != null, 'yagobi.cards.' + B); if (b0) break; }
  console.log('restore seen after ms', Date.now() - t0); await sleep(1500);
  v = await has(Object.keys(SB)); console.log('B diff:', Object.keys(SB).filter((k, i) => v[i] !== SB[k]).map((k,i)=>k.slice(0,22)+' '+(v[Object.keys(SB).indexOf(k)]||'').length+'/'+SB[k].length)); ok(v.every((x, i) => x === SB[Object.keys(SB)[i]] || /matches|cards/.test(Object.keys(SB)[i])), 'B back (app-owned matches/cards may be rewritten)');
  v = await has(Object.keys(SA)); ok(v.filter(x => x != null).length === 1, 'A parked on switch');
  ok((await pg.evaluate(() => (YG.data() || {}).career)) === B, 'app now on B');
  console.log('desk on B', await kb(), 'KB');
  // back to A
  ctl({ mode: 'idle', career: A }); await sleep(4000);
  v = await has(Object.keys(SA)); ok(v.every((x, i) => x === SA2[Object.keys(SA)[i]] || Object.keys(SA)[i].indexOf('matches') > 0), 'A back, byte-identical');
  // backup file export includes the warehouse
  const exp = await pg.evaluate(() => new Promise(r => YG.mods.park.exportAll(o => r(Object.keys(o)))));
  ok(exp.includes(B) && exp.includes(C), 'export has B and C');
  // split of a file
  const sp = await pg.evaluate(([a, b, c]) => { const items = Object.assign({}, a, b, c); const s = YG.mods.park.split(items, YG.data()); return [Object.keys(s.desk).length, Object.keys(s.park)]; }, [SA, SB, SC]);
  ok(sp[1].length === 2 && sp[0] === Object.keys(SA).length + 2, 'file split: desk ' + sp[0] + ' keys, park ' + sp[1].length + ' saves');
  const log = fs.existsSync(path.join(RUN, 'applog.txt')) ? fs.readFileSync(path.join(RUN, 'applog.txt'), 'utf8').split('\n').filter(l => /park|storage/.test(l)) : [];
  console.log(log.slice(-12).join('\n'));
  await cx.close();
})();
