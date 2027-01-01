'use strict';
// node dev/checks/cases/mw_yearmoves.cjs ai/SeasonRecapAI/live
// r2_mock owns the temporary port and profile. MW_SHOTS only captures synthetic data.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {withCase}=require('./r2_mock.cjs'), F=require('./r5_fixture.cjs'), {scan}=require('./r5_audit.cjs');
const {d,seed}=require('./r8_recap.cjs'), live=path.resolve(process.argv[2]), out=process.env.MW_SHOTS;
d.division='별빛 리그';d.nation='가상국';d.career='해솔|2024-06-01';
for(const g of [...d.matches,...d.recent])g.comp=d.division;
for(const g of d.fixtures)g.c=d.division;
const ids=[8,7,6,3], names=['강시윤','나도현','송하준','정민준'];
const dates=['2027-06-18','2027-08-25','2028-01-08','2028-01-25'];
d.market.arrivals=ids.map((i,j)=>{
  const p=d.squad[i];
  Object.assign(p,{name:names[j],minutes:[2310,1660,1190,970][j],goals:[13,5,6,1][j],assists:[6,8,4,3][j],apps:[32,26,16,12][j],loanedIn:j===2});
  return {id:p.id,name:p.name,player:p.name,club:d.table[1+j].team,date:dates[j],loan:j===2,
    amount:[9e6,6e6,0,2e6][j],fee:['£9M','£6M',null,'£2M'][j]};
});
d.lineup=d.squad.slice(0,11);
const previous=structuredClone(d);
Object.assign(previous,{season:'2026/27',gameDate:'2027-05-10',phase:'review'});
for(const m of [...previous.market.arrivals,...previous.market.departures])m.date=(+m.date.slice(0,4)-1)+m.date.slice(4);
previous.squad[8].name=previous.market.arrivals[0].name=previous.market.arrivals[0].player='천은솔';
for(const g of [...previous.matches,...previous.recent])g.date=(+g.date.slice(0,4)-1)+g.date.slice(4);
for(const g of previous.fixtures)g.d=(+g.d.slice(0,4)-1)+g.d.slice(4);
const oldId=d.club+'|'+previous.season;

function prepare(previous){
  const s=YG.state.data;
  const report=(year,summer,i,other=false)=>{
    const id=year+(summer?'-S':'-W'), name=year+(summer?' 여름':' 겨울');
    const to=year+(summer?'-09-01':'-02-01');
    const buys=s.market.arrivals.slice(summer?0:2,summer?2:4).map(t=>({...t,
      date:year+(summer?'-07-21':'-01-21'),key:t.loan?'loan':'fair',perf0:'wait'}));
    const review={at:new Date(Date.parse(to)+90*864e5).toISOString().slice(0,10),grade:['A','B','C','A'][i],
      buys:buys.map((b,j)=>({id:b.id,key:!j||i===1?'hit':'flop',score:!j||i===1?4:1,apps:10})),sells:[]};
    return {id,name:other?'다른구단창':name,club:other?'다른 구단':s.club,season:summer?year+'/'+String(year+1).slice(-2):(year-1)+'/'+String(year).slice(-2),
      from:year+(summer?'-06-15':'-01-01'),to,closedAt:to,buys,sells:[],spent:[11e6,3e6,15e6,2e6][i],got:[2e6,6e6,4e6,1e6][i],
      grade:[['B','A','C','B'][i],'기록'],chk:{90:review}};
  };
  const rows=[report(2025,false,0),report(2025,true,1,true),report(2026,true,0),report(2027,false,1),report(2027,true,2),report(2028,false,3)];
  YG.wr.save(s,Object.fromEntries(rows.map(r=>[r.id,r])));
  const key=YG.careerKey(s,'rvsnaps');
  const old={id:s.club+'|'+previous.season,season:previous.season,club:s.club,pos:2,at:previous.gameDate,d:previous};
  YG.saveJson(key,[old,...YG.loadJson(key,[]).filter(r=>r.id!==old.id)]);
}

function boundaries(){
  const check=(ok,msg)=>{if(!ok)throw Error(msg)};
  const d=YG.state.data, career='가상경계|2024-05-01';
  const man=(id,name)=>({id,name,pos:'MC',minutes:450,goals:2,assists:2,apps:5});
  const a=man(901,'가온'), b=man(902,'하늘'), same=man(904,'가온'), youth=man(903,'새싹');
  const move=(p,date,more)=>({player:p.name,name:p.name,id:p.id,date,club:'달빛 시티',...more});
  const summer=move(a,'2027-06-17'), winter=move(b,'2028-01-09',{loan:true});
  function render(arrivals,squad=[a,b],more={}){
    const s={...d,career,market:{arrivals,departures:[]},squad,...more};
    const el=document.createElement('div');el.innerHTML=YG.mods.yearmoves.html(s)||'';
    check(!/\b(?:undefined|NaN|Infinity)\b/.test(el.textContent),'unknown value printed');
    return el;
  }
  const count=box=>box.querySelectorAll('.mwym-person').length;
  for(const moves of [[],[move(a,'2027-05-30')],[move(a,'2028-06-01')],[move(a,'2027-07-01',{youth:true})],
       [move(a,'2027-07-01',{promoted:true})],[move(a,'2027-07-01',{academy:true})],[move(a,'2027-08-01',{loanReturn:true})]]){
    check(!render(moves).querySelector('.mwym'),'non-signing '+JSON.stringify(moves));
  }
  const mix=render([summer,winter,move(youth,'2027-08-31',{youth:true}),move(man(997,'이탈'),'2027-09-01')],[a,b,youth,same]);
  check(count(mix)===2&&/임대/.test(mix.textContent)&&!/(새싹|이탈)/.test(mix.textContent),'academy, loan, namesakes or departed player');
  const bars=[...mix.querySelectorAll('.mwym-bar')];
  check(bars.length===3&&bars.every(el=>/50(?:\.0+)?\s*%/.test(el.textContent)),'half of each total: '+bars.map(e=>e.textContent).join(' / '));
  check(count(render([summer],[same]))===0,'different id borrowed by name');
  check(count(render([summer],[{...a,loanedOut:true}]))===0,'on loan elsewhere');
  check(count(render([summer],[{...a,promoted:true}]))===0,'promotion');
  const year={season:'2027',gameDate:'2027-12-18'};
  const calendar=render([summer,move(b,'2027-01-06')],[a,b],year);
  check(count(calendar)===2,'single-year season');
  const bad=man(995,'달빛<b id=bad>테스트</b>');
  const escaped=render([move(bad,'2027-07-18')],[bad]);
  check(count(escaped)===1&&!escaped.querySelector('#bad'),'player name injection');
  const sparse=render([summer],[{id:a.id,name:a.name}]);
  check(sparse.querySelector('.mwym-bar').textContent.includes('기록 부족'),'missing totals');
  const june={...d,career,market:{arrivals:[summer]},season:'2026/27',gameDate:'2027-06-20'};
  YG.saveJson(YG.careerKey(june,'rvsnaps'),[{season:june.season,club:june.club,d:june}]);
  check(count(render([winter]))===2,'prior June snapshot');
  check(count(render([summer,summer,winter]))===2,'duplicates');
  YG.saveJson(YG.careerKey(june,'rvsnaps'),[]);
  const saved=YG.wr.saved(d), one=saved['2027-S'], other={...saved['2028-W'],club:'다른 구단',name:'타구단창'};
  YG.wr.save({...d,career},{[one.id]:one,[other.id]:other});
  check(!render([summer]).querySelector('.mwym-windows'),'single window or foreign club');
  const next={...saved['2028-W']};delete next.chk;
  YG.wr.save({...d,career},{[one.id]:one,[next.id]:next,[other.id+'X']:other});
  const windows=render([summer]);
  check(windows.querySelectorAll('.mwym-window').length===2&&!windows.textContent.includes('타구단창'),'missing grades or foreign club');
  const archived=render([summer,winter],[a,b],{_rvArchived:true});
  check(count(archived)===2,'archived season');
  YG.wr.save({...d,career},{[one.id]:one,[next.id]:saved['2028-W']});
  const beforeReview=render([summer,winter],[a,b],{_rvArchived:true,gameDate:'2028-02-20'});
  const first=beforeReview.querySelector('.mwym-window');
  check(first?.lastElementChild.textContent==='보류','future checkpoint appeared in the past');
  const beforeClose=render([summer],[a,b],{_rvArchived:true,gameDate:'2027-12-25'});
  check(!beforeClose.querySelector('.mwym-windows'),'future window appeared in the past');
}

withCase(live,async({url,context,ctl})=>{
  if(out)fs.mkdirSync(out,{recursive:true});
  ctl({mode:'idle',date:d.gameDate,patch:d});
  const v='#view-review', target=v+'[data-rvp=market] .mwym';
  for(const [skin,mode] of [['claude-classic','dark'],['claude-white','light'],['pixel-town','dark']]){
    const pixel=skin==='pixel-town', full=skin==='claude-classic';
    const ctx=await context({viewport:{width:1456,height:960},reducedMotion:'reduce'});
    try{
      const p=await ctx.newPage(),errors=[],requests=[];
      p.setDefaultTimeout(8000);
      p.on('pageerror',e=>errors.push(e.message));
      p.on('request',r=>{if(r.url().includes('/mod-yearmoves.js'))requests.push(r.url())});
      await F.setup(p,skin);
      await p.addInitScript(mode=>{
        localStorage.setItem('yagobi.theme',mode);
        localStorage.setItem('yagobi.rc.look','now');
        for(const k of ['window','bigmatch','whatsnew','program','review','rewind'])localStorage.setItem('yagobi.pop.'+k,'off');
      },mode);
      await p.goto(url);await F.ready(p,skin);
      await p.evaluate(seed);await p.evaluate(prepare,previous);
      for(let i=0;i<6&&await p.locator('body.ov-open,body.pm-open,.sy-sum').count();i++){
        await p.keyboard.press('Escape');await p.waitForTimeout(200);
      }
      assert.equal(requests.length,0,'loaded at startup');
      await p.evaluate(()=>YG.reviewOpen('market','live'));
      const panel=p.locator(target);
      await panel.waitFor();
      assert.equal(requests.length,1,'market is lazy');
      assert.equal(await panel.locator('.mwym-bar').count(),3);
      assert.equal(await panel.locator('.mwym-person').count(),4);
      assert.equal(await panel.locator('.mwym-window').count(),4);
      assert.doesNotMatch(await panel.innerText(),/다른구단창|2025|undefined|NaN/);
      if(full)await p.evaluate(boundaries);
      for(const width of pixel?[1456]:[1280,1456,1920,2203]){
        await p.setViewportSize({width,height:Math.max(940,Math.round(width*9/16))});
        await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(260);
        await panel.scrollIntoViewIfNeeded();
        const result=await p.evaluate(scan,{selector:'.mwym'});
        assert.deepEqual([result.issues.clip,result.issues.scroll,result.issues.overlap],[0,0,0],JSON.stringify(result.samples));
        assert(await panel.evaluate(e=>e.scrollWidth<=e.clientWidth+1&&getComputedStyle(e).backgroundColor!=='rgba(0, 0, 0, 0)'));
        if(out)await panel.screenshot({path:path.join(out,'06-'+(pixel?'pixel':mode)+'-'+width+'.png'),animations:'disabled'});
        console.log(skin,width,'contrast hints',result.issues.contrast);
      }
      if(full){
        const season=p.locator(v+' [data-yb-season]');
        await season.selectOption(oldId);
        await panel.locator('b').filter({hasText:/천은솔/}).first().waitFor();
        assert.doesNotMatch(await panel.innerText(),/강시윤|2028/);
        await season.selectOption('live');
        await panel.locator('b').filter({hasText:/강시윤/}).first().waitFor();
        await p.locator(v+' .da-share summary').click();
        await p.locator(v+' .da-share [data-yb-share]').click();
        const share=p.locator('#yb-share-panel');
        assert(await share.locator('canvas[data-print=market]').evaluate(c=>c.bookReady),'market image');
        assert(await p.evaluate(()=>[...document.querySelectorAll('iframe')].some(f=>{
          const box=f.contentDocument?.querySelector('#view-review .mwym');
          return box&&box.querySelectorAll('.mwym-person').length===4&&box.getBoundingClientRect().width>0;
        })),'missing from image iframe');
        await share.locator('[data-dismiss]').click();
        for(const look of ['note','card','rise','graph','studio','tile','air','clean']){
          await p.locator(v+' [data-yb-look]').click();
          await p.locator(v+' .rv-looks [data-look='+look+']').first().click();
          await p.locator(v+'[data-rvp=market] .yg-extras.l-'+look+' .mwym').waitFor();
          assert.equal(await panel.locator('.mwym-person').count(),4,look);
          assert(await panel.evaluate(e=>e.clientWidth>0&&e.scrollWidth<=e.clientWidth+1),look);
        }
      }
      assert.deepEqual(errors,[]);
    }finally{await ctx.close()}
  }
  console.log('PASS yearly transfers, nine looks, archive, image preview, nine layouts');
},{data:d,timeout:86000}).catch(e=>{console.error(e);process.exitCode=1});
