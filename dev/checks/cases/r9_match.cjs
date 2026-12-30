'use strict';
// One live fixture, one leader, each minute individually acknowledged.
// Date.now advances in the renderer only. Polls, storage and pump are real.
const assert=require('node:assert/strict'),path=require('node:path');
const {withCase,fixture,comp,opp}=require('./r2_mock.cjs');
const live=path.resolve(process.argv[2]),d=fixture(),date=d.gameDate;
d.squad[9].goals=15;
withCase(live,async({context,ctl,url})=>{
 const ctx=await context(),p=await ctx.newPage(),errors=[],seen=[],asks=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{
  const now=Date.now;window.shift9=0;Date.now=()=>now()+shift9;
  let seed=521;Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
  window.chrome=window.chrome||{};chrome.webview={postMessage(){},addEventListener(){}};
  localStorage.setItem('yagobi.pop.whatsnew','off');
  localStorage.setItem('yagobi.overlay',JSON.stringify({on:true,chat:true}));
  localStorage.setItem('yagobi.fanchat',JSON.stringify({on:true,ov:true,play:true,don:true,mission:true,live:true,cast:true}));
 });
 await p.goto(url);
 await p.waitForFunction(()=>window.YG?.state?.data);
 let last=0,quiz=0,high=0;
 for(let n=0;n<=93;n++){
  const goal=n===12||n===71;
  ctl({mode:'live',date,comp,opp,speed:1e8,start:n+(n>45?12:0),t0:Date.now()/1000,bump:n,whistle:n===93,
    period:n===93?'FullTime':n===45?'HalfTime':n<45?'FirstHalf':'SecondHalf'});
  await p.waitForFunction(n=>YG.ybx_?.C()?.snap?.min===n+1,n,{timeout:16000});
  if(n===0)await p.waitForFunction(()=>YG.fcJoin&&YG.fcLive&&YG.ybx_.lead()&&!YG.ybx_.C().syncAt&&YG.ybx_.C().prev.missions?.length);
  if(goal)await p.waitForFunction(()=>YG.fcJoin._day(YG.ybx_.C()).cur?.m==='mash',null,{timeout:12000});
  // Give the actual break its own time. The quiz may wait behind a big scene.
  for(let i=0;i<(goal?11:n===45?9:1);i++){
   await p.evaluate(ms=>{shift9+=ms;},goal?550:7300);
   await p.waitForTimeout(goal?490:360);
   const r=await p.evaluate(()=>{
    const f=YG.mods.fanchat,C=f._debug(),J=YG.fcJoin,D=J._day(C),c=D.cur;
    const votes=C.msgs.filter(x=>x.px?.c==='poll'&&x.px.open).length;
    const active=votes+Number(['q','quiz'].includes(c?.m));
    const v={m:c?.m,n:C.prev.askN||0,active,rows:C.msgs.slice(-2).map(x=>x.sys||x.sit||'fan')};
    if(c?.m==='mash'&&!c.d.n){
     v.row=!!C.prev.fanGoals['us'+c.g].row;
     const cmd='j:mash:'+(c.g*7)+':'+c.until;
     f._play(cmd);f._play(cmd);v.hit=c.g;
    }
    if(c?.m==='quiz'){
     f._play('j:seen:0:'+c.d.key);
     const a=c.v.indexOf(Math.max(...c.v))===c.right?(c.right+1)%3:c.right;
     f._play('j:z:'+a+':'+c.d.key);f._play('j:z:'+a+':'+c.d.key);v.quiz=true;
    }
    if(c?.m==='q')f._play('j:a:0');
    return v;
   });
   assert(r.active<=1&&r.n<=4&&r.n>=last,JSON.stringify(r));
   if(r.n!==last){last=r.n;asks.push([n,last,r.m||'vote']);}
   if(r.hit){assert(r.row);seen.push(r.hit);}
   if(r.quiz)quiz++;
   high=Math.max(high,r.active);
   if(goal||n%10===0||n===45)console.log(n,i,JSON.stringify(r));
  }
 }
 const result=await p.evaluate(async()=>{
  await YG.records.flush();
  const c=YG.ybx_.C(),f=YG.fcJoin._store(c);
  return {best:f.best,sc:[c.snap.us,c.snap.ts],wins:f.qw+f.ql,missions:c.prev.missions?.length,over:!!c.over};
 });
 console.log({result,seen,quiz,asks,high,errors});
 assert.equal(result.best,14);assert.equal(result.wins,1);assert.equal(quiz,1);assert.equal(result.over,true);
 assert.deepEqual(result.sc,[2,1]);assert.deepEqual(seen,[1,2]);assert(high&&last>=2&&last<=4);
 assert.deepEqual(errors,[]);await ctx.close();
},{data:d,timeout:340000}).catch(e=>{console.error(e);process.exitCode=1;});
