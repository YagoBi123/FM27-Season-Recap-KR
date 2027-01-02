// node dev/checks/cases/r11_season.cjs <edition/live>
// 가상 38경기. 정보판은 경기 시작 때 덱 맨 앞을 검사한다. 실제 FM의 그리기/수신 검사가 아니다.
// B안은 제품 코드의 결과를 11-3의 독립 집계와 대조한다. 표시 확인은 r9_dc처럼 수신 토큰으로 모의한다.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const live = path.resolve(process.argv[2]);
const read = file => fs.readFileSync(path.join(live,file),'utf8');
const app = read('app.js');
function part(begin,end) {
  const i = app.indexOf(begin), j = app.indexOf(end,i+begin.length);
  assert(i>=0 && j>i,begin);
  return app.slice(i,j);
}
const helpers = ['var posName = p => p;',part('var FM_BAND =','function fmDigits('),part('var MC_BITS =','var MC_POS_ORDER ='),part('function shapeOfPos(','function menShape('),
  part('window.YG.startShape =','window.YG.collect ='),'window.YG.mcBitPos=mcBitPos;'].join('\n');
const modules = ['recq','decide','posfight','relay','infm'].map(k => {
  const filename = 'mod-'+k+'.js';
  // r9_dc와 같이 VM 안에서만 실제 정보판의 선택 함수와 덱을 관찰한다.
  const code = read(filename).replace('Y.mods.infm = {','Y.mods.infm = { S, PN, said7Turn, said7Deck, decisionVisible,');
  return new vm.Script(code,{filename});
});
const days = Array.from({length:38},(_,i)=>i+1);
const dateOf = n => new Date(Date.UTC(2027,7,7+(n-1)*7)).toISOString().slice(0,10);
const club = '가상해솔', season = '2027/28', comp = '가상리그';
const squad = Array.from({length:21},(_,i)=>({id:i+1,name:'해솔'+(i+1),age:21+i%9}));
function lineup(n) {
  const L = 1<<20, R = 2<<20;
  const midfield = n<17 ? [128,L+1024,R+1024] : [L+128,R+128,8192];
  // 같은 선수로 17번째부터 4-3-3 → 4-2-3-1. 오른쪽 수비만 3경기/2경기 순으로 선발 교대.
  return [1,4,L+16,R+16,8,...midfield,2048,4096,16384].map((pos,i)=>{
    const p = squad[i===1 && (n-1)%5>=3 ? 11 : i];
    return {...p,x:{Position:pos},rating:p.id===12?6.7:7,tackles:2,interceptions:1,red:false};
  });
}
function stats(a) {
  return {first:a[0]??null,count:a.length,spells:a.filter((n,i)=>!i||n!==a[i-1]+1).length};
}
function simulate(label,watch,hidden=()=>false) {
  const d = {club,career:'가상시즌',gameDate:'2027-08-01',season,squad,division:comp,clubJoined:'2027-07-01',fixtures:[]};
  const store = {list:[]}, log = [], data = new Map(), raw = new Map();
  data.set('matchlog',log);
  data.set('signings',{list:[1,11].map((pid,i)=>({club,n:squad[pid-1].name,pid,date:'2027-07-'+(11+i),from:'가상타리그'}))});
  const Y = {mods:{},state:{mcS:store},recordMatches:()=>log,mcStore:()=>store,
    esc:String,cleanName:x=>String(x||''),isFriendlyComp:c=>/친선/.test(c),mcMinute:()=>1,
    careerKey:(_,k)=>k==='dcshown'?'yagobi.dcshown.'+d.career:k,loadJson:(k,v)=>data.get(k)??v,saveJson:(k,v)=>{data.set(k,v);return true;},
    diag:(k,e)=>{throw e;}};
  const context = vm.createContext({window:{YG:Y,addEventListener(){},innerWidth:1280,innerHeight:720},
    document:{getElementById:()=>({}),addEventListener(){},querySelector:()=>null},setTimeout(){},clearTimeout(){},
    localStorage:{getItem:k=>raw.get(k)??null,setItem:(k,v)=>raw.set(k,String(v)),removeItem:k=>raw.delete(k)}});
  vm.runInContext(helpers,context);
  for (const mod of modules) mod.runInContext(context);
  const {decide, posfight:P, infm:I} = Y.mods;
  Object.assign(I.S,{on:true,lastData:d,words:['board']});
  Y.state.data = d;
  const cards=[], observed=[], desk=[], ready=[], shape=[], notes=[], unique=new Set();
  const before=[],short=[],grace=[], fallback=[], preview=[], longer=[], used=new Set();
  const root = {clientWidth:1000};
  decide.mount(root,d);
  const hint = {lab:/정보판/.test(root.innerHTML),desk:/선발/.test(P.desk(d))};
  for (const n of days) {
    const date = d.gameDate = dateOf(n), home = !!(n%2), opp = '가상상대'+((n-1)%19+1);
    const fixture = {date,comp,season,mineHome:home,home:home?club:opp,away:home?opp:club};
    const mid = [date,fixture.home,fixture.away].join('|');
    const watched = watch(n);
    if (watched) {
      observed.push(n);
      // 오늘 결과나 선발은 아직 저장하지 않는다. 정보판 켬, 가림·골 배너·잠긴 질문 없음.
      const m = {...fixture,live:true,period:'FirstHalf',time:'00:15',gcRun:'경기'+n,hs:0,as:0};
      d.liveMatch={match:m};
      const now = Date.parse(date), deck = {id:'board',mid,cards:[{key:'stat',k:'stat',main:'기록'}]};
      I.PN.deck=deck;
      Y.said7.tick(d);
      const c = I.said7Turn(d,m,deck,now,false);
      const model = decide.read(d), e = model.events.at(-1);
      assert.equal(model.all.length,n-1);
      if (c) {
        assert.equal(c.key,'decide');
        assert.equal(I.said7Deck(deck,c).cards[0].key,'decide');
        assert.equal(c.saidMs,6000);
        assert(e && e.confirmed<date && I.S.dc.row.id===e.id);
        if (!hidden(n)) I.decisionVisible(I.said7Deck(deck,c).lead);
        cards.push(n);
      }
      // 안 1. 그때 이미 확정됐던 결정을 5·10번째부터 각각 최대 두 경기 더 기다린다.
      // 안 2. 한 번도 못 본 시즌만 최신 결정 뒤 11번째 이상에서 한 번 보충한다.
      // 둘 다 노출한 경기의 실제 순번으로만 쓴다. 이 가상 리그에는 옛 팀 재회가 없다.
      if (e && e.confirmed<date) {
        const played = model.all.filter(x=>x.date>e.date || (x.date===e.date && e.inclusive));
        const current = played.length+1;
        for (const k of [5,10]) {
          const id = e.id+'@'+k;
          if (current<k || current>k+2 || used.has(id)) continue;
          if (e.confirmed >= (played[k-1]?.date || date)) continue;
          grace.push(n); used.add(id);
        }
        if (current===5 || current===10) before.push(n);
        if (current===5 || current===10 || (!fallback.length && current>=11)) fallback.push(n);
      }
      delete d.liveMatch;
      Y.said7.tick(d);
    }
    const [gf,ga]=[[2,1],[0,0],[1,2],[3,1],[1,1],[1,0],[0,2]][(n-1)%7];
    const r = gf>ga?'W':gf<ga?'L':'D';
    log.push({club,season,date,comp,opp,home,gf,ga,lg:true,res:r});
    d.fixtures.push({d:date,o:opp,c:comp,gf,ga,r,season});
    if (watched) store.list.unshift({...fixture,id:mid,done:true,hs:home?gf:ga,as:home?ga:gf,
      [home?'hMen':'aMen']:lineup(n)});
    decide.changed('yagobi.matchlog.test');
    const model = decide.read(d);
    assert.equal(model.all.length,n);
    assert.equal(model.shapes,observed.length);
    assert(model.events.every(e=>e.kind!=='in'||(!e.ready && !e.before.length)));
    if (model.events.some(e=>e.ready)) ready.push(n);
    if (model.events.some(e=>e.kind==='form')) shape.push(n);
    const rows = P._.source(d), H = P._.health(d,rows), pairs = P._.pairs(rows,H);
    // 빈 안내 문장이 추가돼도 두 사람의 실제 비교표가 있어야 1회다.
    assert.equal(P.desk(d).includes('경기별 선발과 평점'),pairs.length>0);
    assert.equal(rows.length,Math.min(n,20));
    const seen=observed.filter(j=>j>n-20).length;
    assert(P.desk(d).includes('최근 20경기 중 선발을 확인한 경기 '+seen+' ·'));
    const ten=rows.slice(-10);
    if (P._.pairs(ten,P._.health(d,ten)).length) short.push(n);
    if (pairs.length) {
      assert.equal(pairs.length,1);
      assert.equal(pairs[0].p,'RB');
      unique.add(pairs[0].key);
      desk.push(n);
    }
    if (watched) P.notice(d,()=>notes.push(n));
    // 안 1은 이 팀에서 유일하게 번갈아 선발로 나오는 오른쪽 수비만 센다.
    // 최근 10경기에서 각각 한 번 이상 확인되면 이름과 횟수만 예고한다.
    if (new Set(ten.map(g=>g.slots.get('RB')?.id).filter(Boolean)).size>=2) preview.push(n);
    // 안 2는 확인 못 한 경기도 기간에 넣은 채 최근 20경기까지 같은 2+2 기준을 적용한다.
    const span = P._.source(d,true).slice(-20);
    if (P._.pairs(span,P._.health(d,span)).length) longer.push(n);
  }
  const deskReport = a => ({...stats(a),afterWatched:a.filter(watch).length});
  if(label==='전체'){
    const A=squad[1], B=squad[11];
    const eligible=x=>{
      const frame={...d,...x}, span=P._.source(frame);
      return P._.pairs(span,P._.health(frame,span));
    };
    const moved=n=>({id:B.id,player:B.name,date:dateOf(n),club:'가상 원소속'});
    const joined=eligible({market:{arrivals:[moved(34)]}});
    assert.equal(joined.length,1);
    assert.equal(joined[0].coverage,5); // 34·35번째 B, 36~38번째 A만
    assert.equal(joined[0].two[0].days.filter(g=>g.before).length,15);
    assert.equal(eligible({market:{arrivals:[moved(35)]}}).length,0);
    assert.equal(eligible({market:{departures:[moved(30)]}}).length,0);
    assert.equal(eligible({market:{departures:[moved(25)],arrivals:[moved(34)]}})[0].coverage,5);
    assert.equal(eligible({clubJoined:dateOf(35)}).length,0);
    for (const patch of [{id:15555},{joined:dateOf(35)},{loanedOut:true}])
      assert.equal(eligible({squad:squad.map(x=>x===B?{...B,...patch}:x)}).length,0);
    const signings=data.get('signings').list;
    signings.push({club,n:A.name,pid:A.id,date:dateOf(36)});
    assert.equal(eligible({}).length,0);
    signings.pop();
    // An old-club match in the same store must not supply a start.
    const old=store.list.find(g=>g.date===dateOf(34));
    old.club='다른 구단';
    assert.equal(eligible({market:{arrivals:[moved(34)]}}).length,0);
    delete old.club;
    const last=store.list.find(g=>g.date===dateOf(35)), k=last.mineHome?'hMen':'aMen';
    const saved=last[k];
    last[k]=saved.map((p,i)=>i===1?{...p,club:'다른 구단'}:p);
    assert.equal(eligible({market:{arrivals:[moved(34)]}}).length,0);
    last[k]=saved.slice(0,10);
    assert.equal(eligible({market:{arrivals:[moved(34)]}}).length,0);
    assert(P.desk(d).includes('최근 20경기 중 선발을 확인한 경기 19 ·'));
    last[k]=saved;
  }
  const final = decide.read(d);
  assert.equal(final.events.filter(e=>e.kind==='in').length,2);
  assert.equal(final.events.filter(e=>e.kind==='starter').length,0);
  return {label,observed:observed.length,before,short:deskReport(short),cards,shape:stats(shape),ready:stats(ready),
    desk:deskReport(desk),unique:unique.size,notes,hint,
    A:{cards:grace,desk:deskReport(preview)},B:{cards:fallback,desk:deskReport(longer)}};
}
const runs = [simulate('전체',()=>true),simulate('홀수',n=>n%2===1),simulate('10경기',n=>n%4===3||n===38)];
assert.deepEqual(runs.map(r=>r.observed),[38,19,10]);
assert.deepEqual(runs.map(r=>r.before),[[5,10,26],[5],[]]);
assert.deepEqual(runs.map(r=>r.cards),[[5,10,26],[5],[11]]);
assert.deepEqual(runs.map(r=>r.cards),runs.map(r=>r.B.cards));
assert.deepEqual(runs.map(r=>r.shape.first),[21,null,null]);
assert.deepEqual(runs.map(r=>r.ready.first),[24,null,null]);
assert.deepEqual(runs.map(r=>[r.short.first,r.short.count,r.short.afterWatched]),[[5,34,34],[9,30,15],[null,0,0]]);
assert.deepEqual(runs.map(r=>[r.desk.first,r.desk.count,r.desk.afterWatched]),[[5,34,34],[9,30,15],[19,20,6]]);
assert.deepEqual(runs.map(r=>r.desk),runs.map(r=>r.B.desk));
assert.deepEqual(runs.map(r=>r.notes),[[],[],[]]);
assert.deepEqual(simulate('정보판 가림',()=>true,n=>n<=11).cards,[5,10,11,12,26]);
assert.deepEqual(runs.map(r=>r.A.cards),[[5,10,26],[5,11],[7,11]]);
assert.deepEqual(runs.map(r=>r.B.cards),[[5,10,26],[5],[11]]);
for (const r of runs) {
  assert(r.hint.desk && r.hint.lab);
  console.log(JSON.stringify(r));
}
// 시청 수 자체와 시청 날짜를 분리한다. 같은 열 경기라도 5번째나 10번째를 본 경우.
for (const rem of [1,2]) {
  const r=simulate('날짜 차이 '+rem,n=>n%4===rem);
  assert.equal(r.observed,10);
  assert.deepEqual(r.cards,[rem===1?5:10]);
  console.log(JSON.stringify({label:r.label,observed:r.observed,cards:r.cards,desk:r.desk}));
}
