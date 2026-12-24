// Usage: node dev/checks/cases/numline_test.js <live dir> [port]   NUMLINE_SHOT=<folder> optional
// No installation required. Serve the actual app with synthetic local FM snapshots.
'use strict';
const fs = require('node:fs'), path = require('node:path'), http = require('node:http');
const { chromium } = require('playwright'), assert = require('node:assert/strict');
const root = path.resolve(process.argv[2]), port = +(process.argv[3] || 28102), origin = 'http://127.0.0.1:' + port;
const shot = process.env.NUMLINE_SHOT, club = '브래드포드 시티', career = 'test-numbers', season = '2028/29';
let tests = 0;
function ok(bool, desc) { assert.ok(bool, desc); console.log('PASS ' + (++tests) + ' ' + desc); }
const nos = [1, 2, 4, 5, 18, 6, 8, 22, 7, 10, 9, 13, 14, 20, 27, 34, 45, 49];
const names = '샘 워커|브래드 홀리데이|에이든 플린트|잭 셰퍼드|루이스 리처즈|리처드 스몰우드|앤디 쿡|알렉스 패티슨|타이릭 라이트|바비 포인턴|조시 카이오드|조 카트라이트|클라크 오두어|대니얼 켐프|루크 영|빌리 샤프|벤 킹|톰 에번스'.split('|');
const squad = names.map((name, i) => ({ name, id: 101 + i, number: nos[i], apps: 41 - i, assists: i % 8,
  goals: [0, 1, 0, 1, 3, 5, 4, 7, 8, 12, 18, 0, 1, 0, 1, 6, 0, 1][i], rating: +(7.35 - i * .03).toFixed(2),
  pos: ['GK','D (R)','D (C)','D (C)','D (L)','DM','M (C)','M (C)','AM (R)','AM (L)','ST (C)'][i % 11],
  keeper: i === 0, minutes: (41 - i) * 76, age: 24, cond: 95 }));
const sample = { version: 1, career, season, gameDate: '2029-04-29', phase: 'mid', club, color: '#7e2543', manager: '감독',
  division: 'EFL 챔피언십', status: { played: 44, won: 23, drawn: 11, lost: 10, size: 24, position: 4, points: 80, goalsFor: 70, goalsAgainst: 43 },
  squad, lineup: squad.slice(0, 11), matches: [], next: [], stats: {}, table: [], recent: [] };
const shirts = { clubs: { [club]: {}, 타구단: { 99: [{ n: '타구단', seas: { '2020': { a: 10 } } }] } } };
const old = { 1: ['콜린 도일','해리 루이스'], 7: ['해리 채프먼','제이미 워커'], 9: ['안디 쿡','칼럼 캐버나'], 10: ['에이사르 수자','제이크 영'],
  2: ['스티븐 다비','켈빈 멜러'], 4: ['알렉스 길리드','매티 플랫'], 5: ['니얼 캐너번','샘 스텁스'], 18: ['엘리엇 와트','키안 하랏'] };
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
  status: { played: 40 }, squad: [{ name: '마크 마셜', number: 10, apps: 27, rating: 6.95, assists: 4, goals: 3 }, { name: '이전 선수', number: 90, apps: 1, goals: 0 }] } }];
const srv = http.createServer((req, res) => {
  const p = req.url.split('?')[0];
  if (p.startsWith('/api/')) {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(p === '/api/version' ? { version: 1 } : p === '/api/live' ? sample : {})); return;
  }
  const file = path.join(root, p === '/' ? 'index.html' : p.slice(1));
  if (!/^\/[\w.-]*$/.test(p) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); res.end(); return; }
  res.setHeader('Content-Type', ({ '.js': 'text/javascript', '.css': 'text/css', '.html':'text/html' })[path.extname(file)] || 'application/octet-stream');
  res.end(fs.readFileSync(file));
});
(async function () {
  let browser;
  try {
    await new Promise((resolve, reject) => srv.once('error', reject).listen(port, '127.0.0.1', resolve));
    browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }), errors = [];
    await page.route('**/*', route => route.request().url().startsWith(origin + '/') ? route.continue() : route.abort());
    page.on('pageerror', e => { errors.push(String(e)); console.error(e); });
    await page.addInitScript(({ career, club, shirts, snaps }) => {
      const put = (name, val) => localStorage.setItem('yagobi.' + name + '.' + career, JSON.stringify(val));
      localStorage.setItem('yagobi.v6','1'); localStorage.setItem('yagobi.v6.tour','1'); localStorage.setItem('yagobi.whatsnew','9.9.9'); localStorage.setItem('yagobi.rc.look','now');
      put('shirts', shirts); put('rvsnaps', snaps);
      put('legend.' + club, { p: { i100: { n: '에이사르 수자', id: 100, s: { '2026/27': [30, 10, 2, 7.22] } } } });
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
    ok(archive.n === '마크 마셜' && archive.r === 6.95 && seasons['2025/26'][90][0].a === 1, 'archived squad with numbers');
    ok(seasons['2026/27'][10][0].r === 7.22 && seasons['2027/28'][10][0].r === null, 'use actual season ratings only');
    ok(live.a === 32 && live.g === 12 && live.s === 1 && live.r === 7.08, 'current totals, assists and FM rating');
    const ten = board.locator('[data-nl="10"]');
    ok(await ten.locator('.nl-cell').count() === 3 && await ten.locator('.nl-data').count() === 4 && (await ten.locator('.nl-active').innerText()).includes('포인턴'), '3 recent holders + complete list');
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
    ok(checks.preferred.includes('올해의 10번: 바비 포인턴 · 12골') && checks.fallback.includes('올해의 1번: 샘 워커 · 0골'), 'review #10 or most appearances');
    await page.evaluate(() => document.querySelector('.mode[data-mode="report"]').click());
    await page.waitForSelector('#view-review .nl-review', {state:'attached',timeout:5000});
    ok((await page.locator('#view-review .nl-review').textContent()).includes('12골'), 'season recap UI');
    await page.evaluate(() => document.querySelector('[data-rvseason$="2025/26"]').click());
    await page.waitForFunction(() => document.querySelector('#view-review .nl-review')?.textContent.includes('마크 마셜'), null, {timeout:5000});
    ok((await page.locator('#view-review .nl-review').textContent()).includes('3골'), 'selected archived season');
    ok(!errors.length, 'no page error ' + errors.join(' '));
    console.log('numline ' + tests + '/' + tests + ' passed');
  } finally { if (browser) await browser.close(); srv.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
