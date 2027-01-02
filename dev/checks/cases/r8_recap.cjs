'use strict';
// Joined season recap in the real panes. Only the loopback server and a disposable profile.
const path=require('node:path'), assert=require('node:assert/strict');
const {withCase}=require('./r2_mock.cjs');
const {data,setup,ready}=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]), d=data('end');
d.division='Premier League'; d.nation='England'; d.readyForFinalReview=true;
const games=Array.from({length:38},(_,i)=>{
  const date=new Date(Date.UTC(2027,7,7+7*i)).toISOString().slice(0,10), opp=d.table[1+i%7].team;
  const gf=(i*3+2)%5, ga=(i*7)%3;
  return {date,opp,gf,ga,home:i%2===0,comp:d.division,res:gf>ga?'W':gf<ga?'L':'D',league:true};
});
d.fixtures=games.map(g=>({d:g.date,o:g.opp,c:g.comp,h:g.home,r:g.res,l:true,gf:g.gf,ga:g.ga}));
d.recent=games.slice(-10).reverse();d.matches=games;
let score=0;
d.chart.rounds=games.map((g,i)=>({round:i+1,pos:1+(37-i)%4,points:score+=g.res==='W'?3:g.res==='D'?1:0,res:g.res}));
const sum=k=>games.reduce((n,g)=>n+g[k],0), count=r=>games.filter(g=>g.res===r).length;
Object.assign(d.status,{played:38,points:3*count('W')+count('D'),won:count('W'),lost:count('L'),drawn:count('D'),goalsFor:sum('gf'),goalsAgainst:sum('ga')});
d.table.forEach((t,i)=>{Object.assign(t,{played:38,points:d.status.points-i*3,won:count('W')-i,lost:count('L')+i,drawn:count('D'),gf:sum('gf')-i*2,ga:sum('ga')+i,gd:sum('gf')-sum('ga')-3*i});});
function seed() {
  const d=YG.state.data,key=k=>YG.careerKey(d,k), saves=(k,v)=>YG.saveJson(key(k),v);
  const paths={},log=[];
  const list=d.matches.map((g,i)=>{
    const {date,comp,opp,gf,ga}=g, h=g.home, home=h?d.club:opp,away=h?opp:d.club,id=[date,home,away].join('|');
    const ev=Array.from({length:gf},(_,j)=>{
      const sc=h?(j+1)+'-0':'0-'+(j+1);
      paths[id+'|'+i+'|'+sc+'|'+(h?'h':'a')]={p:[[22+i%27,7+i%11]],x:34};
      return {k:'goal',t:4+14*j,who:d.squad[7+j].name,ast:d.squad[6].name,home:h,sc};
    });
    for(let j=1;j<=ga;++j)ev.push({k:'goal',t:62+j*10,who:'서 누리',home:!h,sc:h?gf+'-'+j:j+'-'+gf});
    if(i%5===4)log.unshift({club:d.club,season:d.season,kind:'streak',comp,date,home:h,opp,pid:d.squad[7].id,name:d.squad[7].name,was:2,n:3,g:1,st:'on',
      ev:d.matches.slice(i-2,i).map(x=>[+x.date.replace(/-/g,''),+x.home,x.gf,x.ga,1]),today:[+date.replace(/-/g,''),+h,gf,ga,1]});
    const men=d.squad.slice(0,11).map((m,j)=>({...m,goals:j>=7&&j<7+gf?1:0,minutes:90,starter:true}));
    return {date,id,home,away,hs:h?gf:ga,as:h?ga:gf,mineHome:h,done:true,season:d.season,comp,ev,hMen:h?men:[],aMen:h?[]:men,shape:i<18?'4-3-3':'4-4-2'};
  });
  saves('matches',{list:list.reverse()});saves('gpath4',paths);saves('oneq',{v:2,gd:d.gameDate,log});
  saves('fanlines',{list:d.fixtures.slice(0,5).map((g,i)=>({...g,sea:d.season,c:d.club,L:[['해솔팬','기억해 둘 한마디 '+i,0,'ft']]}))});
  saves('matchlog',d.matches.map(g=>({...g,season:d.season,club:d.club,lg:true})));
  const x=d.fixtures[0], slot=JSON.stringify([d.club,d.season]);
  saves('memo',{picks:{[slot]:{...x,w:x.d,at:d.gameDate,line:'기억에 남은 하루'}}});
}
module.exports={d,seed};
if(require.main===module)withCase(live,async({url,context,ctl})=>{
  ctl({mode:'idle',date:d.gameDate,patch:d});
  const ctx=await context({viewport:{width:1600,height:990},reducedMotion:'reduce'});
  const p=await ctx.newPage(), errors=[];
  p.setDefaultTimeout(16000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.type()==='warning'&&/^\[story\]/.test(m.text()))errors.push(m.text());});
  // Expose the existing FM and chart formatters in this test response only. The app never connects to FM.
  await p.route(u=>u.origin===url&&u.pathname==='/mod-seasonpages.js',async route=>{
    const rsp=await route.fetch(), js=await rsp.text(),marker='return { rvForFm, storyOpen,';
    assert(js.includes(marker));await route.fulfill({response:rsp,body:js.replace(marker,'window.__fm=rvForFm; window.__chart=chartSvg; '+marker)});
  });
  await setup(p,'gpt-scarf');
  await p.goto(url+'/');await ready(p,'gpt-scarf');
  try{
    await p.evaluate(seed);
    await p.waitForTimeout(300);
    await p.waitForFunction(()=>YG.reviewFinal(YG.state.data)&&YG.mcStore(YG.state.data).list.length===38&&!!YG.storyPick(YG.state.data)&&!!YG.mods.scarf);
    for(let i=0;i<7&&await p.locator('body.ov-open,body.pm-open,.sy-sum').count();i++){
      await p.keyboard.press('Escape');await p.waitForTimeout(240);
    }
    await p.locator('#toReport').click();
    await p.locator('#view-review .rv-looks [data-look=now]').first().click();
    const V='#view-review', pages='home table players market honours club next deep grow decide ask careerrecap'.split(' ');
    const capture=async(el,file)=>{
      if(process.env.YG_RUN&&process.argv[3]==='shots')await el.screenshot({path:path.join(process.env.YG_RUN,file+'.png')});
    };
    async function page(key){
      await p.locator('#rsubs [data-rv='+key+']:visible,'+V+' nav .ch [data-rvpage='+key+']:visible').first().click();
      const current=p.locator(V+'[data-rvp='+key+']:not(:has(.rv-wait))');
      await current.waitFor();
      await p.waitForFunction(k=>{
        const v=document.querySelector('#view-review');
        return v.dataset.rvp===k&&v.innerText.length>40&&!v.innerText.includes('결산을 펼치는 중');
      },key);
      const body=await current.innerText();
      assert.doesNotMatch(body,/\b(?:undefined|NaN)\b/);
      if(key==='decide'){
        await p.locator('.sd-list [data-sd-open]').first().waitFor();
        assert.match(body,/리그 8경기씩/);assert.match(body,/4-4-2/);
      }else if(key==='ask'){
        const buttons=current.locator('[data-ask-day]');
        assert.equal(await buttons.count(),7);
        await buttons.first().click();
        assert.match(await current.locator('.aq-day').innerText(),/3경기 연속 득점/);
      }else if(key==='careerrecap'){
        await current.locator('[data-cr-mode=all]').click();
        await current.locator('[data-cr-mode=all][aria-pressed=true]').waitFor();
      }
    }
    function singleWord(text){
      assert.equal((text.match(/올해의 유행어/g)||[]).length,1,text.slice(-260));
      assert.match(text,/모두 29경기/);
      assert(text.includes('팬방 시상식')&&text.indexOf('팬방 시상식')<text.indexOf('올해의 유행어'));
    }
    for(const key of pages){
      await page(key);
      if(key==='table')await p.locator('[data-yg-extra=realhist] + [data-yg-extra=receipt]').waitFor();
      if(key==='players')await p.locator('[data-yg-extra=goalart] + [data-yg-extra=clubgoal]').waitFor();
      if(key==='club'){
        const panels=p.locator('.yg-extras');
        await panels.locator('[data-yg-extra=fcwords]').waitFor();
        await panels.getByText(/팬방 시상식/).first().waitFor();
        await capture(panels,'club');
        singleWord(await panels.innerText());
        await p.locator('.da-share summary').click();
        await p.locator('.da-share button[data-yb-share]').click();
        const share=p.locator('#yb-share-panel');
        await share.waitFor();
        for(const n of [5,9,10,11]){
          if(n!==5)await share.locator('[data-jump="'+n+'"]').click();
          const c=share.locator('canvas[data-print="'+pages[n]+'"]');
          assert(await c.evaluate(cv=>cv.bookReady),'share '+pages[n]);
          if(n===5){
            const words=await p.evaluate(()=>[...document.querySelectorAll('iframe')].map(f=>f.contentDocument.querySelector('#view-review')?.textContent).find(t=>t?.includes('팬방 시상식')));
            singleWord(words);
          }
        }
        await share.locator('[data-dismiss]').click();
      }
      if(key==='ask'){
        const season=p.locator(V+' [data-yb-season]');
        const past=await season.locator('option').evaluateAll(L=>L.find(x=>x.textContent.includes('2026/27'))?.value);
        assert(past);
        await season.selectOption(past);
        await p.locator('.aq-review .aq-empty').waitFor();
        assert.equal(await p.locator('[data-ask-day]').count(),0);
        await season.selectOption('live');await p.locator('[data-ask-day]').first().waitFor();
      }
    }
    await page('home');
    const filmButton=p.getByRole('button',{name:/시즌 영상 한 편/});
    await filmButton.waitFor();
    // The film can keep running even if the old chart helper was removed. Check its decoded graphic too.
    const graph=await p.evaluate(async()=>{
      const d=YG.state.data, f=YG.mods.seasonreel._;
      const season=f.model(d,d,YG.mcStore(d).list,YG.recordMatches(d));
      const img=await f.graph(season,window.__chart);
      return [season.ranks.length,img?.naturalWidth,img?.naturalHeight];
    });
    assert.deepEqual(graph,[38,1520,480]);
    await filmButton.click();
    const reel='dialog[aria-label="시즌 영상 한 편"]';
    await p.locator(reel+' [role=status]').filter({hasText:'초 남음'}).waitFor();
    await p.locator(reel+' button').click();
    await p.locator(reel).waitFor({state:'detached'});
    await p.locator('[data-yb-story]').click();
    await p.locator('.sy-main .sy-card').waitFor();
    const fm=await p.evaluate(async()=>{const {story}=await window.__fm(YG.state.data);return story.cards.map(x=>x.k)});
    const web='cover place month turn goals sign fans quiz mvp realhist goalart onematch end mine'.split(' ');
    assert.deepEqual(fm,web.filter(k=>k!=='realhist'&&k!=='goalart'&&k!=='onematch'));
    const next=p.locator('[data-sy=next]');
    for(const k of web){
      const card=p.locator('.sy-main .sy-'+k);
      await card.waitFor();
      if(k==='realhist'||k==='goalart'||k==='mine'){
        await capture(p.locator('.sy-main'),'sy-'+k);
        assert.match(await p.locator('.sy-live').textContent(),/,\s*\S/);
      }
      if(k==='goalart'){
        assert.equal(await card.locator('[data-ga-line]').count(),75);
        assert(await card.locator('svg').evaluate(svg=>{
          const box=svg.getBoundingClientRect(), top=svg.previousElementSibling.getBoundingClientRect(), bottom=svg.nextElementSibling.getBoundingClientRect();
          return box.width>0&&box.height>0&&top.bottom<=box.top&&box.bottom<=bottom.top;
        }),'the map must not cover counts or names');
      }
      if(k==='onematch'){
        await capture(p.locator('.sy-main'),'sy-onematch');
        assert.match(await card.innerText(),/38경기 중 38경기/);
        assert.equal(await card.locator('.om-bar').count(),0);
      }
      if(k==='mine'){
        assert.equal(await card.locator(':scope > svg').count(),1,'scarf survived FM refresh');
        assert(await next.isDisabled());break;
      }
      if(k==='quiz')await p.locator('.sy-main [data-sy-q]').first().click();
      await next.click();
    }
    await p.locator('.sy-top [data-sy=close]').click();
    const looks=['note','card','rise','graph','studio','tile','air','clean'];
    for(const look of looks){
      await p.locator('[data-yb-look]').click();
      await p.locator('.rv-looks [data-look='+look+']').first().click();
      const nav=p.locator('#view-review nav .ch [data-rvpage]');
      await nav.first().waitFor();
      const expected=pages.filter(k=>k!=='deep'||!['card','rise'].includes(look));
      assert.deepEqual(await nav.evaluateAll(L=>L.map(b=>b.dataset.rvpage)),expected);
      if(look==='note')assert.match(await nav.nth(7).innerText(),/포메이션·교체/);
      await page('decide');await page('ask');await page('careerrecap');await page('home');
    }
    assert.deepEqual(errors,[]);
    console.log('OK 38 games | 9 looks | 4 previews | web 14 / FM 11 | 1 phrase | 75 goal paths | 7 answers | scarf | graph 1520x480 | reel start/stop');
  } catch(e){
    console.error('at',await p.evaluate(()=>[YG.state.rvPage,YG.state.rvLook]),errors);throw e;
  } finally {await ctx.close();}
},{data:d,timeout:175000}).catch(e=>{console.error(e);process.exitCode=1;});
