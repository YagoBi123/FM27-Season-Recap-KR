// goal-lost-v1 · dip-hush-v1 · goal-first-v1 · recap-all-v1 · lead-since-v1 · sub-same-v1 (PC 로마전 12-28): our goal comes off the score, they score
// while that is being settled. Their goal must stand in the chat, the cheers for the cancelled one stop at once, no fan speaks of a goal above its row.
// usage: node chat_cancel_next_test.js <live dir> <port>
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +process.argv[3], RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ccn-')), SRV = path.join(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT, sleep = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 6, start: 13, date: '2027-10-20' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' }); for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  let all = true, sc = [1, 0]; const ok = (id, c, t) => { if (!c) all = false; console.log((c ? 'ok   ' : 'FAIL ') + id + ' ' + t); };
  const b = await chromium.launch(), errs = [], ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(() => { try { for (const [k, v] of [['v6', '1'], ['v6.tour', '1'], ['whatsnew', '9.9.9']]) localStorage.setItem('yagobi.' + k, v); } catch (e) { } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.route(/\/api\/live/, async r => { const x = await r.fetch(), t = await x.text(); let j; try { j = JSON.parse(t); } catch (e) { return r.fulfill({ response: x, body: t }); }
    const m = (j.liveMatch && j.liveMatch.match) || j.match; if (m && m.hs != null) { m.hs = String(sc[0]); m.as = String(sc[1]); } return r.fulfill({ response: x, body: JSON.stringify(j) }); });
  await p.goto(U + '/'); await p.waitForFunction(() => window.YG && YG.mods && YG.mods.fanchat && YG.mods.fanchat._debug() && YG.mods.fanchat._debug().prev, null, { timeout: 40000 });
  await p.waitForFunction(() => YG.state.gs && YG.fcStory, null, { timeout: 15000 }).catch(() => { });
  const st = () => p.evaluate(() => { const C = YG.mods.fanchat._debug(); return { us: C.prev.us, ts: C.prev.ts, g: [YG.state.gs.u, YG.state.gs.t], rows: C.msgs.map(m => ({ s: m.sys || '', r: m.rid || '', px: !!m.px, w: m.who && m.who.staff || '', t: String(m.html || '').replace(/<[^>]+>/g, '').slice(0, 40) })), wait: C.q.filter(j => !j.sys && j.rid && /^us2/.test(j.rid)).length }; });
  await sleep(1500); sc = [2, 0]; let s; for (let i = 0; i < 60; i++) { await sleep(250); s = await st(); if (s.rows.some(r => r.s === 'goal')) break; } await sleep(2500); s = await st();
  const first = s.rows.findIndex(r => r.r && /^us2/.test(r.r) && !r.s && !r.px), row = s.rows.findIndex(r => r.s === 'goal'); ok('A1', row >= 0 && (first < 0 || first > row), '골 줄이 먼저, 팬 말은 그 뒤 (골 줄 ' + row + ', 첫 말 ' + first + ')');
  sc = [1, 0]; await sleep(3500); const n0 = (await st()).rows.filter(r => /^us2/.test(r.r) && !r.s && !r.px).length; s = await st(); ok('B1', s.wait === 0, '점수가 내려가면 기다리던 축하 말이 사라짐 (남은 ' + s.wait + ')');
  await sleep(4000); s = await st(); ok('B2', s.rows.filter(r => /^us2/.test(r.r) && !r.s && !r.px).length <= n0, '그 뒤로 취소된 골 축하가 더 안 나옴');
  sc = [1, 1]; for (let i = 0; i < 64; i++) { await sleep(250); s = await st(); if (s.rows.some(r => r.s === 'conc')) break; } await sleep(1500); s = await st();
  ok('C1', s.rows.some(r => /득점 취소 · 우리 골/.test(r.t)) && !s.rows.some(r => r.s === 'goal'), '골 취소 소식이 나오고 골 줄은 빠짐');
  ok('C2', s.rows.filter(r => r.s === 'conc').length === 1 && s.ts === 1 && s.g[1] === 1, '바로 이어진 실점이 한 줄로 나옴: ' + JSON.stringify(s.rows.filter(r => r.s === 'conc' || /취소/.test(r.t)).map(r => r.t)));
  const u = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), S = YG.fcStory, M = S._M(); if (!M) return null; M.goals = [24, 28, 37, 40, 42].map((t, i) => ({ n: i + 1, t, us: i + 1, ts: 0, kind: i ? 'more' : 'open', who0: 'A' + i })); M.conc = []; M.bigU = [10]; M.bigT = []; const rec = S.recap(C); return { n: rec.length, t: rec.map(r => r[0]) }; });
  ok('D1', u && u.n === 5 && u.t.join() === '24,28,37,40,42', '전반 다시 보기에 다섯 골 모두: ' + JSON.stringify(u));
  const ld = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), S = YG.fcStory, o = [C.snap.us, C.snap.ts, C.snap.min]; C.snap.us = 5; C.snap.ts = 0; C.snap.min = 59; const L = new Set(); for (let i = 0; i < 1500; i++) { const M = S._M(); M.said = {}; const x = S.line('idleW', C, {}, 9, false); if (x) L.add(x); } [C.snap.us, C.snap.ts, C.snap.min] = o; return [...L].filter(x => /째 앞서는|리드 잡은 지|째 웃으면서|앞선 지/.test(x)); });
  ok('D2', ld.every(x => !/42분|17분/.test(x)) && ld.some(x => /24분|35분/.test(x)), '앞선 시간은 첫 골부터: ' + JSON.stringify(ld));
  ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 2).join(' ')); console.log(all ? 'OK chat-cancel-next' : 'FAIL chat-cancel-next'); await b.close(); srv.kill(); process.exit(all ? 0 : 1);
})();
