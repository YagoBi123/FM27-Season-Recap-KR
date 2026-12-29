'use strict';
// node dev/checks/cases/r5_coin_probe.cjs <edition/live>
// A failing balance is reported after all combinations, independently of r3_wallet_test.
// Only the local fixture's two documents. Never start a host, send commands or read a save.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const {withCase} = require('./r2_mock.cjs');
const live = path.resolve(process.argv[2]);
const read = name => fs.readFileSync(path.join(live, name), 'utf8');
const app = read('app.js'), chat = read('mod-fanchat.js');
function slice(a, b) {
  const i = app.indexOf(a), j = app.indexOf(b, i+1);
  assert(i >= 0 && j > i, a);
  return app.slice(i,j);
}
// The store is the same extraction as r3_wallet_test. Keep all FC code in its real closure.
const store = 'var isHelper=/[?&](overlay|mini)=1/.test(location.search);' + slice('  function loadJson(key,', '  var SJ =') + slice('  function recordKind(', '  var records = ');
const api = String.raw`
  window.lab = {
    start() { return !!fcLoad(Y.state.data); },
    prepare(d,m) {
      C = newChat(d,m,true,true);
      C.snap = snapOf(d,m,true);
      C.prev = {us:m.hs,ts:m.as,min:parseInt(m.time,10),ckAt:Date.now(),ck:m.time,cards:{},on:{}};
      C.home = true;
      C.econ = {T:7000,parts:[[],[1,1,'리그']]};
      C.dqSum = 10000;
      ensureTimer();
    },
    beat(saveRoom=false) { pump(); if (saveRoom) stSave(true); return LEAD; },
    view() {
      return {active:LEAD, owner:leadNow(), sync:!!C.syncAt, over:!!C.over, paid:!!C.settled,
        minute:C.snap.min, bet:FC.shop.bet?.pick, marker:JSON.parse(localStorage.getItem(LEAD_K)||'null')?.who};
    },
    early() {
      // Keep all controls on the same unspent wager. Every guard must refuse.
      const d=Y.state.data, m={...d.liveMatch.match,done:true}, original=C.snap;
      const premature=[];
      C.over=true;
      for (const [name, match, snap, flag, career] of [
        ['not done',{done:false}], ['no score',{as:null}], ['score changed',{hs:2}],
        ['wrong fixture',{date:'2027-10-27'}], ['other career',{}, {}, '', '새별|2027-07-01'],
        ['too early',{}, {min:70}], ['clock still live',{}, {per:'SecondHalf'}],
        ['cup',{}, {cup:true}], ['extra kicks',{}, {so:true}], ['pending',{}, {}, 'waitPk'],
        ['lost',{}, {}, 'lost'], ['quick',{}, {}, 'qf']
      ]) {
        C.snap={...original,per:'FullTime',min:93,...snap};
        if (flag) C[flag]=1;
        reportPay(career?{...d,career}:d,{...m,...match});
        if (flag) C[flag]=0;
        if (C.settled || !FC.shop.bet) premature.push(name);
      }
      C.snap={...original,per:'FullTime',min:93};
      reportPay(d,m);
      reportPay({...d,lastMatch:{...m,live:false}});
      return premature;
    },
    finish() {
      const d=Y.state.data;
      d.liveMatch.match=null;
      tick(d);
      return lab.view();
    }
  };
`;
const end = chat.lastIndexOf('})();');
assert(end > 0 && !chat.slice(end+5).trim());
const injected = chat.slice(0,end) + api + chat.slice(end);

async function setup(page, url, remote, shared, pick, bonus) {
  await page.goto(url + '/api/version' + (remote ? '?overlay=1' : ''));
  await page.evaluate(async ({remote,shared,store,injected,pick,bonus}) => {
    const m = {date:'2027-10-20',home:'한솔 시티',away:'해솔 유나이티드',mineHome:true,time:'89:59',
      hs:1,as:1,period:'SecondHalf',hMen:[],aMen:[],hInc:[],aInc:[],live:true,comp:'별빛 리그'};
    if (bonus==='nil') {m.hs=m.as=0;m.time='90:03';}
    const d = {career:'한솔|2027-07-01',club:m.home,season:'2027/28',gameDate:m.date,
      liveMatch:{match:m},table:[],squad:[],fixtures:[],recent:[],status:{}};
    const key = 'yagobi.fanclub.' + d.career, sk = shared ? 'yagobi.shopall' : key;
    const y = Function('state','sjLog','sjKeys','mdIsKey','remote',store +
      ';var logMemo13,records=remote?recordClient():makeRecords();return {records,loadJson,saveJson,state}')(
      {data:d},console.warn,()=>[],()=>false,remote);
    const r = y.records;
    window.diags = [];
    window.YG = Object.assign(y, {esc:String,mcMinute:m=>parseInt(m.time,10),num:String,cleanName:String,
      lastName:String,jos:(w,a)=>w+a,careerKey:(d,n)=>'yagobi.'+n+'.'+d.career,loadMod(){},mods:{},
      diag:(k,e)=>diags.push([k,e.message]),onNote(){}});
    if (!remote) {
      localStorage.setItem('yagobi.shopmode', shared ? 'all' : 'save');
      const id = [m.date,m.home,m.away].join('|');
      // The stake is already included in spent. No first-open gifts, upgrades or credit floor.
      const s = {earned:1000000,spent:20000,rev:7,v2:1,v3:1,own:{},eq:{},wish:{},sea:{},log:[],
        ach:{st:bonus==='oracle'?{predRun:2}:{},got:{},paid:0},bet:{id,pick,amt:10000,odds:2,sc:pick==='d'?[1,1]:[2,1]}};
      for (let j=1; j<=10; j++) s['ret'+j] = 1;
      await r.read(key,true);
      if (shared && !y.saveJson(sk,s)) throw Error('shared seed');
      if (!y.saveJson(key,shared ? {fans:{}} : {fans:{},shop:s})) throw Error('seed');
      await r.flush();
    }
    await r.read(key,true);
    // Drive the module clock by hand. Native timeouts for recordClient remain in place.
    window.advance = t => { Date.now = () => 1800000000000 + t; };
    advance(0);
    const noop = () => 1;
    Function('Worker','setInterval','setTimeout',injected)(class ManualBeat { terminate(){} },noop,noop);
    if (!lab.start()) throw Error('cold');
    lab.prepare(d,m);
    await r.flush();
    window.r = r;
    window.key = key;
    window.saved = async () => {
      const row = JSON.parse(await r.read(sk,true)), s = row.shop || row;
      return {values:[s.earned,s.spent],hit:s.last?.pr?.h,matchPay:s.last?.pa,logs:s.betLog?.length,ach:s.ach.paid};
    };
    // As in r3_wallet_test, delay exactly the first wallet write, with its original payload.
    window.hold = () => {
      const post = BroadcastChannel.prototype.postMessage;
      BroadcastChannel.prototype.postMessage = function(msg) {
        if (msg.op !== 'set' || msg.k !== sk) return post.call(this,msg);
        BroadcastChannel.prototype.postMessage = post;
        window.send = () => post.call(this,msg);
      };
    };
  }, {remote,shared,store,injected,pick,bonus});
}

async function run({context,url}, shared, pick, handoff, delta, bonus) {
  const ctx = await context(), errors = [];
  try {
    const main = await ctx.newPage(), side = await ctx.newPage();
    for (const p of [main,side]) p.on('pageerror', e => errors.push(String(e)));
    await setup(main,url,false,shared,pick,bonus);
    await setup(side,url,true,shared,pick,bonus);
    for (const p of [main,side]) assert(await p.evaluate(async () => {await r.read(key,true);return lab.start();}));
    assert(await side.evaluate(() => lab.beat(true)));
    await main.waitForFunction(() => lab.view().marker === 'ov',null,{timeout:4000});
    const beats = [];
    // The main window retakes the lead on the sixth steady beat. Its current tick can see
    // the end of the match before the overlay runs its next beat and yields the room.
    for (let i=0; i<6; i++) {
      await side.evaluate(t => { advance(t); lab.beat(); },350*i+200);
      beats.push(await main.evaluate(t => { advance(t); return lab.beat(); },350*i+300));
    }
    await side.waitForFunction(() => lab.view().marker === 'main',null,{timeout:4000});
    assert.deepEqual(beats,[false,false,false,false,false,true]);
    const a = await main.evaluate(() => lab.view()), b = await side.evaluate(() => lab.view());
    assert(a.active && a.owner && a.sync && b.active && !b.owner && !b.sync);
    for (const v of [a,b]) assert(!v.over && !v.paid && v.minute === (bonus==='nil'?90:89) && v.bet === pick);
    if (handoff) await side.evaluate(async () => {advance(2300);lab.beat();await r.flush();});
    const t = handoff ? 2350 : 2150;
    const second = await side.evaluate(o => {
      advance(o.t);
      if (!o.handoff) hold();
      return lab.finish();
    },{t,handoff});
    const first = await main.evaluate(async t => {
      advance(t);
      const v = lab.finish();
      await r.flush();
      return v;
    },t+delta);
    await side.evaluate(async () => {
      if (window.send) send();
      await r.flush();
    });
    const actual = await main.evaluate(() => window.saved());
    for (const p of [main,side]) assert.deepEqual(await p.evaluate(() => diags),[]);
    assert.deepEqual(errors,[]);
    assert.equal(actual.hit, pick === 'd' ? 1 : 0);
    assert.equal(actual.matchPay, 11000);
    assert.equal(actual.logs, 1);
    const expected = pick === 'd' ? [1021000,10000] : [1011000,20000];
    // bonus cases include the hidden award before and during prediction settlement.
    const award = bonus==='nil' ? 12000 : bonus==='oracle' && pick==='d' ? 100000 : 0;
    assert.equal(actual.ach,award);
    expected[0]+=award;
    const ok = actual.values[0] === expected[0] && actual.values[1] === expected[1];
    console.log(ok ? 'PASS' : 'MISMATCH', JSON.stringify({
      shared, pick, handoff, delta, bonus, settled:[first.paid,second.paid], expected, actual
    }));
    return ok;
  } finally { await ctx.close(); }
}

withCase(live, async cfg => {
  let failed = 0;
  for (const bonus of ['plain','nil','oracle']) for (const shared of [false,true]) {
    for (const [pick,handoff,delta] of [['d',true,0],['w',false,0],['d',false,0],['d',false,5]]) {
      if (!await run(cfg,shared,pick,handoff,delta,bonus)) failed++;
    }
  }
  console.log('Balance mismatches:',failed,'/ 24');
  if (failed) process.exitCode = 1;
  const ctx=await cfg.context();
  try {
    const page=await ctx.newPage();
    await setup(page,cfg.url,false,false,'d','plain');
    const result=await page.evaluate(async()=>{
      if (!lab.beat(true)) throw Error('no primary');
      const premature=lab.early();
      await r.flush();
      return {premature,row:await saved(),errors:diags};
    });
    assert.deepEqual(result.premature,[]);
    assert.deepEqual(result.errors,[]);
    assert.equal(result.row.logs,1);
    assert.deepEqual(result.row.values,[1021000,10000]);
    console.log('PASS 12 early-payment guards and whistle followed by report');
  } finally {await ctx.close();}
},{timeout:180000}).catch(e => {console.error(e);process.exitCode=1;});
