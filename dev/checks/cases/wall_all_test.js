// wall-all-v1 (PC 12-27): the dressing-room sheet comes without anything bought in the coin shop, and nothing is loaded without a match.
// Also the window after that match: both sides name the same man on level ratings, and the wheel stays inside it. usage: node wall_all_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const LIVE = path.resolve(process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live')), PORT = +process.argv[3] || 27471, RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'wa-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)), rows = [], ok = (n, c, m) => rows.push([n, !!c, m == null ? '' : typeof m === 'string' ? m : JSON.stringify(m)]);
const D = '2027-10-20', NX = [{ date: D, comp: '프리미어 리그', opp: '밀월', home: true, league: true }, { date: '2027-10-27', comp: '프리미어 리그', opp: '번리', home: false, league: true }];
const ctl = o => { o = Object.assign({ mode: 'idle', date: D, more: 1 }, o); o.patch = Object.assign({ next: NX, recent: [{ date: '2027-10-13', comp: '프리미어 리그', opp: '번리', home: false, league: true, res: 'W', gf: 1, ga: 0, logo: 5 }] }, o.mode === 'idle' ? { liveMatch: { scores: [] } } : {}, o.patch); fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(o)); };
(async () => {
  ctl({}); const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' }); process.on('exit', () => { try { srv.kill(); } catch (e) { } });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 1600, height: 900 } }), errs = [], sent = [], asked = [];
  pg.on('pageerror', e => errs.push(String(e))); pg.on('request', q => { if (/\/api\/moment/.test(q.url())) sent.push(JSON.parse(q.postData() || '{}')); if (/mod-moment\.js/.test(q.url())) asked.push(1); });
  await pg.addInitScript("localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.removeItem('yagobi.moments');localStorage.setItem('yagobi.comp.cfg','{\"on\":0}');");
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await pg.waitForFunction(() => window.YG && YG.state && YG.state.data, null, { timeout: 20000 }); await sleep(2500);
  ok('no match, nothing worn: the rules are not loaded', !asked.length);
  const t0 = Date.now() / 1000; ctl({ mode: 'live', t0, speed: 0.1, start: 0, period: 'SecondHalf' }); await sleep(11500); ctl({ mode: 'live', t0, speed: 0.1, start: 0, period: 'FullTime' });
  for (let i = 0; i < 40 && !sent.some(x => x.wall); i++) await sleep(500);
  if (process.env.DBG) console.log(await pg.evaluate(() => { const m = YG.state.data.liveMatch.match; return JSON.stringify([m && [m.live, m.done, m.period, m.time, m.hs], YG.mods.moment && YG.mods.moment.busy()]); }), asked.length);
  const walls = sent.filter(x => x.wall).map(x => x.wall), w = walls[0] || {};
  ok('the sheet comes with nothing bought', walls.length === 1 && w.score.join() === '2,1' && w.man.length === 4, w.score && [w.score, w.line, w.man, w.cells]);
  ok('and no scene', !sent.some(x => x.play), sent.filter(x => x.play).map(x => [x.play.key, x.play.id, x.play.text]));
  ctl({ mode: 'idle', bump: 1, patch: { next: NX.slice(1) } }); await sleep(3500);
  ctl({ mode: 'idle', bump: 2, res: [2, 1], patch: { next: NX.slice(1) } }); await sleep(5000);
  ok('put away after the match', await pg.evaluate(() => !YG.mods.moment.busy())); ok('told once', sent.filter(x => x.wall).length === 1);
  const pick = await pg.evaluate(() => {
    const d = YG.state.data, me = (d.squad || []).slice(0, 11).map((p, i) => ({ name: p.name, rating: i === 3 || i === 9 ? 7.2 : 6.5, minutes: 90 })), out = [], box = document.createElement('div');
    const g = { date: '2027-10-20', opp: '밀월', home: true, league: true, res: 'L', gf: 0, ga: 1, comp: '리그' };
    for (const potm of ['', me[9].name, me[5].name]) { YG.ftLook(box, d, g, { date: g.date, home: d.club, away: '밀월', hs: 0, as: 1, mineHome: true, potm, hMen: me, aMen: [], ev: [], pts: [] }); const L = box.querySelector('.fe-st b, .fe-star b'), R = [...box.querySelectorAll('.best')]; out.push([box.textContent.includes('오늘의 선수'), R.length, R[0] && R[0].title.split(' · ')[0], potm || me[3].name]); }
    return out;
  });
  ok('one gold ring, on the man at the left', pick.every(x => x[1] === 1 && x[2] === x[3]), pick);
  if (!await pg.$('.celebrate.matchres')) await pg.evaluate(() => { const p = document.getElementById('pm-pill'); if (p) p.click(); }); await sleep(900);
  const box = await pg.$('.celebrate.matchres .fe'); ok('the window is open', box);
  if (box) {
    const at = () => pg.evaluate(() => [...document.querySelectorAll('*')].filter(e => !e.closest('.celebrate')).reduce((n, e) => n + e.scrollTop, 0));
    const spot = async s => { const r = await (await pg.$(s)).boundingBox(); await pg.mouse.move(r.x + r.width / 2, r.y + r.height / 2); };
    const roll = async () => { const a = await at(); await pg.mouse.wheel(0, 600); await sleep(350); const z = await at(); return z - a; };
    const room = await pg.evaluate(() => document.scrollingElement.scrollHeight - innerHeight); await spot('.matchres .fe'); const r1 = await roll();
    await pg.click('.matchres [data-fe-more]'); await sleep(200); const r2 = await roll(); await spot('.matchres .fe-menu'); const r3 = await roll(); await pg.mouse.move(5, 450); const r4 = await roll();
    ok('the page behind can scroll', room > 100, room); ok('the wheel stays in the window', !r1 && !r2 && !r3 && !r4, [r1, r2, r3, r4]);
    if (process.env.SHOT) await pg.screenshot({ path: process.env.SHOT });
  }
  ok('page errors', !errs.length, errs.slice(0, 3));
  await b.close(); srv.kill(); const bad = rows.filter(r => !r[1]); rows.forEach(r => console.log((r[1] ? 'ok ' : 'FAIL ') + r[0] + (r[2] ? ' · ' + r[2].slice(0, 400) : ''))); console.log(bad.length ? 'FAIL ' + bad.length + '/' + rows.length : 'ALL PASS ' + rows.length); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
