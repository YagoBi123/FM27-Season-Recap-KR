'use strict';
// Isolated loopback fixture, no career or installed game required.
const {withCase}=require('./r2_mock.cjs'),path=require('node:path'),assert=require('node:assert/strict');
const live=path.resolve(process.argv[2]),name='goalrace';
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
  for(const mod of ["reclin","goalrace"])await p.addScriptTag({path:path.join(live,'mod-'+mod+'.js')});
  await p.evaluate(function fixture(){
    const M=YG.mods.goalrace,L=YG.mods.reclin,season=i=>(2021+i)+'/'+(22+i);
    d.status={played:40,remaining:9};d.seasonLines=Array.from({length:7},(_,i)=>({club:d.club,season:season(i),played:40}));
    const games=Array.from({length:364},(_,n)=>{
      const year=Math.floor(n/52),i=n%52;
      const date=new Date(Date.UTC(2021+year,6,1+6*i)).toISOString().slice(0,10);
      const a=year===6?+(i%2===0):year===4?+(i%5<3):+(i%3===0);
      const b=+(i%4===0);
      const men=Array.from({length:11},(_,j)=>({n:j<2?'김하람':'선수 '+j,m:{id:j===0&&year===6&&i===1?16:j+1,goals:j===0?a:j===1?b:0,assists:0}}));
      return {id:n+1,date,season:season(year),opp:'한빛',home:true,gf:a+b,ga:0,men,league:i<40};
    });
    const z=L.build(d,games),m=M.model(d,z);
    const r=M.pair(m,0,0),fresh=M.model(d,L.build(d,games.slice(-52)));
    const gap=M.model(d,L.build(d,games.filter((_,i)=>i!==4*52)));
    window.result=[M.html(d,L.build(d,[])),m.best,z.records.find(r=>r.key==='goals').best.v,r.a.total,r.b.total,r.a.key,r.b.season,
      M.goals(r.a,1),M.goals(r.a,2),M.pair(fresh,0,0).b.key,gap.ghosts.some(x=>x.season===season(4)),M.verdict(m,r)];
    window.render=()=>{main.innerHTML=M.html(d,L.build(d,games));};
    render();
  });
  const res=await p.evaluate(()=>result);
  assert.deepEqual(res.slice(0,-1),['',24,24,20,24,'p1','2025/26',1,1,'p2',false]);
  assert.match(res.at(-1),/남은 9경기에 5골/);
  await p.locator('.imgr-player').selectOption('1');assert.match(await p.locator('.imgr-a').innerText(),/10골/);
  await p.locator('.imgr-mode').selectOption('cup');assert.doesNotMatch(await p.locator('.imgr-result').innerText(),/남은/);
  await p.locator('.imgr-mode').selectOption('league');await p.locator('.imgr-main').click();
  await p.waitForTimeout(400);await p.evaluate(()=>window.dispatchEvent(new Event('yagobi:view')));
  const n=await p.locator('.imgr-range').inputValue();await p.waitForTimeout(300);
  assert.equal(await p.locator('.imgr-range').inputValue(),n);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForFunction(()=>main.querySelector('.imgr-main').textContent==='한 경기씩');
  await p.locator('.imgr-main').click();
  assert.equal(await p.locator('.imgr-range').inputValue(),'1');
  await p.evaluate(()=>{window.old=main.querySelector('canvas');main.replaceChildren();});
  await p.waitForFunction(()=>old.width===0);
  assert.deepEqual(errors,[]);
  console.log('PASS',name);
  await p.close();
},{timeout:79000}).catch(e=>{console.error(e);process.exitCode=1;});
