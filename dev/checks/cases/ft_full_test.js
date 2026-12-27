// ft-full-v1 (jacob 12-28, FA컵 리즈전 1-0): the window after a match is never bare. FM's date stood a day behind at the whistle, the match followed live was
// thrown away as 'an abandoned future', and FM's own report came 49 s later. usage: node ft_full_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const LIVE = path.resolve(process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live')), PORT = +process.argv[3] || 27473, RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ff-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)), rows = [], ok = (n, c, m) => rows.push([n, !!c, m == null ? '' : typeof m === 'string' ? m : JSON.stringify(m)]);
const D = '2027-10-20', LG = '프리미어 리그', NX = [{ date: D, comp: LG, opp: '밀월', home: true, league: true }, { date: '2027-10-27', comp: LG, opp: '번리', home: false, league: true }];
const old = { date: '2027-10-13', comp: LG, opp: '번리', home: false, league: true, res: 'W', gf: 1, ga: 0, logo: 5 }, won = { date: D, comp: LG, opp: '밀월', home: true, league: true, res: 'W', gf: 2, ga: 1, logo: 5 };
const ctl = o => { o = Object.assign({ mode: 'idle', date: D, more: 1 }, o); o.patch = Object.assign({ next: NX, recent: [old] }, o.mode === 'idle' ? { liveMatch: { scores: [] } } : {}, o.patch); fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(o)); };
const read = c => { const t = s => [...c.querySelectorAll(s)].map(x => x.textContent.trim()); return { full: c.classList.contains('fe-full'), tabs: t('[data-fe-p]'), goals: t('.mra-gl li'), star: t('.fe-star b, .mra-star b')[0] || '', men: t('.fe-m1 b span'), list: !!c.querySelector('.fe-sub.all'), pitch: !!c.querySelector('.fe-xi') }; };
(async () => {
  ctl({}); const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' }); process.on('exit', () => { try { srv.kill(); } catch (e) { } });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1600, height: 900 } }), errs = [], log = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('request', q => { if (/\/api\/log/.test(q.url())) log.push(q.postData() || ''); });
  await pg.addInitScript("localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.comp.cfg','{\"on\":0}');");
  await pg.addInitScript('(() => { const n = Date.now.bind(Date); Date.now = () => n() + (window.__skew || 0); })();');
  await pg.addInitScript('window.__read=' + read); await pg.goto('http://127.0.0.1:' + PORT + '/'); await pg.waitForFunction(() => window.YG && YG.state && YG.state.data, null, { timeout: 20000 }); await sleep(2000);
  const dbg = async () => { if (process.env.DBG) console.log(await pg.evaluate(() => { const s = YG.state, f = x => x && [x.id, x.m && [x.m.live, x.m.done, x.m.hs, (x.m.hMen || []).length, (x.m.hMen || []).filter(p => p.rating).length]]; return JSON.stringify([f(s.mcFinal), f(s.mcSeenLive), f(s.mcS.fin), s.mcLiveMem && s.mcLiveMem.L && s.mcLiveMem.L.id, Object.keys(localStorage).filter(k => /perf/.test(k)), YG.state.data.version, YG.state.rbVer, YG.state.data.gameDate, (YG.state.data.liveMatch.match||{}).hs]); })); };
  // (bump 2e9: the mock's version must not fall when the match ends, that would read as FM started again)
  // the night as it was: live to the end without FM saying full time, then the date a day behind, then the result alone, no report
  const t0 = Date.now() / 1000; ctl({ mode: 'live', t0, speed: 0.1, start: 0, period: 'SecondHalf' }); await sleep(12500); await dbg();
  const m = await pg.evaluate(() => JSON.parse(JSON.stringify(YG.state.data.liveMatch.match)));if (process.env.DBG) console.log(m.live, m.time, m.hMen.length); Object.assign(m, { live: false, done: true }); delete m.period;
  ctl({ mode: 'idle', bump: 2e9 + 1, gdate: '2027-10-19', match: m }); await sleep(2500); await dbg();
  ctl({ mode: 'idle', bump: 2e9 + 2, gdate: '2027-10-19' }); await sleep(2500); await dbg();
  ctl({ mode: 'idle', bump: 2e9 + 3, patch: { recent: [won, old], next: NX.slice(1) } }); await sleep(4500); await dbg(); if (process.env.DBG) console.log(log.map(x => x.slice(0, 120)).join('\n'));
  ok('the match just followed is kept', !log.some(x => /kept final .* dropped/.test(x)), log.filter(x => /kept final|result read/.test(x)).map(x => x.slice(0, 90)));
  const night = await pg.evaluate(() => { const b = document.createElement('div'), d = YG.state.data, c = YG.ftLook(b, d, d.recent[0]); return c && window.__read(c); });
  ok('before FM hands over its report: who scored and when, ratings on the pitch, the flow', night && night.goals.length === 3 && /^12′/.test(night.goals[0]) && night.pitch && night.men.length >= 11 && night.tabs.length >= 2 && night.star, night);
  // the Hull night (12-28): left at 88', no end from FM, no report, and '무직' over it from one empty answer of an hour before
  const hull = await pg.evaluate(() => { const S = YG.state, d = S.data, k = [S.mcFinal, S.mcS.fin], b = document.createElement('div'); S.mcFinal = null; delete S.mcS.fin; const c = YG.ftLook(b, d, d.recent[0]), r = c && window.__read(c); S.mcFinal = k[0]; if (k[1]) S.mcS.fin = k[1]; return r; });
  ok('match left in the 88th minute: the same from the last live read', hull && hull.pitch && hull.goals.length === 3 && hull.tabs.length >= 2 && hull.star, hull);
  const club = async (o, n) => { ctl(Object.assign({ mode: 'idle', bump: 2e9 + 4, noclub: 1, patch: { recent: [won, old], next: NX.slice(1) } }, o)); for (let i = 0; i < n; i++) { await pg.evaluate(() => { window.__skew = (window.__skew || 0) + 100000; }); await sleep(5400); } return pg.evaluate(() => [!!YG.state.noClub, !!document.getElementById('yg-noclub'), (YG.state.data.next || []).length]); };
  const c1 = await club({ gdate: D }, 3), c2 = await club({ gdate: '2027-10-25', ncn: 7 }, 3), c3 = await club({ gdate: '2027-10-25', ncn: -1 }, 4);
  ok('no 무직 on the day he managed a match', !c1[0] && !c1[1] && c1[2] > 0, c1); ok('one old empty answer is counted once', !c2[0], c2); ok('a real sacking still shows', c3[0] && c3[1], c3);
  const R = await pg.evaluate(() => {
    const d = YG.state.data, S = YG.state, me = d.squad.map(p => p.name), lu = d.lineup.map(x => x.name), rest = me.filter(n => !lu.includes(n)), out = {}, P = YG.perfAll(d), k0 = JSON.stringify(P.games || []);
    S.mcLiveMem = S.mcFinal = S.mcSeenLive = null; const st = S.mcS; if (st) { delete st.fin; delete st.live; st.list.length = 0; }
    const key = 'yagobi.perf.' + (d.career ? d.career + '|' : '') + (d.club || '') + '|' + (d.season || ''), set = (g, ns) => { P.games = ns ? [{ id: g.date + '|' + g.opp, date: g.date, opp: g.opp, res: g.res, gf: g.gf, ga: g.ga, home: g.home, ps: ns.map((n, i) => ({ n, pos: '', m: i < 11 ? 90 : 15, g: g.gf && i === 9 ? 1 : 0, a: 0, r: 6.5 + i % 4 / 2 })) }] : []; YG.saveJson(key, P); };
    const men = ns => ns.map((n, i) => ({ name: n, rating: 7 + i / 20, goals: i === 9 ? 1 : 0, minutes: 90 })), look = (g, x) => { const b = document.createElement('div'), c = YG.ftLook(b, d, Object.assign({ date: '2027-10-20', opp: '밀월', comp: 'FA 컵', league: false, home: true, res: 'W', gf: 1, ga: 0 }, g)); return window.__read(c); };
    const G = { date: '2027-10-20', opp: '밀월', home: true, res: 'W', gf: 1, ga: 0 };
    set(G, lu.concat(rest.slice(0, 3))); out.season = look({}); st.list.unshift({ id: 'x', date: G.date, home: d.club, away: '밀월', hs: '1', as: '0', mineHome: true, hMen: [], aMen: [] }); out.stub = look({}); st.list.shift();
    set(G, lu.slice(0, 7).concat(rest.slice(0, 7))); out.rotated = look({}); const A = Object.assign({}, G, { home: false, res: 'L', gf: 0, ga: 2 }); set(A, lu); out.away = look(A); const N = Object.assign({}, G, { res: 'D', gf: 0 }); set(N, lu); out.nil = look(N); set(G, null); out.nothing = look({});
    st.list.unshift({ id: 'y', date: '2027-10-20', home: '밀월', away: d.club, hs: '0', as: '1', mineHome: false, hMen: [], aMen: men(lu), hStats: { TotalShots: 4, ShotsOnTarget: 1, Corners: 2 }, aStats: { TotalShots: 9, ShotsOnTarget: 5, Corners: 7 }, ev: [{ k: 'goal', t: 86, home: false, who: lu[9] }] });
    out.turned = look({}); { const b = document.createElement('div'), c = YG.ftLook(b, d, Object.assign({ comp: 'FA 컵' }, G)); out.shots = [...c.querySelectorAll('.mra-sr b')].slice(0, 2).map(x => x.textContent); } st.list.shift(); P.games = JSON.parse(k0); YG.saveJson(key, P); return out;
  });
  ok('season numbers alone: scorer, best man, our formation', R.season.pitch && R.season.goals.length === 1 && R.season.star, R.season); ok('a placeholder record does not hide them', R.stub.pitch && R.stub.goals.length === 1);
  ok('eleven unknown: a rating table, no made-up formation', !R.rotated.pitch && R.rotated.list && R.rotated.men.length === 14, R.rotated); ok('away defeat', R.away.pitch && R.away.star && !R.away.goals.length); ok('0-0', R.nil.pitch && R.nil.star);
  ok('nothing known: still a window', R.nothing && !R.nothing.tabs.length); ok('a neutral-ground record the other way round', R.turned.full && R.turned.pitch && /1-0$/.test(R.turned.goals[0] || '') && R.shots.join() === '9,4', [R.turned.goals, R.shots]);
  ok('page errors', !errs.length, errs.slice(0, 3));
  await b.close(); srv.kill(); const bad = rows.filter(r => !r[1]); rows.forEach(r => console.log((r[1] ? 'ok ' : 'FAIL ') + r[0] + (r[2] ? ' · ' + r[2].slice(0, 500) : ''))); console.log(bad.length ? 'FAIL ' + bad.length + '/' + rows.length : 'ALL PASS ' + rows.length); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
