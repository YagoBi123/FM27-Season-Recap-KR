'use strict';
// Use the existing offline shop fixture. Expose renderers only on the fixture response.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const LIVE=process.env.LIVE=path.resolve(process.argv[2]), cases=__dirname;
const s=fs.readFileSync(path.join(cases,'shop2_test.js'),'utf8');
const code=s.slice(s.indexOf('async function fixture('),s.indexOf('async function benchmark('))
  .replace("if (!assets.has(name))",`if (name==='mod-fanchat.js') {
    const raw=process.argv[3]==='before'?require('./r4_base.cjs').original(LIVE,name).toString():fs.readFileSync(path.join(LIVE,name),'utf8');
    const key='  Y.shop.__x = {';
    assert(raw.includes(key));
    return route.fulfill({contentType:'application/javascript;charset=utf-8',body:raw.replace(key,
      '  Y.r4={nickHtml,shEmotes,shEmoSay,shGoal,emotes:(sit,text,goal,override={})=>{const prior=C,random=Math.random;try{Math.random=()=>0;C={snap:{scorerOK:true,g:"민준",men:[{name:"민준",goals:goal,on:53}],t3Scorer:"민준",scoreOK:true,ts:0,...override}};return emoFor(sit,text,{nick:"별"},"");}finally{C=prior;Math.random=random;}}};\\n'+key)});
  }
  if (!assets.has(name))`);
const {fixture,open}=new Function('require','__dirname','LIVE','fs','path','assert','process',code+'return {fixture,open};')(require,cases,LIVE,fs,path,assert,process);
const data={career:'모의 한솔|2026-07-01',club:'모의 한솔',season:'2027/28',squad:[{name:'가상 민준',pos:'MC',apps:5}]};
async function main(browser) {
  const p=await fixture(browser,{data});await open(p);
  await p.waitForFunction(()=>!!YG.mods.shop10);
  const app=fs.readFileSync(path.join(LIVE,'app.js'),'utf8'),pages=fs.readFileSync(path.join(LIVE,'mod-seasonpages.js'),'utf8');
  const cut=(raw,a,b)=>{const i=raw.indexOf(a),j=raw.indexOf(b,i+1);assert(i>=0&&j>i);return raw.slice(i,j);};
  // Render the actual purchased fragments with fictional names and a blank face slot.
  const js=cut(app,'  function cabX(d)','  function cabPlate(d)')+
    cut(app,'  function fanOvHtml(', '\n  }')+'\n  }\n'+
    'function poster(d){const hl=["한솔","가상 구단"],history=[],done=true;'+
    cut(pages,'    var pst = sh3().poster', "\n      + '<div class=\"rc-hero")+';return cover;}';
  await p.addStyleTag({content:fs.readFileSync(path.join(LIVE,'v6-shop3.css'),'utf8')});
  const report=await p.evaluate(js=>{
    const render=new Function(`
      const d={club:"모의 한솔",season:"2027/28",careerSeasons:[{season:"2027/28",club:"모의 한솔"}]},state={data:d};
      const sh3=()=>JSON.parse(localStorage.getItem("yagobi.sh3")||"{}");
      const lastName=n=>n,faceHtml=()=>"",esc=String,ovGripHtml=()=>"",careerKey=()=>"",ovlNick=n=>n;
      const mcId=()=>1,ovChatLines=()=>4,cancelledGoal=()=>false,isOverlay=false,ovLook=()=>"b";
      const loadJson=k=>k==="yagobi.fcfeed"?{id:1,at:Date.now(),rows:[{at:Date.now(),html:"응원합니다"}]}:k==="yagobi.fanchat"?{cast:false}:null;
      ${js}
      return id=>id==="stand"?fanOvHtml(true,{}):id==="poster"?poster(d):cabX(d);
    `)();
    const S=YG.shop,X=S.__x,R=YG.r4,Z=S.__x3, out={}, errors=[], collect={};
    const cats=['title','emote','gpack','voice','horn','big','pfin'];
    const keys=cats.flatMap(c=>X.cat(c).items.filter(r=>r[0]!=='base'&&!X.hideIt[c+'.'+r[0]]).map(r=>[c,r[0],r[1]]));
    const tx=fn=>{if(!X.shop2Tx(fn))throw Error('mock failed');};
    const all=new Set(keys.map(([c,id])=>c+'.'+id));
    X.sets.forEach(r=>Object.entries(r[2]).forEach(([c,id])=>all.add(c+'.'+id)));
    tx(a=>{a.shop2Off={};a.snd=true;a.eq={};for(const k of all){a.own[k]=1;if(/^(emote|gpack|big|fxone)\./.test(k))a.shop2Off[k]=1;}});
    const host=document.createElement('div');host.className='fc-m';
    document.body.appendChild(host);
    const show=h=>{host.innerHTML=h;const el=host.firstElementChild;if(!el||!el.getBoundingClientRect().height||getComputedStyle(el).visibility!=='visible')throw Error('No ink: '+h);return host.textContent;};
    const starts=[];
    // Only count Web Audio scheduling calls. No speakers, real AudioContext or sound file.
    const node=()=>{const param={value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}};
      return {gain:param,frequency:param,Q:param,connect(){},start(){starts.push(1);},stop(){},disconnect(){}};};
    window.AudioContext=class {
      constructor(){this.currentTime=0;this.sampleRate=100;this.destination={};}
      createGain(){return node();}createBufferSource(){return node();}createOscillator(){return node();}createBiquadFilter(){return node();}
      createBuffer(c,n){return {getChannelData(){return new Float32Array(n);}};}
    };
    const preview=()=>[...document.querySelectorAll('#ys2 svg')].map(e=>e.textContent).join('');
    const click=key=>{
      const b=document.querySelector('#ys2 .ys2-cta[data-do="pick"][data-val="'+key+'"]');
      if(!b)throw Error('No toggle '+key);
      b.click();
    };
    const draw=()=>{
      const c=document.createElement('canvas');c.width=310;c.height=466;
      const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#305689';g.fillRect(0,0,310,466);
      YG.mods.shop10.finish(g,310,466,'sans-serif');
      const v=g.getImageData(0,0,310,466).data;
      let n=0;for(let i=0;i<v.length;i+=4)if(v[i]!==48||v[i+1]!==86||v[i+2]!==137)n++;return n;
    };
    const nick=()=>show(R.nickHtml({staff:'me',nick:'가상 감독'})), orig=nick();
    const voice=()=>JSON.parse(localStorage.getItem('yagobi.coach')||'{}').tone||'';
    const b0=voice(),bill=S.wallet();
    if(draw())throw Error('Unexpected poster ink');
    for(const [cat,id,name] of keys) {
      const key=cat+'.'+id;
      if(cat==='pfin'){
        tx(a=>{a.eq.pfin=id;});
        const count=draw();
        if(!count)errors.push(key);
        collect[id]=count;tx(a=>{a.eq.pfin='base';});
      }else{
        S.open(cat+':'+id);
        const sample=preview();
        click(key);
        if(['emote','big','gpack'].includes(cat)?X.shop().shop2Off[key]:S.eq(cat)!==id)errors.push('toggle '+key);
        if(cat==='title'){
          const seen=nick();
          if(seen===orig||!seen.includes(name))errors.push('title '+key);
          if(!sample.includes(name))errors.push("title preview "+id);
        }else if(cat==='emote'){
          const chips=R.shEmotes(), advertised=X.item(cat,id)[3];
          if(!advertised.every(t=>sample.includes(t)&&chips.includes(t)))errors.push('sample '+key);
          const reachable=new Set();
          for(const sit of ['goal','bigU','ftW'])for(const text of ['이번에 진짜 잘했다','감독님 수읽기 좋았다','교체 적중 대단하다','클린시트 완승이다','연승 이어간다','우리 팀 정말 잘했다'])for(const goals of [1,3]){
            for(const v of R.emotes(sit,text,goals)){
              if(chips.includes(v)&&show(R.shEmoSay(v)).trim().length)reachable.add(v);
            }
          }
          if(R.emotes('goal','아쉽다 이거?',1).length||R.emotes('goal','1111',1).length)errors.push('guard '+key);
          if(id==='boss'){
            const phrase='좋은 경기 보여줬다';
            for(const o of [{scorerOK:false},{men:[{name:'민준',on:55},{name:'민준'}]},{men:[{name:'민준'}]},{men:[{name:'민준',on:0}]},{t3Scorer:'가상'}])
              if(R.emotes('goal',phrase,1,o).some(e=>/교체/.test(e)))errors.push('unverified sub');
            if(!R.emotes('bigU',phrase,1).includes('🧠 수읽기')||!R.emotes('goal',phrase,1).includes('🎯 교체 적중'))errors.push('boss');
          }
          if(id==='record')for(const o of [{ts:1},{scoreOK:false}])
            if(R.emotes('ftW','한솔 시티 이겼다',1,o).some(e=>/클린시트/.test(e)))errors.push('unverified clean sheet');
          collect[key]=[reachable.size,advertised.filter(x=>!reachable.has(x))];
          if(!reachable.size)errors.push('unreachable '+key);
        }else if(cat==='voice'){
          if(voice()!==id)errors.push('voice '+key);
          collect[key]=sample.slice(0,20);
        }else if(cat==='horn'){
          starts.length=0;R.shGoal();const n=starts.length;
          starts.length=0;X.demo('horn',id);
          if(!n||n!==starts.length)errors.push('audio '+key);
          collect[key]=n;
        }else if(cat==='gpack'){
          if(localStorage.getItem('yagobi.gpack')!=='1')errors.push(key);
        }else if(cat==='big'){
          const t=Z.tg();t.stand='한솔의 봄';t.statue={n:'가상 민준'};
          Z.mirror();
          const m=JSON.parse(localStorage.getItem('yagobi.sh3')||'{}');
          if(!m[id])errors.push('mirror '+key);
          const sel={stand:'.ovf-std',museum:'.ysh-kit',statue:'.ysh-st-pl',poster:'.ysk-credit'}[id];
          const el=()=>{host.innerHTML=render(id);return host.querySelector(sel);};
          const on=el();
          if(!on?.offsetHeight||!on.textContent.trim())errors.push('render '+key);
          click(key);Z.mirror();if(el())errors.push('render off '+key);
          click(key);Z.mirror();
          collect[key]=[m[id],sample.slice(0,23)];
        }
        click(key);
        if((cat==='title'&&nick()!==orig)||(cat==='voice'&&voice()!==b0)||(cat==='emote'&&R.shEmotes().length)||
          (cat==='gpack'&&localStorage.getItem('yagobi.gpack')==='1'))errors.push('off '+key);
      }
      out[cat]=(out[cat]||0)+1;
    }
    for(const [id,,pieces] of X.sets){
      S.open('set:'+id);
      click('set.'+id);
      for(const [c,v]of Object.entries(pieces))if(S.eq(c)!==v)errors.push('bundle '+id+' '+c);
      click('set.'+id);
      for(const [c,v]of Object.entries(pieces))if(S.eq(c)===v)errors.push('bundle off '+id+' '+c);
    }
    if(S.wallet()!==bill)errors.push('balance changed');
    return {out,bundles:X.sets.length,collect,errors,js:window.TEST_ERRORS,tones:JSON.parse(localStorage.getItem('yagobi.tones')||'[]')};
  },js);
  console.log(JSON.stringify(report));
  assert.deepEqual(report.js,[]);assert.deepEqual(report.errors,[]);
  assert.deepEqual(report.out,{title:74,emote:12,gpack:1,voice:6,horn:15,big:4,pfin:4});
  assert.equal(report.bundles,13);return report.tones;
}
// Replay only the settings produced in the synthetic catalogue fixture.
async function hearing(owned) {
  const {withCase}=require('./r2_mock.cjs');
  const raw=fs.readFileSync(path.join(LIVE,'app.js'),'utf8');
  const mark='  function gpackOn()', a=raw.indexOf('    if (!ev.text && !x.big && (ev.k === '),b=raw.indexOf('\n',a);
  assert(a>0&&b>a&&raw.includes(mark)&&raw.slice(a,b).includes('gpackOn()'));
  const inject=`window.r4Voice=()=>{
    const ev={k:'goal'},min=64,us=2,ts=0,x={};
    ${raw.slice(a,b)}
    return [coachCfg().tone,[0,1,2,3].map(n=>ccVoice('감독님, 전반이 끝났어요. 오늘 경기가 좋아요.',n)).join('|'),ev.title,ev.text];
  };`;
  await withCase(LIVE,async({context,url})=>{
    const ctx=await context(),p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.route(u=>u.hostname==='127.0.0.1'&&u.pathname.endsWith('/app.js'),
      r=>r.fulfill({contentType:'application/javascript;charset=utf-8',body:raw.replace(mark,()=>inject+mark)}));
    await p.goto(url+'/');
    await p.waitForFunction(()=>window.YG?.state?.data?.squad?.length>0&&window.r4Voice);
    const data=await p.evaluate(owned=>{
      const base=r4Voice();
      localStorage.setItem('yagobi.tones',JSON.stringify(owned));
      const readings=owned.map(tone=>{
        localStorage.setItem('yagobi.coach',JSON.stringify({tone}));
        const [t,s]=r4Voice();
        return [t,s!==base[1],s];
      });
      localStorage.setItem('yagobi.gpack','1');
      const [, ,name,text]=r4Voice();
      return {readings,name,text,off:!base[2]};
    },owned);
    assert.deepEqual(data.readings.map(r=>r[0]),owned);
    assert(data.readings.every(r=>r[1]));
    assert.equal(new Set(data.readings.map(r=>r[2])).size,6);
    assert.equal(data.off,true);assert.equal(data.name,'골 세리머니');assert(data.text.includes('2-0'));
    assert.deepEqual(errors,[]);await ctx.close();
    console.log('PASS distinct coach lines',owned.length,'and goal pack');
  },{timeout:45000});
}
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.YG_CHROME,chromiumSandbox:process.getuid?.()!==0,
  args:['--noerrdialogs','--disable-gpu','--disable-crashpad-for-testing','--disable-breakpad','--disable-crash-reporter',
    '--disable-background-networking','--host-resolver-rules=MAP * ~NOTFOUND']});
let tones;try{tones=await main(browser);}finally{await browser.close();}await hearing(tones);})().catch(e=>{console.error(e);process.exitCode=1;});
