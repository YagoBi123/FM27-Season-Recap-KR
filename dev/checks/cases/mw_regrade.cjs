'use strict';
// node dev/checks/cases/mw_regrade.cjs ai/SeasonRecapAI/live
// The mock accepts loopback requests only. MW_SHOTS optionally saves just the new section.
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path');
const {withCase}=require('./r2_mock.cjs'), F=require('./r5_fixture.cjs'), {scan}=require('./r5_audit.cjs');
const live=path.resolve(process.argv[2]), shots=process.env.MW_SHOTS;
const source=fs.readFileSync(path.join(live,'app.js'),'utf8'), hook='window.YG.ftLook = feLook;';
assert(source.includes(hook));
const mockApp=source.replace(hook,()=>hook+'window.__tickWindow=checkWindows;');

function init(base){
  const W=YG.wr, ui=YG.mods.winreport;
  const ensure=(ok,why)=>{if(!ok)throw Error(why)};
  const end='2027-09-01', day=n=>new Date(Date.parse(end)+n*864e5).toISOString().slice(0,10);
  const players=['윤가온','윤가온','유하늘','성해솔'], left=['김초롱','나우빈'];
  const transfer=(name,i,out=false)=>({id:(out?800:700)+i,player:name,date:day(-38+i),
    club:base.table[1+i].team,fee:i===3?null:['£8M','£4M','£1M'][i],amount:[8e6,4e6,1e6,0][i],
    loan:i===3,vmin:'£3M',vmax:'£5M'});
  // Two men have exactly the same name. Reverse their order in both sources.
  const games=[-99,-96,-93,-90,-87,-84,-36,-29,-21,-14,-7,
    4,9,14,19,24,29,35,41,47,53,59,65,71,77,84].map((n,i)=>{
    const win=n>0?i%4!==0:i%4===0, gf=win?2:i%3?1:0, ga=1;
    const men=[3,2,1,0].filter(k=>n>=-38+k&&!(k===2&&n===41)).map(k=>{
      const rating=+([7.65,6.15,6.95,7.15][k]+(i%5-2)*.15).toFixed(2);
      return {m:{id:String(700+k),name:players[k],rating},n:players[k],sub:false,min:90};
    });
    return {date:day(n),opp:base.table[1+i%7].team,comp:base.division,home:!!(i%2),
      season:base.season,league:true,lg:true,gf,ga,res:gf>ga?'W':gf<ga?'L':'D',
      men:[9,35,71].includes(n)?[]:men};
  });
  YG.mods.recq.rows=d=>games.filter(g=>g.date<=d.gameDate);
  function sample(key,n,count=4,sales=2,apps=12){
    const buys=players.slice(0,count).map((name,i)=>transfer(name,i));
    const sells=left.slice(0,sales).map((name,i)=>transfer(name,i,true));
    const squad=buys.map((b,i)=>({id:b.id,name:b.player,pos:['ST','CM','DL','AMR'][i],age:21+i,
      apps,starts:apps,minutes:90*apps,goals:[6,0,1,3][i],assists:[2,0,0,1][i],
      rating:[7.65,6.15,6.95,7.15][i],valueMin:n<30?'£3M':['£8M','£2M','£3M','£4M'][i],
      valueMax:n<30?'£5M':['£10M','£3M','£4M','£5M'][i]})).reverse().concat(base.squad);
    const gone=sells.map((s,i)=>({id:s.id,name:s.player,date:s.date,nowClub:s.club,
      nowApps:i+7,nowRating:6.6+i*.5,nowVmin:i?null:'£3M',nowVmax:i?null:'£4M'}));
    const recent=games.filter(g=>g.date<=day(n)).slice().reverse();
    return {...base,career:'채점'+key+'|2026-07-01',gameDate:day(n),squad,gone,
      recent,market:{arrivals:buys,departures:sells}};
  }
  const get=d=>W.saved(d)['2027-S'];
  async function tick(d){
    await window.__tickWindow(d);
    // Allow an already loaded recq module to complete its callback.
    await new Promise(ok=>setTimeout(ok,0));
    return get(d);
  }
  window.__regrade=async stage=>{
    if(stage===0){
      ensure(!await tick(sample('없음',1,0,0)),'empty report');
      const d=sample('기록',3,4,2,2), r=await tick(d);
      ensure(r?.chk?.[0]&&!r.chk[30]&&!r.chk[90],'initial checkpoints');
      ui.open(d,r);
      return;
    }
    if(stage===30){
      const last=await tick(sample('기록',29));
      ensure(!last.chk[30],'30 too early');
      const votes=['#700','#701'].map(id=>last.votes?.[id]);
      ensure(votes.includes('up')&&votes.includes('down'),'two names shared a vote');
      const d=sample('기록',30,4,2,6), r=await tick(d);
      ensure(r.chk[30]?.at===d.gameDate&&!r.chk[90],'month measured from deadline');
      ensure(r.chk[30].buys.length===4&&r.chk[30].sells.length===2,'partial checkpoint');
      window.__first=JSON.stringify(r.chk[30]);
      ui.open(d,r);
      return;
    }
    if(stage===90){
      const prior=await tick(sample('기록',89));
      ensure(!prior.chk[90]&&JSON.stringify(prior.chk[30])===window.__first,'month changed');
      const d=sample('기록',93), r=await tick(d), c=r.chk[90];
      ensure(c?.at===d.gameDate&&/^[SABCDF]$/.test(c.grade),'first available 90-day read');
      const find=id=>c.buys.find(x=>+x.id===id), a=find(700), b=find(701);
      ensure(a&&b&&a.key!==b.key&&+a.avg>+b.avg,'duplicate name mixed up');
      ensure(a.values.length===15&&a.values.filter(x=>x!=null).length===12,'unknown ratings');
      ensure(a.values.every((v,i)=>v==null?b.values[i]==null:v>7&&b.values[i]<7),'id match');
      ensure(find(702).values.filter(x=>x!=null).length===11,'unused player');
      ensure(+a.lo>+b.lo&&+a.hi>+b.hi,'current values');
      const changed=sample('기록',105,4,2,0);
      changed.season='2028/29';changed.market={arrivals:[],departures:[]};changed.gone=[];
      const again=await tick(changed);
      ensure(JSON.stringify(again.chk)===JSON.stringify(r.chk),'snapshots replaced after rollover');
      ui.open(d,r);
      return new TextEncoder().encode(JSON.stringify(r.chk)).length;
    }
    if(stage==='solo'){
      const create=async(k,inCount,outCount,apps)=>{
        const d=sample(k,1,inCount,outCount,1);
        await tick(d);
        const later=sample(k,90,inCount,outCount,apps);
        return [later,await tick(later)];
      };
      const box=document.createElement('div');
      const [d,r]=await create('단독',1,0,12);
      // £8M for a £4M player scores 0. A hit scores 4. Half of each means 2 (D).
      ensure(r.grade[0]==='F'&&r.chk[90].buys[0].key==='hit'&&r.chk[90].grade==='D','equal blend');
      box.innerHTML=ui.html(d,r);
      ensure(box.querySelector('.mwrg-buy')&&!box.querySelector('.mwrg-gone'),'buy only');
      const [small,s]=await create('세경기',1,0,3);
      ensure(s.chk[90].grade==null,'three appearances must wait');
      box.innerHTML=ui.html(small,s);
      ensure(/아직\s*일러요/.test(box.textContent),'waiting label');
      const [sale,t]=await create('보냄',0,1,0);
      box.innerHTML=ui.html(sale,t);
      ensure(!box.querySelector('.mwrg-buy')&&box.querySelector('.mwrg-gone'),'sell only');
      const bad='<b id=rg_bad>검사</b>';
      r.buys[0].name=bad;r.chk[90].buys[0].name=bad;
      box.innerHTML=ui.html(d,r);
      ensure(!box.querySelector('#rg_bad'),'unsafe name');
    }
  };
}

withCase(live,async({context,url,ctl})=>{
  const base=F.data('mid');
  ctl({mode:'idle',date:base.gameDate,patch:base});
  if(shots)fs.mkdirSync(shots,{recursive:true});
  for(const [skin,theme] of [['claude-classic','dark'],['claude-white','light'],['pixel-town','dark']]){
    const ctx=await context({viewport:{width:1456,height:1320},reducedMotion:'reduce'});
    try{
      const p=await ctx.newPage(), errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      p.setDefaultTimeout(7000);
      await F.setup(p,skin);
      await p.addInitScript(t=>{
        localStorage.setItem('yagobi.theme',t);
        for(const k of ['window','bigmatch','whatsnew','program','review','rewind'])localStorage.setItem('yagobi.pop.'+k,'off');
      },theme);
      await p.route(u=>u.origin===url&&u.pathname==='/app.js',r=>r.fulfill({contentType:'application/javascript',body:mockApp}));
      await p.goto(url);await F.ready(p,skin);
      for(const key of ['recq','winreport'])await p.evaluate(k=>new Promise((ok,no)=>YG.loadMod(k,ok,no)),key);
      await p.evaluate(init,base);
      const stage=n=>p.evaluate(k=>window.__regrade(k),n);
      const card=p.locator('.mwrg'), tab=n=>card.locator('[data-mw-check="'+n+'"]');
      const pick=async n=>{
        await tab(n).focus();await p.keyboard.press('Enter');
        assert(await tab(n).evaluate(b=>b.matches('[aria-selected="true"],[aria-pressed="true"]')),'inactive '+n);
      };
      const close=async()=>{await p.keyboard.press('Escape');await card.waitFor({state:'detached'})};
      await stage('solo');await stage(0);
      assert.equal(await card.count(),0,'nothing is judged again on the closing day');
      const votes=p.locator('.twx-w').filter({hasText:'윤가온'});
      assert.equal(await votes.count(),2);
      for(const [i,choice] of [[0,'up'],[1,'down']]){
        const b=votes.nth(i).locator('[data-v="'+choice+'"]');
        await b.focus();await p.keyboard.press('Space');
        assert.equal(await b.getAttribute('aria-pressed'),'true');
      }
      await close();await stage(30);
      assert(await tab(30).isEnabled()&&await tab(90).isDisabled());
      await pick(0);await pick(30);await close();
      const bytes=await stage(90);
      assert(await tab(90).evaluate(b=>b.matches('[aria-selected="true"],[aria-pressed="true"]')),'initial latest');
      await pick(30);await pick(90);
      assert.equal(await card.locator('.mwrg-buy').count(),4);
      assert.equal(await card.locator('.mwrg-buy .mwrg-cell').count(),60);
      assert(await card.locator('.mwrg-grade').count()&&await card.locator('.mwrg-gone').count());
      assert.match(await card.innerText(),/내 생각과 (?:맞았|달랐)어요/);
      assert.match(await card.innerText(),/15경기\s*(?:가운데|중)\s*12경기/);
      for(const width of skin==='pixel-town'?[1456]:[1280,1456,1920,2203]){
        await p.setViewportSize({width,height:1320});await p.evaluate(()=>document.fonts.ready);
        await card.scrollIntoViewIfNeeded();await p.waitForTimeout(320);
        const audit=await p.evaluate(scan,{selector:'.mwrg'});
        assert.deepEqual([audit.issues.clip,audit.issues.scroll,audit.issues.overlap],[0,0,0],JSON.stringify(audit.samples));
        assert(await card.evaluate(el=>{
          const r=el.getBoundingClientRect(),dialog=el.closest('.tw-box');
          return r.left>=-1&&r.right<=innerWidth+1&&el.scrollWidth<=el.clientWidth+1&&dialog.scrollWidth<=dialog.clientWidth+1;
        }),skin+' '+width+' overflow');
        assert.doesNotMatch(await card.innerText(),/\b(?:undefined|NaN)\b/);
        if(shots)await card.screenshot({path:path.join(shots,'05-'+(skin==='pixel-town'?'pixel':theme)+'-'+width+'.png'),animations:'disabled'});
        console.log(skin,width,'contrast hints',audit.issues.contrast,'three checkpoints',bytes,'bytes');
      }
      await close();assert.deepEqual(errors,[]);
    }finally{await ctx.close()}
  }
  console.log('PASS 0, 30, 90 days, IDs, votes, grade, missing games, one-way trades, season rollover, keyboard and 9 views');
},{data:F.data('mid'),timeout:86000}).catch(e=>{console.error(e);process.exitCode=1});
