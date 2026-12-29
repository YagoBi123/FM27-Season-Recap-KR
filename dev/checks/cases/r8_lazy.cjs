'use strict';
// Cold starts on a new profile. Keep the clock fixed until the board consumes a
// single input. Test the real provider, without a native game or an FM bridge.
const path=require('node:path'),assert=require('node:assert/strict');
const {withCase,fixture,comp,opp,club}=require('./r2_mock.cjs'),{setup,ready}=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]),data=fixture();
// Run the board's real two selection functions with a controlled loader.
// The pending question must win, and changing careers must release its slot.
{
 const text=require('node:fs').readFileSync(path.join(live,'mod-infm.js'),'utf8');
 const turn=text.slice(text.indexOf('  function askTurn('),text.indexOf('  function said7Deck('));
 let called=0,finish,fail,pending=true;
 const Y={state:{},mods:{},careerKey:()=>'',loadJson:()=>pending?{q:{}}:null,
   loadMod:(n,ok,no)=>{assert.equal(n,'oneq');finish=ok;fail=no;},
   said7:{card:()=>{called++;return {key:'decide',id:'5'};},askCard:()=>({key:'ask',id:'q',phase:'start'})}};
 const choose=require('node:vm').runInNewContext(turn+'\nsaid7Turn',{
  Y,PN:{},S:{on:true},HOLD:{},SCORER_UP:{until:0},localStorage:{getItem:()=>null},
  boardWord:()=>true,hasWord:()=>false,ntSpoilHolding:()=>false,ntGoalScreenBusy:()=>false,
  matchKey:()=>1,readSpoil:()=>'',isFtPeriod:()=>false});
 const show=career=>choose({career,club},{live:true,hs:0,as:0},{mid:career,cards:[]},100);
 assert.equal(show('case1'),null);assert.equal(show('case1'),null);assert.equal(called,0);
 pending=false;assert.equal(show('other').key,'decide');
 pending=true;assert.equal(show('case2'),null);fail();assert.equal(show('case2'),null);
 Y.mods.oneq={};finish();assert.equal(show('case2').key,'ask');assert.equal(called,1);
}
data.recent=[];data.squad.forEach(x=>x.goals=0);
const stamp=i=>new Date(Date.UTC(2027,7,3+i*6)).toISOString().slice(0,10);
withCase(live,async({context,ctl,url})=>{
 for(const prior of [4,9,1,10]){
  const ctx=await context({viewport:{width:1600,height:960}}),p=await ctx.newPage();
  const requested=[],errors=[];
  p.setDefaultTimeout(13000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{const s=new URL(r.url()).pathname;if(/mod-(decide|oneq)\.js$/.test(s))requested.push(s);});
  await setup(p,'claude-white');
  await p.route('**/mod-decide.js*',async r=>{await p.waitForTimeout(400);await r.continue();});
  if(prior===10)await p.route('**/app.js*',async r=>{
   const response=await r.fetch(),body=await response.text();
   const marker='window.YG.ftLook = feLook;';
   assert.equal(body.split(marker).length,2);
   function open(){
    const d=state.data,g={...d.next[0],gf:1,ga:0,res:'W',fast:true},box=matchCard(d,d,g);
    const i=celebrateQueue.findIndex(x=>x.custom===box);
    if(i>=0)celebrateQueue.splice(i,1);
    if(box&&!box.isConnected)showCelebration({custom:box});
   }
   await r.fulfill({response,body:body.replace(marker,()=>marker+'window.__result8='+open+';')});
  });
  const date=data.gameDate, base={date,opp,comp,bump:prior*2,patch:{recent:[]}};
  ctl({...base,mode:'idle'});
  await p.goto(url+'/');await ready(p,'claude-white');
  await p.waitForFunction(()=>window.YG?.mods.recq&&YG.state.view==='now');
  await p.waitForFunction(()=>performance.now()>=3100);
  assert.deepEqual(requested,[],'unneeded before fixture '+prior);
  const matches=Array.from({length:prior},(_,i)=>{
   const date=stamp(i),home=club,away=data.table[2+i%6].team;
   return {id:[date,home,away].join('|'),date,home,away,hs:1,as:0,comp,season:data.season,
    hMen:prior===1?[data.squad[4]]:[],mineHome:true,done:true,ev:[],
    shape:i<5?'4-4-2':'4-3-3',hStats:{TotalShots:i<5?4:12}};
  });
  await p.evaluate(async rows=>{
   const y=YG,d=y.data(),s=y.mcStore(d),save=(k,v)=>y.saveJson(y.careerKey(d,k),v);
   s.list=rows.slice().reverse();save('matches',s);
   if(rows.length===1)save('signings',{list:[{club:d.club,from:d.next[0].opp,pid:d.squad[4].id,n:d.squad[4].name,date:'2027-08-01'}]});
   else if(rows.length<10)save('tactic',{chg:[{d:'2027-08-01',club:d.club,to:'전방 압박'}]});
   await y.records.flush();y.state.dirty.now=true;
   y.navGo('lobby');y.navGo('now');
  },matches);
  if(prior===10){
   // No premature pick while the deciding evidence is in flight.
   await p.waitForFunction(()=>YG.mods.oneq&&!YG.mods.decide);
   assert.equal(await p.evaluate(()=>YG.loadJson(YG.careerKey(YG.data(),'oneq'),null)?.q??null),null);
   await p.waitForSelector('#view-now [data-oq=q]');
   const q=await p.evaluate(()=>YG.mods.oneq.current(YG.data()));
   assert.equal(q.kind,'shots');assert.equal(q.before,4);assert.equal(q.after,12);
   assert.equal(requested.filter(x=>x.includes('oneq')).length,1);
   console.log('form',q.kind,q.n,requested);
   await p.evaluate(()=>window.__result8());
   const button=p.locator('.matchres [data-fe-ask]');
   await button.click();
   await p.waitForSelector('.matchres .fe-ask-page .oq-lists');
   await p.locator('.matchres [data-fe-back]').click();
   assert.equal(await p.locator('.matchres .fe-ask-page').isVisible(),false);
   await p.locator('.matchres .cb-x').first().click();
   console.log('PASS quick result, evidence and back');
  }else{
   assert.deepEqual(requested,[]);
   ctl({...base,mode:'live',bump:prior*2+1,start:0,t0:Date.now()/1000,speed:1e9,period:'FirstHalf'});
   await p.waitForFunction(()=>YG.data().liveMatch.match.live&&YG.said7);
   await p.evaluate(()=>{
    const d=YG.data(),m=d.liveMatch.match;
    YG.said7.tick(d);YG.said7.card(m,d);
   });
   await p.waitForFunction(()=>YG.mods.decide&&YG.mods.recq);
   const result=await p.evaluate(()=>{
    const y=YG,d=y.data(),m=d.liveMatch.match;
    const first=y.said7.card(m,d),next=y.said7.card(m,d);
    return {first,stable:first===next,min:y.mcMinute(m),events:y.mods.decide.read(d).events.map(e=>[e.kind,e.after.length])};
   });
   console.log('prior',prior,JSON.stringify(result),requested);
   assert.equal(result.first?.key,'decide');assert(result.stable);assert(result.min<=1);
   if(prior===1)assert(result.first.sub.includes('옛 팀'));
   else assert(result.first.main.includes((prior+1)+'번째 경기'));
   assert.equal(requested.filter(x=>x.includes('oneq')).length,0);
  }
  assert.equal(requested.filter(x=>x.includes('decide')).length,1);
  await p.evaluate(()=>YG.navGo('lab@decide'));
  await p.waitForSelector('[data-decision-view] .dc');
  assert.equal(requested.filter(x=>x.includes('decide')).length,1);
  assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('PASS cold 5/10, reunion, formation & lab');
},{data,timeout:162000}).catch(e=>{console.error(e);process.exitCode=1;});
