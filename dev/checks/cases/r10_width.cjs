'use strict';
// Run with 'before' on the incoming source, 'after' on the patch.
// Real renderers at the usable width of a full window or a side pane.
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {withCase}=require('./r2_mock.cjs'),{data,setup,ready}=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]),mode=process.argv[3]||'after',out=process.env.YG_RUN;
const d=data('mid'),club='별바다푸른언덕과너울마을축구단 유나이티드 애슬레틱',opp='해오름자작나무숲고등학교축구동문회 시티 로버스';
const long='한 아르망드라크루아드몽테크리스토바르톨로메우';
d.club=d.table[0].team=club;d.squad[6].name=long;
for(const a of [d.matches,d.recent,d.next,d.fixtures])for(const p of a)if(p.opp===d.table[2].team)p.opp=opp;
d.table[2].team=opp;
const g=d.matches[8],last=d.matches[1],game=d.recent[0];game.gf=3;game.ga=0;game.res='W';game.opp=opp;game.home=true;d.gameDate=game.date;
const tuple=x=>[+x.date.replaceAll('-',''),+x.home,x.gf,x.ga,0];
const answer={kind:'first',date:g.date,club,season:d.season,opp,comp:g.comp,home:g.home,was:1,n:1,st:'loss',
 ev:[tuple(last)],teams:[opp],today:tuple(g),change:0};
const saved={v:2,gd:d.gameDate,log:[answer]};
const src=fs.readFileSync(path.join(live,'app.js'),'utf8'),hook='window.YG.ftLook = feLook;';
function result(){
 const d=state.data,g=d.recent[0],box=matchCard(d,d,g),i=celebrateQueue.findIndex(x=>x.custom===box);
 if(i>=0)celebrateQueue.splice(i,1);if(box&&!box.isConnected)showCelebration({custom:box});
}
function audit(root){
 const r=root.getBoundingClientRect(),flags=[];
 const hint=e=>(e.className||e.tagName).toString().slice(0,20)+':'+(e.innerText||'').slice(0,12);
 for(const el of [root,...root.querySelectorAll('*')]){
  if(el.placeholder&&el.clientWidth){
   const s=getComputedStyle(el),c=document.createElement('canvas').getContext('2d');
   c.font=s.font;
   if(c.measureText(el.placeholder).width>el.clientWidth-parseFloat(s.paddingLeft)-parseFloat(s.paddingRight))flags.push('placeholder '+el.placeholder);
  }
  if(!el.offsetWidth||el.closest('svg,option,select')||el.tagName==='INPUT')continue;
  const b=el.getBoundingClientRect(),s=getComputedStyle(el);
  if(el.clientWidth&&el.scrollWidth>el.clientWidth+3&&s.overflowX!=='auto')flags.push('clip '+hint(el)+' '+el.scrollWidth+'/'+el.clientWidth);
  if(el.matches('.dc-results span')&&b.width<parseFloat(s.fontSize)*3&&el.innerText.length>=8)flags.push('narrow '+hint(el));
  if(el.matches('[data-way9]')&&el.offsetHeight>parseFloat(s.fontSize)*2.6)flags.push('link '+hint(el));
  if(el.children.length||!el.innerText)continue;
  const txt=el.innerText.replace(/\s/g,''),ch=parseFloat(s.fontSize);
  if(txt.length>=4&&b.height>=ch*3.8&&b.width<ch*2.25)flags.push('stack '+hint(el));
  if(b.x<r.x-4||b.right>r.right+4)flags.push('outside '+hint(el));
 }
 const pins=Array.from(root.querySelectorAll('.dc-pin'),el=>el.getBoundingClientRect());
 for(const [i,a] of pins.entries())for(const b of pins.slice(i+1))
  if(a.left<b.right&&a.right>b.left&&a.top<b.bottom&&a.bottom>b.top)flags.push('pins intersect');
 return [Math.round(r.left),Math.round(r.width),Math.round(r.height),flags.slice(0,12)];
}
withCase(live,async({context,url,ctl})=>{
 const issues=[];
 for(const theme of ['light','dark']){
  const skin=theme==='light'?'claude-white':'claude-classic';
  const ctx=await context({viewport:{width:1512,height:1100},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
  const idle={mode:'idle',date:d.gameDate,patch:d,bump:1};ctl(idle);
  await p.route('**/app.js*',r=>r.fulfill({contentType:'application/javascript',body:src.replace(hook,()=>hook+'window.result10='+result+';')}));
  await setup(p,skin);
  await p.addInitScript(({career,saved})=>{
   localStorage.setItem('yagobi.oneq.'+career,JSON.stringify(saved));
   for(const k of ['whatsnew','program','bigmatch'])localStorage.setItem('yagobi.pop.'+k,'off');
   localStorage.setItem('yagobi.welcome','done');localStorage.setItem('yagobi.zoom','125');
   localStorage.setItem('yagobi.fanchat',JSON.stringify({on:true,play:true,fs:'xl'}));
  },{career:d.career,saved});
  await p.goto(url);await ready(p,skin);
  for(let i=0;i<6&&await p.locator('body.ov-open,body.pm-open,.sy-sum').count();i++){await p.keyboard.press('Escape');await p.waitForTimeout(190);}
  const check=async(name,sel)=>{
   const box=p.locator(sel).first();await box.waitFor();await p.evaluate(()=>document.fonts.ready);
   for(const width of [1920,1280,760,372]){
    await p.setViewportSize({width,height:1100});
    await p.waitForTimeout(150);
    await box.evaluate((el,w)=>{
     // Constrain only the outside of a panel. The app keeps a desktop
     // minimum width even when the panel must fit in a smaller column.
     const holder=el.matches('.dc')?el.parentElement:el;
     const scale=parseFloat(getComputedStyle(document.body).zoom)||1;
     holder.style.maxWidth=Math.floor((w-32)/scale)+'px';
    },width);
    await p.waitForTimeout(100);
    if(name==='settings'){
     const state=await box.evaluate(el=>[
      new Set(Array.from(el.querySelectorAll('[data-fcset]'),b=>b.dataset.fcset)).size,
      el.querySelectorAll('details[open]').length,el.scrollWidth-el.clientWidth
     ]);
     assert.deepEqual(state,[33,5,0]);
    }
    if(name==='decision'){
     assert.ok(await box.locator('.dc-pin').count()>=2);
     if(theme==='light'&&width===372){
      const rooms=p.locator('header.top #v6rooms');
      if(await rooms.evaluate(el=>el.offsetHeight>100||el.scrollWidth>el.clientWidth+1))issues.push([theme,width,'rooms']);
      if(out)await rooms.screenshot({path:path.join(out,'rooms-'+mode+'.png')});
     }
    }
    const a=await box.evaluate(audit);console.log(theme,width,name,JSON.stringify(a));
    if(a[3].length)issues.push([theme,width,name,a[3]]);
    if(out&&width===372&&!['year','home','settings'].includes(name)){
     const shot=async(b,k)=>{
      await b.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await b.screenshot({path:path.join(out,theme+'-'+k+'-'+mode+'.png'),animations:'disabled'});
     };
     if(name==='decision'){
      await shot(box.locator('.dc-plot'),name);
      await shot(box.locator('.dc-results'),'list');
     }else await shot(name.endsWith('link')?box.locator('[data-way9]'):box,name);
    }
   }
   await p.setViewportSize({width:1512,height:1100});await p.waitForTimeout(120);
  };
  await check('home','#view-now .oq[data-oq=a]');
  await p.locator('#view-now [data-way9=ask]').evaluate(b=>b.click());
  await p.locator('.aq-review [data-ask-day]').first().evaluate(b=>b.click());
  await check('year','#view-review .aq-review');
  await p.evaluate(()=>YG.navGo('now'));await p.waitForTimeout(300);
  await p.evaluate(async long=>{
   const y=YG,d=y.data(),s=y.mcStore(d);
   for(const n of ['ftflow','clubgoal','match642'])await new Promise((ok,no)=>y.loadMod(n,ok,no));
   const m=await new Promise((ok,no)=>y.loadDecide(ok,no));
   s.list=d.recent.map((r,i)=>{
    const home=r.home?d.club:r.opp,away=r.home?r.opp:d.club;
    return {id:[r.date,home,away].join('|'),date:r.date,home,away,hs:r.home?r.gf:r.ga,as:r.home?r.ga:r.gf,
     comp:r.comp,season:d.season,mineHome:r.home,done:true,[r.home?'hMen':'aMen']:i<6?[{id:d.squad[6].id,name:long,rating:7,minutes:90}]:[],ev:i?[]:[9,19,49].map(t=>({k:'goal',home:true,t,who:long})),shape:i<6?'4-4-2':'4-3-3'};
   });
   y.saveJson(y.careerKey(d,'matches'),s);
   y.saveJson(y.careerKey(d,'signings'),{list:[{n:long,pid:d.squad[6].id,from:d.table[2].team,club:d.club,date:'2027-09-20'}]});
   await y.records.flush();window.dec10=m;
   window.open10=k=>{
    const g=d.recent[0];
    if(k==='decide')y.saveJson(y.careerKey(d,'dcshown'),{id:m.read(d).events.find(e=>e.name===long).id,at:Date.now(),club:d.club,season:d.season,date:g.date,opp:g.opp,home:g.home});
    result10();
   };
  },long);
  for(const k of ['pick','decide']){
   await p.evaluate(k=>open10(k),k);
   const a=p.locator('.matchres .ffl [data-way9='+k+']');
   await a.waitFor();await p.waitForTimeout(350);
   await check(k+'link','.matchres .ffl');
   await a.evaluate(b=>b.click());await p.waitForTimeout(500);
   if(k==='pick')await check('pick','#view-analysis .md-pick');
   else await check('decision','.dc:visible');
   await p.evaluate(()=>YG.navGo('now'));await p.waitForTimeout(250);
  }
  ctl({...idle,mode:'live',opp,date:d.gameDate,start:8,speed:1e8,t0:Date.now()/1000,bump:2});
  await p.waitForFunction(()=>YG.ybx_?.C()?.snap?.min>=7);
  await p.evaluate(()=>{
   const f=document.createElement('div');f.style.cssText='position:fixed;inset:0;z-index:2147483646;padding:6px;background:var(--panel);overflow:auto';
   f.id='slot10';f.innerHTML=YG.mods.fanchat.panel(YG.data());document.body.append(f);f.querySelector('[data-fcgear]').click();
  });
  await p.waitForSelector('#slot10 .fc-set');
  await p.evaluate(()=>document.querySelectorAll('#slot10 details').forEach(b=>b.open=true));
  await check('settings','#slot10 .fc-set');
  console.log('page errors',errors);assert.deepEqual(errors,[]);await ctx.close();
 }
 if(mode!=='before')assert.deepEqual(issues,[]);
},{data:d,timeout:200000}).catch(e=>{console.error(e);process.exitCode=1;});
