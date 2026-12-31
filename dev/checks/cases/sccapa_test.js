// r12-map: generated scout fixtures, test the actual map and entry points.
// sc-capa-v1: scouting score fixes found with a CA/PA answer key (Venezia 12-12): back-line near men, age in 지금, keeper prospects to 26.
// The score itself never reads CA/PA. Same fictional fixture as cmp_test.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], SHOTS = process.argv[3] || '', PORT = +(process.env.PORT || 27356);   // usage: node sccapa_test.js <live> [shotdir]
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'sccapa-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const BASEF = require('./r12_scout_fixture.cjs').writeScoutFixture(RUN); const BASE = JSON.parse(fs.readFileSync(BASEF, 'utf8'));
const AK = ['Pace', 'Acceleration', 'Stamina', 'WorkRate', 'Finishing', 'Composure', 'OffTheBall', 'Movement', 'FirstTouch', 'Technique', 'Dribbling', 'Heading', 'JumpingReach', 'Strength', 'Anticipation', 'Decisions', 'Passing', 'Vision', 'Teamwork', 'Bravery', 'Balance', 'Agility', 'Concentration', 'Determination', 'Flair', 'LongShots', 'Crossing', 'Marking', 'Tackling', 'Positioning'];
const AT = b => { const o = {}; AK.forEach((k, j) => { o[k] = Math.max(3, Math.min(20, b + (j % 3) - 1)); }); return o; };
// our squad: values, minutes, contracts (2028/29 summer window), xG via stats.players
const P = { 'Rumi Wingtest': { age: 28, pos: 'RW', minutes: 3100, apps: 40, starts: 38, goals: 14, rating: 7.32, contract: '2029-06-30', valueMin: '£3M', valueMax: '£4.5M', xg: 8.1 },
  'Dano Centretest': { age: 34, pos: 'ST', minutes: 2300, apps: 33, starts: 26, goals: 11, rating: 7.05, contract: '2029-12-31', valueMin: '£300K', valueMax: '£600K', xg: 10.2 },
  'Naru Loanbench': { age: 25, pos: 'ST', minutes: 520, apps: 14, starts: 4, goals: 2, rating: 6.71, contract: '2029-06-30', valueMin: '£4M', valueMax: '£6M', xg: 2.4 },
  'Rono Middle': { age: 21, pos: 'CM', minutes: 3000, apps: 41, starts: 39, goals: 3, rating: 7.41, contract: '2032-01-31', valueMin: '£2M', valueMax: '£3M', xg: 2.1 },
  'Mino Reserve': { age: 20, pos: 'ST', minutes: 2600, apps: 38, starts: 30, goals: 12, rating: 7.22, contract: '2031-01-31', valueMin: '£1.5M', valueMax: '£2.5M', xg: 11.0 },
  'Binu Creator': { age: 24, pos: 'AMC', minutes: 2900, apps: 38, starts: 35, goals: 8, rating: 7.1, contract: '2031-06-30', valueMin: '£2M', valueMax: '£3M', xg: 7.5 } };
const SQ = BASE.squad.map((p, i) => { const x = P[p.name] || {}; const q = Object.assign({}, p, { attrs: AT(11), minutes: p.minutes || 900 + i * 60, apps: p.apps || 12, starts: p.starts || 8, valueMin: p.valueMin || '£400K', valueMax: p.valueMax || '£800K' }, x); delete q.xg; return q; });
const STATS = Object.assign({}, BASE.stats || {}, { club: BASE.club, players: SQ.map(p => ({ name: p.name, id: p.id, s: { xg: (P[p.name] || {}).xg != null ? P[p.name].xg : Math.max(0, (p.goals || 0) - 0.5), xa: 1 } })) });
// candidates for ST and RW: price vs quality spread, one cheap good one (저평가), one unlucky forward, one clearly worse cheap one
const C = (id, name, b, extra) => Object.assign({ id, name, club: '테스트 FC', nation: '잉글랜드', division: 'EFL 리그 원', pos: 'ST (C)', group: 'ST', age: 25, apps: 30, starts: 28, goals: 9, assists: 3, minutes: 2400, rating: 7.0, valueMin: '£2M', valueMax: '£3M', contract: '2030-06-30', wage: 9000, attrs: AT(b), st: { xg: 9.5 } }, extra || {});
const SCO = [C(101, 'Pricey Star', 16, { valueMin: '£9M', valueMax: '£12M', wage: 30000, rating: 7.4, goals: 15, st: { xg: 14 } }), C(102, 'Cheap Gem', 15, { valueMin: '£500K', valueMax: '£900K', wage: 5000, rating: 7.3, goals: 13, age: 22, st: { xg: 12 } }),
  C(103, 'Unlucky Nine', 14, { valueMin: '£1.5M', valueMax: '£2.2M', goals: 5, st: { xg: 10.4 }, rating: 7.0 }), C(104, 'Mid One', 13, { valueMin: '£2M', valueMax: '£3M' }), C(105, 'Mid Two', 13, { valueMin: '£3M', valueMax: '£4M', wage: 14000 }),
  C(106, 'Cheap Weak', 7, { valueMin: '£100K', valueMax: '£200K', wage: 2000, rating: 6.4, goals: 2, st: { xg: 3 } }), C(107, 'No Price', 13, { valueMin: null, valueMax: null, wage: null }),
  C(108, 'Wing Fair', 14, { pos: 'AM (R)', group: 'W', valueMin: '£2M', valueMax: '£3M' }), C(109, 'Wing Cheap', 15, { pos: 'AM (R)', group: 'W', valueMin: '£600K', valueMax: '£1M', age: 21 }),
  C(110, 'Kav Twin', 11, { age: 30, goals: 11, minutes: 2300, apps: 33, rating: 7.05, st: { xg: 10.2 } }),
  C(111, 'Loan Kid', 15, { age: 20, minutes: 600, apps: 9, starts: 4, valueMin: '£18M', valueMax: '£22M' }), C(112, 'Cheap Kid', 14, { age: 20, minutes: 500, apps: 7, starts: 3, valueMin: '£100K', valueMax: '£200K' }),
  C(113, 'Busy Kid', 15, { age: 21, minutes: 2500, apps: 30, starts: 28, valueMin: '£18M', valueMax: '£22M' })];   // scout-up: one man shaped like Centretest (🧬 ≥65%)

const GKA = { Reflexes: 15, Handling: 13, OneOnOnes: 14, CommandOfArea: 12, AerialReach: 13, Kicking: 11, Throwing: 12, Communication: 12, RushingOut: 10, TendencyToPunch: 8, Eccentricity: 6, Decisions: 13, Positioning: 14, Concentration: 13, Anticipation: 12, Pace: 9, Acceleration: 10, Agility: 13, Composure: 12, Determination: 14, Bravery: 13, Passing: 10, FirstTouch: 9, Technique: 8 };
// back line: a natural right-back vs a right winger with the same attributes; a stronger winger still allowed to lead
SCO.push(C(201, 'True Back', 14, { pos: 'D (R)', group: 'FB', valueMin: '£2M', valueMax: '£3M' }), C(202, 'Wide Man', 14, { pos: 'AM (R)', group: 'W', valueMin: '£2M', valueMax: '£3M' }),
  C(203, 'Star Wide', 17, { pos: 'AM (R)', group: 'W', valueMin: '£2M', valueMax: '£3M' }));
SCO.push(C(204, 'Kid Back', 14, { pos: 'D (R)', group: 'FB', age: 21 }), C(205, 'Kid Wide', 14, { pos: 'AM (R)', group: 'W', age: 21 }),
  C(206, 'Wing Back', 14, { pos: 'D/WB (R)', group: 'FB', valueMin: '£2M', valueMax: '£3M' }));
// centre-back vs holding midfielder, same attributes
SCO.push(C(211, 'Real Stopper', 14, { pos: 'D (C)', group: 'CB' }), C(212, 'Holding Six', 14, { pos: 'DM', group: 'DM' }));
// two strikers, same attributes and price, 32 vs 26
SCO.push(C(221, 'Old Nine', 15, { age: 32 }), C(222, 'Prime Nine', 15, { age: 26 }));
// a 25-year-old keeper (future list used to stop at 24)
SCO.push(C(231, 'Young Keeper', 13, { pos: 'GK', group: 'GK', age: 25, attrs: GKA }), C(232, 'Older Keeper', 13, { pos: 'GK', group: 'GK', age: 27, attrs: GKA }));
const MK = Object.assign({}, BASE.market || {}, { transferBudget: '£15M', transferBudgetRaw: 15000000 });
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', bump: 0, patch: { squad: SQ, scouting: SCO, stats: STATS, market: MK, gameDate: '2028-08-12', season: '2028/29', seasonComplete: false } }));
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: BASEF }) });
  process.on('exit', () => { try { srv.kill(); } catch (e) { } });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = []; const pg = await b.newPage({ viewport: { width: 1280, height: 1000 } }); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(`localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1');`);
  await pg.goto('http://127.0.0.1:' + PORT + '/');
  for (let i = 0; i < 40; i++) { await sleep(400); if (await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club && (YG.state.data.scouting || []).length > 20)).catch(() => false)) break; }
  await pg.evaluate(() => { document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()); YG.state.scTab = 'rank'; YG.navGo('scout'); YG.renderScout(); }); await sleep(800);
  const rk = (grp, side, pur) => pg.evaluate(([g, sd, p]) => { const d = YG.state.data, s = YG.scSlots(d).filter(x => x.group === g && (!sd || x.k.indexOf(sd) === 0 || x.k.slice(-1) === sd))[0] || YG.scSlots(d).filter(x => x.group === g)[0];
    if (!s) return { none: 1, slots: YG.scSlots(d).map(x => x.k + ':' + x.group) }; const R = YG.scRank(d, s, p); return { k: s.k, names: R.map(r => r.pl.name), tot: Object.fromEntries(R.map(r => [r.pl.name, r.ev.total])), near: Object.fromEntries(R.map(r => [r.pl.name, (r.ev.flags || []).some(f => f[0] === 'near')])) }; }, [grp, side, pur]);
  const at = (o, n) => o.names ? o.names.indexOf(n) : -1;
  const fb = await rk('FB', 'R', 'now');
  ok('A1 RB 지금: natural right-back above a winger with the same attributes', at(fb, 'True Back') >= 0 && at(fb, 'Wide Man') >= 0 && at(fb, 'True Back') < at(fb, 'Wide Man'), JSON.stringify(fb).slice(0, 300));
  ok('A2 the winger at RB keeps the 원래 자리 chip and is 10 points down', fb.near && fb.near['Wide Man'] && fb.tot['True Back'] - fb.tot['Wide Man'] >= 9, JSON.stringify(fb.tot).slice(0, 200));
  ok('A3 a clearly better winger can still lead (penalty, not a ban)', at(fb, 'Star Wide') >= 0 && at(fb, 'Star Wide') < at(fb, 'True Back'), fb.names && fb.names.slice(0, 6).join(','));
  const fbF = await rk('FB', 'R', 'future');
  ok('A4 RB 미래: same back-line rule (21세 둘, gap ≥ 9)', at(fbF, 'Kid Back') >= 0 && at(fbF, 'Kid Wide') >= 0 && fbF.tot['Kid Back'] - fbF.tot['Kid Wide'] >= 9, JSON.stringify(fbF.tot).slice(0, 300));
  ok('A5 a 25-year-old outfield man is still out of 미래 (24 cut kept)', at(fbF, 'True Back') < 0, fbF.names && fbF.names.join(','));
  const cb = await rk('CB', '', 'now');
  ok('B1 CB 지금: centre-back above a holding midfielder with the same attributes', at(cb, 'Real Stopper') >= 0 && at(cb, 'Holding Six') >= 0 && at(cb, 'Real Stopper') < at(cb, 'Holding Six') && cb.tot['Real Stopper'] - cb.tot['Holding Six'] >= 9, JSON.stringify(cb).slice(0, 300));
  const st = await rk('ST', '', 'now');
  ok('C1 ST 지금: 26세 ahead of an equal 32세', at(st, 'Prime Nine') >= 0 && at(st, 'Old Nine') >= 0 && at(st, 'Prime Nine') < at(st, 'Old Nine') && st.tot['Prime Nine'] - st.tot['Old Nine'] >= 3, JSON.stringify(st.tot).slice(0, 300));
  const wm = await rk('W', 'R', 'now');
  ok('D1 other spots unchanged: a full-back at a wing spot is not marked down 10 (chip only)', wm.near && wm.near['Wing Back'] && Math.abs(wm.tot['Wing Back'] - wm.tot['Wide Man']) < 3, JSON.stringify(wm.tot).slice(0, 300));
  const gk = await rk('GK', '', 'future');
  ok('E1 GK 미래: a 25-year-old keeper is in the list (keepers to 26), a 27-year-old is not', at(gk, 'Young Keeper') >= 0 && at(gk, 'Older Keeper') < 0, JSON.stringify(gk).slice(0, 200));
  // empty future spot says so plainly
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', bump: 1, patch: { squad: SQ, scouting: SCO.filter(p => p.group !== 'GK'), stats: STATS, market: MK, gameDate: '2028-08-13', season: '2028/29', seasonComplete: false } }));
  for (let i = 0; i < 40; i++) { await sleep(500); if (await pg.evaluate(() => YG.state.data.gameDate === '2028-08-13').catch(() => false)) break; }
  const msg = await pg.evaluate(() => { const d = YG.state.data; YG.state.scSlot = YG.scSlots(d).filter(x => x.group === 'GK')[0].k; YG.state.scPurpose = 'future'; YG.renderScout(); const e = document.querySelector('#view-scout .sm[data-sm-list=rec]'); return e ? e.textContent : 'NOCARD'; });
  ok('E2 an empty keeper future list says plainly: 26세 이하 골키퍼 후보가 아직 없어요', /26세 이하 골키퍼 후보가 아직 없어요/.test(msg), msg.slice(0, 400));
  ok('F1 no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close();
  let bad = 0; rows.forEach(r => { if (!r[1]) bad++; console.log((r[1] ? 'PASS ' : 'FAIL ') + r[0] + (r[1] ? '' : ' · ' + r[2])); });
  console.log(bad ? 'FAILED ' + bad : 'ALL PASS ' + rows.length); process.exit(bad ? 1 : 0);
})();
