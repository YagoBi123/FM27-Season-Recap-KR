'use strict';
// rank-tale-v1: node dev/checks/cases/ranktale.cjs [live dir]   SHOT=<folder> keeps the pictures, LOOKS=now,note,… the recap looks, VIDEO=<folder> a film.
// The standings chapter of the season recap: the season in a few stops, the rank lines, our scorers. Invented results of a whole league.
const assert = require('node:assert/strict'), path = require('node:path'), { withCase, fixture } = require('./r2_mock.cjs'), { season, CASES } = require('./rankline.cjs');
const live = path.resolve(process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live')), SHOT = process.env.SHOT || '', LOOKS = (process.env.LOOKS || 'now').split(',');
const MAN = '오태린,백시안,마르코 레인,남도겸,이든 콜,강이슬,윤하람,정다온,서준,문가람,한결,유찬'.split(',');
async function run(name, o = {}) {
  const c = { ...CASES[name], ...o.c }, g = season(c.names, c.mine, c.rounds, c.seed, c.power), d = fixture(), me = () => g.T.find(t => t.mine), day = i => new Date(Date.UTC(2027, 7, 5 + i * (o.done ? 6 : 3))).toISOString().slice(0, 10); g.T.forEach(t => { t.zone = c.zone(t.pos); });
  const mine = g.teams.find(t => t[2])[3], date = o.done ? day(c.rounds + 1) : '2027-10-20', sum = {}; let s = 9; const rnd = () => (s = (s * 1103515245 + 12345) % 2147483648) / 2147483648;
  const games = mine.map((x, i) => { const ps = MAN.map((n, k) => ({ n, id: 400 + k, g: 0, a: 0, m: 90, r: 7 })); for (let k = 0; k < x[2]; k++) { const p = ps[[0, 0, 0, 1, 1, 1, 2, 2, 3, 4][Math.floor(rnd() * 10)] + (i < 12 && rnd() < .3 ? 1 : 0)]; p.g++; sum[p.n] = (sum[p.n] || 0) + 1; } return { id: day(i) + '|' + c.names[x[1]], date: day(i), opp: c.names[x[1]], home: i % 2 === 0, gf: x[2], ga: x[3], res: x[2] > x[3] ? 'W' : x[2] < x[3] ? 'L' : 'D', league: true, lg: true, comp: c.div, ps }; });
  Object.assign(d, { club: c.mine, division: c.div, season: '2027/28', gameDate: date, table: g.T, next: [], recent: [], seasonComplete: !!o.done, readyForFinalReview: !!o.done, squad: MAN.map((n, k) => ({ name: n, id: 400 + k, number: k + 1, pos: k ? 'ST (C)' : 'AM (C)', age: 24, apps: 30, minutes: 2000, goals: (sum[n] || 0) + (o.had && !k ? 3 : 0), assists: 2, cond: 95, rating: 7 })), fixtures: games.map(x => ({ d: x.date, o: x.opp, r: x.res, h: x.home, gf: x.gf, ga: x.ga, l: true, c: c.div })) });
  d.status = { ...d.status, played: c.rounds, size: g.T.length, position: me().pos, points: me().points, remaining: Math.max(0, (g.T.length - 1) * 2 - c.rounds) };
  await withCase(live, async ({ url, browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 1000 }, ...(process.env.VIDEO ? { recordVideo: { dir: process.env.VIDEO, size: { width: 1440, height: 1000 } } } : {}) }), page = await ctx.newPage(), errs = []; page.on('pageerror', e => errs.push(String(e)));
    await page.addInitScript(([k, v]) => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); if (!localStorage.getItem(k)) localStorage.setItem(k, v); }, ['yagobi.perf.' + d.career + '|' + d.club + '|' + d.season, JSON.stringify({ fix592: 1, last: 'x', snap: {}, games: o.nolog ? [] : games })]);
    if (process.env.TRACE) await page.addInitScript(() => { const f = window.fetch; window.fetch = function (u) { if (String(u).includes('lab/teams')) console.log('READ', performance.now() | 0, new Error().stack.split('\n').slice(2, 7).join(' | ')); return f.apply(this, arguments); }; }), page.on('console', m => m.text().startsWith('READ') && console.log(m.text()));
    let asked = 0; await page.route('**/api/lab/teams*', r => { asked++; return r.fulfill({ contentType: 'application/json', body: JSON.stringify(o.none ? {} : { c: d.career, div: d.division, season: d.season, date, teams: g.teams }) }); });
    await page.goto(url); await page.waitForFunction(() => window.YG && YG.state.data, null, { timeout: 20000 }); await page.waitForTimeout(500); assert.equal(asked, 0, 'nothing is read before the chapter is opened');
    const show = async look => { await page.evaluate(l => { if (!document.getElementById('t-css')) document.head.insertAdjacentHTML('beforeend', '<style id="t-css">.celebrate,.sy-sum{display:none!important}</style>'); document.querySelectorAll('dialog[open],.np-ov,.sy-sum').forEach(x => x.remove()); YG.state.rvLook = l; YG.state.rvPage = 'table'; const v = document.getElementById('view-review'); if (v) v.removeAttribute('data-sig'); document.querySelector('.mode[data-mode=report]').click(); }, look); };
    await o.body({ page, show, asked: () => asked, games }); assert.deepEqual(errs, []); await ctx.close(); console.log(name, o.tag || '', 'ok');
  }, { data: d, timeout: 100000 });
}
const shot = async (page, sel, file) => { if (SHOT) await page.locator(sel).screenshot({ path: SHOT + '/' + file + '.png' }); };
// Nothing cut, nothing over the edge, nothing wider than its card.
const look = page => page.evaluate(() => { const out = []; for (const id of ['yrt', 'yrl-in', 'yrg']) { const b = document.getElementById(id); if (!b) continue; const B = b.getBoundingClientRect(); if (b.scrollWidth > b.clientWidth + 1) out.push(id + ' too wide'); if (B.right > innerWidth + 1) out.push(id + ' beyond the page');
  for (const e of b.querySelectorAll('h3,p,.y-gm b,.cap,.y-bd b,strong,.hd b,.hd span,button')) { const r = e.getBoundingClientRect(); if (r.width && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline') out.push(id + ' cut: ' + e.textContent); if (r.width && r.right > B.right + 1) out.push(id + ' out: ' + e.textContent); }
  for (const s of b.querySelectorAll('[data-h]>text')) { const r = s.getBoundingClientRect(); if (r.width && r.right > B.right + 1) out.push(id + ' name cut: ' + s.textContent); } } return out; });
async function body({ page, show, asked, name, words }) {
  for (const l of LOOKS) {
    await show(l); await page.waitForSelector('#yrt .y-say h3', { timeout: 15000 }); if (l === LOOKS[0]) assert.ok(asked() <= 2, 'the two reads of the chapter itself, none of ours on top'); await page.waitForTimeout(700);
    if (l !== LOOKS[0]) { if (SHOT) await page.screenshot({ path: SHOT + '/look-' + l + '.png', fullPage: true }); assert.deepEqual(await look(page), [], l); continue; }
    const S = await page.evaluate(() => [...document.querySelectorAll('#yrt .y-seg button')].map(b => b.getAttribute('aria-label'))); console.log(name, S.join(' / ')); words(S, page);
    for (let i = 0; i < S.length; i++) { await page.click('#yrt .y-seg button:nth-child(' + (i + 1) + ')'); await page.waitForTimeout(60); await shot(page, '#yrt', name + '-tale' + i); assert.deepEqual(await look(page), [], name + ' stop ' + i); }
    const go = id => page.locator('#' + id + ' .go'), on = id => go(id).textContent();
    if (await page.$('#yrg')) { await go('yrg').click(); await page.waitForTimeout(400); assert.equal(await on('yrg'), '멈추기'); await go('yrl-in').click(); await page.waitForTimeout(200); assert.notEqual(await on('yrg'), '멈추기', 'one thing moves at a time'); assert.equal(await on('yrl-in'), '멈추기'); await go('yrt').click(); await page.waitForTimeout(200); assert.notEqual(await on('yrl-in'), '멈추기'); assert.equal(await on('yrt'), '멈추기'); await go('yrt').click(); }
    for (const [w, h] of [[2203, 1390], [1920, 1080], [1280, 720], [900, 900], [390, 800]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(350); for (const id of ['yrt', 'yrl-in', 'yrg']) if (await page.$('#' + id)) { await page.evaluate(i => { const r = document.querySelector('#' + i + ' input,#' + i + ' .y-seg button:last-child'); if (r.tagName === 'INPUT') { r.value = r.max; r.dispatchEvent(new Event('input')); } else r.click(); }, id); await shot(page, '#' + id, name + '-' + id + '-' + w); } assert.deepEqual(await look(page), [], name + ' ' + w); }
    await page.setViewportSize({ width: 1440, height: 1000 });
  }
}
module.exports = { run };
if (require.main === module) (async () => {
  const jobs = {
    bham: () => run('bham', { done: true, c: { rounds: 46, seed: 7 }, body: x => body({ ...x, name: 'bham', words(S) { assert.ok(S.length >= 3 && S.length <= 6); } }) }),
    big6: () => run('big6', { done: true, body: x => body({ ...x, name: 'big6', words(S) { assert.match(S.at(-1), /우승/); assert.ok(S.some(t => /1위/.test(t))); } }) }),
    low: () => run('low', { had: 1, body: x => body({ ...x, name: 'low', words(S) { assert.match(S.at(-1), /지금/); } }) }),
    nolog: () => run('low', { nolog: 1, tag: 'nolog', body: async ({ page, show }) => { await show('now'); await page.waitForSelector('#yrt .y-say h3'); assert.equal(await page.$('#yrg'), null, 'no goals on file, no race'); } }),
    none: () => run('low', { none: 1, tag: 'none', body: async ({ page, show }) => { await show('now'); await page.waitForFunction(() => /^순위 변화: /.test(document.querySelector('.race-none')?.textContent || ''), null, { timeout: 15000 }); assert.equal(await page.$('#yrt'), null); } }),
  };
  for (const k of process.env.ONLY ? process.env.ONLY.split(',') : Object.keys(jobs)) await jobs[k]();
})().catch(e => { console.error(e); process.exit(1); });
