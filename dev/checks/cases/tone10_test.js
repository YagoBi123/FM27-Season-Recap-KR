// node tone10_test.js <live dir> [port] · TONE10_SHOT=<directory> to save PNGs.
// 비서 말투 열 가지 (mod-cotone.js): asked for only when one is chosen, once; every line speaks in the voice; figures stay. Local, no mock server.
const { chromium } = require('playwright');
const fs = require('node:fs'), http = require('node:http'), path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(process.argv[2]), shots = process.env.TONE10_SHOT;
const fixture = { version: 1, career: 'local', manager: 'Demo', club: '브래드포드', logo: 103, color: '#7a1f2b',
  gameDate: '2028-10-25', season: '2028/29', phase: 'mid', division: 'EFL 리그 원', squad: [], stats: {}, matches: [], table: [], next: [] };
const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url.startsWith('/api/')) {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify(url === '/api/version' ? { version: 1 } : url === '/api/live' ? fixture : {})); return;
  }
  const name = url === '/' ? 'index.html' : url.slice(1), f = path.join(root, name);
  const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html' }[path.extname(name)];
  if (!mime || !/^[\w.-]+$/.test(name) || !fs.existsSync(f)) { res.writeHead(404); res.end(); return; }
  res.setHeader('Content-Type', mime + '; charset=utf-8'); res.end(fs.readFileSync(f));
});
// [tone, a sentence every tone changes, what must come out]
const SAY = '한 골 차로 이기고 있어요. 점유율은 57%예요.';
const WANT = {
  chung: '한 골 차로 이기고 있어유. 점유율은 57%여유.', jeol: '한 골 차로 이기고 있당께. 점유율은 57%여.', mom: '한 골 차로 이기고 있어. 점유율은 57%야.',
  army: '한 골 차로 이기고 있습니다! 점유율은 57%입니다!', dj: SAY, sleuth: '한 골 차로 이기고 있습니다. 점유율은 57%입니다.',
  robot: '한 골 차로 이기고 있습니다. 점유율은 57%입니다.', cat: '한 골 차로 이기고 있다냥. 점유율은 57%다냥.',
  host: '한 골 차로 이기고 있어요! 점유율은 57%예요!', rookie: SAY };
let browser, passed = 0;
function ok(value, label) { assert.ok(value, label); console.log('PASS', ++passed, label); }
(async () => {
  await new Promise(r => server.listen(Number(process.argv[3]) || 0, '127.0.0.1', r));
  const origin = 'http://127.0.0.1:' + server.address().port;
  browser = await chromium.launch();
  await Promise.all([[1280, 720], [1366, 768], [1920, 1080]].map(async ([width, height]) => {
    const p = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: shots ? 2 : 1 }), errs = [], loads = [];
    p.on('pageerror', e => errs.push(String(e)));
    await p.route('**/*', route => {
      const req = new URL(route.request().url());
      if (req.origin !== origin) return route.abort();
      loads.push(req.pathname); return route.continue();
    });
    await p.addInitScript(() => {
      if (!localStorage.getItem('yagobi.coach')) localStorage.setItem('yagobi.coach', JSON.stringify({ tone: 'fire' }));
      localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1');
    });
    const asked = () => loads.filter(x => x === '/mod-cotone.js').length;
    await p.goto(origin);
    await p.waitForFunction(() => window.YG && YG.state && YG.state.data);
    await p.evaluate(() => window.__coachSettings());
    await p.waitForSelector('.co-tones [data-coval="rookie"]');
    ok(asked() === 0, width + 'px 다른 말투에서는 새 말투 파일을 읽지 않음');
    const grid = await p.$$eval('.co-tones button', L => L.map(b => ({ t: b.querySelector('b').textContent, over: Math.max(b.scrollWidth - b.clientWidth, b.scrollHeight - b.clientHeight), w: Math.round(b.getBoundingClientRect().width), h: Math.round(b.getBoundingClientRect().height) })));
    ok(grid.every(b => b.over <= 1 && b.w >= 96 && b.h <= 190), width + 'px 말투 단추 ' + grid.length + '개 안 잘림 · 너비 ' + Math.min(...grid.map(b => b.w)) + '~ · 높이 ~' + Math.max(...grid.map(b => b.h)));
    if (shots) { fs.mkdirSync(shots, { recursive: true }); await p.locator('.co-tones').scrollIntoViewIfNeeded(); await p.locator('.co-tones').screenshot({ path: path.join(shots, 'tones-' + width + '.png') }); }
    const seen = new Set();
    for (const id of Object.keys(WANT)) {
      await p.click('.co-tones [data-coval="' + id + '"]');
      await p.waitForFunction(() => window.YG.mods && YG.mods.cotone && YG.mods.cotone !== 'failed' && typeof YG.mods.cotone === 'object');
      assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('yagobi.coach')).tone), id);
      const said = await p.evaluate(([id, s]) => { const v = YG.mods.cotone[id].voice, a = v(s); return [a, v(a)]; }, [id, SAY]);
      assert.equal(said[0], WANT[id], id); assert.equal(said[1], WANT[id], id + ' 두 번 지나도 같음');
      const smp = (await p.locator('.co-try').innerText()).trim(); assert.ok(smp && !/[{}]|undefined/.test(smp), id + ' 맛보기 ' + smp); seen.add(smp);
    }
    ok(seen.size === 10, width + 'px 열 가지 말투 · 맛보기가 서로 다름 · 숫자 그대로');
    ok(asked() === 1, width + 'px 새 말투 파일은 한 번만 읽음');
    if (shots) await p.screenshot({ path: path.join(shots, 'set-' + width + '.png') });
    ok(!errs.length, width + 'px 페이지 오류 없음 ' + errs.join(' | '));
  }));
  console.log('OK', passed);
})().catch(e => { console.error('FAIL', e.message); process.exitCode = 1; }).finally(async () => { if (browser) await browser.close(); server.close(); });
