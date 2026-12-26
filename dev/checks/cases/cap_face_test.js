// cap-face-early-v1: the picture of the 비서 reaches FM before a match, comes again until FM says it holds it, then stops.
// usage: node cap_face_test.js [live dir] [port]
const { chromium } = require('playwright'), fs = require('fs'), cp = require('child_process'), os = require('os'), path = require('path');
const LIVE = path.resolve(process.argv[2] || 'ai/SeasonRecapAI/live'), PORT = +(process.argv[3] || 27341), sleep = ms => new Promise(r => setTimeout(r, ms));
const SRV = path.resolve(__dirname, '../../perf/mock/srv.py'); let bad = 0; const ok = (n, c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + n + (c ? '' : ' · ' + m)); if (!c) bad++; };
async function run(mode, says, port) {
  const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'capf-')); fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode, t0: Date.now() / 1000, speed: 600, start: 14, infmWord: 'board' }));
  const srv = cp.spawn('python3', [SRV, String(port), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + port + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), pg = await b.newPage(), got = []; let face = '', deaf = 2;   // FM misses the first two posts
  await pg.route('**/api/infm**', r => { const q = r.request();
    if (q.method() === 'POST') { try { const a = JSON.parse(q.postData() || '{}').assistant; if (a) { got.push([Date.now(), a.id, a.img.length]); if (deaf-- <= 0) face = a.id; } } catch (e) { } return r.fulfill({ json: { ok: true } }); }
    return r.fulfill({ json: Object.assign({ on: true, words: ['cap'] }, says ? { face } : {}) }); });
  await pg.goto('http://127.0.0.1:' + port + '/api/version');
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.infm', '1'); /* FM's side was on the last time */ });
  await pg.goto('http://127.0.0.1:' + port + '/'); await pg.waitForFunction(() => window.YG && YG.records && YG.state && YG.state.data, null, { timeout: 40000 });
  await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 600; const g = c.getContext('2d'), d = g.createImageData(600, 600); for (let i = 0; i < d.data.length; i++) d.data[i] = i % 4 === 3 ? 255 : Math.random() * 255; g.putImageData(d, 0, 0); const P = c.toDataURL('image/jpeg', .9), was = YG.records.get.bind(YG.records); YG.records.get = k => k === 'yagobi.coach.photo' ? P : was(k); });
  await sleep(24000); await b.close(); srv.kill(); return got;
}
(async () => {
  const [menu, live, old] = await Promise.all([run('idle', true, PORT), run('live', true, PORT + 1), run('idle', false, PORT + 2)]);
  ok('before a match', menu.length === 3, 'posts ' + menu.length); ok('in a match', live.length === 3, 'posts ' + live.length);
  ok('again within seconds', menu.length > 2 && menu[2][0] - menu[0][0] < 14000, JSON.stringify(menu.map(x => x[0])));
  ok('small enough even for a noisy photo', menu.concat(live).every(x => x[2] <= 48000), JSON.stringify(menu.map(x => x[2])));
  ok('an older FM side gets nothing without a match', old.length === 0, 'posts ' + old.length);
  console.log(bad ? bad + ' FAILED' : 'ALL 5 OK'); process.exit(bad ? 1 : 0);
})();
