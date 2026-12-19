// dqb2-v1 (jacob 12-12 "Abc조합 잘해서 넣어바 다", B 큰 후원 순간): a big gift shines once, the 따라 쏘기 after it is ONE growing line,
// the BJ thanks it with its number, 비서 reads it in the fixed slot (~12 s). usage: node dqb2_test.js <live dir> [port] [shot file]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27471), SHOT = process.argv[4] || '', RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'dqb2-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 4, start: 1, date: '2027-10-20' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  const bye = c => { try { srv.kill(); } catch (e) { } process.exit(c); };
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.fcdonlook', 'row'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); } catch (e) { } });
  await p.goto('http://127.0.0.1:' + PORT + '/');
  await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }).catch(() => { });
  await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); });
  await p.waitForSelector('.card.fc[data-fc]', { timeout: 30000 }).catch(() => { });
  await p.waitForFunction(() => YG.mods.fanchat._debug() && YG.mods.fanchat._debug().roster.length > 5, null, { timeout: 20000 }).catch(() => { });
  await p.evaluate(() => { const t = document.querySelector('.card.fc [data-fctab="chat"]'); if (t) t.click(); });
  await sleep(2500);
  const who = await p.evaluate(() => { const C = YG.mods.fanchat._debug(); C.dqAt = 0; const r = C.roster.filter(w => !w.staff && w.per === 'jjin'); const now = Date.now();
    C.q.push({ at: now, don: 3000000, who: r[0], tpl: '10경기 무패 이대로 간다', x: {}, dsit: 'kick' }); C.q.sort((a, b) => a.at - b.at); return r.map(w => w.nick).slice(0, 5); });
  await sleep(1400);
  const s1 = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), bk = document.querySelector('.card.fc .fc-rows .fc-m.dqb'), pin = document.querySelector('.card.fc .fc-pxpin .dqread');
    return { blk: bk ? bk.className : '', head: bk ? bk.querySelector('.fc-dh').textContent : '', pin: pin ? pin.textContent : '', anim: bk ? getComputedStyle(bk, '::after').animationName : '' }; });
  ok('B1', /dqsh/.test(s1.blk) && /dqr5/.test(s1.blk) && /👑/.test(s1.head) && /🪙 \d/.test(s1.head) && s1.anim === 'dqsh', '큰 블록 한 번 반짝 · 👑 · 숫자: ' + s1.blk + ' | ' + s1.head + ' | anim ' + s1.anim);
  ok('B2', /📌 비서 · .+님 레전드 후원 🪙 \d[\d,]* , ?"10경기 무패 이대로 간다"|📌 비서 · .+님 레전드 후원 🪙 [\d,]+, "10경기 무패 이대로 간다"/.test(s1.pin), '비서가 위 칸에서 읽어 줌: ' + s1.pin);
  await p.evaluate(() => { const C = YG.mods.fanchat._debug(); C.dqAt = Date.now(); C.q = C.q.filter(x => !x.don || x.chain); });   /* no room gift in between for this check */
  /* the room's own kick-off gifts close the 묶음 by design; keep them out while we check it */
  await p.evaluate(() => { const C = YG.mods.fanchat._debug(); window.__dqHold = setInterval(() => { C.q = C.q.filter(x => !x.don || x.chain || x.tst); }, 100); });
  // three more fans follow (on top of the room's own 따라 쏘기)
  await p.evaluate(nk => { const C = YG.mods.fanchat._debug(), r = C.roster.filter(w => !w.staff && w.per === 'jjin'), now = Date.now();
    [1, 2, 3].forEach((k, i) => C.q.push({ at: now + 300 + i * 900, don: 3000, who: r[k] || r[1], tpl: '나도 보탭니다', x: {}, chain: 1 })); C.q.sort((a, b) => a.at - b.at); }, who);
  await sleep(4500);
  const s2 = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), rel = document.querySelectorAll('.card.fc .fc-rows .fc-m.dqrel'), bj = C.msgs.filter(m => m.staff || (m.who && m.who.staff === 'bj')).map(m => m.html).filter(h => /🪙/.test(h));
    return { n: rel.length, txt: rel[0] ? rel[0].textContent : '', R: C.dqRel && { n: C.dqRel.n, s: C.dqRel.s }, bj: bj, dq: C.msgs.filter(m => m.dq).length, sum: C.dqSum }; });
  ok('B3', s2.n === 1 && /^×[3-9]\d* ?따라 쏘기/.test(s2.txt) && /🪙 \+\d/.test(s2.txt) && s2.R && s2.R.n >= 3, '따라 쏘기 한 줄로: "' + s2.txt + '" ' + JSON.stringify(s2.R) + ' (금색 줄 ' + s2.dq + '개)');
  ok('B4', s2.bj.length >= 1 && /🪙 [\d,]+/.test(s2.bj[0]), 'BJ 감사에 숫자: ' + s2.bj.join(' / '));
  if (SHOT) await p.evaluate(() => { const bk = document.querySelector('.card.fc .fc-rows .fc-m.dqb'); if (bk) bk.scrollIntoView({ block: 'start' }); });
  if (SHOT) { const el = await p.$('.card.fc[data-fc]'); if (el) await el.screenshot({ path: SHOT }); }
  // a normal gift closes the relay; the pin goes away after ~12 s
  await p.evaluate(() => { const C = YG.mods.fanchat._debug(), r = C.roster.filter(w => !w.staff && w.per === 'jjin'); C.dqAt = 0; C.dqN = Math.min(C.dqN || 0, 3); C.q.push({ at: Date.now(), don: 2000, who: r[4] || r[0], tpl: '전반 버티자', x: {}, dsit: 'goal', tst: 1 }); C.q.sort((a, b) => a.at - b.at); });
  await sleep(2500); if (process.env.DBG) console.log(await p.evaluate(() => { const C = YG.mods.fanchat._debug(); return JSON.stringify({ q: C.q.filter(x => x.don).map(x => [x.at - Date.now(), x.don, x.chain]), dqN: C.dqN, last: C.msgs.slice(-6).map(m => (m.dq ? 'DQ ' : '') + (m.who ? m.who.nick : m.sys) + ':' + String(m.html).slice(0, 30)) }); }));
  await sleep(6500);
  { const t0 = await p.evaluate(() => { const R = YG.mods.fanchat._debug().dqRel; return R ? R.t0 : 0; }); if (t0) await sleep(Math.max(0, 16500 - (Date.now() - t0))); }
  const s3 = await p.evaluate(() => { const C = YG.mods.fanchat._debug(); return { rel: C.dqRel, pin: !!document.querySelector('.card.fc .fc-pxpin .dqread') }; });
  await p.evaluate(() => clearInterval(window.__dqHold)); ok('B5', (!s3.rel || Date.now() - s3.rel.t0 >= 16000) && !s3.pin, '16초 지나면 묶음 끝 · 비서 읽기 12초 뒤 사라짐 ' + JSON.stringify(s3));
  ok('Z', !errs.length, 'JS 에러 ' + errs.length + (errs.length ? ': ' + errs.slice(0, 2).join(' / ') : ''));
  await b.close(); console.log((pass === n ? '✅' : '❌') + ' dqb2 ' + pass + '/' + n); bye(pass === n ? 0 : 1);
})();
