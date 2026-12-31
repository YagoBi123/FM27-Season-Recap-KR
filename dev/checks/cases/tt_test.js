// 🎫 YagoBet (was 프로토) 골라 담기 (jacob 12-11 card B): mock other grounds (ctl others) T0–T6 1-1 (58' a, 77' h), T1–T9 1-0 (64'), T2–T11 0-2 (20', 70').
// Pick 무 · 승 · 패 on the three, 25 Y, then all three end after 92' → 적중, stake back + winnings into the 🏺 jar. usage: node tt_test.js <live dir> [port] [shot dir]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27491), SHOT = process.argv[4] || '', RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
// 'others' uses table rows 0,1,2,6,9,11 after excluding our club.
const table12=require('./r2_mock.cjs').fixture().table;
while(table12.filter(x=>!x.mine).length<12){
  const pos=table12.length+1;
  table12.push({...table12[table12.length-1],team:'가상 구단 '+pos,pos,points:0,mine:false,logo:99000+pos});
}
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 1.0, start: 1, date: '2027-10-20', others: 1, patch: {table:table12} }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); } catch (e) { } });
  await p.goto('http://127.0.0.1:' + PORT + '/');
  await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }).catch(() => { });
  await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); });
  await p.waitForSelector('.card.fc[data-fc]', { timeout: 30000 }).catch(() => { });
  await p.evaluate(() => YG.shop.__x.ensure());
  await p.evaluate(() => { const t = document.querySelector('.card.fc [data-fctab="don"]'); if (t) t.click(); }); await sleep(800);
  const box = await p.evaluate(() => ({ rows: [].map.call(document.querySelectorAll('.card.fc .fpt-fx:has([data-fctp])'), r => r.querySelector('.fpt-t').textContent), btn: (document.querySelector('.card.fc [data-fctgo]') || {}).textContent }));
  if (process.env.TT_SHOT) await p.locator('.card.fc .fpt-box').first().screenshot({ path: process.env.TT_SHOT }).catch(() => { });
  ok('T0', box.rows.length === 3, '🎫 YagoBet: 같은 날 다른 경기 ' + box.rows.length + '개 ' + JSON.stringify(box));
  const clk = async sel => { await p.evaluate(s => { const x = document.querySelector('.card.fc ' + s); if (x) x.click(); }, sel); await sleep(200); };
  const keys = await p.evaluate(() => [].map.call(document.querySelectorAll('.card.fc .fpt-fx:has([data-fctp])'), r => r.querySelector('[data-fctp]').getAttribute('data-fctp').split('#')[0]));
  const LOSE = process.env.TT_LOSE === '1';   // TT_LOSE=1: 홈승 on the 1-1 game → 빗나감, the stake stays spent
  for (const [i, k] of (LOSE ? [[0, 0], [1, 0], [2, 2]] : [[0, 1], [1, 0], [2, 2]])) await clk('[data-fctp="' + keys[i] + '#' + k + '"]');
  await clk('[data-fcta="10000"]');
  const w0 = await p.evaluate(() => YG.shop.wallet()), go = await p.evaluate(() => { const g = document.querySelector('.card.fc [data-fctgo]'); return g ? g.textContent + (g.disabled ? ' [off]' : '') : ''; });
  if (SHOT) { const el = await p.$('.card.fc .fpt-box'); if (el) await el.screenshot({ path: path.join(SHOT, 'tt-pick.png') }); }
  await clk('[data-fctgo]'); await sleep(500);
  const t1 = await p.evaluate(() => ({ T: YG.fcToto(), w: YG.shop.wallet(), slip: !!document.querySelector('.card.fc .fpt-sl') }));
  ok('T1', t1.T && t1.T.legs.length === 3 && t1.T.amt === 10000 && w0 - t1.w === 10 && t1.slip, '걸기 "' + go + '" → 슬립 ' + JSON.stringify(t1.T && { n: t1.T.legs.length, odds: t1.T.odds, amt: t1.T.amt }) + ' · 지갑 ' + w0 + ' → ' + t1.w);
  if (SHOT) { const el = await p.$('.card.fc'); if (el) await el.screenshot({ path: path.join(SHOT, 'tt-slip.png') }); }
  let T = null; for (let k = 0; k < 90; k++) { await sleep(2000); T = await p.evaluate(() => YG.fcToto()); if (T && T.done) break; }
  for (let k = 0; k < 40; k++) { const st = await p.evaluate(() => { const C = YG.mods.fanchat._debug(); return !!(C.settled && C.q.length < 3); }); if (st) break; await sleep(2000); }
  const fin = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), s = YG.shop.__x.shop(); return { w: YG.shop.wallet(), log: (s.ttLog || []).map(q => q.res + ' ' + q.n), ttW: s.ttW, pot: s.pot, sys: C.msgs.filter(m => m.sys).map(m => String(m.html).replace(/<[^>]*>/g, '')).filter(t => /🎫|📡/.test(t)) }; });
  ok('T2', LOSE ? T && T.done && T.res === 'l' && !T.win : T && T.done && T.res === 'w' && T.hits === 3 && T.win > 0, '세 경기 다 끝 → 적중 ' + JSON.stringify(T && { res: T.res, hits: T.hits, win: T.win, legs: T.legs.map(l => l.r + ' ' + l.sc) }));
  ok('T3', LOSE ? fin.w < t1.w + 25 && !(fin.ttW && Object.values(fin.ttW)[0]) : fin.w >= t1.w + 25 && fin.ttW && Object.values(fin.ttW)[0] === T.win, '건 돈은 돌려받고 딴 건 지갑으로 · 지갑 ' + t1.w + ' → ' + fin.w + ' · 시즌 YagoBet ' + JSON.stringify(fin.ttW));
  ok('T4', fin.sys.some(t => /📡.*🎫/.test(t)) && fin.sys.some(t => (LOSE ? /YagoBet 빗나감/ : /YagoBet 적중/).test(t)), '채팅 한 줄씩: ' + fin.sys.join(' / '));
  const ln = await p.evaluate(() => { const C = YG.mods.fanchat._debug(); return (YG.fcYbNext({ date: String(C.id).split('|')[0], gf: C.snap.us, ga: C.snap.ts }) || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '); });
  ok('T5', (LOSE ? /다른 경기 3개 · \d\/3.*빗나감/ : /다른 경기 3개.*적중/).test(ln), '결과 카드 YagoBet 줄: ' + ln);
  ok('T6', fin.log.length === 1 && fin.log[0] === (LOSE ? 'l' : 'w') + ' 3', '슬립 기록 s.ttLog ' + JSON.stringify(fin.log));
  ok('Z', !errs.length, 'JS 에러 ' + errs.length + (errs.length ? ': ' + errs.slice(0, 2).join(' / ') : ''));
  await b.close(); srv.kill(); console.log((pass === n ? '✅' : '❌') + ' tt ' + pass + '/' + n); process.exit(pass === n ? 0 : 1);
})();
