// solo-v1 (PC 12-29): in Yagobi.exe the side and mini windows take the main page's place. Two matches played with only that window open
// must be kept with their charts, feed the chat over FM and pay their coins, exactly as with the big window.
// node dev/checks/small_window_solo.cjs [edition] [live dir]   (about 60 s an edition)
const {chromium}=require('playwright'),cp=require('child_process'),fs=require('fs'),os=require('os'),path=require('path'),R=path.resolve(__dirname,'../..')+'/';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let bad=0;const ok=(c,t)=>{if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)};
const EDS=process.argv[2]?[process.argv[2]]:['ai/SeasonRecapAI','basic/SeasonRecap'];
(async()=>{const b=await chromium.launch();await Promise.all(EDS.flatMap(e=>[['?','big'],['?mini=1&side=1','side'],['?mini=1','mini']].map(q=>[e,...q])).map(async([e,q,name],i)=>{
  const RUN=fs.mkdtempSync(os.tmpdir()+'/solo-'),port=27900+i+(e[0]==='b'?10:0),D=JSON.parse(fs.readFileSync(R+'dev/livetest/live_bradford_scout.json')),FX=RUN+'/live.json',T=e.split('/')[0]+' '+name+': ';
  D.gameDate='2029-04-21';fs.writeFileSync(FX,JSON.stringify(D));const ctl=o=>fs.writeFileSync(RUN+'/ctl.json',JSON.stringify(o));ctl({mode:'idle',date:'2029-04-21'});
  const srv=cp.spawn('python3',[R+'dev/perf/mock/srv.py',''+port,process.argv[3]||R+e+'/live',RUN],{stdio:'ignore',env:{...process.env,MOCK_LIVE:FX}}),U='http://127.0.0.1:'+port;
  try{for(let i=0;i<40;i++){try{if((await fetch(U+'/api/version')).ok)break}catch(x){}await sleep(250)}
  const c=await b.newContext({viewport:{width:name==='big'?1280:372,height:800}});await c.addInitScript(()=>{localStorage.setItem('yagobi.pop.whatsnew','off');window.chrome=window.chrome||{};window.chrome.webview={postMessage(){},addEventListener(){}}});
  const p=await c.newPage(),errs=[];p.on('pageerror',x=>errs.push(String(x)));p.on('dialog',d=>d.accept());const open=async u=>{await p.goto(U+'/'+u);await p.waitForFunction(()=>window.YG&&YG.state&&YG.state.data,null,{timeout:30000});await sleep(4000)};
  await open('');await open(q);
  const coins=()=>p.evaluate(()=>YG.fcWallet&&YG.fcWallet()||(()=>{const k=Object.keys(YG.store||{});const d=YG.state.data,K='yagobi.fanclub.'+(YG.careerCanon?YG.careerCanon(d.career):d.career);const s=JSON.parse(YG.records.get(K)||'null');return s&&s.shop?s.shop.earned:null})());
  const c0=await coins();let v=1;
  for(const [day,opp] of [['2029-04-22','밀월'],['2029-04-26','헐']]){const t0=Date.now()/1000;ctl({mode:'live',date:day,opp,t0,speed:.14,bump:++v});let feed='',at=Date.now();
    while(Date.now()-at<16500){const f=await p.evaluate(()=>{try{return JSON.parse(localStorage.getItem('yagobi.fcfeed')).id}catch(x){return''}});if(f&&f.startsWith(day))feed=f;await sleep(500)}
    ok(feed.includes(opp),T+'chat feed is this match '+opp+' ('+feed+')');
    ctl({mode:'idle',date:day,opp,res:[2,1],bump:++v});await sleep(3500)}
  await sleep(2500);const c1=await coins();
  if(name==='mini'){const c=await p.evaluate(()=>[...document.querySelectorAll('.celebrate')].filter(e=>e.offsetHeight).map(e=>{e.scrollTop=0;const x=e.querySelector('.cb-x,[data-close],[aria-label*="닫"],.x');return{cls:e.className,top:Math.round(e.firstElementChild.getBoundingClientRect().top),h:Math.round(e.firstElementChild.getBoundingClientRect().height),x:x&&Math.round(x.getBoundingClientRect().top)}}));ok(c.every(x=>x.top>=0&&(x.x==null||x.x>=0)),T+'a tall pop-up starts inside the window '+JSON.stringify(c))}
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+T.replace(/\W+/g,'-')+'.png'});
  await open('');const L=await p.evaluate(async()=>{const s=JSON.parse(await YG.records.read(YG.careerKey(YG.state.data,'matches'),true)||'{}');return(s.list||[]).filter(r=>r.date>='2029-04-22').map(r=>[r.date,(r.pts||[]).length,(r.hMen||[]).length,(r.ev||[]).length])});
  ok(L.length===2&&L.every(r=>r[1]>10&&r[2]>=11&&r[3]>1),T+'both matches kept with charts '+JSON.stringify(L));const c2=await coins();ok(c1>c0,T+'coins '+c0+' to '+c1+' ('+c2+' in the big window)');ok(!errs.length,T+'no page errors '+errs.slice(0,2));await c.close()}
  catch(x){ok(false,T+x.message)}finally{srv.kill()}}));
await b.close();process.exit(bad?1:0)})();
