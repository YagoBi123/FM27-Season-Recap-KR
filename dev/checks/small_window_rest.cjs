// side-v3: the small windows (side, mini) keep their only room. Before, it was put to rest after two minutes and stayed empty.
// node dev/checks/small_window_rest.cjs   (about 10 s: the two minutes are shortened with yagobi.vcool.ms)
const {chromium}=require('playwright'),cp=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),R=path.resolve(__dirname,'../..')+'/';
(async()=>{let bad=0,port=27850;const b=await chromium.launch();for(const e of ['ai/SeasonRecapAI','basic/SeasonRecap']){const RUN=fs.mkdtempSync(os.tmpdir()+'/swr-'),D=JSON.parse(fs.readFileSync(R+'dev/livetest/live_bradford_scout.json')),FX=RUN+'/live.json';port++;
fs.writeFileSync(FX,JSON.stringify(D));fs.writeFileSync(RUN+'/ctl.json',JSON.stringify({mode:'idle',date:D.gameDate}));
const srv=cp.spawn('python3',[R+'dev/perf/mock/srv.py',''+port,R+e+'/live',RUN],{stdio:'ignore',env:{...process.env,MOCK_LIVE:FX}}),U='http://127.0.0.1:'+port;
for(let i=0;i<40;i++){try{if((await fetch(U+'/api/version')).ok)break}catch(x){}await new Promise(r=>setTimeout(r,250))}
for(const q of ['?mini=1&side=1','?mini=1']){const c=await b.newContext({viewport:{width:372,height:800}});await c.addInitScript(()=>localStorage.setItem('yagobi.vcool.ms','1500'));const p=await c.newPage();await p.goto(U+'/'+q);await p.waitForFunction(()=>window.YG&&YG.state&&YG.state.data&&document.getElementById('view-mini').innerText.length>50,null,{timeout:20000});await p.waitForTimeout(4500);
const h=await p.evaluate(()=>document.getElementById('view-mini').getBoundingClientRect().height);if(!(h>50))bad++;console.log((h>50?'ok   ':'FAIL ')+e+' '+q+' height '+h);await c.close()}srv.kill()}await b.close();process.exit(bad?1:0)})();
