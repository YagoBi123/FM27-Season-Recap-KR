// tsc-v1 (jacob 12-11 '전술 점수 · 순위 · 바꿀 지침', 순위 = 저장한 전술 이름): 전술 연구실 › 📊 써 본 전술 성적 › 🏅 점수·순위.
// Names come from /api/tactics/files (mock: four saved names); picking one, filling this season's games, linking the lab plan,
// TOP 3 changes with ✓ → 결정의 전과 후, and the season summary POSTed for the in-FM recap line.
// usage: node tsc_test.js <live dir> [port]   (TSC_SHOTS=<dir> saves screenshots at 1280 / 1600 / 1920)
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27461), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'tsc-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
// Keep the mark in the supplied fixture's season and after its last result.
const fixture = process.env.MOCK_LIVE && JSON.parse(fs.readFileSync(process.env.MOCK_LIVE, 'utf8'));
const last = fixture && (fixture.recent || []).filter(g => g && g.gf != null && g.date).map(g => g.date.slice(0,10)).sort().pop();
const gdate = last ? new Date(Date.parse(last)+86400000).toISOString().slice(0,10) : '2028-10-27';
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', t0: Date.now() / 1000, date: '2027-10-20', gdate }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: process.env.MOCK_LIVE || path.resolve(__dirname, '../../tmp/live_keep.json') }) });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  process.on('exit', () => { try { srv.kill(); } catch (e) { } });
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.tl.fo', JSON.stringify({ rows: 1 })); if (!localStorage.getItem('yagobi.tl.pg')) localStorage.setItem('yagobi.tl.pg', 'rec'); } catch (e) { } });   // my-tac-v1: the lab opens on 내 전술; 써 본 전술 성적 sits on the 성적표 page
  await p.goto('http://127.0.0.1:' + PORT + '/');
  await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.navGo && (YG.state.data.squad || []).some(x => x.attrs), null, { timeout: 60000 }).catch(() => { });
  await sleep(5000);
  for (let i = 0; i < 30; i++) { await p.evaluate(() => YG.navGo('tactic')); await sleep(700); if (await p.evaluate(() => !!(YG.mods.tacscore && document.querySelector('#view-tactic .tsc-pick select')))) break; }
  await sleep(800);
  const q = () => p.evaluate(() => { const v = document.querySelector('#view-tactic .tsc'); if (!v) return null; return { opts: [...v.querySelectorAll('.tsc-pick option')].map(o => o.value).filter(Boolean), nw: (v.querySelector('[data-tscnew]') || {}).textContent || '', fill: (v.querySelector('[data-tscfill]') || {}).textContent || '', sc: (v.querySelector('.tsc-sc') || {}).textContent || '', bars: v.querySelectorAll('.tsc-bar').length, rows: [...v.querySelectorAll('.tsc-tab tbody tr')].map(r => r.textContent.replace(/\s+/g, ' ').trim()), recs: v.querySelectorAll('.tsc-rec').length, ok: !!v.querySelector('.tsc-ok'), jump: v.querySelector('[data-tsccompare]')?.textContent || '', mark: v.querySelector('.tsc-compare span')?.textContent || '', stale: !!v.querySelector('.tsc-ba') || /바꾼 뒤 전·후 비교|비슷해요|당일부터 5경기/.test(v.textContent), link: !!v.querySelector('[data-tsclink]'), seg: (document.querySelector('#view-tactic [data-tlminev].on') || {}).textContent || '' }; });
  let A = await q();
  ok('C1', !!A && /점수·순위/.test(A.seg), '써 본 전술 성적 첫 화면 = ' + (A && A.seg));
  ok('C2', !!A && A.opts.length === 4 && /Yagobi_Central_9/.test(A.nw), '저장 이름 ' + (A && A.opts.length) + '개 · 새로 저장 알림: ' + (A && A.nw.trim()));
  await p.click('#view-tactic [data-tscnew]'); await sleep(1500);
  A = await q();
  ok('C3', !!A && A.fill.length > 0 && !A.nw, '고른 뒤: 알림 사라짐 · ' + (A && A.fill.trim()));
  await p.click('#view-tactic [data-tscfill]'); await sleep(700);
  A = await q();
  const games = await p.evaluate(() => (YG.state.data.recent || []).filter(g => g && g.date && g.gf != null).length);
  ok('C4', !!A && A.rows.length === 1 && new RegExp('Yagobi_Central_9.*' + games).test(A.rows[0]) && /^\d{1,3}\/100$/.test(A.sc) && A.bars === 2 && A.link, '순위 1줄 (' + games + '경기) · 점수 ' + (A && A.sc) + ' · 막대 ' + (A && A.bars) + ' · 연결 버튼 ' + (A && A.link));
  await p.click('#view-tactic [data-tsclink]'); await sleep(700);
  A = await q();
  ok('C5', !!A && A.bars === 3 && !A.link, '연구실 계획 연결 → 준비 점검 막대 ' + (A && A.bars));
  ok('C6', !!A && (A.recs >= 1 && A.recs <= 3 || A.ok), '바꿔 볼 지침 ' + (A && A.recs) + '개' + (A && A.ok ? ' (없음 ✓)' : ''));
  let label = '';
  if (A && A.recs) {
    label = (await p.getAttribute('#view-tactic [data-tscdone]','data-tscdone')).split('\u0001').join(' · ');
    await p.click('#view-tactic [data-tscdone]'); await sleep(700); A = await q();
  }
  ok('C7', !!A && !A.stale && (label ? A.mark.endsWith(' · '+label) && A.jump==='결정의 전과 후에서 비교해요 →' : !A.recs && !A.jump), '✓ 바꿨어요 → ' + (A && A.mark+' '+A.jump));
  // pick another saved name from the list → new matches go to it, old ones stay
  await p.selectOption('#view-tactic .tsc-pick select', 'Yagobi_V2_Central_9'); await sleep(700);
  const st = await p.evaluate(() => { const s = JSON.parse(localStorage.getItem(YG.careerKey(YG.state.data, 'tactic'))); return { use: s.use && s.use.name, src: s.use && s.use.src, kept: Object.values(s.games || {}).filter(x => x === 'Yagobi_Central_9').length }; });
  const nw8 = await p.evaluate(() => !!document.querySelector('#view-tactic [data-tscnew]'));
  ok('C8', !nw8 && st.use === 'Yagobi_V2_Central_9' && st.src === 'fmf' && st.kept === games, '다른 이름 고르기: 지금 = ' + st.use + ' · 지난 경기 ' + st.kept + '개 그대로');
  let bk = null; try { bk = JSON.parse(fs.readFileSync(path.join(RUN, 'tactic-book.json'), 'utf8')); } catch (e) { }
  ok('C9', !!bk && bk.Name && bk.Club && bk.Season && bk.Games >= 1, '결산 한 줄용 요약: ' + (bk ? bk.Name + ' · ' + bk.Games + '경기 · 점수 ' + bk.Score : '없음'));
  // score math
  const M = await p.evaluate(() => { const T = YG.mods.tacscore._t; const a = T.score({ n: 'a', p: 10, w: 6, d: 2, l: 2, gf: 16, ga: 9, xf: 15, xa: 10, xn: 10 }, {}), z = T.score({ n: 'z', p: 6, w: 0, d: 0, l: 6, gf: 0, ga: 12, xf: 2, xa: 14, xn: 6 }, {}), c = T.score({ n: 'c', p: 6, w: 6, d: 0, l: 0, gf: 18, ga: 0, xf: 0, xa: 0, xn: 0 }, { prep: { c: { v: 25 } } }); return [a.sc, z.sc, c.sc]; });
  ok('C10', M[0] > 70 && M[0] < 100 && M[1] === 0 && M[2] === 100, '점수 계산: 좋은 팀 ' + M[0] + ' · 전패 ' + M[1] + ' · 전승+준비 만점 ' + M[2]);
  if (process.env.TSC_SHOTS) { const D = process.env.TSC_SHOTS; fs.mkdirSync(D, { recursive: true });
    for (const w of [1280, 1600, 1920]) { await p.setViewportSize({ width: w, height: 1000 }); await sleep(600); const el = await p.$('#view-tactic [data-tlminec]'); if (el) await el.screenshot({ path: path.join(D, 'tsc-' + w + '.png') }); } }
  ok('C11', errs.length === 0, '페이지 오류 ' + errs.length + (errs.length ? ' · ' + errs[0].slice(0, 120) : ''));
  console.log(pass + '/' + n); await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})();
