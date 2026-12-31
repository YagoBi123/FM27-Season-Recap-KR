'use strict';
// Isolated loopback fixture, no career or installed game required.
const {withCase}=require('./r2_mock.cjs'),path=require('node:path'),assert=require('node:assert/strict');
const live=path.resolve(process.argv[2]),name='leaguemove';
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
  for(const mod of ["seasondata","leaguemove"])await p.addScriptTag({path:path.join(live,'mod-'+mod+'.js')});
  await p.evaluate(function fixture(){
    const M=YG.mods.leaguemove;
    YG.labLeagueKey=()=>d.season;YG.clubLogo=()=>'';YG.state.view='lab';YG.state.labTab='race';
    const names='한솔 단풍 해솔 여울 늘봄 샛별 구름 하늘 두빛 신록 남강 여명 나루 가온 가람 솔빛 은하 바람 별빛 산들 연두 서해 천마 다온'.split(' ');
    let seed=1347;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
    window.teams=names.map((s,i)=>[s+' 시티',i+200,Number(i===0),[]]);
    const ring=Array.from({length:23},(_,i)=>i+1);
    for(let j=0;j<31;j++){
      const ids=[0,...ring],date=+new Date(Date.UTC(2027,7,1+j*7)).toISOString().slice(0,10).replace(/-/g,'');
      for(let i=0;i<12;i++){
        if(j===30&&i>=4)continue;
        const a=ids[i],b=ids[23-i],x=Math.floor(rand()*(a===0?5:4)),y=Math.floor(rand()*4);
        teams[a][3].push([date,1,x,y,b]);teams[b][3].push([date,0,y,x,a]);
      }
      ring.unshift(ring.pop());
    }
    d.table=teams.map(([team,logo,mine,list])=>({team,logo,mine,played:list.length,points:list.reduce((s,g)=>s+(g[2]>g[3]?3:g[2]===g[3]?1:0),0)}));
    d.table.sort((a,b)=>b.points-a.points).forEach((r,i)=>r.pos=i+1);
    const z=M.model(d,teams),me=z.frames[0].dots[0],lg=teams[0][3].slice(0,5);
    const held=z.frames.at(-1).dots.findIndex(p=>p.n===30);
    window.ok=[M.model(d,[])===undefined,z.last===31,me.gf===lg.reduce((n,g)=>n+g[2],0)/5,me.pts===lg.reduce((n,g)=>n+(g[2]>g[3]?3:g[2]===g[3]?1:0),0),
      z.frames.at(-1).dots[held].y===z.frames.at(-2).dots[held].y,!YG.seasonFlow,
      M.panel({...d,table:[{mine:true,played:4}]}).includes('5경기부터'),teams.reduce((s,t)=>s+t[3].length,0)===728];
    const five=teams.map(([n,id,m,g])=>[n,id,m,g.slice(0,5)]);
    const atFive=M.model({...d,table:d.table.map(t=>({...t,played:5,points:null}))},five);
    ok.push(atFive.last===5&&atFive.frames.length===1);
    window.calls=0;YG.labTeamsLoad=()=>{calls++;};
    main.innerHTML=M.panel(d);
    window.render=()=>{YG.seasonTeams={key:d.season,teams};main.innerHTML=M.panel(d);};
  });
  assert.deepEqual(await p.evaluate(()=>ok),Array(9).fill(true));
  assert.equal(await p.evaluate(()=>calls),0);
  await p.locator('.imlm-load').click();assert.equal(await p.evaluate(()=>calls),1);
  await p.evaluate(()=>render());
  assert.equal(await p.locator('.imlm-dot').count(),24);
  await p.locator('.imlm-panel select').selectOption('2');
  assert.match(await p.locator('.imlm-detail').innerText(),/해솔/);
  await p.locator('.imlm-main').click();await p.waitForTimeout(600);
  await p.evaluate(()=>{window.match=true;});await p.waitForFunction(()=>main.querySelector('.imlm-main').textContent==='재생');
  const val=await p.locator('.imlm-panel input').inputValue();
  await p.waitForTimeout(500);assert.equal(await p.locator('.imlm-panel input').inputValue(),val);
  await p.emulateMedia({reducedMotion:'reduce'});
  await p.waitForFunction(()=>main.querySelector('.imlm-main').textContent==='한 경기씩');
  await p.evaluate(()=>{window.match=false;});await p.locator('.imlm-main').click();
  assert.equal(await p.locator('.imlm-panel input').inputValue(),'5');
  await p.evaluate(()=>{window.old=main.querySelector('canvas');main.replaceChildren();});
  await p.waitForFunction(()=>old.width===0);
  assert.deepEqual(errors,[]);
  console.log('PASS',name);
  await p.close();
},{timeout:79000}).catch(e=>{console.error(e);process.exitCode=1;});
