// my-tac-v1: FM 전술 → 전술 › 내 전술 피치 점검. formations.py 의 20가지 라인업을 FM 이 보내는 전술(/api/tactics/mine)로 만들어
//   겹침 · 왼쪽/오른쪽 뒤집힘 · 피치 밖 · GK 맨 아래 · 선수 수를 1203/1536/1920 폭에서 본다.
// 쓰는 법: node dev/checks/cases/tl_fm_test.js <live 폴더> [MOCK_LIVE=선수 능력치가 있는 live json]
const { chromium } = require('playwright'); const cp=require('child_process'),fs=require('fs'),path=require('path'),os=require('os');
const LIVE=path.resolve(process.argv[2]||'basic/SeasonRecap/live'), PORT=+(process.argv[3]||27463), ROOT=path.resolve(__dirname,'../../..'), RUN=fs.mkdtempSync(path.join(os.tmpdir(),'fx-'));
const FIX=JSON.parse(cp.execFileSync('python3',['-c',"import sys,json,importlib.util;sys.argv=['x'];s=importlib.util.spec_from_file_location('f','dev/checks/formations.py');m=importlib.util.module_from_spec(s);s.loader.exec_module(m);print(json.dumps({k:{'form':f,'pos':[x.get('pos') or x.get('position') for x in lu],'names':[x.get('name') for x in lu]} for k,(f,lu) in m.FIX.items()}))"],{cwd:ROOT}).toString()); // Fable 12-12: odd payloads too — two men on one spot (→ nearest lab shape), positions FM words can't be parsed from, no GK
FIX.bitsV3={form:'4-2-2-2',pos:['1','4','2097168','1048592','8','256','2097280','1048704','512','2113536','1064960'],names:[]};   // PC v3 Venezia: FM's bit masks (4-2-2-2 DM out of possession)
FIX.dupSpot={form:'4-4-2',pos:['GK','DR','DCR','DCL','DL','MR','MCR','MCR','ML','STCR'],names:[]};
FIX.junkPos={form:'5-2-1-2',pos:['골키퍼','?','3','x','','DC','MC','MC','AMC','STC','STC'],names:[]};
// fm-spot-v1 (jacob 12-13 6.0.18: 채널 미드필더 drawn on the DM line): FM's in-possession and out-of-possession spots differ —
//   each man must stand at his in-possession spot (the role FM names is that one), out of possession is where ▶ takes him
FIX.chm4411={form:'임의',oform:'4-4-1-1',pos:['1','4','2097168','1048592','8','4096','1048704','1024','8192','2048','16384'],opos:['1','4','2097168','1048592','8','512','1048704','2097280','8192','256','16384'],names:['Aznar','Neufville','Baldwin','Sanderson','Touray','Monga','Devlin','Cartwright','Detourbet','Pointon','Swan'],roles:['골키퍼','풀백','센터백','센터백','풀백','와이드 포워드','수비형 미드필더','채널 미드필더','프리 롤','윙어','센터 포워드'],want:/ DM CM /};
FIX.bfd325={form:'3-2-5',oform:'4-4-1-1',pos:['GK','WBL','DCL','DCR','WBR','DMCL','DMCR','AMC','AML','AMR','STC'],opos:['GK','DL','DCL','DCR','DR','MCL','MCR','AMC','ML','MR','STC'],names:['Walker','Kelly','Baldwin','Platt','Byrne','Sarcevic','Gillesphey','Pointon','Neufville','Cook','Kavanagh'],roles:['골키퍼','윙백 (공격 시)','볼 플레잉 센터백','센터백','윙백 (공격 시)','하프백','딥라잉 플레이메이커','전진형 플레이메이커','인사이드 포워드','와이드 포워드','채널 포워드'],want:/LWB CB CB RWB DM DM/};
FIX.wb541={form:'3-4-3',oform:'5-4-1',pos:['GK','DCL','DC','DCR','WBL','WBR','MCL','MCR','AML','AMR','STC'],opos:['GK','DCL','DC','DCR','DL','DR','MCL','MCR','ML','MR','STC'],names:[],roles:[]};
FIX.noGK={form:'4-4-2',pos:['DR','DCR','DCL','DL','MR','MCR','MCL','ML','STCR','STCL','AMC'],names:[]};
const W=(process.env.W||'1203,1536,1920').split(',').map(Number);
fs.writeFileSync(path.join(RUN,'ctl.json'),JSON.stringify({mode:'idle',t0:Date.now()/1000,date:'2027-10-20'}));
const RK={GK:'골키퍼',D:'센터백',WB:'윙백',DM:'수비형 미드필더',M:'중앙 미드필더',AM:'공격형 미드필더',ST:'센터 포워드'};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const srv=cp.spawn('python3',[path.join(ROOT,'dev/perf/mock/srv.py'),String(PORT),LIVE,RUN],{stdio:'ignore',env:Object.assign({},process.env,{MOCK_LIVE:process.env.MOCK_LIVE||path.join(ROOT,'dev/tmp/live_keep.json')})});
for(let i=0;i<40;i++){try{if((await fetch('http://127.0.0.1:'+PORT+'/api/version')).ok)break;}catch(e){}await sleep(250);}
const b=await chromium.launch(); let bad=0, rep=[];
for(const k of Object.keys(FIX)){ const f=FIX[k]; if(!f.pos.length){continue;}
 const men=f.pos.map((p,i)=>({i,name:f.names[i]||'',ipPos:p,ipRole:'',oopPos:(f.opos||f.pos)[i],oopRole:'',roleName:(f.roles||[])[i]||''}));
 fs.writeFileSync(path.join(RUN,'tac_mine.json'),JSON.stringify({ok:true,at:'2027-10-20',name:'FX '+k,slot:0,slots:['FX '+k,null,null],ip:f.form,oop:f.oform||f.form,mentality:'Balanced',ti:{},men,fam:null}));
 for(const w of W){
  const p=await b.newPage({viewport:{width:w,height:900}}); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
  await p.addInitScript(()=>{localStorage.setItem('yagobi.v6','1');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.tl.pg','mine');});
  await p.goto('http://127.0.0.1:'+PORT+'/');
  await p.waitForFunction(()=>window.YG&&YG.state&&YG.state.data&&YG.navGo&&(YG.state.data.squad||[]).some(x=>x.attrs),null,{timeout:60000}).catch(()=>{});
  await sleep(2500);
  for(let i=0;i<20;i++){await p.evaluate(()=>YG.navGo('tactic'));await sleep(500); if(await p.evaluate(()=>!!document.querySelector('#view-tactic .tm-head h2')&&/FX/.test(document.querySelector('#view-tactic .tm-head h2').innerText)))break; await sleep(800);}
  await sleep(300);
  const r=await p.evaluate(()=>{const g=document.querySelector('#view-tactic .tl-pitch'); if(!g) return {err:'no pitch'}; const gr=g.getBoundingClientRect(),cx=gr.left+gr.width/2;
   const N=[...g.querySelectorAll('.tl-node')].map(n=>({t:n.querySelector('.tl-dot b').innerText,r:n.getBoundingClientRect(),n:n.innerText.replace(/\s+/g,' ')}));
   const is=[]; for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const a=N[i].r,c=N[j].r,ix=Math.max(0,Math.min(a.right,c.right)-Math.max(a.left,c.left)),iy=Math.max(0,Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)),sm=Math.min(a.width*a.height,c.width*c.height); if(sm&&ix*iy/sm>.2)is.push('겹침 '+N[i].t+'↔'+N[j].t+' '+Math.round(ix*iy/sm*100)+'%');}
   N.forEach(x=>{const m=x.r.left+x.r.width/2; if(/^(L|LB|LWB|LM|LW)$/.test(x.t)&&m>cx+8)is.push('왼쪽이 오른쪽 '+x.t); if(/^(R|RB|RWB|RM|RW)$/.test(x.t)&&m<cx-8)is.push('오른쪽이 왼쪽 '+x.t); if(x.r.left<gr.left-3||x.r.right>gr.right+3||x.r.top<gr.top-3||x.r.bottom>gr.bottom+3)is.push('피치 밖 '+x.t);});
   const gk=N.filter(x=>x.t==='GK'); if(gk.length!==1)is.push('GK '+gk.length); else {const ys=N.map(x=>x.r.top); if(gk[0].r.top<Math.max(...ys)-6)is.push('GK 맨 아래 아님');}
   return {cap:(document.querySelector('#view-tactic .tl-pcap')||{}).innerText||'',n:N.length,labs:N.map(x=>x.t).join(' '),is,h2:document.querySelector('#view-tactic .tm-head h2').innerText,form:(document.querySelector('.tl-pbar [data-tlmode=base] small')||{}).innerText};});
  if(errs.length) r.errs=errs.slice(0,2);
  if(f.want&&!r.err&&!f.want.test(' '+r.labs+' ')) (r.is=r.is||[]).push('자리 배지 다름 (기대 '+f.want+')');   // 채널 미드필더 = CM, not a 2nd DM
  if(w===1536&&process.env.TL_SHOTS) await p.screenshot({path:path.join(process.env.TL_SHOTS,k+'.png'),clip:await p.evaluate(()=>{const r=document.querySelector('#view-tactic .tl-pitch').getBoundingClientRect();return {x:r.left,y:r.top+scrollY,width:r.width,height:r.height}}).catch(()=>undefined),fullPage:true}).catch(()=>{});
  if(f.opos&&!r.err){ await p.click('#view-tactic .tl-pbar [data-tlmode=oop]').catch(()=>{}); await sleep(900);
   const o=await p.evaluate(()=>{const g=document.querySelector('#view-tactic .tl-pitch'),N=[...g.querySelectorAll('.tl-node')].map(n=>({t:n.querySelector('.tl-dot b').innerText,r:n.getBoundingClientRect()})),is=[];
    for(let i=0;i<N.length;i++)for(let j=i+1;j<N.length;j++){const a=N[i].r,c=N[j].r,ix=Math.max(0,Math.min(a.right,c.right)-Math.max(a.left,c.left)),iy=Math.max(0,Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)),sm=Math.min(a.width*a.height,c.width*c.height); if(sm&&ix*iy/sm>.35)is.push('수비때 겹침 '+N[i].t+'↔'+N[j].t);} return {is,form:(document.querySelector('.tl-pbar [data-tlmode=oop] small')||{}).innerText,facts:(document.querySelector('#view-tactic .tm-facts')||{}).innerText};});
   r.is=(r.is||[]).concat(o.is); r.form+=' / 수비 '+o.form+' · '+String(o.facts||'').replace(/\s+/g,' '); }
  const odd=/^(dupSpot|junkPos|noGK)$/.test(k), want=f.pos.length; if(r.err||(r.is&&r.is.length)||r.errs||(!odd&&r.n!==Math.min(11,want))||(odd&&!/가장 비슷한 모양|야고비 계획/.test(r.cap||''))) bad++;
  rep.push(k+' '+w+' n='+r.n+'/'+want+' form='+r.form+' '+(r.err||'')+' '+(r.is||[]).join('; ')+(r.errs?' ERR '+r.errs.join('|'):'')+' ['+r.labs+']'+(odd?' · '+String(r.cap).slice(0,70):''));
  await p.close();
 }}
console.log(rep.join('\n')); console.log('문제',bad); await b.close(); srv.kill(); process.exit(bad?1:0);})();
