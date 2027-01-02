// 포메이션 좌우 · 자리 점검 (form-all-v1, jacob 12-23 "좌우도 바뀜 ㅇㅇ"): FM이 주는 자리(왼쪽 -2 … 오른쪽 2)와 그린 자리를 견줘요.
// 연습 서버 127.0.0.1:27027 필요. 화면을 열어서 봐요: node dev/checks/form_sides.cjs all game,deck 1536x795
const {chromium}=require('playwright');const fs=require('fs');
const base=JSON.parse(require('child_process').execSync('curl -s http://127.0.0.1:27027/api/live'));
const LINE={GK:0,D:1,WB:2,DM:2,M:3,AM:4,ST:5};
const mk=(form,codes)=>({formation:form,lineup:codes.map((c,i)=>{const m=c==='GK'?['','GK','']:c.match(/^(WB|DM|AM|ST|D|M)(CL|CR|C|L|R)$/);const side={L:-2,CL:-1,C:0,CR:1,R:2,'':0}[m[2]];return{name:'P '+c,id:1000+i,pos:c,line:LINE[m[1]],index:side}})});
const F={jacob:mk('4-1-1-3-1',['GK','DL','DCL','DCR','DR','DMCL','MCR','AML','AMC','AMR','STC']),
 mirror:mk('4-1-1-3-1',['GK','DL','DCL','DCR','DR','DMCR','MCL','AML','AMC','AMR','STC']),
 b442:mk('4-4-2',['GK','DL','DCL','DCR','DR','ML','MCL','MCR','MR','STCL','STCR']),
 b433:mk('4-1-2-2-1',['GK','DL','DCL','DCR','DR','DMC','MCL','MCR','AML','AMR','STC']),
 b532:mk('3-2-3-2',['GK','DCL','DC','DCR','WBL','WBR','MCL','MC','MCR','STCL','STCR']),
 dia:mk('4-1-2-1-2',['GK','DL','DCL','DCR','DR','DMC','MCL','MCR','AMC','STCL','STCR']),
 asym:mk('4-1-2-1-2',['GK','DL','DCL','DCR','DR','DMCL','MCR','MC','AMR','STCL','STCR']),
  city:mk('3-3-3-1',['GK','DR','DCR','DCL','WBL','DMCR','DMCL','AMR','AMC','AML','STC']),
 ten:mk('4-4-1',['GK','DL','DCL','DCR','DR','ML','MCL','MCR','MR','STC']),
 none:{formation:'',lineup:[]}};
const views=(process.argv[3]||'game,now,squad,cards,tactic').split(',');
const W=(process.argv[4]||'1536x795').split('x').map(Number);
const want=(process.argv[2]||'jacob').split(',');
const init=JSON.parse(process.env.LS||'{}'),port=process.env.PORT||27027;
const SEL='.mta-man,.g61-dot,.g61-c-spot,.h3-pitch g[transform],.d8o-m,.cab-s,.mx-p,.pp,.sr-pl,.np-pp,.cmp-sp,.px-pin,.sc-slot,.tl-node';
(async()=>{const b=await chromium.launch();let bad=0;
const jobs=[];for(const f of (want[0]==='all'?Object.keys(F):want))for(const v of views)jobs.push([f,v]);
const one=async([f,v])=>{
 const sq=JSON.parse(JSON.stringify(base));Object.assign(sq,JSON.parse(JSON.stringify(F[f])));delete sq.liveMatch;
 F[f].lineup.forEach((x,i)=>{if(sq.squad[i]){sq.squad[i].name=x.name;sq.squad[i].id=x.id;sq.squad[i].pos=x.pos}});
 const c=await b.newContext({viewport:{width:W[0],height:W[1]}}),p=await c.newPage();const er=[];p.on('pageerror',e=>er.push(String(e).slice(0,200)));
 await p.addInitScript(o=>{for(const k in o)localStorage.setItem(k,o[k])},Object.assign({'yagobi.whatsnew':'9.9.9','yagobi.v6':'1','yagobi.v6.tour':'1'},init));
 await p.route('**/api/live*',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(sq)}));
 await p.goto('http://127.0.0.1:'+port+'/');await p.waitForTimeout(2500);
 await p.evaluate(k=>{document.querySelectorAll('.celebrate,.ik,.sum-card,.wn-ov,.toast,.note,.tw-ov').forEach(x=>x.remove());try{YG.navGo(k)}catch(e){}},v.split('+')[0]);await p.waitForTimeout(1800);
 if(process.env.JS){await p.evaluate(process.env.JS);await p.waitForTimeout(1500)}
 const r=await p.evaluate(S=>{const g=new Map;for(const e of document.querySelectorAll(S)){const q=e.getBoundingClientRect();if(q.width<2)continue;const c=(e.getAttribute('class')||'h3').split(' ')[0];const par=e.closest('.mta-pitch,.g61-pitch,.g61-c-field,.h3-pitch,.d8o-xi,.cab-pitch,.mx-pitch,.pitch,.sr-pitch,.px-pitch')||e.parentElement;if(!g.has(par))g.set(par,[]);
  const t=(e.title||e.querySelector('title')?.textContent||e.innerText||'')+' '+(e.dataset.pid||e.dataset.pname||'');const m=t.match(/P (GK|(?:WB|DM|AM|ST|D|M)(?:CL|CR|C|L|R))\b/);const Q=par.getBoundingClientRect();
  g.get(par).push({c,k:m?m[1]:t.slice(0,20).trim(),x:Math.round((q.x+q.width/2-Q.x)/Q.width*100),y:Math.round((q.y+q.height/2-Q.y)/Q.height*100),b:[q.x,q.y,q.right,q.bottom]})}
  return [...g].map(([e,a])=>{const Q=e.getBoundingClientRect();return{cls:(e.getAttribute('class')||''),w:Math.round(Q.width),h:Math.round(Q.height),top:Math.round(Q.y),a}})},SEL);
 for(const g of r){const by={};g.a.forEach(q=>by[q.k]=q);const horiz=/mta|g61|h3/.test(g.cls)||/mta|g61/.test(g.a[0].c);const iss=[];
  const ax=q=>horiz?q.y:q.x,dep=q=>horiz?q.x:-q.y;
  // 베스트 11 · 덱은 뽑힌 선수라 풀백이 반대쪽을 맡거나 중앙 미드가 10번 자리에 설 수 있어요: 짝이 서로 바뀐 것만 잘못으로 봐요
  const chosen=/mx-pitch|dk-pitch/.test(g.cls);
  for(const q of g.a){if(chosen){const s=/^(D|DM|M|ST)C(L|R)$/.exec(q.k);if(s&&(s[2]==='L'?q.x>50:q.x<50))iss.push('SIDE '+q.k+' '+q.x+','+q.y);continue}if(/L$/.test(q.k)&&ax(q)>=50&&!/^P$/.test(q.k)&&/^(D|WB|DM|M|AM|ST)/.test(q.k))iss.push('SIDE '+q.k+' '+q.x+','+q.y);if(/^(D|WB|DM|M|AM|ST)C?R$/.test(q.k)&&ax(q)<=50)iss.push('SIDE '+q.k+' '+q.x+','+q.y)}
  if(by.GK){const m=Math.min(...g.a.map(dep));if(dep(by.GK)>m+1)iss.push('GK not deepest')}
  for(let i=0;i<g.a.length;i++)for(let j=i+1;j<g.a.length;j++){const a=g.a[i].b,z=g.a[j].b,ix=Math.min(a[2],z[2])-Math.max(a[0],z[0]),iy=Math.min(a[3],z[3])-Math.max(a[1],z[1]);if(ix>1&&iy>1){const s=ix*iy/Math.min((a[2]-a[0])*(a[3]-a[1]),(z[2]-z[0])*(z[3]-z[1]));if(s>.08)iss.push('OVER '+g.a[i].k+'/'+g.a[j].k+' '+Math.round(s*100)+'%')}}
  bad+=iss.length;console.log(f,v,g.cls.slice(0,30)||g.a[0].c,g.w+'x'+g.h,'n'+g.a.length,iss.length?'BAD '+iss.join('; '):'ok',process.env.V?g.a.map(q=>q.k+'@'+q.x+','+q.y).join(' '):'')}
 if(!r.length)console.log(f,v,'no pitch');if(er.length){bad++;console.log(f,v,'ERR',er.slice(0,2))}
 if(process.env.SHOT){const s=await p.$(process.env.SHOT);if(s){await s.scrollIntoViewIfNeeded();await s.screenshot({path:`s-${f}-${v}-${W[0]}.png`})}}
 if(process.env.FULL)await p.screenshot({path:`f-${f}-${v}-${W[0]}.png`,fullPage:true});
 await c.close()};
let i=0;await Promise.all([0,1,2,3].map(async()=>{while(i<jobs.length){const j=jobs[i++];try{await one(j)}catch(e){bad++;console.log(j,'FAIL',String(e).slice(0,200))}}}));
console.log('bad',bad);await b.close()})()
