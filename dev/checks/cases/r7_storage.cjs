'use strict';
// node dev/checks/cases/r7_storage.cjs <edition/live> [patches directory]
// Supply the patches to measure both builds. Only the mock response changes.
// One simulated match. Drive the real mcTick one observation at a time, not a
// wall clock. Each sample has to survive a flush. Count UTF-16 code units,
// not browser memory or disk bytes. An extra round trips through a new page.
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs'), path = require('node:path');
const {withCase, fixture, club, opp, comp} = require('./r2_mock.cjs');
const live = path.resolve(process.argv[2]);
const start = 'window.YG.records = records;';
const src = readFileSync(path.join(live,'app.js'),'utf8');
assert.equal(src.split(start).length,2);
const base = fixture(), career = '일곱해|2020-07-01';
function baseline(folder) {
  const rel=path.relative(path.resolve(live,'../../..'),live).split(path.sep).join('/')+'/app.js';
  const patch=readFileSync(path.join(folder,'02-저장무게.patch'),'utf8').replace(/\r/g,'');
  const lines=src.replace(/\r/g,'').split('\n');
  const section=patch.split(/^diff --git /m).find(x=>x.startsWith('a/'+rel+' b/'+rel+'\n'));
  assert(section,'missing storage patch for '+rel);
  const hunks=section.split(/^@@ /m).slice(1).reverse();
  assert(hunks.length);
  for(const h of hunks){
    const [header,...body]=h.split('\n'),m=/ \+(\d+)(?:,(\d+))? @@/.exec(header);
    const at=+m[1]-(m[2]==='0'?0:1);
    const side=sign=>body.filter(x=>x.startsWith(sign)||x.startsWith(' ')).map(x=>x.slice(1));
    const after=side('+');
    assert.deepEqual(lines.slice(at,at+after.length),after,'mismatched storage patch');
    lines.splice(at,after.length,...side('-'));
  }
  return lines.join('\n');
}
async function test({url,context},before) {
  const ctx = await context(), errors = [];
  await ctx.route(url+'/app.js*', r=>r.fulfill({contentType:'text/javascript; charset=utf-8',
    body:(before||src).replace(start, start+'window.__tick=mcTick;window.__codec=recordCodec;')}));
  async function open() {
    const p = await ctx.newPage();
    p.on('pageerror', e=>errors.push(e.message));
    await p.goto(url+'/');
    await p.waitForFunction(()=>window.__tick && window.YG?.data?.()?.club);
    return p;
  }
  let p = await open();
  const setup = async (p, seed) => p.evaluate(async ({career,club,opp,comp,seed}) => {
    const d = {...YG.data(),career,lastMatch:null,recent:[]}, r=YG.records;
    const k = YG.careerKey(d,'matches');
    const men = d.squad.slice(0,11).map(({name,pos,number,rating})=>({name,pos,number,rating,goals:0,assists:0,cond:90}));
    const away = men.map((p,i)=>({...p,name:'상대 선수 '+i}));
    const prev = i=>{
      const date = new Date(Date.UTC(2027,5,30)-(i+1)*7*864e5).toISOString().slice(0,10);
      const rival='맞수 '+(i%40);
      return {id:[date,club,rival].join('|'),date,home:club,away:rival,hs:2,as:1,comp,mineHome:true,scorers:'',
        hStats:{ExpectedGoals:1.2,TotalShots:11}, aStats:{ExpectedGoals:.7,TotalShots:6},
        hMen:men.map(p=>({...p,x:Object.fromEntries(Array.from({length:30},(_,j)=>['Stat'+j,j*i%17]))})),aMen:away,
        pts:Array.from({length:90},(_,t)=>({t,hs:2,as:1,hx:t/90,ax:t/180,hh:t/9|0,ah:t/15|0,hp:55})),ev:[]};
    };
    const fixture = t=>({
      home:club,away:opp,comp,date:d.gameDate,mineHome:true,live:t<=90,done:t>90,
      period:t>90?'FullTime':t>45?'SecondHalf':'FirstHalf',time:(t-1)+':00',gcRun:'r7-play',
      hs:String((t>=12)+(t>=71)),as:String(+(t>=31)),
      hStats:{ExpectedGoals:t/50,TotalShots:t/6|0,TotalPossession:55},
      aStats:{ExpectedGoals:t/80,TotalShots:t/9|0,TotalPossession:45},
      hMen:men.map((p,i)=>({...p,goals:+(i===9&&t>=12||i===10&&t>=71)})),
      aMen:away.map((p,i)=>({...p,goals:+(i===8&&t>=31)}))
    });
    await r.ready(d);
    if(seed) await r.apply({[k]:JSON.stringify({list:Array.from({length:364},(_,i)=>prev(i))})},[]);
    const raw = await r.read(k,true);
    const json = JSON.stringify, parse = JSON.parse;
    let count;
    const write = r.write;
    r.write = function(key,s) {
      if(key===k && count) {count.writes++;count.input+=s.length;}
      return write.apply(this,arguments);
    };
    JSON.parse = function(s) {
      if(count && s?.length>1e6 && s.startsWith('{"list":')) count.parsed+=s.length;
      return parse.apply(this,arguments);
    };
    JSON.stringify = function(x) {
      const s=json.apply(this,arguments);
      if(count && s?.length>1e6 && s.startsWith('{"list":')) count.encoded+=s.length;
      return s;
    };
    for(const op of ['put','add']) {
      const fn=IDBObjectStore.prototype[op];
      IDBObjectStore.prototype[op]=function(v,key) {
        if(count && this.name==='save' && Array.isArray(key)) {
          if(key[1]===k) {
            count.rows++; count.rowJSON+=json(v).length;
            count.data+=(v.data||'').length;count.tail+=(v.tail||'').length;
          } else if(key[0]===2 && typeof v==='string') {
            count.charts++;count.chartChars+=v.length;
          }
        }
        return fn.apply(this,arguments);
      };
    }
    window.range7 = async (first,last)=>{
      count={writes:0,input:0,rows:0,rowJSON:0,data:0,tail:0,charts:0,chartChars:0,parsed:0,encoded:0};
      const start = performance.now();
      for(let t=first;t<=last;t++){
        d.liveMatch={match:fixture(t)}; d.version++;
        const s=__tick(d);
        if(t<=90 && s.live?.pts?.at(-1)?.t!==t) throw Error('observation missing '+t);
        await r.flush();
      }
      const out=count; count=null;
      return {...out,ms:Math.round(performance.now()-start)};
    };
    window.check7 = async () => {
      const m = parse(await r.read(k,true)), all = m.list, finished = all.length===365;
      const x=finished?all[0]:m.live;
      return {n:all.length,run:x?.gcRun,pts:x?.pts?.map(p=>p.t),goals:x?.ev?.filter(e=>e.k==='goal').map(e=>e.t),
        history:all.slice(+finished).every((m,i)=>json(m)===json(prev(i)))};
    };
    window.probeStorage=async ()=>{
      const saved=await r.read(k,true);
      const side=await YG.mods.sidewin.readHistory(k,__codec().checked);
      if(side.s!==r.get(k) || side.v!==false) throw Error('orphan side window');
      let exported;
      await r.visit((key,s)=>{if(key===k) exported=s;});
      if(exported!==saved) throw Error('backup differs');
      const second=k+'-other';
      await r.ready({...d,career:d.career+'-other'});
      if(await r.read(second,true)!=null) throw Error('other career not empty');
      await r.ready(d);
      if(await r.read(k,true)!==saved) throw Error('career switch');
      const legacy=async(take)=>{
        let head,tail;
        await r.saves('readwrite',(st,guard)=>{
          const a=st.get([1,k]), b=st.get([4,k]);
          b.onsuccess=guard(()=>{
            head=a.result; tail=b.result;
            if(!head || !tail || head.rev!==tail.base) throw Error('unpaired row');
            take(st,head,tail);
          });
        });
        return tail;
      };
      // The previous format stored this suffix in the head itself.
      const good=await legacy((st,h,t)=>st.put({...t,sig:'broken'},[4,k]));
      let failed;
      try{await r.read(k,true);}catch(e){failed=e.message;}
      if(failed!=='record checksum failed') throw Error('unchecked tail '+failed);
      await r.saves('readwrite',st=>st.put(good,[4,k]));
      if((await r.stats()).bytes<good.bytes) throw Error('tail not counted');
      const stale=await legacy((st,h,t)=>{
        const {base,...meta}=t;
        st.put({...h,...meta},[1,k]); st.delete([4,k]);
      });
      if(await r.read(k,true)!==saved) throw Error('legacy tail');
      await r.apply({},[k]);
      if(await r.read(k,true)!=null) throw Error('archive deletion');
      await r.apply({[k]:exported},[]);
      await r.saves('readwrite',st=>st.put({...stale,sig:'obsolete'},[4,k]));
      if(await r.read(k,true)!==saved) throw Error('restore');
      await r.apply({[k]:exported},[]);
      // A corrected previous result must force a real list write during play.
      const old=prev(0);
      d.lastMatch={...old,done:true,live:false,hs:4};
      await range7(46,46);
      const changed=parse(await r.read(k,true));
      if(+changed.list[0].hs!==4 || changed.live.pts.length!==46) throw Error('late report');
      await r.apply({[k]:saved},[]);
    };
    window.shelf7=async ()=>{
      const prior=parse(await r.read(k,true)), later=[prev(370)];
      const {list,live}=prior;
      let x=live, t=45;
      for(const late of [true,false]){
        const s=late?{list,live:x,later}:{list,later,live:x};
        await r.apply({[k]:json(s)},[]);
        if(await r.read(k,true)!==json(s)) throw Error('shelf import');
        t++;
        const out=await range7(t,t);
        const saved=await r.read(k,true), row=parse(saved);
        if(!out.data || out.tail || json(row.later)!==json(later) || json(row.list)!==json(list) ||
           row.live.pts.length!==t) throw Error('shelf damaged');
        await r.apply({[k]:saved},[]);
        if(await r.read(k,true)!==saved) throw Error('shelf restore');
        x=row.live;
      }
    };
    window.handoff7=()=>{ d.lastMatch=fixture(91); return range7(91,91); };
    window.conflict7=async ()=>{
      // A writer with another revision committed before we saw its message.
      const saved=await r.read(k,true);
      await r.saves('readwrite',(st,guard)=>{
        const q=st.get([4,k]);
        q.onsuccess=guard(()=>st.put({...q.result,rev:crypto.randomUUID()},[4,k]));
      });
      let failed;
      try { await range7(46,46); } catch(e) {failed=e.message;}
      const recovery=(await r.keys()).find(key=>key.startsWith('yagobi.recovery.') && key.endsWith(k));
      if(failed!=='newer revision kept' || await r.read(k,true)!==saved ||
         !recovery || parse(await r.read(recovery,true)).live.pts.length!==46)
        throw Error('unverified conflict '+failed);
    };
    window.failStorage=async (t,group)=>{
      const put=IDBObjectStore.prototype.put;
      let aborted=false,failed=false;
      IDBObjectStore.prototype.put=function(v,id) {
        const q=put.apply(this,arguments);
        if(id?.[0]===group && id[1]===k) {aborted=true;this.transaction.abort();}
        return q;
      };
      try{await range7(t,t);}catch(e){failed=true;}
      finally{IDBObjectStore.prototype.put=put;}
      return aborted && failed;
    };
    return {hot:r.get(k).length,archive:raw.length};
  },{career,club,opp,comp,seed});
  const size=await setup(p,true);
  console.log('sizes',size);
  assert(size.archive>4e6 && size.hot>1e6);
  const range = (a,b)=>p.evaluate(([a,b])=>range7(a,b),[a,b]);
  const check = async n=>{
    const snap=await p.evaluate(()=>check7());
    assert.equal(snap.n,n>90?365:364);
    assert.equal(snap.run,'r7-play');
    assert(snap.history);
    assert.deepEqual(snap.pts,Array.from({length:Math.min(90,n)},(_,i)=>i+1));
    assert.deepEqual(snap.goals,[12,31,71].filter(t=>t<=n));
  };
  const run=await range(1,90);
  console.log('live',JSON.stringify(run));
  assert.equal(run.writes,90);
  assert.equal(run.rows,90);
  if(before){
    assert(run.tail>0 && run.data>1e8 && run.encoded>1e8 && !run.charts);
    await check(90);
    const end=await range(91,91);
    console.log('baseline FT',JSON.stringify(end));
    assert.equal(end.rows,1);await check(91);
    await p.close();p=await open();await setup(p,false);await check(91);
    assert.deepEqual(errors,[]);await ctx.close();
    return run;
  }
  assert(run.tail>0 && run.tail<1e6 && !run.data && !run.encoded && !run.charts);
  await check(90);
  const ft=await range(91,91);
  console.log('final',JSON.stringify(ft));
  assert.equal(ft.rows,1);
  await check(91);
  await p.close();
  p=await open(); await setup(p,false); await check(91);
  await p.close(); p=await open();
  await setup(p,true); await range(1,45); await check(45); await p.close();
  p=await open(); await setup(p,false); await check(45);
  await p.evaluate(()=>conflict7());
  await p.close();
  p=await open(); await setup(p,false); await check(45);
  await p.addScriptTag({url:url+'/mod-sidewin.js'});
  await p.evaluate(()=>probeStorage());
  // Reopen to discard the intentionally replaced in-memory correction.
  await p.close();
  p=await open(); await setup(p,false); await check(45);
  assert(await p.evaluate(()=>failStorage(46,4)));
  await p.close();
  p=await open(); await setup(p,false); await check(45);
  await range(46,50); await check(50);
  const first=p;
  p=await open(); await setup(p,false); await check(50);
  await range(51,60); await check(60); await p.close();
  p=first; await check(60);
  await range(61,90); await check(90);
  assert(await p.evaluate(()=>failStorage(91,1)));
  await p.close();
  p=await open(); await setup(p,false); await check(90);
  // A fresh window with no live observation of its own and no FM report
  // retains all 90 samples. The original FT gate waits for that report.
  await range(91,91); await check(90);
  await p.evaluate(()=>handoff7()); await check(91);
  await p.close(); p=await open();
  await setup(p,true); await range(1,45); await p.evaluate(()=>shelf7());
  await p.close(); p=await open(); await setup(p,false); await check(47);
  assert.deepEqual(errors,[]);
  console.log('PASS 364 + 1; all chart samples, history and goals retained across page close, backup/restore, career switch, late report and two aborts');
  return run;
}
withCase(live,async args=>{
  const original=process.argv[3] && await test(args,baseline(process.argv[3]));
  const patched=await test(args);
  if(original){
    assert.equal(patched.input,original.input);
    assert.equal(patched.writes,original.writes);
    assert.equal(patched.tail,original.tail);
    assert(patched.rowJSON<original.rowJSON/100);
  }
},{data:base,timeout:215000}).catch(e=>{console.error(e);process.exitCode=1;});
