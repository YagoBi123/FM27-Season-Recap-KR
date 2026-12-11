// rt-bye-v1: a man of ours aged 30+ gone at the new season with no departure gets the RETIRED 작별 card; under-30 and sold players do not. usage: node rt_test.js <live dir> (needs /tmp/sa/bfd_ret.json = Bradford mock minus Morgan/Connolly)
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'rt2-')), SRV = '/home/user/fm27-season-recap-kr/dev/perf/mock/srv.py';
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', t0: Date.now() / 1000, date: '2028-10-27' }));
(async () => {
  const start = (port, file) => cp.spawn('python3', [SRV, String(port), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: file }) });
  const b = await chromium.launch(), errs = []; const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 2 });
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); } catch (e) { } });
  let srv = start(27492, '/mnt/project-files/yagobi/ui-redo/home-sample/src/bfd_idle.json'); await sleep(1500);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.goto('http://127.0.0.1:27492/'); await sleep(9000);
  const seed = await p.evaluate(() => { const d = YG.state.data, k = 'yagobi.cards.' + (d.career || d.club), S = JSON.parse(localStorage.getItem(k)); const M = S.sqm;
    const f = n => M[n] = Object.assign({}, M[n] || {}, { ag: 34, sea: '2027/28', ap: 31, gl: 2 });
    f('Kieran Morgan'); M['Callum Connolly'] = Object.assign({}, M['Callum Connolly'], { ag: 27, sea: '2027/28' });   // too young → no card
    M['Kieran Dowell'] = { id: 1, pos: 'AM', card: 70, st: [], kp: false, at: d.gameDate, ag: 33, sea: '2027/28' };   // sold (in departures) → no card
    localStorage.setItem(k, JSON.stringify(S)); window.__keep = JSON.stringify(S); window.__k = k; return Object.keys(M).length; }); const KEEP = await p.evaluate(() => [window.__k, window.__keep]); await p.goto('about:blank'); await ctx.addInitScript(([k, v]) => { if (!sessionStorage.getItem('rtSeeded')) { sessionStorage.setItem('rtSeeded', '1'); localStorage.setItem(k, v); } }, KEEP);
  console.log('seed', seed); await p.close(); srv.kill(); await sleep(800);
  srv = start(27493, '/tmp/sa/bfd_ret.json'); await sleep(1500);
  const q = await ctx.newPage(); q.on('pageerror', e => errs.push(String(e)));
  await q.goto('http://127.0.0.1:27493/'); await sleep(10000);
  const r = await q.evaluate(() => { const d = YG.state.data, k = 'yagobi.cards.' + (d.career || d.club), S = JSON.parse(localStorage.getItem(k));
    return [S.dep ? Object.keys(S.dep).length : 'nodep', JSON.stringify(S.sqm['Kieran Morgan']), Object.keys(S.seen).filter(x => /^ret/.test(x)).join(), d.season, (d.squad||[]).length].concat(S.list.filter(c => c.t === 'bye').map(c => c.n + ' | ' + c.note)); });
  console.log(JSON.stringify(r));
  await q.evaluate(() => { const o = document.querySelector('.pack-x,.cb-x,[data-packlater]'); o && o.click(); });
  await q.evaluate(() => YG.navGo('cards@bye')); await sleep(2000);
  const el = await q.$('#view-cards .fw-sea'); if (el) await el.screenshot({ path: '/tmp/sa/rt2.png' }); else await q.screenshot({ path: '/tmp/sa/rt2.png' });
  console.log('errs', errs.slice(0, 3)); await b.close(); srv.kill();
})();
