// side-v1 (jacob 12-26 'A에 B의 1면만 더하기'): the slim window that follows FM's screen, and its front page.
// usage: node side_test.js <live dir> [port] [shot dir]
const { chromium } = require('playwright'); const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path');
const R=path.resolve(__dirname,'../../..')+'/',LIVE=path.resolve(process.argv[2]),PORT=+(process.argv[3]||27571),OUT=process.argv[4]?path.resolve(process.argv[4])+'/':'';if(OUT)fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let all=true;const ok=(c,t)=>{if(!c)all=false;console.log((c?'ok   ':'FAIL ')+t)};
process.on("unhandledRejection",e=>{console.log("FAILED",e);process.exit(1)});process.on("exit",()=>{try{srv.kill()}catch(e){}});let srv;
(async()=>{const RUN=fs.mkdtempSync(os.tmpdir()+'/side-');
const D=JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('scout'))),MY=D.club,opp=D.next[0].opp,ME=D.squad[11];ME.apps=38;ME.goals=17;ME.assists=6;ME.rating=7.31;ME.minutes=3210;ME.contract='2030-06-30';D.squad[19].minutes=3000;
// what the sample save does not hold: training, condition, a match with its record, our player's last games
// This panel resolves a competition against our own cup runs. The FM tab name alone isn't a run.
D.cupRuns=[{name:'FA 컵',status:'out',outStage:'8강',games:[
  {date:'2029-03-10',opp:'파랑새 시티',stage:'8강',home:false,res:'L',gf:1,ga:2}]}];
D.training={avg:7.21,improving:6,regressing:2,players:D.squad.slice(0,12).map((p,i)=>({name:p.name,rating:6.4+i*.13,sharp:60+i*3}))};
D.squad.forEach((p,i)=>{p.cond=96-(i*7)%31});
D.recent.unshift({date:'2029-04-19',comp:D.division,opp:'카디프',home:true,league:true,res:'W',gf:2,ga:1,logo:100});
const men=(n)=>D.squad.slice(0,11).map((p,i)=>({name:n?n+' '+(i+1):p.name,rating:6.3+((i*37)%19)/10,pos:p.pos}));
const REC={id:'2029-04-19|'+MY+'|카디프',date:'2029-04-19',season:D.season,comp:D.division,home:MY,away:'카디프',mineHome:true,hs:2,as:1,form:'4-2-3-1',ev:[{t:23,k:'goal',home:true,who:ME.name},{t:51,k:'goal',home:false,who:'카디프 9'},{t:84,k:'goal',home:true,who:ME.name}],hStats:{ExpectedGoals:1.84,TotalShots:15,ShotsOnTarget:6,TotalPossession:54},aStats:{ExpectedGoals:.92,TotalShots:9,ShotsOnTarget:3,TotalPossession:46},hMen:men(),aMen:men('카디프')};
const PREV=[['2028-11-02',opp,false,2,0,'W'],['2029-04-12','노리치',false,1,1,'D'],['2029-04-05','스토크',true,3,1,'W'],['2029-03-29','헐',true,0,1,'L'],['2029-03-22','밀월',true,2,0,'W'],['2029-03-15','왓포드',false,2,1,'W']];
const RECS=[REC].concat(PREV.map((m,i)=>({id:m[0]+'|x',date:m[0],season:D.season,comp:D.division,home:m[2]?MY:m[1],away:m[2]?m[1]:MY,mineHome:m[2],hs:m[2]?m[3]:m[4],as:m[2]?m[4]:m[3],form:i%3?'4-2-3-1':'4-4-2',hMen:m[2]?men():men(m[1]),aMen:m[2]?men(m[1]):men(),hStats:{},aStats:{},ev:[]})));
const LOG=RECS.map(r=>({date:r.date,opp:r.mineHome?r.away:r.home,gf:r.mineHome?r.hs:r.as,ga:r.mineHome?r.as:r.hs,home:r.mineHome,comp:r.comp,club:MY,season:r.season,lg:true})).map(m=>({...m,res:m.gf>m.ga?'W':m.gf<m.ga?'L':'D'}));
const PERF=LOG.filter(m=>m.date>'2029-03').sort((a,b)=>b.date.localeCompare(a.date)).map((m,i)=>({id:m.date+'|'+m.opp,...m,ps:D.squad.slice(0,14).map((p,k)=>({n:p.name,id:p.id,r:7.9-i*.3+k*.02,g:k===11&&i<2?2-i:0,a:k===11&&i===2?1:0,m:90}))}));
const FX=RUN+'/live.json';let day='2029-04-21';const save=()=>fs.writeFileSync(FX,JSON.stringify({...D,gameDate:day}));save();
fs.writeFileSync(RUN+'/ctl.json',JSON.stringify({mode:'idle',date:day}));
srv=cp.spawn('python3',[R+'dev/perf/mock/srv.py',''+PORT,LIVE,RUN],{stdio:'ignore',env:{...process.env,MOCK_LIVE:FX}});
const U='http://127.0.0.1:'+PORT;for(let i=0;i<40;i++){try{if((await fetch(U+'/api/version')).ok)break}catch(e){}await sleep(250)}
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:372,height:900},deviceScaleFactor:OUT?2:1});
await ctx.addInitScript(()=>{localStorage.setItem('yagobi.pop.whatsnew','off');window.__sent=[];window.chrome=window.chrome||{};window.chrome.webview={postMessage:m=>__sent.push(m),addEventListener(){}}});
let fm=null,follow=0,LM=null;
await ctx.route('**/api/version*',async r=>{const j=await(await r.fetch()).json();if(fm)j.fm=fm;r.fulfill({json:j})});
await ctx.route('**/api/fm/follow',r=>{follow++;r.fulfill({json:{ok:true}})});
ctx.setDefaultTimeout(6000);const errs=[],watch=p=>{p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error'&&/Yagobi/.test(m.text()))errs.push(m.text())})};
const p=await ctx.newPage();watch(p);
await p.goto(U+'/?mini=1&side=1');await p.waitForFunction(()=>window.YG&&YG.state&&YG.state.data&&document.querySelector('.sd'),null,{timeout:30000});
const K=await p.evaluate(()=>{const d=YG.state.data;return{m:YG.careerKey(d,'matches'),p:YG.saveKey(d,'perf'),l:Object.keys(localStorage).filter(k=>/matchlog/.test(k))[0],s:JSON.stringify(YG.perfAll(d))}});console.log('   keys',K.m,K.p,K.l);
await ctx.addInitScript(([K,L,P,M])=>{if(sessionStorage.seeded)return;sessionStorage.seeded=1;localStorage.setItem(K.m,JSON.stringify({list:M}));localStorage.setItem(K.l,JSON.stringify(L.slice().sort((a,b)=>a.date.localeCompare(b.date))));localStorage.setItem(K.p,JSON.stringify({...JSON.parse(K.s),fix592:1,snap:null,last:null,games:P}))},[K,LOG,PERF,RECS]);
await p.evaluate(()=>{YG.records.suspend();return new Promise(r=>{const q=indexedDB.deleteDatabase('yagobi-park');q.onsuccess=q.onerror=r})});   // solo-v1: this window keeps its own records now; the seed below is the only one
await p.reload();await p.waitForFunction(()=>window.YG&&YG.state&&YG.state.data&&document.querySelector('.sd'),null,{timeout:30000});await sleep(2500);
const st=()=>p.evaluate(()=>{const e=document.querySelector('.sd'),q=e.getBoundingClientRect(),bad=[...e.querySelectorAll('*')].filter(x=>x.getBoundingClientRect().right>q.right+1).map(x=>x.className||x.tagName);
  const small=[...e.querySelectorAll('*')].filter(x=>!x.closest('.face,.initials')&&[...x.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())&&parseFloat(getComputedStyle(x).fontSize)<11).length;
  return{t:e.innerText.replace(/\s+/g,' '),w:Math.round(q.width),h:Math.round(q.height),bad,small,ask:__sent.filter(m=>/^side:on/.test(m)).at(-1)}});
const see=async(v,name,wait)=>{fm=v;await sleep(wait||2200);const c=await st();if(OUT)await p.locator('.sd').screenshot({path:OUT+name+'.png'});console.log('   ',name,c.w+'x'+c.h,c.t.slice(0,900));ok(!c.bad.length&&!c.small,name+' fits '+c.bad.slice(0,4));ok(c.ask==='side:on:right:'+c.w+':'+c.h||Math.abs(+c.ask.split(':')[4]-c.h)<=1,name+' asks its size '+c.ask);ok(!/undefined|NaN|null/.test(c.t),name+' clean words');return c};
ok(follow>=1,'follows');
let c;const PART=process.env.PART,on=x=>!PART||PART===x; // PART=panels|sizes|paper|big|live runs one part (each its own port), all of them otherwise
if(on('panels')){c=await see({k:'t',t:0},'portal',3000);ok(c.t.includes('오늘 신문')&&c.t.includes(opp),'portal');
c=await see({k:'p',id:ME.id,n:ME.name},'mine');ok(/우리 선수/.test(c.t)&&/최근 3경기/.test(c.t)&&/카디프/.test(c.t),'our player');
c=await see({k:'p',id:D.squad[0].id,n:D.squad[0].name},'keeper');ok(!/골 · 도움/.test(c.t),'keeper has no goals box');
// A known name with a different FM ID must not expose another player's report.
const known=D.scouting[0];
c=await see({k:'p',id:99999,n:known.name},'namesake');
ok(/아직 본 적이 없는/.test(c.t)&&!(await p.locator('[data-sd=watch]').count()),'same name, different ID');
c=await see({k:'p',id:known.id,n:known.name},'scouted');
ok(/우리 주전과 비교/.test(c.t)&&c.t.includes(known.name),'other player');
await p.click('[data-sd=watch]');await sleep(400);
ok(/관심 목록에 넣기/.test(c.t)&&/관심 목록에 있음/.test((await st()).t)&&await p.evaluate(id=>YG.scStore(YG.state.data).board['i'+id]?.st==='watch',known.id),'watch list turns');
c=await see({k:'p',id:5,n:'Nobody Known'},'unknown');ok(/아직 본 적이 없는/.test(c.t),'unknown player');
c=await see({k:'c',id:1,n:opp},'opponent',3500);ok(/지난 맞대결/.test(c.t)&&/5일 뒤/.test(c.t),'opponent');
c=await see({k:'c',id:1,n:'레알 마드리드'},'stranger');ok(/아직 확인할 수 없어요/.test(c.t),'unknown team');
c=await see({k:'l',id:1,n:D.division},'table',4000);ok(/시즌 전망/.test(c.t),'table');
c=await see({k:'l',id:2,n:'FA 컵'},'cup');ok(/FA 컵/.test(c.t)&&/8강/.test(c.t)&&/1-2/.test(c.t)&&!/우리 리그로/.test(c.t),'cup');
c=await see({k:'m',n:MY,a:'카디프',d:'2029-04-19'},'match');ok(/2-1/.test(c.t)&&/1.84/.test(c.t)&&/골 순서/.test(c.t),'match');
c=await see({k:'t',t:2},'tactics');ok(/전술별 기록/.test(c.t),'tactics');
c=await see({k:'t',t:1},'squad');ok(/선수단/.test(c.t)&&/부상 표시 없음/.test(c.t)&&/평점이 높은 선수/.test(c.t),'squad');
{const LG=[{title:'평균 평점',rows:[{name:'Zed Leaguer',id:777001,team:'밀월',text:'7.61',mine:false}]}],r=LG[0].rows[0];await p.evaluate(L=>{const d=YG.state.data;d.stats=Object.assign({},d.stats||{},{club:d.club,league:L})},LG);c=await see({k:'p',id:r.id,n:r.name},'league-list');ok(/우리 리그/.test(c.t)&&/위 선수예요/.test(c.t),'a player only the league lists hold')}
{const P=['GK','DR','DCR','DCL','DL','DMCR','DMCL','AMR','AMC','AML','STC'],men=D.squad.slice(0,11).map((x,i)=>({name:x.name,id:x.id,ipPos:P[i],oopPos:P[i]}));let asks=0;await ctx.route('**/api/tactics/mine',r=>{asks++;r.fulfill({json:{ok:true,at:day,readAt:new Date().toISOString(),men}})});
await p.reload();await p.waitForFunction(()=>window.YG&&YG.state&&YG.state.data&&document.querySelector('.sd'),null,{timeout:30000});c=await see({k:'t',t:2},'tactics-fm',4000);ok(/4-2-3-1 지금 전술/.test(c.t),"FM's own tactic is the one called now");ok(asks>0&&asks<6,'asks FM rarely: '+asks)}
c=await see({k:'t',t:4},'training');ok(/7.21/.test(c.t),'training');
c=await see({k:'t',t:3},'scout');ok(/관심 목록/.test(c.t),'scout');
}
if(on('sizes')){ // sizes, pin, hand
await see({k:'p',id:ME.id,n:ME.name},'mine2');await p.click('[data-sd=pin]');await see({k:'t',t:4},'pinned');ok((await st()).t.includes('고정')&&(await st()).t.includes('우리 선수'),'pin holds');await p.click('[data-sd=pin]');await sleep(300);ok((await st()).t.includes('팀 훈련'),'pin off follows again');
await p.click('[data-sd=opt]');await sleep(200);if(OUT)await p.locator('.sd').screenshot({path:OUT+'settings.png'});ok((await st()).t.includes('다른 모니터')&&!(await st()).bad.length,'settings');await p.click('[data-v="place:left"]');await sleep(300);ok((await st()).ask.startsWith('side:on:left:'),'left side asked');await p.click('[data-v="place:right"]');await p.click('[data-sd=opt]');
await p.click('[data-sd=menu]');await p.click('[data-v=tactics]');await sleep(300);ok((await st()).t.includes('고른 화면'),'picked by hand');c=await see({k:'t',t:3},'after-hand');ok(/스카우트/.test(c.t),'FM moves on, so does the window');
await p.setViewportSize({width:148,height:700});await p.click('[data-v=slim]');for(const[n,v]of[['slim-mine',{k:'p',id:ME.id,n:ME.name}],['slim-opp',{k:'c',id:1,n:opp}],['slim-table',{k:'l',n:D.division}],['slim-portal',{k:'t',t:0}]])await see(v,n);
await p.click('[data-v=fold]');await sleep(300);c=await st();ok(c.w===60&&c.h===60&&c.ask==='side:on:right:60:60','folded '+c.ask);if(OUT)await p.locator('.sd').screenshot({path:OUT+'fold.png'});await p.click('.sd.fold');await sleep(300);ok((await st()).w===148,'opens as it was');await p.click('[data-v=full]');await p.setViewportSize({width:372,height:900});
}
if(on('paper')){
if(await p.evaluate(()=>fetch('/mod-sidepaper.js').then(r=>r.ok))){await see({k:'t',t:0},'portal2');await p.setViewportSize({width:1080,height:760});await p.click('[data-sd=paper]');await sleep(2500);c=await st();if(OUT)await p.screenshot({path:OUT+'paper.png'});console.log('    paper',c.w+'x'+c.h,c.t.slice(0,1500));ok(c.t.includes('오늘 할 일')&&!c.bad.length&&!c.small&&!/undefined|NaN|null/.test(c.t),'paper '+c.bad.slice(0,5)+c.small);await p.click('[data-sd=back]');await p.setViewportSize({width:372,height:900});await sleep(300)}
// the other days of the paper
let bump=0;const DAY=async(dd,name)=>{day=dd;D.version=(D.version||1)+100;save();fs.writeFileSync(RUN+'/ctl.json',JSON.stringify({mode:'idle',date:dd,bump:++bump}));await p.reload();await p.waitForFunction(()=>window.YG&&YG.state.data&&document.querySelector('.sd'));await p.evaluate(()=>YG.sideSet({size:'full'}));fm={k:'t',t:0};await sleep(3500);await p.setViewportSize({width:1080,height:760});await p.click('[data-sd=paper]');await sleep(1500);const c=await st();if(OUT)await p.locator('.sd').screenshot({path:OUT+name+'.png'});console.log('   ',name,c.h,c.t.slice(0,700));ok(!c.bad.length&&!c.small&&!/undefined|NaN|null/.test(c.t),name+' '+c.bad);// Return from the newspaper before the next case, just as the first paper check does.
await p.click('[data-sd=back]');await p.setViewportSize({width:372,height:900});await p.waitForSelector('.sd.full');ok(!(await p.locator('.sd.paper').count()),name+' returns to the panel')};
await DAY('2029-04-20','paper-after');await DAY('2029-04-25','paper-before');
}
if(on('big')){
// to the big window
await see({k:'p',id:ME.id,n:ME.name},'mine3');await p.click('[data-sd=player]');ok(await p.evaluate(()=>__sent.at(-1)==='mini:off'),'asks for the big window');
const q=await ctx.newPage();watch(q);await q.setViewportSize({width:1600,height:900});await q.goto(U+'/');await q.waitForFunction(()=>window.YG&&YG.state&&YG.state.data,null,{timeout:30000});await sleep(2500);ok(await q.evaluate(i=>YG.state.player&&YG.state.player.id==i,ME.id),'big window opens the player');ok(await q.evaluate(()=>!YG.mods.sidewin&&!localStorage.getItem('yagobi.side.go')),'side module not in the big window');
fm={k:'t',t:2};await sleep(2000);ok(await q.evaluate(()=>!document.getElementById('fmlink')),'big window ignores menu tabs');
await q.evaluate(()=>{const c=YG.sideCfg();YG.sideSet({start:'side'});sessionStorage.clear();return c});await q.evaluate(()=>{});await q.reload();await sleep(500);ok(await q.evaluate(()=>__sent.some(m=>m==='side:on:right:372:560')),'starts as the side window when asked');await q.reload();await sleep(500);ok(await q.evaluate(()=>!__sent.some(m=>/^side/.test(m))),'only once per start');
}
if(on('live')){ // the match: started in the middle of a panel, the window turns to it by itself, and back after it
await see({k:'p',id:ME.id,n:ME.name},'before-live');fs.writeFileSync(RUN+'/ctl.json',JSON.stringify({mode:'live',start:58,speed:20,t0:Date.now()/1000}));await sleep(9000);c=await see({k:'t',t:0},'live');ok(/경기/.test(c.t)&&!/undefined|NaN/.test(c.t),'live');
await p.evaluate(()=>YG.sideSet({size:'slim'}));await p.setViewportSize({width:148,height:700});await see({k:'t',t:0},'live-slim');await p.evaluate(()=>YG.sideSet({size:'full'}));await p.setViewportSize({width:372,height:900});
fs.writeFileSync(RUN+'/ctl.json',JSON.stringify({mode:'live',start:104,speed:9999,period:'FullTime',opp:'맨체스터 유나이티드',t0:Date.now()/1000,bump:8}));await sleep(6000);c=await see({k:'t',t:0},'live-end');ok(/\d-\d (승|무|패)/.test(c.t)&&!/리드|뒤짐|동점|교체를 생각/.test(c.t)&&/평점이 높은/.test(c.t),'the finished match');
fs.writeFileSync(RUN+'/ctl.json',JSON.stringify({mode:'idle',date:day,bump:9}));await sleep(9000);c=await see({k:'p',id:ME.id,n:ME.name},'after-live');ok(c.t.includes('우리 선수'),'back after the match');}
console.log('errors',errs);console.log(all&&!errs.length?'ALL OK':'FAILED');await b.close();srv.kill();process.exit(all&&!errs.length?0:1)})();
