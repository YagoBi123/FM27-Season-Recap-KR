// off-v1 (jacob 12-11 "끌수있게하까"): ⚙ 설정 › 후원 · 승부 예측·프로토 off. Turning 예측 off gives back an open bet and an open 프로토 slip in full,
// hides the 🎯 boxes; 후원 off = a big gift is a plain line (no gold line/block). usage: node off_test.js <live dir>
const { withCase, fixture } = require('./r2_mock.cjs');
let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
// 'others' uses table rows 0,1,2,6,9,11 after excluding our club.
const table12 = fixture().table;
while(table12.filter(x=>!x.mine).length<12){
  const pos=table12.length+1;
  table12.push({...table12[table12.length-1],team:'가상 구단 '+pos,pos,points:0,mine:false,logo:99000+pos});
}
withCase(process.argv[2], async ({ browser: b, url, ctl, dir: RUN }) => {
  // A slow start could take us past the 10th minute before a ticket was placed.
  // Move only the match clock. The real page polls, paints and spends/settles the slip.
  const step = start => ctl({ mode: 'live', t0: Date.now() / 1000, speed: 1e8, start,
    opp: '밀월', comp: '프리미어 리그', date: '2027-10-20', others: 1, patch: { table: table12 } });
  step(1); // mcMinute counts 1:00 as the second minute.
  const errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); } catch (e) { } });
  await p.goto(url + '/');
  await p.waitForFunction(() => window.YG?.shop?.__x && YG.state?.data, null, { timeout: 60000 });
  await p.evaluate(() => document.querySelector('[data-go="game"]')?.click());
  await p.waitForFunction(() => {
    const c = window.YG?.mods?.fanchat?._debug?.();
    return c?.snap?.min === 2 && !c.syncAt && c.prev && !c.rep && !c.over &&
      c.roster?.length && c.msgs.length && !!document.querySelector('.card.fc[data-fc]');
  });
  await p.evaluate(() => YG.shop.__x.ensure());
  // The chat card is rebuilt on paint. Look the control up again for each click.
  const clk = sel => p.locator('.card.fc ' + sel + ':not(:disabled)').first().evaluate(x => x.click());
  await clk('[data-fctab="don"]');
  await p.waitForFunction(() => YG.mods.fanchat._debug().tab === 'don' &&
    document.querySelectorAll('.card.fc .fpt-fx:has([data-fctp])').length === 3);
  const w0 = await p.evaluate(() => YG.shop.wallet());
  await clk('[data-fcpred="w"]');
  await p.waitForFunction(() => document.querySelectorAll('.card.fc .fc-pred .fp-a').length >= 2);
  const chip = await p.evaluate(() => { const c = document.querySelectorAll('.card.fc .fc-pred .fp-a')[1]; return c ? c.getAttribute('data-fcamt') : null; }); await clk('.fc-pred .fp-a[data-fcamt="' + chip + '"]'); await clk('.fc-pred .fp-go');
  await p.waitForFunction(() => !!YG.shop.__x.shop().bet);
  const keys = await p.evaluate(() => [].map.call(document.querySelectorAll('.card.fc .fpt-fx:has([data-fctp])'), r => r.querySelector('[data-fctp]').getAttribute('data-fctp').split('#')[0]));
  for (const k of keys.slice(0, 2)) await clk('[data-fctp="' + k + '#0"]'); await clk('[data-fcta="10000"]'); await clk('[data-fctgo]');
  await p.waitForFunction(() => !!YG.shop.__x.shop().toto);
  const on = await p.evaluate(() => { const s = YG.shop.__x.shop(); return { w: YG.shop.wallet(), bet: s.bet && s.bet.amt, tt: s.toto && s.toto.amt }; });
  ok('O0', on.bet > 0 && on.tt === 10000 && on.w < w0, '켜져 있을 때 예측 + 프로토 걸기 · 지갑 ' + w0 + ' → ' + on.w + ' ' + JSON.stringify(on));
  const turnOff = async key => {
    await clk('[data-fcgear]');
    await clk('[data-fcset="' + key + '"][data-fcval="false"]');
    await p.waitForFunction(k => YG.loadJson('yagobi.fanchat', {})[k] === false, key);
  };
  await turnOff('pred');
  await clk('[data-fcgear]');
  await clk('[data-fctab="don"]');
  await p.waitForFunction(() => !!document.querySelector('.card.fc .fc-pred.off') &&
    YG.mods.fanchat._debug().msgs.some(m => m.sys && /껐어요/.test(m.html)));
  const off = await p.evaluate(() => { const s = YG.shop.__x.shop(), C = YG.mods.fanchat._debug(); return { w: YG.shop.wallet(), bet: !!s.bet, tt: s.toto && s.toto.res, opts: !!document.querySelector('.card.fc .fp-opts'), box: !!document.querySelector('.card.fc .fpt-box'), lg: !!document.querySelector('.card.fc .fpl-box'), msg: (document.querySelector('.card.fc .fc-pred.off') || {}).textContent || '', sys: C.msgs.filter(m => m.sys).map(m => String(m.html).replace(/<[^>]*>/g, '')).filter(t => /껐어요/.test(t)) }; });
  ok('O1', off.w === w0 && !off.bet && off.tt === 'x', '끄면 건 코인 전부 돌려받음 · 지갑 ' + on.w + ' → ' + off.w + ' (처음 ' + w0 + ') ' + JSON.stringify({ bet: off.bet, tt: off.tt }));
  ok('O2', !off.opts && !off.box && !off.lg && /꺼져/.test(off.msg) && off.sys.length === 1, '예측 탭: 예측·프로토·리그 숨김, 안내 한 줄 "' + off.msg + '" · 채팅 ' + JSON.stringify(off.sys));
  await turnOff('don');
  // Do not pick a busy fan. Track this exact queued line and the new message id,
  // since an older row may still be visible and the message buffer can wrap.
  await p.waitForFunction(() => {
    const C = YG.mods.fanchat._debug();
    const last = C.msgs.slice(-4).map(m => m.who).concat(C.q.map(x => x.who));
    const w = C.roster.find(w => !w.staff && w.per === 'jjin' && !last.includes(w) &&
      !(w.busy > Date.now() - 25000) && String(w.nick).length <= 9);
    if (!w) return false;
    const job = { at: Date.now(), don: 200000, who: w, tpl: '후원 꺼짐 확인 줄', x: {}, dsit: 'idle' };
    window.__o3 = { w, job, mid: C.mid || 0, dq0: C.dqN || 0 };
    C.q.push(job);
    C.q.sort((a, b) => a.at - b.at);
    return true;
  });
  await p.waitForFunction(() => {
    const C = YG.mods.fanchat._debug(), O = window.__o3;
    return !C.q.includes(O.job) && C.msgs.some(m => m.id > O.mid && m.who === O.w);
  });
  const dn = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), O = window.__o3, L = C.msgs.filter(x => x.id > O.mid && x.who === O.w);   /* typed()/redo may reword the line (spaces dropped, a fresh pool line); what matters: the fan talks, no gold line, no count */ return { n: L.length ? 1 : 0, dq: L.some(x => x.dq || x.blk) || (C.dqN || 0) !== O.dq0, dqN: C.dqN || 0 }; });
  ok('O3', dn.n === 1 && !dn.dq, '후원 끄면 큰 후원도 평범한 채팅 한 줄 ' + JSON.stringify(dn));
  ok('Z', !errs.length, 'JS 에러 ' + errs.length + (errs.length ? ': ' + errs.slice(0, 2).join(' / ') : ''));
  console.log((pass === n ? '✅' : '❌') + ' off ' + pass + '/' + n); if (pass !== n) process.exitCode = 1;
}, { data: require('./r12_fixtures.cjs').data('v52'), timeout: 155000 }).catch(e => { console.error(e); process.exitCode = 2; });
