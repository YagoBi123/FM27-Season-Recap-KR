// fcmore-v1: the new moments of the story book (hat-trick, quick double, early / just before or after half time / late goals and
// concessions, big win, 0-0, one-goal loss) fire only when the match really has them, and no line keeps a raw token
// usage: node fcmore_test.js <live dir> [unused-port]
const { withCase } = require('./r2_mock.cjs');
withCase(process.argv[2], async ({url: U, ctl: send, browser: b}) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms)); let all = true; const ok = (id, c, t) => { if (!c) all = false; console.log((c ? 'ok   ' : 'FAIL ') + id + ' ' + t); };
  send({ mode: 'live', t0: Date.now() / 1000, speed: 4, start: 20, date: '2027-10-20', others: 1 });
  const errs = [], pg = await (await b.newContext()).newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(U + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); }); await pg.goto(U + '/');
  await pg.waitForFunction(() => window.YG && YG.mods && YG.mods.fanchat && YG.mods.fanchat._debug() && YG.mods.fanchat._debug().snap, null, { timeout: 40000 });
  await pg.evaluate(() => YG.mods.fanchat._stop()); await pg.waitForFunction(() => !!YG.fcStory, null, { timeout: 20000 });
  // one scripted match: goals (ours) and concessions as [minute, 'u'|'t'], then lines asked many times
  const play = (id, evs, ft) => pg.evaluate(({ id, evs, ft }) => { const F = YG.mods.fanchat, C = F._debug(), S = YG.fcStory, s = C.snap, out = { goal: [], conc: [], ft: [] }; F._simStart('fm|' + id, '새봄 시티'); s.us = 0; s.ts = 0; s.scoreOK = true; s.so = false;
    // Only five responses can be drawn for a goal, even after 60 requests.
    // Replay the same match-day seed for every fixture. Leave the page RNG alone outside this sync block.
    const random = Math.random;
    let seed = 20271020;
    try {
      Math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      const ask = (sit, x, bag) => { for (let i = 0; i < 60; i++) { const r = S.line(sit, C, x, 5, true); if (r) bag.push(typeof r === 'string' ? r : r.t || r.tpl || JSON.stringify(r)); } };
      evs.forEach(e => { s.min = e[0]; C.seen.half2 = e[2] === 'second' || e[0] >= 60; if (e[1] === 'u') { s.us++; S.note('goal', { gn: s.us, m: e[0], g: '한 민재' }, C); ask('goal', { gn: s.us }, out.goal); } else { s.ts++; S.note('conc', { gn: s.ts, m: e[0] }, C); ask('conc', { gn: s.ts }, out.conc); } });
      s.min = 90; ask(ft, {}, out.ft); return out;
    } finally { Math.random = random; }
    }, { id, evs, ft });
  const has = (a, re) => a.some(x => re.test(x)), raw = o => [].concat(o.goal, o.conc, o.ft).filter(x => /\{[a-z]+(\|[^}]*)?\}|undefined|null|NaN/.test(x));
  let o = await play('a', [[4, 'u'], [8, 'u'], [44, 'u'], [47, 'u', 'second']], 'ftW');
  ok('M1', has(o.goal, /시작하자마자 골|자리 앉기도 전에|초반부터 터진다|늦게 온 사람/), '이른 선제골'); ok('M2', has(o.goal, /분 만에 또 넣었다|연속 골이다|숨 돌릴 틈|분 사이 두 골/), '연속 골');
  ok('M3', has(o.goal, /하프타임 직전 골|전반 끝나기 전에 넣었다|들고 쉬러 간다/) && has(o.goal, /후반 시작하자마자 골|만에 터졌다|하프타임에 뭘/), '하프타임 앞뒤 골'); ok('M4', has(o.goal, /잔칫날|꿈이냐|골 잔치|하이라이트 길겠다/) && has(o.ft, /완승|액자|대승|두 번 본다/), '큰 점수 차와 대승'); ok('M5', !raw(o).length, '남은 토큰 없음 ' + raw(o).slice(0, 2).join(' | '));
  // Minute 47 alone may also be 45+2 before the half-time whistle.
  o = await play('added', [[47, 'u']], 'ftW');
  ok('M3a', has(o.goal, /하프타임 직전 골|전반 끝나기 전에 넣었다|들고 쉬러 간다/) && !has(o.goal, /후반 시작하자마자 골|후반 2분 만에 터졌다|하프타임에 뭘/), '전반 추가 시간에는 후반 대사를 쓰지 않음');
  o = await play('b', [[30, 'u'], [60, 'u']], 'ftW'); ok('N1', !has(o.goal, /시작하자마자|연속 골이다|하프타임 직전|후반 시작하자마자|극장골|잔칫날/) && !has(o.ft, /완승|극장골|골 구경/), '평범한 2대0에는 새 말이 안 나옴');
  o = await play('c', [[5, 't'], [9, 't'], [88, 'u']], 'ftL'); ok('C1', has(o.conc, /시작하자마자 한 방|초반 실점 괜찮다|아직 시간 많다/) && has(o.conc, /연달아 실점|몇 분 사이 두 골|정신 차리고 다시/), '이른 실점과 연속 실점'); ok('C2', has(o.ft, /한 골 차라 더 아쉽다|딱 한 골이 모자랐다|한 끗 차이였다/) && !has(o.goal, /극장골/), '한 골 차 패배 · 지는 중 막판 골은 극장골이 아님'); ok('C3', !raw(o).length, '남은 토큰 없음');
  o = await play('d', [[20, 't'], [50, 'u', 'second'], [89, 'u']], 'ftW'); ok('L1', has(o.goal, /극장골|이 시간에 골이라니|이래서 끝까지 본다|목 다 쉬었다|막판에 이런 골/) && has(o.ft, /극장골 평생|막판에 이긴 경기|끝까지 본 보람/), '막판 결승골');
  o = await play('e', [], 'ftD'); ok('Z1', has(o.ft, /0대0인데|골은 없어도|무실점은 챙겼다/), '0대0');
  o = await play('f', [[86, 't']], 'ftL'); ok('Z2', has(o.conc, /분에 이건 너무 아프다|막판 실점|이 시간 실점|끝까지 응원한다/), '막판 실점');
  ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 1).join('')); console.log(all ? 'OK fcmore' : 'FAIL fcmore'); process.exitCode = all ? 0 : 1;
}).catch(e => { console.error(e); process.exitCode = 2; });
