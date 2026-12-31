// 저장 이름에 (v02) 가 계속 붙는 경우 (cid-chain-v1: PC 12-23, FM 자동 저장이 '… (v02) (v02) (v02)' 로 이름을 늘릴 때마다 새 커리어 · 새 지갑).
// usage: node cidchain_test.js <live dir> [port] → exit 0 = all pass.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27271);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'cidc-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const BASE = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const START = '|잉글랜드 - 2026년/7월/1일', START2 = '|잉글랜드 - 2027년/7월/1일';
const nm = (n, s) => '"체인 테스트' + ' (v02)'.repeat(n) + '"' + (s || START);
let bump = 1, gd = 2;
const ctl = career => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', career: career, club: BASE.club, season: '2026/27', gdate: '2026-09-' + ('0' + (++gd)).slice(-2), bump: ++bump, patch: { lastMatch: null, liveMatch: { scores: [] } } }));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  ctl(nm(0));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { env: {...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('v52')}, windowsHide:true, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch();
  const open = async seed => { const ctx = await b.newContext(); const pg = await ctx.newPage(); await pg.route('**/api/career-link', rt => rt.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
    await pg.goto('http://127.0.0.1:' + PORT + '/api/version'); await pg.evaluate(s => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); Object.keys(s || {}).forEach(k => localStorage.setItem(k, s[k])); }, seed || {});
    await pg.goto('http://127.0.0.1:' + PORT + '/'); return pg; };
  const load = async (pg, career) => { ctl(career); const want = '2026-09-' + ('0' + gd).slice(-2);
    for (let i = 0; i < 50; i++) { await sleep(400); const r = await pg.evaluate(a => !!(window.YG && YG.state && YG.state.data && YG.state.data.gameDate === a), want).catch(() => false); if (r) break; }
    await sleep(2500);
    return pg.evaluate(() => { const d = YG.state.data, all = Object.keys(localStorage).concat((YG.records && YG.records.names && YG.records.names()) || []); return { id: d.career, raw: d.careerRaw, fc: [...new Set(all.filter(k => k.indexOf('yagobi.fanclub.') === 0))].sort() }; }); };

  // 1. a fresh career whose file name grows: one id, one wallet
  let pg = await open(); const seq = []; for (let n = 0; n <= 4; n++) seq.push(await load(pg, nm(n)));
  ok('chain-id', seq.every(r => r.id === nm(0)), 'X → X (v02) ×1…×4 keep one career id: ' + JSON.stringify(seq.map(r => r.id === nm(0))));
  ok('chain-raw', seq[4].raw === nm(4), "FM's own name kept in careerRaw");
  ok('chain-wallet', seq[4].fc.length <= 1 && seq.every(r => JSON.stringify(r.fc) === JSON.stringify(seq[1].fc) || r.fc.length === 0), 'one fan club wallet key for all files: ' + JSON.stringify(seq[4].fc));
  // 2. the same names with another start date are another career
  let r = await load(pg, nm(2, START2));
  ok('other-start', r.id === nm(2, START2), 'same name, other start date → its own id: ' + r.id);
  // 3. a save of another name whose parent was never opened here stands alone; a look-alike name is not a suffix
  r = await load(pg, '"다른 세이브 (v02) (v02)"' + START); ok('no-parent', r.id === '"다른 세이브 (v02) (v02)"' + START, 'unknown parent → own id');
  r = await load(pg, '"체인 테스트 (v02) B"' + START); ok('look-alike', r.id === '"체인 테스트 (v02) B"' + START, "'… (v02) B' is not a suffix of the career: " + r.id);
  const cidMap = await pg.evaluate(() => JSON.parse(localStorage.getItem('yagobi.cid') || '{}'));
  ok('no-rewrite', cidMap['=' + nm(0)] === nm(0) && cidMap['=' + nm(1)] === nm(0), 'earlier decisions unchanged');
  await pg.context().close();

  // 4. a PC that was already split by the old rule: ×2 has its own id and records. ×3 follows ×2 (what was played last), X keeps its own; nothing moves
  const cards2 = JSON.stringify({ list: [{ k: 'a', n: 'x' }], marker: 'split-2' }), cards0 = JSON.stringify({ list: [], marker: 'orig' });
  const seed = { 'yagobi.cid': JSON.stringify({ ['=' + nm(0)]: nm(0), ['체인 테스트' + START]: nm(0), ['=' + nm(1)]: nm(0), ['=' + nm(2)]: nm(2), ['체인 테스트 (v02)' + START]: nm(2) }), ['yagobi.cards.' + nm(2)]: cards2, ['yagobi.cards.' + nm(0)]: cards0 };
  pg = await open(seed);
  r = await load(pg, nm(3)); ok('split-follow', r.id === nm(2), '×3 joins ×2 (its nearest known file), not a new career: ' + r.id);
  r = await load(pg, nm(4)); ok('split-follow2', r.id === nm(2), '×4 too: ' + r.id);
  r = await load(pg, nm(0)); ok('split-orig', r.id === nm(0), 'the original file keeps its own id');
  const kept = await pg.evaluate(async a => { const g = async k => { let v = localStorage.getItem(k); if (v == null && YG.records) { try { v = YG.records.read ? await YG.records.read(k, true) : YG.records.get(k); } catch (e) { v = 'ERR ' + e; } } return typeof v === 'string' ? v : JSON.stringify(v); }; return [await g('yagobi.cards.' + a[0]), await g('yagobi.cards.' + a[1])]; }, [nm(0), nm(2)]); if (process.env.CIDDBG) console.log(kept);
  ok('split-kept', /orig/.test(kept[0] || '') && /split-2/.test(kept[1] || ''), 'both old stores still there, not merged');
  await pg.context().close();

  // 5. a file that has records of its own keeps them (cid-own-v1 still first)
  pg = await open({ 'yagobi.cid': JSON.stringify({ ['=' + nm(0)]: nm(0), ['체인 테스트' + START]: nm(0) }), ['yagobi.cards.' + nm(3)]: JSON.stringify({ list: [{ k: 'z' }], marker: 'own-3' }) });
  r = await load(pg, nm(3)); ok('own-records', r.id === nm(3), 'a file with its own records keeps its id: ' + r.id);
  await pg.context().close();

  await b.close(); srv.kill();
  let bad = 0; rows.forEach(x => { if (!x[1]) bad++; console.log((x[1] ? '✅' : '❌') + ' ' + x[0] + ' — ' + x[2]); });
  console.log(bad ? '❌ ' + bad + ' failed' : '✅ all ' + rows.length + ' pass'); process.exit(bad ? 1 : 0);
})();
