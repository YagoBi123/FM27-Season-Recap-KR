// why-v1 (안 될 때 이유 알려주기): one cause and one button for each way it can fail, on the waiting screen of Yagobi.exe and on the dashboard; nothing changes on the PC before a press.
// usage: node whynot_test.js <live dir> [port] [folder for screenshots]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27493), SHOT = process.argv[4], RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'why-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), U = 'http://127.0.0.1:' + PORT;
const CODE = fs.readFileSync(path.join(LIVE, 'mod-whynot.js'), 'utf8'), HOST = fs.readFileSync(path.join(LIVE, '../src/Yagobi/Program.cs'), 'utf8').replace(/\r/g, '');
const WAIT = HOST.match(/WaitingPage = @"([\s\S]*?)";\n/)[1].replace(/""/g, '"').replace('/*why*/', () => CODE);
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + t); };
const F = o => Object.assign({ fm: true, sec: 600, mod: 'ok', loader: true, log: 'now', old: [], undo: false, hid: false, ov: true, fs: 1 }, o);
// Yagobi.exe: answers why:* from window.__f, remembers every message
const HOSTJS = code => { window.__sent = []; window.chrome = window.chrome || {}; window.chrome.webview = { addEventListener() { }, postMessage(m) { window.__sent.push(m); const say = () => window.__f && window.yWhy && setTimeout(() => window.yWhy(window.__f), 20);
  if (m === 'why:code') { (0, eval)(code); say(); } if (m === 'why:get') say(); if (m === 'why:oldoff') { window.__f = Object.assign({}, window.__f, { old: [], undo: true }); yWhyDone('oldoff', 1, ''); say(); } if (m === 'why:oldon') { window.__f = Object.assign({}, window.__f, { old: ['SeasonReview.dll'], undo: false }); say(); } if (m === 'why:show') { window.__f = Object.assign({}, window.__f, { hid: false }); say(); } if (m === 'why:reinstall') yWhyDone('reinstall', 1, 'manager'); } }; };
const read = p => p.evaluate(() => { const b = document.querySelector('.ygw[data-why]'); if (!b || !b.offsetWidth) return null; const g = b.querySelector('.whn-b button'); return { id: b.dataset.why, t: b.querySelector('.whn-b b').textContent, p: b.querySelector('.whn-b p').textContent, go: g ? g.textContent : '', step: [...b.querySelectorAll('.whn-c li')].map(x => !x.offsetWidth ? '' : ({ yk: 'k', yo: 'w', yn: 'n' })[x.className] || '-').join(''), over: document.documentElement.scrollWidth > innerWidth }; });
(async () => {
  const b = await chromium.launch({ env: { ...process.env, LC_ALL: 'C.UTF-8' } }), errs = [], shot = (p, f) => SHOT && p.screenshot({ path: path.join(SHOT, f) });
  // 1. the waiting screen
  const w = await b.newPage({ viewport: { width: 1280, height: 860 } }); w.on('pageerror', e => errs.push(String(e))); await w.addInitScript(HOSTJS, CODE); await w.addInitScript(() => { window.__f = { fm: false, old: [] }; });
  await w.route('http://wait/', r => r.fulfill({ contentType: 'text/html; charset=utf-8', body: WAIT })); await w.goto('http://wait/'); await sleep(200);
  ok(!(await read(w)) && await w.isVisible('text=FM27을 기다리고 있어요'), 'W1 FM이 꺼져 있으면 기다리는 화면은 전과 같아요');
  const see = async (f, name) => { await w.evaluate(f => { window.__f = f; yWhy(f); }, f); await sleep(60); const r = await read(w); await shot(w, 'wait-' + name + '.png'); return r; };
  let r = await see(F({ sec: 30 }), 'boot'); ok(r.id === 'boot' && r.step === 'kw---' && !r.go, 'W2 FM을 막 켰으면 기다리라고 해요: ' + r.t);
  r = await see(F({ mod: 'missing' }), 'missing'); ok(r.id === 'missing' && r.step === 'kn---' && r.go === '모드 다시 설치', 'W3 모드가 없으면 다시 설치: ' + r.t);
  r = await see(F({ mod: 'off' }), 'off'); ok(r.go === '모드 켜기', 'W4 꺼진 모드는 켜기'); r = await see(F({ log: 'old' }), 'loader'); ok(r.id === 'loader', 'W5 로그가 새로 안 쓰였으면 모드가 시작하지 않은 것'); r = await see(F({ mod: 'nogame' }), 'nogame'); ok(r.id === 'nogame', 'W6 FM 폴더를 못 찾음');
  r = await see(F({}), 'what'); ok(r.id === 'what' && r.go === '오류 신고', 'W7 이유를 모르면 모른다고 하고 오류 신고: ' + r.t);
  r = await see(F({ old: ['SeasonReview.dll'] }), 'old'); ok(r.id === 'old' && r.step === 'kn---' && r.go === '예전 모드 끄기' && !(await w.evaluate(() => __sent.some(m => /why:(oldoff|modon|reinstall)/.test(m)))), 'W8 예전 모드, 누르기 전에는 아무것도 안 바꿔요');
  await w.click('.whn-go'); await sleep(120); r = await read(w); ok(r.id === 'off' && /껐다 켜면/.test(r.p) && r.go === '되돌리기', 'W9 누르면 끄고, 되돌릴 수 있어요: ' + r.t); await w.click('.whn-b button'); await sleep(120); ok((await read(w)).id === 'old', 'W10 되돌리기');
  // upd-warn-v1: another mod's updater puts its own files over the basic edition at every start of FM27
  r = await see(F({ upd: 'on', log: 'old' }), 'upd'); ok(r.id === 'upd' && r.step === 'kn---' && r.go === '자동 업데이트 끄기' && !(await w.evaluate(() => __sent.some(m => m === 'why:updoff'))), 'W10b 다른 모드의 자동 업데이트, 누르기 전에는 아무것도 안 바꿔요: ' + r.t);
  await w.evaluate(() => { __sent.length = 0; }); await w.click('.whn-go'); await sleep(120); ok(await w.evaluate(() => __sent.filter(m => m === 'why:updoff').length === 1), 'W10c 누르면 끄라고 한 번만 보내요');
  r = await see(F({ upd: 'off' }), 'updoff'); ok(r.id === 'updoff' && r.go === '모드 다시 설치', 'W10d 끈 다음에는 다시 설치: ' + r.t); r = await see(F({ upd: '' }), 'updnone'); ok(r.id === 'what', 'W10e 표시가 없으면 전과 같아요');
  await w.evaluate(() => { window.__f = { fm: false, old: [] }; yWhy(__f); }); ok(!(await read(w)), 'W11 FM을 끄면 원래 기다리는 화면으로');
  await w.setViewportSize({ width: 560, height: 800 }); r = await see(F({ old: ['SeasonReview.dll'] }), 'narrow'); ok(!r.over || console.log(await w.evaluate(() => [...document.querySelectorAll('*')].filter(x => x.getBoundingClientRect().right > innerWidth + 1).map(x => x.tagName + '.' + x.className + x.id).join(' '))), 'W12 좁은 창에서도 넘치지 않아요');
  // 2. the dashboard
  const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ t0: Date.now() / 1000, speed: .22, mode: 'idle', date: '2028-10-19' }, o))); ctl({});
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' }); for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e))); await p.addInitScript(HOSTJS, CODE); await p.addInitScript(() => { window.__f = null; localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); });
  let down = false, ver = null; await p.route('**/api/**', r => down ? r.abort() : ver && /api\/version/.test(r.request().url()) ? r.fulfill({ json: ver }) : r.continue());
  ver = { version: 0 }; await p.addInitScript(f => { window.__f = f; }, F({})); await p.goto(U + '/'); await sleep(2500); r = await read(p); await shot(p, 'dash-save.png');
  ok(r && r.id === 'save' && r.step === 'kkw--' && r.go === 'FM으로 가기' && !(await p.isVisible('#overlayText')), 'D1 세이브를 기다리는 중: ' + (r && r.t));
  ver = { version: 0, problem: 'dup|SeasonReview.dll' }; await p.evaluate(() => { __f = Object.assign({}, __f, { old: ['SeasonReview.dll'] }); yWhy(__f); }); await sleep(2500); r = await read(p); await shot(p, 'dash-old.png'); ok(r.id === 'old' && r.go === '예전 모드 끄기', 'D2 모드가 "두 개"라고 하면 같은 단추: ' + r.t);
  ver = null; await p.waitForFunction(() => YG.state.data && YG.mods.rooms, null, { timeout: 60000 }); await sleep(1500); ok(!(await read(p)) && !(await p.evaluate(() => document.getElementById('overlay').classList.contains('whn-on'))), 'D3 이어지면 저절로 사라져요');
  const q = await p.evaluate(async () => { const a = __sent.filter(m => /^why/.test(m)).length; await new Promise(r => setTimeout(r, 6000)); return __sent.filter(m => /^why/.test(m)).length - a; }); ok(q === 0, 'D4 잘 될 때는 아무것도 묻지 않아요');
  await p.click('#liveDot'); await sleep(200); r = await read(p); await shot(p, 'dash-ok.png'); ok(r.id === 'ok' && r.step === 'kkkkk', 'D5 위쪽 표시를 누르면 연결 상태: ' + r.t);
  await p.evaluate(() => { __f = Object.assign({}, __f, { old: [], hid: true }); yWhy(__f); }); r = await read(p); await shot(p, 'dash-hid.png'); ok(r.id === 'hid' && r.step === 'kkkkn', 'D6 숨긴 오버레이: ' + r.t); await p.click('.whn-go'); await sleep(200); ok((await read(p)).id === 'ok' && await p.evaluate(() => __sent.includes('why:show')), 'D7 다시 보이기');
  await p.evaluate(() => { __f = Object.assign({}, __f, { fs: 0 }); yWhy(__f); }); await p.click('.whn-go'); await sleep(100); await shot(p, 'dash-fs.png'); ok(await p.isVisible('.whn-p') && (await read(p)).id === 'fs', 'D8 전체 화면을 혼자 쓸 때 바꾸는 곳 그림'); await p.keyboard.press('Escape'); ok(!(await p.$('.whn-ov')), 'D9 Esc로 닫혀요');
  await p.evaluate(() => { __f = Object.assign({}, __f, { fs: 1, mod: 'missing' }); }); down = true; await sleep(9000); const mid = await p.textContent('#liveText'); await p.waitForFunction(() => /모드가 막혔어요/.test(document.getElementById('liveText').textContent), null, { timeout: 40000 }).catch(() => { });
  const t = await p.textContent('#liveText'); await shot(p, 'dash-chip.png'); ok(!(await p.$('.fmoff-ov')) && /연결 끊김/.test(mid) && /모드가 막혔어요.*이유 보기/.test(t), 'D10 (FM이 꺼졌어요 창 없이) FM은 켜져 있는데 모드가 막히면 위쪽 표시가 그렇게 말해요: ' + mid + ' → ' + t);
  await p.click('#liveDot'); await sleep(300); r = await read(p); await shot(p, 'dash-missing.png'); ok(r && r.id === 'missing', 'D11 누르면 이유와 단추'); down = false; await sleep(5000); ok(!/막혔어요/.test(await p.textContent('#liveText')), 'D12 다시 이어지면 표시도 돌아와요');
  ok(!errs.length, 'E 오류 없음 ' + errs.slice(0, 3).join(' | ')); console.log(pass + '/' + n); await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
