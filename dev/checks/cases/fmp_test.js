// fm-path-v1 (jacob 12-12 업그레이드 찾기, Fable pick ①): home tips say where in FM to do it ('FM › 선수 › 계약'). usage: node fmp_test.js <live dir> [shot dir]
const { chromium } = require('playwright'); const fs=require('fs'),cp=require('child_process');
const LIVE=process.argv[2], PORT=27393, RUN=fs.mkdtempSync(require('os').tmpdir()+'/fmp-'), BASEF=require('path').resolve(__dirname,'../../livetest/live_desk8_bfd.json');
fs.mkdirSync(RUN,{recursive:true});
const B=JSON.parse(fs.readFileSync(BASEF,'utf8'));const sq=B.squad.map((p,i)=>Object.assign({},p,i===0?{contract:'2028-10-30',minutes:3000,loanedIn:false}:{}));
fs.writeFileSync(RUN+'/ctl.json',JSON.stringify({mode:'idle',bump:0,patch:{gameDate:'2028-08-12',squad:sq}}));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const srv=cp.spawn('python3',[require('path').resolve(__dirname,'../../perf/mock/srv.py'),String(PORT),LIVE,RUN],{stdio:'ignore',env:Object.assign({},process.env,{MOCK_LIVE:BASEF})});
process.on('exit',()=>{try{srv.kill()}catch(e){}});
for(let i=0;i<40;i++){try{if((await fetch('http://127.0.0.1:'+PORT+'/api/version')).ok)break}catch(e){}await sleep(250)}
const b=await chromium.launch();let fail=0;
for (const th of ['','light']) {
const pg=await b.newPage({viewport:{width:1280,height:900}});const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
await pg.addInitScript(`localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1');`+(th?`localStorage.setItem('yagobi.theme','light');`:''));
await pg.goto('http://127.0.0.1:'+PORT+'/');
for(let i=0;i<40;i++){await sleep(400);if(await pg.evaluate(()=>!!(window.YG&&YG.state&&YG.state.data&&YG.state.data.club)).catch(()=>false))break}
await sleep(1200);
const r=await pg.evaluate(()=>{const e=[...document.querySelectorAll('.fmgo')];return e.map(x=>{const b=x.getBoundingClientRect(),cs=getComputedStyle(x);return [x.textContent,x.closest('p')&&x.closest('p').textContent.slice(0,60),Math.round(b.width),b.width>0,cs.color]})});
console.log(th||'dark',JSON.stringify(r),errs.slice(0,2)); if(!r.length||errs.length) fail=1;
const vis=await pg.evaluate(()=>[...document.querySelectorAll('#view-now .fmgo')].filter(x=>x.getBoundingClientRect().width>0).map(x=>x.parentElement.textContent)); console.log('visible',JSON.stringify(vis)); if(!vis.length) fail=1; const hh=await pg.$('.v6-lead.hh'); if(hh) await hh.screenshot({path:(process.argv[3]||require('os').tmpdir())+'/fmgo-'+(th||'dark')+'.png'});
}
await b.close();console.log(fail?'FAIL':'PASS');process.exit(fail)})();
