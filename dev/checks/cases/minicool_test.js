// mini-cool-v1: the mini window kept its one view for two minutes only (7.8.0 and before); a hidden room of the main window still rests.
// usage: node minicool_test.js <live dir>
const { withCase } = require('./r2_mock.cjs');
withCase(process.argv[2], async ({ browser: b, ctl: send, url: origin }) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms)); let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t); };
  send({ mode: 'idle', date: '2027-10-20' });
  const cool = () => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.vcool.ms', '3000'); } catch (e) { } };
  const errs = [], m = await b.newPage({ viewport: { width: 560, height: 900 } }); m.on('pageerror', e => errs.push(String(e))); await m.addInitScript(cool);
  await m.goto(origin + '/?mini=1'); await sleep(11000);
  const v = await m.evaluate(() => { const e = document.getElementById('view-mini'); return e ? { h: Math.round(e.getBoundingClientRect().height), cold: e.classList.contains('vcold') } : null; });
  ok(v && v.h > 100 && !v.cold, 'the mini window still shows its view long after the rest time: ' + JSON.stringify(v));
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e))); await p.addInitScript(cool);
  await p.goto(origin + '/'); await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.squad, null, { timeout: 60000 });
  for (const r of ['desk', 'predict', 'records', 'match', 'squad', 'now']) { await p.evaluate(r => YG.navGo(r), r); await sleep(700); } await sleep(4500);
  const n = await p.evaluate(() => ({ cold: document.querySelectorAll('.view.vcold').length, on: [...document.querySelectorAll('.view:not(.vcold)')].some(e => e.getBoundingClientRect().height > 100) }));
  ok(n.cold > 0 && n.on, 'the main window still lets rooms left behind rest: ' + JSON.stringify(n));
  ok(errs.length === 0, 'page errors ' + errs.length + ' ' + (errs[0] || ''));
  console.log(bad ? 'FAILED' : 'PASS minicool'); process.exitCode = bad ? 1 : 0;
}).catch(e => { console.error(e); process.exitCode = 2; });
