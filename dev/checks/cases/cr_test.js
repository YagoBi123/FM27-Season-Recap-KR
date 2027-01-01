// 같은 클럽 새 커리어 경우의 수 (cid-restart-v1: jacob 12-08, 새 브래드퍼드 커리어에 예전 브래드퍼드 기록이 보임). usage: node cr_test.js [live | repo root] [port] → exit 0 = all pass.
// FM gives a new game of the same club and manager the same d.career; each generation keeps its own records, told apart by FM's results.
const main=require('./r13_case.cjs');
const fs=require('node:fs'),path=require('node:path');
const BASE = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const CAREER = '"cr 테스트"|잉글랜드 - 2026년/7월/1일', CLUB = BASE.club;
const OLD = [['2026-08-08', '노츠 카운티', true, 2, 1], ['2026-08-15', '케임브리지', false, 1, 1], ['2026-09-01', '레이턴 오리엔트', true, 3, 0]];
const rec = L => L.map(x => ({ date: x[0], comp: '리그 원', opp: x[1], home: x[2], league: true, res: x[3] > x[4] ? 'W' : x[3] < x[4] ? 'L' : 'D', gf: x[3], ga: x[4] })).reverse();
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
main.run(async ({browser:b, dir:RUN, port:PORT}) => {
  let gen='', last;
  const ctl = o => {
    last=o;
    fs.writeFileSync(path.join(RUN,'ctl.json'), JSON.stringify({
      mode:'idle',career:CAREER,club:CLUB,season:'2026/27',...o,
      patch:{careerGen:gen,...o.patch}
    }));
  };
  ctl({ gdate: '2026-09-02', patch: { recent: rec(OLD), lastMatch: null, liveMatch: { scores: [] } } });
  let pg;
  // A-G, H-J and T-W each share an installation. Independent scenarios
  // start in a new mock context before record migration runs.
  const home='http://127.0.0.1:' + PORT + '/';
  const GEN=[], started=Date.now(), assets=new Map();
  // Serve the same static bytes to each new context. The mock still owns
  // every data read and career write, including the intentionally late reply.
  const staticFile = u => u.origin===new URL(home).origin && /^\/[\w.-]+\.(?:js|css)$/.test(u.pathname);
  function sendStatic(route){
    const file=new URL(route.request().url()).pathname.slice(1);
    if(!assets.has(file)){
      const from=path.join(main.paths().live,file);
      if(!fs.existsSync(from))return route.continue();
      assets.set(file,fs.readFileSync(from));
    }
    return route.fulfill({body:assets.get(file),contentType:file.endsWith('.js')?'text/javascript; charset=utf-8':'text/css; charset=utf-8'});
  }
  async function closeSnapshot(){
    // Stop the polling document first. Unrouting a page during a poll can
    // send an already handled request to the context's loopback guard.
    await pg.goto('about:blank');
    await pg.unrouteAll({behavior:'wait'});
    const ctx=pg.context();
    await ctx.unrouteAll({behavior:'wait'});
    await ctx.close();
  }
  async function snapshot(){
    if(pg)await closeSnapshot();
    pg = await b.newPage(); if (process.env.CRDBG) pg.on('console', m => { const t = m.text(); if (/ANN/.test(t)) console.log(t.slice(0, 300)); });
    await pg.route(staticFile,sendStatic);
    // Speed only the browser timers used to poll the mock and announce
    // a generation. Dates and the deliberately stale 3 s response stay real.
    await pg.addInitScript(()=>{
      const later=window.setTimeout.bind(window),repeat=window.setInterval.bind(window);
      window.setTimeout=(fn,ms,...args)=>later(fn,ms===1500 ? 500 : ms,...args);
      window.setInterval=(fn,ms,...args)=>repeat(fn,ms===5000 ? 1800 : ms,...args);
    });
  // cid-gen-v1: what 야고비 tells the mod (which restart generation to file under); the mock answers ok
    // Acknowledging a generation without ever using it on the next read
    // caused six 2 s recovery reads on each change. W replaces this route
    // and deliberately delays the correct data, as before.
    gen='';
    await pg.route('**/api/career-link', rt => {
      const j=JSON.parse(rt.request().postData()||'{}');
      if(j.action==='gen'){
        GEN.push(j.gen);
        gen=j.gen;
        ctl(last);
      }
      return rt.fulfill({ status:200, contentType:'application/json', body:'{"ok":true}' });
    });
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
    await pg.evaluate(()=>{ localStorage.setItem('yagobi.whatsnew','9.9.9'); localStorage.setItem('yagobi.v6.tour','1'); });
  }
  async function fromOldCareer(){
    await snapshot();
    await pg.evaluate(a => {
      // the old career's own match archive (as 야고비 kept it while it was played)
      localStorage.setItem('yagobi.matches.' + a.c, JSON.stringify({ list: a.old.map(x => ({ date: x[0], home: x[2] ? a.club : x[1], away: x[2] ? x[1] : a.club, hs: x[2] ? x[3] : x[4], as: x[2] ? x[4] : x[3], comp: '리그 원', mineHome: x[2] })).reverse() })); }, { c: CAREER, club: CLUB, old: OLD });
  }
  await fromOldCareer();
  await pg.goto(home,{waitUntil:'domcontentloaded'});
  const E = (fn, arg) => pg.evaluate(fn, arg);
  // Career selection happens before publishing state.data. Wait for that
  // publication and the store handoff, not a fixed delay on every page.
  async function ready(gd) {
    await pg.waitForFunction(gd=>window.YG?.state?.data?.gameDate===gd,gd,{polling:90,timeout:20000});
    await E(async()=>{await YG.records.flush();await new Promise(resolve=>requestAnimationFrame(resolve));});
    console.log('career snapshot ready',gd,Date.now()-started);
    return true;
  }
  const bar = () => pg.locator('#yg-crnew [data-cr="old"]').waitFor({state:'attached',timeout:12000});
  async function generation(test) {
    const end=Date.now()+10000;
    while (!test() && Date.now()<end) await sleep(75);
  }
  const cid = () => E(() => YG.state.data.career); const a0 = CAREER;
  ok('setup', await ready('2026-09-02'), 'old career loaded');
  ok('A', (await cid()) === CAREER, 'old career keeps its id: ' + await cid());
  const prior=await E(async c=>JSON.parse(await YG.records.read('yagobi.matches.'+c)||'{}').list||[],CAREER);
  ok('A-store',prior.length===OLD.length && prior.some(x=>x.home==='케임브리지' && x.hs===1 && x.as===1),'original archive is present');
  // a NEW game of the same club: same name, same start day, back in July, no results yet
  ctl({ gdate: '2026-07-13', bump: 2, patch: { recent: [], lastMatch: null, liveMatch: { scores: [] } } });
  ok('setupB', await ready('2026-07-13'), 'new game loaded');

  let r = await E(async () => ({ id: YG.state.data.career, bar: !!document.getElementById('yg-crnew'), n: (JSON.parse(await YG.records.read('yagobi.matches.' + YG.state.data.career) || '{}').list || []).length }));
  ok('B', r.id === CAREER + '#r2026-07-13' && r.n === 0, 'new game gets its own records (no 케임브리지 1-1 from the old one): ' + JSON.stringify(r));
  await bar(); r = await E(() => !!document.getElementById('yg-crnew'));
  ok('B-bar', r, "quiet bar '새 커리어로 보고 기록을 따로' with '예전 커리어 이어서'");
  // the new career plays its first match: another score on the same day → still the new one
  ctl({ gdate: '2026-08-10', bump: 3, patch: { recent: rec([['2026-08-08', '노츠 카운티', true, 0, 0]]), lastMatch: null, liveMatch: { scores: [] } } });
  ok('setupC', await ready('2026-08-10'), 'new game day 2');
  ok('C', (await cid()) === CAREER + '#r2026-07-13', 'new career after its first match (0-0, the old one won 2-1): ' + await cid());
  // the OLD save is opened again → its results agree with the old archive → old records back
  ctl({ gdate: '2026-09-02', bump: 4, patch: { recent: rec(OLD), lastMatch: null, liveMatch: { scores: [] } } });
  ok('setupD', await ready('2026-09-02'), 'old save again');
  await generation(()=>GEN.includes('#r2026-07-13'));
  ok('gen-B', GEN.includes('#r2026-07-13'), 'mod told the new generation: ' + JSON.stringify(GEN));
  ok('D', (await cid()) === CAREER, 'old save reopened → old records: ' + await cid());
  // and the new one again
  ctl({ gdate: '2026-08-10', bump: 5, patch: { recent: rec([['2026-08-08', '노츠 카운티', true, 0, 0]]), lastMatch: null, liveMatch: { scores: [] } } });
  ok('setupE', await ready('2026-08-10'), 'new save again');
  ok('E', (await cid()) === CAREER + '#r2026-07-13', 'new save reopened → new records: ' + await cid());
  await generation(()=>GEN.lastIndexOf('')>GEN.indexOf('#r2026-07-13')); ok('gen-D', GEN.lastIndexOf('') > GEN.indexOf('#r2026-07-13'), 'old save → mod back to the first generation: ' + JSON.stringify(GEN));
  ok('reg', await E(() => { const R = JSON.parse(localStorage.getItem('yagobi.crestart') || '{}'); const k = Object.keys(R)[0]; return R[k] && R[k].gens.length === 2; }), 'two generations, nothing deleted');
  // the OLD save loaded back to its first days (no result yet): '예전 커리어 이어서' joins it back, and it stays joined the next day
  await E(() => { localStorage.removeItem('yagobi.crestart'); });
  ctl({ gdate: '2026-07-13', bump: 6, patch: { recent: [], lastMatch: null, liveMatch: { scores: [] } } });
  await pg.reload({waitUntil:'domcontentloaded'}); ok('setupF', await ready('2026-07-13'), 'early save of the old career');
  await bar();
  await Promise.all([pg.waitForEvent('domcontentloaded'),E(()=>document.querySelector('#yg-crnew [data-cr="old"]').click())]);
  ok('setupF2', await ready('2026-07-13'), 'reloaded');
  ok('F', (await cid()) === CAREER, "'예전 커리어 이어서' → old records: " + await cid());
  ctl({ gdate: '2026-07-14', bump: 7, patch: { recent: [], lastMatch: null, liveMatch: { scores: [] } } });
  ok('setupG', await ready('2026-07-14'), 'next day');
  ok('G', (await cid()) === CAREER && !(await E(() => !!document.getElementById('yg-crnew'))), 'stays the old career the next day, no bar: ' + await cid());
  // cid-restart-v2: the old career already reached a later season, so the DLL calls the new game a 과거 세이브 (archive) → still a new game here
  // F-G loaded an earlier save and moved the old results to the rollback
  // shelf. H-J start from an advanced career, with the original results
  // on the active shelf. Resetting only crestart would retain F's rollback.
  await fromOldCareer();
  ctl({ gdate: '2026-07-13', bump: 8, patch: { recent: [], lastMatch: null, liveMatch: { scores: [] }, archive: true, latestSeason: '2029/30' } });
  await pg.goto(home,{waitUntil:'domcontentloaded'}); ok('setupH', await ready('2026-07-13'), 'restart after the old career reached 2029/30');

  r = await E(() => ({ id: YG.state.data.career, ar: YG.state.data.archive, bn: !!document.querySelector('.arch-bn') }));
  ok('H', /#r2026-07-13$/.test(r.id) && r.ar === false && !r.bn, 'new game, not a 과거 세이브: ' + JSON.stringify(r));
  ctl({ gdate: '2026-09-02', bump: 9, patch: { recent: rec(OLD), lastMatch: null, liveMatch: { scores: [] }, archive: true, latestSeason: '2029/30' } });
  ok('setupI', await ready('2026-09-02'), 'an older save of the OLD career (archive visit)');
  r = await E(() => ({ id: YG.state.data.career, ar: YG.state.data.archive }));
  ok('I', r.id === a0 && r.ar === true, "the old career's older save stays a 과거 세이브: " + JSON.stringify(r));
  ctl({ gdate: '2026-08-10', bump: 50, patch: { recent: rec([['2026-08-08', '노츠 카운티', true, 0, 0]]), lastMatch: null, liveMatch: { scores: [] } } });
  ok('setupJ0', await ready('2026-08-10'), 'the new save again (8/10)');
  const reopened=await E(c=>{
    const R=JSON.parse(localStorage.getItem('yagobi.crestart')||'{}')[c];
    return {id:YG.state.data.career,gens:R?.gens};
  },CAREER);
  ok('J0',reopened.id===CAREER+'#r2026-07-13' && reopened.gens?.length===2,
    'the July restart is reopened without making a third career: '+JSON.stringify(reopened));
  // 즉결 (jacob 12-08 14:03: the 8/8 cup result at 노츠 카운티 gave no card): a result of the new career on a fixture the old one also played
  // is filed in the new career's own records and announced, though the old career's archive and 'last shown' (9/01) are dated later
  ctl({ gdate: '2026-08-16', bump: 51, patch: { recent: rec([['2026-08-08', '노츠 카운티', true, 0, 0], ['2026-08-15', '케임브리지', false, 0, 2]]),
    lastMatch: { date: '2026-08-15', home: '케임브리지', away: CLUB, hs: 2, as: 0, done: true, comp: '리그 원', mineHome: false, hStats: { poss: 55 }, aStats: { poss: 45 } }, liveMatch: { scores: [] } } });
  ok('setupJ', await ready('2026-08-16'), 'new career, instant result read');
  await pg.waitForFunction(()=>Object.keys(localStorage).some(k=>
    k.startsWith('yagobi.mshown.'+YG.state.data.career+'|') &&
    localStorage.getItem(k).includes('2026-08-15|케임브리지|0-2')) ,null,{timeout:12000,polling:100});
  await E(()=>YG.records.flush());
  r = await E(async a => { const id = YG.state.data.career, L = (JSON.parse(await YG.records.read('yagobi.matches.' + id) || '{}').list || []).map(x => x.id);
    const sh = Object.keys(localStorage).filter(k => k.indexOf('yagobi.mshown.' + id + '|') === 0).map(k => localStorage.getItem(k)).join(' ');
    return { id: id, rec: L.indexOf('2026-08-15|케임브리지|' + a) >= 0, shown: sh.indexOf('2026-08-15|케임브리지|0-2') >= 0 }; }, CLUB);
  ok('J', /#r2026-07-13$/.test(r.id) && r.rec && r.shown, 'new career instant result → own record + result card: ' + JSON.stringify(r));
  // cid-restart-v3 (jacob 12-08 PC): the new career began before the split existed, so its rows went into the old store's list and the
  // old career's rows sit on the 'later' shelf; FM's results agree with the list → the shelf moves to a generation of its own
  await snapshot(); await E(a => { localStorage.removeItem('yagobi.crestart'); const C = a.club, R = (d, o, h, x, y) => ({ id: d + '|' + (h ? C : o) + '|' + (h ? o : C), date: d, home: h ? C : o, away: h ? o : C, hs: h ? x : y, as: h ? y : x, comp: '리그 원', mineHome: h });
    localStorage.setItem('yagobi.matches.' + a.c, JSON.stringify({ list: [R('2026-08-18', '로더럼', false, 1, 0), R('2026-08-08', '노츠 카운티', false, 2, 2)], live: null, later: [R('2026-08-21', '셰필드 웬즈데이', false, 1, 1), R('2026-08-18', '뉴캐슬 U21', true, 2, 0), R('2026-08-08', '위건', true, 3, 0)] }));
    localStorage.setItem('yagobi.matchlog.' + a.c, JSON.stringify([{ date: '2026-08-08', opp: '위건', gf: 3, ga: 0, res: 'W', club: C, season: '2026/27' }, { date: '2026-08-18', opp: '뉴캐슬 U21', gf: 2, ga: 0, res: 'W', club: C, season: '2026/27' }, { date: '2026-08-08', opp: '노츠 카운티', gf: 2, ga: 2, res: 'D', club: C, season: '2026/27' }])); }, { c: CAREER, club: CLUB });
  ctl({ gdate: '2026-08-20', bump: 9, patch: { recent: rec([['2026-08-08', '노츠 카운티', false, 2, 2], ['2026-08-18', '로더럼', false, 1, 0]]), lastMatch: null, liveMatch: { scores: [] } } });
  await pg.goto(home,{waitUntil:'domcontentloaded'}); ok('setupK', await ready('2026-08-20'), 'mixed store loaded');
  r = await E(async a => { const S = JSON.parse(await YG.records.read('yagobi.matches.' + a) || '{}'), O = JSON.parse(await YG.records.read('yagobi.matches.' + a + '#o2026-08-08') || '{}'), G = (JSON.parse(localStorage.getItem('yagobi.crestart') || '{}')[a] || {}).gens || [];
    const ML = JSON.parse(localStorage.getItem('yagobi.matchlog.' + a) || '[]'), MO = JSON.parse(localStorage.getItem('yagobi.matchlog.' + a + '#o2026-08-08') || '[]');
    return { id: YG.state.data.career, list: (S.list || []).length, later: (S.later || []).length, old: (O.list || []).length, gens: G.length, log: ML.map(m => m.opp).join(','), logOld: MO.length }; }, CAREER);
  ok('K', r.id === CAREER && r.list === 2 && r.later === 0 && r.old === 3 && r.gens === 2 && !/위건|뉴캐슬/.test(r.log) && r.logOld === 2, 'old career shelf moved to its own generation, new rows stay: ' + JSON.stringify(r));
  // gen-fix-v1 (jacob 12-08 PC): a fixture both careers played (8/29 플리머스): the old career's fan-club 'paid' mark (older than the new
  // career's first 정산) blocked this career's 정산 → paid once now; the album's pack mark of that id is cleared
  await snapshot(); await E(a => { localStorage.removeItem('yagobi.crestart'); localStorage.removeItem('yagobi.matchlog.' + a.c); const C = a.club, R = (d, o, h, x, y) => ({ id: d + '|' + (h ? C : o) + '|' + (h ? o : C), date: d, home: h ? C : o, away: h ? o : C, hs: h ? x : y, as: h ? y : x, comp: '리그 원', mineHome: h });
    localStorage.setItem('yagobi.matches.' + a.c, JSON.stringify({ list: [R('2026-08-29', '플리머스', false, 0, 0), R('2026-08-15', '피터버러', true, 1, 0)], live: null, later: [R('2026-08-29', '플리머스', false, 1, 3), R('2026-08-15', '칼라일', true, 2, 0), R('2026-08-08', '위건', true, 3, 0)] }));
    const now = Date.now(), fk = 'yagobi.fanclub.' + a.c.replace(/^"([^"]*)"/, '$1'); const F = JSON.parse(localStorage.getItem(fk) || '{}'); F.paid = {}; F.paid['2026-08-29|플리머스|' + C] = now - 4 * 864e5; F.paid['2026-08-15|' + C + '|피터버러'] = now - 3600e3;
    F.shop = F.shop || { earned: 1000000, spent: 0, own: {}, eq: {} }; F.shop.v2 = 1; F.shop.v3=now; F.shop.log = [{ day: '2026-08-15', opp: '피터버러', sc: '1-0', comp: '리그 원', total: 300000 }]; window.__e0 = F.shop.earned; localStorage.setItem(fk, JSON.stringify(F)); localStorage.setItem('yagobi.gk.fk', fk); localStorage.setItem('yagobi.gk.e0', String(F.shop.earned)); }, { c: CAREER, club: CLUB });
  ctl({ gdate: '2026-08-30', bump: 11, patch: { recent: rec([['2026-08-08', '노츠 카운티', false, 2, 2], ['2026-08-15', '피터버러', true, 1, 0], ['2026-08-29', '플리머스', false, 0, 0]]), lastMatch: null, liveMatch: { scores: [] } } });
  await pg.goto(home,{waitUntil:'domcontentloaded'}); ok('setupL', await ready('2026-08-30'), 'shared-fixture career loaded');
  const corrected=()=>E(async a=>{
    const fk=localStorage.getItem('yagobi.gk.fk'), F=JSON.parse(await YG.records.read(fk)||'{}');
    const sh=F.shop||{}, R=(JSON.parse(localStorage.getItem('yagobi.crestart')||'{}')[a.c])||{};
    const paid=(F.paid||{})['2026-08-29|플리머스|'+a.club];
    const fixes=(sh.log||[]).filter(x=>x.fix), fix=fixes[0]||{};
    return {gen1:!!R.gen1,left:!!localStorage.getItem('yagobi.genfixpay'),paid,
      gain:(sh.earned||0)-Number(localStorage.getItem('yagobi.gk.e0'))-(sh.ach?.paid||0)
        -Object.values(sh.xtra||{}).reduce((t,n)=>t+n,0),
      fixes:fixes.length,day:fix.day,opp:fix.opp,score:fix.sc,total:fix.total,settle:fix.settle,
      pot:Object.values(sh.pot||{}).reduce((t,n)=>t+n,0)};
  },{c:CAREER,club:CLUB});
  // The one-time fix is scheduled 4 s after reading the first snapshot.
  // Wait for the write too; the marker alone can precede the payout.
  const endFix=Date.now()+16000;
  do {
    await E(()=>YG.records.flush());
    r=await corrected();
    if(r.gen1 && !r.left && r.fixes) break;
    await sleep(140);
  } while(Date.now()<endFix);
  ok('L',r.gen1&&!r.left&&Date.now()-r.paid<600e3&&r.gain===300000&&r.fixes===1&&
    r.day==='2026-08-29'&&r.opp==='플리머스'&&r.score==='0-0'&&r.total===300000&&r.settle===300000&&r.pot===150000,
    'old mark replaced once, coin-bal-v1 wallet +300,000 and season jar +150,000: '+JSON.stringify(r));
  await pg.reload({waitUntil:'domcontentloaded'}); ok('setupL2',await ready('2026-08-30'),'corrected career reopened');
  await sleep(4200); // leave the full 4 s genFix window open on reload to catch a duplicate
  await E(()=>YG.records.flush());
  const twice=await corrected();
  ok('L2',twice.paid===r.paid&&twice.gain===r.gain&&twice.fixes===1&&twice.pot===r.pot,
    'no duplicate settlement on reload: '+JSON.stringify(twice));
  // cr-redo-v1 (PC 12-09 Venezia): the save loaded again and the last match played again with another score = the same career (no split)
  await snapshot(); await E(a => { localStorage.removeItem('yagobi.crestart'); localStorage.setItem('yagobi.matches.' + a.c, JSON.stringify({ list: a.old.map(x => ({ id: x[0] + '|' + x[1], date: x[0], home: x[2] ? a.club : x[1], away: x[2] ? x[1] : a.club, hs: x[2] ? x[3] : x[4], as: x[2] ? x[4] : x[3], comp: '리그 원', mineHome: x[2] })).reverse(), live: null })); }, { c: CAREER, club: CLUB, old: OLD });
  ctl({ gdate: '2026-09-02', bump: 60, patch: { recent: rec([OLD[0], OLD[1], ['2026-09-01', '레이턴 오리엔트', true, 1, 1]]), lastMatch: null, liveMatch: { scores: [] } } });
  await pg.goto(home,{waitUntil:'domcontentloaded'}); await ready('2026-09-02');
  r = await E(a => ({ id: YG.state.data.career, gens: ((JSON.parse(localStorage.getItem('yagobi.crestart') || '{}')[a]) || {}).gens || [] }), CAREER);
  ok('R', r.id === CAREER && r.gens.length <= 1, 'replayed last match (3-0 → 1-1) keeps the career: ' + JSON.stringify(r));
  // cr-redo-v2 (Fable X1/X2): ANOTHER career on the same real fixtures; first shared day happens to end with the same score, the next two differ
  for (const [nm, recs, gd] of [['X1', [OLD[0], ['2026-08-15', '케임브리지', false, 0, 3], ['2026-09-01', '레이턴 오리엔트', true, 1, 1]], '2026-09-02'], ['X2', [OLD[0], ['2026-08-15', '케임브리지', false, 0, 3], ['2026-09-01', '레이턴 오리엔트', true, 1, 1], ['2026-09-05', '로더럼', false, 0, 0], ['2026-09-12', '위건', true, 2, 2]], '2026-09-13']]) {
    await snapshot(); await E(a => { localStorage.removeItem('yagobi.crestart'); Object.keys(localStorage).filter(k => k.indexOf('yagobi.matches.' + a.c) === 0).forEach(k => localStorage.removeItem(k)); localStorage.setItem('yagobi.matches.' + a.c, JSON.stringify({ list: a.old.map(x => ({ id: x[0] + '|' + x[1], date: x[0], home: x[2] ? a.club : x[1], away: x[2] ? x[1] : a.club, hs: x[2] ? x[3] : x[4], as: x[2] ? x[4] : x[3], comp: '리그 원', mineHome: x[2] })).reverse(), live: null })); }, { c: CAREER, club: CLUB, old: OLD.concat([['2026-09-05', '로더럼', false, 2, 0], ['2026-09-12', '위건', true, 1, 0]]) });
    ctl({ gdate: gd, bump: 70 + nm.length + (nm === 'X2' ? 5 : 0), patch: { recent: rec(recs), lastMatch: null, liveMatch: { scores: [] } } });
    await pg.goto(home,{waitUntil:'domcontentloaded'}); await ready(gd);
    r = await E(a => ({ id: YG.state.data.career, gens: ((JSON.parse(localStorage.getItem('yagobi.crestart') || '{}')[a]) || {}).gens || [] }), CAREER);
    ok(nm, r.id !== CAREER, 'other career (1 same score, then ' + (recs.length - 1) + ' other scores) is split: ' + JSON.stringify(r));
  }
  // cr-tie-v1 (PC 12-10 Venezia): an older save of the same career, while a '#r' generation made by an old replay is the one in use and
  //   holds the same history → the career's own id (the oldest generation), not the replay generation, and no 예전 세이브 bar
  await snapshot(); await E(a => { const G = a.c + '#r2026-09-01', mk = L => JSON.stringify({ list: L.map(x => ({ id: x[0] + '|' + x[1], date: x[0], home: x[2] ? a.club : x[1], away: x[2] ? x[1] : a.club, hs: x[2] ? x[3] : x[4], as: x[2] ? x[4] : x[3], comp: '리그 원', mineHome: x[2] })).reverse(), live: null });
    Object.keys(localStorage).filter(k => k.indexOf('yagobi.matches.' + a.c) === 0).forEach(k => localStorage.removeItem(k));
    localStorage.setItem('yagobi.matches.' + a.c, mk(a.old)); localStorage.setItem('yagobi.matches.' + G, mk(a.old.slice(0, 2).concat([['2026-09-01', '레이턴 오리엔트', true, 2, 2]])));
    localStorage.setItem('yagobi.crestart', JSON.stringify({ [a.c]: { gens: [a.c, G], cur: G, keep: {}, from: { [G]: a.c } } })); }, { c: CAREER, club: CLUB, old: OLD });
  ctl({ gdate: '2026-08-20', bump: 90, patch: { recent: rec(OLD.slice(0, 2)), lastMatch: null, liveMatch: { scores: [] }, careerLink: { save: '"cr 테스트"', linked: '"cr 테스트"#r2026-09-01', candidates: [], mode: null, imported: 0 } } });
  GEN.length = 0; await pg.goto(home,{waitUntil:'domcontentloaded'}); await ready('2026-08-20'); await generation(()=>GEN.includes(''));
  r = await E(a => ({ id: YG.state.data.career, cur: ((JSON.parse(localStorage.getItem('yagobi.crestart') || '{}')[a]) || {}).cur, bar: !!document.getElementById('linkCard') }), CAREER);
  ok('T', r.id === CAREER && r.cur === CAREER && !r.bar && GEN.indexOf('') >= 0, 'older save of the same career while a replay generation was in use → own id, mod told first generation, no 예전 세이브 bar: ' + JSON.stringify(r) + ' gen ' + JSON.stringify(GEN));
  // cr-gen-wait-v1 (PC 12-10 pc-stage180): the mod's first read is still filed under the replay generation → not shown until the mod,
  //   told the first generation, reads again
  const W = { patch: { recent: rec(OLD.slice(0, 2)), lastMatch: null, liveMatch: { scores: [] }, careerGen: '#r2026-09-01', squad: [{ name: 'Stale Man', pos: 'ST', age: 30 }] } };
  ctl(Object.assign({ gdate: '2026-08-21', bump: 95 }, W));
  await pg.unroute('**/api/career-link'); let told = 0; await pg.route('**/api/career-link', rt => { try { const j = JSON.parse(rt.request().postData() || '{}'); if (j.action === 'gen' && j.gen === '') { told++; setTimeout(() => ctl({ gdate: '2026-08-21', bump: 96, patch: { recent: rec(OLD.slice(0, 2)), lastMatch: null, liveMatch: { scores: [] }, careerGen: '' } }), 3000); } } catch (e) { } rt.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }); });
  await pg.reload({waitUntil:'domcontentloaded'}); let stale = false; for (let i = 0; i < 120; i++) { await sleep(100); const q = await E(() => { const d = window.YG && YG.state && YG.state.data; return d ? { gd: d.gameDate, st: (d.squad || []).some(p => p.name === 'Stale Man') } : null; }).catch(() => null); if (q && q.st) stale = true; if (q && q.gd === '2026-08-21' && !q.st) break; }
  r = await E(() => ({ gd: YG.state.data.gameDate, st: (YG.state.data.squad || []).some(p => p.name === 'Stale Man') }));
  ok('W', told >= 1 && !stale && !r.st && r.gd === '2026-08-21', "a read filed under another generation is held back until the mod reads again: " + JSON.stringify(r) + ' told ' + told + ' staleShown ' + stale);
  await closeSnapshot();
  try { const L = fs.readFileSync(path.join(RUN, 'applog.txt'), 'utf8').split('\n').filter(l => /error|Error|TypeError/.test(l)); ok('errors', !L.length, 'app errors: ' + L.slice(0, 3).join(' | ').slice(0, 300)); } catch (e) { ok('errors', true, 'no app log'); }
  rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' · ' + r[2]));
  process.exitCode = rows.every(r => r[1]) ? 0 : 1;
}, {data:BASE}).catch(e=>{console.error(e);process.exitCode=2;});
