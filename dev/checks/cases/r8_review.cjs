'use strict';
// Two skins and three desktop sizes in a mock career. Run with a private YG_RUN path.
// The optional 'shots' argument captures the visible area. Scan results are triage hints.
const path=require('node:path'), fs=require('node:fs'), assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs'), {scan}=require('./r5_audit.cjs');
const {setup,ready}=require('./r5_fixture.cjs'), {white}=require('./r5_assets.cjs');
const {d,seed}=require('./r8_recap.cjs');
const live=path.resolve(process.argv[2]), shots=process.argv[3]==='shots', out=process.env.YG_RUN;
const pages='home table players market honours club next deep grow decide ask careerrecap'.split(' ');
const sizes=[[1280,800],[1600,960],[2200,1238]];
const skins=['claude-white','claude-classic'];
if(process.argv[4]==='fees'){
  d.market.arrivals[0].amount=200000000;
  d.market.departures[0].amount=100000000;
  Object.assign(d.market,{paid:'2억 원',received:'1억 원'});
}
function details(){
  const v=document.querySelector('#view-review');
  const rect=e=>{const {x,y,width,height}=e.getBoundingClientRect();return [x,y,width,height].map(Math.round)};
  const items=Array.from(v.children).filter(el=>el.getBoundingClientRect().width>0);
  const buttons=[...document.querySelectorAll('#rsubs [data-rv],#view-review nav .ch [data-rvpage],#view-review .da-tools :is(button,select,summary)')].filter(e=>e.getClientRects().length);
  const over=buttons.filter(e=>e.scrollWidth>e.clientWidth+2||e.getBoundingClientRect().right>innerWidth+2||e.getBoundingClientRect().x<0).map(e=>[e.innerText.slice(0,20),e.scrollWidth-e.clientWidth,rect(e)]);
  const nav=document.querySelector('#rsubs'), last=nav.querySelector('[data-rv="careerrecap"]');
  const navOverflow=nav.scrollWidth-nav.clientWidth, lastY=last.getBoundingClientRect().bottom;
  const label=v.querySelector('.dh-sign b'), clip=label?Math.max(0,Math.round(label.closest('.dh-art').getBoundingClientRect().top-label.getBoundingClientRect().top)):0;
  const out=v.querySelector('.rv-expiry');   // next-merge-v1: names and dates took the place of the faces
  const contract=out?.getBoundingClientRect().height?out.querySelectorAll('time').length:0;
  const saveY=Math.round(v.querySelector('.sp-save')?.getBoundingClientRect().bottom||0);
  const lists=[nav,v.querySelector('nav .ch')].filter(n=>n?.getBoundingClientRect().width).length;
  return {navOverflow,lastY,clip,saveY,lists,contract,w:document.documentElement.scrollWidth,h:document.documentElement.scrollHeight,box:rect(v),over,parts:items.map(x=>[x.className||x.localName,rect(x)])};
}
withCase(live,async({url,context,ctl})=>{
  ctl({mode:'idle',date:d.gameDate,patch:d});
  const rows=[];
  for(const skin of skins){
    const ctx=await context({viewport:{width:sizes[0][0],height:sizes[0][1]},reducedMotion:'reduce'});
    const p=await ctx.newPage(), errors=[];
    p.setDefaultTimeout(18000);
    p.on('pageerror',e=>errors.push(e.message));
    await setup(p,skin);await white(p,url,live,skin);
    await p.goto(url+'/');await ready(p,skin);
    try{
      await p.evaluate(seed);
      await p.waitForFunction(()=>YG.reviewFinal(YG.state.data)&&YG.mcStore(YG.state.data).list.length===38);
      for(let i=0;i<7&&await p.locator('body.ov-open,body.pm-open,.sy-sum').count();i++){
        await p.keyboard.press('Escape');await p.waitForTimeout(240);
      }
      await p.locator('#toReport').click();
      await p.locator('#view-review .rv-looks [data-look=now]').first().click();
      for(const [width,height] of sizes){
        await p.setViewportSize({width,height});
        for(const key of pages){
          await p.locator('#rsubs [data-rv='+key+']:visible,#view-review nav .ch [data-rvpage='+key+']:visible').first().click();
          await p.waitForFunction(k=>{
            const v=document.querySelector('#view-review');
            return v.dataset.rvp===k&&v.innerText.length>40&&!v.innerText.includes('결산을 펼치는 중');
          },key);
          const extra={home:'.sp-save',table:'[data-yg-extra=receipt]',players:'[data-yg-extra=goalart]',club:'[data-yg-extra=fcwords]',ask:'[data-ask-day]',decide:'[data-sd-open]',careerrecap:'[data-cr-mode]'};
          if(extra[key])await p.locator('#view-review '+extra[key]).first().waitFor();
          await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);
          const prefix=skin.split('-')[1]+'-'+width+'-'+key;
          if(shots)await p.screenshot({path:path.join(out,prefix+'.png'),animations:'disabled'});
          const page=await p.evaluate(details), audit=await p.evaluate(scan,{selector:'#view-review',limit:12});
          if(shots&&key==='players'&&width===1600)await p.locator('.yg-extras').screenshot({path:path.join(out,prefix+'-section.png'),animations:'disabled'});
          if(shots&&width===2200&&(key==='next'||key==='market'))await p.locator('.dh-'+key).first().screenshot({path:path.join(out,prefix+'-section.png'),animations:'disabled'});
          rows.push({skin,width,height,key,...page,...audit});
          if(out)fs.writeFileSync(path.join(out,'scan.json'),JSON.stringify(rows));
          console.log(prefix,page.w,page.h,page.over.length,audit.issues.clip,audit.issues.overlap,audit.issues.contrast);
        }
      }
      assert.deepEqual(errors,[]);
    } catch(e){
      console.error('at',skin,await p.evaluate(()=>[YG.state.rvPage,YG.state.rvLook]),errors);throw e;
    } finally {await ctx.close();}
  }
  assert.equal(rows.length,skins.length*sizes.length*pages.length);
  for(const row of rows){
    const id=row.skin+' '+row.width+' '+row.key;
    assert.equal(row.lists,1,id+' chapter list');
    assert.equal(row.navOverflow,0,id+' last chapter');
    assert(row.lastY<=row.height,id+' last chapter below fold');
    if(row.key==='home')assert(row.saveY>row.height*.4,id+' season print must not cover the first screen');
    assert.equal(row.clip,0,id+' clipped transfer');
    assert.equal(row.over.length,0,id+' header controls');
    assert.equal(row.issues.clip,0,id+' clipping');
    assert.equal(row.issues.scroll,0,id+' horizontal scroll');
    assert.equal(row.issues.empty,0,id+' empty panel');
    if(row.key==='players'||row.key==='careerrecap')assert.equal(row.issues.contrast,0,id+' text contrast');
    if(row.key==='next'&&row.width===2200&&row.skin==='claude-white'){assert(row.contract>0,id+' ending contracts with dates');assert.equal(row.issues.contrast,0,id+' contract contrast');}
  }
  console.log('OK',rows.length,'chapter views');
},{data:d,timeout:214000}).catch(e=>{console.error(e);process.exitCode=1;});
