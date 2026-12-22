/* 데이터랩 > 리그 레이스. 읽어 온 순위표만 검사한다. */
(function(Y){
  'use strict';
  if(!Y||Y.mods.starlab)return;
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
  const num=x=>x.toLocaleString('ko-KR');
  const text=x=>typeof x==='string'&&x.trim().length>0&&x.trim()===x&&x.length<=160;
  const int=(n,max=10000)=>Number.isInteger(n)&&n>=0&&n<=max;
  const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
  const today=d=>String(d?.gameDate||'').slice(0,10);
  const active=d=>{
    const m=d?.liveMatch?.match;
    return !d||!!(m&&!m.done&&(m.live!==false||m.period||m.minute)&&!/^FullTime$/i.test(String(m.period||'')))||
      !!d.liveMatch?.scores?.some?.(s=>s?.mine&&s.live&&!s.done)||!!Y.matchOn?.()||document.body.classList.contains('hts-on');
  };
  function inspect(d){
    const rows=Array.isArray(d?.table)?d.table:[], s=d?.status||{}, n=rows.length;
    const bad=[], teams=new Set(), add=v=>{if(!bad.includes(v))bad.push(v);};
    const totals={played:0,won:0,drawn:0,lost:0,gf:0,ga:0};
    let mine=null, complete=!!n;
    if(Y.state.noClub||!text(d?.club)||d?.unemployed||d?.jobless||!text(d?.career))add('현재 소속 구단과 커리어를 확인할 수 없어요.');
    if(!text(d?.division)||!text(d?.season)||!date(today(d)))add('리그·시즌·기준일을 확인해 주세요.');
    if(d?._tableOld)add('저장된 순위표예요. 현재 리그 순위표가 필요해요.');
    if(!n)add('아직 순위표가 없어요.');
    else if(!int(s.size,128)||n<4||s.size!==n)add('리그 전체 구단 수와 순위표를 맞춰 볼 수 없어요.');
    for(const r of rows){
      if(!r||!text(r.team)||['__proto__','constructor','prototype'].includes(r.team)||teams.has(r.team)){
        complete=false;add('구단이 중복되거나 이름이 비어 있어요.');continue;
      }
      teams.add(r.team);
      if(r.mine===true){if(mine)add('우리 팀이 두 번 기록됐어요.');else mine=r;}
      if(r.season&&r.season!==d.season||r.division&&r.division!==d.division||r.stage&&rows[0]?.stage!==r.stage)
        add('다른 시즌·대회·단계의 행이 섞였어요.');
      if(!Object.keys(totals).every(k=>int(r[k],k==='gf'||k==='ga'?5000:300))){
        complete=false;add('경기 수·승무패·득실에 빠진 값이나 잘못된 숫자가 있어요.');continue;
      }
      for(const k of Object.keys(totals))totals[k]+=r[k];
      if(r.played!==r.won+r.drawn+r.lost)add('경기 수와 승·무·패 합계가 다른 팀이 있어요.');
      if(!r.played&&(r.gf||r.ga)||r.gf<r.won||r.ga<r.lost)add('팀별 득실과 승패가 맞지 않아요.');
    }
    if(n&&(!mine||mine.team!==d.club||s.played!=null&&s.played!==mine.played))add('우리 팀의 소속이나 경기 수가 순위표와 달라요.');
    if(complete){
      if(totals.gf!==totals.ga)add('리그 득점과 실점 합계가 '+num(Math.abs(totals.gf-totals.ga))+'골 차이 나요.');
      if(totals.won!==totals.lost)add('리그 승리와 패배 합계가 '+num(Math.abs(totals.won-totals.lost))+'회 차이 나요.');
      if(totals.played%2||totals.drawn%2)add('경기 수나 무승부 합계가 홀수예요.');
    }
    return {n,s,teams,mine,t:complete?totals:null,bad,ok:bad.length===0};
  }
  const styles=`
    .sllab{--sl-line:var(--line,#8395a747);--sl-t:var(--accent,#4b91af);container-type:inline-size;line-height:1.55;font-size:15px;overflow-wrap:anywhere;min-width:0}
    .sllab *{box-sizing:border-box;min-width:0}
    .sllab :is(p,button,small,label,summary){font-size:14.5px;line-height:1.55;color:inherit}
    .sllab .slhead,.sllab .slrow{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 18px}
    .sllab .slhead strong{font-size:18px}.sllab p{margin:8px 0 0}
    .sllab .slflag{padding:3px 10px;border-radius:7px;background:color-mix(in srgb,var(--sl-t) 12%,transparent);font-weight:700}
    .sllab .slhold{background:color-mix(in srgb,#df9536 15%,transparent)}
    .sllab .slchecks,.sllab .slodds{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px;margin:14px 0 8px}
    .sllab .slcell{background:color-mix(in srgb,currentColor 4%,transparent);padding:11px 14px;border-radius:10px}
    .sllab .slcell b{display:block;font-size:19px;font-variant-numeric:tabular-nums}
    .sllab .slnote{border-left:3px solid #d59334;padding-left:10px}
    .sllab .slodds{grid-template-columns:repeat(4,minmax(0,1fr))}
    .sllab .slodds .slcell:last-child{background:color-mix(in srgb,var(--sl-t) 13%,transparent)}
    .sllab .slbar{display:flex;gap:2px;height:12px;overflow:hidden;border-radius:var(--yg-r,5px);margin-bottom:14px}
    .sllab .slbar i{background:var(--good,var(--ok,var(--acc)))}.sllab .slbar i+i{background:var(--muted)}.sllab .slbar i+i+i{background:var(--bad)}
    .sllab button{border:1px solid var(--sl-line);border-radius:8px;background:color-mix(in srgb,var(--sl-t) 12%,transparent);font-weight:700;padding:7px 14px;cursor:pointer;white-space:normal}
    .sllab .slsep{border-top:1px solid var(--sl-line);padding-top:14px;margin-top:14px}
    .sllab .sldetail{padding:12px 0 5px;border-top:1px solid var(--sl-line);margin-top:10px}
    .sllab summary,.sllab label{cursor:pointer}.sllab .slrow label{display:flex;align-items:center;gap:6px}
    .sllab input[type=checkbox]{width:17px;height:17px;accent-color:var(--sl-t)}
    .sllab .slrow+.slrow{margin-top:7px}.sllab [role=status]:empty{display:none}
    @container(max-width:540px){.sllab .slchecks{grid-template-columns:1fr}.sllab .slodds{grid-template-columns:repeat(2,1fr)}.sllab .slcell{padding:8px}}
    .sllab .slchk>summary{cursor:pointer;list-style:none;gap:10px;align-items:baseline}.sllab .slchk>summary::-webkit-details-marker{display:none}
    .sllab .slchk>summary small{color:var(--muted);font-weight:400;margin-right:auto}.sllab .slchk>summary::after{content:"▾";color:var(--muted)}.sllab .slchk[open]>summary::after{content:"▴"}
    .sllab .slchk[open]>summary{margin-bottom:10px}
    body.hts-on .sllab{display:none!important}`;
  const cell=(title,value)=>'<div class="slcell"><small>'+esc(title)+'</small><b>'+esc(value)+'</b></div>';
  function check(d,a){
    const t=a.t;
    // sl-chk-fold-v1 (디자인팀 12-22, 2차 28번): the sum check is one line; the three cells and the note open on a click
    return '<details class="slchk"><summary class="slhead"><strong>리그 기록 점검</strong><small>'+[d.division||'리그 미확인',d.season,today(d),a.n+'팀'].filter(Boolean).map(esc).join(' · ')+'</small><span class="slflag'+(a.ok?'':' slhold')+'">'+
      (a.ok?'✓ 합계 일치':'! 확인 필요')+'</span></summary>'+
      (t?'<div class="slchecks">'+cell('득점 / 실점',num(t.gf)+' / '+num(t.ga))+cell('승리 / 패배',num(t.won)+' / '+num(t.lost))+cell('경기 / 무승부',t.played%2||t.drawn%2?'확인 필요':num(t.played/2)+' / '+num(t.drawn/2))+'</div>':'')+
      (a.ok?'<p>팀별 경기 수와 승·무·패가 맞아요. 승점 이월이나 징계는 따로 판단하지 않아요.</p>':'<p class="slnote">'+a.bad.map(esc).join(' ')+' 아래 원래 기록은 그대로 볼 수 있어요.</p>')+'</details>';
  }
  function panel(d,strengths,matchOdds){
    if(d!==Y.state.data||Y.state.view!=='lab'||Y.state.labTab!=='race'||active(d))return '';
    if(!document.getElementById('slab-style')){const st=document.createElement('style');st.id='slab-style';st.textContent=styles;document.head.appendChild(st);}
    if(Y.state.noClub||!text(d.club)||d.unemployed||d.jobless){
      Y.mods.slmatch?.sync(d);
      return '<section class="card sllab" aria-label="리그 기록 점검"><strong>리그 기록 점검</strong><p>자료 부족 · 맡은 구단을 확인하면 경기 전망을 열 수 있어요.</p></section>';
    }
    const a=inspect(d);
    return '<section class="card sllab" aria-label="리그 기록 점검">'+check(d,a)+Y.modPiece('slmatch','analysis',[d,a,strengths,matchOdds])+'</section>';
  }
  Y.mods.starlab={panel,inspect,esc,num,text,int,date,today,active,cell};
})(window.YG);
