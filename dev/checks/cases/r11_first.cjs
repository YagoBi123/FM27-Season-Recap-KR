'use strict';
// node r11_first.cjs <live>. Disposable browser, isolated synthetic season, no host bridge.
// Read-only observations of the page. All UI actions are actual clicks on visible controls.
const path=require('node:path'), assert=require('node:assert/strict');
const {withCase,fixture,club,comp,other}=require('./r2_mock.cjs');
const live=path.resolve(process.argv[2]), d=fixture(), opp=d.table[5].team;
const eve='2027-08-06', date='2027-08-07', next=[
  {date,comp,opp,home:true,league:true},
  {date:'2027-08-14',comp,opp:other,home:false,league:true}
];
const zero={played:0,won:0,drawn:0,lost:0,points:0};
Object.assign(d,{
  manager:'가상 감독',gameDate:eve,clubJoined:'2027-07-01',recent:[],matches:[],seasonComplete:false,next,
  fixtures:next.map(x=>({d:x.date,o:x.opp,c:x.comp,h:x.home,l:true})),
  table:d.table.map(t=>({...t,...zero,gf:0,ga:0,gd:0})),
  status:{...zero,size:8,remaining:14,position:1,goalsFor:0,goalsAgainst:0},
  squad:d.squad.map(x=>({...x,apps:0,goals:0,assists:0,minutes:0,rating:null}))
});
d.lineup=d.squad.slice(0,11);
const pairs=[[0,5,2,1],[1,4,1,1],[2,7,0,0],[3,6,0,1]];
const table=d.table.map(t=>({...t})), roundFx=pairs.map(([h,a,hs,as])=>{
  for(const [i,gf,ga] of [[h,hs,as],[a,as,hs]]) Object.assign(table[i],{
    played:1,won:+(gf>ga),drawn:+(gf===ga),lost:+(gf<ga),points:gf>ga?3:gf===ga?1:0,gf,ga,gd:gf-ga});
  return {d:date,h:table[h].team,a:table[a].team,r:true,hs,as};
});
table.sort((a,b)=>b.points-a.points||b.gd-a.gd||b.gf-a.gf).forEach((v,i)=>v.pos=i+1);
const after={table,roundFx,formAllComps:true,status:{...d.status,played:1,won:1,remaining:13,points:3,goalsFor:2,goalsAgainst:1},
  squad:d.squad.map((x,i)=>i>11?x:{...x,apps:1,minutes:i===10?62:i===11?28:90,goals:+(i===9||i===10),assists:+(i===7||i===9)})};
const pop='.pm-dialog[open],.celebrate:not(.out),.packpop,.tw-ov,.wn-ov,.pn-ov,.modal.on,.diag-ov,#ysk-settle,#md-prog,#pl-ov,.intake-ov,#htOv,#updateBox:not([hidden]),#v6tour,[role=dialog],[aria-modal=true]';
const tag=(k,o)=>console.log(k,JSON.stringify(o));
withCase(live,async({context,ctl,url})=>{
  const ctx=await context({viewport:{width:1920,height:1080},acceptDownloads:false});
  let stage='준비', clicks=0, dismissed=0, writes=0, blocked=0, errors=0, dialogs=0, started=Date.now();
  const obstacles=[], seen=new Set();
  const emit=(k,o)=>tag(k,{stage,ms:Date.now()-started,...o});
  const issue=why=>{obstacles.push([stage,why]);emit('CHECK',{why});};
  try {
    // withCase filters all HTTP(S) to the verified loopback fixture and blocks service workers.
    if(ctx.routeWebSocket)await ctx.routeWebSocket('**/*',s=>{blocked++;return s.close();});
    ctx.on('request',req=>{if(/^https?:/.test(req.url())&&new URL(req.url()).origin!==url)blocked++;});
    const p=await ctx.newPage();
    p.setDefaultTimeout(4500);
    p.on('pageerror',e=>{errors++;emit('ERROR',{type:e.name});});
    p.on('dialog',async x=>{dialogs++;emit('DIALOG',{type:x.type()});await x.dismiss().catch(()=>{});});
    await p.route(url+'/api/infm/config*',r=>{
      if(r.request().method()!=='GET'){writes++;return r.abort();}
      return r.fulfill({json:{startFm:['board','cap','scorer'],cfg:{},cfgTag:'0'.repeat(64),txt:''}});
    });
    // Short-lived notifications can fall between checkpoints. Observe new elements
    // without changing app state, touching a profile or replacing a browser API.
    const prefix='first-notice:';
    p.on('console',m=>{const s=m.text();if(m.type()==='debug'&&s.startsWith(prefix))emit('NOTICE',JSON.parse(s.slice(prefix.length)));});
    await p.addInitScript(({pop,prefix})=>{
      window.__firstOverlap=false;
      const known=new WeakSet(), pending=new Set();
      let queued=false, count=0;
      const report=()=>{
        queued=false;
        if(document.querySelector('.sty-ov')&&document.querySelector('.pn-ov'))window.__firstOverlap=true;
        for(const e of pending){
          if(count>=50||!e.isConnected||!e.getClientRects().length||known.has(e))continue;
          const text=(e.innerText||'').replace(/\s+/g,' ').trim().slice(0,110);
          if(!text||getComputedStyle(e).visibility==='hidden')continue;
          known.add(e);count++;console.debug(prefix+JSON.stringify({id:e.id||e.className,text}));
        }
        pending.clear();
      };
      new MutationObserver(changes=>{
        if(count>=50)return;
        for(const m of changes)for(const e of m.addedNodes){
          if(e.nodeType!==1||known.has(e))continue;
          if(e.matches(pop+',.toast,.np-toast,.rr-bar,.ht-pop,[role=alert]'))pending.add(e);
        }
        if(pending.size&&!queued){queued=true;requestAnimationFrame(report);}
      }).observe(document,{subtree:true,childList:true});
    },{pop,prefix});
    const locator=s=>p.locator(s+':visible').first();
    const click=async(s,why,optional=false)=>{
      const el=locator(s);
      if(optional&&!await el.count())return false;
      try{
        const label=await el.evaluate(e=>(e.innerText||e.getAttribute('aria-label')||e.title||'').replace(/\s+/g,' ').trim().slice(0,50));
        await el.click();clicks++;emit('CLICK',{why,label});
        await p.waitForTimeout(450);return true;
      }catch(e){issue(why+' 버튼 '+e.name);return false;}
    };
    const wait=async(s,ms)=>{try{await locator(s).waitFor({timeout:ms});return true;}catch{return false;}};
    const snap=async(phase,ms=700)=>{
      await p.waitForTimeout(ms);
      const x=await p.evaluate(pop=>{
        const vis=e=>!!(e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden'&&getComputedStyle(e).opacity!=='0');
        const list=s=>[...document.querySelectorAll(s)].filter(vis);
        const txt=(e,n=140)=>(e?.innerText||'').replace(/\s+/g,' ').trim().slice(0,n);
        const view=YG.state.view,root=document.querySelector('#view-'+view);
        const windows=list(pop).filter(e=>!e.parentElement?.closest(pop)).map(e=>({
          id:e.id||e.className,label:e.getAttribute('aria-label')||'',text:txt(e,176),
          choices:[...e.querySelectorAll('button')].filter(vis).map(b=>txt(b,29)||b.title||b.getAttribute('aria-label')).slice(0,10)
        }));
        const m=YG.data().liveMatch.match;
        return {phase:null,view,time:m?.time,score:m?.live?[m.hs,m.as]:null,windows,
          alerts:list('.toast,.np-toast,.rr-bar,[role=alert]').map(e=>txt(e,85)).filter(Boolean).slice(-5),
          questions:list('#view-now [data-oq],#view-game [data-fcset="now7"],#view-game [data-fcset="auto7"]').map(e=>txt(e,60)).slice(0,6),
          chat:list('#view-game [data-fc] .fc-m').length,home:vis(root)?txt(root,145):''};
      },pop);
      x.phase=phase;
      x.windows.forEach(w=>seen.add([stage,w.id,w.label].join('/')));
      emit('VIEW',x);return x;
    };
    const clear=async()=>{
      // Never make a pledge, pay, accept permissions, change settings, or launch FM.
      for(let i=0;i<5;i++){
        let done=false;
        for(const s of ['.sty-ov .sty-skip','#htOv [data-ht="close"]','#pl-ov [data-plpopx="1"]','#md-prog [data-mpok]','.pn-ov .pn-x','.wn-ov .wn-x','.tw-ov .tw-x','.celebrate:not(.out) .cb-x','#v6tour button']){
          if(await click(s,'안내 닫기·미루기',true)){dismissed++;done=true;break;}
        }
        if(!done)break;
        const x=await snap('닫은 뒤',450);
        if(!x.windows.length)break;
      }
    };
    const idle=async(day,bump,extra={})=>{
      ctl({mode:'idle',date:day,bump,opp,comp,...extra});
      await p.waitForFunction(day=>YG.data()?.gameDate===day&&!YG.data()?.liveMatch?.match?.live,day,{timeout:19000});
    };
    const step=async(label,start,period,extra={})=>{
      stage=label;
      ctl({mode:'live',date,opp,comp,period,start,speed:1e9,t0:Date.now()/1000,bump:start,more:true,run:'first',...extra});
      const minute=start>=57?Math.min(93,start-12):start;
      await p.waitForFunction(([n,period])=>{const m=YG.data()?.liveMatch?.match;return m?.period===period&&parseInt(m.time,10)===n;},[minute,period],{timeout:19000});
    };
    stage='첫 실행';
    ctl({mode:'idle',opp,comp,date:eve});
    await p.goto(url+'/?wn=1&bm=1&md=1&pl=1',{timeout:23500});
    await p.waitForFunction(()=>window.YG?.fresh7?.()&&YG.brief&&YG.data()?.club&&document.querySelector('#yg-day [data-yd="go"]'),null,{timeout:22000});
    await wait('#yg-day [data-ydo]',4900);
    await snap('개막 전날',2100);
    const first=await p.evaluate(()=>{
      const sheet=document.querySelector('#yg-day'),b=sheet.querySelector('[data-yd="go"]').getBoundingClientRect();
      return {fresh:YG.fresh7(),played:YG.data().status.played,club:YG.data().club,players:YG.data().squad.length,
        text:sheet.innerText.replace(/\s+/g,' ').trim().slice(0,590),groups:[...sheet.querySelectorAll('h4')].map(e=>e.innerText),
        options:[...sheet.querySelectorAll('[data-ydo],[data-ydt],[data-ydz]')].map(e=>[e.dataset.ydo||e.dataset.ydt||e.dataset.ydz,e.getAttribute('aria-checked')??e.getAttribute('aria-pressed')]),
        goInViewport:b.top>=0&&b.bottom<=innerHeight,host:!!window.chrome?.webview,webdriver:navigator.webdriver};
    });
    emit('START',first);assert.equal(first.club,club);assert.equal(first.played,0);assert(!first.host);
    await clear();
    assert(await click('#yg-day [data-yd="go"]','기본으로 시작'));
    const accepted=await p.evaluate(()=>({welcome:localStorage.getItem('yagobi.welcome'),tempo:localStorage.getItem('yagobi.tempo'),
      pop:Object.fromEntries(['paper','match','round','program','bigmatch','autogame'].map(k=>[k,YG.popOn(k)]))}));
    Object.assign(accepted,await p.evaluate(()=>({participation:JSON.parse(localStorage.getItem('yagobi.fanchat')||'{}').play,
      overlayChat:YG.ovCfg?.()?.on})));
    emit('DEFAULTS',accepted);assert.equal(accepted.welcome,'done');
    if(accepted.tempo!=='fast')issue('기본 알림이 조금만이 아님');
    await snap('시작 직후',1450);await clear();
    stage='개막일';
    await idle(date,25);await snap('킥오프 전',3550);await clear();
    await snap('경기 대기',1800);await clear();
    const goLive='#view-now .gm-ban[data-go="game"]';
    assert.equal(await p.locator(goLive+':visible').count(),0);
    await step('킥오프',1,'FirstHalf');
    const kickoff=Date.now();
    await p.waitForFunction(s=>YG.state.view==='game'||document.querySelector(s)?.getClientRects().length,goLive,{timeout:1500});
    const prompt=await p.evaluate(s=>{
      if(YG.state.view!=='now')return 'auto';
      const e=document.querySelector(s);
      return e?.getClientRects().length?e.querySelector(':scope > b')?.textContent:null;
    },goLive);
    assert(['auto','경기 화면 열기'].includes(prompt));
    emit('DIRECT',{beforeAuto:prompt});
    await snap('첫 경기 신호',100);await clear();
    const automatic=await p.waitForFunction(()=>YG.state.view==='game',null,{timeout:18000}).then(()=>true,()=>false);
    emit('OPEN',{automatic,fromFirstLiveReadMs:Date.now()-kickoff});
    if(!automatic){
      issue('18초 안에 경기 중으로 자동 이동 안 됨');
      await click('#v6rooms [data-v6room="match"]','매치센터');
      if(await p.evaluate(()=>YG.state.view!=='game'))await click('#v6bar [data-v6tab="game"]','경기 중');
    }
    await snap('경기 화면',1850);
    assert.equal(await p.locator(goLive+':visible').count(),0);
    // Deliberately leaving the match must keep the manual route open.
    assert(await click('#v6rooms [data-v6room="today"]','경기 중 직접 홈으로'));
    const trigger=p.locator(goLive);
    await trigger.waitFor({state:'visible'});
    assert.equal(await trigger.count(),1);
    assert.equal(await trigger.locator(':scope > b').innerText(),'경기 화면 열기');
    assert(await trigger.evaluate(el=>{
      const score=el.querySelector('span.sbx')?.getBoundingClientRect();
      const label=el.querySelector(':scope > b').getBoundingClientRect();
      return score&&score.width>0&&label.left-score.right<40&&label.bottom<=innerHeight;
    }));
    await trigger.click();
    await p.waitForFunction(()=>YG.state.view==='game');
    assert.equal(await p.locator(goLive+':visible').count(),0);
    await step('전반 선제골',13,'FirstHalf');
    await snap('득점',900);await clear();
    await step('전반 동점',34,'FirstHalf');
    await snap('실점',900);await clear();
    await step('하프타임',45,'HalfTime');
    const ht=await wait('#htOv .ht-pop',9000);
    await snap('전반 종료');
    if(!ht)issue('하프타임 창 미확인');
    await clear();
    await step('후반 시작',60,'SecondHalf');
    await snap('재개');await clear();
    await step('후반 결승골',84,'SecondHalf');
    await snap('득점',900);await clear();
    await step('후반 89분',101,'SecondHalf');
    await snap('종료 직전');await clear();
    await step('경기 종료',105,'FullTime',{whistle:true,res:[2,1],patch:after});
    const ft=await wait('#htOv .htf',9500);
    if(!ft)issue('경기 끝 창 미확인');
    const round=ft&&await wait('#htOv [data-round7]',4200);
    await snap('종료 보고서');
    if(round)emit('ROUND',{text:(await locator('#htOv [data-round7]').innerText()).replace(/\s+/g,' ').slice(0,170)});
    await clear();
    stage='경기 후';
    await idle(date,2100000000,{res:[2,1],patch:{...after,next:next.slice(1)}});
    await p.waitForFunction(()=>YG.data()?.recent?.[0]?.gf===2,null,{timeout:14000});
    await snap('일상 복귀',900);await clear();
    await snap('뒤따르는 알림',5200);await clear();
    stage='기록 확인';
    await click('#v6rooms [data-v6room="today"]','홈');
    await snap('오늘');await clear();
    assert.equal(await p.locator(goLive+':visible').count(),0);
    await click('#v6rooms [data-v6room="match"]','매치센터');
    await click('#v6bar [data-v6tab="analysis"]','경기 분석');
    await wait('#view-analysis',6000);
    await snap('경기 분석',1700);
    const rec=await p.evaluate(({date,opp})=>{
      const y=YG,d=y.data(),v=document.querySelector('#view-analysis'),text=v?.innerText||'';
      const a=(y.state.mcS?.list||[]).filter(x=>x.date===date);
      return {view:y.state.view,hasOpponent:text.includes(opp),hasScore:/2\s*[:\-–]\s*1/.test(text),record:a.map(x=>[+x.hs,+x.as]),recent:d.recent.map(x=>[x.gf,x.ga])};
    },{date,opp});
    emit('RECORD',rec);
    if(rec.view!=='analysis'||!rec.hasOpponent)issue('분석 화면에서 상대 확인 필요');
    if(rec.record.length!==1||String(rec.record[0])!=='2,1')issue('경기 목록에서 2대1 한 건 확인 필요');
    assert.deepEqual(rec.recent,[[2,1]]);
    assert.deepEqual(rec.record,[[2,1]]);
    assert(rec.hasScore&&rec.hasOpponent&&rec.view==='analysis');
    assert.equal(await p.evaluate(()=>window.__firstOverlap),false);
    assert.equal(ht,true);assert.equal(ft,true);
    assert.equal(dialogs,0);assert.deepEqual(obstacles,[]);
    assert.equal(errors,0);assert.equal(writes,0);
  }catch(e){emit('STOP',{type:e.name,where:(e.stack||'').split('\n').filter(s=>s.includes('r11_first.cjs:')).map(s=>s.split('r11_first.cjs:').pop()).slice(0,2)});throw e;}
  finally{
    emit('SUMMARY',{clicks,dismissed,dialogs,errors,writes,blocked,observedWindowsByStage:[...seen],obstacles});
    await ctx.close();
  }
},{data:d,timeout:172000}).catch(e=>{console.error('FIRST incomplete',e.name);process.exitCode=1;});
