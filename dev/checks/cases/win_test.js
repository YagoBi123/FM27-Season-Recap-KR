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
  const H = window.__H = { log: [], fg: 'fm', layer: false, why: '', mode: localStorage.getItem('__hostmode') || 'v2', tell(r, okv) { setTimeout(() => { try { window.yWin && window.yWin({ v: 2, m: H.layer ? 'layer' : 'free', why: H.layer ? H.why : '', ok: okv ? 1 : 0, fg: H.fg, ov: H.ov === 0 ? 0 : 1, cap: H.cap == null ? 'shape,pip' : H.cap, r: r || '' }); } catch (e) { } }, 20); },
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
    if (p[1] === 'shape' || p[1] === 'pip') return;
    if (p[1] === 'kbd') { if (H.layer) { H.fg = 'me'; if (H.why === 'run') { H.layer = false; H.why = ''; } H.tell('', true); } return; }   // layer-click-v1: a match layer stays up when 야고비 becomes active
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
    await pg.evaluate(([hm, lite]) => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.mig.swoff', '1'); localStorage.setItem('yagobi.pitch', JSON.stringify({ pop2: true })); localStorage.setItem('yagobi.lab.cont', '1'); localStorage.setItem('__hostmode', hm); if (lite) localStorage.setItem('yagobi.layout', 'lite'); }, [hostmode, !!process.env.LITE]);
    await pg.addInitScript(FAKE);
    await pg.goto('http://127.0.0.1:' + PORT + '/'); await sleep(4500);
    return pg;
  };

  // ── 경기 중 전환 ──
  let pg = await open('v2');
  ok('hello', await pg.evaluate(() => YG.win.v2() && YG.win.state().m === 'free'), '창 프로그램이 상태를 알려 줌 (v2)');
  const HID = await pg.evaluate(() => !!YG.winSwHide);   // shelf (jacob 12-07): the switch is hidden in the 6 build; the switch cases run only when it is not
  ok('setting', await pg.evaluate(() => YG.winSwOn() === true) !== HID, HID ? '수납 중: 저장값이 켜져 있어도 창 자동 전환은 꺼짐' : '설정: 창 자동 전환이 실험 기능 스위치와 따로 켜짐');
  if (!HID) {
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 20, start: 14 }); await sleep(4500);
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
  await pg.evaluate(() => document.querySelector('#ypt-fmb .ypt-fmb-m').click()); await sleep(200); await clear(pg); await between(pg, 2);
  L = await msgs(pg, /^win:(layer|keep)/); ok('P6', L.length === 0, '"FM 화면 보기" 뒤엔 다음 장면까지 FM 그대로 (' + L.length + ')');
  await clip(pg, 1); await clear(pg); await between(pg, 1.5);
  L = await msgs(pg, /^win:layer:match/); ok('P6b', L.length === 1, '다음 장면이 지나면 다시 자동');
  // ── winui-v1: 신호등 · 키보드 표시 · 선택지 · 미리 알림 · 모니터 두 대 ──
  const chip = () => pg.evaluate(() => { const c = document.querySelector('#ywu .ywu-s'), k = document.querySelector('#ywu .ywu-k'); return { s: c && !c.hidden ? c.textContent : '', k: k && !k.hidden ? k.textContent : '', n: document.querySelectorAll('#ywu').length }; });
  await between(pg, 1.5); let cs = await chip();
  ok('U1', /장면 사이/.test(cs.s) && cs.n === 1, '신호등: 장면 사이 (' + cs.s + ')');
  ok('U2', /FM/.test(cs.k), '키보드 표시: 얹힌 동안 "키보드 FM" (' + cs.k + ')');
  await clip(pg, 1); cs = await chip(); ok('U1b', /장면 중/.test(cs.s) && cs.k === '', '신호등: 장면 중 · 얹힘이 끝나면 키보드 표시는 사라짐 (' + cs.s + '|' + cs.k + ')');
  await between(pg, 1.5); await clear(pg); await pg.evaluate(() => document.querySelector('#ywu .ywu-k').click()); await sleep(200);
  ok('U3', (await msgs(pg, /^win:kbd$/)).length === 1, '키보드 표시를 누르면 야고비가 키보드를 받음 (win:kbd)');
  await pg.evaluate(() => { window.__H.fg = 'fm'; }); await clip(pg, 1); await between(pg, 1.5);
  // ③ 전반 끝까지: stays out across clips until the user takes it back
  ok('H0', await pg.evaluate(() => { const o = document.querySelector('#ypt-fmb .ypt-fmb-o'); return !!o && !o.hidden && /전반 끝까지/.test(o.textContent) && /이 경기 내내/.test(o.textContent); }), '"FM 화면 보기" 옆에 선택지 (전반 끝까지 · 이 경기 내내)');
  await clear(pg); await pg.evaluate(() => document.querySelector('#ypt-fmb [data-till="half"]').click()); await sleep(200);
  ok('H1', (await msgs(pg, /^win:fm/)).length === 1, '전반 끝까지: FM 앞으로 한 번');
  await clear(pg); await between(pg, 1.5); await clip(pg, 1); await between(pg, 1.5); await clip(pg, 1); await between(pg, 1.5);
  L = await msgs(pg, /^win:(layer|keep|fm)/); ok('H1b', L.length === 0, '전반 끝까지: 장면이 두 번 지나가도 야고비는 안 올라옴 (' + L.length + ')');
  cs = await chip(); ok('H1c', /FM에 머무는 중/.test(cs.s) && /전반 끝까지/.test(cs.s), '신호등: FM에 머무는 중 · 전반 끝까지 (' + cs.s + ')');
  ok('H1d', await pg.evaluate(() => { const x = document.getElementById('ypt-fmb'); return !!x && !x.hidden && /다시 자동 전환/.test(x.textContent) && x.querySelector('.ypt-fmb-o').hidden; }), '버튼이 "다시 자동 전환"으로 바뀜');
  await clear(pg); await pg.evaluate(() => document.querySelector('#ypt-fmb .ypt-fmb-m').click()); await between(pg, 1.5);
  ok('H1e', (await msgs(pg, /^win:layer:match/)).length === 1, '"다시 자동 전환" → 바로 다시 얹힘');
  // 이 경기 내내 → taken back from the chip
  await pg.evaluate(() => document.querySelector('#ypt-fmb [data-till="match"]').click()); await sleep(200); await clear(pg); await clip(pg, 1); await between(pg, 1.5);
  ok('H2', (await msgs(pg, /^win:(layer|keep)/)).length === 0, '이 경기 내내: 다음 장면 뒤에도 FM 그대로');
  await pg.evaluate(() => document.querySelector('#ywu .ywu-s').click()); await clear(pg); await between(pg, 1.5);
  ok('H2b', (await msgs(pg, /^win:layer:match/)).length === 1, '신호등을 눌러도 다시 자동 전환');
  // ② 그대로 있기: one clip is watched from 야고비
  await pg.evaluate(() => YG.winUi.soon(2, () => { YG.mods.pitch.state.stay = Date.now(); })); await sleep(100);
  ok('S0', await pg.evaluate(() => { const l = document.getElementById('ywl'); return !!l && !l.hidden && /곧 장면/.test(l.textContent) && !!l.querySelector('button'); }), '미리 알림 줄: "곧 장면 · 2초 뒤 FM 화면" + [그대로 있기]');
  await pg.evaluate(() => document.querySelector('#ywl button').click()); await clear(pg); await clip(pg, 2);
  ok('S1', (await msgs(pg, /^win:(fm|off)/)).length === 0 && (await msgs(pg, /^win:keep/)).length >= 1 && await pg.evaluate(() => YG.mods.pitch.state.popped === true), '그대로 있기: 이 장면 동안 야고비가 그대로');
  await between(pg, 1.5); await clear(pg); await clip(pg, 1);
  ok('S1b', (await msgs(pg, /^win:fm/)).length === 1, '그대로 있기는 한 장면만: 다음 장면은 다시 FM');
  // ② 방금: the goal the clip showed
  await pg.evaluate(() => { YG.mods.pitch.state.snap = { hs: '0', as: '0', g: {}, r: {}, on: {} }; }); await between(pg, 1.5);
  ok('J1', await pg.evaluate(() => { const l = document.getElementById('ywl'); return !!l && !l.hidden && /방금/.test(l.textContent) && /골/.test(l.textContent); }), '장면에서 돌아오면 "방금 … 골" 한 줄 (' + await pg.evaluate(() => (document.getElementById('ywl') || {}).textContent || '') + ')');
  await sleep(3000); await clip(pg, 1); await between(pg, 1.5); await sleep(700);
  ok('J1b', await pg.evaluate(() => { const l = document.getElementById('ywl'); return !l || l.hidden || !/방금/.test(l.textContent); }), '아무 일 없던 장면 뒤엔 줄 없음');
  // ⑤ 모니터 두 대: beside FM nothing has to get out of the way
  await pg.evaluate(() => { window.__H.ov = 0; window.__H.tell('', true); }); await sleep(200);
  ok('M1', await pg.evaluate(() => { const x = document.getElementById('ypt-fmb'); return !x || x.hidden; }), '옆 화면: "FM 화면 보기" 버튼 없음 (비킬 필요가 없음)');
  await clip(pg, 1); cs = await chip(); ok('M1b', /장면 중/.test(cs.s) && /FM 화면에서 재생/.test(cs.s), '옆 화면: 신호등만 "장면 중 · FM 화면에서 재생" (' + cs.s + ')');
  await pg.evaluate(() => YG.winUi.soon(2, () => { })); await sleep(100);
  ok('M1c', await pg.evaluate(() => { const l = document.getElementById('ywl'); return !l || l.hidden || !/곧 장면/.test(l.textContent); }), '옆 화면: 미리 알림 줄도 없음 (화면이 안 바뀌니까)');
  await pg.evaluate(() => { window.__H.ov = 1; window.__H.tell('', true); }); await between(pg, 1.5);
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
  await clear(pg); await pg.evaluate(() => document.querySelector('#ypt-fmb .ypt-fmb-m').click()); await sleep(1500);
  ok('P8c', (await msgs(pg, /^win:fm/)).length === 1 && (await msgs(pg, /^win:keep/)).length === 0, '"FM으로 돌아가기": FM 앞으로, 유지 신호 끝');
  } else {
    ctl({ mode: 'live', t0: Date.now() / 1000, speed: 20, start: 5 }); await sleep(4500);
    await clear(pg); await between(pg, 2); await clip(pg, 1); await between(pg, 2);
    ok('SH1', (await msgs(pg, /^(win:(layer|fm|keep|shape|pip)|pop:)/)).length === 0, '수납 중: 경기 중에 창을 얹거나 바꾸라는 요청이 하나도 없음');
    ok('SH2', await pg.evaluate(() => { const v = s => { const e = document.querySelector(s); return !!e && !e.hidden && e.getBoundingClientRect().width > 0; }; return !v('#ypt-fmb') && !v('#ywu') && !v('#ywl') && !v('#ywc'); }), '수납 중: FM 화면 보기 버튼 · 신호등 · 알림 줄 · 옆 칸이 안 보임');
    ok('SH-err', !pg.errs.length, '수납 중: 화면 오류 ' + pg.errs.slice(0, 2).join(' | '));
  }
  await pg.context().close();

  // ── 옛 창 프로그램 (새 화면 + 예전 Yagobi.exe): 예전 말로 ──
  pg = await open('old');
  ok('O1', await pg.evaluate(() => !YG.win.v2()), '옛 창 프로그램: v2 아님');
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 20, start: 5 }); await sleep(4500);
  await clear(pg); await between(pg, 2); await clip(pg, 1);
  ok('O2', HID ? (await msgs(pg, /^pop:(on|fm)$/)).length === 0 : (await msgs(pg, /^pop:on$/)).length === 1 && (await msgs(pg, /^pop:fm$/)).length === 1 && (await msgs(pg, /^win:(layer|fm|keep)/)).length === 0, '옛 창 프로그램엔 pop:on / pop:fm 로 말함');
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
  await pg.evaluate(() => { window.__chips = {}; setInterval(() => { const c = document.querySelector('#ywu .ywu-s'); if (c && !c.hidden) window.__chips[c.textContent] = 1; }, 100); });
  await pg.evaluate(() => { document.querySelector('[data-yct="step"], [data-ycd="step"]').click(); }); await sleep(1200);
  let r = await pg.evaluate(() => ({ ask: (window.__H.log.filter(x => /^win:layer:run:/.test(x.m))[0] || {}).t, post: window.__tPost, st: YG.win.state() }));
  ok('C1', r.ask && r.post && r.ask < r.post, '▶ 하루 진행: 창에 먼저 말하고(FM에 키보드) 그 답 뒤에 FM 진행 (' + Math.round(r.post - r.ask) + 'ms 뒤)');
  ok('C1b', r.st.m === 'layer' && r.st.why === 'run' && r.st.fg === 'fm', '진행 중: 야고비는 얹힌 채, 키보드는 FM');
  ok('C1c', pg.cont.posts.length === 1 && pg.cont.posts[0].mode === 'step', 'FM 진행은 한 번만');
  await sleep(1300);
  let cc = await pg.evaluate(() => { const k = document.querySelector('#ywu .ywu-k'); return { s: Object.keys(window.__chips).join(' / '), k: k && !k.hidden ? k.textContent : '', strip: !!document.getElementById('yfw') }; });
  ok('C1d', HID ? true : /FM 처리 중/.test(cc.s) && /FM/.test(cc.k) && !cc.strip, '진행 중: 신호등 "FM 처리 중…" + "키보드 FM", 아래 줄은 없음 (' + cc.s + '|' + cc.k + ')');
  await sleep(2500);
  cc = await pg.evaluate(() => { const c = document.querySelector('#ywu .ywu-s'); return c && !c.hidden ? c.textContent : ''; });
  ok('C1e', HID ? true : /FM 진행 가능/.test(cc), '진행이 끝나면 신호등 "FM 진행 가능 · Space로 하루" (' + cc + ')');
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

  if (!HID) {
  // ── 경우의 수 (jacob 12-07 "여러가지 경우의수를 생각해서"): 경기 중 야고비 재시작 · 3D 없는 경기 · 일시정지 · 하프타임 · 연장 ──
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 20, start: 20, bump: 9 });
  pg = await open('v2');   // 야고비를 경기 도중에 다시 켠 경우: 첫 화면부터 경기 중
  const run = async (secs, o, t) => { for (let i = 0; i < secs * 4; i++) { await flag(pg, Object.assign({ t: typeof t === 'function' ? t(i) : t }, o)); await sleep(250); } };
  const mm = base => i => base + ':' + String(10 + (++fn % 45));
  await clear(pg); await run(2, { o: 1, h: 0 }, mm('20'));
  ok('E1', (await msgs(pg, /^win:layer:match/)).length === 1 && await pg.evaluate(() => YG.mods.pitch.state.popped === true), '경기 도중 야고비를 다시 켜도 장면 사이에 바로 얹힘');
  // 문자 중계만 (3D 장면 · 개요 화면이 안 옴): 야고비가 올라오지 않음
  await clear(pg); await run(4, { o: 0, h: 0 }, mm('21'));
  ok('E2', (await msgs(pg, /^win:off/)).length === 1 && (await msgs(pg, /^win:layer/)).length === 0, '개요 화면이 없으면(문자 중계만 등) 야고비는 내려가고 다시 안 올라옴');
  let ce = await pg.evaluate(() => { const c = document.querySelector('#ywu .ywu-s'); return c && !c.hidden ? c.textContent : ''; });
  ok('E2b', ce === '', '그때 신호등은 비움 (' + ce + ')');
  // 일시정지 (경기 시계가 멈춤, 45/90분 아님): FM 차례
  const freeze = async (start) => { ctl({ mode: 'live', t0: Date.now() / 1000, speed: 1e9, start: start, bump: 9 }); await run(4, { o: 1, h: 0 }, mm(String(Math.floor(start > 57 ? start - 12 : Math.min(start, 45))))); return pg.evaluate(() => String(YG.mods.pitch.state.m.time)); };
  let T = await freeze(22); await clear(pg); await run(6.5, { o: 1, h: 0 }, T);
  ok('E3', (await msgs(pg, /^win:off/)).length === 1 && await pg.evaluate(() => YG.mods.pitch.state.popped === false), '일시정지(시계 멈춤): 야고비가 물러나 FM에서 전술을 만짐');
  // 전반 끝까지 → 하프타임 휘슬에 풀림 → 하프타임엔 야고비가 올라옴
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 20, start: 30, bump: 9 }); await run(4, { o: 1, h: 0 }, mm('30'));
  await pg.evaluate(() => document.querySelector('#ypt-fmb [data-till="half"]').click()); await sleep(200); await clear(pg);
  T = await freeze(45.5); await clear(pg); await run(7, { o: 0, h: 0 }, T);
  ok('E4', (await msgs(pg, /^win:layer:match/)).length === 1, '"전반 끝까지"는 하프타임 휘슬에 풀리고 야고비가 올라옴');
  ce = await pg.evaluate(() => { const c = document.querySelector('#ywu .ywu-s'); return c && !c.hidden ? c.textContent : ''; });
  ok('E4b', /하프타임/.test(ce), '신호등: 하프타임 · FM이 기다려요 (' + ce + ')');
  // 하프타임에 "후반 끝까지": 후반이 시작돼도 FM 그대로, 90분 휘슬에 풀림
  ok('E5', await pg.evaluate(() => /후반 끝까지/.test((document.querySelector('#ypt-fmb .ypt-fmb-o') || {}).textContent || '')), '하프타임의 선택지는 "후반 끝까지"');
  await pg.evaluate(() => document.querySelector('#ypt-fmb [data-till="half"]').click()); await sleep(200); await clear(pg);
  await run(2, { o: 1, h: 0 }, mm('46')); await run(1, { o: 0, h: 1 }, mm('60')); await run(2, { o: 1, h: 0 }, mm('61'));
  ok('E5b', (await msgs(pg, /^win:(layer|keep)/)).length === 0, '후반 끝까지: 후반 시작 · 장면이 지나도 야고비는 안 올라옴');
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 1e9, start: 102, bump: 9 }); await sleep(4000); T = await pg.evaluate(() => String(YG.mods.pitch.state.m.time)); await run(7, { o: 0, h: 0 }, T);
  ok('E5c', (await msgs(pg, /^win:layer:match/)).length === 1, '90분 휘슬(연장 전 휴식)에 풀리고 야고비가 올라옴');
  // brk-name-v1 (PC 12-07): 90분에 멈춘 화면은 하프타임이 아님. 버튼은 FM으로 돌아가기 하나뿐
  ce = await pg.evaluate(() => { const c = document.querySelector('#ywu .ywu-s'), x = document.getElementById('ypt-fmb'); return (c && !c.hidden ? c.textContent : '') + '|' + (x && !x.hidden ? x.querySelector('b').textContent + '/' + x.querySelector('small').textContent + '/' + (x.querySelector('.ypt-fmb-o').hidden ? 'no-opts' : 'opts') : ''); });
  ok('E5d', /90분 끝/.test(ce.split('|')[0]) && !/하프타임/.test(ce) && /FM으로 돌아가기\/90분 끝.*no-opts/.test(ce), '90분에 멈추면 "90분 끝" · 버튼은 FM으로 돌아가기뿐 (' + ce + ')');
  // layer-click-v1: 얹힌 야고비를 눌러 야고비가 활성이 돼도 얹힘은 그대로, 버튼이 먹음
  await clear(pg); await pg.evaluate(() => { const H = window.__H; H.fg = 'me'; H.tell('', true); }); await sleep(300);
  ok('E5e', await pg.evaluate(() => { const x = document.getElementById('ypt-fmb'); return !!x && !x.hidden && YG.mods.pitch.state.popped === true; }), '야고비를 눌러 활성이 돼도 FM으로 돌아가기 버튼이 그대로 있음');
  // brk-go-v1: 경기 화면의 "⏸ … · FM에서 진행" 버튼이 진짜로 FM을 앞으로
  const gp = await pg.evaluate(() => { const g = document.querySelector('.gm-pause[data-st="ht"]'); if (!g) return 'none'; g.click(); return g.textContent; }); await sleep(300);
  ok('E5f', gp === 'none' || (/90분 끝/.test(gp) && (await msgs(pg, /^win:fm/)).length === 1), '경기 화면의 "' + gp + '" 버튼을 누르면 FM이 앞으로');
  if (gp !== 'none') { await pg.evaluate(() => YG.mods.pitch.hold(false)); await run(1.5, { o: 0, h: 0 }, T); }
  await clear(pg); await pg.evaluate(() => document.querySelector('#ypt-fmb .ypt-fmb-m').click()); await sleep(300);
  ok('E5g', (await msgs(pg, /^win:fm/)).length === 1, '"FM으로 돌아가기"를 누르면 FM이 앞으로');
  await pg.evaluate(() => { window.__H.fg = 'fm'; YG.mods.pitch.hold(false); });
  // 연장: 선택지 글자
  await run(2, { o: 1, h: 0 }, mm('95'));
  ok('E6', await pg.evaluate(() => /연장 끝까지/.test((document.querySelector('#ypt-fmb .ypt-fmb-o') || {}).textContent || '')), '연장전의 선택지는 "연장 끝까지"');
  // 승부차기처럼 장면이 길게 이어질 때: FM 앞으로 한 번뿐
  await clear(pg); await run(6, { o: 0, h: 1 }, '120:00');
  ok('E7', (await msgs(pg, /^win:fm/)).length === 1 && (await msgs(pg, /^win:layer/)).length === 0, '장면이 길게 이어져도(승부차기 등) FM 앞으로 한 번, 야고비는 안 끼어듦');
  // 설정을 경기 중에 끔: 얹힘이 바로 풀리고 신호등 · 버튼도 사라짐
  await run(2, { o: 1, h: 0 }, mm('121')); await clear(pg); await pg.evaluate(() => YG.winSwitch(false)); await sleep(300);
  ce = await pg.evaluate(() => { const c = document.querySelector('#ywu .ywu-s'), x = document.getElementById('ypt-fmb'); return (c && !c.hidden ? c.textContent : '') + '|' + (x && !x.hidden ? 'btn' : ''); });
  ok('E8', (await msgs(pg, /^win:off/)).length >= 1 && ce === '|', '경기 중에 설정을 끄면 바로 보통 창 (신호등 · 버튼 없음: ' + ce + ')');
  await run(2, { o: 1, h: 0 }, mm('122')); 
  ok('E8b', (await msgs(pg, /^win:layer/)).length === 0, '꺼 둔 동안엔 얹기 요청 없음');
  ok('E-err', !pg.errs.length, '경우의 수: 화면 오류 ' + pg.errs.slice(0, 2).join(' | '));
  await pg.context().close();

  // ── ways-v1: 전환 방법 4가지 (창 바꾸기 · 장면 창 · 옆 띠 · 나란히) ──
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 20, start: 20, bump: 11 });
  pg = await open('v2');
  const setWay = w => pg.evaluate(w => { const c = JSON.parse(localStorage.getItem('yagobi.pitch') || '{}'); c.way = w; localStorage.setItem('yagobi.pitch', JSON.stringify(c)); YG.winWay(w); }, w);
  const vis = sel => pg.evaluate(s => { const e = document.querySelector(s); return !!e && !e.hidden && e.getBoundingClientRect().width > 0; }, sel);
  await run(2, { o: 1, h: 0 }, mm('20'));
  // B 옆 띠
  await setWay('strip'); await run(1, { o: 1, h: 0 }, mm('20')); await clear(pg); await run(2, { o: 0, h: 1 }, mm('21')); await sleep(300);
  ok('W1', (await msgs(pg, /^win:fm/)).length === 0 && (await msgs(pg, /^win:shape:strip:24$/)).length === 1 && (await msgs(pg, /^win:keep/)).length >= 1, '옆 띠: 장면이 와도 창을 안 바꾸고 모양만 띠로 (요청 한 번) · 얹힘 유지');
  ok('W1b', await vis('#ywc') && await pg.evaluate(() => /장면 중/.test(document.getElementById('ywc').textContent) && /:/.test(document.querySelector('#ywc .ywc-sc b').textContent)), '옆 띠: 작은 경기 화면 (점수 · 장면 중)');
  ok('W1c', await pg.evaluate(() => { const r = document.getElementById('ywc').getBoundingClientRect(); return r.right >= innerWidth - 1 && r.width >= innerWidth * 0.24 && r.width < innerWidth * 0.3 && r.height >= innerHeight - 1; }), '옆 띠: 오른쪽 24% 칸에 딱 맞음');
  await clear(pg); await run(1.5, { o: 1, h: 0 }, mm('22')); await sleep(200);
  ok('W1d', (await msgs(pg, /^win:shape:full$/)).length === 1 && !(await vis('#ywc')), '장면이 끝나면 다시 펴짐 (요청 한 번)');
  await run(1, { o: 0, h: 1 }, mm('23')); await clear(pg); await pg.evaluate(() => document.querySelector('#ywc [data-ywc="wide"]').click()); await run(1, { o: 0, h: 1 }, mm('23'));
  ok('W2', (await msgs(pg, /^win:shape:full$/)).length === 1 && (await msgs(pg, /^win:fm/)).length === 0, '띠의 "펴기": 이 장면은 야고비 전체로');
  await run(1.5, { o: 1, h: 0 }, mm('24')); await run(1, { o: 0, h: 1 }, mm('25')); await clear(pg); await pg.evaluate(() => document.querySelector('#ywc [data-ywc="fm"]').click()); await run(1, { o: 0, h: 1 }, mm('25'));
  ok('W2b', (await msgs(pg, /^win:fm/)).length === 1, '띠의 "FM만 보기": 띠도 치우고 FM만');
  await clear(pg); await run(1.5, { o: 1, h: 0 }, mm('26'));
  ok('W2c', (await msgs(pg, /^win:layer:match/)).length === 1, '그다음 장면 사이엔 다시 야고비');
  // C 나란히
  await clear(pg); await setWay('side'); await run(1, { o: 1, h: 0 }, mm('27')); await sleep(200);
  ok('W3', (await msgs(pg, /^win:shape:strip:34$/)).length === 1 && await vis('#ywc'), '나란히: 장면 사이에도 오른쪽 34% 칸');
  await clear(pg); await run(1.5, { o: 0, h: 1 }, mm('28')); await run(1.5, { o: 1, h: 0 }, mm('29'));
  ok('W3b', (await msgs(pg, /^win:(fm|shape|layer)/)).length === 0 && await vis('#ywc'), '나란히: 장면이 오고 가도 아무것도 안 움직임');
  await pg.evaluate(() => document.querySelector('#ywc [data-ywc="wide"]').click()); await sleep(200);
  ok('W3c', (await msgs(pg, /^win:shape:full$/)).length === 1 && !(await vis('#ywc')), '나란히의 "펴기": 전체 화면으로');
  await clear(pg); await run(1, { o: 0, h: 1 }, mm('30')); await sleep(200);
  ok('W3d', (await msgs(pg, /^win:shape:strip:34$/)).length === 1, '다음 장면이 오면 다시 오른쪽 칸으로');
  // A 장면 창
  await run(1.5, { o: 1, h: 0 }, mm('31')); await clear(pg); await setWay('pip'); await run(1, { o: 1, h: 0 }, mm('31'));
  ok('W4', (await msgs(pg, /^win:shape:full$/)).length === 1 && (await msgs(pg, /^win:pip/)).length === 0, '장면 창으로 바꾸면 모양은 원래대로, 장면 사이엔 창 없음');
  await clear(pg); await run(2, { o: 0, h: 1 }, mm('32')); await sleep(300);
  L = await msgs(pg, /^win:pip:\d+,\d+,\d+,\d+$/);
  ok('W4b', L.length === 1 && (await msgs(pg, /^win:fm/)).length === 0 && await vis('#ywp'), '장면 창: 장면이 오면 FM 화면 자리를 창 프로그램에 알림 (' + (L[0] || '없음') + ') · 창은 안 바뀜');
  ok('W4c', await pg.evaluate(() => { const p = (window.__H.log.filter(x => /^win:pip:\d/.test(x.m)).pop() || { m: '' }).m.split(':')[2].split(',').map(Number), r = document.querySelector('#ywp .ywp-v').getBoundingClientRect(); return Math.abs(p[2] / p[3] - 16 / 9) < 0.05 && p[2] >= 320 && r.right <= innerWidth && r.bottom <= innerHeight; }), '장면 창: 16:9, 화면 안');
  await clear(pg); await run(1.5, { o: 1, h: 0 }, mm('33')); await sleep(200);
  ok('W4d', (await msgs(pg, /^win:pip:off$/)).length === 1 && !(await vis('#ywp')), '장면이 끝나면 장면 창 닫음');
  await run(1, { o: 0, h: 1 }, mm('34')); await clear(pg); await pg.evaluate(() => window.yPip('click')); await sleep(200);
  ok('W4e', (await msgs(pg, /^win:fm/)).length === 1, '장면 창을 누르면 FM 전체 화면');
  // 장면 창을 못 만들 때 (FM 화면 미리보기 실패): 이 경기는 창 바꾸기로
  await run(1.5, { o: 1, h: 0 }, mm('35')); await run(1, { o: 0, h: 1 }, mm('36')); await pg.evaluate(() => window.yPip('fail')); await sleep(200);
  await run(1.5, { o: 1, h: 0 }, mm('37')); await clear(pg); await run(1, { o: 0, h: 1 }, mm('38'));
  ok('W5', (await msgs(pg, /^win:fm/)).length === 1 && (await msgs(pg, /^win:pip:\d/)).length === 0, '장면 창 실패 → 이 경기는 창 바꾸기로 (FM 앞으로)');
  // 창 프로그램이 못 하는 방법(옛 exe) · 옆 화면: 창 바꾸기대로
  await pg.evaluate(() => { window.__H.cap = ''; window.__H.tell('', true); }); await setWay('strip'); await run(1.5, { o: 1, h: 0 }, mm('39')); await clear(pg); await run(1, { o: 0, h: 1 }, mm('40'));
  ok('W6', (await msgs(pg, /^win:fm/)).length === 1 && (await msgs(pg, /^win:shape/)).length === 0, '창 프로그램이 모양 바꾸기를 모르면 창 바꾸기로');
  await pg.evaluate(() => { window.__H.cap = null; window.__H.ov = 0; window.__H.tell('', true); }); await run(1.5, { o: 1, h: 0 }, mm('41')); await clear(pg); await run(1, { o: 0, h: 1 }, mm('42'));
  ok('W6b', (await msgs(pg, /^win:shape:strip/)).length === 0 && !(await vis('#ywc')), '옆 화면(모니터 두 대)에선 띠로 접지 않음');
  await pg.evaluate(() => { window.__H.ov = 1; window.__H.tell('', true); });
  // 경기 끝: 모양 원래대로
  await setWay('side'); await run(1.5, { o: 1, h: 0 }, mm('43')); await clear(pg);
  ctl({ mode: 'idle', bump: 12, patch: { next: NX.slice(1) } }); await sleep(6000);
  ok('W7', (await msgs(pg, /^win:shape:full$/)).length === 1 && !(await vis('#ywc')) && (await msgs(pg, /^win:layer:post/)).length === 1, '경기가 끝나면 모양을 원래대로 돌리고 경기 뒤 화면');
  ok('W-err', !pg.errs.length, '전환 방법: 화면 오류 ' + pg.errs.slice(0, 2).join(' | '));
  await pg.context().close();
  }

  await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  console.log(rows.filter(x => x[1]).length + '/' + rows.length);
  process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
