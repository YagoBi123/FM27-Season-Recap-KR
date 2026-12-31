// freeag-v1 / bosman-v1 (jacob 12-31): the day a man may talk to us. usage: node freeag_test.js <live dir> [port]
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27391), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'freeag-'));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle' }));
(async () => {
  const srv = cp.spawn('python3', [path.resolve(__dirname, '../../perf/mock/srv.py'), String(PORT), LIVE, RUN], { stdio: 'ignore' }); process.on('exit', () => { try { srv.kill(); } catch (e) { } });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await new Promise(r => setTimeout(r, 250)); }
  const b = await chromium.launch(), p = await b.newPage(), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.goto('http://127.0.0.1:' + PORT + '/'); await p.waitForFunction(() => window.YG && YG.scPre && YG.state.data);
  const got = await p.evaluate(() => {
    const T = (g, c, div, age, o) => { const r = YG.scPre(Object.assign({ division: 'EFL 챔피언십', gameDate: g, table: [] }, o), { raw: { contract: c, club: 'X', division: div }, age }); return r ? r.k + ' ' + new Date(r.open).toISOString().slice(0, 10) + (r.comp ? ' comp' : '') : 'null'; };
    return [T('2027-01-01', '2027-06-30', '리그 1', 25), T('2026-12-31', '2027-06-30', '리그 1', 25), T('2027-05-31', '2027-06-30', 'EFL 챔피언십', 22), T('2027-06-01', '2027-06-30', '프리미어리그', 25),
      T('2027-01-01', '2027-06-30', null, 25), T('2027-06-02', '2027-06-30', null, 25), T('2027-02-27', '2027-08-30', '리그 1', 25), T('2027-07-02', '2027-06-30', '리그 1', 25), T('2027-01-01', '2027-06-30', '라리가', 25, { division: '라리가 하이퍼모션', nation: '스페인' })];
  });
  const want = ['pre 2027-01-01', 'soon 2027-01-01', 'dom 2027-06-01 comp', 'pre 2027-06-01', 'unk 2027-01-01', 'pre 2027-01-01', 'soon 2027-02-28', 'null', 'pre 2027-01-01'];
  let bad = 0; want.forEach((w, i) => { const ok = got[i] === w; if (!ok) bad++; console.log((ok ? '✅ ' : '❌ ') + w + (ok ? '' : ' · got ' + got[i])); });
  await p.evaluate(() => YG.navGo('scout@timing')); const page = await p.waitForSelector('[data-fa]', { timeout: 15000 }).then(() => true, () => false);
  console.log((page ? '✅' : '❌') + ' page draws'); console.log((errs.length ? '❌' : '✅') + ' no page errors ' + errs.join(' | ')); await b.close(); process.exit(bad || !page || errs.length ? 1 : 0);
})();
