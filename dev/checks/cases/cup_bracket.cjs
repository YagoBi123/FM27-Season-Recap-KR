'use strict';
// node dev/checks/cases/cup_bracket.cjs <live> [1920|1600|1280|760]   (YG_RUN=<folder> also writes pictures, YG_MODE=light|dark, YG_SKIN)
// 매치센터 › 참가 대회 › 대진표. Made-up scores.
const path=require('node:path'),assert=require('node:assert/strict');
const {withCase,club}=require('./r2_mock.cjs'),{data,ready,setup}=require('./r5_fixture.cjs');
const live=process.argv[2],out=process.env.YG_RUN,skin=process.env.YG_SKIN||'claude-classic';
const T=(h,a,legs,win,x={})=>({h,a,legs,sum:legs.length?[0,1].map(k=>legs.reduce((s,l)=>s+l[k],0)):undefined,win,pen:false,two:legs.length>1,away:false,date:'2028-03-10',...x});
const CL='챔피언스리그',FA='FA컵',EL='EFL컵';
const ucl={state:'ok',comp:CL,at:'2027-11-28',rounds:[
 {name:'16강',size:8,two:true,ties:[T('바이에른','나폴리',[[3,1],[1,1]],0),T('인터','레버쿠젠',[[1,0],[1,1]],0),T(club,'벤피카',[[2,1],[1,0]],0),T('유벤투스','도르트문트',[[1,1],[0,2]],1),T('레알 마드리드','리버풀',[[2,2],[0,1]],1),T('맨체스터 시티','아틀레티코 마드리드',[[1,0],[0,1]],0,{pen:true}),T('바르셀로나','뉴캐슬',[[2,0],[1,2]],0),T('파리 생제르맹','스포르팅',[[3,0],[2,1]],0)]},
 {name:'8강전',size:4,two:true,ties:[T('바르셀로나','파리 생제르맹',[[1,2],[1,1]],1),T(club,'도르트문트',[[2,0],[1,1]],0),T('리버풀','인터',[[1,1],[0,1]],1),T('바이에른','맨체스터 시티',[[2,1],[1,1]],0)]},
 {name:'준결승전',size:2,two:true,ties:[T(club,'인터',[[1,0]],undefined,{two:true,next:'2028-05-04',away:true}),T('바이에른','파리 생제르맹',[[2,2]],undefined,{two:true,next:'2028-05-05',away:true})]}]};
const R16=[T(club,'풀럼',[[2,1]],0),T('아스날','더비',[[3,0]],0),T('맨체스터 시티','스토크',[[4,1]],0),T('브라이턴','에버턴',[[0,1]],1),T('리버풀','뉴캐슬',[[1,1]],0,{pen:true}),T('울버햄튼 원더러스','링컨',[[2,0]],0),T('첼시','본머스',[[2,0]],0),T('애스턴 빌라','웨스트햄',[[2,2]],0,{pen:true})];
const up=(h,a,n,x)=>T(h,a,[],undefined,{next:n,date:n,...x});
const fa={state:'ok',comp:FA,at:'2027-11-28',rounds:[{name:'5라운드',size:8,ties:R16},{name:'8강전',size:4,ties:[up('첼시','애스턴 빌라','2027-12-21'),up(club,'아스날','2027-12-20'),up('맨체스터 시티','에버턴','2027-12-20'),up('리버풀','울버햄튼 원더러스','2027-12-21')]}]};
const el={state:'ok',comp:EL,at:'2027-11-28',rounds:[{name:'8강전',size:4,ties:[T(club,'첼시',[[1,2]],1),T('아스날','풀럼',[[2,1]],0,{et:true,hl:501,al:502}),T('리버풀','에버턴',[[3,1]],0),T('브라이턴','스토크',[[1,0]],0)]},{name:'준결승전',size:2,ties:[T('첼시','리버풀',[[1,0]],0),T('아스날','브라이턴',[[0,1]],1)]},{name:'결승전',size:1,ties:[up('첼시','브라이턴','2028-02-27')]}]};
const g=(comp,stage,date,opp,home,gf,ga)=>({comp,stage,date,opp,home,gf,ga,res:gf>ga?'W':gf<ga?'L':'D'});
const d=data('mid');d.injuries=[];d.issues=[];
d.cupRuns=[{name:CL,objective:'16강 진출',status:'alive',games:[...[0,1,2,3,4,5,6,7].map(i=>g(CL,'리그 페이즈','2027-09-'+(10+i),'상대 '+i,!(i%2),i%3+1,1)),g(CL,'16강','2028-03-03','벤피카',true,2,1),g(CL,'16강','2028-03-10','벤피카',false,0,1)],next:{date:'2028-05-04',comp:CL,stage:'준결승전',opp:'인터',home:false}},
 {name:FA,objective:'5라운드 진출',status:'alive',games:[g(FA,'3라운드','2027-09-01','노리치',true,1,0),g(FA,'4라운드','2027-10-10','MK 돈스',false,2,0),g(FA,'5라운드','2028-03-10','풀럼',true,2,1)],next:{date:'2027-12-20',comp:FA,stage:'8강전',opp:'아스날',home:true}},
 {name:EL,objective:'',status:'out',outBy:'첼시',outStage:'8강전',outScore:'1-2',games:[g(EL,'4라운드','2027-09-20','링컨',true,2,0),g(EL,'8강전','2028-03-10','첼시',true,1,2)]},
 {name:'커뮤니티 실드',objective:'',status:'winner',games:[g('커뮤니티 실드','결승','2027-08-02','아스날',true,2,1)]}];
withCase(live,async env=>{
 for(const [w,h,m0] of [[1920,1080,'dark'],[1600,900,'light'],[1280,800,'dark'],[760,900,'light']].filter(x=>!process.argv[3]||x[0]===+process.argv[3])){
  const mode=process.env.YG_MODE||m0,ctx=await env.context({viewport:{width:w,height:h},reducedMotion:'reduce'}),p=await ctx.newPage(),errors=[],asked=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(9000);let slow=1;
  const ans={[CL]:ucl,[FA]:fa,[EL]:el};
  await p.route('**/api/cup-bracket*',r=>{const c=new URL(r.request().url()).searchParams.get('c');asked.push(c);r.fulfill({json:slow-->0?{state:'reading',comp:c}:ans[c]||{state:'none'}});});
  // the plugin finds one crest only after a while, and never the other (cup-logo-v1)
  const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==','base64');let late=0;
  await p.route('**/img/club/50*',q=>/501/.test(q.request().url())&&late++?q.fulfill({contentType:'image/png',body:PNG}):q.fulfill({status:404,body:''}));
  env.ctl({mode:'idle',date:d.gameDate,patch:d,bump:w});await setup(p,skin);
  await p.addInitScript(m=>{localStorage.setItem('yagobi.theme',m);localStorage.setItem('yagobi.welcome','done');for(const k of ['whatsnew','program','bigmatch','window','review','rewind'])localStorage.setItem('yagobi.pop.'+k,'off');},mode);
  await p.goto(env.url);await ready(p,skin);await p.addStyleTag({content:'#toasts,.co-toast{display:none!important}'});
  await p.evaluate(()=>YG.navGo('comps'));await p.locator('.md-competition').first().waitFor();
  assert.equal(asked.length,0,'nothing is read before the tab is open');assert.equal(await p.locator('[data-md642=tree]').count(),3,'no bracket for the league and a one-match cup');
  if(out)await p.screenshot({path:path.join(out,'0-cards-'+w+'.png')});
  const B=p.locator('.cupt'),pic=async n=>{
   await p.mouse.move(2,2);
   const bad=await p.locator('.ch-pan').last().evaluate(r=>{const o=[];for(const x of r.querySelectorAll('*')){if(!x.offsetParent)continue;const c=String(x.className.baseVal??x.className);
     if(x.matches('.cupt-i.on'))continue;if(x.scrollWidth-x.clientWidth>1&&getComputedStyle(x).display!=='inline'&&!(c==='n'&&x.title))o.push('wide '+c);
     if([...x.childNodes].some(n=>n.nodeType===3&&n.data.trim())){
       if(parseFloat(getComputedStyle(x).fontSize)<11.9&&!x.closest('.ch-bd'))o.push('small '+c+' '+getComputedStyle(x).fontSize+' '+x.textContent.slice(0,12));
       const rgb=s=>{const v=document.createElement('canvas').getContext('2d');v.fillStyle='#000';v.fillStyle=s;v.fillRect(0,0,1,1);return [...v.getImageData(0,0,1,1).data]};
       const L=q=>q.slice(0,3).map(v=>(v/=255)<=.03928?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+v*[.2126,.7152,.0722][i],0);
       if(x.closest('.cupt-f,.ch-ph'))continue;                       // on a gradient: looked at in the pictures
       let st=[];for(let y=x;y;y=y.parentElement){const q=rgb(getComputedStyle(y).backgroundColor);if(q[3]){st.push(q);if(q[3]===255)break;}}
       let bg=[0,0,0];for(const q of st.reverse())bg=bg.map((v,i)=>v*(1-q[3]/255)+q[i]*q[3]/255);
       const a=L(rgb(getComputedStyle(x).color)),b=L(bg),k=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);if(k<4.5)o.push('contrast '+k.toFixed(2)+' '+c+' '+x.textContent.slice(0,12));
     }}return [...new Set(o)];});
   assert.ok(await p.locator('.cupt-t').evaluateAll(l=>l.every((x,i)=>x.offsetHeight>=56&&l.every((y,k)=>{const a=x.getBoundingClientRect(),b=y.getBoundingClientRect();return k<=i||a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top;}))),'ties at full height, none over another');
   if(out)await p.screenshot({path:path.join(out,n+'-'+w+'.png'),fullPage:false});
   assert.deepEqual(bad,[],n+' '+w);};
  await p.locator('[data-md642=tree]').first().click();
  await p.locator('.cupt-n').waitFor();assert.match(await B.innerText(),/읽고 있어요/);
  await p.locator('.cupt-t').first().waitFor();assert.deepEqual(asked,[CL,CL]);
  const wide=w>760,names=()=>p.evaluate(()=>YG.mods.cupbr.places({rounds:window.__r}).map(r=>r.at.map(t=>t?t.h:'-').join(',')));
  await p.evaluate(r=>{window.__r=r},ucl.rounds);
  assert.deepEqual(await names(),[club+',유벤투스,레알 마드리드,인터,바이에른,맨체스터 시티,바르셀로나,파리 생제르맹',club+',리버풀,바이에른,바르셀로나',club+',바이에른','-'],'a tie stands where its winner plays next');
  if(wide){assert.equal(await p.locator('.cupt-t').count(),14);assert.equal(await p.locator('.cupt-w path.u').count(),2);assert.equal(await p.locator('.cupt-w path.m').count(),2);assert.match(await p.locator('.cupt-f').innerText(),new RegExp(club+' 또는 인터'));
   // every line starts and ends at the middle of its ties
   assert.ok(await p.evaluate(()=>{const g=document.querySelector('.cupt-g'),w=g.querySelectorAll('.cupt-w svg')[0].getBoundingClientRect(),t=[...g.querySelectorAll('.cupt-c')[0].querySelectorAll('.cupt-t')].map(x=>x.getBoundingClientRect());return t.every((r,k)=>Math.abs((r.top+r.bottom)/2-(w.top+(k+.5)/8*w.height))<2);}),'lines meet the ties');}
  else {assert.equal(await p.locator('.cupt-s .on').innerText(),'준결승');await p.locator('[data-cbr="8"]').click();assert.equal(await p.locator('.cupt-t').count(),8);}
  assert.match(await p.locator('.cupt-way').innerText(),/리그 단계 8경기/);assert.doesNotMatch(await p.locator('.cupt-way').innerText(),/벤피카/);
  assert.match(await p.locator('.cupt-o').innerText(),/비기기만 해도 올라가요.*바이에른 또는 파리 생제르맹을 만나요/s);
  await pic('1-ucl');
  await p.locator('[data-chsel="'+FA+'"]').click();await p.locator('[data-chtab=tree]').click();await p.locator('.cupt-t').first().waitFor();
  assert.match(await p.locator('.cupt-way').innerText(),/3라운드 · 노리치.*4라운드 · MK 돈스/s);assert.match(await p.locator('.cupt-o').innerText(),/우승까지 3번/);
  if(wide){assert.equal(await p.locator('.cupt-e').count(),2);assert.match(await p.locator('.cupt-e').first().innerText(),/8강이 끝나면\s*추첨해요/);assert.equal(await p.locator('.cupt-w').nth(1).locator('path').count(),0,'no line to a round that is drawn later');}
  await pic('2-fa');
  await p.locator('[data-chsel="'+EL+'"]').click();await p.locator('[data-chtab=tree]').click();await p.locator('.cupt-t').first().waitFor();
  if(wide)assert.equal(await p.locator('.cupt-r em').innerText(),'연장');
  const mark=n=>p.locator('.cupt-r',{has:p.locator('.n[title="'+n+'"]')}).last().locator('.cupt-i');
  if(wide){assert.equal(await mark('아스날').innerText(),'아');assert.equal(await mark('풀럼').innerText(),'풀');await p.locator('.cupt-i.on img[data-s$="/501"]').first().waitFor();assert.equal(await p.locator('.cupt-i.on img[data-s$="/502"]').count(),0,'no crest: the letter stays');}
  assert.match(await p.locator('.cupt-o').innerText(),/첼시가 결승에 올랐어요/);await pic('3-out');
  // back on our matches, and nothing is asked twice on one day
  const n=asked.length;await p.locator('[data-chtab=""]').click();assert.equal(await p.locator('.cupt').count(),0);assert.match(await p.locator('.ch-path').last().innerText(),/링컨/);
  await p.locator('[data-chtab=tree]').click();await p.locator('.cupt-t').first().waitFor();await p.waitForTimeout(300);assert.equal(asked.length,n);
  assert.deepEqual(errors,[]);await ctx.close();console.log('ok',w,mode);
 }
},{data:d}).catch(e=>{console.error(e);process.exit(1);});
