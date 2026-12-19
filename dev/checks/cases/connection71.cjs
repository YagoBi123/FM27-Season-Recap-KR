// node dev/checks/cases/connection71.cjs  (no live server or disk profile)
const {chromium}=require('playwright'),a=require('node:assert/strict'),mock=require('./struct-run.cjs');
const url='http://127.0.0.1:28627/';
const d=require('../../livetest/live_desk8_bfd.json');
async function run(b,ai){
 const p=await b.newPage({viewport:{width:1280,height:720},locale:'ko-KR'}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9500);
 await mock(p,ai,'dark');
 let data,ver;
 const set=x=>{data=x;ver={version:x.version,connection:x.connection,match:!!x.liveMatch?.match?.live}};
 await p.route('**/api/version*',r=>r.fulfill({json:ver}));
 await p.route('**/api/live*',r=>r.fulfill({json:data}));
 const goto=async (x,tail='')=>{set(x);await p.goto(url+tail);await p.waitForTimeout(1150)};
 try{
  for(const [connection,copy] of [['gone','FM27을 기다리고 있어요'],['noCareer','세이브를 불러오면 자동으로 읽어요']]){
   await goto({version:0,connection});await p.getByText(copy,{exact:true}).first().waitFor();a.equal(await p.locator('#y5Desk').count(),0);
  }
  set({...d,version:55,ai:{edition:ai}});await p.waitForSelector('#y5Desk');
  await goto({...d,archive:true,latestSeason:'2029/30',ai:{edition:ai}});
  await p.waitForSelector('#banner .arch-bn');a.equal(await p.locator('#y5Nav').count(),0);
  const m={date:d.gameDate,comp:d.division,home:d.club,away:'위건',mineHome:true,live:true,time:"34'",hs:1,as:0,period:'FirstHalf',hStats:{TotalShots:5},aStats:{TotalShots:2},hInc:[{p:'Andy Cook',time:"20'",type:1}]};
  const live={...d,version:60,liveMatch:{match:m,scores:[{...m,mine:true}]},ai:{edition:ai}};
  await goto(live,'?overlay=1&ovfull=1');
  await p.waitForFunction(()=>!!window.YG?.state.data?.liveMatch?.match);
  await p.waitForTimeout(1300);
  const state=await p.evaluate(()=>({class:document.body.className,chat:!!YG.mods.fanchat,
    bad:/undefined|NaN|\[object Object\]/.test(document.body.innerText),chars:document.body.innerText.length}));
  a.equal(state.bad,false);a.ok(state.class.includes('ov-open'));a.ok(state.chat);
  console.log(ai?'AI':'Basic','waiting, recovery, archive, ovfull',state);
  await goto(live);
  await p.waitForSelector('#y5Rail');
  await p.evaluate(()=>YG.navGo('game'));await p.waitForSelector('.ym-live');
  await p.waitForFunction(()=>!!YG.mods.fanchat);
  await p.waitForTimeout(1600);
  const brief=await p.locator('.ym-notes').innerText();
  a.doesNotMatch(brief,/✕|비서\s*비서|undefined|NaN|\[object Object\]/);
  a.equal(await p.locator('.ym-notes [data-cochat]').count(),1);
  await p.click('.ym-notes [data-cochat]');await p.waitForSelector('.cc-in');
  await p.keyboard.press('Escape');
  a.deepEqual(errors,[]);console.log(brief.slice(-100));
 }catch(e){console.log('failed',errors,await p.evaluate(()=>[document.body.className,document.body.innerText.slice(0,255)]));throw e}
 finally{await p.context().close()}
}
(async()=>{const b=await chromium.launch({executablePath:process.env.YAGOBI_CHROME||undefined});
 try{for(const ai of [true,false])await run(b,ai)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
