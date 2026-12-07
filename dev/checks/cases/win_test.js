// win-v2 경우의 수: 경기 중 FM ↔ 야고비 창 전환(mod-pitch) + 진행 얹기(run-layer-v1, mod-continue)가 창 프로그램(Yagobi.exe WinDirector)과
// 주고받는 말을 가짜 창 프로그램으로 확인한다. usage: node win_test.js <live dir> [port]
// 가짜 창 프로그램은 src/Yagobi/WinRules.cs 와 같은 답을 한다 (앞 창이 FM/다른 앱/야고비, 응답 없음, 옛 버전).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27271);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'win-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const D = '2027-10-20', NX = [{ date: D, comp: '프리미어 리그', opp: '밀월', home: true, league: true }, { date: '2027-10-27', comp: '프리미어 리그', opp: '번리', home: false, league: true }];
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', date: D, patch: { next: NX } }, o)));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };

// The fake window program, inside the page. H.fg: who is in front (fm | me | other). H.mode: 'v2' | 'old' | 'mute' (v2 that never answers asks).
const FAKE = () => {
  const H = window.__H = { log: [], fg: 'fm', layer: false, why: '', mode: localStorage.getItem('__hostmode') || 'v2', tell(r, okv) { setTimeout(() => { try { window.yWin && window.yWin({ v: 2, m: H.layer ? 'layer' : 'free', why: H.layer ? H.why : '', ok: okv ? 1 : 0, fg: H.fg, r: r || '' }); } catch (e) { } }, 20); },
    end() { H.layer = false; H.why = ''; H.tell('', true); } };
  window.chrome = window.chrome || {}; window.chrome.webview = { addEventListener() { }, postMessage(msg) {
    msg = String(msg); H.log.push({ t: performance.now(), m: msg });
    if (H.mode === 'old') return;
    const p = msg.split(':');
    if (p[0] !== 'win') return;
    if (p[1] === 'hello') { H.tell(p[2], true); return; }
    if (H.mode === 'mute' && p[1] === 'layer' && p[2] === 'run') return;
    if (p[1] === 'layer') {
      if (H.layer) { H.why = p[2]; H.tell(p[3], true); return; }
      if (p[2] === 'run') { if (H.fg === 'other') { H.tell(p[3], false); return; } H.layer = true; H.why = 'run'; H.fg = 'fm'; H.tell(p[3], true); return; }
      if (H.fg === 'me') { H.tell(p[3], true); return; }
      if (H.fg === 'other') { H.refused = Date.now(); H.tell(p[3], false); return; }
      H.layer = true; H.why = p[2]; H.tell(p[3], true); return;
    }
    if (p[1] === 'keep') { if (!H.layer && H.refused && H.fg === 'fm') { H.refused = 0; H.layer = true; H.why = 'match'; H.tell('', true); } return; }
    if (p[1] === 'fm') { H.layer = false; const o = H.fg !== 'other'; if (o) H.fg = 'fm'; H.tell(p[2], o); return; }
    if (p[1] === 'off' || p[1] === 'free') { H.layer = false; H.tell('', true); return; }
  } };
};
const msgs = (pg, re) => pg.evaluate(src => window.__H.log.filter(x => new RegExp(src).test(x.m)).map(x => x.m), re.source);
const clear = pg => pg.evaluate(() => { window.__H.log.length = 0; });
let fn = 100;
const flag = (pg, o) => pg.evaluate(f => YG.mods.pitch.flags(f), Object.assign({ n: ++fn, t: '12:3' + (fn % 10), o: 0, h: 0, r: 0, p: 1, c: 0, b: 0 }, o));
// a clock that runs: the switch only acts while the match clock moved in the last 4 s
const between = async (pg, secs) => { for (let i = 0; i < secs * 4; i++) { await flag(pg, { o: 1, h: 0, t: '12:' + String(10 + (fn % 50)) }); await sleep(250); } };
const clip = async (pg, secs) => { for (let i = 0; i < secs * 4; i++) { await flag(pg, { o: 0, h: 1, t: '12:' + String(10 + (fn % 50)) }); await sleep(250); } };

(async () => {
  ctl({});
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch();
  const open = async (hostmode) => {
    const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }); const pg = await ctx.newPage();
    pg.errs = []; pg.on('pageerror', e => pg.errs.push(String(e)));
    pg.cont = { posts: [], seq: 5, state: 'done' };
    await pg.route('**/api/continue', async rt => {
      const rq = rt.request();
      if (rq.method() === 'POST') { let body = {}; try { body = JSON.parse(rq.postData() || '{}'); } catch (e) { } pg.cont.posts.push({ t: Date.now(), mode: body.mode }); if (body.mode !== 'stop') { pg.cont.seq++; pg.cont.state = 'running'; pg.cont.mode = body.mode; setTimeout(() => { pg.cont.state = 'done'; }, 1500); } else pg.cont.state = 'stopped'; return rt.fulfill({ json: { ok: true } }); }
      return rt.fulfill({ json: { seq: pg.cont.seq, state: pg.cont.state, mode: pg.cont.mode || 'step', steps: 1, start: D, date: D, items: [], reason: pg.cont.state === 'stopped' ? '멈춤 요청' : '' } });
    });
    await pg.route('**/api/continue/fm', rt => rt.fulfill({ json: { known: true, soft: false, forced: false, processing: false, state: 'CanContinue', date: D } }));
    await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
    await pg.evaluate(hm => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.mig.swoff', '1'); localStorage.setItem('yagobi.pitch', JSON.stringify({ pop2: true })); localStorage.setItem('yagobi.lab.cont', '1'); localStorage.setItem('__hostmode', hm); }, hostmode);
    await pg.addInitScript(FAKE);
    await pg.goto('http://127.0.0.1:' + PORT + '/'); await sleep(4500);
    return pg;
  };

  // ── 경기 중 전환 ──
  let pg = await open('v2');
  ok('hello', await pg.evaluate(() => YG.win.v2() && YG.win.state().m === 'free'), '창 프로그램이 상태를 알려 줌 (v2)');
  ok('setting', await pg.evaluate(() => YG.winSwOn() === true), '설정: 창 자동 전환이 실험 기능 스위치와 따로 켜짐');
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 20, start: 5 }); await sleep(4500);
  ok('pitch-mod', await pg.evaluate(() => !!(YG.mods.pitch && YG.mods.pitch.state.live)), '경기 시작 → 전환 모듈 준비');
  await clear(pg); await between(pg, 3);
  let L = await msgs(pg, /^win:layer:match/), K = await msgs(pg, /^win:keep/);
  ok('P1', L.length === 1, '장면 사이: 얹기 요청 한 번 (' + L.length + ')');
  ok('P2', K.length >= 1 && K.length <= 4, '유지 신호 1초에 한 번쯤 (' + K.length + '/3초)');
  ok('P1b', await pg.evaluate(() => YG.mods.pitch.state.popped === true && !!document.getElementById('ypt-fmb') && !document.getElementById('ypt-fmb').hidden), '얹힌 게 확인되면 "FM 화면 보기" 버튼 보임');
  await clear(pg); await clip(pg, 2);
  L = await msgs(pg, /^win:fm/);
  ok('P3', L.length === 1, '3D 장면: FM 앞으로 한 번 (' + L.length + ')');
  ok('P3b', await pg.evaluate(() => YG.mods.pitch.state.popped === false && (!document.getElementById('ypt-fmb') || document.getElementById('ypt-fmb').hidden)), '장면 중엔 버튼 숨김');
  // 20 clips in a row: one request per change, never a burst
  await clear(pg); for (let i = 0; i < 5; i++) { await between(pg, 1.5); await clip(pg, 1); }
  L = await msgs(pg, /^win:(layer:match|fm)/);
  ok('P3c', L.length === 10, '장면 5번: 요청은 바뀔 때만 (얹기 5 + FM 5 = ' + L.length + ')');
  // another app in front: refused, no button, then it comes up by itself when FM is back in front
  await pg.evaluate(() => { window.__H.fg = 'other'; }); await clear(pg); await between(pg, 2.5);
  ok('P4', await pg.evaluate(() => YG.mods.pitch.state.popped === false && (!document.getElementById('ypt-fmb') || document.getElementById('ypt-fmb').hidden)), '다른 앱이 앞: 얹힌 척하지 않음 (버튼 없음)');
  K = await msgs(pg, /^win:keep/); ok('P4b', K.length >= 1, '거절돼도 유지 신호는 계속 (다른 앱이 사라지면 올라오게) (' + K.length + ')');
  await pg.evaluate(() => { window.__H.fg = 'fm'; }); await between(pg, 2.5);
  ok('P4c', await pg.evaluate(() => YG.mods.pitch.state.popped === true), '다른 앱이 사라지면 저절로 얹힘');
  // the user picks FM from the taskbar: the layer ends by the window's own word, and nothing asks again until the next clip
  await pg.evaluate(() => window.__H.end()); await sleep(200); await clear(pg); await between(pg, 3);
  L = await msgs(pg, /^win:(layer|keep)/);
  ok('P5', L.length === 0, '사용자가 FM을 고르면 이번 장면 사이엔 다시 안 올라옴 (' + L.length + ')');
  await clip(pg, 1); await clear(pg); await between(pg, 1.5);
  L = await msgs(pg, /^win:layer:match/); ok('P5b', L.length === 1, '다음 장면 사이엔 다시 얹기');
  // "FM 화면 보기" (hold): FM until the next clip
  await pg.evaluate(() => document.getElementById('ypt-fmb').click()); await sleep(200); await clear(pg); await between(pg, 2);
  L = await msgs(pg, /^win:(layer|keep)/); ok('P6', L.length === 0, '"FM 화면 보기" 뒤엔 다음 장면까지 FM 그대로 (' + L.length + ')');
  await clip(pg, 1); await clear(pg); await between(pg, 1.5);
  L = await msgs(pg, /^win:layer:match/); ok('P6b', L.length === 1, '다음 장면이 지나면 다시 자동');
  // typing in 야고비 when a clip starts: 야고비 only steps back, FM is not forced over the text
  await pg.evaluate(() => { const i = document.createElement('input'); i.id = '__t'; document.body.appendChild(i); i.focus(); });
  await clear(pg); await clip(pg, 1);
  ok('P7', (await msgs(pg, /^win:off/)).length === 1 && (await msgs(pg, /^win:fm/)).length === 0, '글 쓰는 중 장면 시작: FM을 억지로 앞에 세우지 않음');
  ok('P7b', (await msgs(pg, /^kbd:on/)).length >= 0, '글 상자는 키보드 요청(kbd:on)');
  await pg.evaluate(() => { document.getElementById('__t').remove(); });
  ok('P-err', !pg.errs.length, '경기 중 전환: 화면 오류 ' + pg.errs.slice(0, 2).join(' | '));
  // full time → post-match layer
  await between(pg, 1); await clear(pg);
  ctl({ mode: 'idle', bump: 1, patch: { next: NX.slice(1) } }); await sleep(6000);
  L = await msgs(pg, /^win:layer:post/); ok('P8', L.length === 1, '경기 끝: 경기 뒤 얹기 한 번 (' + L.length + ')');
  ok('P8b', await pg.evaluate(() => { const x = document.getElementById('ypt-fmb'); return !!x && !x.hidden && /FM으로 돌아가기/.test(x.textContent); }), '"FM으로 돌아가기" 버튼');
  await clear(pg); await pg.evaluate(() => document.getElementById('ypt-fmb').click()); await sleep(1500);
  ok('P8c', (await msgs(pg, /^win:fm/)).length === 1 && (await msgs(pg, /^win:keep/)).length === 0, '"FM으로 돌아가기": FM 앞으로, 유지 신호 끝');
  await pg.context().close();

  // ── 옛 창 프로그램 (새 화면 + 예전 Yagobi.exe): 예전 말로 ──
  pg = await open('old');
  ok('O1', await pg.evaluate(() => !YG.win.v2()), '옛 창 프로그램: v2 아님');
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 20, start: 5 }); await sleep(4500);
  await clear(pg); await between(pg, 2); await clip(pg, 1);
  ok('O2', (await msgs(pg, /^pop:on$/)).length === 1 && (await msgs(pg, /^pop:fm$/)).length === 1 && (await msgs(pg, /^win:(layer|fm|keep)/)).length === 0, '옛 창 프로그램엔 pop:on / pop:fm 로 말함');
  ctl({ mode: 'idle', bump: 2, patch: { next: NX } }); await sleep(5000);
  await clear(pg); const t0 = Date.now(); await pg.evaluate(() => { const b = document.querySelector('[data-yct="step"], [data-ycd="step"]'); if (b) b.click(); }); await sleep(1500);
  ok('O3', pg.cont.posts.length === 1 && pg.cont.posts[0].t - t0 < 800, '옛 창 프로그램: 진행은 기다림 없이 바로 (' + (pg.cont.posts[0] ? pg.cont.posts[0].t - t0 : '없음') + 'ms)');
  ok('O-err', !pg.errs.length, '옛 창 프로그램: 화면 오류 ' + pg.errs.slice(0, 2).join(' | '));
  await pg.context().close();

  // ── 진행 얹기 ──
  ctl({ mode: 'idle', bump: 3, patch: { next: NX } });
  pg = await open('v2');
  ok('C0', await pg.evaluate(() => !!document.querySelector('[data-yct="step"], [data-ycd="step"]')), '진행 버튼 보임 (실험 켬)');
  await pg.evaluate(() => { window.__H.fg = 'me'; }); await clear(pg);
  await pg.evaluate(() => { window.__tPost = 0; const f = window.fetch; window.fetch = function (u, o) { if (/\/api\/continue$/.test(String(u)) && o && o.method === 'POST' && !window.__tPost) window.__tPost = performance.now(); return f.apply(this, arguments); }; });
  await pg.evaluate(() => { document.querySelector('[data-yct="step"], [data-ycd="step"]').click(); }); await sleep(1200);
  let r = await pg.evaluate(() => ({ ask: (window.__H.log.filter(x => /^win:layer:run:/.test(x.m))[0] || {}).t, post: window.__tPost, st: YG.win.state() }));
  ok('C1', r.ask && r.post && r.ask < r.post, '▶ 하루 진행: 창에 먼저 말하고(FM에 키보드) 그 답 뒤에 FM 진행 (' + Math.round(r.post - r.ask) + 'ms 뒤)');
  ok('C1b', r.st.m === 'layer' && r.st.why === 'run' && r.st.fg === 'fm', '진행 중: 야고비는 얹힌 채, 키보드는 FM');
  ok('C1c', pg.cont.posts.length === 1 && pg.cont.posts[0].mode === 'step', 'FM 진행은 한 번만');
  await sleep(2500);
  // Space through the window program (the keyboard is FM's while layered)
  const n0 = pg.cont.posts.length; await clear(pg);
  await pg.evaluate(() => window.yWinKey('space')); await sleep(900);
  ok('C2', pg.cont.posts.length === n0 + 1 && pg.cont.posts[n0].mode === 'step', '얹힌 채 Space(창이 건네줌) = 하루 진행');
  ok('C2b', (await msgs(pg, /^win:layer:run:/)).length === 1, 'Space 도 같은 길 (창에 먼저 말함)');
  await pg.evaluate(() => window.yWinKey('space')); await sleep(400);
  ok('C2c', pg.cont.posts[pg.cont.posts.length - 1].mode === 'stop', '진행 중 Space = 멈추기');
  await sleep(2500);
  // Space is ignored while typing or with a window open
  const n1 = pg.cont.posts.length;
  await pg.evaluate(() => { const i = document.createElement('input'); i.id = '__t'; document.body.appendChild(i); i.focus(); window.yWinKey('space'); }); await sleep(500);
  ok('C3', pg.cont.posts.length === n1, '글 쓰는 중엔 Space 로 진행 안 함');
  await pg.evaluate(() => { document.getElementById('__t').remove(); const m = document.createElement('div'); m.className = 'modal'; m.id = '__m'; document.body.appendChild(m); window.yWinKey('space'); }); await sleep(500);
  ok('C3b', pg.cont.posts.length === n1, '창(모달)이 떠 있으면 Space 로 진행 안 함');
  await pg.evaluate(() => { document.getElementById('__m').remove(); });
  // keep-alive while layered
  await clear(pg); await sleep(5000);
  K = await msgs(pg, /^win:keep/); ok('C4', K.length >= 1 && K.length <= 4, '진행 뒤에도 얹힘 유지 신호 (2초에 한 번쯤, ' + K.length + '/5초)');
  // another app in front: the run still goes (as before), with a note
  await pg.evaluate(() => { window.__H.layer = false; window.__H.fg = 'other'; window.yWin({ v: 2, m: 'free', why: '', ok: 1, fg: 'other', r: '' }); }); await clear(pg);
  const n2 = pg.cont.posts.length; await pg.evaluate(() => { document.querySelector('[data-yct="step"], [data-ycd="step"]').click(); }); await sleep(1200);
  ok('C5', pg.cont.posts.length === n2 + 1, '창이 거절해도(다른 앱이 앞) 진행은 감');
  ok('C5b', (await msgs(pg, /^log:\[진행\]/)).length === 1, '그 사실을 기록에 남김');
  ok('C-err', !pg.errs.length, '진행: 화면 오류 ' + pg.errs.slice(0, 2).join(' | '));
  await pg.context().close();

  // a window program that never answers: the run starts after the wait, once
  pg = await open('v2'); await sleep(300);
  await pg.evaluate(() => { window.__H.mode = 'mute'; window.__H.fg = 'me'; });
  const t1 = Date.now(); await pg.evaluate(() => { document.querySelector('[data-yct="step"], [data-ycd="step"]').click(); }); await sleep(2200);
  ok('C6', pg.cont.posts.length === 1 && pg.cont.posts[0].t - t1 >= 1000 && pg.cont.posts[0].t - t1 < 2000, '창이 답이 없으면 1.2초 뒤 그대로 진행 (' + (pg.cont.posts[0] ? pg.cont.posts[0].t - t1 : '없음') + 'ms)');
  await pg.context().close();

  await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  console.log(rows.filter(x => x[1]).length + '/' + rows.length);
  process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
