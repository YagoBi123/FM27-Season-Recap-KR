// node dev/checks/cases/potm_look_test.js <live directory> [screenshot folder]
const fs=require('node:fs'),path=require('node:path'),{run}=require('./potm_test');
// The old WebView-only assertions are retained under a separate explicit run.
// A current pass makes no claim about those removed windows or native FM rendering.
const retired = process.env.YAGOBI_TEST_PART === 'retired-overlay';
console.log(retired ? 'RETIRED overlay checks requested' : 'CURRENT · 이달의 선수 화면과 중계 노트 3종 / retired-overlay 별도');
const dest=process.argv[3] && path.resolve(process.argv[3]);
const inks = require('../../../skins/claude-classic/inks.json');
const skins = ['claude-classic', ...inks.map(i => 'claude-classic+' + i.id)];   // a theme, or 'theme+colour'

async function useSkin(page, name) {
  const [skin, ink = ''] = name.split('+');
  await page.evaluate(([id, k]) => window.YG.uiSkin(id, k), [skin, ink]);
  await page.waitForFunction(([id, k]) => {
    const root = document.documentElement, link = document.getElementById('uiskinCss');
    return root.dataset.uiskin === id && (root.dataset.uiink || '') === k && link && !!link.sheet &&
      !document.querySelector('link[data-uiskin-old]') &&
      getComputedStyle(root).getPropertyValue('--uiskin-ok').trim() === id;
  }, [skin, ink], {timeout: 7000});
  // The app runs its own safety check 60 ms after the link loads.
  await page.waitForTimeout(90);
  await page.evaluate(async id => {
    await document.fonts.ready;
    if (document.documentElement.dataset.uiskin !== id) throw Error('Skin fallback: ' + id);
  }, skin);
}


// Stand-in for /img/face. The actual application uses faceHtml, including its shirt fallback.
function sample(n) {
  const tone=['#414754','#434956','#363c4a','#343848'][n%4],shirt=n===3?'#26504e':'#812142';
  const hair=['M73 96Q67 24 131 30Q189 31 184 97Q143 42 73 96Z','M73 91Q71 31 111 30L162 32Q188 39 185 95L171 71Q129 86 86 62Z',
    'M74 79C53 42 88 34 92 36Q116 11 141 29Q175 24 177 51Q193 59 181 92L170 69Q120 75 90 58Z'][n%3];
  return '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="320" viewBox="0 0 256 320">'+
    '<defs><linearGradient id="head"><stop stop-color="#272c39"/><stop offset="1" stop-color="'+tone+'"/></linearGradient>'+
    '<linearGradient id="body"><stop stop-color="#4f122a"/><stop offset=".56" stop-color="'+shirt+'"/><stop offset="1" stop-color="#5e1830"/></linearGradient></defs>'+
    '<path d="M18 321Q21 224 69 202L109 182H147L188 202Q234 222 238 321Z" fill="url(#body)"/>'+
    '<path fill="#f2a900" d="M99 187L128 226L157 187L151 181L128 205L105 181Z"/>'+
    '<path fill="url(#head)" d="M108 143H148V188L128 211L108 188Z"/><ellipse cx="128" cy="100" rx="55" ry="69" fill="url(#head)"/>'+
    '<path d="'+hair+'" fill="#161b26"/></svg>';
}
async function setup(page) {
  await page.route('**/img/face/*',r=>{
    const id=parseInt(r.request().url().split('/').pop(),10);
    return r.fulfill(id===99 ? {status:404,body:''} : {contentType:'image/svg+xml',body:sample(id)});
  });
  await page.waitForFunction(()=>document.getElementById('pm-style')?.sheet);
  await page.evaluate(retired=>{
    const {d}=pmTest, P=YG.potm;
    localStorage.setItem('yagobi.v6.tour','1');
    document.querySelector('#v6tour button')?.click();
    localStorage.setItem('yagobi.welcome','done');
    YG.state.dirty={now:true}; YG.go('now');
    const k=YG.careerKey(d,'potm'), s=YG.loadJson(k,{}), a=s['2027-11'];
    if (!a || !document.querySelector('#view-now .pm-cand')) throw Error('No real candidate board');
    window.pmDemo={k,a,s};
    d.gameDate='2027-12-01'; P.screen(d);
    if (!document.querySelector('.pm-dialog')) throw Error('Poster did not open');
    document.querySelector('.pm-dialog .pm-x').click();
    YG.state.dirty.records=true; YG.go('records');
    if (document.querySelectorAll('#view-records .pm-k>*').length!==12) throw Error('No real shelf');
    const node=document.createElement('div'); node.id='pm-scene';
    node.style.cssText='position:fixed;inset:0;z-index:20000000;display:grid;place-items:center;background:radial-gradient(ellipse at 50% 45%,#1b1d29,#0c0e15 80%);overflow:auto';
    document.body.appendChild(node);
    const published=YG.loadJson(k,{});
    window.pmPanels={
      poster:P.poster(d,a),candidates:'<div class="pm-home">'+P.candidates(a)+'</div>',shelf:P.shelf(d,published),
      ranking:P.ranking(d,'kp'),leaders:P.leaderHtml(d,'2027-11'),
      fallback:P.leaderHtml(d,'2027-11').replace(/\/img\/face\/\d+/g,'/img/face/99')
    };
    window.pmLegacy=retired;
    // Test all three note payloads used by the active board. Only its old
    // 480x64 browser renderer (six sizes/skins) has gone away.
    for(const [id,l1,l2] of [['lgrank',/Pointon/,/공동 2위/],['mlead',/Devlin/,/Pointon/],['potmc',/Swan.*4골/,/경기 · 평균 평점/]]){
      const n=pmNote(id), el=document.createElement('div');
      if(!n||!l1.test(n.l1)||!l2.test(n.l2))throw Error('note payload '+id);
      el.innerHTML=n.g;
      if(!el.querySelector('.pm-note-'+id))throw Error('missing note picture '+id);
    }
    if(retired){
    const prior=YG.loadJson('yagobi.overlay',{})||{};
    let notes='';
    for(const slim of [false,true]){
      YG.saveJson('yagobi.overlay',{...prior,gslim:slim});
      notes+='<section class="gsroot gt-on'+(slim?' gt-slim':'')+'" style="display:grid;gap:14px;background:none;position:relative;width:480px">'+
        ['lgrank','mlead','potmc'].map((id,j)=>YG.ov3.gsSkinHtml({
          pages:[{t:'note',nk:pmNote(id),cls:' even'}],i:0,mn:[23,43,76][j],tm:{cu:d.color}
        })).join('')+'</section>';
    }
    YG.saveJson('yagobi.overlay',prior);
    pmPanels.notes='<div style="display:grid;gap:32px">'+notes+'</div>';
    }
    pmPanels.all=['poster','candidates','shelf','ranking','leaders'].concat(retired?['notes']:[]).map(x=>'<div style="width:'+(x==='leaders'?630:930)+'px">'+pmPanels[x]+'</div>').join('');
    window.putPanel=(key,w)=>{
      node.innerHTML='<div style="width:'+w+'px;display:grid;justify-items:center">'+pmPanels[key]+'</div>';
      node.querySelectorAll('img').forEach(i=>i.loading='eager');
      node.scrollTop=0;
    };
    putPanel('all',940);
  },retired);
}
function audit() {
  const root=document.getElementById('pm-scene'), $=s=>root.querySelector(s), all=s=>[...root.querySelectorAll(s)];
  const assert=(v,k)=>{if(!v)throw Error(k);};
  assert(all('.pm-c').length===8 && all('.pm-lc').length===8 && all('.pm-lg li').length===10 && all('.pm-k>*').length===12,'tile count');
  const box=e=>e.getBoundingClientRect();
  assert(all('.pm-c')[0].offsetTop===all('.pm-c')[3].offsetTop && all('.pm-c')[4].offsetTop!==all('.pm-c')[3].offsetTop,'4×2 grid');
  assert($('.pm-post').offsetWidth===420 && $('.pm-post').offsetHeight===560,'poster');
  if(window.pmLegacy)assert(all('.gs').length===6 && all('.gs').every(e=>e.offsetWidth===480 && e.offsetHeight===64),'480×64 info window');
  const cut=all('.pm-c-n,.pm-k b,.pm-lc b,.pm-lg li b,.pm-lg li small,.pm-post-nm strong,.pm-c small,.g2-tx b,.gt-v,.gt-k,.g2-tx>span,.pm-post-st small')
    .filter(e=>e.clientWidth && e.scrollWidth>e.clientWidth+1).map(e=>e.className+' '+e.textContent);
  assert(!cut.length,'cropped text '+cut.join(','));
  assert(all('.pm-lg,.pm-cards,.pm-cand,.pm-lead,.pm-post').every(x=>box(x).left>=0 && box(x).right<=innerWidth+1),'horizontal bounds');
  const ctx=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  function rgb(c) {ctx.clearRect(0,0,1,1);ctx.fillStyle=c;ctx.fillRect(0,0,1,1);return [...ctx.getImageData(0,0,1,1).data].slice(0,3);}
  function lum(c) {return rgb(c).map(x=>x/255).map(x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4)).reduce((t,v,i)=>t+v*[.2126,.7152,.0722][i],0);}
  function token(x,k) {const u=document.createElement('i');u.style.color='var(--pm-'+k+')';x.appendChild(u);const value=getComputedStyle(u).color;u.remove();return value;}
  // The brightest stop behind light text, or the darkest stop behind dark text.
  const pairs=[
    ['.pm-post-tag,.pm-post-mo,.pm-post-tt,.pm-post-nm strong,.pm-post-nm small,.pm-cand-l h2,.pm-cand-l p,.pm-hide,.pm-lg-h h2,.pm-lg-h small,.pm-lg-h span','deep'],
    ['.pm-post-st b,.pm-post-st small','#180913'],['.pm-c-k,.pm-lg li:not(.us) u','deep'],['.pm-c-n,.pm-c small,.pm-cand-l strong','paper'],
    ['.pm-lead h2,.pm-lead h2 small','night'],
    ['.pm-lc small,.pm-lc b,.pm-lc strong','slate'],['.pm-tabs button[aria-pressed="true"],.pm-lg li.us u','gold'],
    ['.pm-lg li b,.pm-lg li i,.pm-lg li small,.pm-tabs button[aria-pressed="false"]','#3f3035'],
    ['.gs .gt-tab b,.gs .gt-tab s,.gs .g2-tx>b,.gs .g2-tx>span,.gs .g2-tx em,.gs .gt-v,.gs .gt-k,.gs .gt-ks,.gs .gt-v em,.gs .g2-r em','#14161e']
  ];
  let min=21,n=0;
  for(const [selector,bg] of pairs) for(const el of all(selector)) {
    if(!el.getClientRects().length)continue;
    const a=lum(getComputedStyle(el).color),b=lum(bg[0]==='#'?bg:token(el,bg)),ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    n++;min=Math.min(ratio,min);
    assert(ratio>=4.5,'contrast '+el.outerHTML.slice(0,80)+' '+ratio.toFixed(2));
  }
  return {pairs:n,min:min.toFixed(2)};
}
async function checks(page) {
  await setup(page);
  await useSkin(page,'claude-classic+claret');
  for(const [width,height] of [[1280,720],[1920,1080]]) {
    await page.setViewportSize({width,height});
    if(dest) {
      const out=path.join(dest,String(width));fs.mkdirSync(out,{recursive:true});
      await page.evaluate(()=>{
        const stage=document.getElementById('pm-scene');stage.hidden=true;stage.style.display='none';
        YG.state.dirty={records:true}; YG.go('records'); YG.rerender(); window.scrollTo(0,0);
        document.querySelector('#view-records [data-pm-show="2027-11"]').click();
      });
      await page.waitForFunction(()=>document.querySelector('.pm-dialog') && !document.querySelector('.pm-dialog').getAnimations({subtree:true}).some(a=>a.animationName==='pm-arrive' && a.playState==='running'));
      await page.screenshot({path:path.join(out,'poster-context.png')});
      await page.evaluate(()=>document.querySelector('.pm-dialog .pm-x').click());
      await page.screenshot({path:path.join(out,'records-context.png')});
      await page.evaluate(()=>{
        const d=pmTest.d;d.gameDate='2027-11-28';
        const s=YG.loadJson(pmDemo.k,{});s['2027-11']=pmDemo.a;YG.saveJson(pmDemo.k,s);
        YG.state.dirty={now:true};YG.go('now');YG.rerender();window.scrollTo(0,0);
      });
      await page.waitForFunction(()=>document.querySelector('#view-now .pm-cand') && [...document.querySelectorAll('#view-now .pm-cand img')].every(i=>i.complete));
      await page.waitForFunction(()=> {
        const el=document.querySelector('#view-now .pm-cand');
        return el && el.offsetHeight>0 && el.getBoundingClientRect().bottom <= innerHeight && !el.closest('.nf');
      },null,{timeout:6000});
      await page.waitForFunction(()=>!document.querySelector('#v6tour') &&
        [...document.querySelectorAll('#view-now .pm-home img')].every(i=>i.complete));
      await page.screenshot({path:path.join(out,'home-context.png')});
      await page.evaluate(()=>{
        const d=pmTest.d;d.gameDate='2027-12-01';YG.potm.screen(d);
        if(document.querySelector('.pm-dialog'))document.querySelector('.pm-dialog .pm-x').click();
        const stage=document.getElementById('pm-scene');stage.hidden=false;stage.style.display='grid';
      });
      for(const [key,w] of Object.entries({poster:420,candidates:900,shelf:1040,ranking:730,leaders:610,...(retired?{notes:510}:{})})) {
        await page.evaluate(([k,w])=>window.putPanel(k,w),[key,w]);
        await page.waitForFunction(()=>[...document.querySelectorAll('#pm-scene img')].every(i=>i.complete));
        await page.screenshot({path:path.join(out,key+'.png')});
        if(key==='notes') for(const id of ['lgrank','mlead','potmc'])
          await page.locator('#pm-scene .gs:has(.pm-note-'+id+')').first().screenshot({path:path.join(out,id+'.png')});
      }
    }
    await page.evaluate(()=>putPanel('all',940));
    for(const name of skins) {
      await useSkin(page,name);
      const result=await page.evaluate(audit);
      await page.evaluate(()=>{
        const t=document.querySelectorAll('#pm-scene .pm-post,#pm-scene .pm-cand,#pm-scene .pm-cards,#pm-scene .pm-lead,#pm-scene .pm-lg');
        for (const x of t) {x.style.removeProperty('--pm-kit0');x.style.removeProperty('--pm-kit1');}
      });
      const varied=await page.evaluate(audit);
      await page.evaluate(()=>{
        const t=document.querySelectorAll('#pm-scene .pm-post,#pm-scene .pm-cand,#pm-scene .pm-cards,#pm-scene .pm-lead,#pm-scene .pm-lg');
        for(const x of t){x.style.setProperty('--pm-kit0',pmTest.d.color);x.style.setProperty('--pm-kit1',pmTest.d.color2);}
      });
      console.log(width,name,result.pairs+varied.pairs,'pairs',Math.min(result.min,varied.min).toFixed(2));
    }
    await useSkin(page,'claude-classic+claret');
  }
  await page.evaluate(()=>putPanel('fallback',620));
  await page.waitForFunction(()=>document.querySelectorAll('#pm-scene span.pm-l-fig:not([hidden])').length===8);
  await page.setViewportSize({width:375,height:480});
  const small=await page.evaluate(()=>{
    document.getElementById('pm-scene').remove();
    document.querySelector('#view-records [data-pm-show="2027-11"]').click();
    const box=document.querySelector('dialog.pm-dialog'),post=box.querySelector('.pm-post'),r=box.getBoundingClientRect();
    return r.top>=0 && r.bottom<=innerHeight && r.width<=innerWidth && Math.abs(post.offsetWidth/post.offsetHeight-.75)<.01;
  });
  if(!small) throw Error('small poster bounds');
  if(!retired)console.log('PASS',skins.length,'skins × 2 widths, 3 note payloads, fallback and small window');
  else console.log('PASS 11 skins × 2 widths, 6 note layouts, fallback and small window');
}
run(path.resolve(process.argv[2]),checks).catch(e=>{console.error(e);process.exitCode=1;});
