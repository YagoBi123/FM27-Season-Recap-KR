// big-career-v1 (PC 12-29: a career of 7 seasons, 364 matches): with nothing new in FM the album (2.9 MB) was read and written whole on
// every answer, and the match archive (5 MB) read whole: 1-2 GB of memory in the main window. Made-up career of that size:
//  1) answers that bring nothing new do not read or write them again · 2) a new result is in the archive and the album at once
//  3) a match followed live is filed at the final whistle.   node dev/checks/cases/big_career_test.js [outdir]   (about 40 s)
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const R = path.join(__dirname, '../../..'), LIVE = process.env.LIVE_DIR || path.join(R, 'ai/SeasonRecapAI/live'), PORT = +process.env.PORT || 27377, B = 'http://127.0.0.1:' + PORT;
let bad = 0; const is = (c, t) => { console.log((c ? 'ok   ' : 'FAIL ') + t); if (!c) bad++; };
(async () => {
  const run = fs.mkdtempSync(path.join(os.tmpdir(), 'bc-')); fs.writeFileSync(run + '/applog.txt', '');
  const srv = spawn('python3', [path.join(R, 'dev/perf/mock/srv.py'), PORT, LIVE, run], { stdio: 'ignore' });
  let br;
  try {
    let base; for (let i = 0; i < 40 && !base; i++) { await new Promise(r => setTimeout(r, 250)); base = await fetch(B + '/api/live').then(r => r.json()).catch(() => null); }
    const lm = base.liveMatch.match, club = base.club, men = lm.hMen, day = n => new Date(Date.UTC(2027, 9, 1) - n * 864e5).toISOString().slice(0, 10);
    const rep = (n, date, opp, hs, as) => ({ id: [date, club, opp].join('|'), date, home: club, away: opp, hs, as, comp: '프리미어 리그', mineHome: true, scorers: '', hStats: { ExpectedGoals: 1.2, TotalShots: 11 }, aStats: { ExpectedGoals: .7, TotalShots: 6 },
      hMen: men.map(p => ({ ...p, x: Object.fromEntries(Array.from({ length: 30 }, (_, i) => ['Stat' + i, i * n % 17])) })), aMen: lm.aMen, pts: Array.from({ length: 90 }, (_, t) => ({ t, hs, as, hx: t / 90, ax: t / 180, hh: t / 9 | 0, ah: t / 15 | 0, hp: 55 })), ev: [] });
    const list = Array.from({ length: 360 }, (_, i) => rep(i, day(i * 7 + 3), '상대' + i % 40, 2, 1));
    const names = base.squad.map(p => p.name), cards = Array.from({ length: 8000 }, (_, i) => ({ k: 'base|' + club + '|' + (1990 + i % 30) + '|x' + i, t: 'base', n: names[i % names.length] + (i > 200 ? i : ''), sea: (1990 + i % 30) + '/' + (91 + i % 30), club, ovr: 60 + i % 30, date: day(400 + i), note: '연습 기록으로 만든 카드 ' + i, pos: '미드필더', st: [60, 61, 62, 63, 64, 65], boost: 0, pid: i }));
    const album = { list: cards, seen: Object.fromEntries(cards.map(c => [c.k, 1])), packs: [], rt: {}, fix592: 1, cv: 99 };
    let ver = 500, fv = 1; const D = { ...base, gameDate: '2027-10-05', liveMatch: null, lastMatch: null, recent: list.slice(0, 8).map(r => ({ date: r.date, opp: r.away, home: true, gf: 2, ga: 1, res: 'W', score: '2-1', comp: r.comp, league: true })) };
    br = await chromium.launch(); const cx = await br.newContext({ viewport: { width: 1600, height: 1000 } });
    await cx.addInitScript(() => { window.__big = []; const P = JSON.parse, S = JSON.stringify, w = () => { const a = new Error().stack; return (a.match(/cardsTick|mcTick|crOtherGen|crHas|collectInfo/) || ['other'])[0]; };
      JSON.parse = function (a) { if (typeof a === 'string' && a.length > 9e5) __big.push('read ' + w()); return P.apply(this, arguments); }; JSON.stringify = function () { const r = S.apply(this, arguments); if (r && r.length > 9e5) __big.push('write ' + w()); return r; }; });
    await cx.route('**/api/version*', async r => { const x = await fetch(B + '/api/version').then(x => x.json()).catch(() => ({ report: true })); r.fulfill({ json: { ...x, version: ver, fv } }); });
    await cx.route('**/api/live*', r => r.fulfill({ json: /m=1/.test(r.request().url()) ? { version: ver, fv, liveMatch: D.liveMatch } : { ...D, version: ver } }));
    let p = await cx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 150)));
    await p.goto(B + '/'); await p.waitForFunction(() => window.YG && YG.data && YG.data() && YG.records, null, { timeout: 20000 }); await p.waitForTimeout(2500);
    const K = await p.evaluate(async ([list, album]) => { const d = YG.data(), m = YG.careerKey(d, 'matches'), c = YG.careerKey(d, 'cards'); await YG.records.apply({ [m]: JSON.stringify({ list }), [c]: JSON.stringify(album) }, []); await YG.records.flush(); return { m, c }; }, [list, album]);
    await p.reload(); await p.waitForFunction(() => window.YG && YG.data && YG.data(), null, { timeout: 20000 }); ver++; await p.waitForTimeout(9000);
    const size = await p.evaluate(async K => [(await YG.records.read(K.m)).length, (await YG.records.read(K.c)).length], K); is(size[0] > 3e6 && size[1] > 1.5e6, 'the made-up career is a big one: archive ' + (size[0] / 1e6).toFixed(1) + 'M, album ' + (size[1] / 1e6).toFixed(1) + 'M');
    // 1) ten answers, nothing new
    await p.evaluate(() => { __big.length = 0; }); for (let i = 0; i < 10; i++) { ver++; await p.waitForTimeout(1100); }
    const seen = await p.evaluate(() => __big.slice()), got = {}; seen.forEach(x => got[x] = (got[x] || 0) + 1); const s = JSON.stringify(got);
    for (const f of ['cardsTick', 'mcTick', 'collectInfo']) is((got['read ' + f] || 0) + (got['write ' + f] || 0) <= 4, f + ' rests while nothing is new ' + s);
    // 2) a new result with FM's own report
    const has = id => p.evaluate(async ([K, id]) => { const M = JSON.parse(await YG.records.read(K.m)), C = JSON.parse(await YG.records.read(K.c)), r = M.list.find(x => x.id === id); return { rec: r ? r.hs + '-' + r.as : null, n: M.list.length, cards: C.list.length, seen: Object.keys(C.seen).filter(k => k.includes(id.split('|')[0])).length, first: Object.keys(C.seen).length }; }, [K, id]);
    const was = await has('x'), nw = { ...rep(1, '2027-10-04', '새상대', 3, 0), done: true, live: false, hs: '3', as: '0' };
    D.gameDate = '2027-10-06'; D.lastMatch = nw; D.recent = [{ date: '2027-10-04', opp: '새상대', home: true, gf: 3, ga: 0, res: 'W', score: '3-0', comp: nw.comp, league: true }, ...D.recent];
    D.squad = D.squad.map((q, i) => i < 11 ? { ...q, apps: (q.apps || 0) + 1, goals: (q.goals || 0) + (i === 9 ? 2 : 0), minutes: (q.minutes || 0) + 90 } : q); fv++; ver++;
    await p.waitForTimeout(5000); let h = await has(nw.id); is(h.rec === '3-0' && h.n === was.n + 1, 'a new result is in the archive within 5 s: ' + JSON.stringify(h)); is(h.first > was.first && h.seen >= 1, 'and in the album: seen ' + was.first + ' -> ' + h.first);
    // 3) followed live, then the final whistle (FM's report not in yet)
    const L = (t, hs, o) => ({ ...lm, date: '2027-10-09', home: club, away: '라이브상대', hs: String(hs), as: '0', time: t + ':00', live: true, done: false, ...o }); D.gameDate = '2027-10-09'; fv++; ver++;
    for (const [t, g] of [[3, 0], [20, 1], [60, 1], [88, 2]]) { D.liveMatch = { match: L(t, g) }; ver++; await p.waitForTimeout(1500); }
    D.liveMatch = { match: L(93, 2, { live: false, done: true, period: 'Full Time' }) }; ver++; await p.waitForTimeout(5000);
    h = await has(['2027-10-09', club, '라이브상대'].join('|')); is(h.rec === '2-0', 'a match followed live is filed at the whistle: ' + JSON.stringify(h));
    is(!errs.length, 'no page errors ' + errs.slice(0, 2));
  } catch (e) { is(false, 'run: ' + e.message.slice(0, 300)); } finally { if (br) await br.close(); srv.kill(); fs.rmSync(run, { recursive: true, force: true }); }
  console.log(bad ? 'FAIL ' + bad : 'PASS'); process.exit(bad ? 1 : 0);
})();
