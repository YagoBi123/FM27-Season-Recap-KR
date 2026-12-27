// goal-film-v1 (골 장면 영상): the goal window moves as it opens: FM's film, else the 2D record, else the picture; the DLL's pictures become one mp4 once.
// usage: node goalfilm_test.js <live dir> [port] [a real .film file] [folder for screenshots]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27483), REAL = process.argv[4], SHOT = process.argv[5], RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'gfilm-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT;
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + t); };
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ t0: Date.now() / 1000, speed: .22, mode: 'idle', date: '2028-10-19' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 1000 } }), errs = [], posts = []; let raw = null, made = null;
  p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); });
  await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.mods.rooms, null, { timeout: 60000 }); await sleep(1200);
  ok(!(await p.evaluate(() => performance.getEntriesByType('resource').some(r => /mod-goalfilm|mod-goalbook/.test(r.name)))), 'L1 처음 켤 때는 읽지 않아요');
  // the DLL's file: 24 drawn pictures, or a real one
  raw = REAL ? fs.readFileSync(REAL) : Buffer.from(await p.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 960; c.height = 540; const g = c.getContext('2d'), L = [];
    for (let i = 0; i < 24; i++) { g.fillStyle = '#2f7a3d'; g.fillRect(0, 0, 960, 540); g.fillStyle = '#fff'; g.fillRect(i * 38, 250, 30, 30); L.push(new Uint8Array(await (await new Promise(r => c.toBlob(r, 'image/jpeg', .8))).arrayBuffer())); }
    const out = [0x59, 0x47, 0x46, 0x31], i32 = v => out.push(v & 255, v >> 8 & 255, v >> 16 & 255, v >> 24 & 255); [24, 960, 540, 1000].forEach(i32); L.forEach((j, i) => { i32(i * 70); i32(j.length); j.forEach(x => out.push(x)); }); return out;
  }));
  const pic = REAL ? fs.readFileSync(path.join(path.dirname(REAL), 'f075.jpg')) : null;
  await p.route('**/img/film/**', r => /g1\.jpg/.test(r.request().url()) ? made ? r.fulfill({ contentType: 'video/mp4', body: made }) : r.fulfill({ contentType: 'application/octet-stream', body: raw }) : r.fulfill({ status: 404, body: '' }));
  await p.route('**/img/goal/**', r => /none/.test(r.request().url()) || !pic ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ contentType: 'image/jpeg', body: pic }));
  await p.route('**/api/goal/film**', r => { posts.push(r.request().url()); made = r.request().postDataBuffer(); r.fulfill({ json: { ok: true } }); });
  await p.evaluate(async () => {
    const d = YG.state.data, h = d.club; await new Promise(r => YG.loadMod('goalbook', () => YG.loadMod('goalclip', r)));
    const P = (n, dd, a, hs, t) => ({ n, d: dd, side: 'h', t, hs, as: 0, h: YG.cleanName(h), a, r: 'r1' });
    YG.saveJson(YG.careerKey(d, 'gshot'), [P('g3.jpg', '2028-09-01', '다', 1, '12'), P('g2.jpg', '2028-09-08', '나', 1, '55'), P('g1.jpg', '2028-09-15', '가', 1, '85')]);
    const D = '0123456789abcdefghijklmnopqrstuvwxyz', q = v => { const k = Math.round(v * 1000) + 100; return D[k / 36 | 0] + D[k % 36]; };
    const f = []; for (let i = 0; i < 48; i++) { let s = q(.5 + i * .0105) + q(.3 + i * .004); for (let k = 0; k < 22; k++) s += (k < 11 ? '0' : '1') + '0' + D[k % 11 + 1] + q((k < 11 ? .25 : .5) + (k % 11) * .04 + i * .004) + q(.1 + (k % 11) * .075); f.push([i * 250, s]); }
    const G = YG.mods.goalclip._, clip = (id, dd, a) => ({ id, m: h + '|' + a + '|' + dd, side: 'h', hs: '1', as: '0', min: '85', gcRun: 'r1', pal: ['e02020ffffff', '2040d0ffffff'], f });
    await G.keep(d, clip(1, '2028-09-15', '가')); await G.keep(d, clip(2, '2028-09-08', '나'));
  });
  const see = () => p.evaluate(() => { const s = document.querySelector('.gb-st'), v = s.querySelector('video'), r = s.getBoundingClientRect(), x = document.querySelector('.gb-big').getBoundingClientRect(), vis = z => z && getComputedStyle(z).display !== 'none' && getComputedStyle(z).visibility !== 'hidden', a = document.querySelector('.gb-big footer a'); return { on: v ? 'film' : s.querySelector('canvas') ? 'flat' : 'pic', img: vis(s.querySelector('img')), t: v && v.currentTime, dur: v && v.duration, w: v && v.videoWidth, tabs: [...document.querySelectorAll('.gb-kinds:not([hidden]) button')].map(z => z.textContent + (z.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(), save: vis(a) ? a.textContent + ' ' + a.download : '', r: r.width / r.height, in: x.top >= 0 && x.bottom <= innerHeight && x.left >= 0 && x.right <= innerWidth, over: document.querySelector('.gb-big').scrollWidth - document.querySelector('.gb-big').clientWidth }; });
  const open = async (k, ms = 2500) => { await p.evaluate(k => YG.mods.goalbook.open(YG.state.data, k), k); await sleep(ms); return see(); };
  const shot = f => SHOT && p.screenshot({ path: path.join(SHOT, f) });
  const a = await open('g1.jpg', 6000); console.log(JSON.stringify(a));
  ok(a.on === 'film' && !a.img && a.t > 0 && a.w === 960, 'F1 영상이 있으면 열자마자 영상이 움직여요'); ok(a.tabs.startsWith('영상*,2D'), 'F2 영상, 2D, 사진을 바꿔 볼 수 있어요: ' + a.tabs); ok(/영상 저장 Yagobi_골_.*\.mp4/.test(a.save), 'F3 mp4로 저장해요'); ok(posts.length === 1 && made.slice(4, 8).toString() === 'ftyp', 'F4 mp4를 한 번 돌려보내요, ' + (made.length / 1024 | 0) + ' KB (그림 묶음 ' + (raw.length / 1024 | 0) + ' KB)');
  if (SHOT) fs.writeFileSync(path.join(SHOT, 'out.mp4'), made); await shot('film.png');
  await p.click('[data-gbpp]'); const t1 = (await see()).t; await sleep(500); ok((await see()).t === t1, 'F5 멈춤'); await p.click('[data-gbsp="0.5"]'); ok(await p.evaluate(() => document.querySelector('.gb-st video').playbackRate === .5), 'F6 느리게'); await p.click('[data-gbsp="1"]');
  await p.click('[data-gbk2="flat"]'); await sleep(2500); const c = await see(); ok(c.on === 'flat' && !c.save, 'D1 2D로 바꿔요'); await shot('flat.png');
  const px = () => p.evaluate(() => { const c = document.querySelector('.gb-st canvas'), g = c.getContext('2d').getImageData(0, 0, 1050, 680).data; let h = 0; for (let i = 0; i < g.length; i += 97) h = (h * 31 + g[i]) | 0; return h; });
  const h1 = await px(); await sleep(400); ok(h1 !== await px(), 'D2 선수와 공이 움직여요');
  await p.click('[data-gbgo="g2.jpg"]'); await sleep(1500); const g2 = await see(); ok(g2.on === 'flat', 'D3 영상이 없는 옛 골은 2D로 나와요: ' + g2.tabs);
  await p.click('[data-gbgo="g3.jpg"]'); await sleep(1500); const g3 = await see(); ok(g3.on === 'pic' && !g3.tabs, 'D4 아무 기록도 없으면 사진만'); 
  await p.evaluate(() => document.querySelector('[data-gbx]').click()); ok(!(await p.$('.gb-ov')), 'X1 닫혀요');
  const again = await open('g1.jpg', 1500); ok(again.on === 'flat' && posts.length === 1, 'F7 다시 열면 만들어 둔 mp4를 써요, 고른 보기(2D)도 이어져요');
  for (const [w, h] of [[1280, 720], [1024, 700], [2203, 1390], [420, 800]]) { await p.setViewportSize({ width: w, height: h }); await sleep(350); const s = await see(); ok(s.in && s.over <= 0 && s.r > 1.3, 'S ' + w + '×' + h + ' 창이 화면 안에, 비율 ' + s.r.toFixed(2)); await shot('s' + w + '.png'); }
  await p.keyboard.press('Escape'); ok(!(await p.$('.gb-ov')), 'X2 Esc로 닫혀요');
  // after the match: names of that match only, one after another
  made = null; posts.length = 0; await p.evaluate(async () => { await YG.mods.goalfilm.sweep(['g1.jpg', 'g2.jpg']); }); ok(posts.length === 1, 'M1 경기가 끝나면 남은 영상을 저절로 묶어요');
  ok(!errs.length, 'E 화면 오류 없음 ' + errs.slice(0, 3).join(' | '));
  console.log(pass + '/' + n); await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})().catch(e => { console.log('💥', e); process.exit(2); });
