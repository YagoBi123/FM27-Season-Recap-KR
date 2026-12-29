/* 분석실 › 팀 지표. FM pass maps only. Link scales never enter any pass count or percentage. */
(function () {
  'use strict';
  const Y=window.YG;
  if(!Y||Y.mods.hub)return;
  const esc=Y.esc, list=a=>Array.isArray(a)?a:[], day=x=>String(x||'').slice(0,10);
  const nm=s=>String(s||'').trim(), shirt=v=>Number.isInteger(v)&&v>0;
  const unit=v=>Number.isFinite(v)&&v>=0&&v<=1;
  const mean=(a,fn)=>a.reduce((s,x)=>s+fn(x),0)/a.length;
  const num=v=>Number.isFinite(v)?String(Math.round(v)):'';
  const titles={now:'이번 시즌',five:'최근 5경기',all:'보관 전체'};
  function parse(r) {
    if(!r||r.src!=='fm'||r.lk!=='r'||!list(r.links).length||!r.pt)return null;
    const seen=new Set(),by=new Map(),players=[],links=new Map(),pick=list(r.pos?.pas);
    for(const slot of ['all','pas','att','def'])for(const a of list(r.pos?.[slot]))if(a&&nm(a[1]))seen.add(nm(a[1]));
    for(const a of pick){
      if(!a||!shirt(a[0])||!nm(a[1]))continue;
      const [no,n,x,y]=a;
      if(by.has(no))return null;
      const [involved,pct]=list(r.pt[no]);
      if(!Number.isSafeInteger(involved)||involved<0||!unit(x)||!unit(y))continue;
      const p={no,n:nm(n),k:JSON.stringify([nm(n),no]),x,y:r.my?1-y:y,involved,
        pct:involved>0&&Number.isFinite(pct)&&pct>=0&&pct<=100?pct:null};
      by.set(no,p);players.push(p);
    }
    for(const pair of list(r.links)){
      if(!Array.isArray(pair))continue;
      const [from,to,scale,width]=pair,a=by.get(from),b=by.get(to);
      if(!a||!b||a===b||!unit(scale)||scale===0)continue;
      const low=from<to?a:b,high=from<to?b:a,key=JSON.stringify([low.k,high.k]);
      // One undirected stroke per pair. Keep the larger visual level of the two directions.
      const strength=unit(width)&&width>0?width:scale;
      if(!links.has(key)||links.get(key).strength<strength)links.set(key,{a:low.k,b:high.k,strength});
    }
    if(!links.size||players.length<2||!players.some(p=>p.involved>0))return null;
    const z=list(r.zones?.us);
    const totals=z.length===3&&z.every(x=>Number.isSafeInteger(x)&&x>=0)&&z.some(x=>x>0)?
      {completed:z[0]+z[1]+z[2],final:z[2]}:null;
    return {date:day(r.date),season:r.season,seen,players,links,totals,full:pick.length>=11&&players.length===pick.length};
  }
  function source(d,maps){
    const today=day(d.gameDate);
    if(!d.club||!/^\d{4}-\d{2}-\d{2}$/.test(today))return [];
    return Object.values(maps||{}).filter(r=>r&&r.club===d.club&&(!r.career||r.career===d.career)&&
        /^\d{4}-\d{2}-\d{2}$/.test(day(r.date))&&day(r.date)<=today&&!/^(?:ht|ft)\|/.test(r.id||''))
      .sort((a,b)=>day(b.date).localeCompare(day(a.date))).slice(0,60).map(parse).filter(Boolean);
  }
  function build(games,season,mode){
    const a=mode==='now'?games.filter(r=>r.season===season):mode==='five'?games.slice(0,5):games;
    if(a.length<5)return null;
    const group=new Map(),edges=new Map(),names=new Map();
    for(const g of a){
      for(const p of g.players){
        if(!group.has(p.k)){
          group.set(p.k,[]);
          names.set(p.n,(names.get(p.n)||0)+1);
        }
        group.get(p.k).push(p);
      }
      for(const [k,e] of g.links){
        if(!edges.has(k))edges.set(k,{a:e.a,b:e.b,total:0,count:0});
        const item=edges.get(k);item.count++;item.total+=e.strength;
      }
    }
    const rows=[];
    for(const [k,items] of group){
      const {n,no}=items[0],pct=items.filter(p=>p.pct!=null);
      rows.push({k,n,no,label:n+(names.get(n)>1?' #'+no:''),g:items.length,avg:mean(items,p=>p.involved),
        pct:pct.length?mean(pct,p=>p.pct):null, pctGames:pct.length,x:mean(items,p=>p.x),y:mean(items,p=>p.y)});
    }
    rows.sort((x,y)=>y.avg-x.avg||y.g-x.g||x.no-y.no);
    const rank=rows.filter(p=>p.g>=3&&p.avg>0);
    if(!rank.length)return null;
    return {a,rows,rank,edges:[...edges.values()].map(e=>({...e,w:e.total/e.count})).sort((a,b)=>b.w-a.w)};
  }
  function compare(m,p){
    const yes=[],no=[];
    for(const g of m.a){
      if(!g.totals)continue;
      if(g.players.some(x=>x.k===p.k))yes.push(g.totals);
      else if(g.full&&!g.seen.has(p.n))no.push(g.totals);
    }
    if(yes.length<3||no.length<3)return null;
    return [yes,no].map(a=>({n:a.length,completed:mean(a,t=>t.completed),final:mean(a,t=>t.final)}));
  }
  // The pitch has room for a surname. The full name stays in the title and the list.
  const wide=t=>Array.from(t).reduce((n,c)=>n+(c.charCodeAt(0)<0x1100?10:17),0);
  function short(q){
    const last=Y.lastName?Y.lastName(q.n)||q.n:q.n,a=Array.from(last);
    while(wide(a.join(''))>136)a.splice(-2,2,'…');
    return a.join('');
  }
  function pitch(m,p){
    const pool=m.rows.filter(q=>q!==p).sort((a,b)=>b.g-a.g||b.avg-a.avg);
    const players=[p,...pool.slice(0,10)], at=new Map(), spots=[];
    let labels='';
    for(const q of players){
      // The legend encodes involvement, not selection. Only the colours follow the picked player.
      const x=55+q.x*650,y=40+q.y*345,chosen=q===p,r=14+10*q.avg/m.rows[0].avg;
      const text=short(q);
      const w=18+wide(text);
      // Keep the measured dot in place. Move a colliding label only, with its own leader.
      const u=Math.max(w/2+4,Math.min(756-w/2,x));
      let v=y+r+18;
      const hits=(u,z)=>players.some(s=>s!==q&&Math.abs(55+s.x*650-u)<w/2+16&&Math.abs(40+s.y*345-z)<30);
      for(const offset of [r+18,-r-18,r+48,-r-48,r+78,-r-78]){
        const z=y+offset;
        if(z<15||z>429||spots.some(s=>Math.abs(u-s.u)<(w+s.w)/2+4&&Math.abs(z-s.v)<29)||hits(u,z))continue;
        v=z;break;
      }
      v=Math.min(429,v);spots.push({u,v,w});
      at.set(q.k,{x,y});
      const i=m.rank.indexOf(q),tag=esc(q.label+' · '+q.g+'경기 · 경기당 관여 '+num(q.avg)+'회');
      labels+='<g'+(i>=0?' data-hub-p="'+i+'" role="button" tabindex="0" aria-label="'+tag+'"':'')+'><title>'+tag+'</title>'+
        '<path d="M'+x+' '+y+'L'+u+' '+v+'" stroke="#bccfc6" stroke-opacity=".56"/>'+
        '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(chosen?'#ffcc60':'#265894')+'" stroke="'+(chosen?'#fff0b5':'#c9e1fb')+'" stroke-width="2"/>'+
        '<text x="'+x+'" y="'+(y+6)+'" font-size="18" font-weight="800" fill="'+(chosen?'#232313':'white')+'">'+q.no+'</text>'+
        '<rect x="'+(u-w/2)+'" y="'+(v-13)+'" width="'+w+'" height="26" rx="5" fill="#0d201dea"/>'+
        '<text x="'+u+'" y="'+(v+6)+'" font-size="17" font-weight="650" fill="'+(chosen?'#ffdf8d':'white')+'">'+esc(text)+'</text></g>';
    }
    const edges=m.edges.filter(e=>at.has(e.a)&&at.has(e.b)),touch=e=>e.a===p.k||e.b===p.k;
    const lines=edges.filter(e=>!touch(e)).slice(0,15).concat(edges.filter(touch)).map(e=>{
      const a=at.get(e.a),b=at.get(e.b);
      return '<line x1="'+a.x+'" x2="'+b.x+'" y1="'+a.y+'" y2="'+b.y+'" stroke="'+(touch(e)?'#ffcb63':'#c3d4d0')+'" stroke-opacity="'+(touch(e)?'.93':'.48')+'" stroke-width="'+(1+7*e.w).toFixed(2)+'"/>';
    }).join('');
    return '<svg class="hub-pitch" role="group" aria-label="패스 연결과 선수별 평균 위치" viewBox="0 0 760 446" text-anchor="middle">'+
      '<rect width="760" height="446" rx="12" fill="#183e34"/>'+
      '<path d="M68 0V446M220 0V446M372 0V446M524 0V446M676 0V446" stroke="#d5ffc9" stroke-opacity=".035" stroke-width="76"/>'+
      '<g fill="none" stroke="#c2ecdc" stroke-opacity=".38" stroke-width="1.6"><rect x="17" y="17" width="726" height="412" rx="3"/>'+
      '<path d="M380 17V429M17 102H129V344H17M17 164H58V282H17M743 102H631V344H743M743 164H702V282H743M129 184Q169 223 129 262M631 184Q591 223 631 262"/><circle cx="380" cy="223" r="61"/></g>'+
      lines+labels+'</svg>';
  }
  const css=`.hub-map{container-type:inline-size;display:block;margin:16px 0 22px;padding:22px 26px;border:1px solid var(--line);border-radius:12px;background:var(--panel);font:15px/1.6 "Malgun Gothic",sans-serif;color:var(--ink);font-variant-numeric:tabular-nums;text-align:left}
.hub-map *{box-sizing:border-box}.hub-map .hub-head,.hub-map .hub-tabs,.hub-map .hub-top{display:flex;gap:12px;align-items:center;justify-content:space-between;flex-wrap:wrap}
.hub-map .hub-head{padding-bottom:18px}.hub-map .hub-head b{font-size:25px;letter-spacing:-.04em}.hub-map .hub-muted{font-size:14px;color:var(--muted);overflow-wrap:anywhere}
.hub-map .hub-tabs{gap:6px}.hub-map button{font-size:14px;font-weight:650;color:var(--ink);cursor:pointer;border-radius:6px;background:var(--soft);border:1px solid var(--line);padding:7px 13px}
.hub-map button[aria-pressed=true]{border-color:var(--acc);color:var(--acc);background:color-mix(in srgb,var(--acc) 9%,var(--panel))}
.hub-map .hub-body{display:grid;grid-template-columns:minmax(0,1.63fr) minmax(350px,1fr);gap:30px;align-items:start}
.hub-map .hub-body>div{min-width:0}.hub-map .hub-svg{overflow-x:auto}.hub-map .hub-pitch{display:block;width:100%;min-width:594px;height:auto}
.hub-map .hub-pitch [data-hub-p]{cursor:pointer;outline:none}.hub-pitch [data-hub-p]:is(:hover,:focus-visible) circle{stroke:#fff;stroke-width:5}
.hub-map .hub-legend{display:flex;gap:18px;align-items:center;flex-wrap:wrap;font-size:14px;margin-top:12px;color:var(--muted)}
.hub-map .hub-legend i{display:inline-block;width:28px;border-top:5px solid #eec46c;vertical-align:middle;margin-right:7px}
.hub-map .hub-highlight{font-size:23px;color:var(--acc);font-weight:800;overflow-wrap:anywhere}
.hub-map .hub-summary{font-size:16px;margin:6px 0 14px}.hub-map .hub-rank{display:flex;flex-direction:column;gap:6px}
.hub-map .hub-player{display:grid;grid-template-columns:25px minmax(70px,1.2fr) minmax(34px,1fr) 69px;align-items:center;gap:8px;width:100%;text-align:left;background:transparent;border-color:transparent;padding:6px 8px;line-height:1.55}
.hub-map .hub-player:hover{background:var(--soft)}.hub-player b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px}.hub-player strong{text-align:right;font-size:15px}
.hub-player span{color:var(--muted);font-size:13px}.hub-player i{border-radius:2px;height:9px;background:var(--line)}.hub-player i:after{content:'';display:block;height:100%;border-radius:inherit;width:var(--pct);background:var(--muted)}
.hub-map .hub-player[aria-pressed=true] i:after{background:var(--acc)}.hub-map .hub-comparison{margin-top:17px;padding-top:14px;border-top:1px solid var(--line)}
.hub-map .hub-split{display:grid;gap:8px;grid-template-columns:1fr 1fr;margin:10px 0}.hub-map .hub-split>div{background:var(--soft);padding:10px 12px;border-radius:6px}
.hub-map .hub-split b{font-size:18px;display:block}.hub-map .hub-split span{font-size:14px;color:var(--muted)}
.hub-map .hub-wide{margin-top:14px;padding:12px 16px;border-left:3px solid var(--acc);background:var(--soft);font-size:14px;overflow-wrap:anywhere}
.hub-map .hub-player:focus-visible,.hub-map button:focus-visible{outline:2px solid var(--acc)}
@container(max-width:982px){.hub-map .hub-body{grid-template-columns:1fr;gap:16px}.hub-map .hub-pitch{max-width:790px;margin:auto}}
`;
  const memo=new WeakMap();
  let active=null;
  function state(d,maps){
    const sig=JSON.stringify([d.career,d.club,day(d.gameDate),d.season]), refs=Object.values(maps);
    let c=memo.get(maps);
    if(c&&c.sig===sig&&refs.length===c.refs.length&&refs.every((r,i)=>c.refs[i]===r))return c;
    const games=source(d,maps);
    c={sig,refs,games,d:{club:d.club,season:d.season},models:new Map(),mode:games.filter(r=>r.season===d.season).length>=5?'now':'all',pick:null};
    memo.set(maps,c);return c;
  }
  function get(c,mode){
    if(!c.models.has(mode))c.models.set(mode,build(c.games,c.d.season,mode));
    return c.models.get(mode);
  }
  function body(c) {
    const m=get(c,c.mode);
    if(!m)return '';
    const idx=Math.max(0,m.rank.findIndex(r=>r.k===c.pick)), p=m.rank[idx];
    const tabs=Object.keys(titles).filter(k=>get(c,k)).map(k=>'<button type="button" data-hub-mode="'+k+'" aria-pressed="'+(k===c.mode)+'">'+titles[k]+'</button>').join('');
    const headline='<div class="hub-head"><div><b>패스의 중심</b><div class="hub-muted">'+esc(c.d.club)+' · 연결이 남은 '+m.a.length+'경기 · '+esc(m.a.at(-1).date)+' ~ '+esc(m.a[0].date)+'</div></div><div class="hub-tabs">'+tabs+'</div></div>';
    const indexes=m.rank.slice(0,5).map((_,i)=>i);
    if(idx>=5)indexes.push(idx);
    const rank=indexes.map(i=>{
      const q=m.rank[i],count=m.rank.findIndex(r=>r.avg===q.avg)+1;
      return '<button type="button" data-hub-p="'+i+'" class="hub-player" aria-pressed="'+(i===idx)+'" title="'+esc(q.label+' · '+q.g+'경기')+'"><span>'+count+'</span><b>'+esc(q.label)+'</b><i style="--pct:'+(q.avg*100/m.rank[0].avg).toFixed(2)+'%"></i><strong>'+num(q.avg)+'회</strong></button>';
    }).join('');
    const comparison=compare(m,p);
    const diff=comparison?'<div class="hub-comparison"><strong>경기당 팀 패스 성공</strong><div class="hub-split">'+
      comparison.map((t,i)=>'<div><span>지도에 '+(i?'없는':'나온')+' '+t.n+'경기</span><b>'+num(t.completed)+'회</b><span>상대 진영 '+num(t.final)+'회</span></div>').join('')+
      '</div><div class="hub-muted">패스 지도만으로 실제 결장 여부를 알 수는 없어요.</div></div>':'';
    const summary='경기당 패스 관여 <b>'+num(p.avg)+'회</b>'+(p.pct!=null?' · 평균 성공률 <b>'+num(p.pct)+'%</b>':'');
    return headline+'<div class="hub-body"><div><div class="hub-svg">'+pitch(m,p)+'</div>'+
      '<div class="hub-legend"><span><i></i>선택한 선수의 연결</span><span>원 크기는 경기당 패스 관여</span></div>'+
      '<div class="hub-wide">선은 FM 패스 지도의 굵기만 보여 줘요. 두 선수 사이에 오간 패스 수는 알 수 없어요.</div>'+
      '<div class="hub-muted" style="margin-top:10px">지도에는 선택한 선수와 자주 나온 동료를 합쳐 최대 11명의 평균 자리를 표시해요.</div></div>'+
      '<div><div class="hub-top"><strong class="hub-highlight">'+esc(p.label)+'</strong><span class="hub-muted">지도에 나온 '+p.g+'경기</span></div>'+
      '<div class="hub-summary">'+summary+'</div><div class="hub-muted">경기당 패스 관여 · 지도에 3경기 이상 나온 선수</div>'+
      '<div class="hub-rank">'+rank+'</div>'+diff+'</div></div>';
  }
  function card(d,maps){
    if(!maps||!d||!d.club)return '';
    const c=state(d,maps);
    if(c.games.length<5)return '';
    if(!get(c,c.mode)){c.mode='all';if(!get(c,'all'))return '';}
    active=c;
    if(!document.getElementById('hub-css')){
      const style=document.createElement('style');style.id='hub-css';style.textContent=css;document.head.appendChild(style);
    }
    return '<section class="hub-map" aria-label="패스의 중심" data-hub-key="'+esc(c.sig)+'">'+body(c)+'</section>';
  }
  function act(e){
    const b=e.target.closest?.('.hub-map [data-hub-p],.hub-map [data-hub-mode]');
    if(!b||!active)return;
    const host=b.closest('.hub-map');
    if(host.dataset.hubKey!==active.sig)return;
    const c=active,mode=b.dataset.hubMode;
    if(mode && Object.hasOwn(titles,mode)&&get(c,mode))c.mode=mode;
    else {
      const p=get(c,c.mode).rank[+b.dataset.hubP];if(!p)return;
      c.pick=p.k;
    }
    host.innerHTML=body(c);
    const focus=host.querySelector(mode?'.hub-tabs [aria-pressed=true]':'.hub-rank [aria-pressed=true]');
    focus?.focus({preventScroll:true});
  }
  document.addEventListener('click',act);
  document.addEventListener('keydown',e=>{
    if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.hub-pitch [data-hub-p]')){e.preventDefault();act(e);}
  });
  Y.mods.hub={source,build,compare,card};
})();
