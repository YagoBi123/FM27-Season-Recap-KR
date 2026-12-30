'use strict';
// Enter the real result card in the test response only. Reopen via the season outlook.
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {withCase,fixture}=require('./r2_mock.cjs'),{setup,ready}=require('./r5_fixture.cjs'),{white}=require('./r5_assets.cjs');
const live=path.resolve(process.argv[2]),d=fixture(),out=process.env.YG_RUN;
d.recent.unshift({...d.next.shift(),gf:2,ga:1,res:'W'});
d.formAllComps=true;
d.roundFx=[[2,1],[1,1],[0,0],[0,1]].map(([hs,as],i)=>({h:d.table[i*2].team,a:d.table[i*2+1].team,d:d.gameDate,hs,as,r:true}));
const src=fs.readFileSync(path.join(live,'app.js'),'utf8'),hook='window.YG.ftLook = feLook;';
assert.equal(src.split(hook).length,2);
function openResult(){
  const d=state.data,g=d.recent[0],box=matchCard(d,d,g);
  const i=celebrateQueue.findIndex(x=>x.custom===box);
  if(i>=0)celebrateQueue.splice(i,1);
  if(box&&!box.isConnected)showCelebration({custom:box});
}
withCase(live,async({context,url})=>{
 for(const skin of ['claude-white','claude-classic'])for(const fresh of [true,false]){
   const tag=skin+'-'+(fresh?'new':'old'),ctx=await context({viewport:{width:1512,height:1010}});
   const p=await ctx.newPage(),errors=[];p.setDefaultTimeout(10500);p.on('pageerror',e=>errors.push(e.message));
   await white(p,url,live,skin);
   await p.route(u=>u.origin===url&&u.pathname==='/app.js',r=>r.fulfill({contentType:'application/javascript',body:src.replace(hook,()=>hook+'window.r7={openResult:'+openResult+',showView,renderNow,rrBar};')}));
   if(fresh){
     await p.goto(url+'/');await p.waitForFunction(()=>window.YG?.state?.data?.club);
     assert.equal(await p.evaluate(()=>YG.fresh7()),true);
   }
   await setup(p,skin);await p.addInitScript(()=>localStorage.setItem('yagobi.welcome','done'));
   await p.goto(url+'/');await ready(p,skin);
   await p.waitForFunction(()=>YG.mods.roundrev?.rounds(YG.data()).length);
   const before=await p.evaluate(async()=>{
     for(const n of ['ftcard','ftflow'])if(!YG.mods[n])await new Promise((ok,no)=>YG.loadMod(n,ok,no));
     const d=YG.data(),rr=YG.mods.roundrev,copy=structuredClone(d);
     copy.roundFx[1].lv=true;
     return [YG.fresh7(),!!r7.rrBar(d),rr.rounds(d)[0].date,!!YG.mods.ftflow._.round(copy,copy.recent[0])];
   });
   assert.deepEqual(before,[fresh,!fresh,d.gameDate,false]);
   console.log(tag,'home, date, unfinished',before);
   await p.evaluate(()=>r7.openResult());
   const tab=p.locator('.matchres .ffl nav [data-ffl="round"]');
   await tab.waitFor();
   assert.equal(await tab.innerText(),fresh?'라운드 요약':'라운드');
   const shot=async(k,el)=>{if(out)await el.screenshot({path:path.join(out,k+'-'+tag+'.png'),animations:'disabled'});};
   await p.waitForTimeout(1200); // the scoreboard counts up on its own
   await shot('result',p.locator('.matchres .fe'));
   await tab.click();
   await p.waitForSelector('.matchres .is-round .rr-fl');
   const seen=await p.evaluate(()=>document.querySelector('.is-round .rr-fl')._rr.R.id);
   assert.equal(await p.locator('.rr-ov').count(),0);
   await p.locator('.matchres .cb-x').first().click();
   await p.locator('.matchres').first().waitFor({state:'detached'});
   await p.evaluate(()=>r7.showView('predict'));
   const entry=p.locator('#view-predict [data-rropen=text]');
   if(fresh||await entry.count()){
     await entry.click();await p.waitForSelector('.rr-ov .rr-in');
     assert.equal(await p.evaluate(()=>document.querySelector('.rr-ov .rr-in')._rr.R.id),seen);
     await p.locator('.rr-ov [data-rrx]').click();
     console.log(tag,'reopened',seen);
   }
   if(fresh){
     const partial=await p.evaluate(()=>{
       const x=structuredClone(YG.data()),g=x.roundFx[0];
       x.roundFx[1].lv=true;
       x.roundFx.push(g,{...g,h:'<img>',hs:'4'},{...g,h:'내일',d:'2027-10-21'},{...g,h:'빈 곳',hs:null});
       const piece=YG.roundDay7(x,x.gameDate,true);
       const holder=document.createElement('section');holder.innerHTML=piece;
       return [YG.roundDay7(x,x.gameDate),holder.querySelectorAll('p').length,!!holder.querySelector('img'),YG.roundDay7(x,'2027-10-19')];
     });
     assert.deepEqual(partial,['4경기 · 9골',4,false,'']);
   }
   await p.evaluate(()=>{r7.showView('now');document.getElementById('notiBtn').click();});
   const sw=p.locator('[data-nskey=round]');
   await p.waitForSelector('[data-nskey=paper]',{state:'attached'});
   assert.equal(await sw.count(),Number(fresh));
   await p.locator('[data-sv-go=noti]').first().click();
   if(fresh){
     assert.equal(await sw.getAttribute('aria-label'),'라운드 요약 따로 보기');
     assert.equal(await sw.isChecked(),false);
     assert.equal(await sw.evaluate(el=>el.closest('[data-sv-owner]').dataset.svOwner),'noti');
     for(const key of [true,false]){
       await sw.evaluate(el=>el.click());
       assert.deepEqual(await p.evaluate(()=>[YG.popOn('round'),!!r7.rrBar(YG.data())]),[key,key]);
       await p.locator('.st-ov .tw-x').first().click();
       await p.waitForFunction(want=>!!document.querySelector('#view-now .rr-bar')===want,key);
       if(key){
         await p.evaluate(()=>document.getElementById('notiBtn').click());
         await sw.waitFor({state:'attached'});
       }
     }
   }
   assert.deepEqual(errors,[],tag);
   await ctx.close();
 }
 console.log('PASS round');
},{data:d,timeout:155000}).catch(e=>{console.error(e);process.exitCode=1;});
