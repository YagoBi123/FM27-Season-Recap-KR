'use strict';
// Run with node dev/checks/ask/result.cjs. Only the result renderer runs.
const assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs');
const path = require('node:path'), {createHash} = require('node:crypto');
const base = path.resolve(__dirname, '../../..');
const editions = ['ai/SeasonRecapAI/live', 'basic/SeasonRecap/live'].map(f => path.join(base,f));

function preview(live = editions[0]) {
  const app = fs.readFileSync(path.join(live,'app.js'),'utf8').replace(/\r\n/g,'\n');
  function fn(n) {
    const start = app.indexOf('  function '+n+'(');
    assert(start >= 0,n);
    const line = app.slice(start,app.indexOf('\n',start));
    return line.endsWith(' }') ? line : app.slice(start,app.indexOf('\n  }',start)+4);
  }
  const fns = ['esc','num','lastName','mrChgL','mrMiniTable','mrCupLine','mcScoreHtml','mraXi','mraRec','mraGoals',
               'feAsk','feAskHead','feAskFill','feAskPage','mcCardA','feShow','feMenu','feClick'];
  return '(' + isolated.toString().replace('/* functions */',
    fns.map(fn).join('\n') + '\n' + app.match(/^  var FE_BALL = .*$/m)[0]) + ')();';
}

// Synthetic lineup. No files, logo lookups, photos, app startup or backend.
function isolated() {
  const modDiag = (_,err) => { throw err; };
  const state = {}, NUMF = {}, cleanName = String, logoSrc = () => '', tieTag = () => '', matchReview = () => null;
  const faceHtml = (id, name, cls) => '<span class="'+cls+'">'+esc(name.slice(0,1))+'</span>';
  function mcCardRec(d,g) {
    const names = ['여울','가온','시온','한솔','푸름','미르','이든','유준','나루','은재','다온'];
    const squad = names.map((name,i) => ({name,rating:[7,6.9,7.1,7.3,7.2,7.9,7.1,7.4,8.2,7,6.7][i]}));
    const ev = [];
    for (const us of [true,false]) {
      for(let i=0;i<(us?g.gf:g.ga);i++) {
        const m = squad[[8,5,9][i%3]];
        if(us) m.goals = (m.goals || 0) + 1;
        ev.push({k:'goal',home:us===g.home,t:Math.floor((i+1)*90/((us?g.gf:g.ga)+1)),who:us?m.name:'현우'});
      }
    }
    const a = {TotalPossession:56,TotalShots:14,ShotsOnTarget:7,Corners:5};
    const b = {TotalPossession:44,TotalShots:9,ShotsOnTarget:4,Corners:3};
    const rec = {ev,hMen:g.home?squad:[],aMen:g.home?[]:squad,hStats:g.home?a:b,aStats:g.home?b:a,potm:names[8]};
    return {rec: g.fast ? null : rec, mh:g.home, full:!g.fast};
  }
  const mcPitchSlots = () => ({slots:[]});
  const xiLayout = men => [[10],[9,8,7],[6,5],[4,3,2,1],[0]].map(row =>
    row.map((i,j) => ({it:men[i],x:(j+.5)*100/row.length})));
  /* functions */
  window.renderAskResult = function(d,g) {
    state.data=d;
    const html = mcCardA(d,d,g,'','승리');
    if(typeof document === 'undefined') return html;
    document.body.innerHTML = '<div class="celebrate matchres">'+html+'</div>';
    const box = document.querySelector('.matchres');
    box._fe = {d,g};
    feShow(box.querySelector('.fe'));
    box.onclick = e => feClick(box,e);
    return box;
  };
  window.resultTest = {feAskFill,feShow,feClick,state};
}
module.exports = {preview};

if (require.main === module) for (const live of editions) {
  const window = {YG:{mods:{}}};
  vm.runInNewContext(preview(live),window.ctx={window},{timeout:2000});
  const render = window.renderAskResult;
  const d = {club:'바람',career:'가상',gameDate:'2030-12-01'};
  const g = {date:d.gameDate,home:true,opp:'바다',comp:'리그',gf:2,ga:0,res:'W',league:true};
  const empty = render(d,g);
  const hash = createHash('sha256').update(empty,'utf8').digest('hex');
  // Byte-for-byte baseline from 508838ac for this fixture.
  assert.equal(hash,'649b458f8edfb2b0fd8c81bb993bc26d1584f51aaa7cf12ca34c867c8d9198b7');
  let answer=null, saved=null, calls=0;
  const api = window.YG.mods.oneq = {
    matches:(q,x)=>q.date===x.date&&q.opp===x.opp&&q.home===x.home,
    current:()=>saved, result:()=>{calls++;return answer;},
    question:q=>q.title,reply:q=>q.text,
    graph:()=>'<div>그래프</div>',evidence:()=>'<button data-mcsel="a">근거 경기</button>',
    pick(){throw Error('The result must never pick');}
  };
  window.YG.mods.recq={};
  assert.equal(render(d,g),empty);
  saved={...g,opp:'다른 팀',title:'<script>일까요?'};
  assert.equal(render(d,g),empty);
  saved.opp=g.opp;
  const n=calls;
  const quick=render(d,{...g,fast:1});
  assert.equal(calls,n); assert.match(quick,/기록을 기다리고/);
  const wait=render(d,g);
  assert.match(wait,/&lt;script&gt;/); assert.doesNotMatch(wait,/<script>/);
  answer={...saved,st:'end',text:'<b>한 골</b>'};
  const out=render(d,g);
  assert.equal((out.match(/class="fe-ask"/g)||[]).length,1);
  assert.match(out,/&lt;b&gt;한 골/);
  assert.equal(out.replace(/<div class="fe-ask">.*?근거 보기<\/button><\/div>/,''),empty);
  assert.equal(render({...d,gameDate:'2030-11-30'},g),empty);
  window.resultTest.state.feSample={}; assert.equal(render(d,g),empty);
  window.resultTest.state.feSample=null;
  function element(attrs={}) {
    return {getAttribute:k=>attrs[k],setAttribute:(k,v)=>attrs[k]=v,focus(){}};
  }
  const pages=['rate','stat'].map(k=>element({'data-fe-pg':k})),toggle=element(),label={};
  const card={querySelectorAll:s=>s==='[data-fe-pg]'?pages:[],querySelector:s=>({
    '[data-fe-ask]':toggle,'.fe-ask':{querySelector:()=>label},'.fe-body':{appendChild:p=>pages.push(p)},
    '.fe-ask-page':pages[2],'[data-fe-pg]:not([hidden])':pages.find(p=>!p.hidden)
  })[s]};
  const box={_fe:{d,g},querySelector:()=>card};
  const {feClick,feShow,feAskFill}=window.resultTest;
  feAskFill(box,d); assert.equal(label.textContent,answer.text);
  answer.text='정정'; feAskFill(box,d);assert.equal(label.textContent,'정정');
  const click=s=>feClick(box,{target:{closest:k=>k===s?toggle:null}});
  feShow(card,'stat');
  const ctx=window.ctx;
  ctx.document={createElement:()=>element()};
  click('[data-fe-ask]');
  assert.equal(toggle.textContent,'근거 닫기'); assert.equal(toggle.getAttribute('aria-expanded'),'true');
  assert.deepEqual(pages.map(x=>x.hidden),[true,true,false]);
  assert.match(pages[2].innerHTML,/경기 신문 읽기/);assert.match(pages[2].innerHTML,/한 경기만/);
  assert.match(pages[2].innerHTML,/data-mcsel/);
  click('[data-fe-ask]');
  assert.deepEqual(pages.map(x=>x.hidden),[true,false,true]); assert.equal(toggle.textContent,'근거 보기');
  click('[data-fe-ask]'); click('[data-fe-back]');
  assert.deepEqual(pages.map(x=>x.hidden),[false,true,true]);
  console.log(path.basename(path.dirname(live)), 'result OK');
}
