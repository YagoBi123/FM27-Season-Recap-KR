// 앞 세이브 이름을 그대로 쓰는 새 게임(다른 구단)은 모드 파일도 따로 쓴다 (cid-club-v2, PC 12-26: 버밍엄 다음에 만든 서울 이랜드).
// usage: node cidclub_test.js <live dir> [port] → exit 0 = all pass.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27283);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'cidc-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const CLUB = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8')).club;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SAVE = '"가나 - 앞 구단 (v02)"', START = '잉글랜드 - 2026년/7월/13일', CAREER = SAVE + '|' + START;
const ctl = (club, gdate) => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', career: CAREER, club, season: '2026/27', gdate, patch: { recent: [], lastMatch: null, liveMatch: { scores: [] }, careerLink: { save: SAVE, linked: '"가나 - 앞 구단"', candidates: [] } } }));
const rows = []; const ok = (id, cond, msg) => rows.push([id, !!cond, msg]);
(async () => {
  ctl(CLUB, '2026-07-14');
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { env: {...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('v52')}, windowsHide:true, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const run = async split => {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 800 } }), pg = await ctx.newPage(), gens = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.route('**/api/career-link', rt => { const q = JSON.parse(rt.request().postData() || '{}'); if (q.action === 'gen') gens.push(q.gen); rt.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
    await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
    await pg.evaluate(a => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); if (a.split) localStorage.setItem('yagobi.csplit', JSON.stringify(a.split));
      if (a.old) localStorage.setItem('yagobi.matches.' + a.c, JSON.stringify({ list: [1, 2, 3, 4].map(i => ({ id: 'm' + i, date: '2027-04-0' + i, home: '앞 구단', away: '상대 ' + i, hs: 1, as: 0, mineHome: true })) })); }, { c: CAREER, split, old: true });
    await pg.goto('http://127.0.0.1:' + PORT + '/'); await pg.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.career, null, { timeout: 30000 }); await sleep(3000);
    const r = await pg.evaluate(() => ({ id: YG.state.data.career, bar: !!document.getElementById('linkCard'), sp: JSON.parse(localStorage.getItem('yagobi.csplit') || '{}'), old: JSON.parse(localStorage.getItem([...Array(localStorage.length)].map((_, i) => localStorage.key(i)).find(k => /^yagobi\.matches\..*일$/.test(k)) || '') || '{}') }));
    r.gens = gens; r.ctx = ctx; r.pg = pg; return r;
  };
  let r = await run(null);
  ok('split', r.id === CAREER + '#' + CLUB, 'the new game has a career of its own: ' + r.id);
  ok('mod', /^#c[0-9a-f]{6}$/.test(r.gens[r.gens.length - 1] || ''), 'the mod files it under a name of its own: ' + JSON.stringify(r.gens));
  ok('bar', !r.bar, "no '예전 세이브를 같이 보고 있어요' bar");
  // the old save loaded again: the mod goes back to the first name
  ctl('앞 구단', '2027-04-20'); await sleep(500); await r.pg.reload(); await r.pg.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.club === '앞 구단', null, { timeout: 30000 }).catch(() => { }); await sleep(3000);
  const back = await r.pg.evaluate(() => YG.state.data.career);
  ok('back', back === CAREER && r.gens[r.gens.length - 1] === '', 'the old save keeps its own: ' + back + ' ' + JSON.stringify(r.gens)); await r.ctx.close();
  // a split made before this version stays with the files it already has
  ctl(CLUB, '2026-07-15'); r = await run({ [CAREER]: { home: '앞 구단', split: { [CLUB]: 1 } } });
  ok('old-split', r.id === CAREER + '#' + CLUB && !r.gens.some(g => g), 'an earlier split keeps its files: ' + JSON.stringify(r.gens)); await r.ctx.close();
  ok('err', !errs.length, 'page errors ' + errs.slice(0, 2));
  await b.close(); srv.kill();
  for (const [id, y, m] of rows) console.log((y ? '✅ ' : '❌ ') + id + ' · ' + m); process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.log('ERR', e); process.exit(2); });
