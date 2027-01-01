'use strict';
// node dev/checks/cases/pb7_two.cjs <live> [1920|1600|1280]   (YG_RUN=<folder> writes pictures, YG_MODE, YG_SKIN)
// 승격의 마지막 한 명 (동창회) and 큰 승리를 빼면 (시즌 결산 › 순위). Made-up names and numbers only.
const path=require('node:path'),assert=require('node:assert/strict');
const {withCase,club}=require('./r2_mock.cjs'),{data,ready,setup}=require('./r5_fixture.cjs'),R=require('./r8_recap.cjs');
const live=path.resolve(process.argv[2]),out=process.env.YG_RUN,skin=process.env.YG_SKIN||'claude-classic',w=+(process.argv[3]||1600),h={1920:1080,1600:900,1280:800}[w],mode=process.env.YG_MODE||(w===1600?'light':'dark');
const d=data('mid');                                              // 2027-11-28, season 2027/28
const SEA='2023/24',N='로완 펠,카이 도슨,토비 웨인,루카 모렐,제이 하트,오언 리드,샘 콜린,니코 바스,핀 게일,잭 로언,테오 마시,벤 오슬러'.split(',');
// the last of them is at the club now; the others left after 1, 2 or 3 more seasons
d.squad[3].name=N[0];d.squad[4].name=N[1];
d.careerSeasons=[{season:SEA,club,position:'1위',division:'별빛 2부',outcome:'승격'},{season:'2026/27',club,position:'3위'},{season:d.season,club,current:true,position:'1위'}];
const sea=y=>y+'/'+String(y+1).slice(2);
d.past={players:N.map((n,i)=>({id:900+i,name:n,s:[],c:Array.from({length:i<2?4:1+(i%4)},(_,k)=>[sea(2023+k),2023+k,club,1,40-i,3,2,7,null,0])}))};
const clean=s=>s.replace(/\s+/g,' ');
withCase(live,async env=>{
 const ctx=await env.context({viewport:{width:w,height:h},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(12000);
 const fits=async sel=>assert.deepEqual(await p.locator(sel).evaluate(r=>[r,...r.querySelectorAll('*')].filter(x=>x.offsetParent&&x.scrollWidth-x.clientWidth>1&&getComputedStyle(x).textOverflow!=='ellipsis'&&getComputedStyle(x).display!=='inline').map(x=>x.tagName+'.'+x.className)),[],sel);
 const small=async sel=>assert.deepEqual(await p.locator(sel).evaluate(r=>[...r.querySelectorAll('*')].filter(x=>x.offsetParent&&[...x.childNodes].some(n=>n.nodeType===3&&n.data.trim())&&parseFloat(getComputedStyle(x).fontSize)<11.9).map(x=>x.textContent.slice(0,20))),[],sel+' letters');
 const pic=async(sel,n)=>{await fits(sel);await small(sel);await p.locator(sel).evaluate(x=>x.scrollIntoView({block:'center'}));await p.waitForTimeout(200);if(out)await p.screenshot({path:path.join(out,n+'-'+w+'.png')});};
 env.ctl({mode:'idle',date:d.gameDate,patch:d,bump:w});await setup(p,skin);
 await p.addInitScript(m=>{localStorage.setItem('yagobi.theme',m);localStorage.setItem('yagobi.welcome','done');for(const k of ['whatsnew','program','bigmatch','window','review','rewind'])localStorage.setItem('yagobi.pop.'+k,'off');},mode);
 await p.goto(env.url);await ready(p,skin);await p.addStyleTag({content:'#toasts,.co-toast{display:none!important}'});
 await p.waitForFunction(()=>YG.mods.tide&&YG.loadJson(YG.careerKey(YG.data(),'tide'),null));
 // ── the record, a day at a time, on copies of the data
 const L=await p.evaluate(({SEA,N})=>{
  const Y=YG,T=Y.mods.tide,d=structuredClone(Y.data()),k=Y.careerKey(d,'lastman.'+d.club),get=()=>Y.loadJson(k,null).y[SEA],R={},say=[],real=Y.toast;Y.toast=(...a)=>say.push(a.join('|'));
  const go=(t,f)=>{d.gameDate=t;f&&f();T.tick(d);};const off=n=>{d.squad=d.squad.filter(p=>p.name!==n);};
  localStorage.removeItem(k);go('2027-11-28');R.first=get();R.said0=say.filter(x=>/마지막 한 명/.test(x)).length;
  go('2027-12-05',()=>{off(N[1]);d.market.loanedOut=[N[1]];});R.loan=!!get().o[N[1]];                       // out on loan is still ours
  go('2027-12-12',()=>{d.market.loanedOut=[];});R.wait=!!get().o[N[1]];go('2027-12-19');R.gone=get().o[N[1]];  // no move on record: believed at the second look
  const keep=d.squad;go('2027-12-26',()=>{d.squad=keep.slice(0,5).filter(p=>p.name!==N[0]);});go('2027-12-27');R.half=!!get().o[N[0]]||!!get().q[N[0]];d.squad=keep;   // a half-read squad proves nothing
  go('2028-01-10',()=>{off(N[0]);d.market.departures=[{player:N[0],date:'2028-01-08',club:'별숲',fee:'£2M'}];});R.sold=get().o[N[0]];R.s=get().s;R.say=say.filter(x=>/마지막 한 명/.test(x));
  go('2028-01-17');R.once=say.filter(x=>/마지막 한 명/.test(x)).length;
  R.html=T.last(d,SEA);
  go('2027-12-20',()=>{d.squad=structuredClone(Y.data().squad).filter(p=>p.name!==N[1]);d.market.departures=[];});R.back=[!!get().o[N[0]],get().s||''];   // an earlier save
  Y.toast=real;localStorage.removeItem(k);return R;
 },{SEA,N});
 assert.equal(L.first.w.length,11);assert(!L.first.w.some(x=>x[0]===N[11]),'the twelfth man is not counted');assert.equal(Object.keys(L.first.o).length,9);assert.deepEqual(L.first.o[N[4]],['2024-06-30',1]);assert.equal(L.said0,0);
 assert.equal(L.loan,false);assert.equal(L.wait,false);assert.deepEqual(L.gone,['2027-12-12',0]);assert.equal(L.half,false);assert.deepEqual(L.sold,['2028-01-08',0]);assert.equal(L.s,'2028-01-10');assert.equal(L.say.length,1);assert.match(L.say[0],/로완 펠이 떠났어요/);assert.equal(L.once,1);
 assert.match(L.html,/로완 펠까지 떠났어요/);assert.match(L.html,/2028년 1월/);assert.deepEqual(L.back,[false,'']);
 // ── on the page
 await p.evaluate(()=>{YG.state.cardTab='bye';YG.navGo('cards@bye');});await p.waitForTimeout(600);
 if(!await p.locator('#ti-last').count())await p.evaluate(()=>{const b=[...document.querySelectorAll('button')].find(x=>/작별/.test(x.textContent)&&x.offsetParent);b&&b.click();});
 const A=p.locator('#ti-last');await A.waitFor();assert.match(await A.innerText(),/11명 가운데 2명이 남았어요\.\s/);assert.equal(await A.locator('.ti-lr:not(.ax)').count(),11);assert.equal(await A.locator('i.in').count(),2);await pic('#ti-last','last-two');
 await p.evaluate(({SEA,N})=>{const Y=YG,k=Y.careerKey(Y.data(),'lastman.'+Y.data().club),s=Y.loadJson(k,null),D=['2027-11-20','2027-02-01','2026-08-14','2026-01-30','2025-07-02'];s.y[SEA].w.forEach((x,i)=>{s.y[SEA].o[x[0]]=s.y[SEA].o[x[0]]&&i>4?s.y[SEA].o[x[0]]:[D[i]||'2025-01-20',0];});Y.saveJson(k,s);const b=document.querySelector('#ti-last'),t=document.createElement('div');t.innerHTML=Y.mods.tide.last(Y.data(),SEA);b.replaceWith(t.firstElementChild);},{SEA,N});
 assert.match(await A.innerText(),/까지 떠났어요/);await pic('#ti-last','last-none');
 // ── the recap: 38 league games, two big ones
 const e=structuredClone(R.d);[7,20].forEach((i,k)=>{const f=e.fixtures[i],g=e.matches[i];f.gf=g.gf=7-k;f.ga=g.ga=0;f.r=g.res='W';});e.recent=e.matches.slice(-10).reverse();
 const sum=e.fixtures.reduce((n,g)=>n+g.gf,0);e.status.goalsFor=sum;e.table.find(t=>t.mine).gf=sum;
 await p.evaluate(()=>YG.saveJson(YG.careerKey(YG.data(),'matchlog'),[]));env.ctl({mode:'idle',date:e.gameDate,patch:e,bump:w+5});await p.waitForFunction(()=>YG.reviewFinal(YG.data()),null,{timeout:20000});
 for(let i=0;i<7&&await p.locator('body.ov-open,body.pm-open,.sy-sum').count();i++){await p.keyboard.press('Escape');await p.waitForTimeout(240);}
 await p.locator('#toReport').click();await p.locator('#view-review .rv-looks [data-look='+(process.env.YG_LOOK||'now')+']').first().click();
 await p.waitForTimeout(300);await p.evaluate(()=>{const b=[...document.querySelectorAll('[data-rv=table],[data-rvpage=table]')];(b.find(x=>x.offsetParent)||b[0]).click();});
 const B=p.locator('[data-yg-extra=bigwin]');await B.waitFor({timeout:20000});await p.waitForTimeout(400);
 const t=clean(await B.innerText()),rest=(sum-13)/36,F=e.fixtures.map(g=>g.gf).sort((a,b)=>a-b);
 assert(t.includes((sum/38).toFixed(2)),t);assert(t.includes(rest.toFixed(2)),t);assert(t.includes('보통 경기 '+(F[18]+F[19])/2+'골'),t);assert.match(t,/두 경기에서 13골을 몰아 넣었어요/);assert.match(t,/7–0/);await pic('[data-yg-extra=bigwin]','bigwin');
 // few games, no goals, a season without big wins
 const Z=await p.evaluate(()=>{const Y=YG,M=Y.mods.bigwin,S=Y.data(),G=Y.seasonGames,mk=a=>a.map((g,i)=>({date:'2027-08-'+String(i+1).padStart(2,'0'),opp:'가',gf:g,ga:0,lg:true,home:true})),t=a=>{Y.seasonGames=()=>mk(a);return M.html(S);},R=[t([3,2,1]),t(Array(12).fill(0)),t([2,1,2,1,2,1,2,1,2,1,2,2]),t(Array(31).fill(2)).length>0&&(S.table.find(r=>r.mine).played=12,t(Array(20).fill(2)))];Y.seasonGames=G;return R;});
 assert.equal(Z[0],'');assert.equal(Z[1],'');assert.match(Z[2],/큰 승리에 기대지 않았어요/);assert.equal(Z[3],'','more games than the table');
 assert.deepEqual(errors,[]);await ctx.close();console.log('PASS pb7_two',w,mode,skin);
},{timeout:150000}).catch(e=>{console.error(e);process.exit(1);});
