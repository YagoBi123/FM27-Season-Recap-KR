'use strict';
// node r11_tactic.cjs <live> [before|after]. Separate mock and empty storage per scenario.
const path=require('node:path'),assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs'),{data,setup,ready}=require('./r5_fixture.cjs');
const live=process.argv[2],mode=process.argv[3]||'after',out=process.env.YG_RUN;
assert(['before','after'].includes(mode));
const old=mode==='before',day=i=>new Date(Date.UTC(2027,7,1+7*i)).toISOString().slice(0,10);
const link='결정의 전과 후에서 비교해요 →',league='[data-dc-select=cup]',pick='[data-dc-select=id]';
function scenario(k){
 const d=data('mid'),games={},reports=[],name='측면 전개';
 Object.assign(d,{market:{arrivals:[],departures:[]},injuries:[],issues:[],gameDate:'2027-12-03',recent:[],matches:[],next:[],fixtures:[]});
 // Synthetic visible attributes enable the full tactics pages. No save files.
 const fields='Acceleration AerialReach Aggression Agility Anticipation Balance Bravery CommandOfArea Communication Composure Concentration Crossing Decisions Dribbling Finishing FirstTouch Flair Handling Heading JumpingReach Kicking LongShots Marking Movement OneOnOnes Pace Passing Positioning Reflexes RushingOut Stamina Strength Tackling Teamwork Technique Throwing Vision WorkRate'.split(' ');
 const metrics=i=>Object.fromEntries(fields.map((k,j)=>[k,9+(i*3+j*5)%9]));
 d.squad.forEach((p,i)=>{p.attrs=metrics(i);p.injured=false;});
 // Supply the same 4-2-3-1 as the mock club's season formation.
 d.lineup[8].pos='AM (R)';
 const mark=(i,w,to)=>({w,to,d:day(i),club:d.club,season:d.season,txt:w+to,name});
 const x=mark(8,'공격 방향',name),y=mark(8,'템포','빠르게'),z=mark(14,'수비 라인','높게');
 let chg=[x];
 if(k==='many')chg=[x,y,z];
 if(k==='empty')chg=[];
 if(k==='bare')chg=[{d:day(5)},{d:day(5)},{d:day(6),to:'적극적으로'}, {d:'2027-12-20',txt:'미래'},{d:'2027-09-31',txt:'없는 날'}];
 if(k==='legacy')chg=[{d:day(8),txt:'옛 "압박" & <지침>'},{d:day(7),w:'압박',to:'강하게'},{d:'2026-12-03',name:'작년 전술'}];
 if(k==='move'){
  d.clubJoined=day(8);
  chg=[{...x,club:'전 구단'}, {w:'전임',d:day(7)},{d:day(8),txt:'당일 미상'},y,{d:day(9),txt:'이후 지침'}];
 }
 if(k==='short')chg=[z];
 if(k==='cap'){chg=[x,{...z,d:day(10)}];d.gameDate=day(21);}
 const base='WLDWLDWWLWWWDLWWW';
 const results=k==='cap'?base+'WWDD':k==='none'?'':base;
 Array.from(results,(res,i)=>{
  const date=day(i),opp=d.table[1+i%7].team,h=i%2===0,home=h?d.club:opp,away=h?opp:d.club;
  const cup=k==='cups'||(k==='many'&&i===5),comp=cup?'별빛컵':d.division;
  const gf=res==='W'?2:1,ga=res==='L'?2:1,xf=gf-.19,xa=ga-.12;
  games[date+'|'+opp]=i<8?'중앙 압박':name;
  const g={date,opp,home:h,league:!cup,comp,gf,ga,res};
  d.recent.unshift(g);d.matches.push(g);
  reports.unshift({date,id:[date,home,away].join('|'),home,away,hs:h?gf:ga,as:h?ga:gf,mineHome:h,comp,season:d.season,done:true,ev:[],
   hStats:{ExpectedGoals:h?xf:xa},aStats:{ExpectedGoals:h?xa:xf}});
 });
 return {d,reports,t:{games,chg,use:{name,from:x.d}},k};
}
withCase(live,async({context,url,ctl})=>{
 const sets=[['one','light'],['one','dark']];
 if(!old)for(const k of ['empty','many','legacy','bare','move','none','short','cups','cap','stale'])sets.push([k,'light']);
 for(const [k,theme] of sets){
  const {d,reports,t}=scenario(k),skin=theme==='dark'?'claude-classic':'claude-white';
  const ctx=await context({viewport:{width:1920,height:1600},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];
  try{
   console.log('BEGIN',k,theme);p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
   ctl({mode:'idle',date:d.gameDate,patch:d});await setup(p,skin);
   await p.addInitScript(()=>{
    for(const [a,b] of Object.entries({'tl.pg':'rec','tl.fo':'{"rows":1}',welcome:'done','pop.whatsnew':'off'}))localStorage.setItem('yagobi.'+a,b);
   });
   await p.goto(url);await ready(p,skin);
   await p.evaluate(async({reports,t})=>{
    const y=YG,d=y.data(),s=y.mcStore(d);s.list=reports;
    y.saveJson(y.careerKey(d,'matches'),s);y.saveJson(y.careerKey(d,'tactic'),t);await y.records.flush();
   },{reports,t});
   const card=p.locator('#view-tactic [data-tlminec]'),go=card.locator('[data-tsccompare]'),choose=card.locator('[data-tscmark]');
   const lab=p.locator('#view-lab .dc'),detail=lab.locator('.dc-detail');
   async function score(){
    await p.evaluate(()=>YG.navGo('tactic'));
    try{await card.locator('.tsc').waitFor();}
    catch(err){console.error('tactic',await p.locator('#view-tactic').innerText().then(s=>s.slice(0,260)),errors);throw err;}
    await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(350);
   }
   async function photo(box,what){
    if(!out||k!=='one')return;
    await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(360);
    // Include the heading below the sticky navigation and keep the whole
    // comparison in view. Do not hide interface elements for the screenshot.
    await box.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    const rect=await box.boundingBox();
    assert(rect.y>50 && rect.y+rect.height<=1601,JSON.stringify(rect));
    await box.screenshot({path:path.join(out,[what,theme,mode].join('-')+'.png'),animations:'disabled'});
   }
   async function follow(i){
    if(i!=null)await choose.selectOption({index:i});
    if(old)await card.locator('[data-nav="lab@decide"]').click();
    else{assert.equal(await go.count(),1);assert.equal((await go.innerText()).trim(),link);await go.click();}
    await detail.waitFor();assert.equal(await lab.locator(league).inputValue(),'');
    const id=await lab.locator(pick).inputValue();
    const e=await p.evaluate(id=>{
     const m=YG.mods.decide.read(YG.data()),e=m.events.find(x=>x.id===id);
     return {id,title:e.title,date:e.date,ready:e.ready,b:e.before.length,a:e.after.length,n:e.a.n,skip:e.skipped,
      sentence:e.sentence,ppg:[e.a.ppg,e.b.ppg],all:m.all.length,count:m.games.length,events:m.events.filter(x=>x.kind==='tactic').length};
    },id);
    assert((await detail.locator('.dc-kicker').innerText()).includes(e.title));
    assert.equal(await detail.locator('.dc-sentence').innerText(),e.sentence);
    console.log('DETAIL',JSON.stringify(e));return e;
   }
   await score();
   if(!old){assert.equal(await card.locator('.tsc-ba,[data-nav="lab@decide"]').count(),0);assert.doesNotMatch(await card.innerText(),/5경기 뒤 전·후|바꾼 뒤 전·후 비교|비슷해요|당일부터 5경기/);}
   if(k==='one'){
    assert.deepEqual(await card.locator('.tsc-tab tbody tr .rk').allTextContents(),['1','2']);
    const bars=await card.locator('.tsc-bar').allTextContents();
    console.log('SCORE',await card.locator('.tsc-sc').innerText(),bars);
    assert.equal(bars.length,2);assert.match(bars[0],/결과.*경기당 승점/);assert.match(bars[1],/경기 내용.*경기당 xG/);
    assert.equal(await card.locator('.tsc-bar i u').count(),2);
    assert.match(await card.locator('.tsc-sc').textContent(),/^78\/100$/);
    const oneLine=await card.locator('.tsc-sc').evaluate(el=>{
     const r=document.createRange();r.selectNodeContents(el.querySelector('small'));
     return r.getClientRects().length===1 && el.offsetHeight<60;
    });
    console.log('SINGLE LINE',oneLine);if(!old)assert(oneLine);
    if(old)assert.match(await card.locator('.tsc-ba').innerText(),/비슷해요/);
    await photo(card,'tactic');
    const e=await follow();assert.equal(e.title,'전술 변경 · 공격 방향 · 측면 전개');
    assert.deepEqual([e.b,e.a,e.n,e.ready,!!e.skip],[8,8,8,true,true]);assert.deepEqual(e.ppg,[1.75,2.375]);
    await photo(lab,'decide');
   }else if(k==='empty'){
    assert.equal(await go.count(),0);assert.equal(await choose.count(),0);assert.doesNotMatch(await card.innerText(),/결정의 전과 후/);
    assert.equal(await p.evaluate(async()=>{
     const m=await new Promise((ok,no)=>YG.loadDecide(ok,no));return m.read(YG.data()).events.filter(e=>e.kind==='tactic').length;
    }),0);
    const done=card.locator('[data-tscdone]').first(),tag=await done.getAttribute('data-tscdone');
    await done.click();const e=await follow();assert.equal(e.date,d.gameDate);assert.equal(e.title,'전술 변경 · '+tag.split('\u0001').join(' · '));
    t.chg.push({d:d.gameDate,club:d.club,season:d.season,w:tag.split('\u0001')[0],to:tag.split('\u0001')[1],txt:tag.replace('\u0001',''),name:t.use.name});
   }else if(k==='many'){
    await p.setViewportSize({width:900,height:900});
    await p.waitForTimeout(180);
    assert(await go.isVisible());
    assert(await go.evaluate(b=>b.parentElement.scrollWidth<=b.parentElement.clientWidth+1));
    assert.equal(await choose.locator('option').count(),3);
    for(const [i,title] of [[0,'수비 라인'],[1,'템포'],[2,'공격 방향']]){
     if(i>0)await score();const e=await follow(i);assert(e.title.includes(title));assert.equal(e.date,day(i?8:14));
     assert.deepEqual([e.events,e.count,e.all],[3,16,17]);
     if(i){assert.deepEqual([e.b,e.a,e.n,e.ready],[7,8,7,false]);assert.match(e.sentence,/7/);}
     await lab.locator(league).selectOption({label:'별빛컵'});await lab.locator('[data-dc-filter=trade]').click();
    }
   }else if(k==='legacy'){
    const e=await follow(0);assert.equal(e.title,'전술 변경 · 옛 "압박" & <지침>');assert.equal(e.events,2);
    await lab.locator('[data-dc-select=season]').selectOption('2026/27');
    assert.match(await detail.innerText(),/작년 전술/);
    await score();assert.equal((await follow(1)).title,'전술 변경 · 압박 · 강하게');
   }else if(k==='bare'){
    assert.equal(await choose.locator('option').count(),2);
    const e=await follow(1);assert.equal(e.title,'직접 표시한 전술 변경');assert.equal(e.events,2);
    await score();assert.equal((await follow(0)).title,'전술 변경 · 적극적으로');
   }else if(k==='stale'){
    // Hold the lazy callback until after navigation. A late success or
    // failure must never reopen the lab for another club or screen.
    const result=await p.evaluate(()=>{
     const y=YG,load=y.loadDecide,d=y.state.data,toast=y.toast;
     let done,failed,ran=0,notices=0;
     y.loadDecide=(ok,no)=>{done=ok;failed=no;};y.toast=()=>notices++;
     try{
      document.querySelector('[data-tsccompare]').click();
      if(!done)throw Error('click');
      const m={read:()=>{ran++;return {events:[]};}};
      y.state.data={...d,club:'가상 이직'};done(m);failed();y.state.data=d;
      y.navGo('now');done(m);failed();
      return [ran,notices,y.state.view];
     }finally{y.state.data=d;y.loadDecide=load;y.toast=toast;}
    });
    assert.deepEqual(result,[0,0,'now']);
   }else if(k==='move'){
    const labels=await choose.innerText();assert.doesNotMatch(labels,/당일 미상|전임|공격 방향/);
    assert.equal(await choose.locator('option').count(),2);assert.match(labels,/이후 지침/);
    const e=await follow(1);assert.equal(e.title,'전술 변경 · 템포 · 빠르게');assert.equal(e.events,2);
   }else if(k==='cap'){
    const e=await follow();assert.deepEqual([e.b,e.a,e.n,e.ready],[10,10,8,true]);
   }else{
    const e=await follow();assert(!e.ready);assert.match(e.sentence,/리그/);
    if(k==='short'){assert.deepEqual([e.b,e.a,e.n],[14,2,2]);assert.match(e.sentence,/2/);}
    else{
     assert.equal(e.count,0);assert.equal(e.all,k==='cups'?17:0);
     if(k==='cups'){
      assert.match(e.sentence,/컵/);await lab.locator(league).selectOption({label:'별빛컵'});
      assert.match(await detail.innerText(),/0\.63점/);
     }else assert.doesNotMatch(e.sentence,/컵/);
    }
   }
   assert.deepEqual(await p.evaluate(()=>YG.loadJson(YG.careerKey(YG.data(),'tactic')).chg),t.chg);
   assert.deepEqual(errors,[]);console.log('OK',k,theme);
  }finally{await ctx.close();}
 }
 console.log('PASS',mode,sets.length);
},{timeout:240000}).catch(e=>{console.error(e);process.exitCode=1;});
