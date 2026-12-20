// 🎫 YagoBet 업그레이드 (yb-up-v1, jacob 12-12 "더더더업글" → 전부 A+B+C, "한도는 보유의 50%", "경우의 수 다 생각해서"):
// 🧩 한 경기 조합 (pre → cancel → place → kick-off adopt → settle from our score) · ⚡ 다음 골 (30 s window, one pick, settles) ·
// 🎯 스코어 6 (free, 6 games, lock at kick-off, our score from the match, others from roundFx, 5/2 points, jackpot 5,000 off-match) ·
// 🚀 one boost a round · ▲▼ arrows · 팬 % · 🛟 4-game slip with one miss → a free slip · cap = max(300, 50%) · floor 300 once a day ·
// unread match → void (all back) · 예측 off → open builder back · replay never settles.
// usage: node ybx_test.js <live dir> [port]
// YB_CUP=1 uses dev/livetest on 28701 instead of the optional perf rig.
if (process.env.YB_CUP === '1') return require('./yb_cup.cjs')(cupMarkets);

async function cupMarkets(page, assert) {
  const results = await page.evaluate(() => {
    const {F, X, H, d, shop, slip, start, place, live, offset, check} = cup;
    const notes = [];
    YG.onNote = (...args) => notes.push(args.join(' '));
    const out = [];
    function scenario(name, fields, pick, run, expected, score) {
      const date = offset('2028-10-28', 7 * out.length), g = start(date, fields);
      const model = X._m(), label = name + ' ' + g.comp;
      check(model && Object.keys(model.R).length === 3 && model.X['1-1'], label + ' markets');
      check([...Object.values(model.R), ...Object.values(model.X)].every(v => Number.isFinite(v) && v >= 1.05 && v <= 230), label + ' odds');
      check(F.ybMine(d).includes('90분 결과 기준') && X.bCard(d).includes('90분 결과 기준'), label + ' rule');
      const wallet = H.wallet(), spent = shop().spent, before = H.records(), n0 = notes.length;
      const nLog = before.log.length, nSlips = before.all.slips;
      const b = place(pick);
      check(b.day === date && b.legs[0].k === pick.split('#')[1], label + ' selection');
      run(g);
      X.tick(d);
      const result = slip(), log = H.records(), q = log.log[0];
      check(result.done && result.res === expected && (score == null || score === result.sc),
        label + ' expected ' + expected + ' ' + (score || '') + ', got ' + result.res + ' ' + result.sc);
      const net = expected === 'w' ? Math.round(b.amt * (b.odds - 1) / 1000) * 1000 : expected === 'l' ? -b.amt : 0;
      check(shop().spent === spent + (expected === 'l' ? b.amt : 0) && H.wallet() === wallet + net, label + ' wallet');
      check(log.log.length === nLog + 1 && q.cup && q.day === date && q.comp === g.comp &&
        q.sea === H.sea() && q.kind === 'b' && q.res === expected && q.net === net / 1000, label + ' ledger ' + JSON.stringify(q));
      check(log.all.slips === nSlips + (expected === 'v' ? 0 : 1), label + ' summary');
      if (expected === 'v') check(/돌려|환불/.test(notes.slice(n0).join(' ') + (q.why || '')), label + ' refund message');
      X.tick(d);
      check(H.wallet() === wallet + net && H.records().log.length === nLog + 1, label + ' duplicate poll');
      out.push(name);
    }
    const recent = row => g => {
      d.next = []; d.gameDate = offset(g.date, 2); d.recent = [{...g, ...row}];
    };
    const ft = row => g => {
      live(g, {done: true, period: 'FullTime', time: '90:00', ...row});
    };
    const table = d.table;
    d.table = [];
    start('2028-10-28');
    const home = X._m().R.w;
    d.next[0].home = false;
    check(home < X._m().R.w, 'fallback home advantage without a table');
    d.table = table;
    scenario('FT away', {home: false}, 'R#w', ft({hs: 1, as: 2}), 'w', '2-1');
    scenario('ET', {comp: 'UEFA 유로파 리그'}, 'R#d', recent({gf: 2, ga: 1, res: 'W', aet: true, gf90: 1, ga90: 1}), 'w', '1-1');
    scenario('PK', {comp: '승격 플레이오프', league: true}, 'X#1-1',
      ft({time: '120:00', hs: 5, as: 4, hs90: 1, as90: 1, pens: true}), 'w', '1-1');
    scenario('stoppage time', {}, 'X#2-1', g => {
      live(g, {hs: 1, as: 1, time: '90:00', period: 'SecondHalf'});
      X.tick(d);
      check(!slip().done, '90:00 is not the final whistle');
      ft({hs: 2, as: 1, time: '90+4'})(g);
    }, 'w', '2-1');
    scenario('90 loss', {}, 'R#w', recent({res: 'L', gf: 0, ga: 1}), 'l', '0-1');
    scenario('ET no 90', {}, 'R#w', recent({res: 'W', gf: 2, ga: 1, aet: true}), 'v');
    scenario('PK no 90', {}, 'X#0-0', recent({res: 'W', gf: 5, ga: 4, pens: true}), 'v');
    scenario('missing score', {}, 'R#d', recent({res: 'D', gf: 0, ga: null}), 'v');
    scenario('wrong opponent', {}, 'R#w', recent({opp: '다른 구단', res: 'W', gf: 2, ga: 0}), 'v');
    scenario('wrong competition', {}, 'R#w', recent({comp: '리그컵', res: 'W', gf: 2, ga: 0}), 'v');
    scenario('postponed', {}, 'R#w', g => { d.next = [{...g, date: offset(g.date, 7)}]; }, 'v');
    scenario('rewind', {}, 'R#w', g => { d.gameDate = offset(g.date, -2); }, 'v');
    scenario('vanished', {}, 'R#w', g => { d.next = []; d.recent = []; d.gameDate = offset(g.date, 2); }, 'v');
    return out;
  });
  assert.equal(results.length, 13);
  console.log(results.join(' · '));
}

const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27563), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ybx-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const SD = process.env.YB_SHOTS || '';
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
const B = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../livetest/live_v52.json'), 'utf8')), T = B.table.filter(r => !r.mine).map(r => r.team), ME = B.table.filter(r => r.mine)[0].team;
let bump = 0; const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ bump: ++bump }, o)));
const nx = (dt, opp) => [{ date: dt, comp: '프리미어 리그', opp: opp, home: true, league: true }];
const fx = (d, pairs) => pairs.map(([h, a, hs, as]) => hs == null ? { d, h, a, r: false } : { d, h, a, r: true, hs, as });
const OPP = T[12];
const R1P = [[T[0], T[6]], [T[1], T[9]], [T[2], T[11]], [T[3], T[4]], [T[5], T[7]]];
const R1 = fx('2027-10-20', R1P.concat([[ME, OPP]]));
ctl({ mode: 'idle', date: '2027-10-19', patch: { next: nx('2027-10-20', OPP), roundFx: R1 } });
process.on('exit', () => { try { srv.kill(); } catch (e) { } });
let srv;
(async () => {
  srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); localStorage.setItem('yagobi.tempo', 'fast'); } catch (e) { } });
  await p.goto('http://127.0.0.1:' + PORT + '/');
  await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data && YG.mods.fanchat && YG.mods.ybx, null, { timeout: 60000 }).catch(() => { });
  await p.evaluate(() => { YG.__notes = []; const o = YG.onNote; YG.onNote = function (i, t, x, v) { YG.__notes.push(i + ' ' + t + ' | ' + x); try { return o && o.apply(this, arguments); } catch (e) { } }; YG.shop.__x.ensure(); });
  const go = async () => { await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); try { YG.rerender && YG.rerender(); } catch (e) { } }); await sleep(900); await p.evaluate(() => { const y = document.querySelector('#view-game [data-gx="yb"]'); if (y && !y.classList.contains('on')) y.click(); }); await sleep(300); };   // yb-door-v1: YagoBet lives in 매치센터 › 🎫 YagoBet
  const S = () => p.evaluate(() => { const s = YG.shop.__x.shop(), k = YG.mods.ybx._ck(), g = (n) => (s[n] && s[n][k]) || null; return JSON.parse(JSON.stringify({ B: g('ybB'), N: g('ybN'), S6: g('ybS6') || {}, L: g('ybS6L') || {}, X: g('ybX') || {}, Fx: s.ybFx || {}, toto: s.toto || null, spent: s.spent, earned: s.earned, w: YG.shop.__x.wallet() })); });
  const clk = async sel => { await p.evaluate(s => { const x = document.querySelector(s); if (x) x.click(); }, sel); await sleep(220); };
  await go(); await p.waitForSelector('.ybq .ybx-b', { timeout: 15000 }).catch(() => { });

  // ── 🧩 builder before kick-off ──
  const c0 = await p.evaluate(() => { const b = document.querySelector('.ybq .ybx-b'), six = document.querySelector('.ybq .ybx-6'); return { rows: b ? b.querySelectorAll('.fpt-fx').length : 0, t: b ? b.textContent : '', s6: six ? six.querySelectorAll('.ybx-s6r').length : 0, s6t: six ? six.textContent : '' }; });
  ok('B0', c0.rows >= 3 && /한 경기 조합/.test(c0.t) && /킥오프 전까지/.test(c0.t), '매치센터: 한 경기 조합 카드 · 시장 ' + c0.rows + '개');
  ok('S0', c0.s6 === 6 && /무료/.test(c0.s6t) && /잭팟/.test(c0.s6t), '🎯 스코어 6 카드 · ' + c0.s6 + '경기 · 무료 · 잭팟');
  if (SD) try { await (await p.$('.ybq:has(.ybx-b)')).screenshot({ path: path.join(SD, 'ybx-builder.png') }); await (await p.$('.ybq:has(.ybx-6)')).screenshot({ path: path.join(SD, 'ybx-score6.png') }); await (await p.$('.ybp')).screenshot({ path: path.join(SD, 'ybx-deco.png') }); } catch (e) { }
  await clk('[data-ybxb="R#l"]'); const bad = await p.evaluate(() => { const x = document.querySelector('[data-ybxb="CS#y"]'); return !!(x && x.disabled); });
  const imp = await p.evaluate(() => { const x = YG.mods.ybx._m(); return { lc: YG.mods.ybx._p([{ m: 'R', k: 'l', o: x.R.l }, { m: 'CS', k: 'n', o: x.CS.n }]), l: x.R.l, wnu: YG.mods.ybx._p([{ m: 'R', k: 'w' }, { m: 'CS', k: 'n' }, { m: 'G', k: 'u' }]) }; });
  ok('B1b', imp.lc <= imp.l && imp.wnu === 0, '한 점수표로 값 매김: 패+실점 ×' + imp.lc + ' ≤ 패 ×' + imp.l + ' (지면 실점은 당연) · 승+실점+2골 이하는 못 골라요 (' + imp.wnu + ')');
  ok('B1', bad, '지면서 무실점은 같이 못 골라요 (버튼 꺼짐)'); await clk('[data-ybxb="R#l"]');
  const d0 = await p.evaluate(() => ({ boost: document.querySelectorAll('.ybp .yb-boost').length, pop: document.querySelectorAll('.ybp .yb-pop').length, rows: document.querySelectorAll('.ybp .fpt-fx').length }));
  ok('D0', d0.boost === 1 && d0.pop === d0.rows && d0.rows === 5, '미리 걸기 목록: 🚀 부스트 1경기 · 팬 % ' + d0.pop + '/' + d0.rows);
  const ar = await p.evaluate(() => { const X = YG.mods.ybx; X.deco([{ key: 'A|B', h: 'A', a: 'B', o: [2.0, 3.2, 3.8] }], '2099-01-01'); const g = X.deco([{ key: 'A|B', h: 'A', a: 'B', o: [2.3, 3.2, 3.5] }], '2099-01-01')[0]; return g.ar; });
  ok('D1', ar && ar[0] === 1 && ar[1] === 0 && ar[2] === -1, '▲▼ 처음 본 배당보다 오르내림 ' + JSON.stringify(ar));
  const s0 = await S();
  await clk('[data-ybxb="R#w"]'); await clk('[data-ybxb="G#o"]'); await clk('[data-ybxba="10000"]'); await clk('[data-ybxbgo]');
  const s1 = await S();
  ok('B2', s1.B && s1.B.id === 'pre|2027-10-20' && s1.B.legs.length === 2 && s1.B.amt === 10000 && s1.spent - s0.spent === 10000, '조합 걸기 · ' + JSON.stringify(s1.B && { id: s1.B.id, odds: s1.B.odds, amt: s1.B.amt }));
  const raw = s1.B ? s1.B.legs[0].o * s1.B.legs[1].o : 0;
  ok('B3', s1.B && s1.B.odds <= raw + 0.01 && s1.B.odds < raw * 0.97, '같이 일어나기 쉬운 묶음은 배당을 깎아요 · ×' + (s1.B && s1.B.odds) + ' < ×' + raw.toFixed(2));
  await clk('[data-ybxbx]'); const s2 = await S();
  ok('B4', s2.B && s2.B.res === 'x' && s2.spent === s0.spent, '킥오프 전 취소 → 다 돌려받음');
  // ── 경기 날 창 오른쪽 칸: 우리 경기만, 하나만 골라도 (yb-md-v1) ──
  const mdOpen = () => p.evaluate(() => new Promise(r => YG.loadMod('matchday', () => { document.querySelectorAll('#md-prog').forEach(e => e.remove()); try { YG.mods.matchday.program(YG.state.data); } catch (e) { } setTimeout(() => { const el = document.querySelector('#md-prog'), a = el && el.querySelector('.mp-wy > .mp-ybs'); r({ on: !!el, side: !!a, t: a ? a.textContent : '', ybp: !!(el && el.querySelector('.mp-ybp')), r: a ? a.querySelectorAll('[data-ybxb^="R#"]').length : 0, sc: a ? a.querySelectorAll('[data-ybxsc]').length : 0, w: a ? Math.round(a.getBoundingClientRect().width) : 0 }); }, 400); })));
  const m0 = await mdOpen();
  ok('M0', m0.on && m0.side && !m0.ybp && m0.r === 3 && m0.sc === 4 && /오늘 우리 경기/.test(m0.t) && !/스코어 6/.test(m0.t.replace('스코어 6 → 매치센터', '')), '경기 날 창 오른쪽 세로 칸 = 우리 경기만 (승무패 · 스코어 · 총 골 · 득점 · 무실점) · 폭 ' + m0.w);
  if (SD) try { await (await p.$('#md-prog .mp')).screenshot({ path: path.join(SD, 'ybx-matchday.png') }); } catch (e) { }
  const xw = await p.evaluate(() => YG.mods.ybx._m().R.w), m1p = await S();
  const m1t = await p.evaluate(() => { document.querySelectorAll('#md-prog').forEach(e => e.remove()); try { YG.mods.matchday.program(YG.state.data); } catch (e) { } const q = s => { const x = document.querySelector('#md-prog .mp-ybs ' + s); if (x) x.click(); return !!x; }; const r = [q('[data-ybxb="R#w"]'), q('[data-ybxba="10000"]'), q('[data-ybxbgo]')].join(); const a = document.querySelector('#md-prog .mp-ybs'); return r + ' ' + (a ? a.textContent : ''); }); await sleep(300);   // the test date is the day before, when the real programme would not be up: click in one go
  const m1 = await S();
  ok('M1', m1.B && !m1.B.done && m1.B.legs.length === 1 && m1.B.legs[0].k === 'w' && Math.abs(m1.B.odds - xw) < 0.011 && m1.spent - m1p.spent === 10000 && /취소/.test(m1t), m1t.slice(0, 160) + ' | 승무패 하나만 걸기 · ' + JSON.stringify(m1.B && { l: m1.B.legs.map(l => l.m + l.k), d: m1.B.done, r: m1.B.res, o: m1.B.odds }) + ' sp ' + (m1.spent - m1p.spent) + ' · ×' + (m1.B && m1.B.odds) + ' = 승 ×' + xw + ' · 칸에 진행 중 장 + 취소');
  await clk('[data-ybxbx]'); const m2 = await S();
  ok('M2', m2.B && m2.B.res === 'x' && m2.spent === m1p.spent, '경기 날 전이면 그 칸에서 바로 취소');
  const xs = await p.evaluate(() => { const x = YG.mods.ybx._m(); return { b: x.Xb, o: x.X[x.Xb], p: YG.mods.ybx._p([{ m: 'X', k: '2-1' }, { m: 'R', k: 'l' }]), q: YG.mods.ybx._p([{ m: 'X', k: '2-1' }, { m: 'R', k: 'w' }]), o21: x.X['2-1'] }; });
  ok('M3', xs.b && xs.o > 1 && xs.p === 0 && xs.q > 0 && Math.abs(xs.q - xs.o21) < xs.o21 * 0.1, '스코어 맞히기: 기본은 가장 흔한 ' + xs.b + ' ×' + xs.o + ' · 2-1 + 패는 못 골라요 · 2-1 + 승 ≈ 2-1 ×' + xs.o21);
  await p.evaluate(() => document.querySelectorAll('#md-prog').forEach(e => e.remove()));
  await clk('[data-ybxb="R#w"]'); await clk('[data-ybxb="G#o"]'); await clk('[data-ybxba="10000"]'); await clk('[data-ybxbgo]');
  // cap: half of the wallet, at least 300, never more than the wallet
  const cap = await p.evaluate(() => { const H = YG.ybx_, w = H.wallet(); return { w, cap: H.cap(), chips: H.chips() }; });
  ok('C0', cap.cap === Math.min(cap.w, Math.max(300000, Math.floor(cap.w * 0.5 / 1000) * 1000)) && cap.chips[cap.chips.length - 1] === cap.cap, '한도 = max(300, 보유의 50%) · 보유 ' + cap.w / 1000 + ' → 한 장 ' + cap.cap / 1000);

  // ── yb-door-v1: top-bar 🎫 = jump to 매치센터 › 🎫 YagoBet (number = open slips) ──
  const y1 = await p.evaluate(async () => { const b = document.getElementById('ybDoor'); if (!b) return null; const n = b.querySelector('.ybd-n'); document.querySelector('[data-go="home"]') && document.querySelector('[data-go="home"]').click(); await new Promise(r => setTimeout(r, 400)); b.click(); await new Promise(r => setTimeout(r, 900)); const v = document.querySelector('#view-game .gx'); return { vis: !b.hidden, n: n && !n.hidden ? n.textContent : '', on: !!(document.querySelector('#view-game.on') || document.querySelector('#view-game.view.on')), gx: v ? v.className : '', cards: document.querySelectorAll('#view-game .gx-yb .ybq, #view-game .gx-yb .ybp').length, tabOn: !!document.querySelector('#view-game [data-gx="yb"].on') }; });
  if (SD) try { await p.setViewportSize({ width: 1600, height: 1000 }); await sleep(300); await (await p.$('#view-game')).screenshot({ path: path.join(SD, 'ybx-tab.png') }); await p.setViewportSize({ width: 1600, height: 900 }); } catch (e) { }
  ok('Y1', y1 && y1.vis && y1.n === '1' && /gx-yb/.test(y1.gx) && y1.tabOn && y1.cards >= 3, '위쪽 🎫 → 매치센터 › 🎫 YagoBet 탭 (우리 경기 · 다른 경기 · 스코어 6 · 기록) · 진행 중 숫자 ' + JSON.stringify(y1));

  // ── 🎯 스코어 6: fill and send ──
  const rk = '2027-10-20', R6 = await p.evaluate(() => YG.mods.ybx._s6());
  const P6 = {}; R6.g.forEach((x, i) => { P6[x.h + '|' + x.a] = i === 0 ? [2, 1] : [1, 1]; });
  await p.evaluate(([rk, P6]) => YG.mods.ybx._set6(rk, P6), [rk, P6]); await go(); await clk('[data-ybs6go]');
  const s3 = await S();
  ok('S1', s3.S6[rk] && Object.keys(s3.S6[rk].p).length === 6 && s3.spent === s1.spent, '스코어 6 제출 (코인 안 씀) · ' + Object.keys((s3.S6[rk] || {}).p || {}).length + '경기');

  // ── kick-off ──
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 0.35, start: 1, date: '2027-10-20', others: 1, opp: OPP, patch: { next: nx('2027-10-20', OPP), roundFx: R1 } });
  let ad = null; for (let k = 0; k < 30; k++) { await sleep(1000); ad = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), s = YG.shop.__x.shop(); const B = s.ybB && s.ybB[YG.mods.ybx._ck()]; return { id: B && B.id, cid: C && C.id }; }); if (ad.id && ad.id === ad.cid) break; }
  ok('A1', ad && ad.id === ad.cid && !/^pre/.test(ad.id || ''), '킥오프 → 조합이 이 경기 장으로 ' + JSON.stringify(ad));
  const lk = await p.evaluate(() => { const six = document.querySelector('.ybq .ybx-6'); return six ? !six.querySelector('[data-ybs6]') : true; });
  ok('S2', lk, '경기가 시작되면 스코어 6은 못 고쳐요');
  // ⚡ next goal: wait for the window (a goal or half time), pick one side
  let ngOk = null, sN = null, ngVis = null; for (let k = 0; k < 300; k++) { await sleep(400); const w = await p.evaluate(() => !!YG.mods.ybx._ng()); if (w) { await sleep(1200); ngVis = await p.evaluate(() => { const h = s => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().height) : 0; }; return { mc: h('.gm-ng .ybng-pin'), chat: h('[data-fc] .fc-pxpin .ybng-pin'), hero: document.body.classList.contains('sbhero') }; }); const pre = await S(); if (SD) try { await sleep(500); await (await p.$('.card.fc')).screenshot({ path: path.join(SD, 'ybx-ng-pin.png') }); } catch (e) { } for (let j = 0; j < 15 && ngOk !== 'ok'; j++) { await sleep(300); ngOk = await p.evaluate(() => { const x = document.querySelector('.fc-pxpin [data-ybng="u"]'); if (!x) return 'nobtn'; window.__ngRows = !!document.querySelector('.fc-rows [data-ybng]'); x.click(); return 'ok'; }); } await sleep(400); sN = { pre, post: await S(), pin: await p.evaluate(() => { const e = document.querySelector('.fc-pxpin .ybng-pin'); return { t: e ? e.textContent : '', rows: window.__ngRows }; }) }; break; } }
  if (ngOk !== 'ok') console.log('dbg', await p.evaluate(() => { const C = YG.mods.fanchat._debug(); return JSON.stringify({ t: C.ngTot, ht: C.ngHT, w: C.ngW, sn: C.snap && [C.snap.min, C.snap.us, C.snap.ts], over: C.over, now: Date.now() }); }));
  ok('N1', ngOk === 'ok' && sN && sN.post.N && sN.post.spent - sN.pre.spent === sN.post.N.amt, '⚡ 다음 골은? 30초 창 · 한 번 걸기 ' + JSON.stringify(sN && sN.post.N && { side: sN.post.N.side, o: sN.post.N.o, amt: sN.post.N.amt }));
  if (SD) try { await p.evaluate(() => { const t = document.querySelector('.card.fc [data-fctab="don"]'); if (t) t.click(); }); await sleep(500); await (await p.$('.card.fc')).screenshot({ path: path.join(SD, 'ybx-live-don.png') }); await p.evaluate(() => { const t = document.querySelector('.card.fc [data-fctab="chat"]') || document.querySelector('.card.fc [data-fctab]'); if (t) t.click(); }); } catch (e) { }
  ok('N0', ngVis && (ngVis.mc > 20 || ngVis.chat > 20), '⚡ 칸이 매치센터 어딘가에 보임 (Fable: 큰 점수판에서 사라졌었음) ' + JSON.stringify(ngVis));
  ok('N1b', sN && sN.pin && /감독님/.test(sN.pin.t) && sN.pin.rows === false, '⚡ 칸은 채팅 위 고정 자리 (흐르는 채팅 줄엔 버튼 없음) · ' + JSON.stringify(sN && sN.pin));
  const dbl = await p.evaluate(() => { const x = document.querySelector('[data-ybng="t"]'); if (x) x.click(); const s = YG.shop.__x.shop(), N = s.ybN && s.ybN[YG.mods.ybx._ck()]; return N && N.side; });
  ok('N2', dbl === 'u', '한 판에 한 번만 (두 번째 클릭은 안 들어가요)');
  let fin = null; for (let k = 0; k < 90; k++) { await sleep(1000); fin = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), s = YG.shop.__x.shop(); const k = YG.mods.ybx._ck(); return { over: !!(C && C.over), settled: !!(C && C.settled), us: C && C.snap && C.snap.us, ts: C && C.snap && C.snap.ts, B: s.ybB && s.ybB[k], N: s.ybN && s.ybN[k] }; }); if (fin.over && fin.settled && fin.B && fin.B.done) break; }
  const s4 = await S(), Bf = s4.B || {}, us = +fin.us || 0, ts = +fin.ts || 0, exp = us > ts && us + ts >= 3 ? 'w' : 'l';
  ok('B5', Bf.done && Bf.res === exp && Bf.sc === us + '-' + ts, '조합 판정 = 우리 경기 ' + us + '-' + ts + ' → ' + Bf.res + (Bf.res === 'w' ? ' +' + Bf.win / 1000 : ''));
  ok('B6', exp === 'w' ? s4.earned - s3.earned >= Bf.win && s4.spent <= s3.spent - 10000 + (sN && sN.post.N ? sN.post.N.amt : 0) : s4.spent >= s3.spent, '돈: ' + (exp === 'w' ? '건 돈 돌려받고 딴 건 지갑으로' : '건 돈은 그대로 쓴 돈'));
  ok('N3', !s4.N && s4.X && Object.values(s4.X).some(x => x.n && x.n[0] === 1), '⚡ 다음 골 정산 끝 · 기록 ' + JSON.stringify(Object.values(s4.X)[0] || {}));
  const yr = await p.evaluate(() => (YG.fcYbNext({ date: '2027-10-20' }) || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' '));
  ok('R1', /조합 2개.*적중/.test(yr) && /⚡ 다음 골/.test(yr), '경기 결과 창 YagoBet 줄: ' + yr);
  const ours = s4.S6[rk] && s4.S6[rk].res && s4.S6[rk].res[R6.g[0].h + '|' + R6.g[0].a];
  ok('S3', ours && ours[0] === us && ours[1] === ts, '스코어 6 · 우리 경기 결과는 경기에서 ' + JSON.stringify(ours));
  // replay: a settled match shown again never pays twice
  const rp = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), s0 = YG.shop.__x.shop().earned; C.rep = 1; try { YG.mods.ybx.settle(C.snap); } catch (e) { } C.rep = 0; return YG.shop.__x.shop().earned - s0; });
  ok('R0', rp === 0, '다시 보기는 정산 안 해요 (+' + rp + ')');

  // ── the rest of the round from FM's list, off-match ──
  const live = { [T[0] + '|' + T[6]]: [1, 1], [T[1] + '|' + T[9]]: [1, 0], [T[2] + '|' + T[11]]: [0, 2] };
  const R1r = fx('2027-10-20', R1P.map(([h, a]) => { const r = live[h + '|' + a] || (h === T[3] ? [2, 2] : [0, 1]); return [h, a, r[0], r[1]]; }).concat([[ME, OPP, us, ts]]));
  ctl({ mode: 'idle', date: '2027-10-21', patch: { next: nx('2027-10-27', T[8]), roundFx: R1r } }); await sleep(6000);
  const s5 = await S(), P = s5.S6[rk] || {}; let pts = 0; R6.g.forEach(x => { const k = x.h + '|' + x.a, pr = P6[k], r = (P.res || {})[k]; if (!r) return; if (pr[0] === r[0] && pr[1] === r[1]) pts += 5; else if (Math.sign(pr[0] - pr[1]) === Math.sign(r[0] - r[1])) pts += 2; });
  ok('S4', P.done && P.pts === pts && Object.keys(P.res || {}).length === 6, '스코어 6 정산 · ' + P.pts + '점 (정확 ' + P.ex + ' · 결과 ' + P.rs + ')');
  const lg = Object.values(s5.L)[0];
  ok('S5', lg && lg.n === 1 && lg.me === pts && Object.keys(lg.fans || {}).length === 8, '팬 8명과 시즌 순위표 · 나 ' + (lg && lg.me) + '점');
  ok('S6', (await p.evaluate(() => YG.__notes.filter(x => /스코어 6/.test(x)).length)) === 1, '🔔 한 줄');

  // ── round 2: jackpot off-match + 🛟 one miss of four ──
  const R2P = [[T[0], T[1]], [T[2], T[3]], [T[4], T[5]], [T[6], T[7]], [T[9], T[10]]], R2 = fx('2027-10-27', R2P.concat([[ME, T[8]]]));
  // rb-live-v1 (6.0.19): the mock's live→idle switch drops the data version (a DLL re-bind look-alike), so the finished 10/20 match is now
  // kept as 'just played' until FM files its report — which this mock never does. Days later in real FM the report is long in; let it go here.
  await p.evaluate(() => { YG.state.mcSeenLive = null; YG.state.mcFinal = null; });
  ctl({ mode: 'idle', date: '2027-10-25', patch: { next: nx('2027-10-27', T[8]), roundFx: R2 } }); await sleep(5000); await go();
  const res2 = {}; R2P.forEach(([h, a], i) => { res2[h + '|' + a] = [i % 3, (i + 1) % 2]; }); res2[ME + '|' + T[8]] = [3, 0];
  await p.evaluate(([P]) => YG.mods.ybx._set6('2027-10-27', P), [res2]); await go(); await clk('[data-ybs6go]');
  const keys = await p.evaluate(() => [].map.call(document.querySelectorAll('.ybp .fpt-fx'), r => r.querySelector('[data-ybpp]').getAttribute('data-ybpp').split('#')[0]));
  const rOf = k => { const r = res2[k]; return r[0] > r[1] ? 0 : r[0] === r[1] ? 1 : 2; };
  for (let i = 0; i < 4; i++) await clk('.ybp [data-ybpp="' + keys[i] + '#' + (i === 3 ? (rOf(keys[i]) + 1) % 3 : rOf(keys[i])) + '"]');
  await clk('.ybp [data-ybpa="10000"]'); await clk('.ybp [data-ybpgo]');
  const s6 = await S();
  ok('F0', s6.toto && !s6.toto.done && s6.toto.legs.length === 4 && s6.S6['2027-10-27'], '2라운드: 미리 걸기 4경기 + 스코어 6 제출');
  ctl({ mode: 'idle', date: '2027-10-25', patch: { next: nx('2027-10-27', T[8]), roundFx: R2.map((x, i) => i === 2 ? Object.assign({ lv: 1 }, x) : x) } }); await sleep(4500); await go();
  const lk2 = await p.evaluate(() => { const six = [].filter.call(document.querySelectorAll('.ybq .ybx-6'), b => /라운드 · /.test(b.textContent) && /10\/27/.test(b.textContent))[0]; return six ? { st: !!six.querySelector('[data-ybs6]'), t: /마감/.test(six.textContent) } : null; });
  ok('S7', lk2 && !lk2.st && lk2.t, '한 경기라도 시작하면 스코어 6 마감 ' + JSON.stringify(lk2));
  const R2r = fx('2027-10-27', R2P.map(([h, a]) => [h, a].concat(res2[h + '|' + a])).concat([[ME, T[8], 3, 0]]));
  const e0 = s6.earned; const R3 = fx('2027-11-03', [[T[0], T[2]], [T[1], T[3]], [T[4], T[6]]]); ctl({ mode: 'idle', date: '2027-10-28', patch: { next: nx('2027-11-03', T[9]), roundFx: R2r.concat(R3) } }); await sleep(6500);
  const s7 = await S(), P2 = s7.S6['2027-10-27'] || {};
  ok('J1', P2.done && P2.jack && P2.ex === 6 && s7.earned - e0 >= 5000000, '6개 다 정확 → 🎉 잭팟 +5,000 지갑으로 (번 돈 +' + (s7.earned - e0) / 1000 + ')');
  const ck = Object.keys(s7.Fx)[0];
  ok('F1', s7.toto && s7.toto.res === 'l' && s7.toto.fx === 1 && ck && s7.Fx[ck] === 1, '🛟 4경기 중 하나만 빗나감 → 무료 한 장 ' + JSON.stringify({ res: s7.toto && s7.toto.res, fx: s7.Fx }));
  await go(); const fr = await p.evaluate(() => { const x = document.querySelector('.ybp .fpt-fr'); return x ? x.textContent : ''; });
  ok('F2', /무료/.test(fr) && /\+1/.test(fr), '무료 칩에 🛟 한 장 더: "' + fr + '"');
  ok('F3', (await p.evaluate(() => YG.__notes.filter(x => /🛟/.test(x)).length)) === 1, '🔔 빗나감 줄에 🛟');

  // ── a builder for a match that never gets read → void, all back ──
  await clk('[data-ybxb="R#d"]'); await clk('[data-ybxb="G#u"]'); await clk('[data-ybxba="10000"]'); await clk('[data-ybxbgo]');
  const s8 = await S(); ctl({ mode: 'idle', date: '2027-11-05', patch: { next: nx('2027-11-10', T[10]), roundFx: [] } }); await sleep(6000);
  const s9 = await S();
  ok('V1', s8.B && s8.B.id === 'pre|2027-11-03' && s9.B.res === 'v' && s9.spent === s8.spent - 10000, '못 읽은 경기 조합 → 다 돌려받음 (' + (s9.B && s9.B.res) + ')');

  // ── 예측 off with an open builder → back ──
  await go(); await clk('[data-ybxb="R#w"]'); await clk('[data-ybxb="CS#n"]'); await clk('[data-ybxba="10000"]'); await clk('[data-ybxbgo]');
  const sa = await S();
  await p.evaluate(() => { const x = document.createElement('button'); x.setAttribute('data-fcset', 'pred'); x.setAttribute('data-fcval', 'false'); document.body.appendChild(x); x.click(); x.remove(); }); await sleep(600);
  const sb = await S(), hid = await p.evaluate(() => !document.querySelector('.ybq'));
  ok('O1', sa.B && !sa.B.done && sb.B.res === 'x' && sb.spent === sa.spent - 10000 && hid, '예측 끄면 조합 코인 돌려받고 카드 숨김');
  await p.evaluate(() => { const x = document.createElement('button'); x.setAttribute('data-fcset', 'pred'); x.setAttribute('data-fcval', 'true'); document.body.appendChild(x); x.click(); x.remove(); }); await sleep(400);

  // ── a slip that took a match id but that match never settled (app closed before full time) → back the next day ──
  await go(); await clk('[data-ybxb="R#w"]'); await clk('[data-ybxb="CS#n"]'); await clk('[data-ybxba="10000"]'); await clk('[data-ybxbgo]');
  const st0 = await S(); await p.evaluate(() => { const X = YG.shop.__x, s = X.shop(), B = s.ybB[YG.mods.ybx._ck()]; B.id = '2027-11-04|a|b'; B.day = '2027-11-04'; X.save(); });
  ctl({ mode: 'idle', date: '2027-11-08', patch: { next: nx('2027-11-10', T[10]), roundFx: [] } }); await sleep(7000);
  const st1 = await S();
  ok('V2', st0.B && st1.B.res === 'v' && st1.spent === st0.spent - 10000, '경기 id를 받은 조합이 끝까지 정산 안 되고 FM 결과도 없으면 사흘 뒤 돌려받음 (' + (st1.B && st1.B.res) + ')');
  // ── closing 야고비 before full time doesn't cancel it: FM's result settles it ──
  await go(); await clk('[data-ybxb="R#w"]'); await clk('[data-ybxb="CS#n"]'); await clk('[data-ybxba="10000"]'); await clk('[data-ybxbgo]');
  const rc0 = await S(); await p.evaluate(() => { YG.__notes = []; });
  ctl({ mode: 'idle', date: '2027-11-11', patch: { next: nx('2027-11-17', T[13]), roundFx: [], recent: [{ date: '2027-11-10', comp: '프리미어 리그', opp: T[10], home: true, league: true, res: 'W', gf: 2, ga: 1 }] } }); await sleep(7000);
  const rc1 = await S(), rn = await p.evaluate(() => YG.__notes.filter(x => /조합/.test(x)));
  ok('V3', rc0.B && rc0.B.id === 'pre|2027-11-10' && rc1.B.res === 'w' && rc1.earned - rc0.earned >= rc1.B.win && rn.length === 1, '야고비 없이 끝난 경기도 FM 결과로 정산 (' + (rc1.B && rc1.B.res + ' ' + rc1.B.sc) + ') · 🔔 ' + rn[0]);
  // ── floor: below 300 with nothing open → 300, once a game day ──
  await p.evaluate(() => { const X = YG.shop.__x, s = X.shop(); s.spent = Math.max(0, s.earned - 120000); X.save(); });
  ctl({ mode: 'idle', date: '2027-11-12', patch: { next: nx('2027-11-17', T[13]), roundFx: [] } }); await sleep(5000);
  const f1 = await p.evaluate(() => YG.shop.__x.wallet());
  await p.evaluate(() => { const X = YG.shop.__x, s = X.shop(); s.spent += 100000; X.save(); }); ctl({ mode: 'idle', date: '2027-11-12', patch: { next: nx('2027-11-17', T[13]), roundFx: [] } }); await sleep(4000);
  const f2 = await p.evaluate(() => YG.shop.__x.wallet());
  ok('L1', f1 === 300000 && f2 === 200000, '바닥: 300 아래면 300으로 · 같은 날 두 번은 안 채움 (' + f1 / 1000 + ' → ' + f2 / 1000 + ')');

  ok('Z', !errs.length, 'page errors ' + errs.length + (errs.length ? ': ' + errs.slice(0, 2).join(' / ') : ''));
  await b.close(); console.log((pass === n ? '✅' : '❌') + ' ybx ' + pass + '/' + n); process.exit(pass === n ? 0 : 1);
})().catch(e => { console.log('❌ crash ' + e); process.exit(1); });
