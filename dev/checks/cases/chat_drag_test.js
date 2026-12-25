// chat-drag-v1 (jacob 12-24 "채팅도 다른 인게임처럼 그냥 드레그로 이동가능하게"): the fan chat over FM is dragged by its title row, without Alt.
// The page names the row (ov:bar), Yagobi.exe takes the mouse only there. usage: node chat_drag_test.js <live dir> [port] [shot dir]
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27443), SHOT = process.argv[4] || '';
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'cdrag-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT;
const sleep = ms => new Promise(r => setTimeout(r, ms)); let all = true; const ok = (id, c, t) => { if (!c) all = false; console.log((c ? 'ok   ' : 'FAIL ') + id + ' ' + t); };
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 8, start: 64, date: '2029-04-21', opp: '옥스포드' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: path.resolve(__dirname, '../../livetest/live_desk8_bfd.json') }) });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const look = async (ov, bar) => {
    const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, screen: { width: 1920, height: 1080 }, deviceScaleFactor: SHOT ? 2 : 1 });
    await ctx.addInitScript(o => { if (!sessionStorage.getItem('i')) { sessionStorage.setItem('i', '1'); localStorage.setItem('yagobi.overlay', JSON.stringify(o)); } }, ov);
    const main = await ctx.newPage(); await main.goto(U + '/');
    await main.waitForFunction(() => { try { return (JSON.parse(localStorage.getItem('yagobi.fcfeed') || 'null').rows || []).length >= 4; } catch (e) { return false; } }, null, { timeout: 60000 }).catch(() => { });
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.setViewportSize({ width: 480, height: 420 });
    await p.addInitScript(on => { window.__sent = []; window.chrome = window.chrome || {}; window.chrome.webview = { postMessage: m => __sent.push(m), addEventListener() { } }; window.__ovAll = 1; window.__ovGrip = 1; window.__ovHot = 2; if (on) window.__ovBar = 1; }, bar);
    await p.goto(U + '/?overlay=1'); await p.waitForSelector('.ov-fan .fc-m', { timeout: 30000 }).catch(() => { }); await sleep(7000);
    const r = await p.evaluate(() => { const last = k => { const a = __sent.filter(m => typeof m === 'string' && m.startsWith(k)); return a.length ? a[a.length - 1].slice(k.length) : null; }, R = e => { if (!e) return null; const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map(Math.round); }, f = document.querySelector('.ov-fan'), h = f && f.querySelector(':scope>.ovf-h');
      return { bar: last('ov:bar:'), hot: last('ov:hot:'), grip: last('ov:grip:'), head: R(h), fan: R(f), line: R(f && f.querySelector('.ovf-row')), pp: R(f && f.querySelector('.ovf-pp')), n: __sent.filter(m => typeof m === 'string' && m.startsWith('ov:bar:')).length, cur: h ? getComputedStyle(h).cursor : '', txt: h ? h.innerText.replace(/\s+/g, ' ') : '' }; });
    if (SHOT) await p.screenshot({ path: path.join(SHOT, 'chat-' + (ov.look || 'a') + (bar ? '' : '-old') + '.png') });
    await p.evaluate(() => { const c = JSON.parse(localStorage.getItem('yagobi.fanchat') || '{}'); c.ov = false; localStorage.setItem('yagobi.fanchat', JSON.stringify(c)); }); await sleep(3000);
    r.off = await p.evaluate(() => { const a = __sent.filter(m => typeof m === 'string' && m.startsWith('ov:bar:')); return a.length ? a[a.length - 1] : null; });
    await ctx.close(); return r;
  };
  const A = await look({ when: 'match', on: true }, true), O = await look({ when: 'match', on: true }, false), C = await look({ when: 'match', on: true, look: 'c' }, true);
  if (SHOT) console.log(JSON.stringify({ A, O, C }));
  const q = (A.bar || '').split(':').map(Number);
  ok('A1', A.head && q.every((v, i) => Math.abs(v - A.head[i]) <= 1) && q[2] > 200, '끄는 자리 = 채팅 맨 윗줄 ' + A.bar);
  ok('A2', A.line && q[1] + q[3] <= A.line[1] + 1 && q[3] <= 40, '채팅 글은 안 덮음 (FM 클릭 그대로)');
  ok('A3', A.cur === 'move' && A.n <= 12, '손 모양 표시, 자리 알림은 바뀔 때만 ' + A.n + '번');
  ok('A4', A.off === 'ov:bar:0:0:0:0', '채팅이 꺼지면 끄는 자리도 없어짐');
  ok('B1', O.bar === null && O.head && A.head[3] === O.head[3] && A.head[2] === O.head[2], '예전 실행 파일에는 안 보냄, 윗줄 크기 그대로');
  const c = (C.bar || '').split(':').map(Number); ok('C1', C.fan && Math.abs(c[1] - C.fan[1]) <= 1 && c[2] > 60 && c[3] <= 40, '작은 채팅은 위쪽 40px이 잡힘 ' + C.bar);
  const cs = fs.readFileSync(path.join(LIVE, '../src/Yagobi/Overlay.cs'), 'utf8');
  ok('X1', /window\.__ovBar=1;/.test(cs) && /StartsWith\("ov:bar:"/.test(cs) && /want \|\| grip \|\| hot \|\| bar;/.test(cs) && /bool bar = !alt && !grip && !hot && !_stWin && !_ckWin/.test(cs), '실행 파일: 단추가 먼저, 채팅 창만');
  ok('E', !errs.length, '오류 없음 ' + errs.slice(0, 2));
  await b.close(); srv.kill(); console.log(all ? 'OK chat_drag' : 'FAIL chat_drag'); process.exit(all ? 0 : 1);
})();
