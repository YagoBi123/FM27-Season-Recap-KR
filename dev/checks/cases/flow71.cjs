// node dev/checks/cases/flow71.cjs  (in-memory Bradford only)
const {chromium}=require('playwright'),a=require('node:assert/strict'),mock=require('./struct-run.cjs');
const path=require('node:path');
async function run(b,ai){
 const p=await b.newPage({viewport:{width:1440,height:900},locale:'ko-KR'}),errors=[],network=[];
 p.setDefaultTimeout(8500);
 p.on('pageerror',e=>errors.push(e.message));
 p.on('console',e=>{if(e.type()==='error')network.push([e.location().url.split('?')[0].split('/').pop(),e.text().slice(0,80)])});
 const shot=async name=>{if(ai&&process.env.SHOTS){await p.waitForTimeout(300);await p.screenshot({path:path.join(process.env.SHOTS,name+'.png')})}};
 const key=async k=>p.waitForFunction(k=>document.body.dataset.y5key===k,k);
 const go=async k=>{await p.evaluate(k=>YG.mods.yg5.go(k),k);await key(k)};
 const swap=async data=>{await p.evaluate(data=>{
   const d=YG.state.data;Object.assign(d,data);YG.mods.yg5.sync();
 },data);await p.waitForTimeout(160)};
 const text=async s=>p.locator(s).first().innerText();
 try {
  await mock(p,ai,'dark');
  const d=await p.evaluate(()=>JSON.parse(JSON.stringify(YG.state.data)));
  await p.click('#y5Desk [data-jump=game]');await key('game');await p.waitForSelector('.ym-prep .ym-hero');
  const m={date:d.gameDate,comp:d.division,home:d.club,away:'위건',mineHome:true,live:true,time:"21'",hs:1,as:0,period:'FirstHalf',hStats:{TotalShots:5},aStats:{TotalShots:2}};
  const feed=async (period,time)=>{await swap({liveMatch:{match:{...m,period,time}}});};
  await feed('FirstHalf',"21'");await p.waitForSelector('.ym-live');
  a.match(await text('.ym-hero header'),/라이브/);
  for (const period of ['HalfTime','HT','전반 종료']){await feed(period,"45'");a.match(await text('.ym-hero header'),/하프타임/)}
  await shot('half-time');
  await feed('SecondHalf',"65'");a.match(await text('.ym-hero header'),/라이브/);
  await swap({recent:[{opp:'위건',comp:d.division,date:d.gameDate,home:true,league:true,res:'W',gf:1,ga:0}]});
  for(const period of ['FullTime','FT','경기 종료']){
    await feed(period,"90'");a.match(await text('.ym-hero header'),/경기 종료/);
    a.equal(await p.evaluate(()=>YG.mods.yg5.route().live),false);
  }
  a.match(await text('#y5Rail [data-y5tab=game]'),/경기 종료/);await shot('full-time');
  await p.click('[data-ym-report]');await p.waitForSelector('#y7MatchLinks[open] .ml-row');
  a.match(await text('#y7MatchLinks'),/1\s*–\s*0/);await p.keyboard.press('Escape');
  await swap({gameDate:'2029-04-22'});await go('game');await p.waitForSelector('.ym-prep');
  a.match(await text('.ym-hero'),/위건/);
  await p.click('[data-ym-detail]');await p.waitForSelector('.ym-return');
  await swap({career:'second',liveMatch:{}});await p.waitForSelector('.ym-prep .ym-hero');
  await go('now');await p.waitForSelector('#y5Desk');a.equal(await p.locator('[data-y5back]:disabled').count(),0);
  await swap({season:'2029/30',phase:'preseason',next:[],recent:[]});
  await p.waitForSelector('[data-y5back]:disabled');
  a.match(await text('.yd-kpis'),/개막 전/);a.doesNotMatch(await text('.yd-kpis'),/82|43/);
  await go('game');await p.waitForSelector('.ym-hero');a.doesNotMatch(await text('#y5Match'),/82점|43경기|NaN/);
  await go('lab');await p.waitForSelector('[data-labtab=player]');await p.click('[data-labtab=player]');await p.waitForTimeout(220);
  a.doesNotMatch(await text('#view-lab'),/Kavanagh|undefined|NaN/);await shot('preseason');
  await swap({phase:'season',season:d.season,career:d.career,status:d.status,gameDate:d.gameDate,next:d.next});
  for(const played of [1,2,3,23,40,43]){
    const row={...d.table.find(r=>r.mine),played,points:played*2};
    await swap({table:[row],status:{played,remaining:46-played}});
    await go('now');await p.waitForSelector('.yd-kpis');a.ok((await text('.yd-kpis')).includes(String(played)));
    a.doesNotMatch(await text('#y5Desk'),/NaN|undefined|Infinity/);
  }
  await swap({next:[{opp:'위건',home:false,date:'2029-05-12',comp:'FA 컵',league:false}]});
  a.match(await text('.yd-next'),/FA 컵/);a.match(await text('.yd-next'),/D−21/);
  await swap({phase:'review',seasonComplete:true,next:[],status:{played:46,remaining:0},table:d.table.map(r=>({...r,played:46,drawn:r.drawn+3,points:r.points+3}))});
  await go('predict');await p.waitForSelector('#view-predict :text("리그 일정이 끝났어요")');
  await p.waitForSelector('#view-predict :text("비교를 생략했어요")');a.doesNotMatch(await text('#view-predict'),/이 페이스면|리그 두 경기를 기록하면/);
  await p.locator('#view-predict .empty').filter({hasText:'리그 일정이 끝났어요'}).first().evaluate(e=>e.scrollIntoView({block:'center'}));await shot('season-end');
  await swap({phase:'season',seasonComplete:false,table:d.table,next:d.next,status:d.status});
  await p.route('**/mod-lobby.js*',r=>r.abort(),{times:1});
  await go('lobby');await p.waitForSelector('#view-lobby :text("기록 홈 다시 열기")');
  await shot('retry');await p.waitForTimeout(4100);
  if(await p.locator('#view-lobby :text("기록 홈 다시 열기")').count())await p.getByText('기록 홈 다시 열기',{exact:true}).click();
  await p.waitForSelector('#view-lobby [data-lbgo=years]');
  await p.click('#view-lobby [data-lbchapter=home][data-lbseason=live] >> nth=0');await p.waitForSelector('#view-review.on .yb-head');
  await go('now');await p.waitForSelector('#y5Desk');
  a.deepEqual(errors,[]);console.log(ai?'AI':'Basic','season flow OK',JSON.stringify([...new Set(network.map(n=>n[0]))]));
 } catch(e){console.log('state',await p.evaluate(()=>[document.body.dataset.y5key,document.body.innerText.slice(0,380)]),errors,network.slice(-5));throw e}
 finally{await p.context().close()}
}
(async()=>{const b=await chromium.launch({executablePath:process.env.YAGOBI_CHROME||undefined});
 try{for(const ai of [true,false])await run(b,ai)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
