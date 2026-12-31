// 🎫 YagoBet 6.0.9: 조기 정산 · 주간 무료 한 장 · 내 기록 카드 · YG.ybet read API · 🎙 팬 이벤트 정하기 (fcevt kick) · 도장 (no coins).
// Mock other grounds (ctl others): T0–T6 1-1 (58' a, 77' h), T1–T9 1-0 (64'), T2–T11 0-2 (20', 70').
// default: 10 Y slip (무 · 승 · 패) → after 25' press 💸 twice → res 'c'; YB_FREE=1: the 🎁 free slip, wallet untouched, 적중 → 지갑.
// usage: node yb_test.js <live dir>
const fs = require('fs'), path = require('path');
const { withCase, fixture } = require('./r2_mock.cjs');
const FREE = process.env.YB_FREE === '1', SD = process.env.YB_SHOTS || '';
const shot = async (sel, f) => { if (!SD) return; try { await (await pageRef.$(sel)).screenshot({ path: path.join(SD, f) }); } catch (e) { } }; let pageRef = null;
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
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e))); pageRef = p;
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
  // 🎙 팬 이벤트 정하기: a bought 'relay' starts for sure at kick-off and is spent once
  await p.waitForFunction(() => !!YG.fcEvt && !!YG.shop.__x3);
  await p.evaluate(() => { const X = YG.shop.__x3.x3(); X.q.evt = { v: 'relay', at: Date.now() }; const C = YG.mods.fanchat._debug(); C.evd = {}; YG.mods.fanchat._ev('kick', C.snap, YG.state.data);
  });
  const ev = await (await p.waitForFunction(() => {
    const C2 = YG.mods.fanchat._debug(), X2 = YG.shop.__x3.x3();
    const state = { q: !!X2.q.evt, done: X2.done.evt && X2.done.evt.v, sys: C2.msgs.filter(m => m.sys).map(m => String(m.html)).concat(C2.q.filter(x => x.sys).map(x => String(x.tpl))).map(t => t.replace(/<[^>]*>/g, '')).filter(t => /🎙/.test(t)), rl: !!(C2.evd && C2.evd.rlF), q2: C2.q.filter(x => x.don && x.ev).length + C2.msgs.filter(m => m.dq).length };
    return !state.q && state.done && state.rl && state.sys.length && state.q2 ? state : false;
  })).jsonValue();
  ok('E1', !ev.q && ev.done === 'relay' && ev.sys.length === 1 && ev.rl && ev.q2 >= 1, '팬 이벤트 정하기 relay → 바로 시작 · 한 번 씀 ' + JSON.stringify(ev));
  const fr = await p.evaluate(() => !!document.querySelector('.card.fc [data-fcta="free"]'));
  ok('F0', fr, '🎁 무료 한 장 칩이 보여요');
  const keys = await p.evaluate(() => [].map.call(document.querySelectorAll('.card.fc .fpt-fx:has([data-fctp])'), r => r.querySelector('[data-fctp]').getAttribute('data-fctp').split('#')[0]));
  for (const [i, k] of [[0, 1], [1, 0], [2, 2]]) await clk('[data-fctp="' + keys[i] + '#' + k + '"]');
  await clk(FREE ? '[data-fcta="free"]' : '[data-fcta="10000"]');
  const w0 = await p.evaluate(() => YG.shop.wallet());
  await clk('[data-fctgo]');
  await p.waitForFunction(() => !!YG.fcToto() && !!document.querySelector('.card.fc .fpt-box .fpt-res'));
  const t1 = await p.evaluate(() => ({ T: YG.fcToto(), w: YG.shop.wallet(), sp: YG.shop.__x.shop().spent, fr: !!document.querySelector('.card.fc [data-fcta="free"]') }));
  ok('F1', FREE ? t1.T && t1.T.free === 1 && t1.w === w0 : t1.T && !t1.T.free && w0 - t1.w === 10, (FREE ? '무료 슬립: 지갑 그대로 ' : '10 Y 슬립: 지갑 ') + w0 + ' → ' + t1.w + ' ' + JSON.stringify(t1.T && { free: t1.T.free, amt: t1.T.amt, odds: t1.T.odds }));
  // ybPay credits winnings directly. Count the stake refund and the
  // win separately, so a doubled credit or an extra jar deposit fails.
  const ledger = () => p.evaluate(() => {
    const s = YG.shop.__x.shop(), sea = YG.fcToto().sea;
    return {w:YG.shop.wallet(), spent:s.spent, earned:s.earned, paid:s.ybE||0,
      season:s.ttW?.[sea]||0, pot:s.pot?.[sea]||0};
  });
  const placed = await ledger();
  let T = null;
  if (!FREE) {   // 💸 조기 정산 once the button shows (our 25'+)
    step(26); // 26:00, the 27th minute.
    const cv = await (await p.waitForFunction(() =>
      YG.mods.fanchat._debug().snap.min === 27 && document.querySelector('.card.fc [data-fctco]') &&
      YG.mods.fanchat._ybCo())).jsonValue();
    // off after the window (our 15'+): the slip is kept, not refunded; on again → the same slip and its 💸
    const flip = v => p.evaluate(v => { const c = document.querySelector('.card.fc') || document.body, x = document.createElement('button'); x.setAttribute('data-fcset', 'pred'); x.setAttribute('data-fcval', v); c.appendChild(x); x.click(); x.remove(); }, v);
    const wk0 = await p.evaluate(() => YG.shop.wallet());
    await flip('false');
    await p.waitForFunction(() => YG.loadJson('yagobi.fanchat', {}).pred === false && !!document.querySelector('.card.fc .fc-pred.off'));
    const kp = await p.evaluate(() => ({ T: YG.fcToto(), w: YG.shop.wallet() }));
    await flip('true');
    await p.waitForFunction(() => YG.loadJson('yagobi.fanchat', {}).pred === true && !!document.querySelector('.card.fc [data-fctco]'));
    ok('K1', kp.T && !kp.T.done && kp.w === wk0, '10분 뒤 끄기 → 슬립 그대로 (환불 없음) ' + JSON.stringify({ done: kp.T && kp.T.done, w0: wk0, w: kp.w }));
    await shot('.card.fc .fpt-box', 'yb-cashout.png');
    const before = await ledger(), w1 = before.w;
    // The first click synchronously repaints and arms for six seconds.
    // Read the intermediate state and click the replacement button in the same browser turn.
    const mid = await p.evaluate(() => {
      const cash = () => document.querySelector('.card.fc [data-fctco]').click();
      cash();
      const state = { arm: !!document.querySelector('.card.fc .fpt-co.arm'), done: YG.fcToto().done };
      cash();
      return state;
    });
    await p.waitForFunction(() => !!YG.fcToto()?.done);
    T = await p.evaluate(() => YG.fcToto()); const after = await ledger(), w2 = after.w;
    ok('C1', cv > 0 && mid.arm && !mid.done && T.done && T.res === 'c' && T.co > 0, '💸 두 번 눌러야 멈춤 · ' + JSON.stringify({ cv, mid, res: T.res, co: T.co, win: T.win }));
    const refund = Math.min(T.co,T.amt), gain = Math.max(0,T.co-T.amt);
    ok('C2', before.spent-after.spent === refund && T.win === gain &&
      after.paid-before.paid === gain && after.season-before.season === gain &&
      after.earned-before.earned === gain && after.pot === before.pot &&
      w2-w1 === Math.round((refund+gain)/1000),
      '원금 환급 '+refund+' · 수익 한 번 '+gain+' · 항아리 불변 · 지갑 '+w1+' → '+w2);
  } else {
    step(104); // 92' + the mock's half-time break. Other games have all finished.
    await p.waitForFunction(() => !!YG.fcToto()?.done);
    T = await p.evaluate(() => YG.fcToto());
    ok('C1', T && T.done && T.res === 'w' && T.win > 0, '무료 한 장 적중 → 지갑 ' + JSON.stringify(T && { res: T.res, win: T.win }));
    const sp = await p.evaluate(() => YG.shop.__x.shop().spent); const paid = await ledger();
    ok('C2', sp === t1.sp && paid.paid-placed.paid === T.win && paid.season-placed.season === T.win, '무료라 쓴 코인 그대로 ' + t1.sp + ' → ' + sp); }
  await p.waitForFunction(() => !!YG.ybet?.log()?.length);
  const api = await p.evaluate(() => { const S = YG.ybet.season(), L = YG.ybet.log(), k = L[0] && (L[0].id + '|' + L[0].at), sl = k ? YG.ybet.slip(null, k) : null; return { S, n: L.length, res: L[0] && L[0].res, free: L[0] && L[0].free, sl: !!sl, pin: k ? YG.ybet.pin(k) : false, pinned: Object.keys(YG.shop.__x.shop().ttPin || {}).length }; });
  ok('A1', api.n === 1 && api.S.slips === 1 && api.sl && api.pin && api.pinned === 1 && api.res === (FREE ? 'w' : 'c'), 'YG.ybet season/log/slip/pin ' + JSON.stringify(api));
  ok('A2', FREE ? api.S.staked === 0 && api.S.net > 0 : api.S.staked === 10, '손익 계산 ' + JSON.stringify(api.S));
  await clk('[data-fctab="don"]');
  await p.waitForFunction(() => /조기 정산|적중!/.test(document.querySelector('.card.fc .fpt-box .fpt-res')?.textContent));
  const rec = await p.evaluate(() => { const x = document.querySelector('.card.fc .yb-box'); return x ? x.textContent.replace(/\s+/g, ' ') : 'none · tab ' + YG.mods.fanchat._debug().tab + ' · log ' + YG.shop.__x.shop().ttLog.length + ' · ' + YG.mods.fanchat._ybRec().slice(0, 80); });
  const hid1 = await p.evaluate(() => !document.querySelector('.card.fc .yb-box'));
  const rec3 = await p.evaluate(() => { const s = YG.shop.__x.shop(), q = s.ttLog[0]; s.ttLog.push(Object.assign({}, q, { at: 1, res: 'l', win: 0 }), Object.assign({}, q, { at: 2, res: 'w', win: 50000, free: 0 })); const h = YG.mods.fanchat._ybRec(); const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' '); });
  await shot('.card.fc .yb-box', FREE ? 'yb-rec-free.png' : 'yb-rec.png'); await shot('.card.fc .fpt-box', FREE ? 'yb-slip-hit.png' : 'yb-slip-co.png');
  if (SD) { await p.evaluate(() => new Promise(r => YG.loadMod ? YG.loadMod('ycoinlog', r) : r())); await p.evaluate(() => YG.mods.ycoinlog && YG.mods.ycoinlog.open()); await p.waitForSelector('#ycl-ov .ycl-c'); await shot('#ycl-ov .ycl-c', FREE ? 'yb-log-free.png' : 'yb-log.png'); await p.evaluate(() => YG.mods.ycoinlog && YG.mods.ycoinlog.close()); }
  ok('R1', hid1 && /YagoBet 내 기록/.test(rec3) && /커리어 적중 *\d\/3/.test(rec3), '📒 내 기록 카드: 1장일 땐 숨김 ' + hid1 + ' · 3장: ' + rec3.slice(0, 160));
  const st = await p.evaluate(() => { const A = YG.shop.__x.shop().ach || {}; return { hid: Object.keys(A.hid || {}).filter(k => /^yb/.test(k)), paid: A.paid || 0 }; });
  ok('S1', FREE ? st.hid.indexOf('ybFirst') >= 0 : st.hid.length === 0, '도장 ' + JSON.stringify(st.hid));
  const e0 = await p.evaluate(() => { const s = YG.shop.__x.shop(); return s.earned; }); await p.evaluate(() => YG.mods.fanchat._hid('ybBig')); const e1 = await p.evaluate(() => YG.shop.__x.shop().earned);
  ok('S2', e1 === e0, 'YagoBet 도장은 코인 0 · earned ' + e0 + ' → ' + e1);
  if (FREE) { const dl = await Promise.all([p.waitForEvent('download', { timeout: 20000 }).catch(() => null), clk('[data-fctrc]')]); const d = dl[0]; let sz = 0; if (d) { const f = path.join(RUN, 'r.png'); await d.saveAs(f); sz = fs.statSync(f).size; if (process.env.YB_SHOT) fs.copyFileSync(f, process.env.YB_SHOT); }
    ok('P1', d && /YagoBet-.*\.png$/.test(d.suggestedFilename()) && sz > 5000, '🧾 영수증 PNG ' + (d ? d.suggestedFilename() : '-') + ' ' + sz + ' B'); }
  ok('Z', !errs.length, 'JS 에러 ' + errs.length + (errs.length ? ': ' + errs.slice(0, 2).join(' / ') : ''));
  console.log((pass === n ? '✅' : '❌') + ' yb ' + pass + '/' + n); if (pass !== n) process.exitCode = 1;
}, { data: require('./r12_fixtures.cjs').data('v52'), timeout: 155000 }).catch(e => { console.error(e); process.exitCode = 2; });
