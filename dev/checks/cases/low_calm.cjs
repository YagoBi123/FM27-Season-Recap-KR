// node dev/checks/cases/low_calm.cjs <live> [png folder]. Made-up clubs only.
// Three days before a match tired men are one calm line under the injured; on the day they are urgent again. Rest days on
// every theme home, the table's match count, and the colour key of 참가 대회.
'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),fs=require('node:fs');
const {withCase}=require('./r2_mock.cjs'),fx=require('./r5_fixture.cjs');
const live=path.resolve(process.argv[2]),shots=process.argv[3],d=fx.data('mid');
d.lineup=d.squad.slice(0,11);
d.squad.forEach((p,i)=>{p.cond=i>0&&i<10?58+i:97;p.injured=i===0;p.starts=i<11?10:0;p.morale='Good';});
d.injuries=[{player:d.squad[0].name,playerId:d.squad[0].id,what:'발목',duration:'3주',days:21}];
d.table.forEach(r=>{if(!r.mine)r.played=(r.played||0)+1;});
const add=(s,n)=>{const t=new Date(s+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10);};
const day=String(d.gameDate).slice(0,10),at=n=>({next:[{...d.next[0],date:add(day,n)},...d.next.slice(1)]});
const themes=fs.readdirSync(live).map(f=>/^mod-(claude-\w+)\.js$/.exec(f)?.[1]).filter(Boolean);
withCase(live,async({context,ctl,url})=>{
  const errors=[];
  async function home(skin,n,w,fn){
    ctl({...fx.control('mid'),patch:{nextFriendly:null,friendlies:[],fixtures:[],...at(n)}});
    const ctx=await context({viewport:{width:w,height:w>2000?1390:900}}),p=await ctx.newPage();
    p.on('pageerror',e=>errors.push(skin+': '+e.message));
    try{
      await fx.setup(p,skin);await p.goto(url+'/');await fx.ready(p,skin);await p.evaluate(()=>YG.navGo('now'));
      await p.waitForFunction(()=>/컨디션 낮음/.test(document.querySelector('#view-now')?.textContent||''),null,{timeout:15000});
      if(shots)await p.screenshot({path:path.join(shots,skin+'-'+n+'-'+w+'.png')});
      return await p.evaluate(fn||(()=>document.querySelector('#view-now').textContent));
    }finally{await ctx.close();}
  }
  const list=()=>({li:[...document.querySelectorAll('#view-now .ix-td ul:first-of-type > li')].map(x=>x.innerText.replace(/\s+/g,' ')),hero:document.querySelector('.ix-hero').innerText,tb:document.querySelector('.ix-tb h2, .ix-tb header').innerText});
  const calm=await home('claude-isle',3,2203,list);
  assert.match(calm.li[0],/^급함 .*부상/);
  const low=calm.li.filter(t=>/컨디션 낮음/.test(t));
  assert.equal(low.length,1,JSON.stringify(calm));assert.match(low[0],/^확인 컨디션 낮음 9명 .*외 6명/);
  assert.match(calm.hero,/\d+일 쉼, 상대 세기 [1-5]\/5/);assert.match(calm.tb,/우리 \d+경기/);
  const today=await home('claude-isle',0,1280,list);
  assert(today.li.some(t=>/^급함 컨디션 낮음 9명/.test(t)),JSON.stringify(today));
  for(const s of themes)for(const w of shots?[1280,2203]:[1456]){
    const t=await home(s,3,w);
    assert.match(t,/\d+일 쉼/,s);assert.match(t,/컨디션 낮음 9명/,s);
  }
  const ctx=await context({viewport:{width:1456,height:940}}),p=await ctx.newPage();
  await fx.setup(p,'claude-classic');await p.goto(url+'/');await fx.ready(p,'claude-classic');
  await p.evaluate(()=>new Promise((ok,no)=>{const s=document.createElement('script');s.src='/mod-comphub.js';s.onload=ok;s.onerror=no;if(YG.mods.comphub)ok();else document.head.append(s);}));
  const keys=await p.evaluate(()=>[['up','up','','','','up'],['champion','europe','europe','','',''],['champion','up','playoff','playoff','','']].map(Z=>{
    const d=structuredClone(YG.data());d.table.forEach((r,i)=>{r.zone=Z[i]||'';r.pos=i+1;});
    YG.mods.comphub.paint(d);return [...document.querySelectorAll('.ch-zl > span')].map(x=>x.textContent);}));
  assert.deepEqual(keys,[['승격 1–2, 6위'],['우승 1위','유럽 대항전 2–3위'],['우승 · 승격 1–2위','플레이오프 3–4위']]);
  assert.deepEqual(errors,[]);
  console.log('PASS '+themes.length+' theme homes: injured first, one calm line for tired men, rest days, our match count, colour key');
},{data:d,timeout:280000}).catch(e=>{console.error(e);process.exitCode=1;});
