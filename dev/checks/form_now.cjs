// "지금 선발" 화면 점검 (form-pc-v1, PC 12-23): FM 전술 화면을 읽었으면 그 11명과 자리, 못 읽었으면 '자주 쓴 선발'이라고 적고 임대 간 선수를 표시.
// 연습 서버 필요: PORT=27027 node dev/checks/form_now.cjs
const {chromium}=require('playwright');const {execSync}=require('child_process');const port=process.env.PORT||27027;
const base=JSON.parse(execSync('curl -s http://127.0.0.1:'+port+'/api/live',{maxBuffer:1e9}));
const LINE={GK:0,D:1,WB:2,DM:2,M:3,AM:4,ST:5};
const slot=(n,c,i)=>{const m=c==='GK'?['','GK','']:c.match(/^(WB|DM|AM|ST|D|M)(CL|CR|C|L|R)$/);return{name:n,id:1000+i,pos:c,line:LINE[m[1]],index:{L:-2,CL:-1,C:0,CR:1,R:2,'':0}[m[2]]}};
const season=['Kasper GK','Omar DL','Buchan DCL','Friis DCR','Neuhaus DR','Solberg DMCL','Iwai MCR','Grau AML','Birk AMC','Vince AMR','Stans STC'].map((x,i)=>slot(...x.split(' '),i));
const B={GK:1,DR:4,DL:8,DCL:0x100010,DCR:0x200010,DMC:128,MCL:0x100400,MCR:0x200400,AMR:2048,AML:4096,STC:16384};
const now=['Kasper GK','Laird DR','Friis DCR','Klar DCL','Omar DL','Garde DMC','Iwai MCR','Birk MCL','Vince AMR','Mills AML','Stans STC'];
const day=String(base.gameDate).slice(0,10),before=n=>new Date(Date.parse(day)-n*864e5).toISOString().slice(0,10);
const mine=at=>({ok:true,at,name:'Test 433',ip:'4-3-3',oop:'4-3-3',men:now.map((x,i)=>{const[n,c]=x.split(' ');return{i,name:n,ipPos:String(B[c]),oopPos:String(B[c]),id:9e6+i}})});
const bad10=mine(day);bad10.men[4].name=null;
// form-one-v1 (PC 9-13, 맨시티): the usual eleven is written down without the ball (back four, ML/MR); the tactic is a month old, its places still turn it into what FM shows.
const CI=['GK','DR','DCR','DCL','WBL','DMCR','DMCL','AMR','AMC','AML','STC'],CO=['GK','DR','DCR','DCL','DL','DMCR','DMCL','MR','AMC','ML','STC'];
Object.assign(B,{WBL:64,DMCR:0x200080,DMCL:0x100080,AMC:8192,MR:256,ML:512});
const city=mine(before(30));city.ip='임의';city.oop='4-4-1-1';city.name='혼합';city.men=CI.map((c,i)=>({i,name:'Man'+c,ipPos:String(B[c]),oopPos:String(B[CO[i]]),id:9e6+i}));
const CASES={city:[city,'season'],fm:[mine(day),'fm'],old:[mine(before(30)),'season'],gap:[bad10,'season'],none:[{ok:false,why:'notyet'},'season'],late:[mine(day),'fm']};
(async()=>{const b=await chromium.launch();let bad=0;
for(const [k,[j,want]] of Object.entries(CASES)){
 const d=JSON.parse(JSON.stringify(base));delete d.liveMatch;d.formation='4-1-1-3-1';d.lineup=k==='city'?CO.map((c,i)=>slot('Man'+CI[i],c,i)):season;d.market=Object.assign({},d.market,{loanedOut:['Neuhaus']});
 const names=[...new Set(season.map(x=>x.name).concat(now.map(x=>x.split(' ')[0])))].filter(n=>n!=='Neuhaus');names.forEach((n,i)=>{if(d.squad[i]){d.squad[i].name=n;d.squad[i].id=1000+i}});
 const c=await b.newContext({viewport:{width:+(process.env.W||1536),height:900}}),p=await c.newPage(),er=[];let asks=0,gets=0;p.on('pageerror',e=>er.push(String(e).slice(0,160)));
 await p.addInitScript(o=>{for(const q in o)localStorage.setItem(q,o[q])},{'yagobi.whatsnew':'9.9.9','yagobi.v6':'1','yagobi.v6.tour':'1'});
 await p.route('**/api/live*',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(d)}));
 await p.route('**/api/tactics/mine',r=>{const post=r.request().method()==='POST';post?asks++:gets++;r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(k==='late'&&gets<2?{ok:false,why:'notyet'}:j)})});
 await p.goto('http://127.0.0.1:'+port+'/');await p.waitForTimeout(2500);
 await p.evaluate(()=>{document.querySelectorAll('.celebrate,.ik,.sum-card,.wn-ov,.toast,.note,.tw-ov').forEach(x=>x.remove());YG.navGo('game')});await p.waitForTimeout(k==='late'?11000:3500);
 const r=await p.evaluate(()=>{const x=YG.xiNow(YG.state.data),f=document.querySelector('.mta-pitch'),t=f&&f.closest('.mta-card,.mt-card,section,div:has(> .mt-title)');const P=f&&f.getBoundingClientRect();
  return{src:x.xiSrc,form:YG.formNow(x),head:f?(f.parentElement.innerText||'').split('\n').slice(0,4).join(' | '):'',men:f?[...f.querySelectorAll('.mta-man')].map(e=>{const q=e.getBoundingClientRect();return[e.querySelector('span').textContent,e.title.split(' ')[0],Math.round((q.x+q.width/2-P.x)/P.width*100),Math.round((q.y+q.height/2-P.y)/P.height*100)]}):[]}});
 const is=[];if(r.src!==want)is.push('src '+r.src);if(r.men.length!==11)is.push('men '+r.men.length);const at=n=>r.men.find(m=>m[0].startsWith(n));
 if(k==='city'){const a=at('ManWBL'),m=at('ManAML'),h=at('ManDMCL'),c=at('ManDCL');if(!(a&&m&&h&&c)||a[1]!=='LWB'&&a[1]!=='WBL')is.push('not in possession '+(a&&a[1]));else if(!(a[3]<20&&m[3]<20&&m[2]>h[2]&&a[2]>c[2]&&a[2]<=h[2]))is.push('places');if(r.form!=='4-2-3-1')is.push('form '+r.form)}
 else if(want==='fm'){if(at('Neuhaus'))is.push('loaned man shown');if(!at('Laird')||at('Laird')[3]<50)is.push('Laird not right');if(!at('Omar')||at('Omar')[3]>50)is.push('Omar not left');if(!r.head.includes('FM 전술'))is.push('label');if(r.form!=='4-3-3')is.push('form '+r.form)}
 else{if(!at('Neuhaus')||!at('Neuhaus')[0].includes('임대'))is.push('loan not marked');if(!/자주 쓴|최다 선발/.test(r.head))is.push('label');if(r.form!=='4-2-3-1')is.push('form '+r.form)}
 if(asks>1)is.push('asked '+asks);if(er.length)is.push('ERR '+er[0]);
 bad+=is.length;console.log(k,r.src,r.form,'POST',asks,'GET',gets,r.head,is.length?'BAD '+is.join('; '):'ok');if(process.env.V)console.log(r.men.map(m=>m.join(',')).join('  '));
 if(process.env.SHOT){const s=await p.$('.mta-pitch');if(s)await(await s.evaluateHandle(e=>e.parentElement)).asElement().screenshot({path:process.env.SHOT+'-'+k+'.png'})}
 await c.close()}
console.log('bad',bad);await b.close();process.exit(bad?1:0)})()
