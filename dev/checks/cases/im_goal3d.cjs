'use strict';
// Isolated loopback fixture, no career or installed game required.
const {withCase}=require('./r2_mock.cjs'),path=require('node:path'),assert=require('node:assert/strict');
const live=path.resolve(process.argv[2]),name='goal3d';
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
  for(const mod of ["goal3d"])await p.addScriptTag({path:path.join(live,'mod-'+mod+'.js')});
  await p.evaluate(function fixture(){
    const M=YG.mods.goal3d;
    const paths=Array.from({length:260},(_,i)=>({name:i===0?'<가상>':'한 '+['지호','하늘','다온','민국'][i%4],sure:i<242,
      date:'2028-04-01',opp:'한빛',minute:1+i%89,p:[[60,48],[i%5===0?35:10+i*7%48,i%5===0?7:3+(i*13%23)]]}));
    window.empty=[M.html(d),M.html(d,true,false,{paths:paths.slice(0,9),total:12})];
    YG.mods.goalart={collect:()=>({total:278,paths})};
    const z=M.group(YG.mods.goalart.collect(d));
    window.nums=[z.count,z.cells.map(c=>c.goals.length).reduce((a,b)=>a+b),z.cells[0].a,z.cells[0].b,z.depth];
    window.still=M.html({...d,_rvArchived:1});
    window.render=()=>{main.innerHTML='<div class="yg-extras">'+M.html(d,true)+'<div data-yg-extra="goalart">골 길 한 장</div></div>';};
    render();
  });
  assert.deepEqual(await p.evaluate(()=>empty),['','']);
  assert.deepEqual(await p.evaluate(()=>nums),[242,242,8,1,32]);
  assert.equal(await p.evaluate(()=>still.includes('data:image/png')&&!still.includes('<button')),true);
  const c=p.locator('.g3-panel canvas');
  await p.locator('[data-g3page="1"]').click();
  assert.equal(await p.locator('.g3-info ol').getAttribute('start'),'4');
  await c.focus();await p.keyboard.press('ArrowRight');
  const img=()=>c.evaluate(x=>x.toDataURL().length),first=await img();
  await p.keyboard.press('ArrowLeft');assert.notEqual(await img(),first);
  await p.keyboard.press('ArrowDown');assert.equal(await p.locator('.g3-side select').inputValue(),'1');
  await p.locator('[data-g3=path]').click();assert.equal(await c.isVisible(),false);
  await p.locator('[data-g3=depth]').click();assert(await c.isVisible());
  await p.evaluate(()=>{window.old=main.querySelector('canvas');main.replaceChildren();});
  await p.waitForFunction(()=>old.width===0);
  await p.evaluate(()=>{d.season='2028/29';render();});
  await p.waitForTimeout(120);await p.evaluate(()=>window.dispatchEvent(new Event('yagobi:view')));
  assert.equal(await p.locator('.g3-stop').isVisible(),false);
  assert.equal(await p.locator('가상').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS',name);
  await p.close();
},{timeout:79000}).catch(e=>{console.error(e);process.exitCode=1;});
