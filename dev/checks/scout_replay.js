// Scouting replay (dev only): run the page on a PC replay pack (mod-world dev build, Ctrl+Alt+Shift+R in 스카우팅) and write the
// recommendation snapshot the offline grader reads. Lets a tuning be measured in the cloud on the same data before the PC sees it.
// usage: node dev/checks/scout_replay.js <pack.json> <live dir> <out snapshot.json> [port]
//   then: python3 -I dev/checks/scout_grade.py <out snapshot.json> <gold.csv>
const { chromium } = require('playwright'); const cp = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const [PACK, LIVE, OUT, PORT = '27391'] = process.argv.slice(2);
if (!PACK || !LIVE || !OUT) { console.error('usage: node scout_replay.js <pack.json> <live dir> <out.json> [port]'); process.exit(2); }
const pack = JSON.parse(fs.readFileSync(PACK, 'utf8'));
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'replay-')), liveJson = path.join(RUN, 'live.json');
fs.writeFileSync(liveJson, JSON.stringify(pack.live));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', gdate: (pack.live.gameDate || '2027-08-01').slice(0, 10) }));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = cp.spawn('python3', [path.resolve(__dirname, '../perf/mock/srv.py'), PORT, path.resolve(LIVE), RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: liveJson }) });
  let code = 1;
  try {
    for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
    const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 1000 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
    await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
    await pg.evaluate(ls => { localStorage.clear(); Object.keys(ls).forEach(k => localStorage.setItem(k, ls[k])); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); }, pack.ls || {});
    await pg.goto('http://127.0.0.1:' + PORT + '/');
    for (let i = 0; i < 60; i++) { await sleep(500); if (await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false)) break; }
    await pg.evaluate(() => { document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()); YG.state.scTab = 'rank'; YG.navGo('scout'); });
    await sleep(3000);
    // the dump lives in the dev-only module (dev/checks/scout-dev), never in the release mod-world.js
    await pg.addScriptTag({ path: path.resolve(__dirname, 'scout-dev/mod-worlddev.js') }).catch(e => errs.push('dev mod: ' + e));
    if (process.env.DEBUG_EVAL) console.log(JSON.stringify(await pg.evaluate(process.env.DEBUG_EVAL)).slice(0, 6000));
    const snap = await pg.evaluate(() => YG.mods.worlddev ? YG.mods.worlddev.dump(YG.state.data, 10) : null);
    if (!snap) throw new Error('no dump (mod-world dev build?) ' + errs.slice(0, 3).join(' | '));
    const want = pack.dump && pack.dump.basis, same = !want || snap.basis === want;
    fs.writeFileSync(OUT, JSON.stringify(snap));
    console.log('replay', path.basename(PACK), 'date', snap.date, 'basis', snap.basis, same ? '(same as PC)' : '(PC had ' + want + ')', 'stages', (snap.stages || []).length, 'errors', errs.length ? errs.slice(0, 3) : 0);
    // same data, same code → same order as the PC's own dump (a check that the replay is faithful)
    if (pack.dump && pack.dump.rows) { const key = r => r.slot + '|' + r.purpose + '|' + r.rank; const pc = {}; pack.dump.rows.forEach(r => { pc[key(r)] = r.id; }); let n = 0, eq = 0; snap.rows.forEach(r => { if (key(r) in pc) { n++; if (pc[key(r)] === r.id) eq++; } }); console.log('order vs PC dump', eq + '/' + n); }
    // SHOTS=dir: the scouting screen on this real save at the three widths (tidy pass), each purpose tab
    if (process.env.SHOTS) for (const pu of ['now', 'future']) { await pg.click('[data-scpur="' + pu + '"]').catch(() => { }); await sleep(1200);
      for (const w of [1280, 1600, 1920]) { await pg.setViewportSize({ width: w, height: 1100 }); await sleep(600); await pg.screenshot({ path: path.join(process.env.SHOTS, path.basename(PACK, '.json') + '-' + pu + '-' + w + '.png'), fullPage: true }); } }
    await b.close(); code = 0;
  } catch (e) { console.error(e); } finally { srv.kill(); process.exit(code); }
})();
