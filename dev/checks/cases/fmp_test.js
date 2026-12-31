// fm-path-v1 (jacob 12-12 업그레이드 찾기, Fable pick ①): home tips say where in FM to do it ('FM › 선수 › 계약'). usage: node fmp_test.js <live dir> [shot dir]
const { chromium } = require('playwright'); const fs=require('fs'),cp=require('child_process');
const portOnly=/^\d+$/.test(process.argv[3]||'');
const LIVE=process.argv[2], PORT=portOnly?+process.argv[3]:27393, SHOTS=portOnly?'':process.argv[3]||'', RUN=fs.mkdtempSync(require('os').tmpdir()+'/fmp-'), BASEF=require('./r12_fixtures.cjs').file('desk');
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
const home=pg.locator('#view-now'), more=home.locator('button[data-home3]').first();
await more.waitFor({state:'visible',timeout:12000});
await home.locator('.fmgo').first().waitFor({state:'attached',timeout:8000});
await pg.evaluate(()=>document.fonts.ready.then(()=>true));
const r=await pg.evaluate(()=>{const e=[...document.querySelectorAll('.fmgo')];return e.map(x=>{const b=x.getBoundingClientRect(),cs=getComputedStyle(x);return [x.textContent,x.closest('p')&&x.closest('p').textContent.slice(0,60),Math.round(b.width),b.width>0,cs.color]})});
const name=sq[0].name.split(' ').pop(), route='FM › 선수 › 계약';
// Keep checking the original strip's contents. With hh-on the strip is
// hidden by v6-base.css. The visible FM path lives in 감독 브리핑.
const tag=r.some(([path,text])=>path===route && text.includes(name) && text.includes('재계약'));
await more.click({timeout:8000});
const card=home.locator('.yh3'), tip=card.locator('.h3-foot > span');
await tip.waitFor({state:'visible',timeout:10000});
await tip.scrollIntoViewIfNeeded();
const vis=await tip.evaluate(e=>{
  const b=e.getBoundingClientRect(), cs=getComputedStyle(e);
  return {text:e.innerText, w:b.width, h:b.height, color:cs.color,
    visible:b.width>0 && b.height>0 && cs.visibility==='visible' && +cs.opacity>0 &&
      e.scrollWidth<=e.clientWidth+1 && e.scrollHeight<=e.clientHeight+1};
});
const visible=vis.visible && vis.text.includes(name) && vis.text.includes('재계약') && vis.text.includes(route);
if(SHOTS)await card.screenshot({path:require('path').join(SHOTS,'fmgo-'+(th||'dark')+'.png')});
await card.locator('[data-h3-close]').click();
await more.waitFor({state:'visible',timeout:8000});
const back=await pg.evaluate(()=>YG.state.view==='now'&&!document.querySelector('#view-now .yh3'));
console.log(th||'dark',{tag,visible,back},vis,errs.slice(0,2));
if(!r.length||!tag||!visible||!back||errs.length)fail=1;
await pg.close();
}
await b.close();console.log(fail?'FAIL':'PASS');process.exit(fail)})();
