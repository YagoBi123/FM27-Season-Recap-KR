// fm-link-v1 (jacob 12-25 '1번 + 2번 같이'): the line that follows FM's screen and the 'FM에서 열기' buttons. usage: node fmlink_test.js <live dir> [port] [shot dir]
const { chromium } = require('playwright'); const fs=require('fs'),cp=require('child_process'),os=require('os'),path=require('path');
const R=path.resolve(__dirname,'../../..')+'/',LIVE=path.resolve(process.argv[2]),PORT=+(process.argv[3]||27561),OUT=process.argv[4]?path.resolve(process.argv[4])+'/':'';if(OUT)fs.mkdirSync(OUT,{recursive:true});
const sleep=ms=>new Promise(r=>setTimeout(r,ms));let all=true;const ok=(c,t)=>{if(!c)all=false;console.log((c?'ok   ':'FAIL ')+t)};
(async()=>{const RUN=fs.mkdtempSync(os.tmpdir()+'/fml-');fs.writeFileSync(RUN+'/ctl.json',JSON.stringify({mode:'idle',date:'2028-10-22'}));
const J=JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('scout')));J.scouting[0].id=99999;fs.writeFileSync(RUN+'/live.json',JSON.stringify(J));
const srv=cp.spawn('python3',[R+'dev/perf/mock/srv.py',''+PORT,LIVE,RUN],{stdio:'ignore',env:{...process.env,MOCK_LIVE:RUN+'/live.json'}});
const U='http://127.0.0.1:'+PORT;for(let i=0;i<40;i++){try{if((await fetch(U+'/api/version')).ok)break}catch(e){}await sleep(250)}
const D=JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('scout')));
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1600,height:900}});
await ctx.addInitScript(()=>{localStorage.setItem('yagobi.pop.whatsnew','off');window.__sent=[];window.chrome=window.chrome||{};window.chrome.webview={postMessage:m=>__sent.push(m),addEventListener(){}}});
let fm=null,asks=[],opens=[],st={n:0,state:'idle'},why=null,follow=0;
await ctx.route('**/api/version*',async r=>{const x=await r.fetch();const j=await x.json();if(fm)j.fm=fm;r.fulfill({json:j})});
await ctx.route('**/api/fm/follow',r=>{follow++;asks.push(r.request().postData());r.fulfill({json:{ok:true}})});
await ctx.route('**/api/fm/open',r=>{if(r.request().method()==='POST'){opens.push(r.request().postData());st={n:st.n+1,state:'wait'};const n=st.n;setTimeout(()=>{st=why?{n,state:'fail',why}:{n,state:'ok'}},250)}r.fulfill({json:st})});
ctx.setDefaultTimeout(5000);const p=await ctx.newPage(),errs=[];const shot=p.screenshot.bind(p);p.screenshot=o=>OUT?shot(o):null;p.on('pageerror',e=>errs.push(String(e)));
await p.goto(U+'/');await p.waitForFunction(()=>window.YG&&YG.state&&YG.state.data,null,{timeout:30000});await sleep(4000);
await p.keyboard.press('Escape');await sleep(500);
ok(follow===1,'asks to follow once '+asks);ok(await p.evaluate(()=>!YG.mods.fmlink),'module not loaded before use');
const card=()=>p.evaluate(()=>{const e=document.getElementById('fmlink');if(!e)return null;const q=e.getBoundingClientRect();return{t:e.innerText.replace(/\n/g,' '),r:[q.left,q.top,q.width,q.height].map(Math.round),over:e.scrollWidth>e.clientWidth+1}});
const see=async(v,name)=>{fm=v;await sleep(2300);const c=await card();if(name)await p.screenshot({path:OUT+name+'.png'});console.log('   ',name,JSON.stringify(c));return c};
const m=D.squad[3];let c=await see({k:'p',id:m.id,n:m.name},'own');ok(c&&c.t.includes('Deepfield')&&c.t.includes('자세히')&&!c.over,'our player');
c=await see({k:'p',id:99999,n:D.scouting[0].name},'scout');ok(c&&c.t.includes('영입 분석'),'scouted player');
await p.click('#fmlink [data-fml=go]');await sleep(1500);ok(await p.evaluate(()=>{const a=document.querySelector('.sc-ov .fmopen'),x=document.querySelector('.sc-ov .tw-x');if(!a)return false;const r=a.getBoundingClientRect(),q=x.getBoundingClientRect();return r.right<q.left||r.top>q.bottom}),'scout sheet: button clear of ✕');await p.screenshot({path:OUT+'scoutsheet.png'});await p.keyboard.press('Escape');
c=await see({k:'p',id:5,n:'Nobody Known'},'unknown');ok(c&&c.t.includes('아직 기록이 없는'),'unknown player');
c=await see({k:'c',id:1,n:D.table[1].team},'club');ok(c&&/2위/.test(c.t),'club');
const r=D.recent[0];c=await see({k:'m',n:D.club,a:r.opp,d:r.date},'match');console.log('match rec',!!c);
const y0=await p.evaluate(()=>document.getElementById('main').getBoundingClientRect().top);c=await see(null);ok(c&&/방금 본/.test(c.t)&&y0===await p.evaluate(()=>document.getElementById('main').getBoundingClientRect().top),'menu screen: the line stays, the page does not move');
await p.evaluate(()=>document.querySelector('[data-view=squad],[data-nav]').click());await sleep(500);ok(!(await card()),'and goes with the next room');
fm={k:'p',id:m.id,n:m.name};for(let i=0;i<8;i++){await p.mouse.move(700+i*5,500);await sleep(350)}ok(!(await card()),'waits while the mouse is used');await sleep(1600);ok(!!(await card()),'then comes');await see(null);
await see({k:'p',id:m.id,n:m.name});await p.click('#fmlink [data-fml=x]');await sleep(1800);ok(!(await card()),'closed stays closed');
c=await see({k:'p',id:D.squad[4].id,n:D.squad[4].name});await p.click('#fmlink [data-fml=go]');await sleep(2500);await p.screenshot({path:OUT+'drawer.png'});
ok(await p.evaluate(i=>YG.state.player&&YG.state.player.id==i,D.squad[4].id),'drawer opened');
await see({k:'p',id:m.id,n:m.name},'follow');ok(await p.evaluate(i=>YG.state.player&&YG.state.player.id==i,m.id)&&true,'open drawer turns to the FM player');
await p.click('#drawerCard [data-fmopen]');await sleep(900);ok(opens.at(-1)==='{"player":'+m.id+'}','sent '+opens.at(-1));ok(await p.evaluate(()=>__sent.some(x=>/fm/.test(JSON.stringify(x)))),'FM to front');
why='player';await p.click('#drawerCard [data-fmopen]');await sleep(900);ok(await p.evaluate(()=>document.body.innerText.includes('FM에서 못 열었어요')),'failure is told');await p.screenshot({path:OUT+'fail.png'});
await p.click('[data-pdtab=match]');await sleep(700);ok(await p.evaluate(()=>{const a=document.querySelector('#drawerCard .fmopen'),x=document.querySelector('#drawerClose'),t=document.querySelector('#drawerCard .pd-tabs');if(!a)return false;const r=a.getBoundingClientRect();return r.right<=x.getBoundingClientRect().left&&r.left>=t.getBoundingClientRect().right-1}),'other tabs have the button too, clear of tabs and ✕');await p.screenshot({path:OUT+'tabs.png'});await p.click('#drawerClose');fm=null;why=null;
for(const v of['tactic']){await p.evaluate(v=>{const b=document.querySelector('[data-view="'+v+'"]');b&&b.click()},v);await sleep(2500);console.log(v,await p.evaluate(()=>[...document.querySelectorAll('.fmopen')].filter(e=>e.offsetParent).map(e=>e.innerText+' '+Math.round(e.getBoundingClientRect().top))));await p.screenshot({path:OUT+v+'.png'})}
for(const[w,h]of[[1280,720],[2203,1390],[700,900]]){await p.setViewportSize({width:w,height:h});const c=await see({k:'p',id:m.id+(w%2),n:m.name},'w'+w);if(c)ok(c.r[0]>=0&&c.r[0]+c.r[2]<=w&&!c.over,'fits '+w)}
await p.setViewportSize({width:1600,height:900});await p.evaluate(()=>{localStorage.setItem('yagobi.theme','light');window.dispatchEvent(new StorageEvent('storage',{key:'yagobi.theme'}));window.scrollTo(0,600)});await sleep(800);await p.screenshot({path:OUT+'light.png'});
console.log('errors',errs);console.log(all&&!errs.length?'ALL OK':'FAILED');await b.close();srv.kill();process.exit(all&&!errs.length?0:1)})();
