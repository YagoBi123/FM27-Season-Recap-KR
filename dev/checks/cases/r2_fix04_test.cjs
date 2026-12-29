// One result box, virtual timers and explicitly ordered goal/paper responses.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const assert=require('node:assert/strict');
const settle=()=>new Promise(resolve=>setImmediate(resolve));

function instantDisplay(edition) {
  const app=fs.readFileSync(path.join(__dirname,'../../..',edition,'live/app.js'),'utf8');
  let kicks=0, wheels=0, quickBox;
  const state={}, celebrateQueue=[], noop=()=>{}, attrs=new Map();
  function node(){
    return {
      classList:{add:noop,remove:noop}, setAttribute:(k,v)=>attrs.set(k,v), getAttribute:k=>attrs.get(k),
      set innerHTML(v){this.card={v,replaceWith:c=>{this.card=c;}};},
      querySelector(s){return s==='.mrcard'?this.card:null;}
    };
  }
  const ctx={state,celebrateQueue,PMS:null,window:{YG:{mods:{}}},popOn:()=>true,document:{createElement:node},
    saveKey:noop,saveJson:noop,loadJson:noop,ftLog:noop,daysBetween:()=>0,cleanName:s=>s,mcMinute:()=>90,
    diagNote:s=>assert.fail(s),ovtDress:noop,playTone:noop,wheelIn:()=>wheels++,
    mcCardHtml:(prev,d,g)=>g.gf+'-'+g.ga,ftCardDock:(box,prev,d,g)=>{box._fe={d,g};},
    celebKick(){kicks++;quickBox=celebrateQueue.shift().custom;quickBox.isConnected=true;}};
  for (const fn of ['ftFast','matchCard']) {
    const n=app.indexOf('  function '+fn+'(');
    assert.ok(n>0);
    vm.runInNewContext(app.slice(n,app.indexOf('\n  }',n)+4),ctx);
  }
  const d={club:'솔빛',gameDate:'2028-04-02'}, x={home:true,date:d.gameDate,opp:'해솔'};
  ctx.ftFast(d,x,{home:d.club,away:x.opp,hs:2,as:1});
  assert.equal(state.ftFast.box,quickBox,'capture a synchronously displayed card');
  const first=quickBox, full={...x,opp:'HSL',gf:7,ga:1};
  assert.equal(ctx.matchCard(d,d,full,first),first,'reuse the actual box');
  assert.equal(first._fe.g,full);
  assert.equal(first.card.v,'7-1');
  assert.equal(first.getAttribute('data-lab'),'홈 HSL 7-1');
  assert.equal(kicks,1);
  assert.equal(wheels,1);
  assert.equal(celebrateQueue.length,0);
}
async function check(edition) {
  instantDisplay(edition);
  const src=fs.readFileSync(path.join(__dirname,'../../..',edition,'live/mod-ftflow.js'),'utf8');
  const timers=new Set(), queries=[], papers=[], reads=[], errors=[];
  const el=()=>({
    children:[], classList:{add(){},toggle(){}}, contains:()=>false,
    querySelector(s){
      if(s==='.ffl') return this.children.find(x=>x.className==='ffl')||null;
      if(s==='.ffl-sc') return el();
      if(s==='.ffl-bar i') return {parentNode:{}};
      return null;
    },
    querySelectorAll(){return [];}, append(x){this.children.push(x);},
    insertBefore(x){this.children.unshift(x);}, remove(){this.removed=true;},
    set innerHTML(v){this.html=v; this.firstChild={};}
  });
  let d, card, listeners=0, n=1;
  const box={isConnected:true,querySelector:s=>s==='.fe'?card:null,addEventListener(){listeners++;}};
  const Y={data:()=>d,cleanName:x=>x,esc:x=>x,lastName:x=>x,faceHtml:()=>'',logoSrc:()=>'',daysBetween:()=>3,
    nextAny:d=>d.next[0],npWant:()=>false,ftRec:(d,g)=>({rec:{ev:[]},full:!g.fast}),goalPhos:()=>Array(n),
    mods:{goalbook:{_:{min:x=>x}},goalclip:{},goalhall:{of:()=>new Promise(resolve=>queries.push(resolve))},
      saga:{ended:()=>[]},olcol:{},outlets:{kiosk:f=>papers.push(f),front1:(d,g)=>{reads.push(g);return null;}}}};
  vm.runInNewContext(src,{window:{YG:Y,YG_COH:()=>({diag:(k,e)=>errors.push([k,String(e)])})},
    localStorage:{getItem:()=>null},document:{createElement:el,head:{appendChild(){}}},
    setTimeout:f=>{timers.add(f);return f;},clearTimeout:f=>timers.delete(f),cancelAnimationFrame(){}});
  const flow=Y.mods.ftflow, go=k=>flow._.go(box,k);
  const quick={date:'2028-03-20',opp:'해솔',home:true,gf:2,ga:1,fast:true};
  const full={...quick,opp:'HSL',gf:7,fast:false};
  const goal=(who,hs)=>({home:true,min:21,who,hs,as:0});
  function mount(g,next=true) {
    card=el();
    d={club:'솔빛',version:(d?.version||0)+1,recent:[g],next:next?[{date:'2028-04-01',opp:'해별'}]:[]};
    box._fe={g,d};
    flow.dock(box);
    assert.equal(listeners,1,'one delegated click handler');
  }
  mount(quick); await settle();
  queries.shift()([goal('옛골',2)]); await settle();
  assert.equal(box._ffl.goals[0].who,'옛골');
  n++; d.version++;
  const [tick]=timers;
  timers.delete(tick); tick(); await settle();
  const late=queries.shift();
  go('goal'); assert.equal(box._ffl.at,'goal');
  mount(full); await settle();
  assert.equal(box._ffl.g,full);
  assert.equal(box._ffl.at,'goal','preserve selection while loading');
  assert.equal(box._ffl.d,d);
  assert.equal(box._ffl.goals.length,0,'no old goals during handoff');
  assert.equal(timers.size,1,'one polling timer, prior playback cancelled');
  queries.shift()([goal('새골',6)]); await settle();
  assert.equal(box._ffl.at,'goal');
  assert.equal(box._ffl.goals[0].who,'새골');
  const html=card.querySelector('.ffl').html;
  late([]); await settle();
  assert.equal(card.querySelector('.ffl').html,html);
  assert.equal(box._ffl.goals[0].who,'새골');
  mount({...full}); await settle();
  queries.shift()([]); await settle();
  assert.equal(box._ffl.at,'res','missing step falls back');
  assert.ok(!box._ffl.S.includes('goal'));
  n=0;
  go('next');
  mount({...full}); await settle();
  assert.equal(box._ffl.at,'next');
  mount({...full},false); await settle();
  assert.equal(box._ffl.at,'res');
  go('paper'); await settle();
  const oldPaper=papers.shift();
  mount({...full}); await settle();
  assert.equal(box._ffl.at,'paper');
  papers.shift()(); oldPaper();
  assert.deepEqual(reads,[box._fe.g]);
  assert.equal(timers.size,1);
  n=1;
  mount({...full}); await settle();
  queries.shift()([goal('다음골',1)]); await settle();
  go('goal');
  mount({...full}); await settle();
  go('next');
  queries.shift()([goal('정정',1)]); await settle();
  assert.equal(box._ffl.at,'next','a click outranks pending restoration');
  assert.deepEqual(errors,[]);
  console.log('PASS #04',edition);
}
(async()=>{for(const e of ['ai/SeasonRecapAI','basic/SeasonRecap'])await check(e);})();
