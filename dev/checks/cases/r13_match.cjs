'use strict';
// Local-only performance scenario. The caller supplies r2_mock.withCase and
// its isolated context, both builds' static routes, instrumentation and cleanup.
const assert = require('node:assert/strict');

module.exports = async function runGame13({ ctx, ctl, url, fx, phase, ready }) {
  const endpoint = new URL(url);
  assert.equal(endpoint.protocol,'http:');
  assert.equal(endpoint.hostname,'127.0.0.1');
  assert(endpoint.port && !endpoint.username && !endpoint.password);
  const origin = endpoint.origin;
  const get = async () => {
    const r=await fetch(origin+'/api/live',{redirect:'error',signal:AbortSignal.timeout(8000)});
    assert(r.ok);
    return r.json();
  };

  // Derive the day, opponents and squad from the caller's synthetic data. This
  // prevents divergence between the match, the application and the side panel.
  await ctl(fx.control('mid'));
  const d=await get();
  const g=d.next[0], day=d.gameDate;
  assert(g?.opp && d.squad.length>=14 && day);
  const now={...g,home:true,date:day};
  const next=[now,...d.next.slice(1)];
  const control = n => ({
    mode:'live', date:day, opp:now.opp, comp:now.comp, more:true, bench:true, subs:true,
    start:n+(n>45?12:0), speed:1e8, t0:Date.now()/1000,
    period:n>=93?'FullTime':n>45?'SecondHalf':n===45?'HalfTime':'FirstHalf',
    patch:{next,fixtures:next}
  });

  // srv.py substitutes the 11th player at 62 but also makes him score at 71.
  // Resolve that fixture inconsistency before timing. The actual player who came
  // on at 62 was still on the pitch at 71. Do not change the server or UI code.
  const fixed=new Map();
  for(const n of [71,84,93]){
    await ctl(control(n));
    const m=(await get()).liveMatch.match;
    const incident=m.hInc.find(i=>+i.time===71);
    const before=m.hMen.find(p=>p.name===incident.p);
    const after=m.hMen.find(p=>+p.on===62);
    assert(+before.off===62 && before.goals===1 && after && (!after.off || +after.off>71));
    before.goals=0;
    incident.p=after.name;
    after.goals++;
    fixed.set(n,m);
  }

  // One shared temporary origin for the three normal URLs. Do not disable the
  // chat, the post-match flow or any application timers. Use distinct random
  // sequences in the two auxiliary pages, since a writer id also uses random().
  await ctl(control(6));
  const pages={},errors=[],checks=[];
  let current='setup';
  const watch = async (role,size,seed) => {
    const p=await ctx.newPage();
    pages[role]=p;
    p.on('pageerror',e=>errors.push({role,phase:current,error:e.message.slice(0,200)}));
    p.on('dialog',d=>d.dismiss().catch(()=>{}));
    if(size)await p.setViewportSize(size);
    if(seed)await p.addInitScript(seed=>{
      let r=seed; Math.random=()=>((r=r*16807%2147483647)/2147483647);
    },seed);
    return p;
  };
  const main=await watch('main');
  await fx.setup(main,'claude-classic');
  await main.addInitScript(()=>{
    localStorage.setItem('yagobi.v6.lcol2','chat');
    localStorage.setItem('yagobi.overlay',JSON.stringify({when:'match',on:true}));
    localStorage.setItem('yagobi.fanchat',JSON.stringify({on:true,ov:true}));
  });
  await main.goto(origin+'/',{waitUntil:'domcontentloaded'});
  await main.waitForFunction(()=>window.YG?.state?.data?.liveMatch?.match?.live &&
    !!YG.mods?.rooms && typeof YG.navGo==='function',null,{timeout:30000});
  await main.evaluate(()=>{if(YG.state.view!=='game')YG.navGo('game');});
  await main.waitForFunction(()=>{
    const C=window.YG?.mods?.fanchat?._debug?.();
    return !!(document.querySelector('#view-game.on .mtc-live')?.offsetWidth &&
      C?.snap && !C.syncAt && C.msgs?.length>=3 && localStorage.getItem('yagobi.fcfeed'));
  },null,{timeout:30000});

  const side=await watch('side',{width:372,height:720},9137);
  await side.goto(origin+'/?mini=1&side=1',{waitUntil:'domcontentloaded'});
  await side.waitForFunction(()=>!!document.querySelector('#view-mini .sd .sd-who'),null,{timeout:25000});
  const ov=await watch('ov',{width:440,height:400},8431);
  await ov.goto(origin+'/?overlay=1',{waitUntil:'domcontentloaded'});

  // Only read the matching event and small DOM fields. Avoid innerText on the
  // whole view: traversing or forcing a layout there distorts a frame profile.
  function readStep({role,n,period,view,score,report,diag}) {
    const state=window.YG?.state, data=state?.data, m=data?.liveMatch?.match;
    const live=!!m?.live, done=!!m?.done, t=m?.time;
    const result=data?.recent?.[0];
    const seen=m && m.hs!=null && m.as!=null ? (+m.hs)+'-'+(+m.as) : '';
    const src={time:t,score:seen,period:m?.period,done,live};
    const posted=!live&&+result?.gf===2&&+result?.ga===1&&result.date===data?.gameDate;
    const matches=report ? posted : (live&&t===n+':00'&&m?.period===period&&seen===score&&done===(n===93));
    if(!matches&&!diag)return false;
    const men=m?.hMen||[], away=m?.aMen||[];
    const events=report?true:
      (n<12||m.hInc?.some(i=>+i.time===12)) &&
      (n<31||m.aInc?.some(i=>+i.time===31)) &&
      (n<38||men.some(p=>p.yellow)) &&
      (n<62||(men.some(p=>+p.on===62)&&men.some(p=>+p.off===62))) &&
      (n<71||m.hInc?.some(i=>+i.time===71&&i.p===men.find(p=>+p.on===62)?.name)) &&
      (n<84||away.some(p=>p.red));
    const visible=el=>!!(el&&el.offsetWidth&&el.offsetHeight);
    let dom=false;
    if(role==='main'){
      const pane=document.querySelector('#view-'+view+'.on');
      const board=pane?.querySelector('.mtc-sb, .sbx');
      const clock=board?.querySelector('.sbx-clk b')?.textContent?.trim();
      const digits=[...(board?.querySelectorAll('.sbx-score .d')||[])].map(x=>x.textContent.trim()).join('-');
      const active=visible(pane)&&state.view===view;
      src.view=state?.view;
      src.board=digits;src.clock=clock;
      src.halfPanel=!!document.querySelector('.hts, .hts2, .ht-ov');
      if(report)dom=active&&!pane.querySelector('.mtc-live');
      else if(view!=='game')dom=active&&!pane.querySelector('.mod-wait,.ol-wait') &&
        (pane.textContent||'').trim().length>25;
      else dom=active&&digits===score&&(n===93||clock===t);
    } else if(role==='side'){
      const panel=document.querySelector('#view-mini .sd');
      const line=panel?.querySelector('.sd-who');
      const head=line?.querySelector('b[title]')?.textContent||'';
      const header=panel?.querySelector('.sd-ttl')?.textContent||'';
      const minute=line?.querySelector('span')?.textContent||'';
      const booked=panel?.textContent.includes('1장');
      src.header=header.trim().slice(0,30);src.head=head.slice(0,42);src.minute=minute.slice(0,58);src.booked=booked;
      // mcMinute displays 12:00 as the 13th minute. At the whistle
      // matchOnNow() becomes false and the side window returns to its menu.
      if(report||n===93)dom=visible(panel)&&!!panel.querySelector('[data-sd=menu]');
      else dom=visible(panel)&&head.includes(score)&&line?.textContent.includes((n+1)+'분')&&
        (n!==38||booked);
    } else {
      const root=document.getElementById('ovRoot');
      const rows=root?.querySelectorAll('.ov-fan .ovf-rl .fc-m');
      const visibleRows=visible(root?.querySelector('.ov-fan .ovf-rl'));
      src.rows=rows?.length||0;src.open=visibleRows;src.rest=!!document.documentElement.classList.contains('ov-rest');
      // Chat must stand down on the team-talk and final-result screens.
      dom=!!root&&(report||n===45||n===93 ? !visibleRows : visibleRows&&src.rows>0);
    }
    src.events=!!events;src.matches=!!matches;src.dom=!!dom;
    return diag||matches&&events&&dom ? src : false;
  }

  const observe=async(n,view='game',report=false)=>{
    const spec={n,view,report,score:n>=71?'2-1':n>=31?'1-1':n>=12?'1-0':'0-0',period:control(n).period};
    const row={phase:current,n,view,report};
    await Promise.all(Object.entries(pages).map(async([role,p])=>{
      const arg={...spec,role};
      let handle;
      try {
        handle=await p.waitForFunction(readStep,arg,{polling:65,timeout:current==='setup'?30000:12000});
        row[role]=await handle.jsonValue();
      } catch(e) {
        const state=await p.evaluate(readStep,{...arg,diag:true}).catch(()=>null);
        throw Error(current+' '+role+' expected '+JSON.stringify(spec)+' got '+JSON.stringify(state)+' '+e.message.slice(0,170));
      } finally {
        if(handle)await handle.dispose();
      }
    }));
    await Promise.all(Object.values(pages).map(p=>p.evaluate(()=>new Promise(done=>
      requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))));
    checks.push(row);
  };

  await observe(6);
  await Promise.all(Object.values(pages).map(p=>p.evaluate(async()=>{await document.fonts.ready;})));
  await ready({main,side,ov});
  const steps=[
    ['quiet1',7],['quiet2',8],['quiet3',9],['quiet4',10],
    ['goal',12],['room_squad',13,'squad@now'],['room_market',14,'market'],['room_game',15,'game'],
    ['equalizer',31],['card',38],['halftime',45],['restart',46],['sub',62],
    ['winner',71],['red',84],['finish',93]
  ];
  for(const [name,n,nav] of steps){
    current=name;
    await phase(name);
    if(nav)await main.evaluate(key=>{YG.navGo(key);},nav);
    const config=control(n);
    if(fixed.has(n))config.match=fixed.get(n);
    await ctl(config);
    await observe(n,nav?nav.split('@')[0]:'game');
  }

  // Finish FM's delayed second update under the same final-whistle phase.
  const final=fixed.get(93);
  const finished={...now,res:'W',gf:2,ga:1};
  const lastMatch={...final,live:false,done:true,potm:final.hMen[9].name,potmRating:8.1,
    scorers:final.hInc.map(i=>i.p+' '+i.time).join(', ')};
  const S=d.status;
  const status={...S,played:S.played+1,won:S.won+1,points:S.points+3,
    goalsFor:S.goalsFor+2,goalsAgainst:S.goalsAgainst+1,remaining:Math.max(0,S.remaining-1)};
  const table=d.table.map(r=>!r.mine?r:{...r,played:status.played,won:status.won,
    points:status.points,gf:status.goalsFor,ga:status.goalsAgainst,gd:status.goalsFor-status.goalsAgainst});
  await ctl({mode:'idle',date:day,bump:25,patch:{
    lastMatch,status,table,next:next.slice(1),fixtures:next.slice(1),
    matches:[...(d.matches||[]),finished],recent:[finished,...d.recent]
  }});
  await observe(93,'game',true);
  return {checks,errors};
};
