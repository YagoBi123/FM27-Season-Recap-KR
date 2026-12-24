// 포메이션 좌우 · 자리 점검 (form-all-v1, jacob 12-23 "좌우도 바뀜 ㅇㅇ"): FM이 주는 자리(왼쪽 -2 … 오른쪽 2)와 그린 자리를 견줘요.
// 연습 서버 127.0.0.1:27027 필요. 경기 직전 · 브리핑처럼 때가 맞아야 뜨는 그림은 모듈을 바로 불러요: node dev/checks/form_sides_direct.cjs
// draws the module pitches that need a special moment (opening, briefing, trophy case, old game sheet) straight from their own code
const {chromium}=require('playwright');const src=require('fs').readFileSync(__dirname+'/form_sides.cjs','utf8');
const base=JSON.parse(require('child_process').execSync('curl -s http://127.0.0.1:27027/api/live'));
eval(src.match(/const LINE=[\s\S]*?none:\{[^\n]*\n/)[0].replace(/const /g,'var '));
(async()=>{const b=await chromium.launch();let bad=0;await Promise.all(Object.keys(F).filter(f=>f!=='none').map(async f=>{
 const sq=JSON.parse(JSON.stringify(base));Object.assign(sq,JSON.parse(JSON.stringify(F[f])));delete sq.liveMatch;F[f].lineup.forEach((x,i)=>{Object.assign(sq.squad[i],{name:x.name,id:x.id,pos:x.pos,loanedOut:false})});
 const p=await b.newPage({viewport:{width:1536,height:795}});await p.addInitScript(()=>{localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.v6','1');localStorage.setItem('yagobi.v6.tour','1')});
 // hand the gfx61 pitch out for the test only
 await p.route('**/mod-gfx61.js*',async r=>{const q=await r.fetch();r.fulfill({response:q,body:(await q.text()).replace('Y.mods.gfx61={start:start','Y.mods.gfx61={_K:K,start:start')})});
 await p.route('**/mod-home3.js*',async r=>{const q=await r.fetch();r.fulfill({response:q,body:(await q.text()).replace('Y.mods.home3 = { open, panel','Y.mods.home3 = { _m:d=>mapXI(flaggedXI(d)), open, panel')})});await p.route('**/api/live*',r=>r.fulfill({status:200,contentType:'application/json',body:JSON.stringify(sq)}));await p.goto('http://127.0.0.1:27027/');await p.waitForTimeout(2500);
 const r=await p.evaluate(async()=>{const Y=window.YG,d=Y.data();for(const m of ['desk8','cabinet','home3','gfx61'])await new Promise(k=>{Y.loadMod(m,k);setTimeout(k,3000)});
  const box=document.createElement('div');box.id='zz';box.style.cssText='position:fixed;inset:0;z-index:99999;background:#111;overflow:auto;display:grid;grid-template-columns:1fr 1fr;gap:12px';document.body.append(box);const err=[];
  const put=(n,h)=>{const e=document.createElement('div');e.id='zz-'+n;e.innerHTML=h;box.append(e)};
  try{const e=document.createElement('div');e.id='zz-open';box.append(e);Y.mods.desk8.openingMount(d,d.next[0],e);e.querySelector('[data-d8op="1"]').click();e.querySelector('[data-d8op="2"]')?.click()}catch(e){err.push('open '+e)}
  try{put('g61','<div class="g61" style="width:420px">'+Y.mods.gfx61._K.pitch(d.lineup)+'</div>')}catch(e){err.push('g61 '+e)}
  try{Y.state.hhChk={r:[{t:'x',p:d.squad[1]}],y:[{t:'y',p:d.squad[4]},{t:'z',p:d.squad[5]}]};put('h3','<div id="view-now">'+Y.mods.home3._m(Object.assign({},d,{xiSrc:'fm',xiSay:'FM 전술 화면 기준'}))+'</div>')}catch(e){err.push('h3 '+e)}
  await new Promise(k=>setTimeout(k,600));
  const out={};const C=(s,sel,txt)=>{const par=document.querySelector(s);if(!par){out[s]=null;return}const Q=par.getBoundingClientRect();out[s]=[...par.querySelectorAll(sel)].map(e=>{const q=e.getBoundingClientRect();return[txt(e).replace(/^.*P /,'').trim(),...(e.style.top&&sel==='.g61-dot'?[Math.round(parseFloat(e.style.left)),Math.round(parseFloat(e.style.top))]:[Math.round((q.x+q.width/2-Q.x)/Q.width*100),Math.round((q.y+q.height/2-Q.y)/Q.height*100)])]})};
  C('#zz-open .d8o-xi','.d8o-m',e=>e.querySelector('small').textContent);C('#zz-g61 .g61-pitch','.g61-dot',e=>e.title);C('#zz-h3 .h3-pitch','g[transform]',e=>e.querySelector('title').textContent);return{out,err}});
 const H={'#zz-open .d8o-xi':0,'#zz-g61 .g61-pitch':1,'#zz-h3 .h3-pitch':1};
 for(const s in H){const a=r.out[s];if(!a||!a.length){console.log(f,s,'MISSING');bad++;continue}const iss=a.filter(([k,x,y])=>{const v=H[s]?y:x;return /L$/.test(k)&&v>=49||/R$/.test(k)&&k!=='GK'&&v<=51}).map(x=>x.join());bad+=iss.length;console.log(f,s,a.length,iss.length?'BAD '+iss.join(' | '):'ok',f==='jacob'?a.map(x=>x[0]+'@'+x[1]+','+x[2]).join(' '):'')}
 if(r.err.length)console.log(f,r.err);if(f==='jacob')await p.screenshot({path:'/tmp/form_sides_direct.png'});await p.close()}));console.log('bad',bad);await b.close()})()
