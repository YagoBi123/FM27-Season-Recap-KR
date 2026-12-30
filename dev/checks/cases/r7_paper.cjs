'use strict';
// node dev/checks/cases/r7_paper.cjs <edition/live> [before]
// Test the app, keeping all AI endpoints inside the loopback fixture.
const path=require('node:path'), assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs'), {data,setup,ready}=require('./r5_fixture.cjs');
const live=process.argv[2], before=process.argv[3]==='before', ai=/SeasonRecapAI/.test(live), base=data();
const date=base.next[0].date;
base.injuries=[];base.squad.forEach(p=>p.injured=false);
if(ai)base.ai={edition:true};
withCase(live,async({url,ctl,context})=>{
  for(const skin of ['claude-classic','claude-white'])for(const fresh of [false,true]){
    const kind=skin+'-'+(fresh?'new':'old'), errors=[], writes=[];
    const ctx=await context({viewport:{width:1720,height:980}}),p=await ctx.newPage();
    p.setDefaultTimeout(9500);
    p.on('pageerror',e=>errors.push(e.message));
    await p.route(url+'/api/ai**',r=>{
      const u=new URL(r.request().url());
      if(u.pathname==='/api/ai/write'){assert.equal(r.request().method(),'POST');writes.push(u.search||'manual');}
      return r.fulfill({status:200,json:{ready:true,state:'idle',using:'local',engine:'가상 기자',providers:[],today:{},last:[],byAi:[]}});
    });
    if(fresh)await p.addInitScript(()=>localStorage.setItem('yagobi.install7','new'));
    await setup(p,skin);
    const shot=async label=>{if(process.env.YG_RUN)await p.screenshot({path:path.join(process.env.YG_RUN,label+'-'+kind+'.png'),animations:'disabled'});};
    ctl({mode:'idle',date});
    await p.goto(url+'/');await ready(p,skin);
    await p.waitForFunction(()=>!!YG.mods.paper);
    const quiet=!before&&fresh, action='#view-now :is(.ha-dd,.wh-top) [data-npopen]';
    const status=await p.evaluate(()=>[!!YG.fresh7?.(),YG.popOn('paper'),YG.aiFeat('art'),document.querySelectorAll('.np-toast').length]);
    assert.deepEqual(status,[quiet,!quiet,false,+!quiet],kind);
    assert.equal(await p.locator(action).count(),+quiet);
    await shot('home');
    if(quiet){
      await p.locator(action).click();
      await p.waitForSelector('.np-ov');
      assert((await p.locator('.np-wrap').innerText()).includes(base.next[0].opp));
      await p.locator('.np-ov .tw-x').first().click();
    }else await p.locator('.np-toast .np-tx').first().click();
    await p.evaluate(()=>YG.go('story'));
    await p.waitForSelector('.ol-dates');
    await p.waitForFunction(()=>document.querySelector('.ol-dates')?.getBoundingClientRect().width>20);
    assert.equal(await p.locator('[data-write7]').count(),+(ai&&quiet));
    await shot('story');
    if(ai&&quiet){
      await p.locator('[data-oldate="1"]').first().click();
      await p.waitForSelector('[data-oldate="1"].on');
      assert.equal(await p.locator('[data-write7]').count(),0);
      await p.locator('[data-oldate="0"]').first().click();
      await p.locator('[data-write7]').click();
      await p.waitForSelector('[data-write7]');
      assert.deepEqual(writes,['manual']);
      assert.equal(await p.evaluate(()=>YG.aiFeat('art')),false);
      await p.evaluate(()=>YG.aiFeed({ready:true,state:'running'}));
      assert.equal(await p.locator('[data-issue7] button:disabled').count(),1);
      await p.evaluate(()=>YG.aiFeed({ready:false,state:'idle'}));
      assert.equal(await p.locator('[data-issue7] [data-aisetup]').count(),1);
      const flags=await p.evaluate(()=>{
        const d=YG.data(), g=d.recent[0], prev=d.ai;
        YG.aiFeed({ready:true,state:'idle'});
        const markup=['9-9','2-0'].map(score=>{
          d.ai={edition:true,writtenAt:d.gameDate,lastMatch:{text:'<img> '+score,about:g.opp}};
          YG.mods.outlets.sync7();
          const host=document.querySelector('[data-issue7]');
          return [!!host.querySelector('details'),!!host.querySelector('img')];
        });
        d.ai=prev;YG.mods.outlets.sync7();
        return markup;
      });
      assert.deepEqual(flags,[[false,false],[true,false]]);
      await p.evaluate(()=>YG.openPaper(YG.data()));
      await p.waitForSelector('.ol-ph [data-write7]');
      await p.locator('.ol-ph [data-oldate="1"]').first().click();
      await p.waitForSelector('.ol-ph [data-oldate="1"].on');
      assert.equal(await p.locator('.ol-ph [data-write7]').count(),0);
      assert.deepEqual(writes,['manual']);
      await p.locator('.pp-ov .tw-x').first().click();
    }
    console.log(kind,'home/story',status,writes);
    await p.evaluate(()=>document.getElementById('notiBtn').click());
    const toggle=p.locator('[data-nskey="paper"]');
    await toggle.waitFor({state:'attached'});
    assert.equal(await toggle.isChecked(),!quiet);
    if(quiet)assert.equal(await toggle.getAttribute('aria-label'),'도착 알림 따로 받기');
    await p.locator('[data-sv-go="noti"]').first().click();
    assert.equal(await toggle.evaluate(el=>el.closest('[data-sv-owner]').dataset.svOwner),'noti');
    await toggle.evaluate(el=>el.click());
    assert.equal(await p.evaluate(()=>YG.popOn('paper')),quiet);
    await toggle.evaluate(el=>el.click());
    await p.locator('.st-ov .tw-x').first().click();
    await p.waitForFunction(()=>!!YG.brief);
    assert.deepEqual(await p.evaluate(()=>['normal','deep','fast','normal'].map(t=>{
      YG.brief.setTempo(t,true);return [YG.popOn('paper'),YG.brief.tempo()];
    })),[[!quiet,'normal'],[true,'deep'],[false,'fast'],[!quiet,'normal']]);
    if(ai){
      await p.evaluate(()=>document.getElementById('notiBtn').click());
      await p.locator('[data-sv-go=ai]').click();
      await p.locator('[data-sv-ai=usage]').click();
      await p.locator('[data-as-tab=hub]').click();
      const sw=p.locator('.ahb [data-as-feat=art]');
      await sw.waitFor({state:'attached'});
      assert.equal(await sw.isChecked(),false);
      await shot('auto');
      if(quiet)assert.equal(await sw.getAttribute('aria-label'),'경기마다 자동으로 쓰기');
      await p.locator('[data-as-tab=usage]').click();
      await p.locator('[data-as-lv=rich]').click();
      await p.locator('[data-as-apply]').click();
      await p.waitForFunction(()=>YG.aiLevel().lv==='rich');
      assert.equal(await p.evaluate(()=>YG.aiFeat('art')),!quiet);
      await p.locator('[data-as-tab=hub]').click();
      await sw.waitFor({state:'attached'});
      assert.equal(await sw.isChecked(),!quiet);
      await sw.locator('..').click();
      assert.equal(await p.evaluate(()=>YG.aiFeat('art')),quiet);
      await p.locator('.as-ov .tw-x').first().click();
      console.log(kind,'switches',await p.evaluate(()=>[YG.popOn('paper'),YG.aiFeat('art')]));
    }
    assert.deepEqual(errors,[]);
    await ctx.close();
  }
  // Actual empty origin, then a restart. The two results must use the same code
  // path as an incoming snapshot. /api/ai/write is fulfilled locally.
  if(!before){
    ctl({mode:'idle',date:'2027-12-03'});
    const ctx=await context({viewport:{width:1440,height:910}}),writes=[],errors=[];
    await ctx.route(url+'/api/ai**',r=>{
      const u=new URL(r.request().url());
      if(u.pathname==='/api/ai/write')writes.push(u.search||'manual');
      return r.fulfill({status:200,json:{ready:true,state:'idle',using:'local',providers:[],today:{}}});
    });
    const enter=async()=>{
      const p=await ctx.newPage();
      p.on('pageerror',e=>errors.push(e.message));
      await p.goto(url+'/');
      await p.waitForFunction(()=>window.YG?.state.data?.club && YG.mods.paper && YG.brief);
      return p;
    };
    const first=await enter();
    const installed=await first.evaluate(()=>[YG.fresh7(),YG.popOn('paper'),YG.aiFeat('art'),document.querySelectorAll('.ha-dd [data-npopen]').length]);
    console.log('blank',installed);
    assert.deepEqual(installed,[true,false,false,0]);
    if(await first.locator('[data-yd=go]').count())await first.locator('[data-yd=go]').first().evaluate(el=>el.click());
    assert.equal(await first.evaluate(()=>YG.popOn('paper')),false);
    await first.waitForTimeout(390);
    await first.close();
    ctl({mode:'idle',date:'2027-12-04'});
    const p=await enter();
    await p.waitForSelector('.ha-dd [data-npopen]',{state:'attached',timeout:8000});
    assert.deepEqual(await p.evaluate(()=>[YG.fresh7(),YG.popOn('paper'),document.querySelectorAll('.np-toast').length]),[true,false,0]);
    const recent=[...base.recent];
    for(let i=0;i<2;i++){
      if(i===1&&ai)await p.evaluate(()=>{const c=YG.aiLvLoad();c.feats.art=true;YG.aiLvSave(c);});
      const g={...base.next[i],gf:2,ga:0,res:'W'};
      recent.unshift(g);
      ctl({mode:'idle',bump:i+1,date:g.date,patch:{recent,next:base.next.slice(i+1),status:{...base.status,played:base.status.played+i+1}}});
      await p.waitForFunction(day=>YG.data()?.recent?.[0]?.date===day,g.date,{timeout:16000});
      await p.waitForTimeout(250);
      console.log('result',i,writes);
      assert.deepEqual(writes,i&&ai?['?auto=1']:[]);
    }
    assert.deepEqual(errors,[]);
    await ctx.close();
  }
},{data:base,timeout:145000}).catch(e=>{console.error(e);process.exitCode=1;});