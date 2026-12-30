/* Opened analysis only. Stored pitch coordinates are fractions, all distances here are metres. */
(function(Y){
  'use strict';
  const cols=21, rows=14, size=cols*rows, lanes=['왼쪽 끝','왼쪽 안','가운데','오른쪽 안','오른쪽 끝'];
  const five=()=>[0,0,0,0,0], total=a=>a.reduce((s,x)=>s+x,0);
  const esc=x=>Y.esc(String(x??'')).replace(/"/g,'&quot;');
  const cache=new WeakMap();
  const exp=Math.exp,sqrt=Math.sqrt,pow=Math.pow;
  function scene(s){
    if(cache.has(s))return cache.get(s);
    const src=s.prev&&s.dt>0?[[0,s.prev],[s.dt,s.f]]:[[0,s.f]];
    const frames=Y.mods.goalclip._.decode({f:src}).fr, f=frames.at(-1);
    const x=u=>(s.right?u:1-u)*105,y=v=>(s.right?v:1-v)*68;
    const ball={x:x(f.bx),y:y(f.by)}, a=[],b=[];
    for(const p of f.p){
      if(![s.kit,s.def,s.gk,s.dg].includes(p.k))continue;
      const attack=p.k===s.kit||p.k===s.gk;
      const q={x:x(p.x),y:y(p.y),no:p.n,gk:p.k===s.gk||p.k===s.dg,dx:0,dy:0};
      const previous=frames.length===2&&frames[0].p.find(o=>o.k===p.k&&o.n===p.n);
      if(previous&&s.dt>=100&&s.dt<=700){
        const vx=(q.x-x(previous.x))*1000/s.dt,vy=(q.y-y(previous.y))*1000/s.dt;
        // A cut or changed shirt is not a run. Allow at most 0.35s of forward motion.
        if(vx*vx+vy*vy<=121){q.dx=vx*.35;q.dy=vy*.35;}
      }
      (attack?a:b).push(q);
    }
    if(!a.some(p=>p.gk)||!b.some(p=>p.gk)||b.length<2)return null;
    const limit=Math.max(52.5,ball.x,b.map(p=>p.x).sort((a,b)=>b-a)[1]);
    let free=null;
    for(const p of a){
      if(p.gk||!p.no||p.x>limit+1e-8)continue;
      // Same rule as Space.Find: in their half, not far behind the ball, not the man on it.
      if(p.x<Math.max(52.5,ball.x-15)-.05||(p.x-ball.x)**2+(p.y-ball.y)**2<6.2)continue;
      let dist=Infinity;
      for(const q of b) {
        const v=(q.x-p.x)**2+(q.y-p.y)**2;
        if(v<dist){dist=v;p.mark=q;}
      }
      p.m=Math.sqrt(dist);p.name=s.names?.[p.no]||(p.no===s.no?s.name:'')||'';
      if(!free||p.m>free.m)free=p;
    }
    if(!free)return null;
    const grid=new Uint8Array(size), open=five(), den=five();
    const all=a.concat(b);
    for(let i=0;i<size;i++){
      const cx=(i%cols+.5)*105/cols,cy=(Math.floor(i/cols)+.5)*68/rows;
      let u=0,v=0;
      for(let j=0;j<all.length;j++){
        const p=all[j],mx=cx-p.x-p.dx,my=cy-p.y-p.dy;
        const z=exp(-sqrt(mx*mx+my*my)/2.2);
        if(j<a.length)u+=z;else v+=z;
      }
      // Soft minimum of arrival times at a shared reference speed. Preserve neutral cells.
      const share=1/(1+pow((v+1e-12)/(u+1e-12),2.2/1.6));
      grid[i]=Math.round(255*share);
      if(cx>=70){const lane=Math.floor(cy*5/68);den[lane]++;if(share>.5)open[lane]++;}
    }
    const item={min:s.min,grid,free,a,b,ball,lanes:s.lanes,open:open.map((n,i)=>n*100/den[i])};
    cache.set(s,item);
    return item;
  }
  // One attack often comes in several pieces (a second ball, a cut in the picture). The same side in the
  // same minute is one scene: the one with the freest man, with every piece's share of the ball.
  const joined=new WeakMap();
  function attacks(scenes){
    const out=[];
    for(let i=0;i<scenes.length;){
      let j=i+1;while(j<scenes.length&&scenes[j].min===scenes[i].min&&scenes[j].side===scenes[i].side)j++;
      const g=scenes.slice(i,j).filter(scene);i=j;
      if(g.length<2){out.push(...g);continue;}
      let one=joined.get(g.at(-1));
      if(!one||one.parts!==g.length){
        const best=g.reduce((a,b)=>scene(b).free.m>scene(a).free.m?b:a);
        one={...best,parts:g.length,lanes:best.lanes.map((_,k)=>g.reduce((n,s)=>n+s.lanes[k],0))};
        joined.set(g.at(-1),one);
      }
      out.push(one);
    }
    return out;
  }
  function summary(scenes){
    scenes=attacks(scenes);
    const sum=new Float64Array(size),open=five(),ball=five(),players=new Map();
    let n=0;
    for(const s of scenes){
      const q=scene(s);if(!q)continue;n++;
      for(let i=0;i<size;i++)sum[i]+=q.grid[i];
      for(let j=0;j<5;j++){open[j]+=q.open[j];ball[j]+=q.lanes[j];}
      const p=q.free,k=p.no+'|'+p.name, item=players.get(k)||{name:p.name,no:p.no,n:0,sum:0};
      item.n++;item.sum+=p.m;players.set(k,item);
    }
    return {n,grid:Uint8Array.from(sum,x=>Math.round(x/(n||1))),open:open.map(v=>v/(n||1)),ball,players:[...players.values()]};
  }
  function compare(s){
    const den=total(s.ball), sent=s.ball.map(v=>den?v*100/den:0), open=s.open;
    const flat='장면 '+s.n+'개의 공간';
    if(s.n<5||!den)return {text:flat,sent};
    const edges=[0,1,3,4];
    for(const i of edges){
      const j=4-i;
      if(open[i]===Math.max(...open)&&sent[j]===Math.max(...sent)&&open[i]>=50&&open[i]-open[j]>=15&&sent[j]-sent[i]>=12){
        return {sent,i,text:(i<2?'왼쪽':'오른쪽')+'이 비었는데 공은 '+(i<2?'오른쪽':'왼쪽')+'으로 가요'};
      }
    }
    return {text:flat,sent};
  }
  function average(list){
    const n=list.reduce((a,s)=>a+s.n,0);
    if(!n)return null;
    const sum=new Float64Array(size);
    for(const s of list)for(let j=0;j<size;j++)sum[j]+=s.grid[j]*s.n;
    return {n,grid:Uint8Array.from(sum,x=>Math.round(x/n))};
  }
  function seasonModel(L){
    const players=new Map();
    for(const s of L)for(const p of s.players){
      // A shirt number by itself cannot identify the same player in a different match.
      if(!p.name)continue;
      const row=players.get(p.name)||{name:p.name,n:0,sum:0};
      row.n+=p.n;row.sum+=p.sum;players.set(p.name,row);
    }
    const top=[...players.values()].filter(p=>p.n>=15).sort((a,b)=>b.n-a.n||b.sum/b.n-a.sum/a.n).slice(0,5);
    const order=L.slice().sort((a,b)=>a.date<b.date?-1:a.date>b.date?1:0);
    const mid=Math.ceil(order.length/2);
    return {n:order.reduce((a,b)=>a+b.n,0),top,early:average(order.slice(0,mid)),late:average(order.slice(mid))};
  }
  // A 21 by 14 transparent raster. SVG pitch lines and shirt markers stay sharp at any width.
  function image(grid){
    const canvas=document.createElement('canvas');canvas.width=cols;canvas.height=rows;
    const ctx=canvas.getContext('2d'),data=ctx.createImageData(cols,rows);
    for(let i=0;i<size;i++){
      const k=(grid[i]-127.5)/127.5;
      data.data.set([k>0?62:242,k>0?134:107,k>0?252:77,Math.round(Math.abs(k)**.8*171)],i*4);
    }
    ctx.putImageData(data,0,0);
    return canvas.toDataURL();
  }
  function pitch(q,mode){
    const thumb=mode==='thumb', side=mode==='season', compact=mode==='half', p=q.free;
    let marks='';
    if(p){
      const person=(u,ours)=>{
        const px=Math.min(102.8,Math.max(2.2,u.x)),py=Math.min(65.8,Math.max(2.2,u.y));
        return '<circle cx="'+px+'" cy="'+py+'" r="'+(thumb?2.3:2.05)+'" stroke="#102138" stroke-width=".28" fill="'+(ours?'#14377c':'#f1eee9')+'"/>'+
          (thumb||compact?'':'<text text-anchor="middle" x="'+px+'" y="'+(py+.83)+'" style="font:800 2.35px Arial" fill="'+(ours?'white':'#212529')+'">'+u.no+'</text>');
      };
      if(!thumb)marks+='<line x1="'+p.x+'" y1="'+p.y+'" x2="'+p.mark.x+'" y2="'+p.mark.y+'" stroke="#ffdc78" stroke-width=".5" stroke-dasharray=".9 .85"/>';
      marks+=q.b.map(u=>person(u,false)).join('')+q.a.map(u=>person(u,true)).join('')+
        '<circle cx="'+p.x+'" cy="'+p.y+'" r="3.09" fill="none" stroke="#ffd05c" stroke-width=".65"/>'+
        '<circle cx="'+q.ball.x+'" cy="'+q.ball.y+'" r="1" fill="white" stroke="#111" stroke-width=".38"/>';
    }
    const view=compact?Math.min(30,Math.max(0,p.x-37.5))+' 0 75 68':side?'52.5 0 52.5 68':'0 0 105 68';
    return '<svg style="display:block;width:100%;border-radius:8px;background:#16271f" role="img" aria-label="오른쪽 골문으로 공격하는 장면의 공간 추정" viewBox="'+view+'">'+
      '<image href="'+image(q.grid)+'" width="105" height="68" preserveAspectRatio="none"/>'+
      '<g fill="none" stroke="#f1fff1" stroke-opacity=".69" stroke-width=".25"><path d="M.2 .2H104.8V67.8H.2Z M52.5 0V68 M0 13.84H16.5V54.16H0 M105 13.84H88.5V54.16H105 M105 24.84H99.5V43.16H105 M0 24.84H5.5V43.16H0"/><circle cx="52.5" cy="34" r="9.15"/></g>'+marks+'</svg>';
  }
  const css=`
.sp8{width:100%;max-width:1330px;min-width:0;margin:14px auto;font:500 15px/1.48 "Malgun Gothic",sans-serif;color:var(--ink,#f4f1ec);overflow-wrap:anywhere;container-type:inline-size}
.sp8 *{box-sizing:border-box;min-width:0}.sp8 .spz-box{background:var(--panel,#21211d);border-radius:12px;border:1px solid var(--line,#444237);padding:17px 19px}
.sp8 .spz-head{display:flex;align-items:baseline;justify-content:space-between;gap:6px 16px;flex-wrap:wrap;margin-bottom:11px}
.sp8 .spz-head strong{font-size:19px}.sp8 .spz-sub{font-size:14px;color:var(--muted,#d5cec0)}.sp8 .spz-gold{color:var(--acc,#f4bb56);font-weight:750}
.sp8 .spz-title{font-size:clamp(21px,2.6cqw,34px);line-height:1.28;letter-spacing:-.03em;font-weight:800;margin:4px 0 14px}
.sp8 .spz-grid{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(315px,1fr);gap:14px}
.sp8 .spz-side{display:flex;flex-direction:column;gap:14px}.sp8 .spz-side>.spz-box:last-child{flex:1;display:flex;flex-direction:column}.sp8 .spz-side .spz-group{flex:1}
.sp8 .spz-who{display:block;font-size:23px;font-weight:800;line-height:1.34;margin:7px 0}
.sp8 .spz-group{display:grid;grid-template-columns:76px 1fr 1fr;gap:10px 6px;align-items:center;margin:13px 0}
.sp8 .spz-number{display:grid;grid-template-columns:1fr 44px;align-items:center;gap:6px;font-size:14px;font-weight:700}
.sp8 .spz-number i,.sp8 .spz-row i{height:12px;display:block;border-radius:3px;background:#5792ef}
.sp8 .spz-strip{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,92px),1fr));gap:7px}
.sp8 button.spz-mini{border:1px solid var(--line);font:700 14px/1.5 "Malgun Gothic",sans-serif;white-space:normal;cursor:pointer;padding:5px;background:var(--soft);color:var(--ink);border-radius:8px}
.sp8 button.spz-mini:hover{border-color:var(--acc)}.sp8 button.spz-mini[aria-pressed=true]{background:var(--acc);color:var(--on-acc)}
.sp8 .spz-mini svg{margin-bottom:4px;max-height:94px}.sp8 .spz-grid svg{max-width:843px;margin:auto}.sp8 .spz-caps{display:grid;grid-template-columns:minmax(145px,.75fr) minmax(145px,.75fr) minmax(290px,1.5fr);gap:14px}
.sp8 .spz-row{display:grid;grid-template-columns:minmax(70px,1.4fr) minmax(60px,1fr) 66px 57px;align-items:center;gap:9px;padding:10px 0;border-bottom:1px solid var(--line)}
.sp8 .spz-caps svg{margin:10px auto 0;max-width:247px}
.sp8.spz-season{background:var(--bg,#171714);border-radius:14px;padding:16px 18px 12px}.sp8.spz-season>p{margin:10px 0 0}
@container(max-width:900px){.sp8 .spz-grid{grid-template-columns:1fr}.sp8 .spz-caps{grid-template-columns:1fr 1fr}.sp8 .spz-list{grid-column:1/-1}.sp8 .spz-box{padding:13px}}
@container(max-width:490px){.sp8 .spz-group{grid-template-columns:69px 1fr 1fr}.sp8 .spz-row{grid-template-columns:minmax(55px,1fr) minmax(24px,.7fr) 57px 48px}.sp8 .spz-number{grid-template-columns:1fr 35px}}
`;
  const legend='<span class="spz-sub"><b style="color:#5995ee">■</b> 우리 팀이 먼저 닿을 곳　<b style="color:#e46f55">■</b> 상대 팀이 먼저 닿을 곳</span>';
  const player=p=>p.no+'번'+(p.name?' '+esc(p.name):'');
  const badge=n=>'<span class="spz-gold">공간 싸움 · 우리 공격 하이라이트 '+n+'장면</span>';
  const metric=(v,color)=>'<div class="spz-number"><span><i style="width:'+Math.min(100,Math.max(0,v))+'%;background:'+color+'"></i></span>'+Math.round(v)+'%</div>';
  function detail(q,summary,k) {
    const p=q.free;
    return '<div class="spz-box"><div class="spz-head"><strong>'+q.min+'분 장면</strong>'+legend+'</div>'+pitch(q)+
      '<div class="spz-sub" style="margin-top:8px">오른쪽 골문으로 공격해요. 선수와 공의 위치로 추정했어요.</div></div>'+
      '<div class="spz-side"><div class="spz-box"><span class="spz-gold">이때 비어 있던 선수</span><b class="spz-who">'+player(p)+'</b>가장 가까운 상대가 <b class="spz-gold">'+p.m.toFixed(1)+'m</b> 떨어져 있었어요.</div>'+
      '<div class="spz-box"><strong style="font-size:18px">상대 진영 마지막 3분의 1</strong>'+
      '<div class="spz-group"><span></span><span class="spz-sub">열린 넓이</span><span class="spz-sub">공이 간 비율</span>'+
      lanes.map((l,i)=>'<b'+(i===k.i?' class="spz-gold"':'')+'>'+l+'</b>'+metric(summary.open[i],i===k.i?'var(--acc)':'#5792ef')+metric(k.sent[i],'#979791')).join('')+
      '</div><div class="spz-sub">'+summary.n+'장면의 열린 넓이와 공격 중 공의 위치를 비교했어요.</div></div></div>';
  }
  function match(scenes,el){
    scenes=attacks(scenes);
    const list=scenes.map(scene).filter(Boolean), S=summary(scenes);
    if(!S.n)return;
    const k=compare(S);
    let i=list.reduce((a,x,j)=>x.free.m>list[a].free.m?j:a,0);
    // All scenes count in the numbers. The strip keeps the twenty with the freest man, in match order.
    const shown=list.map((x,j)=>j).sort((a,b)=>list[b].free.m-list[a].free.m).slice(0,20).sort((a,b)=>a-b);
    el.innerHTML='<section class="sp8"><style>'+css+'</style>'+badge(S.n)+'<div class="spz-title">'+k.text+'</div>'+
      '<div class="spz-grid" aria-live="polite">'+detail(list[i],S,k)+'</div>'+
      '<div class="spz-box" style="margin-top:14px"><div class="spz-head"><strong>공격 '+S.n+'장면</strong><span class="spz-sub">'+(list.length>20?'많이 비어 있던 20장면이에요. ':'')+'누르면 그 장면이 크게 보여요</span></div><div class="spz-strip">'+
      shown.map(j=>'<button type="button" class="spz-mini" aria-pressed="'+(i===j)+'" data-sp-scene="'+j+'">'+pitch(list[j],'thumb')+list[j].min+'분 · '+list[j].free.no+'번</button>').join('')+
      '</div></div></section>';
    el.querySelector('.spz-strip').onclick=e=>{
      const b=e.target.closest('button[data-sp-scene]');if(!b)return;
      const j=+b.dataset.spScene;
      if(!list[j]||j===i)return;
      el.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false');
      i=j;b.setAttribute('aria-pressed','true');
      el.querySelector('.spz-grid').innerHTML=detail(list[i],S,k);
    };
  }
  function half(scenes,el){
    scenes=attacks(scenes);
    const S=summary(scenes);if(S.n<4)return;
    const list=scenes.map(scene).filter(Boolean),q=list.at(-1),p=q.free, k=compare(S);
    const side=Math.min(4,Math.floor(p.y*5/68));
    const aside=k.i!=null&&list.filter(v=>v.open[k.i]>=50).length>=.75*S.n?
      '<div style="margin-top:7px">비서 · '+lanes[k.i]+'이 계속 열렸어요.</div>':'';
    // Keep the existing overlay's serialized HTML self-contained.
    el.innerHTML='<section class="ht-box" style="display:flex;flex-wrap:wrap;align-items:center;gap:15px 20px;padding:13px;margin:9px 0;font-size:15px;overflow-wrap:anywhere">'+
      '<div style="flex:0 1 300px;min-width:200px">'+pitch(q,'half')+'</div><div style="flex:1 1 225px"><b style="font-size:17px">하프타임 · 공간 싸움</b><div>우리 공격 하이라이트 '+S.n+'장면</div>'+
      '<div style="font-size:18px;margin:8px 0;font-weight:750">'+q.min+'분 · '+player(p)+'</div>가장 가까운 상대까지 '+p.m.toFixed(1)+'m였어요.<br>공이 '+lanes[side]+' 쪽에 있던 비율은 '+Math.round(k.sent[side])+'%예요.'+aside+'</div></section>';
    el.dispatchEvent(new Event('yg-space-half'));
  }
  function season(L,el){
    const M=seasonModel(L);if(!M.n)return;
    const map=(s,name)=>s?'<div class="spz-box"><b>'+name+' · '+s.n+'장면</b>'+pitch(s,'season')+'</div>':'';
    el.innerHTML='<section class="sp8 spz-season"><style>'+css+'</style><div class="spz-head">'+badge(M.n)+legend+'</div>'+
      '<div class="spz-title">전술 · 공격 장면을 겹쳐 본 공간</div><div class="spz-caps"'+(!M.late?' style="grid-template-columns:1fr 1.6fr"':'')+'>'+
      map(M.early,M.late?'전반기':'이번 시즌')+map(M.late,'후반기')+
      '<div class="spz-box spz-list"><strong style="font-size:19px">자주 비어 있던 선수</strong><div class="spz-sub" style="margin:6px 0">가장 비어 있던 장면 수와 그때 가장 가까운 상대까지의 평균 거리예요.</div>'+
      (M.top.length?M.top.map(p=>'<div class="spz-row"><b>'+esc(p.name)+'</b><i style="width:'+100*p.n/M.top[0].n+'%"></i><span>'+p.n+'장면</span><b>'+(p.sum/p.n).toFixed(1)+'m</b></div>').join(''):'<p class="spz-sub">이름을 확인한 선수가 15장면 이상 쌓이면 보여요.</p>')+
      '</div></div><p class="spz-sub">장면이 있는 '+L.length+'경기를 날짜순으로 나눴어요. 하이라이트에서 본 우리 공격만 담았어요.</p></section>';
  }
  Y.mods.spacemap={match,half,season,summary,_:{scene,compare,seasonModel}};
})(window.YG);
