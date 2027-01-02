/* 분석실 · 기록실. Read the selected career only. Never infer a missing league value from a different competition. */
(function(Y){
  'use strict';
  const e=x=>Y.esc(String(x==null?'—':x)), list=x=>Array.isArray(x)?x.filter(Boolean):[];
  const ok=x=>(typeof x==='number' || typeof x==='string' && x.trim()!=='') && Number.isFinite(+x);
  const count=x=>ok(x) && Number.isInteger(+x) && +x>=0;
  const val=x=>ok(x)?+x:null;
  const label=t=>`<span class="d-name" title="${e(t)}">${e(t)}</span>`;
  const go=(k,t)=>`<button data-nav="${e(k)}">${e(t)} ›</button>`;
  const img=(r)=>{const src=Y.logoSrc(r.logo,r.team);return src?`<img alt="" loading="lazy" src="${e(src)}" onerror="this.remove()">`:''};
  const club=r=>`<span class="d-line">${img(r)}${label(r.team)}</span>`;
  // pface-v1: a league row of another club keeps its slot (data-ofid) so the pack face can be put in when there is one
  const ofid=r=>r&&r.mine===false&&Number.isSafeInteger(r.id)&&r.id>0;
  const pic=r=>ofid(r)?(Y.pface&&Y.pface(),`<span data-ofid="${r.id}" data-ofk="swap">${Y.faceHtml(r.id,r.name,'face')}</span>`):Y.faceHtml(r.id,r.name,'face');
  const name=r=>`<span class="d-line">${pic(r)}${label(r.name)}</span>`;
  const hint=t=>`<p class="d-empty">${e(t)}</p>`;
  const panel=(t,sub,c,foot='',cls='')=>`<article class="d-panel ${cls}"><header><b>${e(t)}</b>${sub}</header><div class="d-body">${c}</div>${foot?'<footer>'+foot+'</footer>':''}</article>`;
  const table=(h,b)=>`<table><thead><tr>${h.map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${b}</tbody></table>`;
  const pct=(n,m)=>Math.min(100,Math.max(0,(+n||0)/Math.max(m,.01)*100));
  const bar=(v,m,alt=0)=>`<span class="d-bar"><i style="width:${pct(v,m)}%"></i><i style="width:${pct(alt,m)}%"></i></span>`;
  const data=new Map();
  function state(d){
    const key=JSON.stringify([d.career,d.club,d.season]);
    if(!data.has(key)){data.clear();data.set(key,{col:0,pos:'',team:'',query:'',page:0,sort:null,pick:null,year:'',club:d.club||'',fclub:''})}
    return data.get(key);
  }
  function categories(d) {
    if(!d.stats || (d.stats.club && d.club && d.stats.club!==d.club))return [];
    return list(d.stats.league).filter(c=>list(c.rows).some(r=>r.name));
  }
  function totals(d){
    return list(d.squad).filter(p=>p.name && count(p.goals) && count(p.assists)).map(p=>({...p,sum:+p.goals + +p.assists})).sort((a,b)=>b.sum-a.sum || b.goals-a.goals);
  }
  function results(d){
    const today=String(d.gameDate||'').slice(0,10);
    return list(d.recent).filter(g=>g.opp && g.date && (!today || String(g.date).slice(0,10)<=today) &&
      count(g.gf) && count(g.ga)).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
  }
  function recent(d){
    const reports=Y.mcSeason(d).filter(r=>!r.live && r.done!==false && count(r.hs) && count(r.as) && (!d.gameDate || r.date<=d.gameDate))
      .sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,5).reverse();
    const games=reports.map(r=>{
      const h=r.mineHome==null?r.home===d.club:r.mineHome;
      return {team:h?r.away:r.home,x:val((h?r.hStats:r.aStats)?.ExpectedGoals),y:val((h?r.aStats:r.hStats)?.ExpectedGoals)};
    });
    const known=games.filter(r=>r.x!=null || r.y!=null);
    const max=Math.max(.01,...games.flatMap(r=>[r.x,r.y]));
    const one=(v,cls)=>`<i class="${cls}" style="height:${pct(v,max)}%"><b>${v==null?'—':v.toFixed(2)}</b></i>`;
    const body=known.length?`<div class="d-chart">${games.map(r=>`<div>${one(r.x,'')}${one(r.y,'away')}${label(r.team)}</div>`).join('')}</div>`:
      results(d).slice(0,5).map(g=>`<p class="d-item">${e(g.date)}${club({...g,team:g.opp})}<b>${e(g.gf)} – ${e(g.ga)}</b></p>`).join('') || hint('기록된 경기 없음');
    const n=known.filter(r=>r.x!=null);
    return panel('최근 경기',known.length?'<span class="d-key">기대 득점　<em>상대 기대 득점</em></span>':label('우리 팀 – 상대'),body,
      `<span>${n.length?n.length+'경기 평균 xG '+(n.reduce((s,r)=>s+r.x,0)/n.length).toFixed(2):'기대 득점 기록 대기'}</span>`+go('trend','시즌 흐름'));
  }
  // Never infer a previous division from the promoted side's new league.
  function lastSeason(d) {
    if(!Y.preLeague(d))return '';
    const year=v=>Number(String(v||'').match(/\d{4}/)?.[0]), last=year(d.season)-1;
    const here=r=>!r.club || r.club===d.club;
    const div=list(d.careerSeasons).find(r=>here(r)&&year(r.season)===last)?.division ||
      (d.past && here(d.past) && list(d.past.league).find(r=>+r.y===last)?.comp);
    return '지난 시즌'+(div?' · '+div:'');
  }
  function seasonNote(d) {
    const title=lastSeason(d);
    return title?`<div class="d-title" style="display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;padding:12px;border-left:3px solid var(--acc);background:var(--soft);margin-bottom:10px"><strong style="font-size:18px;color:var(--ink)">${e(title)}</strong><span>개막 전이라 리그 TOP과 지난 경기 통계는 이전 기록이에요.</span></div>`:'';
  }
  function previews(d){
    // Use league results only. With no results yet show the confirmed opening dates.
    const league=g=>!g.friendly && !Y.isFriendlyComp(g.comp) && (g.league || d.division && g.comp===d.division);
    const played=results(d).filter(g=>league(g) && (!g.season || g.season===d.season)).slice(0,5);
    const upcoming=d._nxHeld?[]:list(d.next).filter(g=>g.opp && g.date && !g.res && g.gf==null && league(g) &&
      (!d.gameDate || String(g.date).slice(0,10)>=String(d.gameDate).slice(0,10))).slice(0,5);
    const games=played.length?played:upcoming;
    const points=g=>+g.gf>+g.ga?3:+g.gf===+g.ga?1:0;
    const flow=games.length ? panel(played.length?'시즌 흐름':'리그 일정',label(d.division||'리그'),
      games.map(g=>'<div class="d-item">'+label(String(g.date).slice(5,10).replace('-','.'))+club({...g,team:g.opp})+
        label(g.home==null?'—':g.home?'홈':'원정')+(played.length?'<b>'+e(g.gf)+' – '+e(g.ga)+'</b>'+label('+'+points(g)+'점'):'')+'</div>').join(''),
      label(played.length?'최근 '+played.length+'경기 · 승점 '+played.reduce((n,g)=>n+points(g),0)+'점':'확정 일정 '+games.length+'경기')+
      (played.length?go('trend','시즌 흐름'):go('matches','일정')),'d-sample') : '';
    const squad=list(d.squad).filter(p=>p.name && ok(p.sharp) && +p.sharp>=0 && +p.sharp<=100);
    const buckets=[['50% 미만',0,50],['50% 이상 70% 미만',50,70],['70% 이상 90% 미만',70,90],['90% 이상',90,101]];
    const fit=squad.length?panel('선수단 경기 감각',label('확인 '+squad.length+'명'),
      buckets.map(([t,a,b])=>{
        const n=squad.filter(p=>+p.sharp>=a && +p.sharp<b).length;
        return '<div class="d-item">'+label(t)+bar(n,squad.length)+'<b>'+n+'명</b></div>';
      }).join(''),label('평균 '+Math.round(squad.reduce((v,p)=>v+(+p.sharp),0)/squad.length)+'%')+go('squad@list','선수 목록'),'d-sample d-fit'):'';
    return flow+fit;
  }

  // in-one-v1 (jacob 12-22 "a위주로 조화롭게"): 분석실 › 한눈에 on one screen. Top = one diagnosis sentence, then small boxes that show why:
  // chances vs results, our rank among the league per number, when and where goals come (FM 골 기록 분석, only when d.stats.hub arrived),
  // who scores, our players on the league boards, match sharpness by name, the league as dots, the rank line by round.
  // Only values we really have: everything league-wide comes from the table; nothing is guessed for other clubs (no xG or home/away rank).
  // The other clubs' form is read after the table. Until every row has it, a rank by form would put us first by mistake.
  const formIn=all=>all.every(r=>String(r.form||'').length>=Math.min(5,+r.played));
  function overview(d,all,me){
    const per=(r,k)=>+r[k]/+r.played, fpts=r=>String(r.form||'').slice(-5).split('').reduce((t,x)=>t+(x==='W'?3:x==='D'?1:0),0), N=all.length;
    const items=[['경기당 득점',r=>per(r,'gf'),1,v=>v.toFixed(2)],['경기당 실점',r=>per(r,'ga'),-1,v=>v.toFixed(2)],['득실차',r=>+r.gd,1,v=>(v>0?'+':'')+v],['승률',r=>+r.won/+r.played,1,v=>Math.round(v*100)+'%'],['최근 5경기',fpts,1,v=>v+'점']]
      .filter(x=>x[1]!==fpts||formIn(all)).filter(x=>all.every(r=>Number.isFinite(x[1](r)))).map(([t,f,dir,show])=>({t,rank:1+all.filter(r=>dir*(f(r)-f(me))>0).length,text:show(f(me))}));
    const tone=r=>r<=Math.ceil(N/3)?'up':r>N-Math.ceil(N/3)?'dn':'mid';
    const best=items.slice().sort((a,b)=>a.rank-b.rank)[0], worst=items.slice().sort((a,b)=>b.rank-a.rank)[0];
    const say=!best?'':best.rank===worst.rank?`모든 숫자가 리그 ${best.rank}위 언저리예요.`:
      (tone(best.rank)==='up'&&tone(worst.rank)==='up'?'모든 숫자가 리그 상위권이에요. ':tone(best.rank)==='dn'&&tone(worst.rank)==='dn'?'모든 숫자가 리그 하위권이에요. ':'')+`가장 좋은 건 ${best.t} 리그 ${best.rank}위, 가장 처지는 건 ${worst.t} 리그 ${worst.rank}위예요.`;
    const chips=[best,worst].filter((x,i,a)=>x&&a.indexOf(x)===i).map(x=>`<div class="d-o${tone(x.rank)}"><small>${x===best?'가장 좋은 것':'가장 처지는 것'}</small><b>${e(x.t)} ${x.rank}위</b><small>${e(x.text)}</small></div>`).join('');
    const hero=`<section class="d-ohero"><header><b>이번 시즌 한 줄 진단</b>${label([d.season,d.division,me.pos+'위',me.points+'점'].filter(Boolean).join(' · '))}${go('lab','데이터 랩')}</header><div><p>${say}</p>${chips}</div></section>`;
    // rank line by round (B)
    const rounds=list(d.chart&&d.chart.rounds).filter(r=>ok(r.pos)&&+r.pos>0);
    let line='';
    if(rounds.length>=4){
      const W=440,H=112,X=i=>28+i*(W-44)/(rounds.length-1),Yp=p=>12+(p-1)/Math.max(1,N-1)*(H-34), hi=rounds.reduce((a,r)=>+r.pos<+a.pos?r:a), last=rounds[rounds.length-1];
      const marks=[1,Math.round(N/2),N].map(p=>`<line x1="28" x2="${W-14}" y1="${Yp(p)}" y2="${Yp(p)}"/><text x="22" y="${Yp(p)+4}" text-anchor="end">${p}</text>`).join('');
      line=panel('순위 흐름',label('라운드마다 리그 순위'),`<svg class="d-osvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="라운드별 순위">${marks}<polyline points="${rounds.map((r,i)=>X(i).toFixed(0)+','+Yp(+r.pos).toFixed(0)).join(' ')}"/><circle class="hi" cx="${X(rounds.indexOf(hi))}" cy="${Yp(+hi.pos)}" r="5"/><circle class="now" cx="${X(rounds.length-1)}" cy="${Yp(+last.pos)}" r="6"/><text x="28" y="${H-3}">1라운드</text><text x="${W-14}" y="${H-3}" text-anchor="end">${e(last.round||rounds.length)}라운드</text></svg>`,
        label('최고 '+hi.pos+'위 ('+(hi.round||rounds.indexOf(hi)+1)+'라운드) · 지금 '+last.pos+'위')+go('trend','시즌 흐름'),'d-o');
    }
    // chances and results (A)
    const reports=Y.mcSeason(d).filter(r=>!r.live && r.done!==false && count(r.hs) && count(r.as) && (!d.gameDate || r.date<=d.gameDate)).sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,5);
    const games=reports.map(r=>{const h=r.mineHome==null?r.home===d.club:r.mineHome;return {date:r.date,team:h?r.away:r.home,home:h,gf:h?+r.hs:+r.as,ga:h?+r.as:+r.hs,x:val((h?r.hStats:r.aStats)?.ExpectedGoals),y:val((h?r.aStats:r.hStats)?.ExpectedGoals)};});
    const rows5=games.length?games:results(d).slice(0,5).map(g=>({date:g.date,team:g.opp,home:g.home,gf:+g.gf,ga:+g.ga,x:null,y:null}));
    const mx=Math.max(.01,...rows5.flatMap(g=>[g.x||0,g.y||0])), hasX=rows5.some(g=>g.x!=null||g.y!=null);
    const res=g=>g.gf>g.ga?['W','승']:g.gf<g.ga?['L','패']:['D','무'];
    const xg=panel('최근 경기 · 기회와 결과',hasX?'<span class="d-key">만든 기회　<em>내준 기회</em></span>':label('결과'),rows5.length?rows5.map(g=>`<div class="d-oxg"><span>${e(String(g.date).slice(5,10).replace('-','.'))}</span>${label(g.team)}<span>${g.home==null?'':g.home?'홈':'원정'}</span><i class="d-${res(g)[0]}">${res(g)[1]}</i><b>${g.gf} – ${g.ga}</b>${hasX?`<span class="d-o2"><span><b>${g.x==null?'—':g.x.toFixed(2)}</b><i style="width:${pct(g.x,mx)}%"></i></span><span class="a"><b>${g.y==null?'—':g.y.toFixed(2)}</b><i style="width:${pct(g.y,mx)}%"></i></span></span>`:''}</div>`).join(''):hint('기록된 경기 없음'),
      label(hasX?'기회 = 기대 득점(xG) · 야고비가 본 경기':'기대 득점 기록 대기')+go('trend','시즌 흐름'),'d-o');
    // our rank among the league, one lane per number (C)
    const lanes=panel('리그 '+N+'팀 중 우리 자리',label('동그라미가 우리'),items.map(x=>`<div class="d-olane d-o${tone(x.rank)}"><b>${e(x.t)}</b><span>${e(x.text)}</span><span class="d-otrk"><i style="left:${((x.rank-1)/Math.max(1,N-1)*100).toFixed(1)}%">${x.rank}</i></span><strong>${x.rank}위</strong></div>`).join(''),label('순위표로 계산')+go('records','팀 지표'),'d-o');
    // league as dots (C)
    const P=all.map(r=>({x:per(r,'gf'),y:per(r,'ga'),mine:r.mine,team:r.team})), xs=P.map(p=>p.x), ys=P.map(p=>p.y), ax=xs.reduce((a,b)=>a+b,0)/N, ay=ys.reduce((a,b)=>a+b,0)/N;
    const x0=Math.min(...xs)-.08,x1=Math.max(...xs)+.08,y0=Math.min(...ys)-.08,y1=Math.max(...ys)+.08, SX=v=>34+(v-x0)/(x1-x0)*392, SY=v=>10+(v-y0)/(y1-y0)*150, mp=P.find(p=>p.mine);
    const dots=panel('리그 속 우리 위치',label('점 하나가 한 팀'),`<svg class="d-osvg d-odots" viewBox="0 0 440 190" role="img" aria-label="경기당 득점과 실점으로 본 리그 ${N}팀"><rect class="good" x="${SX(ax)}" y="10" width="${426-SX(ax)}" height="${SY(ay)-10}"/><line x1="${SX(ax)}" x2="${SX(ax)}" y1="10" y2="160"/><line x1="34" x2="426" y1="${SY(ay)}" y2="${SY(ay)}"/>${P.filter(p=>!p.mine).map(p=>`<circle cx="${SX(p.x).toFixed(0)}" cy="${SY(p.y).toFixed(0)}" r="5"><title>${e(p.team)} · 득점 ${p.x.toFixed(2)} · 실점 ${p.y.toFixed(2)}</title></circle>`).join('')}<circle class="now" cx="${SX(mp.x).toFixed(0)}" cy="${SY(mp.y).toFixed(0)}" r="8"/><text class="me" x="${SX(mp.x)+(SX(mp.x)>360?-12:12)}" y="${SY(mp.y)+4}" ${SX(mp.x)>360?'text-anchor="end"':''}>우리</text><text x="424" y="22" text-anchor="end" class="gt">많이 넣고 적게 내줌</text><text x="230" y="184" text-anchor="middle">경기당 득점 →</text><text x="12" y="85" text-anchor="middle" transform="rotate(-90 12 85)">← 경기당 실점 적음</text></svg>`,
      label('득점은 평균보다 '+(mp.x>=ax?'많고':'적고')+' 실점은 평균보다 '+(mp.y<=ay?'적어요':'많아요')),'d-o');
    // when and where the goals come: FM 골 기록 분석 (dh-goal-v1), shown only when it arrived
    const hub=d.stats&&d.stats.hub&&(!d.stats.club||!d.club||d.stats.club===d.club)?d.stats.hub:null, F=hub&&hub.f, A=hub&&hub.a;
    let when='',where='';
    if(F&&A&&Array.isArray(F.t)&&F.t.length===7&&Array.isArray(A.t)&&A.t.length===7){
      const bands=['1-15','16-30','31-45','46-60','61-75','76-90','90+'], m=Math.max(1,...F.t,...A.t), fi=F.t.indexOf(Math.max(...F.t)), ai=A.t.indexOf(Math.max(...A.t));
      when=panel('골이 나는 시간',label('위 = 넣은 골 · 아래 = 내준 골'),`<svg class="d-osvg d-otime" viewBox="0 0 440 200" role="img" aria-label="15분 단위 득점과 실점">${bands.map((t,i)=>{const x=i*62+10,hf=F.t[i]/m*74,ha=A.t[i]/m*74;return `<rect class="f${i===fi?' top':''}" x="${x}" y="${92-hf}" width="44" height="${hf}" rx="3"/><text class="n" x="${x+22}" y="${88-hf}" text-anchor="middle">${F.t[i]}</text><rect class="a${i===ai?' top':''}" x="${x}" y="94" width="44" height="${ha}" rx="3"/><text class="n" x="${x+22}" y="${108+ha}" text-anchor="middle">${A.t[i]}</text><text x="${x+22}" y="196" text-anchor="middle">${t}</text>`;}).join('')}<line x1="0" x2="440" y1="93" y2="93"/></svg>`,
        label('많이 넣는 때 '+bands[fi]+'분 · 많이 내주는 때 '+bands[ai]+'분'),'d-o');
    }
    if(F&&Array.isArray(F.z)&&F.z.length===13){
      const z=F.z, Z=[['골문 앞',z[0],170,26,100,44],['박스 가운데',z[1],150,74,140,58],['박스 왼쪽',z[2]+z[4],68,36,78,96],['박스 오른쪽',z[3]+z[5],294,36,78,96],['박스 밖 가운데',z[6]+z[7]+z[8],150,138,140,46],['먼 왼쪽',z[9]+z[11],18,138,124,46],['먼 오른쪽',z[10]+z[12],298,138,124,46]], m=Math.max(1,...Z.map(q=>q[1])), tot=Z.reduce((n,q)=>n+q[1],0), topZ=Z.slice().sort((a,b)=>b[1]-a[1])[0];
      where=panel('골을 넣는 자리',label('FM 골 기록 분석'),`<svg class="d-osvg d-opitch" viewBox="0 0 440 196" role="img" aria-label="골이 나온 슈팅 위치"><rect class="grass" x="4" y="4" width="432" height="188" rx="6"/><rect class="ln" x="60" y="4" width="320" height="132"/><rect class="ln" x="150" y="4" width="140" height="46"/><rect class="post" x="190" y="0" width="60" height="5"/>${Z.map(q=>`<rect class="z" x="${q[2]}" y="${q[3]}" width="${q[4]}" height="${q[5]}" rx="5" style="fill-opacity:${(q[1]?.15+.75*q[1]/m:.04).toFixed(2)}"/><text class="n" x="${q[2]+q[4]/2}" y="${q[3]+q[5]/2+2}" text-anchor="middle">${q[1]}</text><text class="t" x="${q[2]+q[4]/2}" y="${q[3]+q[5]/2+15}" text-anchor="middle">${q[0]}</text>`).join('')}</svg>`,
        label(tot?tot+'골 중 '+topZ[1]+'골이 '+topZ[0]+(F.n?' · FM이 센 '+F.n+'경기':''):'골 기록 대기'),'d-o');
    }
    // who scores (A)
    const top=totals(d).slice(0,5), teamGoals=Math.max(list(d.squad).reduce((n,p)=>n+(count(p.goals)?+p.goals:0),0),list(d.records&&d.records.comps).reduce((n,c)=>n+(c&&c.gf>0?+c.gf:0),0)) /* share-all-v1: every competition, own goals and men who left included when FM's records give it */, tg=list(d.squad).filter(p=>count(p.goals)).sort((a,b)=>b.goals-a.goals)[0];
    const who=panel('골은 누가 넣나','<span class="d-key d-ga">득점　<strong>도움</strong></span>',top.length?top.map(p=>`<div class="d-owho" data-pid="${e(p.name)}" ${p.id?'data-puid="'+e(p.id)+'"':''}><button type="button" aria-label="${e(p.name)} 선수 정보">${name(p)}</button>${bar(p.goals,top[0].sum,p.assists)}<span><b>${e(p.goals)}</b>골 ${e(p.assists)}도움</span></div>`).join(''):hint('공격 기록 대기'),
      label(tg&&teamGoals>=5&&+tg.goals/teamGoals>=.3?tg.name+' 한 명이 팀 골의 '+Math.round(tg.goals/teamGoals*100)+'%':d.club+' · 전체 대회')+go('stats','선수 지표'),'d-o');
    // our players on the league boards (A)
    const mineRows=categories(d).map(c=>{const i=list(c.rows).findIndex(r=>r.mine);return i<0?null:{t:c.title,r:c.rows[i],rank:i+1};}).filter(Boolean).sort((a,b)=>a.rank-b.rank).slice(0,5);
    const cats=categories(d), lead=cats.find(x=>x.title==='평균 평점')||cats[0], l1=lead&&list(lead.rows)[0];
    const ownTop=cats.length?'':[['득점','goals',v=>v+'골'],['도움','assists',v=>v+'개'],['평점','rating',v=>(+v).toFixed(2)]].map(([t,k,show])=>{const b=list(d.squad).filter(p=>p.name&&+p[k]>0&&(k!=='rating'||+p.apps>=3)).sort((x,y)=>+y[k]-+x[k])[0];return b?`<div class="d-otop"><span>${t}</span>${label(b.name)}<span>${e(show(b[k]))}</span><b>팀 1위</b></div>`:'';}).join('');
    const lg=panel(cats.length?'리그 TOP 속 우리 선수':'우리 팀 1위 선수',label(cats.length?'부문별 리그 순위':'리그 기록 오기 전'),mineRows.length?mineRows.map(x=>`<div class="d-otop"><span>${e(x.t)}</span>${label(x.r.name)}<span>${e(x.r.text??x.r.value)}</span><b class="${x.rank<=3?'d-up':''}">리그 ${x.rank}위</b></div>`).join(''):ownTop||hint(cats.length?'리그 상위권 표에 든 우리 선수가 아직 없어요.':'우리 팀 리그 기록을 아직 못 읽었어요.'),
      label(l1?lead.title+' 리그 1위 '+l1.name+' '+(l1.text??l1.value):'')+go('leaders','리그 TOP'),'d-o');
    // sharpness by name (A)
    const sq=list(d.squad).filter(p=>p.name && ok(p.sharp) && +p.sharp>=0 && +p.sharp<=100).sort((a,b)=>+a.sharp-+b.sharp);
    let sharp='';
    if(sq.length){
      const n=(a,b)=>sq.filter(p=>+p.sharp>=a&&+p.sharp<b).length, hi=n(90,101), mid=n(70,90), lo=n(0,70), low=sq.filter(p=>+p.sharp<70).slice(0,4), show=low.length?low:sq.slice(0,3);
      sharp=panel('경기 감각',label(sq.length+'명 · 평균 '+Math.round(sq.reduce((v,p)=>v+(+p.sharp),0)/sq.length)+'%'),`<div class="d-osplit"><i style="flex:${hi}"></i><i style="flex:${mid}"></i><i style="flex:${lo}"></i></div><p class="d-onote">90% 이상 ${hi}명 · 70~90% ${mid}명 · <b>70% 아래 ${lo}명</b></p>`+show.map(p=>`<div class="d-owho d-oshp" data-pid="${e(p.name)}" ${p.id?'data-puid="'+e(p.id)+'"':''}><button type="button" aria-label="${e(p.name)} 선수 정보">${name(p)}</button>${bar(+p.sharp,100)}<span><b>${Math.round(+p.sharp)}%</b></span></div>`).join(''),
        label(low.length?'감각이 낮은 순서':'70% 아래는 없어요 · 가장 낮은 3명')+go('squad@list','선수 목록'),'d-o');
    }
    // ov-lay4-v1 (jacob 12-23 '화면정리는 다하고'): a panel with nothing recorded is left out, and the rest share the rows without a hole.
    //   Each number is how many of the 12 columns a panel takes, wide window | medium window.
    const shown=[rows5.length&&xg,lanes,when,where,top.length&&who,(mineRows.length||ownTop)&&lg,sharp,dots].filter(Boolean);
    const spans={8:['33333333','44444466'],7:['4443333','4446666'],6:['444444','444444'],5:['66444','66444'],4:['6666','6666'],3:['444','444'],2:['66','66']}[shown.length];
    return `<div class="d-otop2${line?'':' one'}">${hero}${line}</div><div class="d-oclip"><div class="d-ogrid">${shown.map((x,i)=>x.replace('<article ',`<article style="--w:${spans[0][i]};--m:${spans[1][i]}" `)).join('')}</div></div>`;
  }
  // pre-lay-v1 (12-23 시안 8): 한눈에 before the first league game. Only values we have: FM's media place, the board's goal, the club's own
  //   last season, the first games and match sharpness. Other clubs' media places show only when mod-prs has already read them (never asks FM here).
  function preseason(d,all,me){
    const N=all.length, zoneLast=re=>{const z=all.filter(r=>re.test(r.zone||''));return z.length?+z[z.length-1].pos:0;};
    const goal=String(d.leagueObjective||''), aim=/강등|잔류/.test(goal)?Y.objTarget(goal,N,all):/플레이오프/.test(goal)?zoneLast(/^playoff$/):/승격/.test(goal)?zoneLast(/^up$/):/챔피언스/.test(goal)?zoneLast(/^europe$/):/유럽/.test(goal)?zoneLast(/^europe/):/우승/.test(goal)?1:0;
    const med=ok(d.media)&&+d.media>0&&+d.media<=N?+d.media:0;
    const day=s=>Date.UTC(+String(s).slice(0,4),+String(s).slice(5,7)-1,+String(s).slice(8,10))/864e5;
    const games=d._nxHeld?[]:list(d.next).filter(g=>g.opp&&g.date&&!g.res&&!g.friendly&&!Y.isFriendlyComp(g.comp)&&(g.league||d.division&&g.comp===d.division)&&(!d.gameDate||String(g.date).slice(0,10)>=String(d.gameDate).slice(0,10))).slice(0,5);
    const left=games.length&&d.gameDate?day(games[0].date)-day(d.gameDate):null, when=g=>(+String(g.date).slice(5,7))+'월 '+(+String(g.date).slice(8,10))+'일';
    const away=games.filter(g=>g.home===false).length;
    const K=Y.mods&&Y.mods.prs&&Y.mods.prs._, J=K&&K.PV&&K.PV.j&&K.PV.k===(d.career||d.club||'')+'|'+K.yearOf(d)?K.PV.j:null, mp=t=>{try{return J&&K.mediaPos(d,J,t)||0;}catch(x){return 0;}};
    const say=med&&aim?(med>aim?`언론은 ${med}위로 봤어요. 넘어야 할 선은 ${aim}위예요.`:med===aim?`언론 예상도 이사회 목표도 ${aim}위예요.`:`언론은 ${med}위로 봤어요. 이사회 목표 ${aim}위보다 위예요.`):med?`언론은 ${N}팀 가운데 ${med}위로 봤어요.`:goal||'개막을 기다리고 있어요.';
    const sub=games.length>1?`첫 ${games.length}경기 가운데 홈이 ${games.length-away}번, 원정이 ${away}번이에요.`:'';
    const hero=`<section class="d-ohero d-pre"><div>${left!=null&&left>=0?`<div class="d-dd"><small>개막까지</small><b>${left?'D-'+left:'오늘'}</b></div>`:''}<p>${e(say)}${sub?`<small>${e(sub)}</small>`:''}</p>${games[0]?`<div><small>개막전 · ${games[0].home===false?'원정':'홈'}</small><b>${club({...games[0],team:games[0].opp})}</b><small>${when(games[0])}</small></div>`:''}</div></section>`;
    // where the press and the board put us, on the league's own zones
    let line='';
    if(med||aim){
      const W=720,x=n=>10+(n-.5)*(W-20)/N,w=(W-20)/N,col=z=>z==='champion'||z==='up'||z==='europe'?'#3d7bd8':/^europe|playoff/.test(z||'')?'#c98a2e':z==='down'?'#a8424a':'#4f4f4f';
      line=panel('언론 예상과 목표',label(goal||N+'팀 가운데'),`<svg class="d-osvg d-prel" viewBox="0 0 ${W} 86" role="img" aria-label="언론 예상 ${med||'없음'}위, 이사회 목표 ${aim||'없음'}위">${all.map(r=>`<rect x="${(x(+r.pos)-w/2+.6).toFixed(1)}" y="38" width="${(w-1.2).toFixed(1)}" height="9" style="fill:${col(r.zone)}"/>`).join('')}${aim?`<path d="M${(x(aim)+w/2).toFixed(1)} 31V56"/><text x="${aim<N*.2?x(aim)-w/2:x(aim)+w/2}" y="74" text-anchor="${aim<N*.2?'start':'end'}">이사회 목표 ${aim}위</text>`:''}${med?`<circle class="now" cx="${x(med).toFixed(1)}" cy="42.5" r="7.5"/><text class="me" x="${x(med)}" y="25" text-anchor="${med>N*.8?'end':med<N*.2?'start':'middle'}">언론 예상 ${med}위</text>`:''}${aim&&aim<N*.3?'':'<text x="10" y="74">1위</text>'}${aim>N-2?'':`<text x="${W-10}" y="74" text-anchor="end">${N}위</text>`}</svg>`,go('predict','시즌 전망'),'d-o');
    }
    const year=v=>Number(String(v||'').match(/\d{4}/)?.[0]), y=year(d.season)-1, sl=list(d.seasonLines).find(r=>(!r.club||r.club===d.club)&&year(r.season)===y&&+r.played>0), cs=list(d.careerSeasons).find(r=>(!r.club||r.club===d.club)&&year(r.season)===y);
    const last=sl?panel('지난 시즌은 이랬어요',label(sl.division||''),`<div class="d-prek">${[[ok(sl.pos)?sl.pos+'위':'—','순위',cs&&cs.outcome],[sl.points+'점','승점','경기당 '+(sl.points/sl.played).toFixed(2)],[sl.won+'승','승리',`${sl.drawn}무 ${sl.lost}패`],[sl.gf+'골','득점','경기당 '+(sl.gf/sl.played).toFixed(2)],[sl.ga+'골','실점','경기당 '+(sl.ga/sl.played).toFixed(2)]].map(v=>`<div><small>${v[1]}</small><b>${e(v[0])}</b><small>${e(v[2]||'')}</small></div>`).join('')}</div><p class="d-onote">첫 경기가 끝나면 이 화면은 이번 시즌 숫자로 바뀌어요.</p>`,go('records','팀 기록'),'d-o'):'';
    const five=games.length?panel('첫 '+games.length+'경기',label(J?'막대가 길수록 언론이 높게 본 상대':'홈과 쉬는 날'),games.map((g,i)=>{const p=mp(g.opp),gap=i?day(g.date)-day(games[i-1].date):0;
      return `<div class="d-preg">${label(when(g))}${club({...g,team:g.opp})}<b class="${g.home===false?'d-aw':'d-up'}">${g.home===false?'원정':'홈'}</b>${p?`<span class="d-preb">${bar(N+1-p,N)}</span>${label('언론 '+p+'위')}`:`<span></span>${label(i?gap+'일 뒤':'개막전')}`}</div>`;}).join(''),go('matches','일정'),'d-o'):'';
    const squad=list(d.squad).filter(p=>p.name&&ok(p.sharp)&&+p.sharp>=0&&+p.sharp<=100), avg=squad.length?Math.round(squad.reduce((v,p)=>v+ +p.sharp,0)/squad.length):0, low=squad.filter(p=>!p.injured).sort((a,b)=>+a.sharp- +b.sharp).slice(0,3);
    const fit=squad.length?panel('개막 준비',label('선수 '+squad.length+'명의 경기 감각 · 평균 '+avg+'%'),[['90% 이상',90,101,'#4fd08f'],['70~90%',70,90,'#a9c95a'],['50~70%',50,70,'#f2b134'],['50% 미만',0,50,'#ff6b5e']].map(([t,a,b,c])=>{const n=squad.filter(p=>+p.sharp>=a&&+p.sharp<b).length;return `<div class="d-pref" style="--c:${c}">${label(t)}${bar(n,squad.length)}<b>${n}명</b></div>`;}).join('')+(low.length?`<div class="d-prew"><small>가장 낮은 선수</small>${low.map(p=>`<button type="button" data-pid="${e(p.name)}" ${p.id?'data-puid="'+e(p.id)+'"':''}>${name(p)}<b>${e(p.sharp)}%</b></button>`).join('')}</div>`:''),go('squad@list','선수 목록'),'d-o'):'';
    const shown=[line,last,five,fit].filter(Boolean), spans={4:['6666','6666'],3:['664','66c'],2:['66','66'],1:['c','c']}[shown.length]||['',''];
    const S=c=>c==='c'?12:c;
    return hero+`<div class="d-oclip"><div class="d-ogrid d-preo">${shown.map((v,i)=>v.replace('<article ',`<article style="--w:${shown.length===3&&i===2?12:S(spans[0][i])};--m:${S(spans[1][i])}" `)).join('')}</div></div>`;
  }
  // mod-why.js opens this page; until it is read a quiet line stands there, and the earlier page if it cannot be read.
  let whyOff=false;
  function why(d,old){
    const m=Y.mods.why;
    if(m)try{return m.page(d,old)}catch(err){Y.diag('why',err);return old()}
    if(whyOff)return old();
    const again=()=>setTimeout(()=>{if(Y.state.view==='insights'&&Y.state.data)render('insights',Y.state.data)},0);
    Y.loadMod('why',again,()=>{whyOff=true;again()});
    return hint('최근 경기를 살펴보는 중이에요.');
  }
  function insights(d){
    const all=d._tableOld?[]:list(d.table).filter(r=>r.team), me=all.find(r=>r.mine), up=all.filter(r=>/^(up|champion)$/.test(r.zone)).at(-1);
    if(me && all.length>=6 && !Y.preLeague(d) && all.every(r=>ok(r.played)&&+r.played>0&&ok(r.gf)&&ok(r.ga)&&ok(r.points)))return why(d,()=>overview(d,all,me));
    if(me && all.length>=6 && Y.preLeague(d) && (ok(d.media) || list(d.next).length))return preseason(d,all,me);
    const race=all.slice(0,6);
    if(me && !race.includes(me))race[5]=me;
    const values=race.filter(r=>ok(r.points)).map(r=>+r.points), low=Math.min(...values), high=Math.max(...values);
    const form=r=>String(r.form||'').slice(-5).replace(/[^WDL]/g,'').split('').map(x=>`<i class="d-${x}">${({W:'승',D:'무',L:'패'})[x]}</i>`).join('');
    const league=Y.preLeague(d)?panel('리그 순위',label(d.division||''),hint('리그 첫 경기 뒤 순위와 승점 차가 나와요.'),go('predict','시즌 전망'),'race'):panel(up && up.zone==='up'?'승격 경쟁':'리그 순위',label(d.division||''),
      race.length?table(['순위','구단','경기','득실차','승점 비교','승점','최근 5경기'],race.map(r=>`<tr class="${r.mine?'mine':''}"><td>${e(r.pos)}</td><td>${club(r)}</td><td>${e(r.played)}</td><td>${e(r.gd)}</td><td>${ok(r.points)?bar(r.points-low+1,high-low+1):'—'}</td><td><b>${e(r.points)}</b></td><td>${form(r)}</td></tr>`).join('')):hint('순위표 수집 대기'),
      label(me&&up&&ok(me.points)&&ok(up.points)?up.pos+'위와 승점 차 '+Math.abs(up.points-me.points)+'점':'시즌 순위표')+go('records','팀 지표'),'race');
    const top=totals(d).slice(0,6);
    const goals=Y.preLeague(d)&&!top.some(p=>p.sum)?panel('공격 포인트',label(d.club),hint('이번 시즌 첫 공격 포인트를 기다리고 있어요.'),go('stats','선수 지표')):panel('공격 포인트','<span class="d-key d-ga">득점　<strong>도움</strong></span>',
      top.length?table(['선수','골 + 도움','골','도움','합계'],top.map(p=>`<tr data-pid="${e(p.name)}" ${p.id?'data-puid="'+e(p.id)+'"':''}><td><button type="button" aria-label="${e(p.name)} 선수 정보">${name(p)}</button></td><td>${bar(p.goals,top[0].sum,p.assists)}</td><td>${e(p.goals)}</td><td>${e(p.assists)}</td><td><b>${p.sum}</b></td></tr>`).join('')):hint('공격 기록 대기'),label(d.club+' · 전체 대회')+go('stats','선수 지표'),'attack');
    const cats=categories(d),c=cats.find(x=>x.title==='평균 평점')||cats[0], rows=list(c?.rows).slice(0,5);
    // in-diag-r4 (jacob 12-22 시안 R4): one diagnosis line on top (what we do best / worst in this league, from the table only)
    // and, while the league's player boards have not arrived, our own top three instead of an empty 리그 TOP card.
    let diag='';
    if(me && all.length>=6 && !Y.preLeague(d) && all.every(r=>ok(r.played)&&+r.played>0)){
      const per=(r,k)=>+r[k]/+r.played, fpts=r=>String(r.form||'').slice(-5).split('').reduce((t,x)=>t+(x==='W'?3:x==='D'?1:0),0);
      const items=[['경기당 득점',r=>per(r,'gf'),1,v=>v.toFixed(2)],['경기당 실점',r=>per(r,'ga'),-1,v=>v.toFixed(2)],['승률',r=>+r.won/+r.played,1,v=>Math.round(v*100)+'%'],['최근 5경기 승점',fpts,1,v=>v+'점'],['무승부 비율',r=>+r.drawn/+r.played,-1,v=>Math.round(v*100)+'%']]
        .filter(x=>x[1]!==fpts||formIn(all)).filter(x=>all.every(r=>Number.isFinite(x[1](r)))).map(([t,f,dir,show])=>({t,rank:1+all.filter(r=>dir*(f(r)-f(me))>0).length,text:show(f(me))}));
      const good=items.filter(x=>x.rank<=Math.ceil(all.length/3)).sort((x,y)=>x.rank-y.rank).slice(0,2), bad=items.filter(x=>x.rank>all.length/2).sort((x,y)=>y.rank-x.rank).slice(0,2);
      const line=(x,cls)=>`<div class="d-dg ${cls}"><b>${e(x.t)}</b><span>${e(x.text)}</span><strong>리그 ${x.rank}위</strong>${bar(all.length+1-x.rank,all.length)}</div>`;
      if(good.length||bad.length)diag=`<section class="d-diag"><header><b>이번 시즌 한 줄 진단</b>${label(me.pos+'위 · '+me.points+'점 · '+all.length+'팀 중')}</header><div><div><small class="d-up">잘하는 것</small>${good.map(x=>line(x,'d-up')).join('')||hint('리그 상위권인 항목이 아직 없어요.')}</div><div><small class="d-dn">못하는 것</small>${bad.map(x=>line(x,'d-dn')).join('')||hint('리그 하위권인 항목이 없어요.')}</div></div></section>`;
    }
    const mine3=rows.length?[]:[['득점','goals',v=>v],['도움','assists',v=>v],['평점','rating',v=>(+v).toFixed(2)]].map(([t,k,show])=>{
      const best=list(d.squad).filter(p=>p.name&&+p[k]>0&&(k!=='rating'||+p.apps>=3)).sort((x,y)=>+y[k]-+x[k])[0];
      return best?`<tr data-pid="${e(best.name)}" ${best.id?'data-puid="'+e(best.id)+'"':''}><td>${t}</td><td><button type="button" aria-label="${e(best.name)} 선수 정보">${name(best)}</button></td><td><b>${e(show(best[k]))}</b></td></tr>`:'';}).join('');
    const leader=panel('리그 TOP',label(c?.title||''),rows.length?table(['순위','선수','구단',e(c.title)],rows.map((r,i)=>`<tr class="${r.mine?'mine':''}"><td>${i+1}</td><td>${name(r)}</td><td>${club(r)}</td><td><b>${e(r.text??r.value)}</b></td></tr>`).join('')):(mine3?table(['부문','우리 팀 1위','기록'],mine3):hint('우리 팀 리그 순위를 아직 못 읽었어요.')),label(!rows.length&&mine3?'리그 기록이 오기 전 · 우리 팀 기록':c?'상위 '+rows.length+'명 중 우리 팀 '+rows.filter(r=>r.mine).length+'명':'구단이 일치하는 자료만 표시')+go('leaders','리그 TOP'),'d-top');
    return `<div class="d-title"><h2>시즌 분석</h2>${label(d.season||'')}${label(d.division||'')}${go('lab','데이터 랩')}${label(d.gameDate||'')}</div>${diag}<div class="d-grid">${league+goals+recent(d)+leader+previews(d)}</div>`;
  }
  const select=(k,title,opts,v)=>`<select aria-label="${e(title)}" data-dset="${k}">${opts.map(([a,t])=>`<option value="${e(a)}" ${String(a)===String(v)?'selected':''}>${e(t)}</option>`).join('')}</select>`;
  const options=(arr,title)=>[['',title],...Array.from(new Set(arr.filter(Boolean))).map(t=>[t,t])];
  // 기록마다 선수가 다를 수 있다. 같은 번호를 쓰는 다른 선수와 한 부문 안의 동명이인은 합치지 않는다.
  function leagueData(d){
    const index=new Map(), ambiguous=new Set(), players=[];
    const order=['골','도움','평점','xG','클린시트'];
    const titles=new Map([['득점','골'],['평균 평점','평점'],['기대 득점','xG'],['무실점','클린시트']]);
    const boards=categories(d).map(c=>{
      const seen=new Set(), rows=[];
      for(const r of c.rows){
        if(!r?.name)continue;
        const display=String(r.text??'').trim(), num=val(display.replace(/,/g,'').replace(/%$/,''))??val(r.value);
        if(num==null)continue;
        const key=JSON.stringify([r.id??'',r.team||'',r.name]);
        if(seen.has(key))ambiguous.add(key);
        seen.add(key);
        rows.push({r,key,num,text:display && /\d/.test(display)?display:String(num)});
      }
      rows.sort((a,b)=>b.num-a.num);
      rows.forEach((v,i)=>v.rank=i && v.num===rows[i-1].num?rows[i-1].rank:i+1);
      const short=titles.get(c.title)||c.title;
      return {title:c.title,short,rows,tied:rows[1]?.rank===1,order:order.includes(short)?order.indexOf(short):order.length};
    }).filter(c=>c.rows.length).sort((a,b)=>a.order-b.order);
    const squad=list(d.squad);
    boards.forEach((c,j)=>c.rows.forEach(({key,r},i)=>{
      let p=index.get(key);
      if(!p || ambiguous.has(key)){
        const pos=r.pos||(r.mine && r.id && squad.find(s=>s.id===r.id && s.name===r.name)?.pos);
        p={...r,pos:pos?Y.fm642(pos):'',vs:[],idInTable:players.length};
        players.push(p);index.set(key,p);
      }
      if(r.mine)p.mine=true;
      if(!p.pos && r.pos)p.pos=Y.fm642(r.pos);
      p.vs[j]=c.rows[i];
    }));
    return {boards,players};
  }

  function leaderStrip(d,boards,q,ci){
    const last=Math.max(0,boards.length-5), start=q.deck=Math.min(last,q.deck||0);
    const arrows=last?`<span class="d-pages"><button data-deck="-1" aria-label="이전 부문" ${start?'':'disabled'}>‹</button>
      <span>${start+1}–${start+5} / ${boards.length}</span>
      <button data-deck="1" aria-label="다음 부문" ${start===last?'disabled':''}>›</button></span>`:'';
    const cards=boards.slice(start,start+5).map((c,i)=>{
      const [winner,...rest]=c.rows.slice(0,5), r=winner.r, j=i+start;
      return `<article class="d-lead${j===ci?' is-active':''}">
        <div class="d-topic"><b>${e(c.title)}</b>${c.tied?'<small>공동 1위</small>':''}<button data-more="${j}" aria-label="${e(c.title)} 순위 더보기">더보기 ›</button></div>
        <div class="d-winner${r.mine?' is-own':''}">${pic(r)}
          <div>${label(r.name)}${club(r)}</div><b>${e(winner.text)}</b></div>
        ${rest.map(v=>`<div class="d-chase${v.r.mine?' is-own':''}">
          <span>${v.rank}</span>${label(v.r.name)}<b>${e(v.text)}</b></div>`).join('')}
      </article>`;
    });
    return `<div class="d-cap"><h2>리그 TOP</h2>${label([d.division,d.stats.date && d.stats.date+' 집계'].filter(Boolean).join(' · '))}
      <span class="d-ownkey">우리 팀</span>${go('stats','선수 지표')}${arrows}</div>
      <div class="d-strip">${cards.join('')}</div>`;
  }

  function leaderDetail(p,boards,ci){
    const c=boards[ci], item=p.vs[ci], best=c.rows[0];
    const featured=panel(p.mine?'우리 팀 선수':'선수 상세',label(item?c.short+(c.tied && item.rank===1?' 공동 ':' ')+item.rank+'위':c.short+' 순위 없음'),
      `<div class="d-winner${p.mine?' is-own':''}">${pic(p)}
        <div>${label(p.name)}${club(p)}</div><b>${e(item?.text)}</b></div>`+
      (item?`<p class="d-item">1위와 차이<b>${+((best.num-item.num).toFixed(2))}${item.text.endsWith('%')?'%p':''}</b></p>`:'')+
      boards.map((b,j)=>j!==ci && p.vs[j]?`<p class="d-item">${e(b.title)}<span>${p.vs[j].rank}위</span><b>${e(p.vs[j].text)}</b></p>`:'').filter(Boolean).slice(0,3).join(''));
    const top=c.rows.slice(0,6);
    const dist=top.length<2?'':panel(c.title+' 분포',label('상위 '+top.length+'명'),`<div class="d-chart">${top.map(v=>`<div title="${e(v.r.name)}"><i class="${v===item?'gold':''}" style="height:${pct(v.num,best.num)}%"><b>${e(v.text)}</b></i>${label(v.rank+'위')}</div>`).join('')}</div>`);
    const ours=c.rows.filter(v=>v.r.mine);
    const gj=boards.findIndex(b=>b.short==='골'), xj=boards.findIndex(b=>b.short==='xG');
    const both=p.vs[gj] && p.vs[xj];
    const comp=both?panel('골과 기대 득점',label(p.name),
      [gj,xj].map(j=>`<p class="d-item">${e(boards[j].short)}${bar(p.vs[j].num,Math.max(p.vs[gj].num,p.vs[xj].num))}<b>${e(p.vs[j].text)}</b></p>`).join('')):
      ours.length?panel('우리 팀 순위',label(c.short+' · '+ours.length+'명'),ours.slice(0,3).map(v=>`<p class="d-item">${v.rank}위 ${label(v.r.name)}<b>${e(v.text)}</b></p>`).join('')):'';
    return '<div class="d-detail">'+featured+dist+comp+'</div>';
  }

  function leaders(d,q){
    const {boards,players}=leagueData(d);
    if(!boards.length){
      // lt-wait-v1 (jacob 12-22): while the league boards have not arrived, show our own top five per category instead of an empty page.
      const own=[['득점','goals',v=>v],['도움','assists',v=>v],['평균 평점','rating',v=>(+v).toFixed(2)],['출전 시간','minutes',v=>Math.round(+v).toLocaleString()+'분']].map(([t,k,show])=>{
        const rows=list(d.squad).filter(p=>p.name&&+p[k]>0&&(k!=='rating'||+p.apps>=3)).sort((x,y)=>+y[k]-+x[k]).slice(0,5);
        return rows.length?panel('우리 팀 '+t,label('상위 '+rows.length+'명'),table(['순위','선수',t],rows.map((r,i)=>`<tr data-pid="${e(r.name)}" ${r.id?'data-puid="'+e(r.id)+'"':''}><td>${i+1}</td><td><button type="button" aria-label="${e(r.name)} 선수 정보">${name(r)}</button></td><td><b>${e(show(r[k]))}</b></td></tr>`).join(''))):'';}).join('');
      return `<div class="d-cap"><h2>리그 TOP</h2>${label(d.division||'')}</div>
      <article class="d-pending"><h2>리그 개인 기록을 기다리고 있어요</h2>
      <p>현재 구단의 리그 순위 자료가 들어오면 부문별 상위 5명과 전체 표를 볼 수 있어요.${own?' 그동안은 우리 팀 기록을 보여 드려요.':''}</p>
      ${go('stats','우리 팀 선수')}${go('insights','시즌 분석')}</article>${own?'<div class="d-own">'+own+'</div>':''}`;
    }
    if(!boards[q.col]){q.col=q.deck=q.page=0;q.sort=q.pick=null}
    if(q.pos && !players.some(p=>p.pos===q.pos))q.pos='';
    if(q.team && !players.some(p=>p.team===q.team))q.team='';
    const ci=+q.col, c=boards[ci];
    const positions=players.some(p=>/^[A-Z]{2,3}\b|\(/.test(p.pos||''));   /* the feed's 'pos' can be the rank text (1, =, 4) */
    if(q.sort==='pos' && !positions)q.sort=null;
    const by=q.sort??String(ci), dir=q.sort==null?-1:q.dir;
    const field=ok(by)?p=>p.vs[by]?.num:by==='rank'?p=>p.vs[ci]?.rank:
      by==='pos'?p=>p.pos?Y.fmRank642(p.pos):null:p=>p[by];
    const query=q.query.toLowerCase();
    const rows=players.filter(p=>(!q.team || q.team===p.team) && (!q.pos || q.pos===p.pos) && (!query || p.name.toLowerCase().includes(query)));
    rows.sort((a,b)=>{
      const x=field(a), y=field(b);
      if(x==null || x==='')return y==null || y===''?0:1;
      if(y==null || y==='')return -1;
      return dir*(typeof x==='number'?x-y:String(x).localeCompare(String(y),'ko'));
    });
    const per=innerHeight>=1200?14:10, pages=Math.max(1,Math.ceil(rows.length/per)), page=q.page=Math.min(Math.max(q.page,0),pages-1);
    const shown=rows.slice(page*per,page*per+per);
    const pick=shown.find(p=>p.idInTable===q.pick)||shown[0];
    const ctrl=`<div class="d-filters"><b>선수 순위</b><span>${rows.length}명</span>
      ${select('col','순위 지표',boards.map((x,j)=>[j,x.title]),ci)}
      ${positions?select('pos','포지션',options(players.map(p=>p.pos),'전체 포지션'),q.pos):''}
      ${select('team','구단',options(players.map(p=>p.team),'구단 전체'),q.team)}
      <input type="search" aria-label="선수 찾기" placeholder="선수 찾기" value="${e(q.query)}"></div>`;
    const cols=[['rank','순위'],['name','선수'],['team','구단']];
    if(positions)cols.push(['pos','포지션']);
    /* stv-cols-v1: only metric columns that have a value on this page (plus the ranked/sorted one), so the table is not a wall of — */
    const vis=boards.map((_,j)=>j).filter(j=>j===ci || by===String(j) || shown.filter(p=>p.vs[j]).length>1)
      .filter((j,n)=>j===ci||by===String(j)||n<6);   /* six columns fit without scrolling sideways; 선수 상세 shows the rest */
    vis.forEach(j=>cols.push([String(j),boards[j].short]));
    const head=cols.map(([k,t])=>`<th scope="col" ${by===k?'aria-sort="'+(dir===1?'ascending':'descending')+'"':''}>
      <button data-dsort="${k}" title="${e(boards[k]?.title||t)}">${e(t).replace('/','/<wbr>')}${by===k?(dir===1?' ↑':' ↓'):''}</button></th>`).join('');
    const cell=(k,v)=>`<td${by===k?' class="d-sorted"':''}>${v}</td>`;
    function metric(v,j){
      const k=String(j);
      if(!v)return '<td class="d-missing'+(by===k?' d-sorted':'')+'">—</td>';
      return cell(k,by===k && c.rows[0].num>0 && v.num>=0?
        `<span class="d-ratio" style="--fill:${pct(v.num,c.rows[0].num)}%">${e(v.text)}</span>`:e(v.text));
    }
    const body=shown.map(p=>`<tr class="${p.mine?'is-own':''}" data-pick="${p.idInTable}" aria-selected="${pick===p}">
      ${cell('rank',p.vs[ci]?.rank??'—')}${cell('name',`<button data-pick="${p.idInTable}">${name(p)}</button>`)}${cell('team',club(p))}
      ${positions?cell('pos',e(p.pos||'—')):''}${vis.map(j=>metric(p.vs[j],j)).join('')}</tr>`).join('');
    const step=(n,t,off)=>`<button data-dpage="${n}" ${off?'disabled':''}>${t}</button>`;
    const rank=`<article class="d-panel d-rank">${ctrl}<div class="d-body">
      ${body?`<table aria-label="리그 개인 기록"${vis.length<=4?' class="d-few"':''} style="--n:${vis.length};--fixed:${positions?32:26}em">
        <thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`:hint('조건에 맞는 선수가 없어요.')}
      </div><footer>${label((lastSeason(d)?lastSeason(d)+'　·　':'')+c.short+' 기준 순위　·　— 순위 자료 없음')}
      ${pages>1?`<span>${step(page-1,'이전',!page)}　${page+1} / ${pages}　${step(page+1,'다음',page+1>=pages)}</span>`:''}</footer></article>`;
    return leaderStrip(d,boards,q,ci)+'<div class="d-league">'+rank+(pick?leaderDetail(pick,boards,ci):'')+'</div>';
  }

  // rec-up-v1: club records this season has already beaten (from 기록 추격전 in mod-tale; nothing new is counted here)
  let taleAsked=false;
  function marks(d){
    const t=Y.mods.tale?._;
    if(!t?.chases){
      if(!taleAsked){taleAsked=true;Y.loadMod('tale',()=>{if(Y.mods.tale?._?.chases && Y.state.view==='lobby' && Y.state.data)render('lobby',Y.state.data)})}
      return [];
    }
    try{return list(t.chases(d)).filter(c=>(c.kind==='p'||c.kind==='t') && c.rec>0 && c.now>c.rec)}catch(_){return []}
  }
  function museum(d,q){
    const club=q.club||d.club, db=Y.loadJson('yagobi.museum.'+(d.career||d.club||''),null);
    const prior=parseInt(d.season,10)-1;
    const year=list(db?.seasons).find(r=>r.club===club && (q.year?r.season===q.year:parseInt(r.season,10)===prior));
    const xi=list(year?.xi).filter(p=>p.n).sort((a,b)=>Y.fmRank642(a.pos)-Y.fmRank642(b.pos));
    const eleven=xi.length===11?panel((q.year?'':'지난 시즌 ')+'베스트 11',label(year.season),
      '<div class="d-eleven">'+xi.map(p=>'<div>'+label(Y.fm642(p.pos)||'—')+label(p.n)+'<b>'+(val(p.r)>0?(+p.r).toFixed(2):'')+'</b></div>').join('')+'</div>',
      label([club,year.form].filter(Boolean).join(' · '))+go('trophy@year','시즌별 기록'),'d-sample'):'';
    const caps=list(Object.values(db?.caps||{})).filter(r=>r.club===club && r.n);
    const leaders=[];
    if(year?.top)leaders.push([year.season+' 득점왕',year.top]);
    // kings-one-v1 (PC 12-24 A6): at our own club the two career lines are the same totals as 역대 선수 · 레전드관 (the museum count only
    //   starts when Yagobi first watched, so it said Iwata 49경기 · Stansfield 24골 beside 170경기 · 64골)
    let hall=[];
    if(!q.year && club===d.club)try{hall=list(window.YG_COH().lgAll(d));}catch(_){hall=[];}
    if(!q.year)for(const [key,title,unit] of [['apps','최다 출전','경기'],['goals','최다 득점','골']]){
      const top=caps.filter(r=>count(r[key]) && +r[key]>0).sort((a,b)=>b[key]-a[key]);
      const hb=hall.reduce((m,p)=>+p[key]>0 && (!m||+p[key]>+m[key])?p:m,null);
      if(hb && (!top.length || +hb[key]>+top[0][key])){
        leaders.push([title,hall.filter(p=>+p[key]===+hb[key]).map(p=>p.n).join(' · ')+'　'+hb[key]+unit]);
      }else if(top.length){
        const best=top.filter(r=>+r[key]===+top[0][key]);
        leaders.push([title,best.map(p=>p.n).join(' · ')+'　'+top[0][key]+unit]);
      }
    }
    if(!q.year && club===d.club)for(const c of marks(d))leaders.push([c.t,(c.kind==='p'&&c.by?c.by+'　':'')+c.now+c.u,'이전 '+c.rec+c.u+(c.holder?' · '+c.holder:'')]);
    let source='클럽 박물관 · 결산한 시즌 기준';
    // A new local profile may have only the club's FM history, not a saved XI.
    if(!leaders.length && !d.pastOff && d.past?.club===club){
      const rows=[];
      for(const p of list(d.past.players)){
        if(!p.name)continue;
        const r=list(p.s).find(v=>v[0] && (q.year?v[0]===q.year:parseInt(v[0],10)===prior) && +v[2]>0);
        if(r)rows.push({name:p.name,r});
      }
      if(rows.length){
        source=rows[0].r[0]+' · FM 구단 이력에 남은 선수 기준';
        for(const [i,t,u] of [[2,'최다 출전','경기'],[3,'최다 득점','골'],[4,'최다 도움','도움']]){
          const max=rows.reduce((n,p)=>Math.max(n,count(p.r[i])?+p.r[i]:0),0);
          if(max>0)leaders.push([t,rows.filter(p=>+p.r[i]===max).map(p=>p.name).join(' · ')+'　'+max+u]);
        }
      }
    }
    const records=leaders.length?panel('기록왕',label(club),leaders.map(([t,v,was])=>'<div class="d-item">'+label(t)+(was?'<mark>신기록</mark>'+label(was):'')+'<b>'+e(v)+'</b></div>').join(''),
      label(source)+go('trophy@legend','레전드관'),'d-sample d-kings'):'';
    return eleven || records ? '<div class="d-grid d-museum">'+eleven+records+'</div>' : '';
  }
  // rec-up-v1: 기록 상태 — how far the records go, the last backup and the storage, in one line (was spread over 연감, 도구, 정보).
  let used642=null;
  function stored(){
    if(used642 && Date.now()-used642.at<60000)return used642.pct;
    let n=0;
    try{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);n+=k.length+(localStorage.getItem(k)||'').length}}catch(_){return null}
    used642={at:Date.now(),pct:Math.min(100,Math.round(n*100/5242880))};
    return used642.pct;
  }
  function health(d,rows,snapshots){
    let games=[],filed=0,last=null;
    try{games=list(Y.seasonGames(d)).filter(g=>g&&g.date&&!Y.isFriendlyComp(g.comp))}catch(_){}
    try{filed=Y.mcSeason(d).filter(r=>!r.live && r.done!==false).length}catch(_){}
    try{
      const id=String(d.career||d.club||'');
      last=list(Y.loadJson('yagobi.bk.idx',[])).filter(m=>m && m.at && m.kind!=='undo' && (m.career===id || !d.career && m.club===d.club)).sort((a,b)=>b.at-a.at)[0]||null;
    }catch(_){}
    const first=games.map(g=>String(g.date).slice(0,10)).sort()[0];
    const old=rows.filter(r=>!r.live && !snapshots.some(x=>x.season===r.season && (x.club||d.club)===(r.club||d.club))).length;
    const days=last?Math.max(0,Math.floor((Date.now()-last.at)/864e5)):null, pct=stored();
    const cell=(t,v,sub)=>`<div><small>${e(t)}</small><b>${e(v)}</b>${sub?'<small>'+e(sub)+'</small>':''}</div>`;
    return `<div class="d-health"><strong>기록 상태</strong>`+
      cell('모은 범위',games.length?`${d.season} 공식 ${games.length}경기 · 상세 ${Math.min(filed,games.length)}경기`:'아직 모은 경기가 없어요',[first?first.slice(5).replace('-','.')+'부터':'',old?`앞선 ${old}시즌은 FM 기록만`:''].filter(Boolean).join(' · '))+
      cell('마지막 백업',last?(days?days+'일 전':'오늘'):'아직 없음',last?({season:'자동 · 새 시즌',first:'자동 · 처음',update:'자동 · 업데이트 전',manual:'직접'}[last.kind]||''):'세이브를 불러오면 첫 백업이 만들어져요')+
      (pct==null?'':`<div><small>저장 공간</small><b>${pct}% 사용</b><meter min="0" max="100" high="85" value="${pct}"></meter></div>`)+
      `<button type="button" data-bkopen>백업 열기 ›</button></div>`;
  }
  // season-vault-v1: seasons kept beyond the last 8. Null until the list is read, then the lobby is drawn once more.
  let vaultAsked=false;
  function vaulted(d){
    const m=Y.state.data?.liveMatch?.match;
    if(!Y.mods.rvault){
      if(!vaultAsked && !(m && m.live && !m.done)){vaultAsked=true;Y.loadMod('rvault',()=>vaulted(d)||redrawLobby())}
      return null;
    }
    return Y.mods.rvault.rows(d,redrawLobby);
  }
  function redrawLobby(){const v=document.getElementById('view-lobby');if(v && !v.hidden && v.querySelector('.d642') && Y.state.data)render('lobby',Y.state.data)}
  // Career totals for the cards. The two sources walk the whole match log, so one result is kept per data version.
  let sums=null;
  function careerSums(d){
    const key=[d.career,d.club,d.season,d.gameDate,d.pastOff?'off':list(d.past?.players).length].join('|');   // past-sum-v1 (PC 01-02: 24명 24골 on a day FM's player history came late)
    if(sums?.key===key)return sums;
    const o={key,W:0,G:0,ups:0,tro:d.trophyTotal||0,last:'',men:0,g:null,a:null};
    try{
      const C=Y.chronSeasons(d), at=C.order.map(k=>C.seasons[k]);
      for(const x of at){
        const v=(a,b)=>+(x.ln?.[a]??x.c?.[b])||0, w=v('won','w');
        o.W+=w;o.G+=w+v('drawn','dr')+v('lost','l');
      }
      o.ups=Y.promoCount(d.careerSeasons?.length?d.careerSeasons:at.map(x=>({season:x.season,club:x.club,...x.cs})));   // same count as 감독 연대기
    }catch(_){}
    for(const s of list(d.trophyRooms?.[0]?.shelves))for(const w of list(s.wins))if(String(w.season)>o.last)o.last=String(w.season);
    try{
      const all=list(window.YG_COH().lgAll(d));
      const best=k=>all.reduce((m,p)=>p[k]>0 && (!m||p[k]>m[k])?p:m,null);
      o.men=all.length;o.one=all.every(p=>p.seasons?.length===1&&p.seasons[0]===d.season);o.g=best('goals');o.a=best('apps');
    }catch(_){}
    return sums=o;
  }
  function lobby(d,q){
    const career=d.career||d.club||'', snapshots=['rvsnaps','reviews'].flatMap(k=>list(Y.loadJson('yagobi.'+k+'.'+career,[]))).filter(x=>x.id && (x.d||x.html));
    for(const x of vaulted(d)||[])if(!snapshots.some(s=>s.season===x.season && (s.club||d.club)===(x.club||d.club)))snapshots.push({...x,position:x.pos?x.pos+'위':''});
    const rows=[{season:d.season,club:d.club,division:d.division,position:Y.preLeague(d)?'개막 전':d.status?.position?d.status.position+'위':'—',outcome:d.seasonComplete?'종료':'진행 중',live:true},
      ...list(d.careerSeasons).filter(r=>!r.current && (r.season!==d.season || r.club && r.club!==d.club))];
    snapshots.forEach(x=>{if(!rows.some(r=>r.season===x.season && (r.club||d.club)===(x.club||d.club)))rows.push(x)});
    const history=rows.filter(r=>(!q.fclub || (r.club||d.club)===q.fclub) && (!q.year || r.season===q.year)).sort((a,b)=>String(b.season).localeCompare(String(a.season)));
    const winner=r=>!!r.trophies || /(^|[\s·,])우승(?:$|[\s·,])/.test(r.outcome||'');
    const won=history.filter(winner), feature=won[0]||history[0];
    const review=(r,t)=>{
      const snap=snapshots.find(x=>x.season===r.season && (x.club||d.club)===(r.club||d.club));
      const id=r.live?'live':snap?.id||'past|'+(r.club||'')+'|'+r.season;
      return `<button data-book="${e(id)}">${e(t)} ›</button>`;
    };
    // rooms-map-v1: 기록실 › 한눈에. Two things to go on with on top, the seasons in one row, then one card for each of the three other tabs.
    const many=new Set(rows.map(r=>r.club||d.club)).size>1;
    const cup=`<svg class="d-cup" viewBox="0 0 160 165" aria-hidden="true"><defs><linearGradient id="dMetal"><stop stop-color="#9d6125"/><stop offset=".36" stop-color="#fff1a3"/><stop offset=".67" stop-color="#e3af46"/><stop offset="1" stop-color="#7b3815"/></linearGradient></defs><g stroke="url(#dMetal)" stroke-width="8" fill="none"><path d="M42 36H16Q19 87 59 84M119 36H144Q141 87 101 84"/></g><path fill="url(#dMetal)" d="M33 20H127C125 69 108 94 87 99V115L106 130H54L73 115V99Q37 87 33 20M31 12H129V18H31ZM47 134H113V148H47Z"/><path fill="#100f14" d="M37 148H123L130 157H30Z"/></svg>`;
    const hero=feature?`<article class="d-panel d-hero"><div>${label((won.length?'다시 보는 우승　':'시즌 기록　')+(feature.season||''))}<h2>${e(feature.trophies||feature.division||feature.club)}</h2>${label([feature.club,feature.position,feature.outcome].filter(Boolean).join(' · '))}${review(feature,feature.live&&!d.seasonComplete?'중간 결산':'그 시즌 결산')} ${go('trophy@room','트로피룸')}</div>${won.length?cup:img({team:feature.club,logo:feature.logo})}</article>`:'';
    const chapters=Y.reviewChapters(d), same=Y.state.rvCareer===career, idx=Math.max(0,chapters.findIndex(x=>same && x.key===(Y.state.rvPage==='story'?'club':Y.state.rvPage)));
    const cell=(v,t)=>`<div><b>${e(v)}</b><span>${e(t)}</span></div>`, nums=a=>'<div class="rl-n">'+a.filter(x=>x[0]!=null && x[0]!=='').map(x=>cell(...x)).join('')+'</div>';
    const st=d.status||{}, pre=Y.preLeague(d);
    const resume=panel('시즌 결산',label((same&&Y.state.rvSeason&&Y.state.rvSeason!=='live'?'읽던 보관 결산':d.season+(d.seasonComplete?' 종료':' 진행 중'))),
      nums([[pre?'개막 전':st.position?st.position+'위':null,d.division||'리그'],[!pre&&count(st.points)?st.points+'점':null,st.played+'경기'],[`${idx+1} / ${chapters.length}`,(same?'읽던 곳 · ':'첫 장 · ')+(chapters[idx]?.title||'')]])+
      `<div class="rl-b"><button class="rl-go" data-book="${e(same && Y.state.rvSeason || 'live')}" data-ch="${e(chapters[idx]?.key||'home')}">${same?'이어서 읽기':'결산 읽기'} ›</button>${go('recap','공유하기')}<button type="button" data-stale="list">회차 목록 ›</button>${Y.reviewFinal(d)?'<button type="button" data-stale="credits">엔딩 크레딧 ›</button>':''}</div>`,'','rl-res');
    const MAX=12, tiles=history.slice(0,MAX).reverse().map(r=>{
      const snap=snapshots.find(x=>x.season===r.season && (x.club||d.club)===(r.club||d.club)), id=r.live?'live':snap?.id||'past|'+(r.club||'')+'|'+r.season;
      const out=r.live?r.outcome:(r.trophies||r.outcome||'');
      return `<button type="button" class="${winner(r)?'rl-win':''}" data-book="${e(id)}" title="${e([r.season,r.club,r.division,r.position||r.pos,out].filter(Boolean).join(' · '))}"><small>${e(r.season)} · ${e(r.club||d.club)}</small><b>${e(r.position||r.pos||'—')}</b><em>${e(out)}</em></button>`;
    }).join('');
    const year=panel('시즌별 발자취',(many?select('fclub','구단',options(rows.map(r=>r.club||d.club),'전체 구단'),q.fclub):'')+(rows.length>1?select('year','시즌',options(rows.filter(r=>!q.fclub||(r.club||d.club)===q.fclub).map(r=>r.season),'전체 시즌'),q.year):'')+label('누르면 그 시즌 결산이 열려요')+(history.length>MAX?go('trophy@year','전체 '+history.length+'시즌'):'')+'<button data-archive>커리어 전체 보기 ›</button>',
      tiles?'<div class="rl-ys">'+tiles+'</div>':hint('이 구단과 시즌의 기록이 없어요.'),'','rl-year');
    const S=careerSums(d), li=(k,t,s)=>`<button type="button" data-nav="${k}"><b>${e(t)}</b><span title="${e(s)}">${e(s)}</span><i>›</i></button>`;
    const three='<div class="rl-three">'+
      panel('구단 역사',label('시즌과 트로피'),nums([[rows.length,'시즌'],[S.tro||null,'커리어 트로피'],[rows.filter(r=>!r.live && parseInt(r.position||r.pos,10)===1).length||null,'리그 1위']])+'<div class="rl-l">'+
        li('trophy@year','시즌별 기록','순위 그래프 · 시즌끼리 비교')+li('trophy@room','트로피룸',S.last?'최근 우승 '+S.last:'첫 우승을 기다려요')+li('trophy@kits','유니폼 · 매치볼','시즌별 유니폼과 기념 공')+li('trophy@wiki','구단 위키','시즌 · 선수 · 상대 문서')+'</div>')+
      panel('역대 선수',label('우리 팀을 거친 선수'),nums([[S.men?S.men+'명':null,'기록된 선수'],[S.g?S.g.goals+'골':null,S.g?(S.one?'이번 시즌 최다 · ':'통산 최다 · ')+Y.lastName(S.g.n):''],[S.a?S.a.apps+'경기':null,S.a?'최다 출전 · '+Y.lastName(S.a.n):'']])+'<div class="rl-l">'+
        li('trophy@legend','레전드관','통산 순위 · 떠난 선수 근황')+li('club@shirts','등번호 계보','번호를 거쳐 간 선수')+'</div>')+
      panel('감독 커리어',label('내 이야기'),nums([[S.G||null,'리그 경기'],[S.G?Math.round(S.W*100/S.G)+'%':null,'승률'],[S.ups||null,'승격']])+'<div class="rl-l">'+
        li('mcard','감독 커리어','감독 점수 · 걸어온 시즌 · 다른 세이브')+li('diary','다이어리','경기마다 남는 일지와 메모')+li('trophy@stamps','원정 도장판','다녀온 경기장')+'</div>')+'</div>';
    return '<div class="d-grid rl-top">'+hero+resume+'</div>'+(Y.modPiece?.('reclin','brief',[d])||'')+(rows.length===1&&rows[0].live?'':year)+(   /* first-year-v1: the one season is already in the first box */Y.goalPhos?.(d).length?window.YG.modPiece('goalbook','album',[d]):'')+three+museum(d,{...q,club:q.fclub})+health(d,rows,snapshots);
  }
  function render(view,d){
    const root=document.getElementById('view-'+view), q=state(d);
    if(!root)return;
    // 같은 자료로 탭을 다시 열면 표와 얼굴 이미지를 그대로 쓴다. 탭이 비워졌거나 자료가 바뀌면 다시 그린다.
    const current=root.firstElementChild;
    if(view==='leaders' && root._d642State===q && current?._source===d &&
        current._version===d.version && current._league===d.stats?.league)return;
    function draw(){
      // A live refresh must not discard an IME composition or move the search caret.
      const input=root.querySelector('.d642 input:focus');
      if(input && root._d642Ime===input && root._d642State===q)return;
      const caret=input && root._d642State===q && [input.selectionStart,input.selectionEnd,input.selectionDirection];
      root.innerHTML='<div class="d642">'+(view==='lobby'||view==='insights'?'':seasonNote(d))+({lobby,leaders,insights})[view](d,q)+'</div>';
      root._d642State=q;
      if(view==='leaders' && root.firstElementChild){
        const page=root.firstElementChild;
        page._source=d;page._version=d.version;page._league=d.stats?.league;
      }
      root._d642Ime=null;
      const next=caret && root.querySelector('.d642 input');
      if(next){next.focus({preventScroll:true});next.setSelectionRange(...caret)}
      root._lbH=null;
    }
    draw();
    root.onchange=ev=>{
      const k=ev.target.dataset.dset;if(!k)return;
      q[k]=ev.target.value;q.page=0;q.pick=null;
      if(k==='club' || k==='fclub')q.year='';
      if(k==='col'){q.sort=null;q.deck=Math.floor(+q.col/5)*5}
      draw();
    };
    root.oninput=ev=>{
      if(!ev.target.matches('.d642 input'))return;
      if(ev.isComposing)return;
      q.query=ev.target.value;q.page=0;q.pick=null;
      draw();
    };
    if(view==='leaders' && !root._d642Bound){
      root._d642Bound=true;
      root.addEventListener('compositionstart',ev=>{if(ev.target.matches('.d642 input'))root._d642Ime=ev.target});
      root.addEventListener('compositionend',ev=>{root._d642Ime=null;if(root.contains(ev.target))root.oninput(ev)});
    }
    root.onclick=ev=>{
      const b=ev.target.closest('[data-deck],[data-more],[data-dsort],[data-dpage],[data-pick],[data-book],[data-archive],[data-bkopen],[data-stale]');
      if(!b)return;
      const a=b.dataset;
      if(a.stale)return Y.loadMod('seasontale',()=>Y.mods.seasontale[a.stale](Y.state.data));   // season-tale-v1
      if(a.bkopen!=null)return document.getElementById('backupBtn')?.click();
      if(a.book)return Y.reviewOpen(a.ch||'home',a.book);
      if(a.archive!=null)return Y.loadMod('lobby',()=>{
        if(Y.state.view!==view)return;
        Y.mods.lobby.paint(d);
        const back=document.createElement('button');back.className='d642-back';back.type='button';back.textContent='‹ 한눈에';back.onclick=draw;root.prepend(back);
      });
      const panel=root.querySelector('.d-rank .d-body'), left=panel?.scrollLeft, top=panel?.scrollTop;
      if(a.deck!=null){
        q.deck=Math.max(0,q.deck+5*+a.deck);
        draw();
        root.querySelector('[data-deck]:not(:disabled)')?.focus({preventScroll:true});
        return;
      }
      if(a.dsort!=null || a.more!=null){
        const k=a.more??a.dsort, active=q.sort??String(q.col);
        q.dir=a.more==null && k===active?-(q.sort==null?-1:q.dir):ok(k)?-1:1;
        q.sort=k;
        if(ok(k)){
          q.col=+k;
          if(q.col<q.deck || q.col>=q.deck+5)q.deck=q.col;
        }
        if(a.more!=null)q.team=q.pos=q.query='';
        q.page=0;q.pick=null;
      }else if(a.dpage!=null){q.page=+a.dpage;q.pick=null}
      else q.pick=+a.pick;
      draw();
      const next=root.querySelector('.d-rank .d-body');
      if(next && a.dpage==null){
        next.scrollLeft=left||0;
        if(a.pick!=null)next.scrollTop=top||0;
        const target=next.querySelector(a.pick!=null?'button[data-pick="'+a.pick+'"]':'button[data-dsort="'+(a.more??a.dsort)+'"]');
        target?.focus({preventScroll:true});
        if(a.more!=null)target?.scrollIntoView({block:'nearest',inline:'center'});
      }
    };
  }
  Y.mods.data642={render,seasonNote};
})(window.YG);
