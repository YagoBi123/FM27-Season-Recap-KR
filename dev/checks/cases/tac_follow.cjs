// tac-follow-v1: 내 전술 follows a tactic slot changed in FM.   node dev/checks/cases/tac_follow.cjs <live>
const path=require('path'),assert=require('assert');const {withCase}=require('./r2_mock.cjs'),fx=require('./r5_fixture.cjs');
const d=fx.data('mid'),P=[1,4,2097168,1048592,8,128,2098176,1049600,2048,4096,16384];
for(const m of d.squad)m.attrs=Object.assign({Finishing:12,Passing:13,Tackling:11,Pace:12,Vision:12,Heading:11,Stamina:13,Positioning:12,Marking:12,Decisions:12,Technique:12,Reflexes:10},m.attrs||{});
const tac=(slot,name,at)=>({ok:true,at:d.gameDate.slice(0,10),readAt:at,name,slot,slotName:name,slots:['첫 전술','둘째 전술','셋째 전술'],ip:'4-3-3',oop:'4-1-4-1',ti:{},men:P.map((p,i)=>({i,name:(d.squad[i]||{}).name||'선수 '+i,ipPos:String(p),oopPos:String(p),ipRole:'',oopRole:''}))});
withCase(path.resolve(process.argv[2]),async({context,ctl,url})=>{ctl(fx.control('mid'));
  const c=await context({viewport:{width:1456,height:900}}),p=await c.newPage();let now=tac(3,'셋째 전술','2027-01-02T01:00:00Z'),posts=0,fm=null;
  await p.route(/\/api\/tactics\/mine/,r=>{if(r.request().method()==='POST'){posts++;if(fm)now=fm;return r.fulfill({contentType:'application/json',body:'{"ok":true}'});}r.fulfill({contentType:'application/json',body:JSON.stringify(now)});});
  await fx.setup(p,'claude-epl');await p.addInitScript(()=>{const real=Date.now.bind(Date);window.__skip=0;Date.now=()=>real()+window.__skip;localStorage.setItem('yagobi.tl.pg','mine');});
  await p.goto(url+'/');await fx.ready(p,'claude-epl');await p.evaluate(()=>YG.navGo('tactic'));await p.waitForFunction(()=>/셋째 전술/.test((document.querySelector('#view-tactic')||{}).textContent||''),null,{timeout:20000});
  const head=()=>p.evaluate(()=>[...document.querySelectorAll('#view-tactic .on,#view-tactic b,#view-tactic h3')].map(e=>e.textContent).join('|'));
  const was=posts;fm=tac(1,'첫 전술','2027-01-02T01:05:00Z');
  await p.evaluate(()=>dispatchEvent(new Event('focus')));await p.waitForTimeout(400);assert.equal(posts,was,'not twice in one minute');
  await p.evaluate(()=>{window.__skip=61000;dispatchEvent(new Event('focus'));});await p.waitForTimeout(400);assert(posts>was,'asks when the manager comes back');
  await p.waitForFunction(()=>{const e=[...document.querySelectorAll('#view-tactic button')].find(b=>/쓰는 중/.test(b.textContent));return e&&/첫 전술/.test(e.textContent);},null,{timeout:14000});
  await p.evaluate(()=>{YG.navGo('now');window.__skip=200000;});await p.waitForTimeout(1200);const n=posts;await p.evaluate(()=>{window.__skip=400000;dispatchEvent(new Event('focus'));});await p.waitForTimeout(400);
  assert(posts-n<=1);console.log('PASS tac_follow',posts);await c.close();},{data:d,timeout:60000});
