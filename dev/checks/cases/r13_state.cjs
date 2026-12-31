// Node only. Use real app modules, entirely in-memory storage and deferred fake reads.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const arg=path.resolve(process.argv[2]||'.');
const live=fs.existsSync(path.join(arg,'app.js')) ? arg : path.join(arg,'ai/SeasonRecapAI/live');
const load=name=>fs.readFileSync(path.join(live,name),'utf8');
const failures=[];
async function check(name,run){
 try{await run();console.log('PASS '+name);}
 catch(e){failures.push(name);console.error(name,e.stack);}
}
const settle=()=>new Promise(ok=>setImmediate(ok));
function env(){
 const store=new Map(), writes=[], waiting=[], timers=new Map(), date={textContent:''};
 let now=1700000000000,counter=0;
 const state={seenVersion:17},noop=()=>{};
 const Y={state,mods:{},esc:String,cleanName:s=>s.trim(),lastName:s=>s.split(' ').at(-1),
  careerKey:(d,k)=>'yagobi.'+k+'.'+d.career,
  loadJson:(k,f)=>store.has(k)?JSON.parse(store.get(k)):f,
  saveJson(k,v){writes.push(k);store.set(k,JSON.stringify(v));return true;},
  data:()=>state.data};
 function fetch(url,opts){
  if(url==='/api/refresh'){waiting.push({url});return Promise.resolve({ok:true});}
  if(opts.method&&opts.method!=='GET')throw Error('read-only test');
  return new Promise(resolve=>waiting.push({url,finish:v=>resolve({ok:true,json:()=>v})}));
 }
 const context=vm.createContext({window:{YG:Y},document:{
   getElementById:k=>k==='gameDate'?date:/css/i.test(k)?{}:null,
   querySelector:()=>null,addEventListener:noop,hidden:false
  },location:{search:''},Date:class extends Date{static now(){return now;}},state,
  diagNote:noop,fetch,setInterval:noop,clearInterval:noop,
  setTimeout(fn,ms){timers.set(++counter,{fn,ms});return counter;},clearTimeout:n=>timers.delete(n)
 });
 return {Y,context,date,writes,waiting,store,
  drain(){for(const [id,t]of timers)if(t.ms===2000){timers.delete(id);t.fn();}},
  advance(){now+=9100;}};
}
function desk(){
 const m=env(),{Y,waiting,context}=m;
 // Expose only the internal callbacks of the real desk inside this test sandbox.
 const source=load('mod-continue.js'),end=source.lastIndexOf('})();');
 assert(end>0);
 vm.runInContext(source.slice(0,end)+'\nY.inspect={watchTick,inboxSync,feedAdd};\n'+source.slice(end),context);
 const app=load('app.js'),a=app.indexOf('  function liveGates('),b=app.indexOf('\n  }',a);
 assert(a>0&&b>a);
 vm.runInContext(app.slice(a,b+4),context);
 const cont=Y.mods.cont;cont.watchOnly=true;
 const tick=(career,gd='2027-01-01',other={})=>{
  const data={career,gameDate:gd,club:'가상 구단',...other};
  context.liveGates(data);Y.state.data=data;
  cont.tick(data);
 };
 const query=(kind)=>{
  const i=waiting.length;
  if(kind==='fm')Y.inspect.watchTick();else Y.inspect.inboxSync(true);
  const calls=waiting.slice(i).filter(r=>r.url===(kind==='fm'?'/api/continue/fm':'/api/inbox'));
  assert.equal(calls.length,1,'actual read issued');
  return async data=>{calls[0].finish(data);await settle();};
 };
 tick('A');
 return {...m,tick,query,feed:cont._F};
}
const fm=date=>({known:true,date,processing:false});
const news=title=>({date:'2027-01-01',items:[{id:42,title,read:false}]});
const feed=k=>'yagobi.contfeed.'+k;
const noRefresh=m=>assert.equal(m.waiting.filter(x=>x.url==='/api/refresh').length,0);
function question(){
 const m=env(),{context,Y}=m;
 const d={career:'A',club:'한솔 시티',season:'2026/27',division:'별빛 리그',gameDate:'2027-01-21',
  squad:[{id:9,name:'가상 선수',goals:14},{name:'한 솔',id:5,goals:1}],
  next:[{date:'2027-01-23',opp:'하늘',home:false,comp:'별빛 리그',league:true}]};
 const rec=(dd,opp)=>({id:'fixture-'+dd,date:'2027-01-'+dd,opp,home:true,league:true,comp:d.division,
  gf:2,ga:0,res:'W',season:d.season,men:[{n:'가상 선수',sub:false,min:90,m:{name:'가상 선수',rating:7,goals:2}}]});
 const rows=[rec('02','가을'),rec('09','겨울'),rec('16','노을')];
 Y.mods.recq={rows:()=>rows};Y.perfAll=()=>({games:[]});Y.state.data=d;
 vm.runInContext(load('mod-oneq.js'),context);
 return {...m,Q:Y.mods.oneq,d,rows,key:Y.careerKey(d,'oneq')};
}
(async()=>{
 await check('late status cannot restore a previous session after A, B, A',async()=>{
  const m=desk(),old=m.waiting.find(x=>x.url==='/api/continue');
  m.tick('B');m.tick('A');old.finish({state:'idle',seq:7});await settle();
  assert.equal(m.Y.mods.cont._state.last,null);
 });
 await check('queued feed belongs to old career',()=>{
  const m=desk();
  m.store.set(feed('B'),JSON.stringify([{id:7,title:'보존'}]));
  m.Y.inspect.feedAdd(news('새 소식').items);
  m.tick('B');m.drain();
  assert.deepEqual(m.writes,[feed('A')]);
  assert.equal(m.Y.loadJson(feed('A'))[0].title,'새 소식');
  assert.equal(m.feed.list[0].title,'보존');
 });
 await check('late inbox cannot cross clubs in different saves',async()=>{
  const m=desk(),reply=m.query('inbox');
  m.tick('B');await reply(news('이전 소식'));m.drain();
  assert.equal(m.feed.list.length,0);assert.deepEqual(m.writes,[]);
  await m.query('inbox')(news('현재 소식'));m.drain();
  assert.equal(m.feed.list[0].title,'현재 소식');assert.deepEqual(m.writes,[feed('B')]);
 });
 await check('inbox latest read wins, same id',async()=>{
  const m=desk(),a=m.query('inbox'),b=m.query('inbox');
  await b(news('새 글'));await a({items:[{id:42,title:'기사',read:true}]});m.drain();
  assert.equal(m.feed.list[0].title,'새 글');
  assert.equal(m.feed.list[0].unread,true);
  assert.deepEqual(m.writes,[feed('A')]);
 });
 await check('late date does not request refresh in a new career',async()=>{
  const m=desk(),a=m.query('fm');
  m.tick('B');await a(fm('2029-05-01'));
  assert(!m.Y.state.fmDate);assert.equal(m.Y.state.seenVersion,17);assert.equal(m.date.textContent,'');noRefresh(m);
 });
 await check('most recent date wins within one career',async()=>{
  const m=desk(),a=m.query('fm');m.advance();
  const b=m.query('fm');await b(fm('2027-01-03'));await a(fm('2027-01-02'));
  assert.equal(m.Y.state.fmDate,'2027-01-03');assert.equal(m.date.textContent,'2027.1.3');
  assert.equal(m.waiting.filter(x=>x.url==='/api/refresh').length,1);
 });
 await check('already displayed date expires on switch, live date survives',async()=>{
  const m=desk();await m.query('fm')(fm('2027-01-03'));assert.equal(m.Y.state.fmDate,'2027-01-03');
  m.tick('A');assert.equal(m.Y.state.fmDate,'2027-01-03');
  m.tick('B');assert(!m.Y.state.fmDate);
  m.tick('C','2028-04-02',{liveMatch:{match:{date:'2028-04-03',live:true}}});
  assert.equal(m.Y.state.fmDate,'2028-04-03');
 });
 await check('one failed write does not lock an unsaved question',()=>{
  const {Q,Y,d,key,writes}=question(),save=Y.saveJson;
  let n=0;
  Y.saveJson=(k,v)=>++n===1?false:save(k,v);
  Q.card(d);assert.equal(Q.current(d),null);
  assert.match(Q.card(d),/오늘의 질문/);assert.equal(Q.current(d)?.opp,'하늘');
  Q.card(d);assert.equal(n,2);assert.deepEqual(writes,[key]);
 });
 await check('broken evidence does not erase the rest of the notebook',()=>{
  const {Q,d,key,store,writes}=question();
  const valid={kind:'streak',date:'2027-01-08',club:d.club,season:d.season,opp:'하늘',name:'가상 선수',st:'on',ev:[[20270101,1,2,1,1]]};
  const raw=JSON.stringify({v:2,gd:d.gameDate,q:null,log:[valid,{...valid,ev:[null]}]});
  store.set(key,raw);
  assert.equal(Q.history(d).length,1);assert.equal(Q.history(d)[0].opp,'하늘');
  Q.card(d);assert.equal(store.get(key),raw);assert.deepEqual(writes,[]);
 });
 if(failures.length){console.error('FAILED',failures);process.exitCode=1;}
})().catch(e=>{console.error(e);process.exitCode=1;});
