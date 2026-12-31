// 요즘 왜 이러지 · 살까, 그냥 갈까, 키울까 · 열한 자리 (mod-why.js, mod-paths.js, mod-eleven.js)
// usage: node nextstep_test.js <live dir> [port] → exit 0 = all pass
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27390), U = 'http://127.0.0.1:' + PORT, SEED = require('./nextstep_seed');
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'nextstep-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py'), K = 'Test|2026-07-01';
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', date: '2029-04-21', gdate: '2029-04-21' }));
const sleep = ms => new Promise(r => setTimeout(r, ms)); let bad = 0; const ok = (id, c, t = '') => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: { ...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('nextstep') } }); await sleep(1500); const b = await chromium.launch(), er = [];
  const open = async (seed, w = 1827) => { const c = await b.newContext({ viewport: { width: w, height: 1000 } }), p = await c.newPage(); p.on('pageerror', e => er.push(e.message)); p.reqs = []; p.on('request', r => p.reqs.push(r.url()));
    await p.addInitScript(o => { if (sessionStorage.sd) return; sessionStorage.sd = 1; for (const k in o) localStorage.setItem(k, o[k]); }, { ...seed, 'yagobi.v6': '1', 'yagobi.v6.tour': '1', 'yagobi.rvmig': '1', 'yagobi.whatsnew': '99.9.9', 'yagobi.scout.guide': '1' });
    await p.goto(U); await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.mods.rooms, null, { timeout: 20000 }); await sleep(2500); return p; };
  const go = async (p, k, s) => {
    await p.evaluate(k => YG.navGo(k), k);
    if (s === '.nsx-paths') {
      await p.waitForSelector('.sm[data-sm-list="rec"] .sm-slots [data-sm-slot="LW"]');
      if (!await p.isVisible('.nsx-paths')) {
        await p.click('.sm-slots [data-sm-slot="LW"]');
        await p.click('.sm-filters [data-sm-paths]');
      }
    }
    await p.waitForSelector(s, { timeout: 8000 }); await sleep(300);
  };
  const wide = p => p.evaluate(() => [...document.querySelectorAll('.nsx *')].filter(x => x.checkVisibility() && x.scrollWidth > x.clientWidth + 1 && x.clientWidth > 0 && getComputedStyle(x).display !== 'inline' && !x.classList.contains('nsx-gs')).length);
  try {
    let p = await open(SEED);
    ok('lazy', !p.reqs.some(u => /mod-(why|paths|eleven)\.js|v6-next\.css/.test(u)), '방을 열기 전에는 새 파일을 읽지 않음');
    const pre = await p.evaluate(k => YG_NX().loadJson('yagobi.xpre.' + k, null), K), ks = pre && Object.keys(pre.g || {});
    ok('xpre', ks && ks.length === 1 && /^2029-04-26\|.+\|h$/.test(ks[0]) && pre.g[ks[0]].length === 4 && pre.g[ks[0]][0] > 0.3 && pre.g[ks[0]][0] < 2.8, '다음 리그 경기 전 예상 승점 한 줄 ' + JSON.stringify(pre && pre.g));
    await go(p, 'insights', '.nsx-why');
    const W = await p.evaluate(() => { const y = YG.mods.why, m = y.model(YG.state.data), out = []; for (const n of [5, 6, 10, 20, m.g.length]) for (let i = 0; i + n <= m.g.length; i += 3) { const s = y.split(m.g.slice(i, i + n)); out.push([Math.abs(s.u + s.a + s.b + s.c - s.p), y.verdict(s, m.g.slice(0, i))]); }
      const V = (u, a, b, c) => { const n = 6; return y.verdict({ n, u, a, b, c, p: Math.round(u + a + b + c), d: a + b + c, tol: 0.6 * Math.sqrt(n), gf: 5, ga: 7, x: 8, y: 6, w: 1, l: 3 }, []).k; };
      return { off: Math.max(...out.map(x => x[0])), n: out.length, bad: out.filter(x => !x[1] || !x[1].t[0] || /undefined|NaN/.test(JSON.stringify(x[1]))).length, luck: V(10, -.5, .5, -5), play: V(10, 0, -4, -1), both: V(10, 0, -2, -4), opp: V(10, -4, 0, -.5), same: V(10, .3, -.4, .2), good: V(9, 0, 4, 1), lucky: V(9, 0, .3, 4) }; });
    ok('sum', W.off < 1e-6 && !W.bad, W.n + '개 구간에서 나눈 값의 합 = 실제 승점');
    ok('verdict', W.luck === 'luck' && W.play === 'play' && W.both === 'play' && W.opp === 'opp' && W.same === 'same' && W.good === 'good' && W.lucky === 'lucky', '내용이 나빠졌으면 전술을 그대로 두라고 하지 않음 ' + JSON.stringify(W));
    const t1 = await p.innerText('.nsx-why'); ok('why', /나빠진 건 아니에요/.test(t1) && /2027년 11월/.test(t1) && /Centretest/.test(t1) && !/undefined|NaN/.test(t1), t1.split('\n').slice(0, 2).join(' '));
    ok('old', await p.evaluate(() => { const o = document.querySelector('.nsx-oldin'); const e = !o.firstChild; o.parentNode.open = true; return e; }) && (await sleep(200), await p.evaluate(() => !!document.querySelector('.nsx-oldin .d-ohero'))), '예전 화면은 펼칠 때만 그림');
    await p.click('[data-nsxwhy="0"]'); await sleep(200); ok('season', /43경기/.test(await p.innerText('.nsx-why h2')), '시즌 전체');

    await go(p, 'scout', '.nsx-paths');
    const slots = await p.evaluate(() => YG.scSlots(YG.state.data).map(s => s.k)), S = [];
    for (const k of slots) { S.push(await p.evaluate(k => { document.querySelector('.sm-slots [data-sm-slot="'+k+'"]').click(); const n = document.querySelector('.nsx-paths'); return { k, t: n ? n.innerText : '', on: n ? n.querySelectorAll('.nsx-on').length : 0, sum: n ? [...n.querySelectorAll('.nsx-mb')].map(m => [...m.querySelectorAll('b')].reduce((t, x) => t + +x.textContent, 0)) : [] }; }, k)); }
    ok('paths', slots.length === 10 && S.every(x => x.on === 1 && !/undefined|NaN|null/.test(x.t)), slots.length + '자리 모두 추천이 하나');
    ok('games', S.every(x => x.sum.length > 0 && x.sum.every(n => n > 0 && n <= 46)), '나눈 경기가 리그 46경기를 넘지 않음');
    await p.evaluate(() => { document.querySelector('.sm-slots [data-sm-slot="LW"]').click(); }); const put = () => p.evaluate(k => YG_NX().loadJson('yagobi.paths.' + k, {}).list.filter(x => x.at === '2029-04-21'), K);
    await p.click('[data-nsxway="buy"]'); const one = await put();
    const selected = await p.getAttribute('.sm-file','data-sm-key');
    await p.evaluate(key=>document.querySelector('.sm-table [data-sm-row]:not([data-sm-row="'+key+'"]) [data-sm-pick]').click(),selected);
    const same = await p.getAttribute('[data-nsxway="buy"]','aria-pressed');
    await p.click('[data-nsxway="buy"]');
    const replaced = await put();
    ok('candidate', same === 'false' && replaced.length === 1 && replaced[0].way === 'buy' && replaced[0].who !== one[0].who,
      '같은 자리에서 다른 후보의 영입을 고르면 앞선 후보와 바뀜');
    await p.click('[data-nsxway="stay"]'); const two = await put(); await p.click('[data-nsxway="stay"]'); const none = await put();
    ok('choose', one.length === 1 && one[0].way === 'buy' && one[0].season === '2029/30' && two.length === 1 && two[0].way === 'stay' && !none.length, '고르고, 바꾸고, 취소');
    const J = await p.evaluate(() => { const d = YG.state.data, m = YG.mods.paths, q = { ...d, squad: [{ name: 'A', apps: 25, rating: 7.1 }, { name: 'B', apps: 20, rating: 6.4 }] }, x = (who, way, season) => m.judge(q, { who, way, season, club: d.club }); return [x('A', 'buy', d.season).v, x('B', 'stay', d.season).v, x('Z', 'buy', d.season).v, x('A', 'buy', '2029/30').t, m.nextSeason('2028/29'), m.nextSeason('2099/00'), m.nextSeason('2029')]; });
    ok('judge', J[0] === 'ok' && J[1] === 'bad' && J[2] === '' && /2029\/30/.test(J[3]) && J[4] === '2029/30' && J[6] === '2030', JSON.stringify(J));
    const hidden = await p.isVisible('.sm-map') && !await p.isVisible('.sm-pitch');
    await p.click('[data-sm-view="pitch"]');
    await p.waitForSelector('.sm .scg-card,.sm .scg-first');
    ok('fold', hidden && await p.evaluate(() => document.querySelectorAll('.sm-pitch [data-sm-place]').length === 11 &&
      document.querySelectorAll('.sm-options [data-sm-try]').length >= 3 && !!document.querySelector('.nsx-paths')),
      '기본 지도에서 전술판을 열어 열한 자리와 후보 셋 이상, 지난번 이후 변화 확인');
    await p.click('[data-sm-view="map"]');
    await p.click('.sm-filters [data-sm-paths]');
    ok('close', !await p.isVisible('.nsx-paths') && await p.isVisible('.sm-map'), '비교를 접어도 지도 유지');

    await go(p, 'trophy@eleven', '.nsx-11');
    const E = await p.evaluate(() => { const T = YG.mods.eleven.table(YG.state.data), same = T.S.every((s, i) => !s.xi || new Set(T.rows.map(r => r.c[i] && r.c[i].n)).size === 11); return {
      moving: T.rows.filter(r => r.moves).map(r => r.pos),
      link: document.querySelector('.nsx-11 [data-nsx11^="go:"]')?.dataset.nsx11,
      rows: T.rows.length, same, lw: T.rows.filter(r => r.pos === 'LW')[0], t: document.querySelector('.nsx-11').innerText, key: YG.mods.rooms.curKey() }; });
    ok('eleven', E.rows === 11 && E.same && E.moving.join(',') === 'LW' && E.link === 'go:LW' && E.lw.moves && E.key === 'trophy@eleven' && /왼쪽 윙은 해마다/.test(E.t) && !/undefined|NaN/.test(E.t), '시즌마다 열한 사람이 한 번씩만, 매년 바뀐 왼쪽 윙으로 이동 ' + JSON.stringify([E.moving, E.link, E.key]));
    const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 9000 }).catch(() => null), p.click('[data-nsx11="png"]')]); ok('png', !!dl && fs.statSync(await dl.path()).size > 20000, dl ? dl.suggestedFilename() : '저장 안 됨');
    if (dl && process.env.OUT) fs.copyFileSync(await dl.path(), process.env.OUT);
    await p.evaluate(()=>{YG.state.scUnder=true;YG.state.scHungry=true;YG.state.scPurpose='loan';});
    await p.click('[data-nsx11^="go:"]'); await p.waitForSelector('.nsx-paths'); ok('go', await p.evaluate(() => YG.state.view === 'scout' && YG.state.scSlot === 'LW' && !!document.querySelector('.sm-slots [data-sm-slot="LW"].sm-on') && !!document.querySelector('.nsx-paths')), '정하러 가기 = 스카우팅 그 자리');
    ok('unfiltered', await p.evaluate(()=> !YG.state.scHungry&&!YG.state.scUnder&&YG.state.scPurpose==='now'&&
      !!document.querySelector('.nsx-paths [data-nsxway="buy"]')&&
      ['저평가만','적게 뛴 선수만'].every(t=>document.querySelector('[data-scansback]')?.textContent.includes(t))),
      '열한 자리에서 설정을 잠시 풀고 원래 조건을 보관');
    const over = {}; for (const w of [1280, 1366, 1827, 2560]) { await p.setViewportSize({ width: w, height: 1000 }); for (const [k, s] of [['insights', '.nsx-why'], ['scout', '.nsx-paths'], ['trophy@eleven', '.nsx-11']]) { await go(p, k, s); const n = await wide(p); if (n) over[w + ' ' + k] = n; } } ok('fit', !Object.keys(over).length, '네 너비에서 잘리는 글 없음 ' + JSON.stringify(over));
    await p.context().close();

    p = await open({}, 1366);   // a career with nothing kept yet
    await go(p, 'insights', '.d642'); ok('empty why', await p.evaluate(() => !!document.querySelector('.d-ohero') && /다섯 번 더|번 더 쌓이면/.test(document.querySelector('#view-insights').innerText)), '기록이 없으면 예전 화면과 안내 한 줄');
    await go(p, 'trophy@eleven', '.nsx-11'); ok('empty eleven', /이번 시즌의 열한 자리/.test(await p.innerText('#view-trophy')), '첫 시즌');
    await go(p, 'scout', '.nsx-paths'); ok('empty paths', await p.evaluate(() => !/전에 고른/.test(document.querySelector('.nsx-paths').innerText)), '고른 적이 없으면 지난 선택 칸 없음');
    await p.context().close();
    const c = await b.newContext({ viewport: { width: 1366, height: 900 } }); p = await c.newPage(); p.on('pageerror', e => er.push(e.message)); await p.route(/mod-(why|paths)\.js/, r => r.abort());   // the files cannot be read
    await p.addInitScript(() => { localStorage.setItem('yagobi.whatsnew', '99.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); }); await p.goto(U); await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.mods.rooms, null, { timeout: 20000 });
    await go(p, 'insights', '.d-ohero'); const f1 = await p.$('.d-ohero');
    await go(p, 'scout', '.sm-map');
    await p.click('.sm-slots [data-sm-slot="LW"]');
    await p.click('.sm-filters [data-sm-paths]');
    await p.waitForSelector('.sm-path-fail');
    ok('fallback', !!f1 && await p.isVisible('.sm-map') && await p.isVisible('.sm-file[data-sm-key]') && await p.isVisible('.sm-table [data-sm-row]'),
      '추가 파일을 못 읽어도 분석실 기존 화면과 스카우팅 지도·파일·목록 유지');
    ok('errors', !er.length, er.slice(0, 3).join(' | '));
  } finally { await b.close(); srv.kill(); fs.rmSync(RUN, { recursive: true, force: true }); }
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
