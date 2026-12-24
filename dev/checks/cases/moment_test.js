// moment-v1: when the coin shop's win, title/promotion, MOM and save scenes may play. usage: node moment_test.js [live dir]
// The real app.js runs against the mock server; the page is handed one read after another and every scene it asks FM for is caught.
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), os = require('os'), path = require('path');
const LIVE = path.resolve(process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live')), PORT = +process.argv[3] || 27421, RUN = fs.mkdtempSync(os.tmpdir() + '/mo-');
const BASEF = path.resolve(__dirname, '../../livetest/live_desk8_bfd.json'), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)), rows = [];
(async () => {
  fs.writeFileSync(RUN + '/ctl.json', JSON.stringify({ mode: 'idle', t0: 0, speed: 1, patch: {} }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: BASEF }) });
  process.on('exit', () => { try { srv.kill(); } catch (e) { } });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const pg = await b.newPage({ viewport: { width: 1280, height: 800 } }); pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript("localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1');");
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await pg.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.loadMod, null, { timeout: 20000 });
  await pg.evaluate(() => new Promise(r => YG.loadMod('moment', r)));
  const pure = await pg.evaluate(() => {
    const T = YG.mods.moment._t, R = [], ok = (n, c, m) => R.push([n, !!c, m == null ? '' : JSON.stringify(m)]), clean = s => String(s || '').trim();
    const V = o => T.verdict(o);
    ok('over: league FullTime', T.over({ period: 'FullTime' }, true, 90)); ok('over: level cup FullTime waits', !T.over({ period: 'FullTime' }, false, 90, false)); ok('over: settled cup FullTime', T.over({ period: 'FullTime' }, false, 90, true)); ok('over: settled cup, left at 57', !T.over({ period: 'FullTime' }, false, 57, true));
    const C = o => T.settledCup(o); ok('settled: single tie', C({ us: 2, them: 1, leg: 0 }) && !C({ us: 1, them: 1, leg: 0 }) && !C({ us: null, them: 1, leg: 0 })); ok('settled: first leg', C({ us: 1, them: 1, leg: 1 }));
    ok('settled: second leg', C({ us: 1, them: 0, leg: 2, agg: { f: 3, a: 2 } }) && !C({ us: 1, them: 0, leg: 2, agg: { f: 2, a: 2 } }) && !C({ us: 2, them: 0, leg: 2, agg: null }));
    ok('over: left at 57', !T.over({ done: true, period: 'SecondHalf' }, true, 57)); ok('over: done at 93', T.over({ done: true, period: 'SecondHalf' }, true, 93));
    ok('over: extra time running', !T.over({ period: 'ExtraTimeFirstHalf' }, false, 98));
    ok('league win', V({ us: 2, them: 1, league: true, leg: 0 }).win); ok('league draw', V({ us: 1, them: 1, league: true, leg: 0 }).win === false);
    ok('cup level waits', V({ us: 1, them: 1, leg: 0 }) === null); ok('cup level, FM wrote a draw', V({ us: 1, them: 1, leg: 0, drawn: true }).win === false);
    ok('cup win after extra time', V({ us: 2, them: 1, leg: 0, extra: true }).sub === '연장전');
    let v = V({ us: 1, them: 1, leg: 0, pens: { w: 'W', u: 4, t: 3 } }); ok('shoot-out won', v.win && v.sub === '승부차기 4 - 3', v);
    ok('shoot-out lost', V({ us: 1, them: 1, leg: 0, pens: { w: 'L', u: 3, t: 4 } }).win === false); ok('shoot-out score unknown', V({ us: 1, them: 1, leg: 0, pens: { w: 'W' } }).sub === '승부차기');
    ok('first leg won', V({ us: 1, them: 0, leg: 1 }).sub === '1차전'); ok('first leg drawn', V({ us: 0, them: 0, leg: 1 }).win === false);
    v = V({ us: 0, them: 1, leg: 2, agg: { f: 3, a: 2 } }); ok('second leg lost, through', v.win && v.thru && v.sub === '합계 3 - 2', v);
    ok('second leg won, out', V({ us: 1, them: 0, leg: 2, agg: { f: 1, a: 2 } }).win === false); ok('second leg, sum unknown', V({ us: 2, them: 0, leg: 2, agg: null }) === null);
    ok('second leg level waits', V({ us: 1, them: 0, leg: 2, agg: { f: 2, a: 2 } }) === null); ok('second leg, shoot-out', V({ us: 1, them: 0, leg: 2, agg: { f: 2, a: 2 }, pens: { w: 'W', u: 5, t: 4 } }).thru);
    ok('leg read', T.leg({ leg2: true }, '') === 2 && T.leg(null, '준결승 1차전') === 1 && T.leg(null, 'Semi Final 2nd Leg') === 2 && T.leg(null, '3라운드', true) === 1 && T.leg(null, '3라운드') === 0);
    ok('final read', T.isFinal('결승') && T.isFinal('Final') && !T.isFinal('준결승') && !T.isFinal('Semi Final') && !T.isFinal('Quarter-Final') && !T.isFinal('8강') && !T.isFinal('준준결승') && !T.isFinal('결승 토너먼트'));
    const tab = (a, b, c, d, l) => [{ team: '우리', mine: true, points: a, left: l }, { team: '나', points: b, left: l }, { team: '다', points: c, left: l }, { team: '라', points: d, left: l }];
    ok('champion at the whistle', T.clinch(tab(80, 76, 70, 60, 2), 2, '라', 1, 0, false) === 'champion'); ok('level on points is not certain', T.clinch(tab(80, 77, 70, 60, 2), 2, '라', 1, 0, false) === 'up');
    ok('a draw can be enough', T.clinch(tab(80, 74, 60, 50, 2), 0, '라', 1, 1, false) === 'champion'); ok('rival is the opponent', T.clinch(tab(80, 79, 60, 50, 2), 0, '나', 1, 0, false) === 'champion');
    ok('promotion', T.clinch(tab(80, 85, 75, 60, 2), 2, '라', 1, 0, false) === 'up'); ok('nothing certain', T.clinch(tab(70, 72, 71, 70, 5), 2, '라', 1, 0, false) === '');
    ok('missing points', T.clinch(tab(80, null, 70, 60, 2), 2, '라', 1, 0, false) === ''); ok('small table', T.clinch(tab(80, 1, 1, 1, 0).slice(0, 2), 2, '라', 1, 0, true) === '');
    const sq = [{ name: 'Jack Butler', pos: 'GK', keeper: true }, { name: 'Sam Walker', pos: 'GK', keeper: true }, { name: 'Alex Swan', pos: 'ST' }];
    ok('keeper', T.keepers([{ name: 'Sam Walker' }, { name: 'Alex Swan' }], sq, [], clean).join() === 'Sam Walker,Walker'); ok('keeper shares a surname', T.keepers([{ name: 'Sam Walker' }], sq, [{ name: 'Kyle Walker' }], clean).join() === 'Sam Walker');
    ok('keeper replaced', T.keepers([{ name: 'Sam Walker', off: 60 }, { name: 'Jack Butler' }], sq, [], clean)[0] === 'Jack Butler'); ok('keeper unknown', !T.keepers([{ name: 'Alex Swan' }], sq, [], clean).length);
    ok('upper league', T.upper('리그 원') === '챔피언십' && T.upper('스코틀랜드 챔피언십') === '' && T.upper('세리에 B') === '');
    return R;
  });
  pure.forEach(r => rows.push(r));

  // Whole matches with app.js's own helpers: they are taken from the first read it hands over with an item worn, then app.js is unplugged.
  await pg.evaluate(() => { const M = window.__M = YG.mods.moment, t = M.tick; M.tick = function (d, w, X) { window.__X = window.__X || X; }; window.__tick = t; window.__w = setInterval(() => localStorage.setItem('yagobi.moments', 'win-scarf'), 20); });
  fs.writeFileSync(RUN + '/ctl.json', JSON.stringify({ mode: 'idle', t0: 0, speed: 1, bump: 5, patch: {} }));
  await pg.waitForFunction(() => window.__X, null, { timeout: 20000 });
  await pg.evaluate(() => { clearInterval(__w); __M.tick = __tick; YG.mods.moment = { tick() { }, off() { }, wait: () => 0 }; localStorage.removeItem('yagobi.moments'); });
  const res = await pg.evaluate(async () => {
    const M = window.__M, X = window.__X, T = M._t, base = JSON.parse(JSON.stringify(YG.state.data)), out = []; let got = [];
    const sleep = ms => new Promise(r => setTimeout(r, ms)), OPP = '밀월', DAY = '2027-10-20';
    let refuse = []; T.hook((o, no) => { got.push(o); if (o.play && refuse.includes(o.play.key[0])) { o.no = 1; setTimeout(no, 5); } });   // refuse: kinds switched off in FM
    let cur = null;
    Object.defineProperty(YG.state, 'data', { get: () => cur || base, set() { }, configurable: true });
    let worn = 'win-scarf cup-lift mom-card save-glove';
    X.worn = () => worn;
    async function match(o) {
      T.reset(); got = []; localStorage.removeItem('yagobi.momentdone'); localStorage.removeItem('yagobi.momentup.' + (base.career || base.club));
      const mk = (m, extra) => Object.assign(JSON.parse(JSON.stringify(base)), { gameDate: DAY, trophyRooms: [], seasonComplete: false, next: [{ date: DAY, comp: o.comp || 'EFL 컵', opp: OPP, home: true, league: !!o.league, stage: o.stage || '', leg2: o.leg2 }].concat(o.after || []), recent: o.recent || [], liveMatch: { match: m && Object.assign({ date: DAY, home: base.club, away: OPP, comp: o.comp || 'EFL 컵', gcRun: 'r' + o.n, hMen: [{ name: 'Alex Swan', no: 9, goals: 2, rating: 8.4 }], aMen: [{ name: 'Away Man', rating: 9 }] }, m) } }, o.base || {}, extra || {});
      for (const s of o.steps) { cur = mk(s.m, s.x); M.tick(cur, worn, X, false); await sleep(s.wait || 30); M.tick(cur, worn, X, false); }
      await sleep(o.end || 1900); M.tick(cur, worn, X, false); await sleep(120);
      return got.filter(g => g.play && !g.no).map(g => g.play);
    }
    const live = (h, a, min, p) => ({ live: true, hs: h, as: a, time: min + ':10', period: p || 'SecondHalf' }), done = (h, a, min, p, more) => Object.assign({ live: false, done: true, hs: h, as: a, time: min + ':10', period: p || 'FullTime' }, more);
    const say = L => L.map(p => p.id + ':' + (p.text.sub || '') + (p.on.length ? '[' + p.on + ']' : '') + (p.num.h != null ? p.num.h + '-' + p.num.a : '')).join(' ');
    const run = async (name, o, want) => { o.n = name; const s = say(await match(o)); out.push([name, s === want, s === want ? s : 'got "' + s + '" want "' + want + '"']); };
    const first = { date: '2027-10-06', comp: 'EFL 컵', opp: OPP, home: false, league: false, gf: 1, ga: 2 };
    await run('one scene a match: a win keeps MOM away', { league: 1, comp: base.division, steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94, 'FullTime', { potm: 'Alex Swan', potmRating: 8.4 }) }] }, 'scarf:2-1');
    const star = { potm: 'Alex Swan', potmRating: 8.4 }, cupday = { comp: 'FA컵', stage: '결승', steps: [{ m: live(2, 0, 88) }, { m: done(2, 0, 94, 'FullTime', star) }] };
    await run('draw with our MOM', { league: 1, comp: base.division, steps: [{ m: live(1, 1, 88) }, { m: done(1, 1, 94, 'FullTime', star) }] }, 'card:');
    await run('defeat with our MOM', { league: 1, comp: base.division, steps: [{ m: live(1, 2, 88) }, { m: done(1, 2, 94, 'FullTime', star) }] }, 'card:');
    await run('a title keeps win and MOM away', cupday, 'lift:');
    refuse = ['w']; await run('win switched off: MOM', { league: 1, comp: base.division, steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94, 'FullTime', star) }] }, 'card:');
    refuse = ['t']; await run('title switched off: win', cupday, 'scarf:2-0');
    refuse = ['t', 'w']; await run('title and win switched off: MOM', cupday, 'card:'); refuse = [];
    worn = 'mom-card'; await run('win not worn: MOM', { league: 1, comp: base.division, steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94, 'FullTime', star) }] }, 'card:'); worn = 'win-scarf cup-lift mom-card save-glove';
    await run('league draw, their MOM', { league: 1, comp: base.division, steps: [{ m: live(1, 1, 88) }, { m: done(1, 1, 94, 'FullTime', { potm: 'Away Man', potmRating: 9 }) }] }, '');
    await run('goal chalked off at the whistle', { league: 1, comp: base.division, end: 1900, steps: [{ m: live(2, 1, 93) }, { m: done(2, 1, 95), wait: 500 }, { m: done(1, 1, 95) }] }, '');
    await run('cup level at 90, still playing', { steps: [{ m: live(1, 1, 88) }, { m: live(1, 1, 91, 'FullTime') }, { m: live(1, 1, 97, 'ExtraTimeFirstHalf') }] }, '');
    await run('cup win at FullTime, before done', { steps: [{ m: live(2, 1, 88) }, { m: live(2, 1, 94, 'FullTime') }] }, 'scarf:2-1');
    await run('cup final won at FullTime, before done', { comp: 'FA컵', stage: '결승', steps: [{ m: live(2, 0, 88) }, { m: live(2, 0, 93, 'FullTime', ) }] }, 'lift:');
    out.push(['title carries the score', got.some(g => g.play && / 2 : 0 /.test(g.play.text.score || '')), JSON.stringify(got.filter(g => g.play).map(g => g.play.text))]);
    await run('second leg won but level on the sum at FullTime', { leg2: true, recent: [first], steps: [{ m: live(1, 0, 88) }, { m: live(1, 0, 94, 'FullTime') }] }, '');
    await run('second leg settled at FullTime', { leg2: true, recent: [first], steps: [{ m: live(3, 1, 88) }, { m: live(3, 1, 94, 'FullTime') }] }, 'scarf:합계 4 - 3[thru]3-1');
    await run('extra time win', { steps: [{ m: live(1, 1, 88) }, { m: live(2, 1, 110, 'ExtraTimeSecondHalf') }, { m: done(2, 1, 121) }] }, 'scarf:연장전2-1');
    await run('shoot-out win', { steps: [{ m: live(1, 1, 118, 'ExtraTimeSecondHalf') }, { m: done(1, 1, 120, 'PenaltyShootout', { mscore: '1 - 1 (4 - 3)' }) }] }, 'scarf:승부차기 4 - 31-1');
    await run('shoot-out loss', { steps: [{ m: live(1, 1, 118, 'ExtraTimeSecondHalf') }, { m: done(1, 1, 120, 'PenaltyShootout', { mscore: '1 - 1 (3 - 4)' }) }] }, '');
    await run('first leg win', { stage: '준결승 1차전', steps: [{ m: live(1, 0, 88) }, { m: done(1, 0, 94) }] }, 'scarf:1차전1-0');
    await run('second leg won and through', { leg2: true, recent: [first], steps: [{ m: live(3, 1, 88) }, { m: done(3, 1, 94) }] }, 'scarf:합계 4 - 3[thru]3-1');
    await run('second leg won but out', { leg2: true, recent: [Object.assign({}, first, { gf: 0, ga: 3 })], steps: [{ m: live(1, 0, 88) }, { m: done(1, 0, 94) }] }, '');
    await run('second leg lost but through', { leg2: true, recent: [Object.assign({}, first, { gf: 3, ga: 0 })], steps: [{ m: live(0, 1, 88) }, { m: done(0, 1, 94) }] }, 'scarf:합계 3 - 1[thru]0-1');
    await run('second leg level, FM names the shoot-out', { leg2: true, recent: [first], steps: [{ m: live(1, 0, 88) }, { m: done(1, 0, 120) }, { m: done(1, 0, 120), x: { recent: [{ date: DAY, comp: 'EFL 컵', opp: OPP, league: false, gf: 1, ga: 0, aggF: 2, aggA: 2, penWin: true }, first] } }] }, 'scarf:승부차기[thru]1-0');
    await run('cup final won on penalties', { comp: 'FA컵', stage: '결승', steps: [{ m: live(1, 1, 118, 'ExtraTimeSecondHalf') }, { m: done(1, 1, 120, 'PenaltyShootout', { mscore: '1 - 1 (5 - 4)' }) }] }, 'lift:');
    await run('cup final lost', { comp: 'FA컵', stage: '결승', steps: [{ m: live(0, 1, 88) }, { m: done(0, 1, 94) }] }, '');
    await run('left at 57, no result yet', { league: 1, comp: base.division, steps: [{ m: live(3, 0, 57) }, { m: done(3, 0, 57, 'SecondHalf') }] }, '');
    // moment-here-v1: nothing of a match comes up once its screens are gone
    const wonLater = { recent: [{ date: DAY, opp: OPP, league: true, gf: 4, ga: 1 }] };
    await run('left at 57, FM says won later: nothing', { league: 1, comp: base.division, end: 2600, steps: [{ m: live(1, 0, 57) }, { m: null }, { m: null, wait: 3200, x: wonLater }, { m: null, x: wonLater }] }, '');
    await run('one lost read is not leaving', { league: 1, comp: base.division, steps: [{ m: live(2, 1, 88) }, { m: null }, { m: done(2, 1, 94) }] }, 'scarf:2-1');
    await run('level cup tie, left before FM settled it: nothing', { steps: [{ m: live(1, 1, 88) }, { m: live(1, 1, 94, 'FullTime') }, { m: null, wait: 3200 }, { m: null, x: { recent: [{ date: DAY, comp: 'EFL 컵', opp: OPP, league: false, gf: 1, ga: 1, penWin: true }] } }] }, '');
    const T0 = (mine, next, played) => base.table.map((r, i) => Object.assign({}, r, { mine: r.team === base.club })).sort((a, b) => b.mine - a.mine).map((r, i) => Object.assign(r, { pos: i + 1, points: i ? next - i : mine, played: played == null ? 44 : played, zone: i < 2 ? 'up' : i < 6 ? 'playoff' : '' }));
    const tb = (a, b, p) => ({ table: T0(a, b, p), chart: null, status: { position: 1 } });
    const lad = tb(90, 87);
    await run('title sealed at the whistle', { league: 1, comp: base.division, base: lad, steps: [{ m: live(1, 0, 88) }, { m: done(1, 0, 94) }] }, 'lift:');
    await run('title needs a rival to slip: win waits', { league: 1, comp: base.division, base: tb(90, 91), end: 1900, steps: [{ m: live(1, 0, 88) }, { m: done(1, 0, 94) }] }, '');
    await run('… and comes as the title when they do', { league: 1, comp: base.division, base: tb(90, 91), steps: [{ m: live(1, 0, 88) }, { m: done(1, 0, 94), wait: 1700 }, { m: done(1, 0, 94), x: tb(93, 90, 45) }] }, 'lift:');
    await run('settled on a day off', { base: tb(90, 91, 44), steps: [{ m: null }, { m: null, x: tb(94, 91, 45) }] }, 'lift:');
    await run('already settled before the first read', { base: tb(98, 85, 45), steps: [{ m: null }, { m: null }] }, '');
    await run('told once', { league: 1, comp: base.division, steps: [{ m: live(2, 1, 88) }, { m: done(2, 1, 94), wait: 1800 }, { m: done(2, 1, 94), wait: 300 }, { m: null }] }, 'scarf:2-1');
    // saves: armed with our keeper's name, disarmed after
    T.reset(); got = []; const gk = (base.squad || []).filter(p => p.keeper)[0];
    cur = Object.assign({}, base, { liveMatch: { match: { live: true, date: DAY, home: base.club, away: OPP, hs: 0, as: 0, time: '10:00', period: 'FirstHalf', hMen: [{ name: gk && gk.name }], aMen: [] } } }); M.tick(cur, worn, X, false);
    const arm = got.filter(g => 'save' in g).pop(); out.push(['save armed', !!gk && arm && arm.save && arm.save.id === 'glove' && arm.save.gk.length > 0, JSON.stringify(arm)]);
    M.off(); const dis = got.filter(g => 'save' in g).pop(); out.push(['save disarmed', dis && dis.save === null, JSON.stringify(dis)]);
    return out;
  });
  res.forEach(r => rows.push(r)); rows.push(['no page errors', !errs.length, errs.slice(0, 2).join(' | ')]);
  rows.forEach(r => { if (!r[1] || process.env.ALL) console.log((r[1] ? 'PASS ' : 'FAIL ') + r[0] + ' · ' + r[2]); }); const f = rows.filter(r => !r[1]).length; console.log(f ? 'FAIL ' + f + '/' + rows.length : 'ALL PASS ' + rows.length);
  await b.close(); process.exit(f ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
