'use strict';
// Real DOM identities matter. Compare each incremental display with a fresh
// draw of the same data. Never use an installed app or persist any account.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const cases=path.resolve('dev/checks/cases'),{withCase,opp,comp}=require(path.join(cases,'r2_mock.cjs'));
const live=path.resolve(process.argv[2]);
const src=fs.readFileSync(path.join(live,'app.js'),'utf8');
const block=(name)=>{
 const a=src.indexOf('  function '+name+'('),b=src.indexOf('\n  }',a)+4;
 assert(a>=0&&b>a);return src.slice(a,b);
};
const el={},counts={},state={view:'game'},updated=[];
for(const id of ['pins','verPill','modVersion','verCheck','verInstall','subs'])el[id]={
 set innerHTML(h){counts[id]=(counts[id]||0)+1;this.h=h;},querySelectorAll:()=>[],
 querySelector:()=>({querySelector:()=>({textContent:'제목'}),classList:{contains:()=>false}})
};
const ctx=vm.createContext({$:k=>el[k],state,esc:String,showUpdate:u=>updated.push(u.detail),navPinsGet:()=>['game']});
vm.runInContext(['paintHtml','agoText','renderVersion','navPins'].map(block).join('\n'),ctx);
const u={available:true,current:'1',latest:'2'};
for(const detail of [1,2]){ctx.renderVersion({...u,detail});ctx.navPins();}
el.verInstall.onclick();
assert.deepEqual(updated,[2]); // new action, even though HTML was unchanged
assert.deepEqual(counts,{verPill:1,modVersion:1,pins:1});
state.view='now';ctx.navPins();ctx.renderVersion({...u,latest:'3'});
assert.deepEqual(counts,{verPill:2,modVersion:2,pins:2});
assert(el.modVersion.h.includes('v3'));
const flow=fs.readFileSync(path.join(live,'mod-ftflow.js'),'utf8');
const frame=flow.match(/requestAnimationFrame\(\(\) => \{ if \(b\.isConnected\) ink\(b\); \}\);/);
assert(frame);
for (const [bg,expected] of [['rgb(12, 12, 12)','#fff'],['rgb(235, 235, 235)','#15120b'],['color(srgb 1 1 1)','#15120b']]){
 let reads=0, paint;
 const b={style:{},isConnected:false};
 const tick=()=>vm.runInNewContext(flow.slice(flow.indexOf('  function ink('),flow.indexOf('  function leave('))+frame[0],{
  b,requestAnimationFrame:cb=>{paint=cb;},getComputedStyle:()=>{reads++;return {backgroundColor:bg};}
 });
 tick();paint();assert.equal(reads,0);
 b.isConnected=true;tick();assert.equal(reads,0);paint();assert.equal(reads,1);assert.equal(b.style.color,expected);
}
withCase(live,async({context,url,ctl})=>{
 const ctx=await context({viewport:{width:372,height:720}}),p=await ctx.newPage(),errs=[];
 p.on('pageerror',e=>errs.push(e.message));
 const s=fs.readFileSync(path.join(live,'mod-sidewin.js'),'utf8'),key='return { draw, _: { pick, ui } };';
 assert(s.includes(key));
 await p.route('**/mod-sidewin.js*',r=>r.fulfill({contentType:'text/javascript',body:s.replace(key,'window.panel13={draw,ui};'+key)}));
 ctl({mode:'live',start:6,t0:Date.now()/1000,speed:1e8,opp,comp,more:true});
 await p.goto(url+'/?mini=1&side=1');
 await p.waitForFunction(()=>window.panel13&&document.querySelector('.sd-who')?.innerText.includes('7분'));
 const results=await p.evaluate(()=>{
   const {draw,ui}=window.panel13;
   const d=structuredClone(YG.data()),m=d.liveMatch.match, root=document.querySelector('#view-mini'), box=()=>root.firstElementChild;
   const same=[],equal=[];
   const tick=fn=>{
     fn();draw(d);
     const h=box().outerHTML;
     ui.html='';draw(d);equal.push(h===box().outerHTML);
   };
   const kept=[...box().children].filter(el=>!el.classList.contains('sd-who'));
   const f=box().querySelector('[data-sd=opt]');f.focus();
   const first=box(),who=box().querySelector('.sd-who');
   m.time='7:00';draw(d);
   same.push(kept.length>=4,kept.every(el=>el.isConnected),!who.isConnected,first===box(),document.activeElement===f,box().textContent.includes('8분'));
   const summary=box().textContent;
   tick(()=>{m.hMen[2].yellow=true;});
   same.push(box().textContent.includes('1장'),summary!==box().textContent);
   tick(()=>{m.hMen[2].yellow=false;});
   same.push(!box().textContent.includes('1장'));
   tick(()=>{m.hMen[1].cond=43;});
   same.push(box().textContent.includes('43%'));
   tick(()=>{ui.set=true;});
   same.push(!!box().querySelector('.sd-set'));
   tick(()=>{ui.set=false;});
   tick(()=>{m.hs='2';m.as='1';});
   same.push(box().textContent.includes('2-1'));
   const prev=box();d.career+='-2';draw(d);
   same.push(!prev.isConnected);
   return {same,equal};
 });
 assert(results.same.every(Boolean),JSON.stringify(results));
 assert(results.equal.every(Boolean),JSON.stringify(results));
 assert.deepEqual(errs,[]);
 console.log('PASS version, pins, unchanged nodes and fresh rendering',JSON.stringify(results));
}).catch(e=>{console.error(e);process.exitCode=1;});
