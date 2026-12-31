'use strict';
// node r11_lifetime.cjs <edition/live> [before]
// Offline synthetic frame data only. The actual scene selector and clip
// renderer run unchanged. No active game while checking detached objects.
const {withCase,fixture,club,opp,comp}=require('./r2_mock.cjs'),path=require('node:path'),assert=require('node:assert/strict');
const live=path.resolve(process.argv[2]),before=process.argv[3]==='before';
withCase(live,async({context,ctl,url})=>{
 ctl({mode:'idle',date:'2027-10-20',opp,comp});
 const ctx=await context(),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 try{
  if(process.env.YG_BASE11)for(const [n,f] of Object.entries(JSON.parse(process.env.YG_BASE11)))
   await ctx.route(url+'/'+n+'*',r=>r.fulfill({path:f,contentType:'text/javascript'}));
  const c=await ctx.newCDPSession(p);
  await p.goto(url+'/');await p.waitForFunction(()=>window.YG?.data?.()?.club);
  for(const n of ['goalclip','spacemap'])await p.evaluate(n=>new Promise((ok,no)=>YG.loadMod(n,ok,no)),n);
  const result=await p.evaluate(({club,opp})=>{
   const enc=n=>n.toString(36).padStart(2,'0'),xy=(x,y)=>enc(100+x)+enc(100+y);
   const row=n=>{
    let f=xy(650,500);
    for(let k=0;k<2;k++)for(let j=1;j<=11;j++){
     const x=j===1?k?961:34:k?800+n:560+7*j;
     f+=(j===1?k+2:k)+enc(j)+xy(x,70+j*72);
    }
    return {f,min:n+1,no:10,side:'h',right:true,kit:0,def:1,gk:2,dg:3,lanes:[1,2,3,4,5],name:'가람'};
   };
   const rows=Array.from({length:26},(_,i)=>row(i)),M=YG.mods.spacemap;
   const target=document.createElement('section');target.id='lab11';document.body.appendChild(target);
   const scenes=rows.map(s=>M._.scene(s));
   const chosen=scenes.map((_,i)=>i).sort((a,b)=>scenes[b].free.m-scenes[a].free.m).slice(0,20);
   window.refs11=scenes.map(x=>new WeakRef(x));M.match(rows,target);
   const buttons=[...target.querySelectorAll('[data-sp-scene]')];
   const first=buttons.find(b=>b.getAttribute('aria-pressed')==='true');
   const all=buttons.map(b=>+b.dataset.spScene);
   buttons.forEach(b=>b.click());
   const clip={home:club,away:opp,mine:true,date:'2027-10-20',mk:'2027-10-20|'+club+'|'+opp,
    min:31,hs:1,as:0,side:'h',clip:{f:rows.map((v,i)=>[i*250,v.f]),pal:['245577ffffff','cc4466ffffff','238777ffffff','d76521ffffff']}};
   window.clip11=new WeakRef(clip);
   YG.mods.goalclip.fromReport(clip,null,null);
   return {n:M.summary(rows).n,all,chosen,first:+first.dataset.spScene,
    last:buttons.at(-1).getAttribute('aria-pressed'),canvas:document.querySelector('.gc-cv')?.width};
  },{club,opp});
  assert.equal(result.n,26);assert.equal(result.first,result.chosen[0]);assert.deepEqual(result.all,result.chosen.sort((a,b)=>a-b));
  assert.equal(result.last,'true');assert.equal(result.canvas,1050);
  await p.waitForTimeout(350);
  await p.evaluate(()=>document.querySelector('[data-gcclose]').click());
  assert.equal(await p.locator('.gc-ov').count(),0);
  const check=async()=>{
   await p.waitForTimeout(1150);
   await c.send('HeapProfiler.collectGarbage');await c.send('HeapProfiler.collectGarbage');
   return p.evaluate(()=>[!!clip11.deref(),refs11.filter(r=>r.deref()).length]);
  };
  const open=await check();await p.evaluate(()=>document.querySelector('#lab11').remove());const closed=await check();
  console.log('LIFETIME',JSON.stringify({open,closed,positions:result.n,buttons:result.all.length}));
  if(!before){assert.deepEqual(open,[false,20]);assert.deepEqual(closed,[false,0]);}
  assert.deepEqual(errors,[]);
 }finally{await ctx.close();}
},{data:fixture(),timeout:80000}).catch(e=>{console.error(e);process.exitCode=1;});
