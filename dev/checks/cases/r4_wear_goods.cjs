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

// Run only the generator's in-memory portion, never write its output into either distribution.
const partsCss = require('node:child_process').execFileSync(process.env.YG_PYTHON||'python',['-B','-c',
  'import pathlib,sys;f=pathlib.Path(sys.argv[1]);s=f.read_text(encoding="utf-8-sig");assert "for root in (" in s;d={"__file__":str(f)};exec(s.split("for root in (")[0],d);sys.stdout.buffer.write(d["css"].encode("utf8"))',
  path.join(CASES,'../../ovparts/build.py')],{encoding:'utf8',windowsHide:true,timeout:10000});
const p=await fixture(browser,{data,shop:{earned:9e8,snd:false,engr:{lines:[{s:'26/27',comp:'시험 리그',k:'lg'}],got:{lg:1,cup:1,unb:1}}}});
await p.route('**/v6-ovparts.css*',r=>r.fulfill({contentType:'text/css',body:partsCss}));

const s2script=read('mod-shop2.js').replace('Y.mods.shop2=S.shop2;', 'window.r4={entry,art,allKeys};Y.mods.shop2=S.shop2;');
await p.route('**/mod-shop2.js*',r=>r.fulfill({contentType:'application/javascript',body:s2script}));
await open(p);await p.waitForFunction(()=>!!YG.mods.shop10);


const app=read('app.js'),fm=read('mod-infm.js'),clip=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j)};
await p.evaluate(async ({fm,watch})=>{
  const Y=YG, S=Y.shop,X=S.__x, w=S.shop2;
  new Function(watch)();
  window.fm=new Function('Y','S',fm+';return ()=>[readOvSet(),readOvParts()]')(Y,{});
  const mods=['sbslim','stwear','singles','shelfart','shopimg','shop10','shopx','ovtart','ovtart2','ovtart3','ovtart4','ovtart5','ovtart6','ovtart7','ovtart8'];
  await Promise.all(mods.map(n=>new Promise((ok,no)=>Y.loadMod(n,ok,no))));
  const goods=[...new Set(X.SHOP.flatMap(g=>g.items.filter(r=>r[0]!=='base'&&!X.hideIt[g.cat+'.'+r[0]]&&!X.hide[g.cat]&&!/^(title|emote|voice|horn|gpack|big|pfin)$/.test(g.cat)).map(r=>g.cat+'.'+r[0])))];
  if(!X.shop2Tx(s=>{s.shop2Off={};s.eq={};s.snd=false;for(const k of goods){s.own[k]=1;if(k.startsWith('fxone.'))s.shop2Off[k]=1;}}))throw Error('fixture wallet');
  window.goods=goods;
  w.close();
},{fm:clip(fm,'  var styleSlots =','  function buildPayload('),watch:clip(app,'  // cls-attr-v1','  // cons-esc-v1')});


await p.evaluate(async()=>{
  const Y=YG,S=Y.shop, X=S.__x, w=S.shop2;
  for(const key of goods) {
    const cat=key.split('.')[0]; w.wear(key); await Promise.resolve();
    if(cat==='fxone')X.shop2Tx(s=>s.shop2Off[key]=1);else w.wear(cat+'.base');
  }
  await Promise.all([...document.querySelectorAll('link[rel="stylesheet"]')].filter(n=>!n.sheet).map(s=>new Promise(ok=>s.onload=s.onerror=ok)));
});
const report=await p.evaluate(async()=>{
  const Y=YG,S=Y.shop,X=S.__x,w=S.shop2,$=s=>document.querySelector(s);
  document.body.classList.add('v6');
  const node=document.createElement('div');
  // Minimal target fragments from app.js, mod-cardbook, mod-cast, mod-fanchat, mod-mdposter, mod-ovstage.
  // Use the live renderer for the score bar. Fixed-width body classes come from app.js.
  node.innerHTML=`
  <div id="sbSlim" class="sbs"></div>
  <div class="mtc-live full">
    <div class="mtc-subl"><span class="msl">교체</span></div>
    <div class="mfl-plot"><svg><path class="ln us" d="M0 0L10 10"/><path class="ln them" d="M10 0L20 10"/></svg><span class="mk goal us">1</span><span class="mk goal us">2</span></div>
    <div class="msr2"><div class="msr2-l"><i></i><div class="msr2-r">1<i>가</i></div><div class="msr2-r">2<i>나</i></div></div></div>
    <div class="mx-pitch"><div class="mx-p star"><span class="mx-f"><span class="initials">김</span></span><b class="mx-r t-star">9.1</b></div><div class="mx-p"><span class="mx-f"><span class="initials">이</span></span><b class="mx-r t-g">7.2</b></div></div>
    <div class="mtc-tl"><div class="mtc-ev us"><y-i class="yic yic-goal">골</y-i><b>6’</b></div></div>
    <div class="mtc-bar"><span class="spb"><i class="h">6</i><i class="a">1</i></span></div>
    <div class="mxg"><div class="mfl-plot xg"><svg><path class="ln us" d="M0 0L10 10"/><path class="ln them" d="M10 0L20 10"/></svg></div></div>
    <div class="bgm-in bmi6"><div class="bgm-w"><b>경기</b></div></div>
  </div>
  <div class="view"><div class="zt-card"><div class="zt-w"><table class="zt"><tr><td><b class="t">4</b></td></tr></table></div></div></div>
  <div class="sbh sbbc"><div class="sbh-co"><span>비서</span></div><div class="sbh-sl"><em>6’</em></div></div>
  <div id="view-deck" class="on">1</div>
  <div id="view-cards"><div class="cd-album"><div class="cd-stk"><div class="cd-slot"><i>1</i><span class="cbk-k">K</span></div></div></div></div>
  <div class="mp-tz"><div class="mp-th"><b class="mh">제목</b></div></div>
  <div class="cabinet"><div class="cab-board"><span class="cab-sign">우승</span></div></div>
  <div class="ov-fan"><div class="fc-m me"><i class="fc-bd me">나</i><b class="fc-n st-me">감독</b></div></div>
  <div class="ybng-pin"><button>빙고</button></div>
  <div class="fc-pred"><div class="fp-hd"><small>예측</small></div><div class="fp-o on"><em>홈</em></div></div>
  <div class="fpl-me"><span class="fpl-nm">감독</span></div>
  <div class="yflip-back"><span class="yc-cb">카드</span></div>
  <div class="packpop"><div class="pack-box"><h2>개봉</h2><span class="cb-kicker">팩</span></div></div>
  <div class="ynp-plate"><b>감독</b><small>시즌</small></div>
  <div class="card today"><div class="td-goal"><div class="tg-bar"><i>1</i></div></div></div>
  <div class="card ltable"><div class="lg-head"><b>리그</b></div><table><tr class="mine"><td>1</td><td>우리</td></tr></table></div>
  <div id="htOv"><div class="ht-pop"><div class="ht-hd"><b>전반</b></div></div></div>
  <div class="card mday"><h3>다음 경기</h3></div><div class="card pl-card"><h3>선수</h3></div>
  <div id="stRoot"><div id="ovCapS"><div class="cs"><div class="ph"><span class="co-av">비서</span></div><div class="pn"><div class="t">문장</div></div></div></div>
    <div id="ovScorer"><div class="fjg s1"><span class="fjg-n">득점</span></div></div></div>
  `;
  document.body.append(node);
  const board=node.querySelector('#sbSlim'), stage=node.querySelector('#stRoot');
  Y.sbSlim.render(board,{live:true,home:'시험 구단',away:'다른 구단',hs:1,as:0,comp:'시험 리그',mineHome:true,date:'2027-07-01'},{hero:1});
  const targets={bg:'.mtc-live.full',rt:'.mx-r',crown:'.mx-p.star, .mx-p.star .mx-r',flow:'.mfl-plot:not(.xg) .ln',mcsub:'.msl',flg:'.mk.goal.us',mcsea:'.msr2-r,.msr2-r i',mxf:'.initials',mclt:'.ltable tr.mine td',mctl:'.mtc-ev,.mtc-ev b',mcst:'.mtc-bar,.spb,.spb i',xgs:'.mxg .mfl-plot,.mxg .ln',mxp:'.mx-pitch,.mx-r,.mx-f',bmi:'.bgm-in,.bgm-w,.bgm-w b',q15:'.zt-card,.zt-w,.zt,.zt td,.zt .t',tl:'.yic-goal,.mtc-ev,.mtc-ev b',sbst:'#sbSlim .sbh-sc,#sbSlim .sbfm-bg,#sbSlim .sbh-ctr,#sbSlim .sbh-sc u,#sbSlim .sbh-clk,#sbSlim .sbh-bd',mcsay:'.sbh-co,.sbh-co span',ntag:'.sbh-sl em',dbg:'#view-deck',album:'.cd-stk,.cd-slot i',ccase:'.cd-slot,.cd-slot i,.cbk-k',paper:'.mp-tz,.mp-th,.mp-th .mh',troom:'.cabinet,.cab-board,.cab-sign',ovnick:'.fc-bd.me,.fc-n.st-me',ovpred:'.fc-pred,.fp-hd small,.fp-o em',ovng:'.ybng-pin,.ybng-pin button',ovbadge:'.fpl-nm',cback:'.yflip-back,.yc-cb',cpack:'.pack-box,.pack-box h2,.cb-kicker',nplate:'.ynp-plate,.ynp-plate b,.ynp-plate small',dth:'.card.today,.td-goal,.tg-bar,.tg-bar i',ltb:'.card.ltable,.lg-head,.lg-head b,.ltable td',htb:'#htOv,.ht-hd,.ht-hd b',nxc:'.card.mday,.mday h3',scb:'.card.pl-card,.pl-card h3',engr:'#sbSlim .sbd-wrap,#sbSlim .sbh',frame:'.ph,.ph .co-av',cap:'.cs,.cs .ph,.cs .t',ovfjc:'.fjg.s1,.fjg-n',ovgoal:'.fjg.s1'};
  const props='color backgroundImage backgroundColor backgroundSize backgroundPosition borderTop borderRight borderBottom borderLeft borderRadius outline boxShadow textShadow fontFamily fontSize fontWeight opacity letterSpacing filter maskImage animationName transform content stroke strokeWidth fill'.split(' ');
  function styles(sel) {
    const out=[];
    for(const e of node.querySelectorAll(sel))for(const layer of [null,'::before','::after']) {
      const s=getComputedStyle(e,layer);
      if(s.display==='none'||layer&&s.content==='none')continue;
      out.push(props.map(k=>s[k]));
    }
    return JSON.stringify(out);
  }
  const hash=s=>{let h=0;for(let j=0;j<s.length;j++)h=(Math.imul(h,31)+s.charCodeAt(j))|0;return h;};
  const preview=(item,type)=>{
    const a=r4.art(item,type),c=a.match(/data-(?:mo|gx)="([^"]+)"/);
    const focus=a.replace(/data-ovt-art="[^"]+"|--s2a-color:[^"]+"/g,'');
    return [hash(focus),c?c[1]:a.includes('<foreignObject')?'css':a.includes('<image')?'img':a.includes('s2a-shelf')?'shelf':'svg'];
  };


  function miniStyle(art,c){
    if(!art.includes('<foreignObject'))return;
    const mini=document.createElement('div');
    mini.id='ys2';
    mini.innerHTML='<div class="ys2-art ys2-scene">'+art+'</div>';
    node.append(mini);
    const computed=hash(styles('#ys2 foreignObject *'));
    const target={ovnick:'.fc-bd.me',ovbadge:'.fpl-me .fpl-nm',ovpred:'.fc-pred',cback:'.yflip-back,.yc-cb',cpack:'.pack-box',nplate:'.ynp-plate'}[c];
    const prev=target&&paint(mini.querySelector(target),c);
    mini.remove();
    return {computed,target,prev};
  }
  function paint(el,c){
    const a=getComputedStyle(el,c==='ovbadge'?'::after':null);
    return hash([a.backgroundImage,a.backgroundColor,a.content].join('|'));
  }
  function checkScore(id){
    const sc=board.querySelector('.sbh-sc'),a=getComputedStyle(sc),b=getComputedStyle(sc.querySelector('u'));
    if(id==='flip'&&b.backgroundImage==='none'||id==='dial'&&(a.boxShadow==='none'||a.backgroundImage==='none')
       ||id==='wood'&&a.backgroundColor!=='rgb(47, 29, 16)'
       ||id==='tape'&&(a.backgroundColor!=='rgb(233, 228, 212)'||b.color!=='rgb(18, 18, 18)'))throw Error('missing score face');
  }

  const out=[],slot={ovtop:'top',ovfjc:'scorer',ovpp:'pp',cap:'cap',ovother:'other',ovgoal:'goal',frame:'frame'};
  const applyStage=()=>Y.mods.stwear.apply(stage,(localStorage.getItem('yagobi.ovparts')||'')+' frame-'+(localStorage.getItem('yagobi.coframe')||''));
  for(const key of goods){
    const [c,id]=key.split('.'),it=r4.entry(key),single=Y.single(c,id);
    const rec={key,name:it.name};
    try{
      rec.tile=preview(it,'tile');
      const mini=miniStyle(r4.art(it,'scene'),c);
      if(mini)rec.computed=mini.computed;rec.scene=preview(it,'scene');
      if(it.six)for(let j=1;j<6;j++)if(!r4.art(it,'scene',j))throw Error('empty scene '+j);
      rec.prevBase=preview({cat:c,id:'base',name:'기본'},'scene');
      const web=targets[c]&&(!slot[c]||single||c==='cap'&&/^(term|pixel)$/.test(id)||c==='ovgoal'&&/^(chant|shutter)$/.test(id));
      if(slot[c])applyStage();
      const before=web&&styles(targets[c]);
      const ok=w.wear(key);await Promise.resolve();
      if(!ok||!r4.entry(key)?.wear||c!=='fxone'&&S.eq(c)!==id)throw Error('wear');
      const [set,parts]=fm();
      if(slot[c]||/^ov/.test(c))rec.payload=[set,localStorage.getItem('yagobi.ovparts')||'',localStorage.getItem('yagobi.coframe')||''];
      if(slot[c]){
        rec.fm=parts[slot[c]];
        rec.want=single||(/^s\d\d$/.test(id)&&c!=='ovgoal'?'sea':id);
        applyStage();
      }
      if(c==='ovset'){rec.fm=set;rec.want=id;}
      if(c.startsWith('fx')){rec.fm=localStorage.getItem('yagobi.moments');rec.want=c.slice(2)+'-'+id}
      if(mini?.target&&paint(node.querySelector(mini.target),c)!==mini.prev)throw Error('preview vs worn');
      if(c==='sbst')checkScore(id);
      if(web){
        const after=styles(targets[c]);
        if(c==='engr'&&!getComputedStyle(board.firstElementChild,'::after').content.includes('시험 리그'))throw Error('missing plaque');
        rec.web=after!=='[]'&&after!==before;
        rec.hash=hash(after);
      }
      if(c==='opn'||c==='cer'){
        if(c==='cer')Y.mods.shop10.ceremony('우승','시험 리그');else Y.mods.shop10.opener(id,Y.state.data);
        const show=$('.sn-ov'); rec.web=!!show?.classList.contains('k-'+id)&&show.offsetWidth>0;show?.click();
      }
      if(c==='fxone')X.shop2Tx(s=>s.shop2Off[key]=1);else w.wear(c+'.base');
      await Promise.resolve();
      if(r4.entry(key)?.wear)throw Error('still wearing');
    }catch(e){rec.err=String(e)+' '+e.stack?.slice(0,180);}
    out.push(rec);
  }
  return {out,errors:TEST_ERRORS};
});
if(process.env.YG_RUN)fs.writeFileSync(path.join(process.env.YG_RUN,'audit.json'),JSON.stringify(report,null,2));

const rows=report.out;
console.log('web',rows.filter(x=>x.web).length,'unchanged',rows.filter(x=>x.web===false).map(x=>x.key));
console.log('fm',rows.filter(x=>x.fm).length,'mismatch',rows.filter(x=>x.fm!==x.want).slice(0,2));
console.log('errors',rows.filter(x=>x.err).length,rows.filter(x=>x.err).slice(0,2));


// Stage and older overlay fragments share the real shop mirror, not a handwritten list of styles.
const stagePage=await fixture(browser,{overlay:true,data});
await stagePage.route('**/v6-ovparts.css*',r=>r.fulfill({contentType:'text/css',body:partsCss}));
const mirror=rows.filter(r=>r.payload);
await stagePage.evaluate(async ({mount,sync,targets})=>{
  const Y=YG;
  document.documentElement.className='overlay';
  document.querySelector('link[href="/app.css"]').href='/v6-ovlean.css';
  new Function('Y',mount)(Y);
  document.body.innerHTML=`
  <div id="ovRoot"><div class="f7 fjc">카드</div><div class="gs gl">골</div><div class="gs gt ys-info"><b class="gt-tab">기록</b></div>
  <div id="ovFan"><div class="ov-fan ygcast"><div class="ovf-h">응원</div><div class="fc-m"><i class="fc-bd me">감독</i><b class="fc-n st-me">나</b><span class="fc-t">힘내</span></div></div></div>
  <div class="cap-bd"><span class="co-cat">말</span></div><div class="ys-other">타 구장</div>
  <div class="ybng-pin"><button>빙고</button></div><div class="fc-pred"><div class="fp-hd"><small>예측</small></div><div class="fp-o on"><em>홈</em></div></div>
  <table class="fpl-tbl"><tr class="fpl-me"><td class="fpl-nm">감독</td></tr></table>
  </div>
  <div id="stRoot">
    <div id="ovCapS" class="stp"><div class="cs"><div class="ph"><span class="co-av">비서</span></div><div class="pn"><div class="bd"><div class="t">문장</div></div></div></div></div>
    <div id="ovScorer" class="stp"><div class="fjg s1"><span class="fjg-n">득점</span></div><div class="fjl">골</div></div>
    <div id="stBoard"><div id="ovBoard" class="w1"><div class="cb">기록</div></div></div>
  </div>
  <div class="mrcard fe">종료</div>`;
  await Promise.all(['ovt','stwear','singles'].map(n=>new Promise((ok,no)=>Y.loadMod(n,ok,no))));
  const {parts}=new Function('state','loadMod','const isOverlay=true,isCK=false,isST=false,matchSet={paint(){}};\n'+sync+'; return {parts:()=>{ovSetSync();ovPartSync()}};')(Y.state,Y.loadMod);
  const end=new Function('state','loadMod','const isOverlay=false;\n'+sync+';return ovtDress;')(Y.state,Y.loadMod);
  const el=document.querySelector('.mrcard');
  window.apply=async ([set='muk',raw='',frame=''])=>{
    localStorage.setItem('yagobi.ovset',set);localStorage.setItem('yagobi.ovparts',raw);
    parts();
    Y.mods.stwear.apply(document.querySelector('#stRoot'),raw+' frame-'+frame);
    el.removeAttribute('data-ovt');end(el);await Promise.resolve();
  };
  for(const x of targets)await apply(x.payload);
  await apply([]);
},{targets:mirror,mount:clip(read('mod-ovstage.js'),"    const st = document.createElement('style');","    document.documentElement.classList.add('ovstage');"),sync:clip(app,'  // cls-attr-v1','  // cons-esc-v1')+clip(app,'  function ovSetCss()', '  window.__ovAlt')});
await stagePage.waitForFunction(()=>[...document.querySelectorAll('link[rel=stylesheet]')].every(l=>l.sheet),null,{timeout:5000});
const details=await stagePage.evaluate(async targets=>{
  const node=document;
  const props='color backgroundImage backgroundColor backgroundSize backgroundPosition borderTop borderRight borderBottom borderLeft borderRadius outline boxShadow textShadow fontFamily fontSize fontWeight opacity letterSpacing filter maskImage animationName transform content stroke strokeWidth fill'.split(' ');
  function styles(sel) {
    const out=[];
    for(const e of node.querySelectorAll(sel))for(const layer of [null,'::before','::after']) {
      const s=getComputedStyle(e,layer);
      if(s.display==='none'||layer&&s.content==='none')continue;
      out.push(props.map(k=>s[k]));
    }
    return JSON.stringify(out);
  }

  const sample={ovnick:'.fc-bd.me,.fc-n.st-me',ovbadge:'.fpl-nm',ovpred:'.fc-pred,.fp-hd small,.fp-o em',ovng:'.ybng-pin,.ybng-pin button',
    ovset:'.ov-fan,.ovf-h,.fc-t',ovtop:'.gs.gt,.gt-tab,#ovBoard,.cb',ovgoal:'.gs.gl,.fjg.s1',frame:'.ph,.co-av',
    ovother:'.mrcard,.ys-other,.ov-fan',ovfjc:'.fjc,.fjg.s1,.fjg-n,.fjl',cap:'.cs,.pn,.cs .t,.cap-bd'};
  const base=Object.fromEntries(Object.entries(sample).map(([k,v])=>[k,styles(v)]));
  const details=[];
  for(const r of targets){
    const [cat,id]=r.key.split('.');
    if(!sample[cat])continue;
    await apply(r.payload);
    const cats=cat==='ovset'?['ovset','ovtop','ovfjc','cap','ovother','ovgoal']:[cat];
    const delta=cats.filter(k=>styles(sample[k])!==base[k]);
    details.push([r.key,delta]);
  }
  return {details,errors:TEST_ERRORS};
},mirror);
const diff=details.details.filter(([k,v])=>v.length);
console.log('stage',details.details.length,diff.length,details.errors.slice(0,3));
if(process.env.YG_RUN)fs.writeFileSync(path.join(process.env.YG_RUN,'stage.json'),JSON.stringify(details));


// 2027/28. A key can be present twice in the legacy catalog (e.g. cap.term) but has only one owner.
assert.equal(rows.length,619);
assert.deepEqual(report.errors,[]);
assert.deepEqual(details.errors,[]);
assert.deepEqual(rows.filter(r=>r.err||r.web===false||r.fm!==r.want||r.scene[0]===r.prevBase[0]).map(r=>r.key),[]);
for(const key of ['ovbadge.medal','ovpred.note','mctl.tick','mctl.note']){
  const r=rows.find(x=>x.key===key);
  for(const q of [r.scene,r.tile])assert.equal(q[1],'css',key+' mistook item for set');
}
for(const kind of ['scene','tile']){
 const seen=new Map();
 for(const r of rows){
  const key=r.key.split('.')[0]+':'+r[kind][0];
  assert.ok(!seen.has(key),kind+' shared by '+seen.get(key)+' and '+r.key);seen.set(key,r.key);
 }
}
const css=rows.filter(r=>Object.hasOwn(r,'computed'));
assert.equal(css.length,138);
assert.equal(new Set(css.map(r=>r.key.split('.')[0]+':'+r.computed)).size,138,'computed shop scenes must differ');
assert.equal(rows.filter(r=>r.web).length,270);
assert.equal(rows.filter(r=>r.fm).length,396);
const gameOnly=rows.filter(r=>!r.web&&!diff.some(([k])=>k===r.key)&&!r.key.startsWith('ovchat.'));
assert.ok(gameOnly.every(r=>r.fm));
assert.equal(gameOnly.length,121);
assert.equal(diff.filter(([k])=>k.startsWith('ovset.')).length,39);
assert.equal(diff.length,291);
assert.equal(new Set(rows.filter(x=>x.key.startsWith('sbst.')).map(r=>r.hash)).size,28);
assert.deepEqual(await p.evaluate(()=>{
 const x=YG.shop.__x;return [!!x.hide.jar,x.cat('jar').items.filter(r=>r[0]!=='base').length]
}),[true,4]);
const ret7=new Function('fixture','assert',clip(s2,'const shop=p=>','async function shots(')+clip(s2,'async function ret7(','\n}')+'\n};return ret7;')(fixture,assert);
await ret7(browser);
console.log('PASS 619 unique cosmetics toggled and previewed, 396 FM settings checked without running FM');


}
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.YG_CHROME, args:['--disable-breakpad','--disable-crash-reporter','--disable-background-networking','--disable-sync','--no-first-run','--disable-default-apps','--noerrdialogs']});try{await run(browser);}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
