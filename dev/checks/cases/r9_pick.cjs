'use strict';
// node dev/checks/cases/r9_pick.cjs <edition/live> [before]
// Only the loopback response exposes matchCard. Navigation, focus and selection
// use the real result strip, analysis page and local record store.
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {withCase,fixture}=require('./r2_mock.cjs'),{setup,ready}=require('./r5_fixture.cjs');
const {white}=require('./r5_assets.cjs');
const live=path.resolve(process.argv[2]),out=process.env.YG_RUN,before=process.argv[3]==='before';
const src=fs.readFileSync(path.join(live,'app.js'),'utf8'),hook='window.YG.ftLook = feLook;';
assert.equal(src.split(hook).length,2);
function openResult(){
  const d=state.data,g=d.recent[0],box=matchCard(d,d,g);
  const i=celebrateQueue.findIndex(x=>x.custom===box);
  if(i>=0)celebrateQueue.splice(i,1);
  if(box&&!box.isConnected)showCelebration({custom:box});
}
const d=fixture(),first=d.next.shift();
const visited=()=>!!YG.loadJson('yagobi.way9',{})?.pick;
withCase(live,async({context,url,ctl})=>{
  const cases=[['light','big'],['dark','big']];
  if(!before)cases.push(['dark','away'],['light','record'],['dark','same'],['dark','partial'],['dark','stale']);
  for(const [theme,kind] of cases){
    const skin=theme==='light'?'claude-white':'claude-classic',errors=[];
    const big=kind==='big'||kind==='stale',gf=big?3:kind==='record'?1:2,ga=big||kind==='record'?0:1;
    const g={...first,home:kind!=='away',gf,ga,res:'W'};
    ctl({mode:'idle',date:g.date,patch:{recent:[g,...d.recent]}});
    const ctx=await context({viewport:{width:1512,height:1010}});
    try{
      const p=await ctx.newPage();
      p.setDefaultTimeout(12000);
      p.on('pageerror',e=>errors.push(e.message));
      await white(p,url,live,skin);
      await p.route(u=>u.origin===url&&u.pathname==='/app.js',r=>r.fulfill({
        contentType:'application/javascript',body:src.replace(hook,()=>hook+'window.r9Result='+openResult+';')
      }));
      await setup(p,skin);
      await p.addInitScript(()=>{
        localStorage.setItem('yagobi.welcome','done');
        for(const k of ['whatsnew','program','bigmatch'])localStorage.setItem('yagobi.pop.'+k,'off');
      });
      await p.goto(url+'/');
      await ready(p,skin);
      const id=await p.evaluate(async kind=>{
        const y=YG,d=y.data(),g=d.recent[0],s=y.mcStore(d),h=g.home;
        for(const n of ['ftflow','clubgoal'])await new Promise((ok,no)=>y.loadMod(n,ok,no));
        const home=h?d.club:g.opp,away=h?g.opp:d.club,id=[g.date,home,away].join('|');
        const ev=[];
        if(g.ga)ev.push({k:'goal',home:!h,t:9,who:'초록별'});
        for(let i=0;i<g.gf;i++)
          ev.push({k:'goal',home:h,t:kind==='same'&&!i?9:20+24*i,who:d.squad[8+i].name});
        if(kind==='partial')ev.pop();
        const r={home,away,id,ev,comp:g.comp,season:d.season,mineHome:h,date:g.date,done:true,
          hs:String(h?g.gf:g.ga),as:String(h?g.ga:g.gf)};
        s.list=[r];
        if(kind==='record'){
          for(let i=0;i<33;i++){
            const date=new Date(Date.UTC(2027,6,2+i*3)).toISOString().slice(0,10);
            s.list.push({...r,id:[date,home,away].join('|'),date,hs:3,as:0,ev:[]});
          }
          if(y.mods.clubgoal.base(d,r)!==99)throw Error('Expected 99 filed goals');
        }
        y.saveJson(y.careerKey(d,'matches'),s);
        await y.records.flush();
        return id;
      },kind);
      // Painting the full report without entering the field is not a visit.
      if(kind==='away'){
        await p.evaluate(()=>YG.navGo('analysis'));
        await p.locator('#view-analysis.on .md-pick input').waitFor();
      }
      assert.equal(await p.evaluate(visited),false);
      await p.evaluate(()=>r9Result());
      const strip=p.locator('.matchres .ffl'),button=strip.locator('[data-way9="pick"]');
      await strip.waitFor();
      if(kind==='big'){
        await p.evaluate(()=>document.fonts.ready);
        await p.waitForTimeout(450);
        assert.equal(await strip.locator('img,canvas,video,svg').count(),0);
        assert.equal(await p.evaluate(()=>document.documentElement.dataset.theme||'dark'),theme);
        if(out)await strip.screenshot({path:path.join(out,theme+'-pick-'+(before?'before':'after')+'.png'),animations:'disabled'});
      }
      if(before||kind==='same'||kind==='partial'){
        assert.equal(await button.count(),0,kind);
        if(!before){
          await p.locator('.matchres .cb-x').first().click();
          await p.locator('.matchres').waitFor({state:'detached'});
          await p.evaluate(()=>YG.navGo('analysis'));
          const field=p.locator('#view-analysis.on .md-pick input');
          await field.waitFor();
          assert.equal(await p.evaluate(visited),false);
          await field.click();
          assert.equal(await p.evaluate(visited),true);
        }
        console.log(theme,kind,'no invitation');
      }else{
        await button.waitFor();
        assert.equal(await strip.locator('[data-way9]').count(),1);
        if(kind==='stale'){
          await button.evaluate(b=>{
            const d=YG.data();
            // The read cache expires at the end of this task. Correct the
            // actual store so the deferred module sees the same changed score.
            const corrected=YG.mcStore(d);
            corrected.list[0].hs='0';
            YG.saveJson(YG.careerKey(d,'matches'),corrected);
            b.click();
          });
          await p.waitForFunction(()=>!!YG.mods.match642);
          assert.ok(await strip.isVisible());
          assert.equal(await p.evaluate(visited),false);
        }else{
          await button.click();
          await p.locator('.matchres').waitFor({state:'detached'});
          const field=p.locator('#view-analysis.on .md-pick input');
          await field.waitFor();
          assert.equal(await p.evaluate(()=>YG.state.mcSel),id);
          assert.equal(await field.evaluate(x=>document.activeElement===x),true);
          assert.equal(await p.evaluate(visited),true);
          assert.equal(await p.evaluate(()=>!!YG.storyPick(YG.data())),false);
          // Opening the field, without submitting, is enough to retire this route.
          await p.evaluate(()=>r9Result());
          await strip.waitFor();
          assert.equal(await button.count(),0);
          await p.locator('.matchres .cb-x').first().click();
          await p.locator('.matchres').waitFor({state:'detached'});
          await field.fill('가상 경기 한 줄');
          await p.locator('#view-analysis.on .md-pick button[type="submit"]').click();
          assert.deepEqual(await p.evaluate(()=>{const t=YG.storyPick(YG.data())?.p;return [t?.id,t?.line];}),[id,'가상 경기 한 줄']);
        }
        console.log(theme,kind,id);
      }
      assert.deepEqual(errors,[]);
    }finally{await ctx.close();}
  }
  console.log('OK r9 pick',before?'before':'after');
},{data:d,timeout:150000}).catch(e=>{console.error(e);process.exitCode=1;});
