// coin-audit-v1 (jacob 12-11 "코인 시스템 다시 활성화하니까 문제없는지도 다 돌아보고"): Y코인 end to end after dp-v1 brings the 🎯 승부 예측 back.
// One browser profile (= one PC), four matches on the mock server:
//   M1  bet + exact score → the stake comes back, the winnings ×2 go into the season jar, paid once (FC.paid), league +1
//   M1' the same match played again from the start (save reloaded) → nothing more: no bet, no jar, no league, no wallet change
//   M2  a bet placed, then FM loads another save before full time, then the first save plays its next match → the stake comes back once
//   M3  main window + overlay window (main held back, overlay settles) → paid once; a save from the stale main window right after
//       must not drop the jar / bring the bet back
//   END season over → half the jar once; reload → not again; the next season starts with nothing owed
// usage: node coin_test.js <live dir> [port]
// YB_CUP=1 uses the supplied livetest data on port 28701, without the optional perf mock.
if (process.env.YB_CUP === '1') return require('./yb_cup.cjs')(cupCoins);

async function cupCoins(page, assert) {
  // Start a real chat room on a synthetic match. Exercise the 7.x lazy prediction tab.
  await page.evaluate(() => {
    const {F, d, start, live} = cup;
    const g = start('2028-10-28', {league: true, comp: d.division, opp: d.table.find(t => !t.mine).team});
    live(g);
    F.tick(d);
    YG.navGo('game');
    YG.rerender();
  });
  await page.locator('.ym-hero [data-ym-detail]').click();
  await page.locator('[data-lcol2="chat"]:visible').first().click();
  await page.locator('.card.fc [data-fctab="don"]:visible').first().click();
  await page.waitForFunction(() => cup.H.lead() && document.querySelector('.card.fc .fc-pred [data-fcbet]'));
  const checks = await page.evaluate(() => {
    const {F, X, H, d, start, live, click, place, shop, slip, check} = cup;
    const room = document.querySelector('.card.fc');
    check(room.querySelector('[data-ybrecord]'), 'chat records entry');
    function legacyPick(us, them) {
      const spent = shop().spent;
      for (let i = 0; i < us; i++) click(room, '[data-fcsc="u+"]');
      for (let i = 0; i < them; i++) click(room, '[data-fcsc="t+"]');
      click(room, '[data-fcamt]:not([data-fcamt="0"])');
      click(room, '[data-fcbet]');
      const b = shop().bet;
      check(b && b.amt > 0 && shop().spent - spent === b.amt && b.sc.join('-') === us + '-' + them, 'M1 stake');
      return b;
    }
    function finish(fields) {
      const C = F._debug();
      Object.assign(d.liveMatch.match, {period: 'FullTime', done: true, time: '90:00'}, fields);
      C.over = 1;
      const sn = {...C.snap, min: 90, us: fields.hs, ts: fields.as};
      F._settle(sn);
      check(YG.shop.__x.paid()[C.id] && C.settled, 'FC.paid');
      return sn;
    }
    const spent = shop().spent, paid = () => shop().ybE || 0, before = paid();
    const b = legacyPick(2, 1);
    const expect = Math.round(b.amt * (b.odds - 1) / 1000) * 1000;
    finish({hs: 2, as: 1});
    check(!shop().bet && shop().spent === spent && paid() - before === expect && shop().betLog.length === 1, 'M1 settlement');
    const g = start('2028-11-04');
    place('R#d');
    live(g);
    F.tick(d);
    X.tick(d);
    check(!slip().done && slip().id === F._debug().id, 'adopt at kick-off');
    click(room, '[data-fctab="don"]');
    const draw = legacyPick(1, 1);
    const predWin = Math.round(draw.amt * (draw.odds - 1) / 1000) * 1000;
    const beforeCup = paid();
    const sn = finish({hs: 2, as: 1, hs90: 1, as90: 1, aet: true, time: '120:00'});
    check(slip().res === 'w' && slip().sc === '1-1' && shop().spent === spent &&
      paid() - beforeCup === slip().win + predWin && slip().win > 0, 'cup payout in econSettle');
    const rows = H.records().log.filter(t => t.day === g.date && t.cup && t.res === 'w');
    check(!shop().bet && rows.length === 2 && rows.some(t => t.kind === 'p') && rows.some(t => t.kind === 'b'), 'both paid slips logged');
    const snapshot = () => JSON.stringify([shop().spent, shop().earned, paid(), H.records().all, H.records().log, shop().ach?.hid]);
    const once = snapshot();
    F._settle(sn);
    X.tick(d);
    check(snapshot() === once, 'duplicate full time');
    live(g);
    F.tick(d);
    check(F._debug().rep && !X.bCard(d).includes('data-ybxbgo'), 'FC.paid blocks replay');
    X.settle({...sn, us: 0, ts: 0});
    X.tick(d);
    check(snapshot() === once, 'replay must not pay, log or unlock');
    return {paid: Object.keys(YG.shop.__x.paid()).length};
  });
  assert.equal(checks.paid, 2);
}

const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27461), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'coin-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0, SRVP = null; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
const SPEED = 0.22, U = 'http://127.0.0.1:' + PORT;
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ t0: Date.now() / 1000, speed: SPEED }, o)));
const SNAP = () => { const X = YG.shop.__x, s = X.shop(), sea = String(YG.state.data.season || '').slice(0, 9) || '시즌', A = s.ach || {}; const FCx = JSON.parse(localStorage.getItem(Object.keys(localStorage).filter(k => k.indexOf('yagobi.fanclub.') === 0 && k.indexOf('Test') > 0)[0]) || '{}');
  return { w: YG.shop.wallet(), earned: s.earned, spent: s.spent, pot: (s.pot || {})[sea] || 0, potPaid: (s.potPaid || {})[sea] || 0, ap: A.paid || 0, xtra: Object.values(s.xtra || {}).reduce((a, b) => a + b, 0), bl: (s.betLog || []).length, bet: s.bet || null, paid: Object.keys((FCx && FCx.paid) || {}).length, pl: (FCx.pl && FCx.pl.n) || 0, last: s.last || null, sea: sea, rlog: (s.rlog || []).length }; };
(async () => {
  ctl({ mode: 'idle', date: '2027-10-19' });
  const srv = SRVP = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }), errs = [];
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); } catch (e) { } });
  const open = async (q) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push((q || 'main') + ': ' + String(e))); await p.goto(U + '/' + (q || ''));
    await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }).catch(() => { }); return p; };
  let p = await open(); await p.evaluate(() => YG.shop.__x.ensure()); await sleep(1500);
  const snap = pg => pg.evaluate(SNAP);
  const toGame = async pg => { await pg.evaluate(() => { if (YG.navGo) YG.navGo('game'); else document.querySelector('[data-go="game"]')?.click(); }); };
  const waitC = async (pg, f, ms) => { for (let t = 0; t < ms; t += 500) { if (await pg.evaluate(f).catch(() => false)) return true; await sleep(500); } return false; };
  const fast = async pg => { const m = await pg.evaluate(() => { const C = YG.mods.fanchat._debug(); return (C && C.snap && C.snap.min) || 10; }); const c = JSON.parse(fs.readFileSync(path.join(RUN, 'ctl.json'))); ctl(Object.assign(c, { t0: Date.now() / 1000, start: m + 1, speed: SPEED })); };
  const bet = async (pg, amtIx, sc) => {
    await pg.evaluate(() => {
      YG.mods.yg5match?.detail();
      document.querySelector('[data-lcol2="chat"]:not(.on)')?.click();
    });
    await pg.locator('.card.fc [data-fctab="don"]').first().evaluate(t => t.click(), undefined, { timeout: 6000 });
    await pg.waitForSelector('.card.fc .fc-pred [data-fcbet]', { state: 'attached', timeout: 6000 });
    const clk = async sel => { await pg.evaluate(s => document.querySelector('.card.fc .fc-pred ' + s).click(), sel); };
    for (let i = 0; i < sc[0]; i++) await clk('[data-fcsc="u+"]'); for (let i = 0; i < sc[1]; i++) await clk('[data-fcsc="t+"]');
    const chip = await pg.evaluate(i => document.querySelectorAll('.card.fc .fc-pred [data-fcamt]')[i].getAttribute('data-fcamt'), amtIx);
    await clk('[data-fcamt="' + chip + '"]');
    await clk('[data-fcbet]'); const r = await pg.evaluate(() => YG.shop.__x.shop().bet || null); await fast(pg); return r; };
  const settled = pg => waitC(pg, () => { const C = YG.mods.fanchat._debug(); return !!(C && C.over && C.settled); }, 90000);

  // ── M1 ──
  await toGame(p); const s0 = await snap(p);
  ctl({ mode: 'live', start: 1, speed: 1.2, date: '2027-10-20' }); await toGame(p);
  await waitC(p, () => { const C = YG.mods.fanchat._debug(); return C && /2027-10-20/.test(C.id) && C.snap && C.snap.min >= 1 && C.snap.min <= 8; }, 20000);
  const b1 = await bet(p, 2, [2, 1]); const s1b = await snap(p);
  ok('M1a', b1 && b1.amt > 0 && b1.pick === 'w' && s1b.spent - s0.spent === b1.amt, '걸기: ' + JSON.stringify(b1) + ' · 쓴 돈 +' + (s1b.spent - s0.spent));
  await settled(p); await sleep(9000);
  const s1 = await snap(p), win2 = !b1 ? 0 : Math.round(b1.amt * (b1.odds - 1) / 1000) * 1000, mt = s1.last ? s1.last.base + s1.last.rb + s1.last.gk : 0;
  ok('M1b', !s1.bet && s1.bl === s0.bl + 1 && s1.spent === s0.spent, '정산 뒤: 건 코인 돌려받음 (쓴 돈 ' + s0.spent + ' → ' + s1.spent + ') · 기록 +' + (s1.bl - s0.bl));
  // coin-bal-v1: match pay (×1.35) goes to the wallet; the jar gets half of it (= a 25% season bonus after POT_K) · yb-nolimit-v1: the 예측 win goes to the wallet
  const mp = s1.last ? s1.last.pa || 0 : 0, jm = mp * 0.5, dj = s1.pot - s0.pot;
  ok('M1c', mp === Math.round(mt * 1.35 / 1000) * 1000 && dj >= jm && dj <= jm + 60000, '항아리 +' + dj + ' = 경기 보너스 ' + jm + (dj - jm ? ' + 카드 ' + (dj - jm) : '') + ' · 경기 수입 ' + mp + ' (기준 ' + mt + ')');
  ok('M1d', s1.earned - s0.earned === mp + (s1.ap - s0.ap) + (s1.xtra - s0.xtra) + win2, '지갑에 바로 들어온 것 = 경기 ' + mp + ' + 업적 +' + (s1.ap - s0.ap) + ' · 보너스 +' + (s1.xtra - s0.xtra) + ' · 예측 +' + win2 + ' (번 돈 +' + (s1.earned - s0.earned) + ')');
  ok('M1e', s1.paid === s0.paid + 1 && s1.pl === s0.pl + 1, '정산 표시 ' + s0.paid + ' → ' + s1.paid + ' · 예측 리그 ' + s0.pl + ' → ' + s1.pl);
  // ── M1' the same match again ──
  ctl({ mode: 'live', start: 1, date: '2027-10-20' });
  const rep = await waitC(p, () => { const C = YG.mods.fanchat._debug(); return !!(C && C.rep && C.snap && C.snap.min < 20); }, 25000);
  await p.evaluate(() => { const t = document.querySelector('.card.fc [data-fctab="don"]'); if (t) t.click(); }); await sleep(600);
  const rt = await p.evaluate(() => ({ go: !!document.querySelector('.card.fc .fp-go'), txt: ((document.querySelector('.card.fc .fc-pred') || {}).textContent || '').slice(0, 40) }));
  ok('R1', rep && !rt.go, '다시 하는 경기: 예측 닫힘 "' + rt.txt + '"');
  await waitC(p, () => { const C = YG.mods.fanchat._debug(); return !!(C && C.over); }, 60000); await sleep(9000);
  const s2 = await snap(p);
  ok('R2', s2.pot === s1.pot && s2.bl === s1.bl && s2.pl === s1.pl && s2.paid === s1.paid && s2.earned - s1.earned === (s2.ap - s1.ap) && s2.spent === s1.spent, '다시 한 경기: 항아리 ' + s1.pot + ' → ' + s2.pot + ' · 기록 ' + s1.bl + ' → ' + s2.bl + ' · 리그 ' + s1.pl + ' → ' + s2.pl + ' · 지갑 ' + s1.w + ' → ' + s2.w);
  // ── M2 bet, then another save, then back ──
  ctl({ mode: 'live', start: 1, speed: 1.2, date: '2027-10-27', opp: '레스터' });
  await waitC(p, () => { const C = YG.mods.fanchat._debug(); return C && /2027-10-27/.test(C.id) && C.snap && C.snap.min >= 1 && C.snap.min <= 8; }, 25000);
  const b2 = await bet(p, 1, [1, 0]); const s3b = await snap(p);
  ok('S1', b2 && b2.amt > 0 && s3b.spent - s2.spent === b2.amt, '두 번째 경기 걸기 ' + (b2 && b2.amt));
  ctl({ mode: 'idle', career: 'Other|2025-07-01', club: '버밍엄 시티', date: '2027-10-28' }); await sleep(6000);
  ctl({ mode: 'live', start: 1, date: '2027-11-03', opp: '포츠머스' });
  await waitC(p, () => { const C = YG.mods.fanchat._debug(); return C && /2027-11-03/.test(C.id) && C.snap && C.snap.min >= 1; }, 25000); await sleep(1500);
  const s3 = await snap(p);
  ok('S2', !s3.bet && s3.spent === s2.spent, '다른 세이브 갔다 오니 걸었던 코인 돌려받음 (쓴 돈 ' + s3b.spent + ' → ' + s3.spent + ')');
  await settled(p); await sleep(8000); const s3e = await snap(p);
  ok('S3', s3e.spent === s3.spent && s3e.bl === s3.bl, '안 건 경기 끝: 쓴 돈 그대로 · 예측 기록 그대로');
  // ── M3 two windows ──
  const ov = await open('?overlay=1'); await sleep(2500);
  ctl({ mode: 'live', start: 1, speed: 1.2, date: '2027-11-10', opp: '셰필드' });
  await waitC(p, () => { const C = YG.mods.fanchat._debug(); return C && /2027-11-10/.test(C.id) && C.snap && C.snap.min >= 1 && C.snap.min <= 8; }, 25000);
  const s4a = await snap(p); const b3 = await bet(p, 2, [2, 1]);
  await p.evaluate(() => YG.mods.fanchat._stop());   // main held back (FM in front) → the overlay window runs the room and settles
  const ovSet = await waitC(ov, () => { const C = YG.mods.fanchat && YG.mods.fanchat._debug(); return !!(C && C.over && C.settled); }, 90000);
  // the stale main window saves right after (a shop click, a title tick …) before it read the other window's settle
  await p.evaluate(() => { const X = YG.shop.__x; X.save(); });
  await sleep(500);
  const st4 = await p.evaluate(() => { const k = Object.keys(localStorage).filter(k => k.indexOf('yagobi.fanclub.') === 0 && k.indexOf('Test') > 0)[0], o = JSON.parse(localStorage.getItem(k)), s = o.shop, sea = '2028/29'; return { blx: (s.betLog || []).map(x => x.day + ':' + x.amt), pot: (s.pot || {})[sea] || 0, bet: s.bet || null, bl: (s.betLog || []).length, spent: s.spent, earned: s.earned, last: s.last && s.last.id }; });
  const win3 = b3 ? Math.round(b3.amt * (b3.odds - 1) / 1000) * 1000 : 0;
  ok('W1', ovSet && st4.last && /2027-11-10/.test(st4.last), '창 두 개: 위 화면 창이 정산 ' + st4.last);
  ok('W2', !st4.bet && st4.bl === s4a.bl + 1 && st4.pot >= s4a.pot && st4.earned - s4a.earned >= win3 && st4.spent === s4a.spent, '정산 직후 예전 창이 저장해도: 항아리 ' + s4a.pot + ' → ' + st4.pot + ' · 지갑 번 돈 +' + (st4.earned - s4a.earned) + ' (예측 ' + win3 + ' 포함) · 남은 걸기 ' + JSON.stringify(st4.bet) + ' · 쓴 돈 ' + s4a.spent + ' → ' + st4.spent);
  await p.evaluate(() => YG.mods.fanchat._start()); await sleep(9000);
  const s4 = await snap(p); const ov4 = await snap(ov);
  ok('W3', s4.paid === s4a.paid + 1 && s4.pot === ov4.pot && s4.bl === s4a.bl + 1 && !s4.bet, '두 창 모두: 한 번만 정산 (정산 ' + s4a.paid + ' → ' + s4.paid + ') · 항아리 같음 ' + s4.pot + '/' + ov4.pot);
  await ov.close();
  // ── END season ──
  ctl({ mode: 'idle', date: '2028-05-20', patch: { seasonComplete: true } }); await sleep(7000);
  const s5 = await snap(p);
  ok('E1', s5.potPaid === s4.pot && s5.earned - s4.earned >= Math.round(s4.pot * 0.5 / 1000) * 1000, '시즌 끝: 항아리 ' + s4.pot + ' 의 절반 +' + (s5.earned - s4.earned));
  await p.evaluate(() => { const s = YG.shop.__x.shop(); ['2026/27', '2027/28'].forEach(k => s.log.push({ day: k.slice(5) + '-05-20', opp: '', sc: '', comp: '🏁 ' + k + ' 시즌 기록 보상', don: 0, settle: 11800000, total: 11800000, pot: 1 })); });   // two earlier quiet seasons
  const pm = await p.evaluate(() => ({ pm: YG.shop.__x.perMatch(), T: (YG.shop.__x.econ(YG.state.data, null) || {}).T }));
  ok('E1b', pm.pm <= pm.T * 2, '시즌 보상 줄이 한 경기 값으로 안 잡힘: 경기당 ' + Math.round(pm.pm) + ' (경기 기준 ' + pm.T + ') → 예측 한도 · 업적 보상 크기 그대로');
  await p.reload(); await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }); await p.evaluate(() => YG.shop.__x.ensure()); await sleep(6000);
  const s6 = await snap(p);
  ok('E2', s6.earned - s5.earned === s6.ap - s5.ap && s6.potPaid === s5.potPaid, '다시 켜도 두 번 안 받음 (번 돈 ' + s5.earned + ' → ' + s6.earned + ')');
  ctl({ mode: 'idle', date: '2028-07-02', season: '2029/30' }); await sleep(6000);
  const s7 = await snap(p);
  ok('E3', s7.earned - s6.earned === s7.ap - s6.ap && s7.pot === 0, '새 시즌: 새 항아리 0 · 더 들어온 것 없음');
  const pops = await p.evaluate(() => document.querySelectorAll('.fc-al, #ysk-settle').length);
  ok('Z1', !pops, '코인 팝업 · 정산 창 ' + pops);
  ok('Z', !errs.length, 'JS 에러 ' + errs.length + (errs.length ? ': ' + errs.slice(0, 3).join(' / ') : ''));
  try { console.log('applog', fs.readFileSync(path.join(RUN, 'applog.txt'), 'utf8').split('\n').filter(l => /settle|rebased/.test(l)).join('\n')); } catch (e) { }
  console.log((pass === n ? '✅' : '❌') + ' coin ' + pass + '/' + n);
  await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})().catch(e => { console.log('❌ crash ' + e.stack); try { SRVP.kill(); } catch (x) { } process.exit(1); });
