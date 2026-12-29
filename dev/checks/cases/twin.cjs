#!/usr/bin/env node
// node dev/checks/cases/twin.cjs [live 폴더] · 가상 경기만 사용해요.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict'), { performance } = require('node:perf_hooks');
const src = path.resolve(__dirname,'../../..');
function check(live) {
  const script = f => fs.readFileSync(path.join(live,f+'.js'),'utf8').replace(/\r\n/g,'\n');
  const date = '2030-04-27', club = '해솔 시티', d = {club,gameDate:date,career:'가상'};
  const g = {date,opp:'별내',home:true,gf:2,ga:1};
  const fixture = (i,seq='TUU',minutes=[18,63,84]) => {
    const ev = [...seq].map((s,j)=>({t:minutes[j],us:s==='U',who:'한승호'}));
    const dt = new Date(Date.parse(date)-86400000*i).toISOString().slice(0,10);
    return {id:'기록'+i,club,date:dt,opp:i?'하늘항':'별내',home:true,gf:ev.filter(x=>x.us).length,ga:ev.filter(x=>!x.us).length,ev,
      st:{TotalPossession:58,TotalShots:17,ExpectedGoals:1.9},ot:{ExpectedGoals:.8}};
  };
  const raw = x=>({id:x.id,date:x.date,home:x.home?club:x.opp,away:x.home?x.opp:club,mineHome:x.home,
    hs:x.home?x.gf:x.ga,as:x.home?x.ga:x.gf,hStats:x.home?x.st:x.ot,aStats:x.home?x.ot:x.st,
    ev:x.ev.map(e=>({k:'goal',t:e.t,home:e.us===x.home,who:e.who})),
    hMen:Array.from({length:15},(_,i)=>({name:'선수'+i,id:i})),aMen:[]});
  class Node {
    constructor(){ this.children=[]; this.attrs={}; this.listeners={}; }
    addEventListener(k,f){this.listeners[k]=f;}
    appendChild(x){this.children.push(x);}
    setAttribute(k,v){this.attrs[k]=v;}
    getAttribute(k){return this.attrs[k];}
    querySelector(q) {
      if(q==='[data-mcsel]' && this.innerHTML?.includes('data-mcsel='))return this.link ||= new Node();
      if(q==='.fe-twin')return this.children.find(x=>x.className==='fe-p fe-twin');
      if(q==='[data-fe-p]')return this.children.find(x=>x.attrs['data-fe-p']);
      return null;
    }
  }
  const el = ()=>new Node(), document = {addEventListener(){},getElementById:()=>true,createElement:el};
  let list=[], log=[], reads=0, loads=[], errors=[];
  const Y = {mods:{},state:{data:d},cleanName:s=>s,mcStore(){reads++; return {list};},recordMatches:()=>log,isFriendlyComp:c=>c==='친선',
    esc:x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')};
  const ctx=vm.createContext({YG:Y,document,state:Y.state,loadMod(k,done){loads.push(k);done();},modDiag(k,e){errors.push(e);}});
  ctx.window=ctx;
  const run=(f,s)=>vm.runInContext(s,ctx,{filename:f,timeout:3000});
  for(const f of ['mod-recq','mod-twin'])run(f,script(f));
  const app=script('app');
  function fn(n){
    const i=app.indexOf('  function '+n+'('); assert(i>0,n);
    return app.slice(i,app.indexOf('\n  }',i)+4);
  }
  run('app.js',fn('feShow')+'\n'+fn('mrCount'));
  const T=Y.mods.twin, pick=(rows,a=fixture(0))=>T.choose(a,rows,d), no=(...args)=>assert.equal(pick(...args),null);
  const a=fixture(0), old=fixture(20,'TUU',[23,58,88]);
  old.st={TotalPossession:61,TotalShots:19,ExpectedGoals:2.1};old.ot.ExpectedGoals=.7;
  no([]); no([null,undefined,{...old,ev:null}]); no([old],null); no([old],{...a,fast:1});
  no([a,fixture(-1),{...old,club:'다른 팀'},{...old,career:'다른 자료'}]);
  assert.equal(T.choose(a,[old],{...d,gameDate:old.date}),null);
  no([fixture(1,'UTU'),fixture(2,'TU'),fixture(3,'U')]);
  no([fixture(10,'TUU',[18,18,84]),fixture(11,'TUU',[null,63,84])]);
  no([{...old,id:''},{...fixture(1),st:null,ot:null}]);
  no([fixture(2,'TUU',[39,63,84])]);
  const p=pick([null,old,fixture(1,'UUT')]);
  assert.equal(p.b.r.id,old.id); assert.equal(p.gap.max,5);
  assert.equal(p.gap.pos,3); assert.equal(p.gap.shots,2);
  const msg=T.html(p);
  assert.match(msg,/후반에 두 골로 뒤집었어요/);
  assert.match(msg,/data-mcsel="기록20"/); assert.match(msg,/5분 차이/);
  assert.doesNotMatch(msg,/닮은 정도|확률|승률|예측/);
  const unsafe=T.html(pick([{...old,id:'"><aaa>',opp:'<bbb>',ev:old.ev.map(x=>({...x,who:'<ccc>'}))}]));
  assert.doesNotMatch(unsafe,/<aaa|<bbb|<ccc/); assert.match(unsafe,/&quot;&gt;|&quot;>&lt;/);
  assert.equal(T.html(null),'');
  // Prefer a closer clock, same venue and smaller statistical gaps, then the later record.
  for(const low of [{home:false},{st:{...a.st,TotalPossession:59}},{st:{...a.st,TotalShots:18}},
      {st:{...a.st,ExpectedGoals:2}},{ot:{ExpectedGoals:.9}},{ev:fixture(1,'TUU',[17,63,84]).ev}]){
    assert.equal(pick([{...fixture(1),...low},fixture(2)]).b.r.id,'기록2');
  }
  assert.equal(pick([fixture(1),fixture(2)]).b.r.id,'기록1');
  for(const seq of ['','U','T']){
    const x=fixture(0,seq), y=fixture(9,seq);
    assert(pick([y],x)?.b);
    for(const change of [{TotalPossession:64},{TotalShots:21},{ExpectedGoals:2.36},{TotalShots:null}]){
      no([{...y,st:{...y.st,...change}}],x);
    }
    no([{...y,ot:null}],x); if(seq)no([fixture(1,seq,[28])],x);
  }
  const enough=Array.from({length:30},(_,i)=>fixture(i+1,'UTU'));
  const few=enough.slice(0,29);
  no(few); no([...few,few[0]]); no([...few,{...enough[29],id:''}]);
  const first=pick(enough);
  assert.equal(first.first,30); assert.match(T.html(first),/처음 있는 흐름/); assert.doesNotMatch(T.html(first),/data-mcsel/);
  no([...enough,{...fixture(31),ev:null}]);
  no([...enough,fixture(31,'TUU',[3,4,5])]); no(enough,fixture(0,'U')); no(enough,fixture(0,''));
  const half=fixture(6,'TUU',[46,48,84]);
  half.timeline={events:[{t:46,k:'goal',home:true},{t:48,hf:1,k:'goal',home:false},{t:84,k:'goal',home:true}]};
  const halfNow=fixture(0,'TUU',[45,46,84]);
  assert.match(T.html(pick([half],halfNow)),/45\+3′/);
  half.timeline.events[1].tx='45+2';
  assert.match(T.html(pick([half],halfNow)),/45\+2′/);
  // The production mrCount hook runs when a connected popup is shown, after a quick-score replacement and a report refill.
  let closed=0;
  const box=()=>{const t=el(),b=el(),c=el();
    c.querySelector=s=>s==='.fe-tabs'?t:s==='.fe-body'?b:null;
    c.querySelectorAll=s=>s==='[data-fe-pg]'?b.children:t.children;
    return {t,b,isConnected:true,_fe:{d,g},classList:{contains:x=>x==='matchres'},closest:()=>null,
      querySelector:s=>s==='.fe'?c:s==='.cb-x'?{click(){closed++;}}:null,querySelectorAll:()=>[]};};
  const z=box();
  ctx.mrCount(z,{...g,fast:1}); assert.equal(reads,0);assert.equal(loads.length,0);
  z.isConnected=false; ctx.mrCount(z,g); assert.equal(reads,0);z.isConnected=true;
  list=Array.from({length:364},(_,i)=>raw(fixture(i)));
  const start=performance.now();ctx.mrCount(z,g);const elapsed=performance.now()-start;
  assert.deepEqual(errors,[]); assert.deepEqual(loads,['recq','twin']);assert.ok(reads<=2);const once=reads;   // rows() and timed() in one task: app.js parses the archive once (mc-cache-v1)
  assert.equal(z.b.children.length,1);assert.equal(z.t.children[0].textContent,'닮은 경기');
  assert.equal(z.b.children[0].hidden,false);
  assert.match(z.b.children[0].innerHTML,/data-mcsel="기록1"/);
  ctx.mrCount(z);assert.equal(z.b.children.length,1);assert.equal(reads,once);
  Object.assign(z,box()); ctx.mrCount(z,g);assert.equal(reads,once);assert.equal(z.b.children.length,1);
  const click=z.b.children[0].link.listeners.click;
  let stopped=0;
  Y.state.data={...d,club:'다른 구단'};click({stopPropagation(){stopped++},preventDefault(){}});
  assert.equal(stopped,1);assert.equal(closed,0);Y.state.data=d;click({});assert.equal(closed,1);
  assert(app.includes("state.mcSel = s.getAttribute('data-mcsel')"));
  list=[raw(a),null,raw(fixture(-1)),{...raw(old),home:'다른 구단'},{...raw(old),comp:'친선'}];
  log=[{date:old.date,opp:old.opp,gf:2,ga:1}];
  const empty=box();ctx.mrCount(empty,g);assert.equal(empty.b.children.length,0);
  list=[raw({...old,home:false})];Y.ftRec=()=>({rec:raw(a),mh:true});
  const liveBox=box();ctx.mrCount(liveBox,g); assert.equal(liveBox.b.children.length,1);
  assert.match(liveBox.b.children[0].innerHTML,/원정/);assert.deepEqual(errors,[]);
  console.log(path.basename(path.dirname(live))+' twin OK: 364 games '+elapsed.toFixed(2)+' ms');
}
for(const dir of process.argv[2]?[process.argv[2]]:['ai/SeasonRecapAI/live','basic/SeasonRecap/live'])check(path.resolve(src,dir));
