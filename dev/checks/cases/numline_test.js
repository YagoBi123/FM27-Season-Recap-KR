// Usage: node dev/checks/cases/numline_test.js <live dir> [legacy port, ignored]   NUMLINE_SHOT=<folder> optional
// No installation required. Serve the actual app with synthetic local FM snapshots.
'use strict';
const {withCase} = require('./r2_mock.cjs');
const path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(process.argv[2]);
const shot = process.env.NUMLINE_SHOT, club = '해솔마을 시티', career = 'test-numbers', season = '2028/29';
let tests = 0;
function ok(bool, desc) { assert.ok(bool, desc); console.log('PASS ' + (++tests) + ' ' + desc); }
const nos = [1, 2, 4, 5, 18, 6, 8, 22, 7, 10, 9, 13, 14, 20, 27, 34, 45, 49];
const names = '한 소율|강 민준|강 현우|강 도현|강 준서|강 유준|강 시우|강 서준|강 우빈|한별 하늘빛|강 민재|강 찬영|강 시윤|강 정우|강 다온|강 은호|강 준수|강 승현'.split('|');
const squad = names.map((name, i) => ({ name, id: 101 + i, number: nos[i], apps: 41 - i, assists: i % 8,
  goals: [0, 1, 0, 1, 3, 5, 4, 7, 8, 12, 18, 0, 1, 0, 1, 6, 0, 1][i], rating: +(7.35 - i * .03).toFixed(2),
  pos: ['GK','D (R)','D (C)','D (C)','D (L)','DM','M (C)','M (C)','AM (R)','AM (L)','ST (C)'][i % 11],
  keeper: i === 0, minutes: (41 - i) * 76, age: 24, cond: 95 }));
const sample = { version: 1, career, season, gameDate: '2029-04-29', phase: 'mid', club, color: '#7e2543', manager: '감독',
  division: '별빛 리그', status: { played: 44, won: 23, drawn: 11, lost: 10, size: 24, position: 4, points: 80, goalsFor: 70, goalsAgainst: 43 },
  squad, lineup: squad.slice(0, 11), matches: [], next: [], stats: {}, table: [], recent: [] };
const shirts = { clubs: { [club]: {}, 타구단: { 99: [{ n: '타구단', seas: { '2020': { a: 10 } } }] } } };
const old = { 1: ['강 진우','강 태민'], 7: ['강 강준','강 준영'], 9: ['강 연우','강 나래'], 10: ['강 채원','강 가온'],
  2: ['강 우주','강 서우'], 4: ['강 여진','강 소진'], 5: ['강 혜린','강 은하'], 18: ['강 다은','강 현진'] };
for (const [n, pair] of Object.entries(old)) {
  shirts.clubs[club][n] = pair.map((name, i) => ({ n: name, id: +n * 10 + i, from: i ? '2027/28' : '2026/27',
    seas: { [i ? '2027/28' : '2026/27']: { a: 30 + i, g: +n === 1 ? 0 : (+n > 9 && +n !== 10 ? 2 + i : +n + i), s: +n === 1 ? 0 : 2 } } }));
}
// The app already saw today's holders. No legacy new-number notifications.
squad.forEach(p => {
  const hs = shirts.clubs[club][p.number] ||= [];
  hs.push({ n:p.name, id:p.id, from:season, seas:{ [season]:{ a:p.apps, g:p.goals, s:p.assists } } });
});
const snaps = [{ id: club + '|2025/26', club, season: '2025/26', d: { club, career, season: '2025/26', seasonComplete: true,
  status: { played: 40 }, squad: [{ name: '새봄 가람', number: 10, apps: 27, rating: 6.95, assists: 4, goals: 3 }, { name: '이전 선수', number: 90, apps: 1, goals: 0 }] } }];
withCase(root, async ({browser,url:origin}) => {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
    await page.route(origin + '/api/**', route => {
      const p = new URL(route.request().url()).pathname;
      return route.fulfill({json:p === '/api/version' ? { version: 1 } : p === '/api/live' ? sample : {}});
    });
    page.on('pageerror', e => { errors.push(String(e)); console.error(e); });
    await page.addInitScript(({ career, club, shirts, snaps }) => {
      const put = (name, val) => localStorage.setItem('yagobi.' + name + '.' + career, JSON.stringify(val));
      localStorage.setItem('yagobi.v6','1'); localStorage.setItem('yagobi.v6.tour','1'); localStorage.setItem('yagobi.whatsnew','9.9.9'); localStorage.setItem('yagobi.rc.look','now');
      put('shirts', shirts); put('rvsnaps', snaps);
      put('legend.' + club, { p: { i100: { n: '강 채원', id: 100, s: { '2026/27': [30, 10, 2, 7.22] } } } });
    }, { career, club, shirts, snaps });
    await page.goto(origin + '/'); await page.waitForFunction(() => window.YG && YG.state.data);
    ok(await page.evaluate(() => !YG.mods.numline), 'lazy until the room opens');
    await page.evaluate(() => YG.navGo('club@shirts'));
    await page.waitForSelector('#view-club .shw-t[data-chnum="49"]');
    await page.locator('#view-club .shw-t[data-chnum="49"]').click({ timeout: 5000 });
    ok(await page.evaluate(() => YG.state.view === 'club' && !!document.querySelector('.shw-t.on[data-chnum="49"]')), 'a shirt picks the number and stays (shirt-wall-v1)');
    await page.locator('#view-club [data-chjump]').click({ timeout: 5000 });
    await page.waitForSelector('#view-records.on .nl-row[data-nl="49"][open] .nl-data');
    await page.waitForFunction(() => document.getElementById('numline-css').sheet);
    const row = page.locator('.nl-row[data-nl="49"]');
    const r = await row.boundingBox();
    ok(r && r.y >= 0 && r.y < 720 && await page.locator('.nl-more').evaluate(e => e.open), 'club → open folded number and scroll');
    await page.locator('.nl-more > summary').click(); await page.evaluate(() => YG.navGo('records'));
    const board = page.locator('#view-records .nl-board');
    const initial = await board.evaluate(b => [...b.querySelectorAll(':scope > .nl-row')].map(x => +x.dataset.nl));
    ok(initial.slice(0,4).join() === '1,7,9,10' && initial.length === 11 && initial.includes(22), 'signature numbers and playing XI first, no duplicates');
    const hist = await page.evaluate(() => JSON.parse(localStorage.getItem(YG.careerKey(YG.state.data, 'numline'))));
    const seasons = hist.clubs[club], live = seasons[season][10][0], archive = seasons['2025/26'][10][0];
    ok(Object.keys(hist.clubs).length === 1 && !seasons['2020'], 'club isolation');
    ok(archive.n === '새봄 가람' && archive.r === 6.95 && seasons['2025/26'][90][0].a === 1, 'archived squad with numbers');
    ok(seasons['2026/27'][10][0].r === 7.22 && seasons['2027/28'][10][0].r === null, 'use actual season ratings only');
    ok(live.a === 32 && live.g === 12 && live.s === 1 && live.r === 7.08, 'current totals, assists and FM rating');
    const ten = board.locator('[data-nl="10"]');
    ok(await ten.locator('.nl-cell').count() === 3 && await ten.locator('.nl-data').count() === 4 && (await ten.locator('.nl-active').innerText()).includes('하늘빛'), '3 recent holders + complete list');
    for (const width of [1280, 1920]) {
      await page.setViewportSize({ width, height: width === 1280 ? 720 : 1080 });
      await board.evaluate(b => b.scrollIntoView({block:'start'})); await page.waitForTimeout(350);
      const geom = await board.evaluate(b => ({ w: b.clientWidth, row: Math.max(...[...b.querySelectorAll('.nl-row summary')].map(x => x.scrollWidth - x.clientWidth)),
        right: b.getBoundingClientRect().right, left: b.getBoundingClientRect().left }));
      ok(geom.w > 0 && geom.row <= 1 && geom.left >= 0 && geom.right <= width, 'no overflow ' + width + ' ' + JSON.stringify(geom));
      if (width === 1280 && shot) {
        await page.screenshot({path: path.join(shot,'preview.png')});
        await ten.locator('summary').click(); await ten.evaluate(e => e.scrollIntoView({block:'center'})); await page.waitForTimeout(250);
        await page.screenshot({path: path.join(shot,'preview-detail.png')});
      }
    }
    const checks = await page.evaluate(() => {
      const m = YG.mods.numline, d = YG.state.data;
      const empty = { club: '빈 구단', career: 'empty', season: d.season, squad: [{ name: 'F', number: 0 }, { name:'X', number: 100 }] };
      const x = { ...d, career:'sample-roll', club:'샘플', squad: [{ id: 8888, name: '<img onerror=bad()>', number: 7, apps: 30, goals: 4, assists: 3, rating: 7.3 }] };
      const card = m.card(x), t = document.createElement('div'); t.innerHTML = card;
      m.tick(x, {}); m.tick(x, {}); m.tick({ ...x, squad:[{...x.squad[0], goals:6}] }, {});
      const y = { ...x, season: '2029/30', squad: [{ name:'신인', id: 111, number: 7, apps: 1, goals: 0 }] };
      m.tick(y, {}); m.tick({ ...y, squad: [{ ...y.squad[0], name: '이름 변경' }] }, {});
      const years = JSON.parse(localStorage.getItem(YG.careerKey(x,'numline'))).clubs[x.club];
      const b = { ...y, squad: [{ id: 112, name: '임대 선수', number: 7, apps: 3, goals: 1 }] };
      m.tick(b, {}); m.tick(y, {});
      const shift = JSON.parse(localStorage.getItem(YG.careerKey(y,'numline'))).clubs[y.club][y.season][7];
      const shown = m.card(y);
      return { returned: shift.length === 2 && shift[1].id === 111 && shown.includes('nl-active'),
        exact: m.review({...x, squad:[]}).includes('6골') && m.review({...y, squad:[]}).includes('신인') && !m.review({...y, season:'2030/31', squad:[]}),
        clean: !t.querySelector('img'), nil: !m.card(empty) && !m.review(empty), roll: years[d.season][7].length === 1 && years[d.season][7][0].g === 6 && years[y.season][7].length === 1 && years[y.season][7][0].n === '이름 변경',
        fallback: m.review({ ...d, squad: d.squad.filter(p => +p.number !== 10) }), preferred: m.review(d) };
    });
    ok(checks.clean && checks.nil, 'escaped names and invalid numbers ignored, no empty card');
    ok(checks.roll, 'season rollover + no duplicate on refresh / same id rename');
    ok(checks.returned, 'same-season A → B → A retains the returning holder once');
    ok(checks.exact, 'missing squad fallback never borrows another season');
    ok(checks.preferred.includes('올해의 10번: 한별 하늘빛 · 12골') && checks.fallback.includes('올해의 1번: 한 소율 · 0골'), 'review #10 or most appearances');
    await page.evaluate(() => document.querySelector('.mode[data-mode="report"]').click());
    await page.waitForSelector('#view-review .nl-review', {state:'attached',timeout:5000});
    ok((await page.locator('#view-review .nl-review').textContent()).includes('12골'), 'season recap UI');
    const picker = page.locator('#view-review select[data-yb-season]');
    await picker.selectOption(club+'|2025/26');
    await page.waitForFunction(() => document.querySelector('#view-review .nl-review')?.textContent.includes('새봄 가람'), null, {timeout:5000});
    ok((await page.locator('#view-review .nl-review').textContent()).includes('3골'), 'selected archived season');
    ok(!errors.length, 'no page error ' + errors.join(' '));
    console.log('numline ' + tests + '/' + tests + ' passed');
}).catch(err => { console.error(err); process.exitCode = 1; });
