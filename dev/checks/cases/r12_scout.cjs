'use strict';
// node dev/checks/cases/r12_scout.cjs <live> before|s1|s2|s2b|s3 [bench|flow|themes|edges]
// The only remote origin is the ephemeral loopback server owned by withCase.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const testRoot=fs.existsSync(path.join(__dirname,'r2_mock.cjs'))?__dirname:path.resolve('dev/checks/cases');
const {withCase}=require(path.join(testRoot,'r2_mock.cjs'));
const {data,ready,setup}=require(path.join(testRoot,'r5_fixture.cjs'));
const [live,stage='s1',group='all']=process.argv.slice(2),before=stage==='before',out=process.env.YG_RUN;
assert(['before','s1','s2','s2b','s3'].includes(stage));assert(['all','bench','flow','themes','edges'].includes(group));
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
async function pageFor(env,d,skin=light,width=1280,height=800,mode='idle'){
 const ctx=await env.context({viewport:{width,height},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(16000);
 try{
  env.ctl({mode,date:d.gameDate,patch:d,bump:12,start:13,speed:1e8,t0:Date.now()/1000});
  await setup(p,skin);
  const men=d.scouting.concat(d.scouted);
  await p.addInitScript(({career,dt,a,b})=>{
   const save=(k,v)=>localStorage.setItem('yagobi.'+k+'.'+career,JSON.stringify(v));
   localStorage.setItem('yagobi.welcome','done');
   for(const k of ['whatsnew','program','bigmatch'])localStorage.setItem('yagobi.pop.'+k,'off');
   if(career==='Case|2027-08-03')return;
   if(a)save('scout',{board:{['i'+a.id]:{st:'talk',pr:2,name:a.name,t:dt,own:1,memo:'왼발 확인 후 연락'}},snaps:{},roles:{}});
   if(b)save('follow',{v:1,p:{['i'+b.id]:{n:b.name,lvl:'norm',id:b.id,c:b.club,cid:b.clubId,pos:b.pos,t0:dt}},c:{},last:{p:{},c:{}},log:[]});
   save('scsearch',[{name:'저장한 공격수',q:{pos:'ST',t:{},c:{},vmax:1200000,wmax:9000,nat:''}}]);
  },{career:d.career,dt:d.gameDate,a:men[0],b:men[8]});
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

const css='#view-scout .sm[data-sm-list]',file=css+' .sm-file',later=stage!=='s1'&&stage!=='before',compact=stage==='s2b'||stage==='s3';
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
 const desc=n=>n.tagName.toLowerCase()+Array.from(n.classList).map(c=>'.'+c).join('');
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
withCase(live,async env=>{
 if(group==='all'||group==='bench')await bench(env);
 if(!before){
  if(group==='all'||group==='flow')await flow(env);
  if(group==='all'||group==='themes')await themes(env);
  if(group==='all'||group==='edges')await edges(env);
 }
 console.log('PASS',stage,group);
},{timeout:600000}).catch(e=>{console.error(e);process.exitCode=1;});
