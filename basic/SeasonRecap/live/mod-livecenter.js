/* Extra facts for an active match. Uses the match centre's clock, points and projection. */
(function(Y){
 'use strict';
 if(!Y?.mods||Y.mods.livecenter)return;
 const list=a=>Array.isArray(a)?a.filter(Boolean):[];
 const val=x=>x!==null&&x!==''&&Number.isFinite(+x)?+x:null;
 const esc=x=>Y.esc(String(x??'–'));
 const rate=p=>val(p.rating)>0&&+p.rating<=10?+p.rating:null;
 const full=x=>esc(Y.cleanName?.(x)||x);
 const name=x=>'<span title="'+esc(x)+'">'+full(x)+'</span>';
 const line=(text,value)=>'<div class="ymx-row"><span>'+text+'</span><b>'+value+'</b></div>';
 const level=(n,max)=>'<i class="ymx-bar"><u style="width:'+Math.min(100,100*n/Math.max(1,max))+'%"></u></i>';
 const textScore=(a,b)=>a+' – '+b;
 let stamp='',html='';
 function view(c,open,host,root,h){
  const {d,m,home,other,opponent}=c;
  if(home==null||!m?.home||!m.away)return '';
  const key=[m.date||'',m.home,m.away].join('|'),mem=Y.state.mcS?.live;
  const pts=mem?.id===key?list(mem.pts):[];
  const tab=open&&host.querySelector('.dk-ltab .on')?.dataset.lcol2;
  const skin=document.documentElement.dataset.y7skin;
  const news=host.querySelector('.sbx-co .co-b>p,.sbh-co>span:last-of-type,.sbx-co .mtc-say')?.textContent;
  const sig=JSON.stringify([key,home,m.hs,m.as,m.comp,m.period,m._menOld,m.hMen,m.aMen,m.hStats,m.aStats,
   m.hInc,m.aInc,d.liveMatch.scores,d.liveMatch.table,d.liveMatch.liveTable,d.club,d.season,d.division,d.color,c.table,d.lineup,
   list(d.squad).map(x=>[x.id,x.name,x.number,x.goals]),pts,news,host.querySelector('.fc-rows>.fc-m:last-child .fc-t')?.textContent,
   skin,open,tab]);
  if(sig===stamp&&root._parts&&root._markup===html)return html;
  const ours=val(home?m.hs:m.as),theirs=val(home?m.as:m.hs);
  const us=home?m.hStats:m.aStats,them=home?m.aStats:m.hStats;
  const men=m._menOld==null?list(home?m.hMen:m.aMen).filter(x=>x.name):[];
  const away=m._menOld==null?list(home?m.aMen:m.hMen).filter(x=>x.name):[];
  const eligible=ours!=null&&theirs!=null&&c.table.length&&Y.mcLeagueMatch?.(d,m)&&!c.finished&&m.replay!==true&&m.replay!=='True';
  const project=(a,b)=>eligible?Y.liveProj?.(d,m.mineHome==null?{...m,mineHome:home}:m,a,b):null;
  const sim=project(ours,theirs);
  const projection=(a,b)=>{const p=project(a,b)?.me;return p?nPos(p):''};
  function nPos(t){return +t.pos+'위 · '+(+t.points)+'점'}
  const what=sim?[[ours,theirs,'이대로'],[ours+1,theirs,'한 골 더'],[ours,theirs+1,'한 골 실점']].map(([a,b,t],i)=>
   '<div><small>'+t+'</small><b>'+textScore(a,b)+'</b><span>'+(i?projection(a,b):nPos(sim.me))+'</span></div>').join(''):'';
  const race=list(d.squad).filter(p=>p.name&&val(p.goals)>0).sort((a,b)=>b.goals-a.goals);
  const subs=men.length?list(Y.mcOurSubs?.(m,home)):[];
  const others=list(d.liveMatch.scores).filter(x=>!x.mine&&x.home&&x.away&&x.home!==m.home&&x.home!==m.away&&x.away!==m.home&&x.away!==m.away&&val(x.hs)!=null&&val(x.as)!=null);
  const groups=arr=>arr.filter(p=>rate(p)).sort((a,b)=>rate(b)-rate(a));
  const ranked=groups(men),against=groups(away);
  const subrow=x=>{
   const same=men.filter(p=>p.name===x.who),p=same.length===1?same[0]:null;
   const details=p?[rate(p)?'평점 '+rate(p).toFixed(1):'',val(p.shots)!=null?'슈팅 '+(+p.shots):'',val(p.goals)!=null?'골 '+(+p.goals):'',val(p.assists)!=null?'도움 '+(+p.assists):''].filter(Boolean):[];
   const exact=events.length===ours+theirs&&events.every(([e])=>Number.isFinite(+e.time)&&+e.time!==+x.t);
   const goals=side=>events.filter(([e,t])=>+e.time>+x.t&&t===side).length;
   const score=exact?line('투입 뒤 득점 · 실점',textScore(goals(home),goals(!home))):'';
   return '<div class="ymx-sub"><b>'+esc(x.t)+'′</b> '+full(x.who)+(x.out?' ← '+full(x.out):'')+(details.length?'<div>'+details.join(' · ')+'</div>':'')+score+'</div>';
  };
  const pack=(t,k,body,cls='')=>body?h.card('lc '+cls,t,k,'<div class="ym-scroll ymx-body">'+body+'</div>'):'';
  const raceRows=race.slice(0,6).map((p,i)=>'<div class="ymx-line"><small>'+ (1+race.findIndex(t=>+t.goals===+p.goals))+'</small>'+name(p.name)+level(+p.goals,+race[0].goals)+'<b>'+ (+p.goals)+'</b></div>').join('');
  const otherRows=others.slice(0,6).map(x=>'<div class="ymx-score"><small>'+esc(x.done?'종료':x.time)+'</small>'+line(esc(x.home)+' · '+esc(x.away),textScore(+x.hs,+x.as))+'</div>').join('');
  if(open){
   const notes=tab==='other'?others.slice(0,3).map(t=>esc(t.home)+' '+textScore(+t.hs,+t.as)+' '+esc(t.away)):
    tab==='co'?subs.slice(-2).map(s=>esc(s.t)+'′ 투입 · '+full(s.who)):
    tab==='chat'?race.slice(0,3).map(x=>full(x.name)+' '+(+x.goals)+'골'):
    sim?['이대로 '+nPos(sim.me),'한 골 더 '+projection(ours+1,theirs),'실점 시 '+projection(ours,theirs+1)]:[];
   const title=({other:'다른 경기',co:'우리 교체',chat:'시즌 득점'})[tab]||'예상 순위';
   html=notes.length?'<span class="ymx-brief"><b>'+title+'</b>'+notes.join('　·　')+'</span>':'';
   stamp=sig;
   return html;
  }
  const scenario=what?'<div class="ymx-what">'+what+'</div>':'';
  const table=sim?h.league({...c,table:sim.T,mine:sim.me}).replace('리그 순위','예상 순위 · 우리 기준').replace('</header>','</header>'+scenario):h.league(c);
  const events=[...list(m.hInc).map(e=>[e,true]),...list(m.aInc).map(e=>[e,false])].filter(([e])=>Number(e.type)===1&&e.time!=null&&e.p).sort((a,b)=>parseInt(a[0].time)-parseInt(b[0].time));
  const xg=[us?.ExpectedGoals,them?.ExpectedGoals].map(val),sh=[us?.TotalShots??us?.Shots,them?.TotalShots??them?.Shots].map(val);
  const shots=men.filter(p=>val(p.shots)>0).sort((a,b)=>b.shots-a.shots);
  const shotRows=shots.map(p=>'<div class="ymx-line"><small>'+(val(p.goals)>0?+p.goals+'골':'')+'</small>'+name(p.name)+level(+p.shots,+shots[0].shots)+'<b>'+ (+p.shots)+'</b></div>').join('');
  const flow=timeline(pts,home,xg,sh);
  const goalRows=events.map(([e,t])=>line('<b>'+esc(e.time)+'′</b>　'+(t===home?'우리':'상대')+' · '+full(e.p),e.p2?'도움 '+full(e.p2):'')).join('');
  const totals=xg.every(v=>v!=null)?'<div class="ymx-totals"><span>누적 xG</span><b>'+xg[0].toFixed(2)+'</b>'+level(xg[0],xg[0]+xg[1])+'<b>'+xg[1].toFixed(2)+'</b></div>':'';
  const avg=xg.every(v=>v!=null)&&sh.every(n=>n>0)?line('슈팅당 xG',xg.map((v,i)=>(v/sh[i]).toFixed(2)).join(' / ')):'';
  const ratings=ranked.length?h.players({...c,m:{...m,[home?'hMen':'aMen']:men.slice().sort((p,q)=>(rate(q)||0)-(rate(p)||0))}}).replace('경기 명단','우리 평점 순위').replace('경기 중 수치','높은 순'):h.players(c);
  const form=(opponent?.form||'').toUpperCase().match(/[WDL]/g)?.slice(-5)||[];
  const oppRows=(form.length?line('최근 '+form.length+'경기',form.map(x=>({W:'승',D:'무',L:'패'})[x]).join(' · ')):'')+
   against.slice(0,3).map(x=>line(full(x.name),rate(x).toFixed(1))).join('');
  const brief=events.length?'최근 골　'+esc(events.at(-1)[0].time)+'′ '+full(events.at(-1)[0].p):'';
  const banner=h.hero(c).replace('경기 기록 수신',brief||'경기 기록 수신');
  const pair=(a,b)=>a||b?'<div class="ymx-pair">'+a+b+'</div>':'';
  const parts=[table,h.bars(c),pair(pack('다른 경기','홈 / 원정',otherRows),h.commentary(c)),
   banner,h.pitch(c),pair(pack('교체 후 기록','우리 팀',subs.map(subrow).join('')),pack('상대 흐름',esc(other),oppRows)),
   ratings,pack('경기 흐름','우리 / 상대',totals+flow+avg+goalRows,'ymx-flow'),
   pair(pack('우리 슈팅','선수별',shotRows),pack('득점 경쟁','시즌 집계',raceRows))];
  const prev=root._parts;
  if(!prev)root.addEventListener('scroll',e=>{
   if(e.target.classList?.contains('ym-scroll'))e.target._top=e.target.scrollTop;
  },true);
  root._parts=parts;
  // Keep unrelated panels mounted. A new score must not discard focus in a different panel.
  if(prev&&root.firstElementChild?.classList.contains('lc8')&&parts.every((v,i)=>!!v===!!prev[i])){
   for(let i=0;i<9;i++)if(prev[i]!==parts[i]){
    const col=root.children[Math.floor(i/3)],at=parts.slice(i-i%3,i).filter(Boolean).length,slot=col.children[at];
    if(i===1||i===7){
     // The split bars and timeline change on most ticks. Patch only changed values.
     const t=document.createElement('template');
     t.innerHTML=parts[i];
     if(update(slot,t.content.firstElementChild))continue;
    }
    const scroll=slot.querySelector('.ym-scroll')?._top||0;
    const focus=slot.contains(document.activeElement)?document.activeElement:null;
    const index=focus?[...slot.querySelectorAll('button')].indexOf(focus):-1;
    slot.outerHTML=parts[i];
    const next=col.children[at];
    const sc=scroll&&next.querySelector('.ym-scroll');
    if(sc)sc.scrollTop=scroll;
    if(index>=0){
     const buttons=[...next.querySelectorAll('button')],uid=focus.dataset.puid;
     (uid?buttons.find(b=>b.dataset.puid===uid):buttons[index])?.focus({preventScroll:true});
    }
    if(i===3)root._clock=next.querySelector('.ym-score span');
   }
   html=root._markup;
  }else{
   html=['left','mid','right'].map((cls,i)=>'<div class="lc8 ymx-'+cls+'">'+parts.slice(i*3,i*3+3).join('')+'</div>').join('');
  }
  stamp=sig;
  return html;
 }
 function update(a,b){
  if(!a||!b||a.nodeName!==b.nodeName)return false;
  if(a.nodeType===3){if(a.data!==b.data)a.data=b.data;return true}
  if(a.nodeType!==1||a.childNodes.length!==b.childNodes.length)return false;
  for(const k of a.getAttributeNames())if(!b.hasAttribute(k))a.removeAttribute(k);
  for(const {name,value} of b.attributes)if(a.getAttribute(name)!==value)a.setAttribute(name,value);
  for(let i=0;i<a.childNodes.length;i++)if(!update(a.childNodes[i],b.childNodes[i]))return false;
  return true;
 }
 function timeline(pts,home,xg,shots){
  if(pts.length<2)return '';
  const a=pts.filter(p=>val(p.t)!=null&&+p.t>=0).map(p=>({t:+p.t,us:val(home?p.hx:p.ax),them:val(home?p.ax:p.hx),shots:val(home?p.hh:p.ah),against:val(home?p.ah:p.hh)}));
  const first=a[0],end=a.at(-1);
  if(!end||end.t<=first.t||a.some((p,i)=>i&&p.t<a[i-1].t))return '';
  const last=a.filter(p=>p.t<=end.t-5).at(-1)||first;
  const delta=[end.shots,end.against,last.shots,last.against].every(v=>v!=null)&&end.shots>=last.shots&&end.against>=last.against&&shots.every(v=>v!=null)?
    line('최근 '+(end.t-last.t)+'분 슈팅',textScore(end.shots-last.shots,end.against-last.against)):'';
  if(!xg.every(v=>v!=null)||!a.every(p=>p.us!=null&&p.them!=null))return delta;
  const maximum=Math.max(.1,...a.flatMap(p=>[p.us,p.them]));
  const y=v=>(58-54*v/maximum).toFixed(1);
  const path=k=>'M0 '+y(first[k])+a.slice(1).map(p=>'H'+(300*(p.t-first.t)/(end.t-first.t)).toFixed(1)+'V'+y(p[k])).join('');
  return '<div class="ymx-chart"><span>'+first.t+'′</span><svg viewBox="0 0 300 62" preserveAspectRatio="none" aria-label="관측 구간 누적 xG" role="img">'+
   '<path d="M0 31H300M0 60H300" opacity=".25"/><path d="'+path('them')+'" stroke="var(--ym-b)" stroke-dasharray="5 3"/><path d="'+path('us')+'" stroke="var(--ym-a)"/></svg><span>'+end.t+'′</span></div>'+delta;
 }
 const style=document.createElement('style');
 style.textContent=`
body.y5-match-long #view-game .gm-race.full .gm-rr{
 grid-template-columns:18px 21px 18px minmax(0,1fr) 36px 24px 64px 30px 28px;
 column-gap:3px;padding-inline:5px;
}
body.y5-match-long #view-game .gm-rr .gr-wdl .wd6,
body.y5-match-long #view-game .gm-rr .gr-wdl.wd6{column-gap:2px}
html[data-y7skin=yagobi-seven] body.y5-match-long #view-game .dk-men yg-pp-four:not([ov],[data-ys-pp]){
 --yg-headink:#fff;--yg-ink:#f5f7fd;--yg-sub:#d2dff1;--yg-key:#ffce59;--yg-inv:#101723;
 --yg-assist:#9bd8ff;--yg-paper:#141a25;--yg-inset:#263d5f;--yg-alt:#1a2331;
 --yg-good:#74ebb6;--yg-bad:#ff969b;--yg-rule:#54677f;--yg-rim:#c8dcf6;
}
html body.y5-match-short.ym-full #main #ydLens[data-lens=game] .ds-data{max-height:clamp(90px,14vh,216px)}
html body.v6.yg5.y5-match-short.ym-full #main #y5Match.ym-live{
 --ym-gap:clamp(6px,.55vw,12px);--ym-pad:clamp(8px,.7vw,15px);
 font-size:clamp(13px,.78vw,17px);height:max(535px,calc(81vh - 138px))!important;
 grid-template-columns:30fr 37fr 33fr!important;grid-template-rows:1fr!important;
 & .lc8{display:grid;gap:var(--ym-gap);grid-auto-flow:row;align-content:stretch}
 & .ymx-left{grid-template-rows:2.1fr 1.45fr 1fr}
 & .ymx-mid{grid-template-rows:1.24fr 2.5fr 1fr}
 & .ymx-mid>:is(.ym-hero,.ym-field){grid-area:auto!important}
 & .ymx-mid .ym-hero{display:flex!important;gap:0!important;align-items:stretch!important}
 & .ymx-mid .ym-hero>:is(header,footer){flex-direction:row!important;align-items:center!important;justify-content:space-between!important}
 & .ymx-mid .ym-hero .ym-pair{width:100%}
 & .ymx-right{grid-template-rows:2.25fr 1.4fr 1.22fr}
 & .ymx-pair{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:var(--ym-gap)}
 & .ym-panel>header{min-height:2.12em;padding:0 var(--ym-pad);font-size:1em}
 & .ym-panel>header h3{font-size:1.04em}
 & .ym-panel>header span{font-size:max(13px,.91em);white-space:nowrap}
 & .ym-league table :is(td,th){padding:0 .3em;height:1.94em;font-size:1em}
 & .ym-men>:is(div,button){height:auto;min-height:1.52em;padding:0 var(--ym-pad);font-size:1em}
 & .ym-bars{padding:.35em var(--ym-pad);gap:.28em;overflow:auto}
 & .ym-bars>div{gap:1px .55em;padding:.11em 0;min-height:1.8em}
 & .ym-ticker p{padding:.14em 0;font-size:max(13px,.93em)}
 & .ym-pitch{margin:.46em;overflow:visible} & .ym-field{padding-bottom:.4em}
 & .ym-pitch button{gap:0;line-height:1.1}
 & .ym-pitch button>i{height:clamp(19px,7.5cqh,36px);width:clamp(19px,7.5cqh,36px)}
 & .ym-hero .ym-score strong{font-size:2.13em}
 & .ym-side>b,& .ym-side div>b{font-size:1.18em}
 & .ym-side i{max-width:3em}
 & .ym-side i img{max-height:3em}
 & .ymx-what{flex:none;display:grid;grid-template-columns:repeat(3,1fr);border-bottom:1px solid var(--y5-line)}
 & .ymx-what>div{padding:.38em .5em;display:grid;text-align:center;grid-template-columns:1fr auto;align-items:center}
 & .ymx-what>div+div{border-left:1px solid var(--y5-line)}
 & .ymx-what small{font-size:max(12px,.88em);color:var(--y5-muted)}
 & .ymx-what b{font-size:.94em}
 & .ymx-what span{grid-column:1/-1;font-weight:750}
 & .ymx-what>div:first-child{background:var(--ym-tint);box-shadow:inset 0 -2px var(--ym-a)}
 & .ymx-body{padding:.22em var(--ym-pad)}
 & .ymx-line,& .ymx-totals{display:grid;grid-template-columns:2em minmax(0,1fr) 19% 1.4em;gap:.25em;align-items:center;min-height:1.45em}
 & .ymx-line span,& .ymx-row span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
 & .ymx-line small{font-size:max(12px,.93em);color:var(--ym-route)}
 & .ymx-line b{text-align:right}
 & .ymx-bar{height:.38em;background:var(--y5-line)}
 & .ymx-bar u{display:block;height:100%;background:var(--ym-a)}
 & .ymx-totals{grid-template-columns:auto auto minmax(0,1fr) auto;gap:.8em;margin:.18em 0}
 & .ymx-totals .ymx-bar{background:var(--ym-b)}
 & .ymx-chart{display:flex;align-items:center;gap:1em}
 & .ymx-chart svg{height:4.4em;flex:1;fill:none;stroke:currentColor;stroke-width:2}
 & .ymx-score{padding:.18em 0} & .ymx-score small{color:var(--y5-muted);font-size:max(12px,.9em)}
 & .ymx-row{display:flex;align-items:baseline;justify-content:space-between;gap:.35em;padding:.1em 0}
 & .ymx-row+.ymx-row,& .ymx-line+.ymx-line{border-top:1px solid var(--y5-line)}
 & .ymx-row>b{white-space:nowrap} & .ymx-row>b:first-child{font-weight:650}
 & .ymx-sub{padding:.36em 0}
 & .ymx-sub div{margin-top:.4em} & .ymx-sub .ymx-row{border-top:1px solid var(--y5-line);padding:.4em 0}
 & .ymx-sub b,& .ymx-row span b,& .ymx-totals b{color:var(--ym-route)}
 & .ymx-pair .ym-panel>header{flex-wrap:wrap;gap:0 .3em}
}
#main #y5Match.ym-live .ymx-brief{display:inline-flex;gap:1.4em;align-items:center;flex-wrap:wrap;padding:.5em .9em;margin-left:.5em;background:var(--y5-card);border-inline-start:3px solid var(--ym-a);font-size:max(13px,.97em)}
@media(min-width:1091px) and (min-height:861px){
 html[data-uiskin="sport-press"] body.v6.yg5.y5-match-short.ym-full #main #y5Match.ym-live{height:calc(81vh - 174px)!important}
}
@media(min-width:1091px) and (max-height:860px){
 html body.y5-match-short.ym-full #main #ydLens[data-lens=game] .ds-data{max-height:68px}
 html body.v6.yg5.y5-match-short.ym-full #main #y5Match.ym-live{height:max(470px,calc(100vh - 248px))!important}
 #main #y5Match.ym-live .lc8 .ym-field small{font-size:11px}
}
@media(max-width:1090px){html body.v6.yg5.y5-match-short.ym-full #main #y5Match.ym-live{grid-template-columns:1fr 1fr!important;height:auto!important;grid-template-rows:auto!important}
#main #y5Match.ym-live .ymx-mid{order:-1;grid-column:1/-1;height:650px}
#main #y5Match.ym-live .lc8:not(.ymx-mid){height:740px}}
`;
 document.head.appendChild(style);
 Y.mods.livecenter={view};
})(window.YG);
