// pp-sub-v1 case test: 교체 from the FM 위 선수 기록 판 sends only to a running FM.
// node dev/checks/ppsub_test.js [port] [live dir]   (needs playwright; uses dev/perf/mock/srv.py)
// Cases (no-fm-cmd-v1): with the old lab key off or on, nothing loads and a forced POST /api/match/sub never reaches the mod.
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

  // no-fm-cmd-v1 (jacob 12-14 '야고비에서 에펨에 명령해서 하는건 다 안하는걸로'): even with the old lab key on, nothing loads and no sub reaches the mod
  for (const lab of [0, 1]) {
    const p = await page(lab);
    ok(await p.evaluate(() => !document.querySelector('tr[data-ppsr],[data-ppstab],[data-ppsgo]') && !(YG.mods && YG.mods.ppsub)), '옛 실험 키 ' + lab + ': 교체 부품 안 불러옴, 판은 보기 전용');
    const n0 = posts(); const r = await p.evaluate(() => fetch('/api/match/sub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"subs":[{"out":"x","in":"y"}]}' }).then(x => x.json()).catch(() => ({})));
    await sleep(800); ok(posts() === n0 && r && r.ok === false, '옛 실험 키 ' + lab + ': 교체 요청을 억지로 보내도 FM 쪽엔 0번');
    await p.context().close();
  }
  ok(!errs.length, '페이지 오류 0' + (errs.length ? ' · ' + errs.slice(0, 3).join(' | ') : ''));
  await b.close(); srv.kill(); console.log(fails ? '❌ ' + fails + '개 실패' : '✅ 모두 통과'); process.exit(fails ? 1 : 0);
})();
