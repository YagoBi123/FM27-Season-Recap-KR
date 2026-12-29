'use strict';
const assert=require('node:assert/strict'), path=require('node:path'), fs=require('node:fs'), os=require('node:os');
const {withCase,fixture,club,opp,other,comp}=require('./r2_mock.cjs');
const live=process.argv[2], ai=live.includes('SeasonRecapAI');
const base=fixture(), out=process.argv[3]==='shots' && fs.mkdtempSync(path.join(os.tmpdir(),'press-'));
if(out)console.log('shots',out);
base.next[0].date='2027-10-23';
if(ai)base.ai={edition:true};
base.recent=[{date:'2027-10-19',comp,opp:other,home:true,league:true,res:'W',gf:2,ga:1},...base.recent.slice(0,1).map(x=>({...x,opp}))];
withCase(live,async({context,url})=>{
  const ctx=await context({viewport:{width:1920,height:1080}}),p=await ctx.newPage(),errors=[];
  p.on('pageerror',e=>{errors.push(String(e));console.log('error',String(e));});
  await p.addInitScript(()=>{for(const [k,v] of Object.entries({'yagobi.v6':'1','yagobi.v6.tour':'1','yagobi.whatsnew':'9.9.9','yagobi.v6.aibox':'1','yagobi.outlets':'{"mode":"one","cur":"daily"}'}))localStorage.setItem(k,v);});
  await p.goto(url+'/');
  await p.waitForFunction(()=>window.YG?.state?.data?.recent?.length);
  await p.evaluate(()=>YG.showView('story'));
  await p.waitForSelector('#view-stand .ol-row',{timeout:12000});
  await p.evaluate(()=>document.fonts.ready);
  const snap=async name=>out && p.screenshot({path:path.join(out,name+'.png'),animations:'disabled'});
  for(const [width,height] of [[1920,1080],[1280,800],[420,900]]){
    await p.setViewportSize({width,height});
    await p.waitForTimeout(350);
    const report=await p.evaluate(()=>{
      const v=document.querySelector('#view-story');
      const rect=sel=>{const e=v.querySelector(sel);if(!e)return null;const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,e.className,e.textContent.slice(0,35)];};
      return ['.ch6-bar','.ch6-aibox','.ol-vhead','.ol-row','.jg-tabs','.jg-h1','.ol-pg0','.ol-pg0 h1','.ol-pg0 h2'].map(rect);
    });
    const [bar,box,head,row,tabs,title,,,h2]=report;
    console.log(width,'headline',[title[1],title[1]+title[3]],'bar',bar[1]);
    assert(title[4]==='jg-h1' && title[5] && h2[5]===title[5]);
    assert(head[1]<row[1] && row[1]<tabs[1] && tabs[1]<title[1]);
    assert(title[1]+title[3]<bar[1] && (!box||bar[1]<box[1]));
    assert(title[0]>=0 && title[0]+title[2]<=width);
    if(width===1920){
      assert(title[1]>0 && title[1]+title[3]<=height);
      assert(await p.locator('#view-stand .ol-pg0 .jg-h1').evaluate(e=>{
        const r=e.getBoundingClientRect();return e.contains(document.elementFromPoint(r.x+r.width/2,r.bottom-3));
      }));
    }
    if(ai)assert(box&&box[4].includes('on'));
    await snap('04-'+width);
  }
  await p.setViewportSize({width:1920,height:1080});
  const press=sel=>p.locator('#view-stand '+sel).first().click({timeout:5000});
  await press('[data-oldate="1"]');
  await p.waitForSelector('[data-oldate="1"].on');
  await press('[data-olmode="rack"]');
  await p.waitForFunction(()=>!document.querySelector('.ol-reading') && document.querySelector('[data-olmode="rack"].on'));
  assert(await p.evaluate(()=>document.querySelector('#rewindBtn').getBoundingClientRect().top<document.querySelector('.ol-row').getBoundingClientRect().top));
  await press('[data-olmode="one"]');
  await p.waitForSelector('.ol-options [data-olord]');
  await press('.ol-options [data-olord]');
  await p.waitForSelector('.ol-ord');
  await press('.ol-options [data-olord]');
  assert.equal(await p.locator('#view-story #shareCard').count(),1);
  assert.equal(await p.locator('#view-story #recapBtn').count(),1);
  if(ai){
    await p.locator('.ch6-aib').click();
    assert.equal(await p.locator('.ch6-aib').getAttribute('aria-expanded'),'false');
    await p.route(url+'/api/ai',r=>r.fulfill({json:{state:'error',error:'가상 기자 연결 실패',ready:false}}));
    await p.reload();
    await p.waitForFunction(()=>window.YG?.state?.data?.recent?.length);
    await p.evaluate(()=>YG.showView('story'));
    await p.waitForSelector('.ol-warning',{timeout:8000});
    const note=p.locator('.ol-warning');
    assert.match(await note.innerText(),/가상 기자 연결 실패/);
    assert((await note.boundingBox()).y<(await p.locator('#view-stand .ol-row').boundingBox()).y);
    await snap('04-warning');
    await press('[data-olmode="rack"]');
    await p.waitForSelector('.ol-warning',{state:'detached'});
    assert.equal(await p.locator('#aiBox .warn').count(),2);
  }
  console.log('PASS newspaper order, controls, rack and reader');
  assert.deepEqual(errors,[]);
},{data:base}).catch(e=>{console.error(e);process.exitCode=1;});
