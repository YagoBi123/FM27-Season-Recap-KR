// 시즌 보관함 (season-vault-v1): 결산이 8시즌을 넘어도 지워지지 않는지, 예전 기록이 그대로 옮겨지는지.
// usage: node rvault_test.js <live dir> [port] → exit 0 = all pass.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27281), U = 'http://127.0.0.1:' + PORT;
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'rvault-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const BASE = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CAR = '"보관 시험"|잉글랜드 - 2014년/7월/1일', CLUB = BASE.club, sea = y => y + '/' + String(y + 1).slice(2);
let bump = 1;
const ctl = (y, end, more, mode) => { const g = end ? (y + 1) + '-06-01' : y + '-10-01';
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: mode || 'idle', t0: Date.now() / 1000, speed: 5, start: 5, career: CAR, club: CLUB, season: sea(y), date: g, gdate: g, bump: ++bump, patch: Object.assign({ gameDate: g, lastMatch: null, liveMatch: { scores: [] },
    seasonComplete: !!end, readyForFinalReview: !!end, phase: end ? 'review' : 'season', next: end ? [] : BASE.next, status: Object.assign({}, BASE.status, end ? { played: 38, remaining: 0, points: 40 + y % 40, position: 1 + y % 20 } : {}) }, more || {}) }, {}))); return g; };
const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m || '']);
const snap = y => ({ id: CLUB + '|' + sea(y), season: sea(y), club: CLUB, pos: 1 + y % 20, at: (y + 1) + '-06-01', d: Object.assign({}, BASE, { liveMatch: undefined, season: sea(y), gameDate: (y + 1) + '-06-01', seasonComplete: true, readyForFinalReview: true, status: Object.assign({}, BASE.status, { played: 38, remaining: 0, points: 40 + y % 40, position: 1 + y % 20 }) }) });
const page = y => ({ id: CLUB + '|' + sea(y), season: sea(y), club: CLUB, pos: 3, title: '옛 결산', html: '<h2>옛 결산 ' + sea(y) + '</h2>', at: (y + 1) + '-06-01' });
(async () => {
  ctl(2028);
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { env: {...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('v52')}, windowsHide:true, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const open = async seed => { const c = await b.newContext({ viewport: { width: 1600, height: 900 } }), pg = await c.newPage(); pg.on('pageerror', e => errs.push(String(e).slice(0, 160)));
    await pg.goto(U + '/api/version'); await pg.evaluate(s => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.rc.look', 'now'); localStorage.setItem('yagobi.v6.tour', '1'); Object.keys(s).forEach(k => localStorage.setItem(k, JSON.stringify(s[k]))); }, seed || {});
    await pg.goto(U + '/'); await pg.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.gameDate, null, { timeout: 20000 }); return pg; };
  const go = async (pg, y, end, more, mode) => { const g = ctl(y, end, more, mode); await pg.waitForFunction(a => YG.state.data.gameDate === a, g, { timeout: 20000 }); await sleep(500); };
  const K = w => 'yagobi.' + w + '.' + CAR;
  const list = pg => pg.evaluate(async k => { const t = await YG.records.read(k, true); return t ? JSON.parse(t) : null; }, K('rvault'));
  const ls = (pg, w) => pg.evaluate(k => (JSON.parse(localStorage.getItem(k) || '[]')).map(x => x.season), K(w));
  const pick = async (pg, id) => { await pg.evaluate(i => YG.reviewOpen('home', i), id); await pg.waitForFunction(() => { const v = document.getElementById('view-review'); return v && !v.hidden && v.querySelector('[data-yb-season]') && !/꺼내고/.test(v.textContent); }, null, { timeout: 15000 }); await sleep(250);
    return pg.evaluate(() => { const v = document.getElementById('view-review'), s = v.querySelector('[data-yb-season]'); return { sel: s.selectedOptions[0].textContent, val: s.value, n: s.options.length, text: v.innerText.slice(0, 3000), full: !!v.querySelector('.da-hero, .da-kpi') }; }); };

  // 1. a career that already played: 8 full recaps (2020–27), 14 old pages (2014–27)
  const S8 = [], P14 = []; for (let y = 2020; y < 2028; y++) S8.push(snap(y)); for (let y = 2014; y < 2028; y++) P14.push(page(y));
  let pg = await open({ [K('rvsnaps')]: S8, [K('reviews')]: P14 });
  const before = await pg.evaluate(a => a.map(k => localStorage.getItem(k)), [K('rvsnaps'), K('reviews')]);
  await sleep(1500); ok('idle-nothing', !(await list(pg)) && !(await pg.evaluate(() => !!YG.mods.rvault)), 'nothing is loaded or written until the recap opens');
  let r = await pick(pg, 'live'); await sleep(2500);
  let L = await list(pg);
  ok('copy-all', L && L.length === 14 && L.filter(x => x.kind === 'snap').length === 8, '8 full + 6 old pages copied: ' + (L && L.length));
  ok('old-kept', JSON.stringify(before) === JSON.stringify(await pg.evaluate(a => a.map(k => localStorage.getItem(k)), [K('rvsnaps'), K('reviews')])), 'the old stores are byte-identical');
  const w1 = JSON.stringify(L); await pg.evaluate(() => YG.mods.rvault.sync(YG.state.data)); ok('twice', JSON.stringify(await list(pg)) === w1, 'a second run adds nothing');

  // 2. twelve more season ends: 2028 … 2039
  for (let y = 2028; y < 2040; y++) { await go(pg, y, false); await go(pg, y, true); await pg.waitForFunction(async a => { const t = await YG.records.read(a[0], true); return t && t.indexOf(a[1]) > 0; }, [K('rvault'), '"' + sea(y) + '"'], { timeout: 15000 }).catch(() => { }); }
  await go(pg, 2040, false); L = await list(pg);
  const want = []; for (let y = 2014; y < 2040; y++) want.push(sea(y));
  ok('keep-26', L && want.every(s => L.some(x => x.season === s)) && L.length === 26, '26 seasons in the vault: ' + (L && L.length));
  ok('list-8', (await ls(pg, 'rvsnaps')).length === 8, 'localStorage list is back to the last 8: ' + (await ls(pg, 'rvsnaps')).join(' '));
  // 3. the oldest full recap (2020/21, long gone from the last 8) opens as a full recap after a restart
  await pg.reload(); await pg.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.gameDate, null, { timeout: 20000 });
  await pick(pg, 'live'); await pg.waitForFunction(() => document.querySelectorAll('#view-review [data-yb-season] option').length >= 27, null, { timeout: 15000 }).catch(() => { });
  r = await pick(pg, CLUB + '|2020/21'); ok('open-old', r.full && /^2020\/21/.test(r.sel) && !/보관본/.test(r.sel), r.sel + ' full=' + r.full);
  if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  const opts = await pg.evaluate(() => [...document.querySelectorAll('#view-review [data-yb-season] option')].map(o => o.value));
  ok('menu', want.every(s => opts.filter(o => o === CLUB + '|' + s || o === 'past|' + CLUB + '|' + s).length === 1), 'each season once in the menu: ' + opts.length);
  r = await pick(pg, CLUB + '|2014/15'); ok('open-page', /옛 결산 2014\/15/.test(r.text), 'an old-style page still opens');
  r = await pick(pg, 'past|' + CLUB + '|2022/23'); ok('open-past-link', r.full && /^2022\/23/.test(r.sel), 'a yearbook link finds the full recap');
  // 4. a damaged row does not stop the others
  await pg.evaluate(async k => { const o = await YG.records.read(k, true); YG.records.write(k, 'gz1:AAAA', o); await YG.records.flush(); }, K('rvault') + '#' + CLUB + '|2021/22');
  r = await pick(pg, CLUB + '|2021/22'); ok('damaged', /열지 못했어요/.test(r.text), 'says it cannot be opened'); r = await pick(pg, CLUB + '|2020/21'); ok('damaged-others', r.full, 'the others open');
  // 5. backup takes the vault along
  const inBk = await pg.evaluate(id => new Promise(res => YG.loadMod('backup', () => { const m = YG.mods.backup, f = m && (m.snap || (m._ && m._.snap)); if (!f) return res('no hook'); f(YG.state.data, 'manual', '', x => { const q = indexedDB.open('yagobi-bk'); q.onsuccess = () => { const g = q.result.transaction('snap').objectStore('snap').get(x.id); g.onsuccess = () => res(Object.keys(g.result.items).filter(k => k.indexOf(id) === 0).length + ' ' + x.kb); }; }); })), K('rvault'));
  ok('backup', /^27 /.test(inBk), 'list + 26 rows in the backup (count, KB): ' + inBk);
  // 6. no write during a match
  await go(pg, 2040, false, null, 'live'); await pg.waitForFunction(() => { const m = (YG.state.data.liveMatch || {}).match; return m && m.live; }, null, { timeout: 15000 }).catch(() => { });
  await pg.evaluate(k => { const a = JSON.parse(localStorage.getItem(k)); a[0].d.division = '바뀐 값'; localStorage.setItem(k, JSON.stringify(a)); }, K('rvsnaps'));
  const m0 = JSON.stringify(await list(pg)); await pg.evaluate(() => YG.mods.rvault.sync(YG.state.data)); const lv = await pg.evaluate(() => 'live:' + !!((YG.state.data.liveMatch || {}).match || {}).live); ok('match-quiet', lv === 'live:true' && JSON.stringify(await list(pg)) === m0, 'nothing written while a match is on ' + lv);
  const kb = await pg.evaluate(async p => { let n = 0, c = 0; for (const k of await YG.records.keys()) if (k.indexOf(p + '#') === 0) { n += (await YG.records.read(k, true)).length; c++; } return [c, Math.round(n / c / 1024)]; }, K('rvault'));
  console.log('size per season KB', kb[1], '· seasons', kb[0], '· raw KB', Math.round(JSON.stringify(S8[0]).length / 1024));
  await pg.context().close();

  // 7. one full season store + full localStorage at the season end: nothing is lost
  ctl(2028); pg = await open({ [K('rvsnaps')]: S8 });
  await pg.evaluate(() => { let n = 1 << 20; while (n > 64) { try { localStorage.setItem('zz' + n + Math.random(), 'x'.repeat(n)); } catch (e) { n >>= 1; } } });
  await go(pg, 2028, true); await sleep(3500); L = await list(pg);
  ok('quota', L && L.length === 9, 'full localStorage: all 9 seasons are in the vault: ' + (L && L.length)); await pg.context().close();
  ok('no-errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  let bad = 0; rows.forEach(x => { if (!x[1]) bad++; console.log((x[1] ? '✅' : '❌') + ' ' + x[0] + ' — ' + x[2]); });
  console.log(bad ? '❌ ' + bad + ' failed' : '✅ all ' + rows.length + ' pass'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('❌ crashed', e); process.exit(2); });
