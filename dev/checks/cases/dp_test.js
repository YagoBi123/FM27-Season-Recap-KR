// dp-v1 (jacob 12-11 "B D E 넣고" + 후원 알림 ③): 🎯 승부 예측 (코인 → 시즌 항아리) · 🏆 예측 리그 · 후원 한 줄 + 팬 이벤트.
// A whole mock match (home goals 12' · 71', away 31' → 2-1) in the 매치센터 채팅 tab. usage: node dp_test.js <live dir> [port] [shot dir]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27455), SHOT = process.argv[4] || '', RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'dp-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
const SPEED = 0.6;
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: SPEED, start: 1, date: '2027-10-20' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.fcdonlook', 'row'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); localStorage.removeItem('yagobi.fcbig'); } catch (e) { } });
  await p.goto('http://127.0.0.1:' + PORT + '/');
  await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }).catch(() => { });
  await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); });
  await p.waitForSelector('.card.fc[data-fc]', { timeout: 30000 }).catch(() => { });
  const w0 = await p.evaluate(() => YG.shop.__x.ensure() && YG.shop.wallet());
  await p.waitForFunction(() => YG.mods.fanchat._debug() && YG.mods.fanchat._debug().roster.length > 5, null, { timeout: 20000 }).catch(() => { });
  // force a pledge on our first scorer (sq[9]) so the 12' goal answers it
  await p.evaluate(() => { const C = YG.mods.fanchat._debug(), d = YG.state.data, sq = d.squad || []; const nm = (sq[9] && sq[9].name) || ''; const last = nm.trim().split(/\s+/).pop(); const w = C.roster.filter(x => !x.staff && x.per === 'jjin')[2] || C.roster.filter(x => !x.staff)[3]; C.evd = C.evd || {}; C.evd.plg = { n: w.nick, p: last }; });
  await p.evaluate(() => { const t = document.querySelector('.card.fc [data-fctab="don"]'); if (t) t.click(); }); await sleep(600);
  const tab = await p.evaluate(() => { const t = document.querySelector('.card.fc [data-fctab="don"]'); return { lab: t ? t.textContent : '', pred: !!document.querySelector('.card.fc .fc-pred .fp-opts'), sc: !!document.querySelector('.card.fc .fp-sc'), chips: [].map.call(document.querySelectorAll('.card.fc .fp-a'), x => x.textContent) }; });
  ok('P0', /예측/.test(tab.lab) && tab.pred && tab.sc && tab.chips[0] === '안 걸기', '🎯 예측 탭 · 결과 3칸 + 스코어 + 금액(안 걸기 포함) ' + JSON.stringify(tab));
  // pick 승, score 2-0, a quarter of the cap, place
  const clk = async sel => { await p.evaluate(s => { const x = document.querySelector('.card.fc ' + s); if (x) x.click(); }, sel); await sleep(250); };
  await clk('[data-fcpred="w"]'); await clk('[data-fcsc="u+"]'); await clk('[data-fcsc="u+"]');
  const chip = await p.evaluate(() => { const c = document.querySelectorAll('.card.fc .fp-a')[1]; return c ? c.getAttribute('data-fcamt') : null; }); await clk('.fp-a[data-fcamt="' + chip + '"]');
  const goTxt = await p.evaluate(() => { const g = document.querySelector('.card.fc .fp-go'); return g ? g.textContent + (g.disabled ? ' [off]' : '') : ''; });
  await clk('.fp-go'); await sleep(400);
  const bet = await p.evaluate(() => { const s = YG.shop.__x.shop(); return { bet: s.bet, w: YG.shop.wallet(), my: (document.querySelector('.card.fc .fp-my') || {}).textContent || '' }; });
  ok('P1', bet.bet && bet.bet.pick === 'w' && bet.bet.sc && bet.bet.sc.join('-') === '2-0' && bet.bet.amt > 0 && bet.w < w0, '걸기: "' + goTxt + '" → ' + JSON.stringify(bet.bet) + ' · 지갑 ' + w0 + ' → ' + bet.w + ' · ' + bet.my.slice(0, 60));
  await p.evaluate(() => { const t = document.querySelector('.card.fc [data-fctab="chat"]'); if (t) t.click(); });
  // a big gift and a small one (D, ③) — the room under test
  await sleep(3000);
  const inj = await p.evaluate(() => { const C = YG.mods.fanchat._debug(); if (!C) return { none: 1 }; const r = C.roster.filter(w => !w.staff && w.per === 'jjin'); const now = Date.now();
    C.q.push({ at: now, don: 200000, who: r[0], tpl: '오늘 이기면 한 번 더 쏩니다', x: {}, dsit: 'kick' }); C.q.push({ at: now + 400, don: 1000, who: r[1] || r[0], tpl: '응원 화력 지원!', x: {}, dsit: 'goal' }); C.q.sort((a, b) => a.at - b.at); return { n: r.length, nick: r[0] && r[0].nick }; });
  await sleep(4000);
  const dq = await p.evaluate(() => { const C = YG.mods.fanchat._debug(); return { lines: C.msgs.filter(m => m.dq).map(m => m.dq + ':' + (m.who && m.who.nick)), big: C.msgs.filter(m => m.blk).map(m => m.blk), blk: document.querySelectorAll('.card.fc .fc-m.dqb').length, fb: localStorage.getItem('yagobi.fcbig'), pop: document.querySelectorAll('.fc-al.don, .fc-al').length, gold: document.querySelectorAll('.card.fc .fc-m.dq, .card.fc .fc-m.dqb').length, amt: [].some.call(document.querySelectorAll('.card.fc .fc-m.dq, .card.fc .fc-m.dqb'), e => /Y코인/.test(e.textContent)), num: (() => {
    const rows=[...document.querySelectorAll('.card.fc .fc-m.dq, .card.fc .fc-m.dqb')];
    return rows.length>=2 && rows.every(r=>{
      const big=r.classList.contains('dqb'), el=r.querySelector(big?'.fc-da':'.fc-dc');
      const unit=el&&/^([\d,]+)\s*Y$/.exec(el.textContent.trim());
      const tier=/\bdqr([1-5])\b/.exec(r.className);
      return unit&&tier&&C.msgs.some(m=>m.dq&&!!m.blk===big&&m.yt===+tier[1]&&Math.round(m.am/1000).toLocaleString('ko-KR')===unit[1]);
    });
  })() && C.msgs.filter(m => m.dq).every(m => m.am >= 1000 && m.yt >= 1), tier: [].map.call(document.querySelectorAll('.card.fc .fc-m.dq .fc-dc'), e => e.className.replace('fc-dc ', '') + ' ' + e.textContent), sum: C.dqSum, prom: C.evd && C.evd.prom }; });
  ok('D1', dq.lines.length >= 2 && dq.lines.some(x => x[0] === '3') && dq.gold >= 2 && !dq.pop && !dq.amt && dq.num, '후원 = 채팅 금색 줄 + Y 숫자·등급 색 (팝업 0) ' + JSON.stringify(dq.tier) + ' 합 ' + dq.sum + ' gold ' + dq.gold + ' pop ' + dq.pop);
  ok('D2', dq.big.length >= 1 && dq.big.length <= 2 && dq.blk >= 1 && !dq.fb, '큰 후원 → 채팅 속 금색 블록 ' + JSON.stringify(dq.big) + ' (화면 ' + dq.blk + '개, 상단 창 신호 없음)');
  ok('D3', dq.prom === inj.nick, '"이기면 한 번 더" 약속 기억: ' + dq.prom);
  const ev0 = await p.evaluate(() => ({ mod: !!YG.fcEvt, evd: JSON.stringify(YG.mods.fanchat._debug().evd || {}) }));
  ok('E1', ev0.mod, '팬 이벤트 모듈 경기 시작에 로드 ' + ev0.evd);
  // play to full time
  let maxDq = 0; for (let k = 0; k < 120; k++) { await sleep(3000); const c = await p.evaluate(() => { const C = YG.mods.fanchat._debug(); return { dq: C.msgs.filter(m => m.dq).length, over: !!C.over, st: !!C.settled }; }); maxDq = Math.max(maxDq, c.dq); if (c.over && c.st) break; }
  await sleep(25000);
  const fin = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), X = YG.shop.__x, s = X.shop(); const re = C.msgs.filter(m => m.re).map(m => (m.who && m.who.nick) + '↳' + m.re + ': ' + String(m.html).replace(/<[^>]*>/g, '')); const sysL = C.msgs.filter(m => m.sys).map(m => String(m.html).replace(/<[^>]*>/g, '')).filter(t => /예측|리그/.test(t));
    return { re: re, sys: sysL, evd: C.evd, bet: s.bet || null, log: (s.betLog || [])[0], pot: s.pot, w: YG.shop.wallet(), lg: YG.fcPredLeague && YG.fcPredLeague(), dq: C.msgs.filter(m => m.dq).length, al: document.querySelectorAll('.fc-al').length, settle: !!document.getElementById('ysk-settle') }; });
  ok('B1', !fin.bet && fin.log && fin.log.q && fin.log.res === 'w', '경기 끝: 예측 정산 ' + JSON.stringify(fin.log) + ' · 지갑 ' + bet.w + ' → ' + fin.w + ' · 항아리 ' + JSON.stringify(fin.pot));
  ok('B2', fin.sys.some(t => /예측 (적중|빗나감)/.test(t)) && !fin.al && !fin.settle, '정산은 채팅 한 줄만 (팝업·정산창 없음): ' + fin.sys.join(' / '));
  ok('L1', fin.lg && fin.lg.n === 1 && fin.lg.of >= 3 && fin.lg.g === 1, '🏆 예측 리그 1경기 기록 ' + JSON.stringify(fin.lg));
  ok('E2', fin.re.length >= 2,   /* pledge call + 약속 call are certain; the side-bet and troll lines are chance (6.0.8 flake: 3 lines in 1 of 3 runs) */ '팬끼리 받아치기 ' + fin.re.length + '줄: ' + fin.re.slice(0, 8).join(' | '));
  ok('E3', fin.evd && fin.evd.plg && fin.evd.plg.done, '골 공약 → 골 → 공약 이행 ' + JSON.stringify(fin.evd && fin.evd.plg));
  ok('D4', maxDq <= 7 + 4 + 2 && fin.dq <= 13, '후원 줄 수 한도 (경기 ' + fin.dq + '줄)');
  await p.evaluate(() => { const t = document.querySelector('.card.fc [data-fctab="don"]'); if (t) t.click(); }); await sleep(800);
  const tbl = await p.evaluate(() => ({ rows: document.querySelectorAll('.card.fc .fpl-tbl tr').length, me: !!document.querySelector('.card.fc .fpl-tbl tr.fpl-me'), list: !!document.querySelector('.card.fc .dq-list') }));
  ok('L2', tbl.rows >= 4 && tbl.me && tbl.list, '예측 탭: 리그 표 ' + tbl.rows + '줄 (내 줄 표시) + 오늘 후원 목록');
  if (SHOT) { const el = await p.$('.card.fc'); if (el) await el.screenshot({ path: path.join(SHOT, 'dp-pred-tab.png') }); }
  // mr-coin-v1: the result card gets one quiet coin line (후원 count · prediction · 🏺 jar), no pop-up
  const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', date: '2027-10-20' }, o)));
  ctl({ bump: 1 }); await sleep(6000); ctl({ bump: 2, res: [2, 1] }); await sleep(9000);   // FM ends the match: the result card comes
  let mc = null; for (let k = 0; k < 8 && !(mc && mc.dom); k++) { mc = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), day = String(C.id || '').split('|')[0], h = YG.fcCoinLine ? YG.fcCoinLine({ date: day }) : '', el = document.querySelector('.matchres .mr-coin'); return { h: h.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), dom: el ? el.textContent : '' }; }); if (!mc.dom) await sleep(3000); }
  ok('M1', mc && /후원 \d+번 · 🪙 \d/.test(mc.h) && /예측 적중|스코어 적중/.test(mc.h) && /🏺/.test(mc.h), '결과 카드 코인 한 줄: ' + (mc && mc.h) + (mc && mc.dom ? ' (카드에 표시됨)' : ' (카드 아직)'));
  if (SHOT) { const el = await p.$('.matchres .mrcard'); if (el) await el.screenshot({ path: path.join(SHOT, 'dp-result-card.png') }); }
  ok('Z', !errs.length, 'JS 에러 ' + errs.length + (errs.length ? ': ' + errs.slice(0, 2).join(' / ') : ''));
  await b.close(); srv.kill(); console.log((pass === n ? '✅' : '❌') + ' dp ' + pass + '/' + n); process.exit(pass === n ? 0 : 1);
})();
