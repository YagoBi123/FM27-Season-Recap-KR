// mon-live-v1: the monthly report fills itself when FM's fixture list comes late, and redraws in place when the day moves on.
// node dev/checks/cases/month_live.cjs <live>
const path=require('path'),assert=require('assert');const {withCase}=require('./r2_mock.cjs'),fx=require('./r5_fixture.cjs');
const d=fx.data('mid');
withCase(path.resolve(process.argv[2]),async({context,ctl,url})=>{ctl(fx.control('mid'));
  const c=await context({viewport:{width:1456,height:900}}),p=await c.newPage();await fx.setup(p,'claude-epl');await p.goto(url+'/?ydev=1');await fx.ready(p,'claude-epl');await p.waitForTimeout(800);
  const read=()=>p.evaluate(()=>{const o=document.querySelectorAll('.mon-ov');return {n:o.length,t:o[0]?o[0].querySelector('.mon-total').textContent:'',top:o[0]?o[0].querySelector('.mon-scroll').scrollTop:0,all:o[0]?o[0].textContent:''}});
  await p.evaluate(()=>{const D=YG.data();window.__fx=D.fixtures;D.fixtures=[];__ydev.month(D.gameDate.slice(0,7));});
  let a=await read();assert.equal(a.n,1);assert(/읽는 중/.test(a.t),'says it is reading: '+a.t);assert(!/0경기/.test(a.t));
  await p.evaluate(()=>{const D=YG.data();const m=D.gameDate.slice(0,7);D.fixtures=(window.__fx||[]).filter(f=>f.d&&f.d.slice(0,7)!==m).concat([{d:m+'-03',o:'별숲 시티',gf:2,ga:1,r:'W',h:true,c:'별빛 리그',l:true},{d:m+'-10',o:'한솔 시티',gf:0,ga:0,r:'D',h:false,c:'별빛 리그',l:true}]);});
  await p.waitForTimeout(3600);a=await read();assert.equal(a.n,1,'one report only');assert(/공식전 [2-9]경기/.test(a.t),'filled: '+a.t);
  await p.evaluate(()=>{document.querySelector('.mon-scroll').scrollTop=40;window.__o=document.querySelector('.mon-ov');});const was=(await read()).top;
  await p.waitForTimeout(3600);assert(await p.evaluate(()=>window.__o===document.querySelector('.mon-ov')),'nothing new: not redrawn');
  await p.evaluate(()=>{const D=YG.data();D.gameDate=D.gameDate.slice(0,8)+'29';});await p.waitForTimeout(3600);
  a=await read();assert.equal(a.n,1);assert.equal(a.top,was,'keeps its place');assert(await p.evaluate(()=>window.__o!==document.querySelector('.mon-ov')),'a new day redraws');
  await p.keyboard.press('Escape');await p.waitForTimeout(3600);assert.equal((await read()).n,0,'closed stays closed');
  console.log('PASS month_live');await c.close();},{data:d,timeout:100000});
