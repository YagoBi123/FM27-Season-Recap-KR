'use strict';
// Real shop, synthetic wallet and local browser in isolation. No backend.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const LIVE=process.env.LIVE=path.resolve(process.argv[2]), CASES=path.resolve(LIVE,'../../../dev/checks/cases');
const { chromium } = require('playwright');
const s2=fs.readFileSync(path.join(CASES,'shop2_test.js'),'utf8');
const { fixture, open }=new Function('require','__dirname','LIVE','fs','path','assert',s2.slice(s2.indexOf('async function fixture('),s2.indexOf('async function benchmark('))+'return {fixture,open};')(require,CASES,LIVE,fs,path,assert);
const read=n=>fs.readFileSync(path.join(LIVE,n),'utf8');
const data={career:'시험 구단|2026-07-01',club:'시험 구단', season:'2027/28',squad:Array.from({length:16},(_,i)=>({name:'가상 선수'+(i+1),pos:'MC',goals:i,apps:i+4}))};
async function run(browser) {
const p=await fixture(browser,{data});await open(p);await p.waitForFunction(()=>!!YG.mods.shop10);


// Run only the generator's in-memory portion, never write its output into either distribution.
const partsCss = require('node:child_process').execFileSync(process.env.YG_PYTHON||'python',['-B','-c',
  'import pathlib,sys;f=pathlib.Path(sys.argv[1]);s=f.read_text(encoding="utf-8-sig");assert "for root in (" in s;d={"__file__":str(f)};exec(s.split("for root in (")[0],d);sys.stdout.buffer.write(d["css"].encode("utf8"))',
  path.join(CASES,'../../ovparts/build.py')],{encoding:'utf8',windowsHide:true,timeout:10000});

// Use the same body flags, feed reader, actual strip and frame CSS as the web chat.
const app=read('app.js'),cut=(a,b)=>{const i=app.indexOf(a),j=app.indexOf(b,i+1);assert(i>=0&&j>i,a);return app.slice(i,j)};
const script=cut('  // cls-attr-v1','  // cons-esc-v1')+cut('  var OVL_NC =','\n  function ovlNick(')+['ovlNick','ovChatLines','mcId','ovLook'].map(n=>cut('  function '+n+'(','\n')+'\n').join('')+cut('  function ovGripHtml(', '  // ov-steady-v1')+cut('  function fanOvHtml(','  var OV_TITLES')+cut('  function ovPartSync(', '  window.__ovAlt');
const keys=await p.evaluate(()=>YG.shop.__x.cat('ovchat').items.filter(r=>r[0]!=='base'&&!YG.shop.__x.hideIt['ovchat.'+r[0]]).map(r=>r[0]));
await p.evaluate(keys=>{let X=YG.shop.__x;X.shop2Tx(s=>{s.eq={};for(const id of keys)s.own['ovchat.'+id]=1;});},keys);
const chat=await fixture(browser,{overlay:true,width:480,height:680,data});
await chat.route('**/v6-ovparts.css*',r=>r.fulfill({contentType:'text/css',body:partsCss}));
await chat.evaluate(async src=>{
  document.documentElement.className='overlay chatwin';
  document.body.innerHTML='<div id="ovRoot"><div id="ovFan" style="--ovmx:670px"></div></div>';
  const link=document.querySelector('link[href="/app.css"]');link.href='/v6-ovlean.css';
  await Promise.all(['chatframes','chatpp','chatcast'].map(n=>new Promise((ok,no)=>YG.loadMod(n,ok,no))));
  const {state,loadJson,careerKey,esc}=YG;
  const m={date:'2027-10-20',home:state.data.club,away:'가상 원정',live:true,mineHome:true,
    hStats:{TotalShots:9,ShotsOnTarget:5,TotalPossession:58,ExpectedGoals:1.3},
    aStats:{TotalShots:6,ShotsOnTarget:2,TotalPossession:42,ExpectedGoals:0.7},
    hMen:[{name:'한가람',rating:8.2,goals:1},{name:'김바다',rating:7.3},{name:'이여름',rating:6.7}]};
  YG.mcMinute=()=>65;
  const {html,sync}=new Function('state','loadJson','careerKey','esc',
   'const isOverlay=true,cancelledGoal=()=>false,sh3=()=>({}),logoSrc=()=>"",ovChatWhy=()=>{};\n'+src+';return {html:fanOvHtml,sync:ovPartSync};')(state,loadJson,careerKey,esc);
  const nick=(n,h=9)=>'<b class="fc-n" style="--nc:hsl('+h+' 72% 66%)">'+n+'</b> ';
  const lines=[
   '<div class="fc-m" data-yg-f="0" data-yg-side="us" data-yg-m="64′">'+nick('오른발')+'<span class="fc-t">좋은 패스!</span></div>',
   '<div class="fc-m" data-yg-f="1" data-yg-side="them" data-yg-m="64′">'+nick('원정길',147)+'<span class="fc-t">아쉽다</span></div>',
   '<div class="fc-m dq dqr2"><i class="fc-tg">후원</i>'+nick('감자',254)+'<span class="fc-t">한 골 더!</span><span class="fc-dc dqt2">200 Y</span></div>',
   '<div class="fc-m don dqb dqr4"><div class="fc-dh"><i class="fc-tg">대박 후원</i>'+nick('서포터')+'<em>65′</em></div><div class="fc-db"><span class="fc-t">끝까지 같이 뛰자</span><b class="fc-da">1,000<small>Y</small></b></div><span class="fc-dk">오늘 2번째 큰 후원</span></div>',
   '<div class="fc-m subm"><i class="fc-tg">구독</i>'+nick('푸른별')+'<span class="fc-t">계속 응원 중</span><span class="fc-dc">3개월</span></div>',
   '<div class="fc-m" data-yg-f="2" data-yg-side="us" data-yg-m="65′">'+nick('새싹',272)+'<span class="fc-t">오늘 수비 든든하다</span></div>'];
  const feed={id:[m.date,m.home,m.away].join('|'),viewers:'384',mood:'응원 중',al:{html:'<div class="fc-al sub"><i class="fc-tg">구독</i><div><b>관중석</b><em>구독 시작!</em><span>새 구독자 환영해요</span></div></div>'}};
  window.render=(v)=>{
   localStorage.setItem('yagobi.ovparts',v);localStorage.setItem('yagobi.fanchat',JSON.stringify({ovn:28}));sync();
   feed.at=Date.now();feed.al.until=Date.now()+60000;feed.rows=['','',...lines].map((html,i)=>({html,at:Date.now()+i}));
   localStorage.setItem('yagobi.fcfeed',JSON.stringify(feed));
   const f=document.getElementById('ovFan'); f.innerHTML=html(true,m,false);YG.mods.chatpp.sync(f,m,state.data,true);
   return document.body.className;
  };
  render('ovchat-sidelight');
},script);
await chat.waitForFunction(()=>[...document.querySelectorAll('link[rel=stylesheet]')].every(s=>!!s.sheet),null,{timeout:4500});
await chat.addStyleTag({content:'*,:before,:after{animation:none!important;transition:none!important}'});


// The recorded foreground and alpha are composited over the browser's actual pixels, with only glyph paint hidden.
// Multiple points inside the text itself catch gradients. No skin colours are guessed or written into the fixture.
const record={};
for (const id of ['base',...keys]) {
 const parts=await p.evaluate(id=>{let S=YG.shop;if(id!=='base'){S.shop2.wear('ovchat.'+id);if(S.eq('ovchat')!==id)throw Error(id);}return localStorage.getItem('yagobi.ovparts')||'';},id);
 const desc=await chat.evaluate(async parts=>{
  render(parts);await new Promise(requestAnimationFrame);
  const groups = {record:'.ovf-pp .pt :is(small,b,u,button),.ovf-pp .p3 :is(small,b,span)',gift:'.dq :is(.fc-tg,.fc-n,.fc-t,.fc-dc),.dqb :is(.fc-tg,.fc-n,.fc-t,.fc-da,small,em,.fc-dk),.subm :is(.fc-tg,.fc-n,.fc-t,.fc-dc)',alert:'.ovf-al :is(.fc-tg,b,em)',nick:'[data-yg-f] .fc-n',txt:'[data-yg-f] .fc-t'};
  const rects={};
  for(const [k,selector] of Object.entries(groups)){
   rects[k]=[];
   for(const el of document.querySelectorAll(selector)){
    let alpha=1;for(let a=el;a;a=a.parentElement)alpha*=+getComputedStyle(a).opacity;
    const rgb=getComputedStyle(el).color.match(/[\d.]+/g).map(Number);
    if(rgb.length===4)alpha*=rgb.pop();
    for(const t of el.childNodes)if(t.nodeType===3&&t.textContent.trim()){
     const range=new Range();range.selectNodeContents(t);
     for(const r of range.getClientRects()){
      if(r.width<=1||r.height<=1)continue;
      rects[k].push({text:t.textContent.trim(),rgb,alpha,x:r.x,y:r.y,w:r.width,h:r.height});
     }
    }
   }
  }
  const fan=document.querySelector('.ov-fan'),style=getComputedStyle(fan);
  return {rects,shape:[style.background,style.boxShadow,style.border,style.padding,style.borderRadius,getComputedStyle(fan,'::before').content],frame:fan.className};
 },parts);
 if (process.env.YG_RUN&&['booth','prog','group','led'].includes(id))await chat.screenshot({path:path.join(process.env.YG_RUN,id+'.png'),clip:{x:0,y:0,width:480,height:592}});
 const cover=await chat.addStyleTag({content:'*{-webkit-text-fill-color:transparent!important;text-shadow:none!important}'});
 const pixels=await chat.screenshot();
 await cover.evaluate(s=>s.remove());
 record[id]=await chat.evaluate(async ({desc,png})=>{
   const im=new Image();im.src='data:image/png;base64,'+png;await im.decode();
   const c=document.createElement('canvas');c.width=im.width;c.height=im.height;
   const ctx=c.getContext('2d');ctx.drawImage(im,0,0);
   const raw=ctx.getImageData(0,0,c.width,c.height).data;
   function lum(v){return v.reduce((l,k,i)=>{let x=k/255;return l+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4)},0)}
   function score(f,b){const x=lum(f),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
   const out={};
   for(const [k,list] of Object.entries(desc.rects)){
    out[k]=list.map(({x,y,w,h,rgb,alpha,text})=>{
     let worst=22,base;
     for(const dx of [.12,.32,.50,.68,.88]){
      const i=(Math.floor(y+h/2)*c.width+Math.floor(x+w*dx))*4;
      const bg=Array.from(raw.slice(i,i+3)),fg=rgb.map((n,j)=>n*alpha+bg[j]*(1-alpha));
      const result=score(fg,bg);if(result<worst){worst=result;base=bg}
     }
     return {text,ratio:+worst.toFixed(3),rgb,alpha,base};
    }).sort((a,b)=>a.ratio-b.ratio)
   }
   return {shape:desc.shape,frame:desc.frame,groups:out};
 },{desc,png:pixels.toString('base64')});
 console.log(id,Object.values(record[id].groups).map(L=>L[0]?.text+'='+L[0]?.ratio).join(' '));
}
if(process.env.YG_RUN)fs.writeFileSync(path.join(process.env.YG_RUN,'contrast.json'),JSON.stringify(record,null,2));


assert.equal(keys.length,17);
for(const [id,x] of Object.entries(record)){
 if(id!=='base')assert.notDeepEqual(x.shape,record.base.shape,id+' frame matched base');
 for(const [k,runs] of Object.entries(x.groups)){
   assert.ok(runs.length,id+' missing '+k);
   for(const row of runs)assert.ok(Number.isFinite(row.ratio)&&row.ratio>=4.5,
     id+' / '+k+' / '+row.text+' '+row.ratio);
 }
}
for(const page of [chat,p])assert.deepEqual(await page.evaluate(()=>TEST_ERRORS),[]);
console.log('PASS 17 chat frames and default, text contrast');


}
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.YG_CHROME, args:['--disable-breakpad','--disable-crash-reporter','--disable-background-networking','--disable-sync','--no-first-run','--disable-default-apps','--noerrdialogs']});try{await run(browser);}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
