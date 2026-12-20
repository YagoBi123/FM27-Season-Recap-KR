// Run against dev/livetest/server.py, using a fresh browser context with no profile.
// YB_CUP=1 node dev/checks/cases/{ybx,yb,coin}_test.js <live dir> 28701
const {chromium} = require('playwright');
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');

module.exports = run;
async function run(test, options = {}) {
  const host = process.env.YB_HOST || '127.0.0.1';
  assert.match(host, /^127\.0\.0\.[12]$/);
  const origin = 'http://' + host + ':28701/';
  const dir = path.resolve(process.argv[2]);
  assert.equal(+(process.argv[3] || 28701), 28701);
  const edition = path.basename(path.dirname(dir)) === 'SeasonRecapAI';
  const data = options.bradford ? {...require('../../livetest/live_bradford_scout.json'), ai: {edition}, liveMatch:{scores:[]}} :
    {...require('../../livetest/live_v52.json'), ai: {edition}, liveMatch: {scores: []},
    next: [{date: '2028-10-28', comp: 'FA컵', opp: '뉴포트 카운티', league: false, home: true}]};
  const browser = await chromium.launch({executablePath: process.env.CHROME_PATH || process.env.YAGOBI_CHROME || undefined});
  try {
    const context = await browser.newContext({locale: 'ko-KR', viewport: {width: 1600, height: 900}, serviceWorkers: 'block'});
    const page = await context.newPage();
    const errors = [];
    const images = new Map();
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(12000);
    // Both editions can use one mock port. Only the server's mock image routes go over HTTP.
    await page.context().route('**/*', async route => {
      const req = route.request(), url = req.url();
      if (!url.startsWith(origin) || req.method() !== 'GET') return route.abort();
      const file = new URL(url).pathname.slice(1) || 'index.html';
      if (file === 'api/live') return route.fulfill({json: data});
      if (file === 'api/version') return route.fulfill({json: {version: data.version, report: false}});
      if (file.startsWith('api/')) return route.fulfill({json: file === 'api/ai' ? {edition, ready: false, state: 'idle'} : {}});
      if (file.startsWith('img/')) {
        // The mock serves one identical placeholder per type. Avoid overflowing the
        // single server's request queue when the album paints dozens of portraits.
        const type = file.split('/')[1];
        if (!options.bradford || !['club','face','crest','comp'].includes(type)) return route.continue();
        if (!images.has(type)) images.set(type,route.fetch());
        return route.fulfill({response:await images.get(type)});
      }
      if (/^[\w-]+\.(css|js|html|webp|woff2)$/.test(file) && fs.existsSync(path.join(dir, file)))
        return route.fulfill({path: path.join(dir, file)});
      return route.fulfill({status: 404, body: ''});
    });
    await page.context().addInitScript(() => {
      for (const k of ['v6', 'v6.tour', 'yg5', 'yg5.guide']) localStorage.setItem('yagobi.' + k, '1');
      localStorage.setItem('yagobi.yg5.release', '7');
      localStorage.setItem('yagobi.whatsnew', '9.9.9');
    });
    await page.goto(origin);
    await page.waitForFunction(() => window.YG?.state?.data?.club && YG.mods.yg5);
    if (options.beforeModules) await options.beforeModules(page, assert);
    await page.evaluate(() => YG.loadMod('fanchat', () => YG.loadMod('ybx')));
    await page.waitForFunction(() => !!YG.mods.ybx && !!YG.shop?.__x);
    await page.evaluate(install);
    await test(page, assert);
    assert.deepEqual(errors, []);
    console.log('PASS', edition ? 'AI' : 'Basic', test.name);
  } finally { await browser.close(); }
}

// Exercise the real slip markup and delegated events, without assigning pending bets or wallet balances.
function install() {
  const F = YG.mods.fanchat, X = YG.mods.ybx, H = YG.ybx_, d = YG.state.data;
  YG.shop.__x.ensure();
  const fixture = {...d.next[0]}, shop = () => H.shop(), slip = () => shop().ybB?.[X._ck()];
  function check(value, message) { if (!value) throw Error(message); }
  function start(date, fields = {}) {
    const g = {...fixture, date, ...fields};
    Object.assign(d, {next: [g], gameDate: offset(date, -1), liveMatch: {scores: []}, roundFx: []});
    return g;
  }
  function offset(date, n) { return new Date(Date.parse(date) + n * 86400000).toISOString().slice(0, 10); }
  function click(node, selector) {
    const button = node.querySelector(selector);
    check(button && !button.disabled, 'Missing/disabled ' + selector);
    button.click();
  }
  function place(pick = 'R#w') {
    const box = document.createElement('div');
    box.className = 'gx-yb';
    document.body.appendChild(box);
    try {
      box.innerHTML = F.ybHome(d);
      if (pick.startsWith('X#')) {
        const values = pick.slice(2).split('-').map(Number);
        values.forEach((v, i) => {
          const delta = v - Number(box.querySelectorAll('.ybx-scr .ybx-st b')[i].textContent);
          for (let k = 0; k < Math.abs(delta); k++) click(box, '[data-ybxsc="' + i + (delta < 0 ? '-' : '+') + '"]');
        });
      }
      click(box, '[data-ybxb="' + pick + '"]');
      click(box, '[data-ybxba="10000"]');
      const before = shop().spent;
      click(box, '[data-ybxbgo]');
      const b = slip();
      check(b && !b.done && b.amt === 10000 && shop().spent === before + b.amt, 'Stake must be charged once');
      return b;
    } finally { box.remove(); }
  }
  function live(g, patch) {
    const m = {date: g.date, home: g.home ? d.club : g.opp, away: g.home ? g.opp : d.club,
      mineHome: g.home, comp: g.comp, league: g.league, live: true, time: '03:00', period: 'FirstHalf',
      hs: 0, as: 0, hStats: {}, aStats: {}, hMen: [], aMen: [], hInc: [], aInc: [], ...patch};
    Object.assign(d, {gameDate: g.date, liveMatch: {match: m, scores: []}});
    return m;
  }
  window.cup = {F, X, H, d, shop, slip, start, place, live, click, offset, check};
}
