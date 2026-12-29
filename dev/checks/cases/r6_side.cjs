// node dev/checks/cases/r6_side.cjs <live> [shot-dir]
// Synthetic data only. The page and all of its modules run against the nonce-bound loopback mock.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const { withCase, fixture, club, opp } = require('./r2_mock.cjs');
const live = path.resolve(process.argv[2]), out = process.argv[3] || process.env.YG_RUN;
const issues = [];
function check(label, ok, evidence) {
  if (!ok) issues.push(label);
  console.log(ok ? 'PASS' : 'FAIL', label, evidence ?? '');
}
function relay() {
  const history = Array.from({length:600}, (_, i) => ({
    date:new Date(Date.UTC(2013,0,1+7*i)).toISOString().slice(0,10), home:true, gf:1, ga:i%3?1:0,
    ev:[{t:43,us:true}].concat(i%3?[{t:87,us:false}]:[])
  }));
  const Y = {mods:{recq:{rows:()=>history}},state:{},cleanName:String,mcMinute:m=>parseInt(m.time,10)+1,
    mcIncKind:t=>t==='1'?'goal':'',spoilSc:m=>m,diag:(k,e)=>{throw e;}};
  const context = vm.createContext({YG:Y,localStorage:{getItem(){return null;},removeItem(){},setItem(){}},
    document:{addEventListener(){},getElementById(){return true;}}, addEventListener(){}});
  context.window=context;
  vm.runInContext(fs.readFileSync(path.join(live,'mod-relay.js'),'utf8'),context);
  const m = {home:club, away:opp, date:'2027-11-10', hs:1, as:0, time:'63:40', mineHome:true, live:true,
    period:'SecondHalf', hInc:[], aInc:[]};
  const d = {career:'샘',club,gameDate:m.date,liveMatch:{match:m}};
  function card(){Y.said7.tick(d);return Y.said7.card(m,d);}
  const early = card();
  check('63분에 골 시각이 비어 있으면 60분 차이 보류',!early,early?.main);
  m.hInc=[{type:'1',time:'62'}];
  check('62분 골이 나중에 들어와도 60분 리드로 세지 않음',!card());
  m.gcRun='2';m.hInc[0].time='59';
  const yes=card();
  check('59분 골로 확인되면 600경기 표본 유지',yes?.main==='600경기 200승 400무 0패',yes?.main);
  d.career='달';m.hInc=[];m.time='60:00';
  check('새 세이브, 정각 점수는 그대로',card()?.main==='600경기 200승 400무 0패');
  // Same match key and playback run in two saves. The second has no winning streak.
  context.YG_COH=()=>({cleanName:String,lastName:String,mcId:g=>[g.date,g.home,g.away].join('|'),
    recordMatches:v=>v.log,isFriendlyComp:()=>false,diag:Y.diag});
  const streak=v=>Y.relay.cards(v,m,true,15,0,0,{}).find(c=>c.key==='streak')?.main;
  const games=history.slice(-15).map((r,i)=>({...r,res:i<12?'L':'W'}));
  const old=streak({...d,log:games}), fresh=streak({...d,career:'신규',log:[]});
  check('같은 대진의 새 세이브에 이전 4연승 도전 없음',old==='이기면 4연승' && !fresh,{old,fresh});
}
async function run(){
  relay();
  const data=fixture();
  data.recent=[];data.injuries=[];data.squad[1].injured=true;
  await withCase(live, async ({context,url})=>{
    const ctx=await context({viewport:{width:372,height:860}});
    await ctx.addInitScript(()=>{
      localStorage.setItem('yagobi.pop.whatsnew','off');
      window.__sent=[];window.chrome=window.chrome||{};
      window.chrome.webview={postMessage:m=>__sent.push(m),addEventListener(){}};
    });
    ctx.setDefaultTimeout(12000);
    const page=await ctx.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('console',e=>{if(e.type()==='error' && /Yagobi side/.test(e.text()))errors.push(e.text());});
    async function shot(sel,name){
      await page.mouse.move(5,730);
      if(!out)return;
      fs.mkdirSync(out,{recursive:true});
      await page.locator(sel).screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
    }
    await page.goto(url+'/?mini=1&side=1');
    await page.waitForSelector('.sd [data-sd=paper]');
    async function redraw(fn){
      await page.evaluate(fn);
      await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
    }
    async function paper(name){
      await page.setViewportSize({width:1080,height:760});
      await page.click('[data-sd=paper]');await page.waitForSelector('.sd.paper .sp');
      await shot('.sp',name);
      return page.locator('.sp').innerText();
    }
    async function back(){
      await page.click('[data-sd=back]');await page.setViewportSize({width:372,height:860});
    }
    await redraw(()=>{
      const d=YG.state.data; d.squad[1].injured=true;d.injuries=[];
      d.table=[{team:d.club,mine:true,pos:4,points:17,played:9}];
      d.status={position:4,played:9,points:17};
      d.next=[{date:'2027-12-12',opp:'달무리',home:false}];d.recent=[];
    });
    const rank=await paper('side-paper');
    check('일부만 있는 표의 4위는 선두가 아님',/4위/.test(rank) && !/선두/.test(rank),rank.slice(0,160));
    check('부상자가 있는데 전원 출전 단정 금지',!/모두 뛸 수|다친 선수가 없어요/.test(rank) && /민준|부상 1명/.test(await page.locator('.sp-notes').innerText()));
    check('다음 경기 중복 없음',rank.split('달무리').length===2);
    await back();
    await redraw(()=>{YG.state.data.gameDate=null;});
    const unknown=await paper('side-undated');
    check('기준일이 없으면 오늘 경기로 단정 금지',!/(오늘 경기|오늘 달무리|NaN|undefined)/.test(unknown) && await page.locator('.sp-d b').innerText()!=='오늘');
    await back();
    await redraw(()=>{
      const d=YG.state.data;d.gameDate='2027-10-20';
      d.xiSrc='fm';
      d.squad=[{name:'강진',injured:true,cond:42},{name:'원진',cond:79}];
      d.lineup=[{name:'원진'}];
    });
    const panel=async key=>{await page.click('[data-sd=menu]');await page.click('[data-sd=hand][data-v='+key+']');};
    await panel('match');
    check('지난 경기 없음 안내',/아직.*경기|경기.*없어요/.test(await page.locator('.sd .sd-say').innerText()));
    await panel('tactics');
    await shot('.sd','side-lineup');
    const txt=await page.locator('.sd').innerText();
    check('ID 두 개가 비어 있어도 다른 선수와 일치시키지 않음',txt.includes('원진') && !txt.includes('강진'),txt);
    await page.click('[data-sd=pin]');
    await page.mouse.move(5,730);
    await redraw(()=>{
      const d=YG.state.data;
      d.liveMatch={match:{home:d.club,away:'달무리',live:true,mineHome:true,date:d.gameDate,time:'62:30',period:'SecondHalf',hs:0,as:0,hMen:[]}};
    });
    await shot('.sd','side-live');
    check('경기 중 동작할 수 없는 고정·메뉴 없음',!await page.locator('.sd [data-sd=pin]:enabled,.sd [data-sd=menu]:enabled').count());
    check('경기 중 빈 체력은 미확인',!/크게 지친 선수는 아직 없어요/.test(await page.locator('.sd').innerText()));
    await redraw(()=>{YG.state.data.liveMatch={};});
    check('경기 종료 후 전술 고정 유지',!!await page.locator('[data-sd=pin][aria-pressed=true]').count());
    await page.click('[data-sd=pin]');
    await redraw(()=>{const d=YG.state.data;d.squad=[];});
    await panel('squad');
    check('선수단 공백일 때 전원 가능 단정 금지',!/모두 뛸 수/.test(await page.locator('.sd').innerText()));
    await redraw(()=>{YG.state.data.club='';});
    await shot('.sd','side-empty');
    const canBack=await page.locator('[data-sd=main]').count();
    if(canBack)await page.click('[data-sd=main]');
    check('구단이 없을 때도 큰 창으로 복귀',!!canBack && await page.evaluate(()=>__sent.includes('mini:off')));
    await page.setViewportSize({width:1360,height:880});
    await page.goto(url+'/');
    await page.waitForFunction(()=>window.YG?.state?.data?.club);
    await page.evaluate(async()=>{
      const Y=window.YG,d=Y.state.data;
      for(const k of ['learn','htrx','trlens'])if(!Y.mods[k])await new Promise((ok,no)=>Y.loadMod(k,ok,no));
      d.clubJoined='2027-09-15';
      d.squad=d.squad.slice(0,6);
      const p={};
      d.squad.forEach((q,i)=>{
        q.attrs=Object.fromEntries(['Acceleration','Pace','Finishing','Passing','Heading','Agility','Balance','JumpingReach'].map(k=>[k,12]));
        p[q.name]=[i<3?80:96,8,i<3?1:0];
      });
      const H=window.YG_YG(), put=(k,v)=>H.saveJson(Y.careerKey(d,k),v);
      put('trlens',{snaps:[{m:'2027-06',p}]});
      put('coadv',[{id:[d.gameDate,d.club,'달무리'].join('|'),it:[{who:'한 하늘',min:60,fol:64,gf:1}]}]);
      const btn=document.createElement('button');btn.dataset.cochat='sc';document.body.appendChild(btn);btn.click();btn.remove();
    });
    await page.waitForSelector('.ln [data-lnk=tr]');
    await page.locator('.ln [data-lnk=tr]').evaluate(b=>b.click());
    await shot('.ln','side-learn');
    const model=await page.evaluate(()=>{
      const Y=window.YG,d=Y.state.data,H=window.YG_YG(), key=Y.careerKey(d,'trlens');
      const load=()=>H.loadJson(key,null), first=Y.mods.learn.model(d);
      const old=load().snaps[0];
      // Same month, new manager's club. The snapshots must coexist.
      const snap={m:d.gameDate.slice(0,7),club:'달무리',p:old.p};
      H.saveJson(key,{snaps:[old,snap]});
      Y.mods.trlens.top(d);
      const writes=load().snaps.slice(1).map(s=>s.club);
      d.gameDate='2028-02-21';
      const changed=Y.mods.learn.model(d).tr;
      H.saveJson(key,{snaps:[{...old,club:d.club,m:'2027-10'}]});
      const same=Y.mods.learn.model(d).tr;
      H.saveJson(key,{snaps:[{...old,m:'2027-10'}]});
      const legacy=Y.mods.learn.model(d).tr;
      const twin=structuredClone(old.p);
      d.squad.forEach(p=>twin[p.name].push(p.id+500));
      H.saveJson(key,{snaps:[{...old,m:'2027-10',club:d.club,p:twin}]});
      const swapped=Y.mods.learn.model(d).tr;
      return {beforeJoin:first.tr.L.length,missingGa:first.sub.length,writes,changed:changed.from,same:same.L.length, legacy:legacy.L.length,swapped:swapped.L.length};
    });
    check('부임 전 구단 미표시 훈련 혼입 없음',!model.beforeJoin,model);
    check('실점 누락 교체를 실패로 채점하지 않음',!model.missingGa);
    check('같은 달 새 팀도 기록',model.writes.join('|')==='달무리|'+club && model.changed==='2027-10');
    check('현재 팀 및 부임 뒤 종전 양식은 유지',model.same===3&&model.legacy===3);
    check('다른 ID의 동명이인을 훈련 표본에서 제외',!model.swapped);
    check('화면 오류 없음',!errors.length,errors);
    await ctx.close();
  },{data});
  assert.deepEqual(issues,[]);
}
run().catch(e=>{console.error(e);process.exitCode=1;});
