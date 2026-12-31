'use strict';
// node dev/checks/cases/v14_three.cjs <live> [1920|1600|1280]   (YG_RUN=<folder> also writes pictures)
// First 100 days of a signing, where an older eleven is now, and candidates in two shapes.
const path=require('node:path'),assert=require('node:assert/strict');
const {withCase,club,opp}=require('./r2_mock.cjs'),{data,ready,setup}=require('./r5_fixture.cjs');
const live=process.argv[2],out=process.env.YG_RUN;
const keys='Acceleration AerialReach Aggression Agility Anticipation Balance Bravery CommandOfArea Communication Composure Concentration Crossing Decisions Dribbling Finishing FirstTouch Flair Handling Heading JumpingReach Kicking LongShots Marking OffTheBall OneOnOnes Pace Passing Positioning Reflexes Stamina Strength Tackling Teamwork Technique Vision WorkRate'.split(' ');
const attrs=v=>Object.fromEntries(keys.map((k,i)=>[k,v+i%3]));
const d=data('mid');                       // 2027-11-28
d.squad.forEach((p,i)=>{p.attrs=attrs(9+i%4);p.injured=false;});
d.injuries=[];d.issues=[];
const [a,b,c0]=[d.squad[6],d.squad[9],d.squad[5]],buy=(p,date,x={})=>({name:p.name,player:p.name,id:p.id,club:'가온 원더스',fee:'£2M',amount:2e6,date,...x});
a.rating=7.42;a.apps=11;
d.market.arrivals=[buy(a,'2027-08-12'),buy(b,'2027-10-01'),buy(c0,'2027-07-05')];   // day 108, 58, 146
const man=(id,name,pos,v,x={})=>({id,name,age:23,pos,club:'노을 로버스',clubId:71002,division:d.division,contract:'2029-06-30',wage:4000,wageText:'£4000',minutes:900,apps:12,rating:7,valueMin:'£300K',valueMax:'£400K',attrs:attrs(v),...x});
const loose=man(61003,'최 넓음','M (C)',9);loose.arng=Object.fromEntries(keys.map(k=>[k,[7,14]]));
d.scouting=[man(61001,'강 앞섬','AM (C)',15),man(61002,'서 모름','M (C)',9),loose,man(61004,'문 지킴','GK',5)];
delete d.scouting[1].attrs;d.scouted=[];d.scoutSearch=[];
const shot=async(p,n)=>{if(out)await p.screenshot({path:path.join(out,n+'.png')});};
withCase(live,async env=>{
 for(const [w,h,mode] of [[1920,1080,'dark'],[1600,900,'light'],[1280,800,'dark']].filter(x=>x[0]===+(process.argv[3]||1600))){
  const ctx=await env.context({viewport:{width:w,height:h},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);
  env.ctl({mode:'idle',date:d.gameDate,patch:d});
  await setup(p,'claude-classic');
  await p.addInitScript(m=>{localStorage.setItem('yagobi.theme',m);localStorage.setItem('yagobi.welcome','done');for(const k of ['whatsnew','program','bigmatch'])localStorage.setItem('yagobi.pop.'+k,'off');},mode);
  await p.goto(env.url);await ready(p,'claude-classic');
  const calm=()=>p.evaluate(()=>{document.querySelectorAll('.co-toast .co-x,.toast.cc-t>button').forEach(x=>x.click());});
  const over=s=>p.locator(s).evaluate(x=>x.scrollWidth-x.clientWidth);
  // ── the ledger
  await p.evaluate(()=>YG.navGo('desk@ledger'));
  const pick=async n=>{await p.locator('.lgx-page [data-lgxsel="in|'+n+'"]').click();await p.waitForTimeout(150);return p.locator('.lgx-dt').innerText();};
  await p.locator('.lgx-page').waitFor();
  let t=await pick(a.name);
  assert.match(t,/첫 100일/);assert.match(t,/108일째 기록/);assert.match(t,/빠르게 자리 잡았어요/);assert.match(t,/팀 1위/);
  assert.equal(await over('.lgx-100'),0);await calm();
  await p.locator('.lgx-100').scrollIntoViewIfNeeded();await shot(p,'ledger-'+w);
  t=await pick(b.name);assert.match(t,/58일째/);assert.match(t,/2028\.1\.9/);assert.equal(await p.locator('.lgx-prog').count(),1);await shot(p,'ledger-wait-'+w);
  t=await pick(c0.name);assert.doesNotMatch(t,/첫 100일/,'too late to know day 100');
  // ── the eleven of an older match
  await p.evaluate(({club,opp})=>{
   const Y=YG,d=Y.data(),s=Y.mcStore(d),men=d.squad.slice(0,11).map(x=>({id:x.id,name:x.name,rating:7,goals:0}));
   const old=structuredClone(men);old[2]={id:991,name:'이 떠남',rating:7.1};old[4]={id:992,name:'오 임대',rating:6.8};old[7]={id:993,name:'긴 이름을 가진 막시밀리안 페르난데스 산토스',rating:6.9};
   const m=(date,season,hMen)=>({id:[date,club,opp].join('|'),date,home:club,away:opp,hs:2,as:1,comp:d.division,season,mineHome:true,done:true,hMen,aMen:[],ev:[]});
   s.list=[m('2027-11-20',d.season,men),m('2027-03-06','2026/27',old)];
   const k=Y.careerKey(d,'legend'),g=YG_LG();
   d.youth={players:[{id:992,name:'오 임대',onLoan:true,loanClub:'모래 유나이티드'}]};
   const real=YG_LG;window.YG_LG=()=>({...real(),gnList:()=>[{k:'i991',e:{id:991,n:'이 떠남',to:'가온 원더스',now:{c:'초롱 아틀레틱'}}}]});
   Y.navGo('analysis');
  },{club,opp});
  const open=when=>p.locator('#view-analysis [data-md642=select][data-value^="'+when+'"]').click();
  await open('2027-03-06');
  const now=p.locator('#view-analysis .md-eleven');await now.waitFor().catch(async e=>{await shot(p,'fail');console.log(await p.locator('#view-analysis').innerText().catch(()=>''),await p.evaluate(()=>JSON.stringify([YG.state.view,YG.state.mcSel,YG.mcStore(YG.data()).list.length])));throw e;});
  t=await now.innerText();
  assert.match(t,/떠남 1 · 임대 1 · 우리 팀 8 · 기록 없음 1/);assert.match(t,/초롱 아틀레틱/);assert.match(t,/임대 · 모래 유나이티드/);
  assert.equal(await now.locator('.md-now').count(),11);await calm();
  await now.scrollIntoViewIfNeeded();await p.waitForTimeout(200);await shot(p,'eleven-'+w);assert.equal(await over('#view-analysis .md-eleven'),0);
  await open('2027-11-20');await p.locator('#view-analysis .md-squad').waitFor();
  assert.equal(await now.count(),0,'everyone is still here');
  // ── two shapes
  await p.evaluate(()=>YG.navGo('scout@today'));
  await p.locator('#view-scout .sm .sm-table').waitFor();
  for(const id of [61001,61002,61003]){
   await p.evaluate(id=>YG.navGo('scout@today'),id);
   const x=p.locator('#view-scout .sm-table [data-sm-compare="i'+id+'"]');
   if(!await x.count()){const q=p.locator('#view-scout [data-sm-slot=""]').first();if(await q.count())await q.click();}
   await x.first().click();await p.waitForTimeout(150);
  }
  if(!await p.locator('.sm-cmp').count())await p.locator('#view-scout [data-sm-showcmp]').first().click();
  const table=p.locator('#view-scout .sm-compare');await table.waitFor();
  const read=k=>table.locator('[data-sm-field="shape-'+k+'"] td').allInnerTexts();
  const first=await read('now'),second=await read('other');console.log(w,JSON.stringify(first),JSON.stringify(second));
  assert(first.some(x=>/앞섬 \+/.test(x)));assert(first.includes('자료 부족'));assert(first.some(x=>/아직 몰라요/.test(x)));
  await calm();await p.locator('.sm-cmp').scrollIntoViewIfNeeded();await shot(p,'compare-'+w);
  await table.locator('[data-sm-shape]').selectOption('4-4-2');await p.waitForTimeout(200);
  assert.equal(await table.locator('[data-sm-shape]').inputValue(),'4-4-2');
  assert.equal(await p.evaluate(()=>YG.scFormOf(YG.data())),'auto','the saved shape stays');
  assert.notDeepEqual(await read('other'),second);
  await p.locator('.sm-cmp [data-sm-hide]').click();
  assert.doesNotMatch((await read('now')).join(),/한 /,'blind comparison hides our names');
  // the figures of day 108 stay, whatever happens later
  const later=structuredClone(d);later.gameDate='2028-01-20';later.squad[6].apps=30;
  env.ctl({mode:'idle',date:later.gameDate,patch:later,bump:40});
  await p.waitForFunction(()=>YG.data().gameDate==='2028-01-20'&&YG_LG().byList(YG.data()).some(x=>x.b.now.a===30),null,{timeout:20000});
  const kept=await p.evaluate(()=>YG_LG().byList(YG.data()).map(x=>x.b.d100).filter(Boolean));
  assert.deepEqual(kept.map(x=>[x.a,x.day]).sort(),[[8,111],[11,108]].sort());
  assert.deepEqual(errors,[]);await ctx.close();
 }
 console.log('PASS v14_three');
},{timeout:240000}).catch(e=>{console.error(e);process.exit(1);});
