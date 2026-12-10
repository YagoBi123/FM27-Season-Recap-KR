// PC 12/5 (미들즈브러, opened 야고비 on match day): (1) pm-old-open-v1 — a result card left open behind FM (11/21) is closed once a newer
// result waits, so the newest comes first; (2) pm-miss-v1 — an older result passed over says so in 알림함; (3) pm-count-v2 — the bar's total is
// fixed when the queue opens, a pop-up that comes later waits for its own turn; (4) pm-cc-hold-v1 — the 비서 bubble is hidden while it is open.
// usage: node pmq_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27291);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'pmq-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
let bump = 0;
const G = (date, opp, home, gf, ga) => ({ date, opp, comp: '챔피언십', home, league: true, res: gf > ga ? 'W' : gf < ga ? 'L' : 'D', gf, ga });
const put = (gd, recent, next) => { bump++; fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', bump, gdate: gd, patch: { liveMatch: { scores: [] }, recent, next } })); };
(async () => {
  const X = G('2027-11-14', '밀월', true, 1, 1), BR = G('2027-11-21', '브리스톨 시티', true, 3, 2), SW = G('2027-11-24', '스완지', true, 0, 2), SO = G('2027-11-27', '사우샘프턴', false, 0, 2);
  const NX = (date, opp, home) => ({ date, opp, comp: '챔피언십', home, league: true });
  put('2027-11-20', [X], [NX('2027-11-21', '브리스톨 시티', true), NX('2027-11-24', '스완지', true)]);
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.pmstyle', 'box'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await sleep(6000);
  await pg.evaluate(() => { window.__notes = []; const o = YG.onNote; YG.onNote = function (i, t, x) { window.__notes.push(t + ' | ' + x); try { return o && o.apply(this, arguments); } catch (e) { } }; });
  const vis = () => pg.evaluate(() => [].filter.call(document.querySelectorAll('.celebrate.matchres'), b => !b.classList.contains('out') && !b.closest('.pms-slot')).map(b => b.getAttribute('data-gd')));
  // 11/21 Bristol 3-2 → its card opens and is left open (FM in front)
  put('2027-11-21', [BR, X], [NX('2027-11-24', '스완지', true)]); await sleep(5000);
  const v1 = await vis();
  ok('opens', v1.length === 1 && v1[0] === '2027-11-21', 'Bristol card open: ' + JSON.stringify(v1));
  // two more matches while it stays open, then the 12/5 match day (the old full read: stays in place for the 2 s tick)
  put('2027-11-24', [SW, BR, X], [NX('2027-11-27', '사우샘프턴', false)]); await sleep(4000);
  put('2027-11-27', [SO, SW, BR, X], [NX('2027-12-05', '더비', true)]); await sleep(8000);
  const v2 = await vis(), notes = await pg.evaluate(() => window.__notes.slice());
  ok('newest', v2.length === 1 && v2[0] === '2027-11-27', 'the old open card closed, the newest (Southampton) shows: ' + JSON.stringify(v2));
  ok('miss', notes.some(t => /지나간 경기 결과/.test(t) && /스완지 0-2/.test(t)) && notes.some(t => /지나간 경기 결과/.test(t) && /브리스톨 시티 3-2/.test(t)), 'results passed over (Swansea) or closed unread (Bristol) are named in 알림함: ' + JSON.stringify(notes));
  // pm-count-v2: open the bar with two waiting, add one 12 s later → total stays
  await pg.evaluate(() => { [].forEach.call(document.querySelectorAll('.celebrate .cb-x'), x => x.click()); });
  await sleep(1500);
  await pg.evaluate(() => { YG.pmPush({ name: 'A1', detail: 'a', tier: 'gold', onGo: function () { }, view: 'ach' }); YG.pmPush({ name: 'A2', detail: 'b', tier: 'gold', onGo: function () { }, view: 'ach' }); });
  await sleep(2500);
  const bar = () => pg.evaluate(() => { const b = document.querySelector('.celebrate:not(.out) .pm-bar span'); return b ? b.textContent.replace(/\s+/g, '') : ''; });
  const b1 = await bar();
  await sleep(11000); await pg.evaluate(() => YG.pmPush({ name: 'LATE', detail: 'late', tier: 'gold', onGo: function () { }, view: 'ach' })); await sleep(2500);
  const b2 = await bar();
  ok('count', b1 === '경기뒤소식1/2' && b2 === '경기뒤소식1/2', 'total fixed while reading: ' + b1 + ' → ' + b2);
  // pm-cc-hold-v1: a 비서 bubble present while the pop-up is open is hidden
  const cc = await pg.evaluate(() => { const t = document.createElement('div'); t.className = 'toast go cc-t'; t.textContent = 'x'; YG.toastStack().appendChild(t); return new Promise(r => setTimeout(() => { r({ hid: getComputedStyle(t).display === 'none', cls: document.body.classList.contains('pm-open') }); }, 2500)); });
  ok('cchold', cc.hid && cc.cls, '비서 bubble hidden under an open post-match pop-up: ' + JSON.stringify(cc));
  // next ›: A2, then the latecomer counts from 1
  const nx = async () => { await pg.evaluate(() => { const n = document.querySelector('.celebrate:not(.out) .pm-next'); if (n) n.click(); else { const x = document.querySelector('.celebrate:not(.out) .cb-x'); if (x) x.click(); } }); await sleep(2500); };
  await nx(); const b3 = await bar(); await nx(); const b4 = await bar(), t4 = await pg.evaluate(() => { const c = document.querySelector('.celebrate:not(.out) h2'); return c ? c.textContent : ''; });
  ok('late', b3 === '경기뒤소식2/2' && t4 === 'LATE' && b4 === '', 'second item 2/2, the latecomer after it on its own: ' + JSON.stringify([b3, t4, b4]));
  ok('errors', !errs.length, 'page errors: ' + JSON.stringify(errs.slice(0, 3)));
  await b.close(); srv.kill();
  rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' — ' + r[2]));
  console.log(rows.filter(r => !r[1]).length + ' ❌');
  process.exit(rows.some(r => !r[1]) ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
