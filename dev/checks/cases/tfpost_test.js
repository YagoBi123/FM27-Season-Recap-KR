// tf-old-v1 (jacob 12-25 레이턴 2031-04-01: 1월 이적 5건이 '오늘 확정된 이적'으로 3월에 떴다): when a transfer poster opens and when it stays shut.
// usage: node tfpost_test.js <live dir> [port] [winter|summer]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27391);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'tfpost-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT;
const sleep = ms => new Promise(r => setTimeout(r, ms)); let n = 0, bad = 0, bump = 0;
const ok = (c, t, x) => { n++; if (!c) bad++; console.log((c ? 'PASS ' : 'FAIL ') + t + (c ? '' : ' ' + JSON.stringify(x))); };
const mv = (player, id, date, o) => Object.assign({ player, id, date, club: '우디네세', fee: '£1M', amount: 1e6, loan: false }, o);
const put = (gd, arr, dep, o) => { bump++; fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', bump, gdate: gd, patch: Object.assign({ liveMatch: { scores: [] }, recent: [], next: [], season: '2030/31', market: { arrivals: arr, departures: dep || [] } }, o) })); };
(async () => {
  put('2031-01-10', []);
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const open = async () => { const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); p.on('pageerror', e => errs.push(String(e)));
    await p.addInitScript(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.welcome', 'done'); });
    await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }); await sleep(2500); return p; };
  const see = p => p.evaluate(() => { const x = document.querySelector('#ypo'), d = YG.state.data, k = Object.keys(localStorage).filter(k => /^yagobi\.tfpost\./.test(k))[0], st = k && JSON.parse(localStorage.getItem(k));
    return { gd: d.gameDate, view: YG.state.view, open: x ? x.querySelector('.ypo-title').innerText.replace(/\s+/g, ' ') : '', cards: x ? x.querySelectorAll('.ypo-t').length || 1 : 0, wait: YG.pmWaiting && YG.pmWaiting(), settle: YG.pmSettleWaiting && YG.pmSettleWaiting(), big: st && st.big && st.big.length || 0, list: st && st.list.map(y => y.n + ' ' + y.day) }; });
  const shut = p => p.evaluate(() => { const x = document.querySelector('#ypo [data-ypo="close"], #ypo [data-ypoclose]'); if (x) x.click(); const y = document.querySelector('#ypo'); if (y) y.remove(); });
  const settle = (p, on) => p.evaluate(on => { YG.shop.__x.ensure(); const s = YG.shop.__x.shop(), d = YG.state.data; s.last = on ? { id: d.gameDate + '|' + d.club + '|첼시', at: Date.now(), opp: '첼시', club: d.club, sc: '1-0', res: 'w', base: 1, rb: 0, gk: 0, e0: 0, extra: 0 } : null; }, on);
  const step = async (p, ...a) => { put(...a); await sleep(4500); return see(p); };
  const M = [mv('Iago Machado', 1, '2031-01-11'), mv('Lapo Nava', 2, '2031-01-13')];
  // window A: January, on 홈
  const winter = async () => { const p = await open(); let s;
    await step(p, '2031-01-10', [mv('Prime', 9, '2030-12-30')]);   // the first read of a career marks what is there
    s = await step(p, '2031-01-11', M.slice(0, 1)); ok(/1월 11일 확정/.test(s.open), '1. opens on the day', s); await shut(p);
    await settle(p, true);
    s = await step(p, '2031-01-13', M); ok(s.open && !s.settle, '2. opens on the day right after a settled match too', s); await shut(p);
    s = await step(p, '2031-01-16', M.concat(mv('Late Read', 3, '2031-01-14'), mv('Same Day', 6, '2031-01-16'))); ok(/새로 확정된 이적/.test(s.open) && /1월 14일 ~ 1월 16일 확정/.test(s.open), '3. two days late: its own dates, not 오늘', s); await shut(p);
    // held shut (here: another pop-up on screen) from January to 29 March
    await p.evaluate(() => { const x = document.createElement('div'); x.className = 'celebrate'; x.id = 'hold'; x.style.display = 'none'; document.body.appendChild(x); });
    const five = M.concat(mv('Late Read', 3, '2031-01-14'), mv('A One', 4, '2031-01-20'), mv('B Two', 5, '2031-01-20'));
    s = await step(p, '2031-01-20', five); ok(!s.open && s.big === 2, '4. waits behind another pop-up', s);
    put('2031-03-29', five); await sleep(3000); await settle(p, false); await p.evaluate(() => document.getElementById('hold').remove()); s = await step(p, '2031-03-30', five);
    ok(!s.open, '5. January moves do not open in March', s); };
  // window B: summer with the season turning
  const summer = async () => { const p = await open(); let s; const L = d => mv('Nic Light', 7, d, { loan: true });
    await step(p, '2031-01-10', [], [mv('Prime', 9, '2030-12-30')]);
    s = await step(p, '2031-01-20', [], [L('2031-01-20')]); ok(s.open, '6. winter loan opens', s); await shut(p);
    s = await step(p, '2031-06-23', [mv('Early Bird', 10, '2031-06-23')], []); ok(s.open, '7. June signing opens', s); await shut(p); await settle(p, true);
    s = await step(p, '2031-06-24', [mv('Early Bird', 10, '2031-06-23'), mv('Turn Day', 11, '2031-06-24')], [], { season: '2031/32' }); ok(s.open && s.cards === 1, '8. signing on the day the season turns opens, the old one does not repeat', s); await shut(p);
    s = await step(p, '2031-07-10', [mv('Turn Day', 11, '2031-06-24')], [L('2031-07-10')], { season: '2031/32' }); ok(s.open, '9. the same man on loan again in summer opens', s); await shut(p);
    const many = [1, 2, 3, 4, 5].map(i => mv('Sum Mer' + i, 20 + i, '2031-08-31'));
    s = await step(p, '2031-08-31', many, [], { season: '2031/32' }); ok(/오늘 확정된 이적 5건/.test(s.open), '10. five on deadline day in one window', s); if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT }); };
  if (process.argv[4] === 'summer') await summer(); else await winter();
  console.log(errs.length ? 'errors ' + errs.slice(0, 3).join(' / ') : 'no page errors');
  console.log((bad ? 'FAILED ' : 'PASS ') + 'tfpost ' + (n - bad) + '/' + n); await b.close(); srv.kill(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
