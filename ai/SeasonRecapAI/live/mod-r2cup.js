/* Only a confirmed fixture in a different knockout round establishes advancement. */
(function(Y) {
  'use strict';
  if (!Y || Y.mods.r2cup) return;
  const esc=Y.esc, text=n=>typeof n==='string'?n.trim():'';
  const day=s=>/^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
  const score=x=>(typeof x==='string' || typeof x==='number') && /^\d{1,2}$/.test(x);
  function round(s) {
    const k=text(s).replace(/\s*·\s*합계\s*\d+\s*-\s*\d+$/,'')
      .replace(/\s*(?:[-·,]\s*)?\(?(?:[12]차전|재경기|(?:first|second|1st|2nd) leg|replay)\)?$/i,'').trim();
    return /^(?:(?:제\s*)?\d+\s*(?:강|라운드|회전)|준결승(?:전)?|결승(?:전)?|(?:quarter[- ]?|semi[- ]?)?finals?|round of \d+|round \d+|(?:first|second|third|fourth|fifth|sixth|\d+(?:st|nd|rd|th)) round)$/i.test(k) ? k.toLowerCase().replace(/\s+/g,' ') : '';
  }
  function read(run,d,files,cards) {
    const name=text(run?.name), next=run?.next;
    if (!name || name===d.division || Y.isFriendlyComp(name) || run.status!=='alive' || !run.games?.length ||
        !next || !round(next.stage) || !day(next.date) || next.date<d.gameDate || Y.lfSeasonOf(next.date)!==d.season || next.res || !text(next.opp) ||
        next.opp===d.club || next.league || next.friendly || (next.comp && next.comp!==name)) return null;
    const fixtures=(d.fixtures || []).filter(g=>g.c===name && g.r);
    if (run.games.some(g=>!g)) return null;
    const games=run.games.filter(g=>g && !g.bye && !/^(부전승|bye)$/i.test(text(g.stage)));
    if (!games.length || (d.fixtures && fixtures.length!==games.length)) return null;
    const sections=[], people=new Map(), aliases=new Map(), seen=new Set();
    const team=(cards.list || []).filter(c=>c?.k && c.id && c.club===d.club && c.sea===d.season);
    const identity=(n,id)=>{
      if (!id || !n) return true;
      const key=String(id);
      if (aliases.has(n) && aliases.get(n)!==key) return false;
      aliases.set(n,key);
      return true;
    };
    for (const p of d.squad || []) if (!identity(Y.cleanName(p.name),p.id)) return null;
    for (const c of team) if (!identity(Y.cleanName(c.n),c.id)) return null;
    let last='';
    for (const g of games) {
      const stage=round(g.stage);
      if (!stage || stage===round(next.stage) || !day(g.date) || g.date<=last || g.date>=next.date || g.date>d.gameDate ||
          g.date<d.clubJoined || Y.lfSeasonOf(g.date)!==d.season || g.league || g.friendly || typeof g.home!=='boolean' ||
          !g.opp || g.opp===d.club || g.comp!==name || !/^[WDL]$/.test(g.res) || !score(g.gf) || !score(g.ga)) return null;
      last=g.date;
      if (d.fixtures && !fixtures.some(f=>!f.l && f.d===g.date && f.o===g.opp && f.h===g.home && f.r===g.res &&
        round(f.s)===stage && +g.gf===f.gf && +g.ga===f.ga)) return null;
      let group=sections[sections.length-1];
      if (group?.stage!==stage) {
        if (seen.has(stage)) return null;
        seen.add(stage);
        group={stage,opp:g.opp,dates:[],names:new Set()};
        sections.push(group);
      }
      if (group.opp!==g.opp) return null;
      const fid=[g.date,g.home?d.club:g.opp,g.home?g.opp:d.club].join('|');
      const reports=files.list.filter(r=>r?.id===fid);
      if (reports.length!==1 || (files.live?.id===fid && !files.live.done)) return null;
      const r=reports[0], list=g.home?r.hMen:r.aMen;
      if (r.id!==[r.date,r.home,r.away].join('|') || r.comp!==name || r.fromLive || r.friendly || r.replay || r.multi || r.done===false ||
          (r.live && !r.done) || (r.club && r.club!==d.club) || (r.season && r.season!==d.season) ||
          (r.stage && round(r.stage)!==stage) || (r.mineHome!=null && r.mineHome!==g.home) ||
          !score(r.hs) || !score(r.as) || +g.gf!==+(g.home?r.hs:r.as) || +g.ga!==+(g.home?r.as:r.hs) ||
          !Array.isArray(list) || list.length<11 || list.length>=20) return null;
      const lineup=new Set();
      for (const p of list) {
        const n=Y.cleanName(text(p?.name));
        if (!n || !identity(n,p.id) || !aliases.get(n) || lineup.has(n) || p.unused || p.bench ||
            !(p.rating>0 && p.rating<=10 || p.minutes>0 || p.on>0 || p.off>0)) return null;
        lineup.add(n);
        group.names.add(n);
        const other=people.get(aliases.get(n));
        if (other && other.n!==n) return null;
        people.set(aliases.get(n),{n,no:/^[1-9]\d{0,2}$/.test(p.no)?p.no:null});
      }
      group.dates.push(g.date);
    }
    const front=[], back=[];
    for (const p of people.values()) {
      p.absent=sections.find(g=>!g.names.has(p.n));
      p.card=team.find(c=>Y.cleanName(c.n)===p.n);
      (p.absent?back:front).push(p);
    }
    return {name,sections,front,back,last:games[games.length-1],next:round(next.stage)};
  }
  function rounds(d,cards) {
    if (!d?.club || !day(d.gameDate) || !d.cupRuns?.length) return [];
    const files=Y.mcStore(d);
    return d.cupRuns.map(r=>read(r,d,files,cards)).filter(Boolean).sort((a,b)=>b.last.date.localeCompare(a.last.date));
  }
  const line=row=>row.next+' 진출 · 전 라운드 출전 '+row.front.length+'명';
  function draw(c,runs) {
    Y.esCss('r2cupCss','v6-r2cup.css');
    const {v}=c, row=runs.find(r=>r.name===v.comp) || runs[0];
    v.comp=row.name;
    const people=v.back?row.back:row.front;
    const list=people.map(p=>{
      const id=p.card?' data-r2card="'+esc(p.card.k)+'"':' disabled';
      const meta=v.back?p.absent.stage+'에 처음 쉬었어요':row.sections.length+'개 라운드 출전';
      return '<button type="button" class="r2c-player"'+id+'><i>' + esc(p.no || p.n[0])+'</i><span><b>'+esc(p.n)+
        '</b><small>'+esc(meta)+'</small></span></button>';
    }).join('');
    const title=runs.length===1?'<b>'+esc(row.name)+'</b>':'<select class="r2-select" data-r2comp aria-label="컵 대회">'+
      runs.map((r,i)=>'<option value="'+i+'"'+(r===row?' selected':'')+'>'+esc(r.name)+'</option>').join('')+'</select>';
    const stops=row.sections.map(s=>'<li><span>'+esc(s.stage)+'</span><strong>'+s.names.size+'명</strong><small>'+esc(s.opp)+' · '+s.dates.length+'경기</small></li>').join('');
    return '<div class="r2c"><section class="r2-panel r2c-path">'+title+'<h3>'+esc(row.next)+' 진출</h3><ol>'+stops+
      '</ol><p class="r2-sub">한 라운드에서 한 번이라도 뛰면 출전으로 세요. 부전승은 빼요.</p></section>'+
      '<section class="r2-panel"><div class="r2c-switch"><button type="button" class="r2-btn" data-r2side="front" aria-pressed="'+!v.back+
      '">전 라운드 출전 · '+row.front.length+'명</button><button type="button" class="r2-btn" data-r2side="back" aria-pressed="'+!!v.back+
      '">처음 쉰 라운드 · '+row.back.length+'명</button></div><div class="r2c-grid">'+(list || '<p class="r2-sub">'+
      (v.back?'모두 매 라운드에 뛰었어요.':'모든 라운드에 출전한 선수는 없어요.')+'</p>')+'</div></section></div>';
  }
  function items(ctx) {
    const runs=rounds(ctx.d,ctx.cards);
    if (!runs.length) return [];
    return [{id:'cup',render:c=>draw(c,runs),bind(c){
      c.root.querySelector('[data-r2comp]')?.addEventListener('change',e=>{
        c.v.comp=runs[+e.target.value].name; c.v.back=false; c.refresh();
      });
      c.root.onclick=e=>{
        const side=e.target.closest('[data-r2side]'), b=e.target.closest('[data-r2card]');
        if (side) { c.v.back=side.dataset.r2side==='back'; c.refresh(); }
        if (b && !b.disabled && (Y.cardsAll(c.d).list || []).some(x=>x.k===b.dataset.r2card)) {
          b.dataset.ycard=b.dataset.r2card;
          c.close();
        }
      };
    }}];
  }
  function end(d) {
    const m=d?.liveMatch?.match;
    if (!m?.done || !m.live || /^(true|1)$/i.test(m.replay) || d.archive || d.preview || !d.career) return;
    const row=rounds(d,Y.cardsAll(d)).find(r=>r.name===m.comp && r.last.date===m.date &&
      (r.last.home?m.home:m.away)===d.club && (r.last.home?m.away:m.home)===r.last.opp);
    if (!row || !score(m.hs) || !score(m.as) || +row.last.gf!==+(row.last.home?m.hs:m.as) ||
        +row.last.ga!==+(row.last.home?m.as:m.hs)) return;
    const key=JSON.stringify([d.career,d.club,d.season,m.date,m.home,m.away,m.comp]);
    try {
      const k='yagobi.r2cup';
      if (JSON.parse(localStorage.getItem(k))?.key!==key)
        localStorage.setItem(k,JSON.stringify({key,at:Date.now(),message:line(row)}));
      Y.state.r2Match=null;
    } catch (_) { /* A blocked storage area never opens an overlay. */ }
  }
  function dock(slot,d,g,record) {
    const row=rounds(d,Y.cardsAll(d)).find(r=>r.name===(record || g)?.comp && r.last.date===(record || g)?.date);
    if (!row || !slot.parentNode || slot.parentNode.querySelector('[data-r2ft]')) return;
    const b=document.createElement('button');
    b.type='button'; b.dataset.r2ft=''; b.textContent=line(row);
    b.style.cssText='background:#24212b;color:#ffda81;border:1px solid #766344;border-radius:8px;font-size:14px;padding:10px 14px;cursor:pointer';
    b.onclick=ev=>{ev.stopPropagation();Y.loadMod('round2',()=>Y.mods.round2?.open('cup',{comp:row.name}));};
    slot.before(b);
  }
  Y.mods.r2cup={items,end,dock};
})(window.YG);
