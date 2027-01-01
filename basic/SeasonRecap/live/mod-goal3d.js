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
  const css=`.g3-panel{display:block;position:relative;min-width:0;max-width:100%;overflow-wrap:anywhere;text-align:left;box-sizing:border-box;color-scheme:dark;font:500 15px/1.55 "Pretendard","Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;background:radial-gradient(ellipse at 45% 0,#29394b,transparent 70%),#101b28;color:#f6f8ff;border:1px solid #34465b;border-radius:18px;padding:clamp(16px,2vw,28px);isolation:isolate}
.g3-panel *{box-sizing:border-box;letter-spacing:normal}
.g3-panel .g3-head,.g3-panel .g3-bar{display:flex;align-items:center;flex-wrap:wrap;gap:10px 16px}
.g3-panel .g3-head{justify-content:space-between;margin-bottom:16px}
.g3-panel .g3-title{font-size:clamp(19px,1.6vw,26px);font-weight:850;color:#fff;line-height:1.28}
.g3-panel .g3-note{font-size:14px;color:#c2d2e5}
.g3-panel .g3-gold{color:#ffda81}
.g3-panel .g3-blue{color:#91d6ff}
.g3-panel .g3-bar{border-top:1px solid #425366;margin-top:16px;padding-top:14px}
.g3-panel :is(button,select){cursor:pointer;min-height:36px;max-width:100%;line-height:1.35;font-family:inherit;font-weight:700;font-size:14px;color:#f3f7ff;border:1px solid #70859c;border-radius:10px;background:#1d3046;padding:8px 14px;white-space:normal}
.g3-panel :is(button,select):hover{background:#324862}
.g3-panel button:is(.g3-main,[aria-pressed=true]){background:#ffda81;border-color:#ffda81;color:#15202c}
.g3-panel input[type=range]{flex:1;min-width:110px;height:26px;accent-color:#ffd477;cursor:pointer}
.g3-panel :focus-visible{outline:3px solid #85dcff;outline-offset:2px}
.g3-panel button:disabled{cursor:default;color:#d1d8e3;background:#384450;border-color:#65758a}
.g3-panel :is(button,select){font-size:14px!important;color:#f3f7ff!important;background:#1d3046!important;border:1px solid #70859c!important}
.g3-panel :is(button,select):hover{background:#324862!important}
.g3-panel button:is(.g3-main,[aria-pressed=true]){background:#ffda81!important;color:#15202c!important;border-color:#ffda81!important}
.g3-panel button:disabled{color:#d1d8e3!important;background:#384450!important;border-color:#65758a!important}
.g3-panel [hidden]{display:none!important}
.g3-panel .g3-atlas{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px;align-items:center}
.g3-panel .g3-field{position:relative;min-width:0;text-align:center}
.g3-panel canvas{display:block;width:100%;height:clamp(290px,25vw,390px);touch-action:pan-y;cursor:grab}
.g3-panel canvas:active{cursor:grabbing}
.g3-panel .g3-stop{position:absolute;right:5px;top:0}
.g3-panel .g3-side{background:#0c1825;border:1px solid #405469;border-radius:14px;padding:18px;min-width:0}
.g3-panel .g3-info strong{font-size:28px}
.g3-panel select{width:100%;margin-bottom:10px}
.g3-panel ol{min-height:174px;margin:12px 0 0;padding:0 4px 0 25px;font-size:15px}
.g3-panel li{border-top:1px solid #35495f;padding:8px 0}
.g3-routes .g3-panel .g3-head{margin-bottom:0}
.yg-extras [data-yg-extra="goal3d"]:not(.g3-routes)+[data-yg-extra="goalart"]{display:none!important}
@media(min-width:880px){.g3-panel .g3-atlas{grid-template-columns:minmax(0,2.2fr) minmax(210px,1fr)}}`;
  function group(z){
    if(!z)return;
    const bins=new Map();let count=0,depth=32;
    for(const g of z.paths){
      if(g.sure===false)continue;
      const [x,y]=g.p.at(-1),a=Math.min(16,Math.floor(x/4)),b=Math.min(26,Math.floor(y/4)),key=a+'-'+b;
      if(!bins.has(key))bins.set(key,{x:4*a+2,y:Math.min(104.5,4*b+2),a,b,goals:[]});
      bins.get(key).goals.push(g);count++;depth=Math.max(depth,Math.min(105,(b+2)*4));
    }
    if(count<10)return;
    const cells=[...bins.values()].sort((a,b)=>b.goals.length-a.goals.length);
    return {total:z.total,count,cells,depth};
  }
  function paint(c,z,angle,sel,grow,w,h){
    const k=Math.min(2,devicePixelRatio||1),x=c.getContext('2d');
    if(c.width!==Math.round(w*k)||c.height!==Math.round(h*k)){c.width=Math.round(w*k);c.height=Math.round(h*k);}
    x.setTransform(k,0,0,k,0,0);x.clearRect(0,0,w,h);
    const cs=Math.cos(angle),sn=Math.sin(angle),D=z.depth,max=z.cells[0].goals.length,top=h*.29,tilt=.48;
    const scale=Math.min((w-28)/(68*Math.abs(cs)+D*Math.abs(sn)),(h-top-25)/(tilt*(68*Math.abs(sn)+D*Math.abs(cs))));
    const point=(a,b,u=0)=>[w/2+scale*((a-34)*cs-(b-D/2)*sn),(h+top)/2+tilt*scale*((a-34)*sn+(b-D/2)*cs)-u];
    function poly(points,fill,line,width=1){
      x.beginPath();points.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();
      if(fill){x.fillStyle=fill;x.fill();}
      if(line){x.strokeStyle=line;x.lineWidth=width;x.stroke();}
    }
    const box=(a,b,r,d)=>[point(a,b),point(r,b),point(r,d),point(a,d)];
    poly(box(0,0,68,D).map(([a,b])=>[a,b+7]),'#07151c');
    for(let j=0;j<D;j+=4)poly(box(0,j,68,Math.min(j+4,D)),j%8?'#15564e':'#1a6056');
    for(let i=4;i<68;i+=4)poly([point(i,0),point(i,D)],null,'#b4edd11c');
    const chalk='#e1fff6a6';
    for(const rect of [[0,0,68,D],[13.84,0,54.16,16.5],[24.84,0,43.16,5.5]])poly(box(...rect),null,chalk,1.25);
    function arc(y,start,end){
      x.beginPath();
      for(let i=0;i<=60;i++){const t=start+(end-start)*i/60;x.lineTo(...point(34+9.15*Math.cos(t),y+9.15*Math.sin(t)));}
      x.strokeStyle=chalk;x.stroke();
    }
    arc(11,.645,Math.PI-.645);
    if(D>=62){arc(52.5,0,2*Math.PI);poly([point(0,52.5),point(68,52.5)],null,chalk);}
    if(D===105)for(const r of [[13.84,105,54.16,88.5],[24.84,105,43.16,99.5]])poly(box(...r),null,chalk);
    x.fillStyle='#fff';x.beginPath();x.arc(...point(34,11),2,0,Math.PI*2);x.fill();
    poly([point(30.34,0),point(30.34,0,2.44*scale),point(37.66,0,2.44*scale),point(37.66,0)],'#ffffff26','#f8ffff',2);
    const hits=[],items=z.cells.map((cell,i)=>({cell,i,pos:point(cell.x,cell.y)})).sort((a,b)=>a.pos[1]-b.pos[1]);
    for(const {cell,i,pos} of items){
      const n=cell.goals.length,H=(top-18)*n/max*grow,active=sel===i;
      const foot=box(cell.x-1.6,Math.max(0,cell.y-1.6),cell.x+1.6,Math.min(D,cell.y+1.6)),cap=foot.map(([a,b])=>[a,b-H]);
      const nearest=foot.reduce((best,p,j)=>p[1]>foot[best][1]?j:best,0);
      for(const dir of [-1,1]){
        const j=(nearest+dir+4)%4;
        poly([foot[nearest],foot[j],cap[j],cap[nearest]],active?(dir<0?'#dc781e':'#ffb942'):(dir<0?'#3088bb':'#67cafa'));
      }
      poly(cap,active?'#ffeb94':'#c5efff',active?'#fffce2':'#94dcfd',active?2:1);
      hits.push({i,points:[...foot,...cap],pos,H});
    }
    const hit=hits.find(p=>p.i===sel);
    if(hit&&grow>.9){
      const [a,b]=hit.pos,txt=z.cells[sel].goals.length+'골';
      x.font='bold 15px sans-serif';x.textAlign='center';x.fillStyle='#071726';x.fillRect(a-25,b-hit.H-28,50,22);
      x.fillStyle='#ffda81';x.fillText(txt,a,b-hit.H-12);
    }
    return hits;
  }
  function mount(el,on,z,key){
    const c=el.querySelector('canvas'),pick=el.querySelector('select'),stopper=el.querySelector('.g3-stop');
    const tabs=[...el.querySelectorAll('[data-g3]')],atlas=el.querySelector('.g3-atlas');
    let page=0,angle=-.44,sel=0,raf=0,grow=1,hits=[],start,drag;
    const draw=()=>{
      if(document.hidden||el.closest('.view:not(.on)')||!c.clientWidth||!c.clientHeight)return;
      hits=paint(c,z,angle,sel,grow,c.clientWidth,c.clientHeight);
    };
    function stop(){
      if(raf){cancelAnimationFrame(raf);raf=0;grow=1;draw();}
      stopper.hidden=true;
    }
    function select(i,part=0){
      page=part;sel=i;pick.value=i;
      el.querySelector('.g3-info').innerHTML=info(z.cells[i],page);draw();
    }
    function turn(a){stop();angle+=a;draw();}
    function frame(now){
      if(!safe(el)||atlas.hidden)return stop();
      const t=Math.min(1,(now-start)/950);
      grow=1-(1-t)**3;draw();
      if(t===1)return stop();
      raf=requestAnimationFrame(frame);
    }
    function enter(){
      if(atlas.hidden)return;
      if(last===key||reduced()){last=key;draw();return;}
      last=key;start=performance.now();stopper.hidden=false;grow=0;draw();raf=requestAnimationFrame(frame);
    }
    on(stopper,'click',stop);
    for(const b of tabs)on(b,'click',()=>{
      const art=b.dataset.g3==='path';stop();
      el.parentElement.classList.toggle('g3-routes',art);
      tabs.forEach(t=>t.setAttribute('aria-pressed',String(t===b)));
      atlas.hidden=art;if(art)c.width=c.height=0;else draw();
    });
    on(pick,'change',()=>select(+pick.value));
    on(el,'click',e=>{
      const b=e.target.closest('[data-g3page]');if(!b)return;
      const step=+b.dataset.g3page;select(sel,page+step);
      const all=el.querySelectorAll('[data-g3page]');
      ([...all].find(q=>!q.disabled&&+q.dataset.g3page===step)||[...all].find(q=>!q.disabled))?.focus({preventScroll:true});
    });
    on(c,'keydown',e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      if(['ArrowLeft','ArrowRight'].includes(e.key))turn(e.key==='ArrowLeft'?-.18:.18);
      else select((sel+(e.key==='ArrowUp'?-1:1)+z.cells.length)%z.cells.length);
    });
    on(c,'pointerdown',e=>{stop();c.setPointerCapture(e.pointerId);drag={x:e.clientX,a:angle};});
    on(c,'pointercancel',()=>{drag=null;});
    on(c,'pointermove',e=>{if(drag){angle=drag.a+(e.clientX-drag.x)/125;draw();}});
    on(c,'pointerup',e=>{
      if(!drag)return;
      const click=Math.abs(e.clientX-drag.x)<5;drag=null;if(!click)return;
      const r=c.getBoundingClientRect(),a=(e.clientX-r.left)*c.clientWidth/r.width,b=(e.clientY-r.top)*c.clientHeight/r.height;
      const hit=hits.slice().reverse().find(({points})=>{
        const x=points.map(p=>p[0]),y=points.map(p=>p[1]);
        return a>=Math.min(...x)-2&&a<=Math.max(...x)+2&&b>=Math.min(...y)-2&&b<=Math.max(...y)+2;
      });
      if(hit)select(hit.i);
    });
    const ro=new ResizeObserver(draw);ro.observe(c);
    draw();
    return {enter,stop,redraw:draw,free(){ro.disconnect();hits=[];c.width=c.height=0;}};
  }
  let last;
  const cellName=c=>c.a*4+'~'+(c.a+1)*4+'m · 골라인에서 '+c.b*4+'~'+Math.min(105,(c.b+1)*4)+'m';
  const desc=g=>[g.date,g.opp&&g.opp+'전',g.minute&&g.minute+'분'].filter(Boolean).map(E).join(' · ');
  function info(c,page=0){
    const n=Math.ceil(c.goals.length/3);
    return `<strong class="g3-gold">${c.goals.length}골</strong><div class="g3-note">${cellName(c)}</div>
      <ol start="${1+page*3}" aria-label="선택한 칸의 골">${c.goals.slice(page*3,page*3+3).map(g=>`<li><b>${E(g.name)}</b><div class="g3-note">${desc(g)}</div></li>`).join('')}</ol>
      ${n>1?`<div style="display:flex;align-items:center;gap:12px;justify-content:space-between"><button type="button" data-g3page="-1" ${page?'':'disabled'}>이전</button><span>${page+1} / ${n}</span><button type="button" data-g3page="1" ${page+1===n?'disabled':''}>다음</button></div>`:''}`;
  }
  function html(S,draw,words,paths){
    const z=group(paths===undefined?Y.mods.goalart?.collect(S):paths);if(!z)return '';
    const id=draw?bind('g3',(el,on)=>mount(el,on,z,JSON.stringify([S.career,S.club,S.season,z.count]))):'';
    let image='';
    if(!draw){
      const c=document.createElement('canvas');paint(c,z,-.44,0,1,760,380);
      image=`<img style="width:100%" src="${c.toDataURL()}" alt="입체 골 지도">`;c.width=c.height=0;
    }
    return `<div data-yg-extra="goal3d"><section class="g3-panel" id="${id}"><style>${css}</style>
      <div class="g3-head"><div><strong class="g3-title">입체 골 지도</strong><div class="g3-note">${z.total}골 중 슛 위치가 확인된 ${z.count}골 · 한 칸은 4m예요</div></div>
      ${draw?'<div><button type="button" data-g3="path" aria-pressed="false">골 경로</button> <button type="button" data-g3="depth" aria-pressed="true">입체</button></div>':''}</div>
      <div class="g3-atlas"><div class="g3-field">${image||'<canvas tabindex="0" aria-label="좌우 방향키로 돌리고 위아래로 칸을 골라요"></canvas><button type="button" class="g3-stop" hidden>멈춤</button><div class="g3-note">끌거나 좌우 방향키로 돌려요. 기둥을 누르면 그 칸의 골이 보여요.</div>'}</div>
      <div class="g3-side">${draw?`<select aria-label="골을 넣은 자리">${z.cells.map((c,i)=>`<option value="${i}">${i+1}번 칸 · ${c.goals.length}골</option>`).join('')}</select><div class="g3-info">${info(z.cells[0])}</div>`:`<strong class="g3-gold">가장 많이 넣은 자리</strong><p>${cellName(z.cells[0])}</p><b>${z.cells[0].goals.length}골</b>`}</div></div></section></div>`;
  }
  Y.mods.goal3d={html,group,paint};
})();
