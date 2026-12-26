// nf-act-v1 (jacob 12-11 '이거 눌러도 머 안된다'): every chip of the 홈 알림 strip opens a line that shows more than the chip, and the
// 지난번 여기까지 line has a working button. usage: node nfa_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27286);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'nfa-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle' }));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await sleep(5000);
  await pg.evaluate(() => { const d = YG.state.data, n = (d.next || [])[0] || null; const prev = new Date(Date.parse(d.gameDate) - 9 * 864e5).toISOString().slice(0, 10);
    localStorage.setItem(YG.careerKey(d, 'lastrun'), JSON.stringify({ cid: d.career || '', club: d.club || '', gd: prev, pos: 1, at: Date.now() - 864e5, next: n, inj: 2, games: 2 })); });
  await pg.reload(); await sleep(6000);
  const r = await pg.evaluate(async () => {
    const out = []; const n = document.querySelectorAll('#v6alerts [data-nfi]').length;
    for (let i = 0; i < n; i++) {
      const c = document.querySelectorAll('#v6alerts [data-nfi]')[i], t = c.textContent.replace(/\s+/g, ' ').trim(); c.click(); await new Promise(z => setTimeout(z, 400));
      const sh = document.querySelector('#view-now > .nf-show'), r0 = sh ? sh.getBoundingClientRect() : null;
      out.push({ t: t.slice(0, 20), shown: !!sh && r0.height > 8, txt: sh ? sh.textContent.replace(/\s+/g, ' ').trim().length : 0, chip: t.length, go: sh ? !!sh.querySelector('button, a') : false });
      const c2 = document.querySelectorAll('#v6alerts [data-nfi]')[i]; if (c2) c2.click(); await new Promise(z => setTimeout(z, 300));
    }
    // the 지난번 여기까지 line opened: its button goes to the next match
    const ci = [...document.querySelectorAll('#v6alerts [data-nfi]')].findIndex(c => /지난번/.test(c.textContent)); let went = null, wrap = null;
    if (ci >= 0) { document.querySelectorAll('#v6alerts [data-nfi]')[ci].click(); await new Promise(z => setTimeout(z, 400)); const sp = document.querySelector('.nf-show .yq-resume > span'); wrap = sp ? getComputedStyle(sp).whiteSpace : null; const g = document.querySelector('.nf-show .yq-resume .yq-go'); if (g) { g.click(); await new Promise(z => setTimeout(z, 800)); went = YG.state.view; } }
    return { out, ci, went, wrap };
  });
  // home-tasks-v1: while the 할 일 card is on 홈 the strip is a button in that card; it unfolds every line in place
  if (!r.out.length) {
    const c = await pg.evaluate(async () => {
      const w = z => new Promise(q => setTimeout(q, z)), b = document.querySelector('#view-now .ha-tasks .hat-n [data-nfall]'); if (!b) return null;
      b.click(); await w(500);
      const out = [...document.querySelectorAll('#view-now > .nf')].map(x => ({ t: x.textContent.replace(/\s+/g, ' ').trim().slice(0, 20), shown: x.getBoundingClientRect().height > 8 }));
      const sp = document.querySelector('#view-now > .nf .yq-resume > span, #view-now > .nf.yq-resume > span'), g = sp && sp.parentNode.querySelector('.yq-go'), wrap = sp ? getComputedStyle(sp).whiteSpace : null;
      if (g) { g.click(); await w(800); } return { out, ci: sp ? 0 : -1, wrap, went: g ? YG.state.view : null };
    });
    if (c) Object.assign(r, c);
  }
  ok('chips', r.out.length >= 2, 'chips on the strip: ' + JSON.stringify(r.out));
  ok('opens', r.out.every(x => x.shown), 'every chip opens a visible line');
  ok('resume', r.ci >= 0, '지난번 여기까지 is one of the chips');
  ok('wrap', r.wrap === 'normal', 'the opened 지난번 line shows its whole text (no …): ' + r.wrap);
  ok('go', r.went && r.went !== 'now', 'its 다음 경기 보기 button moves to the match room: ' + r.went);
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
