// 새 클럽 부임 경우의 수 (club-join: 버밍엄 → 블랙번 2/23). usage: node cj_test.js <live dir> [port] → exit 0 = all pass.
// cj-card-v1: the joined club's season cards are not given from its numbers before he came. cj-month-v1: month lists keep only our squad.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27264);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'cj-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const BASE = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CAREER = '"cj 테스트"|잉글랜드 - 2026년/7월/1일', NEW = 'Test Rovers';
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', career: CAREER, club: BASE.club, season: '2026/27' }, o)));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  ctl({ gdate: '2027-02-10' });
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { env: {...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('v52')}, windowsHide:true, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/');
  const ready = async (gd, club) => { for (let i = 0; i < 40; i++) { await sleep(500); const r = await pg.evaluate(a => !!(window.YG && YG.state && YG.state.data && YG.state.data.gameDate === a[0] && YG.state.data.club === a[1]), [gd, club]).catch(() => false); if (r) return true; } return false; };
  ok('setup', await ready('2027-02-10', BASE.club), 'old club loaded');
  await sleep(1500);
  const E = (fn, arg) => pg.evaluate(fn, arg);
  // The card album moved out of localStorage. Use the same career-aware
  // reader as the trophy room, and prove we have a nonempty control set.
  const cards = club => E(club => window.YG_CT().cardsAll(YG.state.data).list
    .filter(c => c.club === club).map(c => c.k).sort(),club);
  await pg.waitForFunction(club=>window.YG_CT?.().cardsAll(YG.state.data).list
    .some(c=>c.club===club && c.t==='base'),BASE.club,{timeout:15000});
  const before=await cards(BASE.club);
  ok('C0', before.length>0,'old club already has cards ('+before.length+')');
  // the new club: other names, the same season numbers (FM's season totals at that club)
  const sq = BASE.squad.map((p, i) => Object.assign({}, p, { name: 'Rover ' + i + ' Test', id: 900000 + i }));
  const months = [{ month: '2027-01', from: '2027-01-01', to: '2027-01-31', players: [{ name: BASE.squad[0].name, apps: 4, goals: 2, assists: 0, minutes: 360, rating: 7.4 }] },
    { month: '2027-02', from: '2027-02-01', current: true, players: [{ name: BASE.squad[1].name, apps: 3, goals: 1, assists: 1, minutes: 270, rating: 7.6 }, { name: 'Rover 2 Test', apps: 1, goals: 0, assists: 0, minutes: 90, rating: 6.9 }] }];
  ctl({ gdate: '2027-02-23', club: NEW, bump: 2, patch: { squad: sq, months: months } });
  ok('setup2', await ready('2027-02-23', NEW), 'new club loaded');
  await sleep(2000);
  let r = await E(() => { const d = YG.state.data; return { j: d.clubJoined, sea: d.clubJoinSea, mo: (d.months || []).map(m => m.month + ':' + (m.players || []).map(p => p.name).join(',')) }; });
  ok('J', r.j === '2027-02-23' && r.sea === 1, 'new club join day kept: ' + JSON.stringify({ j: r.j, sea: r.sea }));
  ok('M1', r.mo.length === 1 && /^2027-02:Rover 2 Test$/.test(r.mo[0]), 'month lists: before-join month gone, join month only our squad: ' + JSON.stringify(r.mo));
  // Wait for a real post-transfer album update before asserting zero.
  const updated=await E(()=>{const d=YG.state.data;return !!window.YG_CT().cardsAll(d).cj1?.[d.club+'|'+d.season];});
  ok('C0b',updated,'album processed new club and season');
  const nc = await cards(NEW);
  ok('C1', nc.length === 0, 'no cards for the new club from its numbers before he came (was 22 at 블랙번): ' + JSON.stringify(nc.slice(0, 8)));
  ok('C2',JSON.stringify(await cards(BASE.club))===JSON.stringify(before),
     'old club card keys untouched (' + before.length + ')');
  // nx-done-v1: a fixture already played today (in the results) is not 'next' any more (블랙번 3/9 울브스 after full time)
  const nx = [{ date: '2027-02-23', comp: '프리미어 리그', opp: '울브스', home: true, league: true }].concat(BASE.next.map(g => Object.assign({}, g, { date: '2027-03-01' })));
  const rc = [{ date: '2027-02-23', comp: '프리미어 리그', opp: '울브스', home: true, league: true, res: 'W', gf: 2, ga: 1 }].concat(BASE.recent);
  ctl({ gdate: '2027-02-23', club: NEW, bump: 5, patch: { squad: sq, months: months, next: nx, recent: rc } });
  await sleep(4000);
  r = await E(() => (YG.state.data.next || []).map(g => g.date + ' ' + g.opp)[0]);
  ok('NX1', r && !/울브스/.test(r), 'played fixture dropped from next: ' + r);
  ctl({ gdate: '2027-02-23', club: NEW, bump: 6, patch: { squad: sq, months: months, next: nx } });
  await sleep(4000);
  r = await E(() => (YG.state.data.next || []).map(g => g.date + ' ' + g.opp)[0]);
  ok('NX2', /울브스/.test(r || ''), 'not played yet → still next: ' + r);
  try { const L = fs.readFileSync(path.join(RUN, 'applog.txt'), 'utf8').split('\n').filter(l => /error|Error|TypeError/.test(l)); ok('errors', !L.length, 'app errors: ' + L.slice(0, 3).join(' | ').slice(0, 300)); } catch (e) { ok('errors', true, 'no app log'); }
  await b.close(); srv.kill();
  rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' · ' + r[2]));
  process.exit(rows.every(r => r[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
