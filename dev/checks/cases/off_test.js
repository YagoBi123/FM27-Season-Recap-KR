// off-v1 (jacob 12-11 "끌수있게하까"): ⚙ 설정 › 후원 · 승부 예측·프로토 off. Turning 예측 off gives back an open bet and an open 프로토 slip in full,
// hides the 🎯 boxes; 후원 off = a big gift is a plain line (no gold line/block). usage: node off_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27541), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'off-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
// 'others' uses table rows 0,1,2,6,9,11 after excluding our club.
const table12=require('./r2_mock.cjs').fixture().table;
while(table12.filter(x=>!x.mine).length<12){
  const pos=table12.length+1;
  table12.push({...table12[table12.length-1],team:'가상 구단 '+pos,pos,points:0,mine:false,logo:99000+pos});
}
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 2.0, start: 1, date: '2027-10-20', others: 1, patch: {table:table12} }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = []; const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); } catch (e) { } });
  await p.goto('http://127.0.0.1:' + PORT + '/'); await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }).catch(() => { });
  await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); }); await p.waitForSelector('.card.fc[data-fc]', { timeout: 30000 }).catch(() => { });
  await p.evaluate(() => YG.shop.__x.ensure()); await p.evaluate(() => { const t = document.querySelector('.card.fc [data-fctab="don"]'); if (t) t.click(); }); await sleep(800);
  const clk = async sel => { await p.evaluate(s => { const x = document.querySelector('.card.fc ' + s); if (x) x.click(); }, sel); await sleep(250); };
  const w0 = await p.evaluate(() => YG.shop.wallet());
  await clk('[data-fcpred="w"]'); const chip = await p.evaluate(() => { const c = document.querySelectorAll('.card.fc .fc-pred .fp-a')[1]; return c ? c.getAttribute('data-fcamt') : null; }); await clk('.fc-pred .fp-a[data-fcamt="' + chip + '"]'); await clk('.fc-pred .fp-go');
  const keys = await p.evaluate(() => [].map.call(document.querySelectorAll('.card.fc .fpt-fx:has([data-fctp])'), r => r.querySelector('[data-fctp]').getAttribute('data-fctp').split('#')[0]));
  for (const k of keys.slice(0, 2)) await clk('[data-fctp="' + k + '#0"]'); await clk('[data-fcta="10000"]'); await clk('[data-fctgo]');
  const on = await p.evaluate(() => { const s = YG.shop.__x.shop(); return { w: YG.shop.wallet(), bet: s.bet && s.bet.amt, tt: s.toto && s.toto.amt }; });
  ok('O0', on.bet > 0 && on.tt === 10000 && on.w < w0, '켜져 있을 때 예측 + 프로토 걸기 · 지갑 ' + w0 + ' → ' + on.w + ' ' + JSON.stringify(on));
  await p.evaluate(() => { const g = document.querySelector('.card.fc [data-fcgear]'); if (g) g.click(); }); await sleep(500);
  await p.evaluate(() => { const x = document.querySelector('[data-fcset="pred"][data-fcval="false"]'); if (x) x.click(); }); await sleep(800);
  await p.evaluate(() => { const g = document.querySelector('.card.fc [data-fcgear]'); if (g) g.click(); const t = document.querySelector('.card.fc [data-fctab="don"]'); if (t) t.click(); }); await sleep(600);
  const off = await p.evaluate(() => { const s = YG.shop.__x.shop(), C = YG.mods.fanchat._debug(); return { w: YG.shop.wallet(), bet: !!s.bet, tt: s.toto && s.toto.res, opts: !!document.querySelector('.card.fc .fp-opts'), box: !!document.querySelector('.card.fc .fpt-box'), lg: !!document.querySelector('.card.fc .fpl-box'), msg: (document.querySelector('.card.fc .fc-pred.off') || {}).textContent || '', sys: C.msgs.filter(m => m.sys).map(m => String(m.html).replace(/<[^>]*>/g, '')).filter(t => /껐어요/.test(t)) }; });
  ok('O1', off.w === w0 && !off.bet && off.tt === 'x', '끄면 건 코인 전부 돌려받음 · 지갑 ' + on.w + ' → ' + off.w + ' (처음 ' + w0 + ') ' + JSON.stringify({ bet: off.bet, tt: off.tt }));
  ok('O2', !off.opts && !off.box && !off.lg && /꺼져/.test(off.msg) && off.sys.length === 1, '예측 탭: 예측·프로토·리그 숨김, 안내 한 줄 "' + off.msg + '" · 채팅 ' + JSON.stringify(off.sys));
  await p.evaluate(() => { const g = document.querySelector('.card.fc [data-fcgear]'); if (g) g.click(); }); await sleep(400);
  await p.evaluate(() => { const x = document.querySelector('[data-fcset="don"][data-fcval="false"]'); if (x) x.click(); }); await sleep(400);
  await p.evaluate(() => { const C = YG.mods.fanchat._debug(), last = C.msgs.slice(-4).map(m => m.who).concat(C.q.map(x => x.who)), r = C.roster.filter(w => !w.staff && w.per === 'jjin' && last.indexOf(w) < 0 && !(w.busy > Date.now() - 25000) && String(w.nick).length <= 9);   /* not someone about to talk (emit drops the same nick within 3 lines) · a long nick makes the line too long for one row */ window.__o3 = { w: r[0], n0: C.msgs.length, dq0: C.dqN || 0 }; C.q.push({ at: Date.now(), don: 200000, who: r[0], tpl: '후원 꺼짐 확인 줄', x: {}, dsit: 'idle' }); C.q.sort((a, b) => a.at - b.at); }); await sleep(3000);
  const dn = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), O = window.__o3, L = C.msgs.slice(Math.max(0, O.n0 - (C.msgs.length >= 120 ? 30 : 0))).filter(x => x.who === O.w);   /* typed()/redo may reword the line (spaces dropped, a fresh pool line); what matters: the fan talks, no gold line, no count */ return { n: L.length ? 1 : 0, dq: L.some(x => x.dq || x.blk) || (C.dqN || 0) !== O.dq0, dqN: C.dqN || 0 }; });
  ok('O3', dn.n === 1 && !dn.dq, '후원 끄면 큰 후원도 평범한 채팅 한 줄 ' + JSON.stringify(dn));
  ok('Z', !errs.length, 'JS 에러 ' + errs.length + (errs.length ? ': ' + errs.slice(0, 2).join(' / ') : ''));
  await b.close(); srv.kill(); console.log((pass === n ? '✅' : '❌') + ' off ' + pass + '/' + n); process.exit(pass === n ? 0 : 1);
})();
