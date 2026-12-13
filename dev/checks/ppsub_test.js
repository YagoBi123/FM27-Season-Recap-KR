// pp-sub-v1 case test: 교체 from the FM 위 선수 기록 판 sends only to a running FM.
// node dev/checks/ppsub_test.js [port] [live dir]   (needs playwright; uses dev/perf/mock/srv.py)
// Cases: period SecondHalf → sends, HalfTime → 0 · lab off → nothing loads · flowing → A sends 1 POST · fast flags p 0 while 'playing' True (just after Space) → 0 POST
//        (button grey AND a forced YG.mods.subs.send) · flags stale > 7 s → 0 POST · playing False (half-time) → 0 POST · B two pairs → 1 POST.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), cp = require('child_process'), os = require('os');
const PORT = +(process.argv[2] || 27460), LIVE = path.resolve(process.argv[3] || path.join(__dirname, '../../ai/SeasonRecapAI/live')), R = path.join(__dirname, '..');
const sleep = ms => new Promise(r => setTimeout(r, ms)), U = 'http://127.0.0.1:' + PORT;
let fails = 0; const ok = (c, t) => { console.log((c ? '✅ ' : '❌ ') + t); if (!c) fails++; };
(async () => {
  const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ppst-')), ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'live', t0: Date.now() / 1000, speed: 400, start: 63, bench: 1, more: 1, flags: {} }, o || {})));
  const posts = () => { try { return fs.readFileSync(path.join(RUN, 'sub.log'), 'utf8').trim().split('\n').filter(Boolean).length; } catch (e) { return 0; } };
  ctl();
  const srv = cp.spawn('python3', [path.join(R, 'perf/mock/srv.py'), String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: path.join(R, 'livetest/live_desk8_bfd.json') }) });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  async function page(lab) {
    const cx = await b.newContext({ viewport: { width: 1280, height: 720 } });
    await cx.addInitScript(l => { localStorage.setItem('yagobi.overlay', JSON.stringify({ pp: true })); localStorage.setItem('yagobi.lab.inmatch', l ? '1' : '0'); window.chrome = window.chrome || {}; window.__hm = []; window.chrome.webview = { postMessage(m) { window.__hm.push(String(m)); }, addEventListener() { } }; }, lab);
    const p = await cx.newPage(); p.on('pageerror', e => errs.push('' + e)); await p.goto(U + '/?overlay=1&pp=1'); await sleep(8000); return p;
  }
  const clickA = async p => { await p.evaluate(() => { const r = [...document.querySelectorAll('tr[data-ppsr]')].filter(x => !x.querySelector('.pps-tg')); r[3] && r[3].click(); }); await sleep(400); };
  const hidden = p => p.evaluate(() => { const l = window.__hm.filter(m => /^ov:(show|hide)/.test(m)).pop() || ''; return l === 'ov:hide'; });
  const goBtn = p => p.evaluate(() => { const g = document.querySelector('[data-ppsgo]'); return g ? !g.disabled : null; });
  const force = async p => { await p.evaluate(() => { const g = document.querySelector('[data-ppsgo]'); if (g) { g.disabled = false; g.click(); } try { YG.mods.subs.send([{ out: 'x', in: 'y' }]); } catch (e) { } }); await sleep(2500); };

  let p = await page(0);
  ok(await p.evaluate(() => !document.querySelector('tr[data-ppsr],[data-ppstab]') && !(YG.mods && (YG.mods.ppsub || YG.mods.subs))), '실험 기능 꺼짐: 교체 부품 안 불러옴, 판은 보기 전용');
  await p.context().close();

  p = await page(1);
  await clickA(p); ok(await goBtn(p) === true, '경기 흐름: A 보내기 버튼 켜짐');
  let n0 = posts(); await p.evaluate(() => document.querySelector('[data-ppsgo]').click()); await sleep(2500); ok(posts() === n0 + 1, '경기 흐름: A 보내기 → POST 1번');

  await clickA(p); ok(await goBtn(p) === true, '목록 열어 둔 채로');
  ctl({ flags: { p: 0 } }); await sleep(2500);
  ok(await goBtn(p) === false || await hidden(p), '스페이스 직후 (빠른 플래그 p 0, playing 아직 True): 버튼 회색 또는 판 숨김');
  n0 = posts(); await force(p); ok(posts() === n0, '스페이스 직후: 억지로 눌러도 / subs.send 직접 불러도 POST 0');

  ctl(); await sleep(2500); await p.evaluate(() => { const x = document.querySelector('[data-ppsx]'); x && x.click(); }); await sleep(300); await clickA(p);
  ctl({ flags: { n: 7, p: 1 } }); await sleep(9000);
  ok(await goBtn(p) === false || await hidden(p), '플래그가 7초 넘게 안 바뀜: 버튼 회색 (FM 상태 확인 중) 또는 판 숨김');
  n0 = posts(); await force(p); ok(posts() === n0, '플래그 낡음: POST 0');

  ctl({ period: 'SecondHalf' }); await sleep(2500); await p.evaluate(() => { const x = document.querySelector('[data-ppsx]'); x && x.click(); }); await sleep(300); await clickA(p);
  ok(await goBtn(p) === true, "period 'SecondHalf' + playing True: 버튼 켜짐 (Fable FIX-2)");
  n0 = posts(); await p.evaluate(() => document.querySelector('[data-ppsgo]').click()); await sleep(2500); ok(posts() === n0 + 1, "period 'SecondHalf': POST 1번");
  ctl({ period: 'HalfTime' }); await sleep(2500);
  n0 = posts(); await force(p); ok(posts() === n0, "period 'HalfTime' (playing True): POST 0");
  ctl({ stop: 1 }); await sleep(2500);
  n0 = posts(); await force(p); ok(posts() === n0, '하프타임 / playing False: POST 0');

  ctl(); await sleep(2500); await p.evaluate(() => { const x = document.querySelector('[data-ppsx]'); x && x.click(); document.querySelector('[data-ppstab]').click(); }); await sleep(400);
  for (const [o, i] of [[1, 1], [3, 0]]) { await p.evaluate(a => { document.querySelectorAll('[data-ppso]:not([disabled])')[a[0]].click(); }, [o]); await sleep(150); await p.evaluate(a => { document.querySelectorAll('[data-ppsi]:not([disabled])')[a[0]].click(); }, [i]); await sleep(150); }
  n0 = posts(); await p.evaluate(() => document.querySelector('[data-ppsgoall]').click()); await sleep(2500);
  const last = (() => { try { return JSON.parse(fs.readFileSync(path.join(RUN, 'sub.json'), 'utf8')); } catch (e) { return {}; } })();
  ok(posts() === n0 + 1 && (last.subs || []).length === 2, 'B 두 쌍 → POST 1번에 2명');
  ok(!errs.length, '페이지 오류 0' + (errs.length ? ' · ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.kill(); console.log(fails ? '❌ ' + fails + '개 실패' : '✅ 모두 통과'); process.exit(fails ? 1 : 0);
})();
