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
  const name=r=>`<span class="d-line">${Y.faceHtml(r.id,r.name,'face')}${label(r.name)}</span>`;
  const hint=t=>`<p class="d-empty">${e(t)}</p>`;
  const panel=(t,sub,c,foot='',cls='')=>`<article class="d-panel ${cls}"><header><b>${e(t)}</b>${sub}</header><div class="d-body">${c}</div>${foot?'<footer>'+foot+'</footer>':''}</article>`;
  const table=(h,b)=>`<table><thead><tr>${h.map(t=>'<th>'+t+'</th>').join('')}</tr></thead><tbody>${b}</tbody></table>`;
  const pct=(n,m)=>Math.min(100,Math.max(0,(+n||0)/Math.max(m,.01)*100));
  const bar=(v,m,alt=0)=>`<span class="d-bar"><i style="width:${pct(v,m)}%"></i><i style="width:${pct(alt,m)}%"></i></span>`;
  const data=new Map();
  function state(d){
    const key=JSON.stringify([d.career,d.club,d.season]);
    if(!data.has(key)){data.clear();data.set(key,{col:0,pos:'',team:'',query:'',page:0,sort:null,pick:null,year:'',club:d.club||''})}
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
  function insights(d){
    const all=d._tableOld?[]:list(d.table).filter(r=>r.team), me=all.find(r=>r.mine), up=all.filter(r=>/^(up|champion)$/.test(r.zone)).at(-1);
    const race=all.slice(0,6);
    if(me && !race.includes(me))race[5]=me;
    const values=race.filter(r=>ok(r.points)).map(r=>+r.points), low=Math.min(...values), high=Math.max(...values);
    const form=r=>String(r.form||'').slice(-5).replace(/[^WDL]/g,'').split('').map(x=>`<i class="d-${x}">${({W:'승',D:'무',L:'패'})[x]}</i>`).join('');
    const league=panel(up && up.zone==='up'?'승격 경쟁':'리그 순위',label(d.division||''),
      race.length?table(['순위','구단','경기','득실차','승점 비교','승점','최근 5경기'],race.map(r=>`<tr class="${r.mine?'mine':''}"><td>${e(r.pos)}</td><td>${club(r)}</td><td>${e(r.played)}</td><td>${e(r.gd)}</td><td>${ok(r.points)?bar(r.points-low+1,high-low+1):'—'}</td><td><b>${e(r.points)}</b></td><td>${form(r)}</td></tr>`).join('')):hint('순위표 수집 대기'),
      label(me&&up&&ok(me.points)&&ok(up.points)?up.pos+'위와 승점 차 '+Math.abs(up.points-me.points)+'점':'시즌 순위표')+go('records','팀 기록'),'race');
    const top=totals(d).slice(0,6);
    const goals=panel('공격 포인트','<span class="d-key">득점　<strong>도움</strong></span>',
      top.length?table(['선수','골 + 도움','골','도움','합계'],top.map(p=>`<tr data-pid="${e(p.name)}" ${p.id?'data-puid="'+e(p.id)+'"':''}><td><button type="button" aria-label="${e(p.name)} 선수 정보">${name(p)}</button></td><td>${bar(p.goals,top[0].sum,p.assists)}</td><td>${e(p.goals)}</td><td>${e(p.assists)}</td><td><b>${p.sum}</b></td></tr>`).join('')):hint('공격 기록 대기'),label(d.club+' · 전체 대회')+go('stats','선수 지표'),'attack');
    const cats=categories(d),c=cats.find(x=>x.title==='평균 평점')||cats[0], rows=list(c?.rows).slice(0,5);
    const leader=panel('리그 TOP',label(c?.title||''),rows.length?table(['순위','선수','구단',e(c.title)],rows.map((r,i)=>`<tr class="${r.mine?'mine':''}"><td>${i+1}</td><td>${name(r)}</td><td>${club(r)}</td><td><b>${e(r.text??r.value)}</b></td></tr>`).join('')):hint('현재 구단의 리그 순위를 아직 읽지 못했습니다.'),label(c?'상위 '+rows.length+'명 중 우리 팀 '+rows.filter(r=>r.mine).length+'명':'구단이 일치하는 자료만 표시')+go('leaders','리그 TOP'),'d-top');
    return `<div class="d-title"><h2>시즌 분석</h2>${label(d.season||'')}${label(d.division||'')}${go('lab','데이터 랩')}${label(d.gameDate||'')}</div><div class="d-grid">${league+goals+recent(d)+leader}</div>`;
  }
  const select=(k,title,opts,v)=>`<select aria-label="${e(title)}" data-dset="${k}">${opts.map(([a,t])=>`<option value="${e(a)}" ${String(a)===String(v)?'selected':''}>${e(t)}</option>`).join('')}</select>`;
  const options=(arr,title)=>[['',title],...Array.from(new Set(arr.filter(Boolean))).map(t=>[t,t])];
  function leaders(d,q) {
    const cats=categories(d);if(!cats.length)return '<div class="d-title"><h2>리그 TOP</h2>'+go('stats','우리 팀 선수')+'</div>'+panel('리그 개인 기록','',hint('현재 구단과 일치하는 리그 순위가 없습니다. 기록이 들어오면 지표별 순위가 표시됩니다.'),go('insights','분석실'));
    const ci=+q.col<cats.length?+q.col:0, c=cats[ci], index=new Map();
    // Some imports recycle an id across different names. Require both team and name, even with an id.
    function key(r){return JSON.stringify([r.id||'',r.name,r.team])}
    cats.forEach((x,j)=>list(x.rows).forEach(r=>{
      const k=key(r);if(!index.has(k))index.set(k,[]);
      const v=index.get(k);v[j]=v[j]===undefined?r:null;
    }));
    const squad=list(d.squad);
    const all=list(c.rows).map((r,i)=>{
      const p=r.mine && squad.find(p=>p.id && p.id===r.id && p.name===r.name);
      const vs=(index.get(key(r))||[]).slice();vs[ci]=r;
      const pos=r.pos||p?.pos;
      return {...r,pos:pos?Y.fm642(pos):'',rank:i+1,vs};
    });
    let rows=all.filter(r=>(!q.team || q.team===r.team) && (!q.pos || q.pos===r.pos) && (!q.query || String(r.name).toLowerCase().includes(q.query.toLowerCase())));
    const cols=['rank','name','team','pos',...cats.map((_,j)=>String(j))];
    const read=(r,k)=>cols.slice(0,4).includes(k)?(k==='pos' && r.pos?Y.fmRank642(r.pos):r[k]):val(r.vs[k]?.value);
    if(q.sort!=null)rows.sort((a,b)=>{
      const x=read(a,q.sort),y=read(b,q.sort);
      if(x==null || x==='')return y==null||y===''?0:1;
      if(y==null || y==='')return -1;
      return q.dir*(typeof x==='number'?x-y:String(x).localeCompare(String(y),'ko'));
    });
    const page=Math.min(Math.max(+q.page,0),Math.max(0,Math.ceil(rows.length/10)-1)), shown=rows.slice(page*10,page*10+10);
    const ctrl=`<div class="d-title"><h2>리그 TOP</h2>${select('col','순위 지표',cats.map((x,j)=>[j,x.title]),ci)}${select('pos','포지션',options(all.map(r=>r.pos),'전체 포지션'),q.pos)}${select('team','구단',options(all.map(r=>r.team),'구단 전체'),q.team)}<input type="search" aria-label="선수 찾기" placeholder="선수 찾기" value="${e(q.query)}">${go('stats','우리 팀 선수')}${label('선수 '+rows.length+'명')}</div>`;
    const head=['순위','선수','구단','포지션',...cats.map(x=>x.title)].map((t,j)=>`<button data-dsort="${cols[j]}">${e(t)}${cols[j]===q.sort?(q.dir===-1?' ↓':' ↑'):''}</button>`);
    const pick=shown.find(r=>r.rank===q.pick)||shown.find(r=>r.mine)||shown[0];
    const body=shown.map(r=>`<tr class="${r===pick?'mine':''}" data-pick="${r.rank}"><td>${r.rank}</td><td><button data-pick="${r.rank}">${name(r)}</button></td><td>${club(r)}</td><td>${e(r.pos||'—')}</td>${cats.map((x,j)=>`<td class="${j===ci?'d-key':''}">${e(r.vs[j]?.text??r.vs[j]?.value)}</td>`).join('')}</tr>`).join('');
    const step=(n,t,off)=>`<button data-dpage="${n}" ${off?'disabled':''}>${t}</button>`;
    const rank=panel('선수 순위',label((d.division||'리그')+' · 리그 경기만'),shown.length?table(head,body):hint('조건에 맞는 선수가 없습니다.'),label('— 해당 지표의 순위 자료 없음')+`<span>${step(page-1,'이전',!page)} ${page+1} / ${Math.max(1,Math.ceil(rows.length/10))} ${step(page+1,'다음',(page+1)*10>=rows.length)}</span>`,'d-rank');
    if(!pick)return ctrl+rank;
    const max=Math.max(.01,...shown.map(r=>+r.value||0));
    const dist=panel(c.title+' 분포',label('현재 페이지'),`<div class="d-chart">${shown.map(r=>`<div><i class="${r===pick?'gold':''}" style="height:${pct(r.value,max)}%"><b>${e(r.text??r.value)}</b></i>${label(r.rank+'위')}</div>`).join('')}</div>`);
    const gj=cats.findIndex(x=>/^(골|득점)$/.test(x.title)),xj=cats.findIndex(x=>/기대 득점|^xG$/i.test(x.title));
    const both=shown.filter(r=>ok(r.vs[gj]?.value)&&ok(r.vs[xj]?.value)).slice(0,5);
    const peak=Math.max(1,...both.flatMap(r=>[+r.vs[gj].value,+r.vs[xj].value]));
    const duo=r=>'<span class="d-duo"><i style="width:'+pct(r.vs[gj].value,peak)+'%"></i><b style="left:'+pct(r.vs[xj].value,peak)+'%"></b></span>';
    const comp=panel(both.length?'득점과 기대 득점':'우리 팀 선수',label(both.length?'골 / xG':c.title),
      (both.length?both:all.filter(r=>r.mine).slice(0,5)).map(r=>`<p class="d-item">${label(r.name)}${both.length?duo(r):bar(r.value,max)}<b>${both.length?e(r.vs[gj].text||r.vs[gj].value)+' / '+e(r.vs[xj].text||r.vs[xj].value):e(r.text??r.value)}</b></p>`).join('')||hint('해당 순위에 우리 팀 선수가 없습니다.'));
    const first=all[0], detail=panel(pick.mine?'우리 팀 선수':'선수 비교',label(pick.rank+'위'),`<div class="d-item">${name(pick)}<strong>${e(pick.text??pick.value)}</strong></div>${club(pick)}<p class="d-item">1위와 차이<b>${ok(pick.value)&&ok(first.value)?(+pick.value-first.value).toFixed(2):'—'}</b></p>`+cats.map((x,j)=>j!==ci&&pick.vs[j]?`<p class="d-item">${e(x.title)}<b>${e(pick.vs[j].text??pick.vs[j].value)}</b></p>`:'').filter(Boolean).slice(0,2).join(''));
    return ctrl+rank+'<div class="d-three">'+dist+comp+detail+'</div>';
  }

  function lobby(d,q){
    const career=d.career||d.club||'', snapshots=['rvsnaps','reviews'].flatMap(k=>list(Y.loadJson('yagobi.'+k+'.'+career,[]))).filter(x=>x.id && (x.d||x.html));
    const rows=[{season:d.season,club:d.club,division:d.division,position:d.status?.position?d.status.position+'위':'—',outcome:d.seasonComplete?'종료':'진행 중',live:true},
      ...list(d.careerSeasons).filter(r=>!r.current && (r.season!==d.season || r.club && r.club!==d.club))];
    snapshots.forEach(x=>{if(!rows.some(r=>r.season===x.season && (r.club||d.club)===(x.club||d.club)))rows.push(x)});
    const history=rows.filter(r=>(!q.club || (r.club||d.club)===q.club) && (!q.year || r.season===q.year)).sort((a,b)=>String(b.season).localeCompare(String(a.season)));
    const winner=r=>!!r.trophies || /(^|[\s·,])우승(?:$|[\s·,])/.test(r.outcome||'');
    const won=history.filter(winner), feature=won[0]||history[0];
    const review=(r,t)=>{
      const snap=snapshots.find(x=>x.season===r.season && (x.club||d.club)===(r.club||d.club));
      const id=r.live?'live':snap?.id||'past|'+(r.club||'')+'|'+r.season;
      return `<button data-book="${e(id)}">${e(t)} ›</button>`;
    };
    const ctrl=`<div class="d-title"><h2>구단 연감</h2>${select('club','구단',options(rows.map(r=>r.club||d.club),'전체 구단'),q.club)}${select('year','시즌',options(rows.filter(r=>!q.club||(r.club||d.club)===q.club).map(r=>r.season),'전체 시즌'),q.year)}<button data-archive>커리어 전체 보기 ›</button>${label(d.gameDate||'')}</div>`;
    if(!feature)return ctrl+hint('해당 구단과 시즌의 기록이 없습니다.');
    const cup=`<svg class="d-cup" viewBox="0 0 160 165" aria-hidden="true"><defs><linearGradient id="dMetal"><stop stop-color="#9d6125"/><stop offset=".36" stop-color="#fff1a3"/><stop offset=".67" stop-color="#e3af46"/><stop offset="1" stop-color="#7b3815"/></linearGradient></defs><g stroke="url(#dMetal)" stroke-width="8" fill="none"><path d="M42 36H16Q19 87 59 84M119 36H144Q141 87 101 84"/></g><path fill="url(#dMetal)" d="M33 20H127C125 69 108 94 87 99V115L106 130H54L73 115V99Q37 87 33 20M31 12H129V18H31ZM47 134H113V148H47Z"/><path fill="#100f14" d="M37 148H123L130 157H30Z"/></svg>`;
    const hero=`<article class="d-panel d-hero"><div>${label((won.length?'다시 보는 우승　':'시즌 기록　')+(feature.season||''))}<h2>${e(feature.trophies||feature.division||feature.club)}</h2>${label([feature.club,feature.position,feature.outcome].filter(Boolean).join(' · '))}${review(feature,'결산 열기')} ${go('trophy@room','트로피룸')}</div>${won.length?cup:img({team:feature.club,logo:feature.logo})}</article>`;
    const chapters=Y.reviewChapters(d), same=Y.state.rvCareer===career, idx=Math.max(0,chapters.findIndex(x=>same && x.key===Y.state.rvPage)), top=totals(d)[0];
    const resume=panel('이어서 읽기',label(same&&Y.state.rvSeason&&Y.state.rvSeason!=='live'?'보관 결산':d.season),`<h2>${e(chapters[idx]?.title||'시즌 결산')}　${idx+1} / 8</h2>${bar(idx+1,8)}<p class="d-item">이번 시즌 공격 포인트　${top?label(top.name)+'<b>'+top.sum+'</b>':'—'}</p>`,label('다음 쪽　'+(chapters[idx+1]?.title||'마지막 쪽'))+`<button data-book="${e(same && Y.state.rvSeason || 'live')}" data-ch="${e(chapters[idx]?.key||'home')}">계속 읽기 ›</button>`);
    const year=panel('시즌별 발자취',label('최근 시즌부터'),history.length?table(['시즌','대회','순위','결과','보기'],history.map(r=>`<tr><td>${e(r.season)}</td><td>${label(r.division||r.club)}</td><td><b>${e(r.position||r.pos)}</b></td><td>${label(r.outcome||'—')}</td><td>${review(r,r.live&&!d.seasonComplete?'중간 결산':'결산')}</td></tr>`).join('')):hint('해당 구단과 시즌의 기록이 없습니다.'),label('구단 연감 기준')+go('trophy','커리어'),'d-year');
    const hall=panel('수상 · 명예의 전당',label('우승한 시즌 '+won.length+'개'),history.filter(r=>winner(r)||/승격/.test(r.outcome)).slice(0,3).map(r=>`<p class="d-item">${e(r.season)}${label(r.trophies||r.division)}${label(r.outcome)}</p>`).join('')+(history.some(r=>r.live)?list(d.awards).slice(-2).map(a=>`<p class="d-item">${label(a.name)}${label(a.winner)}</p>`).join(''):'')||hint('해당 시즌 수상 기록 대기'),go('trophy@legend','레전드관')+go('trophy@room','수상 기록'),'d-hall');
    const recent=panel('최근 경기',label(d.club),
      results(d).slice(0,3).map(g=>{
        const date=String(g.date).slice(0,10);
        const row=e(date.slice(5).replace('-','.'))+club({...g,team:g.opp})+`<strong>${e(g.gf)} – ${e(g.ga)}</strong>`;
        if(g.home==null)return `<p class="d-item">${row}</p>`;
        const id=[date,g.home?d.club:g.opp,g.home?g.opp:d.club].join('|');
        return `<button type="button" class="d-item" data-mcsel="${e(id)}" title="${e(date)} 경기 분석">${row}</button>`;
      }).join('')||hint('첫 경기 대기'),
      label('현재 구단')+go('diary','다이어리'),'d-recent');
    return ctrl+'<div class="d-grid archive">'+hero+resume+year+hall+recent+'</div>';
  }
  function render(view,d){
    const root=document.getElementById('view-'+view), q=state(d);
    if(!root)return;
    function draw(){
      // A live refresh must not discard an IME composition or move the search caret.
      const input=root.querySelector('.d642 input:focus');
      if(input && root._d642Ime===input && root._d642State===q)return;
      const caret=input && root._d642State===q && [input.selectionStart,input.selectionEnd,input.selectionDirection];
      root.innerHTML='<div class="d642">'+({lobby,leaders,insights})[view](d,q)+'</div>';
      root._d642State=q;
      root._d642Ime=null;
      const next=caret && root.querySelector('.d642 input');
      if(next){next.focus({preventScroll:true});next.setSelectionRange(...caret)}
      root._lbH=null;
    }
    draw();
    root.onchange=ev=>{
      const k=ev.target.dataset.dset;if(!k)return;
      q[k]=ev.target.value;q.page=0;q.pick=null;
      if(k==='club')q.year='';
      if(k==='col'){q.team=q.pos='';q.sort=null}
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
      const b=ev.target.closest('[data-dsort],[data-dpage],[data-pick],[data-book],[data-archive]');
      if(!b)return;
      const a=b.dataset;
      if(a.book)return Y.reviewOpen(a.ch||'home',a.book);
      if(a.archive!=null)return Y.loadMod('lobby',()=>{
        if(Y.state.view!==view)return;
        Y.mods.lobby.paint(d);
        const back=document.createElement('button');back.className='d642-back';back.type='button';back.textContent='‹ 구단 연감';back.onclick=draw;root.prepend(back);
      });
      const panel=root.querySelector('.d-rank .d-body'), left=panel?.scrollLeft, top=panel?.scrollTop;
      if(a.dsort!=null){
        if(q.sort!==a.dsort){q.sort=a.dsort;q.dir=-1}
        else if(q.dir===-1)q.dir=1;
        else q.sort=null;
        q.page=0;
      }else if(a.dpage!=null)q.page=+a.dpage;
      else q.pick=+a.pick;
      draw();
      const next=root.querySelector('.d-rank .d-body');
      if(next && a.dpage==null){
        next.scrollLeft=left||0;
        if(a.pick!=null)next.scrollTop=top||0;
        const key=a.dsort!=null?'dsort':'pick';
        const target=Array.from(next.querySelectorAll('button')).find(b=>b.dataset[key]===a[key]);
        target?.focus({preventScroll:true});
      }
    };
  }
  Y.mods.data642={render};
})(window.YG);
