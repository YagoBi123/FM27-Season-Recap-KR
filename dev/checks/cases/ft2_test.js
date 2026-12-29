// ft-same-v1 (블랙번 더비전 9/11: quick '2-1' card + FM's '3-1' card both in 경기 뒤 소식): FM's result differs from the live score at the
// whistle (a late goal the live read missed) → ONE result card, the quick one swapped. usage: node ft2_test.js <live dir> [port]
// FT: the result card pops (or waits as the pill) after a match watched from kick-off, with the page reloaded just before it; the match
// record keeps the 15-minute flow (pts).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27266), V5 = process.argv[4] === 'v5';
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ft-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const D = '2027-10-20', NX = [{ date: D, comp: '프리미어 리그', opp: '밀월', home: true, league: true }, { date: '2027-10-27', comp: '프리미어 리그', opp: '번리', home: false, league: true }];
const OLD = [{ date: '2027-10-13', comp: '프리미어 리그', opp: '번리', home: false, league: true, res: 'W', gf: 1, ga: 0, logo: 5 }];   // the mock's base list has a later date
const ctl = o => { o = Object.assign({ mode: 'idle', date: D, patch: { next: NX } }, o); o.patch = Object.assign({ recent: OLD }, o.mode === 'idle' ? { liveMatch: { scores: [] } } : {}, o.patch); fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(o)); };
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  ctl({});
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = [], logs = []; pg.on('pageerror', e => errs.push(String(e))); pg.on('request', q => { if (/\/api\/log/.test(q.url())) { const t = q.postData() || ''; if (/^\[ft\]/.test(t)) logs.push(t); } });
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(v5 => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); if (v5) localStorage.setItem('yagobi.v6', '0'); }, V5);
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await sleep(5000);
  // a first match so 'lastmatch' exists (as on a real save), then the day of the test match
  await pg.reload(); await sleep(4000);   // F5 before kick-off
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 0.08, start: 0 });
  await sleep(4000);
  ok('live', await pg.evaluate(() => !!(YG.state.data.liveMatch && YG.state.data.liveMatch.match && YG.state.data.liveMatch.match.live)), 'live match seen');
  const VIEW = process.env.FT_VIEW || 'game'; await pg.evaluate(v => { try { YG.navGo(v); } catch (e) { } }, VIEW);
  for (let i = 0; i < 30; i++) { await sleep(1000); const dn = await pg.evaluate(() => { const m = YG.state.data.liveMatch && YG.state.data.liveMatch.match; return !!(m && m.done); }); if (dn) break; }
  await sleep(5000);
  const pre = await pg.evaluate(() => ({ q: document.querySelectorAll('.celebrate .matchres, .matchres').length, pill: !!document.getElementById('pm-pill') }));
  // FM ends the match: live block gone, the result in FM's list a bit later
  ctl({ mode: 'idle', bump: 1, patch: { next: NX.slice(1) } }); await sleep(6000);
  ctl(Object.assign({ mode: 'idle', bump: 2, res: [7, 1], patch: { next: NX.slice(1) } }, process.env.FT_OPP2 ? { opp: process.env.FT_OPP2 } : {})); await sleep(9000);   // ft3: FM's list may name the opponent differently
  const r = await pg.evaluate(() => {
    const k = Object.keys(localStorage).find(k => /^yagobi\.matches\b|\.matches$/.test(k)) || Object.keys(localStorage).find(k => /matches/.test(k));
    let rec = null; try { const S = JSON.parse(localStorage.getItem(k) || '{}'); rec = (S.list || []).filter(x => String(x.date).slice(0, 10) === '2027-10-20')[0] || null; } catch (e) { }
    return { key: k, pts: rec && rec.pts ? rec.pts.length : null, rec: !!rec, vis: document.querySelectorAll('.matchres').length, pill: !!document.getElementById('pm-pill'), pms: !!document.querySelector('.pmsum'), view: YG.state.view };
  });
  const quick = logs.filter(t => /quick result pop-up/.test(t)), fix = logs.filter(t => /quick card score .* → FM 7-1/.test(t)), sw = logs.filter(t => /quick card swapped/.test(t));
  ok('quick', quick.length === 1, 'one quick card at the whistle: ' + quick.join(' | '));
  ok('swap', fix.length === 1 && sw.length === 1, 'FM 7-1 replaces the quick card (no second card): ' + logs.join(' | '));
  if (process.env.DBG) console.log(await pg.evaluate(() => JSON.stringify({ ls: Object.keys(localStorage).filter(k => /lastmatch|mshown|ftshown/.test(k)).map(k => k + '=' + localStorage.getItem(k)), r: (YG.state.data.recent || []).slice(0, 2), pr: (YG.state.prev && YG.state.prev.recent || []).slice(0,1) })));
  if (process.env.FT_OPP2) { const rl = logs.filter(t => /\] record /.test(t)); ok('flow', rl.length && !/flow 0\b/.test(rl[0]), 'ft-opp-v1: the 15-minute flow follows the match whatever name FM\'s report uses: ' + rl.join(' | ')); }
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
