'use strict';
// node r12_scout_switch.cjs <live> before|after. Only the loopback dummy poll.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs');
const cases=fs.existsSync(path.join(__dirname,'r2_mock.cjs'))?__dirname:path.resolve('dev/checks/cases');
const {withCase}=require(path.join(cases,'r2_mock.cjs')),{data,setup}=require(path.join(cases,'r5_fixture.cjs'));
const [live,stage='after']=process.argv.slice(2),d=data('mid'),map=new Map();
assert(['before','after'].includes(stage));
require(path.join(cases,'r6_lean.cjs'))(live,map);
const A='Summer|2027-07-01',alias='Summer (v02)|2027-07-01',own='Summer (v03)|2027-07-01',B='Winter|2026-08-03';
const labels={[A]:'청람',[own]:'단풍',[B]:'백설'},picks={[A]:'i61001',[own]:'i61002',[B]:'i61003'};
const make=slot=>Array.from({length:20},(_,i)=>({id:61001+i,name:labels[slot]+' '+(['가람','민솔','서하'][i]||'후보 '+i),
  club:d.table[1+i%6].team,clubId:71001+i%6,pos:['ST (C)','D (C)','M (C)'][i%3],age:21+i%5,
  apps:11,minutes:810,goals:3,rating:7,contract:'2029-06-30',wage:2000,attrs:{Finishing:12,Passing:13,Tackling:11}}));
withCase(live,async({context,ctl,url})=>{
 const ctx=await context({viewport:{width:1366,height:830},reducedMotion:'reduce'}),errors=[];
 try{
  await ctx.route(u=>u.origin===url&&map.has(u.pathname.slice(1)),r=>{
   const k=new URL(r.request().url()).pathname.slice(1);
   return r.fulfill({body:map.get(k),contentType:k.endsWith('.css')?'text/css':'text/javascript'});
  });
  const p=await ctx.newPage(),cdp=await ctx.newCDPSession(p);
  p.setDefaultTimeout(18000);p.on('pageerror',e=>errors.push(e.name));
  await setup(p,'claude-classic');
  await p.addInitScript(({picks,labels,date,men})=>{
   localStorage.setItem('yagobi.welcome','done');
   for(const k of ['whatsnew','program','bigmatch'])localStorage.setItem('yagobi.pop.'+k,'off');
   for(const [slot,player] of Object.entries(picks)){
    const first=men[slot];
    const note={st:'talk',own:1,name:first.name,memo:labels[slot]+' 확인',pr:2,t:date};
    localStorage.setItem('yagobi.scout.'+slot,JSON.stringify({board:{i61001:note},roles:{},snaps:{}}));
    localStorage.setItem('yagobi.cmp.'+slot,JSON.stringify([player]));
   }
  },{picks,labels,date:d.gameDate,men:Object.fromEntries(Object.keys(labels).map(k=>[k,make(k)[0]]))});
  let bump=0;
  const poll=async(raw,slot=raw)=>{
   const men=make(slot);
   ctl({mode:'idle',date:d.gameDate,career:raw,bump:bump+=3000,patch:{scouting:men.slice(0,3),scouted:men.slice(3),scoutSearch:[]}});
   if(!p.url()||p.url()==='about:blank')await p.goto(url+'/');
   await p.waitForFunction(([slot,raw])=>window.YG?.mods?.rooms?.ROOMS?.length&&YG.data()?.career===slot&&YG.data().careerRaw===raw,[slot,raw]);
  };
  const enter=async(slot,first=false)=>{
   await p.evaluate(first=>YG.navGo(first?'scout@board':'scout'),first);
   await p.waitForFunction(label=>{
    const v=document.querySelector('#view-scout.on');
    return v?.querySelector('.sm-file')&&v.querySelector('.scg-first,.scg-card')&&v.querySelector('[data-sm-find]')&&v.textContent.includes(label);
   },labels[slot]);
  };
  const inspect=async(slot,retain=false)=>{
   const got=await p.evaluate(label=>{
    const v=document.querySelector('#view-scout'),field=v.querySelector('[data-sm-find]'),S=YG.state;
    const old=field?.value;
    if(!field)return {missing:true};
    field.value=label+' 가람';field.dispatchEvent(new Event('input',{bubbles:true}));
    const file=v.querySelector('.sm-file');
    return {old,owner:S.scM?.d?.career,displayed:file?.textContent.includes(label+' 확인'),key:file?.dataset.smKey,
      memo:S.scS?.board?.i61001?.memo,compare:S.scCmp?.filter(k=>k&&k!=='-')||[]};
   },labels[slot]);
   assert.deepEqual(got,{old:retain?labels[slot]+' 가람':'',owner:slot,displayed:true,key:'i61001',memo:labels[slot]+' 확인',compare:[picks[slot]]});
  };
  const mark=async()=>p.evaluate(()=>{
   const S=YG.state,d=YG.data(),v=document.querySelector('#view-scout');
   YG.cmpModel(d);
   const M=S.scM;
   if(!M?.list?.length||S.scBestC?.M!==M||S.cmpM?.base!==M)throw Error('scout model not live');
   S.scDeep={owner:YG.careerKey(d,'rc'),date:d.gameDate,at:1,players:[{id:991001,name:'가상 시험'}]};
   S.capaW={61001:[122,148]};
   const refs={deep:S.scDeep,capacity:S.capaW,M,pool:M.pool,list:M.list,player:M.list[0],best:S.scBestC,cmp:S.cmpM,board:S.scS,dom:v.querySelector('.sm'),data:d};
   window.scoutWeak=Object.fromEntries(Object.entries(refs).map(([k,x])=>[k,new WeakRef(x)]));
   YG.navGo('now');
   if(S.view==='scout'||!v.querySelector('.sm'))throw Error('map did not stay hidden');
  });
  const sample=async()=>{
   const check=()=>p.evaluate(()=>{
    const S=YG.state,v=document.querySelector('#view-scout');
    if(YG.data().liveMatch?.match?.live)throw Error('requires idle');
    return {dirty:!!S.dirty?.scout,hidden:!v.classList.contains('on'),stale:!!v.querySelector('.sm'),
     weak:Object.fromEntries(Object.entries(scoutWeak).map(([k,w])=>[k,!!w.deref()]))};
   });
   const before=await check();
   await cdp.send('HeapProfiler.collectGarbage');
   return {before,after:await check()};
  };
  await poll(A);await enter(A,true);await inspect(A);await mark();
  // No separate scout data in this Save As. Preserve the old query and slot.
  await poll(alias,A);
  const same=await sample();console.log('SCOUT alias',JSON.stringify(same));
  assert(same.after.stale&&same.after.hidden&&same.after.dirty&&same.after.weak.M&&same.after.weak.deep&&same.after.weak.capacity);
  await enter(A);await inspect(A,true);
  for(const slot of [own,B]){
   await mark();await poll(slot);
   const row=await sample();
   console.log(slot===own?'SCOUT own':'SCOUT B',JSON.stringify(row));
   assert(row.after.hidden&&row.after.dirty);
   if(stage==='after'){
    assert(!row.before.stale,'stale hidden DOM');
    // The dataset can also be held by unrelated rooms. Judge scout-owned objects only.
    for(const k of ['M','pool','list','player','best','cmp','board','capacity','deep'])assert.equal(row.after.weak[k],false,'retained '+k);
   }
   await enter(slot);await inspect(slot);
  }
  if(stage==='after'){
   // A nonempty field normally prevents redraws. It must not keep B open in A.
   await p.evaluate(()=>document.querySelector('#view-scout [data-sm-find]').focus());
   await poll(A);await inspect(A);
  }
  const intact=await p.evaluate(({picks,labels})=>Object.keys(picks).every(career=>{
   const d={career};
   return YG.scStore(d).board.i61001.memo===labels[career]+' 확인'&&YG.loadJson(YG.careerKey(d,'cmp'),[])[0]===picks[career];
  }),{picks,labels});
  assert(intact);assert.deepEqual(errors,[]);console.log('SCOUT saved picks and memos intact',stage);
 }finally{await ctx.close();}
},{data:d,timeout:120000}).catch(e=>{console.error(e);process.exitCode=1;});
