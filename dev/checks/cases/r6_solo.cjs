'use strict';
// node dev/checks/cases/r6_solo.cjs <edition/live> [round count] [all|save] [built]
// Like small_window_solo, only local documents with a WebView stub. A 4-team
// double round robin, six fixtures for the manager (one full home/away season).
const assert = require('node:assert/strict'), path = require('node:path');
const {withCase, fixture, club, comp} = require('./r2_mock.cjs');
const base = fixture(), live = path.resolve(process.argv[2]);
const count = +(process.argv[3] || 6), shared = process.argv[4] === 'all';
base.table = base.table.slice(0, 4);
base.status.size = 4;
base.status.remaining = 6;
const rooms = ['', '?mini=1&side=1', '?mini=1'];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [], failures = [];
const check = (value, label) => {if (!value) {failures.push(label); console.error('FAIL', label);}};
async function test({url, ctl, context}) {
  const ctx = await context();
  if(process.argv[5]==='built'){
    const files=new Map();
    require('./r6_lean.cjs')(live,files);
    await ctx.route(url+'/mod-minilean.js*', r=>r.fulfill({
      status:200,contentType:'text/javascript; charset=utf-8',body:files.get('mod-minilean.js')
    }));
  }
  // The mock mirrors the live and final match when away. Its recent row always
  // has home=true and copies the stadium score. Keep that row manager-relative.
  await ctx.route('**/api/live*', async route => {
    const response=await route.fetch(), d=await response.json();
    if (d.lastMatch?.mineHome===false && d.recent?.[0]) {
      const r=d.recent[0]; Object.assign(r,{home:false, gf:2,ga:1,res:'W'});
    }
    await route.fulfill({response,json:d});
  });
  await ctx.addInitScript(shared => {
    localStorage.setItem('yagobi.pop.whatsnew', 'off');
    localStorage.setItem('yagobi.shopmode', shared ? 'all' : 'save');
    localStorage.setItem('yagobi.fanchat', JSON.stringify({on:true, ov:true, pred:true}));
    window.chrome = window.chrome || {};
    window.chrome.webview = {postMessage(){},addEventListener(){}};
  }, shared);
  let p, bump=0, round, id, stamp, day, rival, away, paid=0, won=0, lost=0, purchase;
  const view = async q => q.evaluate(() => {
    const c=window.YG?.ybx_?.C(), s=window.YG?.mods?.fanchat?._fc()?.shop;
    const feed=JSON.parse(localStorage.getItem('yagobi.fcfeed')||'{}');
    return {id:c?.id, lead:c && YG.ybx_.lead(), sync:!!c?.syncAt, minute:c?.snap?.min, last:s?.last?.id,
      bet:s?.bet?.id, tail:c?.msgs?.slice(-4).map(m=>[m.id,m.at]), mid:c?.mid, msgs:c?.msgs?.length, n:feed.rows?.length, feed:feed.id,
      over:c?.over, settled:c?.settled, earned:s?.earned, spent:s?.spent, ybE:s?.ybE, eq:s?.eq?.pitch};
  });
  async function open(k) {
    const next = await ctx.newPage();
    next.on('pageerror', e => errors.push(String(e)));
    next.on('dialog', d => d.accept());
    await next.setViewportSize({width:k ? 372 : 1280, height:800});
    await next.goto(url + '/' + rooms[k]);
    await next.waitForFunction(() => window.YG?.state?.data, null, {timeout:20000});
    return next;
  }
  const ready = async (q, minute) => {
    await q.waitForFunction(({id,minute}) => {
      const c=YG.ybx_?.C();
      return c?.id === id && c.snap?.min >= minute && c.prev;
    }, {id,minute}, {timeout:13000}).catch(async e => {console.log('wait', id, minute, await view(q)); throw e;});
  };
  const step = async minute => {
    const end = minute === 93;
    ctl({mode:'live', opp:rival, date:day, away, speed:1e8, start:minute===1?0:minute+(minute>45?12:0),
      t0:Date.now()/1000, bump:++bump, whistle:end, period:end?'FullTime':minute===45?'HalfTime':minute<45?'FirstHalf':'SecondHalf'});
    await ready(p, minute);
  };
  async function change(k, minute, overlap) {
    const old=p, v=await view(old);
    await old.evaluate(() => YG.records.flush());
    const leave=async()=>{await old.goto(url+'/api/version');await old.close();};
    if(!overlap) await leave();
    p=await open(k);
    if(minute) {
      await ready(p,minute);
      if(overlap) {
        await sleep(2400);
        const pair = await Promise.all([old,p].map(view));
        console.log('overlap', minute, JSON.stringify(pair));
        check(pair.filter(x=>x.lead).length===1,stamp+'two chat leaders '+minute);
        await leave();
      }
      await p.waitForFunction(() => YG.ybx_.lead() && !YG.ybx_.C()?.syncAt, null, {timeout:9000});
      const w=await view(p);
      console.log('takeover',minute,JSON.stringify([v,w]));
      check(w.bet===id, stamp+'prediction at '+minute);
      check(w.eq==='check',stamp+'purchase at '+minute);
      check((w.mid||0)>=(v.mid||0),stamp+'lost chat lines '+minute);
      const continuity=await p.evaluate(tail=>{
        const rows=YG.ybx_.C().msgs;
        return new Set(rows.map(m=>m.id)).size===rows.length &&
          tail.every(([id,at])=>rows.filter(m=>m.id===id && m.at===at).length===1);
      },v.tail);
      check(continuity,stamp+'chat ids missing or duplicated '+minute);
    } else if(overlap) await leave();
  }
  async function snapshot() {
    return p.evaluate(async ({id, shared}) => {
      const d=YG.state.data, r=YG.records, k=YG.careerKey(d,'matches');
      await r.flush();
      const rec=JSON.parse(await r.read(k,true)||'{}');
      const key='yagobi.fanclub.'+(YG.careerCanon?YG.careerCanon(d.career):d.career);
      const fc=JSON.parse(await r.read(key,true)||'{}'), s=shared?JSON.parse(await r.read('yagobi.shopall',true)||'{}'):fc.shop;
      const row=rec.list?.find(x=>x.id===id);
      return {keys:rec.list?.map(x=>x.id), points:row?.pts?.map(x=>x.t), goals:row?.ev?.filter(x=>x.k==='goal').map(x=>x.sc),
        players:row?.hMen?.length, paid:Object.keys(fc.paid||{}), last:s?.last, earned:s?.earned, spent:s?.spent,
        ach:s?.ach?.paid, gift:s?.gift, xtra:s?.xtra, ybE:s?.ybE, sea:s?.sea, pitch:s?.own?.['pitch.check'], price:s?.paid?.['pitch.check']?.[0],
        slips:s?.betLog?.map(x=>[x.day,x.pick,x.res]), open:s?.bet?.id, log:s?.log?.map(x=>[x.day,x.total])};
    },{id,shared});
  }
  try {
    p=await open(0);
    for(round=0;round<count;round++){
      day=new Date(Date.UTC(2027,9,20+7*round)).toISOString().slice(0,10);
      rival=base.table[1+round%3].team;
      away=round%6>=3;
      id=[day,away?rival:club,away?club:rival].join('|');
      stamp=day+' ';
      await step(1);
      await p.waitForFunction(() => YG.ybx_.lead() && !YG.ybx_.C().syncAt, null, {timeout:8000});
      const hit=round%2===0, pick=hit?'w':'d';
      const entry=await p.evaluate(async ({round,pick})=>{
        const y=YG, shop=y.shop.__x, c=y.ybx_.C();
        if(!round) y.shop.__x3.buy('pitch','check');
        c.pp={pick,amt:10000};
        // Real delegated click path, even when this layout hides the prediction panel.
        const b=document.createElement('button');b.dataset.fcbet='1';document.body.append(b);b.click();b.remove();
        await y.records.flush();
        const s=shop.shop();
        return {bet:s.bet,spent:s.spent,owned:s.own['pitch.check'],price:s.paid?.['pitch.check']?.[0],eq:s.eq.pitch};
      },{round,pick});
      console.log('entry',JSON.stringify(entry));
      assert.equal(entry.bet?.id,id);
      assert.equal(entry.bet.pick,pick);
      assert(entry.owned && entry.eq==='check');
      if(!round) purchase=entry.price;
      if(hit) won+=Math.round(10*(entry.bet.odds-1))*1000;
      else lost+=10000;
      for(const m of [5,12,18,25]) await step(m);
      await p.waitForFunction(id=>{const f=JSON.parse(localStorage.getItem('yagobi.fcfeed')||'{}');return f.id===id && f.rows?.length;},id,{timeout:8500});
      await change(1,25,round%2===0);
      for(const m of [31,38,43,45]) await step(m);
      await change(2,45,round%2!==0);
      for(const m of [50,55,61,67,71,78,84,89,93]) await step(m);
      console.log('final',JSON.stringify(await view(p)));
      // Close directly on the whistle on two dates, even before the post-match
      // report. Real navigation fires pagehide, without a test-side flush.
      if(round%3===1) {await p.goto(url+'/api/version');await p.close();}
      ctl({mode:'idle',opp:rival,date:day,res:away?[1,2]:[2,1],away,bump:++bump});
      if(round%3===1) p=await open(0);
      else {
        await p.waitForFunction(()=>!YG.state.data.liveMatch.match?.live);
        await change(0,0,round%2===0);
      }
      await sleep(3200);
      const s=await snapshot();
      console.log('saved',JSON.stringify(s));
      if(!round && process.env.YG_RUN) {
        await p.evaluate(()=>YG.loadMod('fanchat',()=>YG.shop.open('')));
        await p.waitForSelector('#ys2 .ys2-head');
        await sleep(500);
        await p.locator('#ys2 .ys2-head').screenshot({path:path.join(process.env.YG_RUN,'solo-shop.png')});
      }
      check(s.keys?.filter(k=>k===id).length===1,stamp+'one record');
      check(s.points?.length>10 && s.points[0]===1 && s.points.at(-1)>=89 && s.players>=11,stamp+'chart and players');
      check(s.goals?.length===3 && new Set(s.goals).size===3,stamp+'three goals');
      check(s.paid.length===round+1 && s.paid.includes(id) && s.last?.id===id,stamp+'paid once');
      check(s.slips?.length===round+1 && s.slips[0][0]===day && s.slips[0][1]===pick && !s.open,stamp+'one closed bet');
      check(s.log?.length===round+1 && s.log[0][0]===day,stamp+'one reward');
      paid+=s.last?.pa||0;
      check(s.log?.reduce((n,x)=>n+x[1],0)===paid,stamp+'reward sum');
      check(s.ybE===won && s.spent===purchase+lost,stamp+'winnings and stake');
      check(s.pitch && s.price===purchase,stamp+'purchase retained');
      const extra=Object.values(s.xtra||{}).reduce((n,x)=>n+x,0);
      check(s.sea?.[base.season]===paid,stamp+'season coins');
      check(s.earned===s.gift+paid+won+(s.ach||0)+extra,stamp+'all credits accounted for');
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(failures,[]);
    console.log('PASS',count,'matches',shared?'all':'save',{purchase,paid,won,lost});
  } finally {await ctx.close();}
}
withCase(live,test,{data:base,timeout:count*100000+60000}).catch(e=>{console.error(e);process.exitCode=1;});
