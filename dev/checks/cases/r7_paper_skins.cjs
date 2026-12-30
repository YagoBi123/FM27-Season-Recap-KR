'use strict';
const assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs'), {data,setup,ready}=require('./r5_fixture.cjs');
const live=process.argv[2], base=data();
withCase(live,async({url,ctl,context})=>{
  const skins=['white','note','epl','isle','fcut','nova','liga','bund','seri','roar','road','cups','term','docu'].map(s=>'claude-'+s);
  const ctx=await context({viewport:{width:1700,height:920}}),p=await ctx.newPage(),errors=[];
  await p.addInitScript(()=>localStorage.setItem('yagobi.install7','new'));
  await setup(p,'claude-classic');
  ctl({mode:'idle',date:base.next[0].date});p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url+'/');await ready(p,'claude-classic');
  for(const name of [...skins,'pixel-town']){
    await p.evaluate(name=>YG.uiSkin(name),name);
    await ready(p,name);
    if(name==='pixel-town'){
      await p.locator('.pt-id[data-pt=tools]').click();
      await p.waitForFunction(()=>document.body.dataset.pt==='summary');
    }
    const entries=await p.evaluate(()=>Array.from(document.querySelectorAll('#view-now [data-npopen]'))
      .filter(x=>x.textContent.includes('신문 도착')&&x.offsetWidth>0)
      .map(x=>[x.textContent,x.className]));
    console.log(name,entries);
    if(!entries.length)errors.push(name);
  }
  assert.deepEqual(errors,[]);
  await ctx.close();
},{data:base,timeout:110000}).catch(e=>{console.error(e);process.exitCode=1;});