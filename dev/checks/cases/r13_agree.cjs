// node dev/checks/cases/r13_agree.cjs <live>. Fictional club, isolated loopback pages.
'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const C=path.resolve('dev/checks/cases'),{withCase}=require(path.join(C,'r2_mock.cjs')),fx=require(path.join(C,'r5_fixture.cjs'));
const live=path.resolve(process.argv[2]),skin='claude-classic';
const d=fx.data('mid'), league=d.next[0].opp, friend='밤솔 마을';
d.nextFriendly={date:'2027-11-30',opp:friend,home:false};
d.friendlies=[d.nextFriendly,{date:'2027-11-29',opp:'끝난 경기',gf:1,ga:2,res:'L'}];
d.market.transferBudget='£13.75M';d.market.transferBudgetRaw=13750000;
const me=d.table.find(t=>t.mine);
Object.assign(me,{form:'LLLLL',pos:2,played:11,points:17});
d.status.form='WWWWW';d.status.position=1;
Object.assign(d.recent[0],{res:'D',penWin:true,gf:2,ga:2,league:false,comp:'별빛 컵'});
withCase(live,async({context,ctl,url})=>{
 ctl(fx.control('mid'));
 const ctx=await context({viewport:{width:1456,height:1140}});
 const errors=[];ctx.on('page',p=>p.on('pageerror',e=>errors.push(e.message)));
 try{
  const p=await ctx.newPage();await fx.setup(p,skin);await p.goto(url+'/');await fx.ready(p,skin);
  await p.waitForSelector('.ha-hero .ha-vs');await p.waitForSelector('#v6sidec .v6c-rkl',{state:'attached'});
  const a=await p.evaluate(()=>{
   const text=q=>document.querySelector(q)?.textContent.trim();
   return {nav:text('#v6Next'),head:text('.ha-hero .ha-tm.a'),first:text('.ha-dd'),after:text('.ha-fx .ha-body > div:first-child'),list:text('.ha-fx .ha-body'),task:text('.ha-tasks h4'),
    official:YG.data().next[0].opp,bar:text('.ha-fl'),result:text('#v6sidec .v6c-rkl'),
    title:document.querySelector('#v6sidec .v6c-rkc').title,pk:document.querySelector('.v6c-fm i:last-of-type')?.title,
    rec:text('.v6c-fm small'),cash:text('.v6c-bd .v6c-m b')};
  });
  console.log(JSON.stringify(a));
  const side=await ctx.newPage();await side.goto(url+'/?mini=1&side=1');
  await side.waitForSelector('#view-mini .sd header');
  if(!await side.locator('.sd-n').count()){
   await side.locator('[data-sd="menu"]').click();await side.locator('[data-sd="hand"][data-v="portal"]').click();
  }
  const portal=await side.locator('.sd-n').innerText({timeout:6000});console.log('portal',portal);
  // The first match now lives in the hero. A friendly must not displace
  // the official opponent from the first row of the remaining schedule.
  for(const key of ['nav','head'])assert(a[key].includes(friend),key);
  assert.match(a.first,/11\.30/);assert.match(a.first,/4일 쉼/);
  assert(a.after.includes(league));assert(!a.list.includes(friend));
  if(a.task)assert(a.task.includes(friend));
  assert(portal.includes(friend)); assert.equal(a.official,league);
  assert.match(a.bar,/5연승/);assert.match(a.bar,/15점/);
  assert(a.result.includes('1위')&&a.result.includes('승점 '+d.status.points));assert(!a.title.includes(d.club));
  assert.match(a.title,/12경기/);assert.match(a.pk,/PK승/);assert.match(a.rec,/공식/);
  assert.equal(a.cash,'£13.75M');
  const z=await p.evaluate(()=>{
   const Y=YG,x=structuredClone(Y.data()),out=[];
   const got=()=>out.push(Y.nextAny(x)?.opp||null);
   x.next.unshift({date:'2027-11-26',opp:'지난 공식전'});got();
   x.next.unshift({date:'2027-11-30',opp:'같은 날 공식전'});got();
   x.next=[];x.friendlies=[];x.nextFriendly=null;x.fixtures=[{o:'이미 끝',d:'2027-11-28',gf:1,ga:0},{o:'뒤',d:'2027-12-05'},{o:'앞',d:'2027-12-03'}];got();
   x.fixtures=[];got();return out;
  });
  assert.deepEqual(z,[friend,'같은 날 공식전','앞',null]);assert.deepEqual(errors,[]);
  const {enter}=require(path.join(C,'r5_rooms_test.cjs'));
  const r=await p.evaluate(enter,{k:'comps',room:'match'});
  await p.waitForSelector('#view-comps .md-lgpos');
  assert.match(await p.locator('.md-lgpos').first().innerText(),/남은 16경기/);
  assert.equal(r.actual,'comps');
  console.log('PASS upcoming, league, cup and transfer budget');
 }finally{await ctx.close();}
},{data:d,timeout:80000}).catch(e=>{console.error(e);process.exitCode=1;});
