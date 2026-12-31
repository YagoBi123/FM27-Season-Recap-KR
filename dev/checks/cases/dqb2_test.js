// dqb2-v1 (jacob 12-12 "Abc조합 잘해서 넣어바 다", B 큰 후원 순간): a big gift shines once, the 따라 쏘기 after it is ONE growing line,
// the BJ thanks it with its number, 비서 reads it in the fixed slot (~12 s). usage: node dqb2_test.js <live dir> [legacy port, ignored] [shot file]
const { withCase } = require('./r2_mock.cjs');
const SHOT = process.argv[4] || '';
withCase(process.argv[2], async ({ browser:b, ctl:send, url:origin }) => {
  let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
  send({ mode: 'live', t0: Date.now() / 1000, speed: 1e8, start: 1, date: '2027-10-20' });
  const errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.fcdonlook', 'row'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); } catch (e) { } });
  await p.goto(origin + '/');
  await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 });
  await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); });
  await p.waitForSelector('.card.fc[data-fc]');
  await p.locator('.card.fc [data-fctab="chat"]').first().evaluate(t => t.click());
  await p.waitForFunction(() => {
    const C = YG.mods.fanchat._debug();
    return C?.snap?.min === 2 && !C.syncAt && C.prev && !C.over && !C.rep && C.tab === 'chat' &&
      C.msgs.length && C.roster.length > 5 && C.roster.some(w => w.staff === 'bj') &&
      C.roster.filter(w => !w.staff && w.per === 'jjin' && !(w.mutedTill > Date.now())).length >= 4 &&
      !!document.querySelector('.card.fc .fc-rows');
  });
  // Isolate the same test donations from unrelated kick-off gifts from the start.
  await p.evaluate(() => {
    const C = YG.mods.fanchat._debug();
    const keep = () => { C.q = C.q.filter(x => !x.don || x.chain || x.tst); };
    keep();
    window.__dqHold = setInterval(keep, 100);
    window.__dqFans = C.roster.filter(w => !w.staff && w.per === 'jjin' && !(w.mutedTill > Date.now()));
    window.__dqStart = C.mid || 0;
    C.dqAt = 0;
    C.q.push({ at: Date.now(), don: 3000000, who: window.__dqFans[0], tpl: '10경기 무패 이대로 간다', x: {}, dsit: 'kick', tst: 1 });
    C.q.sort((a, b) => a.at - b.at);
  });
  // Snapshot the hero and the delayed secretary pin in a single browser turn.
  const s1 = await (await p.waitForFunction(() => {
    const bk = [...document.querySelectorAll('.card.fc .fc-rows .fc-m.dqb')].find(x => x.textContent.includes('10경기 무패 이대로 간다'));
    const pin = document.querySelector('.card.fc .fc-pxpin .dqread');
    if (!bk || !pin?.textContent.includes('10경기 무패 이대로 간다')) return false;
    return { blk: bk ? bk.className : '', head: bk ? bk.querySelector('.fc-dh .fc-tg').textContent : '', amount: bk ? bk.querySelector('.fc-db .fc-da').textContent : '', pin: pin ? pin.textContent : '', anim: bk ? getComputedStyle(bk, '::after').animationName : '' };
  })).jsonValue();
  ok('B1', /dqsh/.test(s1.blk) && /dqr5/.test(s1.blk) && s1.head === '레전드 후원' && /^\d[\d,]*Y$/.test(s1.amount) && s1.pin.includes('🪙 '+s1.amount.slice(0,-1)+',') && s1.anim === 'dqsh', '큰 블록 한 번 반짝 · 레전드 후원 · 숫자: ' + s1.blk + ' | ' + s1.head + ' ' + s1.amount + ' | anim ' + s1.anim);
  ok('B2', /📌 비서 · .+님 레전드 후원 🪙 \d[\d,]* , ?"10경기 무패 이대로 간다"|📌 비서 · .+님 레전드 후원 🪙 [\d,]+, "10경기 무패 이대로 간다"/.test(s1.pin), '비서가 위 칸에서 읽어 줌: ' + s1.pin);
  // Three tagged followers in addition to any follow-ups scheduled by the room.
  await p.evaluate(() => {
    const C = YG.mods.fanchat._debug(), now = Date.now();
    C.dqAt = now;
    [1, 2, 3].forEach((k, i) => C.q.push({ at: now + 300 + i * 900, don: 3000,
      who: window.__dqFans[k], tpl: '나도 보탭니다', x: {}, chain: 1, tst: 1 }));
    C.q.sort((a, b) => a.at - b.at);
  });
  const s2 = await (await p.waitForFunction(() => {
    const C = YG.mods.fanchat._debug();
    if (C.q.some(x => x.tst && x.chain) || !C.dqRel || C.dqRel.n < 3) return false;
    const rel = document.querySelectorAll('.card.fc .fc-rows .fc-m.dqrel');
    const bj = C.msgs.filter(m => m.id > window.__dqStart && (m.staff || m.who?.staff === 'bj'))
      .map(m => m.html).filter(h => /🪙/.test(h));
    if (!bj.length || rel[0]?.querySelector('.dqr-n')?.textContent !== '×' + C.dqRel.n) return false;
    return { n: rel.length, txt: rel[0] ? rel[0].textContent : '', R: C.dqRel && { n: C.dqRel.n, s: C.dqRel.s }, bj: bj, dq: C.msgs.filter(m => m.dq).length, sum: C.dqSum };
  })).jsonValue();
  ok('B3', s2.n === 1 && /^×[3-9]\d* ?따라 쏘기/.test(s2.txt) && /🪙 \+\d/.test(s2.txt) && s2.R && s2.R.n >= 3, '따라 쏘기 한 줄로: "' + s2.txt + '" ' + JSON.stringify(s2.R) + ' (금색 줄 ' + s2.dq + '개)');
  ok('B4', s2.bj.length >= 1 && /🪙 [\d,]+/.test(s2.bj[0]), 'BJ 감사에 숫자: ' + s2.bj.join(' / '));
  if (SHOT) await p.evaluate(() => { const bk = document.querySelector('.card.fc .fc-rows .fc-m.dqb'); if (bk) bk.scrollIntoView({ block: 'start' }); });
  if (SHOT) { const el = await p.$('.card.fc[data-fc]'); if (el) await el.screenshot({ path: SHOT }); }
  // A normal gift does not start another relay. Observe the real pin/relay expiry.
  await p.evaluate(() => { const C = YG.mods.fanchat._debug(), r = window.__dqFans; C.dqAt = 0; C.dqN = Math.min(C.dqN || 0, 3); C.q.push({ at: Date.now(), don: 2000, who: r[4] || r[0], tpl: '전반 버티자', x: {}, dsit: 'goal', tst: 1 }); C.q.sort((a, b) => a.at - b.at); });
  await p.waitForFunction(() => {
    const C = YG.mods.fanchat._debug();
    return !C.q.some(x => x.tst) && C.dons.some(x => x.html === '전반 버티자');
  });
  if (process.env.DBG) console.log(await p.evaluate(() => { const C = YG.mods.fanchat._debug(); return JSON.stringify({ q: C.q.filter(x => x.don).map(x => [x.at - Date.now(), x.don, x.chain]), dqN: C.dqN, last: C.msgs.slice(-6).map(m => (m.dq ? 'DQ ' : '') + (m.who ? m.who.nick : m.sys) + ':' + String(m.html).slice(0, 30)) }); }));
  await p.waitForFunction(() => {
    const R = YG.mods.fanchat._debug().dqRel;
    return (!R || Date.now() - R.t0 >= 16000) && !document.querySelector('.card.fc .fc-pxpin .dqread');
  });
  const s3 = await p.evaluate(() => { const C = YG.mods.fanchat._debug(); return { rel: C.dqRel, pin: !!document.querySelector('.card.fc .fc-pxpin .dqread') }; });
  await p.evaluate(() => clearInterval(window.__dqHold)); ok('B5', (!s3.rel || Date.now() - s3.rel.t0 >= 16000) && !s3.pin, '16초 지나면 묶음 끝 · 비서 읽기 12초 뒤 사라짐 ' + JSON.stringify(s3));
  ok('Z', !errs.length, 'JS 에러 ' + errs.length + (errs.length ? ': ' + errs.slice(0, 2).join(' / ') : ''));
  console.log((pass === n ? '✅' : '❌') + ' dqb2 ' + pass + '/' + n); process.exitCode = pass === n ? 0 : 1;
}).catch(e => { console.error(e); process.exitCode = 2; });
