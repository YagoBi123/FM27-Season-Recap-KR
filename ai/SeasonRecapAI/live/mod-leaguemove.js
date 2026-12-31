(function(){
  'use strict';
  const Y=window.YG;
  // Install listeners only while the actual panel is mounted. Printed HTML stays inert.
  const E=Y.esc;
  function bind(host,init){
    const id=host+'-'+(++serial);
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
  const css=`.imlm-panel{display:block;position:relative;min-width:0;max-width:100%;overflow-wrap:anywhere;text-align:left;box-sizing:border-box;color-scheme:dark;font:500 15px/1.55 "Pretendard","Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;background:radial-gradient(ellipse at 45% 0,#29394b,transparent 70%),#101b28;color:#f6f8ff;border:1px solid #34465b;border-radius:18px;padding:clamp(16px,2vw,28px);isolation:isolate}
.imlm-panel *{box-sizing:border-box;letter-spacing:normal}
.imlm-panel .imlm-head,.imlm-panel .imlm-bar{display:flex;align-items:center;flex-wrap:wrap;gap:10px 16px}
.imlm-panel .imlm-head{justify-content:space-between;margin-bottom:16px}
.imlm-panel .imlm-title{font-size:clamp(19px,1.6vw,26px);font-weight:850;color:#fff;line-height:1.28}
.imlm-panel .imlm-note{font-size:14px;color:#c2d2e5}
.imlm-panel .imlm-gold{color:#ffda81}
.imlm-panel .imlm-blue{color:#91d6ff}
.imlm-panel .imlm-bar{border-top:1px solid #425366;margin-top:16px;padding-top:14px}
.imlm-panel :is(button,select){cursor:pointer;min-height:36px;max-width:100%;line-height:1.35;font-family:inherit;font-weight:700;font-size:14px;color:#f3f7ff;border:1px solid #70859c;border-radius:10px;background:#1d3046;padding:8px 14px;white-space:normal}
.imlm-panel :is(button,select):hover{background:#324862}
.imlm-panel button:is(.imlm-main,[aria-pressed=true]){background:#ffda81;border-color:#ffda81;color:#15202c}
.imlm-panel input[type=range]{flex:1;min-width:110px;height:26px;accent-color:#ffd477;cursor:pointer}
.imlm-panel :focus-visible{outline:3px solid #85dcff;outline-offset:2px}
.imlm-panel button:disabled{cursor:default;color:#d1d8e3;background:#384450;border-color:#65758a}
.imlm-panel :is(button.imlm-main,select){font-size:14px!important;color:#f3f7ff!important;background:#1d3046!important;border:1px solid #70859c!important}
.imlm-panel :is(button.imlm-main,select):hover{background:#324862!important}
.imlm-panel button:is(.imlm-main,[aria-pressed=true]):not(.imlm-dot){background:#ffda81!important;color:#15202c!important;border-color:#ffda81!important}
.imlm-panel button:disabled{color:#d1d8e3!important;background:#384450!important;border-color:#65758a!important}
.imlm-panel [hidden]{display:none!important}
.imlm-panel{padding:16px;margin-top:10px}
.imlm-panel .imlm-head{gap:10px;margin-bottom:10px}
.imlm-panel .imlm-title{font-size:20px}
.imlm-panel .imlm-space{border-radius:12px;background:linear-gradient(35deg,#271f35,#112334 53%,#403727);padding:10px 8px;margin-top:10px}
.imlm-panel .imlm-corners{display:flex;justify-content:space-between;gap:6px;font-size:13px;color:#e2e8f4;padding:0 6px}
.imlm-panel .imlm-sky{position:relative;min-width:0;height:clamp(270px,22vw,405px)}
.imlm-panel .imlm-sky canvas{display:block;width:100%;height:100%}
.imlm-panel .imlm-sky button.imlm-dot{display:grid;place-items:center;position:absolute;left:0;top:0;padding:0;border-radius:50%;min-height:0;min-width:0;background:#214662;border:1px solid #8eb0d4;color:#fff;font:bold 13px/1.1 "Malgun Gothic",sans-serif;cursor:pointer;box-shadow:0 2px 6px #0006;transition:none}
.imlm-panel .imlm-dot img.logo{position:absolute;width:74%;height:74%;inset:13%;object-fit:contain}
.imlm-panel .imlm-sky button.imlm-dot:is(:hover,:focus-visible,[aria-pressed=true]){z-index:2;background:#17617a;border:2px solid #8de8ff}
.imlm-panel .imlm-sky button.imlm-dot.imlm-ours{background:#ffda81;border:3px solid #fff5cd;box-shadow:0 0 0 3px #ad7617,0 0 20px #fdd07999;color:#152237;z-index:4}
.imlm-panel .imlm-detail{margin:10px 0 6px;font-size:14px;min-height:48px}
.imlm-panel .imlm-bar{gap:8px;padding-top:10px;margin-top:10px}
.imlm-panel .imlm-round{font-size:14px;min-width:72px}
.imlm-panel .imlm-note{font-size:13px}`;
  function axis(core,values){
    core.sort((u,v)=>u-v);
    const a=values.sort((u,v)=>u-v),lo=Math.max(0,core[Math.floor(core.length*.02)]-.04),hi=Math.max(lo+.6,core[Math.floor(core.length*.98)]+.04);
    // Two short gutters retain the outliers without squeezing the main cluster.
    const l=a[0]<lo?.09:0,r=a.at(-1)>hi?.09:0;
    return v=>v<lo?l*(v-a[0])/(lo-a[0]):v>hi?1-r+r*(v-hi)/(a.at(-1)-hi):l+(1-l-r)*(v-lo)/(hi-lo);
  }
  function model(d,teams){
    const T=(d.table||[]).filter(t=>t?.pos>0).sort((a,b)=>a.pos-b.pos);
    const me=T.find(t=>t.mine||t.team===d.club),nat=n=>Number.isInteger(n)&&n>=0;
    if(!me||T.length<4||!Array.isArray(teams)||teams.length!==T.length)return;
    const clubs=[];
    for(const l of teams){
      if(!Array.isArray(l)||!Array.isArray(l[3]))return;
      const [name,id,mine,list]=l,t=(id!=null&&T.find(t=>t.logo===id))||T.find(t=>t.team===name)||(mine&&me);
      if(!t||t.played!==list.length||!list.length||list.some(g=>!g||!nat(g[0])||!g[0]||!nat(g[2])||!nat(g[3])))return;
      let f=0,a=0;
      const path=list.slice().sort((a,b)=>a[0]-b[0]).map((g,i)=>({gf:(f+=g[2])/(i+1),ga:(a+=g[3])/(i+1)}));
      clubs.push({name:t.team,logo:t.logo??id,pos:t.pos,mine:t===me,path});
    }
    if(new Set(clubs.map(t=>t.pos)).size!==clubs.length||me.played<5)return;
    const kit=Y.mods.seasondata({state:Y.state,final:()=>false});
    const F=kit.flow(d,me,T,{teams,byRound:true});
    if(!F?.all||!F.cum)return;
    const every=clubs.flatMap(c=>c.path.slice(Math.min(4,c.path.length-1)));
    // The later half sets the scale. The first rounds jump about and may use the gutters.
    const late=clubs.flatMap(c=>c.path.slice(Math.min(Math.max(4,Math.floor(F.n/2)),c.path.length-1)));
    const X=axis(late.map(g=>g.gf),every.map(g=>g.gf)),A=axis(late.map(g=>g.ga),every.map(g=>g.ga));
    const median=l=>{l.sort((a,b)=>a-b);return (l[Math.floor((l.length-1)/2)]+l[Math.floor(l.length/2)])/2;};
    const frames=[];
    for(let i=4;i<F.n;i++){
      const dots=clubs.map(c=>{
        const n=Math.min(i+1,c.path.length),g=c.path[n-1];
        return {n,...g,x:X(g.gf),y:A(g.ga),pts:F.cum[c.pos][i],rank:F.all[c.pos][i]};
      });
      frames.push({dots,x:X(median(dots.map(p=>p.gf))),y:A(median(dots.map(p=>p.ga)))});
    }
    return {clubs,frames,mine:clubs.findIndex(c=>c.mine),last:F.n};
  }
  function mapHtml(m){
    const names=m.clubs.map((c,i)=>`<option value="${i}">${E(c.name)}</option>`).join('');
    const dots=m.clubs.map((c,i)=>{
      const logo=Number.isSafeInteger(c.logo)&&c.logo>0?Y.clubLogo(c.logo):'';
      const short=Array.from(c.name.replace(/\s/g,'')).slice(0,2).join('');
      return `<button type="button" class="imlm-dot${c.mine?' imlm-ours':''}" data-lm="${i}" aria-label="${E(c.name)}"><span>${E(short)}</span>${logo}</button>`;
    }).join('');
    return `<div class="imlm-head"><b class="imlm-title">움직이는 리그 지도</b><select aria-label="우리 팀과 길을 볼 팀">${names}</select></div>
      <div class="imlm-note">오른쪽일수록 경기당 득점이 많고 위로 갈수록 실점이 적어요. 원이 클수록 승점이 높아요.</div>
      <div class="imlm-space"><div class="imlm-corners"><span>수비가 단단해요</span><span>공수가 강해요</span></div>
      <div class="imlm-sky"><canvas aria-hidden="true"></canvas>${dots}</div>
      <div class="imlm-corners"><span>공수가 약해요</span><span>공격이 매서워요</span></div></div>
      <div class="imlm-bar"><button type="button" class="imlm-main"${m.last===5?' disabled':''}>재생</button>
      <input type="range" min="5" max="${m.last}" value="${m.last}" aria-label="라운드"><b class="imlm-round"></b></div>
      <div class="imlm-detail"></div><div class="imlm-note">팀마다 치른 경기 수로 맞췄어요. 덜 치른 팀은 마지막 자리에 머물러요.</div>`;
  }
  function mount(el,on,m){
    const q=s=>el.querySelector(s),c=q('canvas'),bar=q('input'),btn=q('.imlm-main'),pick=q('select'),detail=q('.imlm-detail');
    const dots=Array.from(el.querySelectorAll('.imlm-dot')),ctx=c.getContext('2d');
    let follow=m.mine,hover=-1,t=m.last,raf=0,start,w,h;
    pick.value=m.mine;
    for(const img of el.querySelectorAll('img')){
      const ok=()=>{if(img.naturalWidth)img.previousElementSibling.hidden=true;};
      if(img.complete)ok();else on(img,'load',ok);
    }
    function stop(){cancelAnimationFrame(raf);raf=0;btn.textContent=reduced()?'한 경기씩':'재생';}
    const nx=x=>30+(w-60)*x,ny=y=>27+(h-54)*y;
    function summary(){
      const i=Math.floor(t),f=m.frames[i-5];
      const one=j=>{
        const p=f.dots[j],name=m.clubs[j].name;
        return `<div class="${j===m.mine?'imlm-gold':'imlm-blue'}"><b>${E(name)} · ${p.rank}위 · ${p.pts}점</b>　${p.n}경기 · 경기당 ${p.gf.toFixed(2)}골 / ${p.ga.toFixed(2)}실점</div>`;
      };
      const other=hover>=0?hover:follow;
      detail.innerHTML=one(m.mine)+(other!==m.mine?one(other):'');
      bar.value=i;q('.imlm-round').textContent=i+'라운드';
    }
    function paint(v){
      const prev=Math.floor(t);t=v;
      if(prev!==Math.floor(t))summary();
      const a=Math.floor(t)-5,b=Math.ceil(t)-5,f=m.frames[a],g=m.frames[b],mix=(u,v)=>u+(v-u)*(t-5-a);
      ctx.clearRect(0,0,w,h);ctx.lineWidth=1;ctx.setLineDash([4,5]);ctx.strokeStyle='#a5bad09e';
      const mx=nx(mix(f.x,g.x)),my=ny(mix(f.y,g.y));
      ctx.beginPath();ctx.moveTo(mx,0);ctx.lineTo(mx,h);ctx.moveTo(0,my);ctx.lineTo(w,my);ctx.stroke();
      ctx.setLineDash([]);
      dots.forEach((dot,j)=>{
        const p=f.dots[j],r=g.dots[j],x=nx(mix(p.x,r.x)),y=ny(mix(p.y,r.y));
        const size=32+Math.min(21,Math.sqrt(Math.max(0,mix(p.pts,r.pts)))*2);
        dot.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;
        dot.style.width=dot.style.height=size+'px';
        if(j===m.mine||j===follow){
          ctx.beginPath();
          for(let k=0;k<=a;k++){
            const z=m.frames[k].dots[j];ctx.lineTo(nx(z.x),ny(z.y));
          }
          ctx.lineTo(x,y);ctx.lineJoin='round';ctx.lineWidth=3;ctx.strokeStyle=j===m.mine?'#ffda81':'#77dcfc';ctx.stroke();
        }
      });
    }
    function resize(){
      w=c.clientWidth;h=c.clientHeight;
      if(!w||!h||document.hidden||el.closest('.view:not(.on)')){c.width=c.height=0;return;}
      const k=Math.min(2,devicePixelRatio||1);c.width=w*k;c.height=h*k;ctx.setTransform(k,0,0,k,0,0);paint(t);
    }
    function select(j){
      follow=j;pick.value=j;
      dots.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===j)));
      summary();paint(t);
    }
    function frame(now){
      if(!safe(el))return stop();
      paint(Math.max(t,Math.min(m.last,5+(now-start)/460)));
      if(t>=m.last)return stop();
      raf=requestAnimationFrame(frame);
    }
    on(btn,'click',()=>{
      if(raf||!safe(el))return stop();
      if(reduced()){paint(t>=m.last?5:Math.floor(t)+1);return;}
      if(t>=m.last)paint(5);
      start=performance.now()-(t-5)*460;btn.textContent='멈춤';raf=requestAnimationFrame(frame);
    });
    on(bar,'input',()=>{stop();paint(+bar.value);});
    on(pick,'change',()=>select(+pick.value));
    dots.forEach((dot,i)=>{
      on(dot,'click',()=>select(i));
      for(const k of ['pointerenter','focus'])on(dot,k,()=>{hover=i;summary();});
      for(const k of ['pointerleave','blur'])on(dot,k,()=>{hover=-1;summary();});
    });
    const ro=new ResizeObserver(resize);ro.observe(c);resize();select(m.mine);
    stop();
    return {stop,redraw:resize,motion(){if(reduced())paint(m.last);},free(){ro.disconnect();c.width=c.height=0;}};
  }
  function panel(d,base=''){
    const key=Y.labLeagueKey(d),memo=Y.state.labLeagueDay,teams=(memo?.key===key&&memo.teams)||(Y.seasonTeams?.key===key&&Y.seasonTeams.teams);
    const me=d.table?.find(t=>t?.mine||t?.team===d.club);
    if(!me||me.played<5)return base+'<p class="imlm-soon">움직이는 지도는 5경기부터 보여요.</p>';
    const id=bind('imlm',(el,on)=>{
      const b=el.querySelector('.imlm-load');
      if(!teams){
        on(b,'click',()=>{
          if(!safe(el)||Y.labLeagueKey(Y.state.data)!==key)return;
          b.disabled=true;b.textContent='리그 기록을 확인하고 있어요.';
          Promise.resolve(Y.labTeamsLoad(d,true)).finally(()=>{
            if(!b.isConnected)return;
            b.disabled=false;b.textContent='팀별 기록을 확인하지 못했어요. 다시 보기';
          });
        });
        return {stop(){}};
      }
      let api;
      function show(){
        if(!el.isConnected||!Y.state.data||Y.matchOn?.()||Y.labLeagueKey(Y.state.data)!==key)return;
        const m=Y.mods.seasondata&&model(d,teams);
        if(!m){el.innerHTML=base+'<p>팀별 경기 기록이 부족해 움직임은 아직 볼 수 없어요.</p>';return;}
        el.classList.add('imlm-panel');el.innerHTML=`<style>${css}</style>`+mapHtml(m);
        api=mount(el,on,m);
      }
      if(Y.mods.seasondata)show();else Y.loadMod('seasondata',show,show);
      return {stop:()=>api?.stop(),redraw:()=>api?.redraw(),motion:()=>api?.motion(),free:()=>api?.free()};
    });
    return `<div id="${id}" class="imlm-host">${teams?'<p>지도를 그리고 있어요.</p>':base+'<button type="button" class="imlm-load" style="font-size:15px;padding:10px 15px;margin:8px 0">라운드별 움직임 보기</button>'}</div>`;
  }
  Y.mods.leaguemove={model,panel};
})();
