// node dev/checks/cases/r6_big_test.cjs path/to/live
// Actual lazy modules in an offline document. No live game, account, pictures or app profile.
// YG_RUN optionally receives the six screenshots before any regression assertion.
'use strict';
const path = require('node:path'), assert = require('node:assert/strict');
const {withCase} = require('./r2_mock.cjs');
const live = path.resolve(process.argv[2]), out = process.env.YG_RUN;
withCase(live, async ({browser}) => {
  const page = await browser.newPage({viewport:{width:1100,height:850},offline:true,reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setContent(`<!doctype html><html lang=ko><style>
  body{margin:0;font:16px/1.45 "Malgun Gothic",sans-serif;--base:#0f1a27;--panel:#152636;--soft:#213548;
    --ink:#f3f7fc;--fg:#f3f7fc;--muted:#afc4d9;--line:#3b5166;--acc:#63d8bb;--good:#63d8bb;--bad:#ff987e;
    background:var(--base);color:var(--ink)}main{padding:20px}.card{padding:20px;
    border:1px solid var(--line);border-radius:12px;background:var(--panel)}h3{margin:0 0 12px}
    button,select{font:inherit;color:inherit;background:var(--soft);border:1px solid var(--line);border-radius:5px}
    h3 small{color:var(--muted);font-weight:400;font-size:13px;margin-left:12px}
    *{box-sizing:border-box}button{cursor:pointer}</style><main></main></html>`);
  await page.evaluate(()=>{
    const club='솔빛 시티', division='별빛 리그', opp='해울 마을';
    const d={club,division,gameDate:'2040-06-01',season:'2040',career:'모의 A',archive:true,
      next:[{opp,home:true}],squad:[],table:[club,opp,'푸른 언덕','들샘'].map((team,i)=>({team,mine:!i,pos:i+1,played:4})),
      careerSeasons:[{club,division,season:'2039',position:'-'},{club,division,season:'2038',position:'3위'},
        {club:'달빛',division:'새벽 리그',season:'2038',position:'2위'}]};
    const hist=Array.from({length:13},(_,i)=>[2039-i,i?'푸른 언덕':opp,'들샘']);
    const globalState={data:d,mcS:{list:[]}};
    window.YG={mods:{},modPiece:(n,f,a)=>`<div class="em1" data-em="${a[0]}"></div>`,state:globalState,data:()=>globalState.data,mcStore:()=>globalState.mcS,recordMatches:()=>[],
      esc:v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;'),
      careerKey:(x,k)=>k,isFriendlyComp:()=>false,cleanName:String,lastName:String,jos:(v,j)=>v+j,
      loadJson:k=>k==='lgbook'?{S:[],H:{[division]:hist}}:null,matchOn:()=>false};
  });
  for(const name of ['recq','seasondata','lgbook','prime','reclin','race','twin','duo','elo','hub','sprint'])
    await page.addScriptTag({path:path.join(live,'mod-'+name+'.js')});
  const shot=async k=>{if(out)await page.locator('main').screenshot({path:path.join(out,k+'.png'),animations:'disabled'});};
  const result={};
  result.book=await page.evaluate(()=>{
    const M=YG.mods.lgbook,d=YG.data(),root=document.querySelector('main');
    root.innerHTML=M.html(d);
    const rows=M._.rowsOf(d,d.division), first=rows[0].us.t, other=rows[1].us.t;
    return {first,other,repeat:root.innerText.split(M.line(d,d.next[0].opp)).length-1,
      year:root.querySelector('.lgk-sea').innerText};
  });
  await shot('annual');
  await page.locator('[data-lgball]').click();
  result.book.full=await page.locator('.lgk-y tbody tr').count();
  await page.locator('[data-lgbsel]').selectOption('푸른 언덕');
  result.book.changed=await page.locator('.lgk-say').count();
  result.prime=await page.evaluate(()=>{
    const d=YG.data(),P=YG.mods.prime,root=document.querySelector('main');
    const records=Array.from({length:10},(_,i)=>({date:'2040-04-'+(10+i),home:d.club,away:'구름 '+(i+1),hs:1,as:0,
      id:'g'+i,hMen:[{id:11,name:'한하늘',rating:i===9?10:7}]}));
    records[9].hMen.push({id:11,name:'한하늘',rating:5});
    YG.state.mcS={list:records.reverse()};
    root.innerHTML=P.html(d);
    const rows=YG.mods.recq.rows(d), bad=P.build(d,rows);
    const ok=structuredClone(rows);
    ok[9].men.pop();
    const normal=P.build(d,ok);
    const both=P.build(d,ok.concat([{...rows[9],date:'2040-04-20'}]));
    return {invalid:bad.ranked.length,need:bad.waiting[0]?.need,normal:normal.ranked[0].best,
      prior:both.ranked[0].games.length,priorBest:both.ranked[0].best};
  });
  await shot('prime');
  result.reclin=await page.evaluate(()=>{
    const d=YG.data(),R=YG.mods.reclin;
    // Four clubs, three meetings each. Six equal game counts are not a final table.
    const rows=Array.from({length:6},(_,i)=>({id:'m'+i,club:d.club,season:'2039',date:'2039-04-'+(10+i),
      opp:'새봄 '+(i+1),home:true,league:true,gf:i%2?0:1,ga:i%2?1:0,men:[]}));
    const item={club:d.club,s:'2039',div:d.division,partial:1,
      T:d.table.map((r,i)=>[r.team,i+1,6,3,0,3,3,3,9,'',+!i]),top:[['강이슬',3,d.club,1]]};
    const book={S:[item]},z=R.build(d,rows,book);
    YG.mods.recq.rows=()=>rows;
    const load=YG.loadJson; YG.loadJson=()=>book;
    document.querySelector('main').innerHTML=R.html(d);
    YG.loadJson=load;
    const goals=q=>q.records.find(r=>r.key==='goals')?.best.v||0;
    return {partial:goals(z),complete:goals(R.build(d,rows,{S:[{...item,partial:0}]})),
      wins:z.records.some(r=>r.key==='wins')};
  });
  await shot('lineage');
  result.twin=await page.evaluate(()=>{
    const T=YG.mods.twin,d=YG.data(),box=document.querySelector('main');
    box.innerHTML='<div class="fe card"><h3>경기 결과</h3><div class="fe-tabs"></div><div class="fe-body"></div></div>';
    box._fe={d};
    const game=(day,times)=>({date:'2040-03-'+day,id:'기록'+day,opp:day===10?'이슬 시티':'구름 마을',
      home:true,gf:2,ga:1,ev:times.map((t,i)=>({t,us:i!==0})),
      st:{TotalPossession:52,TotalShots:12,ExpectedGoals:1.8},ot:{ExpectedGoals:.9},timeline:{extra:true}});
    const a=game(24,[15,95,112]),b=game(10,[18,96,110]);
    YG.mods.recq.timed=()=>[b,a];
    T.dock(box,d,a,card=>{card.querySelector('.fe-twin').hidden=false;});
    const title=box.querySelector('.tt-intro h4').innerText;
    const words=(p,q)=>T.html(T.choose(game(24,p),[game(10,q)],d));
    return {title,mixed:/후반에 두 골/.test(words([15,82,110],[16,85,111])),
      regular:/후반에 두 골/.test(words([15,65,80],[18,62,81]))};
  });
  await shot('twins');
  result.race=await page.evaluate(()=>{
    const d=YG.data(),R=YG.mods.race,root=document.querySelector('main');
    root.innerHTML='<div class="card"><h3>순위와 대회</h3><div>솔빛 시티 · 별빛 리그 · 2040</div><section></section></div>';
    // Same failure handling as mod-seasonpages.rvRace. A partial response must not remove the entire card.
    const slot=root.querySelector('section'), key=JSON.stringify([d.career,d.career,d.club,d.division,d.season,d.gameDate,16]);
    const teams=d.table.map((t,i)=>[t.team,100+i,+!i,Array.from({length:4},(_,k)=>[20400410+k,i%2,i%2,1-i%2])]);
    YG.state.labLeagueDay={key,teams:[teams[0],null,...teams.slice(2)]};
    let threw=false;
    try { R.mount(slot,d); } catch (_) { slot.remove(); threw=true; }
    const badScore=structuredClone(teams), short=structuredClone(teams);
    badScore[2][3][1][2]=null;
    short[3][3].pop();
    YG.state.labLeagueDay={key,teams:badScore};
    const badRejected=!!R.fromReview(d).reason;
    YG.seasonFlow=null;
    YG.state.labLeagueDay={key,teams:short};
    const shortRejected=!!R.fromReview(d).reason;
    YG.seasonFlow=null;
    YG.state.labLeagueDay={key,teams};
    const valid=R.fromReview(d);
    return {threw,reason:!!slot.querySelector('.race-info'),badRejected,shortRejected,rounds:valid.n};
  });
  await shot('race');
  result.hub=await page.evaluate(()=>{
    const d=YG.data(), M=YG.mods.hub, root=document.querySelector('main');
    const pas=['여울','솔','새봄','누리','도담'].map((n,i)=>[i+1,n,.2+.15*i,i%2?.28:.65]);
    const maps=Array.from({length:5},(_,i)=>({club:d.club,season:d.season,date:'2040-05-'+(10+i),
      src:'fm',lk:'r',links:[[1,2,.8],[2,3,.55],[3,4,.8],[4,5,.5]],pos:{pas},
      pt:Object.fromEntries(pas.map(([n])=>[n,[n*15,82]]))}));
    root.innerHTML=M.card(d,maps);
    const sizes=()=>[0,1,2,3,4].map(i=>Number(root.querySelector('.hub-pitch [data-hub-p="'+i+'"] circle').getAttribute('r')));
    const before=sizes();
    root.querySelector('.hub-player[data-hub-p="4"]').click();
    return {before,after:sizes(),label:root.querySelector('.hub-highlight').innerText};
  });
  await shot('passes');
  result.controls=await page.evaluate(()=>{
    const {duo,elo,hub,sprint,race}=YG.mods,d=YG.data(),root=document.querySelector('main');
    const day=(y,i)=>new Date(Date.UTC(y,0,1+i*3)).toISOString().slice(0,10);
    const log=Array.from({length:13*40},(_,i)=>{
      const y=2028+Math.floor(i/40);
      const men=Array.from({length:11},(_,j)=>({n:'선수'+(j+1),m:{id:j+1},sub:false,min:90}));
      return {id:'결과'+i,date:day(y,i%40),season:String(y),club:d.club,opp:'해울 마을',league:true,home:true,
        gf:1,ga:0,ev:[{t:30,us:true}],men};
    });
    const result={};
    YG.mods.recq.timed=()=>log;
    root.innerHTML='<section></section>';
    const box=root.firstElementChild;
    duo.render(d,box);
    box.querySelector('[data-duo=all]').click();box.querySelector('[data-duo=three]').click();
    box.querySelector('[data-duo=more]').click();
    const anchor=box.querySelector('[data-duo-anchor]');
    anchor.value='5';anchor.dispatchEvent(new Event('change',{bubbles:true}));
    result.minutes=box._duo.rank.table.get(box._duo.picked).min;
    result.chosen=box._duo.anchor;
    duo.render({...d,club:'다른 팀',career:'새 커리어'},box);
    result.switched=!!box.querySelector('.duo-empty');
    const maps=log.map((r,i)=>{
      const pas=r.men.map((p,j)=>[j+1,p.n,.1+.07*j,.2+j%3*.2]);
      return {...r,src:'fm',lk:'r',links:[[1,2,.5]],pos:{pas},pt:Object.fromEntries(pas.map(([no])=>[no,[30+no,90]]))};
    });
    root.innerHTML=hub.card(d,maps);
    root.querySelector('[data-hub-mode=five]').click();
    root.querySelector('.hub-player[data-hub-p="2"]').click();
    result.pass=root.querySelector('.hub-highlight').innerText;
    result.passMax=hub.source(d,maps).length;
    result.noOldMaps=hub.card({...d,career:'B'},maps.map(x=>({...x,career:d.career})))==='';
    const teams=d.table.map((t,i)=>[t.team,100+i,+!i,Array.from({length:6},(_,k)=>[20400410+k,i%2,i%2,1-i%2,i^1])]);
    root.innerHTML=elo.panel({...d,table:d.table.map(t=>({...t,played:6}))},teams,false);
    root.querySelector('.el-rank[data-el-team="2"]').click();
    result.elo=root.querySelector('.el-info b').innerText;
    root.innerHTML='<section></section>';
    race.mount(root.firstChild,d);
    root.querySelector('[data-race=next]').click();
    result.round=root.querySelector('.race-kpi strong').innerText;
    YG.mods.recq.rows=()=>log;
    YG.state.mcS.list=log.map(g=>({...g,home:d.club,away:g.opp}));
    root.innerHTML='<section></section>';
    sprint.mount(root.firstChild,d,d);
    result.seasons=root.querySelectorAll('.sp-mini').length;
    root.querySelector('.sp-extra').open=true;
    root.querySelector('[data-sp-pick="12"]').click();
    result.older=root.querySelector('.sp-heading').innerText;
    result.matches=sprint.collect(d,d,log).reduce((n,x)=>n+x.n,0);
    result.future=sprint.collect({...d,gameDate:'2039-12-31',season:'2039'},d,log).length;
    return result;
  });
  console.log(JSON.stringify(result));
  assert.deepEqual(errors,[]);
  assert.deepEqual(result.book,{first:'기록 없음',other:'3위',repeat:1,year:'2039',full:13,changed:1});
  assert.deepEqual(result.prime,{invalid:0,need:10,normal:7300,prior:10,priorBest:7300});
  assert.deepEqual(result.reclin,{partial:0,complete:3,wins:false});
  assert.match(result.twin.title,/연장에 두 골/);
  assert.equal(result.twin.mixed,false); assert.equal(result.twin.regular,true);
  assert.deepEqual(result.race,{threw:false,reason:true,badRejected:true,shortRejected:true,rounds:4});
  assert.equal(result.hub.label,'여울');
  assert.deepEqual(result.hub.before,result.hub.after);
  assert(result.hub.after.every((r,i,all)=>!i||r<all[i-1]));
  assert.deepEqual(result.controls,{minutes:46800,chosen:5,switched:true,pass:'선수9',passMax:60,noOldMaps:true,
    elo:'푸른 언덕',round:'2라운드',seasons:13,older:'2028 시즌 지문',matches:520,future:0});
}).catch(e=>{console.error(e);process.exitCode=1;});
