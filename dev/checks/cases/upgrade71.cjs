// node dev/checks/cases/upgrade71.cjs   (isolated Bradford routes)
const {chromium}=require('playwright'),assert=require('node:assert/strict'),mock=require('./struct-run.cjs');
const pins=['squad','desk','predict','trophy@wall','matches'];
const menu={name:{squad:'우리 명단',matches:'내 일정'},hide:{desk:true,predict:true},key:{matches:'J',tactic:'M'}};
async function run(b,ai,skin){
 const p=await b.newPage({viewport:{width:1440,height:900},locale:'ko-KR'}),errors=[];
 p.setDefaultTimeout(9000);
 p.on('pageerror',e=>errors.push(e.message));
 const key=k=>p.waitForFunction(k=>document.body.dataset.y5key===k,k);
 const press=k=>p.keyboard.press(k);
 const choose=id=>p.evaluate(id=>YG.mods.rooms.bridge.choose7(id,id==='yg6-legacy'),id);
 const check=async id=>p.waitForFunction(id=>document.documentElement.dataset.y7skin===id && localStorage['yagobi.yg5.release']==='7',id);
 try{
  await mock(p,ai,'dark',skin,{menu,pins,'v6.last':{squad:'squad@xi',rec:'stats'}});
  const expected=skin==='pixel-town'?skin:'yagobi-seven';
  await check(expected);
  if(skin!=='pixel-town'){
   await p.waitForSelector('#y5Guide[open]');
   assert.equal(await p.locator('#y5Guide [data-y5l-go]').count(),6);
   assert.match(await p.innerText('#y5Guide'),/먹빛 · 구버전/);
   await press('Escape');
  }else await press('Escape');
  if(skin==='claude-classic'){
   const rail=()=>p.innerText('#y5Rail');
   assert.doesNotMatch(await rail(),/squad|desk|trophy@|시즌 전망/);
   assert.match(await rail(),/우리 명단/);assert.match(await rail(),/업적 벽/);
   await press('3');await key('squad@xi');assert.doesNotMatch(await rail(),/뎁스|계약|장부/);
   await press('5');await key('lobby');await press('4');await key('stats');
   await press('j');await key('matches');assert.match(await rail(),/내 일정/);
   await p.click('[data-y5more]');await p.waitForSelector('[data-y5pin]:focus');
   await press('Escape');await p.waitForSelector('[data-y5more]:focus');
   await p.click('[data-y5room=team]');await key('squad@xi');await p.waitForSelector('[data-y5room=team]:focus');
   await p.click('[data-y5tab="squad@list"]');await key('squad@list');
   await p.click('[data-y5more]');await p.click('[data-y5pin][aria-pressed=true]');
   assert.deepEqual(await p.evaluate(()=>YG.loadJson('yagobi.pins')),pins.slice(1));
   await press('Escape');
  }
  await choose('yg6-legacy');await check('legacy');
  assert.equal(await p.evaluate(()=>localStorage['yagobi.uiskin']),'claude-classic');
  await choose(expected);await check(expected);
  await p.reload();await check(expected);await p.waitForSelector('#y5Rail');
  assert.deepEqual(await p.evaluate(()=>YG.loadJson('yagobi.menu')),menu);
  assert.deepEqual(errors,[]);console.log(ai?'AI':'Basic',skin,'OK');
 } finally {await p.context().close()}
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.YAGOBI_CHROME||undefined});
 try{for(const ai of [true,false])for(const s of ['claude-classic','pixel-town','gemini-hud'])await run(b,ai,s)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
