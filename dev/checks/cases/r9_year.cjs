'use strict';
// One answered fixture, real home → season review → same home. No page or renderer replaced.
const assert=require('node:assert/strict'),path=require('node:path');
const {withCase}=require('./r2_mock.cjs'), {data,setup,ready}=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]), out=process.env.YG_RUN, before=process.argv[3]==='before';
const d=data('mid'),g=d.matches[8],last=d.matches[1];
const tuple=x=>[+x.date.replaceAll('-',''),+x.home,x.gf,x.ga,0];
assert.equal(g.opp,last.opp);assert.equal(g.res,'L');assert.equal(last.res,'L');
const answer={kind:'first',date:g.date,club:d.club,season:d.season,opp:g.opp,comp:g.comp,home:g.home,was:1,n:1,st:'loss',
  ev:[tuple(last)],teams:[last.opp],today:tuple(g),change:0};
const saved={v:2,gd:d.gameDate,log:[answer]};
withCase(live,async({context,url,ctl})=>{
  ctl({mode:'idle',date:d.gameDate,patch:d});
  for (const [skin,theme] of [['claude-white','light'],['claude-classic','dark']]) {
    const ctx=await context({viewport:{width:1440,height:960},reducedMotion:'reduce'});
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(15000);
    await setup(p,skin);
    await p.addInitScript(({career,saved,theme})=>{
      localStorage.setItem('yagobi.oneq.'+career,JSON.stringify(saved));
      if(theme==='dark')localStorage.setItem('yagobi.rc.look','now');
      for(const k of ['whatsnew','program','bigmatch'])localStorage.setItem('yagobi.pop.'+k,'off');
    },{career:d.career,saved,theme});
    try {
      await p.goto(url+'/');await ready(p,skin);
      const card=p.locator('#view-now .oq[data-oq="a"]'),link=card.locator('[data-way9=ask]');
      await card.waitFor();
      for(let i=0;i<7&&await p.locator('body.ov-open,body.pm-open,.sy-sum').count();i++) {
        await p.keyboard.press('Escape');await p.waitForTimeout(240);
      }
      await card.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await p.waitForTimeout(120);
      const reply=await card.locator('h3').innerText();
      assert.match(reply,/1 대 2, 졌어요/);
      assert.equal(await p.evaluate(()=>document.documentElement.dataset.theme||'dark'),theme);
      if(out){
        // The classic skin's pinned bar overlaps the upper margin by 12px.
        const box=await card.boundingBox(),inset=theme==='dark'?13:0;
        const clip={...box,y:box.y+inset,height:box.height-inset};
        assert(clip.y>=0&&clip.y+clip.height<=p.viewportSize().height);
        await p.screenshot({path:path.join(out,'year-'+theme+'.png'),clip,animations:'disabled'});
      }
      assert.equal(await link.count(),before?0:1);
      assert.deepEqual(errors,[]);
      if(before)continue;
      assert.equal(await card.locator('h3 + [data-way9=ask]').count(),1);
      assert.equal(await link.evaluate(b=>b.scrollWidth<=b.clientWidth+1),true);
      assert.deepEqual(await p.evaluate(()=>{
        const s=YG.state,Q=YG.mods.oneq,has=()=>Q.card(s.data).includes('data-way9="ask"');
        let shot; s.rvShot=true;
        try { shot=has(); } finally { s.rvShot=false; }
        return [shot,has(),!!YG.loadJson('yagobi.way9',{}).ask];
      }),[false,true,false],'cache and preview cannot count as a visit');
      await link.click();
      const book=p.locator('#view-review[data-rvp=ask] .aq-review');
      await book.waitFor();
      assert.equal(await book.locator('h1').innerText(),'올해의 질문들');
      assert.deepEqual(await p.evaluate(()=>[YG.state.rvSeason,YG.state.rvPage,localStorage.getItem('yagobi.rc.look'),
        !!YG.loadJson('yagobi.way9',{}).ask]),['live','ask',theme==='dark'?'now':null,true]);
      await book.locator('[data-ask-day]').click();
      assert.equal(await book.locator('.aq-day p').innerText(),reply);
      await p.locator('#view-review [data-rvlive="now"]:visible').first().click();
      await card.waitFor();
      assert.equal(await link.count(),0);
      assert.equal(await p.evaluate(()=>YG.mods.oneq.card(YG.state.data).includes('data-way9="ask"')),false);
      assert.deepEqual(errors,[]);
      console.log(theme,reply,'→ current season, same answer, no second hint');
    } catch(e) {
      console.error(theme, errors, await p.evaluate(()=>[YG.state.mode,YG.state.view,YG.state.rvPage,YG.state.rvLook,document.querySelector('#view-now .oq')?.innerText]));throw e;
    } finally { await ctx.close(); }
  }
},{data:d,timeout:110000}).catch(e=>{console.error(e);process.exitCode=1;});
