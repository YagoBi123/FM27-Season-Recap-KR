'use strict';
// node dev/checks/cases/find12.cjs <live>   (YG_RUN=<folder> also writes pictures)
// What the PC check of 01-02 found: sales Yagobi did not watch, the shape of today, countries half done, equal ratings, short boxes. Made-up names only.
const path=require('node:path'),assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs'),{data,ready,setup}=require('./r5_fixture.cjs');
const live=process.argv[2],out=process.env.YG_RUN;
const d=data('mid');d.injuries=[];d.issues=[];
const s=d.squad,clubs=d.table.slice(1).map(t=>t.team);
s.forEach((p,i)=>{p.injured=false;p.apps=14;p.rating=6.8;p.goals=0;p.assists=0;p.valueMin='£2M';p.valueMax='£3M';});
Object.assign(s[3],{rating:7.29,goals:1,assists:0});Object.assign(s[6],{rating:7.29,goals:5,assists:3});
d.market.arrivals=s.slice(0,11).map((p,i)=>({name:p.name,player:p.name,id:p.id,club:clubs[0],fee:'£2M',amount:2e6,date:'2027-07-1'+i%9}));
d.market.departures=['박 문지','이 센터','임 공격'].map((n,i)=>({player:n,id:900+i,club:clubs[i],fee:i===2?null:'£9M',amount:i===2?0:9e6,free:i===2,loan:false,date:'2027-07-0'+(2+i),apps:12,rating:7.1,vmin:'£3M',vmax:'£4M'}))
 .concat([{player:'빌 려간',id:950,club:clubs[4],fee:null,amount:0,loan:true,date:'2027-07-05'}]);
d.market.netRaw=4.4e6;d.gone=[];
withCase(live,async env=>{
 const ctx=await env.context({viewport:{width:1600,height:900},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
 env.ctl({mode:'idle',date:d.gameDate,patch:d,bump:1});
 await setup(p,'claude-classic');
 await p.addInitScript(()=>{localStorage.setItem('yagobi.welcome','done');for(const k of ['whatsnew','program','bigmatch'])localStorage.setItem('yagobi.pop.'+k,'off');});
 await p.goto(env.url);await ready(p,'claude-classic');await p.addStyleTag({content:'#toasts,.co-toast{display:none!important}'});
 // a saved position from our own record: the man was ours before he left
 await p.evaluate(()=>{const Y=YG,d=Y.data();YG.navGo('desk@ledger');});await p.locator('.lgx-page').waitFor();
 const rows=await p.evaluate(()=>YG.mods.ledger.rows(YG.data()).filter(r=>r.t==='out').map(r=>[r.n,r.amt,r.fee]));
 assert.deepEqual(rows.map(r=>r.slice(0,2)).sort(),[['박 문지',9e6],['이 센터',9e6],['임 공격',0]].sort());
 const kpi=await p.locator('.lgx-kpi').first().innerText();console.log(kpi.replace(/\n/g,' / '));
 const n=kpi.match(/[+−][^\s]*\d[\d.,]*[^\s]*/g);assert(n.length>=2&&n[0]===n[1],'season and career agree in a first season: '+kpi);
 if(out)await p.screenshot({path:path.join(out,'ledger.png')});
 await p.locator('[data-lgxv=money]').click();await p.locator('#f4-money .f4-nd').first().waitFor();
 // equal ratings
 const tie=await p.evaluate(()=>YG.seasonMvpOf(YG.data(),null));assert.equal(tie,null);
 await p.evaluate(()=>YG.navGo('squad'));await p.waitForTimeout(500);
 // today's shape from FM's tactics screen, countries, short boxes
 const r=await p.evaluate(async()=>{
  const load=k=>new Promise((ok,no)=>YG.mods[k]?ok():YG.loadMod(k,ok,no)),d=YG.data();await load('worldmap');await load('clubgoal');await load('receipt');
  YG.scWorldRows=()=>[];YG.scWorldMeta=()=>null;const M=YG.mods.worldmap,z=j=>M.collect(d,{state:'scan',started:1,seen:1,kept:0,list:j},'cont').lit.has(M.idOf('France'));
  return {half:z([['가','France',1,1,1,1,1],['나','France',1,1,1,1,0]]),all:z([['가','France',1,1,1,1,1],['나','France',1,1,1,1,1]])};});
 assert.deepEqual(r,{half:false,all:true});
 // build 8 on the PC: our own man's value, no standing still during a walk, rows of the settings with words, equal ratings in the recap
 const r8=await p.evaluate(async()=>{const Y=YG,d=Y.data(),load=k=>new Promise((ok,no)=>Y.mods[k]?ok():Y.loadMod(k,ok,no));await load('world');
  const W=Y.mods.world,was=W._t.W.j,idle=W.busy();W._t.W.j={state:'scan'};const walking=W.busy();W._t.W.j=was;
  const two=(d.squad||[]).filter(x=>x.rating===7.29).map(x=>({...x}));return {idle,walking,first:two.slice().sort(Y.byRate)[0].goals,back:two.slice().reverse().sort(Y.byRate)[0].goals};});
 assert.deepEqual(r8,{idle:false,walking:true,first:5,back:5});
 await p.evaluate(()=>{YG.data().market.arrivals.forEach(a=>{delete a.nowVmin;delete a.nowVmax;});YG.navGo('desk@ledger');});await p.locator('.lgx-page').waitFor();
 await p.evaluate(()=>{const r=YG.mods.ledger.rows(YG.data()).find(r=>r.t==='in');r&&document.querySelector('[data-lgxv=book]')?.click();});await p.waitForTimeout(200);
 assert.ok(!/가치 정보 없음/.test(await p.locator('.lgx-page').innerText()),'the value of a man of ours is known');
 // the pictures of the moments that are not worn
 await p.evaluate(()=>localStorage.setItem('yagobi.moments','win-scarf'));
 assert.deepEqual(errors,[]);await ctx.close();console.log('find12 pass');
}).catch(e=>{console.error(e);process.exitCode=1;});
