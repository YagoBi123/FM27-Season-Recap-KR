// tlx-v1 (12-15): 선수단 › 전술 › 바꿔 보기 › ✏️ 편집 · ⚖️ 두 전술 비교 — 실제 앱(목업 서버)에서 그려 보고 겹침·가로 스크롤·오류를 본다.
// 쓰는 법: node dev/checks/cases/tlxui_test.js [live 폴더] [port]   (SHOT=폴더 → 화면 사진)
const { chromium } = require('playwright'); const cp=require('child_process'),fs=require('fs'),path=require('path'),os=require('os');
const ROOT=path.resolve(__dirname,'../../..'), LIVE=path.resolve(process.argv[2]||'ai/SeasonRecapAI/live'), PORT=+(process.argv[3]||27471), RUN=fs.mkdtempSync(path.join(os.tmpdir(),'tlx-'));
// This scenario needs a specific synthetic squad and no imported save.
const base12=require('./r2_mock.cjs').fixture();
const fields12='Acceleration AerialReach Aggression Agility Anticipation Balance Bravery CommandOfArea Communication Composure Concentration Crossing Decisions Dribbling Finishing FirstTouch Flair Handling Heading JumpingReach Kicking LongShots Marking Movement OneOnOnes Pace Passing Positioning Reflexes RushingOut Stamina Strength Tackling Teamwork Technique Throwing Vision WorkRate'.split(' ');
base12.squad.forEach((p,i)=>{
  p.attrs=Object.fromEntries(fields12.map((k,j)=>[k,9+(i*3+j*5)%9]));
  p.injured=false;
});
// The mock lineup otherwise has two strikers. The tested fallback has one.
base12.lineup[8].pos='AM (R)';
base12.formation='4-2-3-1';
const file12=path.join(RUN,'club12.json');
fs.writeFileSync(file12,JSON.stringify(base12),{flag:'wx'});
fs.writeFileSync(path.join(RUN,'ctl.json'),JSON.stringify({mode:'idle',t0:Date.now()/1000,date:'2027-12-14'}));
{const j=JSON.parse(fs.readFileSync(path.join(__dirname,'tac_mine_bradford.json'),'utf8'));j.ti.CrossingStyle=542589235;j.ti.Dribbling=1313559094;fs.writeFileSync(path.join(RUN,'tac_mine.json'),JSON.stringify(j));}   // PC 229: FM option ids we can't name yet must never show as numbers
const sleep=ms=>new Promise(r=>setTimeout(r,ms)), SHOT=process.env.SHOT||'';
const overlap=()=>{const out=[];document.querySelectorAll('.tlx-pitch').forEach(g=>{const P=[...g.querySelectorAll('.tlx-p')].map(n=>[...n.querySelectorAll('i.d,b,em')].filter(x=>x.offsetParent).map(x=>x.getBoundingClientRect()));for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)for(const a of P[i])for(const c of P[j]){const ix=Math.min(a.right,c.right)-Math.max(a.left,c.left),iy=Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top);if(ix>2&&iy>2)out.push(i+'-'+j);}});return out;};
(async()=>{const srv=cp.spawn('python3',[path.join(ROOT,'dev/perf/mock/srv.py'),String(PORT),LIVE,RUN],{stdio:'ignore',env:Object.assign({},process.env,{MOCK_LIVE:file12})});
for(let i=0;i<40;i++){try{if((await fetch('http://127.0.0.1:'+PORT+'/api/version')).ok)break;}catch(e){}await sleep(250);}
const b=await chromium.launch(); let bad=0;
for(const w of (process.env.W||'1203,1536,1920').split(',').map(Number)){
 const p=await b.newPage({viewport:{width:w,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
 await p.addInitScript(()=>{localStorage.setItem('yagobi.v6','1');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.tl.pg','tune');localStorage.setItem('yagobi.tl.sub','edit');});
 await p.goto('http://127.0.0.1:'+PORT+'/');
 await p.waitForFunction(()=>window.YG&&YG.state&&YG.state.data&&YG.navGo,null,{timeout:60000}).catch(()=>{});
 await sleep(2000);
 await p.evaluate(()=>YG.navGo('tactic'));
 await p.waitForSelector('#view-tactic [data-tlpg="tune"]');
 await p.evaluate(()=>document.querySelector('#view-tactic [data-tlpg="tune"]').click());
 await p.waitForSelector('#view-tactic [data-tlsub="edit"]');
 await p.evaluate(()=>document.querySelector('#view-tactic [data-tlsub="edit"]').click());
 for(let i=0;i<20;i++){await p.evaluate(()=>YG.navGo('tactic'));await sleep(500); if(await p.evaluate(()=>!!document.querySelector('#view-tactic .tlx')&&/Aznar|Swan/.test(document.querySelector('#view-tactic .tlx').innerText)))break;}
 const r={w}; r.edit=await p.evaluate(()=>{const x=document.querySelector('#view-tactic .tlx'); return x?{n:x.querySelectorAll('.tlx-p').length,ti:x.querySelectorAll('.tlx-ti').length,sum:x.querySelector('.tlx-sum').innerText.replace(/\s+/g,' '),save:!!x.querySelector('[data-tlxa=saveE]'),raw:[...x.querySelectorAll('.tlx-ti select,.tlx-ti b')].map(e=>e.value||e.innerText).filter(v=>/^\d{5,}$/.test(v)),meta:!!x.querySelector('[data-tlxa=toMeta]')}:null;});
 if(!r.edit){console.log(w,'no edit',errs);bad++;await p.close();continue;}
 r.ov1=await p.evaluate(overlap);
 // role change: first DM spot
 const k=await p.evaluate(()=>{const s=[...document.querySelectorAll('[data-tlxs]')].find(n=>/^DM/.test(n.getAttribute('data-tlxs')))||document.querySelectorAll('[data-tlxs]')[5];return s.getAttribute('data-tlxs');});
 await p.click('[data-tlxs="'+k+'"]'); await sleep(100);
 if(SHOT&&w===1536)await p.screenshot({path:SHOT+'/edit-pop.png'});
 const opt=await p.evaluate(()=>[...document.querySelectorAll('.tlx-pop [data-tlxrole]')].filter(b=>!b.classList.contains('now')).map(b=>b.getAttribute('data-tlxrole'))[0]);
 if(opt)await p.click('[data-tlxrole="'+opt+'"]'); await sleep(100);
 const sel=await p.evaluate(()=>{const s=document.querySelector('select[data-tlxti]');const o=[...s.options].find(o=>!o.selected);return [s.getAttribute('data-tlxti'),o&&o.value];});
 await p.selectOption('select[data-tlxti="'+sel[0]+'"]',sel[1]); await sleep(100);
 r.after=await p.evaluate(()=>document.querySelector('.tlx-sum').innerText.replace(/\s+/g,' '));
 await p.click('[data-tlxa="tiAll"]').catch(()=>{}); await sleep(100); r.tiAll=await p.evaluate(()=>document.querySelectorAll('.tlx-ti').length);
 await p.click('[data-tlxa="tiAll"]').catch(()=>{});
 await p.keyboard.press('Control+z'); await sleep(100); r.undo=await p.evaluate(()=>document.querySelector('.tlx-sum b').innerText);
 r.sw1=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
 if(SHOT)await p.screenshot({path:SHOT+'/edit-'+w+'.png',fullPage:true});
 await p.click('[data-tlxa="keepB"]'); await sleep(100); r.msg=await p.evaluate(()=>(document.querySelector('.tlx-msg')||{}).innerText);
 await p.click('[data-tlxa="toCmp"]'); await sleep(800);
 r.cmp=await p.evaluate(()=>{const x=document.querySelector('#view-tactic .tlx-cmp'); return x?{rows:x.querySelectorAll('.tlx-dr').length,h:x.querySelector('.tlx-mid h3').innerText,say:(x.querySelector('.tlx-say')||{}).innerText,opts:x.querySelectorAll('select[data-tlxpick] option').length/2}:null;});
 r.ov2=await p.evaluate(overlap);
 const lib=await p.evaluate(()=>[...document.querySelectorAll('select[data-tlxpick="B"] option')].map(o=>o.value).find(v=>/^lib:433/.test(v)));
 if(lib){await p.selectOption('select[data-tlxpick="B"]',lib);await sleep(150);r.cmpLib=await p.evaluate(()=>({rows:document.querySelectorAll('.tlx-dr').length,names:[...document.querySelectorAll('.tlx-cmp .tlx-c:last-child .tlx-p b')].map(b=>b.innerText).join(',')}));}
 r.ov3=await p.evaluate(overlap);
 await p.click('[data-tlxa="score"]'); await sleep(4000); r.score=await p.evaluate(()=>[...document.querySelectorAll('.tlx-mm')].map(x=>x.innerText.replace(/\s+/g,' ')).filter(t=>/2D/.test(t)).join(' | '));
 r.sw2=await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
 if(SHOT)await p.screenshot({path:SHOT+'/cmp-'+w+'.png',fullPage:true});
 await p.click('[data-tlsub="edit"]'); await p.waitForSelector('[data-tlxa="toMeta"]',{timeout:8000}).catch(()=>{});
 await p.click('[data-tlxa="toMeta"]').catch(()=>{}); await sleep(800);
 r.meta=await p.evaluate(()=>{const v=document.getElementById('view-tactic');return !!v.querySelector('.tl-mver')&&/FM 27\.2/.test(v.innerText);});
 if(errs.length)r.errs=errs.slice(0,3);
 const ok=r.meta&&!errs.length&&!r.edit.raw.length&&r.edit.meta&&!r.ov1.length&&!r.ov2.length&&!(r.ov3||[]).length&&!r.sw1&&!r.sw2&&r.cmp&&r.cmp.rows>0;
 if(!ok)bad++; console.log(JSON.stringify(r));
 await p.close();}
await b.close(); srv.kill(); console.log('bad',bad); process.exit(bad?1:0);})();
