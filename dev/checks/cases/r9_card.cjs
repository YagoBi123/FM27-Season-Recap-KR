'use strict';
// The native/web visibility sequence is exercised separately by r9_dc.
// Insert just its resulting receipt here to test the result-to-lab path.
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {withCase,fixture}=require('./r2_mock.cjs'),{setup,ready}=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]),out=process.env.YG_RUN,before=process.argv[3]==='before';
const d=fixture(),first=d.next.shift(),src=fs.readFileSync(path.join(live,'app.js'),'utf8');
const hook='window.YG.ftLook = feLook;';
function result(){
 const d=state.data,g=d.recent[0],box=matchCard(d,d,g);
 const i=celebrateQueue.findIndex(x=>x.custom===box);
 if(i>=0)celebrateQueue.splice(i,1);
 if(box&&!box.isConnected)showCelebration({custom:box});
}
withCase(live,async({context,url,ctl})=>{
 for(const theme of ['light','dark']){
  const skin=theme==='light'?'claude-white':'claude-classic',errors=[];
  const g={...first,home:true,gf:3,ga:0,res:'W',gcRun:'fixture'};
  ctl({mode:'idle',date:g.date,patch:{recent:[g,...d.recent]}});
  const ctx=await context({viewport:{width:1512,height:1010}}),p=await ctx.newPage();
  p.setDefaultTimeout(12000);p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/app.js*',r=>r.fulfill({contentType:'application/javascript',
   body:src.replace(hook,()=>hook+'window.r9Result='+result+';')}));
  await setup(p,skin);
  await p.addInitScript(()=>{
   localStorage.setItem('yagobi.welcome','done');
   for(const k of ['whatsnew','program','bigmatch'])localStorage.setItem('yagobi.pop.'+k,'off');
  });
  await p.goto(url);await ready(p,skin);
  const id=await p.evaluate(async()=>{
   const y=YG,d=y.data(),g=d.recent[0],s=y.mcStore(d);
   await new Promise((ok,no)=>y.loadMod('ftflow',ok,no));
   const m=await new Promise((ok,no)=>y.loadDecide(ok,no));
   s.list=Array.from({length:10},(_,i)=>{
    const date=new Date(Date.UTC(2027,7,3+i*6)).toISOString().slice(0,10);
    const home=d.club,away=d.table[2+i%6].team;
    return {id:[date,home,away].join('|'),date,home,away,hs:1,as:0,comp:d.division,
     season:d.season,mineHome:true,done:true,ev:[],shape:i<5?'4-4-2':'4-3-3'};
   }).reverse();
   s.list.unshift({id:[g.date,d.club,g.opp].join('|'),date:g.date,home:d.club,away:g.opp,
    hs:3,as:0,comp:g.comp,season:d.season,mineHome:true,done:true,ev:[],shape:'4-3-3'});
   y.saveJson(y.careerKey(d,'matches'),s);await y.records.flush();
   const id=m.read(d).events.find(e=>e.kind==='form')?.id;
   window.receipt=patch=>y.saveJson(y.careerKey(d,'dcshown'),{
    id,at:Date.now(),club:d.club,season:d.season,date:g.date,home:true,opp:g.opp,run:g.gcRun,...patch
   });
   return id;
  });
  assert(id);
  const strip=p.locator('.matchres .ffl'),link=strip.locator('[data-way9=decide]');
  async function open(patch){
   await p.evaluate(patch=>{if(patch)receipt(patch);r9Result();},patch);
   await strip.waitFor();
  }
  async function close(){
   await p.locator('.matchres .cb-x').first().click();
   await p.locator('.matchres').waitFor({state:'detached'});
  }
  if(!before)for(const patch of [null,{opp:'다른 팀'},{run:'previous'},{home:false},{date:'2027-10-19'}]){
   await open(patch);assert.equal(await link.count(),0);
   assert.equal(await strip.locator('[data-way9=pick]').count(),1);
   await close();
  }
  if(!before){
   // A late receipt in the same session must not add a second result line.
   await open({});assert.equal(await link.count(),0);
   assert.equal(await strip.locator('[data-way9=pick]').count(),1);
   await close();
   // Replay this case independently with a receipt already present at FT.
   assert.deepEqual(await p.evaluate(()=>{
    const first=YG.loadJson('yagobi.way9',{});localStorage.removeItem('yagobi.way9');
    return [first.first,first.only];
   }),['pick','pick']);
  }
  await open({});
  await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(320);
  assert.equal(await strip.locator('img,canvas,svg,video').count(),0);
  assert.equal(await p.evaluate(()=>document.documentElement.dataset.theme||'dark'),theme);
  if(out)await strip.screenshot({path:path.join(out,theme+'-decision-'+(before?'before':'after')+'.png'),animations:'disabled'});
  if(before)assert.equal(await link.count(),0);
  else{
   await link.waitFor();assert.equal(await strip.locator('[data-way9]').count(),1);
   await link.click();
   await p.locator('#view-lab.on .dc-duo').waitFor();
   await p.waitForFunction(()=>!!YG.loadJson('yagobi.way9',{})?.decide);
   assert(await p.evaluate(id=>[...document.querySelectorAll('.dc [data-dc-id][aria-pressed=true]')].some(x=>x.dataset.dcId===id),id));
   await p.locator('.matchres').waitFor({state:'detached'});
   await open({});assert.equal(await link.count(),0);await close();
   const gate=await p.evaluate(()=>{
    const d=YG.data(),w=YG.way9;
    localStorage.removeItem('yagobi.way9');
    const a=[w('decide','only'),w('ask'),w('pick')];
    d.gameDate='2027-10-21';a.push(w('ask'),w('pick'));
    w('ask','visit');d.gameDate='2027-10-22';a.push(w('ask'));
    return a;
   });
   assert.deepEqual(gate,[true,false,false,true,true,false]);
  }
  assert.deepEqual(errors,[]);await ctx.close();console.log('PASS',theme,id);
 }
},{data:d,timeout:115000}).catch(e=>{console.error(e);process.exitCode=1;});
