'use strict';
// Run with node dev/checks/cases/datalab-rooms.cjs. No browser, network, game or save files.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '../../..');
const editions = ['ai/SeasonRecapAI/live', 'basic/SeasonRecap/live'];
const read = (dir, name) => fs.readFileSync(path.join(root,dir,name),'utf8');
const season = ['lab','predict','stats','records'];
const career = ['lobby','@report','recap','trophy@stat2','trophy@year','rival','trophy','diary','mcard','ach','bingo'];
const noop = () => {};
for (const dir of editions) {
  const source = read(dir,'mod-rooms.js');
  const shell = read(dir,'mod-yg5.js');
  assert.equal(shell,read(editions[0],'mod-yg5.js'));
  const legacy = vm.runInNewContext(source.slice(source.search(/var ROOMS\s*=\s*\[/),source.indexOf('function mem('))+'ROOMS');
  assert.deepEqual(Array.from(legacy,r=>r.k),['today','match','squad','buy','rec','play']);
  const oldKeys = Array.from(legacy).flatMap(r=>Array.from(r.tabs).flatMap(t=>Array.from(t[3]||[t],m=>m[0])));
  assert.deepEqual(Array.from(legacy[4].tabs,t=>t[0]),['lobby','@report','stats','records','trophy']);
  const history = new Map([
    ['yagobi.yg5.last',JSON.stringify({rec:'rec@stats'})],
    ['yagobi.pins',JSON.stringify(['rec@lab','lab','rec@year','rec@stat2'])]
  ]);
  const localStorage = {getItem:k=>history.get(k),setItem:(k,v)=>history.set(k,v)};
  const classes = new Set(['v6']);
  const classList = {contains:k=>classes.has(k),add:k=>classes.add(k),remove:(...ks)=>ks.forEach(k=>classes.delete(k))};
  const body={classList,dataset:{},style:{setProperty:noop,removeProperty:noop}}, nodes={}, events={};
  const el=()=>({isConnected:true,contains:()=>false,setAttribute:noop,remove:noop,querySelector:()=>null,before:n=>{nodes[n.id]=n;}});
  const document = {
    body,documentElement:{dataset:{}},createElement:el,getElementById:()=>null,
    querySelector:s=>['#v6bar','header.top .state'].includes(s)?el():null,querySelectorAll:()=>[],
    addEventListener:(name,fn)=>{events[name]=fn;}
  };
  const S={data:{club:'Bradford',season:'2027/28'},view:'now',mode:'live'};
  const hidden=new Set();
  const bridge={strip:a=>a,alerts:()=>0,prep:()=>false,
    key:()=>S.mode==='report'?'@report':S.view, has:()=>true, hidden:k=>hidden.has(k),
    label:t=>t[1], prefs:noop, sheet:noop, icon:()=>'', refresh:noop, reviewTabs:noop,
    go:k=>{
      S.mode=k==='@report'?'report':'live';
      if(S.mode==='live'){
        const [view,sub]=k.split('@');
        S.view=view;
        if(view==='trophy'&&sub) S.trTab=sub;
      }
      events['yagobi:view']();
    }
  };
  const panel={draw:noop,off:noop};
  const Y={rich7:()=>false,state:S,esc:String,loadJson:(k,v)=>history.has(k)?JSON.parse(history.get(k)):v,
    mods:{rooms:{bridge,ROOMS:legacy,on:()=>true,draw:noop},yg5desk:panel,yg5match:panel,yg5lounge:panel}};
  const window={YG:Y,addEventListener:document.addEventListener,scrollTo:noop,scrollX:0,scrollY:0};
  const frames=[];
  const context={window,scrollX:0,scrollY:0,scrollTo:noop,Y,S,document,localStorage,location:{hash:''},requestAnimationFrame:f=>frames.push(f),cancelAnimationFrame:noop,on:()=>true};
  const flush=()=>{while(frames.length) frames.shift()();};
  Object.assign(bridge,vm.runInNewContext(
    source.slice(source.indexOf('function pinKey('),source.indexOf('function pinsHtml('))+
    '({pinKey,pinTitle,replaceRail})',{Y,document,has:bridge.has,ROOMS:legacy,flat:r=>r.tabs,label:bridge.label,old:noop}));
  vm.runInNewContext(shell,context);
  const nav=Y.mods.yg5;
  nav.set(true);flush();
  assert.deepEqual(Object.values(nav.rooms),['오늘','경기','팀','시즌 데이터','결산·커리어','라운지']);
  assert.deepEqual([...nav.order.season],season);
  assert.deepEqual([...nav.order.rec],career);
  const all=Object.values(nav.order).flat();
  assert.equal(all.length,new Set(all).size);
  for(const k of oldKeys) assert(all.includes(k),'Lost legacy route '+k);
  assert.equal((nodes.y5Nav.innerHTML.match(/data-y5room=/g)||[]).length,6);
  assert.equal((nodes.y5Rail.innerHTML.match(/data-y5tab="lab"/g)||[]).length,1);
  for(const k of ['lab','stats','records','predict','rival','lobby','trophy@year','trophy@stat2']){
    assert.equal(nav.alias('#rec@'+k),k);
    assert.equal(nav.roomFor(k),season.includes(k)?'season':'rec');
  }
  assert.equal(nav.alias('#rec@report'),'@report');
  assert.equal(nav.alias('rec'),'lobby');
  assert.equal(nav.alias('season'),'lab');
  assert.equal(nav.alias('badroute'),'');
  const start=source.indexOf("document.addEventListener('keydown', function (e)");
  assert(start>=0);
  vm.runInNewContext(source.slice(start,source.indexOf("window.addEventListener('yagobi:uiskin'",start)),context);
  const press=key=>{events.keydown({key,preventDefault:noop,stopImmediatePropagation:noop});flush();};
  press('4');assert.equal(nav.route().key,'stats'); // Old 기록 room saved the player tab.
  press('5');assert.equal(nav.route().key,'lobby');
  press('6');assert.equal(nav.route().key,'story');
  context.location.hash='#rec@lab';events.hashchange();flush();
  assert.equal(body.dataset.y5section,'season');
  nav.step(1);flush();assert.equal(body.dataset.y5key,'predict');
  nav.go('rec@year');flush();
  assert.equal(body.dataset.y5key,'trophy@year');
  assert.match(nodes.y5Rail.innerHTML,/data-y5tab="trophy@year" aria-current="page">(?:★ )?지난 시즌 기록/);
  nav.step(-1);flush();assert.equal(body.dataset.y5key,'trophy@stat2');
  nav.go('trophy');flush();assert.equal(S.trTab,'room');
  nav.back();flush();assert.equal(body.dataset.y5key,'trophy@stat2');
  press('4');assert.equal(nav.route().key,'predict');
  press('5');assert.equal(nav.route().key,'trophy@stat2');
  hidden.add('trophy');press('4');press('5');
  assert.equal(nav.route().key,'lobby');
  assert(!nodes.y5Rail.innerHTML.includes('data-y5tab="trophy@year"'));
  hidden.clear();
  nav.go('@report');flush();press('4');assert.equal(nav.route().key,'@report');
  nav.go('lab');flush();
  const search=read(dir,'mod-find.js');
  const screens=vm.runInNewContext(search.slice(search.search(/var ALIAS\s*=/),search.indexOf('function people('))+'screens()',context);
  assert.equal(screens.filter(s=>s.s==='시즌 데이터').length,season.length);
  assert.equal(screens.filter(s=>s.s==='결산·커리어').length,career.length);
  screens.find(s=>s.t==='지난 시즌 기록').go();flush();assert.equal(nav.route().key,'trophy@year');
  nav.set(false); assert(!classList.contains('yg5'));
  assert.equal(nav.go('lab'),false);
  console.log(dir+' room routes, shortcuts, pins, history and search OK');
}
