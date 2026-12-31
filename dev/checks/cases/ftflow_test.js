// after-flow-v1 (경기 뒤 한 흐름): the result window walks 결과 → 골 → 신문 → 라운드 → 다음 경기; an empty step is not there, nothing moves by itself, ✕ ends it anywhere.
// usage: node ftflow_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27501), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ffl-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT;
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + t); };
(async () => {
  // pmOldOpen closes a result older than seven FM days. Exercise a current
  // fixture, and never put a dismissed node back into the page.
  const mock = require('./r12_fixtures.cjs').file('idle');
  const date = JSON.parse(fs.readFileSync(mock, 'utf8')).gameDate;
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ t0: Date.now() / 1000, speed: .22, mode: 'idle', date }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: { ...process.env, MOCK_LIVE: mock } }); for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch({ env: { ...process.env, LC_ALL: 'C.UTF-8' } }), p = await b.newPage({ viewport: { width: 1600, height: 900 } }), errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); });
  await p.route(/\/app\.js/, r => r.fulfill({ contentType: 'text/javascript; charset=utf-8', body: fs.readFileSync(LIVE + '/app.js', 'utf8').replace('window.YG.ftRec = mcCardRec;', 'window.YG.ftRec = mcCardRec; window.__mc = matchCard;') }));
  await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.mods.rooms, null, { timeout: 60000 }); await sleep(1500);
  const open = async o => {
    // Removing .celebrate directly strands the previous item in the queue.
    if (await p.locator('.matchres').count()) {
      await p.locator('.matchres .cb-x').click();
      await p.waitForSelector('.matchres', {state:'detached',timeout:3500});
    }
    return p.evaluate(async o => {
    const d = Object.assign({}, YG.state.data, o.d || {}); d.recent = [Object.assign({}, d.recent[0], o.g || {})].concat(d.recent.slice(1)); if (o.last) { d.next = []; d.friendlies = []; } window.__rd = window.__rd || YG.data; YG.data = o.last ? () => d : window.__rd;
    const box = window.__mc(d, d, d.recent[0]); if (!box) return null; await new Promise(r => setTimeout(r, 2600)); if (!box.isConnected || box.classList.contains('out')) throw Error('결과 창이 미리 닫힘'); return [...box.querySelectorAll('.ffl nav button')].map(x => x.dataset.ffl); }, o);
  };
  const a = await open({}); ok(a && a[0] === 'res' && a.includes('paper') && a[a.length - 1] === 'next', 'F1 차례: ' + a);
  await sleep(3000); const cur = () => p.evaluate(() => { const b = document.querySelector('.ffl nav [aria-current]') || document.querySelector('.ffl nav .on'); return b && b.dataset.ffl; }); ok(await cur() === 'res', 'F2 저절로 넘어가지 않아요: ' + await cur());
  const seen = ['res']; for (let i = 1; i < a.length; i++) { await p.click('.ffl-go1'); await sleep(500); seen.push(await cur()); } ok(seen.join() === a.join(), 'F3 단추로 끝까지: ' + seen);
  const box = await p.evaluate(() => { const s = document.querySelector('.ffl-st'), c = document.querySelector('.mrcard').getBoundingClientRect(); return { fit: c.right <= innerWidth + 1 && c.bottom <= innerHeight + 1, txt: s ? s.innerText : '' }; }); ok(box.fit && !/undefined|NaN|null/.test(box.txt), 'F4 다음 경기 칸이 창 안에 들어와요');
  await p.click('.ffl nav [data-ffl=res]'); ok(await cur() === 'res', 'F5 앞 칸으로 돌아가요');
  const z = await open({ g: { gf: 0, ga: 0, res: 'D' } }); ok(z && !z.includes('goal'), 'F6 골 없는 경기에는 골 칸이 없어요: ' + z);
  const c = await open({ g: { league: false, comp: 'FA 컵' } }); ok(c && c[0] === 'res' && c.length >= 2, 'F7 컵 경기: ' + c); const l = await open({ last: 1 }); ok(l && !l.includes('next'), 'F8 다음 경기가 없으면 그 칸이 없어요: ' + l);
  for (const [w, h] of [[1280, 720], [1920, 1080], [2203, 1390]]) { await p.setViewportSize({ width: w, height: h }); const s = await open({}), bad = []; for (const k of s) { await p.click('.ffl nav [data-ffl=' + k + ']'); await sleep(500); if (await cur() !== k) bad.push(k+' 선택 실패'); const o = await p.evaluate(() => { const q = document.querySelector('.ffl-st'), c = document.querySelector('.mrcard').getBoundingClientRect(); return (c.right > innerWidth + 1 || c.bottom > innerHeight + 1 || c.top < -1) || q && q.scrollWidth > q.clientWidth + 2; }); if (o) bad.push(k); } ok(!bad.length, 'F9 ' + w + 'x' + h + ' 넘치는 칸 없음 ' + bad); }
  await p.setViewportSize({ width: 1280, height: 720 }); await open({}); const pa = await p.evaluate(() => { for (let i = 0; i < 2; i++) { const c = document.createElement('div'); c.className = 'celebrate tmp'; c.style.pointerEvents = 'none'; c.style.opacity = 0; document.body.append(c); } let b = document.getElementById('popAll'); if (!b) { b = document.createElement('button'); b.id = 'popAll'; document.body.append(b); } b.hidden = false; const r = document.querySelector('.ffl-go1').getBoundingClientRect(), hit = [...document.elementsFromPoint(r.x + r.width / 2, r.y + r.height / 2)].some(e => e.id === 'popAll'), on = getComputedStyle(b).display !== 'none'; document.querySelectorAll('.tmp').forEach(e => e.remove()); return { hit, on }; }); ok(!pa.hit && !pa.on, 'F11 모두 닫기 단추가 순서 단추를 덮지 않아요');
  const x = await p.$('.matchres [data-fe-close], .matchres .cb-x, .matchres [aria-label=닫기]'); ok(!!x, 'F10 닫기 단추가 있어요');
  await p.evaluate(() => document.querySelector('.matchres .cb-x').click());
  await p.waitForSelector('.matchres', { state:'detached', timeout:3500 });
  const stale = await p.evaluate(() => {
    const d=YG.state.data, g=d.recent.at(-1);
    if (!(Date.parse(d.gameDate)-Date.parse(g.date)>7*86400000)) throw Error('오래된 경기 자료 필요');
    const box=window.__mc(d,d,g);
    if (!box) throw Error('지난 경기 창 누락');
    if (!box.isConnected) throw Error('지난 경기 창을 열지 못함');
    return box.dataset.gd;
  });
  await p.waitForSelector('.matchres', {state:'detached', timeout:7000});
  ok(!!stale, 'F12 지난 결과 창 자동 정리 ' + stale);
  ok(!errs.length, 'E 오류 없음 ' + errs.slice(0, 3).join(' | ')); console.log(pass + '/' + n); await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
