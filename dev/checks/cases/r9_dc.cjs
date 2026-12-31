// node dev/checks/cases/r9_dc.cjs <edition/live>
// Real decision selection and Web board in memory. A native draw is simulated
// by echoing the same lead on the normal poll, never by accepting the push.
'use strict';
const vm=require('node:vm'), fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const live=path.resolve(process.argv[2]);
const source=name=>fs.readFileSync(path.join(live,name),'utf8');
const mod=name=>source('mod-'+name+'.js');
const section=(js,a,b)=>{
  const i=js.indexOf(a), j=js.indexOf(b,i+1); assert(i>=0 && j>i,a); return js.slice(i,j);
};
const db=new Map(), localStorage={getItem:k=>db.get(k)??null,setItem:(k,v)=>db.set(k,v),removeItem:k=>db.delete(k)};
const saveJson=(k,v)=>{localStorage.setItem(k,JSON.stringify(v));return true;};
const d={career:'Harbor|2027-06-01',club:'해솔구단',season:'2027/28',gameDate:'2027-10-15'};
const m={home:'녹빛구단',away:d.club,mineHome:false,date:d.gameDate,live:true,comp:'가상리그',hs:0,as:0,gcRun:'r9',time:'17:12'};
const mid=[m.date,m.home,m.away].join('|'),key='yagobi.dcshown.'+d.career,lease='yagobi.boardchat.v1';
const read=k=>JSON.parse(localStorage.getItem(k));
let now=1800000000000;
const window={addEventListener(){}, innerWidth:800, innerHeight:600};
const Y=window.YG={state:{data:d},mods:{},saveJson,loadJson:read,careerKey:(d,k)=>"yagobi."+k+"."+d.career,esc:String,mcMinute:()=>17,cleanName:String};
const env={window,Y,localStorage,Date:class extends Date {static now(){return now;}},setTimeout(){},clearTimeout(){}};
const line=vm.runInNewContext(section(mod('relay'),'    function decisionLine(','    let lastDecision;')+'\ndecisionLine',
  {Y, name:s=>s||'', short:String});
function candidate(n,returning=false) {
  const games=Array.from({length:n},(_,i)=>({date:'2027-09-'+String(i+1).padStart(2,'0'),gf:2,ga:1}));
  const e={kind:'in',id:'in|2027-08-01|902',name:'가상수',from:returning?m.home:'은빛구단',date:'2027-08-01'};
  return line(d,m,d.gameDate,{read:()=>({events:[e],all:games,games})});
}
assert.equal(candidate(3),undefined);
// The eleventh match is a fallback only if this club hasn't seen a
// decision card this season. A stale card may belong to another decision.
const previous={id:'older',season:d.season,club:d.club,date:'2027-09-20'};
assert.match(candidate(10).main,/11번째 경기/);
assert.match(candidate(13).main,/14번째 경기/);
for (const x of [{club:'다른 구단'},{season:'2026/27'},{date:'2027-10-20'}]) {
  saveJson(key,{...previous,...x});assert.match(candidate(10).main,/11번째 경기/);
}
saveJson(key,previous);
assert.equal(candidate(10),undefined);
assert.equal(candidate(11),undefined);
assert(candidate(10,true)); // reunion and milestones still work
assert(candidate(4)&&candidate(9));
db.delete(key);
assert.equal(candidate(4).decision,candidate(9).decision);
assert.equal(candidate(2,true).decision,candidate(4).decision);
const x={key:'decide',id:'decide-r9',...candidate(4)};
Y.said7={card:()=>x};
// Expose existing closures to this VM only.
vm.runInNewContext(mod('infm').replace('Y.mods.infm = {','Y.mods.infm = { S, PN, said7Turn, said7Deck, relayBoardChat, decisionVisible,'),env);
const I=Y.mods.infm, deck={id:'board',mid,cards:[{key:'stat',k:'stat',main:'기록'}]};
Object.assign(I.S,{on:true,lastData:d,words:['board','boardchat']});I.PN.deck=deck;
assert.equal(I.said7Turn(d,m,deck,now,true),null);
assert.equal(read(key),null);
const c=I.said7Turn(d,m,deck,now,false), native=I.said7Deck(deck,c);
assert.equal(c.key,'decide');assert.equal(c.saidMs,6000);
assert.equal(native.lead,'decide|'+now);
assert(!JSON.stringify(native).includes(x.decision)); // local key never sent with the native card
assert.equal(read(key),null);
I.decisionVisible('decide|'+(now-1));assert.equal(read(key),null);
I.relayBoardChat(m,now,c);
const offered=read(lease);
assert.equal(offered.dc.row.id,x.decision);assert.equal(read(key),null);
const expected={id:x.decision,at:now,season:d.season,club:d.club,date:m.date,opp:m.home,home:false,run:m.gcRun};
I.decisionVisible(native.lead);assert.deepEqual(read(key),expected);
db.delete(key);I.decisionVisible(native.lead);assert.equal(read(key),null);

I.PN.said=null;
const home={...m,home:d.club,away:m.home,mineHome:undefined};
I.said7Turn(d,home,deck,now+100,false);
assert.equal(I.S.dc.row.home,true);assert.equal(I.S.dc.row.opp,m.home);

function web(stage) {
  let box;
  const host={firstElementChild:{},parentNode:{insertBefore(el){box=el;el.parentNode=this;el.isConnected=true;}}};
  const doc={hidden:false,addEventListener(){},head:{appendChild(){}},getElementById(){return null;},
    createElement(){return {classList:{contains(){return false;}},style:{},remove(){this.isConnected=false;},
      offsetWidth:600,offsetHeight:100,querySelector(){return null;},querySelectorAll(){return [];}};}};
  const W={...window,YG:{mods:{},esc:String}};
  const ctx={...env,window:W,document:doc,location:{search:stage?'?overlay=1&st=1':'?overlay=1'}};
  vm.runInNewContext(mod('chatboard'),ctx);
  const board=W.YG.mods.chatboard;
  return {ctx,board,doc,sync(id=mid){board.sync(host,id);return box;}};
}
const chat=web(false);
chat.doc.hidden=true;chat.sync();assert.equal(read(key),null);
chat.doc.hidden=false;chat.sync('other');assert.equal(read(key),null);
saveJson(lease,{...offered,at:now-30000});chat.sync();assert.equal(read(key),null);
saveJson(lease,{...offered,note:{k:'note',main:'다른 소식',tag:'소식'}});
chat.sync();assert.equal(read(key),null);
saveJson(lease,offered);
assert(chat.sync().innerHTML.includes(x.main));assert.deepEqual(read(key),expected);
db.delete(key);chat.sync();assert.equal(read(key),null); // no repeat write each second

// A stage draws before it has a usable window. A caption-only outline must
// not sign a board display, nor should the initial tiny window or the editor.
const stage=web(true);
assert(stage.sync().innerHTML.includes(x.main));assert.equal(read(key),null);
const noop=()=>{}, context=vm.createContext({...stage.ctx,Y:stage.ctx.window.YG,
  IDS:{board:'stBoard',cap:'ovCapS'},root:{getAttribute(){}},send:noop,dress:noop,place:noop,
  size:(el,k)=>k==='board'&&!context.boardOn?null:{left:0,top:0,width:600,height:102},
  dim:noop,alt:false,editor:false,vis:'',shape:'',hot:'',get:()=>'',SEE:'',mid,op:0,
  getComputedStyle:()=>({borderTopLeftRadius:8}),boardOn:false});
context.document.getElementById=()=>({querySelector(){},querySelectorAll(){return [];},getAttribute(){}});
const fit=vm.runInContext(section(mod('ovstage'),'  function fit() {','  function down(')+'\nfit',context);
fit();assert.equal(read(key),null);
context.boardOn=true;context.window.innerWidth=10;fit();assert.equal(read(key),null);
context.window.innerWidth=800;context.editor={draw:noop};fit();assert.equal(read(key),null);
context.editor=false;fit();assert.deepEqual(read(key),expected);

// A successful mount is a visit. Data reads, scheduled preloads and detached roots are not.
let visits=0;
Y.mods.recq={rows:()=>[]};
Y.way9=(k,how)=>{assert.equal(k,'decide');assert.equal(how,'visit');visits++;};
vm.runInNewContext(mod('decide'),{...env,document:chat.doc});
Y.mods.decide.read(d);assert.equal(visits,0);
Object.assign(Y.state,{view:'lab',labTab:'decide'});
const el={isConnected:false,clientWidth:600};
Y.mods.decide.mount(el,d);assert.equal(visits,0);
el.isConnected=true;Y.mods.decide.mount(el,d);assert.equal(visits,1);

// Static checks only for the native path. No FM instance or plugin DLL is loaded.
const paint=section(source('../src/SeasonReview/ReportPanel.InFmBoard.cs'),'private void PaintBoardAndCaption','partial void PumpFace');
assert.match(paint,/SetBoardVisible\(show\);\s*if \(show && !folded && !thinLine && page\?\.Key == "decide"\) InFmPushStore\.DecisionVisible\(_boardLead\);/);
const push=source('../src/SeasonReview.Core/InFmPush.cs');
assert.match(push,/MarkPolled\(\)[\s\S]*?Interlocked\.Read\(ref _dcWhen\) < 15000[\s\S]*?dcSeen[\s\S]*?Serialize\(seen\)/);
assert.match(mod('infm'),/if \(j\?\.dcSeen\) decisionVisible\(j\.dcSeen\);/);
console.log('r9_dc OK: 5th, 10th, reunion, suppressed, native token, web & stage display, visit after mount, native guards (static)');
