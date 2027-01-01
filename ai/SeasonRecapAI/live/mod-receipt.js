// Reconcile the full league schedule before printing. Never infer deductions from a gap.
(function(){
  'use strict';
  const Y=window.YG, E=Y.esc, day=x=>String(x||'').slice(0,10),clean=x=>Y.cleanName(x||'');
  const pts=(a,b)=>a>b?3:a===b?1:0, result=(a,b)=>a>b?'W':a===b?'D':'L';
  function schedule(S) {
    const f=(S.fixtures||[]).filter(g=>g?.l && g.d && /^[WDL]$/.test(g.r));
    if(f.length===+S.table?.find(t=>t.mine)?.played)return f;
    const fallback=Y.receiptGames?.(S)||[];
    return fallback.length>f.length?fallback:f;
  }
  function timed(m,g) {
    if(!m || m.hs==null || m.as==null || !Array.isArray(m.ev))return null;
    const h=g.h, a=+(h?m.hs:m.as), b=+(h?m.as:m.hs);
    if(a!==+g.gf || b!==+g.ga)return null;
    const L=[];
    for(const v of m.ev) {
      if(!v || (v.k!=='goal' && v.k!=='og') || v.void || v.cancelled || v.so || v.shootout)continue;
      const z=/^(\d{1,3})(?:\s*\+\s*(\d+))?['′]?$/.exec(String(v.tx||v.t||'').trim());
      if(!z || !+z[1] || v.home==null)return null;
      L.push({t:+z[1],add:+z[2]||0,us:!!v.home===h});
    }
    if(L.length!==a+b || L.filter(v=>v.us).length!==a)return null;
    return L.sort((a,b)=>a.t-b.t||a.add-b.add);
  }
  // Compare all wins on the same wage basis, using only players still known at review.
  function winCost(S,matches,fixtures) {
    const pay=new Map(), names=new Map();
    for(const p of S.squad||[]) {
      if(!p?.name)continue;
      const k=clean(p.name), wage=Number.isFinite(+p.wage) && +p.wage>0 ? +p.wage:0;
      if(+p.id>0)pay.set(String(p.id),pay.has(String(p.id))?0:wage);
      names.set(k,names.has(k)?0:wage);
    }
    if(!names.size)return '';
    let maximum=0, at='';
    for(const g of fixtures)if(g.r==='W'){
      const o=clean(g.o), dt=day(g.d), m=matches.get([dt,g.h,o].join('|'));
      if(!m || m.hs==null || m.as==null || +(g.h?m.hs:m.as)!==+g.gf || +(g.h?m.as:m.hs)!==+g.ga)return '';
      const xi=(g.h?m.hMen:m.aMen)?.slice(0,11);
      if(xi?.length!==11)return '';
      let cost=0;
      const seen=new Set();
      for(const p of xi){
        if(!p?.name || p.on>0 || p._cameOn)return '';
        const id=+p.id>0 && pay.size?String(p.id):'';
        const k=id||clean(p.name), amount=id?pay.get(id):names.get(k);
        if(!(amount>0) || seen.has(k))return '';
        seen.add(k);cost+=amount;
      }
      if(cost>maximum){maximum=cost;at=dt.slice(5).replace('-','/')+' '+o+'전';}
    }
    return maximum?at+' · '+(Y.money?Y.money(maximum,S):'£'+Math.round(maximum).toLocaleString('ko-KR')):'';
  }
  function calc(S,list) {
    if(!S || !Y.reviewFinal(S))return null;
    const me=S.table?.find(x=>x?.mine);
    if(!me || !(me.played>0) || me.points==null || me.points==='' || !Number.isInteger(+me.points) ||
       (S.status?.played!=null && +S.status.played!==+me.played))return null;
    const fixtures=schedule(S).slice().sort((a,b)=>day(a.d).localeCompare(day(b.d)));
    if(fixtures.length!==+me.played)return null;
    const matches=new Map(), opponents=new Map(), dates=new Set();
    for(const r of list||[]) {
      if(!r?.date||Y.isFriendlyComp(r.comp)||r.season && S.season && r.season!==S.season)continue;
      const h=r.mineHome??(r.home===S.club);
      if(clean(h?r.home:r.away)!==clean(S.club))continue;
      matches.set([day(r.date),!!h,clean(h?r.away:r.home)].join('|'),r);
    }
    const z={home:0,away:0,draw:0,loss:0,points:+me.points,lateFor:0,lateAgainst:0,gain:0,drop:0,covered:0,results:'',deduction:0};
    let gf=0,ga=0,latest=0;
    for(const g of fixtures) {
      const dt=day(g.d),o=clean(g.o);
      if(dates.has(dt) || !o || typeof g.h!=='boolean' || g.gf==null || g.ga==null ||
         !Number.isInteger(+g.gf) || !Number.isInteger(+g.ga) || +g.gf<0 || +g.ga<0 ||
         result(+g.gf,+g.ga)!==g.r || S.gameDate && dt>day(S.gameDate))return null;
      dates.add(dt);gf+=+g.gf;ga+=+g.ga;
      z.results+=g.r;z[g.r==='W'?(g.h?'home':'away'):g.r==='D'?'draw':'loss']++;
      const p=pts(+g.gf,+g.ga);opponents.set(o,(opponents.get(o)||0)+p);
      const ev=timed(matches.get([dt,g.h,o].join('|')),g);if(!ev)continue;
      z.covered++;
      let a=0,b=0,before=1,win=null;
      for(const v of ev) {
        if(v.us)a++;else b++;
        if(v.t<85)before=pts(a,b);
        else z[v.us?'lateFor':'lateAgainst']++;
        if(v.us && a===b+1)win=v;
      }
      if(p>before)z.gain+=p-before;else z.drop+=before-p;
      if(p===3 && win && win.t*100+win.add>latest){
        latest=win.t*100+win.add;
        z.decisive=o+'전 '+win.t+(win.add?'+'+win.add:'')+'분';
      }
    }
    if([['won',z.home+z.away],['drawn',z.draw],['lost',z.loss],['gf',gf],['ga',ga]].some(([k,n])=>me[k]!=null && +me[k]!==n))return null;
    const diff=(z.home+z.away)*3+z.draw-z.points;
    if(diff && (diff<0 || +me.deduction!==diff))return null;
    z.deduction=diff;
    z.expensive=winCost(S,matches,fixtures);
    const best=Math.max(...opponents.values());
    z.best=best?[...opponents].filter(([,p])=>p===best).map(([o])=>o).join(', ')+' · '+best+'점':'';
    z.none=[...opponents].filter(([,p])=>!p).map(([o])=>o).join(', ');
    return z;
  }
  function html(S) {
    if(!Y.reviewFinal(S))return '';
    const z=calc(S,Y.mcStore(S)?.list)||S._receipt, me=S.table?.find(t=>t.mine);
    if(!z || !me || me.points==null || z.points!==+me.points || z.results.length!==+me.played)return '';
    const row=(t,n,m)=>'<div style="display:grid;grid-template-columns:1fr 6em 3em;align-items:center;padding:7px 0"><span>'+t+'</span><span>'+n+' × '+m+'</span><b style="text-align:right">'+n*m+'</b></div>';
    const line=(t,v)=>v?'<div style="display:flex;gap:14px;flex-wrap:wrap;justify-content:space-between;padding:11px 0;border-bottom:1px solid #8296ad44"><span>'+t+'</span><b>'+E(v)+'</b></div>':'';
    const barcode=[...z.results].map((r,i)=>'<rect data-result="'+r+'" x="'+(i*7+1)+'" y="0" width="'+({W:5,D:2.5,L:1.2})[r]+'" height="44" fill="#201f1b"/>').join('');
    return '<section class="da-box" data-yg-extra="receipt" style="grid-column:1/-1;min-width:0"><header><b>승점 영수증</b></header>'+
      '<div class="da-in" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,324px),1fr));gap:26px;align-items:center;padding:20px;line-height:1.5;font-size:15px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere">'+
      '<div style="color:#211f19;background:#f7f3e9;padding:24px;box-shadow:0 6px 16px #0001;border-radius:3px"><div style="font-size:21px;font-weight:900;text-align:center">'+E(S.club)+' 승점 영수증</div><div style="text-align:center;margin:6px 0 12px">'+E(S.season)+' · '+E(S.division)+' · '+z.results.length+'경기</div>'+
      '<div style="border-block:2px dashed #908a7b;padding:6px 0">'+row('홈에서 이김',z.home,3)+row('원정에서 이김',z.away,3)+row('비김',z.draw,1)+row('짐',z.loss,0)+
      (z.deduction?line('리그 승점 삭감','−'+z.deduction):'')+'</div><div style="display:flex;align-items:center;justify-content:space-between;margin:10px 0;font-weight:800;font-size:20px">받은 승점<b style="font-size:32px">'+z.points+'점</b></div>'+
      '<svg viewBox="0 0 '+z.results.length*7+' 44" preserveAspectRatio="none" style="display:block;width:100%;height:48px" aria-label="리그 경기 결과">'+barcode+'</svg><div style="text-align:center;font-size:13px;margin-top:10px">왼쪽부터 경기 순서예요. 굵은 줄은 이긴 경기예요.</div></div>'+
      '<div><strong style="font-size:22px">'+(z.covered?'85분부터 달라진 승점':'이 승점의 뒷이야기')+'</strong>'+(z.covered?'<p style="margin:8px 0 16px">골 시간을 확인할 수 있는 '+z.covered+'경기로 셌어요.</p>':'')+
      (z.covered?line('막판 득점과 실점',z.lateFor+'골 · '+z.lateAgainst+'실점')+line('더 받은 승점',(z.gain?'+':'')+z.gain+'점')+line('놓친 승점',(z.drop?'−':'')+z.drop+'점'):'')+
      (z.expensive?line('가장 비싼 1승',z.expensive)+'<div style="font-size:13px;opacity:.84;margin-top:6px">시즌 말 주급으로 선발 11명의 합계를 비교했어요.</div>':'')+
      line('가장 늦은 결승골',z.decisive)+line('승점을 가장 많이 준 상대',z.best)+line('한 점도 못 받은 상대',z.none)+'</div></div></section>';
  }
  Y.mods.receipt={calc,html};
})();
