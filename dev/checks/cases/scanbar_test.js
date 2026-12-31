// r12-map: generated scout fixtures, test the actual map and entry points.
// sc-scanbar-v1: 🌍 전체 선수 훑기 + 새로고침 in one bar under the scouting tabs, on every scouting page and in every walk state.
// usage: node scanbar_test.js <live> [shotdir] [port]; THEME=light, SKIN=pixel-town for looks.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const LIVE = process.argv[2], SHOTS = process.argv[3] || '', PORT = +(process.argv[4] || 27371), SKIN = process.env.SKIN || '', THEME = process.env.THEME || '';
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'scanbar-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), BASEF = require('./r12_scout_fixture.cjs').writeScoutFixture(RUN, true);
const sleep = ms => new Promise(r => setTimeout(r, ms)), rows = [], ok = (id, c, m) => rows.push([id, !!c, m || '']);
const W = o => fs.writeFileSync(path.join(RUN, 'world.json'), JSON.stringify(o));
const CTL = live => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: live ? 'live' : 'idle', gdate: '2029-04-21', season: '2028/29' }));
const idle = { state: 'idle', pct: 0, leagues: 0, kept: 0, seen: 0, at: 0 };
const scan = { state: 'scan', pct: 43, leagues: 8, leaguesDone: 3, seen: 2310, kept: 412, cur: '리그 원', started: 5, at: 5, scope: 'nation' };
(async () => {
  CTL(); W(idle);
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: BASEF }) });
  process.on('exit', () => { try { srv.kill(); } catch (e) { } });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [], pg = await b.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: SHOTS ? 2 : 1 });
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(([s, t]) => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); if (s) localStorage.setItem('yagobi.uiskin', s); if (t) localStorage.setItem('yagobi.theme', t); }, [SKIN, THEME]);
  await pg.goto('http://127.0.0.1:' + PORT + '/');
  const wait = async (f, a) => { for (let i = 0; i < 60; i++) { if (await pg.evaluate(f, a).catch(() => false)) return true; await sleep(200); } return false; };
  await wait(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club));
  await pg.evaluate(() => { document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()); YG.state.scTab = 'today'; YG.navGo('scout'); });
  const tab = async t => {
    await pg.evaluate(t => { YG.navGo('scout@'+t); scrollTo(0,0); }, t);
    await pg.locator('#view-scout .sc-head[data-ez-room="'+t+'"] .wd-mini').waitFor({state:'attached'});
    const fold=pg.locator('#view-scout .sm-scan:not([open]) > summary');
    if(await fold.count())await fold.click();
    // world uses the full strip; the duplicate compact control is hidden by v6-scout-easy.css.
    await pg.locator(t==='world'?'#view-scout .wd-strip .wd-btn[data-wdgo]':'#view-scout .ez-scan .wd-mbtn').waitFor();
    await pg.locator('#view-scout .ez-scan [data-scfresh]').waitFor();
    if(t==='world')ok('world has exactly one visible scan action',
      await pg.locator('#view-scout [data-wdgo]:visible').count()===1 && await pg.locator('#view-scout .ez-scan .wd-mbtn').isHidden());
    await sleep(350);
  };
  const look = () => pg.evaluate(() => { const v = document.getElementById('view-scout').getBoundingClientRect(), s = document.querySelector('#view-scout .ez-scan'); if (!s) return null; const r = s.getBoundingClientRect();
    const all = [...s.querySelectorAll('*')].filter(x => x.getBoundingClientRect().width), leaf = all.filter(x => !x.childElementCount && x.textContent.trim());
    return { h: Math.round(r.height), gap: Math.round(r.top - (s.closest('.sm-scan')?.querySelector('summary') || document.querySelector('#view-scout .ez-top')).getBoundingClientRect().bottom), out: all.filter(x => { const q = x.getBoundingClientRect(); return q.right > r.right + 1 || q.left < r.left - 1 || q.right > v.right + 1; }).length, cut: leaf.filter(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).overflow !== 'visible').length,
      tiny: leaf.filter(x => parseFloat(getComputedStyle(x).fontSize) < 12).length, bars: document.querySelectorAll('#view-scout .ez-scan').length, scan: (s.querySelector('.wd-mbtn') || {}).textContent, fresh: (s.querySelector('[data-scfresh]') || {}).textContent, t: (s.querySelector('.wd-mini') || {}).textContent, f: (s.querySelector('.ez-scan-f') || {}).textContent }; });
  const good = f => f && f.h > 0 && !f.out && !f.cut && !f.tiny && f.bars === 1;
  const shot = async n => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, n + '.jpg'), quality: 88 }); } };
  await tab('today'); await wait(() => !!document.querySelector('#view-scout .sm[data-sm-list=rec] .sm-map')); await sleep(500);
  for (const w of [1280, 1600, 1920, 2203]) { await pg.setViewportSize({ width: w, height: w > 2000 ? 1390 : 1000 }); await sleep(350); const f = await look(); ok('never run, ' + w, good(f) && f.scan === '훑기 시작' && f.fresh === '새로고침' && f.h < 90 && f.gap >= 0 && f.gap < 20, JSON.stringify(f)); await shot('today-' + w); }
  await pg.setViewportSize({ width: 1600, height: 1000 });
  for (const t of ['rank', 'kw', 'sim', 'rec', 'world', 'board', 'pool', 'follow', 'timing']) { await tab(t); const f = await look(); ok('page ' + t, good(f) && f.scan && f.fresh, JSON.stringify(f)); if (t === 'rank' || t === 'world') await shot(t + '-1600'); }
  await tab('today');
  await pg.click('#view-scout [data-scfresh]'); await sleep(300); let f = await look(); ok('새로고침 answers inside the bar', good(f) && /다시 읽었어요/.test(f.f), f && f.f); await shot('fresh-1600');
  await pg.click('#view-scout .wd-mbtn'); await sleep(200); W(scan); await wait(() => /43%/.test((document.querySelector('#view-scout .wd-mini') || {}).textContent || '')); f = await look(); ok('훑기 시작 on 오늘 runs the walk', good(f) && f.scan === '멈추기' && /43%/.test(f.t), JSON.stringify(f)); await shot('run-1600');
  await pg.setViewportSize({ width: 1280, height: 1000 }); await sleep(250); f = await look(); ok('running, 1280', good(f), JSON.stringify(f)); await pg.setViewportSize({ width: 1600, height: 1000 });
  W(Object.assign({}, scan, { state: 'stop', why: 'slow' })); await wait(() => (document.querySelector('#view-scout .wd-mbtn') || {}).textContent === '천천히 이어서'); f = await look(); ok('stopped by the freeze guard', good(f) && f.scan === '천천히 이어서', JSON.stringify(f));
  // a finished walk in the career store: 6 days, 60 days, 200 days old
  W(idle);
  for (const [date, re, btn, hot] of [['2029-04-15', /6일 전.*후보 1명 반영 중/, '다시 훑기', false], ['2029-02-20', /60일 전/, '다시 훑기', true], ['2028-10-03', /200일 전.*추천에서 뺐어요/, '다시 훑기', true]]) {
    await pg.evaluate(date => { const Y = YG, d = Y.state.data; Y.mods.world._t.W.j = null; Y.saveJson(Y.careerKey(d, 'scworld'), { v: 2, at: 9, st: 9, date, n: 6, seen: 3000, scope: 'nation', done: 1, p: [[1, '월드 선수', 22, 'ST (C)', '월드 FC', 7, '잉글랜드', 20, 18, 9, 3, 7.1, 1600, '2030-06-30', '£1M', '£2M', 0, 1, '리그 원', 5000]] }); Y.state.scWorld = null; Y.state.scM = null; Y.renderScout(d); }, date);
    await sleep(300); f = await look(); const h = await pg.evaluate(() => document.querySelector('#view-scout .wd-mbtn').classList.contains('ez-primary')); ok('done ' + date, good(f) && re.test(f.t) && f.scan === btn && h === hot, JSON.stringify([f, h])); if (date === '2029-04-15') await shot('done-1600'); }
  await pg.evaluate(() => { const d = YG.state.data; d.liveMatch = { match: { live: true, minute: 20 } }; YG.state.scM = null; document.querySelector('#view-scout .wd-mini').outerHTML = YG.mods.world._t.mini(d); });
  const lv = await pg.evaluate(() => { const x = document.querySelector('#view-scout .wd-mbtn'); return [x.disabled, x.textContent]; }); ok('locked during a match', lv[0] && lv[1] === '경기 끝나고', JSON.stringify(lv));
  ok('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  rows.forEach(r => console.log((r[1] ? 'PASS ' : 'FAIL ') + r[0] + (r[1] ? '' : ' · ' + r[2])));
  const bad = rows.filter(r => !r[1]).length; console.log(bad ? 'FAIL ' + bad + '/' + rows.length : 'ALL PASS ' + rows.length); await b.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('FAIL crash ' + e); process.exit(1); });
