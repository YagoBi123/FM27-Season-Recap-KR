// Node-only regression subset for the supplied 6.0.34 sources. No server or app startup.
// node tests/legacy_checks.js src/ai/live  (or src/basic/live)
// The original tests/*.js are inputs. No browser, layout, storage-persistence, HTTP, or key handling is claimed.
'use strict';
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
if (!process.argv[2]) throw Error('usage: node legacy_checks.js <live dir>');
const live=path.resolve(process.argv[2]), read=p=>fs.readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const folder=[path.resolve(live,'../../../tests'),__dirname].find(dir=>fs.existsSync(path.join(dir,'co_test.js')));
if (!folder) throw Error('Use the original tests directory from talk3');
const app=read(path.join(live,'app.js')), tests=n=>read(path.join(folder,n+'_test.js'));
const co=tests('co'), ca=tests('capa'), capsule=tests('capsule');
function between(text,a,b) {
  const i=text.indexOf(a), j=text.indexOf(b,i+a.length);
  assert.ok(i>=0 && j>i, 'missing anchor '+a+' or '+b);
  return text.slice(i,j);
}
// Select complete declarations only. No application entry point, boot scripts, UI wiring or timer jobs.
function decl(kind,key) {
  const needle='\n  '+kind+' '+key+(kind==='var'?' ':'(');
  let i=app.indexOf(needle);
  if (i<0 && kind==='var') i=app.indexOf('\n  var '+key+';');
  if (i<0 && kind==='var') i=app.indexOf('\n  var '+key+'=');
  assert.ok(i>=0,'missing '+kind+' '+key);
  for(let end=i+1; (end=app.indexOf('\n',end+1))>=0;) {
    const text=app.slice(i,end);
    if(!/[};]/.test(text.slice(text.lastIndexOf('\n'))))continue;
    try {new vm.Script(text);return text;}catch{}
  }
  throw Error('unclosed '+key);
}
const kv=new Map(), storage={setItem:(k,v)=>kv.set(k,String(v)),getItem:k=>kv.get(k)??null,removeItem:k=>kv.delete(k)};
const failures=[], passed=[], errors=[];
function ok(key,value,detail='') {if(value)passed.push(key);else failures.push([key,detail]);}
const YG={mods:{},state:{}};
let now=10**12;
const box={YG,localStorage:storage,sessionStorage:storage,state:YG.state,ok,
  location:{search:''},MD:null, logMemo13:null, isOverlay:true, isMini:false,
  Date:class extends Date {static now(){return now;}},
  setTimeout:()=>1, clearTimeout:()=>{},diagNote:s=>errors.push(s),
  recordMatches:()=>[], document:{querySelectorAll:()=>[]},
  loadMod:()=>false};
box.window=box;
const ctx=vm.createContext(box), run=(text,name)=>vm.runInContext(text,ctx,{filename:name||'legacy-unit.js',timeout:5000});
const vars=('columns ACUTE_RE NM_RE CN_MEMO posMap NUMF HOLD1206 MH SPOIL MC_BITS COACH_TONES COACH_PAID COACH_WRAP COACH_EMO COACH_PLAIN EMO_RUN EMO_ONE COACH_SRC COACH_LINES coHead coPicks CO_ALT COM CO_CAT OPP_ROW TIP_TW LG_M7 COLOG').split(' ');
const functions=('esc hs2 cleanName lastName fixAccents posName num jos loadJson saveJson careerKey held isFriendlyComp seasonGames capsuleKept '+
 'mnMineHome mcIsFT mcMinute mcHalf mcSt mcId mcMarkMt mcFresh mcOnMin mcBitPos mcBenchHas mcAltIn mcGrp mcGrps mcOver mcDeskOn mcLeagueMatch mcLabel '+
 'spoilFt spoilMs spoilAuto spoilHt spoilSc coachToneOwned coachCfg coNum coachFill coachPool coPick coachLine coachVoice coachEmo emoTrim coachWrap coachFlavor coachSide '+
 'coachNextGame coachTips oppShapeTip oppShapeOf coSubRisk lgIdx lateBase lateGear coLabel coCat coFirst coLevel coDescribe coTipEvent coMuted coBreak coSeconds coFollowEvent bsvOn tipTw '+
 'coKey coRead coSave coMemOf coAge coMark coFresh coVarySn coVarySns coVary coachKickoff ccSeed coBigM coachSecondHalfOn gpackOn '+
 'htReady coCardMake coBig coCards coachEventLine coachRemember coachRecent coachSet coQuietUntil coQuietLeftMs coQuietMin coQuietSet coQuietToggle coQuietBtnText coQuietSyncDom cancelledGoal capWorthy coShotPick coShotAnswer coTopic coHeld coSpoken coBigEvent coQAOn coRoom coDrop coPair coCool coEtAhead coachMatchTick coLoad coRec '+
 'advAll advSave advLog advTrack capaMode sqCapa squadCols scCapaOf scCapa capaQa').split(' ');
for(const m of app.matchAll(/^  (function|var) (coTalk\w*)\b/gm))(m[1]==='var'?vars:functions).push(m[2]);
run(vars.map(v=>decl('var',v)).concat(functions.map(f=>decl('function',f))).join('\n'),'app-unit.js');
Object.assign(YG, {ov3:{tips:box.coachTips,ko:box.coachKickoff,cat:box.coCat},_coTick:box.coachMatchTick,
  capsuleHeld:()=>false,capsuleBadge:()=>{},loadMod:()=>false});
for(const name of ['esc','cleanName','saveJson','loadJson','careerKey','seasonGames','isFriendlyComp','capsuleKept'])YG[name]=box[name];
const addon=path.join(live,'mod-talk2co.js');
if(fs.existsSync(addon))run(read(addon),'mod-talk2co.js');
YG.mcLeagueMatch=box.mcLeagueMatch;
YG.mcMinute=box.mcMinute;
if (!process.argv.includes('--fallback')) run(read(path.join(live,'mod-talk3.js')),'mod-talk3.js');
const players=side=>Array.from({length:11},(_,i)=>({name:side+' Player'+i,pos:'M (C)',rating:6.9,cond:90}));
const game=()=>({career:'checks',club:'레이턴 오리엔트',squad:[],next:[],liveMatch:{match:{
  date:'2028-10-25',home:'레이턴 오리엔트',away:'왓퍼드',mineHome:true,live:true,done:false,time:'60:00',period:'SecondHalf',
  hs:'0',as:'0',playing:'True',replay:'False',hInc:[],aInc:[],hMen:players('Home'),aMen:players('Away'),
  hBench:[],aBench:[],hStats:{TotalShots:3,ExpectedGoals:.3},aStats:{TotalShots:2,ExpectedGoals:.2}}}});
YG.state.data=box.base=game();
// Execute the original data builders and assertions, replacing only the live-data fetch.
run('var R=(()=>{const O=YG.ov3,out={};'+between(co,'const mk =','return out;')+'return out;})();\n'+
  between(co,'const T = x =>','// biseo-ef-v1:'),'co-N-T-S-L.js');
run('var B=(()=>{const checks={};'+between(co,'const cfg = o =>','cfg({chat:false});window.__coachSettings()')+
 'return checks; } finally { old.forEach(([k,v])=>v==null?localStorage.removeItem(k):localStorage.setItem(k,v)); }})();\n'+
 'for(const k of Object.keys(B))ok(k,B[k]);','co-B.js');
// Existing settings migration and toggle logic, exercised without a UI.
storage.setItem('yagobi.coach','{"chat":false}');
const oldLv=box.coachCfg().lv;
ok('settings defaults',oldLv.chat==='off' && oldLv.opp==='brief' && oldLv.sub==='full' && oldLv.flow==='full');
box.coachSet('lv.chat','brief');box.coQuietToggle();
const saved=box.loadJson('yagobi.coach',{});
ok('settings write',saved.lv?.chat==='brief' && saved.chat===true && saved.muteTo===now+600000);
box.coQuietToggle();ok('unmute',box.loadJson('yagobi.coach',{}).muteTo===0);
// Real score gate, deterministic clock. Suppress advice during a pending goal and check release.
const hidden=game(), m=hidden.liveMatch.match;
m.date='2033-09-14';m.time='76:00';YG.state.coPrev=null;YG.state.data=hidden;
storage.setItem('yagobi.coach','{"chat":false}');storage.setItem('yagobi.spoil','6');
box.coachMatchTick(hidden);
m.hs='1';const first=box.coachMatchTick(hidden);now+=5900;const pending=box.coachMatchTick(hidden);
now+=200;const released=box.coachMatchTick(hidden);
ok('score hold',!first&&!pending&&released&&released.cat==='goal'&&box.capWorthy(released));
now+=1000;const nextEvent=box.coachMatchTick(hidden);
ok('protect after release',nextEvent && nextEvent.id==='protect' && /지킬 때/.test(nextEvent.nx||nextEvent.text));
storage.setItem('yagobi.spoil','0');
// Synthetic data only. Reuse the supplied CA/PA generator, check the opt-in gates on HTML and QA.
run(between(ca,'const POS =','const base =')+'globalThis.person=world(1)[0];','capa-fixture.js');
storage.setItem('yagobi.sq.capav','2');
const sample={raw:box.person}, prior=JSON.stringify([...kv]);
for(const mode of [0,1,2]) {
  YG.state.data={capaMode:mode};
  const html=box.scCapa(sample), cols=box.squadCols(YG.state.data).map(x=>x.t);
  ok('columns mode '+mode,cols.includes('CA')===(mode>0) && cols.includes('PA')===(mode===2));
  ok('chips mode '+mode,(/CA \d/.test(html)===(mode>0))&&(/PA \d/.test(html)===(mode===2)));
  if(!mode)ok('QA disabled',box.capaQa(YG.state.data)===null);
}
ok('no writes on chip render',JSON.stringify([...kv])===prior);
storage.removeItem('yagobi.sq.capav');
ok('default off',!box.scCapa(sample));
// Run pure model and HTML generation from mod-capsule.js, stopping before DOM event registration.
const mod=read(path.join(live,'mod-capsule.js'));
run(between(mod,'(function () {','  function values(el, d)')+
 'YG.mods.capsule={tick:sync,render:render,line:line};})();','capsule-model.js');
run(between(capsule,'const club =','const data=fixture()')+'globalThis.data=fixture();YG.state.data=data;','capsule-fixture.js');
run('const cap=YG.mods.capsule, key=YG.careerKey(data,"capsule"), before={y:data.season,picks:{club:data.club,rank:6,goals:4,cup:2,scorer:data.squad[6],note:"기록"}};\n'+
 'YG.saveJson(key,before);ok("friendly",!cap.tick(data).lockedAt);\n'+between(capsule,"data.gameDate='2028-08-09';",'await tick();')+
 'ok("cup lock",cap.tick(data).lockedAt==="2028-08-09");ok("other career",!cap.render({...data,career:"other"},"preview"));\n'+
 between(capsule,"data.phase='review';",'await tick();')+'const result=cap.tick(data).result;\n'+
 between(capsule,"ok('최종 순위","ok('업적 기록'")+
 'ok("manual lock",cap.tick(data,"miss").result.rows.note.mark==="miss"&&cap.tick(data,"hit").result.rows.note.mark==="miss");\n'+
 'ok("recap summary",cap.line(data)==="시즌 전 내 예상: 5개 중 3개 적중");\n'+
 'const boundary=(()=>{'+between(capsule,'const y=YG, m=y.mods.capsule','  });\n  ok(\'득점 옆')+'})();\n'+
 between(capsule,"ok('득점 옆",'// A different career'),'capsule-boundaries.js');
ok('no unit diagnostics',!errors.length,errors.slice(0,4).join(' / '));
console.log('Legacy unit subset only:',passed.length,'passed,',failures.length,'failed');console.log(passed.join(', '));
for(const [id,detail] of failures)console.error('FAIL',id,detail);
if(failures.length)process.exitCode=1;
