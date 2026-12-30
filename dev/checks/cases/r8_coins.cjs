'use strict';
// node dev/checks/cases/r8_coins.cjs <edition/live> [save|all] [late|fans]
// Use fans as a separate run for a mid-match return, an early whistle and review.
// Keep the regular and late runs as well. They close immediately at full time.
// Same mock server, virtual clubs, WebView stub and real pagehide as r6_solo.
// Pass late to hold the host mission script at kick-off, let the overlay
// take over and give it back, then withhold the side window script to closing.
// Nine saved results precede the live tenth game. The latter confirms a
// formation change, takes a prediction and a pledge, and becomes 내 한 경기.
const assert=require('node:assert/strict'),path=require('node:path');
const {withCase,fixture,club,opp,comp}=require('./r2_mock.cjs');
const live=path.resolve(process.argv[2]), shared=process.argv[3]==='all';
const data=fixture(), day=data.gameDate, id=[day,club,opp].join('|');
data.recent=[];
async function test({url,context,ctl}) {
  const ctx=await context(), files=new Map(), errors=[];
  require('./r6_lean.cjs')(live,files);
  for(const f of ['mod-minilean.js','mod-ovlean.js'])await ctx.route(url+'/'+f+'*',r=>r.fulfill({
    status:200,contentType:'text/javascript; charset=utf-8',body:files.get(f)}));
  await ctx.route('**/favicon.ico',r=>r.fulfill({status:204}));
  await ctx.addInitScript(all=>{
    localStorage.setItem('yagobi.pop.whatsnew','off');
    localStorage.setItem('yagobi.overlay',JSON.stringify({on:true,chat:true}));
    localStorage.setItem('yagobi.shopmode',all?'all':'save');
    localStorage.setItem('yagobi.fanchat',JSON.stringify({on:true,ov:true,pred:true,coin:true,don:true,mission:true}));
    window.chrome=window.chrome||{};
    window.chrome.webview={postMessage(){},addEventListener(){}};
  },shared);
  let bump=0,p,withheld=0,delayed=0;
  const late=process.argv[4]==='late', fans=process.argv[4]==='fans';
  async function open(mini) {
    const q=await ctx.newPage();
    q.books=[];
    q.on('request',r=>{
      const m=/\/mod-(fcmission|fcyearlife|fcyear|fcwords)\.js$/.exec(new URL(r.url()).pathname);
      if(m)q.books.push(m[1]);
    });
    if(mini && fans)for(const book of ['fcwords','fcyearlife']){
      await q.route('**/mod-'+book+'.js*',async r=>{await q.waitForTimeout(1300);return r.fallback();});
    }
    if(mini && late)await q.route('**/mod-fcmission.js*',r=>{withheld++;return r.abort();});
    if(!mini && late && !delayed)await q.route('**/mod-fcmission.js*',async r=>{
      delayed++; await q.waitForTimeout(2000); return r.fallback();
    });
    q.on('pageerror',e=>errors.push(e.message));
    q.on('dialog',d=>d.accept());
    await q.setViewportSize({width:mini?372:1280,height:800});
    await q.goto(url+'/'+(mini?'?mini=1&side=1':''));
    await q.waitForFunction(()=>window.YG?.state?.data,null,{timeout:20000});
    return q;
  }
  function clock(min) {
    const whistle=min===93;
    ctl({mode:'live',opp,comp,date:day,speed:1e8,start:min===1?0:min+(min>45?12:0),
      t0:Date.now()/1000,bump:++bump,whistle,period:whistle?'FullTime':min===45?'HalfTime':min<45?'FirstHalf':'SecondHalf'});
  }
  async function step(min) {
    clock(min);
    const result=await p.waitForFunction(({id,min})=>{
      const c=YG.ybx_?.C();
      if(c?.id===id && c.snap?.min>=min && c.prev)return {words:c.prev.wordsDone};
    },{id,min},{timeout:18000});
    return result;
  }
  async function leader() {
    await p.waitForFunction(id=>{const c=YG.ybx_?.C();return c?.id===id && YG.ybx_.lead() && !c.syncAt;},id,{timeout:15000});
  }
  async function snapshot() {
    return p.evaluate(async({shared,id})=>{
      const y=YG,d=y.state.data,r=y.records;
      await r.flush();
      const read=async k=>JSON.parse(await r.read(k,true)||'{}');
      const f=await read('yagobi.fanclub.'+(y.careerCanon?.(d.career)??d.career));
      const s=shared?await read('yagobi.shopall'):f.shop;
      const k=y.careerKey(d,'donmission')+'.'+encodeURIComponent(d.club);
      const book=y.loadJson(k,null),g=book?.games?.find(x=>x.id===id);
      return {paid:Object.keys(f.paid||{}),last:s?.last,log:s?.log,bet:s?.bet?.id,slips:s?.betLog,
        sea:s?.sea?.[d.season],earned:s?.earned,spent:s?.spent,gift:s?.gift,ach:s?.ach?.paid,
        yb:s?.ybE,extra:Object.values(s?.xtra||{}).reduce((a,b)=>a+b,0),
        mission:g?.r,count:book?.games?.filter(x=>x.id===id).length,
        cards:y.mcStore(d).list.filter(x=>x.id===id).length};
    },{id,shared});
  }
  async function close(q) {
    await q.goto(url+'/api/version');
    await q.close();
  }
  try {
    p=await open(false);
    await p.evaluate(async fans=>{
      const y=YG,d=y.state.data,s=y.mcStore(d);
      for(let i=0;i<9;i++){
        const date=new Date(Date.UTC(2027,7,10+i*7)).toISOString().slice(0,10);
        const home=d.club,away=d.table[2+i%6].team;
        s.list.unshift({id:[date,home,away].join('|'),date,home,away,hs:1,as:1,
          comp:d.division,season:d.season,mineHome:true,done:true,shape:i<5?'4-4-2':'4-2-3-1',
          ev:fans&&i>=5?[{k:'goal',who:d.squad[9].name,home:true,t:12,sc:'1-0'}]:[]});
      }
      y.saveJson(y.careerKey(d,'matches'),s);
      await y.records.flush();
    },fans);
    await step(1);
    await leader();
    const bet=await p.evaluate(async()=>{
      const y=YG,c=y.ybx_.C();
      c.pp={pick:'w',amt:10000};
      const button=document.createElement('button');
      button.dataset.fcbet='1';document.body.append(button);button.click();button.remove();
      await y.records.flush();
      return y.ybx_.shop().bet;
    });
    assert.equal(bet?.id,id);
    // Stop the game clock at kick-off. The owner must offer the first mission
    // even without a second score update. The overlay uses the published feed.
    await p.waitForFunction(()=>YG.ybx_.C().prev.missions?.some(x=>x.k==='first'),null,{timeout:7500});
    const ov=await ctx.newPage(), requested=[];
    ov.on('pageerror',e=>errors.push(e.message));
    ov.on('request',r=>{
      const m=/\/mod-(fcmission|fcyearlife|fcyear|fcwords)\.js$/.exec(new URL(r.url()).pathname);
      if(m)requested.push(m[1]);
    });
    await ov.setViewportSize({width:450,height:720});
    await ov.goto(url+'/?overlay=1');
    await ov.waitForFunction(()=>window.YG?.state?.data?.liveMatch?.match?.live&&window.YG.isHelper);
    await ov.waitForTimeout(3100);
    console.log('3s overlay',requested,'owner',p.books,await ov.evaluate(()=>({
      ov:!!document.querySelector('#ovFan .ov-fan'),chip:!!document.querySelector('#ovFan .fc-mission'),
      feed:JSON.parse(localStorage.getItem('yagobi.fcfeed')||'{}').px?.includes('fc-mission'),
      leader:YG.ybx_?.lead(),min:YG.ybx_?.C()?.snap?.min})));
    assert.deepEqual(requested,[]);
    assert.deepEqual(p.books,['fcmission']);
    await ov.waitForSelector('#ovFan .fc-mission',{state:'visible',timeout:7000});
    if(late){
      assert.equal(delayed,1);
      await p.evaluate(()=>YG.mods.fanchat._stop());
      await ov.waitForFunction(()=>{
        const c=YG.ybx_?.C();
        return c && YG.mods.fanchat._lead() && !c.syncAt && YG.mods.fcmission && c.tick?.some(x=>x.mission);
      },null,{timeout:15000});
      await ov.waitForSelector('#ovFan .fc-mission',{state:'visible',timeout:7500});
      assert.deepEqual(requested,['fcmission']);
      assert.equal(await ov.evaluate(()=>YG.ybx_.C().prev.missions.length),1);
      await p.evaluate(()=>YG.mods.fanchat._start());
      await p.waitForFunction(()=>YG.loadJson('yagobi.fclead',null)?.who==='main');
      await leader();
      assert.equal(await p.evaluate(()=>YG.ybx_.C().prev.missions.length),1);
      console.log('overlay handover',requested,'one mission preserved');
    }
    await close(ov);
    const senior=await p.evaluate(fans=>{
      const y=YG,c=y.ybx_.C(),fc=y.mods.fanchat._fc();
      const w=c.roster.find(w=>!w.staff && fc.fans[w.nick] && !/^(rival|mom|troll|bj|mgr)$/.test(w.per));
      if(fans)for(const f of Object.values(fc.fans))f.reg=0;
      w.reg=1;Object.assign(fc.fans[w.nick],{reg:1,since:'2025-08-01'});
      y.ybx_.save();
      return w.nick;
    },fans);
    await step(4);
    if(fans){
      await p.evaluate(()=>YG.records.flush());
      await close(p);
      clock(10); p=await open(false);
      await leader();
      await p.waitForFunction(()=>YG.ybx_.C().snap.min>=10);
    }else{
      await step(7);
      await step(8);
    }
    await p.waitForFunction(()=>YG.mods.fcyearlife && YG.mods.fcyear,null,{timeout:5500});
    assert.equal(await p.evaluate(nick=>{
      const y=YG,c=y.ybx_.C(),fc=y.mods.fanchat._fc();
      return y.mods.fcyear.badge(y.state.data,c.roster.find(w=>w.nick===nick),fc,c).includes('25학번');
    },senior),true);
    assert(!p.books.includes('fcwords'));
    await p.waitForFunction(()=>YG.ybx_.C().prev.missions?.length,null,{timeout:9000});
    const pledge=await p.evaluate(()=>{
      const fc=YG.mods.fanchat,c=YG.ybx_.C();
      if(!c.dqPg)fc._dqPg(c.roster.find(x=>!x.staff),YG.state.data.squad[9].name);
      if(!c.dqPg.done)fc._dqPg(null,null,true);
      return {sum:c.dqSum,targets:c.prev.missions.map(x=>x.k)};
    });
    assert(pledge.sum>0);
    console.log('pledge',pledge);
    if(fans){
      // Real idle slots. The history only gains a row after actual delivery.
      await p.waitForFunction(nick=>{
        const y=YG,d=y.state.data,c=y.ybx_.C();
        const a=y.loadJson(y.careerKey(d,'fcyearlife')+'.'+encodeURIComponent(d.club),[]);
        return c.prev.lifeLine && a.some(x=>x.nick===nick && x.i===0 && !x.ask);
      },senior,{timeout:32000}).catch(async e=>{
        console.log('first line state',await p.evaluate(nick=>{
          const y=YG,c=y.ybx_.C(),d=y.state.data,fc=y.mods.fanchat._fc();
          return {nick,lead:y.mods.fanchat._lead(),line:c.prev.lifeLine,quiet:y.mods.fcyearlife.quiet(c,c.snap),
            min:c.snap.min,delay:c.nextIdle-Date.now(),hot:c.prev.bf?.hot,
            spoken:y.loadJson(y.careerKey(d,'fcyearlife')+'.'+encodeURIComponent(d.club),[]),
            plan:y.mods.fcyearlife.plan(d,fc,c).map(x=>x.nick)};
        },senior));
        throw e;
      });
      console.log('10 minute join, regular spoke',p.books);
    }
    for(const t of [12,24,31,45,56,71,77]){
      await step(t);
      if(t===24 && fans){
        await p.waitForFunction(()=>YG.ybx_.C().msgs.filter(m=>m.yearPair).length>=2,null,{timeout:55000}).catch(async e=>{
          console.log('cohort state',await p.evaluate(()=>{
            const y=YG,c=y.ybx_.C(),d=y.state.data,fc=y.mods.fanchat._fc();
            return {talk:c.prev.yearTalk,min:c.snap.min,hot:c.prev.bf?.hot,big:c.bigTo-Date.now(),
              ages:y.mods.fcyear.cohorts(d,fc,c,c.roster).map(g=>g.y),pairs:c.msgs.filter(m=>m.yearPair).map(m=>m.html)};
          }));
          throw e;
        });
        const lines=await p.evaluate(()=>YG.ybx_.C().msgs.filter(m=>m.yearPair).map(m=>m.html));
        console.log('two cohorts',lines);
        assert.equal(lines.length,2);
        // Model three previously heard chapters for the final season check.
        await p.evaluate(async nick=>{
          const y=YG,d=y.state.data,k=y.careerKey(d,'fcyearlife')+'.'+encodeURIComponent(d.club);
          const heard=y.loadJson(k,[]).find(x=>x.nick===nick && x.i===0 && !x.ask);
          y.saveJson(k,['07','08','09'].map((m,i)=>({...heard,i,t:'2027-'+m+'-21'})));
          await y.records.flush();
        },senior);
      }
    }
    assert(!p.books.includes('fcwords'));
    const old=p;
    p=await open(true);
    await p.waitForFunction(id=>YG.ybx_?.C()?.id===id,id);
    await close(old);
    await leader();
    if(fans){
      assert(!p.books.includes('fcyearlife') && !p.books.includes('fcwords'));
      await step(93);
      await p.waitForFunction(()=>YG.ybx_.C().prev.wordsDone===1,null,{timeout:9000});
      const word=await p.evaluate(()=>{
        const y=YG,c=y.ybx_.C(),d=y.state.data,rows=y.mcStore(d).list;
        return {speech:c.q.filter(j=>j.fanPair==='words').map(j=>j.tpl),list:y.mods.fcwords.build(d,rows).map(w=>w.kind)};
      });
      console.log('77 minute join, whistle during load',word,p.books);
      assert(word.speech.length>0);
      await p.waitForFunction(text=>YG.ybx_.C().msgs.some(m=>m.html===text),word.speech[0],{timeout:12000});
      assert(!p.books.includes('fcyearlife'));
      ctl({mode:'idle',opp,comp,date:day,res:[2,1],bump:++bump,patch:{
        phase:'review',seasonComplete:true,readyForFinalReview:true,next:[],status:{...data.status,remaining:0}}});
      await p.waitForFunction(()=>YG.ybx_.C().prev.lifeFinish,null,{timeout:14000});
      const last=await p.evaluate(nick=>{
        const y=YG,d=y.state.data,k=y.careerKey(d,'fcyearlife')+'.'+encodeURIComponent(d.club);
        return y.loadJson(k,[]).filter(x=>x.nick===nick && x.i===3 && x.final).length;
      },senior);
      assert.equal(last,1);
      assert.deepEqual(errors,[]);
      console.log('PASS mid-match fan books, spoken lines, delayed season ending',p.books);
      return;
    }
    for(const t of [81,89])await step(t);
    await p.waitForFunction(()=>YG.mods.fcwords && YG.mods.fcyear,null,{timeout:7500});
    assert(!p.books.includes('fcyearlife'),'side reopened after its minute window');
    console.log('late join requests',p.books);
    if(late)assert(withheld>0,'side window must miss the mission module');
    const recovered=await p.evaluate(()=>{
      const c=YG.ybx_.C();
      return {sum:c.dqSum,targets:c.prev.missions?.map(x=>x.k),stake:YG.ybx_.shop().bet?.id};
    });
    console.log('handover',recovered);
    assert.equal(recovered.stake,id);
    assert(recovered.sum>=pledge.sum);
    assert.equal(recovered.targets[0],pledge.targets[0]);
    const end=await step(93);
    assert.equal((await end.jsonValue()).words,1);
    await close(p); // No flush or wait for settlement.
    ctl({mode:'idle',opp,comp,date:day,res:[2,1],bump:++bump});
    p=await open(false);
    await p.waitForFunction(()=>YG.state.data.lastMatch?.done);
    await p.waitForFunction(id=>{
      const y=YG,d=y.state.data,k=y.careerKey(d,'donmission')+'.'+encodeURIComponent(d.club);
      return y.loadJson(k,null)?.games?.some(g=>g.id===id);
    },id,{timeout:12000}).catch(async e=>{console.log('missing split',JSON.stringify(await snapshot()));throw e;});
    const a=await snapshot();
    console.log('wallet',a.earned,'paid',a.sea,'mission',a.mission,'bet',a.yb);
    assert.deepEqual(a.paid,[id]);
    assert.equal(a.last.id,id);
    assert.equal(a.log.length,1);
    assert.equal(a.cards,1);
    assert.equal(a.count,1);
    assert(!a.last.pendingMission);
    const total=a.mission.reduce((n,r)=>n+r[1],0);
    assert(total>0);
    assert.equal(a.mission.length,recovered.targets.length);
    assert.equal(a.last.mission,total);
    assert.equal(a.log[0].mission,total);
    assert.equal(a.last.normal+total,a.last.pa);
    assert.equal(a.log[0].total,a.last.pa);
    assert.equal(a.last.pa,a.sea);
    assert(a.last.dqs>=pledge.sum);
    assert.equal(a.slips.length,1);
    assert(!a.bet);
    const won=Math.round(10*(bet.odds-1))*1000;
    assert.equal(a.yb,won);
    assert.equal(a.spent,0);
    assert.equal(a.earned,a.gift+a.sea+won+(a.ach||0)+a.extra);
    const decision=await p.evaluate(async id=>{
      const y=YG,d=y.state.data;
      for(const m of ['recq','decide','match642'])await new Promise((ok,fail)=>y.loadMod(m,ok,fail));
      const rec=y.mods.decide.read(d);
      const e=rec.events.find(e=>e.kind==='form');
      y.state.mcDirect=true;y.state.mcSel=id;
      y.showView('analysis');
      y.mods.match642.render('analysis',d,true);
      return {n:e?.b.n,confirmed:e?.confirmed,after:e?.after?.map(g=>g.id)};
    },id);
    console.log('decision',JSON.stringify(decision));
    assert.equal(decision.n,5);
    assert.equal(decision.confirmed,day);
    assert.equal(decision.after.at(-1),id);
    await p.waitForSelector('.md-pick',{state:'attached',timeout:12000});
    await p.locator('.md-pick').evaluate(f=>{f.querySelector('input').value='가상 경기';f.requestSubmit();});
    assert.deepEqual(await p.evaluate(()=>{const t=YG.storyPick(YG.state.data)?.p;return [t?.id,t?.line];}),[id,'가상 경기']);
    assert.equal(await p.evaluate(()=>{
      const d=YG.state.data;
      return !!YG.storyPick({...d,lastMatch:{...d.lastMatch,as:'0'}});
    }),false,'a different score invalidates the choice');
    await p.evaluate(()=>YG.records.flush());
    await close(p);
    p=await open(false);
    await p.waitForFunction(()=>YG.state.data.lastMatch?.done);
    await p.waitForTimeout(1800);
    const b=await snapshot();
    for(const k of ['paid','mission','count','log','slips','sea','spent','yb','cards'])assert.deepEqual(b[k],a[k],k);
    assert.equal(b.earned,b.gift+b.sea+won+(b.ach||0)+b.extra);
    assert.equal(await p.evaluate(()=>YG.storyPick(YG.state.data)?.p.id),id);
    assert.deepEqual(errors,[]);
    console.log('PASS',shared?'all':'save','same game, switch, close, reopen',{paid:b.sea,missions:b.mission,won});
  } finally {await ctx.close();}
}
withCase(live,test,{data,timeout:190000}).catch(e=>{console.error(e);process.exitCode=1;});
