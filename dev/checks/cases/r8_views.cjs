'use strict';
// Standard user navigation. Inspect both the records lobby and its detailed room.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {withCase,comp}=require('./r2_mock.cjs');
const {data,setup,ready}=require('./r5_fixture.cjs'),{scan}=require('./r5_audit.cjs');
const live=path.resolve(process.argv[2]),dir=process.env.YG_RUN;
const d=data(),date=d.next[0].date,opp=d.next[0].opp;
d.injuries=[];d.squad.forEach(p=>p.injured=false);
d.records={longestWin:3,longestUnbeaten:5,cleanSheets:4,failedToScore:2};
if(live.includes('SeasonRecapAI'))d.ai={edition:true};
withCase(live,async({context,ctl,url})=>{
 const matrix=[],errors=[];
 for(const skin of ['claude-classic','claude-white']){
  const theme=skin==='claude-white'?'light':'dark';
  const ctx=await context({viewport:{width:1600,height:960}}),p=await ctx.newPage();
  p.setDefaultTimeout(12500);p.on('pageerror',e=>errors.push(e.message));
  await setup(p,skin);
  await p.addInitScript(()=>{
   for(const k of ['paper','whatsnew','bigmatch','opening','program'])localStorage.setItem('yagobi.pop.'+k,'off');
  });
  ctl({mode:'idle',date});await p.goto(url+'/');await ready(p,skin);
  const active=await p.evaluate(()=>document.documentElement.dataset.theme||'dark');
  assert.equal(active,theme);
  async function inspect(view,label=view){
   const selector='#view-'+view;
   await p.evaluate(v=>YG.navGo(v),view);
   await p.waitForFunction(v=>YG.state.view===v&&document.getElementById('view-'+v)?.offsetWidth,view);
   if(view==='story')await p.waitForSelector('.ol-dates');
   await p.waitForTimeout(500);
   for(const [width,height] of [[1280,800],[1600,960],[2200,1238]]){
    const id=[label,theme,width].join('-');
    await p.setViewportSize({width,height});await p.waitForTimeout(495);
    await p.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0);});
    const page=await p.evaluate(s=>{
     const v=document.querySelector(s),q=e=>Math.round(e.getBoundingClientRect().width);
     const box=e=>[e.className,q(e),e.offsetHeight,Math.round(e.getBoundingClientRect().top)];
     const title=[...v.querySelectorAll('h1,h2,h3,h4,summary')].filter(x=>x.offsetWidth).slice(0,8).map(e=>[e.innerText.slice(0,24),Math.round(e.getBoundingClientRect().top)]);
     const bounds=s=>{const el=document.querySelector(s);if(!el||!el.offsetWidth)return null;
       const {x,y,right,bottom}=el.getBoundingClientRect();return [x,y,right,bottom].map(Math.round);};
     const main=bounds(s),phone=bounds('#ofPhone.dock'),edge=bounds('#main'),side=bounds('#ysd');
     const collision=phone&&phone[0]<main[2]&&phone[2]>main[0]&&phone[3]>main[1]&&phone[1]<main[3];
     const inspect=['.wh .r1','.wh .r2','.wh-bt','.wh-rg','#yk-exp .p','.wh-top .wh-s i','.rr-r b','.ol-dates .rW','.obj-ok','.cst-rt.hi','.d8p-st.win.none','#v6how','#view-game .yic-goal'];
     const palette=inspect.map(str=>{const el=v.querySelector(str)||document.querySelector(str);if(!el||!el.offsetWidth)return null;
       const c=getComputedStyle(el);return [str,bounds(str),el.tagName,el.className,c.color,c.backgroundColor,c.opacity,el.disabled,el.parentNode.className,el.innerText?.slice(0,9)];}).filter(Boolean);
     const noSplit=!!v.querySelector('h3')&&[...v.querySelectorAll('h3')].some(h=>h.innerText.includes('대회별 팀 기록')&&!h.closest('.card')?.querySelector('tbody tr'));
     const collapsed=v.querySelector('.wh-l:not(:has(.wh-ch)) .r1:has(>.pt) .wh-rg');
     return {noSplit,ring:collapsed?.getBoundingClientRect().height,geometry:{main,phone,edge,side,collision,palette},main:box(v),children:[...v.children].filter(x=>x.offsetWidth&&x.offsetHeight).slice(0,9).map(box),title,
      over:document.documentElement.scrollWidth-innerWidth,top:v.innerText.slice(0,145),len:v.innerText.trim().length,
      covered:[...document.querySelectorAll('.tw-ov,.sty-ov,.wn-ov,.pp-ov,.celebrate,.pm-dialog[open]')].filter(e=>e.offsetWidth).map(e=>e.className)};
    },selector);
    const audit=await p.evaluate(scan,{selector,limit:12});
    console.log(id,page.over,page.len,JSON.stringify(audit.issues),page.covered);
    matrix.push({id,page,audit});
    if(dir)fs.writeFileSync(path.join(dir,'views.json'),JSON.stringify(matrix));
    if(dir&&process.argv[3]==='shots'&&width===1600){
     const extra={records:'#yk-exp',now:theme==='light'?'.obj-ok':'.nx-note',story:'.ol-dates'};
     const target=extra[view]&&p.locator(selector+' '+extra[view]).first();
     if(target&&await target.isVisible()){
      await target.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await p.screenshot({path:path.join(dir,id+'-more.png'),animations:'disabled'});
      await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
     }
    }
    if(dir&&process.argv[3]==='shots')await p.screenshot({path:path.join(dir,id+'.png'),animations:'disabled'});
   }
  }
  for(const v of ['now','story','lobby','records','matches'])await inspect(v);
  ctl({mode:'live',date,opp,comp,start:31,t0:Date.now()/1000,speed:1e9,bump:6,more:true,period:'FirstHalf'});
  await p.waitForFunction(()=>YG.data().liveMatch.match.live);
  await inspect('game');
  await ctx.close();
 }
 assert.equal(matrix.length,36);
 for(const m of matrix){
  assert(m.page.len>40,m.id);assert(m.page.over<=1,m.id);
  assert.deepEqual(m.page.covered,[],m.id);
  assert(!m.page.noSplit,m.id+' empty competition header');
  if(m.id.startsWith('now-light-')){
    assert(m.page.ring>0&&m.page.ring<=215,m.id+' missing or oversized ring');
    const row=m.page.geometry.palette.find(a=>a[0]==='.wh .r1')?.[1];
    assert(row&&row[3]-row[1]<375,m.id+' empty chart still stretches row');
  }
  assert(!m.page.geometry.collision,m.id+' phone covers room');
  for(const [selector,[x,,right]] of m.page.geometry.palette)if(selector==='.rr-r b')assert(right-x>14,m.id+' opponent hidden');
 }
 assert.deepEqual(errors,[]);console.log('PASS screens',matrix.length);
},{data:d,timeout:175000}).catch(e=>{console.error(e);process.exitCode=1;});
