// png-720-v1 (jacob 12-12 업그레이드 찾기 ⑭): 시즌 리캡 가로 저장 크기 1600×900 / 1280×720 (FM코리아). usage: node px720_test.js <live dir>
const { chromium } = require('playwright'); const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path');
const LIVE=process.argv[2], PORT=27397, RUN=fs.mkdtempSync(os.tmpdir()+'/px-'), BASEF=require('./r12_fixtures.cjs').file('desk');
fs.writeFileSync(RUN+'/ctl.json',JSON.stringify({mode:'idle',bump:0,patch:{seasonComplete:true,trophies:[{name:'FA Cup',seasons:['2028/29']}],cups:[]}}));
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const srv=cp.spawn('python3',[path.resolve(__dirname,'../../perf/mock/srv.py'),String(PORT),LIVE,RUN],{stdio:'ignore',env:Object.assign({},process.env,{MOCK_LIVE:BASEF})});
process.on('exit',()=>{try{srv.kill()}catch(e){}});
for(let i=0;i<40;i++){try{if((await fetch('http://127.0.0.1:'+PORT+'/api/version')).ok)break}catch(e){}await sleep(250)}
const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1600,height:1000},acceptDownloads:true});const errs=[];pg.on('pageerror',e=>errs.push(String(e)));
await pg.addInitScript(`localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.v6','1');`);
await pg.goto('http://127.0.0.1:'+PORT+'/');
for(let i=0;i<40;i++){await sleep(400);if(await pg.evaluate(()=>!!(window.YG&&YG.state&&YG.state.data&&YG.state.data.club)).catch(()=>false))break}
await pg.evaluate(()=>{document.querySelectorAll('.celebrate,.modal').forEach(x=>x.remove());YG.showView('recap')});await sleep(1200);
const res={};
for (const px of ['full','fmk']) {
  // Size controls are created on opening 저장 옵션, after the initial render.
  const options=pg.locator('#view-recap details.rc-options');
  await options.waitFor();
  if(!await options.evaluate(el=>el.open)) await options.locator('summary').click();
  await options.locator('[data-rcset="px:'+px+'"]').waitFor();
  await pg.click('[data-rcset="px:'+px+'"]'); await sleep(600);
  const on=await pg.evaluate(p=>!!document.querySelector('[data-rcset="px:'+p+'"].on'),px);
  const [dl]=await Promise.all([pg.waitForEvent('download',{timeout:20000}),pg.click('[data-rcsave]:not([data-rcsave="all"])')]);
  const f=RUN+'/'+px+'.png'; await dl.saveAs(f); const buf=fs.readFileSync(f); res[px]=[buf.readUInt32BE(16),buf.readUInt32BE(20),on,dl.suggestedFilename()]; await sleep(800);
  if(buf.toString('hex',0,8)!=='89504e470d0a1a0a' || !on) throw Error('PNG signature or selected size: '+px);
}

console.log(JSON.stringify(res),errs);
const ok=res.full[0]===1600&&res.full[1]===900&&res.fmk[0]===1280&&res.fmk[1]===720&&res.fmk[2]&&!errs.length;
console.log(ok?'PASS':'FAIL');await b.close();process.exit(ok?0:1)})();
