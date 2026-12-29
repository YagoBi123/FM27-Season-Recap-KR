'use strict';
// Real page, one profile, two legs against each of five synthetic opponents.
const path=require('node:path'),assert=require('node:assert/strict');
const {withCase,fixture,comp,club}=require('./r2_mock.cjs');
const live=path.resolve(process.argv[2]), fresh=process.argv[3]!=='old', data=fixture();
const date=(i,j=0)=>new Date(Date.UTC(2028,2,5+i*7+j)).toISOString().slice(0,10);
const table=data.table.slice(0,6), schedule=Array.from({length:10},(_,i)=>({
 date:date(i),comp,home:i<5,league:true,opp:table[1+i%5].team
}));
function season(n){
 const rows=table.map((r,i)=>({...r,played:n,won:i?0:n,lost:i?Math.floor(n/5)+(i<=n%5?1:0):0}));
 for(const [i,r] of rows.entries()){
   r.drawn=n-r.won-r.lost;r.points=r.won*3+r.drawn;
   r.gf=n+r.won;r.ga=n+r.lost;r.gd=r.gf-r.ga;
 }
 return {table:rows,status:{...data.status,...rows[0],remaining:10-n,size:6,goalsFor:2*n,goalsAgainst:n},
  squad:data.squad.map((p,i)=>({...p,apps:n,goals:i===9||i===10?n:0})),seasonComplete:n===10, recent:schedule.slice(0,n).reverse().map(g=>({...g,gf:2,ga:1,res:'W'})),next:schedule.slice(n)};
}
withCase(live,async({context,ctl,url})=>{
 const ctx=await context({viewport:{width:1600,height:960}}),p=await ctx.newPage(), errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(16000);
 await p.clock.install();
 await p.addInitScript(fresh=>{
  let seed=834; Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
  if(!fresh)for(const [k,v] of Object.entries({'v6.tour':'1',whatsnew:'9.9.9',uiskin:'claude-white',tempo:'fast'}))localStorage.setItem('yagobi.'+k,v);
  window.chrome=window.chrome||{};window.chrome.webview={postMessage(){},addEventListener(){}};
  window.trail8=[];
  const seen=new WeakSet();
  new MutationObserver(mm=>{
   for(const m of mm)for(const e of m.addedNodes)if(e.nodeType===1&&!seen.has(e)&&e.matches('.toast,.ht-pop,.celebrate,[role=dialog],.np-toast,.rr-ov')){
     seen.add(e);trail8.push([e.className,(e.textContent||'').replace(/\s+/g,' ').slice(0,120)]);
   }
  }).observe(document,{childList:true,subtree:true});
 },fresh);
 await ctx.route('**/api/live*', async r=>{
   const response=await r.fetch(),d=await response.json();
   if(d.lastMatch?.mineHome===false&&d.recent?.[0])Object.assign(d.recent[0],{home:false,gf:2,ga:1,res:'W'});
   await r.fulfill({response,json:d});
 });
 let bump=0;
 const stage=(i,day,start,post=false)=>{
  const {opp,home}=schedule[i],ft=start===105,n=i+Number(ft||post);
  const patch=season(n);if(ft||post)patch.recent.shift();
  ctl({date:day,bump:++bump,mode:start?'live':'idle',away:!home,opp,comp,t0:Date.now()/1000,speed:1e8,
   start,more:true,whistle:ft,period:ft||post?'FullTime':start?'FirstHalf':undefined,res:ft||post?(home?[2,1]:[1,2]):null,patch});
 };
 async function report(tag){
  await p.waitForTimeout(470);
  const row=await p.evaluate(()=>{
   const d=YG.data(), M=YG.mods,c=YG.ybx_?.C?.(), key=k=>YG.loadJson(YG.careerKey(d,k),null);
   const query=s=>Array.from(document.querySelectorAll(s)).filter(x=>x.offsetWidth).map(x=>x.innerText.trim().replace(/\s+/g,' '));
   const msgs=c?.msgs||[], decode=s=>{const t=document.createElement('div');t.innerHTML=s;return t.textContent.slice(-85);};
   return {career:d.career,day:d.gameDate,view:YG.state.view,rows:M.recq?.rows(d).length,log:key('oneq')?.log?.length,
    dec:M.decide?.read(d,d.season).events.map(x=>[x.kind,x.after.length]),
    home:query('#view-now .oq-copy'),paper:query('#view-now [data-npopen]'),chat:[c?.id,msgs.length,msgs.filter(x=>x.sys).map(x=>decode(x.html)).slice(-4)],
    news:key('paperarc')?.list?.length,events:trail8.splice(0),summary:query('#view-now h3').slice(0,10)};
  });console.log(tag,JSON.stringify(row));return row;
 }
 stage(0,date(0,-1),0);await p.goto(url+'/?wn=1&bm=1');
 await p.waitForFunction(()=>window.YG?.state.data?.club&&YG.mods.paper);

 if(fresh){
   await p.waitForFunction(()=>localStorage.getItem('yagobi.v6.tour'));
   await p.waitForTimeout(5800);
   assert.equal(await p.locator('.bm-ov,.sty-ov').count(),0);
   await p.locator('#yg-day [data-yd=go]').click();
   assert(await p.evaluate(()=>YG.fresh7()));
 }
 await p.evaluate(t=>{
  const d=YG.data(),k=YG.careerKey(d,'tactic');
  YG.saveJson(k,{...YG.loadJson(k,{}),chg:[{d:t,club:d.club,to:'전방 압박'}]});
 },date(0,-1));
 const rows=[];
 for(let i=0;i<10;i++){
  if(i){
   stage(i,date(i,-1),0);
   await p.waitForFunction(t=>YG.data().gameDate===t,date(i,-1));
  }
  for(let j=0;j<6&&await p.locator('.tw-ov,.sty-ov,.celebrate,.sy-sum, #htOv').count();j++){
   await p.keyboard.press('Escape');await p.waitForTimeout(260);
  }
  await p.evaluate(()=>YG.navGo('now'));
  await p.waitForFunction(()=>YG.state.view==='now');
  const r=await report('eve'+(i+1));rows.push(r);
  stage(i,date(i),5);
  await p.waitForFunction(t=>YG.data().gameDate===t&&YG.data().liveMatch?.match?.period==='FirstHalf',date(i));
  // Join the board on its first live input, without opening the lab first.
  // Home must not have to ask for the model on behalf of the live board.
  if ([0,4,9].includes(i)) {
    await p.evaluate(async()=>{
      const y=YG;
      if(!y.said7)await new Promise((ok,fail)=>y.loadMod('relay',ok,fail));
      const d=y.data();y.said7.tick(d);y.said7.card(d.liveMatch.match,d);
    });
    await p.waitForFunction(()=>YG.mods.decide&&YG.mods.recq);
    if(i){
      const card=await p.evaluate(()=>{const d=YG.data();return YG.said7.card(d.liveMatch.match,d);});
      console.log('board',i+1,card);
      assert.equal(card?.key,'decide');
      assert(card.main.includes((i+1)+'번째 경기'));
    }
  }
  await p.waitForTimeout(800);
  stage(i,date(i),105);
  await p.waitForFunction(t=>YG.data().lastMatch?.date===t&&YG.data().liveMatch.match.done,date(i));
  await p.waitForTimeout(1100);stage(i,date(i),0,true);
  await p.waitForFunction(()=>!YG.data().liveMatch.match.live);
  await p.waitForTimeout(1450);
  if(i===0||i===4||i===9)await p.clock.fastForward(300000);
  const end=await report('ft'+(i+1));
  assert.equal(end.rows,i+1);
  assert.equal(end.career,rows[0].career);assert.equal(r.news,i+1);
  assert(!end.chat[2].some(t=>/^🏁 경기 종료.*\d-\d/.test(t)));
  assert(!end.events.some(([c,t])=>/np-toast/.test(c)&&/전 \d-\d/.test(t)));
  assert(!end.events.some(([c,t])=>/cc-t/.test(c)&&/전 \d-\d (승리예요|패배…|무승부예요)/.test(t)));
  assert(!end.events.some(([c,t])=>/cc-t/.test(c)&&/전 (승리예요|패배…|무승부예요)/.test(t)));
  if(i===9)assert.equal(end.log,7);
 }
 console.log('errors',errors);assert.deepEqual(errors,[]);
 assert.equal(rows[4].dec[0][1],4);assert.equal(rows[9].dec[0][1],9);
 assert(rows[4].home[0].includes('5경기'));assert(rows[9].home[0].includes('10경기'));
 assert(rows.some(x=>x.home.length));assert(rows.every(x=>x.home.length<=1));
 if(fresh)assert(rows.every(x=>!x.events.some(([c])=>/np-toast/.test(c))));
 console.log('PASS season',fresh);
},{data,timeout:267000}).catch(e=>{console.error(e);process.exitCode=1;});
