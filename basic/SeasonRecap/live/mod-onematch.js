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

      const stop=()=>api.stop();
      const obs=new IntersectionObserver(entries=>{
        const inView=entries.at(-1).isIntersecting;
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
  const css=`.om-panel{display:block;position:relative;min-width:0;max-width:100%;overflow-wrap:anywhere;text-align:left;box-sizing:border-box;color-scheme:dark;font:500 15px/1.55 "Pretendard","Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;background:radial-gradient(ellipse at 45% 0,#29394b,transparent 70%),#101b28;color:#f6f8ff;border:1px solid #34465b;border-radius:18px;padding:clamp(16px,2vw,28px);isolation:isolate}
.om-panel *{box-sizing:border-box;letter-spacing:normal}
.om-panel .om-head,.om-panel .om-bar{display:flex;align-items:center;flex-wrap:wrap;gap:10px 16px}
.om-panel .om-head{justify-content:space-between;margin-bottom:16px}
.om-panel .om-title{font-size:clamp(19px,1.6vw,26px);font-weight:850;color:#fff;line-height:1.28}
.om-panel .om-note{font-size:14px;color:#c2d2e5}
.om-panel .om-gold{color:#ffda81}
.om-panel .om-blue{color:#91d6ff}
.om-panel .om-bar{border-top:1px solid #425366;margin-top:16px;padding-top:14px}
.om-panel :is(button,select){cursor:pointer;min-height:36px;max-width:100%;line-height:1.35;font-family:inherit;font-weight:700;font-size:14px;color:#f3f7ff;border:1px solid #70859c;border-radius:10px;background:#1d3046;padding:8px 14px;white-space:normal}
.om-panel :is(button,select):hover{background:#324862}
.om-panel button:is(.om-main,[aria-pressed=true]){background:#ffda81;border-color:#ffda81;color:#15202c}
.om-panel input[type=range]{flex:1;min-width:110px;height:26px;accent-color:#ffd477;cursor:pointer}
.om-panel :focus-visible{outline:3px solid #85dcff;outline-offset:2px}
.om-panel button:disabled{cursor:default;color:#d1d8e3;background:#384450;border-color:#65758a}
.om-panel :is(button,select){font-size:14px!important;color:#f3f7ff!important;background:#1d3046!important;border:1px solid #70859c!important}
.om-panel :is(button,select):hover{background:#324862!important}
.om-panel button:is(.om-main,[aria-pressed=true]){background:#ffda81!important;color:#15202c!important;border-color:#ffda81!important}
.om-panel button:disabled{color:#d1d8e3!important;background:#384450!important;border-color:#65758a!important}
.om-panel [hidden]{display:none!important}
.om-panel .om-board{display:grid;grid-template-columns:1fr auto auto auto 1fr;align-items:center;gap:clamp(8px,2vw,32px);font-size:17px;font-weight:800;margin:0 0 18px}
.om-panel .om-board div:first-child{text-align:right}
.om-panel .om-board b{font:bold clamp(44px,5.8vw,88px)/1.08 system-ui;display:block}
.om-panel .om-time{color:#e5f4ff;min-width:5.5em;text-align:center;border:1px solid #7890a6;border-radius:32px;padding:8px;font-size:16px}
.om-panel .om-event{font-size:16px;font-weight:700;min-height:26px;margin-top:18px;text-align:center;color:#fff}`;
  // Extra-time labels are taken from the same event stream after recq validates its score.
  function build(S){
    if(!S?.season||!Y.mods.recq)return;
    const day=String(S.clubJoined||'').slice(0,10);
    const rows=Y.mods.recq.timed(S,true).filter(g=>g.season===S.season&&g.date>=day);
    const goals=[],bins=[Array(6).fill(0),Array(6).fill(0)];
    let known=0,extra=false;
    for(const g of rows){
      if(!g.ev)continue;
      const raw=g.timeline?.events?.filter(v=>v.k==='goal'&&v.t!=null&&v.t!==''&&Number.isFinite(+v.t));
      const ev=raw?.length===g.ev.length?raw.map(v=>({...v,us:!!v.home===g.home})):g.ev;
      const et=!!(g.timeline?.extra||ev.some(v=>+v.t>105&&!String(v.tx).includes('+')));
      const list=ev.map(v=>{
        const m=/^\s*(45|90|105|120)\s*\+\s*(\d+)/.exec(v.tx||'');
        const n=+v.t;
        let base=m?+m[1]:n, add=m?+m[2]:0;
        if(!m&&n>(et?120:90)){base=et?120:90;add=n-base;}
        return {base,add,us:v.us,who:v.who||'득점자 미상',og:v.og,date:g.date,opp:g.opp||'상대 미상'};
      });
      if(list.some(v=>!Number.isInteger(v.base)||v.base<1||v.base>120))continue;
      known++;extra||=et||list.some(v=>v.base>90);
      for(const v of list){
        const {base:b,add:a}=v;
        v.at=b+(b>45?5:0)+(b>90?5:0)+(b>105?3:0)+(a?Math.min(b>90?3:5,a):0);
        v.label=b+(a?'+'+a:'')+'분';
        if(b<=90)bins[v.us?0:1][Math.floor((b-1)/15)]++;
        goals.push(v);
      }
    }
    if(!goals.length)return;
    goals.sort((a,b)=>a.at-b.at||a.add-b.add||a.date.localeCompare(b.date));
    const end=extra?136:100;
    const hot=b=>{
      const n=Math.max(...b),i=b.indexOf(n);
      return n>=3&&b.lastIndexOf(n)===i?(15*i+1)+'~'+(15*i+15)+'분에 '+n+'골':null;
    };
    const [a,b]=bins.map(hot);
    const story=known<6?'':[a&&'가장 많이 넣은 건 '+a,b&&'가장 많이 내준 건 '+b].filter(Boolean).join(' · ');
    return {known,total:rows.length,goals,end,story,gf:goals.filter(g=>g.us).length,club:S.club};
  }
  function chart(z){
    const stacks=new Map(),x=n=>(n+.5)/(z.end+1)*100;
    for(const g of z.goals){const k=g.at+'|'+g.us;stacks.set(k,(stacks.get(k)||0)+1);}
    const step=Math.min(10,63/Math.max(...stacks.values()));
    let h='';
    for(const n of [45,95,...(z.end>100?[115,133]:[])]){
      h+=`<i style="position:absolute;inset:0 auto 0 ${x(n+.5)}%;width:${x(n+(n>100?3:5))-x(n)}%;background:#ffffff0f"></i>`;
    }
    for(const [key,n] of stacks){
      const [slot,us]=key.split('|'),tone=us==='true'?'#ffda81':'#91d6ff';
      h+=`<span style="position:absolute;left:${x(+slot)}%;width:${72/(z.end+1)}%;transform:translateX(-50%);${us==='true'?'bottom':'top'}:calc(50% + 15px);height:${n*step}px;background:repeating-linear-gradient(${us==='true'?0:180}deg,${tone} 0 ${step*.82}px,transparent ${step*.82}px ${step}px);border-radius:3px"></span>`;
    }
    const labels=[[1,'1'],[15,'15'],[30,'30'],[45,'45+'],[65,'60'],[80,'75'],[95,'90+']];
    if(z.end>100)labels.push([115,'105+'],[132,'120+']);
    return `<div role="img" aria-label="위쪽은 득점, 아래쪽은 실점이에요" style="position:relative;height:166px;background:#0c1622;border-radius:12px;padding:0 12px"><div style="position:relative;height:100%">${h}
      <div class="om-shade" style="position:absolute;top:0;bottom:0;right:0;width:0;background:#0c1622cb"></div>
      <div class="om-cursor" style="position:absolute;top:0;bottom:0;left:100%;width:2px;background:white;box-shadow:0 0 10px #fff"></div>
      <div style="position:absolute;top:calc(50% - 13px);height:26px;width:100%;background:#203349;color:#e5ecf5;font:bold 13px/26px sans-serif">${labels.map(([at,label])=>`<span style="position:absolute;left:${x(at)}%;transform:translateX(-50%)">${label}</span>`).join('')}</div></div></div>`;
  }
  function minute(t){
    for(const [base,at,len] of [[120,133,3],[105,115,3],[90,95,5],[45,45,5]]){
      if(t>at)return t<=at+len?base+'+'+(t-at):base+t-at-len;
    }
    return t;
  }
  function crowd(){
    if(!window.AudioContext)return;
    const ctx=new AudioContext(),n=ctx.sampleRate*2,buf=ctx.createBuffer(1,n,ctx.sampleRate),a=buf.getChannelData(0);
    for(let i=0;i<n;i++)a[i]=Math.random()*2-1;
    const src=ctx.createBufferSource(),band=ctx.createBiquadFilter(),amp=ctx.createGain();
    src.buffer=buf;src.loop=true;band.type='bandpass';band.frequency.value=610;band.Q.value=.55;
    amp.gain.value=.05;src.connect(band).connect(amp).connect(ctx.destination);src.start();
    return {hit(us){const t=ctx.currentTime; amp.gain.cancelScheduledValues(t);amp.gain.setTargetAtTime(us?.42:.15,t,.04);amp.gain.setTargetAtTime(.05,t+.25,.34);},
      close(){src.stop();src.disconnect();ctx.close().catch(()=>{});}};
  }
  function play(el,on,z){
    const q=s=>el.querySelector('.om-'+s),bar=q('range'),btn=q('main'),snd=q('sound');
    let sound,raf=0,t=z.end,start;
    function stop(){
      cancelAnimationFrame(raf);raf=0;sound?.close();sound=null;
      btn.textContent=reduced()?'다음 골':t>=z.end?'처음부터 재생':'이어서 재생';
    }
    const paint=p=>{
      const prev=t;t=p;bar.value=p;
      let i=0,f=0;
      while(i<z.goals.length&&z.goals[i].at<=p){if(z.goals[i].us)f++;i++;}
      const last=z.goals[i-1],end=p===z.end;
      q('for').textContent=f;q('against').textContent=i-f;
      q('time').textContent=end?'종료':(p>100?'연장 ':'')+minute(p)+'분';
      q('shade').style.width=(1-p/z.end)*100+'%';q('cursor').style.left=p/z.end*100+'%';
      q('event').textContent=end&&z.story?z.story:last?[last.label,last.us?'득점':'실점',last.who+(last.og?' 자책골':''),last.opp+'전',last.date].join(' · '):'킥오프';
      if(last&&last.at>prev&&raf){
        sound?.hit(last.us);
        if(!reduced())q(last.us?'for':'against').animate([{transform:'scale(1.16)'},{transform:'scale(1)'}],240);
      }
    };
    const tick=now=>{
      if(!safe(el))return stop();
      const p=Math.max(t,Math.min(z.end,Math.floor((now-start)*z.end/30000)));
      if(t!==p)paint(p);
      if(t>=z.end)return stop();
      raf=requestAnimationFrame(tick);
    };
    function audio(){
      sound?.close();sound=null;
      if(raf&&snd.getAttribute('aria-pressed')==='true')try{sound=crowd();}catch(_){}
    }
    on(btn,'click',()=>{
      if(raf||!safe(el))return stop();
      if(reduced()){paint(t===z.end?z.goals[0].at:z.goals.find(g=>g.at>t)?.at??z.end);return;}
      if(t===z.end)paint(0);
      start=performance.now()-t*30000/z.end;btn.textContent='멈춤';raf=requestAnimationFrame(tick);audio();
    });
    on(bar,'input',()=>{paint(+bar.value);stop();});
    on(snd,'click',()=>{
      const yes=snd.getAttribute('aria-pressed')!=='true';
      snd.setAttribute('aria-pressed',String(yes));snd.textContent='관중 소리 '+(yes?'켬':'끔');audio();
    });
    function motion(){if(reduced())paint(z.end);snd.hidden=reduced();stop();}
    motion();
    return {stop,motion};
  }
  const count=z=>z.total+'경기 중 '+z.known+'경기 · 득점 시간이 기록된 골만 셌어요';
  function html(S,draw){
    const z=build(S);if(!z)return '';
    const id=draw?bind('om',(el,on)=>play(el,on,z)):'';
    return `<div data-yg-extra="onematch"><section class="om-panel" id="${id}"><style>${css}</style>
      <div class="om-head"><strong class="om-title">시즌을 한 경기로</strong><span class="om-note">${count(z)}</span></div>
      <div class="om-board"><div class="om-gold">${E(z.club)} 득점</div><b class="om-for om-gold">${z.gf}</b><strong class="om-time">종료</strong><b class="om-against om-blue">${z.goals.length-z.gf}</b><div class="om-blue">실점</div></div>
      ${chart(z)}<div class="om-event">${E(z.story||'위쪽은 득점, 아래쪽은 실점이에요.')}</div>
      ${draw?`<div class="om-bar"><button type="button" class="om-main">처음부터 재생</button><input type="range" class="om-range" aria-label="경기 시간" min="0" max="${z.end}" value="${z.end}"><button type="button" class="om-sound" aria-pressed="false">관중 소리 끔</button></div>`:''}</section></div>`;
  }
  function story(S){
    const z=build(S);if(!z)return '';
    return `<div style="position:absolute;inset:100px 22px 118px;display:flex;justify-content:center;flex-direction:column;gap:18px;padding:16px;background:#101b28;border-radius:18px;color:#f8fafc;text-align:center"><strong class="sy-t" style="position:static;font-size:34px">시즌을 한 경기로</strong><div style="font:bold 80px/1.6 sans-serif;color:#ffda81">${z.gf} <span style="color:#bdcddd">:</span> <span style="color:#91d6ff">${z.goals.length-z.gf}</span></div><p style="font-size:18px">${count(z)}</p>${chart(z)}<p style="font-size:20px;margin-top:24px">${E(z.story||'위쪽은 득점, 아래쪽은 실점이에요.')}</p></div>`;
  }
  Y.mods.onematch={build,html,story};
})();
