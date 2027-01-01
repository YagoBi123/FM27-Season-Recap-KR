'use strict';
// Isolated loopback fixture, no career or installed game required.
const {withCase}=require('./r2_mock.cjs'),path=require('node:path'),assert=require('node:assert/strict');
const live=path.resolve(process.argv[2]),name='onematch';
withCase(live,async({browser,url})=>{
  const p=await browser.newPage({viewport:{width:1456,height:940}}),errors=[];p.setDefaultTimeout(5500);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(url+'/api/version');
  await p.setContent('<!doctype html><html lang=ko><meta charset=utf-8><style>body{margin:0;padding:28px 4%;font-family:Malgun Gothic,sans-serif;background:#11151c;color:white}main{margin:auto;max-width:1250px}button{cursor:pointer}</style><main></main></html>');
  await p.evaluate(function setup(){
    window.main=document.querySelector('main');
    window.YG={state:{},mods:{},matchOn:()=>!!window.match,
      esc:s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';'),
      cleanName:s=>s,careerKey:(d,k)=>k,loadJson:(k,b)=>b,mcStore:()=>({list:[]}),recordMatches:()=>[],isFriendlyComp:()=>false};
    window.d={career:'가상',club:'한솔 시티',season:'2027/28',gameDate:'2028-06-01',division:'별빛 리그'};
    YG.state.data=d;
  });
  for(const mod of ["recq","onematch"])await p.addScriptTag({path:path.join(live,'mod-'+mod+'.js')});
  await p.evaluate(function fixture(){
    const M=YG.mods.onematch;
    window.empty=M.html(d,()=>{})+M.story(d);
    const list=Array.from({length:38},(_,i)=>({
      id:'m'+i,date:new Date(Date.UTC(2027,7,i*7+1)).toISOString().slice(0,10),season:d.season,
      home:d.club,away:'푸른 강 '+(i%7+1),mineHome:true,hs:2,as:1,penWin:true,
      get pts(){throw Error('unwanted chart');},
      ev:i===0?[]:[{k:'goal',t:i===1?48:1+(i*7)%44,tx:i===1?'45+3':'',home:true,who:'강 하늘'},
        {k:'goal',t:i===1?93:46+(i*13)%41,tx:i===1?'90+3':'',home:false,who:'정 바다'},
        {k:'goal',t:i===2?112:76+(i*3)%15,home:true,who:'<해솔>'}],extraTime:i===2
    }));
    YG.mcStore=()=>({list:[...list,{home:'옛 팀',mineHome:true,date:list[0].date,id:'old'}]});
    window.render=()=>{main.innerHTML=M.html(d,()=>{});};
    const z=M.build({...d,_rvArchived:true});
    window.counts=[z.known,z.total,z.gf,z.goals.length,z.end,z.goals.some(g=>g.label==='45+3분'),z.goals.some(g=>g.label==='90+3분')];
    window.still=M.html(d);
    window.card=M.story(d);
    render();
  });
  assert.equal(await p.evaluate(()=>empty),'');
  assert.deepEqual(await p.evaluate(()=>counts),[37,38,74,111,136,true,true]);
  assert.doesNotMatch(await p.evaluate(()=>still),/<button/);
  assert.match(await p.evaluate(()=>card),/37경기/);
  await p.locator('.om-range').evaluate(x=>{x.value=99;x.dispatchEvent(new Event('input'));});
  assert.equal(await p.locator('.om-for').textContent(),'73');
  assert.equal(await p.locator('.om-against').textContent(),'37');
  await p.evaluate(()=>{window.closedAudio=0;const real=AudioContext.prototype.close;AudioContext.prototype.close=function(){closedAudio++;return real.call(this);};});
  await p.locator('.om-sound').click();await p.locator('.om-main').click();
  await p.waitForTimeout(350);await p.evaluate(()=>window.dispatchEvent(new Event('yagobi:view')));
  assert.equal(await p.evaluate(()=>closedAudio),1);
  assert.match(await p.locator('.om-main').textContent(),/재생/);
  await p.locator('.om-main').click();await p.evaluate(()=>{window.match=true;});
  await p.waitForFunction(()=>closedAudio===2);
  await p.evaluate(()=>{window.match=false;main.replaceChildren();});
  assert.equal(await p.locator('.om-panel').count(),0);
  await p.emulateMedia({reducedMotion:'reduce'});await p.evaluate(()=>render());
  assert.equal(await p.locator('.om-main').innerText(),'다음 골');
  assert.equal(await p.locator('.om-range').inputValue(),'136');
  assert.deepEqual(errors,[]);
  console.log('PASS',name);
  await p.close();
},{timeout:79000}).catch(e=>{console.error(e);process.exitCode=1;});
