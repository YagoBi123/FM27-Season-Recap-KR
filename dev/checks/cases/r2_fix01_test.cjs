// Directly exercise app.js reporting and generation choice with in-memory archives.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
async function check(edition) {
  const src = fs.readFileSync(path.join(__dirname, '../../..', edition, 'live/app.js'), 'utf8');
  function fn(name) {
    const start = src.search(new RegExp('^  (?:async )?function '+name+'\\(', 'm'));
    assert.ok(start>=0, name);
    const rest = src.slice(start+1);
    return src.slice(start, start+1+rest.search(/\n  (?:async )?function |\n  (?:const|var|let) /));
  }
  const base='fiction', key='yagobi.matches.'+base, day='2028-03-20', home='솔빛', away='해솔';
  const clone = structuredClone, db={}, noop=()=>{}, eq=(a,b)=>a===b;
  const ctx = {
    loadJson:(k,v)=>clone(db[k]||v), saveJson:(k,v)=>!!(db[k]=clone(v)), records:{need:noop,get:k=>db[k]},
    mcStoreFresh:()=>clone(db[key]), careerKey:(d,s)=>'yagobi.'+s+'.'+d.career, cleanName:s=>s,
    crGenSend:noop, crLog:noop, crArch:noop, careerStartYmd:()=>day, sameTeam:eq, isFriendlyComp:noop,
    diagNote:noop, ftLog:noop, saveAsLive:noop, shotAdopt:noop, MCC:{}, mcMinute:()=>90, mcSt:()=>1,
    mcIncApply:noop, mcHalf:noop, menShape:noop, mcLeagueMatch:()=>true, mcTacKeep:noop, mrGive:noop
  };
  vm.runInNewContext(['crFit','careerRestart','mdRecs','mcTick','mcId','mcSameFx','mcIsFT','mcConfirmedFT','run642','mcGd'].map(fn).join('\n'),ctx);
  function open(n=0, run) {
    for (const k of Object.keys(db)) delete db[k];
    ctx.state={};
    const dates=['2028-03-08','2028-03-15'].slice(0,n);
    db[key]={list:dates.map(date=>({id:[date,home,'새별'].join('|'),date,home,away:'새별',hs:1,as:1,mineHome:true}))};
    const recent=dates.map(date=>({date,opp:'새별',gf:1,ga:1,home:true}));
    const m={date:day,home,away,hs:2,as:1,live:true,done:true,period:'FullTime',gcRun:run};
    const d={career:base, club:home, gameDate:day, recent};
    const provisional=ctx.mcTick({...d,liveMatch:{match:m}}).list[0];
    assert.equal(provisional?.fromLive,1,'instant record');
    return {...d,lastMatch:{...m,live:false,hs:7,hStats:{},aStats:{}},recent:[{date:day,opp:away,gf:7,ga:1,home:true},...recent]};
  }
  async function expect(d,accepted,label) {
    await ctx.careerRestart(d);
    assert.equal(d.career,accepted ? base : base+'#r'+day,label);
  }
  for (const n of [0,1,2]) {
    const d=open(n);
    await expect(d,true,'same window, '+n+' shared results');
    const S=ctx.mcTick(d);
    assert.equal(S.list.length,n+1);
    assert.equal(S.list[0].hs,7);
    assert.ok(S.list[0].pts.length && !S.list[0].fromLive);
    ctx.state.crMemo=null;
    d.recent[0].gf=8;
    await expect(d,n===2,'confirmed record follows original replay rule');
  }
  for (const edit of [
    ()=>{delete db[key].list[0].ftPending;},  // pre-upgrade fromLive
    ()=>{ctx.state={};}, // same club in a new session
    ()=>{ctx.state.mcLiveMem.k+='other';},
    ()=>{ctx.state.mcLiveMem.L.gcSeen--;},
    ()=>{ctx.state.crFt=db[key].list[0].ftPending=Date.now()-400000;},
    d=>{d.lastMatch.gcRun='second';},
    d=>{d.recent[0].gcRun='second';},
    d=>{d.liveMatch={match:{...d.lastMatch,gcRun:'second'}};},
    d=>{d.recent[0].gf='?'; delete d.lastMatch;},
    d=>{d.liveMatch={match:{...d.lastMatch,live:true,gcRun:'second',done:false,period:'FirstHalf'}};},
    d=>{d.recent[0].opp='새별';},
    d=>{d.recent[0].home=false;},
    d=>{d.recent[1].gf=4;},
    ()=>{db[key].later=[{...db[key].list[0],id:'other'}];}
  ]) {
    const d=open(1,'first'); edit(d); await expect(d,false,String(edit));
  }
  // Same fixture replayed without saving. The replacement has gcOld and is not a new provisional.
  for (const n of [0,1,2]) {
    const re=open(n,'first');
    const play={...re.lastMatch,hs:4,live:true,gcRun:'second'};
    const current={...re,lastMatch:null,recent:re.recent.slice(1),liveMatch:{match:play}};
    const again=ctx.mcTick(current).list[0];
    assert.equal(again.gcOld.hs,2);
    assert.equal(again.gcRun,'second');
    assert.ok(!again.ftPending);
    re.lastMatch.gcRun='second';
    await expect(re,n===2,'same fixture replay with a fresh run');
  }
  // A new game with the same club has no result yet but the previous generation has future matches.
  const fresh=open(0,'first');
  ctx.careerStartYmd=()=>'2028-03-01';
  Object.assign(fresh,{recent:[],gameDate:'2028-03-02',lastMatch:null});
  await ctx.careerRestart(fresh);
  assert.equal(fresh.career,base+'#r'+fresh.gameDate);
  let d=open(0,'first');
  d.lastMatch.away=d.recent[0].opp='HSL';
  await expect(d,true,'same tagged play, abbreviated opponent');
  db[key].fin={id:db[key].list[0].id,at:Date.now()};
  const S=ctx.mcTick(d);
  assert.ok(!S.fin);
  assert.equal(S.list.length,1);
  assert.ok(S.list[0].pts?.length);
  assert.equal(S.list[0].away,'HSL');
  assert.equal(S.list[0].hs,7);
  d=open(0);
  d.lastMatch.away=d.recent[0].opp='다른팀';
  await expect(d,false,'no evidence for alternate opponent');
  d=open(1);
  delete d.lastMatch;
  await expect(d,true,'recent result precedes the full report');
  assert.equal(ctx.mcTick(d).list[0].hs,7);
  d=open(1);
  const old='older';
  db['yagobi.crestart']={[base]:{cur:base,gens:[old,base],keep:{}}};
  db['yagobi.matches.'+old]={list:[{...db[key].list[0],hs:7},db[key].list[1]]};
  const archived=clone(db['yagobi.matches.'+old]);
  await expect(d,true,'stay in current generation');
  assert.deepEqual(db['yagobi.matches.'+old],archived);
  console.log('PASS #01',edition);
}
(async()=>{for(const e of ['ai/SeasonRecapAI','basic/SeasonRecap'])await check(e);})();
