'use strict';
// node dev/checks/cases/r12_scout.cjs <live> before|s1|s2|s2b|s3|s2c [bench|flow|themes|edges|compare|shots2c|budget]
// The only remote origin is the ephemeral loopback server owned by withCase.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const testRoot=fs.existsSync(path.join(__dirname,'r2_mock.cjs'))?__dirname:path.resolve('dev/checks/cases');
const {withCase}=require(path.join(testRoot,'r2_mock.cjs'));
const {data,ready,setup}=require(path.join(testRoot,'r5_fixture.cjs'));
const [live,stage='s1',group='all']=process.argv.slice(2),before=stage==='before',out=process.env.YG_RUN;
assert(['before','s1','s2','s2b','s3','s2c'].includes(stage));assert(['all','bench','flow','themes','edges','compare','shots2c','budget'].includes(group));
const light='claude-white',dark='claude-classic',keys='Acceleration AerialReach Aggression Agility Anticipation Balance Bravery CommandOfArea Communication Composure Concentration Crossing Decisions Dribbling Finishing FirstTouch Flair Handling Heading JumpingReach Kicking LongShots Marking Movement OneOnOnes Pace Passing Positioning Reflexes RushingOut Stamina Strength Tackling Teamwork Technique Throwing Vision WorkRate'.split(' ');
function fixture(n){
 const d=data('mid'),attrs=i=>Object.fromEntries(keys.map((k,j)=>[k,7+(i*3+j*5)%11]));
 d.injuries=[];d.issues=[];d.squad.forEach((x,i)=>Object.assign(x,{injured:false,attrs:attrs(i),valueMin:'£500,000',valueMax:'£900,000',wage:5000+100*i,wageText:'£'+(5000+100*i)}));
 d.squad[8].pos='AM (R)';d.market={transferBudget:'£2,400,000',transferBudgetRaw:2400000,wageLeftRaw:17200,arrivals:[],departures:[]};
 const first='강윤 서준 태호 민성 윤호 지한 성재 준혁 재현 기훈 성민 영찬 재윤 주원 유찬 도연 세윤 건우 승우 준하 형우 승호 유성 예준 지율'.split(' ');
 const last=Array.from('강고곽구권김남노류문민박배백서손송신안양오유윤이임장전정조차최길허홍황심엄도공변');
 const positions=['ST (C)','D (C)','AM (R)','M (C)','GK','D (L)','AM (L)','DM','D (R)','AM (C)','M (R)'];
 const men=Array.from({length:n},(_,i)=>{
  const free=i%8===0,test=i===3?'아르망드라크루아드몽테크리스토바르톨로메우 ':last[i%last.length]+' ';
  const p={id:61001+i,name:test+first[Math.floor(i/last.length)%first.length],age:18+i%16,pos:positions[i%positions.length],keeper:i%positions.length===4,
   club:free?'':d.table[1+i%7].team,clubId:free?0:71001+i%7,division:free?'':i%4===1?'강변 리그':d.division,nation:'한국',
   contract:free?null:['2028-02-15','2028-06-30','2030-06-30','2029-01-10','2028-05-20'][i%5],
   wage:i%10===7?32000:2100+i%42*230,minutes:780+i%11*30,apps:12,rating:6.5+(i%12)/10,goals:i%9,assists:i%5,
   valueMin:'£'+(185000+i%30*58000),valueMax:'£'+(254000+i%30*58000),attrs:attrs(i+7),
   st:{kp:i%12,int:i%15,hdc:14,hda:25,tkc:18,tka:25,sv:22,svp:76}};
  p.wageText='£'+p.wage;
  if(free){delete p.valueMin;delete p.valueMax;}
  if(i%7===0)p.arng={Finishing:[10,14],Passing:[10,17],Dribbling:[11,13],Pace:[9,17]};
  if(i%17===9){delete p.arng;delete p.attrs;}
  if(i%13===5){for(const f of ['apps','minutes','goals','assists','st','rating'])delete p[f];}
  if(i%11===6){p.apps=2;p.minutes=100;}
  return p;
 });
 // Only the shortlist is auto-added to the old board. The rest are reports.
 d.scouting=men.slice(0,Math.min(n,4));d.scouted=men.slice(4);d.scoutSearch=[];
 return d;
}
async function pageFor(env,d,skin=light,width=1280,height=800,mode='idle',inkMode=null){
 const ctx=await env.context({viewport:{width,height},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(16000);
 try{
  env.ctl({mode,date:d.gameDate,patch:d,bump:12,start:13,speed:1e8,t0:Date.now()/1000});
  await setup(p,skin);
  const men=d.scouting.concat(d.scouted);
  await p.addInitScript(({career,dt,a,b,inkMode})=>{
   if(inkMode)localStorage.setItem('yagobi.theme',inkMode);
   const save=(k,v)=>localStorage.setItem('yagobi.'+k+'.'+career,JSON.stringify(v));
   localStorage.setItem('yagobi.welcome','done');
   for(const k of ['whatsnew','program','bigmatch'])localStorage.setItem('yagobi.pop.'+k,'off');
   if(career==='Case|2027-08-03')return;
   if(a)save('scout',{board:{['i'+a.id]:{st:'talk',pr:2,name:a.name,t:dt,own:1,memo:'왼발 확인 후 연락'}},snaps:{},roles:inkMode?{RW:'n_wgip',LW:'n_wgip',GK:'n_bpgk'}:{}});
   if(b)save('follow',{v:1,p:{['i'+b.id]:{n:b.name,lvl:'norm',id:b.id,c:b.club,cid:b.clubId,pos:b.pos,t0:dt}},c:{},last:{p:{},c:{}},log:[]});
   save('scsearch',[{name:'저장한 공격수',q:{pos:'ST',t:{},c:{},vmax:1200000,wmax:9000,nat:''}}]);
  },{career:d.career,dt:d.gameDate,a:men[0],b:men[8],inkMode});
  await p.goto(env.url);await ready(p,skin);
  assert.equal(await p.evaluate(()=>YG.data().scouting.length+YG.data().scouted.length),men.length);
  return {p,errors,close:async()=>{await ctx.close();assert.deepEqual(errors,[]);}};
 }catch(e){await ctx.close();throw e;}
}
async function shot(p,k){
 if(!out)return;
 await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(250);
 await p.screenshot({path:path.join(out,k+'-'+stage+'.png'),animations:'disabled'});
}
const menu={today:'rec',timing:'free',board:'mine'};
async function jump(p,tab){
 const selector='#view-scout '+(before?(tab==='timing'?'[data-fa]':'[data-ez-page="'+tab+'"]'):'.sm[data-sm-list="'+menu[tab]+'"] .sm-file .sm-score');
 return p.evaluate(({selector,tab})=>new Promise((ok,no)=>{
  const start=performance.now();
  YG.navGo('scout@'+tab);
  function inspect(){
   const goal=document.querySelector(selector);
   if(goal&&goal.getBoundingClientRect().width){
    const layout=performance.now()-start;
    requestAnimationFrame(()=>ok([+layout.toFixed(1),+(performance.now()-start).toFixed(1)]));return;
   }
   if(performance.now()-start>14000){no(Error('No '+selector+' | '+document.querySelector('#view-scout').innerText.slice(0,260)));return;}
   requestAnimationFrame(inspect);
  }
  inspect();
 }),{selector,tab});
}
async function bench(env){
 const d=fixture(1000),times=[];
 for(let i=0;i<5;i++){
  const {p,close}=await pageFor(env,d);
  try{
   const t=[];
   for(const k of ['today','timing','board','today']){
    t.push(await jump(p,k));
    await p.waitForTimeout(300);
   }
   assert.equal(await p.evaluate(()=>YG.scModel(YG.data()).list.length),1000);
   times.push(t);console.log('RUN',stage,i,JSON.stringify(t));
   if(i===0){
    await shot(p,'rec-light');await jump(p,'timing');await shot(p,'free-light');await jump(p,'board');await shot(p,'mine-light');
   }
  }finally{await close();}
 }
 const q=[0,1,2,3].map(i=>[0,1].map(j=>{const a=times.map(t=>t[i][j]).sort((x,y)=>x-y);return [a[2],a[0],a[4]];}));
 console.log('MEDIAN min max ms / today,free,board,return / layout,frame',JSON.stringify(q));
 const {p,close}=await pageFor(env,d,dark);
 try{
  await jump(p,'today');await shot(p,'rec-dark');await jump(p,'timing');await shot(p,'free-dark');await jump(p,'board');await shot(p,'mine-dark');
 }finally{await close();}
}

const css='#view-scout .sm[data-sm-list]',file=css+' .sm-file',later=stage!=='s1'&&stage!=='before',compact=stage==='s2b'||stage==='s3'||stage==='s2c';
const pause=p=>p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))));
async function openFile(p,key){
 await p.evaluate(k=>{YG.state.scMapJump=k;YG.navGo('scout@rank');},key);
 await p.locator(file+'[data-sm-key="'+key+'"]').waitFor();
}
async function tab(p,k){
 await p.locator(css+' [data-sm-tab="'+k+'"]').click();
 await p.locator(css+'[data-sm-list="'+k+'"]').waitFor();await pause(p);
}
async function stored(p){
 const saved=await p.evaluate(()=>{
  const d=YG.data(),get=k=>YG.loadJson(YG.careerKey(d,k),null);
  const first=get('scout')?.board?.i61001;
  return [first?.st,first?.memo,first?.pr,get('follow')?.p?.i61009?.n,get('scsearch')];
 });
 assert.deepEqual(saved,['talk','왼발 확인 후 연락',2,'류 강윤',[{name:'저장한 공격수',q:{pos:'ST',t:{},c:{},vmax:1200000,wmax:9000,nat:''}}]]);
}
async function score(p){
 const actual=await p.evaluate(()=>{
  const d=YG.data(),M=YG.scModel(d),m=YG.mods.freeag.model(d,M,YG.scSlots(d));
  const scores=new Map(m.rows.map(r=>[r.pl.key,r.s.v]));
  const root=document.querySelector('#view-scout .sm[data-sm-list]'), get=e=>e.querySelector('.sm-score')?.textContent?.trim();
  const row=e=>[e.dataset.smKey||e.dataset.smRow,get(e)];
  const targets=[row(root.querySelector('.sm-file')),...Array.from(root.querySelectorAll('[data-sm-row]'),row),
    ...Array.from(root.querySelectorAll('[data-sm-dot]'),e=>[e.dataset.smDot,e.textContent.trim()]),
    ...Array.from(root.querySelectorAll('.sm-option [data-sm-pick]'),e=>[e.dataset.smPick,get(e)])];
  const parts=Array.from(root.querySelectorAll('.sm-file .sm-parts b')).map(b=>parseInt(b.textContent));
  return {count:m.rows.length,parts,expected:m.rows.find(r=>r.pl.key===targets[0][0])?.s.c,all:m.rows.every(r=>r.s.c.length===4&&r.s.c.reduce((a,b)=>a+b,0)===r.s.v&&r.s.v>=0&&r.s.v<=100),
    rows:targets.map(([key,v])=>[key,v,scores.get(key)])};
 });
 assert(actual.all&&actual.count>0);assert.deepEqual(actual.parts,actual.expected);assert(actual.rows.length>=2,'file and table required');
 for(const [key,t,expected] of actual.rows){
  assert(Number.isInteger(expected),key);
  assert.equal(Number(String(t).match(/\d+/)?.[0]),expected,'score in '+key+' was '+t);
 }
 return actual.rows;
}
async function flow(env){
 // node dev/checks/cases/r12_scout.cjs <live> s2c flow restore2d
 if(stage==='s2c'&&group==='all')await restore2d(env);
 if(process.argv[5]==='restore2d'){
  assert.equal(stage,'s2c');
  return restore2d(env);
 }
 const d=fixture(185),ref=d.scouting[1];
 // A real league leaderboard with a known candidate and an unrelated name.
 d.stats.league=[{title:'평점',rows:[{id:ref.id,name:ref.name,team:ref.club,value:ref.rating},{id:82004,name:'미등록 가상선수',team:ref.club,value:6.3}]}];
 const {p,close}=await pageFor(env,d);
 try{
  const room=p.locator(css),f=p.locator(file);
  assert.equal(await p.evaluate(()=>!!YG.mods.scmap),false,'scouting must load on demand');
  await stored(p);await jump(p,'today');await pause(p);
  assert.equal(await room.getAttribute('data-sm-list'),'rec');
  assert.equal(await room.locator('.sm-map').isVisible(),true);
  const chart=await room.locator('.sm-map').boundingBox(),s=await f.locator('.sm-score').first().boundingBox();
  console.log('FOLD',chart,s);
  const dots=room.locator('.sm-map [data-sm-dot]'),ids=()=>dots.evaluateAll(els=>els.map(e=>e.dataset.smDot));
  const first=await ids();assert.equal(first.length,60);assert.equal(new Set(first).size,60);
  if(compact){
   const rows=room.locator('[data-sm-row]'),map=room.locator('.sm-map');
   assert.equal(await map.getAttribute('data-sm-map-axis'),'price');
   assert.equal(await map.locator('.sm-axes button').last().getAttribute('data-sm-axis'),'base');
   assert.equal(await room.locator('.sm-left .sm-table').count(),1);
   assert.equal(await rows.count(),12);
   assert.equal(await rows.locator('.face,img').count(),0);
   assert(await f.locator('.sm-reason').isVisible());
   assert(await f.locator('.sm-actions [data-sm-follow]').isVisible());
   assert(await f.locator('.sm-actions [data-scp]').isVisible());
   for(let n=24;n<=60;n+=12){
    await room.locator('[data-sm-expand]').click();
    assert.equal(await rows.count(),n);
    assert.deepEqual(await ids(),first);
   }
   await score(p);
  }
  const candidate=first.find(x=>x!==first[0]);
  const point=room.locator('[data-sm-dot="'+candidate+'"]').first();
  await point.focus();await p.keyboard.press('Enter');
  await p.locator(file+'[data-sm-key="'+candidate+'"]').waitFor();
  assert.equal(await p.evaluate(()=>YG.state.view),'scout');
  await score(p);
  for(const axis of ['g-kp','price','date','base']){
   await room.locator('[data-sm-axis="'+axis+'"]').click();await pause(p);
   assert((await dots.count())>0&&(await dots.count())<=60);
  }
  const reachable=room.locator('[data-sm-reach]');
  assert(await reachable.isChecked());await reachable.uncheck();await pause(p);assert(!await reachable.isChecked());
  const oldIds=await ids();
  await room.locator('.sm-map [data-sm-more]').click();await pause(p);
  const next=await ids();assert(next.length>0&&next.length<=60&&next.some(x=>!oldIds.includes(x)));
  const search=room.locator('[data-sm-find]');
  await search.click();
  for(const k of ['kw','sim','rec'])assert(await room.locator('[data-sctab="'+k+'"]').first().isVisible(),'search '+k);
  await search.fill(ref.name);
  await p.waitForFunction(k=>{const dots=document.querySelectorAll('#view-scout .sm [data-sm-dot]');return dots.length===1&&dots[0].dataset.smDot===k;},'i61002');
  await search.fill('');await p.keyboard.press('Escape');
  await p.waitForFunction(()=>document.querySelectorAll('#view-scout .sm [data-sm-dot]').length>1);
  console.log('FLOW map, axes, search, keyboard, pagination');
  await reachable.check();await pause(p);assert(await reachable.isChecked());
  await tab(p,'free');assert(await p.locator('#view-scout [data-fa]').count()>0);
  await score(p);
  await tab(p,'mine');await score(p);
  await tab(p,'rec');await openFile(p,'i61001');const a=(await score(p))[0];
  assert.equal(a[0],'i61001');
  for(const k of ['free','mine']){
   await tab(p,k);
   await search.fill(d.scouting[0].name);
   const row=room.locator('[data-sm-row="i61001"]').first();await row.waitFor();
   assert.equal(Number((await row.locator('.sm-score').textContent()).match(/\d+/)[0]),a[2]);
   await search.fill('');await p.keyboard.press('Escape');
  }
  await stored(p);
  await openFile(p,'i61013');await f.locator('[data-sm-add]').click();
  await p.waitForFunction(()=>!!YG.scStore(YG.data()).board.i61013);
  await tab(p,'mine');await score(p);await stored(p);
  console.log('FLOW score, tabs, add, stored board, note, follow and filter');
  if(later){
   await room.locator('[data-sm-row="i61013"] [data-sm-pick]').click();
   for(const phase of ['scout','talk','done','drop','watch']){
    await f.locator('[data-sm-move="i61013"]').selectOption(phase);
    await p.waitForFunction(t=>YG.scStore(YG.data()).board.i61013?.st===t,phase);
    await room.locator('[data-sm-stage="'+phase+'"]').click();
    await room.locator('[data-sm-row="i61013"]').waitFor();
    await room.locator('[data-sm-stage=""]').click();
   }
   await room.locator('[data-sm-row="i61013"] [data-sm-pick]').click();
   await f.locator('[data-sm-up]').click();
   assert(await p.evaluate(()=>YG.scStore(YG.data()).easyOrder.includes('i61013')));
   await stored(p);
   const me=await p.evaluate(()=>YG.scModel(YG.data()).mine[0].key);
   await openFile(p,me);
   await room.locator('[data-sm-axis="g-kp"]').click();
   await room.locator('.sm-file[data-sm-key="'+me+'"]').waitFor();
   assert.equal(await f.locator('.sm-score').count(),0);
   assert(await room.locator('.sm-dot').count()<=60);
   for(const list of ['rec','free','mine']){
    await tab(p,list);
    await room.locator('[data-sm-view=pitch]').click();
    if(stage==='s2c'&&!await room.locator('.sm-options [data-sm-try]').count()){
     assert(await room.locator('[data-sm-slot].sm-on small').count());
     await room.locator('[data-sm-slot=""]').click();
    }
    await room.locator('.sm-options [data-sm-try]').first().waitFor();
    await score(p);
    assert.equal(await p.evaluate(()=>YG.scStore(YG.data()).mapView),'pitch');
    await room.locator('[data-sm-view=map]').click();
    assert.equal(await p.evaluate(()=>YG.scStore(YG.data()).mapView),'map');
   }
   console.log('FLOW stages, manual order, own axis, both views and all lists');
  }
  await openFile(p,'i61006');await f.locator('.sm-stats').waitFor();
  assert.match(await f.locator('.sm-stats').innerText(),/기록 없음/);
  await openFile(p,'i61007');assert.match(await f.locator('.sm-stats').innerText(),/출전 적음/);
  await openFile(p,'i61010');assert.match(await f.innerText(),/잠정/);
  await openFile(p,'i61001');
  const stat=f.locator('button[data-smstat]').first();const metric=await stat.getAttribute('data-smstat');
  assert(['rating','g','a','kp','int','tkp','aer','svp'].includes(metric));
  await stat.click();const panel=p.locator('.lab-ov [data-lcard="sc-'+metric+'"]');
  await panel.waitFor();
  const players=await panel.locator('[data-smplayer]').evaluateAll(a=>a.map(x=>x.dataset.smplayer));
  assert(players.includes('i61001')&&players.some(x=>/^i3\d\d$/.test(x)));
  await panel.locator('[data-smplayer="i61001"]').first().click();await panel.waitFor({state:'hidden'});
  await p.locator(file+'[data-sm-key="i61001"]').waitFor();
  await p.evaluate(()=>YG.navGo('lab'));
  await p.locator('#view-lab [data-labscope=lg]').click();
  const league=p.locator('#view-lab [data-lcard=lg0]');
  await league.waitFor();assert.equal(await league.locator('[data-smplayer="i82004"]').count(),0);
  await league.locator('[data-smplayer="i61002"]').first().click();await p.locator(file+'[data-sm-key="i61002"]').waitFor();
  console.log('FLOW missing, low, provisional, card return, existing league card');
  for(const k of [1,2,3]){
   await openFile(p,'i6100'+k);await f.locator('[data-sm-compare="i6100'+k+'"]').click();await pause(p);
  }
  await room.locator('[data-sm-showcmp]').first().click();await p.locator('.sm-cmp').first().waitFor();
  const comparison=await p.locator('.sm-cmp').first().innerText();
  for(const x of d.scouting.slice(0,3))assert(comparison.includes(x.name),x.name);
  assert.equal(await p.evaluate(()=>YG.state.view),'scout');
  await p.keyboard.press('Escape');
  console.log('FLOW inline comparison');
  for(const [route,target] of Object.entries({today:'.sm[data-sm-list=rec]',rank:'.sm[data-sm-list=rec]',timing:'.sm[data-sm-list=free]',board:'.sm[data-sm-list=mine]',cmp:'.sm-cmp',kw:'[data-ez-room=kw]',sim:'[data-ez-room=sim]',rec:'[data-ez-room=rec]',world:'[data-ez-room=world]',follow:'[data-ez-room=follow]',blind:'[data-ez-room=blind]',evidence:'.yev'})){
   await p.evaluate(k=>YG.navGo('scout@'+k),route);await p.locator('#view-scout '+target).first().waitFor();console.log('LINK',route);
   if(route==='cmp')await p.keyboard.press('Escape');
  }
  await p.evaluate(()=>YG.navGo('squad@list'));
  await p.locator('#v6sub [data-v6tab="scout@cmp"]').click();await p.locator('#view-scout .cmp-top [data-cmpq]').waitFor();
  assert.equal(await p.evaluate(()=>YG.state.v6rm),'squad');
  await stored(p);console.log('FLOW old links and squad compare');
  assert(chart.y>=0&&chart.y+chart.height<=800.5&&s.y>=0&&s.y+s.height<=800.5);
 }finally{await close();}
}
// Computed text measurements. Translucent layers are composited in sRGB.
// Gradients and images use the background-color estimate and are counted separately.
function inspect(root){
 const bad=new Map(), cache=new Map(),styles=new Map(),boxes=new Map(),bins=new Map();
 const canvas=document.createElement('canvas');canvas.width=canvas.height=1;
 const ctx=canvas.getContext('2d',{willReadFrequently:true}),colors=new Map();
 const rgb=s=>{
  if(colors.has(s))return colors.get(s);
  ctx.clearRect(0,0,1,1);ctx.fillStyle=s;ctx.fillRect(0,0,1,1);
  const [r,g,b,a]=ctx.getImageData(0,0,1,1).data,c=[r,g,b,a/255];colors.set(s,c);return c;
 };
 function style(n){if(!styles.has(n))styles.set(n,getComputedStyle(n));return styles.get(n);}
 function box(n){if(!boxes.has(n))boxes.set(n,n.getBoundingClientRect());return boxes.get(n);}
 const mix=(f,b,a)=>[0,1,2].map(i=>b[i]+(f[i]-b[i])*a);
 const lum=c=>c.reduce((y,v,i)=>{v/=255;return y+[.2126,.7152,.0722][i]*(v<.04045?v/12.92:((v+.055)/1.055)**2.4);},.05);
 function layer(n){
  if(!n)return {b:[255,255,255],o:1};
  if(cache.has(n))return cache.get(n);
  const s=style(n),p=layer(n.parentElement),o=p.o*Number(s.opacity),c=rgb(s.backgroundColor);
  const r={b:mix(c,p.b,o*c[3]),o,est:s.backgroundImage!=='none'||s.mixBlendMode!=='normal'||(p.est&&o*c[3]<1)};
  cache.set(n,r);return r;
 }
 let count=0,estimated=0,min=999,max=0;
 const desc=n=>n?n.tagName.toLowerCase()+Array.from(n.classList).map(c=>'.'+c).join(''):'document';
 function note(k,n,t,v){
  const id=k+' '+desc(n.parentElement)+' '+desc(n),old=bad.get(id);
  if(old)old[2]++;else bad.set(id,[id,t.slice(0,54)+' '+v,1]);
 }
 for(const n of [document.documentElement,document.getElementById('view-scout'),root,...root.querySelectorAll('*')]){
  if(!n.clientWidth||n.scrollWidth<=n.clientWidth+1||n.matches('input,textarea,select')||style(n).display==='inline')continue;
  if(n===root||n===document.documentElement||n.id==='view-scout'||/auto|scroll/.test(style(n).overflowX))
   note('overflow',n,'',n.scrollWidth-n.clientWidth);
 }
 function check(e,t,s=style(e)){
  const l=layer(e),fs=parseFloat(s.fontSize),c=rgb(s.color);
  if(fs<12)note('font',e,t,fs);min=Math.min(min,fs);count++;
  if(c[3]&&/[\p{Letter}\p{Number}]/u.test(t)){
   const a=lum(mix(c,l.b,l.o*c[3])),b=lum(l.b),k=Math.max(a,b)/Math.min(a,b);
   if(l.est)estimated++;
   if(k<4.5)note(l.est?'estimate':'contrast',e,t,k.toFixed(3)+' '+s.color+' / '+l.b.map(Math.round).join(','));
  }
 }
 const walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),range=document.createRange();
 for(let node=walk.nextNode();node;node=walk.nextNode()){
  const e=node.parentElement,t=node.data.trim();
  if(!e||!t||e.matches('option,style,script,title,noscript,template,textarea,defs')||!e.getClientRects().length||style(e).visibility!=='visible'||layer(e).o<.05)continue;
  range.selectNodeContents(node);
  const rects=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);
  if(!rects.length)continue;
  check(e,t);
  for(const r of rects){
   if(r.width<2)continue;
   let x=true,y=true,outer=null;
   for(let a=e;a;a=a.parentElement){
    const st=style(a);
    if(st.display==='inline'||st.display==='contents')continue;
    const b=box(a);
    if(/auto|scroll/.test(st.overflowX)&&a.scrollWidth>a.clientWidth+1){x=false;if(r.right<=b.left||r.left>=b.right)outer??=a;}
    if(/auto|scroll/.test(st.overflowY)&&a.scrollHeight>a.clientHeight+1){y=false;if(r.bottom<=b.top||r.top>=b.bottom)outer??=a;}
    const dx=x&&/clip|hidden/.test(st.overflowX)?Math.max(r.right-b.right,b.left-r.left):0;
    const dy=y&&/clip|hidden/.test(st.overflowY)?Math.max(r.bottom-b.bottom,b.top-r.top):0;
    if(dx>2||dy>Math.max(3,parseFloat(style(e).fontSize)*.25)){note('clip',e,t,desc(a)+' '+Math.ceil(Math.max(dx,dy)));break;}
    if(!x&&!y)break;
   }
   let seen=false;
   for(let i=Math.floor(r.top/48);i<=Math.floor(r.bottom/48);i++){
    const bucket=bins.get(i)||[];
    for(const q of bucket){
     if(seen||q.outer!==outer||q.e===e||q.e.contains(e)||e.contains(q.e))continue;
     const w=Math.min(q.r.right,r.right)-Math.max(q.r.left,r.left);
     const h=Math.min(q.r.bottom,r.bottom)-Math.max(q.r.top,r.top);
     if(w>4&&h>Math.min(q.r.height,r.height)*.5){note('overlap',e,t,desc(q.e)+' '+q.t.slice(0,22));seen=true;}
    }
    bucket.push({e,r,t,outer});bins.set(i,bucket);
   }
  }
 }
 for(const e of root.querySelectorAll('input:not([type=checkbox]):not([type=radio]),select,textarea')){
  if(!box(e).width||style(e).visibility!=='visible'||layer(e).o<.05)continue;
  if(e.value)check(e,e.value);else if(e.placeholder)check(e,e.placeholder,getComputedStyle(e,'::placeholder'));
 }
 return {count,estimated,min,issues:Array.from(bad.values())};
}
async function themes(env){
 const d=fixture(145),skins=fs.readdirSync(live).filter(f=>/^v6-uiskin-.+\.css$/.test(f)).map(f=>f.slice(10,-4));
 assert(skins.includes(light)&&skins.includes(dark)&&skins.length>=17);
 const problems=new Map();let n=0;
 for(const skin of [light,dark,...skins.filter(s=>s!==light&&s!==dark)]){
  const main=skin===light||skin===dark,{p,close}=await pageFor(env,d,skin);
  try{
   const room=p.locator(css);
   for(const width of main?[1280,900,1024,1456,1920,2200]:[1280]){
    await p.setViewportSize({width,height:width>1600?1080:800});
    await jump(p,'today');
    await openFile(p,'i61004');
    const audit=async mode=>{
     await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(240);
     const read=await room.evaluate(inspect);
     assert(read.count>0);n++;
     console.log('AUDIT',skin,width,mode,'texts',read.count,'min',read.min,'estimated',read.estimated,'issues',read.issues.length);
     for(const [key,where,count] of read.issues){
      const prior=problems.get(key);
      if(!prior)problems.set(key,{hits:count,sample:where,skin,width,mode});else prior.hits+=count;
     }
    };
    await audit('map');
    // Optional expansion exercises all three disclosure bodies together.
    if(process.env.YG_SCOUT_OPEN){
     for(const q of ['.sm-scan','.sm-tools','.sm-file details']){
      const el=room.locator(q).first();
      await el.locator(':scope > summary').evaluate(n=>{if(!n.parentElement.open)n.click();});
      await el.locator(':scope > :not(summary)').first().waitFor({state:'visible'});
     }
     await audit('expanded');
     for(const q of ['.sm-scan','.sm-tools','.sm-file details']){
      await room.locator(q).first().locator(':scope > summary').evaluate(n=>{if(n.parentElement.open)n.click();});
     }
     await pause(p);
    }
    if(main&&width===900)await shot(p,'narrow-map-'+skin);
    await tab(p,'free');await audit('free');
    await tab(p,'mine');await audit('mine');
    const long=room.locator('.sm-who [data-sm-pick="i61004"]');
    if(await long.count()){
     assert.equal(await long.getAttribute('aria-label'),d.scouting.concat(d.scouted).find(x=>x.id===61004).name);
     assert.equal(await long.getAttribute('title'),await long.getAttribute('aria-label'));
     assert((await long.innerText()).trim().length>0);
    }
    if(later){
     await tab(p,'rec');await room.locator('[data-sm-view=pitch]').click();await room.locator('.sm-pitch').waitFor();await audit('pitch');
     if(main&&[900,1280].includes(width))await shot(p,'pitch-'+width+'-'+skin);
     await room.locator('[data-sm-view=map]').click();await room.locator('.sm-map').waitFor();
    }
   }
  }finally{await close();}
 }
 console.log('TOTAL',n,'cases,',problems.size,'issue groups');
 for(const [k,v] of problems)console.log('ISSUE',k,JSON.stringify(v));
 assert.equal(problems.size,0,'check theme issues');
}
// The first XI has three urgent places (GK + two centre-backs) and a
// caution at right back. Create them through the actual depth calculation.
function budgetData(kind){
 const many=['large','stress','tight'].includes(kind),d=fixture(many?1000:14);
 const attrs=n=>Object.fromEntries(keys.map(k=>[k,n]));
 const xi=['GK','D (R)','D (C)','D (C)','D (L)','DM','AM (C)','M (C)','AM (R)','AM (L)','ST (C)'];
 d.squad.forEach((p,i)=>{
  const pos=xi[i%11],urgent=kind==='stress'||pos==='GK'||pos==='D (C)';
  Object.assign(p,{pos,age:24,rating:urgent?6:pos==='D (R)'?6.3:7.5,contract:'2030-06-30',attrs:attrs(10)});
  if(urgent)d.injuries.push({player:p.name,days:65,what:'발목'});
 });
 d.lineup=d.squad.slice(0,11);
 if(many){
  if(kind==='tight')return d;
  // Fund three even at the top of each generated price range. The tight
  // budgets and the two independent caps are tested on the named roster.
  Object.assign(d.market,{transferBudget:'£6,000,000',transferBudgetRaw:6000000,wageLeftRaw:40000});
  return d;
 }
 // The two £220k players have the same score but different wages.
 // The more expensive one is deliberately earlier in the data.
 const reports=[
  ['김 재민','GK',18,1800,0],['서 지율','D (C)',17,2400,200],
  ['강 수호','D (C)',12,3000,220],['남 현빈','D (R)',20,1200,80],
  ['권 승우','GK',10,2000,50],['윤 시현','D (C)',12,2800,220],
  ['장 민규','D (C)',20,1000,120,{injDays:1}],
  ['유 영호','D (C)',20,1000,120,{attrs:null}],
  ['나 시우','D (C)',20,null,120],
  ['하 준혁','D (C)',20,1000,120,{valueMin:null,valueMax:null}],
  ['신 연우','D (C)',20,1000,120,{age:29}],
  ['송 성민','D (C)',20,1000,120,{lvl:2}],
  ['차 현준','D (C)',20,1000,120,{asking:'매각 불가'}],
  ['금 태윤','ST (C)',20,1000,120]
 ].map(([name,pos,n,wage,fee,opt],i)=>({
  id:61001+i,name,pos,age:24,keeper:pos==='GK',attrs:attrs(n),club:fee?d.table[1].team:'',
  clubId:fee?72001:0,contract:fee?'2030-06-30':null,division:fee?d.division:'',
  valueMin:fee?'£'+Math.min(fee*1000,100000):null,valueMax:fee?'£'+fee*1000:null,
  wage,wageText:wage?'£'+wage:null,apps:12,minutes:960,rating:7.1,goals:0,assists:0,nation:'한국',...opt
 }));
 reports[1].contract='2027-12-31'; // Available on expiry, still costs money now.
 d.scouting=reports.slice(0,4);d.scouted=reports.slice(4);
 const fee=kind==='upper'?199999:470000;
 Object.assign(d.market,{transferBudget:'£'+fee,transferBudgetRaw:fee,wageLeftRaw:8800});
 if(kind==='unknown'){delete d.market.transferBudget;delete d.market.transferBudgetRaw;}
 if(kind==='pay-unknown')delete d.market.wageLeftRaw;
 if(kind==='weekly')d.market.wageLeftRaw=1800;
 if(kind==='none')d.market.wageLeftRaw=999;
 return d;
}
async function budget(env){
 const sorted=xs=>xs.slice().sort(),ideal=sorted(['김 재민','서 지율','윤 시현']);
 async function run(kind,mode){
  const many=['large','stress','tight'].includes(kind),d=budgetData(kind);
  const {p,close}=await pageFor(env,d,dark,1456,1080,'idle',mode);
  try{
   if(!many)await p.evaluate(()=>{
    const d=YG.data();
    YG.saveJson(YG.careerKey(d,'boardage'),{age:29,at:d.gameDate});
   });
   await jump(p,'today');await pause(p);
   const room=p.locator(css),fit=room.locator('[data-sm-fit]'),pitch=room.locator('.sm-pitch');
   const totals=room.locator('[data-sm-totals]'),sum=()=>totals.locator('b').allTextContents();
   const button=k=>room.locator('[data-sm-line="'+k+'"]');
   const entries=pitch.locator('[data-sm-place]');
   const view=()=>entries.evaluateAll(xs=>xs.map(x=>({
    place:x.dataset.smPlace,group:x.querySelector('small').textContent.split(' ')[0],
    trial:x.dataset.need==='trial',name:x.querySelector('b').textContent.trim(),text:x.textContent
   })));
   const picks=async()=>sorted((await view()).filter(q=>q.trial).map(q=>q.name));
   const reset=async()=>{
    await room.locator('[data-sm-reset]').click();await pause(p);
    assert.equal((await sum())[0],'0명');
    assert.equal(await room.locator('[data-sm-line]').count(),0);
   };
   const arrange=async()=>{
    await fit.click();await pause(p);
    const chosen=await picks(),s=await sum(),msg=await room.locator('[data-sm-fit-msg]').innerText();
    console.log('FIT',kind,chosen.join('/'),s.join('/'),msg);
    assert.equal(chosen.length,new Set(chosen).size,'one person per place');
    assert.equal(s[0],chosen.length+'명');
    return {chosen,s,msg};
   };
   const side=()=>p.evaluate(()=>JSON.stringify([YG.data().lineup,YG.data().market,YG.scStore(YG.data()).board]));
   await room.locator('[data-sm-view=pitch]').click();await fit.waitFor();await pause(p);
   assert.match(await fit.innerText(),/예산 안에서 맞춰 보기/);
   const before=await side(),initial=await view(),entry=room.locator('[data-sm-slot].sm-on');
   assert.equal(initial.length,11);
   assert.equal(await room.locator('[data-sm-line]').count(),0);
   if(many){
    assert.equal(await p.evaluate(()=>YG.scModel(YG.data()).list.length),1000);
    await room.locator('[data-sm-slot=""]').click();await pause(p);
    await fit.scrollIntoViewIfNeeded();await p.evaluate(()=>document.fonts.ready);
    const timings=[];let expected;
    for(let i=0;i<5;i++){
     if(i)await reset();
     const t=await fit.evaluate(async b=>{
      const pitch=b.closest('.sm'),start=performance.now();
      b.click();
      const sync=performance.now()-start;
      pitch.querySelector('.sm-ground').getBoundingClientRect();
      const layout=performance.now()-start;
      await new Promise(resolve=>requestAnimationFrame(resolve));
      return [sync,layout,performance.now()-start].map(x=>+x.toFixed(1));
     });
     const selected=(await view()).filter(q=>q.trial);
     assert.equal(selected.length,kind==='tight'?2:3);
     assert.equal(new Set(selected.map(q=>q.name)).size,selected.length);
     assert.equal(await totals.locator('strong[data-over=false]').count(),2);
     if(i)assert.deepEqual(selected,expected,'same inputs must select the same people in the same places');
     else expected=selected;
     timings.push(t);
    }
    const range=[0,1,2].map(j=>{
     const a=timings.map(t=>t[j]).sort((x,y)=>x-y);return [a[2],a[0],a[4]];
    });
    console.log('FIT1000',kind,'click/layout/frame ms',JSON.stringify(timings),'median min max',JSON.stringify(range));
    assert.equal(await side(),before);return;
   }
   const slots=await p.evaluate(()=>YG.scSlots(YG.data()).map(s=>[s.k,s.lv,s.n]));
   assert.deepEqual(sorted(slots.filter(s=>s[1]==='bad').flatMap(s=>Array(s[2]).fill(s[0]))),['CB','CB','GK']);
   assert.deepEqual(slots.filter(s=>s[1]==='warn').map(s=>s[0]),['RB']);
   const auto=await entry.getAttribute('data-sm-slot');
   assert(['GK','CB'].includes(auto));
   const first=await arrange();
   assert.equal(await entry.getAttribute('data-sm-slot'),auto,'fit must not change the selected place');
   assert.equal(await side(),before);
   if(kind==='unknown'||kind==='pay-unknown'||kind==='none'){
    assert.deepEqual(first.chosen,[]);
    assert.match(first.msg,kind==='unknown'?/이적 예산을 아직 몰라요/:kind==='none'?/두 예산에 모두 맞는 후보가 없어요/:/주급/);
    assert.equal(await button('after').count(),0);
    return;
   }
   if(kind==='weekly'||kind==='upper'){
    // Only the keeper is free. The £200k and £220k upper bounds both exceed
    // £199,999 even though each midpoint is within the transfer budget.
    assert.deepEqual(first.chosen,kind==='weekly'?['김 재민']:sorted(['김 재민','남 현빈']));
    assert.match(first.msg,kind==='weekly'?/2\s*자리/:/1\s*자리/);
    assert.equal(first.s[2],kind==='weekly'?'£1,800':'£3,000');
    if(kind==='weekly')assert.equal(first.s[1],'£0');
    return;
   }
   assert.deepEqual(first.chosen,ideal);
   assert.deepEqual(first.s,['3명','£200,000 ~ £420,000','£7,000']);
   assert.equal(await totals.locator('strong[data-over=false]').count(),2);
   const final=await view();
   assert.deepEqual(sorted(final.filter(q=>q.trial).map(q=>q.group)),['CB','CB','GK']);
   assert.deepEqual(await p.evaluate(()=>[document.documentElement.dataset.uiskin,document.documentElement.dataset.theme||'dark']),[dark,mode]);
   const scores=await p.evaluate(()=>{
    const d=YG.data(),m=YG.mods.freeag.model(d,YG.scModel(d),YG.scSlots(d));
    return Object.fromEntries(m.rows.map(r=>[r.pl.name,r.s.v]));
   });
   assert.equal(scores['강 수호'],scores['윤 시현']);
   assert(scores['남 현빈']>scores['윤 시현'],'an urgent centre-back beats a better-rated caution');
   assert.equal(await button('after').getAttribute('aria-pressed'),'true');
   for(const width of [1456,1024]){
    await p.setViewportSize({width,height:1080});await pause(p);
    for(const which of ['now','after']){
     await button(which).click();await pause(p);
     assert.equal(await button(which).getAttribute('aria-pressed'),'true');
     assert.deepEqual(await sum(),first.s);
     const a=await view();
     if(which==='after')assert.deepEqual(a,final);
     else for(let i=0;i<a.length;i++){
      assert(a[i].text.includes(initial[i].name));
      assert.equal(a[i].text.includes('교체'),final[i].trial);
     }
     const issues=(await pitch.evaluate(inspect)).issues;
     console.log('FITVIEW',mode,width,which,JSON.stringify(issues));
     assert.deepEqual(issues.filter(x=>/^(overflow|clip|overlap) /.test(x[0])),[]);
     await p.locator('.co-toast .co-x,.toast.cc-t>button[aria-label=닫기]').evaluateAll(ns=>ns.forEach(n=>n.click()));
     await pitch.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
     await shot(p,'pitch-'+which+'-ink-'+mode+'-'+width);
    }
   }
   await button('now').click();
   await p.evaluate(()=>YG.navGo('squad@list'));await p.locator('#view-squad').waitFor();
   await p.evaluate(()=>YG.navGo('scout@rank'));await fit.waitFor();await pause(p);
   assert.equal(await button('after').getAttribute('aria-pressed'),'true');
   assert.deepEqual(await picks(),ideal);
   await reset();
   // Keep the weaker manually selected keeper and include his fee in both totals.
   await room.locator('[data-sm-slot="GK"]').click();
   await room.locator('[data-sm-try="i61005"]').click();await pause(p);
   assert.deepEqual(await picks(),['권 승우']);
   const held=await arrange();
   assert.deepEqual(held.chosen,sorted(['권 승우','서 지율','윤 시현']));
   assert.deepEqual(held.s,['3명','£250,000 ~ £470,000','£7,200']);
   await reset();
   await room.locator('[data-sm-slot=""]').click();
   const search=room.locator('[data-sm-find]');
   await search.fill('서 지율');await pause(p);
   const single=await arrange();
   assert.deepEqual(single.chosen,['서 지율'],'same eligible player for both centre-back places');
   assert.match(single.msg,/2\s*자리/);
   assert.equal(await search.inputValue(),'서 지율');
   assert.equal(single.s[1],'£100,000 ~ £200,000');
   const other=(await view()).find(x=>x.group==='CB'&&!x.trial);
   await pitch.locator('[data-sm-place="'+other.place+'"]').click();
   const move=room.locator('[data-sm-try="i61002"]');
   assert.match(await move.innerText(),/옮기기/);await move.click();await pause(p);
   assert.equal((await view()).find(x=>x.trial).place,other.place);
   assert.deepEqual(await sum(),single.s,'moving a trial must keep today’s fee');
   await room.locator('[data-sm-slot=""]').click();
   await reset();
   await search.fill('금 태윤');await pause(p);
   assert.equal(await room.locator('[data-sm-row]').count(),1);
   assert.deepEqual((await arrange()).chosen,[],'never fill a strong spot');
   await search.fill('');await pause(p);
   assert.deepEqual((await arrange()).chosen,ideal);
   assert.equal(await side(),before);
  }finally{await close();}
 }
 for(const mode of ['dark','light'])await run('full',mode);
 for(const kind of ['upper','weekly','unknown','pay-unknown','none','tight','large','stress'])await run(kind,'dark');
}

async function pitch(p,shape){
 const room=p.locator(css);
 await room.locator('[data-sm-view=pitch]').click();
 const positions=room.locator('.sm-pitch [data-sm-place]');
 await positions.first().waitFor();await pause(p);
 const layout=await positions.evaluateAll(ns=>ns.map(n=>{
  const {x,y,width,height}=n.getBoundingClientRect();
  return {x,y,width,height,id:n.dataset.smPlace,line:n.querySelector('small')?.textContent};
 }));
 assert.equal(layout.length,11,shape);
 assert.equal(new Set(layout.map(o=>o.id)).size,11,'different places');
 for(let i=0;i<layout.length;i++){
  const a=layout[i];assert(a.width>0&&a.height>0&&a.line);
  for(const b of layout.slice(i+1))assert(Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x)<1||Math.min(a.y+a.height,b.y+b.height)-Math.max(a.y,b.y)<1,'overlap '+a.id+' '+b.id);
 }
 const count=k=>layout.filter(o=>o.line.split(' ')[0]===k).length;
 const strikers=positions.filter({has:p.locator('small').filter({hasText:/^ST(?:\s|·)/})});
 if(/^\d/.test(shape)){
  assert.equal(count('ST'),2);assert.equal(count('CB'),shape==='4-4-2'?2:3);
  assert.equal(count('RB')+count('LB'),shape==='3-5-2'?0:2);
 }
 if(shape==='empty-xi')assert.match(await room.locator('.sm-pitch').innerText(),/선발 기록 없음/);
 if(shape==='short-xi')assert.match(await room.locator('.sm-pitch').innerText(),/선발 7명/);
 const sum=room.locator('[data-sm-totals]'),snapshot=()=>sum.locator('b').allTextContents();
 const rest=await snapshot();assert.equal(rest[0],'0명');
 const side=await p.evaluate(()=>JSON.stringify([YG.data().lineup,YG.data().market,YG.scStore(YG.data()).board]));
 const stages=[];
 for(let i=0;i<Math.min(2,count('ST'));i++){
  const spot=strikers.nth(i);
  await spot.click();await pause(p);
  assert.equal(await spot.getAttribute('aria-pressed'),'true');
  const btn=room.locator('[data-sm-try]').filter({hasText:'넣기'}).first();
  await btn.waitFor();
  const k=await btn.getAttribute('data-sm-try'),rows=await score(p);
  const r=rows.find(x=>x[0]===k);assert(r,k);
  const name=await room.locator('.sm-option [data-sm-pick="'+k+'"] b').first().textContent();
  await btn.click();await pause(p);
  assert.equal(await spot.getAttribute('data-need'),'trial');
  assert((await spot.textContent()).includes(name));
  assert((await spot.textContent()).includes('추천도 '+r[2]));
  const totals=await snapshot();assert.equal(totals[0],(i+1)+'명');
  assert.match(await sum.innerText(),/주급 합계/);assert.match(await sum.innerText(),/이적료 합계/);
  assert.equal(await sum.locator('strong[data-over]').count(),2);
  assert.notEqual(totals[2],rest[2]);
  stages.push(k);
  if(i===1&&shape==='3-5-2'&&out){
   await p.setViewportSize({width:1456,height:1220});
   await room.locator('.sm-pitch').scrollIntoViewIfNeeded();
   await shot(p,'pitch-two');
  }
 }
 assert.equal(stages.length,/^\d/.test(shape)?2:1);
 if(stages.length===2){
  const id=await strikers.nth(0).getAttribute('data-sm-place');
  await room.locator('.sm-option [data-sm-pick="'+stages[0]+'"] + [data-sm-try]').click();await pause(p);
  assert.equal((await snapshot())[0],'1명');
  assert.notEqual(await room.locator('[data-sm-place="'+id+'"]').getAttribute('data-need'),'trial');
 }
 await room.locator('[data-sm-reset]').click();await pause(p);
 assert.deepEqual(await snapshot(),rest);
 assert.equal(await p.evaluate(()=>JSON.stringify([YG.data().lineup,YG.data().market,YG.scStore(YG.data()).board])),side);
 await p.evaluate(()=>YG.navGo('squad@list'));await p.locator('#view-squad').waitFor();
 await p.evaluate(()=>YG.navGo('scout@rank'));await room.locator('.sm-pitch').waitFor();
 await room.locator('[data-sm-view=map]').click();await room.locator('.sm-map').waitFor();
 console.log('PITCH',shape,'lineup',layout.map(o=>o.line.split(' ·')[0]).join(','),'trials',stages.join(','));
}
async function edges(env){
 const cases=['empty','one','jobless','career','between','live','records'];
 if(later)cases.push('3-5-2','5-3-2','4-4-2','empty-xi','short-xi');
 for(const kind of cases){
  const d=fixture(kind==='empty'?0:kind==='one'?1:78);
  // app.js retains the last club during unemployment. A missing club signals an incomplete save load.
  if(kind==='jobless')Object.assign(d,{unemployed:true,jobless:true});
  if(kind==='career')Object.assign(d,{career:'Case|2027-08-03',recent:[],matches:[],careerSeasons:[],gameDate:'2027-08-03',status:{played:0}});
  if(kind==='between')Object.assign(d,{phase:'review',seasonComplete:true,next:[],fixtures:[],gameDate:'2028-06-07'});
  if(kind==='records')for(const p of [...d.scouting,...d.scouted,...d.squad]){
   for(const f of ['apps','minutes','goals','assists','st','rating'])delete p[f];
  }
  if(kind==='empty-xi'){d.lineup=[];d.formation='';}
  if(kind==='short-xi'){d.lineup=d.lineup.slice(0,7);d.squad=d.squad.slice(0,7);}
  if(/^\d/.test(kind)){
   d.formation=kind;
   const line=kind==='3-5-2'?['D (C)','D (C)','D (C)','M (L)','M (C)','M (C)','M (C)','M (R)']:
              kind==='5-3-2'?['D (L)','D (C)','D (C)','D (C)','D (R)','M (C)','M (C)','M (C)']:
                         ['D (L)','D (C)','D (C)','D (R)','M (L)','M (C)','M (C)','M (R)'];
   d.lineup=['GK',...line,'ST (C)','ST (C)'].map((pos,i)=>({...d.squad[i],pos}));
  }
  const {p,close}=await pageFor(env,d,light,1280,800,kind==='live'?'live':'idle');
  try{
   if(kind==='jobless')await p.evaluate(()=>{YG.state.noClub={noClub:true,team:''};});
   await p.evaluate(()=>YG.navGo('scout@today'));const room=p.locator(css);
   if(kind==='jobless'){
    await p.waitForFunction(()=>/맡은 구단|소속|무직/.test(document.querySelector('#view-scout')?.innerText||''));
    const words=await p.locator('#view-scout').innerText();assert.match(words,/무직|소속|구단|스카우팅|후보/);
   }else{
    await room.waitFor();await pause(p);
    assert.equal(await p.evaluate(()=>YG.scModel(YG.data()).list.length),d.scouting.length+d.scouted.length);
    const n=await room.locator('.sm-map [data-sm-dot]').count();
    if(kind==='empty'){
     assert.equal(n,0);assert.equal(await room.locator('[data-sm-row]').count(),0);
     assert.match(await room.innerText(),/없|찾|비어|기다/);
    }else{
     if(kind==='one'){assert.equal(n,1);await tab(p,'free');
       if(compact)assert.equal(await room.locator('.sm-map').getAttribute('data-sm-map-axis'),'price');
       await tab(p,'mine');await tab(p,'rec');}
     assert(n>0);await score(p);
     if(kind==='live')assert(await p.evaluate(()=>YG.data().liveMatch.match.live));
     if(kind==='records'){
      await openFile(p,'i61001');assert.match(await room.locator('.sm-stats').innerText(),/기록 없음/);
      assert.equal(await room.locator('.sm-stats [data-smstat]').count(),0);
      assert(await room.locator('.sm-attr').isVisible());
     }
     if(later&&(/^\d/.test(kind)||kind.endsWith('-xi')))await pitch(p,kind);
    }
   }
   console.log('EDGE',kind,'ok');
  }finally{await close();}
 }
}

// S2c: the visible controls fill, clear and re-open the table. Read expected
// roles from the player file model, never from the cells under test.
function cmpData(noKeeper=false){
 const d=fixture(12),attr=v=>Object.fromEntries(keys.map(k=>[k,v]));
 for(const p of d.squad)Object.assign(p,{attrs:attr(12),contract:'2029-06-30'});
 const names=['안 하늘','이 지후','정 시온','최 노을','배 서우'];
 const players=[...d.scouted.slice(0,4),d.scouted[5]];
 const profiles=[
  [15,16,14,13,12,15], [14,11,15,12,14,10], [13,14,13,12,11,14]
 ];
 const role='Crossing Dribbling Pace Acceleration Technique Agility'.split(' ');
 for(const [i,p] of players.entries()){
  Object.assign(p,{name:names[i],pos:i===3?'GK':'AM (R)',keeper:i===3,
   age:21+i,minutes:1350,apps:16,rating:7.35-i*.11,goals:i===3?0:7-i,assists:i+3,
   wage:7200+i*375,wageText:'£'+(7200+i*375),contract:'2029-06-30',
   valueMin:'£'+(1345000+i*87000),valueMax:'£'+(1414000+i*87000),
   st:{kp:19+i,int:6+i,sv:30,svp:71},attrs:attr(11+i)});
  delete p.arng;
  if(i<3)role.forEach((key,j)=>{p.attrs[key]=profiles[i][j];});
 }
 players[0].arng={Pace:[10,15]}; // crosses 12, even though the source also has an exact value
 delete players[4].attrs;
 if(noKeeper){
  d.squad=d.squad.filter(x=>!x.keeper);
  d.lineup=d.lineup.filter(x=>!x.keeper);
 }
 return {d,ks:players.map(x=>'i'+x.id)};
}
async function cmpRead(p,ks){
 return p.evaluate(ks=>{
  const d=YG.data(),M=YG.scModel(d),slots=YG.scSlots(d),free=YG.mods.freeag,model=free.model(d,M,slots);
  return ks.map(k=>{
   const r=model.rows.find(r=>r.pl.key===k),pl=r.pl,slot=r.slot;
   const raw=slot?.st?.[0],vs=raw&&M.mine.find(x=>x.key===YG.scId(raw)||x.name===YG.cleanName(raw.name));
   return {k,name:pl.name,club:pl.club,group:slot?.group,slot:slot?.k,vs:vs?.name,team:vs?.club,
    value:r.s.v,attrs:free.attributes(d,pl,slot,vs||null),metrics:YG.mods.evidence.scMetrics(d,pl)};
  });
 },ks);
}
async function cmpFill(p,ks){
 for(const k of ks){
  await openFile(p,k);
  const add=p.locator(file+' [data-sm-compare="'+k+'"]');
  assert.equal(await add.getAttribute('aria-pressed'),'false');
  await add.click();await pause(p);
  assert.equal(await add.getAttribute('aria-pressed'),'true');
 }
 await p.locator(css+' [data-sm-showcmp]').first().click();
 await p.locator(css+' .sm-cmp .sm-scroll > table.sm-compare').waitFor();
 await pause(p);
}
async function cmpMoney(p,k){
 const q=p.locator(css+' .sm-table [data-sm-row="'+k+'"]');
 await q.waitFor();
 const money=await q.evaluate(row=>{
  const tag=row.querySelector('td:nth-last-child(2)'),r=document.createRange();
  r.selectNodeContents(tag);
  const tips=[...document.querySelectorAll('#view-scout .sm-file .sm-money b[title]')];
  return {price:tag.innerText,lines:new Set([...r.getClientRects()].filter(b=>b.width).map(b=>Math.round(b.top))).size,
   h:row.getBoundingClientRect().height,tips:tips.map(e=>[e.innerText,e.title.replace(/[,\s]/g,'')])};
 });
 console.log('MONEY',money);
 assert.equal(money.price.replace(/\s/g,''),'£1.35M~£1.41M');
 assert.equal(money.lines,1);assert(money.h<=46.5,'row height '+money.h);
 assert(money.tips.some(([text,title])=>text.replace(/\s/g,'')==='£1.35M~£1.41M'&&title.includes('1345000')&&title.includes('1414000')));
 assert(money.tips.some(([,title])=>title.includes('7200')));
}
// The FM starting XI wins over bench alternatives. The keeper is on loan
// and nearly out of contract. Both loanees arrived this week.
async function restore2d(env){
 for(const theme of ['light','dark']){
  const d=fixture(8),men=d.scouting.concat(d.scouted);
  const pos=['GK','D (R)','ST (C)','D (C)','AM (R)','DM','M (C)','AM (L)'];
  const labels=['문 가람','조 은찬','오 하늘','신 건우','배 현준','임 태호','이 지수','서 윤호'];
  const attrs=keys.concat('LongThrows Corners PenaltyTaking FreeKicks Leadership Determination NaturalFitness TendencyToPunch Eccentricity'.split(' '));
  for(const [i,x] of men.entries()){
   Object.assign(x,{name:labels[i],pos:pos[i],keeper:i===0,age:[25,24,28,19,20,21,22,23][i],
    club:d.table[1].team,clubId:71001,division:d.division,apps:17,rating:7.5-i/10,minutes:1400,
    valueMin:'£300000',valueMax:'£440000',wage:3500,wageText:'£3500',contract:'2029-06-30',
    attrs:Object.fromEntries(attrs.map(k=>[k,17-i]))});
   delete x.arng;
  }
  const starters=[d.squad[0],d.squad[1],d.squad[10]];
  d.lineup=d.squad.slice(0,11);
  const day=n=>new Date(Date.parse(d.gameDate)+n*86400000).toISOString().slice(0,10);
  // The second one is on loan: his contract is his own club's, so 임대 wins over the days left (round 13-4, as in the squad table).
  starters[0].contract=starters[1].contract=day(34);
  d.market.arrivals=starters.slice(1).map((x,i)=>({date:day(-3),loan:!i,player:x.name,name:x.name,club:d.table[2].team,pos:x.pos}));
  const {p,close}=await pageFor(env,d,'claude-classic',1456,960,'idle',theme);
  try{
   const room=p.locator(css),panel=p.locator(file),pop=p.locator('#sc-aipop');
   const row=i=>room.locator('[data-sm-row="i'+men[i].id+'"]');
   const who=i=>row(i).locator('.sm-who [data-sm-pick]');
   const order=()=>room.locator('[data-sm-row]').evaluateAll(ns=>ns.map(n=>n.dataset.smRow));
   await jump(p,'today');await pause(p);
   assert.deepEqual(await p.evaluate(()=>[document.documentElement.dataset.uiskin,document.documentElement.dataset.theme||'dark']),['claude-classic',theme]);
   assert.equal(await room.locator('[data-sm-age],[data-sm-new]').count(),0);
   const start=await order(),blocked=['i61001','i61003'];
   assert.equal(start.length,men.length);
   const expected=start.filter(k=>!blocked.includes(k)).concat(start.filter(k=>blocked.includes(k)));
   assert.notDeepEqual(start,expected,'age rule must change the order');
   await p.evaluate(async ({player,ago})=>{
    const d=YG.data(),key=k=>YG.careerKey(d,k);
    YG.saveJson(key('boardage'),{age:25,at:d.gameDate});
    YG.saveJson('yagobi.cwarn.'+d.career,{[player]:{at:d.gameDate,no:1}});
    if(!YG.mods.pool)await new Promise((ok,bad)=>YG.loadMod('pool',ok,bad));
    const pool=YG.mods.pool.load(d);
    pool.hits={'저장한 공격수|i61003':d.gameDate,'다른 조건|i61003':d.gameDate,'저장한 공격수|i61002':ago[0],'저장한 공격수|i61007':ago[1]};
    YG.saveJson(key('scpool'),pool);
    YG.renderScout(d);
   },{player:starters[0].name,ago:[day(-3),day(-8)]});
   const recent=room.locator('[data-sm-new]');
   await recent.waitFor();assert.match(await recent.innerText(),/새 후보\s*2명/);
   assert.deepEqual(await order(),expected);
   for(let i=0;i<men.length;i++){
    const age=row(i).locator('[data-sm-age]');
    assert.equal(await age.count(),men[i].age>=25?1:0,'policy '+men[i].age);
    if(men[i].age>=25)assert.match(await age.innerText(),/구단 방침\s*25세 이상/);
   }
   await who(1).click();await pause(p);
   assert.equal(await panel.getAttribute('data-sm-key'),'i61002');
   assert.equal(await panel.locator('[data-sm-age]').count(),0);
   await who(0).click();await pause(p);
   assert.equal(await panel.getAttribute('data-sm-key'),'i61001');
   assert.match(await panel.locator('[data-sm-age]').innerText(),/구단 방침\s*25세 이상/);
   await score(p);
   for(const w of [1456,1024]){
    await p.setViewportSize({width:w,height:960});await pause(p);
    await p.locator('.co-toast .co-x,.toast.cc-t>button[aria-label=닫기]').evaluateAll(ns=>ns.forEach(n=>n.click()));
    const sizes=await room.locator('[data-sm-row]').evaluateAll(ns=>ns.map(n=>{
     const rect=s=>n.querySelector('.sm-who '+s).getBoundingClientRect(),a=rect('[data-scai]'),b=rect('[data-sm-pick]');
     return [n.getBoundingClientRect().height,a.width,b.width,Math.min(a.right,b.right)-Math.max(a.left,b.left)];
    }));
    assert.equal(sizes.length,8);
    assert(sizes.every(([h,x,y,over])=>Math.abs(h-46)<.6&&x>0&&y>0&&over<1),'row or ⓘ overlap '+JSON.stringify(sizes));
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(out){
     await p.evaluate(()=>window.scrollTo(0,0));await pause(p);
     await p.screenshot({path:path.join(out,'restore-ink-'+theme+'-'+w+'-s2d.png'),animations:'disabled',fullPage:true});
    }
    console.log('RESTORE ROWS',theme,w,sizes.map(x=>x[0]).join(','));
   }
   const info=row(2).locator('[data-scai="i61003"]');
   await info.scrollIntoViewIfNeeded();await pause(p);await info.hover();await pop.waitFor();
   assert.match(await pop.locator('.sc-ai-h').innerText(),/오 하늘/);
   const values=await pop.locator('.sc-attrs p b').allTextContents();
   assert.deepEqual(values,Array(36).fill('15'));
   assert.equal(await panel.getAttribute('data-sm-key'),'i61001','ⓘ must not select');
   await info.click();await p.mouse.move(3,3);await pause(p);
   assert(await p.locator('#sc-aipop.pin').isVisible());
   await p.keyboard.press('Escape');assert(!await pop.isVisible());
   await who(2).click();await pause(p);
   assert.equal(await panel.getAttribute('data-sm-key'),'i61003');
   const icon=panel.locator('[data-scai="i61003"]');
   await icon.scrollIntoViewIfNeeded();await pause(p);await icon.click();assert(await p.locator('#sc-aipop.pin').isVisible());
   await p.mouse.click(3,3);assert(!await pop.isVisible());
   await cmpFill(p,['i61003']);
   await icon.scrollIntoViewIfNeeded();await pause(p);
   await icon.click();assert(await pop.isVisible());
   const hide=room.locator('.sm-cmp [data-sm-hide]');
   await hide.evaluate(el=>el.click());await pause(p);
   assert.equal(await hide.getAttribute('aria-pressed'),'true');
   assert(!await pop.isVisible());assert(!((await room.innerText()).includes(labels[2])));
   assert.equal(await room.locator('[data-scai]').count(),0);
   await hide.click();await pause(p);
   await room.locator('[data-sm-view=pitch]').click();
   for(const [i,tag] of ['계약 D-34','임대','새로 옴'].entries()){
    const cell=room.locator('.sm-person').filter({hasText:starters[i].name});
    const status=cell.locator('[data-sm-status]');
    assert.equal(await status.count(),1);
    assert.equal((await status.innerText()).trim(),i?tag:'만료');
    await cell.click();await pause(p);
    await who(i).click();await pause(p);
    const badge=panel.locator('h4 [data-sm-status]');
    assert.equal(await badge.count(),1);assert.equal((await badge.innerText()).trim(),tag);
    assert((await badge.evaluate(e=>e.closest('h4').innerText)).includes(starters[i].name));
    if(!i)for(const e of [badge,status])assert.match((await e.getAttribute('title'))||'',/재계약 거부/);
   }
   await recent.click();
   await p.locator('#view-scout .sq-presets').waitFor();
   assert.match(await p.locator('#view-scout .sq-presets').innerText(),/저장한 공격수/);
   console.log('RESTORE',theme,'policy 25, ⓘ hover/pin/close/hide, 3 starters, 2 search hits');
  }finally{await close();}
 }
}

async function cmpMatrix(p,rows,kind){
 const area=p.locator(css+' .sm-cmp'),table=area.locator('.sm-scroll > table.sm-compare');
 assert.equal(await area.locator('table').count(),1);
 const t=await table.evaluate(tab=>{
  const cols=[...tab.querySelectorAll('thead th[scope="col"]')],lines=[...tab.querySelectorAll('tbody tr')];
  return {heads:cols.map(h=>[h.className,h.innerText]),keys:lines.map(r=>r.dataset.smField),
   body:Object.fromEntries(lines.map(r=>[r.dataset.smField,[r.querySelector('th[scope="row"]')?.innerText,
    ...[...r.querySelectorAll('td')].map(e=>e.innerText.replace(/\s+/g,' ').trim())]]))};
 });
 const home=kind==='same',mixed=kind==='mixed',first=1+Number(home),by=t.body;
 assert.equal(t.heads.length,first+rows.length,kind+' headers');
 if(home){
  assert.equal(t.heads[1][0],'sm-starter');
  assert(rows[0].vs&&t.heads[1][1].includes(rows[0].vs));
  assert.equal(new Set(rows.map(x=>x.slot)).size,1);
 }else assert(!t.heads.some(([cls])=>cls==='sm-starter'));
 if(mixed)assert.equal(new Set(rows.map(x=>x.slot)).size,2);
 if(kind==='unknown')assert(rows[0].attrs.length&&rows[0].attrs.every(a=>!a.candidate));
 if(kind==='empty')assert(rows.every(x=>!x.vs));
 const attrs=[...new Set(rows.flatMap(r=>r.attrs.map(a=>'attr-'+a.key)))],stats=t.keys.filter(k=>k?.startsWith('stat-'));
 assert(attrs.length>0);
 assert.deepEqual(t.keys,['summary','score','shape-now','shape-other',...attrs,'minutes',...stats,'price','wage','contract','actions']);
 assert(stats.includes('stat-rating'));
 assert.equal(stats.includes('stat-svp'),rows.some(x=>x.group==='GK'));
 assert.equal(stats.includes('stat-g'),rows.some(x=>x.group==='W'));
 for(const key of t.keys){
  assert.equal(by[key].length,t.heads.length,'aligned '+key);
  assert(by[key][0],'row heading '+key);
 }
 const range=r=>!r?'모름':r[0]===r[1]?String(r[0]):r.join('~');
 for(const [i,r] of rows.entries()){
  const j=first+i,h=t.heads[j];
  assert.equal(h[0],'sm-candidate');assert(h[1].includes(r.name),h[1]+' / '+r.name);
  if(mixed)assert(r.vs&&h[1].includes('주전 · '+r.vs),h[1]);
  assert.equal(Number(by.score[j].match(/\d+/)?.[0]),r.value);
  const summary=by.summary[j];
  if(!r.vs)assert.match(summary,/주전 (?:미확인|모름)/);
  else for(const tag of ['앞섬','같음','뒤짐','아직 몰라요']){
   const n=r.attrs.filter(x=>x.verdict===tag).length;
   assert.equal(+(summary.match(new RegExp(tag+'\\s*(\\d+)'))?.[1]||0),n,tag+' '+summary);
  }
  for(const x of r.attrs){
   const cells=by['attr-'+x.key];
   assert.equal(cells[0],x.label);
   if(home)assert.equal(cells[1],range(x.starter));
   assert.equal(cells[j].replace(/\s/g,''),(range(x.candidate)+x.verdict).replace(/\s/g,''),x.key+' '+r.k);
  }
  for(const name of stats){
   const key=name.slice(5),value=r.metrics[key];
   if(key!=='rating'&&((r.group==='GK')!==(key==='svp')))assert.equal(by[name][j],'—');
   else if(value!=null){
    const label=['svp','tkp','aer'].includes(key)?Math.round(value)+'%':value.toFixed(2);
    assert.equal(by[name][j],label,key+' '+r.k);
   }
  }
  assert.equal(by.contract[j],'2029-06-30');assert.match(by.wage[j],/£/);
  if(r.k==='i61005')assert.equal(by.price[j].replace(/\s/g,''),'£1.35M~£1.41M');
  for(const key of ['add','compare'])assert.equal(await table.locator('[data-sm-'+key+'="'+r.k+'"]').count(),1);
 }
 console.log('COMPARE',kind,rows.length,t.heads.length,t.keys.length,'rows',rows.map(r=>r.slot).join('/'));
}
async function cmpAudit(p,width){
 await p.setViewportSize({width,height:960});await p.evaluate(()=>document.fonts.ready);await pause(p);
 const x=await p.locator(css+' .sm-cmp .sm-scroll').evaluate(async box=>{
  const r=e=>e.getBoundingClientRect(), t=box.querySelector('table'),
   headers=Array.from(t.querySelectorAll('tr > th:first-child')),last=t.querySelector('thead th:last-child');
  box.scrollLeft=0;
  const hs=headers.map(h=>r(h).left),right=r(last).right,dx=box.scrollWidth-box.clientWidth;
  const overflow=[document.documentElement,document.body,document.getElementById('view-scout'),box.closest('.sm'),box.closest('.sm-cmp')]
    .map(n=>n.scrollWidth-n.clientWidth);
  const sticky=headers.every(h=>getComputedStyle(h).position==='sticky');
  const fill=r(t).width/box.clientWidth,unused=r(t).right-right;
  box.scrollLeft=dx;await new Promise(done=>requestAnimationFrame(done));
  const delta=box.scrollLeft,moved=right-r(last).right;
  const drift=Math.max(...headers.map((h,i)=>Math.abs(hs[i]-r(h).left)));
  const clipped=[...t.querySelectorAll('th,td')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.innerText.slice(0,40));
  box.scrollLeft=0;
  return {dx,overflow,sticky,fill,unused,delta,moved,drift,clipped};
 });
 console.log('WIDTH',width,JSON.stringify(x));
 assert(x.overflow.every(v=>v<=1),'page overflow '+JSON.stringify(x.overflow));
 assert(x.fill>=.99&&x.unused<3,'right blank space');assert.deepEqual(x.clipped,[]);
 if(width<=1024){
  assert(x.sticky,'fixed heading cells');
  if(x.dx>1)assert(x.delta>0&&Math.abs(x.moved-x.delta)<2&&x.drift<2,'only player cells should scroll');
 }else assert(x.dx<=1,'wide table overflow '+x.dx);
 return x.dx;
}
async function cmpPrivacy(p,rows){
 const room=p.locator(css),hide=room.locator('.sm-cmp [data-sm-hide]');
 await hide.click();await pause(p);
 assert.equal(await hide.getAttribute('aria-pressed'),'true');
 assert.equal(await room.locator('.sm-duo,.sm-file,.face,img,[data-sm-pick]').count(),0);
 const all=await room.evaluate(root=>[root.textContent,...[...root.querySelectorAll('*')].flatMap(e=>
  ['title','aria-label','alt','aria-description','data-title'].map(attr=>e.getAttribute(attr)))].join(' '));
 for(const {name,club,vs,team} of rows)for(const s of [name,club,vs,team])if(s)assert(!all.includes(s),'identity leaked '+s);
 const names=await room.locator('.sm-cmp th.sm-candidate').allInnerTexts();
 assert.equal(names.length,rows.length);
 names.forEach((name,i)=>assert(name.includes('후보 '+(i+1))));
 await hide.click();await pause(p);
 assert.equal(await hide.getAttribute('aria-pressed'),'false');
 assert.equal(await room.locator('.sm-file').count(),1);
 assert.equal(await room.locator('[data-sctab="blind"]').count()>0,true);
}
async function compare2c(env,shots){
 if(shots)assert(out,'set YG_RUN for comparison pictures');
 for(const mode of shots?['light','dark']:['dark']){
  const {d,ks}=cmpData(),{p,close}=await pageFor(env,d,'claude-classic',1456,960,'idle',mode);
  try{
   await jump(p,'today');
   const area=p.locator(css+' .sm-cmp');
   assert.deepEqual(await p.evaluate(()=>[document.documentElement.dataset.uiskin,document.documentElement.dataset.theme||'dark']),['claude-classic',mode]);
   const rows=await cmpRead(p,ks);
   assert(rows.slice(0,3).every(r=>r.group==='W'&&r.vs));
   assert.equal(rows[0].attrs.find(a=>a.key==='Pace')?.verdict,'아직 몰라요');
   assert.equal(rows[0].attrs.filter(a=>a.verdict==='앞섬').length,4);
   assert.equal(rows[0].attrs.filter(a=>a.verdict==='같음').length,1);
   if(shots){
    await cmpFill(p,ks.slice(0,3));await cmpMatrix(p,rows.slice(0,3),'same');
    for(const w of [1456,1024]){
     await cmpAudit(p,w);
     await p.locator('.co-toast .co-x,.toast.cc-t>button[aria-label=닫기]').evaluateAll(nodes=>nodes.forEach(n=>n.click()));
     await area.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
     await shot(p,'compare-ink-'+mode+'-'+w);
    }
    continue;
   }
   await openFile(p,ks[0]);await cmpMoney(p,ks[0]);
   for(let n=1;n<=3;n++){
    await cmpFill(p,[ks[n-1]]);
    await cmpMatrix(p,rows.slice(0,n),'same');
    await cmpAudit(p,1456);
   }
   for(const w of [900,1024])assert(await cmpAudit(p,w)>1,'three candidates scroll within the table at '+w);
   await cmpPrivacy(p,rows.slice(0,3));
   await cmpMatrix(p,rows.slice(0,3),'same');
   const remove=k=>area.locator('[data-sm-compare="'+k+'"]').click();
   await remove(ks[2]);await cmpMatrix(p,rows.slice(0,2),'same');
   await cmpFill(p,[ks[3]]);
   const mixed=[rows[0],rows[1],rows[3]];
   await cmpMatrix(p,mixed,'mixed');await cmpAudit(p,900);
   await cmpPrivacy(p,mixed);
   await cmpMatrix(p,mixed,'mixed');
   await area.locator('[data-sm-add="'+ks[0]+'"]').click();
   await p.waitForFunction(k=>!!YG.scStore(YG.data()).board[k],ks[0]);
   await stored(p);
  }finally{await close();}
 }
 if(!shots)for(const kind of ['unknown','empty']){
  const {d,ks}=cmpData(kind==='empty'),key=ks[kind==='empty'?3:4];
  const {p,close}=await pageFor(env,d,'claude-classic',1024,960,'idle','light');
  try{
   await jump(p,'today');await cmpFill(p,[key]);
   await cmpMatrix(p,await cmpRead(p,[key]),kind);await cmpAudit(p,1024);
  }finally{await close();}
 }
}
async function rolePitch(env){
 const d=fixture(60),uniform=n=>Object.fromEntries(keys.map(k=>[k,n]));
 // The starting keeper has a long injury. The six reports separate
 // actual leadership from an overlapping interval, equality and a tie.
 for(const x of d.squad)Object.assign(x,{age:24,rating:7.5,attrs:uniform(10)});
 for(const x of d.squad.filter(x=>x.keeper)){
  x.rating=6;
  d.injuries.push({player:x.name,days:65,what:'발목'});
 }
 const keepers=[...d.scouting,...d.scouted].filter(x=>x.keeper);
 assert.equal(keepers.length,6);
 for(const x of keepers){x.attrs=uniform(10);delete x.arng;}
 keepers[0].attrs.RushingOut=19;
 keepers[1].attrs.RushingOut=14;keepers[1].arng={RushingOut:[8,20]};
 keepers[3].attrs=uniform(14);
 keepers[4].attrs.RushingOut=19;delete keepers[4].attrs.Handling;
 keepers[5].attrs.RushingOut=19;keepers[5].arng={RushingOut:[18,20]};
 const {p,close}=await pageFor(env,d);
 try{
  await jump(p,'today');
  const room=p.locator(css),hint=room.locator('.sm-file .sm-role-line');
  for(const [i,x] of keepers.entries()){
   await openFile(p,'i'+x.id);await pause(p);
   assert.equal(await room.locator('.sm-file .sm-attr-row').count()>0,true);
   if(i===0||i===5){
    assert.equal(await hint.innerText(),'스위퍼 키퍼로 쓰면 주전보다 가장 많이 앞서요.');
    assert.equal(await room.locator('.sm-file .sm-role-line + .sm-attr').count(),1);
   }else assert.equal(await hint.count(),0,'role withheld for '+x.id);
  }
  await room.locator('[data-sm-slot=""]').click();
  const first=await p.evaluate(()=>YG.urgList(YG.scSlots(YG.data())).find(s=>s.lv==='bad')?.k);
  assert.equal(first,'GK');
  const change=v=>room.locator('[data-sm-view="'+v+'"]').click();
  const place=room.locator('[data-sm-place][aria-pressed="true"] small');
  await change('pitch');assert.match(await place.innerText(),/^GK\b/);
  assert.equal(await room.locator('[data-sm-slot].sm-on').getAttribute('data-sm-slot'),first);
  await room.locator('[data-sm-slot=""]').click();await pause(p);
  assert.equal(await place.count(),0,'manual all clears urgency');
  await change('map');await room.locator('[data-sm-slot="ST"]').click();
  await change('pitch');assert.match(await place.innerText(),/^ST\b/);
  console.log('ROLE core complete, two endpoint wins, overlap, equal, tied and missing. PITCH first urgent, clear, explicit ST');
 }finally{await close();}
}

withCase(live,async env=>{
 if(group==='budget')assert.equal(stage,'s2c');
 if(stage==='s2c'&&['all','budget'].includes(group))await budget(env);
 if(group==='all'||group==='bench')await bench(env);
 if(!before){
  if(group==='all'||group==='flow')await flow(env);
  if(group==='all'||group==='themes')await themes(env);
  if(group==='all'||group==='edges')await edges(env);
  if(group==='compare'||group==='shots2c')assert.equal(stage,'s2c');
  if(stage==='s2c'&&['all','compare','shots2c'].includes(group))await compare2c(env,group==='shots2c');
  if(stage==='s2c'&&['all','compare'].includes(group))await rolePitch(env);
 }
 console.log('PASS',stage,group);
},{timeout:600000}).catch(e=>{console.error(e);process.exitCode=1;});
