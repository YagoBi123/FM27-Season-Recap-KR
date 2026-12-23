// don-tick-v1 (jacob 12-19 '후원·구독 알림이 채팅을 끊는 느낌', A 위쪽 후원 띠): gifts and subs go to a chip strip above the chat, never into the list.
// usage: node don_tick_test.js <live dir> [port] [shot file]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27481), SHOT = process.argv[4] || '', RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'dtk-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 4, start: 1, date: '2027-10-20' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  const bye = c => { try { srv.kill(); } catch (e) { } process.exit(c); };
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); } catch (e) { } });
  await p.goto('http://127.0.0.1:' + PORT + '/');
  await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }).catch(() => { });
  await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); });
  await p.waitForSelector('.card.fc[data-fc]', { timeout: 30000 }).catch(() => { });
  // The first worker beat sets syncAt for a 1200ms handoff. It becomes zero
  // only when pump has acquired the room and finished processing that handoff.
  // Wait for the real queue to drain before inserting our fixture. Don't discard
  // messages, bypass emit(), or extend T1's 1600ms observation window.
  await p.waitForFunction(() => {
    const c = YG.mods.fanchat._debug(), now = Date.now();
    return c && c.syncAt === 0 && c.roster.some(w => !w.staff && w.per === 'jjin') &&
      !c.q.some(j => j.at <= now) && !(c.prev?.bf?.hot && c.prev.bf.nextFan > now);
  }, null, {timeout:15000}).catch(() => console.log('kick-off queue still busy after 15s'));
  const rows0 = await p.evaluate(() => YG.mods.fanchat._debug().msgs.filter(m => m.dq || m.sub || m.sys === 'dqrel').length);
  await p.evaluate(() => { const C = YG.mods.fanchat._debug(); C.dqAt = 0; const r = C.roster.filter(w => !w.staff && w.per === 'jjin'); const now = Date.now();
    window.__dqHold = setInterval(() => { C.q = C.q.filter(x => !(x.don || x.subMsg) || x.tst || x.chain); }, 100);
    C.q.push({ at: now, don: 3000000, who: r[0], tpl: '10경기 무패 이대로 간다', x: {}, dsit: 'kick', tst: 1 }); C.q.sort((a, b) => a.at - b.at); });
  await sleep(1600);
  const s1 = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), card = document.querySelector('.card.fc[data-fc]');
    return { chips: card.querySelectorAll('.fc-tick .fc-tks > *').length, big: !!card.querySelector('.fc-tick .big'), open: (card.querySelector('.fc-tkdetail') || {}).textContent || '',
      sum: (card.querySelector('.fc-tksum') || {}).textContent || '', rows: C.msgs.filter(m => m.dq || m.sub || m.sys === 'dqrel').length, dqb: card.querySelectorAll('.fc-rows .fc-m.dqb,.fc-rows .fc-m.dq').length,
      pin: !!card.querySelector('.dqread,.dqbd,.ovf-capln'), sumV: C.dqSum }; });
  ok('T1', s1.chips >= 1 && s1.big && /10경기 무패/.test(s1.open) && s1.dqb === 0, '큰 후원 = 띠 칩(.big) + 6초 펼침, 목록 줄 0: ' + JSON.stringify(s1));
  ok('T2', !s1.pin && (!s1.sumV || /오늘 🪙/.test(s1.sum)), '비서 고정·오늘 합계 줄 없음, 합계는 띠 끝: "' + s1.sum + '"');
  await p.evaluate(() => { const C = YG.mods.fanchat._debug(), r = C.roster.filter(w => !w.staff && w.per === 'jjin'), now = Date.now();
    [1, 2, 3].forEach((k, i) => C.q.push({ at: now + 300 + i * 900, don: 3000, who: r[k] || r[1], tpl: '나도 보탭니다', x: {}, chain: 1, tst: 1 }));
    C.q.push({ at: now + 3500, who: r[4] || r[1], subMsg: 1, x: {}, tst: 1 }); C.q.sort((a, b) => a.at - b.at); });
  await sleep(5500);
  const s2 = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), card = document.querySelector('.card.fc[data-fc]'), rows = C.msgs.filter(m => m.dq || m.sub || m.sys === 'dqrel').length;
    const bj = C.msgs.filter(m => m.who && m.who.staff === 'bj').map(m => String(m.html)); return { chips: card.querySelectorAll('.fc-tick .fc-tks > *').length, subChip: /첫 구독|구독/.test((card.querySelector('.fc-tick') || {}).textContent || ''), rows: rows, bjNum: bj.filter(h => /🪙/.test(h)).length, tick: C.tick.length }; });
  ok('T3', s2.chips >= 5 && s2.subChip && s2.rows === rows0 && !await p.locator('.card.fc[data-fc] .ovf-capln').count(), '따라 쏘기 3 + 구독 = 칩만 늘고 목록 줄 그대로: ' + JSON.stringify(s2) + ' (처음 ' + rows0 + ')');
  ok('T4', s2.bjNum === 0, 'BJ 감사에 🪙 숫자 없음');
  // expiry: push every chip's end into the past → strip goes away on next refresh
  const old = await p.evaluate(() => { const C = YG.mods.fanchat._debug(); C.tick.forEach(x => x.until = Date.now() + 300); C.tkNext = Date.now() + 300; return C.tick.map(x => x.id); });
  await sleep(200); await p.evaluate(() => { const C = YG.mods.fanchat._debug(); C.tkNext = Date.now() - 1; });
  await p.evaluate(() => { const C = YG.mods.fanchat._debug(), r = C.roster.filter(w => !w.staff); C.q.push({ at: Date.now(), who: r[0], tpl: 'ㅋㅋ', x: {} }); });
  await sleep(2500);
  const s3 = await p.evaluate(old => { const C = YG.mods.fanchat._debug(); return { left: C.tick.filter(x => old.indexOf(x.id) >= 0).length, t: C.tick.length, el: document.querySelectorAll('.card.fc .fc-tick').length }; }, old);
  ok('T5', s3.left === 0 && (s3.t > 0 || s3.el === 0), '수명 끝나면 칩·띠 사라짐 ' + JSON.stringify(s3));
  if (SHOT) { const el = await p.$('.card.fc[data-fc]'); if (el) await el.screenshot({ path: SHOT }); }
  await p.evaluate(() => clearInterval(window.__dqHold));
  ok('Z', !errs.length, 'JS 에러 ' + errs.length + (errs.length ? ': ' + errs.slice(0, 2).join(' / ') : ''));
  await b.close(); console.log((pass === n ? '✅' : '❌') + ' don-tick ' + pass + '/' + n); bye(pass === n ? 0 : 1);
})();
