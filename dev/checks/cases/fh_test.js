// fh-card-v1 + dk-ttl-v1 (트리니티 pick ①②): a written-down 영웅+ 경기 도전 gives one '그날의 주역' card (named man, else the match's best rating;
// 신화 → shiny; once only), and the worn 칭호 opens the 시즌 덱 12번째 칸. usage: node fh_test.js <live dir> [shot dir]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], SHOT = process.argv[3] || '', RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'fh-')), SRV = path.join(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', t0: Date.now() / 1000, date: '2028-10-27' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, '27497', LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, process.env.FH_MOCK === '0' ? {} : { MOCK_LIVE: process.env.FH_MOCK || '/mnt/project-files/yagobi/ui-redo/home-sample/src/bfd_idle.json' }) }); await sleep(1500);
  const b = await chromium.launch(), errs = []; const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); } catch (e) { } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.goto('http://127.0.0.1:27497/'); await sleep(9000);
  // seed: two feats on two real matches of ours — a named one (신화, the 2nd-best man) and a team one (영웅 → best rating)
  // seed: 야고비's own match lines for two real Bradford results of this mock (스톡포트 3-1, 노츠 카운티 3-0; per-man lines are test values)
  const seed = await p.evaluate(() => { const d = YG.state.data, pk = 'yagobi.perf.' + (d.career ? d.career + '|' : '') + d.club + '|' + d.season, sq = {}; (d.squad || []).forEach(p => sq[p.name] = p);
    const P0 = JSON.parse(localStorage.getItem(pk) || 'null') || { snap: null, last: null, games: [] };
    const L = (rows) => rows.map(([n, r, g, a]) => ({ n, id: sq[n] && sq[n].id, pos: sq[n] && sq[n].pos, age: sq[n] && sq[n].age, k: !!(sq[n] && sq[n].keeper), deb: 0, g, a, m: 90, r }));
    const g1 = { id: '2028-10-21|스톡포트', date: '2028-10-21', opp: '스톡포트', home: true, comp: '리그 원', league: true, res: 'W', gf: 3, ga: 1, ps: L([['Will Swan', 8.4, 2, 0], ['Andy Cook', 8.6, 1, 1], ['Kayden Jackson', 7.4, 0, 1], ['Adam Phillips', 7.1, 0, 0], ['Jon McCracken', 6.9, 0, 0]]) };
    const g2 = { id: '2028-09-30|노츠 카운티', date: '2028-09-30', opp: '노츠 카운티', home: false, comp: '리그 원', league: true, res: 'W', gf: 3, ga: 0, ps: L([['Jon McCracken', 8.2, 0, 0], ['Will Swan', 7.9, 1, 0], ['Reece Welch', 7.5, 1, 1], ['Ciaran Kelly', 7.3, 0, 0], ['Andy Cook', 7.0, 1, 0]]) };
    P0.games = (P0.games || []).filter(g => g.id !== g1.id && g.id !== g2.id).concat([g1, g2]); localStorage.setItem(pk, JSON.stringify(P0));
    const Lf = [{ id: '2028-10-21|flash', gd: '2028-10-21', sc: '3-1', opp: '스톡포트', k: 'flash', ico: '⚡', nm: '번개 해트트릭', gr: 4, who: 'Will Swan', club: d.club },
      { id: '2028-09-30|snipe', gd: '2028-09-30', sc: '3-0', opp: '노츠 카운티', k: 'snipe', ico: '🎯', nm: '저격수', gr: 2, who: '', club: d.club },
      { id: '2028-10-21|poker', gd: '2028-10-21', sc: '3-1', opp: '스톡포트', k: 'poker', ico: '🃏', nm: '포트트릭', gr: 2, who: 'Gone Man', club: d.club },   // named man not in the match lines → no card for anyone
      { id: '2000-01-01|gk3', gd: '2000-01-01', sc: '9-9', opp: 'x', k: 'gk3', ico: '⚔️', nm: '다윗과 골리앗', gr: 3, who: '', club: d.club }];
    localStorage.setItem('yagobi.feathero.' + (d.career || d.club), JSON.stringify(Lf));
    localStorage.setItem('yagobi.wtitle.' + (d.career || d.club), JSON.stringify({ id: 'wall', name: '짠물 수비 장인', icon: '🧱' }));
    return { w1: 'Will Swan', w2: 'Jon McCracken', k: pk }; });
  ok(!!seed, 'seed '); if (!seed) { await b.close(); srv.kill(); process.exit(1); }
  const cardsOf = () => p.evaluate(() => { const d = YG.state.data, S = JSON.parse(localStorage.getItem('yagobi.cards.' + (d.career || d.club))); return S.list.filter(c => c.t === 'feathero').map(c => ({ n: c.n, note: c.note, sh: !!c.shiny, ser: c.ser })); });
  await p.reload(); await sleep(9000);
  let C = await cardsOf(); console.log(JSON.stringify(C));
  ok(C.length === 2, 'two 그날의 주역 cards (unmatched match / missing named man give none)');
  ok(C.some(c => c.n === seed.w1 && c.sh && /번개 해트트릭/.test(c.note)), 'named man gets it, 신화 → shiny, note has the feat');
  ok(C.some(c => c.n === seed.w2 && !c.sh && /저격수/.test(c.note)), 'team feat → best-rated man, not shiny');
  ok(C.every(c => /\/25$/.test(c.ser || '')), 'rar 5 print number /25');
  await p.reload(); await sleep(8000); C = await cardsOf(); ok(C.length === 2, 'no second copy after another tick');
  // deck 12번째 칸
  await p.evaluate(() => { const o = document.querySelector('.pack-x,.cb-x,[data-packlater]'); o && o.click(); YG.navGo('deck'); }); await sleep(2500);
  const t = await p.evaluate(() => { const e = document.querySelector('#view-deck .dk-ttl'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
  console.log('row:', t); ok(/12번째 칸/.test(t) && /짠물 수비 장인/.test(t) && /철벽의 지휘자 \+2/.test(t), 'deck shows the 12번째 칸 with the worn title');
  const dup = await p.evaluate(() => [...document.querySelectorAll('#view-deck .ds-r b, #view-deck .ds-on summary span')].some(e => /철벽의 지휘자/.test(e.textContent)));
  ok(!dup, 'the title synergy is shown once (12번째 칸 row only)');
  if (SHOT) { const el = await p.$('#view-deck .dk-syn2'); if (el) await el.screenshot({ path: path.join(SHOT, 'fh-deck-syn.png') }); await p.screenshot({ path: path.join(SHOT, 'fh-deck.png') }); }
  await p.evaluate(() => localStorage.setItem('yagobi.wtitle.' + (YG.state.data.career || YG.state.data.club), JSON.stringify({ id: 'base', name: '감독', icon: '🧢' })));
  await p.evaluate(() => { const t = document.querySelector('#view-deck [data-dktab="deck"]'); t && t.click(); }); await sleep(1500);
  const t2 = await p.evaluate(() => { const e = document.querySelector('#view-deck .dk-ttl'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
  console.log('row2:', t2, await p.evaluate(() => [localStorage.getItem('yagobi.wtitle.' + (YG.state.data.career || YG.state.data.club)), YG.state.view || '', !!(YG.shop && YG.shop.titles)])); ok(/칭호를 달면/.test(t2) && /칭호 고르기/.test(t2), 'no title → hint + link');
  if (SHOT) { await p.evaluate(() => YG.navGo('cards@album')); await sleep(2000); await p.screenshot({ path: path.join(SHOT, 'fh-album.png') }); }
  await p.evaluate(() => document.querySelector('#view-deck .dk-ttl .linkbtn').click()); await sleep(1500);
  const go = await p.evaluate(() => [YG.state.view || '', !!document.querySelector('#view-ach .ttl-t, #view-ach [data-achtab="ttl"].on, #view-ach [data-achtab="ttl"]')]);
  console.log('link →', JSON.stringify(go)); ok(go[0] === 'ach', 'link opens 업적 (칭호 tab)');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  console.log(`fh_test ${n - fail}/${n}`); await b.close(); srv.kill(); process.exit(fail ? 1 : 0);
})();
