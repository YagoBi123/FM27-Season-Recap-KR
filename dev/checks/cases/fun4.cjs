'use strict';
// node dev/checks/cases/fun4.cjs <live> [1920|1600|1280]   (YG_RUN=<folder> also writes pictures)
// 우리를 울린 11명, 산 11명 대 판 11명, 돈의 족보, 감독의 눈 비서의 눈. Made-up names and numbers only.
const path=require('node:path'),assert=require('node:assert/strict');
const {withCase,club}=require('./r2_mock.cjs'),{data,ready,setup}=require('./r5_fixture.cjs');
const live=process.argv[2],out=process.env.YG_RUN;
const keys='Acceleration AerialReach Aggression Agility Anticipation Balance Bravery CommandOfArea Communication Composure Concentration Crossing Decisions Dribbling Finishing FirstTouch Flair Handling Heading JumpingReach Kicking LongShots Marking OffTheBall OneOnOnes Pace Passing Positioning Reflexes Stamina Strength Tackling Teamwork Technique Vision WorkRate'.split(' ');
const attrs=v=>Object.fromEntries(keys.map((k,i)=>[k,v+i%3]));
const d=data('mid');d.injuries=[];d.issues=[];          // 2027-11-28
d.squad.forEach((p,i)=>{p.attrs=attrs(9+i%4);p.injured=false;p.valueMin='£'+(2+i)+'M';p.valueMax='£'+(3+i)+'M';p.apps=14;p.rating=6.8+(i*7%9)/10;});
const s=d.squad,clubs=d.table.slice(1).map(t=>t.team);
const buy=(p,date,m)=>({name:p.name,player:p.name,id:p.id,club:clubs[0],fee:'£'+m+'M',amount:m*1e6,date});
d.market.arrivals=[...s.slice(0,11).map((p,i)=>buy(p,'2027-07-1'+i%9,1+i/2)),buy(s[12],'2027-08-20',4)];
const sold=['박 문지','오 오른','이 센터','정 중앙','최 왼쪽','한 날개','서 가람','윤 미드','조 측면','임 공격','막시밀리안 페르난데스'];
const codes=['GK','DR','DC','DC','DL','AMR','MC','MC','AML','STC','STC'];
d.market.departures=sold.map((n,i)=>({name:n,player:n,id:900+i,club:clubs[i%7],fee:'£'+(i===5?12:3)+'M',amount:(i===5?12:3)*1e6,date:'2027-07-0'+(1+i%8)}));
d.gone=sold.map((n,i)=>({name:n,id:900+i,to:clubs[i%7],date:d.market.departures[i].date,fee:d.market.departures[i].fee,amount:d.market.departures[i].amount,free:false,loan:false,nowClub:clubs[i%7],nowPos:codes[i],nowApps:i===10?2:12,nowGoals:i,nowRating:6.7+(i*5%8)/10,nowVmin:'£3M',nowVmax:'£4M'}));
// bought, sold on, and the money used again
d.market.arrivals.push(buy({name:'문 되팔',id:980},'2027-07-05',7),buy(s[13],'2027-08-31',8));
const resale={name:'문 되팔',player:'문 되팔',id:980,club:clubs[2],to:clubs[2],date:'2027-08-30',fee:'£14M',amount:14e6,loan:false,free:false};d.market.departures.push(resale);d.gone.push({...resale,nowClub:clubs[2],nowPos:'MC',nowApps:3,nowRating:7});
const man=(id,name,pos,v,x={})=>({id,name,age:23,pos,club:clubs[1],clubId:71002,division:d.division,contract:'2028-06-30',wage:4000,wageText:'£4000',minutes:900,apps:12,rating:7,valueMin:'£3M',valueMax:'£4M',attrs:attrs(v),...x});
d.scouting=[man(61001,'강 앞섬','AM (L)',15,{club:clubs[0]}),man(61002,'모 리시','AM (L)',14),man(61003,'도 전진','AM (L)',12),man(61004,'하 라이트','ST (C)',14,{club:clubs[0]})];
d.scouted=[];d.scoutSearch=[];
const shot=async(p,n)=>{if(out)await p.screenshot({path:path.join(out,n+'.png')});};
withCase(live,async env=>{
 for(const [w,h,mode] of [[1920,1080,'dark'],[1600,900,'light'],[1280,800,'dark']].filter(x=>!process.argv[3]||x[0]===+process.argv[3])){
  const ctx=await env.context({viewport:{width:w,height:h},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],mods=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/mod-fun4/.test(r.url()))mods.push(r.url());});p.setDefaultTimeout(9000);
  env.ctl({mode:'idle',date:d.gameDate,patch:d,bump:w});
  await setup(p,'claude-classic');
  await p.addInitScript(m=>{localStorage.setItem('yagobi.theme',m);localStorage.setItem('yagobi.welcome','done');for(const k of ['whatsnew','program','bigmatch'])localStorage.setItem('yagobi.pop.'+k,'off');},mode);
  await p.goto(env.url);await ready(p,'claude-classic');
  await p.addStyleTag({content:'#toasts,.co-toast{display:none!important}'});const calm=async()=>{};
  const fits=async sel=>assert.deepEqual(await p.locator(sel).evaluate(r=>[r,...r.querySelectorAll('.f4-kv,.f4-r,.f4-side,.f4-op,.f4-acts,.f4-cand,.f4-lk')].filter(x=>x.offsetParent&&x.scrollWidth-x.clientWidth>1).map(x=>x.className)),[],sel);
  const small=async sel=>assert.deepEqual(await p.locator(sel).evaluate(r=>[...r.querySelectorAll('*')].filter(x=>x.offsetParent&&[...x.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&parseFloat(getComputedStyle(x).fontSize)<11.9).map(x=>x.className+x.textContent)),[]);
  const pic=async(sel,n)=>{await calm();await p.locator(sel).scrollIntoViewIfNeeded();await p.waitForTimeout(150);await shot(p,n+'-'+w);};
  await p.waitForTimeout(800);assert.equal(mods.length,0,'nothing is read at the start');
  // ── 우리를 울린 11명
  const seedFoes=await p.evaluate(({club,clubs})=>{
   const Y=YG,d=Y.data(),st=Y.mcStore(d),code={};for(let i=0;i<20;i++){const c=Y.mcBitPos({slot:2**i});if(c&&!code[c])code[c]=2**i;}
   const names={GK:'요 한손',RB:'알 레비',CB:'윌 모트',LB:'히 베이',CM:'그 라임',RW:'만 호프',LW:'모 리시',ST:'하 라이트'},m=(n,pos,rating,goals=0)=>({name:n,no:9,rating,goals,assists:0,slot:code[pos]});
   const games=[];
   clubs.slice(0,4).forEach((c,ci)=>[0,1].forEach(k=>{const tail=['','솔','담','빛'][ci],men=Object.keys(names).map(pos=>m(pos==='ST'&&!ci?names.ST:pos==='LW'&&ci===1?names.LW:names[pos]+tail,pos,7.2+(ci*3+pos.length+k)%7/10,pos==='ST'?(ci?1:2+k):0));
    men.push(m('한번 본 선수'+k+ci,'CM',10));men.push({name:'벤치 선수',rating:0,goals:0,slot:0});
    const home=k===0,date='2027-0'+(8+k)+'-1'+ci;games.push({id:[date,home?club:c,home?c:club].join('|'),date,home:home?club:c,away:home?c:club,hs:1,as:2,comp:d.division,season:d.season,mineHome:home,done:true,hMen:home?[]:men,aMen:home?men:[],ev:[]});}));
   games.push({...games[0],id:'copy'});games.push({...games[1],id:'fr',date:'2027-07-01',comp:'친선 경기',hMen:games[1].hMen,aMen:games[1].aMen});
   st.list=games;localStorage.setItem('yagobi.rv.tab','foes');Y.navGo('rival');return code;
  },{club,clubs});assert(seedFoes.GK&&seedFoes.ST&&seedFoes.LW);
  const F=p.locator('#f4-foes');await F.waitFor();await p.waitForTimeout(200);
  let t=await F.innerText();
  assert.match(t,/저장된 8경기에서/);assert.match(t,/하 라이트/);assert.match(t,/2경기 5골/);assert.doesNotMatch(t,/한번 본|벤치/);
  assert.equal(await F.locator('button.f4-man').count(),11);assert.match(t,/£3M ~ £4M/);assert.match(t,/시즌 전체 평점\s*7\.00/);
  // the picked man keeps his place on the pitch in every theme
  const same=await F.evaluate(r=>{const s=r.querySelector('.f4-sel'),o=r.querySelector('.f4-man:not(.f4-sel)'),A=getComputedStyle(s),B=getComputedStyle(o);return [...A].filter(k=>A[k]!==B[k]&&!/^(left|right|top|bottom|inset|height|width|block|inline|perspective|transform-origin|grid|outline|font-w|text)/.test(k)).map(k=>k+' '+A[k]+' | '+B[k]);});
  assert.deepEqual(same,[]);
  await fits('#f4-foes');await small('#f4-foes');await pic('#f4-foes','foes');
  await F.locator('[data-f4add]').click();assert.match(await F.innerText(),/영입 후보에 있어요/);
  assert.deepEqual(await p.evaluate(()=>YG.scStore(YG.data()).board.i61004?.name),'하 라이트');
  await F.locator('[data-f4games]').click();assert.equal(await F.locator('.f4-gm').count(),2);await pic('#f4-foes','foes-goals');
  await F.locator('button.f4-man').last().click();assert.match(await F.innerText(),/스카우팅에서 아직 못 본|몸값/);
  // he signed for us: the same page tells both halves of the story
  await F.locator('button.f4-man.top').click();
  const both=await p.evaluate(()=>{const Y=YG,d=structuredClone(Y.data()),st=Y.mcStore(d),old=st.list;st.list=structuredClone(old);st.list.forEach(r=>[...r.hMen,...r.aMen].forEach(m=>{if(m.name==='하 라이트')m.pf=61004;}));st.list.unshift({...st.list[0],id:'n',hMen:[],aMen:[]});
   d.squad.push({id:61004,name:'하 라이트',apps:20,goals:12,rating:7.3,pos:'STC'});const t=document.createElement('div');t.innerHTML=Y.mods.fun4.foes(d);st.list=old;const on=t.querySelector('.f4-man.ours');return [on?.innerText||on?.textContent,t.querySelector('.f4-now')?.textContent,!!t.querySelector('[data-f4add]')];});
  assert.match(both[0]||'',/라이트/);assert.match(both[1]||'',/이제 우리 선수.*5골.*12골/);assert.equal(both[2],false);
  // ── the ledger's two pages
  await p.evaluate(()=>YG.navGo('desk@ledger'));await p.locator('.lgx-page').waitFor();
  assert.equal(await p.locator('.lgx-two').count(),1);
  await p.locator('[data-lgxv=versus]').click();const V=p.locator('#f4-versus');await V.waitFor();t=await V.innerText();
  assert.equal(await V.locator('.f4-r').count(),11);assert.match(t,/막시밀리안|기록이 모자라 빠진 선수가/);
  const sc=await V.evaluate(r=>{const n=[...r.querySelectorAll('.f4-r')].map(x=>[...x.querySelectorAll(':scope>span')].map(s=>parseFloat(s.textContent)));return{a:n.filter(x=>x[0]>x[1]).length,b:n.filter(x=>x[1]>x[0]).length,say:r.querySelector('.f4-big').innerText.match(/\d+/g).map(Number)};});
  assert.deepEqual(sc.say,[sc.a,sc.b]);await fits('#f4-versus');await small('#f4-versus');await pic('#f4-versus','versus');
  await p.locator('[data-lgxv=money]').click();const M=p.locator('#f4-money');await M.waitFor();await M.locator('[data-f4sale="out|i905"]').click();t=await M.innerText();console.log(w,t.slice(0,400).replace(/\n/g,' / '));
  assert.match(t,/날개 판 돈 £12M, 지금은 £\d/);assert.doesNotMatch(t,/모름/);await fits('#f4-money');await small('#f4-money');await pic('#f4-money','money');
  assert.equal(await M.locator('.f4-nd.s').count(),2,'the resale carries the money on');assert.equal(await M.locator('.f4-tree').evaluate(x=>new Set([...x.querySelectorAll('.f4-nd')].map(n=>n.style.left)).size),5);
  const before=await M.locator('.f4-nd.b').count();assert(before>=2);
  await M.locator('[data-f4links]').click();await pic('.f4-lk','money-links');
  const from=await M.locator('select[data-f4link]').evaluateAll(L=>{const x=L.find(s=>/날개/.test(s.selectedOptions[0].textContent));return x.dataset.f4link;});
  const map=()=>M.evaluate(()=>YG.loadJson(YG.careerKey(YG.data(),'moneytree'),null)?.l),others=await M.locator('select[data-f4link]').evaluateAll(L=>Object.fromEntries(L.map(x=>[x.dataset.f4link,x.value])));
  await M.locator('select[data-f4link="'+from+'"]').selectOption('');others[from]='';
  assert((await M.locator('.f4-nd.b').count())<before);const kept=await map();for(const k in others)assert.equal(kept[k],others[k],'only the changed line moves');assert.equal(await M.locator('select[data-f4link="'+from+'"]').inputValue(),'');
  await p.locator('[data-lgxv=versus]').click();await V.locator('[data-f4row]').first().click();assert.equal(await p.locator('.lgx-dt').count(),1,'a row opens the ledger');
  // ── 감독의 눈, 비서의 눈
  await p.evaluate(()=>YG.navGo('scout@today'));const E=p.locator('#f4-eyes');await E.waitFor();
  await pic('#f4-eyes','eyes-start');await E.locator('[data-f4open]').click();await E.locator('[data-f4slot=LW]').click();
  assert(await E.locator('[data-f4pick]').count()>=3);await pic('#f4-eyes','eyes-pick');await fits('#f4-eyes');await small('#f4-eyes');
  await E.locator('[data-f4pick=i61002]').click();t=await E.innerText();assert.match(t,/감독 모 리시 대 비서 강 앞섬/);assert.match(t,/2028\.5\.28에 열려요/);
  await E.locator('[data-f4undo]').click();assert.doesNotMatch(await E.innerText(),/에 열려요/);
  await E.locator('[data-f4open]').click();await E.locator('[data-f4slot=LW]').click();await E.locator('[data-f4pick=i61002]').click();
  const later=structuredClone(d);later.gameDate='2028-05-29';Object.assign(later.scouting[1],{apps:30,rating:7.4,valueMin:'£7M',valueMax:'£9M'});Object.assign(later.scouting[0],{apps:29,rating:6.9});
  const step=(x,b)=>{env.ctl({mode:'idle',date:x.gameDate,patch:x,bump:w+b});return p.waitForFunction(t=>YG.data().gameDate===t,x.gameDate,{timeout:20000});};
  const mid=structuredClone(later);mid.gameDate='2028-02-10';mid.scouting[1].valueMin='£5M';mid.scouting[1].valueMax='£6M';await step(mid,3);await p.waitForTimeout(500);
  await step(later,6);
  await p.waitForFunction(()=>JSON.parse(localStorage.getItem(YG.careerKey(YG.data(),'eyes'))).list[0].res==='me',null,{timeout:15000});
  const q=await p.evaluate(()=>JSON.parse(localStorage.getItem(YG.careerKey(YG.data(),'eyes'))).list[0]);
  assert.deepEqual(q.end.w,[1,1,0]);assert.deepEqual(q.end.a,[18,17]);assert.equal(q.end.h[0].length,3);
  await p.evaluate(()=>{YG.navGo('now');YG.navGo('scout@today');});await E.waitFor();await p.waitForTimeout(300);
  t=await E.innerText();assert.match(t,/1\s*대\s*0/);assert.match(t,/£3\.5M에서 £8\.0M/);await fits('#f4-eyes');await small('#f4-eyes');await pic('#f4-eyes','eyes-open');
  // no fresh record of one man: it waits, then it is a draw
  const r=await p.evaluate(()=>{const d=structuredClone(YG.data()),k=YG.careerKey(d,'eyes'),raw=localStorage.getItem(k),s=JSON.parse(raw),q=s.list[0];delete q.res;delete q.end;delete q.done;q.ai.k='i1';q.ai.id=1;
   const go=t=>{d.gameDate=t;localStorage.setItem(k,JSON.stringify(s));YG.mods.fun4.tick(d);return JSON.parse(localStorage.getItem(k)).list[0]?.res||null;};const a=[go('2028-06-10'),go('2028-08-10'),go('2027-01-01')];localStorage.setItem(k,raw);return a;});
  assert.deepEqual(r,[null,'draw',null]);
  assert.deepEqual(errors,[]);await ctx.close();console.log('ok',w);
 }
 console.log('PASS fun4');
},{timeout:400000}).catch(e=>{console.error(e);process.exit(1);});
