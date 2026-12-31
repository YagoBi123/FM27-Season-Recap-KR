// 🗓 YagoBet 이번 라운드 미리 걸기 (ybp-v1, jacob 12-12 card A + '저 창을 키워서 추가'): d.roundFx (DLL: every team's fixture list) → a slip in
// 매치센터 before kick-off · cancel = all back · the match-day programme shows the same card under its blocks · our kick-off takes it over
// (live scores, T0–T6 1-1 · T1–T9 1-0 · T2–T11 0-2) · a second round settles OFF-match from roundFx results (🔔 one line).
// usage: node ybp_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27497), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ybp-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const SD = process.env.YB_SHOTS || '';
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
const B = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8')), T = B.table.filter(r => !r.mine).map(r => r.team);
let bump = 0; const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ bump: ++bump }, o)));
const nx = (dt, opp) => [{ date: dt, comp: '프리미어 리그', opp: opp, home: true, league: true }];
const R1 = [[T[0], T[6]], [T[1], T[9]], [T[2], T[11]]].map(([h, a]) => ({ d: '2027-10-20', h, a, r: false }));
ctl({ mode: 'idle', date: '2027-10-19', patch: { next: nx('2027-10-20', '밀월'), roundFx: R1 } });
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { env: {...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('v52')}, windowsHide:true, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); localStorage.setItem('yagobi.tempo', 'fast'); } catch (e) { } });
  await p.goto('http://127.0.0.1:' + PORT + '/');
  await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data && YG.mods.fanchat && YG.mods.fanchat.ybPre, null, { timeout: 60000 }).catch(() => { });
  await p.evaluate(() => { YG.__notes = []; const o = YG.onNote; YG.onNote = function (i, t, x, v) { YG.__notes.push(i + ' ' + t + ' | ' + x); try { return o && o.apply(this, arguments); } catch (e) { } }; YG.shop.__x.ensure(); });
  const go = async () => { await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); try { YG.rerender && YG.rerender(); } catch (e) { } }); await sleep(900); await p.evaluate(() => { const y = document.querySelector('#view-game [data-gx="yb"]'); if (y && !y.classList.contains('on')) y.click(); }); await sleep(300); };   // yb-door-v1: YagoBet lives in 매치센터 › 🎫 YagoBet
  await go(); await p.waitForSelector('.ybp', { timeout: 15000 }).catch(() => { });
  const c0 = await p.evaluate(() => ({ n: document.querySelectorAll('.ybp .fpt-fx').length, t: (document.querySelector('.ybp') || {}).textContent || '' }));
  ok('P0', c0.n === 3 && /이번 라운드 미리 걸기/.test(c0.t), '매치센터 카드 · 이번 라운드 ' + c0.n + '경기');
  if (SD) try { await (await p.$('.ybp')).screenshot({ path: path.join(SD, 'ybp-pick.png') }); } catch (e) { }
  const clk = async sel => { await p.evaluate(s => { const x = document.querySelector('.ybp ' + s); if (x) x.click(); }, sel); await sleep(200); };
  const pick = async () => { const keys = await p.evaluate(() => [].map.call(document.querySelectorAll('.ybp .fpt-fx'), r => r.querySelector('[data-ybpp]').getAttribute('data-ybpp').split('#')[0]));
    for (const [i, k] of [[0, 1], [1, 0], [2, 2]]) await clk('[data-ybpp="' + keys[i] + '#' + k + '"]'); await clk('[data-ybpa="10000"]'); await clk('[data-ybpgo]'); await sleep(400); };
  const w0 = await p.evaluate(() => YG.shop.wallet()); await pick();
  let s1 = await p.evaluate(() => ({ T: YG.fcToto(), w: YG.shop.wallet(), f: Object.keys(localStorage).filter(k => k.indexOf('yagobi.ybpend.') === 0).map(k => localStorage.getItem(k)).join(''), x: !!document.querySelector('.ybp [data-ybpx]') }));
  ok('P1', s1.T && s1.T.pre === '2027-10-20' && /^pre\|/.test(s1.T.id) && s1.T.legs.length === 3 && w0 - s1.w === 10 && s1.f && s1.x, '미리 건 장 · 25 Y · 취소 버튼 ' + JSON.stringify({ id: s1.T && s1.T.id, odds: s1.T && s1.T.odds, w0, w: s1.w }));
  await clk('[data-ybpx]'); const x1 = await p.evaluate(() => ({ T: YG.fcToto(), w: YG.shop.wallet(), f: Object.keys(localStorage).filter(k => k.indexOf('yagobi.ybpend.') === 0).map(k => localStorage.getItem(k)).join(''), list: document.querySelectorAll('.ybp .fpt-fx').length }));
  ok('X1', x1.T.res === 'x' && x1.w === w0 && !x1.f && x1.list === 3, '킥오프 전 취소 → 다 돌려받고 다시 고를 수 있어요 ' + JSON.stringify({ res: x1.T.res, w: x1.w }));
  await pick(); s1 = await p.evaluate(() => ({ T: YG.fcToto(), w: YG.shop.wallet() }));
  // match day: the programme gets the card under every block it already has
  ctl({ mode: 'idle', date: '2027-10-20', patch: { next: nx('2027-10-20', '밀월'), roundFx: R1 } }); await sleep(4500);
  const mp = await p.evaluate(() => new Promise(r => YG.loadMod('matchday', () => { try { YG.mods.matchday.program(YG.state.data); } catch (e) { } setTimeout(() => { const el = document.querySelector('#md-prog'); r({ on: !!el, ybp: !(el && el.querySelector('.mp-ybp, .mp-ybs .ybp')), secs: el ? el.querySelectorAll('.mp-l .mpk-p').length : 0, slip: !!el }); }, 400); })));
  ok('M1', mp.on && mp.ybp && mp.secs >= 5 && mp.slip, '경기 날 한 장 · 킥오프 포스터 칸 5개 이상 (kick-poster-v1) · 다른 경기 미리 걸기는 매치센터에만 (jacob: 경기 날 창엔 우리 경기만) ' + JSON.stringify(mp));
  if (SD) try { await (await p.$('#md-prog .mp')).screenshot({ path: path.join(SD, 'ybp-matchday.png') }); } catch (e) { }
  await p.evaluate(() => { const el = document.querySelector('#md-prog'); if (el) el.remove(); });
  // kick-off: the slip becomes this match's slip, the live list fills it
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 0.35, start: 1, date: '2027-10-20', others: 1, patch: { next: nx('2027-10-20', '밀월'), roundFx: R1 } });
  let ad = null; for (let k = 0; k < 30; k++) { await sleep(1000); ad = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), t = YG.fcToto(); return { id: t && t.id, cid: C && C.id }; }); if (ad.id && ad.id === ad.cid) break; }
  ok('L1', ad && ad.id === ad.cid && !/^pre/.test(ad.id), '킥오프 → 이 경기 장으로 이어받음 ' + JSON.stringify(ad));
  let TL = null; for (let k = 0; k < 70; k++) { await sleep(1500); TL = await p.evaluate(() => YG.fcToto()); if (TL && TL.done) break; }
  ok('L2', TL && TL.done && TL.res === 'w' && TL.win > 0 && TL.pre, '경기 중 점수로 적중 → 🏺 ' + JSON.stringify(TL && { res: TL.res, win: TL.win, sc: TL.legs.map(l => l.sc) }));
  // round 2: placed before, our match not watched here, results come from roundFx off-match
  const R2 = [[T[3], T[4]], [T[5], T[7]]].map(([h, a]) => ({ d: '2027-10-24', h, a, r: false }));
  ctl({ mode: 'idle', date: '2027-10-23', patch: { next: nx('2027-10-24', '본머스'), roundFx: R2 } }); await sleep(4500); await go(); await p.waitForSelector('.ybp [data-ybpp]', { timeout: 15000 }).catch(() => { });
  const keys2 = await p.evaluate(() => [].map.call(document.querySelectorAll('.ybp .fpt-fx'), r => r.querySelector('[data-ybpp]').getAttribute('data-ybpp').split('#')[0]));
  await clk('[data-ybpp="' + keys2[0] + '#0"]'); await clk('[data-ybpp="' + keys2[1] + '#2"]'); await clk('[data-ybpa="10000"]'); await clk('[data-ybpgo]'); await sleep(300);
  const t2 = await p.evaluate(() => YG.fcToto());
  ok('R1', t2 && t2.pre === '2027-10-24' && t2.legs.length === 2 && !t2.done, '2라운드 미리 건 장 ' + JSON.stringify(t2 && { id: t2.id, legs: t2.legs.length }));
  await p.evaluate(() => { YG.__notes = []; });
  const R2d = R2.map((x, i) => Object.assign({}, x, { r: true, hs: i ? 0 : 2, as: i ? 1 : 0 }));
  ctl({ mode: 'idle', date: '2027-10-25', patch: { next: nx('2027-10-31', '풀럼'), roundFx: R2d } });
  let t3 = null; for (let k = 0; k < 20; k++) { await sleep(1000); t3 = await p.evaluate(() => ({ T: YG.fcToto(), notes: YG.__notes.slice(), f: Object.keys(localStorage).filter(k => k.indexOf('yagobi.ybpend.') === 0).map(k => localStorage.getItem(k)).join(''), log: YG.ybet.log().length })); if (t3.T && t3.T.done) break; }
  ok('R2', t3.T.done && t3.T.res === 'w' && t3.T.legs.map(l => l.sc).join() === '2-0,0-1' && !t3.f && t3.log >= 2, '경기 밖에서 라운드 결과로 정산 ' + JSON.stringify({ res: t3.T.res, sc: t3.T.legs.map(l => l.sc), win: t3.T.win }));
  ok('R3', t3.notes.filter(x => /YagoBet 적중/.test(x)).length === 1, '🔔 한 줄 ' + JSON.stringify(t3.notes));
  await go(); const c4 = await p.evaluate(() => ((document.querySelector('.ybp') || {}).textContent || '').replace(/\s+/g, ' ').slice(0, 120));
  ok('R4', /미리 건 장/.test(c4) && /적중/.test(c4), '매치센터에 결과가 며칠 보여요 · ' + c4);
  ok('Z', !errs.length, 'page errors ' + errs.length + (errs.length ? ' ' + errs.slice(0, 3).join(' | ') : ''));
  console.log('ybp ' + pass + '/' + n); await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})();
