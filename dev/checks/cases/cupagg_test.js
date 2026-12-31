// cup-agg-v1: in-match 2nd leg line under the scoreboard. usage: node cupagg_test.js <live dir> [shot dir]
const { chromium } = require('playwright'); const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path');
const portOnly=/^\d+$/.test(process.argv[3]||'');
const LIVE=process.argv[2], SHOTS=portOnly?'':process.argv[3]||'', PORT=portOnly?+process.argv[3]:27399, RUN=fs.mkdtempSync(os.tmpdir()+'/agg-'), BASEF=require('./r12_fixtures.cjs').file('desk');
const SRV=path.resolve(__dirname,'../../perf/mock/srv.py');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const rows=[];const ok=(id,c,m)=>rows.push([id,!!c,m||'']);
const B=JSON.parse(fs.readFileSync(BASEF,'utf8'));
const ctl=(start,leg2)=>fs.writeFileSync(RUN+'/ctl.json',JSON.stringify({mode:'live',t0:0,speed:1e9,start,date:'2027-10-20',opp:'밀월',patch:{
  next:[{date:'2027-10-20',comp:'EFL 컵',opp:'밀월',home:true,league:false,leg2:leg2||undefined}].concat((B.next||[]).slice(0,3)),
  recent:[{date:'2027-10-06',comp:'EFL 컵',opp:'밀월',home:false,league:false,res:'L',gf:1,ga:2}].concat(B.recent||[])}}));
(async()=>{ctl(20,true);const srv=cp.spawn('python3',[SRV,String(PORT),LIVE,RUN],{stdio:'ignore',env:Object.assign({},process.env,{MOCK_LIVE:BASEF})});
process.on('exit',()=>{try{srv.kill()}catch(e){}});
for(let i=0;i<40;i++){try{if((await fetch('http://127.0.0.1:'+PORT+'/api/version')).ok)break}catch(e){}await sleep(250)}
const b=await chromium.launch();const errs=[];
const pg=await b.newPage({viewport:{width:1600,height:1000}});pg.on('pageerror',e=>errs.push(String(e)));
await pg.addInitScript(`localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1');`);
await pg.goto('http://127.0.0.1:'+PORT+'/');
const line=async()=>pg.evaluate(()=>{const vis=e=>e&&e.getBoundingClientRect().width>0;const h=[...document.querySelectorAll('.sbh-meta')].filter(vis).map(e=>e.textContent).find(t=>/합계/.test(t));if(h){const t=h.slice(h.indexOf('🧮'));return [/지금대로면 진출/.test(t)?'thru':/탈락/.test(t)?'out':'lvl',t,1]}const e=[...document.querySelectorAll('.cup-agg')].find(vis);return e?[e.className,e.textContent,1]:null});
const waitFor=async(f)=>{for(let i=0;i<30;i++){await sleep(500);const v=await line();if(f(v))return v}return await line()};
let v=await waitFor(v=>v&&/1-2|2-2/.test(v[1]));
// minute 20: 1-0 at home → 합계 2-2
ok('A level',v&&/합계 2-2/.test(v[1])&&/lvl/.test(v[0])&&/1차전 1-2/.test(v[1]),JSON.stringify(v));
if(SHOTS){await pg.evaluate(()=>window.scrollTo(0,0));await sleep(300);const el=await pg.$('.sbh-host');if(el)await el.screenshot({path:SHOTS+'/cupagg-level.png'});}
ctl(40,true); v=await waitFor(v=>v&&/합계 2-3/.test(v[1]));
ok('C behind',v&&/out/.test(v[0])&&/1골이면 동점/.test(v[1]),JSON.stringify(v));
ctl(40,false); v=await waitFor(v=>!v);
ok('D not a 2nd leg → no line',!v,JSON.stringify(v));
ok('E no page errors',!errs.length,errs.slice(0,2).join(' | '));
rows.forEach(r=>console.log((r[1]?'PASS ':'FAIL ')+r[0]+' · '+r[2]));const f=rows.filter(r=>!r[1]).length;console.log(f?'FAIL '+f:'ALL PASS '+rows.length);
await b.close();process.exit(f?1:0)})();
