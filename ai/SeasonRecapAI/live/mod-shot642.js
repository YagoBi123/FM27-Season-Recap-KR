/* Post-match only. ShotLocationPitchReference gives counts, not shot coordinates.
 * Goal positions are from recorded 2D samples. Never infer an individual shot from a zone. */
(function(Y){
  'use strict';
  if (!Y || Y.mods.shot642) return;
  Y.esCss('s642style','v6-shot642.css');
  // Wait for the deferred CSS. A cold stylesheet must not briefly display a raw SVG or unplaced number buttons.
  const css=document.getElementById('s642style');
  let loaded=!css || !!css.sheet;
  const ready=loaded?null:new Promise(resolve=>{
    css.addEventListener('load',()=>{loaded=true;resolve(true);},{once:true});
    css.addEventListener('error',()=>resolve(false),{once:true});
  });
  const e=s=>Y.esc(String(s??'')), arr=a=>Array.isArray(a)?a:[];
  const valid=x=>Number.isFinite(x) && x>=0;
  const count=x=>valid(x) && Number.isInteger(x);
  const day=v=>String(v||'').slice(0,10);
  const key=r=>[day(r.date),r.home,r.away].join('|');
  let seq=0;
  // Schematic bands based on the 13 named areas, in VizFm.cs order.
  // Pitch width 100%, depth 100% = half the pitch. Both sides attack upwards.
  const zones=[null,
    [0,58,100,42,'장거리'], [20,31.4,30,26.6,'박스 밖 왼쪽 중앙'], [0,0,20,16,'왼쪽 코너 부근'],
    [50,31.4,30,26.6,'박스 밖 오른쪽 중앙'], [80,0,20,16,'오른쪽 코너 부근'],
    [0,16,20,42,'왼쪽 측면'], [80,16,20,42,'오른쪽 측면'],
    [20,0,16.5,16,'박스 안 왼쪽 전방'], [20,16,16.5,15.4,'박스 안 왼쪽 모서리'],
    [36.5,10.5,27,20.9,'페널티 지점 부근'], [63.5,0,16.5,16,'박스 안 오른쪽 전방'],
    [63.5,16,16.5,15.4,'박스 안 오른쪽 모서리'], [36.5,0,27,10.5,'골 에어리어']
  ];
  // The host resolves Home/Away to us/op once. Never flip these arrays a second time.
  // Compare each side independently: a late empty side must not erase a verified earlier one.
  function read(d,r,home){
    const v=d.vizFm, id=key(r), sources=[];
    let cache;
    const totals=[r.hStats?.TotalShots,r.aStats?.TotalShots];
    const agrees=(a,b)=>b==null || a==null || +a===+b;
    function belongs(x){
      return (!r.gcRun || r.gcRun===x.gcRun) && agrees(r.hs,x.hs) && agrees(r.as,x.as) &&
        agrees(totals[0],x.hShots) && agrees(totals[1],x.aShots);
    }
    if ((home?r.home:r.away)===d.club && !r.live) {
      if (v && key(v)===id && (v.weHome==null || v.weHome===home) && belongs(v)) sources.push(v);
      try {
        cache=Y.mods.viz?.rec ? Y.mods.viz.rec(d,id) : Y.loadJson(Y.careerKey(d,'viz'),null)?.m?.[id];
        if (cache && (!cache.club || cache.club===d.club) && (!cache.date || day(cache.date)===day(r.date)) &&
            (!cache.opp || cache.opp===(home?r.away:r.home)) && (cache.home==null || cache.home===home) &&
            belongs(cache) && (!sources.length || (v.gcRun||'')===(cache.gcRun||''))) sources.push(cache);
      } catch (_) {}
    }
    // Finalise the denominators before scoring either map. Do not backfill one
    // side from a cached snapshot that already contradicts the other team's total.
    const areas={us:[],op:[]}, rejected={};
    for(const x of sources) {
      if(!belongs(x)) continue;
      if(!count(totals[0]) && count(x.hShots)) totals[0]=x.hShots;
      if(!count(totals[1]) && count(x.aShots)) totals[1]=x.aShots;
    }
    for(const x of sources) {
      if(!belongs(x)) continue;
      for(const k of ['us','op']) {
        const shots=x===cache?x.shots:x.raw?.shots;
        const rows=byZone(shots?.[k]);
        const total=totals[(k==='us')===home?0:1];
        const n=sum(rows), length=rows.filter(Boolean).length;
        if(count(shots?.[k+'Rejected'])) rejected[k]??=shots[k+'Rejected'];
        if(!length) continue;
        if(count(total) && (n>total || n<total && (length===13 || !n))) {
          if(length===13 || n>total) rejected[k]??=n;
          continue;
        }
        if(n>sum(areas[k]) || n===sum(areas[k]) && length>areas[k].filter(Boolean).length) areas[k]=rows;
      }
    }
    return {areas,totals,rejected};
  }
  const sum=a=>a.reduce((n,z)=>n+(z?.n||0),0);
  function byZone(raw){
    const a=[];
    for (const row of arr(raw)){
      if (!Array.isArray(row)) continue;
      const [i,n,x]=row;
      if (!count(i) || !zones[i] || !count(n)) continue;
      a[i]=a[i]===undefined ? {n,x:valid(x)&&x<=n?x:null} : null;
    }
    return a;
  }
  // mcTick removes fromLive as soon as FM files the score. LastFixture's zone
  // read follows separately, often after midnight. Bound the label to this run
  // and the host's three one-minute attempts. Never start a network request.
  let pending;
  function waitUntil(d,r,home){
    const age=Date.parse(day(d.gameDate))-Date.parse(day(r.date));
    if(d.archive || r.restored || r.live || r.done===false || (home?r.home:r.away)!==d.club ||
       (age!==0 && age!==86400000))return 0;
    const last=d.lastMatch, id=key(r);
    const filed=last?.done && !last.live && key(last)===id && +last.hs===+r.hs && +last.as===+r.as &&
      (!last.gcRun || !r.gcRun || last.gcRun===r.gcRun);
    if(!filed && !(r.fromLive && (!last?.date || day(last.date)<day(r.date))))return 0;
    if(arr(d.recent).some(g=>g?.date && day(g.date)>day(r.date)))return 0;
    const token=JSON.stringify([d.career,d.club,id,r.gcRun||'',+r.hs,+r.as,!!filed]);
    if(pending?.token!==token)pending={token,until:Date.now()+180000};
    return pending.until;
  }
  const point=c=>valid(c.x)&&c.x<=1&&valid(c.y)&&c.y<=.5;
  function time(v){
    const m=String(v??'').trim().match(/^(\d{1,3})(?:\s*\+\s*(\d{1,2}))?(?::[0-5]\d)?['′]?$/);
    if(!m) return '';
    const clock=+m[0].includes(':');
    return (m[2]?+m[1]+'+'+(+m[2]+clock):+m[1]+clock)+'′';
  }
  const desc=c=>[time(c.minute),c.who,c.hs+'–'+c.as,'골 2D 다시 보기'].filter(Boolean).join(' · ');
  function half(ctx,key,mode,hi){
    const {d,r,home,areas,id}=ctx, h=key==='us'?home:!home;
    const name=h?r.home:r.away, stats=(h?r.hStats:r.aStats)||{}, data=areas[key];
    const plays=ctx.positions.filter(c=>c.home===h);
    const total=ctx.totals[h?0:1], on=stats.ShotsOnTarget, has=data.some(Boolean);
    const available=count(total) && total>0 && count(on) && on<=total;
    const coverage=has ? '구역 '+sum(data)+(count(total)?'/'+total:'회') : '';
    const detail=[coverage, plays.length?'골 위치 '+plays.length+'/'+(h?r.hs:r.as):''].filter(Boolean).join(' · ');
    const logo=Y.logoSrc((h?r.homeLogo:r.awayLogo)??arr(d.table).find(t=>t?.team===name)?.logo,name);
    const values=[count(total)?'슈팅 '+total:'',count(stats.ShotsOnTarget)?'유효 '+stats.ShotsOnTarget:'',
      valid(stats.ExpectedGoals)?'xG '+stats.ExpectedGoals.toFixed(2):''].filter(Boolean);
    const headline='<div class="s642-side">'+(logo?'<img src="'+e(logo)+'" alt="" onerror="this.hidden=true">':'')+
      '<b>'+e(name)+'</b><span>'+values.join(' · ')+'</span></div>';
    const info=detail?'<span class="s642-count">'+e(detail)+'</span>':'';
    let reason='';
    if(!has){
      const n=ctx.rejected[key];
      const why=count(n) && count(total) && n!==total ? '구역 합계 '+n+'회와 전체 슈팅 '+total+'회가 다릅니다.' :
        total===0?'슈팅이 없어요.':ctx.until>Date.now()?'구역 기록은 FM에서 ‘계속’을 누르면 들어와요.':'구역별 슈팅 기록이 없어요.';
      const opened=plays.length && ctx.expanded.has(key);
      const action=plays.length?'<button type="button" data-expand="'+key+'" aria-expanded="'+!!opened+'">골 위치 '+(opened?'접기':plays.length+'개 보기')+'</button>':'';
      reason='<div class="s642-gap"><span>'+e(why)+'</span>'+action+'</div>';
      if(!opened) return '<div class="s642-team '+key+' s642-brief">'+headline+reason+
        (available?'<div class="s642-rate">유효 슈팅률 <strong>'+Math.round(100*on/total)+'%</strong><i><i style="width:'+100*on/total+'%"></i></i></div>':'')+'</div>';
    }
    const heat=!has?'':zones.map((zone,i)=>{
      if (!zone) return '';
      const [x,y,w,t,label]=zone, z=data[i], value=z?.[mode];
      const tip=label+(z?' · 슈팅 '+z.n+(z.x==null?'':' · xG '+z.x.toFixed(3)):' · 기록 없음');
      const seen=value!=null, opacity=value>0 ? .12+.56*Math.sqrt(value/hi) : 0;
      const num=seen?(mode==='x' && value>0?(value<.01?'&lt;0.01':value.toFixed(2)):String(value)):'';
      return '<div class="s642-cell'+(seen?'':' na')+'" data-zone="'+i+'" title="'+e(tip)+'" style="left:'+x+'%;top:'+y+'%;width:'+w+'%;height:'+t+'%;--heat:'+opacity+'">'+
        (seen?'<span'+(value===0?' class="zero"':'')+'>'+num+'</span>':'')+'</div>';
    }).join('');
    const marker='s642arr'+id+key;
    const paths=plays.filter(c=>valid(c.tx)&&c.tx<=1&&Number.isFinite(c.ty)&&c.ty<=.5).map(c=>
      '<path '+(c.trace==='flight'?'stroke-dasharray="7 5" ':'')+'d="M'+(c.x*680)+' '+(c.y*700)+' L'+(c.tx*680)+' '+Math.max(-19,c.ty*700)+'" marker-end="url(#'+marker+')"/>').join('');
    const pitch='<svg aria-hidden="true" viewBox="0 0 680 350" preserveAspectRatio="none">'+
      '<defs><marker id="'+marker+'" markerWidth="6" markerHeight="6" refX="5.6" refY="3" orient="auto"><path d="M0 0L6 3L0 6L1.4 3Z" fill="#ffda69"/></marker></defs>'+
      '<path stroke="#d3e8e6" stroke-width="1.9" fill="none" d="M0 0H680V350H0Z M136 0V110H544V0 M248.2 0V36.75H431.8V0 M266 110Q340 164 414 110 M248.5 350a91.5 61 0 0 1 183 0 M13 0Q13 9 0 9 M667 0Q667 9 680 9 M303.4 0V-14H376.6V0"/>'+
      '<circle cx="340" cy="73.33" r="3" fill="#e2efeb"/><g fill="none" stroke="#ffda69" stroke-width="3.6">'+paths+'</g></svg>';
    const dots=plays.map(c=>'<button type="button" class="s642-dot" title="'+e(desc(c))+'" aria-label="'+e(desc(c))+'" data-s642="'+e(c.uid)+'" style="left:'+100*c.x+'%;top:'+200*c.y+'%">'+
      (count(c.shirtNo)&&c.shirtNo>0?c.shirtNo:'▶')+'</button>').join('');
    return '<div class="s642-team '+key+'">'+headline+reason+'<div class="s642-field">'+heat+pitch+dots+(!has || !count(total) || sum(data)===total?'':info)+'</div></div>';
  }
  function draw(slot,ctx){
    const {areas,clips}=ctx, mode=ctx.mode;
    ctx.positions=clips.map(c=>point(c)?c:c.measured?{...c,...c.measured,shirtNo:null}:c).filter(point);
    const plotted=ctx.positions.filter(c=>{
      const k=c.home===ctx.home?'us':'op';
      return areas[k].some(Boolean) || ctx.expanded.has(k);
    });
    const all=areas.us.concat(areas.op).filter(Boolean), goals=plotted.length;
    const trace=plotted.some(c=>c.trace==='flight');
    const hi=Math.max(0,...all.map(a=>a[mode]||0));
    const toggle=(k,title,on)=>'<button type="button" data-layer="'+k+'" aria-pressed="'+on+'">'+title+'</button>';
    const choices=all.some(a=>a.x!=null)?toggle('n','슈팅',mode==='n')+toggle('x','xG',mode==='x'):'';
    const field=slot.querySelector('.s642-map');
    if (ctx.only) {   // the shot map beside it draws the shots
      field.hidden=true;
      slot.classList.add('s642-no-map');
      return;
    }
    // Keep the live handover and diagnostics. Past totals already appear in team stats.
    const pending=ctx.until>Date.now(), mismatch=Object.values(ctx.rejected).some(count);
    if (!all.length && !ctx.positions.length && !pending && !mismatch) {
      field.hidden=true;
      slot.classList.add('s642-no-map');
      return;
    }
    field.hidden=false;
    const map=all.length || goals;
    field.innerHTML='<div class="s642-h"><strong>'+(map?'슈팅 지도':'슈팅 요약')+'</strong><div>'+choices+(goals?toggle('goals','골',ctx.visible):'')+'</div></div>'+
      half(ctx,'us',mode,hi)+half(ctx,'op',mode,hi)+
      '<div class="s642-foot">'+(all.length?'<span>'+ (mode==='n'?'구역별 슈팅':'구역별 xG')+
      (hi?' <i></i> '+(mode==='n'?hi+'회':hi<.01?'&lt;0.01':hi.toFixed(2)):'')+'</span>':'')+
      (goals?'<span class="s642-tip" title="실선은 마지막 단독 접촉, 점선은 공의 마지막 이동, 점만 있으면 골문 위치예요. 실제 슈팅 시작점과 다를 수 있어요.">● 2D 골'+(trace?' · 점선은 공 궤적':'')+' · 선택 시 재생</span>':'')+
      '</div>';
    field.classList.toggle('s642-off',!ctx.visible);
    fit(field);
  }
  // Keep the recorded path and its start point. Only move a number if another goal or the
  // boundary would cover it. A leader connects that number to the actual point.
  function separate(f,rect){
    const played=[...f.querySelectorAll('.s642-dot')].filter(b=>b.offsetWidth);
    const svg=f.querySelector('svg'),placed=[];
    svg.querySelectorAll('.s642-lead').forEach(n=>n.remove());
    if (!played.length) return [];
    const side=played[0].offsetWidth, pad=side/2, step=side+4;
    let marks='';
    for (const b of played) {
      const x=parseFloat(b.style.left)*rect.width/100, y=parseFloat(b.style.top)*rect.height/100;
      let ax=x, ay=y, found=false;
      for(let ring=0;ring<=played.length+1 && !found;ring++){
        for (let i=0;i<Math.max(1,8*ring);i++) {
          const angle=i*Math.PI/(4*(ring||1));
          const u=x+ring*step*Math.cos(angle), v=y+ring*step*Math.sin(angle);
          if(u<pad || u>rect.width-pad || v<pad || v>rect.height-pad) continue;
          if (placed.some(([a,b])=>Math.abs(a-u)<step-1 && Math.abs(b-v)<step-1)) continue;
          ax=u;ay=v;found=true;break;
        }
      }
      placed.push([ax,ay]);
      b.style.translate=(ax-x)+'px '+(ay-y)+'px';
      if (ax===x && ay===y) continue;
      const X=680/rect.width,Z=350/rect.height;
      marks+='<g class="s642-lead" stroke="#ffda69" stroke-width="2" fill="#ffda69">'+
        '<line x1="'+x*X+'" y1="'+y*Z+'" x2="'+ax*X+'" y2="'+ay*Z+'"/>'+
        '<circle cx="'+x*X+'" cy="'+y*Z+'" r="4"/></g>';
    }
    if(marks) svg.insertAdjacentHTML('beforeend',marks);
    return played.map(b=>b.getBoundingClientRect());
  }
  function fit(field){
    for(const f of field.querySelectorAll('.s642-field')){
      const rect=f.getBoundingClientRect();
      if(!rect.width || !rect.height) continue;
      const arrows=[...f.querySelectorAll('g>path')].filter(p=>p.getClientRects().length).map(p=>{
        const start=p.getPointAtLength(0), end=p.getPointAtLength(p.getTotalLength());
        return [start,end].map(q=>[rect.left+q.x/680*rect.width,rect.top+q.y/350*rect.height]);
      });
      const dots=separate(f,rect);
      for (const n of f.querySelectorAll('.s642-cell span')){
        const z=n.parentNode.getBoundingClientRect(), w=n.offsetWidth/2, h=n.offsetHeight/2;
        const x=z.left+z.width/2, y=z.top+z.height/2;
        const dx=Math.max(0,z.width/2-w-2),dy=Math.max(0,z.height/2-h-1);
        const positions=[[0,0],[-dx*.66,0],[dx*.66,0],[-dx,0],[dx,0],[0,dy],[0,-dy],[dx,dy],[-dx,dy],[dx,-dy],[-dx,-dy]]
          .filter(([a,b])=>dots.every(d=>x+a+w<d.left-1 || x+a-w>d.right+1 || y+b+h<d.top-1 || y+b-h>d.bottom+1));
        const pos=positions.find(([a,b])=>arrows.every(([[ax,ay],[bx,by]])=>{
          const tx=x+a, ty=y+b;
          if (tx+w+4<Math.min(ax,bx) || tx-w-4>Math.max(ax,bx) || ty+h+4<Math.min(ay,by) || ty-h-4>Math.max(ay,by)) return true;
          return Math.abs((tx-ax)*(by-ay)-(ty-ay)*(bx-ax))>(w+4)*Math.abs(by-ay)+(h+4)*Math.abs(bx-ax);
        })) || positions[0];
        n.style.visibility=pos?'':'hidden';
        n.style.transform=pos?'translate('+pos[0]+'px,'+pos[1]+'px)':'';
      }
    }
  }
  // "김민수 23, 박지훈 58, 71; Son 40 (pen)" -> home goals ; away goals
  function scorerLine(text){
    const og=/\bog\b|o\.\s?g\.|own goal|자책/i, pen=/\((?:pen\.?|p|penalty|페널티킥|pk)\)/i;
    return String(text||'').split(';').slice(0,2).map(side=>{
      const out=[]; let last='';
      for(const raw of side.split(',')){
        const x=raw.replace(/\([^)]*\)/g,' ').replace(og,' ').replace(/(^|\s)(페널티킥|페널티|penalty)(?=[\s\d]|$)/ig,' ').replace(/\s+/g,' ').trim();
        const m=/^(.*?)\s*(\d+)\s*['′]?\s*(?:\+\s*(\d{1,2})\s*['′]?)?$/.exec(x);
        const who=(m?m[1]:x).trim() || last;
        if(!who) continue;
        last=who;
        out.push({who,t:m?+m[2]:null,tx:m?.[3]?m[2]+'+'+m[3]:'',og:og.test(raw),pen:pen.test(raw)});
      }
      return out;
    });
  }
  // both-goals-v1: FM can leave out one side's goals. Fill each side up to the final score from the
  // result line, then from the minutes the score moved, then say how many have no record.
  function fillGoals(goals,d,r,home){
    const short=h=>+(h?r.hs:r.as)-goals.filter(g=>(g.v.home??g.c?.home)===h).length;
    if(goals.some(g=>(g.v.home??g.c?.home)==null)) return;
    const near=(h,x)=>x!=null && goals.some(g=>(g.v.home??g.c?.home)===h && Math.abs(parseFloat(g.v.t??g.c?.minute)-x)<=2);
    const sur=n=>String(Y.cleanName?.(n)||n||'').trim().split(/\s+/).pop().toLowerCase();
    const ours=new Set([...arr(home?r.hMen:r.aMen),...arr(d.squad)].map(p=>sur(p?.name)));
    scorerLine(r.scorers).forEach((list,i)=>list.forEach(x=>{
      // A replayed match can list a scorer on the wrong side. With a known team, his club decides.
      let h=!i;
      if(ours.size>5){ const mine=ours.has(sur(x.who)), own=(mine!==x.og)===home;
        // The same surname can be in both clubs: when his side has no goal left to fill, the listed side keeps it.
        if(short(own)>0 || near(own,x.t)) h=own; }
      if(short(h)>0 && !near(h,x.t) && !(x.t==null && goals.some(g=>sur(g.v.who||g.c?.who)===sur(x.who)))) goals.push({v:{...x,home:h}});
    }));
    for(const h of [true,false]){
      let was=0, prev=0; const at=[];
      for(const p of arr(r.pts)){
        const n=+(h?p?.hs:p?.as); if(!Number.isFinite(n)) continue;
        if(n<was) at.length=n;                       // a cancelled goal
        // Yagobi started late or missed a stretch: the minute is not known.
        for(;was<n;was++) at[was]=p.t-prev<=4?p.t:null;
        was=n; prev=p.t;
      }
      for(const t of at) if(short(h)>0 && t!=null && !near(h,t)) goals.push({v:{home:h,t}});
      const left=short(h);
      if(left>0 && left<30) goals.push({v:{home:h},left});
    }
  }
  function goalList(slot,ctx){
    const {d,r,clips,home}=ctx, events=arr(r.ev);
    const paired=new Map(clips.filter(c=>c.evIndex!=null).map(c=>[c.evIndex,c]));
    const goals=[];
    events.forEach((v,i)=>{
      if (v && (v.k==='goal'||v.k==='og')) goals.push({v,c:paired.get(i)});
    });
    const full=goals.length===+r.hs + +r.as;
    if(!full) clips.forEach(c=>{ if(c.evIndex==null) goals.push({v:{},c}); });
    if((goals.length || r.scorers) && Number.isFinite(+r.hs) && Number.isFinite(+r.as)) fillGoals(goals,d,r,home);
    // goal-film-v1: a goal with a film opens the film (its window has the 2D too)
    let films=[]; try { films=JSON.parse(localStorage.getItem('yagobi.gfilms')||'[]'); } catch(_) {}
    const pics=Array.isArray(films) && films.length ? (Y.goalPhos?.(d,r.date)||[]).filter(x=>films.includes(x.n)) : [];
    const filmOf=(h,sc)=>sc && h!=null ? pics.findLast(x=>(x.side==='h')===h && x.hs+'-'+x.as===sc.replace('–','-'))?.n : '';
    const t=g=>{ const n=parseFloat(g.v.t??g.c?.minute);return Number.isFinite(n)?n:999; };
    const rows=goals.sort((a,b)=>t(a)-t(b)).map(({v,c,left})=>{
      const h=v.home??c?.home, ours=h===home;
      if(left) return '<div class="s642-row'+(ours?' us':'')+'"><span>–</span><b>'+e(h?r.home:r.away)+
        '<small>득점 시간 기록 없음</small></b><span>'+left+'골</span></div>';
      const extra=/\+\d+/.exec(v.tx||'')?.[0]||'';
      const at=(extra && time(v.tx)) || time(v.t) || time(c?.minute) || time(v.tx);
      const who=v.who || c?.who || (h==null?'득점':h?r.home:r.away);
      const tag=v.og||v.k==='og'?' (자책)':v.pen?' (PK)':'';
      const sc=v.sc || (c?c.hs+'–'+c.as:'');
      const film=filmOf(h,sc);
      const attr=film?'button type="button" data-s642film="'+e(film)+'" title="골 영상 보기"':c?'button type="button" data-s642="'+e(c.uid)+'" title="'+e(desc(c))+'"'+
        (ctx.old?' data-gcplay="'+e(c.uid)+'"':''):'div';
      return '<'+attr+' class="s642-row'+(c&&ctx.old?' gc-b':'')+(ours?' us':'')+'">'+
        '<span>'+e(at)+'</span><b>'+e(who+tag)+(v.ast?'<small>도움 '+e(v.ast)+'</small>':'')+'</b><span>'+e(sc)+'</span>'+(film?'<em>▶ 영상</em>':c?'<em>▶ 2D</em>':clips.length?'<em class="s642-nc" title="FM이 이 골을 2D 화면으로 보여 주지 않아서 다시 볼 장면이 없어요">장면 없음</em>':'')+'</'+(film||c?'button':'div')+'>';
    }).join('');
    const panel=slot.querySelector('.s642-goals');
    if (!rows && !r.scorers){
      panel.hidden=true;
      slot.classList.add('s642-no-goals');
      return;
    }
    panel.innerHTML='<div class="s642-h"><strong>득점 장면</strong><span>홈 – 원정</span></div>'+
      '<div class="s642-rows'+(ctx.old?' gc-list':'')+'">'+(rows||e(r.scorers))+'</div>';
    if(Y.goalPhos?.(d,r.date).length) Y.loadMod('goalbook',()=>{   // goal-photo-v1
      if(slot._s642===ctx && !panel.querySelector('.gb-rep')) panel.insertAdjacentHTML('beforeend',Y.mods.goalbook?.thumbs(d,r.date,r)||'');
    });
    if(ctx.old && clips.length){
      panel.classList.add('gc-strip');
      Y.mods.clip642.gaps?.(panel.lastChild,d,r,clips);
      // mcTimeline lists non-substitution events in descending match minute.
      const parent=slot.closest('.gmd-rep,.gx-last,.gmd');
      const nodes=parent?.querySelectorAll('.gmd-tl .mtc-ev:not(.mtc-sub)') || [];
      const order=events.map((v,i)=>({v,i})).filter(({v})=>v && v.k!=='sub').sort((a,b)=>(b.v.t||0)-(a.v.t||0));
      if (nodes.length===order.length) order.forEach(({i},j)=>{
        const c=paired.get(i);
        if (!c) return;
        const b=nodes[j];
        b.classList.add('s642-link');
        b.tabIndex=0; b.role='button'; b.title=desc(c);
        b.onclick=ev=>{ev.stopPropagation(); replay(slot,ctx,c.uid);};
        b.onkeydown=ev=>{if(ev.key==='Enter'||ev.key===' '){ev.preventDefault();b.click();}};
      });
    }
  }
  async function replay(slot,ctx,uid){
    const clip=ctx.clips.find(c=>c.uid===uid);
    if (ctx.busy || slot._s642!==ctx || !clip) return;
    ctx.busy=true;
    const ok=await Y.mods.clip642.play(ctx.d,ctx.r,uid,clip.evIndex);
    ctx.busy=false;
    if(!ok && slot._s642===ctx){
      const msg=slot.querySelector('.s642-goals .s642-h span');
      if (msg) msg.textContent='재생 기록 없음';
    }
  }
  const observer=new ResizeObserver(entries=>{
    for(const {target} of entries){
      if(target.isConnected) fit(target);
      else observer.unobserve(target);
    }
  });
  function paint(slot,ctx){
    if(!slot.isConnected || slot._s642!==ctx) return;
    const old=slot.querySelector('.s642-map');
    if (old) observer.unobserve(old);
    slot.classList.remove('s642-no-map','s642-no-goals');
    slot.innerHTML='<section class="s642-map"></section><section class="s642-goals"></section>';
    draw(slot,ctx);
    goalList(slot,ctx);
    const field=slot.firstChild;
    if (!field.hidden) observer.observe(field);
    const deck=slot.closest('.md-deck,.md-sheet');   // analysis-a-v1: the one-sheet report has no deck
    const other=deck?.querySelector('.md-graphics:not(:empty),.md-panel,.md-flowrow');
    if(field.hidden && slot.lastChild.hidden && !other) {
      if(ctx.old) slot.innerHTML='';
      else slot.innerHTML='<div class="s642-none">이 경기는 결과만 남아 있어요.</div>';
    }
  }
  // Keep only a mount id while waiting for FM. An old map can pin the entire match report.
  function expire(id){
    for(const slot of document.querySelectorAll('.s642')){
      const ctx=slot._s642;
      if(ctx?.id===id){ctx.until=0;draw(slot,ctx);return;}
    }
  }
  function mount(slot,d,r,old=false,only=false){
    if (!loaded) {
      const token=slot._s642wait=++seq;
      ready.then(ok=>{
        if (!slot.isConnected || slot._s642wait!==token) return;
        if(ok) mount(slot,d,r,old,only);
        else slot.textContent='슈팅 지도 스타일을 불러오지 못했어요.';
      });
      return;
    }
    slot._s642wait=0;
    const home=r.mineHome==null?r.home===d.club:!!r.mineHome;
    const {areas,totals,rejected}=read(d,r,home);
    const prev=slot._s642;
    const same=prev && prev.d.career===d.career && prev.d.club===d.club && key(prev.r)===key(r) && prev.r.gcRun===r.gcRun;
    const mode=same && prev.mode==='x' && areas.us.concat(areas.op).some(a=>a?.x!=null)?'x':'n';
    const ctx={d,r,home,old,only,id:++seq,areas,totals,rejected,expanded:same?prev.expanded:new Set(),clips:[],mode,visible:same?prev.visible:true};
    if(prev?.expiry)clearTimeout(prev.expiry);
    if(!areas.us.some(Boolean) || !areas.op.some(Boolean)){
      ctx.until=waitUntil(d,r,home);
      const left=ctx.until-Date.now();
      if(left>0)ctx.expiry=setTimeout(expire,left,ctx.id);
    }
    slot._s642=ctx;
    slot.onclick=event=>{
      const b=event.target.closest('button[data-layer],button[data-s642],button[data-s642film],button[data-expand]');
      if (!b) return;
      event.stopPropagation();
      const film=b.dataset.s642film;
      if(film) return Y.loadMod('goalbook',()=>Y.mods.goalbook.open(d,film));
      const key=b.dataset.expand;
      if(key){
        if(!ctx.expanded.delete(key)) {ctx.expanded.add(key);ctx.visible=true;}
        draw(slot,ctx);
        slot.querySelector('[data-expand="'+key+'"]')?.focus({preventScroll:true});
        return;
      }
      const layer=b.dataset.layer;
      if (!layer) return replay(slot,ctx,b.dataset.s642);
      if (layer==='goals') ctx.visible=!ctx.visible;
      else ctx.mode=layer;
      draw(slot,ctx);
      slot.querySelector('[data-layer="'+layer+'"]')?.focus({preventScroll:true});
    };
    paint(slot,ctx);
    if(!r.live && (home?r.home:r.away)===d.club && (+r.hs>0 || +r.as>0)){
      Y.loadMod('clip642',async()=>{
        if(!slot.isConnected || slot._s642!==ctx) return;
        const clips=await Y.mods.clip642.list(d,r);
        if(clips.length && slot.isConnected && slot._s642===ctx){ ctx.clips=clips; paint(slot,ctx); keepSpots(r,ctx.positions); }
      });
    }
  }
  // goal-spot-v1: where the ball left the scorer, for the shot map of a goal its own scenes missed. A net-only point is no shot spot.
  const spots=new Map();
  function keepSpots(r,positions){
    const L=positions.filter(c=>c.tx!=null && c.trace!=='net').map(c=>({home:c.home,no:+c.shirtNo||0,x:c.x,y:c.y,tx:c.tx,ty:c.ty,t:parseInt(c.minute,10)||0}));
    if(!L.length || JSON.stringify(spots.get(key(r)))===JSON.stringify(L)) return;
    spots.set(key(r),L);
    Y.mods.viz?.goalSpots?.(r);
  }
  function legacy(d,r,narrow,only=false){
    if(!r || !d.club || r.live || !r.date || r.done===false) return '';
    const id='s642old'+(++seq);
    queueMicrotask(()=>{
      const slot=document.getElementById(id);
      if(slot) mount(slot,d,r,true,only);
    });
    return '<div id="'+id+'" class="s642 s642-old'+(narrow?' s642-game':'')+'"></div>';
  }
  Y.mods.shot642={mount,legacy,spots:r=>spots.get(key(r))||[]};
})(window.YG);
