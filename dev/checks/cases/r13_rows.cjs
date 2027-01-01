// Node only. Check the shared home rows, score text, and both drag modes without a real window.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const arg=path.resolve(process.argv[2]||'.');
const dir=fs.existsSync(path.join(arg,'app.js'))?arg:path.join(arg,'ai/SeasonRecapAI/live');
const source=file=>fs.readFileSync(path.join(dir,file+'.js'),'utf8');
function events(){
 const listeners={};
 return {addEventListener(k,fn){(listeners[k]??=[]).push(fn);},
  emit(k,e){for(const fn of listeners[k]||[])fn(e);}};
}
function sandbox(file,expose){
 const db=new Map(),Y={mods:{},esc:String,faceHtml:()=>'',state:{mode:'live',view:'now'},
  loadJson:(k,f)=>db.has(k)?JSON.parse(db.get(k)):f,
  saveJson:(k,v)=>{db.set(k,JSON.stringify(v));return true;}};
 const window={...events(),YG:Y,innerWidth:1000,innerHeight:600};
 const context={window,document:{...events(),getElementById:k=>/css/i.test(k)?{}:null,querySelector:()=>null},location:{search:''}};
 const code=source(file),i=code.lastIndexOf('})();');
 assert(i>0);
 vm.runInNewContext(code.slice(0,i)+'\nY.inside={'+expose+'};\n'+code.slice(i),context);
 return {Y,window};
}
function dragCase(bar){
 const {Y,window}=sandbox('mod-continue','barDrag,drag,BD,P');
 const api=Y.inside,classes=new Set();
 const panel={...events(),style:{},offsetWidth:200,offsetHeight:240,
  getBoundingClientRect(){return {left:parseFloat(this.style.left)||60,top:parseFloat(this.style.top)||50};},
  setPointerCapture(id){assert.equal(id,19);},
  classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)}};
 const e=(x,y,hit,id=19)=>({button:0,pointerId:id,clientX:x,clientY:y,target:{closest:q=>q===hit}});
 (bar?api.barDrag:api.drag)(panel);
 panel.emit('pointerdown',e(30,20,'button'));
 window.emit('pointermove',e(80,100));window.emit('pointerup',e(80,100));
 assert.equal(Y.loadJson('yagobi.cont',null),null);
 panel.emit('pointerdown',e(30,20,bar?'.ycbar-grip':'.yp-ph'));
 window.emit('pointermove',e(32,22));window.emit('pointermove',e(99,99,null,31));
 assert(!panel.style.left);assert.equal(classes.size,0);
 window.emit('pointermove',e(31,24));
 assert(classes.has(bar?'ycbar-drag':'yp-drag'));
 assert.equal(panel.style.left,'61px'); assert.equal(panel.style.top,'54px');
 window.emit('pointermove',e(-500,1200));
 assert.equal(panel.style.left,bar?'6px':'8px');
 assert.equal(panel.style.top,bar?'354px':'472px');
 window.emit('pointerup',e(-500,1200));
 assert.equal(classes.size,0);assert(!api.BD.on&&!api.P.dragging);
 assert.deepEqual(Y.loadJson('yagobi.cont',null),bar?{barPos:{x:.006,y:.59}}:{pos:{x:8,y:472}});
}
dragCase(true);dragCase(false);
console.log('PASS drag threshold, pointer identity, bounds and saved coordinates');
const {Y}=sandbox('mod-dayhome','endHtml,firstHtml,backHtml,S');
const d={club:'가상 구단',season:'2027',division:'별빛리그',gameDate:'2027-06-01',
 table:[{team:'가상 구단',mine:true,pos:2,points:12,played:6},{team:'겨울',pos:1,points:15}],
 status:{played:6,won:3,drawn:3,lost:0},
 squad:[{name:'가상 갑',apps:5,goals:3,rating:9},{name:'가상 을',apps:5,assists:2,rating:8},{name:'가상 병',apps:5,rating:7},{name:'가상 정',apps:4,rating:10}],
 next:[{date:'2027-06-07',opp:'여름',home:false}]};
for(const [props,ending] of [[{res:'W'},'승으로'],[{res:'D'},'무로'],[{res:'L'},'패로'],[{penWin:true},'승부차기 승으로'],[{penLoss:true},'승부차기 패로'],[{},'']]){
 d.recent=[{opp:'가을',comp:'플레이오프',gf:3,ga:0,...props}];
 const html=Y.inside.endHtml(d);
 const result=ending?' '+ending:'으로';
 assert(html.includes('마지막 경기는 가을전 3-0'+result+' 끝났다.'));
 assert(html.includes('플레이오프는 가을전 3-0'+result+' 끝났어요.'));
 assert(html.includes('가상 병')&&!html.includes('가상 정'));
}
assert(Y.inside.firstHtml(d).includes('여름 원정'));
d.injuries=['첫째','둘째','셋째'].map(player=>({player,days:5,what:'무릎'}));
Y.inside.S.back={cons:['봄','여름','가을','겨울']};
const back=Y.inside.backHtml(d);
assert(back.includes('첫째, 둘째 외 1명'));assert(back.includes('봄, 여름, 가을 외 1명'));
console.log('PASS first day, result endings, leaders, injury and contract summaries');
const app=source('app'),start=app.indexOf('// home-right-v1'),end=app.indexOf('\n  }',start);
assert(start>0&&end>start);
const miles=vm.runInNewContext('(function(items, v6On, nr, tl){\n'+app.slice(start,end)+'\n})',
 {CD_CAT:{r:['기록','r']},esc:String,faceHtml:()=>'',lastName:String});
for(const v6 of [true,false])for(const count of [1,4,5,6,8]){
 const rows=Array.from({length:count},(_,i)=>({cat:'r',t:'가상 기록 '+i,n:'가상 선수 '+i}));
 const html=miles(rows,()=>v6,1,null);
 assert.equal((html.match(/class="mile"/g)||[]).length,Math.min(6,count));
 assert.equal(html.includes('<details'),v6&&count>4);
 assert.equal(html.includes('cd-more'),v6);
 assert.equal((html.split('<details')[0].match(/class="mile"/g)||[]).length,Math.min(v6?4:6,count));
}
console.log('PASS milestone visibility and both row layouts');

// Reuse the containing test's app text. Only fake storage and callbacks are used.
{
 const a=app.indexOf('  function mvTick('),b=app.indexOf('  function hotRestore()',a);
 const c=app.indexOf('  function selfReopen('),d=app.indexOf('\n  }',app.indexOf('  function applyReopen(',c));
 assert(a>0&&b>a&&c>b&&d>c);
 const reload=app.slice(a,b)+'\n'+app.slice(c,d+4);
 for(const [entry,ms] of [['mvTick',50],['selfReopen',700],['applyReopen',900]]){
  let live=true,reloads=0;
  const timers=[],store={},m={state:{view:'desk',mv:1},document:{querySelector:()=>null},window:{scrollY:21},location:{search:'',reload(){reloads++;}},
    sessionStorage:{setItem(k,v){store[k]=v;},getItem(k){return store[k];}},
    matchOnNow:()=>live,diagNote:()=>{},toast:()=>{},setTimeout(fn,ms){timers.push({fn,ms});}};
  vm.runInNewContext(reload,m);
  m[entry]({mv:2});assert.equal(timers.length,0);
  live=false;m[entry]({mv:2});m[entry]({mv:2});
  assert.equal(store['yagobi.hot.view'],'desk');assert.equal(store['yagobi.hot.y'],'21');
  assert.equal(timers.length,1);assert.equal(timers[0].ms,ms);timers[0].fn();assert.equal(reloads,1);
 }
 console.log('PASS all three reload delays, saved position and in-match guard');
}
