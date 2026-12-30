'use strict';
// One new installation, the offered quick preset, an ordinary league game.
// Query switches keep the app's patch-note and big-match checks active in Chromium.
const path=require('node:path'), assert=require('node:assert/strict');
const {withCase,fixture,club}=require('./r2_mock.cjs');
const live=path.resolve(process.argv[2]),d=fixture();
const opp=d.table[5].team, date=d.gameDate;
d.next[0].opp=opp;
const pairs=[[0,5,2,1],[1,4,1,1],[2,7,0,0],[3,6,0,1]];
const roundFx=pairs.map(([h,a,hs,as])=>({d:date,h:d.table[h].team,a:d.table[a].team,r:true,hs,as}));
withCase(live,async({context,ctl,url})=>{
 const ctx=await context({viewport:{width:1480,height:970}}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
   window.events7=[];window.host7=[];
   if(!window.chrome)window.chrome={};
   window.chrome.webview={postMessage(m){if(typeof m==='string')host7.push(m.split(':').slice(0,2).join(':'));},addEventListener(){}};
   const seen=new WeakSet();
   new MutationObserver(changes=>{
     for(const mut of changes)for(const el of mut.addedNodes){
       if(el.nodeType!==1||seen.has(el))continue;
       if(el.parentNode===document.body&&el.tagName==='DIV'||el.matches('.toast,[role=dialog],.ht-pop,.celebrate,.yd-a.first')){
         seen.add(el);
         events7.push([el.id,el.className,(el.innerText||'').trim().slice(0,26).replace(/\n/g,' ')]);
       }
     }
   }).observe(document,{subtree:true,childList:true});
 });
 const report=async tag=>{
   await p.waitForTimeout(900);
   console.log(tag,await p.evaluate(()=>({view:YG.state.view,events:events7.splice(0).filter(e=>e[2]).slice(-20),host:[...new Set(host7.splice(0))].filter(k=>/on|show/.test(k)),shown:[...document.querySelectorAll('body>div')].filter(x=>x.offsetWidth&&getComputedStyle(x).position==='fixed').map(x=>x.className)})));
 };
 const step=async(start,period,extra={})=>{
   ctl({mode:'live',t0:Date.now()/1000,speed:1e9,start,period,opp,bump:start,more:true,...extra});
   await p.waitForFunction(per=>YG.data().liveMatch.match.period===per,period,{timeout:20000});
   await report(period);
 };
 ctl({mode:'idle',opp});
 await p.goto(url+'/?wn=1&bm=1');
 await p.waitForFunction(()=>window.YG?.brief&&document.querySelector('#yg-day [data-yd="go"]'));
 assert(await p.evaluate(()=>YG.fresh7()));
 // Reading the new-user sheet past 1.5 s suppresses the older room tour.
 if(process.argv[3]==='read')await p.waitForFunction(()=>localStorage.getItem('yagobi.v6.tour'),null,{timeout:7000});
 await report('first');
 assert.equal(await p.locator('#yg-day .yd-a.first').count(),1);
 await p.locator('[data-yd="go"]').click({timeout:4500});
 await report('accepted');
 if(process.argv[3]==='read')assert.equal(await p.locator('#v6tour').count(),0);
 assert.deepEqual(await p.evaluate(()=>[localStorage.getItem('yagobi.tempo'),YG.popOn('paper'),YG.popOn('match'),YG.popOn('round')]),['fast',false,false,false]);
 await step(6,'FirstHalf');
 assert.equal(await p.locator('.np-toast').count(),0);
 await step(45,'HalfTime');
 await p.waitForSelector('#htOv .ht-pop',{timeout:9000});await report('break');
 await step(82,'SecondHalf');
 await step(105,'FullTime',{whistle:true,patch:{roundFx,formAllComps:true},res:[2,1]});
 await p.waitForSelector('#htOv [data-round7]',{timeout:10000});
 const text=await p.locator('#htOv [data-round7]').innerText();
 console.log('FT',text);
 assert.match(text,/4경기 · 6골/);
 ctl({mode:'idle',opp,bump:122,res:[2,1],patch:{roundFx,formAllComps:true,next:d.next.slice(1)}});
 await p.waitForFunction(()=>!YG.data().liveMatch.match.live);
 await p.waitForTimeout(5900);await report('home');
 assert.equal(await p.locator('.rr-ov, #view-now .rr-bar').count(),0);
 await p.waitForFunction(()=>YG.mods.roundrev?.rounds(YG.data()).some(r=>r.date===YG.data().gameDate));
 assert.deepEqual(errors,[]);
 await ctx.close();
 console.log('PASS day');
},{data:d,timeout:107000}).catch(e=>{console.error(e);process.exitCode=1;});
