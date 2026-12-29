// No live store, profile, browser or network. The clip transaction uses an array.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const assert=require('node:assert/strict');
async function check(edition) {
  const read=file=>fs.readFileSync(path.join(__dirname,'../../..',edition,'live',file),'utf8');
  const app=read('app.js'), mod=read('mod-goalclip.js');
  const state={}, store={}, clips=[], was='old|2027-01-01', now='new|2027-01-01';
  const careerKey=(d,k)=>'yagobi.'+k+'.'+d.career, mcId=m=>[m.date,m.home,m.away].join('|');
  const row={date:'2027-11-23',home:'솔빛',away:'해솔',hs:2,as:1};
  const id=mcId(row), sample={id,pts:[{t:85,hs:2,as:1}],ev:[{k:'goal',home:true,t:22}]};
  const ctx={state,careerKey,mcId,diagNote(){},localStorage:store,cleanName:s=>s,
    loadJson:(k,d)=>structuredClone(store[k]||d), saveJson:(k,v)=>{store[k]=structuredClone(v);},
    window:{YG:{mods:{goalclip:{adopt(...args){clips.push(args);}}}}}};
  vm.runInNewContext(app.slice(app.indexOf('  function careerEnd('),app.indexOf('  function mcTick(d)')),ctx);
  function enter(a,b,live=false,extra={}) {
    state.mcMoved=null;
    state.mcLiveMem={k:'yagobi.matches.'+was,L:{...sample,gcRun:a}};
    const m={...row,live,gcRun:b,...extra};
    return ctx.saveAsLive({career:now,...(live?{liveMatch:{match:m}}:{lastMatch:m})},{list:[]},'yagobi.matches.'+now);
  }
  assert.equal(enter('A','B'),null,'different play, identical score');
  assert.equal(enter('A','B',true),null);
  assert.equal(clips.length,0);
  for (const [a,b] of [['A','A'],['A',undefined],[undefined,'B'],[undefined,undefined]]) {
    assert.equal(enter(a,b).ev[0].t,22,'score-based handoff');
    assert.equal(clips.at(-1)[3],a||b);
    assert.equal(!!enter(a,b,true),!!(a&&b),'live branch still requires positive run evidence');
  }
  assert.equal(enter(undefined,undefined,false,{hs:1}),null);
  const old='yagobi.gshot.'+was, next='yagobi.gshot.'+now;
  store[old]=['A','B',undefined].map((r,i)=>({r,n:'img'+i,d:row.date,h:row.home,a:row.away,side:'h',t:22,hs:1,as:0}));
  const adopt=(gcRun,fmRun)=>{
    ctx.shotAdopt({career:now,lastMatch:{...row,gcRun:fmRun}},[{...sample,...row,gcRun}]);
    const names=store[next]?.map(x=>x.n).join();
    delete store[next];
    return names;
  };
  assert.equal(adopt('A'),'img0,img2');
  assert.equal(adopt('B'),'img1,img2');
  assert.equal(adopt(undefined,'A'),'img0,img2');
  assert.equal(adopt(undefined),'img0,img1,img2');
  assert.equal(store[old].length,3);
  const writes=[], src=['A','B'].map(gcRun=>({ck:was,gcRun,gcId:'g'}));
  const runs={ [JSON.stringify([was,id])]:{gcRun:'B'} };
  const mem={mkey:()=>id,idx:()=>({}),idxSet(){},localStorage:{getItem:()=>JSON.stringify(runs),setItem:(k,v)=>Object.assign(runs,JSON.parse(v))},
    tx:async(mode,f)=>f({index:()=>({getAll:()=>src}),put:x=>writes.push(x)})};
  vm.runInNewContext(mod.slice(mod.indexOf('  function adopt('),mod.indexOf('  function photo(')),mem);
  await mem.adopt(was,now,id.split('|'),'A');
  assert.deepEqual(writes.map(x=>x.gcRun),['A']);
  assert.equal(runs[JSON.stringify([now,id])],undefined,'mismatched run metadata left behind');
  writes.length=0;
  await mem.adopt(was,now,id.split('|'));
  assert.deepEqual(writes.map(x=>x.gcRun),['A','B']);
  console.log('PASS #03',edition);
}
(async()=>{for(const e of ['ai/SeasonRecapAI','basic/SeasonRecap'])await check(e);})();
