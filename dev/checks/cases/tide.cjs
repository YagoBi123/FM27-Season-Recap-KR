'use strict';
// node dev/checks/cases/tide.cjs <live> [1920|1600|1280]   (YG_RUN=<folder> also writes pictures, YG_MODE=light|dark, YG_SKIN)
// 유망주 50, 라이벌과 이적시장 대결, 우리 팀 주가지수. Made-up names and numbers only.
const path=require('node:path'),assert=require('node:assert/strict');
const {withCase,club}=require('./r2_mock.cjs'),{data,ready,setup}=require('./r5_fixture.cjs');
const live=process.argv[2],out=process.env.YG_RUN,skin=process.env.YG_SKIN||'claude-classic';
const d=data('mid');d.injuries=[];d.issues=[];                    // 2027-11-28
d.squad.forEach((p,i)=>{p.injured=false;p.age=20+i%9;p.valueMin='£'+(2+i%7)+'M';p.valueMax='£'+(3+i%7)+'M';});
const clubs=d.table.slice(1).map(t=>t.team);
d.rivalsFierce=[clubs[2]];
d.stats.transfers=d.table.map((t,i)=>({team:t.team,mine:!i,logo:null,spentRaw:(i?20+i*3:14)*1e6,receivedRaw:(i?4+i:6)*1e6,inCount:4,outCount:3,topSigning:i?'한 공격'+i:d.squad[8].name,topSigningRaw:(i?9+i:5.5)*1e6,topSale:'',topSaleRaw:0}));
d.market.transferBudgetRaw=6.5e6;
const last='코발 파르 상베르 도윤 디알 하겐 레뇨 콜 린스 오비'.split(' '),first='얀 디에고 루이 오마르 닐스 토마'.split(' ');
const man=(i,x={})=>({id:7000+i,name:first[i%6]+' '+last[i%10]+(i>=30?' '+(i-29):''),age:17+i%5,pos:['ST (C)','M (C)','AM (L)','D (C)','GK'][i%5],club:clubs[i%7],clubId:null,nation:'한국',minutes:700+i*10,apps:11,rating:6.8+(i%6)/10,valueMin:'£'+(9000-i*140)+'K',valueMax:'£'+(9800-i*140)+'K',lvl:1,lg:d.division,...x});
d.scouting=Array.from({length:58},(_,i)=>man(i));d.scouted=[];d.scoutSearch=[];
const shot=async(p,n)=>{if(out)await p.screenshot({path:path.join(out,n+'.png')});};
withCase(live,async env=>{
 for(const [w,h,m0] of [[1920,1080,'dark'],[1600,900,'light'],[1280,800,'dark']].filter(x=>x[0]===+(process.argv[3]||1600))){
  const mode=process.env.YG_MODE||m0,ctx=await env.context({viewport:{width:w,height:h},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],reads=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/mod-tide/.test(r.url()))reads.push(r.url());});p.setDefaultTimeout(9000);
  env.ctl({mode:'idle',date:d.gameDate,patch:d,bump:w});
  await setup(p,skin);
  await p.addInitScript(m=>{localStorage.setItem('yagobi.theme',m);localStorage.setItem('yagobi.welcome','done');for(const k of ['whatsnew','program','bigmatch','window','review','rewind'])localStorage.setItem('yagobi.pop.'+k,'off');},mode);
  await p.goto(env.url);await ready(p,skin);
  await p.addStyleTag({content:'#toasts,.co-toast{display:none!important}'});
  const store=k=>p.evaluate(k=>YG.loadJson(YG.careerKey(YG.data(),k),null),k);
  const fits=async sel=>assert.deepEqual(await p.locator(sel).evaluate(r=>[r,...r.querySelectorAll('.ti-kv,.ti-r,.ti-score,.ti-two,.ti-slope,.ti-chips,.ti-now')].filter(x=>x.offsetParent&&x.scrollWidth-x.clientWidth>1).map(x=>x.className)),[],sel);
  const small=async sel=>assert.deepEqual(await p.locator(sel).evaluate(r=>[...r.querySelectorAll('*')].filter(x=>x.offsetParent&&[...x.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&parseFloat(getComputedStyle(x).fontSize)<11.9).map(x=>x.className+x.textContent)),[]);
  const pic=async(sel,n)=>{await fits(sel);await small(sel);await p.locator(sel).scrollIntoViewIfNeeded();await p.waitForTimeout(150);await shot(p,n+'-'+w);};
  // the first day: one row of the index, no list yet, the day to wake up again
  await p.waitForFunction(()=>YG.loadJson(YG.careerKey(YG.data(),'tide'),null));
  let q=await store('tide');assert.equal(q.n,'2027-12-01');assert.equal(q.c,club);assert.equal(reads.length,1);
  assert.equal((await store('sqindex.'+club)).s.length,1);assert.equal(await store('young50'),null);assert.equal(await store('winduel'),null,'no window is open');
  await p.reload();await ready(p,skin);await p.waitForTimeout(700);assert.equal(reads.length,1,'nothing is read again on a quiet day');await p.addStyleTag({content:'#toasts,.co-toast{display:none!important}'});
  // ── 유망주 50 before any list
  await p.evaluate(()=>YG.navGo('scout@young'));const A=p.locator('#ti-young');await A.waitFor();
  let t=await A.innerText();assert.match(t,/지금 순위/);assert.equal(await A.locator('.ti-50 .ti-m').count(),50);assert.match(t,/발표 전이라/);await pic('#ti-young','young-live');
  assert.equal(await p.locator('[data-sctab=young]').first().innerText(),'유망주 50');
  // ── the logic, a day at a time, on copies of the data
  const L=await p.evaluate(({clubs,club})=>{
   const Y=YG,T=Y.mods.tide,d=structuredClone(Y.data()),K=k=>Y.careerKey(d,k),get=k=>Y.loadJson(K(k),null),R={};
   const at=(t,f)=>{d.gameDate=t;f&&f();T.tick(d);};
   ['tide','young50','winduel','sqindex.'+club].forEach(k=>localStorage.removeItem(K(k)));
   const val=(p,v)=>{p.valueMin=p.valueMax='£'+Math.round(v)+'K';},v=d.squad.map((p,i)=>(3+i%7)*1000),set=k=>d.squad.forEach((p,i)=>val(p,v[i]*k));
   // the window: summer 2027, closing 1 September
   d.gameDate='2027-08-20';d.phase='season';set(1);at('2027-08-20');R.w1=get('winduel').w[0];
   d.stats.transfers[0].topSigningRaw=5.5e6;at('2027-09-03');R.w2=get('winduel').w[0];
   d.stats.transfers.forEach(t=>{t.spentRaw=t.receivedRaw=0;});at('2027-09-09');R.w3=get('winduel').w[0].t;   // FM started counting again
   // the index: 10% up for everyone, then a man sold and one bought, then an injury week
   at('2027-09-16');const i0=get('sqindex.'+club).s.at(-1)[1];
   set(1.1);at('2027-09-23');R.up=get('sqindex.'+club).s.at(-1)[1]/i0;
   const gone=d.squad.splice(5,1)[0];d.squad.push({id:9001,name:'새 얼굴',age:24,pos:'ST (C)',valueMin:'£90M',valueMax:'£90M'});
   at('2027-09-25');R.early=get('sqindex.'+club).s.at(-1)[0];at('2027-09-30');R.trade=get('sqindex.'+club).s.at(-1)[1]/i0;
   d.squad.pop();d.squad.splice(5,0,gone);at('2027-10-07');const i1=get('sqindex.'+club).s.at(-1)[1];
   d.squad[6].injured=true;val(d.squad[6],v[6]*.4);at('2027-10-14');R.hurt=get('sqindex.'+club).s.at(-1);R.down=R.hurt[1]/i1;
   d.squad.forEach(p=>{p.valueMin=p.valueMax=p.valueMax.replace('£','₩').replace('K','00K');});at('2027-10-21');R.won=get('sqindex.'+club).s.at(-1)[1]/R.hurt[1];   // another currency is not a rise
   R.wake=get('tide').n;
   at('2027-10-10');R.back=get('sqindex.'+club).s.at(-1)[0];                    // an earlier save
   return R;
  },{clubs,club});
  assert.equal(L.w1.id,'2027-S');assert.equal(L.w1.tb.length,8);assert.equal(L.w2.t,'2027-09-03');assert.equal(L.w3,'2027-09-03','an emptied counter does not wipe the window');
  assert(Math.abs(L.up-1.1)<.002,L.up);assert.equal(L.early,'2027-09-23');assert(Math.abs(L.trade-1.1)<.002,'buying and selling do not move it');
  assert(L.down<.99);assert.equal(typeof L.hurt[3],'string');assert(Math.abs(L.won-1)<1e-6);assert.equal(L.wake,'2027-10-28');assert.equal(L.back,'2027-10-07');
  // ── years of records for the pictures
  const S=await p.evaluate(({club,clubs,men})=>{
   const Y=YG,T=Y.mods.tide,real=Y.data(),d=structuredClone(real),K=k=>Y.careerKey(d,k),get=k=>Y.loadJson(K(k),null),R={};
   ['tide','young50','winduel','sqindex.'+club].forEach(k=>localStorage.removeItem(K(k)));
   const go=(t,f)=>{d.gameDate=t;f&&f();T.tick(d);};
   d.stats.transfers.forEach((t,i)=>{t.spentRaw=(i?20+i*3:14)*1e6;t.receivedRaw=(i?4+i:6)*1e6;});
   // three Decembers ago: the same men three years younger and cheaper
   d.scouting=men.map((m,i)=>({...m,age:m.age-1}));
   go('2024-12-02');R.first=get('young50').l[0];R.n1=get('tide').n;
   d.scouting=d.scouting.slice(0,12);go('2025-11-30');go('2025-12-01');R.short=get('young50').l.length;
   d.scouting=men;go('2025-12-05');R.second=get('young50').l.length;R.h=get('young50').l[0].h;
   Y.saveJson(K('young50'),{v:1,l:get('young50').l});
   // the summer window and the season's end
   d.season='2027/28';d.gameDate='2027-08-28';T.tick(d);
   d.gameDate='2028-05-10';d.seasonComplete=true;d.stats.transfers=[];d.squad[8].rating=7.31;d.squad[8].apps=30;
   d.scouting=[{...men[0],id:7999,name:'한 공격3',club:clubs[2],age:27,rating:6.62,apps:22}];T.tick(d);R.end=get('winduel').w.at(-1);
   return R;
  },{club,clubs,men:d.scouting});
  assert.equal(S.first.y,2024);assert.equal(S.first.m.length,50);assert(S.first.b>6e6);assert.equal(S.n1<='2024-12-09',true);
  assert.equal(S.short,1,'too few men: it waits');assert.equal(S.second,2);assert.equal(S.h['2025'].filter(Boolean).length>40,true);
  assert.equal(S.end.end.p[club][0],1);assert.equal(S.end.end.r[club],7.31);assert.equal(S.end.end.r[clubs[2]],6.62);
  // ── 유망주 50, three years later: one we missed, two who came, some never seen again
  const now=structuredClone(d);now.gameDate='2027-11-28';
  now.scouting=d.scouting.map((m,i)=>i===25?{...m,valueMin:'£44M',valueMax:'£48M',rating:7.4,club:clubs[4]}:i===17?{...m,valueMin:'£20M',valueMax:'£22M'}:{...m,valueMin:'£'+(2+i*7%19)+'M',valueMax:'£'+(3+i*7%19)+'M',age:m.age+2}).filter((m,i)=>i%6!==2&&![3,11].includes(i));
  Object.assign(now.squad[9],{id:7003,name:d.scouting[3].name,valueMin:'£27M',valueMax:'£29M'});Object.assign(now.squad[10],{id:7011,name:d.scouting[11].name,valueMin:'£12M',valueMax:'£14M'});
  await p.evaluate(()=>{const Y=YG,k=Y.careerKey(Y.data(),'scpool'),s=Y.loadJson(k,null);if(s){for(const q in s.p){const n=+q.slice(1)-7000;if(n%6===2)delete s.p[q];}Y.saveJson(k,s);}});
  env.ctl({mode:'idle',date:now.gameDate,patch:now,bump:w+7});await p.waitForFunction(()=>YG.data().squad[9].id===7003,null,{timeout:20000});
  await p.evaluate(()=>{YG.navGo('now');YG.navGo('scout@young');});await A.waitFor();await p.waitForTimeout(500);
  t=await A.innerText();
  assert.match(t,/2024, 3년 뒤/);assert.match(t,/놓친 선수/);assert.match(t,/예산 안에 있던 \d+위였는데 3년 만에 1위가 됐어요/);assert.match(t,/소식 없음/);assert.match(t,/그때 우리 이적 예산/);assert.match(t,/우리 팀/);
  assert(await A.locator('.ti-slope .ti-m').count()<=24);await pic('#ti-young','young');
  await A.locator('.ti-slope .ti-m.gold').first().click();assert.match(await A.locator('aside').innerText(),/우리 선수/);
  await A.locator('summary').click();assert.equal(await A.locator('.ti-50 .ti-m').count(),50);await A.locator('[data-tiyr="2025"]').click();assert.match(await A.innerText(),/2025, 2년 뒤/);
  // ── the duel in the ledger
  await p.evaluate(()=>YG.navGo('desk@ledger'));await p.locator('.lgx-page').waitFor();await p.locator('[data-lgxv=duel]').click();const D=p.locator('#ti-duel');await D.waitFor();
  // the saved end of season is later than today: it has not happened in this save
  await p.evaluate(()=>{const Y=YG,k=Y.careerKey(Y.data(),'winduel'),s=Y.loadJson(k);s.w.forEach(w=>{w.t='2027-09-03';if(w.end)w.end.t='2027-11-01';});Y.saveJson(k,s);YG.navGo('desk@ledger');});
  await p.locator('[data-lgxv=book]').click();await p.locator('[data-lgxv=duel]').click();await D.waitFor();
  t=await D.innerText();assert.match(t,/시즌 끝 판정/);assert.match(t,/평점 7\.31/);assert.match(t,/평점 6\.62/);assert.match(t,/뒤집었어요|더 좋았어요/);assert.equal(await D.locator('.ti-chips [data-tiriv].on').innerText(),clubs[2],'the real rival comes first');await pic('#ti-duel','duel');
  const big=(await D.locator('.ti-big').innerText()).match(/\d+/g).map(Number);assert.deepEqual(big,[await D.locator('.ti-r .a.w').count(),await D.locator('.ti-r .b.w').count()]);
  await D.locator('[data-tipart=dl]').click();assert.match(await D.innerText(),/가장 비싼 영입/);
  await D.locator('[data-tirivs]').selectOption({index:1});assert.notEqual(await D.locator('.ti-chips [data-tiriv].on').innerText(),clubs[2]);
  // inside 이적시장 결산
  await p.evaluate(()=>{const Y=YG,d=Y.data();Y.loadMod('winreport',()=>Y.mods.winreport.open(d,{id:'2027-S',name:'2027 여름',club:d.club,season:d.season,closedAt:'2027-09-02',grade:['A','좋은 장사','싸게 샀어요'],buys:[],sells:[{name:'서 가람',id:1,key:'fair',fee:'£6M',club:'가온 원더스',date:'2027-08-15',lo:5e6,hi:7e6,mid:6e6,ratio:1}]}));});
  const X=p.locator('#ti-box');await X.waitFor();await p.waitForTimeout(200);assert.match(await X.innerText(),/라이벌과 대결/);await pic('#ti-box','report');assert.equal(await p.locator('.tw-box').evaluate(x=>x.scrollWidth-x.clientWidth),0);await p.keyboard.press('Escape');
  // ── the index
  await p.locator('[data-lgxv=index]').click();const I=p.locator('#ti-index');await I.waitFor();
  await p.evaluate(()=>{const Y=YG,d=Y.data(),k=Y.careerKey(d,'sqindex.'+d.club),V=[100,101,103,102,105,109,113,117,118,110,108,111,113,112,116,119,122.3],s=V.map((v,i)=>[new Date(Date.UTC(2027,7,8+7*i)).toISOString().slice(0,10),v,Math.round(v*754e3)]);s[9].push(d.squad[6].name);
   const m=(t,f)=>[t,Object.fromEntries(d.squad.slice(0,12).map((p,i)=>['i'+p.id,[Math.round(4e6*f(i)),p.name]]))];
   Y.saveJson(k,{v:1,u:'£',s,m:[m('2027-10-31',()=>1),m('2027-11-28',i=>1+(6-i)/40)],j:[],q:[['2027/28','2027-08-08']]});});
  await p.locator('[data-lgxv=book]').click();await p.locator('[data-lgxv=index]').click();await I.waitFor();
  t=await I.innerText();assert.match(t,/122\.3/);assert.match(t,/한 달 새 \+9\.3|한 달 새 \+\d/);assert.match(t,/부상/);assert.match(t,/가장 크게 떨어진 건 10월 둘째 주/);assert.match(t,/끌어올린 선수/);await pic('#ti-index','index');
  for(const r of ['m3','all']){await I.locator('[data-tirg='+r+']').click();await fits('#ti-index');}
  // two labels never lie on each other
  assert.equal(await I.evaluate(r=>{const b=[...r.querySelectorAll('.ti-lb')].map(x=>x.getBoundingClientRect());let n=0;b.forEach((x,i)=>b.slice(i+1).forEach(y=>{if(x.left<y.right&&y.left<x.right&&x.top<y.bottom&&y.top<x.bottom)n++;}));return n;}),0);
  assert.deepEqual(errors,[]);await ctx.close();console.log('ok',w,mode,skin);
 }
 console.log('PASS tide');
},{timeout:240000}).catch(e=>{console.error(e);process.exit(1);});
