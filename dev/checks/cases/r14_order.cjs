// node dev/checks/cases/r14_order.cjs [live]   order of three rooms: deck, contracts, legends (made-up data)
'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const {withCase}=require('./r2_mock.cjs'),fx=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]||'ai/SeasonRecapAI/live');
withCase(live,async({context,ctl,url})=>{
  const open=async(w,due,f)=>{
    const ctx=await context({viewport:{width:w,height:900},reducedMotion:'reduce'}),p=await ctx.newPage(),d=fx.data('mid'),errs=[];
    p.on('pageerror',e=>errs.push(e.message));
    d.squad.forEach((q,i)=>{q.wage=q.wage||4000+i*100;if(i<due)q.contract='2028-0'+(2+i%5)+'-1'+i%10;});
    ctl({mode:'idle',date:d.gameDate,patch:d});await fx.setup(p,'claude-classic');await p.goto(url+'/');await fx.ready(p,'claude-classic');
    await f(p);assert.deepEqual(errs,[]);await ctx.close();
  };
  const go=async(p,id,sel)=>{await p.evaluate(x=>YG.navGo(x),id);await p.locator(sel).first().waitFor();};
  const pay=p=>p.evaluate(()=>{const r=e=>e.getBoundingClientRect(),c=document.querySelector('.dc-card'),w=document.querySelector('.dl .dk-wage').closest('.card');
    return {n:document.querySelectorAll('.dl .dk-wage').length,under:c.parentElement===w.parentElement,left:Math.abs(r(c).left-r(w).left)<2,below:r(w).top>=r(c).bottom,over:document.documentElement.scrollWidth-innerWidth};});
  for(const w of [1000,1456]) await open(w,0,async p=>{
    await go(p,'deck','.dk-grid');
    const o=await p.evaluate(()=>{const g=document.querySelector('.dk-grid'),x=Array.from(document.querySelectorAll('#view-deck [class*=dpt],#view-deck .dk-pts')).find(e=>!g.contains(e));return x?!!(g.compareDocumentPosition(x)&4):null;});
    assert.notEqual(o,false,'deck before points');
    await go(p,'desk@alert','.dc-card');
    const a=await pay(p);assert.deepEqual(a,{n:1,under:true,left:true,below:true,over:0});
    await go(p,'trophy@legend','[data-lgwall]');
    const q=()=>p.evaluate(()=>{const t=document.querySelector('.lg-tbl'),b=document.querySelector('[data-lgwall]');return [!!(t.compareDocumentPosition(b)&4),b.open];});
    assert.deepEqual(await q(),[true,false]);
    await p.locator('[data-lgwall]>summary').click();await p.locator('[data-lgmore]').click();await p.waitForTimeout(300);
    assert.deepEqual(await q(),[true,true],'stays open after a redraw');
    await p.locator('[data-lgwall] [data-lgp]').first().click();await p.waitForTimeout(400);
    await p.screenshot({path:process.env.YG_SHOT?process.env.YG_SHOT+w+'.png':undefined});
  });
  await open(1456,12,async p=>{await go(p,'desk@alert','.dc-card');const a=await pay(p);assert.equal(a.n,1);assert.equal(a.under,false,'a long list keeps the pay card on the right');
    if(process.env.YG_SHOT)await p.screenshot({path:process.env.YG_SHOT+'long.png'});});
  console.log('PASS r14_order');
},{timeout:120000}).catch(e=>{console.error(e);process.exitCode=1;});
