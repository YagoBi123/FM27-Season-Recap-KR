'use strict';
// node dev/checks/cases/rc8_two.cjs <live> [1920|1600|1280]   (YG_RUN=<folder> writes pictures, YG_MODE, YG_SKIN)
// 상대를 맞춰 본 전술 성적 (전술 연구실 › 써 본 전술 성적) and 직전 버전으로 돌아가기 (설정 › 기본). Made-up names and numbers only.
const path=require('node:path'),assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs'),{data,ready,setup}=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]),out=process.env.YG_RUN,skin=process.env.YG_SKIN||'claude-classic',w=+(process.argv[3]||1600),h={1920:1080,1600:900,1280:800}[w],mode=process.env.YG_MODE||(w===1600?'light':'dark');
const d=data('mid'),n=d.table.length,k=Math.round(n/3);
Object.assign(d,{gameDate:'2027-12-20',recent:[],matches:[]});d.table.forEach((t,i)=>{t.pos=i+1;t.mine=t.team===d.club;});
const fields='Acceleration AerialReach Aggression Agility Anticipation Balance Bravery CommandOfArea Communication Composure Concentration Crossing Decisions Dribbling Finishing FirstTouch Flair Handling Heading JumpingReach Kicking LongShots Marking Movement OneOnOnes Pace Passing Positioning Reflexes RushingOut Stamina Strength Tackling Teamwork Technique Throwing Vision WorkRate'.split(' ');
d.squad.forEach((p,i)=>{p.attrs=Object.fromEntries(fields.map((f,j)=>[f,9+(i*3+j*5)%9]));});
const third=i=>{const a=d.table.filter((t,x)=>!t.mine&&(x<k?0:x<n-k?1:2)===i).map(t=>t.team);return a;};
let day=0;const games=(f,plan)=>plan.flatMap(([i,c,x])=>Array.from({length:c},(_,j)=>{const opp=i<0?'먼 나라 FC':third(i)[j%third(i).length],mine=(day+j)%2===0,date=new Date(Date.UTC(2027,7,1+3*day++)).toISOString().slice(0,10);
 const a={ExpectedGoals:1.2+x},b={ExpectedGoals:1.2};return {id:date+opp,date,home:mine?d.club:opp,away:mine?opp:d.club,hs:1,as:1,mineHome:mine,form:f,shape:f,comp:i<0?'별빛컵':d.division,season:d.season,done:true,ev:[],hStats:mine?a:b,aStats:mine?b:a};}));
const mix=(a,b)=>{day=0;return [...games('4-2-3-1',a),...games('4-3-3',b)].reverse();};
const flip=mix([[0,2,-.6],[1,4,.2],[2,8,1],[-1,1,.1]],[[0,7,-.2],[1,5,.5],[2,2,1.2]]);
withCase(live,async env=>{
 const ctx=await env.context({viewport:{width:w,height:h},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
 const fits=async sel=>assert.deepEqual(await p.locator(sel).evaluate(r=>[r,...r.querySelectorAll('*')].filter(x=>x.offsetParent&&x.scrollWidth-x.clientWidth>1&&getComputedStyle(x).textOverflow!=='ellipsis'&&getComputedStyle(x).display!=='inline').map(x=>x.tagName+'.'+x.className)),[],sel);
 const small=async sel=>assert.deepEqual(await p.locator(sel).evaluate(r=>[...r.querySelectorAll('*')].filter(x=>x.offsetParent&&[...x.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&parseFloat(getComputedStyle(x).fontSize)<11.9).map(x=>x.textContent.slice(0,20))),[],sel+' letters');
 const pic=async(sel,n)=>{await fits(sel);await small(sel);await p.locator(sel).evaluate(x=>x.scrollIntoView({block:'center'}));await p.waitForTimeout(250);if(out)await p.screenshot({path:path.join(out,n+'-'+w+'-'+skin+'.png')});};
 env.ctl({mode:'idle',date:d.gameDate,patch:d,bump:w});await setup(p,skin);
 await p.addInitScript(m=>{localStorage.setItem('yagobi.theme',m);localStorage.setItem('yagobi.welcome','done');localStorage.setItem('yagobi.tl.pg','rec');for(const k of ['whatsnew','program','bigmatch','window','review','rewind'])localStorage.setItem('yagobi.pop.'+k,'off');},mode);
 await p.goto(env.url);await ready(p,skin);await p.addStyleTag({content:'#toasts,.co-toast{display:none!important}'});
 const put=async L=>{await p.evaluate(async L=>{const Y=YG,x=Y.data(),s=Y.mcStore(x);s.list=L;Y.saveJson(Y.careerKey(x,'matches'),s);await Y.records.flush();Y.state.data={...x};Y.navGo('home');Y.navGo('tactic');},L);await p.locator('#view-tactic [data-tlminec]').waitFor();const b=p.locator('#view-tactic .tl-mseg .on');await b.evaluate(b=>b.click());await p.waitForTimeout(250);};
 const card=p.locator('#view-tactic [data-tlminec]'),E=card.locator('[data-tleven]'),txt=async l=>(await l.innerText()).replace(/\s+/g,' ');
 await put(flip);
 assert.match(await txt(card.locator('.tl-evs')),/4-2-3-1이 좋아 보인 건 약한 팀을 더 많이 만나서예요\. 비슷한 상대끼리 보면 4-3-3이 더 좋아요\. 비교 보기/);if(out)await pic('#view-tactic .tl-evs','even-line');
 await card.locator('.tl-evs [data-tlminev]').click();await E.waitFor();
 let t=await txt(E);assert.equal(await E.locator('.tl-evc').count(),2);assert.match(t,/그냥 평균 ?\+0\.5\d 상대를 맞춘 평균 ?\+0\.20/);assert.match(t,/상대를 맞춘 평균 ?\+0\.50/);assert.match(t,/우리 리그에 없는 상대와 한 1경기는 뺐어요/);
 assert.match(await E.locator('.best').innerText(),/4-3-3/);await pic('#view-tactic [data-tleven]','even');
 // the recommendation's points stay as they were (plain average)
 await put(mix([[0,3,.2],[2,3,1]],[[0,3,.2],[2,3,1]]));assert.match(await txt(E),/4-2-3-1과 4-3-3은 거의 같아요/);assert.equal(await E.locator('.best').count(),0);
 await put(mix([[0,3,.9],[2,3,1]],[[0,3,.2],[2,3,.3]]));assert.match(await txt(E),/비슷한 상대끼리 봐도 4-2-3-1이 4-3-3보다 더 좋아요/);
 await put(mix([[0,5,.2]],[[2,5,1]]));assert.match(await txt(E),/아직 적어요/);assert.equal(await E.locator('.best').count(),0);await pic('#view-tactic [data-tleven]','even-wait');
 await put(mix([[0,5,.2],[1,3,1]],[[2,2,1]]));assert.equal(await E.count(),0,'two games are no shape yet');
 // ── 설정
 await p.evaluate(()=>{const real=window.chrome||{};window.__sent=[];window.chrome=Object.assign(real,{webview:{postMessage:m=>__sent.push(m),addEventListener(){}}});window.__yagobiAuto={on:true,hot:true};YG.openSettings('basic');});
 await p.locator('.ns-ov').waitFor();assert.equal(await p.locator('[data-nsback]').count(),0,'nothing to go back to: no row');
 await p.evaluate(()=>{document.querySelector('.ns-ov').remove();window.__yagobiAuto.back={to:'7.11.1',from:'7.12.0'};YG.openSettings('basic');});
 await p.locator('.st-ov .sv-nav button',{hasText:/^\s*기본\s*$/}).click();const B=p.locator('[data-nsback]');await B.waitFor();assert.equal(await p.locator('.st-card:has([data-nsback]) [data-nsauto]').count(),1,'beside 자동 업데이트');assert.match(await txt(B),/^v7\.11\.1로 돌아가기$/);await pic('.st-opt:has([data-nsback])','back');
 await B.locator('button').click();t=await txt(B);assert.match(t,/v7\.12\.0만 건너뛰고/);assert.equal((await p.evaluate(()=>__sent.filter(m=>m==='back:go').length)),0,'asks first');await pic('.st-opt:has([data-nsback])','back-ask');
 await B.locator('[data-nsbk=no]').click();assert.match(await txt(B),/^v7\.11\.1로 돌아가기$/);await B.locator('button').click();await B.locator('[data-nsbk=go]').click();await B.locator('[data-nsbk=go]').evaluate(b=>b.click());
 assert.equal(await p.evaluate(()=>__sent.filter(m=>m==='back:go').length),1);await p.evaluate(()=>yagobiBack(false));assert.match(await txt(B),/시작하지 못했어요/);assert(await B.locator('[data-nsbk=go]').isEnabled());
 await B.locator('[data-nsbk=go]').click();await p.evaluate(()=>yagobiBack(true));assert.match(await txt(B),/설치 창을 열었어요/);
 assert.deepEqual(errors,[]);await ctx.close();console.log('PASS rc8_two',w,mode,skin);
},{timeout:150000}).catch(e=>{console.error(e);process.exit(1);});
