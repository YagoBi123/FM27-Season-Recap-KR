// ko-name-v2 (jacob 12-11 '브래드포... / 웨스트 ... / Swan 28' ...'): the big live board fits long Korean club names and the scorer lines
// (smaller letters, then the short name; a scorer line drops '시즌 N호', then wraps). usage: node ko2_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27461), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ko2-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
const J = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8')); J.club = '브래드퍼드 시티'; fs.writeFileSync(path.join(RUN, 'live.json'), JSON.stringify(J));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 1, start: 70, date: '2027-10-20', opp: '웨스트 브로미치 앨비언' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: path.join(RUN, 'live.json') }) });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  for (const [w, h] of [[1700, 900], [1456, 819], [1920, 1080]]) {
    const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => errs.push(String(e)));
    await p.goto('http://127.0.0.1:' + PORT + '/api/version'); await p.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6.mclay', 'grid'); });
    await p.goto('http://127.0.0.1:' + PORT + '/');
    for (let k = 0; k < 30; k++) { await sleep(1000); if (await p.evaluate(() => !!document.querySelector('#sbSlim .sbh-nm'))) break; }
    await sleep(2500);
    const o = await p.evaluate(() => { const ov = x => x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 2;
      const names = [...document.querySelectorAll('#sbSlim .sbh-nm')];
      return { text: names.map(x => x.textContent.trim()),
        size: names.map(x => [x.clientWidth, x.scrollWidth, x.clientHeight, x.scrollHeight]),
        nm: names.map(x => x.textContent + (ov(x) ? ' ✂' : '') + ' ' + getComputedStyle(x).fontSize),
        sl: [...document.querySelectorAll('#sbSlim .sbh-sl>div')].map(x => x.textContent.trim() + (ov(x) ? ' ✂' : '')) }; });
    ok('K-' + w, o.nm.length === 2 && !o.nm.concat(o.sl).some(x => /✂/.test(x)) && !o.nm.some(x => /^(브래드포|웨스트)\s*$/.test(x)), 'names + scorer lines fit: ' + JSON.stringify(o));
    // Compare the actual labels separately, without the font-size diagnostic appended above.
    ok('teams-' + w, /^브래드퍼드(?: 시티)?$/.test(o.text[0]) && /^웨스트 브로미치(?: 앨비언)?$/.test(o.text[1]) &&
      o.sl.length >= 2 && o.sl.some(x => x.includes('12')) && o.sl.some(x => x.includes('31')), 'two names and both scorers present');
    await p.screenshot({ path: path.join(RUN, 'ko2-' + w + '.png') });
    await p.close();
  }
  ok('errors', !errs.length, errs.slice(0, 2).join(' | ')); console.log('shots ' + RUN);
  await b.close(); srv.kill(); console.log(pass + '/' + n); if (pass !== n) process.exitCode = 1;
})();
