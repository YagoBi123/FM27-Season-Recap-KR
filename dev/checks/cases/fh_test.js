// fh-card-v1 + dk-ttl-v1 (트리니티 pick ①②): a written-down 영웅+ 경기 도전 gives one '그날의 주역' card (named man, else the match's best rating;
// 신화 → shiny; once only), and the worn 칭호 opens the 시즌 덱 12번째 칸. usage: node fh_test.js <live dir> [shot dir]
// fh-idb-r12. Only the generated club and this test's temporary browser profile.
const { withCase }=require('./r2_mock.cjs'), path=require('node:path');
const LIVE=process.argv[2], SHOT=process.argv[3] || '';
const base=require('./r12_fixtures.cjs').data('idle');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) fail++; console.log((c ? 'PASS ' : 'FAIL ') + m); };
withCase(LIVE,async ({context,url,ctl})=>{
  ctl({mode:'idle',date:base.gameDate,season:base.season});
  const errs=[],ctx=await context({viewport:{width:1600,height:900},deviceScaleFactor:1});
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); } catch (e) { } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  const ready=()=>p.waitForFunction(()=>{
    const d=window.YG?.state?.data;
    if(!d?.club || !YG.records?.flush)return false;
    return Array.isArray(YG.loadJson(YG.careerKey(d,'cards'),null)?.list);
  },undefined,{timeout:20000});
  await p.goto(url+'/');await ready();
  // Use the game's synthetic results and seed player lines, never the awarded cards.
  const seed = await p.evaluate(async () => {
    const d=YG.state.data, pk=YG.saveKey(d,'perf'), sq=Object.fromEntries(d.squad.map(p=>[p.name,p]));
    const P0=YG.loadJson(pk,null)||{snap:null,last:null,games:[]};
    const L = (rows) => rows.map(([n, r, g, a]) => ({ n, id: sq[n] && sq[n].id, pos: sq[n] && sq[n].pos, age: sq[n] && sq[n].age, k: !!(sq[n] && sq[n].keeper), deb: 0, g, a, m: 90, r }));
    const g1 = { id: '2028-10-21|스톡포트', date: '2028-10-21', opp: '스톡포트', home: true, comp: '리그 원', league: true, res: 'W', gf: 3, ga: 1, ps: L([['Mino Reserve', 8.4, 2, 0], ['Sora Bluepath', 8.6, 1, 1], ['Fira Stepwell', 7.4, 0, 1], ['Rumi Wingtest', 7.1, 0, 0], ['Nero Wildwind', 6.9, 0, 0]]) };
    const g2 = { id: '2028-09-30|노츠 카운티', date: '2028-09-30', opp: '노츠 카운티', home: false, comp: '리그 원', league: true, res: 'W', gf: 3, ga: 0, ps: L([['Nero Wildwind', 8.2, 0, 0], ['Mino Reserve', 7.9, 1, 0], ['Jino Stonecap', 7.5, 1, 1], ['Rumi Leftside', 7.3, 0, 0], ['Sora Bluepath', 7.0, 1, 0]]) };
    P0.games = (P0.games || []).filter(g => g.id !== g1.id && g.id !== g2.id).concat([g1, g2]); if(!YG.saveJson(pk,P0))throw Error('synthetic match lines not stored');
    const Lf = [{ id: '2028-10-21|flash', gd: '2028-10-21', sc: '3-1', opp: '스톡포트', k: 'flash', ico: '⚡', nm: '번개 해트트릭', gr: 4, who: 'Mino Reserve', club: d.club },
      { id: '2028-09-30|snipe', gd: '2028-09-30', sc: '3-0', opp: '노츠 카운티', k: 'snipe', ico: '🎯', nm: '저격수', gr: 2, who: '', club: d.club },
      { id: '2028-10-21|poker', gd: '2028-10-21', sc: '3-1', opp: '스톡포트', k: 'poker', ico: '🃏', nm: '포트트릭', gr: 2, who: 'Gone Man', club: d.club },   // named man not in the match lines → no card for anyone
      { id: '2000-01-01|gk3', gd: '2000-01-01', sc: '9-9', opp: 'x', k: 'gk3', ico: '⚔️', nm: '다윗과 골리앗', gr: 3, who: '', club: d.club }];
    const key=YG.careerKey(d,'feathero');
    if(!YG.saveJson(key,Lf))throw Error('synthetic feat rows not stored');
    await YG.records.flush();
    const games=JSON.parse(await YG.records.read(pk,true)).games;
    if(![g1,g2].every(g=>d.recent.some(r=>r.date===g.date&&r.opp===g.opp&&r.gf===g.gf&&r.ga===g.ga)&&
      games.some(row=>row.id===g.id&&row.ps?.length===5&&row.ps.every(x=>x.id!=null))))return null;
    return {w1:'Mino Reserve',w2:'Nero Wildwind',k:pk};
  });
  ok(!!seed,'seed two persisted match lines');
  if(!seed)throw Error('synthetic results do not match');
  const cardsOf=()=>p.evaluate(async()=>{
    const d=YG.state.data,key=YG.careerKey(d,'cards');
    await YG.records.flush();
    const S=JSON.parse(await YG.records.read(key,true));
    if(!Array.isArray(S?.list))throw Error('missing persisted album');
    return S.list.filter(c=>c.t==='feathero').map(c=>({key:c.k,n:c.n,note:c.note,sh:!!c.shiny,ser:c.ser}));
  });
  await p.reload();await ready();await sleep(9000);
  let C = await cardsOf(); console.log(JSON.stringify(C));
  ok(C.length === 2, 'two 그날의 주역 cards (unmatched match / missing named man give none)');
  ok(C.some(c => c.n === seed.w1 && c.sh && /번개 해트트릭/.test(c.note)), 'named man gets it, 신화 → shiny, note has the feat');
  ok(C.some(c => c.n === seed.w2 && !c.sh && /저격수/.test(c.note)), 'team feat → best-rated man, not shiny');
  ok(C.every(c => /\/25$/.test(c.ser || '')), 'rar 5 print number /25');
  const initial=JSON.stringify(C);
  await p.reload();await ready();await sleep(8000);C=await cardsOf();
  ok(C.length===2&&JSON.stringify(C)===initial,'no second copy after another tick');
  // Mirror an owned title through wearTitle; a direct localStorage shadow is overwritten on shop refresh.
  await p.evaluate(()=>YG.loadMod('fanchat'));
  await p.waitForFunction(()=>window.YG?.shop?.__x?.ensure()&&YG.shop.wearTitle,undefined,{timeout:15000});
  const worn=await p.evaluate(async()=>{
    const X=YG.shop.__x;
    if(!X.bridge.store(s=>{s.own['title.wall']=1;})||!YG.shop.wearTitle('wall'))return false;
    await YG.records.flush();
    return YG.loadJson(YG.careerKey(YG.state.data,'wtitle'),null)?.id==='wall';
  });
  ok(worn,'owned title worn through the shop');
  // deck 12번째 칸
  await p.evaluate(() => { const o = document.querySelector('.pack-x,.cb-x,[data-packlater]'); o && o.click(); YG.navGo('deck'); }); await sleep(2500);
  const t = await p.evaluate(() => { const e = document.querySelector('#view-deck .dk-ttl'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
  console.log('row:', t); ok(/12번째 칸/.test(t) && /짠물 수비 장인/.test(t) && /철벽의 지휘자 \+2/.test(t), 'deck shows the 12번째 칸 with the worn title');
  const dup = await p.evaluate(() => [...document.querySelectorAll('#view-deck .ds-r b, #view-deck .ds-on summary span')].some(e => /철벽의 지휘자/.test(e.textContent)));
  ok(!dup, 'the title synergy is shown once (12번째 칸 row only)');
  if (SHOT) { const el = await p.$('#view-deck .dk-syn2'); if (el) await el.screenshot({ path: path.join(SHOT, 'fh-deck-syn.png') }); await p.screenshot({ path: path.join(SHOT, 'fh-deck.png') }); }
  ok(await p.evaluate(()=>YG.shop.wearTitle('base')),'default title worn through the shop');
  await p.evaluate(() => { const t = document.querySelector('#view-deck [data-dktab="deck"]'); t && t.click(); }); await sleep(1500);
  const t2 = await p.evaluate(() => { const e = document.querySelector('#view-deck .dk-ttl'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
  console.log('row2:', t2, await p.evaluate(() => [YG.loadJson(YG.careerKey(YG.state.data,'wtitle'),null), YG.state.view || '', !!(YG.shop && YG.shop.titles)])); ok(/칭호를 달면/.test(t2) && /칭호 고르기/.test(t2), 'no title → hint + link');
  if (SHOT) { await p.evaluate(() => YG.navGo('cards@album')); await sleep(2000); await p.screenshot({ path: path.join(SHOT, 'fh-album.png') }); await p.evaluate(()=>YG.navGo('deck'));await p.waitForSelector('#view-deck .dk-ttl'); }
  await p.evaluate(() => document.querySelector('#view-deck .dk-ttl .linkbtn').click()); await sleep(1500);
  const go = await p.evaluate(() => [YG.state.view || '', !!document.querySelector('#view-ach .ttl-t, #view-ach [data-achtab="ttl"].on, #view-ach [data-achtab="ttl"]')]);
  console.log('link →', JSON.stringify(go)); ok(go[0]==='ach'&&go[1]&&await p.evaluate(()=>YG.state.achTab==='ttl'&&!!document.querySelector('#view-ach .ttl-t')), 'link opens 업적 (칭호 tab)');
  ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
  console.log(`fh_test ${n - fail}/${n}`); if(fail)process.exitCode=1;
},{data:base}).catch(e=>{console.error(e);process.exitCode=1;});
