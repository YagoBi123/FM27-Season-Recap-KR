// 🎫 YagoBet 6.0.9: 조기 정산 · 주간 무료 한 장 · 내 기록 카드 · YG.ybet read API · 🎙 팬 이벤트 정하기 (fcevt kick) · 도장 (no coins).
// Mock other grounds (ctl others): T0–T6 1-1 (58' a, 77' h), T1–T9 1-0 (64'), T2–T11 0-2 (20', 70').
// default: 25 Y slip (무 · 승 · 패) → after 25' press 💸 twice → res 'c'; YB_FREE=1: the 🎁 free slip, wallet untouched, 적중 → 🏺.
// usage: node yb_test.js <live dir> [port]
// YB_CUP=1 uses dev/livetest on 28701 instead of the optional perf rig.
if (process.env.YB_CUP === '1') return require('./yb_cup.cjs')(cupDoorsAndRecords);

async function cupDoorsAndRecords(page, assert) {
  await page.evaluate(() => YG.navGo('game'));
  await page.locator('.ym-hero [data-ym-bet]').click();
  await page.locator('.gx-yb [data-ybxb="R#w"]:visible').first().click();
  await page.locator('.gx-yb [data-ybxba="10000"]:visible').first().click();
  await page.locator('.gx-yb [data-ybxbgo]:visible').first().click();
  assert.equal(await page.locator('.gx-yb [data-ybpgo], .gx-yb [data-ybs6go]').count(), 0);
  assert.equal(await page.evaluate(() => !!YG.mods.ybrecord), false, 'records must load on demand');
  await page.evaluate(() => {
    const {F, X, H, d, start, place, click, check, offset} = cup;
    check(F.ybLink(d).includes('data-ybgo') && YG.fcYbNext(d.recent[0]).includes('data-ybgo'), 'cup links');
    const cupGame = d.next[0];
    check(cup.slip()?.amt === 10000 && !cup.slip().done, 'cup slip through 7.x hero');
    d.next = [];
    d.recent = [{...cupGame, res: 'W', gf: 1, ga: 0}];
    d.gameDate = offset(cupGame.date, 1);
    X.tick(d);
    // Repeat with our league slip and an independent two-game toto for the same date.
    const teams = d.table.filter(t => !t.mine).map(t => t.team);
    const g = start('2028-11-04', {league: true, comp: d.division, opp: teams[4]});
    d.roundFx = [0, 2].map(i => ({d: g.date, h: teams[i], a: teams[i + 1], r: false}));
    place('R#l');
    const box = document.body.appendChild(document.createElement('div'));
    box.innerHTML = F.ybHome(d);
    for (const {h, a} of d.roundFx) click(box, '[data-ybpp="' + h + '|' + a + '#0"]');
    click(box, '[data-ybpa="10000"]');
    click(box, '[data-ybpgo]');
    box.remove();
    d.gameDate = offset(g.date, 1);
    d.next = [];
    d.recent.unshift({...g, res: 'W', gf: 2, ga: 1});
    d.roundFx = d.roundFx.map(x => ({...x, r: true, hs: 1, as: 0}));
    F.tick(d);
    const wallet = H.wallet();
    F.tick(d);
    const {all, log} = H.records();
    check(wallet === H.wallet() && log.length === 3 && all.slips === 3 && all.hits === 2 && all.staked === 30,
      'league + cup + toto' + JSON.stringify(all));
    check(log.every(q => q.sea === H.sea() && q.comp && q.day && q.match && q.pick && q.odds > 1), 'missing dimensions');
    check(YG.ybet.log().length === 1 && YG.ybet.season().hits === 1, 'original toto API');
  });
  await page.locator('.gx-yb [data-ybrecord]:visible').first().click();
  const modal = page.locator('#ybrDialog');
  await modal.waitFor();
  const rows = modal.locator('#ybrSlips tbody tr:not(.ybr-reason)');
  for (const [key, n] of [['all', 3], ['our', 2], ['other', 1], ['cup', 1]]) {
    await modal.locator('[data-ybr-filter="' + key + '"]').click();
    assert.equal(await rows.count(), n, key);
  }
  assert.match(await rows.innerText(), /FA컵/);
  await modal.locator('[data-ybr-view="awards"]').click();
  const badges = await modal.locator('.ybr-badges li').count(), ladder = await modal.locator('.ybr-ladder li').count();
  assert.ok(badges >= 10 && badges <= 16 && ladder >= 6 && ladder <= 8);
  await modal.locator('[data-ybr-close]').click();
  await modal.waitFor({state: 'detached'});
}

const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27493), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'yb-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const FREE = process.env.YB_FREE === '1', SD = process.env.YB_SHOTS || '';
const shot = async (sel, f) => { if (!SD) return; try { await (await pageRef.$(sel)).screenshot({ path: path.join(SD, f) }); } catch (e) { } }; let pageRef = null;
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 1.0, start: 1, date: '2027-10-20', others: 1 }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e))); pageRef = p;
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); } catch (e) { } });
  await p.goto('http://127.0.0.1:' + PORT + '/');
  await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }).catch(() => { });
  await p.evaluate(() => { if (YG.navGo) YG.navGo('game'); else document.querySelector('[data-go="game"]')?.click(); });
  await p.waitForFunction(() => !document.body.classList.contains('yg5') || YG.mods.yg5match);
  await p.evaluate(() => { YG.mods.yg5match?.detail(); document.querySelector('[data-lcol2="chat"]:not(.on)')?.click(); });
  await p.waitForSelector('.card.fc[data-fc]', { timeout: 30000 }).catch(() => { });
  await p.evaluate(() => YG.shop.__x.ensure());
  await p.evaluate(() => { const t = document.querySelector('.card.fc [data-fctab="don"]'); if (t) t.click(); }); await sleep(800);
  const clk = async sel => { await p.evaluate(s => { const x = document.querySelector('.card.fc ' + s); if (x) x.click(); }, sel); await sleep(200); };
  // 🎙 팬 이벤트 정하기: a bought 'relay' starts for sure at kick-off and is spent once
  const ev = await p.evaluate(() => { const X = YG.shop.__x3.x3(); X.q.evt = { v: 'relay', at: Date.now() }; const C = YG.mods.fanchat._debug(); C.evd = {}; YG.mods.fanchat._ev('kick', C.snap, YG.state.data);
    return new Promise(r => setTimeout(() => { const C2 = YG.mods.fanchat._debug(), X2 = YG.shop.__x3.x3(); r({ q: !!X2.q.evt, done: X2.done.evt && X2.done.evt.v, sys: C2.msgs.filter(m => m.sys).map(m => String(m.html)).concat(C2.q.filter(x => x.sys).map(x => String(x.tpl))).map(t => t.replace(/<[^>]*>/g, '')).filter(t => /🎙/.test(t)), rl: !!(C2.evd && C2.evd.rlF), q2: C2.q.filter(x => x.don && x.ev).length + C2.msgs.filter(m => m.dq).length }); }, 5500)); });
  ok('E1', !ev.q && ev.done === 'relay' && ev.sys.length === 1 && ev.rl && ev.q2 >= 1, '팬 이벤트 정하기 relay → 바로 시작 · 한 번 씀 ' + JSON.stringify(ev));
  const fr = await p.evaluate(() => !!document.querySelector('.card.fc [data-fcta="free"]'));
  ok('F0', fr, '🎁 무료 한 장 칩이 보여요');
  const keys = await p.evaluate(() => [].map.call(document.querySelectorAll('.card.fc .fpt-fx:has([data-fctp])'), r => r.querySelector('[data-fctp]').getAttribute('data-fctp').split('#')[0]));
  for (const [i, k] of [[0, 1], [1, 0], [2, 2]]) await clk('[data-fctp="' + keys[i] + '#' + k + '"]');
  await clk(FREE ? '[data-fcta="free"]' : '[data-fcta="10000"]');
  const w0 = await p.evaluate(() => YG.shop.wallet());
  await clk('[data-fctgo]'); await sleep(500);
  const t1 = await p.evaluate(() => ({ T: YG.fcToto(), w: YG.shop.wallet(), sp: YG.shop.__x.shop().spent, fr: !!document.querySelector('.card.fc [data-fcta="free"]') }));
  ok('F1', FREE ? t1.T && t1.T.free === 1 && t1.w === w0 : t1.T && !t1.T.free && w0 - t1.w === 10, (FREE ? '무료 슬립: 지갑 그대로 ' : '25 Y 슬립: 지갑 ') + w0 + ' → ' + t1.w + ' ' + JSON.stringify(t1.T && { free: t1.T.free, amt: t1.T.amt, odds: t1.T.odds }));
  let T = null;
  if (!FREE) {   // 💸 조기 정산 once the button shows (our 25'+)
    let cv = 0; for (let k = 0; k < 40; k++) { await sleep(1500); cv = await p.evaluate(() => { const b = document.querySelector('.card.fc [data-fctco]'); return b ? YG.mods.fanchat._ybCo() : 0; }); if (cv) break; }
    // off after the window (our 15'+): the slip is kept, not refunded; on again → the same slip and its 💸
    const flip = v => p.evaluate(v => { const c = document.querySelector('.card.fc') || document.body, x = document.createElement('button'); x.setAttribute('data-fcset', 'pred'); x.setAttribute('data-fcval', v); c.appendChild(x); x.click(); x.remove(); }, v);
    const wk0 = await p.evaluate(() => YG.shop.wallet()); await flip('false'); await sleep(300); const kp = await p.evaluate(() => ({ T: YG.fcToto(), w: YG.shop.wallet() })); await flip('true'); await sleep(1200);
    ok('K1', kp.T && !kp.T.done && kp.w === wk0, '10분 뒤 끄기 → 슬립 그대로 (환불 없음) ' + JSON.stringify({ done: kp.T && kp.T.done, w0: wk0, w: kp.w }));
    await shot('.card.fc .fpt-box', 'yb-cashout.png');
    const w1 = await p.evaluate(() => YG.shop.wallet());
    await clk('[data-fctco]'); const mid = await p.evaluate(() => ({ arm: !!document.querySelector('.card.fc .fpt-co.arm'), done: YG.fcToto().done })); await clk('[data-fctco]'); await sleep(400);
    T = await p.evaluate(() => YG.fcToto()); const w2 = await p.evaluate(() => YG.shop.wallet());
    ok('C1', cv > 0 && mid.arm && !mid.done && T.done && T.res === 'c' && T.co > 0, '💸 두 번 눌러야 멈춤 · ' + JSON.stringify({ cv, mid, res: T.res, co: T.co, win: T.win }));
    ok('C2', w2 - w1 === Math.round(Math.min(T.co, T.amt) / 1000), '건 돈 쪽은 지갑으로, 넘는 건 🏺 · 지갑 ' + w1 + ' → ' + w2);
  } else { for (let k = 0; k < 90; k++) { await sleep(2000); T = await p.evaluate(() => YG.fcToto()); if (T && T.done) break; }
    ok('C1', T && T.done && T.res === 'w' && T.win > 0, '무료 한 장 적중 → 🏺 ' + JSON.stringify(T && { res: T.res, win: T.win }));
    const sp = await p.evaluate(() => YG.shop.__x.shop().spent); ok('C2', sp === t1.sp, '무료라 쓴 코인 그대로 ' + t1.sp + ' → ' + sp); }
  await sleep(600);
  const api = await p.evaluate(() => { const S = YG.ybet.season(), L = YG.ybet.log(), k = L[0] && (L[0].id + '|' + L[0].at), sl = k ? YG.ybet.slip(null, k) : null; return { S, n: L.length, res: L[0] && L[0].res, free: L[0] && L[0].free, sl: !!sl, pin: k ? YG.ybet.pin(k) : false, pinned: Object.keys(YG.shop.__x.shop().ttPin || {}).length }; });
  ok('A1', api.n === 1 && api.S.slips === 1 && api.sl && api.pin && api.pinned === 1 && api.res === (FREE ? 'w' : 'c'), 'YG.ybet season/log/slip/pin ' + JSON.stringify(api));
  ok('A2', FREE ? api.S.staked === 0 && api.S.net > 0 : api.S.staked === 10, '손익 계산 ' + JSON.stringify(api.S));
  await p.evaluate(() => { const C = YG.mods.fanchat._debug(); C.tab = 'don'; }); await sleep(1500);
  const rec = await p.evaluate(() => { const x = document.querySelector('.card.fc .yb-box'); return x ? x.textContent.replace(/\s+/g, ' ') : 'none · tab ' + YG.mods.fanchat._debug().tab + ' · log ' + YG.shop.__x.shop().ttLog.length + ' · ' + YG.mods.fanchat._ybRec().slice(0, 80); });
  const hid1 = await p.evaluate(() => !document.querySelector('.card.fc .yb-box'));
  const rec3 = await p.evaluate(() => { const s = YG.shop.__x.shop(), q = s.ttLog[0]; s.ttLog.push(Object.assign({}, q, { at: 1, res: 'l', win: 0 }), Object.assign({}, q, { at: 2, res: 'w', win: 50000, free: 0 })); const h = YG.mods.fanchat._ybRec(); const d = document.createElement('div'); d.innerHTML = h; return d.textContent.replace(/\s+/g, ' '); });
  await shot('.card.fc .yb-box', FREE ? 'yb-rec-free.png' : 'yb-rec.png'); await shot('.card.fc .fpt-box', FREE ? 'yb-slip-hit.png' : 'yb-slip-co.png');
  if (SD) { await p.evaluate(() => new Promise(r => YG.loadMod ? YG.loadMod('ycoinlog', r) : r())); await p.evaluate(() => YG.mods.ycoinlog && YG.mods.ycoinlog.open()); await sleep(300); await shot('#ycl-ov .ycl-c', FREE ? 'yb-log-free.png' : 'yb-log.png'); await p.evaluate(() => YG.mods.ycoinlog && YG.mods.ycoinlog.close()); }
  ok('R1', hid1 && /YagoBet 내 기록/.test(rec3) && /커리어 적중 *\d\/3/.test(rec3), '📒 내 기록 카드: 1장일 땐 숨김 ' + hid1 + ' · 3장: ' + rec3.slice(0, 160));
  const st = await p.evaluate(() => { const A = YG.shop.__x.shop().ach || {}; return { hid: Object.keys(A.hid || {}).filter(k => /^yb/.test(k)), paid: A.paid || 0 }; });
  ok('S1', FREE ? st.hid.indexOf('ybFirst') >= 0 : st.hid.length === 0, '도장 ' + JSON.stringify(st.hid));
  const e0 = await p.evaluate(() => { const s = YG.shop.__x.shop(); return s.earned; }); await p.evaluate(() => YG.mods.fanchat._hid('ybBig')); const e1 = await p.evaluate(() => YG.shop.__x.shop().earned);
  ok('S2', e1 === e0, 'YagoBet 도장은 코인 0 · earned ' + e0 + ' → ' + e1);
  if (FREE) { const dl = await Promise.all([p.waitForEvent('download', { timeout: 8000 }).catch(() => null), clk('[data-fctrc]')]); const d = dl[0]; let sz = 0; if (d) { const f = path.join(RUN, 'r.png'); await d.saveAs(f); sz = fs.statSync(f).size; if (process.env.YB_SHOT) fs.copyFileSync(f, process.env.YB_SHOT); }
    ok('P1', d && /YagoBet-.*\.png$/.test(d.suggestedFilename()) && sz > 5000, '🧾 영수증 PNG ' + (d ? d.suggestedFilename() : '-') + ' ' + sz + ' B'); }
  ok('Z', !errs.length, 'JS 에러 ' + errs.length + (errs.length ? ': ' + errs.slice(0, 2).join(' / ') : ''));
  await b.close(); srv.kill(); console.log((pass === n ? '✅' : '❌') + ' yb ' + pass + '/' + n); process.exit(pass === n ? 0 : 1);
})();
