// node dev/checks/ef8_browser.js <live directory> <empty output directory> <port> [--base] [--light]
// Requires Playwright and dev/perf/mock/srv.py with its demo images and MOCK_LIVE. Use a MOCK_LIVE fixture with squad attrs for the tactic page. Uses loopback only.
'use strict';
const fs=require('node:fs'), path=require('node:path'), cp=require('node:child_process'), assert=require('node:assert/strict');
const { chromium }=require('playwright');
const live=path.resolve(process.argv[2]), out=path.resolve(process.argv[3]), port=+process.argv[4];
const base=process.argv.includes('--base'), theme=process.argv.includes('--light')?'light':'dark';
const url='http://127.0.0.1:'+port+'/', wait=ms=>new Promise(r=>setTimeout(r,ms));
fs.mkdirSync(out,{recursive:true});
const file=n=>path.join(out,n), put=(n,v)=>fs.writeFileSync(file(n),JSON.stringify(v,null,2));
const tactic=JSON.parse(fs.readFileSync(path.resolve(__dirname,'cases/tl_slot_test.js'),'utf8').match(/const base=(\{.+\});/)[1]);
Object.assign(tactic,{at:'2027-10-20',intensity:{raw:'unknown'}});
tactic.fam.cx={overall:54,team:68,player:39,opp:17};
Object.assign(tactic.ti,{StoppageStrategy:'1869829494',Tempo:'1345339954',DefensiveTransition:'1396068403',AttackingTransition:'1734436950',LineOfEngagement:'1196979288',PressingTrigger:'2000905329'});
const srv=cp.spawn(process.env.PYTHON || 'python3',[path.resolve(__dirname,'../perf/mock/srv.py'),String(port),live,out],{stdio:'ignore',windowsHide:true});
let br, pg, stage, release;
const loads={}, errors=[];
async function open(view){
  stage=view;
  put('ctl.json',{mode:view==='game'?'live':'idle',t0:Date.now()/1000,start:22,speed:1e6,others:true,more:true});
  tactic.readAt=new Date(Date.now()-(theme==='light'?90000:0)).toISOString(); put('tac_mine.json',tactic);
  pg=await br.newPage({viewport:{width:1600,height:view==='game'?1080:1380},locale:'ko-KR'});
  pg.setDefaultTimeout(24000);
  await pg.addInitScript(t=>{
    Object.entries({'yagobi.v6':'1','yagobi.v6.tour':'1','yagobi.tl.pg':'mine','yagobi.whatsnew':'9.9.9','yagobi.theme':t,'yagobi.desk.seg':'prev'}).forEach(([k,v])=>localStorage.setItem(k,v));
  },theme);
  pg.on('pageerror',e=>errors.push(String(e)));
  const js=new Set(); let efLoads=0;
  pg.on('response',r=>{
    const n=new URL(r.url()).pathname.slice(1);
    if(!r.ok() || !/\.(js|css)$/.test(n))return;
    if(fs.existsSync(path.join(live,n)))js.add(n);
    if(n==='mod-efseg.js')efLoads++;
  });
  await pg.route('**/*',r=>r.request().url().startsWith(url)?r.continue():r.abort());
  await pg.goto(url);
  await pg.waitForFunction(()=>window.YG&&YG.state.data&&YG.navGo);
  await pg.waitForTimeout(900);
  await pg.evaluate(v=>YG.navGo(v),view);
  await pg.waitForSelector(view==='game'?(base?'.mtc-live':'.mtc-desk'):'.tm-head h2');
  await pg.waitForTimeout(3200);
  loads[view]=[...js].sort().map(n=>[n,fs.statSync(path.join(live,n)).size]);
  put('requests.json',loads);
  console.log(view,theme,'initial local assets',js.size,'uncompressed bytes',loads[view].reduce((sum,row)=>sum+row[1],0));
  console.log('affected',loads[view].filter(([n])=>/^(app\.|mod-(tactic|desk10|efseg)\.|v6-ef-)/.test(n)));
  js.efCount=()=>efLoads;
  return js;
}
async function badge(selector,liveFlag){
  const b=pg.locator(selector+' .ef-'+(liveFlag?'live':'stale')).first();
  await b.waitFor();
  const v=await b.evaluate(el=>{
    const t=getComputedStyle(el), dot=getComputedStyle(el,'::before');
    return [el.innerText,t.height,t.fontSize,dot.width,dot.height,t.color];
  });
  console.log('stamp',v);
  assert.match(v[0],liveFlag?/실시간/:/\d\d:\d\d 확인/);
  assert.deepEqual(v.slice(1,5),['20px','11px','6px','6px']);
}
async function click(mode){
  await pg.locator('.ef-seg [data-efseg='+mode+']').click();
  await pg.waitForSelector('[data-efseg='+mode+'][aria-pressed=true]');
  assert(await pg.locator('.mtc-desk').isVisible());
}
async function tick(k){
  await pg.evaluate(i=>{
    const d=YG.state.data, m=d.liveMatch.match;
    d.liveMatch.updated=new Date().toISOString(); m.time=(22+i*10)+':00';
    m.hMen=m.hMen.map((p,j)=>({...p,passes:10+j+i*4,passesOk:8+j+i*3,shots:(j>7?i:0),pressures:2+i,rating:6.5+j/20+i*.14}));
    m.hStats={...m.hStats,TotalShots:[3,5,8][i],ShotsOnTarget:1+i,ExpectedGoals:.46+i*.32,PassAttempts:130+i*51,PassCompleted:110+i*43,Pressures:21+i*11};
    m.aStats={...m.aStats,TotalShots:2+i,ShotsOnTarget:i,ExpectedGoals:.16+i*.13,PassAttempts:94+i*39,PassCompleted:80+i*26,Pressures:17+i*7};
    d.liveMatch.match={...m};
    document.querySelector('[data-efseg=all]').click();
  },k);
  await pg.waitForSelector('[data-efseg=all][aria-pressed=true]');
}
(async()=>{
  put('ctl.json',{mode:'idle'});
  for(let i=0;i<80;i++){try{if((await fetch(url+'api/version')).ok)break;}catch{}await wait(150);}
  br=await chromium.launch({headless:true});
  await open('tactic');
  if(!base){
    await pg.waitForSelector('.tm-load');
    const text=await pg.locator('.tm-load').first().innerText();
    assert.match(text,/54%/); assert.doesNotMatch(text,/강도|unknown/);
    assert.equal(await pg.locator('.tm-phases em').count(),5);
    assert.equal(await pg.locator('.ef-lock-tag').count(),0);
    await badge('[data-ef-mine]',theme==='dark');
    await pg.locator('.tm-phases').first().evaluate(el=>window.scrollBy(0,Math.max(0,el.getBoundingClientRect().bottom-innerHeight+25)));
    await pg.waitForTimeout(300);
    await pg.screenshot({path:file('tactic.png')});
  }
  await pg.close();
  const req=await open('game');
  if(!base){
    assert(!req.has('mod-desk10.js')&&!req.has('mod-efseg.js'));
    assert(req.has('v6-ef-flow.css'));
    await pg.waitForSelector('[data-efseg=all][aria-pressed=true]');
    const dims=await pg.locator('.ef-seg').evaluate(el=>[el.offsetHeight,el.firstElementChild.offsetHeight]);
    // ef-in-v1 puts the switch in the match stats header, separate from its KPI tiles.
    assert.equal(await pg.locator('.ef-h4 .ef-in .ef-seg').count(),1);
    assert.deepEqual(dims,[30,20]);
    // Hold one frame while the test drives the existing click listener through three observations.
    const pause=new Promise(ok=>{release=ok;});
    await pg.route('**/api/live*',async r=>{await pause;await r.continue().catch(()=>{});});
    await pg.waitForTimeout(500);
    await click('last');
    assert(req.has('mod-efseg.js')&&!req.has('mod-desk10.js'));
    for(const i of [0,1,2])await tick(i);
    await click('last');
    const desk=()=>pg.locator('.ef-h4 .ef-in').innerText();
    console.log('last',await desk()); assert.match(await desk(),/33–43분/);
    assert.equal(await pg.locator('.ef-p5-kpi').count(),4);
    await badge('.ef-p5',true);
    await pg.locator('.ef-p5').first().evaluate(el=>window.scrollBy(0,el.getBoundingClientRect().top-155));
    await pg.waitForTimeout(200);
    await pg.screenshot({path:file('desk.png')});
    await click('prev'); assert.match(await desk(),/23–33분/);
    put('ctl.json',{mode:'live',start:0,speed:1e6,t0:Date.now()/1000,date:'2027-11-04',opp:'Next'});
    release();
    await pg.waitForFunction(()=>YG.state.data.liveMatch.match.away==='Next');
    await pg.waitForSelector('[data-efseg=all][aria-pressed=true]');
    assert(await pg.locator('.mtc-desk').isVisible());
    assert.equal(await pg.evaluate(()=>localStorage.getItem('yagobi.desk.seg')),'prev');
    assert(!req.has('mod-desk10.js'));
    assert.equal(req.efCount(),1);
    console.log('PASS · lazy once, desk retained, both ranges, new match = all, old stored choice ignored');
  }
  assert.deepEqual(errors,[]);console.log('PASS · page errors 0');
})().catch(async e=>{
  console.error(stage,e,errors);
  if(pg&&!pg.isClosed()){
    console.log((await pg.locator('body').innerText()).slice(0,430));
    await pg.screenshot({path:file('error.png')}).catch(()=>{});
  }
  process.exitCode=1;
}).finally(async()=>{if(release)release();if(br)await br.close();srv.kill();});
