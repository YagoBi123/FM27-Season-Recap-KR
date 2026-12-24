// node dev/checks/cases/face_retry_test.cjs <live folder> <port> <picture prefix>  (run from the repo root; pictures go outside the repo)
// face-retry on the real page: 404 twice, then a picture; one man never has one
const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs');
const [,,live,port,shot]=process.argv, run='/tmp/run'+port; fs.mkdirSync(run,{recursive:true}); fs.writeFileSync(run+'/ctl.json',JSON.stringify({mode:'idle'}));
const srv=spawn('python3',['dev/perf/mock/srv.py',port,live,run],{stdio:'inherit'});
(async()=>{ await new Promise(r=>setTimeout(r,1500));
 const b=await chromium.launch(), out={};
 const face=fs.readFileSync('dev/perf/mock/mock_face.png');
 const p=await b.newPage({viewport:{width:1390,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(e.message));
 const hits={}; let ok=false;
 await p.route('**/img/face/*',r=>{const id=r.request().url().split('/').pop(); (hits[id]=hits[id]||[]).push(Date.now()); 
   if(ok&&id!==out.never)return r.fulfill({body:face,contentType:'image/png'}); r.fulfill({status:404,body:''});});
 await p.goto('http://127.0.0.1:'+port+'/'); await p.waitForTimeout(3500);
 const seen=()=>p.evaluate(()=>{const v=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0};return{img:[...document.querySelectorAll('img[src*="/img/face/"]')].filter(v).map(i=>[i.src.split('/').pop(),i.naturalWidth]),shirt:[...document.querySelectorAll('.jback')].filter(v).length}});
 const s0=await seen(); out.never=await p.evaluate(()=>{const s=[...document.querySelectorAll('.jback')].filter(e=>e.getBoundingClientRect().width>0)[2];const g=s.previousElementSibling;return s.dataset.nf||(g&&g.tagName==='IMG'?g.getAttribute('src').split('/').pop():'?')}); const ids=Object.keys(hits); ok=true;
 await p.screenshot({path:shot+'-before.png'});
 await p.waitForTimeout(16000);
 const s1=await seen(); await p.screenshot({path:shot+'-after.png'});
 for(const [w,h] of [[1390,900]].concat ([[1280,720],[2203,1390]])){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(500);await p.evaluate(()=>{const e=[...document.querySelectorAll('.jback,img[src*="/img/face/"]')].filter(e=>e.getBoundingClientRect().width>0)[2];e&&e.scrollIntoView({block:'center'})});await p.waitForTimeout(400);await p.screenshot({path:shot+'-'+w+'.png'})}
 const n0=(hits[out.never]||[0]).length,t0=Date.now(); await p.waitForTimeout(12000);
 console.log(live,JSON.stringify({ids:ids.length,before:{img:s0.img.length,shirt:s0.shirt},after:{img:s1.img.length,broken:s1.img.filter(x=>!x[1]).length,shirt:s1.shirt,neverShown:s1.img.filter(x=>x[0]===out.never).length},neverHitsSec:(hits[out.never]||[0]).map(t=>Math.round((t-(hits[out.never]||[0])[0])/1000)),maxHits:Math.max(...Object.entries(hits).filter(([k])=>k!==out.never).map(([,v])=>v.length)),errs}));
 await b.close(); srv.kill(); process.exit(s1.img.length>10&&s1.shirt>0&&!s1.img.some(x=>x[0]===out.never||!x[1])&&!errs.length&&hits[out.never].length<=6?0:1); })().catch(e=>{console.log(e);srv.kill();process.exit(1)});
