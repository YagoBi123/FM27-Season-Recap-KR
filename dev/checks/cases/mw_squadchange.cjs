'use strict';
// node dev/checks/cases/mw_squadchange.cjs ai/SeasonRecapAI/live
// MW_SHOTS is optional. The mock serves solid colours for every face and badge.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {withCase}=require('./r2_mock.cjs'), F=require('./r5_fixture.cjs'), {scan}=require('./r5_audit.cjs');
const live=path.resolve(process.argv[2]), shots=process.env.MW_SHOTS;
const raw=fs.readFileSync(path.join(live,'app.js'),'utf8');
const hook='window.YG.ftLook = feLook;', save='function saveJson(key, value, liveOnly) {';
assert(raw.includes(hook)&&raw.includes(save));
// Instrument the loopback response only. Count writes, including identical writes.
const instrumented=raw.replace(hook,()=>hook+
  'window.__sc={checkWindows,buildWindowReport,windowsAround,dkRow,asHelper(d){const old=isHelper;try{isHelper=true;checkWindows(d)}finally{isHelper=old}}};')
  .replace(save,()=>save+'if(String(key).startsWith("yagobi.winsquad."))window.__scWrites=(window.__scWrites||0)+1;');

function runExamples(base){
  const {checkWindows,windowsAround,buildWindowReport,asHelper,dkRow}=window.__sc;
  const verify=(ok,label)=>{if(!ok)throw Error(label)};
  const pos='GK DL DCL DCR DR DM MC AML AMC AMR STC'.split(' ');
  const names='이한결 안가온 설시윤 강주원 온다솔 김도현 서하준 송우빈 신현우 한윤호 전하늘'.split(' ');
  const men=pos.map((p,i)=>({id:5100+i,pos:p,name:names[i],age:21+i%7,wage:8000+i*1250,keeper:i===0,
    card:[77,64,75,73,70,65,78,74,69,76,61][i],apps:12,minutes:940,rating:6.5+i*.07,injured:i===10}));
  const add=(date,n)=>new Date(Date.parse(date)+864e5*n).toISOString().slice(0,10);
  const team=(key,squad=men)=>({...base,club:'한솔 시티',season:'2026/27',career:'가상'+key+'|2026-07-01',
    gameDate:'2027-06-20',squad,lineup:squad.slice(0,11),market:{arrivals:[],departures:[]},
    injuries:[{player:men[10].name,days:78}],formation:'4-2-3-1'});
  const get=d=>YG.loadJson(YG.careerKey(d,'winsquad'),[]);
  const tick=(d,day)=>{d.gameDate=day;checkWindows(d);return get(d)};
  const d=team('시점'), w=windowsAround(d).find(x=>x.id==='2027-S');
  const start=window.__scWrites||0;
  asHelper(d);
  verify(!get(d).length,'helper saved a squad');
  verify(!tick(d,add(w.from,-15)).length,'earlier than two weeks');
  verify(tick(d,add(w.from,-14))[0]?.day===d.gameDate,'first eligible day');
  const newer=team('시점',men.map(m=>({...m,wage:m.wage+100})));
  tick(newer,d.gameDate);
  verify(window.__scWrites===start+1,'more than one write a day');
  verify(tick(d,w.from).length===1&&get(d)[0].day===w.from,'opening day refresh');
  tick(newer,add(w.from,1));
  verify(window.__scWrites===start+2&&get(d)[0].day===w.from,'after opening day');
  const winter=team('연말');
  verify(!tick(winter,'2027-12-17').length,'December too early');
  verify(tick(winter,'2027-12-18')[0]?.id==='2028-W','winter starts next year');
  for(let y=2028;y<2032;y++){
    tick(winter,y+'-01-01');tick(winter,y+'-07-20');
  }
  const kept=get(winter);
  verify(kept.length===6&&new Set(kept.map(x=>x.id)).size===6&&!kept.some(x=>x.id==='2028-W'),'retain the six newest windows');
  const changed=[1,5,10], arrivals=['박정우','윤지호','조다온'];
  function sample(mode,late=false){
    const first=men.map((p,i)=>({...p,card:mode==='card'||i!==0?p.card:null}));
    const before=team(mode,first);
    tick(before,late?'2027-07-20':w.from);
    const after=first.map((p,i)=>{
      const j=changed.indexOf(i),fresh=j<0?{}:{name:arrivals[j],id:6000+j,card:78+j,age:22+j,wage:22500+j*1500};
      return {...p,...fresh,injured:false,rating:mode==='card'?null:7.1,apps:mode==='card'?0:mode==='none'&&i===0?4:5};
    });
    const now=team(mode,after);
    now.season='2027/28';
    const deal=(p,j)=>({id:p.id,player:p.name,date:'2027-08-1'+j,club:base.table[1+j].team,fee:'£'+(j+2)+'M',
      amount:(j+2)*1e6,vmin:'£3M',vmax:'£5M'});
    now.market.arrivals=changed.map((i,j)=>deal(after[i],j));
    now.market.departures=changed.map((i,j)=>({...deal(first[i],j),loan:j===1}));
    tick(now,add(w.to,1));
    const report=YG.wr.saved(now)[w.id];
    const snap=get(now).find(x=>x.id===w.id&&x.club===now.club);
    verify(snap?.men?.length===11&&report?.squad?.after,'snapshot missing '+mode);
    verify(snap.day===before.gameDate,'wrong starting day');
    verify(report.buys.length===3&&report.sells.length===3,'lost ledger');
    const doc=document.createElement('div');
    doc.innerHTML=YG.mods.winreport.html(now,report);
    const box=doc.querySelector('.mwsc');
    verify(box?.dataset.mode===mode,'expected '+mode+', got '+box?.dataset.mode);
    verify(!!box.querySelector('[data-mw-score]')===(mode!=='none'),'missing or invented score');
    if(late)verify(/7월\s*20일/.test(box.textContent),'late start date');
    return {now,report};
  }
  sample('rating',true);sample('none');
  const {now,report}=sample('card');
  const legacy={...now,career:'새 기록|2026-01-01'},other={...now,club:'은빛 시티'};
  const test=document.createElement('div');
  for(const d2 of [legacy,other]){
    test.innerHTML=YG.mods.winreport.html(d2,buildWindowReport(d2,w,{}));
    verify(!test.querySelector('.mwsc')&&test.querySelector('.twx-d'),'legacy window or other club');
  }
  const unsafe=get(now);
  unsafe[0].men[10].name='<b id=sc_bad>검사</b>';
  const bad={...now,career:'가상이스케이프|2026-01-01'};
  YG.saveJson(YG.careerKey(bad,'winsquad'),unsafe);
  test.innerHTML=YG.mods.winreport.html(bad,report);
  verify(!test.querySelector('#sc_bad'),'unescaped name');
  YG.mods.winreport.open(now,report);
  const score=(p,k)=>dkRow(k,1,[{...p,rating:null}],[],{[p.name]:78},{noInj:true}).score;
  return {old:score(men[10],'ST'),fresh:score(now.squad[10],'ST'),bytes:new TextEncoder().encode(JSON.stringify(kept)).length};
}

withCase(live,async({context,url,ctl})=>{
  const base=F.data('mid');
  ctl({mode:'idle',date:base.gameDate,patch:base});
  if(shots)fs.mkdirSync(shots,{recursive:true});
  for(const [skin,theme] of [['claude-classic','dark'],['claude-white','light'],['pixel-town','dark']]){
    const ctx=await context({viewport:{width:1456,height:1260},reducedMotion:'reduce'});
    try{
      const p=await ctx.newPage(), errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(8000);
      await F.setup(p,skin);
      await p.addInitScript(m=>{
        localStorage.setItem('yagobi.theme',m);
        for(const k of ['window','bigmatch','whatsnew','program','review','rewind'])localStorage.setItem('yagobi.pop.'+k,'off');
      },theme);
      await p.route(u=>u.origin===url&&u.pathname==='/app.js',r=>r.fulfill({contentType:'application/javascript',body:instrumented}));
      await p.goto(url);await F.ready(p,skin);
      await p.evaluate(()=>new Promise((ok,no)=>YG.loadMod('winreport',ok,no)));
      const expected=await p.evaluate(runExamples,base);
      const card=p.locator('.mwsc'), dialog=p.locator('.tw-box.twx');
      await card.waitFor();
      assert.equal(await dialog.locator('.twx-d').count(),2);
      for(const [side,score,name] of [[0,expected.old,'전하늘'],[1,expected.fresh,'조다온']]){
        const button=card.locator('[data-mw-side="'+side+'"]');
        await button.focus();await p.keyboard.press('Enter');
        const pitch=card.locator('.mwsc-pitch');
        assert.equal(await pitch.locator('[data-mw-pos="ST"] [data-mw-score]').first().getAttribute('data-mw-score'),String(score));
        assert((await pitch.innerText()).includes(name),'pitch '+name);
        assert.equal(await button.getAttribute('aria-pressed'),'true');
        assert(await pitch.locator('[data-mw-score]').evaluateAll(nodes=>nodes.length===10&&nodes.every(n=>
          n.classList.contains('mwsc-urgent')===(+n.dataset.mwScore<50)&&
          n.classList.contains('mwsc-watch')===(+n.dataset.mwScore>=50&&+n.dataset.mwScore<70))));
      }
      for(const width of skin==='pixel-town'?[1456]:[1280,1456,1920,2203]){
        await p.setViewportSize({width,height:1260});
        await p.evaluate(()=>document.fonts.ready);
        await p.waitForTimeout(330);
        const report=await p.evaluate(scan,{selector:'.mwsc'});
        assert.deepEqual([report.issues.clip,report.issues.scroll,report.issues.overlap],[0,0,0],JSON.stringify(report.samples));
        const fits=await dialog.evaluate(el=>{
          const r=el.getBoundingClientRect(), section=el.querySelector('.mwsc');
          return {left:r.left,right:r.right,w:innerWidth,scroll:section.scrollWidth,client:section.clientWidth,dialogOverflow:el.scrollWidth-el.clientWidth,
            over:[...section.querySelectorAll('*')].filter(n=>n.getBoundingClientRect().right>r.right+1).map(n=>[n.className,n.getBoundingClientRect().right]).slice(0,6)};
        });
        assert(fits.left>=-1&&fits.right<=fits.w+1&&fits.scroll<=fits.client+1&&fits.dialogOverflow<=1&&!fits.over.length,skin+' '+width+' '+JSON.stringify(fits));
        assert.doesNotMatch(await card.innerText(),/\b(?:undefined|NaN)\b/);
        if(shots)await dialog.screenshot({path:path.join(shots,'04-'+(skin==='pixel-town'?'pixel':theme)+'-'+width+'.png'),animations:'disabled'});
        console.log(skin,width,'contrast hints',report.issues.contrast,'six squads',expected.bytes,'bytes');
      }
      await p.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
      assert.deepEqual(errors,[]);
    }finally{await ctx.close()}
  }
  console.log('PASS squad snapshots, summer turnover, winter, six-window limit, common scoring, ledger, keyboard, 9 views');
},{data:F.data('mid'),timeout:86000}).catch(e=>{console.error(e);process.exitCode=1});
