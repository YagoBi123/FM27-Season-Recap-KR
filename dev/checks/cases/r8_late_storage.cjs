'use strict';
// node dev/checks/cases/r8_late_storage.cjs <edition/live>
// Real snapshot + reload over one isolated mock origin, with legacy records,
// a long archive, and two distinct names with a common suffix.
const assert=require('node:assert/strict'),path=require('node:path');
const {withCase,club,opp}=require('./r2_mock.cjs');
withCase(path.resolve(process.argv[2]),async({context,url,ctl})=>{
  const ctx=await context(), p=await ctx.newPage(), blank=url+'/api/version', errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const A='Book (v02)|2027-07-01',As='Book (v02) (v03)|2027-07-01',canon='Book|2027-07-01',B='Other|2027-07-01',D='Old.'+A;
  const old='yagobi.matches.'+A, foreign='yagobi.oneq.'+D;
  const open=async (raw,id=raw)=>{
    await p.goto(blank);ctl({mode:'idle',career:raw});await p.goto(url+'/');
    await p.waitForFunction(()=>window.YG?.data?.()?.career && YG.store?.MD?.ready);
    const got=await p.evaluate(async()=>{
      await YG.records.flush();
      for(const mod of ['backup','space'])if(!YG.mods[mod])await new Promise((ok,no)=>YG.loadMod(mod,ok,no));
      return [YG.data().careerRaw,YG.data().career];
    });
    assert.deepEqual(got,[raw,id]);
  };
  await p.goto(blank);
  await p.evaluate(({old,club,opp})=>{
    localStorage.setItem(old,JSON.stringify({list:[{id:['2026-09-04',club,opp].join('|'),date:'2026-09-04',
      home:club,away:opp,hs:2,as:1,mineHome:true,pts:[{t:91,hs:2,as:1}],gcRun:'old',extra:'kept'}]}));
    localStorage.setItem('yagobi.fanchat','{"on":false,"mission":false}');
  },{old,club,opp});
  await open(A);
  const report=await p.evaluate(async({old,foreign,A,B,D,canon,opp})=>{
    const d=YG.data(), r=YG.records, bk=YG.mods.backup, S=YG.mods.space, k=t=>YG.careerKey(d,t);
    const dated=(t,c=A)=>'yagobi.'+t+'.'+c+'.'+encodeURIComponent(d.club);
    const parse=JSON.parse, json=JSON.stringify, check=(ok,msg)=>{if(!ok)throw Error(msg);};
    const legacy=parse(await r.read(old,true));
    check(!YG.fresh7() && !localStorage.getItem(old) && legacy.list.some(x=>x.extra==='kept'&&x.pts?.[0].t===91),'legacy migration');
    check(!YG.loadJson('yagobi.fanchat',{}).mission,'old opt-out');
    const game={date:'2027-10-13',home:d.club,away:opp,mineHome:true,hs:2,as:0,gcRun:'r8',gcStart:123,
      id:['2027-10-13',d.club,opp].join('|'),pts:[{t:90,hs:2,as:0}],ev:[{k:'goal',t:31}],extra:'x'.repeat(145000)};
    const m={...game,ck:k(''),mk:S._.key(game),mine:true,hMen:[{no:11,name:'가상 선수'}]};
    await S.collect(d,m,{gcRun:m.gcRun,spMax:1,sp:[{id:1,min:31,side:'h',right:1,kit:0,def:1,gk:2,dg:3,no:11,
      dist:14.2,lanes:[1,2,3,4,5],f:'0'.repeat(158),prev:'',dt:0}]},m);
    const space=await S._.read(k(''),new Map([[m.mk,m]]));check(space.scenes.length===1 && space.data.length===1,'position sample');
    const list=[game,...legacy.list], current={list,live:{id:'r8',gcRun:'r8',pts:[{t:31}],gcSeen:42}};
    await r.apply({[old]:json({list})});
    check(YG.saveJson(old,current,true),'small save');await r.flush();
    async function tail(){let q;await r.saves('readonly',s=>{q=s.get([4,old]);});return q.result;}
    check((await tail())?.tail?.includes('"gcSeen":42'),'missing short save');
    const q={v:2,gd:d.gameDate,q:null,log:[{date:game.date,club:d.club,season:d.season,kind:'shots',name:'가상 선수',opp,
      st:'on',today:[20271013,1,2,0,4],ev:[[20271001,1,1,0,3]],teams:[opp]}]};
    const sample={
      [k('oneq')]:q, [k('memo')]:{picks:{round8:{ref:game.id}}},
      [k('tactic')]:{chg:[{d:'2027-09-11',club:d.club}]},
      [k('fanlines')]:{list:[{d:game.date,o:opp}]},
      [dated('fcwords')]:[[game.id,'가상 선수','2-0']],
      [dated('goalart')]:[['["r8",1]',['h',1,0]]],
      [dated('clubgoal')]:{n:5,cut:'2027-08-01',day:d.gameDate,a:['2027101302']},
      [dated('fcyearlife')]:[{t:game.date,y:2027,i:1,nick:'단골'}],
      [dated('donmission')]:{season:d.season,k:dated('donmission'),games:[{id:game.id,paid:3}]},
      [dated('donmission')+'.live']:{id:game.id,used:1,items:[]},
      ['yagobi.fcstory.'+canon]:{story:['r8']},
      ['yagobi.fcjoin.'+canon]:{best:12,sea:'2027/28',used:[]}
    };
    const outsider={[foreign]:{v:2,gd:d.gameDate,q:null,log:[]},[dated('fcyearlife',D)]:[{t:game.date,y:2027,i:1,nick:'다른 단골'}]};
    for(const [name,value] of Object.entries({...sample,...outsider}))check(YG.saveJson(name,value),name);
    const all=await bk.exportAll(false);
    check(Object.keys({...sample,...outsider}).every(name=>all.items[name]===json(sample[name]||outsider[name])),'full export');
    const parked=YG.mods.park.split({[old]:'{}',['yagobi.matches.'+D]:'{}',[k('oneq')]:json(q),
      [foreign]:json(outsider[foreign]),[dated('fcyearlife',D)]:json(outsider[dated('fcyearlife',D)])},{career:B,club:d.club});
    check(parked.park[A]?.items[k('oneq')]===json(q) && Object.keys(outsider).every(name=>
      parked.park[D]?.items[name]===json(outsider[name]) && !(name in parked.park[A].items)),'park split crossed saves');
    const meta=await new Promise(ok=>bk.snap(d,'manual','round8',ok));check(meta,'snapshot failed');
    const snap=await new Promise((ok,no)=>{
      const request=indexedDB.open('yagobi-bk',1);request.onerror=no;
      request.onsuccess=()=>{const read=request.result.transaction('snap').objectStore('snap').get(meta.id);
        read.onerror=no;read.onsuccess=()=>{request.result.close();ok(read.result);};};
    });
    const missing=Object.keys(sample).filter(name=>snap.items[name]!==json(sample[name]));
    const mixed=Object.keys(outsider).filter(name=>name in snap.items);
    const archive=parse(snap.items[old]);
    check(archive.live.gcSeen===42 && archive.list[0].pts[0].t===90 && archive.list[0].extra.length===145000,'snapshot lost chart or suffix');
    for(const name of Object.keys(sample))localStorage.removeItem(name);
    await r.apply({[old]:json({list:[]})});
    // An old snapshot could already carry its neighbour. Never restore it over a newer answer.
    const later={...outsider[foreign],gd:'2027-11-11'};
    localStorage.setItem(foreign,json(later));
    const res=await new Promise(ok=>bk.apply({...snap.items,[foreign]:json(outsider[foreign])},snap.mdet,
      {recordKeys:snap.recordKeys,replace:{id:A,c:A,club:d.club}},ok));
    check(res?.ok,'restore failed');
    const changed=Object.keys(sample).filter(name=>localStorage.getItem(name)!==json(sample[name]));
    const badNeighbour=localStorage.getItem(foreign)!==json(later);
    check(!await tail() && (await r.read(old,true))===snap.items[old],'restore short save');
    const reopen=await S._.read(k(''),new Map([[m.mk,m]]));check(reopen.scenes.length===1 && reopen.data.length===1,'local sample');
    return {missing,mixed,changed,badNeighbour,keys:Object.keys(sample).length,mk:m.mk};
  },{old,foreign,A,B,D,canon,opp});
  console.log('snapshot',JSON.stringify(report));
  const inventory=async()=>p.evaluate(async mk=>{
    const d=YG.data(),k=t=>YG.careerKey(d,t),key=k('fcyearlife')+'.'+encodeURIComponent(d.club),S=YG.mods.space;
    const place=await S._.read(k(''),new Map([[mk,{}]]));
    const clips=JSON.parse(await YG.records.read(k('matches'),true)||'{}').list||[];
    return [YG.loadJson(key,[])?.[0]?.nick||null,place.scenes.length,place.data.length,clips.some(g=>g.gcRun==='r8'),
      YG.loadJson(k('oneq'),null)?.log?.some(q=>q.name==='가상 선수')||false];
  },report.mk);
  await open(As,A);assert.deepEqual(await inventory(),['단골',1,1,true,true]);
  await open(B);assert.deepEqual(await inventory(),[null,0,0,false,false]);
  await open(A);assert.deepEqual(await inventory(),['단골',1,1,true,true]);
  assert.deepEqual(errors,[]);
  assert.deepEqual(report.missing,[]);assert.deepEqual(report.mixed,[]);
  assert.deepEqual(report.changed,[]);assert.equal(report.badNeighbour,false);
  console.log('PASS legacy, snapshot, export, [4,k], save-as, career switch, local position sample');
}).catch(e=>{console.error(e);process.exitCode=1;});
