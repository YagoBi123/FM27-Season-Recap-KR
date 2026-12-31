// dqbd-v1 (jacob 12-12 "Abc조합 잘해서 넣어바 다", C 오늘의 후원 판): 오늘 후원 합계 · 1위 in the fixed slot, 단골 badge,
// 골 공약 gauge (fans join, paid at once on his goal, 응원가 when full, unpaid on a miss), result card 후원왕. usage: node dqbd_test.js <live dir> [port] [shot file]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27475), SHOT = process.argv[4] || '', RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'dqbd-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 4, start: 1, date: '2027-10-20' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  const bye = c => { try { srv.kill(); } catch (e) { } process.exit(c); };
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { window.__dqPgFast = 1; try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.fcdonlook', 'row'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); } catch (e) { } });
  await p.goto('http://127.0.0.1:' + PORT + '/');
  await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }).catch(() => { });
  await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); });
  await p.waitForSelector('.card.fc[data-fc]', { timeout: 30000 }).catch(() => { });
  await p.waitForFunction(() => YG.mods.fanchat._debug() && YG.mods.fanchat._debug().roster.length > 5, null, { timeout: 20000 }).catch(() => { });
  await p.evaluate(() => { const t = document.querySelector('.card.fc [data-fctab="chat"]'); if (t) t.click(); });
  await sleep(2500);
  // two gifts: the second fan already gave 4 times this career → 단골 5회
  const nk = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), r = C.roster.filter(w => !w.staff && w.per === 'jjin'); C.dqAt = 0; C.dqN = 0;
    const now = Date.now(); C.q.push({ at: now, don: 3000, who: r[0], tpl: '전반 버티자', x: {}, dsit: 'kick' }, { at: now + 700, don: 10000, who: r[1], tpl: 'Swan 득점왕 가자', x: {}, dsit: 'goal', pre: 4 }); C.q.sort((a, b) => a.at - b.at);
    window.__dqFan = r[1].nick; return [r[0].nick, r[1].nick]; });
  await p.evaluate(() => { const C = YG.mods.fanchat._debug(); /* the fan club record lives in FC (not exported): mark via the next gift's own counter */ });
  await sleep(2600);
  const s1 = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), bd = document.querySelector('.card.fc .fc-pxpin .dqbd'), L = C.dons.filter(x => x.q); return { bd: bd ? bd.textContent : '', n: L.length, sum: C.dqSum }; });
  ok('C1', /🪙 오늘 후원 [\d,]+코인 · [2-9]건/.test(s1.bd) && /1위 /.test(s1.bd), '위 칸 오늘 후원 합계: ' + s1.bd + ' (합 ' + s1.sum + ')');
  // 단골: give the same fan 4 more → the 5th line carries the badge
  await p.evaluate(nk => { const C = YG.mods.fanchat._debug(), w = C.roster.filter(x => x.nick === nk[0])[0], now = Date.now(); for (let i = 0; i < 4; i++) C.q.push({ at: now + i * 300, don: 2000, who: w, tpl: '또 왔어요 ' + i, x: {}, ev: 1, dsit: 'ev' }); C.q.sort((a, b) => a.at - b.at); }, nk);
  await sleep(2500);
  const s2 = await p.evaluate(() => { const rg = [].map.call(document.querySelectorAll('.card.fc .fc-rows .fc-m.dq .dq-rg'), e => e.textContent); return rg; });
  ok('C2', s2.length >= 1 && /단골 \d+회/.test(s2[0]), '단골 배지: ' + JSON.stringify(s2));
  // 골 공약 opens → fans join → gauge in the slot
  const op = await p.evaluate(nk => { const C = YG.mods.fanchat._debug(), w = C.roster.filter(x => x.nick === nk[1])[0]; window.__dqPgFast = 1; const r = YG.mods.fanchat._dqPg(w, 'Swan') || !!(C.dqPg && !C.dqPg.done); window.__pgP = C.dqPg && C.dqPg.p; return { r: r, adds: (C.dqPg && C.dqPg.plan) || 0 }; }, nk);
  await sleep(2200);
  const s3 = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), g = document.querySelector('.card.fc .fc-pxpin .dqpg'); return { g: g ? g.textContent : '', G: C.dqPg && { f: C.dqPg.fans.length, s: C.dqPg.sum, goal: C.dqPg.goal } }; });
  ok('C3', op.r && s3.G && s3.G.f >= 1 + Math.min(1, op.adds) && /🎯 \S+ 골 공약/.test(s3.g) && /🪙 [\d,]+ \/ [\d,]+ · \d명/.test(s3.g), '골 공약 게이지: ' + s3.g + ' ' + JSON.stringify(s3.G) + ' (합류 예정 ' + op.adds + ')');
  if (SHOT) { const el = await p.$('.card.fc[data-fc]'); if (el) await el.screenshot({ path: SHOT }); }
  // his goal → everyone pays at once (one line), BJ + chant, total grows
  const before = await p.evaluate(() => YG.mods.fanchat._debug().dqSum);
  await p.evaluate(() => { const C = YG.mods.fanchat._debug(); C.dqPg.sum = Math.max(C.dqPg.sum, C.dqPg.goal); YG.mods.fanchat._dqPg(null, null, 1); });
  // The chant and the BJ arrive through a separate queue. Synchronise
  // with that queue while the live gauge is still on screen (20 s).
  await p.waitForFunction(()=>{
    const L=YG.mods.fanchat._debug().msgs;
    return L.some(m=>m.sys==='dqpgw')&&
      L.some(m=>/⚽ (\S+)! \1! \1!/.test(m.html))&&
      L.some(m=>m.who?.staff==='bj'&&/공약/.test(m.html));
  },null,{timeout:12000}).catch(()=>{});
  const s4 = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), g = document.querySelector('.card.fc .fc-pxpin .dqpg'); return { line: C.msgs.filter(m => m.sys === 'dqpgw').map(m => m.html.replace(/<[^>]*>/g, '')), g: g ? g.className + ' ' + g.textContent : '', sum: C.dqSum, ch: C.msgs.filter(m => /⚽ (\S+)! \1! \1!/.test(m.html)).length, bj: C.msgs.filter(m => m.staff || (m.who && m.who.staff === 'bj')).some(m => /공약/.test(m.html)), dons: C.dons.filter(x => x.pg).length }; });
  ok('C4', s4.line.length === 1 && /공약 달성 · \S+ 골! 팬 \d+명이 🪙 [\d,]+ 쐈어요/.test(s4.line[0]) && s4.sum > before && /hit/.test(s4.g) && s4.ch === 1 && s4.bj && s4.dons >= 1, '골 → 한 줄로 다 같이 쏨 + BJ + 응원가: ' + s4.line[0] + ' | 합 ' + before + '→' + s4.sum + ' | ' + s4.g);
  // a second pledge the same match is refused (one gauge per match); the result card names the top fan
  const again = await p.evaluate(nk => { const C = YG.mods.fanchat._debug(), w = C.roster.filter(x => x.nick === nk[0])[0]; return YG.mods.fanchat._dqPg(w, 'Cook'); }, nk);
  ok('C5', again === false, '한 경기 공약 게이지는 한 번');
  // Fable r2 D2: once half the pay is shown, a big gift has no number, no block, plain BJ thanks · D1: after settlement the same
  const cap = await p.evaluate(async () => { const C = YG.mods.fanchat._debug(), r = C.roster.filter(w => !w.staff && w.per === 'jjin'); const T = C.econ.T * 1.35 * 0.5; const s0 = C.dqSum; C.dqSum = Math.round(T / 1000) * 1000 + 5000; C.dqAt = 0; C.dqBig = 0; C.dqN = 0; const n0 = C.msgs.length;
    C.q.push({ at: Date.now(), don: 3000000, who: r[2] || r[0], tpl: '상한 확인 큰 후원', x: {}, dsit: 'goal' }); C.q.sort((a, b) => a.at - b.at); await new Promise(r => setTimeout(r, 2600));
    const L = C.msgs.slice(n0), g = L.filter(m => m.dq)[0], bj = L.filter(m => m.who && m.who.staff === 'bj').map(m => m.html); const out = { am: g && g.am, blk: !!(g && g.blk), dq: g && g.dq, sum: C.dqSum - (Math.round(T / 1000) * 1000 + 5000), bj: bj, one: Math.round(T / 3 / 1000) * 1000 }; C.dqSum = s0 + 0; return out; });
  ok('C7', cap.dq && !cap.am && !cap.blk && cap.sum === 0 && !cap.bj.some(h => /🪙 0|🪙 1\b/.test(h)), '상한 넘으면 숫자·블록 없음, BJ 평범한 감사 ' + JSON.stringify(cap));
  const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', date: '2027-10-20' }, o)));
  ctl({ bump: 1 }); await sleep(6000); ctl({ bump: 2, res: [2, 1] }); await sleep(9000);
  let mc = ''; for (let k = 0; k < 8 && !/후원왕/.test(mc); k++) { mc = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), day = String(C.id || '').split('|')[0]; return (YG.fcCoinLine ? YG.fcCoinLine({ date: day }) : '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }); if (!/후원왕/.test(mc)) await sleep(3000); }
  ok('C6', /후원 \d+번 · 🪙 [\d,]+ 👑 후원왕 \S+ 🎯 공약 달성/.test(mc), '결과 창 한 줄: ' + mc);
  ok('Z', !errs.length, 'JS 에러 ' + errs.length + (errs.length ? ': ' + errs.slice(0, 2).join(' / ') : ''));
  await b.close(); console.log((pass === n ? '✅' : '❌') + ' dqbd ' + pass + '/' + n); bye(pass === n ? 0 : 1);
})();
