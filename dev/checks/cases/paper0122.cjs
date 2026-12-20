'use strict';
// Run against dev/livetest/server.py with live_desk8_bfd.json as live.json.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const base=process.env.PAPER_URL||'http://127.0.0.2:28701';
const ed=process.argv[2]||'ai';
const errors=[];
async function start(b){
  const p=await b.newPage({viewport:{width:1920,height:1080},deviceScaleFactor:1});
  p.setDefaultTimeout(15000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.route('**/*',async r=>{
    const url=new URL(r.request().url());
    if(url.origin!==base)return r.abort();
    if(url.pathname==='/api/live'){
      // The Bradford file contains leftover AI articles, injuries and awards for another club.
      const res=await r.fetch(),data=await res.json();
      if(!data.club?.includes('브래드포드'))throw Error('Bradford mock required');
      for (const k of ['ai','paper','stats','extras','clubAwards','achievements','trophyRooms','youth','months'])delete data[k];
      data.ai={edition:ed==='ai'};
      data.injuries=data.injuries.filter(x=>data.squad.some(p=>p.name===x.player));
      data.news=[];
      return r.fulfill({json:data});
    }
    if(ed==='basic'&&url.pathname.startsWith('/api/ai'))return r.fulfill({json:{edition:false,pieces:false,ready:false}});
    return r.continue();
  });
  await p.addInitScript(()=>{
    localStorage.setItem('yagobi.whatsnew','9.9.9');
    localStorage.setItem('yagobi.v6.tour','1');
  });
  await p.goto(base+'/');
  await p.waitForFunction(()=>window.YG?.data()?.recent?.length>0);
  await p.evaluate(async()=>{
    for (const k of ['olcol','oltoon','outlets']) await new Promise(ok=>YG.loadMod(k,ok));
    await document.fonts.ready;
  });
  assert.match(await p.evaluate(()=>YG.data().club),/브래드포드/);
  return p;
}
async function open(p,mode){
  await p.evaluate(mode=>{
    document.querySelector('.ol-ppov .tw-x')?.click();
    const d=YG.data(),g=d.recent[0],S=YG.mcStore(d);
    S.list=S.list.filter(r=>r.date!==g.date);
    delete S.live; delete S.later; delete d.lastMatch;delete d.liveMatch;
    const rec={date:g.date,home:d.club,away:g.opp,mineHome:true,hs:g.gf,as:g.ga,scorers:''};
    if(mode==='thin'){
      const names=d.squad.slice().sort((a,b)=>b.goals-a.goals);
      S.list.unshift(rec);
      S.live={id:[g.date,d.club,g.opp].join('|'),ev:[18,47,83].map((t,i)=>({k:'goal',home:true,t,who:names[i%2].name})),pts:[]};
    }
    localStorage.setItem('yagobi.matches.'+(d.career||d.club),JSON.stringify(S));
    YG.openPaper(d);
  },mode);
  await p.waitForSelector('.ol-ppov .ol-sheet');
  await p.evaluate(()=>document.fonts.ready);
}
async function run(){
  const b=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,args:['--no-proxy-server']});
  try{const p=await start(b);await checks(p);assert.deepEqual(errors,[]);}finally{await b.close();}
}
run().catch(e=>{console.error(e,errors);process.exitCode=1;});

async function evidence(p){
 const late=require('./paper0122_ft.cjs')(ed);
 const result=await p.evaluate(({d,store})=>{
  const Y=YG,O=Y.mods.outlets, saved=Y.mcStore, state=Y.state.mcLiveMem;
  const local=structuredClone(Y.data());
  const g=local.recent[0],rec={date:g.date,home:local.club,away:g.opp,mineHome:true,hs:3,as:1};
  const id=[g.date,rec.home,rec.away].join('|'), [a,b,c]=local.squad.slice().sort((x,y)=>y.goals-x.goals).map(x=>x.name);
  const goal=(who,t,home=true)=>({k:'goal',who,t,home});
  const r={...rec,id,scorers:'',hMen:[],aMen:[],hStats:{TotalShots:12}};
  const s={list:[r]}, f=()=>O.facts(local,0);
  Y.mcStore=()=>s;
  const ok=(v,label)=>{if(!v)throw Error(label);};
  const view=document.createElement('div');
  view.className='ol-ph';document.body.append(view);
  try {
   delete local.lastMatch;delete local.liveMatch;
   O.paper(local,view);
   ok(view.querySelector('.ol-heroscore').textContent.includes('아직'),'unknown names');
   s.later=[{...r,scorers:a+' 18;',hStats:{TotalShots:9,ShotsOnTarget:7},hMen:[{name:b,rating:8}]}];
   s.live={id,ev:[goal(a,18),goal(b,60)],pts:[{t:90,hs:3,as:1,hh:11,ah:6,hp:54}]};
   local.lastMatch={...rec,hInc:[{type:'1',p:a,time:'18'},{type:'1',p:c,time:'90+3'}],aInc:[{type:'goal',p:'원정 9번',time:'42'}]};
   const raw=JSON.stringify(s);
   let x=f();
   ok(x.sc.map(q=>q.n).join('|')===[a,b,c].join('|')&&x.osc[0].m===42&&x.sc[2].x===3,'join and deduplicate');
   ok(x.st.sh===12 && x.st.osh===6 && x.st.sot===7 && x.st.pos===54 && x.rows[0].n===b,'stats, live points and men');
   ok(JSON.stringify(s)===raw,'non-mutating join');
   O.paper(local,view);
   ok(view.querySelector('.ol-heroscore').textContent.includes('90+3′'),'refresh cached issue');
   delete s.later;delete local.lastMatch;s.list=[];
   delete s.live;
   local.liveMatch={match:{...rec,hInc:[{type:'goal',time:'35',p:b},{type:'penalty miss',p:c,time:'75'}]}};
   ok(f().sc.length===1 && f().sc[0].n===b,'live incident');
   delete local.liveMatch;
   g.scorers=a+' 10, 81; 원정 9번 48';
   ok(f().sc.length===2 && f().osc.length===1 && f().multi===a,'recent string and repeat scorer');
   delete g.scorers;
   s.list=[{...rec,hMen:[{name:c,goals:2}],aMen:[]}];
   ok(f().sc.length===2 && f().sc.every(m=>m.m===null),'goals without minutes or ratings');
   s.list=[{...rec,scorers:'원정 9번 57 (og);'}];
   ok(f().og.length===1 && f().sc.length===0,'own goal');
   s.list=[{...rec,away:'다른 구단',scorers:a+' 56'},{...rec,hs:2,scorers:b+' 42'}];
   s.later=[{...r,hs:1,as:3,scorers:c+' 40'}];
   s.live={id,ev:[goal(a,1)],pts:[{t:71,hs:2,as:2}]};
   Y.state.mcLiveMem={k:'other',L:{id,ev:[goal(a,12)]}};
   ok(f().sc.length===0,'replay, wrong opponent, career and conflicting live scores');
   Y.state.mcLiveMem.k='yagobi.matches.'+local.career;
   ok(f().sc[0].n===a,'career-scoped memory');
   Y.mcStore=()=>store;
   const ft=O.facts(d,0);
   O.paper(d,view);
   return {caption:view.querySelector('.ol-heroscore').innerText,home:ft.home,gf:ft.gf,ga:ft.ga,
    sc:ft.sc.map(q=>[q.n,q.m]),other:ft.osc.map(q=>q.m)};
  } finally {view.remove();Y.mcStore=saved;Y.state.mcLiveMem=state;}
 },late);
 assert.deepEqual(result.sc,[['Calum Kavanagh',47],['Bobby Pointon',61]]);
 assert.deepEqual([result.home,result.gf,result.ga,...result.other],[false,4,1,67]);
 assert.match(result.caption,/Kavanagh 47′/);
 assert.match(result.caption,/Pointon 61′/);
 console.log('PASS record → paper',JSON.stringify(result));
}

async function navigation(p){
 await open(p,'deleted');
 const prefix='.ol-ppov ',panel=prefix+'.ofplus[data-ofkey]', main=prefix+'.ol-spread';
 const get=()=>p.evaluate(()=>[...document.querySelectorAll('.ol-ppov .of-pair>*')].map(el=>el.scrollTop));
 await p.locator(main).evaluate(el=>el.scrollTop=135);
 assert.deepEqual(await get(),[135,0]);
 await p.locator(panel).evaluate(el=>el.scrollTop=90);
 const marks=await get();
 assert(marks[1]>0 && marks[0]===135);
 await p.locator(panel+' [data-ofact=related]').first().evaluate(el=>el.click());
 await p.waitForSelector(panel+' [data-ofact=back]');
 await p.locator(panel+' [data-ofact=back]').first().click();
 await p.waitForTimeout(200);
 assert.deepEqual(await get(),marks,'restore both reading positions');
 await p.setViewportSize({width:1280,height:800});
 await p.click(prefix+'[data-ofact=jump]');
 await p.waitForTimeout(400);
 assert((await p.locator(panel).boundingBox()).y<320);
 await p.click(panel+' [data-ofact=up]');
 await p.waitForTimeout(400);
 assert((await p.locator(main).boundingBox()).y<180);
 await p.click(prefix+'.tw-x');
 await p.setViewportSize({width:1920,height:1080});
 for(const v of ['story','stand']){
  await p.evaluate(v=>YG.showView(v),v);
  const r=p.locator('#view-'+v+' .of-pair');
  await r.waitFor();
  const result=await r.evaluate(el=>[getComputedStyle(el).display,el.scrollWidth-el.clientWidth]);
  assert.deepEqual(result,['grid',0],v);
 }
 console.log('PASS side-by-side, independent scrolling, same issue return, narrow jumps, story and stand');
}
async function screens(p,dir){
 const phase=process.argv[4]||'after', before=phase==='before';
 for(const mode of ['deleted','thin']){
  await open(p,mode);
  for(const [width,height] of [[1920,1080],[2203,1390],[1280,800]]){
   await p.setViewportSize({width,height});
   const file=dir && path.join(dir,ed,width+'x'+height,phase+'-'+mode);
   const root=p.locator('.ol-ppov');
   let min=99,minpx=99,n=0;
   for(let i=0;i<3;i++){
    await root.locator('.ol-phd [data-olsp="='+i+'"]').evaluate(el=>el.click());
    await p.mouse.move(1,1);
    await p.waitForTimeout(120);
    if(!before && i===2){
      await p.waitForFunction(()=>{
        const img=document.querySelector('.ol-ppov .ol-tfig.on img.ol-timg');
        return img?.naturalWidth>0 && img.complete && img.clientHeight>0 && +getComputedStyle(img).opacity>=.99;
      });
    }
    await p.evaluate(()=>document.fonts.ready);
    const metrics=await root.evaluate(el=>{
     const box=x=>{const r=x.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.width),x.clientHeight,x.scrollHeight];};
     const panel=el.querySelector('.ofplus[data-ofkey]');
     const main=el.querySelector('.ol-spread');
     return {main:box(main),side:box(panel),jump:!!el.querySelector('[data-ofact=jump]').offsetWidth,up:!!el.querySelector('[data-ofact=up]').offsetWidth,
       overflow:[el.querySelector('.pp-box-ov'),main,panel,...main.children].map(x=>x.scrollWidth-x.clientWidth),
       caption:el.querySelector('.ol-heroscore')?.innerText,chars:[...main.children].map(x=>x.innerText.replace(/\s/g,'').length),text:main.innerText};
    });
    const {main,side,jump,up,overflow,caption,chars,text}=metrics;
    if(file && (i===0 || mode==='deleted'))await p.screenshot({path:file+(i?'-p'+(2*i+1):'')+'.png',animations:'disabled'});
    if(!i)console.log(ed,mode,width,JSON.stringify({main,side,chars,caption}));
    assert.doesNotMatch(text,/오리엔트|레이턴|Scarlett|Beckles|Charlie Wood/);
    if (file && mode==='deleted' && !i) {
      const sup=root.locator('[data-ofkey]');
      if(jump)await root.locator('[data-ofact=jump]').evaluate(el=>el.click());
      else await sup.evaluate(el=>el.scrollTop=el.scrollHeight);
      await p.waitForTimeout(410);
      await p.screenshot({path:file+'-extra.png',animations:'disabled'});
      if(jump)await root.locator('.pp-box-ov').evaluate(el=>el.scrollTop=0);
      else await sup.evaluate(el=>el.scrollTop=0);
      await p.waitForTimeout(300);
    }
    if(before)continue;
    assert.doesNotMatch(text,/네 컷\s*·\s*AI 연결 시 사용|득점 기록 없음|세부 기록은 비어|점수가 많은 걸|undefined|NaN|골 시간 기록이 없어/);
    assert(chars.every(n=>n>=335),JSON.stringify(chars));
    if(!i)assert.match(caption,mode==='thin'?/Pointon 18′ 83′|Kavanagh 18′ 83′/:/득점자 기록은 아직 오지 않았어요/);
    assert(overflow.every(n=>n<=2),JSON.stringify({i,width,overflow}));
    if(side[2]>0){
     if(width>=1920){
      assert(main[2]/2>=560&&side[2]>=560 && Math.abs(main[1]-side[1])<=2 && main[0]+main[2]<=side[0]);
      assert(!jump&&!up);
     } else assert(jump&&up&&side[1]>=main[1]+main[3]);
    }
    const a=await p.evaluate(audit);
    min=Math.min(min,a.min);minpx=Math.min(minpx,a.minpx);n+=a.n;
    assert(a.min>=4.5 && a.minpx>=11 && !Object.keys(a.clip).length,JSON.stringify({mode,width,i,a}));
   }
   if(!before)console.log('audit',mode,width,n,'text nodes, min size',minpx,'contrast',min);
  }
 }
}

function audit(){
 const root=document.querySelector('.ol-ppov .ol-view')||document.querySelector('#view-stand .ol-view');
 const parse=s=>(s.match(/[\d.]+/g)||[]).map(Number);
 const merge=(c,b)=>c.slice(0,3).map((x,i)=>x*(c[3]??1)+b[i]*(1-(c[3]??1)));
 const lum=c=>c.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((s,v,i)=>s+[.2126,.7152,.0722][i]*v,0);
 const bad={},small={},clip={};let n=0,min=99,minpx=99;
 for(let e of root.querySelectorAll('*')){
  if(e.closest('svg') || ![...e.childNodes].some(x=>x.nodeType===3 && x.textContent.trim())||!e.getClientRects().length)continue;
  const t=getComputedStyle(e),r=e.getBoundingClientRect();
  if(r.width<1||r.height<1||t.visibility==='hidden'||!+t.opacity)continue;
  const path=[];let bg=[24,24,24],alpha=1;
  for(let p=e;p;p=p.parentElement){
   let style=getComputedStyle(p);
   alpha*=+style.opacity;let c=parse(style.backgroundColor);
   path.unshift(c);
   if(c.length===3||c[3]===1)break;
  }
  if(alpha===0)continue;
  for(const c of path)bg=merge(c,bg);
  let c=parse(t.color);c[3]=(c[3]??1)*alpha;
  const fg=merge(c,bg);
  const a=lum(fg)+.05,b=lum(bg)+.05,cr=Math.max(a/b,b/a),px=parseFloat(t.fontSize);
  const id=el=>el.classList.length?'.'+el.classList[0]:el.localName;
  let key=[id(e.parentElement.parentElement),id(e.parentElement),id(e)].join(' ');
  const sample=e.textContent.trim().slice(0,10);
  if(px<11)small[key]=[px,sample];
  if(cr<4.5)bad[key]=[+cr.toFixed(2),sample,bg.map(Math.round).join(','),fg.map(Math.round).join(',')];
  if(e.clientWidth&&e.scrollWidth>e.clientWidth+3 && t.overflowX!=='visible')clip[key]=[e.scrollWidth,e.clientWidth,sample];
  min=Math.min(min,cr);minpx=Math.min(minpx,px);n++;
 }
 return {min:+min.toFixed(2),minpx,n,bad,small,clip};
}
async function lengths(p){
 await p.click('.ol-ppov .tw-x');
 await p.evaluate(()=>YG.showView('stand'));
 await p.waitForSelector('#view-stand .ol-view');
 return p.evaluate(async()=>{
   const Y=YG,v=document.querySelector('#view-stand'),d=Y.data(),out={};
   await new Promise(ok=>Y.loadMod('olboard',ok));
   for(const k of [...Y.mods.outlets.outlets.map(x=>x.k),'board']){
    localStorage.setItem('yagobi.outlets',JSON.stringify({mode:'one',cur:k}));
    Y.mods.outlets.render(d,v);
    let sizes=[];
    for(const el of v.querySelectorAll('.ol-pnav:not(.bot) [data-olsp^="="]')){
      const sel=el.getAttribute('data-olsp');
      v.querySelector('.ol-pnav:not(.bot) [data-olsp="'+sel+'"]').click();
      sizes.push(...[...v.querySelectorAll('.ol-sheet')].map(x=>x.innerText.trim().replace(/\s/g,'').length));
    }
    if(k==='board')sizes=[v.querySelector('.bd')?.innerText.trim().length];
    out[k]=sizes;
   }
   return out;
 });
}

async function checks(p){
 const phase=process.argv[4]||'after';
 if(phase!=='before'){await evidence(p);await navigation(p);}
 await screens(p,process.argv[3]);
 for(const mode of ['deleted','thin']){
  await open(p,mode);
  const counts=await lengths(p);
  console.log('lengths',mode,JSON.stringify(counts));
  assert.equal(counts.daily.length,6);
  if(phase!=='before')for(const [key,parts] of Object.entries(counts))assert(parts.every(n=>n>=180),key+JSON.stringify(parts));
 }
}
