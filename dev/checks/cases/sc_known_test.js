// Synthetic public attributes only. node sc_known_test.js <live directory>
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const live=path.resolve(process.argv[2]||path.join(__dirname,'../../../ai/SeasonRecapAI/live'));
const scripts=['freeag','scchg'].map(x=>fs.readFileSync(path.join(live,'mod-'+x+'.js'),'utf8'));
const doc={getElementById(){},createElement(){return {};},head:{appendChild(){}},addEventListener(){}};
const role=['포처',['ST'],'ip',['Finishing','Pace']];
const price='몸값', notice='class="known"';
let runs=0;
function setup(){
  const saved=new Map();
  const Y={state:{},mods:{},scPreNow:()=>false,scStore:()=>Y.state.scS,
    careerKey:(d,k)=>'yagobi.'+k+'.'+d.career,esc:String,jos:s=>s+'이',
    SC_ROLES:{a:role,b:['센터 포워드',['ST'],'ip',['Finishing','Pace']]},
    attrKo:k=>k==='Finishing'?'골 결정력':'주력'};
  const ctx={window:{YG:Y},document:doc,localStorage:{setItem:(k,v)=>saved.set(k,v),getItem:k=>saved.get(k)}};
  vm.createContext(ctx);
  for(const s of scripts)vm.runInContext(s,ctx);
  const key='yagobi.scchg.mock';
  function day(value,options={}){
    runs++;
    const {date='2029-06-01',base=12,id=8,role='a',club='가상팀',slot='ST',watch='board',fee=200,count=1,career='mock',pace}=options;
    const d=Y.state.data={club,career,gameDate:date};
    const S=Y.state.scS={board:{},roles:{[slot]:role}};
    function stats(num){
      return Array.isArray(num)?{attrs:{Finishing:19},attrR:{Finishing:num}}:{attrs:{Finishing:num}};
    }
    const mine=new Set(), pool=[];
    for(let i=0;i<count;i++){
      const key='i'+(1000+i);
      const x={...stats(value),name:'후보 '+i,key,raw:{id:1000+i,club:'가상구단'},src:{list:watch!=='follow'},value:fee};
      x.attrs.Pace=pace;
      x.attrs.NonCore=20;
      x.raw.ca=171;
      if (watch==='board')S.board[key]={st:'watch'};
      if (watch!=='fm')mine.add(key);
      pool.push(x);
    }
    const starter=id?{...stats(base),key:'i'+id,name:'주전',raw:{id}}:null;
    if(starter)starter.attrs.Pace=12;
    const model={row:()=>({slot:{k:slot,group:'ST'}})};
    return Y.mods.scchg.html(d,{pool},{S,mine,model,starter:()=>starter});
  }
  return {day,key,read:()=>JSON.parse(saved.get(key)),write:s=>saved.set(key,JSON.stringify(s)),saved};
}
const date='2029-06-02';
function transition(a,b,from={},to={}){
  const h=setup();
  assert(!h.day(a,from).includes(notice),'first visit silent');
  return h.day(b,{date,...to});
}
for(const [b,text] of [[[13,14],'13~14, 이제 주전보다 좋아요.'],[12,'12, 이제 주전과 같아요.'],[[10,11],'10~11, 이제 주전보다 낮아요.']]){
  const html=transition([10,14],b);
  assert(html.includes(notice)&&html.includes('골 결정력 10~14 → '+text),html);
}
assert(transition(null,14).includes('골 결정력 모름 → 14'));
assert(transition([10,14],14,{watch:'follow'},{watch:'follow'}).includes(notice));
assert(transition([10,14],14,{},{fee:300}).includes(price),'existing fee signal retained');
for(const [a,b,c,d] of [
  [[10,14],13,{}, {id:9}], [[10,14],13,{}, {role:'b'}],
  [[10,14],13,{}, {slot:'LW'}], [[10,14],13,{}, {base:11}],
  [[10,14],13,{}, {id:0}], [[10,14],13,{}, {career:'other'}],
  [[10,14],13,{}, {date:'2029-05-31'}], [[10,14],13,{watch:'fm'},{watch:'fm'}],
  [[10,14],[11,12],{base:[12,13]},{base:[12,13]}], [[10,14],null], [14,12], [13,[10,14]]
])assert(!transition(a,b,c,d).includes(notice),'unexpected transition '+JSON.stringify([a,b,c,d]));
const h=setup();
h.day([10,14]);
const legacy=h.read();
delete legacy.cur.p.i1000.core;delete legacy.cur.roles;
h.write(legacy);
assert(!h.day([10,14],{date}).includes(notice),'older snapshots stay quiet');
const a=h.day(13,{date,pace:14});
assert.equal(a.split(notice).length,2,'one notice for two changes');
assert(h.day(13,{date,pace:14}).includes(notice),'same-day repaint retains notice');
assert(!h.day(13,{date:'2029-06-03',pace:14}).includes(notice),'no repeat on next day');
assert.deepEqual([...h.saved.keys()],[h.key]);
const cap=setup();
cap.day([10,14],{count:170});
cap.day([13,14],{date,count:170});
const data=cap.read();
for(const snap of [data.cur,data.prev])assert.equal(Object.keys(snap.p).length,150);
assert(!/NonCore|\"ca\"/.test(JSON.stringify(data)),'store only visible core ranges');
console.log('PASS sc_known',runs,'observations, cap',Object.keys(data.cur.p).length,'players');
