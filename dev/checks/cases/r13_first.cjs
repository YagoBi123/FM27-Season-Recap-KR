'use strict';
const path=require('path'),fs=require('fs'),assert=require('assert/strict');
const C=__dirname,{withCase}=require(path.join(C,'r2_mock.cjs')),fx=require(path.join(C,'r5_fixture.cjs'));
const live=path.resolve(process.argv[2]),out=process.env.YG_RUN;
withCase(live,async({context,ctl,url})=>{
 const ctx=await context({viewport:{width:1456,height:953}}),p=await ctx.newPage();p.setDefaultTimeout(18000);
 const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log('ERR',e.message)});
 let seq=0;
 async function send(d,match){
  const {matches,...patch}=d;
  ctl({mode:match?'live':'idle',match,date:d.gameDate,club:d.club,season:d.season,career:d.career,bump:++seq,patch:{...patch,rev13:seq}});
  if(seq===1)await p.goto(url);
  await p.waitForFunction(s=>window.YG?.data()?.rev13===s,seq);
 }
 async function snap(k){
  await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(730);
  const info=await p.evaluate(()=>[YG.state.view,document.querySelector('.view.on')?.id,localStorage.getItem('yagobi.welcome'),document.querySelectorAll('[data-yd]').length,document.querySelector('#v6tour')?.innerText.slice(0,20)]);
  console.log(k,JSON.stringify(info));
  if(!out)return;
  fs.writeFileSync(path.join(out,k+'.txt'),await p.locator('body').innerText());
  await p.screenshot({path:path.join(out,k+'.png')});
 }
 try{
 const d=fx.data('start');await send(d);
 await p.locator('[data-yd="go"]').waitFor();
 assert.equal(await p.evaluate(()=>localStorage.getItem('yagobi.welcome')),'show');
 if(out)await p.screenshot({path:path.join(out,'day.png')});
 await p.locator('[data-ydt="fast"]').click();
 assert.equal(await p.locator('[data-ydt="fast"]').getAttribute('aria-pressed'),'true');
 const go=p.locator('[data-yd="go"]');await go.click();await go.waitFor({state:'hidden'});
 await p.waitForFunction(()=>localStorage.getItem('yagobi.v6.tour'));await p.waitForTimeout(1650);
 await snap('home');
 const duplicate=await p.locator('#v6tour:visible').count();
 if(duplicate)await p.locator('[data-v6tourx]').click();
 const g=d.next[0],mk=(a,t)=>a.map((x,i)=>({...x,rating:6.6+i/10,cond:80,name:t?('초록 선수'+i):x.name})).slice(0,11);
 d.gameDate=g.date;const m={date:g.date,home:d.club,away:g.opp,comp:g.comp,mineHome:true,time:'13:00',period:'FirstHalf',live:true,hs:'1',as:'0',playing:'True',highlight:'True',hMen:mk(d.squad,0),aMen:mk(d.squad,1),hStats:{TotalShots:3,TotalPossession:56},aStats:{TotalShots:1,TotalPossession:44},hInc:[{type:'1',time:'12',p:d.squad[9].name}],aInc:[]};
 await send(d,m);await snap('live');
 if(await p.locator('#view-now.on').isVisible()){
   await p.getByRole('button',{name:/경기 화면 열기/}).first().click();
 }
 await p.locator('#view-game.on').waitFor();
 await send(d,{...m,time:'93:00',period:'FullTime',done:true,playing:'False'});await snap('end');
 const m1=fx.data('start');m1.gameDate='2027-08-12';m1.recent=[{...g,gf:1,ga:0,res:'W'}];
 m1.next=d.next.slice(1);m1.fixtures=m1.next;
 m1.market.arrivals=fx.data('mid').market.arrivals;m1.market.departures=[];
 m1.status={...d.status,played:1,points:3,won:1,remaining:27,goalsFor:1};
 Object.assign(m1.table[0],{played:1,won:1,points:3,gf:1,gd:1});
 Object.assign(m1.table[1],{played:1,lost:1,ga:1,gd:-1});
 await send(m1);await snap('signed');
 const fees=await p.evaluate(()=>{
   const d=YG.data(), x=d.market.arrivals[0];
   const story=alt=>YG.paperParts({...d,market:{...d.market,arrivals:[{...x,...alt}]}}).trn;
   return [document.querySelector('#toasts')?.innerText,story({}),story({free:true,fee:'자유 이적'}),story({loan:true})];
 });
 for(let i=0;i<3;i++)await p.keyboard.press('Escape');
 await p.evaluate(()=>YG.navGo('desk@ledger'));await p.locator('.lgx-lc').first().waitFor();await snap('ledger');
 const book=await p.locator('#view-desk').innerText();
 await p.evaluate(()=>YG.navGo('now'));
 const fin=fx.data('end');fin.readyForFinalReview=true;
 fin.market.arrivals=m1.market.arrivals;fin.market.departures=[];
 fin.recent=fin.matches.slice(-8).reverse();await send(fin);await p.evaluate(()=>YG.navGo('now'));await p.locator('#yg-day').waitFor();await snap('final');
 const season=await p.locator('#yg-day').innerText();
 for(let i=0;i<3;i++)await p.keyboard.press('Escape');
 await p.evaluate(()=>YG.navGo('@report'));
 await p.waitForFunction(()=>document.querySelector('#view-review')?.innerText.trim().length>15);
 await snap('review');
 console.log('first',duplicate,book.includes('공짜로'),book.includes('쓴 돈 = 번 돈'),season.match(/지난 시즌[^\\n]*/)?.[0]);
 assert.match(fees[0],/합류 · 2억/);
 assert.match(fees[1],/2억/);assert.doesNotMatch(fees[1],/공짜|자유 이적|자유 계약/);
 assert.match(fees[2],/자유 이적/);assert.match(fees[3],/임대 영입/);
 assert.match(book,/2억/);
 assert.doesNotMatch(book,/공짜로|쓴 돈 = 번 돈/);
 assert.match(book,/합계 (?:미확인|모름|아직 없음)/);
 assert(!season.includes('undefined'));assert(season.includes('지난 시즌은 별빛 리그 3위'));
 assert.equal(duplicate,0,'첫 시작 직후 옛 메뉴 안내가 다시 뜸');
 assert.deepEqual(errors,[]);
 }finally{await ctx.close();}
 console.log('errors',errors);
},{timeout:115000}).catch(e=>{console.error(e);process.exitCode=1});
