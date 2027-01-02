// Read this chapter's season, even when the live club or year has changed.
(function () {
  'use strict';
  const Y=window.YG, X=Y.xb, W=Y.wr, esc=Y.esc;
  const name=t=>X.cleanName(t.player || t.name || '');
  const same=(p,t)=>p.id!=null && t.id!=null ? String(p.id)===String(t.id) : name(t)===name(p);
  // As in the existing transfer ledger, December through April is the winter period.
  const isSummer=d=>{const m=+d.slice(5,7);return m>=5 && m<12;};
  const num=n=>Number.isFinite(n) && n>=0;
  const fmt=n=>num(n)?n.toLocaleString('ko-KR'):'기록 없음';
  const pct=(v,n)=>n>0?Math.round(100*v/n)+'%':'';
  const arrivals=S=>S.market?.seasonAll?.arrivals || S.market?.arrivals || [];
  const youth=t=>t.youth || t.promoted || t.academy || t.loanReturn || t.promotion;
  const when=d=>/^\d{4}-\d{2}-\d{2}$/.test(d) && Number.isFinite(Date.parse(d));

  function season(S) {
    const year=parseInt(S.season,10), two=/\//.test(S.season);
    if (!year || !S.club || !when(S.gameDate)) return;
    // A summer signing can precede the season label by a month.
    const start=year+(two?'-06-01':'-01-01'), end=(year+1)+start.slice(4);
    const here=d=>when(d) && start<=d && d<end && d<=S.gameDate;
    const windows=Object.values(W.saved(S)||{}).filter(r=>r && r.club===S.club &&
      when(r.to) && r.to<=S.gameDate && (!r.closedAt || r.closedAt<=S.gameDate))
      .sort((a,b)=>b.to.localeCompare(a.to));
    const squad=(S.squad||[]).filter(p=>p?.name && !p.loanedOut);
    if (!squad.length) return;
    const deals=[], chosen=new Map();
    const add=t=>{
      if (!t?.player || !here(t.date) || youth(t) || t.club===S.club || /^(?:유스 승격|내부 승격)$/.test(t.fee || '')) return;
      if (deals.some(x=>same(x,t) && x.date===t.date)) return;
      deals.push(t);
    };
    arrivals(S).forEach(add);
    for (const r of windows) if (here(r.to)) for (const b of r.buys||[])
      add({...b,player:b.name,free:b.key==='free',loan:b.key==='loan'});
    if (two) {
      const prev=(X.snaps(S)||[]).find(x=>x.club===S.club && parseInt(x.season,10)===year-1 && x.d?.club===S.club);
      if (prev) for (const t of arrivals(prev.d)) if (t?.date?.startsWith(year+'-06-')) add(t);
    }
    // Count a player once. A loan followed by a permanent transfer keeps the arrival season.
    for (const t of deals.sort((a,b)=>a.date.localeCompare(b.date))) {
      const match=squad.filter(p=>same(p,t));
      const p=(t.id!=null && match.find(q=>q.id!=null)) || (match.length===1?match[0]:null);
      if (!p || chosen.has(p) || p.promoted || p.academyPromotion) continue;
      chosen.set(p,{p,summer:isSummer(t.date),loan:!!(t.loan || p.loanedIn)});
    }
    if (!chosen.size) return;
    const players=[...chosen.values()], summer=players.filter(x=>x.summer).map(x=>x.p), winter=players.filter(x=>!x.summer).map(x=>x.p);
    const stats=[['minutes','출전 시간','분'],['goals','골','골'],['assists','도움','도움']].map(([k,label,unit])=>{
      const sum=L=>L.reduce((n,p)=>n+p[k],0);
      if (!squad.every(p=>num(p[k]))) return {label};
      const a=sum(summer), b=sum(winter);
      return {label,unit,a,b,total:sum(squad),fresh:a+b};
    });
    const ga=p=>num(p.goals) && num(p.assists)?p.goals+p.assists:-1;
    const top=players.filter(({p})=>p.minutes>0 || ga(p)>0)
      .sort((a,b)=>ga(b.p)-ga(a.p) || (b.p.minutes||0)-(a.p.minutes||0)).slice(0,4);
    const recent=windows.slice(0,4);
    let records=[];
    if (recent.length>1) {
      const ratings=X.gradeSignings({...S,squad,market:{...S.market,arrivals:deals}});
      records=recent.map(r=>compare(S,r,here,ratings));
    }
    return {stats,summer:summer.length,winter:winter.length,loans:players.filter(x=>x.loan).length,top,records};
  }

  function compare(S,r,here,ratings) {
    const buys=r.buys||[], sells=r.sells||[];
    const check=n=>r.chk?.[n]?.at<=S.gameDate?r.chk[n]:null;
    const initial=check(0)?.grade || r.grade?.[0];
    const point=check(90)||check(30);
    // Use the selected season's final squad only for its own signings. Older windows keep their last saved reading.
    const form=buys.map((b,i)=>{
      const x=here(b.date) && ratings.find(v=>v.t.date===b.date && same(v.t,b) && v.p?.apps>=4);
      return x || point?.buys?.[i];
    });
    const judged=form.filter(x=>x?.score!=null);
    const hits=judged.filter(x=>X.band[x.key]==='ok').length;
    let current=point?.grade;
    if (here(r.to) && form.some((x,i)=>x?.score!=null && W.BUY_V[buys[i].key]?.[2]!=null)
        && buys.every(b=>W.BUY_V[b.key]) && sells.every(t=>W.SELL_V[t.key])) current=W.grade(buys,sells,form)[0];
    return {r,initial,current,hits,count:buys.length,known:judged.length};
  }

  function bar({label,unit,a,b,total,fresh}) {
    const heading='<div class="mwym-bar"><div class="mwym-line"><b>'+label+'</b>';
    if (!total) return heading+'<span>'+(total===0?'팀 기록 0'+unit:'기록 부족')+'</span></div></div>';
    const part=(kind,v)=>'<i class="mwym-'+kind+'" style="width:'+100*v/total+'%"></i>';
    return heading+'<span>여름 '+fmt(a)+unit+'　겨울 '+fmt(b)+unit+'</span><strong>'+pct(fresh,total)+'</strong></div>'+
      '<div class="mwym-track" aria-hidden="true">'+part('summer',a)+part('winter',b)+'</div></div>';
  }
  function person({p,summer,loan}) {
    const label=(summer?'여름':'겨울')+(loan?' 임대':'');
    const value=(n,u)=>num(n)?fmt(n)+u:'기록 없음';
    return '<div class="mwym-person"><span class="mwym-who">'+W.face(p.id,p.name,'face')+'<span><b>'+esc(p.name)+'</b> <small>'+label+'</small></span></span><span>'+value(p.minutes,'분')+
      '</span><b>'+value(p.goals,'골')+'</b><b>'+value(p.assists,'도움')+'</b></div>';
  }
  function history(S,records) {
    if (!records.length) return '';
    const max=Math.max(1,...records.flatMap(({r})=>[r.spent,r.got]).filter(num));
    const money=(v,kind)=>num(v)?'<span class="mwym-cash">'+esc(X.moneyRaw(S,v))+
      '<i aria-hidden="true" class="mwym-'+kind+'" style="width:'+100*v/max+'%"></i></span>':'<span>기록 없음</span>';
    const grade=v=>esc(v && v!=='?'?v:'보류');
    const rows=records.map(({r,initial,current,hits,known,count})=>{
      const played=!count?'영입 없음':!known?'기록 없음':hits+'명 / '+known+'명';
      const latest=current?grade(current):!count?grade(initial):'보류';
      return '<div class="mwym-row mwym-window"><b>'+esc(r.name||r.to)+'</b>'+money(r.spent,'paid')+money(r.got,'got')+
        '<span>'+played+'</span><b>'+grade(initial)+'</b><b>'+latest+'</b></div>';
    }).join('');
    return '<div class="mwym-windows"><strong>최근 이적시장 '+records.length+'번</strong>'+
      '<div class="mwym-row mwym-label"><span>이적시장</span><span>쓴 돈</span><span>번 돈</span><span>활약한 영입</span><span>마감</span><span>지금</span></div>'+rows+
      '<small>4경기 이상 뛴 뒤 평가가 남은 영입 중 잘한 선수를 셌어요. 지금 등급은 이번 시즌 결산 때까지 확인한 활약을 반영해요.</small></div>';
  }
  function html(S) {
    const a=season(S);
    if (!a) return '';
    const goals=a.stats[1], minutes=a.stats[0], main=goals.total>0?goals:minutes;
    const total=a.summer+a.winter;
    const title='새로 온 '+total+'명'+(main.total>0?'이 '+main.label+'의 '+pct(main.fresh,main.total)+(main===goals?'를 넣었어요':'를 맡았어요'):'의 기록이에요');
    const legend='<span><i class="mwym-summer"></i>여름 '+a.summer+'명</span><span><i class="mwym-winter"></i>겨울 '+a.winter+'명</span><span><i></i>기존 선수</span>';
    const top=a.top.length?'<div class="mwym-top"><strong>가장 많이 보탠 선수</strong><small>골과 도움을 더한 순서예요</small>'+
      a.top.map(person).join('')+'</div>':'';
    return '<section class="mwym" data-yg-extra="yearmoves"><style>'+css+'</style>'+
      '<div class="mwym-line mwym-title"><div><small>한 해 이적 결산'+(a.loans?' · 임대 '+a.loans+'명 포함':'')+'</small><div>'+title+'</div></div><div class="mwym-key">'+legend+'</div></div>'+
      '<div class="mwym-main"><div class="mwym-share">'+a.stats.map(bar).join('')+'</div>'+top+'</div>'+
      '<small>결산 때 선수단에 남은 선수 기준이에요. 시즌 중에 떠난 새 선수는 몫에서 빠져요.</small>'+
      history(S,a.records)+'</section>';
  }

  const css=`
.mwym[data-yg-extra]{--ym-bg:#1f2227;--ym-fg:#faf9f6;--ym-muted:#d0d4dc;--ym-edge:#444952;--ym-track:#515963;--ym-s:#f5bf57;--ym-w:#7dc2fb;--ym-good:#6fd8b2;--ym-out:#f79d86;container-type:inline-size;
grid-column:1/-1;min-width:0;width:100%;border-radius:14px;padding:18px 22px!important;text-align:left;background:var(--ym-bg)!important;color:var(--ym-fg)!important;border:1px solid var(--ym-edge);font-size:15px;line-height:1.45;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
html[data-theme=light] .mwym[data-yg-extra],:is(.l-clean,.l-note,.l-rise,.l-tile) .mwym[data-yg-extra]{--ym-bg:#fffefa;--ym-fg:#1f242c;--ym-muted:#474e59;--ym-edge:#d6d9dd;--ym-track:#e5e6e8;--ym-s:#b66a05;--ym-w:#2772ab;--ym-good:#208268;--ym-out:#b64d3b}
body:is(.kn-on,.gd-on,.sn-on,.st-on,.sc-on,.sa-on,.su-on,.wk-on,.sv-on,.wv-on,.eu-on,.sr-on,.zm-on,.hf-on,.gs-on) #view-review .yg-extras .mwym{--ym-bg:var(--panel);--ym-fg:var(--ink);--ym-muted:var(--muted);--ym-edge:var(--line);--ym-track:var(--line);--ym-s:var(--sp-gold);--ym-w:var(--sp-d)}
.mwym,.mwym *{box-sizing:border-box}
.mwym b,.mwym strong{color:inherit;font-size:inherit;font-weight:750}
.mwym small,.mwym-key,.mwym-label,.mwym-bar span{font-size:13px;color:var(--ym-muted);line-height:1.5}
.mwym small{display:block}
.mwym-line,.mwym-key,.mwym-key span{display:flex;align-items:center;flex-wrap:wrap;gap:8px}
.mwym-line{justify-content:space-between}
.mwym-title{font-size:21px;font-weight:800;border-bottom:1px solid var(--ym-edge);padding-bottom:13px}
.mwym-key{gap:14px;font-weight:600}
.mwym-key i,.mwym-track{background:var(--ym-track);border-radius:4px}
.mwym-key i{width:12px;height:12px;display:inline-block}
.mwym i.mwym-summer{background:var(--ym-s)}
.mwym i.mwym-winter{background:var(--ym-w)}
.mwym-main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,355px),1fr));gap:18px 32px;margin:14px 0 10px}
.mwym-share{display:grid;align-content:space-evenly;gap:11px}
.mwym-bar span{margin-left:auto}
.mwym-bar strong{font-size:19px;min-width:3em;text-align:right}
.mwym-track{display:flex;height:12px;overflow:hidden;margin-top:5px}
.mwym-top>small{display:inline;margin-left:10px}
.mwym-person{display:grid;grid-template-columns:minmax(0,1fr) 19% 13% 16%;text-align:right;align-items:center;gap:4px;border-top:1px solid var(--ym-edge);padding:5px 0}
.mwym-person:first-of-type{margin-top:7px}
.mwym-person>span:first-child{text-align:left}
.mwym-person small{display:inline-block}
.mwym-who{display:flex;align-items:center;gap:9px;min-width:0}
.mwym-who :is(.face,.initials){width:34px;height:34px;flex:none;border-radius:50%;object-fit:cover;overflow:hidden;display:grid;place-items:center}
.mwym-windows{border-top:1px solid var(--ym-edge);margin-top:14px;padding-top:14px}
.mwym-windows>strong{font-size:17px}
.mwym-row{display:grid;grid-template-columns:1.2fr 1.5fr 1.5fr 1.1fr .65fr .65fr;gap:15px;align-items:center;text-align:right;padding:9px 0;border-bottom:1px solid var(--ym-edge)}
.mwym-row>:first-child{text-align:left}
.mwym-row>:nth-last-child(-n+2){text-align:center}
.mwym-window>:last-child{font-size:17px}
.mwym-cash{position:relative;display:block;padding-bottom:6px}
.mwym-cash i{position:absolute;bottom:0;right:0;height:4px;border-radius:4px;background:var(--ym-out)}
.mwym-cash i.mwym-got{background:var(--ym-good)}
.mwym-windows>small{margin-top:9px}
@container (max-width:680px){.mwym-row{gap:6px;font-size:13px}.mwym-main{grid-template-columns:1fr}.mwym-person{font-size:14px}.mwym-key{gap:8px}}
`;
  Y.mods.yearmoves={html};
})();
