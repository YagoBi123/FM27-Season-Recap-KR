// fcp-v1 (6.0.9 · jacob 12-11 card "①②③ + ④"): mod-fcplus.js — YagoBet 반응 · 누르는 투표 · 다른 경기 속보 · 응원가 떼창.
// A whole mock match (2-1) in the 매치센터 채팅 tab + the overlay window. usage: node fcp_test.js <live dir> [port] [shot dir]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27463), SHOT = process.argv[4] || '', RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'fcp-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
const U = 'http://127.0.0.1:' + PORT;
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 0.6, start: 1, date: '2027-10-20', others: 1 }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); if (!localStorage.getItem('yagobi.overlay')) localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true })); } catch (e) { } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.goto(U + '/');
  await p.waitForFunction(() => window.YG && YG.state && YG.state.data, null, { timeout: 60000 }).catch(() => { });
  await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); });
  await p.waitForSelector('.card.fc[data-fc]', { timeout: 30000 }).catch(() => { });
  await p.waitForFunction(() => window.YG && YG.fcPlus && YG.fcBet, null, { timeout: 25000 }).catch(() => { });
  const L0 = await p.evaluate(() => ({ plus: !!YG.fcPlus, bet: typeof YG.fcBet, ov: [...document.scripts].some(s => /mod-fcplus/.test(s.src)) }));
  ok('L1', L0.plus && L0.bet === 'function' && L0.ov, '경기가 열리면 mod-fcplus.js를 그때 불러요 (YG.fcBet 준비) ' + JSON.stringify(L0));
  const A = () => p.evaluate(() => !!YG.fcPlus.A);
  ok('L2', await A(), '채팅 방이 모듈과 연결됨');
  // ① YagoBet
  await p.evaluate(() => { YG.fcBet('upset', { home: 'Burnley', away: 'Bolton', hs: 0, as: 2, min: 61, legNo: 2 }); YG.fcBet('cashout', { odds: 2.4, coins: 96 }); YG.fcBet('hit', { legs: 3, odds: 5.4, coins: 270, picks: ['Bradford 승', 'Hull 무', 'Ipswich 승'] }); });
  await sleep(6500);
  const B = await p.evaluate(() => { const q = s => [...document.querySelectorAll('.card.fc .fc-rows ' + s)].map(x => x.textContent.trim()); const C = YG.mods.fanchat._debug(); return { warn: q('.pxc-warn'), cash: q('.pxc-cash'), hit: q('.pxc-hit'), fans: C.msgs.filter(m => m.who && /배당|슬립|이변|정산|레시피|촉|점쟁이|맞혔|인증|선택|챙길|수익|국룰|욕심|쫄보|운전|끝까지 가|남는 게|부럽|존경|실화|끼워|보는 눈|운 다/.test(m.html)).length, pop: document.querySelectorAll('.fc-al').length }; });
  ok('B1', B.warn.length === 1 && /이변 경보 · Burnley 0-2 Bolton \(61'\) · 내 YagoBet 2번째 경기/.test(B.warn[0]), '이변 경보 줄 ' + JSON.stringify(B.warn));
  ok('B2', B.cash.length === 1 && /조기 정산 · ×2\.4에서 멈췄어요 \(\+96 Y\)/.test(B.cash[0]), '조기 정산 줄 ' + JSON.stringify(B.cash));
  ok('B3', B.hit.length === 1 && /3경기 다 맞힘 ×5\.4 · \+270 Y/.test(B.hit[0]) && /Hull 무/.test(B.hit[0]), '적중 인증 블록 ' + JSON.stringify(B.hit));
  ok('B4', B.fans >= 3 && !B.pop, '팬들이 답해요 (' + B.fans + '줄) · 팝업 0');
  // ③ 다른 경기 속보 (a goal in another game)
  const O = await p.evaluate(() => { const F = YG.fcPlus, d = YG.state.data, m = d.liveMatch.match, mh = m.mineHome != null ? !!m.mineHome : m.home === d.club, sn = F.A.C().snap;
    F.run('os', F.A, { home: 'Hull', away: 'Leicester', h: 1, a: 1, time: '78:12', d, m, mh, us: sn.us, ts: sn.ts }); return 1; });
  await sleep(1500);
  const O1 = await p.evaluate(() => [...document.querySelectorAll('.card.fc .fc-rows .pxc-news')].map(x => x.textContent.trim()).filter(t => /다른 경기/.test(t)));
  ok('O1', O1.length === 1 && /⚡ 다른 경기 · Hull 1-1 Leicester \(78'\)/.test(O1[0]), '다른 경기 속보 줄 (리그면 이대로 순위까지) ' + JSON.stringify(O1));
  // ④ 응원가: one row, × N counts up
  await p.evaluate(() => { const F = YG.fcPlus, C = F.A.C(); C.pxd = C.pxd || {}; C.pxd.chM = -99; C.pxd.ch = 0; F._chant(F.A, Object.assign({}, C.snap, { min: 30 }), 'ch', { cs: F.A.cs() }); });
  await sleep(1400); const c1 = await p.evaluate(() => { const r = [...document.querySelectorAll('.card.fc .fc-rows .pxc-ch')].pop(); return r ? r.textContent.trim() : ''; });
  await sleep(6000); const c2 = await p.evaluate(() => { const r = [...document.querySelectorAll('.card.fc .fc-rows .pxc-ch')].pop(); return r ? r.textContent.trim() : ''; });
  const nOf = t => +((t.match(/×\s*([\d,]+)/) || [0, '0'])[1].replace(/,/g, ''));
  ok('C1', c1 && /^♪ /.test(c1) && nOf(c2) > nOf(c1) && nOf(c2) >= 12, '응원가 한 줄 · 참여 수가 올라가요 ' + JSON.stringify([c1, c2]));
  const cRows = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), last = C.msgs.filter(m => m.px && m.px.c === 'ch').pop(); return C.msgs.filter(m => m.who && last && m.html.indexOf(last.px.tx) >= 0).length; });
  ok('C2', cRows === 0, '같은 응원가 말을 여러 줄로 도배하지 않아요');
  // 🛍 코인샵 '🎵 응원가 한 곡' (YG.fcUse('chant'))
  const own = await p.evaluate(() => { const F = YG.fcPlus, C = F.A.C(); let used = 0; YG.fcUse = k => k === 'chant' && !used++ ? true : false; C.pxd.mine = 0; C.pxd.chM = -99; C.pxd.ch = 0; F._chant(F.A, Object.assign({}, C.snap, { min: 40 }), 'ch', { cs: F.A.cs() }); delete YG.fcUse; return used; });
  await sleep(1200); const ownRow = await p.evaluate(() => { const r = [...document.querySelectorAll('.card.fc .fc-rows .pxc-ch.pxmine')].pop(); return r ? r.textContent.trim() : ''; });
  ok('C3', own === 1 && /우리 응원가/.test(ownRow), '코인샵 응원가를 샀으면 그 경기 첫 응원가가 "🎵 우리 응원가" ' + JSON.stringify(ownRow));
  // ② 투표: the half-time poll is a box with buttons (wait for FM's half time)
  // (the mock has no FM half-time pause, so the room's half-time call is made here as FM's 'ht' would)
  await p.evaluate(() => { const F = YG.fcPlus, C = F.A.C(); F.run('poll', F.A, Object.assign({}, C.snap, { min: 45 })); });
  await p.waitForFunction(() => document.querySelector('.card.fc .fc-rows .pxc-poll button.pxo'), null, { timeout: 20000 }).catch(() => { });
  const v0 = await p.evaluate(() => { const r = [...document.querySelectorAll('.card.fc .fc-rows .pxc-poll')].pop(); return r ? { q: r.querySelector('.pxq').textContent, n: r.querySelectorAll('button.pxo').length, f: r.querySelector('.pxf').textContent } : null; });
  ok('V1', v0 && v0.n >= 2 && /감독 투표/.test(v0.q) && /누르면 내 표도/.test(v0.f), '하프타임 투표 = 채팅 안 버튼 ' + JSON.stringify(v0));
  await p.evaluate(() => { const r = [...document.querySelectorAll('.card.fc .fc-rows .pxc-poll')].pop(); const bt = r && r.querySelectorAll('button.pxo')[0]; if (bt) bt.click(); });
  await sleep(2500);
  const v1 = await p.evaluate(() => { const r = [...document.querySelectorAll('.card.fc .fc-rows .pxc-poll')].pop(); const C = YG.mods.fanchat._debug(), m = C.msgs.filter(x => x.px && x.px.c === 'poll').pop(); return r ? { me: !!r.querySelector('.pxo.me'), mark: (r.querySelector('.pxo.me span') || {}).textContent || '', tot: m.px.v.reduce((a, b) => a + b, 0), meI: m.px.me, f: r.querySelector('.pxf').textContent } : null; });
  ok('V2', v1 && v1.me && /^✓ /.test(v1.mark) && v1.meI === 0 && v1.tot > 1 && /내 표 들어갔어요/.test(v1.f), '누르면 내 표 ✓ + 막대가 차요 ' + JSON.stringify(v1));
  if (SHOT) { const el = await p.$('.card.fc'); if (el) await el.screenshot({ path: path.join(SHOT, 'fcp-panel-ht.png') }); }
  // the overlay window shows the same rows; the poll there has bars, no buttons
  const ov = await ctx.newPage(); ov.on('pageerror', e => errs.push('ov ' + String(e))); await ov.setViewportSize({ width: 520, height: 760 }); await ov.goto(U + '/?overlay=1');
  await ov.waitForFunction(() => document.querySelectorAll('#ovFan .fc-m.px').length >= 3, null, { timeout: 20000 }).catch(() => { });
  const OV = await ov.evaluate(() => ({ px: document.querySelectorAll('#ovFan .fc-m.px').length, poll: document.querySelectorAll('#ovFan .pxc-poll').length, btn: document.querySelectorAll('#ovFan .pxc-poll button').length, hint: /매치센터 채팅에서 누를 수/.test(((document.querySelector('#ovFan .pxc-poll .pxf') || {}).textContent) || ''), wrap: (() => { const r = document.querySelector('#ovFan .pxc-warn, #ovFan .pxc-news'); return r ? getComputedStyle(r).whiteSpace : ''; })() }));
  ok('W1', OV.px >= 3 && (OV.poll === 0 || (OV.btn === 0 && OV.hint)) && OV.wrap === 'normal', '게임 위 채팅에도 같은 줄 · 투표는 막대만 (누르기는 매치센터) ' + JSON.stringify(OV));
  if (SHOT) { await sleep(800); await ov.screenshot({ path: path.join(SHOT, 'fcp-overlay.png') }); }
  // result after the whistle
  await p.waitForFunction(() => { const C = YG.mods.fanchat._debug(); return C && C.over; }, null, { timeout: 90000 }).catch(() => { });
  await sleep(12000);
  const R = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), ps = C.msgs.filter(m => m.px && m.px.c === 'poll'); return { polls: ps.map(m => m.px.k + ':' + m.px.res), lines: [...document.querySelectorAll('.card.fc .fc-rows .pxc-news')].map(x => x.textContent.trim()).filter(t => /투표 결과/.test(t)) }; });
  ok('V3', R.polls.length >= 1 && R.polls.every(x => !/:null$/.test(x)) && R.lines.length >= 1 && /맞힌 사람 \d+%|아무도/.test(R.lines[0]), '경기 끝나면 투표 결과 한 줄 (맞힌 사람 %, 내 표) ' + JSON.stringify(R));
  if (SHOT) { const el = await p.$('.card.fc'); if (el) await el.screenshot({ path: path.join(SHOT, 'fcp-panel-ft.png') }); }
  // repeat bar (jacob: 10 matches, worst < 50%): the new lists over 10 matches, a typical match's draws
  const RP = await p.evaluate(() => { const F = YG.fcPlus, D = { upRe: 2, cashRe: 1, hitRe: 2, pvSay: 8, pvWin: 2, pvLose: 1, osUp: 1, osDn: 1, ch: 2, pl: 1, chase: 1, hold: 1, goal: 1 }, M = [];
    localStorage.removeItem('yagobi.fcplus.r'); for (let k = 0; k < 10; k++) { F._new('rep' + k); const o = []; Object.keys(D).forEach(key => { for (let i = 0; i < D[key]; i++) o.push(F.line(key, { w: 'A', l: 'B', o: 'X', n: 3, cs: 'C', p: 'P', g: 'G' })); }); M.push(o); }
    let worst = 0; for (let i = 1; i < M.length; i++) { const S = new Set(); M.slice(Math.max(0, i - 2), i).forEach(a => a.forEach(t => S.add(t))); worst = Math.max(worst, M[i].filter(t => S.has(t)).length / M[i].length); } return { worst: Math.round(worst * 100), per: M[0].length }; });
  ok('R1', RP.worst < 50, '새 줄끼리만 3경기 기준 겹침 최대 ' + RP.worst + '% (기준 < 50%) · 경기당 ' + RP.per + '줄 · 10경기 전체는 fv_test가 이 줄까지 넣고 봐요');
  ok('E1', !errs.length, '오류 없음 ' + JSON.stringify(errs.slice(0, 3)));
  console.log(pass + '/' + n); await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})();
