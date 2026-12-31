// gs-off-v1: GS_OFF=1 → the strip is off through the 12' goal and turned on after it: no strip for that old goal. usage: GS_OFF=1 node gs_test.js <live dir> [port]
// 골 순간 띠 + 매치센터 자동 전환 (gstrip-v1 · ga-any-v1, 6 stage 8 PC: 결산에 머물러 골 정보가 안 보임). usage: node gs_test.js <live dir> [port]
// GA: from 결산 (another room) the live match opens 매치센터; after the user leaves it on purpose, F5 keeps them where they are.
// GS: each goal gives one line (시간 · 점수 · 골의 뜻 / 시즌 N호골 · 승리 확률 a% → b%); the note window over FM draws the same strip,
// sized to the text (≤ 680 px, ~60 px tall at 1920), a sample strip while moving; off switch hides both.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
// The historical WebView assertions remain accessible in a separate run.
// A current pass does not cover the removed windows or native FM rendering.
const retired=process.env.YAGOBI_TEST_PART==='retired-overlay';
console.log(retired?'RETIRED overlay checks requested':'CURRENT · 매치센터 골·실점과 화면 전환 / retired-overlay 별도');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27267);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'gs-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const D = '2027-10-20', NX = [{ date: D, comp: '프리미어 리그', opp: '밀월', home: true, league: true }];
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', date: D, patch: { next: NX } }, o)));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const U = 'http://127.0.0.1:' + PORT;
(async () => {
  ctl({});
  const base12=require('./r2_mock.cjs').fixture(), file12=path.join(RUN,'club12.json');
  base12.squad[9].goals=7; base12.division=NX[0].comp;
  fs.writeFileSync(file12,JSON.stringify(base12),{flag:'wx'});
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN],
    {stdio:'ignore',env:{...process.env,MOCK_LIVE:file12}});
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }); const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', e => errs.push('main: ' + String(e)));
  await pg.goto(U + '/api/version');
  await pg.evaluate(F => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.fjmode', F); }, process.env.GS_FJ ? 'all' : 'off');   // fj-split-v1: with the 방송 패널 on our goal is a card here, not the strip (gq_test); the strip itself is checked in 원래처럼
  await pg.goto(U + '/'); await sleep(5000);
  await pg.evaluate(() => { try { YG.navGo('recap'); } catch (e) { } }); await sleep(1500);
  const v0 = await pg.evaluate(() => YG.state.view);
  const onlyDesk=!retired&&!process.env.GS_OFF;
  if(!onlyDesk)console.log('RETIRED · 별도 골 창과 gstrip 스위치');
  // the note window (as Yagobi.exe opens it over FM)
  let nw;
  if(!onlyDesk){ nw = await ctx.newPage(); await nw.setViewportSize({ width: 900, height: 200 }); nw.on('pageerror', e => errs.push('note: ' + String(e)));
  await nw.goto(U + '/?overlay=1&note=1'); await sleep(2500); }
  // Step the mock clock through each goal independently of CPU speed.
  // At minute 12 index 9 scores, so give that starter a non-zero tally.
  const step12=start=>ctl({mode:'live',t0:Date.now()/1000,speed:300,start,
    patch:{next:NX}});
  step12(5);
  await sleep(5000);
  const v1 = await pg.evaluate(() => ({ view: YG.state.view, mode: YG.state.mode }));
  ok('GA1', v0 !== 'game' && v1.view === 'game' && v1.mode === 'live', '결산(' + v0 + ')에서 경기 시작 → 매치센터: ' + JSON.stringify(v1));
  if (process.env.GS_OFF) {
    await pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('yagobi.overlay') || '{}'); c.gstrip = false; localStorage.setItem('yagobi.overlay', JSON.stringify(c)); });
    step12(12);
    for (let i = 0; i < 40; i++) { await sleep(1000); const sc = await pg.evaluate(() => { const m = YG.state.data.liveMatch.match; return (+m.hs || 0) + (+m['as'] || 0); }); if (sc >= 1) break; }
    await sleep(12000);
    await pg.evaluate(() => { const c = JSON.parse(localStorage.getItem('yagobi.overlay') || '{}'); delete c.gstrip; localStorage.setItem('yagobi.overlay', JSON.stringify(c)); });
    await sleep(4000);
    const late = await pg.evaluate(() => { const e = document.querySelector('.gs-mc .gs'); return e ? e.textContent : null; }), lw = await nw.evaluate(() => { const e = document.querySelector('#ovRoot .gs'); return e && /골|실점/.test(e.textContent) ? e.textContent : null; });   // gs-live-v2 pages (이대로 끝나면 …) are not a goal
    ok('GS-offon', !late && !lw, '꺼져 있을 때 난 골은 켠 뒤에 안 나옴: ' + JSON.stringify({ late, lw }));
    ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
    await b.close(); srv.kill(); rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2])); process.exit(rows.every(x => x[1]) ? 0 : 1);
  }
  // goal 1 (12', ours, 0-0 → 1-0)
  step12(12);
  let g1 = null, w1 = null;
  for (let i = 0; i < 40 && !(g1 && (onlyDesk || w1)); i++) { await sleep(1000);
    g1 = g1 || await pg.evaluate(() => { const e = document.querySelector('.gs-mc .gs'); return e ? e.textContent : null; });
    if(!onlyDesk)w1 = w1 || await nw.evaluate(() => { const e = document.querySelector('#ovRoot .gs:not(.gs-live)'); if (!e) return null; const r = e.getBoundingClientRect(); const z = +getComputedStyle(document.getElementById('ovRoot')).getPropertyValue('--gsz') || 1; return { t: e.textContent, w: r.width, h: r.height, z: z, gsw: document.documentElement.classList.contains('gswin') }; }); }
  if (process.env.GS_SHOTS) { try { const e = await pg.$('.gs-mc'); if (e) await e.screenshot({ path: path.join(process.env.GS_SHOTS, 'mc-line-1600.png') }); const e2 = await nw.$('#ovRoot'); if (e2) await e2.screenshot({ path: path.join(process.env.GS_SHOTS, 'over-fm.png') }); } catch (e) { } }
  ok('GS1', g1 && /1–0/.test(g1) && /선제골/.test(g1) && !/승리 확률/.test(g1) && /남은 \d+분/.test(g1) && /호골/.test(g1), '매치센터 줄: ' + g1);
  ok('GS1-number',g1&&/시즌 8호골/.test(g1),'시즌 일곱 골에 오늘 한 골만 더함');
  if(!onlyDesk)ok('GS1w', w1 && /선제골/.test(w1.t) && w1.w <= 682 * w1.z && w1.h >= 52 * w1.z && w1.h <= 80 * w1.z && w1.gsw, 'FM 위 띠: ' + JSON.stringify(w1));
  // after 6 s the strip over FM is gone; the 매치센터 line stays
  await sleep(11500);
  const gone = !onlyDesk && await nw.evaluate(() => !document.querySelector('#ovRoot .gs:not(.gs-live)'));   // gs-live-v2: the rotating board may be back by now
  const stay = await pg.evaluate(() => !!document.querySelector('.gs-mc .gs'));
  const retained=await pg.evaluate(()=>[...document.querySelectorAll('.gs-mc .gs')].map(t=>t.textContent));
  ok('GS-single',retained.length===1&&/시즌 8호골/.test(retained[0])&&/1–0/.test(retained[0]),
    '같은 경기 상태를 다시 읽어도 골 줄과 시즌 골 수가 늘어나지 않음');
  ok('GS-stay',stay,'매치센터의 12분 골이 남아 있음');
  if(!onlyDesk)ok('GS-fade', gone && stay, '6초 뒤 FM 위 띠는 사라지고 매치센터 줄은 남음: ' + JSON.stringify({ gone, stay }));
  // goal 2 (31', theirs → 1-1)
  step12(31);
  let g2 = null; for (let i = 0; i < 40 && !g2; i++) { await sleep(1000); g2 = await pg.evaluate(() => { const e = document.querySelector('.gs-mc .gs.bad'); return e ? e.textContent : null; }); }
  const updated=await pg.evaluate(()=>[...document.querySelectorAll('.gs-mc .gs')].map(t=>t.textContent));
  ok('GS-replace',updated.length===1&&updated[0]===g2&&!/시즌 8호골|승리 확률/.test(g2),
    '실점 후 한 줄만 남고 지난 득점자의 시즌 기록은 사라짐');
  ok('GS2', g2 && /1–1/.test(g2) && /동점골 허용/.test(g2) && /실점/.test(g2), '실점 줄: ' + g2);
  // gs-one-v1: the strip's 승리 확률 = the report's 결정적 순간 (goal minute, no xG: YG.winRates + YG.winAt, as mod-mlb moments)
  const exp = await pg.evaluate(() => { const d = YG.state.data, m = d.liveMatch.match, mh = m.home === d.club || m.mineHome === true, R = YG.winRates(d, m, mh), P = v => Math.round(v * 100), W = (t, u, th) => YG.winAt(R, t, u, th, 0, 0, null, null)[0];
    return { a: P(W(11.99, 0, 0)) + '% → ' + P(W(12, 1, 0)) + '%', b: P(W(30.99, 1, 0)) + '% → ' + P(W(31, 1, 1)) + '%' }; });
  ok('GS-one', g1 && g2 && g1.indexOf(exp.a) < 0 && g2.indexOf(exp.b) < 0, 'gs-nowp-v1: 띠에 승리 확률 숫자 없음 (결정적 순간 ' + JSON.stringify(exp) + ')');
  if(!onlyDesk){
  // move mode: a sample strip to drag
  await nw.evaluate(() => { window.__ovMove(true); }); await sleep(1500);
  const smp = await nw.evaluate(() => { const e = document.querySelector('#ovRoot .gs.smp'); return e ? e.textContent : null; });
  await nw.evaluate(() => { window.__ovMoveCancel(); }); await sleep(1200);
  ok('GS-move', smp && /골 넣은 선수/.test(smp), '위치 옮기기 견본 띠: ' + smp);
  }
  // leave 매치센터 on purpose, F5 → stays where the user went
  await pg.evaluate(() => { try { YG.navGo('squad'); } catch (e) { } }); await sleep(1500);
  await pg.reload(); await sleep(6000);
  const v2 = await pg.evaluate(() => YG.state.view);
  ok('GA2', v2 !== 'game', '경기 중에 직접 나간 뒤 F5 → 그대로: ' + v2);
  // a fresh tab (no 'left' mark) on a live match → 매치센터 at once
  const p3 = await ctx.newPage(); p3.on('pageerror', e => errs.push('p3: ' + String(e))); await p3.goto(U + '/'); await sleep(6000);
  const v3 = await p3.evaluate(() => YG.state.view);
  ok('GA3', v3 === 'game', '경기 중에 야고비를 켜면 매치센터: ' + v3);
  if(!onlyDesk){
  // off switch
  await p3.evaluate(() => { const c = JSON.parse(localStorage.getItem('yagobi.overlay') || '{}'); c.gstrip = false; localStorage.setItem('yagobi.overlay', JSON.stringify(c)); }); await sleep(2500);
  const off = await p3.evaluate(() => !document.querySelector('.gs-mc'));
  ok('GS-off', off, '설정에서 끄면 매치센터 줄도 없음');
  }
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  rows.forEach(x => console.log((x[1] ? '✅ ' : '❌ ') + x[0] + ' · ' + x[2]));
  process.exit(rows.every(x => x[1]) ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
