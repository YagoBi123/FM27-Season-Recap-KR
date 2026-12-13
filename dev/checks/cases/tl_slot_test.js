// tl-slotv-v1 (jacob 12-13) check:
// usage: node dev/checks/cases/tl_slot_test.js <live dir> [port]   (MOCK_LIVE = dev/tmp/live_keep.json)
// read slot 1 → read slot 2 (FM switched) → click chip 1 = slot 1's kept read, chip 3 not clickable, unread chip says so
const { chromium } = require('playwright'); const cp=require('child_process'),fs=require('fs'),path=require('path'),os=require('os');
const LIVE=path.resolve(process.argv[2]||'basic/SeasonRecap/live'), PORT=+(process.argv[3]||27464), ROOT=path.resolve(__dirname,'../../..'), RUN=fs.mkdtempSync(path.join(os.tmpdir(),'sl-'));
fs.writeFileSync(path.join(RUN,'ctl.json'),JSON.stringify({mode:'idle',t0:Date.now()/1000,date:'2027-10-20'}));
const base={"ok": true, "at": "2028-10-27", "via": "TacA", "name": "4-2-3-1 빠른 역습", "slot": 1, "slots": ["4-3-3 압박 점유", "4-2-3-1 빠른 역습", ""], "ip": "3-2-5", "oop": "4-4-1-1", "mentality": "균형", "style": "역습", "ti": {"BuildUpStrategy": "2", "PassingDirectness": "3", "Tempo": "4", "TacticWidth": "1", "Patience": "3", "CrossingStyle": "1", "ShotsFromDistance": "1", "DefensiveTransition": "1", "AttackingTransition": "1", "GoalkeeperDistributionSpeed": "2", "LineOfEngagement": "2", "DefensiveLine": "2", "PressingTrigger": "3", "Tackling": "2", "CrossEngagement": "2"}, "men": [{"i": 0, "name": "Sam Walker", "ipPos": "GK", "ipRole": "노넌센스 키퍼", "oopPos": "GK", "oopRole": "골키퍼"}, {"i": 1, "name": "Ciaran Kelly", "ipPos": "WBL", "ipRole": "윙백 (공격 시)", "oopPos": "DL", "oopRole": "홀딩 풀백"}, {"i": 2, "name": "Aden Baldwin", "ipPos": "DCL", "ipRole": "볼 플레잉 센터백", "oopPos": "DCL", "oopRole": "커버링 센터백"}, {"i": 3, "name": "Matty Platt", "ipPos": "DCR", "ipRole": "노넌센스 센터백", "oopPos": "DCR", "oopRole": "스토핑 센터백"}, {"i": 4, "name": "Neill Byrne", "ipPos": "WBR", "ipRole": "윙백 (공격 시)", "oopPos": "DR", "oopRole": "풀백"}, {"i": 5, "name": "Antoni Sarcevic", "ipPos": "DMCL", "ipRole": "하프백", "oopPos": "MCL", "oopRole": "드로핑 수비형 미드필더"}, {"i": 6, "name": "Macaulay Gillesphey", "ipPos": "DMCR", "ipRole": "딥라잉 플레이메이커", "oopPos": "MCR", "oopRole": "스크리닝 수비형 미드필더"}, {"i": 7, "name": "Bobby Pointon", "ipPos": "AMC", "ipRole": "어드밴스드 플레이메이커", "oopPos": "AMC", "oopRole": "센트럴 아웃렛 공격형 미드필더"}, {"i": 8, "name": "Josh Neufville", "ipPos": "AML", "ipRole": "인사이드 포워드", "oopPos": "ML", "oopRole": "트래킹 윙어"}, {"i": 9, "name": "Andy Cook", "ipPos": "AMR", "ipRole": "와이드 포워드", "oopPos": "MR", "oopRole": "와이드 아웃렛 윙어"}, {"i": 10, "name": "Calum Kavanagh", "ipPos": "STC", "ipRole": "채널 포워드", "oopPos": "STC", "oopRole": "센트럴 아웃렛 센터 포워드"}], "fam": {"overall": 78, "areas": {"InPossessionShape": 88, "OutOfPossessionShape": 81, "LineOfEngagement": 74, "PressingTrap": 52, "BuildUpStrategy": 79}}};
const A=Object.assign({},base,{name:'야고비',slot:0,slots:['야고비','야고비 4-2-3-1',''],at:'2028-10-20'});
const B=Object.assign({},base,{name:'야고비 4-2-3-1',slot:1,slots:['야고비','야고비 4-2-3-1',''],ip:'4-2-3-1',oop:'4-4-1-1',at:'2028-10-27'});
const sleep=ms=>new Promise(r=>setTimeout(r,ms)); const out=[]; let bad=0; const ok=(c,m)=>{out.push((c?'✓ ':'✗ ')+m); if(!c)bad++;};
(async()=>{const srv=cp.spawn('python3',[path.join(ROOT,'dev/perf/mock/srv.py'),String(PORT),LIVE,RUN],{stdio:'ignore',env:Object.assign({},process.env,{MOCK_LIVE:process.env.MOCK_LIVE||path.join(ROOT,'dev/tmp/live_keep.json')})});
for(let i=0;i<40;i++){try{if((await fetch('http://127.0.0.1:'+PORT+'/api/version')).ok)break;}catch(e){}await sleep(250);}
fs.writeFileSync(path.join(RUN,'tac_mine.json'),JSON.stringify(A));
const b=await chromium.launch(); const p=await b.newPage({viewport:{width:+(process.env.W||1536),height:1000}}); const errs=[]; p.on('pageerror',e=>errs.push(String(e)));
await p.addInitScript(()=>{localStorage.setItem('yagobi.v6','1');localStorage.setItem('yagobi.v6.tour','1');localStorage.setItem('yagobi.tl.pg','mine');});
await p.goto('http://127.0.0.1:'+PORT+'/');
await p.waitForFunction(()=>window.YG&&YG.state&&YG.state.data&&YG.navGo&&(YG.state.data.squad||[]).some(x=>x.attrs),null,{timeout:60000}).catch(()=>{});
await sleep(2000); const h2=()=>p.evaluate(()=>{const h=document.querySelector('#view-tactic .tm-head h2');return h?h.innerText:''});
for(let i=0;i<20;i++){await p.evaluate(()=>YG.navGo('tactic'));await sleep(700); if((await h2())==='야고비')break;}
ok((await h2())==='야고비','slot 1 read: '+await h2());
const chips=()=>p.evaluate(()=>[...document.querySelectorAll('#view-tactic .tm-slot')].map(x=>x.tagName[0]+':'+x.innerText.replace(/\s+/g,' ')));
let c=await chips(); out.push('  '+c.join(' | ')); ok(/2번 칸 · 아직 못 읽음/.test(c[1])&&c[2].startsWith('D:'),'unread chip 2 says so, empty 3 not a button');
await p.click('#view-tactic [data-tlslotv="1"]'); await sleep(500);
ok(/2번 칸은 아직 못 읽었어요/.test(await p.evaluate(()=>document.querySelector('#view-tactic .tm-src').innerText)),'click unread → note, still slot 1 shown: '+await h2());
// FM switched to slot 2
fs.writeFileSync(path.join(RUN,'tac_mine.json'),JSON.stringify(B)); await p.evaluate(()=>{YG.navGo('now');}); await sleep(5600); for(let i=0;i<15;i++){await p.evaluate(()=>YG.navGo('tactic'));await sleep(900); if((await h2())==='야고비 4-2-3-1')break;}
ok((await h2())==='야고비 4-2-3-1','slot 2 now in use: '+await h2());
c=await chips(); out.push('  '+c.join(' | ')); ok(/1번 칸/.test(c[0])&&!/못 읽음/.test(c[0])&&/쓰는 중/.test(c[1]),'chip 1 readable, chip 2 in use');
await p.click('#view-tactic [data-tlslotv="0"]'); await sleep(600);
ok((await h2())==='야고비','chip 1 shows slot 1 kept read: '+await h2());
const src=await p.evaluate(()=>document.querySelector('#view-tactic .tm-src').innerText); out.push('  src: '+src); ok(/1번 칸 · 10\.20에 FM에서 읽어 둔 모습/.test(src),'past line');
await p.mouse.move(5,5); await sleep(300); out.push('  view: '+await p.evaluate(()=>{const x=document.querySelector('#view-tactic .tm-slot');const r=x.getBoundingClientRect(),c=getComputedStyle(x);return r.width+'x'+r.height+' disp='+c.display+' flex='+c.flex+' minw='+c.minWidth+' maxw='+c.maxWidth+' pad='+c.padding+' fs='+c.fontSize+' text='+x.innerText}));
if(process.env.SHOT) await p.screenshot({path:process.env.SHOT,clip:await p.evaluate(()=>{const r=document.querySelector('#view-tactic .tm-head').getBoundingClientRect();return {x:r.left-8,y:r.top+scrollY-8,width:r.width+16,height:r.height+16}})});
await p.click('#view-tactic .tm-src [data-tlslotv]'); await sleep(500); ok((await h2())==='야고비 4-2-3-1','back to slot in use');
ok(!errs.length,'no page errors '+errs.slice(0,2).join('|'));
console.log(out.join('\n')); console.log('문제',bad); await b.close(); srv.kill(); process.exit(bad?1:0);})();
