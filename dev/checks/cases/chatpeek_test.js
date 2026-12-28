// chat-peek-v1: after our goal the chat looks into the other fans' room for ~20 s (mod-fcpeek.js + mod-fanchat.js)
// usage: node chatpeek_test.js <live dir> [port] [shot dir]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27491), SHOT = process.argv[4] || '', RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'peek-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT;
const sleep = ms => new Promise(r => setTimeout(r, ms)); let all = true; const ok = (id, c, t) => { if (!c) all = false; console.log((c ? 'ok   ' : 'FAIL ') + id + ' ' + t); };

// ── the module alone ──
(function () {
  const store = {}; global.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const win = { YG: { state: { data: {}, mcS: { live: null } } } }; new Function('window', fs.readFileSync(path.join(LIVE, 'mod-fcpeek.js'), 'utf8'))(win); const K = win.YG.fcPeek;
  const mk = (id, us, ts, min, mh) => { win.YG.state.mcS.live = { id, ev: Array.from({ length: us }, () => ({ k: 'goal', home: mh, who: "Jay O'Neill" })) }; return { id, ctx: { os: '웨스트햄', cs: '버밍엄', fk: 'x'.repeat(15) + 'sv' }, snap: { us, ts, min, mh, scoreOK: true }, seen: {}, q: [], peek: null }; };
  let shown = 0, back = [], onOk = true, live = true; const A = { on: () => onOk, live: () => live, esc: t => String(t).replace(/'/g, '&#39;'), nick: u => { let n; do n = '상대' + Math.floor(Math.random() * 1e6); while (u[n]); u[n] = 1; return n; }, show: () => shown++, back: a => { back = a; } };
  const t0 = Date.now(); let C = mk('a', 1, 0, 20, true); K.goal(C, { gn: 1, rid: 'r' }, A);
  ok('M1', K.step(C, A, t0 + 5000) === false && K.step(C, A, t0 + 9500) === true && C.peek.on === 1 && C.peek.rows.length >= 8, '골 뒤 9초까지는 우리 방, 그다음 상대 방이 이미 이야기하던 중으로 열림');
  C.q.push({ at: t0 + 12000, tpl: 'x' }); for (let t = 9500; t < 29000; t += 350) K.step(C, A, t0 + t);
  ok('M2', C.peek && C.peek.q.length === 0 && C.q.length === 1, '20초 동안 우리 방 말은 기다림 (' + C.peek.rows.length + '줄)'); const seen = C.peek.rows.map(r => r.html).join('|');
  ok('M3', K.step(C, A, t0 + 29800) === false && !C.peek && C.q.length === 1 && C.q[0].at > t0 + 29800 && back.length === 2, '돌아오면 기다린 말이 이어지고 우리 팬 두 마디');
  ok('M4', !/\{|undefined|null/.test(seen) && /O&#39;Neill/.test(seen), '빈칸 없이 득점 선수 이름까지');
  C.snap.min = 24; ok('M5', K.goal(C, { gn: 2, rid: 'r' }, A) === false, '6분 안에는 또 안 봄');
  C.snap.min = 40; C.snap.us = 2; K.goal(C, { gn: 2, rid: 'r2' }, A); K.step(C, A, t0 + 60000 - 60000 + 9500 + 100); const D2 = C.peek && C.peek.on; C.q.push({ at: 0, sys: 'conc', x: { gn: 1 } }); ok('M6', D2 && K.step(C, A, Date.now() + 10000) === false && !C.peek, '보는 중 실점하면 바로 돌아옴');
  C.q = []; C.snap.min = 60; C.snap.us = 3; K.goal(C, { gn: 3, rid: 'r3' }, A); K.step(C, A, Date.now() + 9500); live = false; ok('M7', K.step(C, A, Date.now() + 9900) === false && !C.peek, '골이 취소되면 바로 돌아옴'); live = true;
  C.snap.min = 80; ok('M8', K.goal(C, { gn: 4, rid: 'r4' }, A) === false, '한 경기에 세 번까지');
  // every score and side: what is said fits the score; nothing said twice in a match; how much comes back within the next matches
  const past = []; let rep = 0, tot = 0, wrong = [];
  for (let g = 0; g < 40; g++) { const mh = g % 2 === 0, cs = [[1, 0, 9], [1, 1, 40], [2, 0, 55], [1, 2, 70], [3, 0, 85], [2, 2, 88], [1, 3, 50]], a = cs[g % 7], b = cs[(g + 3) % 7], lines = [];
    const X = mk('g' + g, a[0], a[1], a[2], mh); for (const s of [a, b]) { X.snap.us = s[0]; X.snap.ts = s[1]; X.snap.min = s[2]; win.YG.state.mcS.live = { id: X.id, ev: Array.from({ length: s[0] }, () => ({ k: 'goal', home: mh, who: 'A Brown' })) }; const T = K._script(X, s[0], s[1]), L2 = T.before.concat(T.after, T.bye); L2.forEach(x => lines.push(x));
      const j = L2.join('|'), lead = s[1] - s[0]; if (lead < 0 && /아직 이기고|여유 있다|이기고 있었는데/.test(j)) wrong.push(s + j); if (lead >= 0 && /따라가야|두 골 차/.test(T.after.join('|'))) wrong.push(s + j); if (mh && /우리 홈인데|우리 구장/.test(j) || !mh && /원정이라 더/.test(j)) wrong.push('side ' + j); }
    if (new Set(lines).size !== lines.length) wrong.push('twice ' + g); if (g >= 9) { const w = new Set(past.slice(-3).flat()); tot += lines.length; rep += lines.filter(l => w.has(l)).length; } past.push(lines); }
  ok('M9', !wrong.length, '점수와 홈·원정에 안 맞는 말 없음, 한 경기에 같은 말 두 번 없음 ' + wrong.slice(0, 1)); console.log('     앞 세 경기에 나온 말이 다시 나온 비율 ' + Math.round(100 * rep / tot) + '% (경기당 두 번 볼 때)');
  const every = Object.values(K._L).flat().concat(K._BACK, K._BACK_UP); ok('M10', every.every(t => t.replace(/\{\w+\}/g, 'xxxx').length <= 24) && !every.some(t => /바보|못하|나가라|경질|꺼져|죽|병신|ㅅㅂ/.test(t)), '모두 한 줄 길이, 심한 말 없음 (' + every.length + '개)');
})();

(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 5, start: 8, date: '2027-10-20', others: 1 }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: process.env.MOCK_LIVE || path.resolve(__dirname, '../../tmp/live_keep.json') }) });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [], ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: SHOT ? 2 : 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); } catch (e) { } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto(U + '/');
  await p.waitForFunction(() => window.YG && YG.mods && YG.mods.fanchat && YG.mods.fanchat._debug() && YG.mods.fanchat._debug().snap, null, { timeout: 60000 });
  await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); });
  const o = await ctx.newPage(); o.on('pageerror', e => errs.push('ov ' + e)); await o.setViewportSize({ width: 480, height: 640 }); await p.evaluate(h => { if (h) localStorage.setItem('yagobi.ovbox', JSON.stringify({ chat: { w: 455, h: 560 } })); }, SHOT ? 1 : 0); await o.goto(U + '/?overlay=1');
  const st = () => p.evaluate(() => { const C = YG.mods.fanchat._debug(), F = JSON.parse(localStorage.getItem('yagobi.fcfeed') || '{}'), P = C.peek; return { min: C.snap.min, us: C.snap.us, on: !!(P && P.on), plan: !!P, n: C.msgs.length, mod: !!YG.fcPeek, px: String(F.px || ''), feed: (F.rows || []).map(r => r.html.replace(/<[^>]+>/g, '')), tab: [...document.querySelectorAll('.fc-rows>*')].map(x => x.textContent), head: !!document.querySelector('.fc-pkh') }; });
  const ov = () => o.evaluate(() => { const e = document.querySelector('.ov-fan'); if (!e) return null; const r = e.getBoundingClientRect(), k = e.querySelector('.fc-pkh'); return { h: Math.round(r.height), w: Math.round(r.width), pk: k ? k.textContent : '', cut: k ? k.scrollWidth > k.clientWidth + 1 : false, n: e.querySelectorAll('.ovf-rl .fc-m').length }; });
  const until = async (f, ms) => { const t = Date.now(); let r; while (Date.now() - t < ms) { r = await st(); if (f(r)) return r; await sleep(300); } return r; };
  let r = await st(); ok('B0', !r.mod, '골 전에는 엿보기 파일을 안 읽음'); r = await until(x => x.plan && !x.on, 60000); ok('B1', r.plan && r.us === 1, '첫 골에 예약됨 (' + r.min + '분)'); const h0 = await ov();
  r = await until(x => x.on, 20000); await sleep(2500); r = await st(); const n1 = r.n, o1 = await ov(); if (SHOT) { await o.screenshot({ path: SHOT + '/ov-peek-1.png' }); await p.screenshot({ path: SHOT + '/tab-peek.png' }); }
  ok('B2', r.on && r.feed.some(x => /엿보는 중/.test(x)) && !/엿보는 중/.test(r.px) && r.feed.length >= 8 && r.head && r.tab.length >= 8, '상대 방이 FM 위 채팅과 앱 채팅에 보임 (' + r.feed.length + '줄)'); ok('B3', o1 && h0 && o1.h === h0.h && o1.w === h0.w && /엿보는 중/.test(o1.pk) && !o1.cut, '채팅 상자 크기 그대로: ' + JSON.stringify([h0, o1]));
  await sleep(12000); r = await st(); if (SHOT) await o.screenshot({ path: SHOT + '/ov-peek-2.png' }); ok('B4', r.on && r.n === n1 && r.feed.length >= 9 && r.feed.length <= 11, '보는 동안 우리 방 줄은 안 늘고 상대 방만 올라옴 (' + r.feed.length + '줄)'); console.log('     ' + r.feed.join('\n     '));
  r = await until(x => !x.on, 15000); await sleep(4500); r = await st(); const o2 = await ov(); if (SHOT) await o.screenshot({ path: SHOT + '/ov-back.png' });
  ok('B5', !r.on && !r.head && !/엿보는 중/.test(r.px) && r.n > n1 && o2 && !o2.pk && o2.h === h0.h && !r.tab.some(t => /실점 · /.test(t)), '우리 방으로 돌아오고 상대 방 줄은 안 남음'); ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 2).join(' '));
  // the switch: off = the next goal plans nothing
  const g = await p.evaluate(() => { const C = YG.mods.fanchat._debug(); if (!C.setOpen) document.querySelector('[data-fcgear]').click(); return new Promise(res => setTimeout(() => { const x = document.querySelector('[data-fcset="peek"][data-fcval="false"]'); if (!x) return res('no switch'); x.click(); setTimeout(() => res(JSON.parse(localStorage.getItem('yagobi.fanchat')).peek), 300); }, 500)); });
  ok('S1', g === false, '채팅 설정에서 끌 수 있음 ' + g);
  await b.close(); srv.kill(); console.log(all ? 'OK chatpeek' : 'FAIL chatpeek'); process.exit(all ? 0 : 1);
})();
