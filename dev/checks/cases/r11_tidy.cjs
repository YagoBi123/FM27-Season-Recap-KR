'use strict';
// node dev/checks/cases/r11_tidy.cjs <edition/live> [all|rooms|pop|live|other|header|sheets|side|overlay|windows|skins] [end,start] [light,dark] [1920,900,1280,2200] [keys] [capture|sheet]
// YG_RUN receives pages.tsv, issues.tsv, exceptions.tsv, failures.tsv and optional PNGs.
// An exact page or a parent key (now,lab,report,shop,pop/settings,live) can be replayed.
// YG_TIDY_SHOTS = JSON array of {key,selector,name,skin?,phase?,width?}. No outside URLs.
// YG_TIDY_PATCH = local unified diff, only to replay the previous web files in memory.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict');
const {withCase,comp}=require('./r2_mock.cjs'), F=require('./r5_fixture.cjs'), rooms=require('./r5_rooms_test.cjs');
const {seed}=require('./r8_recap.cjs'),{versions}=require('./r5_assets.cjs');
const [folder,mode='all',phaseList,skinList,widthList,keyList,save='']=process.argv.slice(2);
const live=path.resolve(folder),out=process.env.YG_RUN||fs.mkdtempSync(path.join(os.tmpdir(),'tidy-'));
const csv=(x,a)=>x&&x!=='all'&&x!=='-'?x.split(','):a;
const themes={light:'claude-white',dark:'claude-classic'};
const skins=csv(skinList,Object.keys(themes)).map(k=>themes[k]||k);
const rest=fs.readdirSync(live).filter(f=>/^v6-uiskin-.*\.css$/.test(f)).map(f=>f.slice(10,-4)).filter(k=>!Object.values(themes).includes(k)).sort();
// skin-coverage-v12. Run complete rooms, popups and the match view, never concurrently.
// e.g. skins end all 1280,1920   or   skins end pixel-town@light,gpt-scarf 1280
const sweep=mode==='skins';
const widths=csv(widthList,sweep?[1280,1920]:mode==='header'?[372,480,599]:[1920,900,1280,2200]).map(Number);
const phases=csv(phaseList,sweep||mode==='header'||mode==='sheets'?['end']:['end','start']);
const shotPlan=process.env.YG_TIDY_SHOTS?JSON.parse(process.env.YG_TIDY_SHOTS):[];
const targets=csv(keyList,shotPlan.map(t=>t.key)), want=k=>!targets.length||targets.some(t=>k===t||k.startsWith(t+'/')||t.startsWith(k+'/'));
const before=process.env.YG_TIDY_PATCH?versions(live,process.env.YG_TIDY_PATCH):new Map();

// r5_assets returns source skin.css under its basename. A browser requests
// the built URL instead. Prefer the byte-for-byte prior generated asset, or
// rebuild its old authored rules over the slot defaults from the old sources.
if(before.has('skin.css')){
 const cssName='v6-uiskin-claude-white.css',white=before.get('skin.css').before;
 before.delete('skin.css');
 if(!before.has(cssName)){
  const prev=Object.fromEntries([...before].filter(([k])=>/\.(js|css)$/.test(k)).map(([k,x])=>[k,x.before]));
  let body;
  if(!Object.keys(prev).length)body=require('./r5_assets.cjs').skinCSS(live,white);
  else {
    const py=[
     'import io,sys,json,runpy,pathlib','sys.stdout.reconfigure(encoding="utf8",newline="\\n")',
     'live=pathlib.Path(sys.argv[1]).resolve();root=live.parents[2]',
     'M=runpy.run_path(str(root/"tools/skins.py"))',
     's,e,w=M["load"](str(root/"skins/claude-white"));assert not e,e',
     's["_css"],prev=json.load(sys.stdin.buffer)',
     'def original(f,*args,**kw):',
     '    p=pathlib.Path(f).resolve()',
     '    return io.StringIO(prev[p.name]) if p.parent==live and p.name in prev else open(f,*args,**kw)',
     'M["scan"].__globals__["open"]=original',
     'sys.stdout.write(M["build_css"](s,str(live)))'
    ].join('\n');
    body=require('node:child_process').execFileSync(process.env.YG_PYTHON||'python',['-B','-c',py,live],
     {input:JSON.stringify([white,prev]),windowsHide:true,timeout:40000,encoding:'utf8',maxBuffer:4000000});
  }
  assert.ok(body.includes('--uiskin-ok')&&body.includes('claude-white'),'before skin not generated');
  before.set(cssName,{before:body});
 }
}

fs.mkdirSync(out,{recursive:true});
const read=f=>fs.readFileSync(f,'utf8'),source=k=>before.get(k)?.before??read(path.join(live,k));
const log=(file,row,init=false)=>{
 const line=row.map(x=>String(x??'').replace(/[\r\n\t]+/g,' ')).join('\t')+'\n';
 const name=path.join(out,file+'.tsv');
 if(init)fs.writeFileSync(name,'\ufeff'+line);else fs.appendFileSync(name,line);
};
const base=['방','화면','폭','테마','시점','경로'];
for(const file of ['issues','exceptions'])log(file,[...base,'종류','선택자','설명','표본','개수'],true);
log('pages',[...base,'선택자','글 조각','제목','의심 건수','예외 건수'],true);
log('failures',[...base,'구분','까닭'],true);
log('nav',['폭','테마','시점','방 수','높이','넘침','눌린 단추'],true);
log('close',[...base,'닫기 방식','가림 없음','정리 전 닫힘','단추'],true);
log('stages',['단계','폭','테마','시점','검사','오류','초','끝까지','선택 검사'],true);
let failures=0,total=0,skips=0;
if(sweep){
 log('palette',[...base,'상자','실제 바탕','글자','테마 바탕','테마 글자','카드 색','배경 추정','본문'],true);
 log('themes',['테마','모드','폭','단계','시점','실제 모드'],true);
}
function skinJobs(){
 if(!sweep)return skins.map(s=>[s,'']);
 const declared=/var UISK_OWN\s*=\s*\{([^}]+)\}/.exec(source('app.js'));
 assert(declared,'themeNow fixed palettes');
 const fixed=Object.fromEntries(Array.from(declared[1].matchAll(/'([^']+)'\s*:\s*'(light|dark)'/g),m=>[m[1],m[2]]));
 const names=csv(skinList,rest), jobs=[];
 for(const spec of names){
  const [key,forced]=spec.split('@'),skin=themes[key]||key;
  assert(/^[a-z][a-z0-9-]+$/.test(skin)&&fs.existsSync(path.join(live,'v6-uiskin-'+skin+'.css')),skin);
  const modes=fixed[skin]?[fixed[skin]]:key in themes?[key]:['light','dark'];
  if(forced)assert(modes.includes(forced),spec);
  for(const palette of forced?[forced]:modes)jobs.push([skin,palette,!fixed[skin]]);
 }
 return jobs;
}
function problem(row,kind,e){
 const why=String(e?.message||e).split('\n')[0].slice(0,220);
 log('failures',[...row,kind,why]);
 if(kind==='대상 없음')skips++;
 else {failures++;console.error('CHECK',...row,kind,why);}
}
const maps=new Map();
function squad(phase){
 const d=F.data(phase);
 const names=new Map([[d.club,'별바다푸른언덕과너울마을축구단 유나이티드 애슬레틱'],
 [d.table[1].team,'해오름자작나무숲고등학교축구동문회 시티 로버스'],
 [d.squad[4].name,'한 아르망드라크루아드몽테크리스토바르톨로메우'],
 [d.squad[7].name,'서 마리아노델라푸엔테벨라스케스데로스산토스']]);
 const long=JSON.parse(JSON.stringify(d,(_,v)=>names.get(v)??v));
 if(phase==='end'){
  long.readyForFinalReview=true;
  if(process.env.YG_TIDY_LEAGUE){
   long.stats={...long.stats,players:long.squad.map((p,i)=>({name:p.name,id:p.id,s:{shots:12+i,xg:2+i/10,kp:5+i,pcp:79}}))};
  }
  // Synthetic visible attributes enable the full tactics pages. No save files.
  const fields='Acceleration AerialReach Aggression Agility Anticipation Balance Bravery CommandOfArea Communication Composure Concentration Crossing Decisions Dribbling Finishing FirstTouch Flair Handling Heading JumpingReach Kicking LongShots Marking Movement OneOnOnes Pace Passing Positioning Reflexes RushingOut Stamina Strength Tackling Teamwork Technique Throwing Vision WorkRate'.split(' ');
  const metrics=i=>Object.fromEntries(fields.map((k,j)=>[k,9+(i*3+j*5)%9]));
  long.squad.forEach((p,i)=>{p.attrs=metrics(i);});
  // Scouting needs data for all three lists. A long name is intentional.
  if(sweep){
   const targets=long.squad.slice(0,15).map((p,i)=>({
    id:9100+i,name:i===4?'민 산들바람다리마을동산저편푸른잔디':('가상 영입후보 '+(i+1)),pos:p.pos,
    club:i%4?long.table[1+i%6].team:'',clubId:i%4?1000+i%6:0,age:19+i,keeper:p.keeper,
    minutes:800+i*40,rating:6.5+i%9/10,goals:i%6,assists:i%3,attrs:metrics(i+2),
    valueMin:i%4?'£310,000':null,valueMax:i%4?'£600,000':null,wage:2400+i*120,
    contract:i%4?'2028-06-30':null,division:i%4?comp:''
   }));
   long.scouting=targets.slice(0,6);long.scouted=targets.slice(6);
  }
  long.youth={intakeDays:24,players:long.squad.slice(0,12).map((p,i)=>({
    ...p,id:800+i,name:'유스 '+p.name,age:16+i%4,ovr:62+i,score:68+i,first:60+i,grade:'B',team:'U18',attrs:metrics(i),all:metrics(i),
    group:['GK','FB','CB','CB','FB','DM','AM','CM','ST','AM','ST','GK'][i],
    mins:180+70*i,apps:3+i,firstTeam:i===10,onLoan:i===1,loanClub:i===1?long.table[1].team:'',
    track:{cohort:'2027',joined:'2027-08-01',history:[]}
  })),matches:long.recent.slice(0,6).map(g=>({...g,team:'U18',comp:'가상 유스리그'}))};
  long.fixtures=long.matches.map(x=>({d:x.date,o:x.opp,c:x.comp,h:x.home,l:true,gf:x.gf,ga:x.ga,r:x.res}));
  let points=0;
  long.chart={teams:8,length:long.matches.length,rounds:long.matches.map((g,i)=>({round:i+1,pos:1+(27-i)%4,points:points+=g.res==='W'?3:g.res==='D'?1:0,res:g.res}))};
 }else if(phase==='start')long.careerSeasons=long.careerSeasons.filter(x=>x.current);
 long.ai={edition:live.includes('SeasonRecapAI')};
 return long;
}
// Reuse the existing popup fixtures and their module hooks without running the
// standalone test driver. Keep all action allowlists in the original fixtures.
function popupFixtures(){
 if(maps.has('pop'))return maps.get('pop');
 const text=read(path.join(__dirname,'r5_popups_test.cjs')).replace(/\r\n/g,'\n');
 function part(begin,end){
  const a=text.indexOf(begin),b=text.indexOf(end,a);
  assert.ok(a>=0&&b>a,'popup fixture changed: '+begin);
  return text.slice(a,b);
 }
 const api=Function('fs','path','require','live',"'use strict';\n"+
    part('const hook=','const scanShadow=').replace('const point=document.elementFromPoint(x,y)','const point=close.getRootNode().elementFromPoint(x,y)')+
    '\nasync function wire(page,url,fs){\n'+part('  const raw=','  try{\n    if(skin===')+
    '\n}\nreturn {openCase,dismiss,cleanup,wire};')(fs,path,require,live);
 maps.set('pop',api);return api;
}
function ownTabs(){
 const text=read(path.join(__dirname,'r5_tabs_test.cjs'));
 const a=text.indexOf('const groups='),b=text.indexOf('async function tabs(',a);
 assert.ok(a>=0&&b>a);
 return Function("'use strict';\n"+text.slice(a,b)+'\nreturn groups')();
}
const groups={...ownTabs(),analysis:'mdtab md642 vzph',passing:'vzpass',shooting:'vzteam',
 tactic:'tl3way tlpg',tune:'tlsub',pitch:'tlmode',tacticRows:'tltab tlminev',replacement:'tlsubm',planNew:'tl3way',
 comps:'chlay','trophy@prime':'ypm-tab',club:'chtab',game:'mdtab mcview',lab:'labtab',shop:'go',
 report:'tn tn-g fn-tab aw-tab',scene:'scn',merit:'merit-mode',scoreXI:'merit-shape merit-slot',live:'efseg fltab mcview lcol2',chatTabs:'fctab',settings:'sv-go',ovck:'ovstab',studioLooks:'ovslook',studioPlaces:'ovssel',tlEdit:'tlxph',state:'sqt',player:'pdtab',league:'pdtab',
 help:'hpcat',patch:'pntab2',aisetup:'as-tab'};
const shop=source('mod-shop2.js').split('const TABS={')[1].split('};')[0];
const shelves=Object.fromEntries([...shop.matchAll(/(room|sets|mine):(.+)/g)].map(m=>[m[1],[...m[2].matchAll(/\['(\w+)',/g)].map(x=>x[1])]));
assert.equal(Object.keys(shelves).length,3);
// Accept both the empty-attributes chooser and the populated navigation.
// The original helper and its entry/visibility checks remain intact on disk.
const enter=Function('return ('+rooms.enter.toString().replace("tactic:'[data-tl3way]'","tactic:'[data-tl3way], .tl-pgn [data-tlpg]'")+')')();
function mainKey(r){return r.ch?'report/'+r.ch:r.k;}
const shortSkin=s=>s==='claude-white'?'light':s==='claude-classic'?'dark':s;
const safe=s=>String(s).replace(/[^a-z0-9_.-]/ig,'-').slice(0,100);
// Deliberately confined to presentation tabs. Never try on, purchase, export,
// choose an AI plan, run an installer or start recording a season reel.
async function tab({selector,attr,id}){
 const host=()=>selector==='[data-r5pop]'?window.__r5root:document.querySelector(selector);
 const boxes=()=>[...(host()?.querySelectorAll('button[data-'+(attr==='go'||attr==='tab'?'do':attr)+']')||[])].filter(e=>
   e.offsetWidth&&e.offsetHeight&&!e.disabled&&
   (attr!=='md642'||e.dataset.md642==='shots'&&['us','op'].includes(e.dataset.value))&&
   (attr!=='ovssel'||e.matches('.ovs-cn'))&&
   (attr!=='tlpg'||e.closest('.tl-pgn'))&&
   (attr!=='ytab'||e.closest('.ytabs'))&&
   (attr!=='o'||e.dataset.o==='tab')&&
   (attr!=='go'||e.dataset.do==='go'&&e.matches('.ys2-navbtn'))&&
   (attr!=='tab'||e.dataset.do==='tab')&&
   (attr!=='sv-go'||e.closest('.sv-nav')||e.dataset.svGo==='fm')&&
   (attr!=='ovstab'||e.closest('.ovs-tb'))&&
   (attr!=='fctab'||e.closest('.fc-tabs'))
 );
 const value=b=>attr==='md642'?b.dataset.value:attr==='o'?b.dataset.v:attr==='go'||attr==='tab'?b.dataset.val:b.getAttribute('data-'+attr);
 if(id===undefined)return [...new Set(boxes().map(value).filter(v=>v!=null))];
 const active=b=>b.matches('.active,.on,.sel,.selected,.is-on,[aria-selected=true],[aria-pressed=true],[aria-current=page]');
 const find=()=>boxes().find(e=>value(e)===id),b=find();
 if(!b)return null;
 const label=b.innerText.replace(/\s+/g,' ').trim().slice(0,36)||id;
 const already=active(b);
 if(!already){
   const previous=host().innerText;
   b.click();
   for(let i=0;i<10;i++){
     await new Promise(requestAnimationFrame);
     const current=host();
     if(!current)return null;
     const waiting=current.querySelector('.mod-wait,.ol-wait')||attr==='labtab'&&id==='decide'&&!current.querySelector('.dc');
     if(!waiting&&(find()&&active(find())||previous!==current.innerText))break;
     await new Promise(r=>setTimeout(r,35));
   }
   if(!find() || !active(find())&&previous===host().innerText)return {label,quiet:true};
 }
 return {label};
}

// Browser side. Count every distinct selector and keep one readable example.
// Geometry and computed colors are review leads. Spatial proximity cannot tell
// us whether the content itself is related or important.
function audit(input){
 const collect=typeof input==='object'&&input?.palette;
 if(collect)input=input.selector;
 const root=input==='[data-r5pop]'?window.__r5root:document.querySelector(input);
 if(!root||!root.getClientRects().length)throw Error('영역을 열지 못했어요. '+input);
 const entries=new Map(),styles=new Map(),rects=new Map(),bg=new Map(),bins=new Map(),seen=new Map();
 let count=0;
 const norm=t=>String(t||'').replace(/\s+/g,' ').trim(),rnd=Math.round;
 const parent=e=>e.parentElement||e.getRootNode()?.host;
 const style=e=>{if(!styles.has(e))styles.set(e,getComputedStyle(e));return styles.get(e);};
 const box=e=>{if(!rects.has(e))rects.set(e,e.getBoundingClientRect());return rects.get(e);};
 function sel(n){
  if(!n)return '';
  if(n.id)return '#'+CSS.escape(n.id);
  const classes=[...n.classList].slice(0,3).map(x=>'.'+CSS.escape(x)).join('');
  const index=!classes&&n.parentElement?.children.length>1?':nth-child('+([ ...n.parentElement.children ].indexOf(n)+1)+')':'';
  return n.localName+classes+index;
 }
 function describe(n){
   const s=sel(n),p=parent(n);
   return n.id||!p||n===root?s:sel(p)+' > '+s;
 }
 function note(k,n,info,sample,except=false){
   const selector=describe(n),id=k+'|'+selector+'|'+except;
   const old=entries.get(id);
   if(old){old[4]++;return;}
   entries.set(id,[k,selector,info,norm(sample).slice(0,48),1,except]);
 }
 // Chromium can report color(srgb ...) and oklab() after color-mix().
 const converted=new Map();let painter;
 const rgb=s=>{
  if(!/^rgba?\(/.test(s)){
   if(!CSS.supports('color',s))return null;
   if(!converted.has(s)){
    if(!painter){
     const tile=document.createElement('canvas');tile.width=tile.height=1;
     painter=tile.getContext('2d',{willReadFrequently:true});
    }
    painter.clearRect(0,0,1,1);painter.fillStyle=s;painter.fillRect(0,0,1,1);
    const [r,g,b,a]=painter.getImageData(0,0,1,1).data;
    converted.set(s,[r,g,b,a/255]);
   }
   return converted.get(s);
  }
  const n=s.match(/[\d.]+/g).map(Number);
  return [n[0],n[1],n[2],n[3]??1];
 };
 const blend=(a,b,f)=>[0,1,2].map(i=>a[i]*f+b[i]*(1-f));
 const lum=a=>a.reduce((y,v,i)=>{v/=255;return y+[.2126,.7152,.0722][i]*(v<=.04045?v/12.92:((v+.055)/1.055)**2.4);},.05);
 function layer(n){
   if(!n)return {b:[255,255,255],opacity:1,estimate:false};
   if(bg.has(n))return bg.get(n);
   const s=style(n),p=layer(parent(n)),c=rgb(s.backgroundColor),opacity=p.opacity*Number(s.opacity);
   const l={b:c?blend(c,p.b,c[3]*opacity):p.b,opacity,estimate:!c||s.backgroundImage!=='none'||p.estimate&&c[3]*opacity<1||s.mixBlendMode!=='normal'};
   bg.set(n,l);return l;
 }
 function hit(n,r,t,outside){
  const item={n,r,t,outside};let reported=false;
  for(let i=Math.floor(r.left/192);i<=Math.floor(r.right/192);i++){
   for(let j=Math.floor(r.top/40);j<=Math.floor(r.bottom/40);j++){
    const key=i+','+j;
    if(!bins.has(key))bins.set(key,[]);
    const bin=bins.get(key);
    if(!reported)for(const a of bin){
     if(a.outside!==outside||a.n===n||n.contains(a.n)||a.n.contains(n))continue;
     const w=Math.min(r.right,a.r.right)-Math.max(r.left,a.r.left),h=Math.min(r.bottom,a.r.bottom)-Math.max(r.top,a.r.top);
     if(w>4&&h>.5*Math.min(a.r.height,r.height)){
      note('글 겹침',n,rnd(w)+'×'+rnd(h)+'px · '+describe(a.n),t+' / '+a.t);
      reported=true;break;
     }
    }
    bin.push(item);
   }
  }
 }
 function inside(e,r,fs){
  // Compare local clipping first. Text beyond an independently scrollable
  // viewport can still be reached, even inside a clipped panel or dialog.
  let testX=true,testY=true,outside=null;
  for(let a=e;a&&a!==document.documentElement;a=parent(a)){
    const s=style(a);
    if(s.display==='inline'||s.display==='contents')continue;
    if(/auto|scroll/.test(s.overflowX)&&a.scrollWidth>a.clientWidth+1){
     testX=false;if(r.right<=box(a).left||r.left>=box(a).right)outside??=a;
    }
    if(/auto|scroll/.test(s.overflowY)&&a.scrollHeight>a.clientHeight+1){
     testY=false;if(r.bottom<=box(a).top||r.top>=box(a).bottom)outside??=a;
    }
    if(!testX&&!testY)break;
    const x=testX&&/clip|hidden/.test(s.overflowX),y=testY&&/clip|hidden/.test(s.overflowY);
    if(!x&&!y)continue;
    const b=box(a);
    const dx=x?Math.max(r.right-b.right,b.left-r.left):0,dy=y?Math.max(r.bottom-b.bottom,b.top-r.top):0;
    if(dx>2||dy>Math.max(3,fs*.25))return {n:a,px:rnd(Math.max(dx,dy)),ell:s.textOverflow==='ellipsis'};
  }
  if(outside)return {outside};
 }
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),range=document.createRange();
 for(let node=walker.nextNode();node;node=walker.nextNode()){
  const t=norm(node.textContent),e=node.parentElement;
  if(!t||!e||e.namespaceURI!=='http://www.w3.org/1999/xhtml'||e.matches('option,style,script,title,noscript,template,textarea')||!e.getClientRects().length)continue;
  const s=style(e);
  if(s.visibility!=='visible'||s.display==='none')continue;
  const lay=layer(e);if(lay.opacity<.05)continue;
  const fs=parseFloat(s.fontSize);
  if(!fs)continue;
  // Only a summary is painted inside a collapsed details element. Off-screen
  // status text remains available to screen readers and gets a separate entry.
  let hidden=false;
  for(let a=e.closest('details:not([open])');a;a=a.parentElement?.closest('details:not([open])')){
   if(!a.querySelector(':scope > summary')?.contains(e)){hidden=true;break;}
  }
  if(hidden){note('접힌 상세',e,'닫힌 details 안쪽 본문 · 요약은 별도로 확인',t,true);continue;}
  if(e.closest('.sy-live[aria-live]')&&box(e).width<=2){note('읽기 도구',e,'읽기 도구에만 알리는 문구',t,true);continue;}
  range.selectNodeContents(node);
  const rr=[...range.getClientRects()].filter(r=>r.width>0&&r.height>0);
  if(!rr.length)continue;
  count++;
  const body=t.replace(/\s/g,''),size=Array.from(body).length;
  const meta=e.closest('small,kbd,sup,sub,time,.badge,.chip,.tag,.v6n,[aria-hidden=true],.ico,.icon,.dot')||size<3&&/^[\d⋯☆★%+\-.,×✕>›◀▲▼]+$/.test(t);
  if(fs<13)note('작은 글씨',e,(meta?'짧은 수치·보조 표기 · ':'')+fs.toFixed(1)+'px',t,!!meta);
  if(size>=4&&rr.length>=4&&rr.length>=size*.75&&rr.every(r=>r.width<fs*2.3)){
    const intentional=/^vertical/.test(s.writingMode);
    note('한 글자 줄바꿈',e,intentional?'세로 쓰기 지정':size+'자 · '+rr.length+'줄',t,intentional);
  }
  const color=rgb(s.color);
  if(color&&color[3]>.01&&/[\p{Letter}\p{Number}]/u.test(t)){
    const a=lum(blend(color,lay.b,color[3]*lay.opacity)),b=lum(lay.b),ratio=Math.max(a,b)/Math.min(a,b);
    if(ratio<4.5){
     const large=(fs>=24||fs>=18.67&&parseInt(s.fontWeight)>=700)&&ratio>=3;
     const disabled=e.closest(':disabled');
     const why=disabled?'사용할 수 없는 단추 · ':large?'대형 제목 3 이상 · ':meta?'보조 정보 · ':'';
     note(lay.estimate?'대비 추정':'대비',e,why+ratio.toFixed(2)+' · '+s.color+' / '+lay.b.map(rnd).join(','),t,!!(disabled||large||meta));
    }
  }
  let cut=false;
  for(const r of rr){
   if(r.width<2)continue;
   const bad=inside(e,r,fs);
   if(!bad||bad.outside){hit(e,r,t,bad?.outside);continue;}
   if(cut)continue;
   cut=true;
   const title=bad.n.getAttribute('title')||bad.n.getAttribute('aria-label')||e.getAttribute('title')||'';
   const explained=bad.ell&&norm(title).includes(t);
   note(bad.ell?'말줄임':'글 잘림',e,(explained?'전체 이름 제공 · ':'')+bad.px+'px · '+describe(bad.n),t,explained);
  }
  if(size>65&&Math.max(...rr.map(r=>r.width))>fs*56)note('긴 한 줄',e,rnd(Math.max(...rr.map(r=>r.width))/fs)+'em',t);
 }
 const surfaces=new Map();
 // Keep one sample per visible surface. Repeated identical colors between themes
 // are leads, not automatic failures. A chart key and a dialog serve different roles.
 const shell=style(document.documentElement);
 const token=k=>shell.getPropertyValue(k).trim();
 const interests='[data-fc],.dc,.dc-sheet,.dc-lineup,.dc-stat,.dc-band,.oq,.oq-main,.oq-copy,.oq-list,.fe-ask,.fe-ask-copy,.sm-card,.sm-name,.fp-a,.fpt-box,.fc-set,.fp-card,.fcy,.fc-m,.sy-page,.sl-card,.sd-report,.sd-top,.sd-list>li,.sd-short li,.aq-review,.aq-box,.aq-day,.aq-lead>div>strong,.aq-memory,.oq-graph,.fe-ask-page,.sm-compare,.sm-compare th,.sm-compare td,.sm-measure,.lab-box,.cr8,#reel11 button,#reel11 [role=status],#reel11 [data-reel-line]>div';
 const boxes='.card,.panel,.tile,.box,.kpi,article,section,dialog,aside,[role=dialog],[class*="-box"],[class*="-card"],[class*="-tile"],[class*="-sheet"]';
 for(const e of [root,...root.querySelectorAll(boxes+(collect?','+interests:'')+',table,[class*="scroll"],[class*="tabs"],[role=tablist],input[placeholder]')]){
   if(!e.offsetWidth||!e.offsetHeight||style(e).visibility!=='visible'||layer(e).opacity<.05)continue;
   const b=box(e),s=style(e);
   if(e.scrollWidth>e.clientWidth+3&&/auto|scroll/.test(s.overflowX)){
    const table=e.matches('table')||!!e.querySelector('table');
    note('가로 스크롤',e,(table?'표 전용 스크롤 영역 · ':'')+(e.scrollWidth-e.clientWidth)+'px','',!!table);
   }
   if(e.matches('input[placeholder]')&&!e.value){
    const ctx=document.createElement('canvas').getContext('2d');ctx.font=s.font;
    const diff=ctx.measureText(e.placeholder).width+parseFloat(s.paddingLeft)+parseFloat(s.paddingRight)-e.clientWidth;
    if(diff>2)note('입력 안내 잘림',e,rnd(diff)+'px',e.placeholder);
   }
   if(collect&&b.width>=72&&b.height>=28&&(e===root||e.matches(boxes+','+interests))){
    const name=describe(e),lay=layer(e);
    if(!surfaces.has(name)){
      const sample=norm(e.textContent).slice(0,36);
      if(sample)surfaces.set(name,[name,lay.b.map(rnd).join(','),s.color,token('--bg'),token('--ink'),token('--card'),Number(lay.estimate),sample]);
    }
   }
   if(b.width<72||b.height<30||!e.matches(boxes))continue;
   const text=norm(e.innerText),media=e.querySelector('canvas,picture,svg,video,img,input,textarea,button,select,iframe,progress,[role=img]');
   if(!text&&!media&&s.backgroundImage==='none'&&getComputedStyle(e,':before').content==='none'&&getComputedStyle(e,':after').content==='none')
    note('빈 상자',e,rnd(b.width)+'×'+rnd(b.height),'');
   if(!text||e===root)continue;
   if(b.height>innerHeight*2&&!e.matches('section.view'))note('긴 상자',e,rnd(b.height)+'px',text);
   if(b.width>1150&&b.width/b.height>8&&e.children.length<=5&&!e.querySelector('table,img,svg,canvas,video'))note('넓은 상자',e,rnd(b.width)+'×'+rnd(b.height),text);
   if(text.length>=12){
    const earlier=seen.get(text);
    if(earlier&&!earlier.contains(e)&&!e.contains(earlier))note('같은 내용',e,describe(earlier),text);
    else seen.set(text,e);
   }
   const prev=e.previousElementSibling;
   if(prev&&prev.matches(boxes)&&prev.offsetHeight&&b.top-box(prev).bottom>Math.max(128,innerHeight*.25))note('상자 간격',e,rnd(b.top-box(prev).bottom)+'px · '+describe(prev),text);
 }
 const top=[...root.querySelectorAll('h1,h2,h3,[role=heading],.primary,[data-way9]')].find(e=>e.offsetWidth&&e.offsetHeight);
 if(top&&box(top).top-box(root).top>innerHeight)note('첫 제목·동작 위치',top,rnd(box(top).top-box(root).top)+'px',top.innerText);
 const doc=document.documentElement;
 if(doc.scrollWidth>innerWidth+3)note('문서 가로 넘침',root,(doc.scrollWidth-innerWidth)+'px','');
 return {surfaces:[...surfaces.values()],rows:[...entries.values()],count,preview:norm(root.innerText).slice(0,40)};
}

function report(row,selector,r){
 if(sweep&&r.surfaces?.length){
  const lines=r.surfaces.map(t=>[...row,...t].map(v=>String(v??'').replace(/[\t\r\n]+/g,' ')).join('\t'));
  fs.appendFileSync(path.join(out,'palette.tsv'),lines.join('\n')+'\n');
 }
 let n=0,x=0;
 const chunks=[[],[]];
 for(const [k,s,why,t,c,skip] of r.rows){
   chunks[+skip].push([...row,k,s,why,t,c].map(q=>String(q).replace(/[\r\n\t]+/g,' ')).join('\t'));
   if(skip)x+=c;else n+=c;
 }
 for(let i=0;i<2;i++)if(chunks[i].length)fs.appendFileSync(path.join(out,(i?'exceptions':'issues')+'.tsv'),chunks[i].join('\n')+'\n');
 log('pages',[...row,selector,r.count,r.preview,n,x]);total++;
}
async function sheet(page,frames,skin,index){
 if(!frames.length)return;
 const canvas=await page.context().newPage();
 try{
  await canvas.setViewportSize({width:1920,height:100+Math.ceil(frames.length/3)*408});
  await canvas.evaluate(async({frames,skin,index})=>{
    const dark=skin==='dark';
    document.documentElement.lang='ko';
    document.body.style.cssText='margin:0;padding:26px 24px;font-family:Malgun Gothic,sans-serif;color:'+(dark?'#efeeee;background:#191816':'#151a23;background:#f6f7fa');
    const title=document.createElement('h1');title.style.cssText='font-size:27px;margin:0 0 24px';
    title.textContent='야고비  /  먹빛 '+(dark?'어둡게':'밝게')+'  /  시즌 끝  ·  1920 × 1080  ·  가상 구단  /  '+index;
    document.body.append(title);
    const grid=document.createElement('div');grid.style.cssText='display:grid;grid-template-columns:repeat(3,608px);gap:20px 24px';
    document.body.append(grid);
    for(const {image,label} of frames){
      const panel=document.createElement('section'),name=document.createElement('div'),img=new Image();
      name.textContent=label;name.style.cssText='font-size:18px;font-weight:700;margin:0 0 9px';
      img.width=608;img.height=342;img.style.display='block';img.src='data:image/jpeg;base64,'+image;
      panel.append(name,img);grid.append(panel);await img.decode();
    }
    await document.fonts.ready;
  },{frames,skin,index});
  await canvas.screenshot({path:path.join(out,'sheet-'+skin+'-'+String(index).padStart(2,'0')+'.png')});
 }finally{await canvas.close();}
}
function setPage(s){
 // No persistent profile, clipboard, external request, sound, host command, export or purchase.
 HTMLMediaElement.prototype.play=async()=>{};
 window.AudioContext=window.webkitAudioContext=undefined;
 localStorage.setItem('yagobi.welcome','done');
 localStorage.setItem('yagobi.rc.look','now');
 if(s==='header')localStorage.setItem('yagobi.zoom','125');
 for(const k of ['whatsnew','paper','bigmatch','opening','program'])localStorage.setItem('yagobi.pop.'+k,'off');
}
const idle=d=>({mode:'idle',date:d.gameDate,patch:{phase:d.phase,seasonComplete:d.seasonComplete}});
const playing=d=>({mode:'live',date:d.gameDate,opp:d.table[1].team,comp,start:31,t0:Date.now()/1000,speed:1e9,bump:3,period:'FirstHalf',bench:true,more:true,
 patch:{liveMatch:{...d.liveMatch,division:comp,scores:[2,4,6].map(i=>({
   home:d.table[i].team,away:d.table[i+1].team,hs:String(i%3),as:String((i+1)%2),time:"31'",live:true,done:false,mine:false
 }))}}});
// Match the latest synthetic report saved by seed(). The viz module receives
// two invented lineups, normalized shot points and passes in its wire shape.
async function seedMap(){
 const d=YG.data(),g=d.recent[0],home=g.home;
 const id=[g.date,home?d.club:g.opp,home?g.opp:d.club].join('|');
 if(!YG.mods.viz)await new Promise((ok,no)=>YG.loadMod('viz',ok,()=>no(Error('경기 지도 모듈 없음'))));
 function team(ours){
   const points=[[0,-42],[-24,-16],[-9,-18],[9,-18],[24,-16],[0,-6],[-19,10],[5,5],[0,25],[20,11],[9,20]];
   const all=points.map(([x,y],i)=>[i+1,ours?d.squad[i].name:'가상 상대 '+(i+1),x,y]);
   return {all,att:all.map(([n,s,x,y])=>[n,s,x,y+5]),def:all.map(([n,s,x,y])=>[n,s,x,y-5]),
     pass:all.map((a,i)=>[...a,21+i,80,[[all[(i+1)%11][1],.7,.4]]]),thirds:[22,44,34]};
 }
 const hs=home?g.gf:g.ga,as=home?g.ga:g.gf;
 const shotList=[['h',9,.84,.35,1,.48,'s',17],['a',7,.82,.56,1,.7,'m',58]];
 for(let i=0;i<g.gf;i++)shotList.push([home?'h':'a',8+i,.83,.48,1,.51,'g',4+i*14]);
 for(let i=0;i<g.ga;i++)shotList.push([home?'a':'h',8+i,.81,.51,1,.48,'g',62+i*10]);
 if(!YG.mods.viz.putFm(d,{len:105,wid:68,us:team(true),op:team(false),shotList},
    {id,home,club:d.club,opp:g.opp,date:g.date,season:d.season,form:d.formation,hs,as,hShots:hs+1,aShots:as+1}))
    throw Error('가상 경기 지도를 저장하지 못함');
}
async function walk(env,d,phase,skin,width,area,palette,dual){
 const {context,url,ctl}=env;
 const theme=dual?skin+'@'+palette:shortSkin(skin), liveGame=area==='live';
 const tag=[theme,phase,width,area].join('-'),t0=Date.now(),n0=total,f0=failures;
 const frames=[];let index=0,complete=false;
 const wantSheet=area==='rooms'&&phase==='end'&&width===1920&&(mode==='sheets'||save==='sheet');
 const ctx=await context({viewport:{width,height:width===1920?1080:width===2200?1238:width===1280?800:900},reducedMotion:'reduce',acceptDownloads:false});
 const p=await ctx.newPage(),identify=(key,s,t)=>[s,t,width,theme,phase,key];
 let current=identify('init',area,'준비');
 p.on('pageerror',e=>problem(current,'스크립트',e.message+' '+String(e.stack||'').split('\n')[1]?.replace(/http:\/\/127.*?\//,'')));
 p.on('dialog',dialog=>dialog.dismiss());p.setDefaultTimeout(6500);
 p.on('console',msg=>{if(msg.text().startsWith('Club rendering failed'))console.log('HUB',current[5],msg.text().slice(0,240));});
 const capture=async(row,selector)=>{
  const key=row[5];
  if(process.env.YG_TIDY_DETAIL){
   const data=await p.evaluate(sel=>{
    const e=sel==='[data-r5pop]'?window.__r5root:document.querySelector(sel);if(!e)return [];
    const scope=document.documentElement.scrollWidth>innerWidth+1?document.body:e;
     const a=[...scope.querySelectorAll('*')].map(x=>{
     const r=x.getBoundingClientRect();
     if(!x.offsetWidth||r.right<=innerWidth+1)return null;
     let p=x.parentElement;while(p&&p!==e){if(getComputedStyle(p).overflowX!=='visible'&&p.getBoundingClientRect().right<=innerWidth+1)return null;p=p.parentElement;}
     return [Math.round(r.right-innerWidth),x.tagName,String(x.className).slice(0,32),String(x.parentElement.className).slice(0,48),x.innerText?.slice(0,22)];
    }).filter(Boolean);
    return a.sort((a,b)=>b[0]-a[0]).slice(0,6);
   },selector);
   if(data.length)console.log('OVER',key,width,theme,JSON.stringify(data));
  }
  const picks=shotPlan.filter(t=>t.key===key&&(!t.skin||[theme,skin].includes(t.skin))&&(!t.phase||t.phase===phase)&&(!t.width||t.width===width));
  if(save==='capture'&&targets.includes(key))picks.push({name:safe(key)});
  for(const pick of picks)try{
    if(pick.settle)await p.waitForTimeout(pick.settle);
    const options={path:path.join(out,safe(pick.name||key)+'-'+theme+'-'+phase+'-'+width+(before.size?'-before':'-after')+'.png'),animations:'disabled'};
    if(pick.selector){
      const loc=p.locator(pick.selector).first();
      await loc.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      await loc.screenshot(options);
    }else await p.screenshot(options);
  }catch(e){problem(row,'갈무리',e);}
 };
 let api;
 async function hubTab(id){
    await p.evaluate(id=>{
     if(!window.__r5root?.isConnected)throw Error('탭 전환 전 본부 창 닫힘');
      const link=[...window.__r5root.querySelectorAll('nav.hubBar .hubList button[data-a]')].find(e=>e.dataset.a===id);
     const group=link.closest('.hubGroup');
     if(!link.offsetWidth)group.querySelector('button[data-hub]').click();
     if(!link.offsetWidth)throw Error('가려진 메뉴 '+id);
     link.click();
    },id);
    await p.waitForFunction(id=>window.__r5root.querySelector('nav.hubBar').dataset.current===id,id,{timeout:2300});
 }
 async function inspect(row,selector){
   current=row;
   try{
    const data=await p.evaluate(audit,sweep?{palette:true,selector}:selector);report(row,selector,data);
    await capture(row,selector);
   }catch(e){
    // 구단 본부는 기본 비활성이라 방 동기화가 예시 창을 닫을 수 있다. 이탈을 기록하고 같은 탭만 한 번 더 본다.
    if(!row[5].startsWith('pop/club13')||!String(e).includes('영역을 열지 못했어요'))return problem(row,'화면',e);
    log('issues',[...row,'대화창 이탈','#y13','화면 검사 직전에 닫혀 같은 탭 재진입','',1]);
    try{
     assert.equal((await p.evaluate(api.openCase,'club13')).status,'shown');
     const tab=row[5].split('/')[2];
     if(tab)await hubTab(tab.replace('=',':'));
     report(row,selector,await p.evaluate(audit,sweep?{palette:true,selector}:selector));
     await capture(row,selector);
    }catch(retry){problem(row,'화면',retry);}
   }
 }
 // The club dialog has a second level of navigation. Restrict calls to the
 // visible navigation entries, leaving uploads, saves and all actions alone.
 async function clubhouse(row,selector,api){
  const links=await p.evaluate(()=>[...window.__r5root.querySelectorAll('nav.hubBar .hubList button[data-a]')]
    .filter(e=>/^(tab|arc):[a-z0-9_]+$/i.test(e.dataset.a)).map(e=>[e.dataset.a,e.textContent.trim()]));
  if(!links.length)problem(row,'탭 없음','구단 본부 메뉴');
  for(const [id,label] of links){
   const key=row[5]+'/'+id.replace(':','=');
   if(!want(key))continue;
   const child=identify(key,row[0],row[1]+' · '+label);current=child;
   try{
    if(!await p.evaluate(()=>window.__r5root?.isConnected)){
     log('issues',[...child,'대화창 이탈','#y13','탭 전환 사이에 화면이 닫혀 다시 진입','',1]);
     const retry=await p.evaluate(api.openCase,'club13');
     assert.equal(retry.status,'shown');
    }
    try{await hubTab(id);}catch(err){
     if(await p.evaluate(()=>window.__r5root?.isConnected))throw err;
     log('issues',[...child,'대화창 이탈','#y13','탭이 열리는 도중 닫혀 같은 탭 재진입','',1]);
     assert.equal((await p.evaluate(api.openCase,'club13')).status,'shown');
     await hubTab(id);
    }
    if(await p.evaluate(()=>window.__r5root.querySelector('main').innerText.includes('이 화면의 자료를 열 수 없어요.')))problem(child,'구단 본부','화면을 열지 못함');
    if(id==='tab:film'){
     const view=await p.evaluate(()=>[!!window.__r5root.querySelector('.yframe canvas'),window.__r5root.querySelector('main').innerText.includes('여기서 넘겨 볼 수 있어요')]);
     if(!view[0]&&!view[1])problem(child,'시즌 다큐','비어 있는 안내와 장면이 모두 없음');
    }
    await inspect(child,selector);
   }catch(e){problem(child,'구단 본부',e);}
  }
 }
 // A youth group remembers its last tab. On a targeted replay enter
 // that group first, then use its second row, never an invisible sibling.
 async function youth(row,selector){
  for(const ids of [['room'],['top10','dev','cards'],['grow','succ','report'],['loan','class','scout','games'],['review','hall']]){
   const key=id=>row[5]+'/ytab='+id;
   if(!ids.some(id=>want(key(id))))continue;
   const visible=await p.evaluate(tab,{selector,attr:'ytab'});
   const entry=ids.find(k=>visible.includes(k));
   for(const id of new Set([entry,...ids.filter(id=>want(key(id)))])){
    if(!id)continue;
    const child=identify(key(id),row[0],row[1]+' · '+id);current=child;
    try{
     const click=await p.evaluate(tab,{selector,attr:'ytab',id});
     if(!click)throw Error('하위 탭 없음 '+id);
     await p.waitForFunction(({selector,id})=>{
       const root=document.querySelector(selector);
       return root?.querySelector('.ytabs [data-ytab="'+id+'"].on')&&!root.querySelector('.mod-wait,.ol-wait');
     },{selector,id},{timeout:2700});
     if(!want(key(id)))continue;
     const name=await p.evaluate(({selector,id})=>{
       const el=document.querySelector(selector);
       if(/이 (화면|탭)을 그리지 못했어요/.test(el.innerText))throw Error('내용 그리기 실패');
       return el.querySelector('.y5s [data-ytab="'+id+'"]')?.innerText.trim();
     },{selector,id});
     child[1]=row[1]+' · '+(name||click.label);
     await inspect(child,selector);
    }catch(e){problem(child,'유스',e);}
   }
  }
 }
 // Each setting panel is inspected both as opened and with read-only
 // disclosures expanded. No form controls, preference changes or saves.
 async function settingsMore(row,selector,id){
  const key=row[5]+'/expand';
  if(!want(key))return;
  const count=await p.evaluate(async id=>{
   const root=window.__r5root.querySelector('.sv2');
   const visible=b=>b&&b.offsetWidth&&b.offsetHeight;
   let n=0;
   function unfold(){
    for(const el of root.querySelectorAll('details:not([open]):not(.ifs-perf)')){
     if(!visible(el.querySelector(':scope>summary')))continue;
     el.open=true;n++;
    }
   }
   unfold();
   if(id==='fm'){
    const cards=()=>[...root.querySelectorAll('#st-infmset .ifs-card button[data-ifs=open][data-k]')];
    const choices=cards().filter(visible).map(b=>b.dataset.k);
    if(!choices.length)throw Error('FM 설정 설명 없음');
    // Opening an explanation rebuilds the form. Always re-find its controls.
    for(const k of choices){
     const b=cards().find(x=>x.dataset.k===k);
     if(!visible(b))throw Error('가려진 FM 설명 '+k);
     if(b.getAttribute('aria-expanded')!=='true')b.click();
     n++;
    }
    unfold();
    const visibleCards=cards().filter(b=>visible(b)&&visible(b.closest('.ifs-card').querySelector('.ifs-bd')));
    if(visibleCards.length!==choices.length)throw Error('FM 설명 '+visibleCards.length+' / '+choices.length);
   }
   await new Promise(requestAnimationFrame);
   return n;
  },id);
  if(count)await inspect(identify(key,row[0],row[1]+' · 설명 펼침 '+count),selector);
  if(id==='fm'&&want(key+'/perf')){
   // A disclosure subscribes to the loopback fixture while open. Close it
   // immediately after inspecting this one preview, also on failure.
   const perf=await p.evaluate(()=>{
    const x=window.__r5root.querySelector('#st-infmset details.ifs-perf');
    if(!x?.offsetWidth)return false;
    x.open=true;return true;
   });
   if(perf)try{
    await inspect(identify(key+'/perf',row[0],row[1]+' · 성능 부담'),'[data-r5pop] #st-infmset details.ifs-perf');
   }finally{await p.evaluate(()=>{const x=window.__r5root?.querySelector('#st-infmset details.ifs-perf');if(x)x.open=false;});}
  }
 }
 async function studioGroups(row,selector){
  const ids=await p.evaluate(tab,{selector,attr:'ovsopen'});
  for(const id of ids.filter(Boolean)){
   const key=row[5]+'/ovsopen='+id;
   if(!want(key))continue;
   const child=identify(key,row[0],row[1]+' · '+id);current=child;
   try{
    child[1]=row[1]+' · '+await p.evaluate(id=>{
     const root=window.__r5root,b=[...root.querySelectorAll('button[data-ovsopen]')].find(e=>e.dataset.ovsopen===id);
     if(!b?.offsetWidth)throw Error('편집 메뉴 없음 '+id);
     const label=b.querySelector('b')?.innerText||id;
     b.click();
     if(!root.querySelector('.ovs-one .ovs-b')?.offsetWidth)throw Error('편집 설명 없음 '+id);
     return label;
    },id);
    await inspect(child,selector);
   }catch(e){problem(child,'편집 설명',e);}
   finally{await p.evaluate(()=>window.__r5root?.querySelector('.ovs-one [data-ovsopen=""]')?.click());}
  }
 }
 async function originals(row,selector,ch){
  // The scenes initially omit their original records from the DOM. Enter
  // the ordinary chapter, unfold it, then scroll to deferred charts.
  const key=row[5]+'/records';
  if(!want(key))return;
  const child=identify(key,row[0],row[1]+' · 원래 기록'); current=child;
  for(const [attr,id] of [['fn-tab','rec'],['tn','0']]){
   if((await p.evaluate(tab,{selector,attr})).includes(id))await p.evaluate(tab,{selector,attr,id});
  }
  await p.waitForFunction(selector=>{
   const v=document.querySelector(selector);
   return v?.innerText.trim().length>15&&!v.querySelector('.mod-wait,.ol-wait')&&!v.innerText.includes('결산을 펼치는 중이에요');
  },selector,{timeout:2600});
  await switches(child,selector,'scene');
  const changed=await p.evaluate(async selector=>{
   const v=document.querySelector(selector),b=v.querySelector('button.scn-fold');
   if(!b?.offsetWidth)return false;
   if(b.getAttribute('aria-expanded')!=='true')b.click();
   await new Promise(requestAnimationFrame);
   if(v.querySelector('button.scn-fold')?.getAttribute('aria-expanded')!=='true')throw Error('원래 기록 미확인');
   return true;
  },selector);
  const pending=await p.evaluate(async selector=>{
   const v=document.querySelector(selector),x=scrollX,y=scrollY;
   const next=()=>[...v.querySelectorAll('[data-rm]')].find(e=>e.getClientRects().length&&!e.closest('details:not([open])'));
   if(!next())return 0;
   try{
    for(let i=0;i<5&&next();i++){
     next().scrollIntoView({block:'center',behavior:'instant'});
     await new Promise(r=>setTimeout(r,100));
    }
    return next()?-1:1;
   }finally{window.scrollTo({top:y,left:x,behavior:'instant'});}
  },selector);
  if(pending<0)log('exceptions',[...child,'느린 추가 기록',selector,'펼친 뒤에도 내용 대기 중','data-rm',1]);
  if(changed||pending)await inspect(child,selector);
  if(ch==='players'){
   await p.waitForSelector(selector+' [data-merit-mode=score]',{timeout:1700}).catch(()=>{});
   const shown=await p.evaluate(tab,{selector,attr:'merit-mode'});
   if(!shown.includes('score'))problem(child,'시즌 평가 미확인','점수 베스트 11');
   await switches(child,selector,'merit');
  }
 }
 async function chapter(row,selector,r){
  const timeline=r.ch==='table',part=timeline?'timeline':'detail',key=row[5]+'/'+part;
  if(!want(key))return;
  const child=identify(key,row[0],row[1]+(timeline?' · 타임라인':' · 자세히'));current=child;
  const link=await p.evaluate(({selector,timeline})=>{
    const root=document.querySelector(selector), attr=timeline?'data-yb-time':'data-da-detail';
    const b=[...root.querySelectorAll('button['+attr+']')].find(b=>b.offsetWidth&&b.offsetHeight&&!b.disabled);
    if(!b)return false;
    b.click();return true;
  },{selector,timeline});
  if(!link)return;
  try{
   await p.waitForFunction(({selector,timeline,ch})=>{
     const v=document.querySelector(selector),s=YG.state;
     return s.rvPage===ch&&(timeline?s.rvTimeline:s.daDetail)&&v?.innerText.trim().length>15&&!v.querySelector('.mod-wait,.ol-wait');
   },{selector,timeline,ch:r.ch},{timeout:2200});
   await inspect(child,selector);
   await switches(child,selector,'report');
  }finally{
   // Return through the same product navigation as a reader.
   const info=await p.evaluate(enter,r);
   if(!info.ok||await p.evaluate(()=>!!(YG.state.rvTimeline||YG.state.daDetail)))problem(child,'결산 복귀',r.ch);
  }
 }
 // Keep every old entry point after migrating the room to the map. The dynamic
 // search menu and closed scan panel are not visible data-sctab buttons.
 async function subsection(row,key,title,run){
  const route=row[5]+'/'+key;
  if(!want(route))return;
  const id=identify(route,row[0],title);current=id;
  try{await run(id);}catch(e){problem(id,title,e);}finally{current=row;}
 }
 async function unfold(id,host,sel){
  const box=p.locator(sel).first(),toggle=box.locator(':scope > summary');
  await toggle.waitFor({timeout:2300});
  const old=await box.evaluate(e=>e.open);
  try{
   if(!old)await toggle.evaluate(e=>e.click());
   assert(await box.evaluate(e=>e.open),sel);
   await inspect(id,host);
  }finally{
   if(!old&&await box.evaluate(e=>e.open))await toggle.evaluate(e=>e.click());
   assert.equal(await box.evaluate(e=>e.open),old,sel+' 복원');
  }
 }
 async function extraRoom(row,r){
  if(r.k==='now')await subsection(row,'ask','오늘 · 지난 질문의 답과 근거',async id=>{
   if(await p.evaluate(()=>document.body.dataset.pt==='map')){
    await p.locator('#ptHud [data-pt=tools]').first().evaluate(x=>x.click());
    await p.waitForFunction(()=>document.body.dataset.pt!=='map');
   }
   await p.evaluate(()=>{(YG.state.dirty||={}).now=true;YG.navGo('now');});
   const home='#view-now .oq[data-oq=a]';
   // now-question-diagnose-v12. Preserve the timeout and failure. Read
   // existing records only. Do not call card(), which can advance the log.
   try{
    await p.locator(home+' .oq-graph').first().waitFor({timeout:3500});
   }catch(error){
    const info=await p.evaluate(()=>{
     const d=YG.state.data,a=YG.mods.oneq?.history(d).at(-1),host=document.querySelector('#view-now');
     return {
      skin:document.documentElement.dataset.uiskin,own:YG.ownUi?.()===true,
      state:YG.state.view,rendered:!!host?.querySelector('.cph'),
      cards:host?.querySelectorAll('.oq').length,graphs:host?.querySelectorAll('.oq-graph').length,
      latest:a?.date===d.recent[0]?.date,shown:a?.shown===d.gameDate,
      answer:a?.kind+'/' + a?.st,prior:a?.ev?.length||0,
      ready:['recq','oneq','tale'].every(k=>!!YG.mods[k])
     };
    });
    const clip=JSON.stringify(info);
    const omits=info.skin==='claude-epl'&&info.state==='now'&&info.own&&info.rendered&&info.cards===0&&
     info.latest&&info.shown&&info.answer==='late/safe'&&info.prior===6&&info.ready&&
     source('app.js').includes("['claude-white','claude-note','claude-epl'].includes(uiSkinWant()) ? html : html + ask")&&
     !/\bask\b/.test(source('mod-claude-epl.js'));
    const reason=omits?'EPL 홈에서 지난 답 누락. app.js ownHome은 이미 포함된 것으로 처리하나 mod-claude-epl.js는 K.ask 미사용':
     info.cards===0?'오늘 질문 본문 없음':'오늘 질문 그래프가 보이지 않음';
    log('issues',[...id,'질문 카드 미표시',home,reason,clip,1]);
    throw Error(reason+' · '+info.answer+' · 이전 '+info.prior+'경기 · .oq '+info.cards+'개 · 그래프 '+info.graphs+'개 · '+String(error.message).split('\n')[0]);
   }
   assert.equal(await p.locator('#view-now .oq').count(),1,'오늘 질문 카드가 한 번만 표시되어야 함');
   const fact=await p.evaluate(()=>{
    const d=YG.state.data,a=YG.mods.oneq.history(d).at(-1);
    return a?.kind==='late'&&a.st==='safe'&&a.date===d.recent[0].date&&a.ev.length===6;
   });
   assert(fact,'오늘 질문 근거와 최근 경기 불일치');
   await unfold(id,home,home+' details[data-oqopen]');
  });
  if(r.ch==='ask')await subsection(row,'day','올해의 질문들 · 날짜 상세',async id=>{
   const root='#view-review .aq-review',days=p.locator(root+' [data-ask-day]');
   await p.locator(root+' .aq-lead').waitFor({timeout:2500});
   assert(await days.count()>=5,'질문 5개 미만');
   const b=days.last(),h=p.locator(root+' .aq-day h3');
   try{
    await b.evaluate(e=>e.click());await h.waitFor({timeout:1300});
    await inspect(id,root);
   }finally{
    if(await b.getAttribute('aria-pressed')==='true')await b.evaluate(e=>e.click());
    await h.waitFor({state:'hidden',timeout:1200});
   }
  });
  if(r.ch==='careerrecap')await subsection(row,'all','감독 커리어 · 감독 인생 전체',async id=>{
   const base='#view-review [data-cr-mode',all=p.locator(base+'=all]');
   await all.waitFor({timeout:2500});
   const old=await all.getAttribute('aria-pressed')==='true';
   try{
    if(!old)await all.evaluate(e=>e.click());
    await p.locator(base+'=all][aria-pressed=true]').waitFor({timeout:2000});
    await inspect(id,'#view-review');
   }finally{
    if(!old){
     await p.locator(base+'=club]').evaluate(e=>e.click());
     await p.locator(base+'=club][aria-pressed=true]').waitFor({timeout:2000});
    }
   }
  });
  if(r.ch==='decide')await subsection(row,'detail','결산에서 결정의 전과 후 열기',async id=>{
   const b=p.locator('#view-review .sd-report .sd-list [data-sd-open^="tactic|"]').first();
   await b.waitFor({timeout:2600});
   const selected=await b.getAttribute('data-sd-open');
   try{
    await b.evaluate(e=>e.click());
    const root='#view-lab .dc';
    await p.locator(root+' .dc-detail:not(.dc-wait) .dc-stat').first().waitFor({timeout:3500});
    assert.equal(await p.locator(root+' [data-dc-select=id]').inputValue(),selected);
    await unfold(id,root,root+' details.dc-notes');
   }finally{
    const info=await p.evaluate(enter,r);
    assert(info.ok,'결정에서 결산 복귀');
    await b.waitFor({timeout:2400});
   }
  });
 }
 async function scoutLinks(row,selector){
  const views={today:'.sm[data-sm-list=rec]',timing:'.sm[data-sm-list=free]',board:'.sm[data-sm-list=mine]',
    rank:'.sm[data-sm-list=rec]',pool:'[data-ez-room=pool]',cmp:'.sm-cmp',evidence:'.yev'};
  for(const key of ['kw','sim','rec','world','follow','blind'])views[key]='[data-ez-room='+key+']';
  for(const [key,check] of Object.entries(views)){
   const route=row[5]+'/sctab='+key;if(!want(route))continue;
   const id=identify(route,row[0],row[1]+' · '+key);current=id;
   try{
    await p.evaluate(k=>YG.navGo('scout@'+k),key);
    await p.waitForFunction(k=>YG.state.view==='scout'&&YG.state.scTab===k,key);
    await p.locator('#view-scout '+check).first().waitFor();
    if(phase==='end'&&['today','timing','board','rank'].includes(key))await p.locator('#view-scout [data-sm-row]').first().waitFor();
    await inspect(id,selector);
    if(phase==='end'&&key==='today'){
     // Expand the two read-only panels. Never trigger a refresh or a scan.
     for(const [name,label] of [['tools','전술과 후보 설정'],['scan','전체 선수 훑기 안내']])
      await subsection(id,name,label,child=>unfold(child,selector,'#view-scout details.sm-'+name));
     await subsection(id,'stat','선수 파일 · 기록 비교 팝업',async child=>{
      const stat=p.locator('#view-scout .sm-file button[data-smstat]').first();
      await stat.waitFor({timeout:1800});
      const k=await stat.getAttribute('data-smstat'),panel='.lab-ov';
      try{
       await stat.click({timeout:2100});
       await p.locator(panel+' [data-lcard="sc-'+k+'"] [data-smplayer]').first().waitFor({timeout:2500});
       await inspect(child,panel);
      }finally{
       const modal=p.locator(panel).last();
       if(await modal.isVisible()){
        const x=modal.locator('.tw-x').first(),hit=await x.evaluate(e=>{
         const b=e.getBoundingClientRect();return e.contains(document.elementFromPoint(b.left+b.width/2,b.top+b.height/2));
        });
        if(!hit)log('issues',[...child,'닫기 가림','.lab-ov .tw-x','단추 가운데 가림','닫기',1]);
        await x.evaluate(e=>e.click());
        const closed=await modal.waitFor({state:'hidden',timeout:900}).then(()=>true,()=>false);
        log('close',[...child,'닫기',hit,closed,'선수 파일 · 기록 비교']);
        if(!closed)await p.keyboard.press('Escape');
        assert(closed,'선수 파일 기록 팝업이 닫히지 않음');
       }
      }
     });
    }
    if(phase==='end'&&key==='cmp')await subsection(id,'filled','스카우팅 · 비교표',async child=>{
     const pool='#view-scout .sm-table ',tray='#view-scout .sm-cmp';
     const old=await p.locator(tray+' [data-sm-compare]').evaluateAll(a=>a.map(e=>e.dataset.smCompare));
     try{
      const keys=await p.locator(pool+' [data-sm-compare]').evaluateAll(a=>a.map(e=>e.dataset.smCompare));
      for(const k of keys.filter(k=>!old.includes(k)).slice(0,3-old.length)){
       await p.locator(pool+'[data-sm-compare="'+k+'"]').first().evaluate(e=>e.click());
      }
      const candidates=p.locator(tray+' .sm-compare .sm-candidate');
      assert(await candidates.count()>=2,'비교할 후보 두 명 미만');
      await p.locator(tray+' [data-sm-field=price]').waitFor();
      await inspect(child,tray);
      if(want(child[5]+'/hidden')){
       const hide=p.locator(tray+' [data-sm-hide]');
       await hide.evaluate(e=>e.click());
       assert.equal(await hide.getAttribute('aria-pressed'),'true');
       await inspect(identify(child[5]+'/hidden',row[0],'스카우팅 · 비교표 이름 가림'),tray);
      }
     }finally{
      const off=p.locator(tray+' [data-sm-hide][aria-pressed=true]');
      if(await off.count())await off.evaluate(e=>e.click());
      const saved=await p.locator(tray+' [data-sm-compare]').evaluateAll(a=>a.map(e=>e.dataset.smCompare));
      for(const k of saved.filter(k=>!old.includes(k)))
       await p.locator(tray+' [data-sm-compare="'+k+'"]').evaluate(e=>e.click());
      const x=p.locator(tray+' [data-sm-showcmp]');
      if(await x.count())await x.evaluate(e=>e.click());
      await p.locator(tray).waitFor({state:'hidden',timeout:1300});
     }
    });
    if(key==='today'&&want(route+'/pitch')){
     const pitch=p.locator('#view-scout [data-sm-view=pitch]');
     if(await pitch.count()){
      await pitch.click();await p.locator('#view-scout .sm-pitch [data-sm-place]').first().waitFor();
      await inspect(identify(route+'/pitch',row[0],'스카우팅 · 전술판'),selector);
      await p.locator('#view-scout [data-sm-view=map]').click();await p.locator('#view-scout .sm-map').waitFor();
     }
    }
    if(phase==='end'&&key==='board'&&want(route+'/legacy')){
     const legacy=p.locator('#view-scout .sm-legacy');
     if(!await legacy.isVisible())await p.locator('#view-scout [data-sm-board]').click();
     await legacy.waitFor();
     for(const [kind,view] of [['list','.sc-bdt'],['lane','.scl-lane'],['stage','.sc-board']]){
      await legacy.locator('[data-sclview="'+kind+'"]').first().click();
      await legacy.locator(view).first().waitFor();
      await inspect(identify(route+'/legacy/'+kind,row[0],'내 명단 · '+kind),'#view-scout .sm-legacy');
     }
    }
   }catch(e){problem(id,'스카우팅',e);}
  }
 }
 async function switches(row,selector,group,retry){
  if(sweep&&group==='scout'&&await p.locator('#view-scout .sm[data-sm-list]').isVisible())return scoutLinks(row,selector);
  const attrs=groups[group];if(!attrs)return;
  for(const attr of attrs.split(' ')){
   if(attr==='sctab')await p.waitForFunction(()=>document.querySelectorAll('#view-scout [data-sctab]').length>=13,null,{timeout:2600}).catch(()=>{});
   if(attr==='sv-go')await p.waitForSelector('.st-ov .sv-nav [data-sv-go]',{timeout:2000}).catch(()=>{});
   if(group==='analysis'&&attr==='md642'&&phase==='end')
     await p.waitForSelector('#view-analysis .vz-card [data-vzph]',{timeout:2500}).catch(()=>{});
   const ids=await p.evaluate(tab,{selector,attr});
   if(phase==='end'){
    const must={md642:['us','op'],tlpg:['mine','tune','new','prep','rec'],tlsub:['plan','squad','ti','edit','cmp'],
       vzph:['att','def','pass','two','shot'],vzpass:['us','op'],vzteam:['us','op']}[attr];
    for(const id of must||[])if(!ids.includes(id)&&want(row[5]+'/'+attr+'='+id))problem(row,'세부 탭 없음',attr+'='+id);
   }
   if(!ids.length&&['sv-go','labtab','go','sctab'].includes(attr))problem(row,'탭 없음',attr);
   if(attr==='sv-go'&&ids.includes('web')&&!ids.includes('fm'))ids.splice(ids.indexOf('web')+1,0,'fm');
   for(const id of ids){
     const key=row[5]+'/'+attr+'='+id;
     if(!want(key)&&!(attr==='sv-go'&&id==='web'&&want(row[5]+'/sv-go=fm')))continue;
     const child=identify(key,row[0],row[1]+' · '+id);current=child;
     try{
      let change=await p.evaluate(tab,{selector,attr,id});
      if(!change&&retry){await retry();change=await p.evaluate(tab,{selector,attr,id});}
      if(!change){problem(child,'탭 없음',attr+'='+id);continue;}
      child[1]=row[1]+' · '+change.label;
      if(change.quiet)log('exceptions',[...child,'탭 변화 불명',selector,'같은 내용 또는 같은 탭 · 수동 확인',id,1]);
      if(attr==='as-tab')await p.waitForFunction(()=>!window.__r5root.querySelector('.as-load'),null,{timeout:3000});
      if(attr==='sv-go'){
       await p.waitForFunction(id=>window.__r5root?.querySelector('.sv2')?.dataset.svPage===id,id,{timeout:1800});
       if(id==='fm')await p.waitForFunction(()=>!!window.__r5root?.querySelector('#st-infmset .ifs-wrap [data-ifs=open]'),null,{timeout:3200});
      }
      if(attr==='tlsub'&&['edit','cmp'].includes(id))
       await p.waitForSelector('#view-tactic [data-tlxroot="'+id+'"]',{timeout:3500});
      if(attr==='tlmode')await p.evaluate(async()=>{
       const moving=document.querySelector('#view-tactic .tl-pwrap')?.getAnimations({subtree:true})||[];
       for(const a of moving)if(a.playState==='running'&&Number.isFinite(a.effect.getComputedTiming().endTime))a.finish();
       await new Promise(requestAnimationFrame);
      });
      if(attr==='vzph')await p.waitForSelector('#view-analysis .vz-card[data-vzon="'+id+'"]',{timeout:1600});
      await inspect(child,selector);
      if(attr==='sv-go')await settingsMore(child,selector,id);
      if(attr==='ovstab'&&id==='see')await studioGroups(child,selector);
      if(attr==='ovstab'&&id==='place')await p.evaluate(()=>{
       window.__r5root.querySelector('[data-ovsrare][aria-expanded=false]')?.click();
      });
      const next={
       tlpg:{tune:'tune',new:'planNew',prep:'tacticRows',rec:'tacticRows'},
       tlsub:{plan:'pitch',squad:'tacticRows',edit:'tlEdit'},tltab:{subs:'replacement'},
       vzph:{pass:'passing',shot:'shooting'},'merit-mode':{score:'scoreXI'},
       ovstab:{look:'studioLooks',place:'studioPlaces'}
      }[attr]?.[id];
      if(next)await switches(child,selector,next);
      if(attr==='go'&&shelves[id])for(const sub of shelves[id]){
       const subkey=key+'/'+sub;
       if(!want(subkey))continue;
       const item=await p.evaluate(tab,{selector,attr:'tab',id:sub});
       const shelf=identify(subkey,row[0],child[1]+' · '+(item?.label||sub));
       if(!item||item.quiet)problem(shelf,'상품 분류 미확인',sub);
       else await inspect(shelf,selector);
      }
      if(attr==='labtab'&&['team','player'].includes(id)){
       const attr=id==='team'?'labscope':'dlgbase',sel='[data-'+attr+'][aria-pressed=true]';
       if(id==='player'&&process.env.YG_TIDY_LEAGUE&&phase==='end')
        await p.waitForSelector('#view-lab [data-dlgbase="lg"]:enabled',{timeout:3700});
       const prior=await p.evaluate(({sel,attr})=>document.querySelector('#view-lab '+sel)?.getAttribute('data-'+attr),{sel,attr});
       for(const scope of await p.evaluate(tab,{selector,attr})){
        if(!want(key+'/'+scope))continue;
        const item=await p.evaluate(tab,{selector,attr,id:scope});
        assert.equal(await p.evaluate(({sel,attr})=>document.querySelector('#view-lab '+sel)?.getAttribute('data-'+attr),{sel,attr}),scope);
        await inspect(identify(key+'/'+scope,row[0],child[1]+' · '+item.label),selector);
       }
       if(prior)await p.evaluate(tab,{selector,attr,id:prior});
      }
     }catch(e){problem(child,'탭',e);}
   }
  }
 }
 try{
  ctl(liveGame?playing(d):idle(d));
  await F.setup(p,skin);await p.addInitScript(setPage,area);
  if(palette)await p.addInitScript(t=>localStorage.setItem('yagobi.theme',t),palette);
  for(const [name,{before:body}] of before){
   if(!name.endsWith('.js')&&!name.endsWith('.css'))continue;
   await p.route(u=>u.origin===url&&u.pathname==='/'+name,r=>r.fulfill({contentType:name.endsWith('.css')?'text/css':'application/javascript',body}));
  }
  // YG_TIDY_LEAGUE=1로 기본 표본에서 잠긴 리그 백분위 탭도 따로 확인한다.
  if(process.env.YG_TIDY_LEAGUE&&phase==='end')await p.route(u=>u.origin===url&&u.pathname==='/api/lab/league',r=>{
   const n={},q={};
   for(const g of ['CB','FB','CM','W','AM','ST']){
    n[g]=8;
    q[g]=Object.fromEntries(['xg','shots','xa','kp','cc','drb','prog','tkc','int','pcp'].map(k=>[k,k==='pcp'?[48,55,60,68,72,79,85,90]:[0,.1,.2,.4,.7,1,1.6,2]]));
   }
   return r.fulfill({json:{c:d.careerRaw||d.career,div:d.division,date:d.gameDate.slice(0,10),season:d.season,n,q,p:[]}});
  });
  if(area==='rooms'&&phase==='end')await p.route(u=>u.origin===url&&u.pathname==='/api/season-merit',route=>{
   const players=d.squad.map((p,i)=>({...p,score:94-i,grade:i<3?'A':i<14?'B':'C',
    group:p.pos,parts:[{label:'출전',value:8,max:10}]}));
   const outline=(name,lines)=>{
    const slots=lines.flatMap((row,y)=>row.map((j,x)=>({
     id:players[j].id,role:players[j].pos,row:y,col:x,candidates:[players[j].id,players[(j+11)%22].id]
    })));
    return {name,filled:11,total:slots.reduce((a,t)=>a+players.find(p=>p.id===t.id).score,0),slots};
   };
   return route.fulfill({json:{career:d.career,season:d.season,club:d.club,gameDate:d.gameDate,played:d.status.played,players,shapes:[
     outline('4-2-3-1',[[0],[4,3,2,1],[5,7],[9,6,10],[8]]),outline('4-4-2',[[0],[4,3,2,1],[9,5,7,6],[8,10]])
   ]}});
  });
  if(area==='pop'){
    api=popupFixtures();
    const mockFS={readFileSync:f=>source(path.basename(f)),existsSync:fs.existsSync};
    await api.wire(p,url,mockFS);
    // srv.py는 알 수 없는 API에 {}를 돌려준다. 실제 SetupJson의 목록으로 연결 탭 본문까지 확인한다.
    await p.route(u=>u.origin===url&&u.pathname==='/api/ai/setup',r=>r.fulfill({json:{
     engine:'off',ready:false,cli:[],providers:[{id:'custom',label:'가상 제공자',needsKey:true}]
    }}));
  }
  await p.goto(url+'/');await F.ready(p,skin);
  if(phase==='end'&&!liveGame&&area!=='header'){
    await p.evaluate(seed);
    if(sweep)await p.evaluate(()=>{
     // skin-extra-v12. A dated manual note, well inside this season, suffices
     // even if all recorded starting XI roles produce the same formation.
     const d=YG.state.data,k=t=>YG.careerKey(d,t),get=t=>YG.loadJson(k(t),{}),put=(t,v)=>YG.saveJson(k(t),v);
     const mark=get('tactic'),date=d.matches[12].date;
     put('tactic',{...mark,chg:[...(mark.chg||[]),{club:d.club,season:d.season,d:date,w:'수비 라인',to:'높게'}]});
     const store=get('oneq'),facts=get('matches').list;
     const latest=d.recent[0],past=d.matches.filter(x=>x.date<latest.date).slice(-6);
     // Use the 75'+ rule on the recorded goals. Do not manufacture a goal
     // for a player without appearances in the visitors' incomplete XI.
     const tuple=x=>{
      const g=facts.find(r=>r.date===x.date);
      const times=g.ev.filter(e=>e.k==='goal'&&e.home!==x.home).map(e=>e.t);
      if(times.length!==x.ga)throw Error('실점 기록 불일치 '+x.date);
      const late=times.filter(t=>t>=75);
      return [+x.date.replace(/-/g,''),+x.home,x.gf,x.ga,late.length,...late];
     };
     const ev=past.map(tuple),today=tuple(latest),n=ev.reduce((a,x)=>a+x[4],0);
     if(ev.length!==6||ev.filter(x=>x[4]).length<2||!ev.slice(-4).some(x=>x[4])||today[4])throw Error('막판 실점 질문 근거 부족');
     const a={club:d.club,season:d.season,kind:'late',comp:latest.comp,date:latest.date,home:latest.home,
      opp:latest.opp,n,was:n,g:today[4],st:'safe',change:n,teams:past.map(x=>x.opp),ev,today};
     put('oneq',{...store,log:[a,...store.log.filter(q=>q.date!==a.date).map(q=>q.kind==='streak'&&q.st==='on'?{...q,change:1}:q)]});
     (YG.state.dirty||={}).now=true;
    });
    await p.evaluate(()=>YG.records?.flush?.());
  }
  for(let i=0;i<5&&await p.locator('body.ov-open,body.pm-open,.sy-sum').count();i++){
   await p.keyboard.press('Escape');await p.waitForTimeout(160);
  }
  const state=await p.evaluate(()=>[YG.data().status.played,document.documentElement.dataset.theme||'dark']);
  assert.equal(state[0],d.status.played);
  if(palette){
   log('themes',[skin,palette,width,area,phase,state[1]]);
   assert.equal(state[1],palette,theme+' palette');
  }
  if(theme==='light'||theme==='dark')assert.equal(state[1],theme);
  if(area==='header'){
   const row=identify('rooms', '방 메뉴','방 일곱 개 · 125%');
   await inspect(row,'#v6rooms');
   const nav=await p.evaluate(()=>{
    const el=document.getElementById('v6rooms'),buttons=[...el.querySelectorAll('[data-v6room]')].filter(x=>x.offsetWidth);
    return [buttons.length,el.offsetHeight,el.scrollWidth-el.clientWidth,buttons.filter(x=>x.scrollWidth>x.clientWidth+2||x.scrollHeight>x.clientHeight+3).length];
   });
   log('nav',[width,theme,phase,...nav]);
   console.log(tag,'rooms',nav.join(','));
   if(nav[0]!==7||nav[2]>1||nav[3]||theme==='light'&&nav[1]>100)log('issues',[...row,'방 메뉴 크기','#v6rooms','개수·높이·넘침·눌림',nav.join(','),1]);
   if(!shotPlan.length&&save!=='capture')await p.locator('#v6rooms').screenshot({path:path.join(out,'rooms-'+tag+(before.size?'-before':'-after')+'.png')});
   complete=true;return;
  }
  if(area==='pop'){
   const entries=await p.evaluate(d=>window.__r5register(d),{start:squad('start'),mid:squad('mid'),end:squad('end')});
   // 기본판은 픽셀 마을에서 같은 메뉴를 연다. 빈 다큐 검증은 그 판의 실제 렌더러를 쓴다.
   if(!fs.existsSync(path.join(live,'mod-club13.js'))){
    const hub=entries.find(q=>q.id==='club13');
    hub.mods='townhub';hub.label='마을 본부';
    await p.evaluate(()=>{
     const c=window.__r5cases.find(q=>q.id==='club13');
     c.mods='townhub';
     c.open=()=>YG.mods.townhub.create(YG,null).open('hero',()=>{});
    });
   }
   assert.ok(entries.length>=100,entries.length+' popup fixtures');
   // Run the hub before other fixtures simulate moving clubs or dates.
   entries.sort((a,b)=>Number(b.id==='club13')-Number(a.id==='club13'));
   for(const q of entries){
    if(!want('pop/'+q.id))continue;
    const row=identify('pop/'+q.id,'팝업',q.label);current=row;
    const absent=q.mods.split(' ').find(k=>k&&!fs.existsSync(path.join(live,'mod-'+k+'.js')));
    if(absent){problem(row,'대상 없음','이 판에 없는 모듈 '+absent);continue;}
    let close;
    try{
     if(q.id==='mvp')await p.emulateMedia({reducedMotion:'no-preference'});
     if(q.id==='club13')await p.waitForTimeout(2200);
     if(sweep&&phase==='end'&&q.id==='match')await p.evaluate(()=>{
      const item=window.__r5cases.find(x=>x.id==='match');
      item.mods+=' recq oneq';
     });
     const r=await p.evaluate(api.openCase,q.id);
     // pop-css-ready-v12
     if(sweep&&r.status==='shown'&&['shop','builder'].includes(q.id)){
      const style=q.id==='shop'?'ysShopStyle':'yg-addonbuilder-style';
      await p.waitForFunction(k=>!!document.getElementById(k)?.sheet,style,{timeout:3000});
      // A linked sheet can still be painting the transition from the previous popup.
      await p.waitForTimeout(350);
      await p.evaluate(async()=>{await document.fonts.ready;await new Promise(requestAnimationFrame);});
     }
     if(q.id==='aisetup'&&r.status==='shown')await p.waitForSelector('.as-ov .as-grid',{timeout:3000});
     if(q.id==='ovck'&&r.status==='shown')await p.waitForFunction(()=>
       document.querySelector('#ovsCss')?.sheet&&!window.__r5root?.querySelector('.ovs-msg')?.textContent.includes('불러오는 중'),null,{timeout:4000});
     if(r.status!=='shown'){
      if(sweep&&q.id==='intro'&&!dual&&r.status==='missing'){
       const proof=await p.evaluate(()=>({
        skin:document.documentElement.dataset.uiskin,mode:document.documentElement.dataset.theme||'dark',
        own:YG.ownUi?.()===true,shell:document.body.classList.contains('own-shell'),
        tour:!!document.querySelector('#v6tour'),attempted:localStorage.getItem('yagobi.v6.tour')==='1',
        welcome:localStorage.getItem('yagobi.welcome')==='show',held:!!YG.state.pmHeld,celebrate:!!document.querySelector('.celebrate')
       }));
       if(proof.own&&proof.skin===skin&&proof.mode===palette&&proof.attempted&&!proof.tour&&!proof.welcome&&!proof.held&&!proof.celebrate){
        log('exceptions',[...row,'스킨 전용 예외','#v6tour','mod-rooms.js tour()의 ownUi() 분기로 왼쪽 메뉴 소개를 만들지 않음',JSON.stringify(proof),1]);
        continue;
       }
       problem(row,'소개 조건 불일치',JSON.stringify(proof));continue;
      }
      if(q.id==='intro'&&theme==='light'&&await p.evaluate(()=>document.body.classList.contains('own-shell')&&document.documentElement.dataset.uiskin==='claude-white')){
       log('exceptions',[...row,'스킨 전용 예외','#v6tour','밝은 스킨은 방 메뉴가 위에 있어 왼쪽 안내를 명시적으로 숨김','',1]);
       continue;
      }
      problem(row,'팝업 없음',q.sel+' '+r.news?.join(','));continue;
     }
     if(q.id==='player')await p.waitForTimeout(380);
     if(['paper','matched','update','club13'].includes(q.id))await p.waitForTimeout(75);
     const selector='[data-r5pop]';
     await inspect(row,selector);
     if(['settings','ovck','state','player','league','help','patch','aisetup'].includes(q.id))await switches(row,selector,q.id);
     if(q.id==='club13')await clubhouse(row,selector,api);
     if(sweep&&phase==='end'&&q.id==='match'&&want('pop/match/ask')){
      const detail=identify('pop/match/ask',row[0],'경기 결과 · 오늘의 질문 근거');current=detail;
      const ask=p.locator(selector+' [data-fe-ask]'),page=p.locator(selector+' .fe-ask-page');
      try{
       await ask.waitFor({timeout:2300});
       await ask.click();await page.locator('.oq-graph').waitFor({timeout:2300});
       await inspect(detail,selector);
      }catch(e){problem(detail,'질문 근거',e);}
      finally{
       if(await page.isVisible()){
        await page.locator('[data-fe-back]').click();
        await page.waitFor({state:'hidden',timeout:1400});
       }
       current=row;
      }
     }
     close=q.id==='fmoff'?{state:'markup'}:await p.evaluate(api.dismiss);
     if(q.id==='phone'&&close.state==='none'){
      const min=p.locator('#ofPhone.dock [data-min]');
      if(await min.isVisible()){
       await min.click({timeout:1800});
       close={state:'clicked',hit:true,text:'최소화'};
      }
     }
     if(close.hit===false)log('issues',[...row,'닫기 가림',q.sel,'중심 '+close.at.join(',')+' · 앞 '+(close.behind||'화면 밖'),close.text||close.sel,1]);
     if(close.state==='none'){
      if(['mcman','continue'].includes(q.id))await p.evaluate(()=>document.body.click());
      else{await p.keyboard.press('Escape');if(q.id==='find')await p.keyboard.press('Escape');}
     }
    }catch(e){problem(row,'팝업',e);}
    finally{
     try{
      const tried=close&&['clicked','none'].includes(close.state);
      if(tried)await p.waitForFunction(()=>{
       const el=window.__r5root;
       return !el?.isConnected||el.hidden||el.classList.contains('out')||!el.offsetWidth||getComputedStyle(el).visibility==='hidden';
      },null,{timeout:550}).catch(()=>{});
      const closed=await p.evaluate(api.cleanup,q.id);
      if(close){
       const how=close.state!=='none'?close.state:['mcman','continue'].includes(q.id)?'바깥':'Esc';
       log('close',[...row,how,close.hit??'',tried?closed:'',close.text||close.sel]);
       if(tried&&!closed&&q.id==='cday'&&how==='Esc')log('exceptions',[...row,'상태 알림',q.sel,'mod-compday의 알림은 15초 또는 60초 뒤 사라짐 · 원래대로는 설정을 되돌리는 단추','',1]);
       else if(tried&&!closed)log('issues',[...row,'닫기 미확인',q.sel,how+' 뒤에도 보임 · 모의 검사 정리 전',close.text||close.sel,1]);
      }
     }catch(e){problem(row,'정리',e);}
     if(q.id==='mvp')await p.emulateMedia({reducedMotion:'reduce'});
    }
   }
   complete=true;return;
  }

  if(liveGame){
   const row=identify('live','매치센터','31분');current=row;
   await p.waitForFunction(()=>window.YG?.mods?.fanchat?._debug?.()?.snap?.min>=30,null,{timeout:14000});
   await p.evaluate(()=>{if(YG.state.view!=='game')YG.navGo('game');});
   await p.waitForSelector('#view-game [data-lcol2=chat],#view-game [data-fc]');
   await inspect(row,'#view-game');
   await switches(row,'#view-game','live');
   if(!await p.locator('#view-game [data-fc]').first().isVisible())await p.evaluate(()=>document.querySelector('#view-game [data-lcol2=chat]')?.click());
   await p.waitForSelector('#view-game [data-fcgear]');
   await switches(identify('live/chat','매치센터','팬 채팅'),'#view-game [data-fc]','chatTabs');
   await p.locator('#view-game [data-fcgear]').first().evaluate(el=>el.click());
   const panel='#view-game [data-fc] .fc-set';
   await p.waitForSelector(panel);
   await p.evaluate(sel=>document.querySelectorAll(sel+' details').forEach(el=>el.open=true),panel);
   await inspect(identify('live/settings','매치센터','채팅 설정'),panel);
   complete=true;return;
  }
  const all=await p.evaluate(rooms.list);
  assert.equal(new Set(all.map(t=>t.room)).size,7);
  assert.equal(all.filter(t=>t.ch).length,12);
  if(area==='rooms'&&want('header'))for(const sel of ['#v6rooms','header.top'])if(await p.locator(sel).first().isVisible())
   await inspect(identify('header/'+(sel[0]==='#'?'rooms':'top'),'방 메뉴',sel),sel);
  for(const r of all){
   const key=mainKey(r);
   if(area==='other'&&!['now','game','report/home'].includes(key))continue;
   if(!want(key))continue;
   const row=identify(key,r.rn,r.name);current=row;
   try{
    if(area==='rooms'&&r.k==='analysis'&&phase==='end')await p.evaluate(seedMap);
    const info=await p.evaluate(enter,r);
    if(!info.ok){problem(row,'탭을 열지 못함',info.actual+' '+info.selector+' '+info.title);continue;}
    if(r.ch)await p.waitForFunction(page=>YG.state.rvPage===page&&
       document.querySelector('#view-review')?.innerText.trim().length>15&&
       !document.querySelector('#view-review .mod-wait'),r.ch,{timeout:1800});
    await inspect(row,info.selector);
    if(area==='rooms')for(const el of info.extra.filter(x=>x==='#v6bar'||x==='#v6sub'||x==='#rsubs'))
      await inspect(identify(key+'/nav/'+el.slice(1),r.rn,r.name+' · 메뉴'),el);
    if(wantSheet){
     await p.evaluate(async()=>{await document.fonts.ready;window.scrollTo({top:0,behavior:'instant'});});
     const snap=await p.screenshot({type:'jpeg',quality:88,animations:'disabled',scale:'css'});
     frames.push({image:snap.toString('base64'),label:[String(++index).padStart(2,'0'),r.rn,r.name].join('  /  ')});
     if(frames.length===12){await sheet(p,frames.splice(0),theme,Math.ceil(index/12));await p.bringToFront();}
    }
    if(area==='rooms'&&mode!=='sheets'){
     await switches(row,info.selector,r.ch?'report':r.k,()=>p.evaluate(enter,r));
     if(sweep&&phase==='end')await extraRoom(row,r);
     if(r.k==='youth'&&phase==='end')await youth(row,info.selector);
     if(r.ch&&phase==='end'){
      if(['home','table','players','market','club','next'].includes(r.ch))
       try{await originals(row,info.selector,r.ch);}catch(e){problem(row,'원래 기록',e);}
      if(['home','table','players','market','honours','club','next'].includes(r.ch))await chapter(row,info.selector,r);
     }
     // The video-save button starts a download. Check its real dialog renderer
     // and progress marks in preview only. Do not start a recording or save.
     if(r.ch==='home'&&phase==='end'&&want('report/home/reel')){
      await p.evaluate(async()=>{
       if(!YG.mods.seasonreel)await new Promise((resolve,reject)=>YG.loadMod('seasonreel',resolve,()=>reject(Error('시즌 영상 모듈 없음'))));
       const root=document.createElement('dialog');root.id='reel11';
       const {marks}=YG.mods.seasonreel._.view(root);
       marks({duration:12,scenes:['시작','시즌 순위','경기 결과','결산'].map((title,i)=>({title,a:i*3}))})(6);
       document.body.append(root);root.showModal();
      });
      const movie=identify('report/home/reel',r.rn,'시즌 영상 · 저장 화면 미리보기');
      try{await inspect(movie,'#reel11');}
      finally{
       await p.evaluate(()=>{const x=document.querySelector('#reel11');x.close();x.remove();});
       if(sweep)log('close',[...movie,'미리보기 닫기','',await p.locator('#reel11').count()===0,'저장 없이 닫음']);
      }
     }
    }
   }catch(e){problem(row,'방',e);}
  }
  if(frames.length)await sheet(p,frames.splice(0),theme,Math.ceil(index/12));
  complete=true;
 }catch(e){problem(current,'단계',e);}
 finally{
   await ctx.close();
   const seconds=Math.round((Date.now()-t0)/100)/10;
   log('stages',[mode==='sheets'?'sheets':area,width,theme,phase,total-n0,failures-f0,seconds,+complete,+!!targets.length]);
   console.log(tag,'pages',total-n0,'failures',failures-f0,seconds+'s');
 }
}

// Isolated host windows. The large page supplies its own fan feed. No real
// WebView2 bridge, messaging, FM interaction, saved profile or external URL.
log('windows',['방','화면','화면 폭','테마','시점','경로','웹 주소','번들','화면 높이','요청 폭','요청 높이','창 폭','창 높이','영역 폭','영역 높이','스킨 적용','표시 요청','상태'],true);
let priorLean;
function windowSources(){
 if(!priorLean){
   priorLean=new Map([...before].filter(([k])=>/\.(js|html|css)$/.test(k)).map(([k,x])=>[k,x.before]));
   // A source-only diff does not include either bundled script. Regenerate
   // the two old bundles in memory, never over the on-disk edition.
   if(before.size)require('./r6_lean.cjs')(live,priorLean);
 }
 return priorLean;
}
function windowFixture({kind,limit,board}){
 window.chrome=window.chrome||{};
 const state=window.__tidyWindow={ask:null,shown:false};
 window.chrome.webview={addEventListener(){},removeEventListener(){},postMessage(s){
   if(typeof s!=='string')return;
   const a=/^ov:show:(\d+)x(\d+)$/.exec(s)||/^side:on:(?:right|left|other):(\d+):(\d+)$/.exec(s);
   if(a){state.ask=[+a[1],+a[2]];state.shown=true;}
   if(s==='ov:hide')state.shown=false;
 }};
 // The script receives only the desktop capabilities of its own kind.
 if(kind==='side'||kind==='source'){
   window.__yagobiShell=true;window.__yagobiZoom=true;window.__yagobiZoomWide=true;
   window.__yagobiFrameless=true;window.__addonHost=1;window.__ovAll=1;
 }else Object.assign(window,{__ovMax:limit,__ovAll:1,__ovGrip:1,__ovGlass:1,__ovHot:3,__ovBar:1,__ovType:1});
 if(!localStorage.getItem('yagobi.overlay')){
   localStorage.setItem('yagobi.overlay',JSON.stringify({on:true,chat:true,ck:true,when:'match'}));
   localStorage.setItem('yagobi.fanchat',JSON.stringify({on:true,ov:true,play:true,cast:true,live:true,don:true,mission:true,emo:true}));
   localStorage.setItem('yagobi.ovckpill','1');
 }
 if(kind==='stage'){
   // One virtual board card, with the same key and expiration as the normal
   // producer. Only drawing and placement are in scope on this page.
   localStorage.setItem('yagobi.boardchat.v1',JSON.stringify({...board,at:Date.now()}));
 }
}
async function windowWalk({context,url,ctl},d,phase,skin,width,area){
 const h=width===2200?1238:width===1920?1080:width===1280?800:900;
 const theme=shortSkin(skin),limit=Math.max(300,Math.min(760,Math.floor(h*.75)));
 const start=Date.now(),n0=total,f0=failures;
 const row=(name,key)=>[area==='side'?'옆 창':'경기 오버레이',name,width,theme,phase,area+'/'+key];
 let current=row('준비','init'),complete=false;
 const ctx=await context({viewport:{width,height:h},screen:{width,height:h},deviceScaleFactor:1,reducedMotion:'reduce',acceptDownloads:false});
 const map=windowSources(),status=new WeakMap();
 const wait=(p,cond,arg)=>p.waitForFunction(cond,arg,{timeout:9000});
 const urls={side:'/?mini=1&side=1',source:'/',chat:'/?overlay=1',ck:'/?overlay=1&ck=1',stage:'/?overlay=1&st=1'};
 const sized=async(p,w,height)=>{
   const st=status.get(p);
   if(st.w===w&&st.height===height)return;
   await st.cdp.send('Emulation.setDeviceMetricsOverride',{width:w,height,screenWidth:width,screenHeight:h,deviceScaleFactor:1,mobile:false});
   st.w=w;st.height=height;
 };
 async function open(kind){
  const p=await ctx.newPage();
  try {
  p.on('dialog',d=>d.dismiss());
  p.on('pageerror',e=>problem(current,'스크립트',e.message+' '+String(e.stack||'').split('\n')[1]?.replace(/http:\/\/127.*?\//,'')));
  p.on('console',e=>{if(e.type()==='error'&&/Yagobi side/.test(e.text()))problem(current,'옆 창',e.text().slice(0,120));});
  p.setDefaultTimeout(9000);
  status.set(p,{cdp:await ctx.newCDPSession(p),kind});
  const startSize={side:[372,560],source:[width,h],chat:[460,limit],ck:[440,limit],stage:[width,h]}[kind];
  await sized(p,...startSize);
  await F.setup(p,skin);
  await p.addInitScript(setPage,area);
  const board=kind==='stage'?{mid:[d.gameDate,d.club,d.table[1].team].join('|'),min:32,
   cards:[{key:'stat',k:'stat',tag:'전반',main:'점유율',a:'38%',b:'62%',sub:d.club+' · '+d.table[1].team}]}:null;
  await p.addInitScript(windowFixture,{kind,limit,board});
  if(map.size)await p.route(u=>u.origin===url&&map.has(u.pathname.slice(1)||'index.html'),r=>{
    const k=new URL(r.request().url()).pathname.slice(1)||'index.html';
    return r.fulfill({contentType:k.endsWith('.js')?'text/javascript':k.endsWith('.css')?'text/css':'text/html',body:map.get(k)});
  });
  await p.goto(url+urls[kind]);
  await wait(p,()=>!!window.YG?.state?.data?.club);
  await p.evaluate(()=>document.fonts.ready);
  return p;
  }catch(e){await p.close().catch(()=>{});throw e;}
 }
 async function observe(p,name,key,selector){
  current=row(name,key);
  const {kind}=status.get(p);
  if(!want(current[5]))return;
  await p.waitForSelector(selector,{state:'visible'});
  await wait(p,()=>window.__tidyWindow.shown);
  // Use CSS pixels at 100% in the mock. The chat and checklist request
  // their own client size, the stage uses the full simulated game screen.
  for(let i=0;i<3;i++){
    await p.evaluate(()=>new Promise(res=>requestAnimationFrame(()=>requestAnimationFrame(res))));
    const wh=await p.evaluate(()=>window.__tidyWindow.ask);
    if(!wh)break;
    let [w,y]=wh;
    if(kind==='stage'){w=width;y=h;}
    else if(kind==='side'){w=Math.min(width,w);y=Math.min(h,y);}
    else{w=Math.max(120,Math.min(kind==='ck'?1400:900,w));y=Math.max(24,Math.min(limit,y));}
    if(status.get(p).w===w&&status.get(p).height===y)break;
    await sized(p,w,y);
  }
  const m=await p.evaluate(sel=>{
    const root=document.querySelector(sel),r=root.getBoundingClientRect(),n=window.__tidyWindow;
    return {entry:window.__ygEntry,missing:!!window.__ygMissing,role:YG.isHelper,visible:!!n.shown&&!document.hidden&&!!r.width&&!!r.height,ask:n.ask||['',''],
     skin:document.documentElement.dataset.uiskin||'',w:innerWidth,h:innerHeight,
     width:Math.round(r.width),height:Math.round(r.height),left:Math.round(r.left),top:Math.round(r.top),
     live:!!YG.state?.data?.liveMatch?.match?.live,failed:root.innerText?.includes('지금 그리지 못했어요')};
  },selector);
  const side=kind==='side',wantLive=!side||key.startsWith('live'),entry=side?'/mod-minilean.js':'/mod-ovlean.js';
  const state=[];
  if(m.entry!==entry||m.missing||m.role!==(!side))state.push('진입 파일 또는 창 역할');
  if(!m.visible)state.push('안 보임');
  if(m.failed||m.live!==wantLive)state.push('경기 상태 또는 그리기');
  if(m.skin!==skin)state.push('스킨 확인');
  log('windows',[...current,urls[kind],m.entry,h,...m.ask,m.w,m.h,m.width,m.height,m.skin,+m.visible,state.join(' · ')||'열림']);
  const r=await p.evaluate(audit,sweep?{palette:true,selector}:selector);
  const note=(k,why)=>r.rows.push([k,selector,why,name,1,false]);
  if(state.length)note('보조 창 상태',state.join(' · '));
  if(m.left< -2||m.width+m.left>m.w+2||!side&&(m.top< -2||m.height+m.top>m.h+2))
   note('창 바깥 영역','화면 '+width+'×'+h+' · 창 '+m.w+'×'+m.h+' · 영역 '+m.width+'×'+m.height+' @ '+m.left+','+m.top);
  // The FM picture behind translucent panels is not represented by the
  // synthetic browser canvas. Never certify opaque contrast from that canvas.
  if(!side)for(const item of r.rows)if(item[0]==='대비'){item[0]='대비 추정';item[2]='FM 배경 미포함 · '+item[2];}
  report(current,selector,r);
 }

 async function side(){
   ctl(idle(d));current=row('포털','home');
   const p=await open('side');
   const root='#view-mini .sd',press=async cmd=>p.locator(root+' button'+cmd).first().evaluate(b=>b.click());
   await p.waitForSelector(root+' [data-sd=paper]');
   await observe(p,'포털','home',root);
   await press('[data-sd=opt]');
   await observe(p,'옆 창 설정','settings',root+'.full:has(.sd-set)');
   await press('[data-sd=opt]');
   if(want('side/paper')){
    current=row('오늘 신문','paper');
    try{
     await press('[data-sd=paper]');
     await observe(p,'오늘 신문','paper',root+'.paper');
     await press('[data-sd=back]');
    }catch(e){problem(current,'오늘 신문',e);await p.keyboard.press('Escape');}
   }
   await press('[data-sd=menu]');
   await observe(p,'화면 고르기','menu',root+'.full:has(nav)');
   const tabs=await p.locator(root+' nav [data-sd=hand]').evaluateAll(xs=>xs.map(b=>[b.dataset.v,b.textContent]));
   if(!tabs.length)problem(current,'탭 없음','옆 창 화면 고르기');
   for(const [id,label] of tabs){
    if(!want('side/tab='+id))continue;
    if(!await p.locator(root+' nav').count())await press('[data-sd=menu]');
    current=row(label,'tab='+id);
    try{
     await press('[data-sd=hand][data-v="'+id+'"]');
     await observe(p,label,'tab='+id,root+'.full');
    }catch(e){problem(current,'옆 창 화면',e);await p.keyboard.press('Escape');}
   }
   const resize=async(type,key,label)=>{
    await press('[data-sd=size][data-v="'+type+'"]');
    await observe(p,label,key,root+'.'+type);
   };
   await resize('slim','slim','좁은 창');
   await resize('fold','fold','접은 창');
   // The folded window itself is the one allowed expand action.
   await p.locator(root+'.fold').evaluate(b=>b.click());
   await press('[data-sd=size][data-v=full]');
   current=row('경기 중','live');
   ctl(playing(d));
   await wait(p,()=>YG.state.data?.liveMatch?.match?.live&&document.querySelector('#view-mini .sd-ttl b')?.textContent==='경기 중');
   await observe(p,'경기 중','live',root+'.full');
   await resize('slim','live/slim','경기 중 좁은 창');
 }
 async function overlay(){
   ctl(playing(d));
   if(want('overlay/chat')){
    current=row('팬 채팅','chat');
    let main;
    try{
     main=await open('source');
     await wait(main,()=>!!window.YG?.ybx_?.lead?.()&&!!YG.ybx_.C()?.prev&&!YG.ybx_.C().syncAt);
     const chat=await open('chat');
     try{
      await chat.waitForSelector('#ovFan .ov-fan:not(.ovf-chip,.ov-fan-sample)');
      await observe(chat,'팬 채팅','chat','#ovRoot');
     }finally{await chat.close();}
    }catch(e){problem(current,'팬 채팅',e);}
    finally{await main?.close();}
   }
   // The checklist and the board do not need the producer. Retire each
   // browser page before opening the next to keep the audit serial.
   if(want('overlay/ck')){
    current=row('경기 화면 단추','ck');
    let p;
    try{
     p=await open('ck');
     await p.waitForSelector('#ovRoot [data-ovkopen]');
     await observe(p,'경기 화면 단추','ck','#ovRoot');
     await p.locator('#ovRoot [data-ovkopen]').first().evaluate(b=>b.click());
     current=row('경기 화면 설정 목록','ck/list');
     await p.waitForSelector('#ovRoot .ovk-pill.open');
     await observe(p,'경기 화면 설정 목록','ck/list','#ovRoot');
    }catch(e){problem(current,'설정 단추',e);}
    finally{await p?.close();}
   }
   if(want('overlay/stage')){
    current=row('정보판','stage');
    let p;
    try{
     p=await open('stage');
     await p.waitForSelector('#stBoard #ovBoard',{timeout:4500});
     await p.waitForTimeout(1050);
     await observe(p,'정보판','stage','#stBoard #ovBoard');
    }catch(e){problem(current,'정보판',e);}
    finally{await p?.close();}
   }
 }
 try{
  if(area==='side')await side();else await overlay();
  complete=true;
 }catch(e){problem(current,'보조 창',e);}
 finally{
  await ctx.close();
  const secs=Math.round((Date.now()-start)/100)/10;
  log('stages',[area,width,theme,phase,total-n0,failures-f0,secs,+complete,+!!targets.length]);
  console.log(area,theme,phase,width,'pages',total-n0,'failures',failures-f0,secs+'s');
 }
}

async function main(){
 assert.ok(['all','rooms','pop','live','other','header','sheets','side','overlay','windows','skins'].includes(mode));
 const areas=['side','overlay','windows'].includes(mode)?[]:mode==='all'||sweep?['rooms','pop','live']:mode==='sheets'?['rooms']:mode==='other'?[]:[mode];
 for(const phase of phases){
  const d=squad(phase);
  await withCase(live,async env=>{
   for(const [skin,palette,dual] of skinJobs())for(const width of widths)for(const area of areas){
    if(mode==='sheets'&&width!==1920)continue;
    if(area==='pop'&&!want('pop')||area==='live'&&!want('live')||area==='rooms'&&targets.length&&targets.every(key=>/^(pop|live|overlay|side)(\/|$)/.test(key)))continue;
    await walk(env,d,phase,skin,width,area,palette,dual);
   }
   if(['all','side','overlay','windows'].includes(mode)){
    for(const skin of skins)for(const width of widths)for(const area of ['side','overlay']){
     if((mode==='all'||mode==='windows'||mode===area)&&want(area))await windowWalk(env,d,phase,skin,width,area);
    }
   }
   if(mode==='other'||mode==='all'&&!targets.length&&widths.includes(1920)&&skins.length===2){
    const other=mode==='other'?csv(skinList,rest):rest;
    for(const skin of other)await walk(env,d,phase,skin,1920,'other');
   }
  },{data:d,timeout:sweep?10800000:3000000});
 }
 console.log('총 화면',total,'열기 실패·오류',failures,'판별 미포함',skips);
 assert.ok(total>0,'no matching screens');
 assert.equal(failures,0,'see failures.tsv');
}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
