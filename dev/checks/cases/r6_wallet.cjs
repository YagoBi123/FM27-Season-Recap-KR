'use strict';
// node dev/checks/cases/r6_wallet.cjs <edition/live>
// A new full version on the same date and club. No kick-off, FT or user refresh.
const fs=require('node:fs'), path=require('node:path'), os=require('node:os'),assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs');
const {setup,ready}=require('./r5_fixture.cjs');
const dir=process.env.YG_RUN||fs.mkdtempSync(path.join(os.tmpdir(),'r6-wallet-'));
const old='다솔|2027-07-01', fresh='두빛|2027-07-01', skin='claude-classic';
withCase(process.argv[2],async({context,url,ctl})=>{
  const ctx=await context({viewport:{width:1280,height:820}});
  const p=await ctx.newPage(), errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await setup(p,skin);
  let bump=0;
  const send=(career)=>ctl({mode:'idle',career,bump:++bump});
  const wait=async c=>p.waitForFunction(id=>window.YG?.state?.data?.career===id&&YG.shop?.__x?.bridge,c,{timeout:22000});
  const change=async c=>{send(c);await wait(c);await p.waitForTimeout(600);};
  const open=async()=>{await p.evaluate(()=>YG.shop.open('mine'));await p.locator('#ys2').waitFor();await p.waitForTimeout(450);};
  const close=async()=>{await p.locator('#ys2 [data-do="close"]').first().click({timeout:4000});await p.locator('#ys2').waitFor({state:'detached'});};
  const status=()=>p.evaluate(()=>({
    text:document.querySelector('#ys2')?.innerText.slice(0,220),notice:document.querySelector('.ys2-notice')?.textContent||'',
    wear:document.body.classList.contains('ysk-paper-margin'),balance:YG.shop.wallet(),
    owns:!!YG.shop.owns('paper:margin'),career:YG.data().career
  }));
  const shot=async name=>p.screenshot({path:path.join(dir,name+'.png')});
  send(old);await p.goto(url);await ready(p,skin);await wait(old);
  const a=await p.evaluate(async()=>{
    const X=YG.shop.__x,B=X.bridge;B.sync();
    if(!B.store(s=>{s.earned=9345000;s.spent=123000;s.own['paper.margin']=1;s.eq.paper='margin';return true;}))throw Error('fixture');
    X.apply();await YG.records.flush();return YG.shop.wallet();
  });
  assert.equal(a,9222);await open();const before=await status();console.log('first',before);
  assert(before.owns&&before.wear);await change(fresh);await shot('wallet');
  const next=await status();console.log('next',next);
  await p.evaluate(()=>new Promise(r=>YG.loadMod('cidpick',r)));
  const ids=await p.evaluate(async()=> (await YG.mods.cidpick._rows(YG.data())).map(r=>[r.id,r.own,r.bal]));
  console.log('choices',ids);
  assert.equal(next.owns,false);assert.equal(next.wear,false);assert.equal(next.balance,3050);
  assert.match(next.text,/3,050/);assert.match(next.notice,/예전 기록 이어 쓰기/);assert(await p.locator('.ys2-notice').isVisible());
  assert(ids.some(([id,n,v])=>id===old&&n===1&&v===9222000));
  assert.equal(await p.locator('#cpk').count(),0);
  await close();await open();assert.doesNotMatch((await status()).notice,/예전 기록 이어 쓰기/);await close();
  await change(old);const back=await status();assert(back.owns&&back.wear);assert.equal(back.balance,a);
  await change(fresh);await open();assert.doesNotMatch((await status()).notice,/예전 기록 이어 쓰기/);await close();
  assert(await p.evaluate(()=>YG.mods.cidpick.open(YG.data())));
  await p.locator('#cpk .cpk-r:not(.on)').first().click();
  await shot('choice');
  await p.locator('#cpk [data-cpk="go"]').click();
  await p.waitForEvent('domcontentloaded',{timeout:12000});await wait(old);
  const linked=await status();assert.equal(linked.balance,a);assert(linked.owns);
  assert.equal(await p.evaluate(()=>YG.data().careerRaw),fresh);
  await p.evaluate(()=>new Promise(r=>YG.loadMod('cidpick',r)));
  const rollback=await p.evaluate(async()=> (await YG.mods.cidpick._rows(YG.data())).map(r=>[r.id,r.bal]));
  assert(rollback.some(([id,v])=>id===fresh&&v===3050000));
  for(const suffix of [' (v02)',' (v02) (v03)',' - 복사본']){
    const copy='다솔'+suffix+'|2027-07-01';send(copy);
    await p.waitForFunction(c=>YG.data()?.careerRaw===c,copy,{timeout:16000});
    const x=await status();assert.equal(x.balance,a);assert.equal(x.career,old);assert(x.owns);
  }
  const other='세빛|2031-01-01';await change(other);await open();
  assert.doesNotMatch((await status()).notice,/예전 기록 이어 쓰기/);
  await close();
  await p.evaluate(()=>YG.shop.__x.bridge.mode(true));
  await p.waitForFunction(()=>YG.shop.__x.bridge.shared(),null,{timeout:8000});
  await p.evaluate(()=>YG.records.flush());
  const shared=await status();assert(shared.owns);
  await change('네빛|2031-01-01');await open();
  const shared2=await status();assert.equal(shared2.balance,shared.balance);assert(shared2.owns);
  assert.doesNotMatch(shared2.notice,/예전 기록 이어 쓰기/);
  console.log('PASS reversible choice, suffix chain, shared',shared.balance);
  assert.deepEqual(errors,[]);console.log('PASS same-day switch, intact old wallet, once, manual choice, different start');
},{timeout:115000}).catch(e=>{console.error(e);process.exitCode=1;});
