// 매치데이 프로그램 + glued-comment guard (12-10: '// swing-early-v1 var cur = …' on one line → stake() threw 'T is not defined' after 6 games,
// so the programme never opened). usage: node md_test.js <live dir> [port] → exit 0 = all pass.
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27471), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'md-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
// G: no code glued after a tagged line comment ('// name-v1 var x = …', '… // tag-v2 if (…)') in any live script
const glue = /\/\/ *[a-z0-9]+(?:-[a-z0-9]+)*-v\d+[a-z]? +(?:var|let|const|if|return|function|try|for|while)\b/;
const bad = []; fs.readdirSync(LIVE).filter(f => /\.js$/.test(f)).forEach(f => fs.readFileSync(path.join(LIVE, f), 'utf8').split('\n').forEach((l, i) => { if (glue.test(l)) bad.push(f + ':' + (i + 1)); }));
ok('G', !bad.length, 'no code after a tagged // comment' + (bad.length ? ': ' + bad.slice(0, 5).join(', ') : ''));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = []; const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); } catch (e) { } });
  await p.goto('http://127.0.0.1:' + PORT + '/');
  await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.table, null, { timeout: 60000 }).catch(() => { });
  await p.evaluate(() => new Promise(r => { try { YG.loadMod('matchday', r); } catch (e) { r(); } setTimeout(r, 5000); }));
  await p.evaluate(() => new Promise(r => { try { YG.loadMod('mdposter', r); } catch (e) { r(); } setTimeout(r, 5000); }));   // md-poster-split-v1: the sheet's builder is its own file; M1 reads the sheet in the same tick
  // a league match after 6+ games (the stake line runs)
  const R = await p.evaluate(() => { const d = JSON.parse(JSON.stringify(YG.state.data)), me = (d.table || []).filter(r => r.mine)[0], opp = (d.table || []).filter(r => !r.mine)[0];
    if (!me || !opp) return { err: 'no table' }; me.played = Math.max(+me.played || 0, 10); d.next = [Object.assign({}, (d.next || [])[0] || {}, { opp: opp.team, home: true, comp: d.leagueName || (d.status && d.status.league) || '리그', league: true, date: d.gameDate })];
    try { const o = YG.mods.matchday.program(d); const el = document.getElementById('md-prog'); const t = el ? el.textContent.length : 0; if (el) el.remove(); return { o: o, t: t }; } catch (e) { return { err: String(e) }; } });
  ok('M1', R && R.o === true && R.t > 50 && !R.err, '매치데이 프로그램 opens after 6+ games: ' + JSON.stringify(R));
  ok('ERR', errs.length === 0, 'page errors ' + errs.length + (errs.length ? ': ' + errs[0].slice(0, 160) : ''));
  console.log(pass + '/' + n);
  await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})();
