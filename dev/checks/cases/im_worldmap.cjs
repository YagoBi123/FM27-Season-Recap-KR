'use strict';
// Isolated loopback fixture, no career or installed game required.
const {withCase}=require('./r2_mock.cjs'),path=require('node:path'),assert=require('node:assert/strict');
const live=path.resolve(process.argv[2]),name='worldmap';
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
  for(const mod of ["worldmap"])await p.addScriptTag({path:path.join(live,'mod-'+mod+'.js')});
  await p.evaluate(function fixture(){
    const M=YG.mods.worldmap;
    YG.leagueNation=()=> '잉글랜드';
    YG.scWorldRows=()=>[];YG.scWorldMeta=()=>null;
    window.empty=M.collect(d,null,'cont').lit.size;
    const names=['England','France','Korea Republic','Japan','Brazil','Argentina','Canada','Spain','Poland','Germany','웰빙국','Scotland','Wales','Singapore','Portugal','Mexico','Australia','Nigeria','United States','Italy'];
    window.rows=Array.from({length:180},(_,i)=>({name:i?'가상 선수 '+i:'<가상>',club:'한빛 '+(i%5+1),pos:'ST',nation:names[i%names.length]}));
    YG.scWorldRows=()=>rows;
    YG.scWorldMeta=()=>({done:true,ln:{'가상 리그':'프랑스'},st:15});
    const list=['','France','Spain','South Korea','브라질','Germany','USA','Scotland','Argentina','Canada','일본','움빛국','Portugal'].map((n,i)=>[i?'하늘 리그 '+i:d.division,n,1,20,20,240+i,1]);
    window.j={state:'scan',started:15,list,seen:3198,kept:180};
    const z=M.collect(d,j,'cont'),id=M.idOf;
    window.nums=[z.lit.size,z.countries.get(id('대한민국')).people.length,z.lit.has(id('England')),z.lit.has(id('Wales')),M.collect(d,null,'nation').lit.size,M.points[id('France')].some(p=>p[1]>200),M.points[id('French Guiana')].length];
    window.render=()=>{main.innerHTML='<div class="wm-host"></div>';M.update(main.firstChild,d,j,'cont');};
    render();
  });
  assert.equal(await p.evaluate(()=>empty),0);
  assert.deepEqual(await p.evaluate(()=>nums),[13,9,true,false,1,false,1]);
  assert.match(await p.locator('.wm-other').innerText(),/웰빙국/);
  const choose=async n=>p.locator('.wm-choose select').selectOption(String(await p.evaluate(n=>YG.mods.worldmap.idOf(n),n)));
  await choose('Wales');assert.match(await p.locator('.wm-info').innerText(),/불러온 리그가 없어요/);
  assert.equal(await p.locator('.wm-info li').count(),9);
  await choose('England');assert.match(await p.locator('.wm-info').innerText(),/별빛 리그/);
  await p.evaluate(()=>{j.list[1][6]=0;YG.mods.worldmap.update(main.firstChild,d,j,'cont');});
  assert.match(await p.locator('.wm-counts').innerText(),/12곳/);
  await p.evaluate(()=>{j.list[1][6]=1;YG.mods.worldmap.update(main.firstChild,d,j,'nation');});
  assert.notEqual(await p.locator('svg').getAttribute('viewBox'),'-24 -24 1380 550');
  await p.evaluate(()=>{const el=main.firstChild;el.remove();YG.mods.worldmap.update(el,d,j,'cont');});
  assert.equal(await p.locator('svg').count(),0);
  assert.deepEqual(errors,[]);
  console.log('PASS',name);
  await p.close();
},{timeout:79000}).catch(e=>{console.error(e);process.exitCode=1;});
