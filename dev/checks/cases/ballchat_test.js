// ball-chat-v1: the fan chat shouts when the ball comes near a goal, in place of the small talk that was next (mod-fanchat.js + GET /api/cast/ball)
// usage: node ballchat_test.js <live dir> [port] [shot dir]      about 50 s
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27493), SHOT = process.argv[4] || '', RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ball-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT;
const sleep = ms => new Promise(r => setTimeout(r, ms)); let all = true; const ok = (id, c, t) => { if (!c) all = false; console.log((c ? 'ok   ' : 'FAIL ') + id + ' ' + t); };
(async () => {
  const src = fs.readFileSync(path.join(LIVE, 'mod-fanchat.js'), 'utf8'), m = /var FB_BALL = (\{[\s\S]*?\n  \});/.exec(src), book = new Function('return ' + m[1])(), every = Object.values(book).flat(), bare = t => String(t).replace(/[\s~!?.…ㅋㅎㅠㅜㄷ]+$/, '').trim(), is = (L, h) => L.some(t => bare(t) === bare(h));   // the room adds a ~ or ㄷㄷ of its own
  ok('L1', every.every(t => t.length <= 14) && new Set(every).size === every.length && !every.some(t => /바보|못하|나가라|경질|꺼져|죽|병신/.test(t)), '짧은 말, 겹침 없음, 심한 말 없음 (' + every.length + '개)');
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 14, start: 24, date: '2027-10-20' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: process.env.MOCK_LIVE || path.resolve(__dirname, '../../tmp/live_keep.json') }) });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  // four rooms side by side: with the ball, without it (an older plugin), switched off, and again with it
  const room = async (kind) => {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 }), S = { kind, asks: 0, n: 0, sent: [], at: 0, k: '' };
    await ctx.addInitScript(k => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); if (k === 'off') localStorage.setItem('yagobi.fanchat', JSON.stringify({ ball: false })); } catch (e) { } }, kind);
    await ctx.route('**/api/cast/ball', r => { S.asks++; return kind === 'old' ? r.fulfill({ status: 404, body: '' }) : r.fulfill({ contentType: 'application/json', body: JSON.stringify({ n: S.n, k: S.k, age: Date.now() - S.at }) }); });
    const p = S.p = await ctx.newPage(); p.on('pageerror', e => errs.push(kind + ' ' + e)); await p.goto(U + '/');
    await p.waitForFunction(() => window.YG && YG.mods && YG.mods.fanchat && YG.mods.fanchat._debug() && YG.mods.fanchat._debug().snap, null, { timeout: 30000 });
    S.read = () => p.evaluate(() => YG.mods.fanchat._debug().msgs.map(m => ({ id: m.id, h: String(m.html || '').replace(/<[^>]*>/g, ''), at: m.at || 0, fan: !!(m.who && !m.who.staff) })));
    return S;
  };
  const R = await Promise.all(['ball', 'old', 'off', 'ball'].map(room)); await sleep(3000); const start = await Promise.all(R.map(r => r.read())), KS = ['nearU', 'offU', 'nearT', 'offT', 'penU', 'nearU'], T0 = Date.now();
  let lag = []; for (const k of KS) {
    const on = [R[0], R[3]]; on.forEach(r => { r.n++; r.k = k; r.at = Date.now(); r.sent.push(k); }); const t = Date.now(); let got = 0;
    while (Date.now() - t < 5000) { if (!got) { const L = await R[0].read(); if (L.slice(start[0].length - 5).some(x => is(book[k], x.h) && !(R[0].had || (R[0].had = new Set())).has(x.id) && R[0].had.add(x.id))) { got = Date.now() - t; lag.push(got); } } await sleep(120); }
  }
  const secs = (Date.now() - T0) / 1000, end = await Promise.all(R.map(r => r.read())), fresh = R.map((r, i) => end[i].filter(x => !start[i].some(y => y.id === x.id) && x.fan)), mine = fresh.map(L => L.filter(x => is(every, x.h)).length);
  ok('B1', mine[0] + mine[3] >= 11 && Math.min(mine[0], mine[3]) >= 4, '공 이야기가 채팅에 나옴 (' + mine[0] + '줄, ' + mine[3] + '줄 / 여섯 순간)'); ok('B2', lag.length >= 4 && Math.max(...lag) < 2600, '순간 뒤 나오기까지 ' + lag.join(', ') + ' ms');
  ok('B3', mine[1] === 0 && mine[2] === 0 && R[2].asks === 0, '예전 DLL이거나 껐으면 안 나옴, 껐으면 묻지도 않음'); ok('B4', R[1].asks <= 6, '답이 없는 DLL에는 거의 안 물음 (' + R[1].asks + '번)');
  const per = i => +(fresh[i].length / secs * 60).toFixed(1), a = (per(0) + per(3)) / 2, z = (per(1) + per(2)) / 2; ok('B5', a <= z * 1.45 + 3, '줄 수는 비슷함: 분당 ' + a + '줄, 없을 때 ' + z + '줄');
  console.log('     ' + fresh[0].slice(0, 16).map(x => (is(every, x.h) ? '★ ' : '  ') + x.h).join('\n     ')); if (SHOT) await R[0].p.screenshot({ path: SHOT + '/ball-tab.png' });
  ok('S1', await R[0].p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); return new Promise(res => setTimeout(() => { const y = document.querySelector('[data-fcgear]'); if (!y) return res(false); if (!YG.mods.fanchat._debug().setOpen) y.click(); setTimeout(() => { const x = document.querySelector('[data-fcset="ball"][data-fcval="false"]'); if (!x) return res(false); x.click(); setTimeout(() => res(JSON.parse(localStorage.getItem('yagobi.fanchat') || '{}').ball === false), 500); }, 600); }, 900)); }), '채팅 설정에서 끌 수 있음');
  if (SHOT) await R[0].p.screenshot({ path: SHOT + '/ball-set.png' }); ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 2).join(' '));
  await b.close(); srv.kill(); console.log(all ? 'OK ballchat' : 'FAIL ballchat'); process.exit(all ? 0 : 1);
})();
