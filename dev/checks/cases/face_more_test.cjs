// node dev/checks/cases/face_more_test.cjs <live folder> <port> <picture prefix>  (run from the repo root; pictures go outside the repo)
// face-more-v1 on the real page. Every youth is a newgen: first nobody has a face, then they come one by one, and all share ONE picture (FM's
// ready-made faces are shared). Everybody must end up with a face, at once and after a reload.
const {chromium}=require('playwright'),{spawn}=require('child_process'),fs=require('fs');
const [,,live,port,shot]=process.argv, run='/tmp/run'+port; fs.mkdirSync(run,{recursive:true}); fs.writeFileSync(run+'/ctl.json',JSON.stringify({mode:'idle'}));
const srv=spawn('python3',['dev/perf/mock/srv.py',port,live,run],{stdio:'ignore'}), wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ await wait(1500);
 const b=await chromium.launch(), p=await b.newPage({viewport:{width:1390,height:900}}), errs=[], came=[]; let asked=new Set(), news=0; p.on('pageerror',e=>errs.push(e.message));
 const face=fs.readFileSync('dev/perf/mock/mock_face.png');
 // the example youths carry no IDs: each gets a newgen's
 const no={}; await p.route(/\/api\/live(\?|$)/,async r=>{const a=await r.fetch(), d=await a.json(); const up=o=>{if(o&&typeof o==='object'){if(o.name&&('age' in o||'ovr' in o))o.id=no[o.name]=no[o.name]||2002000001+Object.keys(no).length;Object.values(o).forEach(up)}}; up(d.youth); r.fulfill({response:a,json:d})});
 await p.route('**/img/face/*',r=>{const id=+r.request().url().split('/').pop(); asked.add(id); came.includes(id)||id<2e9?r.fulfill({body:face,contentType:'image/png'}):r.fulfill({status:404,body:''})});
 await p.route('**/api/faces*',r=>{news++; const n=+new URL(r.request().url()).searchParams.get('n'); r.fulfill({json:{n:came.length,ids:came.slice(n),left:[...asked].filter(i=>i>=2e9&&!came.includes(i)).length}})});
 const go=async()=>{await p.goto('http://127.0.0.1:'+port+'/#youth'); await wait(2500); await p.evaluate(()=>{const Y=window.YG;try{Y.go&&Y.go('youth')}catch(e){} const t=[...document.querySelectorAll('[data-tab="youth"],[data-room="youth"],a[href="#youth"]')][0];t&&t.click()}); await wait(2500)};
 const seen=()=>p.evaluate(()=>{const v=e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0},L=[...document.querySelectorAll('img.yface')];return{all:L.length+[...document.querySelectorAll('.initials')].filter(e=>!e.previousElementSibling||!e.previousElementSibling.matches('img.yface')).filter(v).length,face:L.filter(v).filter(i=>i.naturalWidth>8).length}});
 await go(); const none=await seen(); await p.screenshot({path:shot+'-0none.png'});
 const ids=[...asked].filter(i=>i>=2e9); for(const id of ids){came.push(id); await wait(300)} await wait(5000);
 const some=await seen(); await p.screenshot({path:shot+'-1came.png'});
 const n0=news; await wait(7000); const still=news-n0;   // nobody left: the page no longer asks
 await p.reload(); await go(); const again=await seen(); for(const [w,h] of [[1280,720],[1390,900],[2203,1390]]){await p.setViewportSize({width:w,height:h}); await wait(500); await p.screenshot({path:shot+'-2again-'+w+'.png'})}
 console.log(live,JSON.stringify({newgens:ids.length,none,some,again,news:n0,still,bad:await p.evaluate(()=>localStorage.getItem('yagobi.facebad')),errs}));
 await b.close(); srv.kill(); process.exit(ids.length>=3&&none.face===0&&some.face>=3&&some.face>=again.face*.95&&again.face>=3&&still<=1&&!errs.length?0:1); })().catch(e=>{console.log(e);srv.kill();process.exit(1)});
