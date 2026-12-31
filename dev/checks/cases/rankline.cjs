'use strict';
// rank-line-v1: node dev/checks/cases/rankline.cjs [live dir]   SHOT=<folder> keeps the pictures.
// The button at the foot of the home table, the window it opens, from invented results of a whole league; sizes from a phone to jacob's window.
const assert = require('node:assert/strict'), path = require('node:path'), { withCase, fixture } = require('./r2_mock.cjs');
const live = path.resolve(process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live')), SHOT = process.env.SHOT || '';
const PL = '아스널,맨시티,리버풀,첼시,맨유,토트넘,뉴캐슬,애스턴 빌라,브라이튼,웨스트햄,풀럼,브렌트퍼드,에버턴,본머스,울버햄튼,크리스탈 팰리스,노팅엄 포리스트,리즈,번리,선덜랜드'.split(',');
const CH = '버밍엄 시티,입스위치,사우샘프턴,노리치,레스터,미들즈브러,셰필드 유나이티드,왓퍼드,코번트리,브리스틀 시티,스토크,허더즈필드,블랙번,프레스턴,밀월,QPR,스완지,헐 시티,더비,포츠머스,찰턴,렉섬,옥스퍼드,셰필드 웬즈데이'.split(',');
function season(names, mine, rounds, seed, power) {
  let s = seed; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648, n = names.length, ring = names.map((_, i) => i), R = names.map(() => []);
  for (let r = 0; r < rounds; r++) {
    for (let i = 0; i < n / 2; i++) { const a = ring[i], b = ring[n - 1 - i], g = x => { let v = 0; for (let k = 0; k < 5; k++) if (rnd() < x) v++; return v; }, pa = power(a, r), pb = power(b, r), x = g(clamp(.27 + (pa - pb) * .3)), y = g(clamp(.27 + (pb - pa) * .3)); R[a].push([20270801 + r, b, x, y]); R[b].push([20270801 + r, a, y, x]); }
    ring.splice(1, 0, ring.pop());
  }
  const sum = (L, f) => L.reduce((t, g) => t + f(g), 0), T = names.map((team, i) => { const G = R[i], won = G.filter(g => g[2] > g[3]).length, drawn = G.filter(g => g[2] === g[3]).length, gf = sum(G, g => g[2]), ga = sum(G, g => g[3]); return { team, logo: 100 + i, mine: team === mine, played: rounds, won, drawn, lost: rounds - won - drawn, points: won * 3 + drawn, gf, ga, gd: gf - ga }; });
  T.sort((a, b) => b.points - a.points || b.gd - a.gd || b.gf - a.gf); T.forEach((t, i) => { t.pos = i + 1; });
  return { T, teams: names.map((t, i) => [t, 100 + i, t === mine, R[i].map(g => [g[0], g[1], g[2], g[3]])]) };
}
const clamp = v => Math.max(.04, Math.min(.8, v));
const CASES = {
  big6: { names: PL, mine: '아스널', div: '프리미어리그', rounds: 38, seed: 41, zone: p => p === 1 ? 'champion' : p < 5 ? 'europe' : p > 17 ? 'down' : '', power: (i, r) => (i === 0 ? (r < 9 ? .1 : 1.25) : i < 6 ? .85 - i * .04 : .5 - i * .02) },
  bham: { names: CH, mine: '버밍엄 시티', div: '잉글리시 챔피언십', rounds: 31, seed: 7, zone: p => p < 3 ? 'up' : p < 7 ? 'playoff' : p > 21 ? 'down' : '', power: (i, r) => (i === 0 ? .1 + r * .03 : .75 - i * .025) },
  low: { names: PL, mine: '리즈', div: '프리미어리그', rounds: 24, seed: 12, zone: p => p === 1 ? 'champion' : p < 5 ? 'europe' : p > 17 ? 'down' : '', power: (i, r) => i < 6 ? .8 : .4 - i * .012 },
};
async function run(name, o) {
  const c = CASES[name], g = season(c.names, c.mine, c.rounds, c.seed, c.power), d = fixture(), me = () => g.T.find(t => t.mine); g.T.forEach(t => { t.zone = c.zone(t.pos); });
  Object.assign(d, { club: c.mine, division: c.div, season: '2027/28', gameDate: '2027-10-20', table: g.T, next: [], recent: [] }); d.status = { ...d.status, played: c.rounds, size: g.T.length, position: me().pos, points: me().points, remaining: Math.max(0, (g.T.length - 1) * 2 - c.rounds) };
  await withCase(live, async ({ url, ctl, browser }) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }); await page.addInitScript("localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1');"); const errs = []; page.on('pageerror', e => errs.push(String(e)));
    let asked = 0; await page.route('**/api/lab/teams*', r => { asked++; return r.fulfill({ contentType: 'application/json', body: JSON.stringify(o.none ? {} : { c: d.career, div: d.division, season: d.season, date: '2027-10-20', teams: g.teams }) }); });
    await page.goto(url); await page.waitForSelector('[data-rankline]', { state: 'attached', timeout: 20000 }); await page.evaluate(() => document.querySelectorAll('dialog[open],.np-ov').forEach(x => x.remove()));
    assert.equal(asked, 0, 'nothing is read before somebody asks'); await page.setViewportSize({ width: 1440, height: 900 }); await page.evaluate(() => document.querySelector('[data-rankline]').scrollIntoView({ block: 'center' })); if (SHOT && name === 'bham') await page.screenshot({ path: SHOT + '/button.png' });
    await page.evaluate(() => document.querySelector('[data-rankline]').click());
    if (o.none) { await page.waitForFunction(() => /그릴 수 없어요|빠진 팀/.test(document.querySelector('#yrl .wt')?.textContent), null, { timeout: 14000 }); await page.keyboard.press('Escape'); assert.equal(await page.$('#yrl'), null); return; }
    await page.waitForSelector('#yrl .go'); assert.equal(asked, 1);
    const see = () => page.evaluate(() => { const q = s => document.querySelector('#yrl ' + s); return { rd: q('.rd').textContent, cap: q('.cap').textContent, btn: q('.go').textContent, heads: document.querySelectorAll('#yrl [data-h]').length, chips: [...document.querySelectorAll('#yrl .chips button')].map(b => b.textContent), w: +q('clipPath rect').getAttribute('width') }; });
    await page.waitForTimeout(1500); const a = await see(); assert.equal(a.btn, '멈추기'); assert.ok(parseInt(a.rd) < c.rounds); assert.equal(a.chips[0], c.mine); assert.equal(a.heads, name === 'low' ? 7 : 6); if (name !== 'bham') assert.ok(['아스널', '맨시티', '리버풀', '첼시', '맨유', '토트넘'].every(t => a.chips.includes(t)), a.chips);
    if (o.play) { const t0 = Date.now(), caps = new Set(); while (Date.now() - t0 < 32000) { const s = await see(); caps.add(s.cap); if (s.btn !== '멈추기') break; await page.waitForTimeout(250); } console.log(name, 'ran', ((Date.now() - t0 + 1500) / 1000).toFixed(1), 's', [...caps].join(' / ')); }
    await page.evaluate(n => { const r = document.querySelector('#yrl .ctl input'); r.value = n; r.oninput(); }, c.rounds); let s = await see(); assert.equal(s.rd, c.rounds + '라운드'); assert.match(s.cap, new RegExp('^' + c.rounds + '라운드까지 ' + me().pos + '위'));
    await page.click('#yrl .all'); assert.equal(await page.$eval('#yrl .all', b => b.getAttribute('aria-pressed')), 'true'); if (SHOT) await page.screenshot({ path: SHOT + '/' + name + '-all.png' }); await page.click('#yrl .all');
    await page.click('#yrl .chips button:nth-child(2)'); if (SHOT && name === 'big6') await page.screenshot({ path: SHOT + '/' + name + '-one.png' }); await page.click('#yrl .chips button:nth-child(2)');
    for (const [w, h] of [[2203, 1390], [1920, 1080], [1280, 720], [760, 900], [375, 760]]) {
      await page.setViewportSize({ width: w, height: h }); await page.mouse.move(2, 2); await page.waitForTimeout(250);
      const bad = await page.evaluate(() => { const B = document.getElementById('yrl'), b = B.getBoundingClientRect(), out = []; if (B.scrollWidth > B.clientWidth + 1) out.push('wider than the window'); if (b.left < 0 || b.right > innerWidth) out.push('beyond the page'); const sv = B.querySelector('.pl svg').getBoundingClientRect();
        for (const e of B.querySelectorAll('.pl svg text')) { const r = e.getBoundingClientRect(); if (r.width && (r.right > sv.right + 1 || r.left < sv.left - 1 || r.bottom > sv.bottom + 1 || r.top < sv.top - 1)) out.push('cut: ' + e.textContent); }
        const L = [...B.querySelectorAll('[data-h]>text')].map(e => ({ t: e.textContent, r: e.getBoundingClientRect() })); for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const p = L[i].r, q = L[j].r; if (Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 6 && Math.min(p.right, q.right) > Math.max(p.left, q.left)) out.push(L[i].t + ' over ' + L[j].t); }
        for (const e of B.querySelectorAll('.hd b,.hd button,.ctl button,.chips button,.cap')) if (e.scrollWidth > e.clientWidth + 1) out.push('cut: ' + e.textContent); return { out, h: Math.round(b.height), scroll: B.scrollHeight - B.clientHeight }; });
      assert.deepEqual(bad.out, [], name + ' ' + w); if (w > 1000) assert.ok(bad.scroll < 2, name + ' ' + w + ' has to be scrolled ' + bad.scroll); if (SHOT) await page.screenshot({ path: SHOT + '/' + name + '-' + w + '.png' });
    }
    await page.keyboard.press('Escape'); assert.equal(await page.$('#yrl'), null, 'Esc closes it');
    if (name === 'bham') { ctl({ mode: 'live', t0: Date.now() / 1000, speed: 1 }); await page.waitForFunction(() => { const m = YG.state.data.liveMatch.match; return m && m.live && !m.done; }, null, { timeout: 15000 }); await page.evaluate(() => YG.rankLine(YG.state.data)); await page.waitForTimeout(300); assert.equal(await page.$('#yrl'), null, 'never during a match'); }
    assert.deepEqual(errs, []); console.log(name, 'ok');
  }, { data: d, timeout: 80000 });
}
module.exports = { season, CASES, clamp };
if (require.main === module) (async () => { const jobs = { big6: () => run('big6', { play: 1 }), bham: () => run('bham', {}), low: () => run('low', {}), none: () => run('bham', { none: 1 }) }; for (const k of process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(jobs)) await jobs[k](); })().catch(e => { console.error(e); process.exit(1); });
