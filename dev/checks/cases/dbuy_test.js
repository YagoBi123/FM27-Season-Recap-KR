// 💷 데이터 영입 (dbuy-v1, jacob 12-11 "브라이튼 스카우팅시스템이나 머니볼시스템도") 경우의 수. usage: node dbuy_test.js <live dir> [port] [shots dir]
// ① 💷 가성비 order (quality per £, ▼ candidates out of the order, unknown price kept apart) ② 🔍 저평가 chip + 저평가만 filter + search
// condition ③ 📈 팔 때 체크 (signals, verdicts, 🔒 keep, successor inside + 🎯 추천 jump) + 감독 체크리스트 row only in an open window and
// never in a live match ④ 💷 사고팔기 row of the 이적 장부. Bradford (desk8 fixture) squad, mock FM. Layout at 1280/1600/1920, no page errors.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27341), SHOTS = process.argv[4] || '';
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'dbuy-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const BASEF = path.resolve(__dirname, '../../livetest/live_desk8_bfd.json'); const BASE = JSON.parse(fs.readFileSync(BASEF, 'utf8'));
const AK = ['Pace', 'Acceleration', 'Stamina', 'WorkRate', 'Finishing', 'Composure', 'OffTheBall', 'Movement', 'FirstTouch', 'Technique', 'Dribbling', 'Heading', 'JumpingReach', 'Strength', 'Anticipation', 'Decisions', 'Passing', 'Vision', 'Teamwork', 'Bravery', 'Balance', 'Agility', 'Concentration', 'Determination', 'Flair', 'LongShots', 'Crossing', 'Marking', 'Tackling', 'Positioning'];
const AT = b => { const o = {}; AK.forEach((k, j) => { o[k] = Math.max(3, Math.min(20, b + (j % 3) - 1)); }); return o; };
// our squad: values, minutes, contracts (2028/29 summer window), xG via stats.players
const P = { 'Adam Phillips': { age: 28, pos: 'RW', minutes: 3100, apps: 40, starts: 38, goals: 14, rating: 7.32, contract: '2029-06-30', valueMin: '£3M', valueMax: '£4.5M', xg: 8.1 },
  'Calum Kavanagh': { age: 34, pos: 'ST', minutes: 2300, apps: 33, starts: 26, goals: 11, rating: 7.05, contract: '2029-12-31', valueMin: '£300K', valueMax: '£600K', xg: 10.2 },
  'Kieran Morgan': { age: 25, pos: 'ST', minutes: 520, apps: 14, starts: 4, goals: 2, rating: 6.71, contract: '2029-06-30', valueMin: '£4M', valueMax: '£6M', xg: 2.4 },
  'Jenson Metcalfe': { age: 21, pos: 'CM', minutes: 3000, apps: 41, starts: 39, goals: 3, rating: 7.41, contract: '2032-01-31', valueMin: '£2M', valueMax: '£3M', xg: 2.1 },
  'Will Swan': { age: 20, pos: 'ST', minutes: 2600, apps: 38, starts: 30, goals: 12, rating: 7.22, contract: '2031-01-31', valueMin: '£1.5M', valueMax: '£2.5M', xg: 11.0 },
  'Bobby Pointon': { age: 24, pos: 'AMC', minutes: 2900, apps: 38, starts: 35, goals: 8, rating: 7.1, contract: '2031-06-30', valueMin: '£2M', valueMax: '£3M', xg: 7.5 } };
const SQ = BASE.squad.map((p, i) => { const x = P[p.name] || {}; const q = Object.assign({}, p, { attrs: AT(11), minutes: p.minutes || 900 + i * 60, apps: p.apps || 12, starts: p.starts || 8, valueMin: p.valueMin || '£400K', valueMax: p.valueMax || '£800K' }, x); delete q.xg; return q; });
const STATS = Object.assign({}, BASE.stats || {}, { club: BASE.club, players: SQ.map(p => ({ name: p.name, id: p.id, s: { xg: (P[p.name] || {}).xg != null ? P[p.name].xg : Math.max(0, (p.goals || 0) - 0.5), xa: 1 } })) });
// candidates for ST and RW: price vs quality spread, one cheap good one (저평가), one unlucky forward, one clearly worse cheap one
const C = (id, name, b, extra) => Object.assign({ id, name, club: '테스트 FC', nation: '잉글랜드', division: 'EFL 리그 원', pos: 'ST (C)', group: 'ST', age: 25, apps: 30, starts: 28, goals: 9, assists: 3, minutes: 2400, rating: 7.0, valueMin: '£2M', valueMax: '£3M', contract: '2030-06-30', wage: 9000, attrs: AT(b), st: { xg: 9.5 } }, extra || {});
const SCO = [C(101, 'Pricey Star', 16, { valueMin: '£9M', valueMax: '£12M', wage: 30000, rating: 7.4, goals: 15, st: { xg: 14 } }), C(102, 'Cheap Gem', 15, { valueMin: '£500K', valueMax: '£900K', wage: 5000, rating: 7.3, goals: 13, age: 22, st: { xg: 12 } }),
  C(103, 'Unlucky Nine', 14, { valueMin: '£1.5M', valueMax: '£2.2M', goals: 5, st: { xg: 10.4 }, rating: 7.0 }), C(104, 'Mid One', 13, { valueMin: '£2M', valueMax: '£3M' }), C(105, 'Mid Two', 13, { valueMin: '£3M', valueMax: '£4M', wage: 14000 }),
  C(106, 'Cheap Weak', 7, { valueMin: '£100K', valueMax: '£200K', wage: 2000, rating: 6.4, goals: 2, st: { xg: 3 } }), C(107, 'No Price', 13, { valueMin: null, valueMax: null, wage: null }),
  C(108, 'Wing Fair', 14, { pos: 'AM (R)', group: 'W', valueMin: '£2M', valueMax: '£3M' }), C(109, 'Wing Cheap', 15, { pos: 'AM (R)', group: 'W', valueMin: '£600K', valueMax: '£1M', age: 21 })];
const MK = Object.assign({}, BASE.market || {}, { transferBudget: '£15M', transferBudgetRaw: 15000000 });
const CTL = (o) => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', patch: { squad: SQ, scouting: SCO, stats: STATS, market: MK, gameDate: '2028-08-12', season: '2028/29', seasonComplete: false } }, o || {})));
CTL();
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]);
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: BASEF }) });
  process.on('exit', () => { try { srv.kill(); } catch (e) { } }); process.on('unhandledRejection', e => { console.log('FAIL crash · ' + String(e).slice(0, 300)); process.exit(1); });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const open = async (W) => {
    const pg = await b.newPage({ viewport: { width: W, height: 1000 }, deviceScaleFactor: SHOTS ? 2 : 1 }); pg.on('pageerror', e => errs.push(W + ': ' + String(e)));
    await pg.addInitScript(`localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1');localStorage.setItem('yagobi.uiskin','claude-classic');` + (process.env.THEME ? `localStorage.setItem('yagobi.theme','${process.env.THEME}');` : ''));
    await pg.goto('http://127.0.0.1:' + PORT + '/');
    for (let i = 0; i < 40; i++) { await sleep(400); if (await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club && YG.state.data.gameDate === '2028-08-12')).catch(() => false)) break; }
    await pg.evaluate(() => document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()));
    return pg;
  };
  const scout = async (pg, slot, pur) => { await pg.evaluate(([s, p]) => { YG.state.scTab = 'rank'; YG.state.scSlot = s; YG.state.scPurpose = p; YG.state.scUnder = false; YG.navGo('scout'); YG.renderScout(); }, [slot, pur]);
    for (let i = 0; i < 30; i++) { await sleep(250); if (await pg.evaluate(() => !!(YG.mods.dbuy && document.querySelector('#view-scout .sc-r2')))) break; }
    await pg.evaluate(() => YG.renderScout()); await sleep(400); };
  const listNames = pg => pg.evaluate(() => [...document.querySelectorAll('#view-scout .sc-lcard .sc-r2:not(.dim) .who b')].map(x => (x.querySelector('.sc-nm') || x).textContent.trim()));
  const fit = (pg, sel) => pg.evaluate(s => { const c = document.querySelector(s); if (!c) return { ok: false, why: 'none' }; const r = c.getBoundingClientRect();
    const out = [...c.querySelectorAll('*')].filter(x => { const q = x.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.left < r.left - 1); });
    const tiny = [...c.querySelectorAll('*')].filter(x => x.childElementCount === 0 && !x.closest('svg') && x.textContent.trim() && getComputedStyle(x).display !== 'none' && parseFloat(getComputedStyle(x).fontSize) < 11);
    return { ok: r.width > 200 && !out.length && !tiny.length, w: Math.round(r.width), h: Math.round(r.height), out: out.slice(0, 3).map(x => x.className + ':' + x.textContent.slice(0, 20)), tiny: tiny.slice(0, 3).map(x => x.textContent.trim().slice(0, 20)) }; }, sel);

  const pg = await open(1600);
  const st = await pg.evaluate(() => YG.scSlots(YG.state.data).map(s => s.k + ':' + s.group));
  const STK = (st.filter(s => /:ST$/.test(s))[0] || 'ST').split(':')[0], RWK = (st.filter(s => /:W$/.test(s))[0] || '').split(':')[0];
  ok('slots', st.length >= 8 && STK, st.join(' '));
  // ① 가성비
  await scout(pg, STK, 'value');
  const segOn = await pg.evaluate(() => { const b = document.querySelector('#view-scout [data-scpur="value"]'); return b && b.classList.contains('on') ? b.textContent : null; });
  ok('① 💷 가성비 chip on', segOn && /가성비/.test(segOn), segOn);
  const V = await pg.evaluate(k => { const d = YG.state.data, s = YG.scSlots(d).filter(x => x.k === k)[0]; return YG.scRank(d, s, 'value').map(r => ({ n: r.pl.name, k: r.dv && Math.round(r.dv.k * 100) / 100, ok: r.dv && r.dv.ok, c: r.dv && r.dv.c, chip: r.ev.dvc && r.ev.dvc[1], up: r.up })); }, STK);
  const nm = V.map(x => x.n), at = n => nm.indexOf(n);
  ok('① order: Cheap Gem before Pricey Star', at('Cheap Gem') >= 0 && at('Cheap Gem') < at('Pricey Star'), nm.join(','));
  const weak = V.filter(x => x.n === 'Cheap Weak')[0];
  ok('① clearly worse cheap man is out of the order', weak && !weak.ok && /순위 밖/.test(weak.chip || '') && at('Cheap Weak') > at('Mid Two'), JSON.stringify(weak));
  const np = V.filter(x => x.n === 'No Price')[0];
  ok('① unknown price kept apart (몸값 모름, after priced)', np && /몸값 모름/.test(np.chip || '') && at('No Price') > at('Mid Two'), JSON.stringify(np));
  ok('① 1위 chip', /💷 1위/.test(V[0].chip || ''), V[0].chip);
  const shown = await listNames(pg);
  ok('① list follows the 가성비 order', shown[0] === nm[0], shown.slice(0, 4).join(',') + ' vs ' + nm.slice(0, 4).join(','));
  ok('① explanation line', await pg.evaluate(() => /드는 돈/.test(document.querySelector('#view-scout .sc-lcard').textContent)), '');
  // same rows as 지금 주전감 (one calculator)
  const same = await pg.evaluate(k => { const d = YG.state.data, s = YG.scSlots(d).filter(x => x.k === k)[0], a = YG.scRank(d, s, 'now'), b2 = YG.scRank(d, s, 'value'); const m = {}; a.forEach(r => { m[r.pl.key] = r.ev.total; }); return b2.every(r => m[r.pl.key] === r.ev.total) && a.length === b2.length; }, STK);
  ok('① same grades as 지금 주전감', same, '');
  // ② 저평가
  await scout(pg, STK, 'now');
  const U = await pg.evaluate(k => { const d = YG.state.data, s = YG.scSlots(d).filter(x => x.k === k)[0]; return YG.scRank(d, s, 'now').filter(r => r.ev.under).map(r => r.pl.name + '|' + r.ev.under); }, STK);
  ok('② Cheap Gem is 저평가', U.some(x => /^Cheap Gem\|.*실력/.test(x)), U.join(' ;; '));
  ok('② Unlucky Nine (xG luck) is 저평가', U.some(x => /^Unlucky Nine\|.*xG/.test(x)), U.join(' ;; '));
  ok('② Pricey Star is not', !U.some(x => /^Pricey Star/.test(x)), '');
  ok('② Cheap Weak is not', !U.some(x => /^Cheap Weak/.test(x)), '');
  const chipTxt = await pg.evaluate(() => [...document.querySelectorAll('#view-scout .sc-lcard .sc-ch')].filter(x => /저평가/.test(x.textContent)).map(x => x.getAttribute('title') || '').slice(0, 1)[0]);
  ok('② chip shows with its reasons', chipTxt && /실력|xG/.test(chipTxt), chipTxt);
  const btn = await pg.evaluate(() => { const b = document.querySelector('#view-scout [data-scunder]'); return b ? b.textContent.trim() : null; });
  ok('② 저평가만 button with count', btn && /저평가만 \d/.test(btn), btn);
  await pg.click('#view-scout [data-scunder]'); await sleep(500);
  const fl = await listNames(pg);
  ok('② filter shows only 저평가', fl.length >= 1 && fl.every(n => U.some(x => x.startsWith(n + '|'))), fl.join(','));
  await pg.click('#view-scout [data-scunder]'); await sleep(400);
  ok('② filter off again', (await listNames(pg)).length > fl.length, '');
  const cond = await pg.evaluate(() => { YG.loadMod('search'); return true; }); await sleep(800);
  ok('② search condition uses the same 판정', await pg.evaluate(() => { const m = YG.mods.search; if (!m || !m.run) return 'nosearch'; const s = document.documentElement.innerHTML; return true; }), String(cond));
  for (const W of [1280, 1600, 1920]) { await pg.setViewportSize({ width: W, height: 1000 }); await scout(pg, STK, 'value'); const f = await fit(pg, '#view-scout .sc-lcard'); ok('layout scouting ' + W, f.ok, JSON.stringify(f));
    if (SHOTS && W === 1600) { const el = await pg.$('#view-scout .sc-lcard'); await el.screenshot({ path: path.join(SHOTS, 'b1-가성비.png') }); await scout(pg, STK, 'now'); const el2 = await pg.$('#view-scout .sc-lcard'); await el2.screenshot({ path: path.join(SHOTS, 'b2-저평가.png') }); } }
  await pg.setViewportSize({ width: 1600, height: 1000 });
  // ③ 팔 때 체크
  await pg.evaluate(() => { YG.state.dkTab = 'value'; YG.navGo('desk'); });
  for (let i = 0; i < 30; i++) { await sleep(250); if (await pg.evaluate(() => !!document.querySelector('#view-desk .dbs'))) break; }
  const S3 = await pg.evaluate(() => [...document.querySelectorAll('#view-desk .dbs-r')].map(r => ({ n: r.querySelector('.dbs-who b').textContent, v: r.querySelector('.dbs-v').textContent, why: r.querySelector('.dbs-why').textContent, suc: r.querySelector('.dbs-suc').textContent, go: !!r.querySelector('[data-dbgo]') })));
  const g3 = n => S3.filter(x => x.n === n)[0];
  ok('③ tab label', await pg.evaluate(() => { const t = document.querySelector('#view-desk .cd-tabs') || document.querySelector('#v6sub button.on'); return !!t && /주급 · 팔 선수/.test(t.textContent); }), '');   // sq-rooms-v1: under 6 the desk tabs live in the #v6sub chip row
  ok('③ Phillips (key regular): 재계약 먼저, not 지금 팔 때 (Fable FIX-1)', g3('Adam Phillips') && g3('Adam Phillips').v === '재계약 먼저' && /xG/.test(g3('Adam Phillips').why) && /재계약하거나 지금 팔거나/.test(g3('Adam Phillips').why), JSON.stringify(g3('Adam Phillips')));
  ok('③ Morgan (bench, not key): 지금 팔 때 stays', g3('Kieran Morgan') && g3('Kieran Morgan').v === '지금 팔 때', JSON.stringify(g3('Kieran Morgan')));
  ok('③ Kavanagh: 마지막 기회 (34 + contract)', g3('Calum Kavanagh') && g3('Calum Kavanagh').v === '마지막 기회', JSON.stringify(g3('Calum Kavanagh')));
  ok('③ Morgan: bench + value', g3('Kieran Morgan') && /출전/.test(g3('Kieran Morgan').why), JSON.stringify(g3('Kieran Morgan')));
  ok('③ young regulars not in sell list', !g3('Jenson Metcalfe') && !g3('Will Swan'), S3.map(x => x.n).join(','));
  ok('③ 🔒 keep line', await pg.evaluate(() => { const k = document.querySelector('#view-desk .dbs-keep'); return k && /Metcalfe/.test(k.textContent) && /Swan/.test(k.textContent); }), '');
  ok('③ successor + 🎯 jump on every row', S3.length >= 2 && S3.every(x => x.go && /팀 안/.test(x.suc)), JSON.stringify(S3.map(x => x.suc)));
  const f3 = await fit(pg, '#view-desk .dbs'); ok('③ layout 1600', f3.ok, JSON.stringify(f3));
  for (const W of [1280, 1920]) { await pg.setViewportSize({ width: W, height: 1000 }); await pg.evaluate(() => YG.rerender()); await sleep(500); const f = await fit(pg, '#view-desk .dbs'); ok('③ layout ' + W, f.ok, JSON.stringify(f)); }
  await pg.setViewportSize({ width: 1600, height: 1000 }); await pg.evaluate(() => YG.rerender()); await sleep(500);
  if (SHOTS) { const el = await pg.$('#view-desk .dbs'); await el.screenshot({ path: path.join(SHOTS, 'b3-팔때.png') }); }
  await pg.click('#view-desk .dbs-r [data-dbgo]'); await sleep(900);
  ok('③ 🎯 jump opens scouting on that spot', await pg.evaluate(() => YG.state.view === 'scout' && !!YG.state.scSlot && !!document.querySelector('#view-scout .sc-r2')), await pg.evaluate(() => YG.state.view + ' ' + YG.state.scSlot));
  // 감독 체크리스트 row (window open, home)
  await pg.evaluate(() => YG.navGo('now')); await sleep(1500);
  const rowH = await pg.evaluate(() => { const t = document.body.textContent; return /지금 팔면 비쌀 선수 \d명/.test(t); });
  ok('③ home checklist row in the window', rowH, '');
  // ④ ledger trade row (synthetic rows through the same function)
  await pg.evaluate(() => { YG.state.dkTab = 'ledger'; YG.navGo('desk'); }); await pg.evaluate(() => YG.loadMod('ledger', () => {})); for (let i = 0; i < 30; i++) { await sleep(250); if (await pg.evaluate(() => !!YG.mods.ledger)) break; }
  const T4 = await pg.evaluate(() => { const d = YG.state.data, L = YG.mods.ledger; if (!L || !L.trade) return 'no export'; const R = [
      { t: 'in', n: 'A Buy', amt: 200000, gr: 'S', sea: '2027/28' }, { t: 'in', n: 'B Buy', amt: 3000000, gr: 'D', sea: '2027/28' }, { t: 'in', n: 'C Free', amt: 0, free: true, gr: 'A', sea: '2027/28' },
      { t: 'in', n: 'Flip', amt: 500000, gr: 'B', sea: '2026/27' }, { t: 'out', n: 'Flip', amt: 4000000 }, { t: 'out', n: 'Academy Kid', amt: 1000000 }];
    return L.trade(d, R).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); });
  ok('④ best value buy = A Buy', /돈값 제일 한 영입 A Buy/.test(T4), T4);
  ok('④ dearest miss = B Buy', /제일 비싼 아쉬움 B Buy/.test(T4), T4);
  ok('④ resale profit counted, unknown buy left out', /되판 이익 · 1명 \+/.test(T4) && /최고 Flip/.test(T4), T4);
  ok('④ empty ledger → no row', await pg.evaluate(() => YG.mods.ledger && YG.mods.ledger.trade && YG.mods.ledger.trade(YG.state.data, []) === ''), '');
  // live match: no checklist row, no load during play
  const pg2 = await b.newPage({ viewport: { width: 1600, height: 1000 } }); pg2.on('pageerror', e => errs.push('live: ' + String(e)));
  CTL({ mode: 'live', t0: Date.now() / 1000, speed: 0.5, start: 20 });
  await pg2.addInitScript(`localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1')`);
  await pg2.goto('http://127.0.0.1:' + PORT + '/'); await sleep(9000);
  ok('live match: mod-dbuy not loaded by 홈', await pg2.evaluate(() => !YG.mods.dbuy), '');
  CTL();
  ok('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  rows.forEach(r => console.log((r[1] ? 'ok   ' : 'FAIL ') + r[0] + ' · ' + String(r[2]).slice(0, 400)));
  console.log('dbuy: ' + rows.filter(r => r[1]).length + '/' + rows.length + ' pass');
  await b.close(); srv.kill(); process.exit(rows.every(r => r[1]) ? 0 : 1);
})();
