// node dev/checks/cases/p3_test.js <live directory>   (Playwright Chromium, all requests intercepted)
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { chromium } = require('playwright');
const live = path.resolve(process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live'));
const dev = process.env.P3_DEV || path.resolve(__dirname, '../..');
const base = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('desk'), 'utf8'));
const squad = base.squad.map(p => ({ ...p, loanedOut: false }));
const twin = 'Lee Test';
Object.assign(squad[1], { id: 9901, name: twin, age: 19, pos: 'CB', number: 31, goals: 2 });
Object.assign(squad[2], { id: '9902', name: twin, age: 27, pos: 'ST', number: 10, goals: 12 });
const d = { ...base, squad, phase: 'season', seasonComplete: false, gameDate: '2028-08-12',
  season: '2028/29', career: 'p3|test', version: 32004, liveMatch: {match: {live: false}} };
const key = 'yagobi.notes.' + d.career + '|' + d.club, cmp = 'yagobi.cmp.' + d.career;
const seed = [
  { id: 'one', pid: squad[0].name, text: 'Unique legacy', pin: true },
  { id: 'two', pid: twin, text: 'Unresolved memo', remind: '2028-08-11' },
  { id: 'orphan', pid: twin, playerId: '9988', text: 'Missing ID note' },
  { id: 'plain', text: 'Ordinary note' }
].map(x => ({ date: '2028-08-10', done: false, pin: false, ...x }));
const origin = 'http://127.0.0.1:39146', errors = [];
let count = 0;
function check(ok, title) { assert.ok(ok, title); console.log('PASS P3 ' + (++count) + ' ' + title); }
async function main() {
  const browser = await chromium.launch({ headless: true, ...(process.env.XAI_CHROME ? { executablePath: process.env.XAI_CHROME } : {}) });
  try {
    const pg = await browser.newPage({ viewport: { width: 1600, height: 1000 }, serviceWorkers: 'block' });
    pg.setDefaultTimeout(7500);
    pg.on('pageerror', e => errors.push(e.message));
    await pg.route('**/*', route => {
      const { origin: host, pathname: p } = new URL(route.request().url());
      if (host !== origin) return route.abort();
      if (p === '/api/version') return route.fulfill({ json: { version: d.version, report: true, fv: 1 } });
      if (p === '/api/live') return route.fulfill({ json: d });
      if (p.startsWith('/api/')) return route.fulfill({ json: {} });
      if (p.startsWith('/img/')) return route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><rect width="16" height="16" fill="#426ea8"/></svg>'});
      const f = path.join(live, p === '/' ? 'index.html' : path.basename(p));
      return /\.(html|js|css)$/.test(f) && fs.existsSync(f) ?
        route.fulfill({ path: f }) : route.fulfill({ status: 404, body: '' });
    });
    await pg.addInitScript(({ key, cmp, seed, picks }) => {
      localStorage.setItem('yagobi.whatsnew','9.9.9');
      localStorage.setItem('yagobi.v6.tour','1');
      localStorage.setItem('yagobi.v6','1');
      localStorage.setItem('yagobi.uiskin','claude-classic');
      if (!localStorage.getItem(key)) {
        localStorage.setItem(key, JSON.stringify(seed));
        localStorage.setItem(cmp, JSON.stringify(picks));
      }
    }, { key, cmp, seed, picks: ['n' + squad[0].name, 'n' + twin] });
    async function start() {
      await pg.goto(origin + '/');
      await pg.waitForFunction(() => window.YG && YG.state.data?.club && YG.mods.rooms && YG.mods.kit);
      await pg.evaluate(() => {
        document.querySelectorAll('.celebrate,.modal').forEach(el => el.remove());
        YG.state.sqTab = 'list'; YG.navGo('squad@list');
      });
      await pg.waitForSelector('table.squad [data-puid="9902"]');
    }
    const hit = selector => pg.locator(selector).first().evaluate(el => el.click());
    const row = async id => {
      await pg.evaluate(id => {
        const el = document.querySelector('table.squad tr[data-puid="' + id + '"] td');
        if (!el) throw new Error('missing squad row ' + id);
        el.click();
      }, id);
      await pg.waitForSelector('#drawer:not([hidden]) :is(.pd-head, .dp-hero) img[src*="/img/face/' + id + '"]', { state: 'attached' });
    };
    const face = id => pg.locator('#drawer:not([hidden]) :is(.pd-head, .dp-hero) img[src*="/img/face/' + id + '"]').count();
    const body = () => pg.locator('#drawerCard').textContent();
    const read = k => pg.evaluate(k => JSON.parse(localStorage.getItem(k)), k);
    const close = () => hit('#drawerClose');
    const note = async txt => {
      const fold=pg.locator('#drawer details.pw2-memo:not([open]) > summary');
      if(await fold.count())await fold.click();
      await pg.locator('#drawer [data-noteform="pl"] input').fill(txt);
      await hit('#drawer [data-noteform="pl"] button');
    };
    await start();
    await row('9902');
    check(await face('9902') && /27세/.test(await body()), 'second squad row opens its own photo, position and age');
    check(!/Unresolved memo|Missing ID note/.test(await body()), 'ambiguous or obsolete record never attaches by name');
    const old = await read(key);
    check(old[0].pid === seed[0].pid && old[0].pin && old[0].playerId === String(squad[0].id), 'unique note is migrated without losing name or pin');
    check(old[1].pickPlayer && !old[1].playerId && !old[3].playerId, 'ambiguous and ordinary notes remain unbound');
    await note('Only second');
    check((await read(key))[0].playerId === '9902' && /Only second/.test(await body()), 'form submission writes the selected ID and reopens it');
    await hit('[data-pdtab="match"]'); await hit('[data-pdtab="profile"]');
    check(await face('9902') && /Only second/.test(await body()), 'tab redraw keeps ID');
    await hit('#drawer [data-cmpadd]');
    await pg.waitForFunction(() => YG.state.scCmp?.includes('i9902'));
    check((await read(cmp)).join() === 'i' + squad[0].id + ',i9902', 'add before first comparison view preserves unique old pick');
    const backup = await read(cmp + '.p3');
    check(backup.before[1] === 'n' + twin && backup.pending[0] === 'n' + twin, 'legacy comparison saved for rollback and manual choice');
    await close(); await row('9901');
    check(await face('9901') && !/Only second/.test(await body()), 'first namesake has a different note list');
    await note('Only first'); await close();
    await pg.evaluate(twin => YG.openPlayer(twin), twin);
    const choices = await body();
    check(/19세 · CB/.test(choices) && /27세 · ST/.test(choices), 'legacy drawer link offers both ages and positions');
    await hit('[data-pdchoose][data-puid="9902"]');
    check(await face('9902') && !/Only first/.test(await body()), 'explicit choice opens that ID');
    await close();
    await pg.evaluate(() => YG.navGo('diary'));
    await hit('[data-note="two"] [data-pid]');
    check(/메모를 연결/.test(await body()), 'memo opens an explicit owner choice');
    await close();
    check(!(await read(key)).find(n => n.id === 'two').playerId, 'cancel does not assign a note');
    await hit('[data-note="two"] [data-pid]');
    await hit('[data-pdchoose][data-puid="9902"]');
    check(await face('9902') && /Unresolved memo/.test(await body()) && (await read(key)).find(n => n.id === 'two').playerId === '9902', 'only the selected memo is reassigned');
    await close(); await hit('[data-note="orphan"] [data-pid]');
    check(await pg.locator('#drawer[hidden]').count(), 'missing ID does not reopen a namesake');
    // Legacy picks, unresolved IDs and the four-player search are in the squad tab.
    const compare=async()=>{
      await pg.evaluate(()=>YG.navGo('squad@list'));
      await pg.locator('#v6sub [data-v6tab="scout@cmp"]').click();
      await pg.locator('#view-scout .cmp-top [data-cmpq]').waitFor();
    };
    await compare();
    check(await pg.locator('.cmp-pc img[src*="/img/face/9902"]').count() && !(await pg.locator('.cmp-pc img[src*="/img/face/9901"]').count()), 'comparison hero photo uses the second player');
    await hit('[data-cmpold][data-cmpid="i9901"]');
    check((await read(cmp)).join() === 'i' + squad[0].id + ',i9902,i9901' && !(await read(cmp + '.p3')).pending.length, 'both comparison IDs coexist after choosing legacy owner');
    await start(); await row('9902');
    check(/Only second/.test(await body()) && /Unresolved memo/.test(await body()) && !/Only first/.test(await body()), 'restart preserves separated notes');
    await pg.evaluate(() => {
      const d = YG.state.data;
      d.squad.reverse();
      d.squad.find(p => String(p.id) === '9902').name = 'Renamed Striker';
    });
    await hit('[data-pdtab="profile"]');
    check(await face('9902') && /Renamed Striker/.test(await body()) && /Only second/.test(await body()), 'rename and reorder preserve ID');
    await close(); await row('9901');
    check(!/Only second|Unresolved memo|Missing ID note/.test(await body()), 'old ID does not follow the remaining namesake');
    await close();
    await pg.evaluate(() => {
      const d = YG.state.data;
      const twin = d.squad.find(p => String(p.id) === '9901');
      d.scouting = [
        { id: 9990, name: twin.name, pos: 'GK', age: 33, club: 'Town United' },
        { id: 9991, name: twin.name, pos: 'CM', age: 24, club: d.club },
        { id: 9992, name: twin.name, pos: 'CB', age: 24, club: 'Town United' }
      ];
      d.market.arrivals = [{ id: 9992, player: twin.name, club: 'Town United' }];
      YG.state.scM = null;
    });
    await compare();
    const pools = await pg.evaluate(() => {
      const d = YG.state.data;
      return [YG.scModel(d), YG.cmpModel(d)].map(M => M.all.filter(p => /^i999/.test(p.key)).map(p => p.key));
    });
    check(pools[0].length === 0 && pools[1].join() === 'i9990', 'same-name external candidate available only in comparison, signed names excluded');
    await pg.locator('[data-cmpq]').first().fill(twin);
    await hit('[data-cmppick="i9990"]');
    check((await read(cmp)).includes('i9990') && await pg.locator('.cmp-pc img[src*="/img/face/9990"]').count(), 'outside namesake retained by ID in comparison');
    const isolated = await pg.evaluate(() => {
      const d = { ...YG.state.data, career: 'p3|other' };
      const M = YG.cmpModel(d);
      return YG.mods.cmp.picks(d, M, { state: YG.state }).length;
    });
    check(isolated === 0, 'save switch does not carry over picks');
    check(!errors.length, 'no page errors ' + errors.join(' | '));
    console.log('ALL PASS ' + count);
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
