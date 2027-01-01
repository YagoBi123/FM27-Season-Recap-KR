(function(){
  'use strict';
  const Y=window.YG;
  // Install listeners only while the actual panel is mounted. Printed HTML stays inert.
  const E=Y.esc;
  function bind(host,init,stableId){
    const id=stableId||host+'-'+(++serial);
    queueMicrotask(()=>{
      const el=document.getElementById(id);
      if(!el?.isConnected||el.__ygMounted)return;
      el.__ygMounted=true;
      const ctrl=new AbortController(), on=(node,k,fn)=>node.addEventListener(k,fn,{signal:ctrl.signal});
      const api=init(el,on);
      if(!api)return;
      let inView=false;
      const stop=()=>api.stop();
      const obs=new IntersectionObserver(entries=>{
        inView=entries.at(-1).isIntersecting;
        if(!inView)stop();else if(!document.hidden&&!Y.matchOn?.())api.enter?.();
      });
      obs.observe(el);
      const off=()=>{
        ctrl.abort();obs.disconnect();mo.disconnect();stop();api.free?.();delete el.__ygMounted;
      };
      const mo=new MutationObserver(()=>{if(!el.isConnected)off();});
      for(let node=el;node;node=node.parentNode)mo.observe(node,{childList:true});
      const page=()=>{
        if(!el.isConnected)return;
        if(document.hidden||el.closest('.view:not(.on)')){
          stop();el.querySelectorAll('canvas').forEach(c=>{c.width=c.height=0;});
        }else api.redraw?.();
      };
      on(window,'yagobi:view',()=>{stop();queueMicrotask(page);});
      on(window,'blur',stop);on(window,'pagehide',stop);
      on(document,'visibilitychange',page);
      on(matchMedia('(prefers-reduced-motion: reduce)'),'change',()=>{stop();api.motion?.();});
    });
    return id;
  }
  let serial=0;
  const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const safe=el=>el.isConnected&&!document.hidden&&!el.closest('.view:not(.on)')&&!Y.matchOn?.()&&el.getClientRects().length>0;
  const css=`.imgr-panel{display:block;position:relative;min-width:0;max-width:100%;overflow-wrap:anywhere;text-align:left;box-sizing:border-box;color-scheme:dark;font:500 15px/1.55 "Pretendard","Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;background:radial-gradient(ellipse at 45% 0,#29394b,transparent 70%),#101b28;color:#f6f8ff;border:1px solid #34465b;border-radius:18px;padding:clamp(16px,2vw,28px);isolation:isolate}
.imgr-panel *{box-sizing:border-box;letter-spacing:normal}
.imgr-panel .imgr-head,.imgr-panel .imgr-bar{display:flex;align-items:center;flex-wrap:wrap;gap:10px 16px}
.imgr-panel .imgr-head{justify-content:space-between;margin-bottom:16px}
.imgr-panel .imgr-title{font-size:clamp(19px,1.6vw,26px);font-weight:850;color:#fff;line-height:1.28}
.imgr-panel .imgr-note{font-size:14px;color:#c2d2e5}
.imgr-panel .imgr-gold{color:#ffda81}
.imgr-panel .imgr-blue{color:#91d6ff}
.imgr-panel .imgr-bar{border-top:1px solid #425366;margin-top:16px;padding-top:14px}
.imgr-panel :is(button,select){cursor:pointer;min-height:36px;max-width:100%;line-height:1.35;font-family:inherit;font-weight:700;font-size:14px;color:#f3f7ff;border:1px solid #70859c;border-radius:10px;background:#1d3046;padding:8px 14px;white-space:normal}
.imgr-panel :is(button,select):hover{background:#324862}
.imgr-panel button:is(.imgr-main,[aria-pressed=true]){background:#ffda81;border-color:#ffda81;color:#15202c}
.imgr-panel input[type=range]{flex:1;min-width:110px;height:26px;accent-color:#ffd477;cursor:pointer}
.imgr-panel :focus-visible{outline:3px solid #85dcff;outline-offset:2px}
.imgr-panel button:disabled{cursor:default;color:#d1d8e3;background:#384450;border-color:#65758a}
.imgr-panel :is(button,select){font-size:14px!important;color:#f3f7ff!important;background:#1d3046!important;border:1px solid #70859c!important}
.imgr-panel :is(button,select):hover{background:#324862!important}
.imgr-panel button:is(.imgr-main,[aria-pressed=true]){background:#ffda81!important;color:#15202c!important;border-color:#ffda81!important}
.imgr-panel button:disabled{color:#d1d8e3!important;background:#384450!important;border-color:#65758a!important}
.imgr-panel [hidden]{display:none!important}
.imgr-panel{margin:0 0 18px}
.imgr-panel .imgr-choices{display:flex;gap:12px 22px;align-items:center;flex-wrap:wrap;margin-bottom:15px}
.imgr-panel label{display:flex;align-items:center;gap:10px;font-size:14px;color:#c6daed;max-width:100%}
.imgr-panel label select{width:min(320px,55vw);max-width:calc(100% - 78px);min-width:0}
.imgr-panel .imgr-head b{font-size:17px}
.imgr-panel .imgr-score{font-weight:900;font-size:clamp(30px,3vw,46px);line-height:1.15;color:#fff}
.imgr-panel canvas{display:block;width:100%;height:clamp(240px,18vw,310px);background:#0d1927;border-radius:12px}
.imgr-panel .imgr-result{margin-top:10px;color:#ffdf98;font-weight:700;font-size:16px}
.imgr-panel .imgr-round{min-width:80px}`;
  const goals=(p,n)=>p?.events.findLast(v=>v[0]<=n)?.[1]||0;
  // FM's number only tells two men of the same name apart.
  const fmt=(p,all)=>p.name+(p.id!=null&&all?.some(q=>q.key!==p.key&&q.name===p.name)?' · '+p.id:'');
  function model(d,z,mode='league'){
    const cup=mode==='cup',snaps=cup?Y.xb?.snaps?.(d)||[]:[];
    const seasons=[];
    for(const track of z.tracks){
      const line=track[mode];if(!line)continue;
      let partial=false;
      if(cup){
        const data=line.season===d.season?d:snaps.find(r=>r.club===d.club&&r.season===line.season)?.d;
        const {home,away}=data?.records||{};
        const known=[home?.played,away?.played].every(n=>Number.isInteger(n)&&n>=0);
        if(known&&home.played+away.played!==line.n)continue;
        partial=!known;
      }
      seasons.push({...line,partial});
    }
    const now=seasons.find(t=>t.season===d.season);
    if(!now?.people[0]?.total)return;
    const ghosts=seasons.filter(t=>t!==now&&t.people[0]?.total)
      .flatMap(t=>t.people.filter(p=>p.total===t.people[0].total).map(p=>({...p,n:t.n,partial:t.partial})))
      .sort((a,b)=>b.total-a.total);
    const record=z.records.find(r=>r.key==='goals');
    const previous=cup?ghosts[0]?.total||0:Math.max(0,...(record?.columns||[]).filter(c=>c.season!==d.season).map(c=>c.lead?.v||0));
    const best=cup?Math.max(previous,now.people[0].total):record?.best?.v;
    const r=d.status?.remaining;
    return {now,ghosts,best,previous,cup,finished:!cup&&(d.seasonComplete||r===0),remaining:!cup&&!d.seasonComplete&&Number.isInteger(r)&&r>0?r:null};
  }
  function pair(m,i,j){
    const a=m.now.people[i],b=m.ghosts[j]||m.now.people.find(v=>v.key!==a.key);
    const total=Math.max(m.previous,...m.now.people.filter(v=>v!==a).map(v=>v.total));
    const n=m.now.n,limit=b?.n||n;
    return {a,b,n,limit,max:Math.max(n,limit),total};
  }
  function verdict(m,r){
    const diff=r.total-r.a.total;
    const head=(m.cup?'기록된 공식전 최고 ':'기록 계보 최고 ')+m.best+'골';
    const left=m.remaining?'남은 '+m.remaining+'경기에 ':'';
    if(m.now.partial||r.b?.partial||m.ghosts[0]?.partial)return head+' · 공식전은 일부만 기록됐을 수 있어요.';
    if(!m.previous)return head+' · 팀 안에서 골 수를 비교해요.';
    if(m.finished)return head+' · '+(diff<0?'새 기록으로 시즌을 마쳤어요.':diff===0?'타이로 시즌을 마쳤어요.':'최고 기록까지 '+diff+'골이 모자랐어요.');
    return head+' · '+(diff<0?'이미 새 기록을 세웠어요.':(diff===0?'지금은 타이예요. ':'')+left+(diff+1)+'골 더 넣으면 새 기록이에요.');
  }
  function plot(c,r,t){
    const w=c.clientWidth,h=c.clientHeight;if(document.hidden||c.closest('.view:not(.on)')||!w||!h)return;
    const ctx=c.getContext('2d'),k=Math.min(2,devicePixelRatio||1);
    if(c.width!==Math.round(w*k)||c.height!==Math.round(h*k)){c.width=Math.round(w*k);c.height=Math.round(h*k);}
    ctx.setTransform(k,0,0,k,0,0);ctx.clearRect(0,0,w,h);
    const ymax=Math.max(5,Math.ceil(Math.max(r.a.total,r.b.total)/5)*5);
    const X=i=>36+(w-95)*i/r.max,Y=n=>h-38-(h-59)*n/ymax;
    ctx.font='bold 14px sans-serif';ctx.lineCap='round';ctx.lineJoin='round';
    for(let j=0;j<=5;j++){
      const n=ymax*j/5,y=Y(n);ctx.fillStyle='#b9cde0';ctx.textAlign='right';ctx.fillText(n,26,y+5);
      ctx.fillStyle='#385067';ctx.fillRect(36,y,w-64,1);
    }
    const step=[1,2,5,10,20].find(k=>r.max/k<=8)||50,marks=[];
    for(let n=0;n<r.max-step*.5;n+=step)marks.push(n);
    for(const n of [...marks,r.max]){
      ctx.fillStyle='#ceddec';ctx.textAlign='center';ctx.fillText(n===r.max?n+'경기':n,X(n),h-10);
    }
    function line(p,end,color,ghost,until=t){
      const f=Math.min(until,end);let count=0;
      ctx.strokeStyle=color;ctx.lineWidth=ghost?3:4;ctx.setLineDash(ghost?[6,6]:[]);
      ctx.beginPath();ctx.moveTo(X(0),Y(0));
      for(const [at,total] of p.events){
        if(at-1>f)break;
        ctx.lineTo(X(at-1),Y(count));
        count+=(total-count)*Math.min(1,f-at+1);ctx.lineTo(X(Math.min(f,at)),Y(count));
        if(at>f)break;
      }
      ctx.lineTo(X(f),Y(count));ctx.stroke();ctx.setLineDash([]);
      if(!ghost){
        const wash=ctx.createLinearGradient(0,Y(ymax),0,Y(0));wash.addColorStop(0,'#ffda813d');wash.addColorStop(1,'#ffda8100');
        ctx.lineTo(X(f),Y(0));ctx.lineTo(X(0),Y(0));ctx.fillStyle=wash;ctx.fill();
      }
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(X(f),Y(count),ghost?8:5,0,Math.PI*2);ctx.fill();
    }
    if(t>=r.n&&r.limit>r.n){
      ctx.globalAlpha=.35;line(r.b,r.limit,'#98d1ff',true,r.limit);ctx.globalAlpha=1;
    }
    line(r.b,r.limit,'#98d1ff',true);line(r.a,r.n,'#ffda81',false);
    ctx.fillStyle='#cfe3ff80';ctx.fillRect(X(t),17,1,h-55);
  }
  function mount(el,on,d,z){
    const q=s=>el.querySelector('.imgr-'+s),canvas=el.querySelector('canvas'),bar=q('range'),play=q('main');
    let m,r,raf=0,start,t=0;
    const option=(i,v)=>`<option value="${i}">${E(v)}</option>`;
    function stop(){
      cancelAnimationFrame(raf);raf=0;play.textContent=reduced()?'한 경기씩':'경주 재생';
    }
    function paint(at){
      if(!r)return;
      t=at;const n=Math.floor(t),a=goals(r.a,n),b=goals(r.b,Math.min(n,r.limit));
      bar.value=n;
      q('score').textContent=a===b?'동점':Math.abs(a-b)+'골 '+(a>b?'앞서요':'뒤져요');
      q('a').textContent='이번 시즌 · '+r.a.name+'  '+a+'골';
      q('b').textContent=(m.ghosts.length?r.b.season:'팀 동료')+' · '+r.b.name+'  '+b+'골'+(n>r.limit?' · '+r.limit+'경기로 완주':'');
      q('round').textContent='팀 '+n+'경기';
      plot(canvas,r,t);
    }
    function pairUp(){
      stop();if(!m)return;
      r=pair(m,+q('player').value,+q('ghost').value);
      if(!m.ghosts.length)q('ghost').innerHTML=option(0,'팀 동료 · '+fmt(r.b,m.now.people));
      bar.max=r.n;paint(r.n);q('result').textContent=verdict(m,r);
    }
    function load(){
      stop();r=null;m=model(d,z,q('mode').value);
      q('race').hidden=!m;q('missing').hidden=!!m;
      if(!m)return;
      q('player').innerHTML=m.now.people.map((p,i)=>option(i,fmt(p,m.now.people)+' · '+p.total+'골')).join('');
      q('ghost').innerHTML=m.ghosts.map((p,i)=>option(i,p.season+' · '+fmt(p,m.ghosts)+' · '+p.total+'골'+(p.partial?' · 일부만 기록':''))).join('');
      q('ghost').disabled=!m.ghosts.length;
      pairUp();
    }
    function frame(now){
      if(!safe(el))return stop();
      paint(Math.max(t,Math.min(r.n,(now-start)/260)));
      if(t>=r.n)return stop();
      raf=requestAnimationFrame(frame);
    }
    on(q('mode'),'change',load);on(q('player'),'change',pairUp);on(q('ghost'),'change',pairUp);
    on(bar,'input',()=>{stop();paint(+bar.value);});
    on(play,'click',()=>{
      if(raf||!safe(el))return stop();
      if(reduced()){paint(t>=r.n?1:Math.floor(t)+1);return;}
      if(t>=r.n)paint(0);
      start=performance.now()-t*260;play.textContent='멈춤';raf=requestAnimationFrame(frame);
    });
    const ro=new ResizeObserver(()=>{if(r)plot(canvas,r,t);});ro.observe(canvas);load();
    return {stop,redraw:()=>paint(t),motion(){if(r&&reduced())paint(r.n);},free(){ro.disconnect();canvas.width=canvas.height=0;}};
  }
  const ids=new WeakMap();
  function html(d,z){
    if(!z?.tracks?.some(t=>t.season===d.season&&(t.league||t.cup)))return '';
    const id=bind('imgr',(el,on)=>mount(el,on,d,z),ids.get(z));ids.set(z,id);
    return `<section class="imgr-panel" id="${id}"><style>${css}</style>
      <div class="imgr-head"><strong class="imgr-title">기록과 달리는 골 경주</strong><select class="imgr-mode" aria-label="대회 범위"><option value="league">리그만</option><option value="cup">공식전 전체</option></select></div>
      <div class="imgr-missing" hidden>선수별 골이 남은 경기 기록이 더 필요해요.</div>
      <div class="imgr-race"><div class="imgr-choices"><label>이번 시즌 <select class="imgr-player"></select></label><label>그림자 <select class="imgr-ghost"></select></label></div>
      <div class="imgr-head"><div><b class="imgr-gold imgr-a"></b><br><b class="imgr-blue imgr-b"></b></div><strong class="imgr-score"></strong></div>
      <canvas role="img" aria-label="팀 경기 수에 따른 누적 득점, 실선은 이번 시즌, 점선은 그림자예요"></canvas>
      <div class="imgr-bar"><button type="button" class="imgr-main">경주 재생</button><input class="imgr-range" type="range" min="0" aria-label="팀 경기 수"><b class="imgr-round"></b></div>
      <div class="imgr-result"></div></div></section>`;
  }
  Y.mods.goalrace={model,goals,pair,verdict,html};
})();
