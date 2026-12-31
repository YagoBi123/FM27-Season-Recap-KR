// 자리 싸움. A starter's actual entry position, never the squad's preferred position.
(function(Y) {
  'use strict';
  if (!Y?.mods || Y.mods.posfight) return;
  const SPAN=20, uid=id=>id && String(id)!=="0"?String(id):"";
  const day=v=>String(v||'').slice(0,10), clean=v=>Y.cleanName(String(v||'')).trim(), E=v=>Y.esc(String(v??''));
  const get=(d,k)=>Y.loadJson(Y.careerKey(d,k),null)||{};
  const valid=v=>v!=null && v!=='' && Number.isFinite(+v) && +v>=0;
  const names={GK:'골키퍼',RB:'오른쪽 수비',LB:'왼쪽 수비',RWB:'오른쪽 윙백',LWB:'왼쪽 윙백',
    CDM:'수비형 미드필더',CM:'중앙 미드필더',CAM:'공격형 미드필더',LM:'왼쪽 미드필더',RM:'오른쪽 미드필더',
    RW:'오른쪽 윙',LW:'왼쪽 윙',ST:'중앙 공격수'};
  const attack=p=>/^(ST|LW|RW)$/.test(p), back=p=>/^(RB|LB|RWB|LWB)$/.test(p);
  const stat=p=>attack(p)?'90분당 골':back(p)?'경기당 태클·가로채기':p==='GK'?'경기당 선방':'경기당 기회 창출';
  function lineup(r,h) {
    const slots=new Map(), men=h?r.hMen:r.aMen;
    if (!Array.isArray(men) || men.length<11 || !men.slice(0,11).every(Boolean)) return slots;
    const seen=new Set(), dup=new Set();
    const starters=Y.mods.recq.lineup(men.slice(0,11));
    for (const x of starters) {
      if (x.sub || x.m.on!=null || !x.n) continue;
      const id=clean(x.n); if (seen.has(id)) dup.add(id); seen.add(id);
    }
    for (const x of starters) {
      const m=x.m, name=clean(x.n);
      if (x.sub || m.on!=null || !name) continue;
      if (typeof m.club==='string' && m.club && !/^\d+$/.test(m.club) && clean(m.club)!==clean(h?r.home:r.away)) continue;
      // x.Position is frozen at entry. When it is absent, slot-rec's saved match slot is the only fallback.
      const mask=+m.x?.Position || +m.slot || +m._slotIn || 0, base=mask%32768;
      if (!Number.isInteger(mask) || base<=0 || (base & (base-1))) continue;
      const p=Y.mcBitPos({slot:mask});
      if (!names[p]) continue;
      if (dup.has(name) || slots.has(p) || (/^(ST|CM|CAM|CDM)$/.test(p) && Math.floor(mask/1048576)%4)) {
        slots.set(p,null); continue;
      }
      let minutes=m.off!=null?+m.off:m.gone || m.red?null:(r.extraTime||r.aet||+r.duration===120?120:x.min);
      if (!(minutes>0 && minutes<=135)) minutes=null;
      const value=attack(p)?m.goals:p==='GK'?m.saves:back(p)?
        (valid(m.tackles)&&valid(m.interceptions)?+m.tackles+ +m.interceptions:null):m.keyPasses;
      slots.set(p,{id:name,name,pid:uid(m.id),rating:+m.rating>=1 && +m.rating<=10?+m.rating:null,
        metric:valid(value)?+value:null,minutes});
    }
    return slots;
  }
  function source(d,season=false) {
    if (!d?.club || !d.gameDate || !Y.mods.recq?.lineup) return [];
    const now=day(d.gameDate), join=day(d.clubJoined), team=clean(d.club), by=new Map();
    const legal=(g,t)=>g && t && t>=join && t<=now && (!g.club || clean(g.club)===team) && !g.friendly && !Y.isFriendlyComp(g.comp||g.c);
    // Keep unavailable lineups in their real place in the twenty. Do not go further back to fill a gap.
    for (const r of Y.mcStore(d)?.list || []) {
      const t=day(r?.date);
      if (!legal(r,t) || r.live || r.done===false || !valid(r.hs) || !valid(r.as)) continue;
      const h=r.mineHome==null?clean(r.home)===team:!!r.mineHome;
      if (clean(h?r.home:r.away)!==team) continue;
      const opp=clean(h?r.away:r.home), id=t+'|'+opp;
      if (!opp || by.has(id) && !by.get(id).r.restored) continue;
      by.set(id,{t,opp,gf:+(h?r.hs:r.as),ga:+(h?r.as:r.hs),season:r.season,r,h});
    }
    function fill(g) {
      const t=day(g?.date||g?.d);
      if (!legal(g,t) || !valid(g.gf) || !valid(g.ga)) return;
      const opp=clean(g.opp||g.o), id=t+'|'+opp, last=by.get(id);
      if (!opp) return;
      if (!last || last.gf!==+g.gf || last.ga!==+g.ga) by.set(id,{t,opp,gf:+g.gf,ga:+g.ga,season:g.season});
      else if (!last.season) last.season=g.season;
    }
    const log=get(d,'matchlog');
    if (Array.isArray(log)) for (const g of log) if (g?.club===d.club) fill(g);
    for (const g of d.fixtures||[]) if (/^[WDL]$/.test(g?.r)) fill(g);
    for (const g of d.recent||[]) fill(g);
    let games=[...by.values()].sort((a,b)=>a.t<b.t?-1:a.t>b.t?1:0);
    if (season) {
      const year=parseInt(d.season), from=String(d.season).includes('/')?'-07-01':'-01-01';
      const inYear=g=>g.season?g.season===d.season:g.t>=year+from && g.t<(year+1)+from;
      const i=games.findIndex(inYear);
      if (i<0) return [];
      games=games.slice(Math.max(0,i-SPAN)).filter(g=>g.t<year+from || inYear(g));
      for (const g of games) g.previous=!inYear(g);
    } else games=games.slice(-SPAN);
    return games.map(g=>({t:g.t,opp:g.opp,previous:g.previous,win:g.gf>g.ga,slots:g.r?lineup(g.r,g.h):new Map()}));
  }
  // A comparison starts when both players belonged to this club.
  // Keep dated spells for the recap too. Never guess an arrival date
  // from a season label or stitch two players together by name alone.
  function spells(d,rows,roster,now) {
    const ids=new Map(), moves=new Map();
    function identify(id,pid) {
      if (!id || !pid) return;
      if (!ids.has(id)) ids.set(id,new Set());
      ids.get(id).add(pid);
    }
    function move(id,pid,date,out=false) {
      const t=day(date);
      if (!id || !/^\d{4}-\d\d-\d\d$/.test(t) || t>now || !Number.isFinite(Date.parse(t)) ||
          day(new Date(t).toISOString())!==t) return;
      identify(id,pid);
      if (!moves.has(id)) moves.set(id,[]);
      moves.get(id).push({t,pid,out});
    }
    for (const g of rows) for (const m of g.slots.values()) if (m) identify(m.id,m.pid);
    for (const p of d.squad||[]) if (p?.name) {
      identify(clean(p.name),uid(p.id));
      move(clean(p.name),uid(p.id),p.joined);
    }
    for (const x of get(d,'signings').list||[]) if (x?.club===d.club)
      move(clean(x.n),uid(x.pid),x.date);
    for (const [book,out] of [[d.market?.arrivals,false],[d.market?.departures,true],[d.gone,true]]) {
      if (Array.isArray(book)) for (const x of book) if (x && !x.pending && !x.expired)
        move(clean(x.player||x.name||x.n),uid(x.id),x.date,out);
    }
    for (const a of moves.values()) a.sort((x,y)=>y.t.localeCompare(x.t)||Number(y.out)-Number(x.out));
    return (m,at,history)=>{
      // Reject ambiguous aliases and different IDs. An old name-only
      // report still works if there is no conflicting identity.
      const many=ids.get(m.id)?.size>1, current=uid(roster.get(m.id)?.id);
      if (many && (history || !m.pid || m.pid!==current)) return null;
      const x=moves.get(m.id)?.find(x=>x.t<=at && (!x.pid || !m.pid || x.pid===m.pid));
      return x?.out ? null : x?.t||'';
    };
  }
  // Read only the existing injury diary and dated suspension notices. Never infer a reason from a gap.
  function health(d,rows) {
    const injuries=get(d,'injlog'), mail=get(d,'availmail')?.P||{}, by=new Map(), current=new Map(), roster=new Map();
    const now=day(d.gameDate);
    function add(n,start,end,reason,exact=false) {
      if (!n || !start || start>now) return;
      const id=clean(n);
      if (!by.has(id)) by.set(id,[]);
      by.get(id).push({start:day(start),end:day(end),reason,exact});
    }
    for (const x of injuries.list||[]) if (x?.p) add(x.p,x.start,x.end,'부상');
    for (const [n,x] of Object.entries(injuries.open||{})) if (x) add(n,x.start,'','부상');
    for (const p of d.squad||[]) if (p?.name) {
      const id=clean(p.name);
      roster.set(id,roster.has(id)?null:p);
      if (p.injured) current.set(id,'부상');
      if (p.suspended) current.set(id,'출전 정지');
    }
    for (const h of d.injuries||[]) if (h?.player) current.set(clean(h.player),'부상');
    const schedule=Array.from(new Set([...(d.fixtures||[]).filter(g=>g && g.r && !g.friendly && !Y.isFriendlyComp(g.c)).map(g=>day(g.d)),
      ...rows.map(g=>g.t)])).filter(t=>t && t<=now).sort();
    for (const [n,P] of Object.entries(mail)) {
      const s=P?.sus, at=day(s?.at);
      if (!at || at>now) continue;
      const dates=schedule.filter(t=>t>at && Date.parse(t)-Date.parse(at)<=60*864e5);
      const count=Math.max(1,+s.n||1);
      for (const t of dates.slice(0,count)) add(n,t,'','출전 정지',true);
      if (dates.length<count && Date.parse(now)-Date.parse(at)<=60*864e5) current.set(clean(n),'출전 정지');
    }
    return {roster,current,now,since:spells(d,rows,roster,now),reason:(id,t)=>(by.get(id)||[]).find(x=>x.exact?x.start===t:x.start<=t && (!x.end || x.end>t))?.reason||''};
  }
  function pairs(rows,H,history=false) {
    const positions=new Map(), blocked=new Set(), result=[];
    for (const g of rows) for (const [p,m] of g.slots) {
      if (!m) {blocked.add(p);continue;}
      const since=H.since(m,history?rows.at(-1).t:H.now,history);
      if (since===null || g.t<since) continue;
      if (!positions.has(p)) positions.set(p,new Map());
      const people=positions.get(p);
      if (!people.has(m.id)) people.set(m.id,{name:m.name,id:m.id,since,games:new Set(),n:0,nr:0});
      const a=people.get(m.id);
      a.games.add(g);a.n++;
      if (valid(m.rating)) a.nr++;
    }
    for (const [p,people] of positions) {
      if (blocked.has(p)) continue;
      const group=[...people.values()].filter(a=>a.n>=2 && (history || !H.roster.size || H.roster.get(a.id) && !H.roster.get(a.id).loanedOut))
        .sort((a,b)=>b.n-a.n || b.nr-a.nr || (a.id<b.id?-1:1));
      // Count both starts and the figures below from the same overlap.
      // With three contenders try the next pair if the first two never overlapped.
      let two,since;
      for (let i=0;i<group.length-1&&!two;i++) for (const other of group.slice(i+1)) {
        const pair=[group[i],other];
        since=pair[0].since>other.since?pair[0].since:other.since;
        if (pair.every(a=>rows.filter(g=>g.t>=since && a.games.has(g)).length>=2)) {
          two=pair;break;
        }
      }
      if (!two) continue;
      for (const a of two) {
        Object.assign(a,{n:0,r:0,nr:0,w:0,total:0,mins:0,nm:0});
        for (const g of rows) {
          const m=g.slots.get(p);
          if (g.t<since || !a.games.has(g)) continue;
          a.n++; if (g.win) a.w++;
          if (valid(m.rating)) {a.r+=+m.rating;a.nr++;}
          if (valid(m.metric) && (!attack(p) || m.minutes>0)) {a.total+=+m.metric;a.mins+=m.minutes||0;a.nm++;}
        }
        a.avg=a.nr?a.r/a.nr:null;
        a.value=a.nm?(attack(p)?(a.total*90/a.mins).toFixed(2):(a.total/a.nm).toFixed(1)):'모름';
        a.win=Math.round(a.w*100/a.n);
        a.health=history?'':H.current.get(a.id)||'';
        a.age=H.roster.get(a.id)?.age;
        a.days=rows.map(g=>{
          const m=g.slots.get(p);
          if (g.t<since) return {before:true};
          return a.games.has(g)?{start:true,rating:m.rating}:{
            reason:H.reason(a.id,g.t),unknown:!m || m.id===a.id};
        });
      }
      const [a,b]=two, diff=(a.avg||0)-(b.avg||0);
      const leader=a.nr>=3 && b.nr>=3 && Math.abs(diff)+1e-9>=.15 && !two.some(x=>x.health || x.days.at(-1)?.reason)
        ? (diff>0?a:b) : null;
      if (leader===b) two.reverse();
      result.push({p,two,leader,since,key:JSON.stringify([p,since,...two.map(x=>x.id).sort()]),coverage:a.n+b.n,minimum:Math.min(a.n,b.n)});
    }
    return result.sort((a,b)=>b.coverage-a.coverage || b.minimum-a.minimum || (a.p<b.p?-1:1));
  }
  // A tie retains the previous recorded leader. Disappearing pairs and shared roles break continuity.
  function switches(d,rows) {
    const H=health(d,rows), changes=[], last=new Map();
    for (let end=6;end<=rows.length;end++) {
      const window=rows.slice(Math.max(0,end-SPAN),end), all=pairs(window,H,true);
      const today=window.at(-1);
      for (const k of last.keys()) if (!all.some(q=>q.key===k)) last.delete(k);
      for (const q of all) {
        if (!q.leader || !today.slots.has(q.p) || !q.two.some(a=>a.days.at(-1).start)) continue;
        const previous=last.get(q.key);
        if (!today.previous && previous && q.leader.id!==previous.id) changes.push({t:today.t,p:q.p,sample:sample(window),from:previous.name,to:q.leader.name});
        last.set(q.key,q.leader);
      }
    }
    return changes;
  }

  const label=g=>+g.t.slice(5,7)+'월 '+ +g.t.slice(8)+'일';
  const rating=a=>valid(a)?(+a).toFixed(2):'모름';
  function status(a,i) {
    const s=a.days[i];
    return s.before?'함께 소속되기 전':s.start?'선발 · '+rating(s.rating):s.reason || (s.unknown?'기록 없음':'');
  }
  function player(a,q,rows) {
    const lead=q.leader===a;
    const chips=a.days.map((s,i)=>{
      const g=rows[i], title=label(g)+' '+g.opp+'전 · '+(status(a,i)||'다른 선발');
      const color=s.start?(lead?'#e8a631':'#729fc0'):s.reason?'#c970632e':'transparent';
      return '<span role="img" title="'+E(title)+'" aria-label="'+E(title)+'" style="background:'+color+
        ';border:1px solid '+(s.reason?'#c97063':'#8796a870')+';border-radius:5px;line-height:19px;font-size:13px;text-align:center;height:20px">'+
        (s.before?'–':s.reason?s.reason==='부상'?'부':'정':s.unknown?'?':'')+'</span>';
    }).join('');
    const numbers=[['평점',rating(a.avg),a.nr],[stat(q.p),a.value,a.nm],['선발 승률',a.win+'%',a.n]];
    const missed=a.days.filter(x=>x.reason).map(s=>s.reason);
    const note=['부상','출전 정지'].map(t=>{const n=missed.filter(x=>x===t).length;return n?t+' '+n+'경기':'';}).filter(Boolean);
    return '<div style="min-width:0;padding:13px;border-radius:10px;background:'+(lead?'#e8a63116':'#8191a30b')+
      ';border:1px solid '+(lead?'#d29531ae':'#8796a840')+'">'+
      '<div style="display:flex;gap:8px;align-items:baseline;flex-wrap:wrap"><strong style="font-size:18px">'+E(a.name)+'</strong>'+
      (a.age>0?'<span style="font-size:14px">'+E(a.age)+'세</span>':'')+
      (a.health?'<span style="font-size:14px;padding:1px 7px;border-radius:5px;background:#c970632e;border:1px solid #c97063">현재 '+E(a.health)+'</span>':'')+
      (lead?'<span style="margin-left:auto;padding:2px 7px;background:#f4c358;color:#322000;border-radius:5px;font-size:14px;font-weight:750">평점이 앞서요</span>':'')+
      '</div><div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:10px 0 7px"><div style="display:grid;flex:1 1 165px;max-width:330px;grid-template-columns:repeat('+
      Math.min(10,rows.length)+',minmax(0,1fr));gap:4px">'+chips+'</div><span style="font-size:14px">선발 '+a.n+'경기</span></div>'+
      '<div style="display:grid;gap:5px;grid-template-columns:1fr 1.45fr 1fr">'+numbers.map(([k,v,n])=>
        '<div style="font-size:14px">'+k+'<strong style="display:block;font-size:20px;font-variant-numeric:tabular-nums">'+E(v)+'</strong>'+
        (n<a.n?'<span style="font-size:13px">'+n+'경기 기준</span>':'')+'</div>').join('')+'</div>'+
      (note.length?'<div style="font-size:14px;margin-top:6px">'+note.join(' · ')+'</div>':'')+'</div>';
  }
  function detail(q,rows) {
    const cell=t=>'<span style="min-width:0;font-size:14px;padding:5px 2px;border-bottom:1px solid #8796a83d">'+E(t)+'</span>';
    return '<details style="margin:7px 0 0"><summary style="font-size:14px;cursor:pointer">경기별 선발과 평점</summary>'+
      '<div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:0 7px">'+cell('경기')+q.two.map(a=>cell(a.name)).join('')+
      rows.map((g,i)=>cell(label(g)+' '+g.opp)+q.two.map(a=>cell(status(a,i)||'·')).join('')).join('')+
      '</div></details>';
  }
  function sample(rows) {
    const known=rows.filter(g=>[...g.slots.values()].some(Boolean)).length;
    return '최근 '+SPAN+'경기 중 선발을 확인한 경기 '+known+' · 공식전 '+rows.length+'경기 기준';
  }
  function html(d,rows) {
    rows=rows.slice(-SPAN);
    const selected=pairs(rows,health(d,rows)).slice(0,3);
    if (!selected.length) return '';
    const split=selected.length===1?'repeat(auto-fit,minmax(min(100%,305px),1fr))':'minmax(0,1fr)';
    return '<section class="card" style="font-size:15px;line-height:1.5;min-width:0;white-space:normal;overflow-wrap:anywhere;word-break:keep-all;margin-bottom:14px">'+
      '<div style="display:flex;gap:7px 14px;align-items:baseline;flex-wrap:wrap"><strong style="font-size:20px">자리 싸움</strong>'+
      '<span>'+sample(rows)+' · 왼쪽 위부터 오래된 경기예요.</span></div>'+
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:15px;margin-top:10px">'+
      selected.map(q=>'<div style="min-width:0"><div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:6px;margin-bottom:8px">'+
        '<strong style="font-size:16px">'+names[q.p]+' 한 자리 · '+rows.filter(g=>g.t>=q.since && g.slots.get(q.p)).length+'경기 확인</strong>'+(q.leader?'':'<span style="font-size:14px">아직 비슷해요</span>')+'</div>'+
        '<div style="display:grid;grid-template-columns:'+split+';gap:8px">'+q.two.map(a=>player(a,q,rows)).join('')+'</div>'+detail(q,rows)+'</div>').join('')+'</div>'+
      '<div style="margin-top:10px;font-size:13px">색을 채운 칸은 해당 자리 선발이에요. 부상은 ‘부’, 출전 정지는 ‘정’, 기록이 없는 경기는 물음표, 두 선수가 함께 소속되기 전은 ‘–’로 표시해요.'+
      (selected.some(q=>!attack(q.p)&&!back(q.p)&&q.p!=='GK')?' 기회 창출은 키패스로 세요.':'')+'</div></section>';
  }
  function desk(d) {
    const rows=source(d);
    return html(d,rows) || '<p class="card" style="font-size:14px">자리 싸움 · 최근 공식전 20경기 안에 우리 팀 두 선수가 함께 소속된 동안 같은 한 자리에 각각 2번 이상 선발로 뛰면 보여요.<br>'+sample(rows)+'</p>';
  }
  function recap(d) {
    const list=switches(d,source(d,true));
    if (!list.length) return '';
    return '<section class="da-box" style="font-size:15px;line-height:1.6;padding:15px;overflow-wrap:anywhere"><strong style="font-size:17px">자리마다 주인이 바뀐 날</strong>'+
      list.slice(-3).map(x=>'<div>'+label(x)+' · '+names[x.p]+' · '+E(x.from)+'에 이어 '+E(x.to)+' 선수가 선발 평점에서 앞섰어요. <small>'+x.sample+'</small></div>').join('')+'</section>';
  }
  function notice(d,say) {
    if (Y.isHelper || d?.archive || d?._rvArchived || !d?.gameDate || !d.club || Y.state?.offline || Y.matchOn?.()) return;
    const t=day(d.gameDate), k=Y.careerKey(d,'posfight'), log=Y.loadJson(k,[])||[];
    const seen=Array.isArray(log)?log.filter(x=>x<=t):[];
    if (seen.some(x=>x.slice(0,7)===t.slice(0,7))) return;
    const rows=source(d,true);
    if (rows.at(-1)?.t!==t) return;
    const current=pairs(rows.slice(-SPAN),health(d,rows)).slice(0,3);
    const x=switches(d,rows).find(x=>x.t===t && current.some(q=>q.p===x.p && q.leader?.name===x.to));
    if (!x || Y.isHelper || Y.saveJson(k,[...seen,t].slice(-24))===false) return;
    say(names[x.p]+' 자리에서 '+x.to+' 선수가 최근 선발 평점으로 앞서기 시작했어요. '+x.sample);
  }
  Y.mods.posfight={desk,html:recap,recap,notice,_:{source,lineup,pairs,health,switches}};
})(window.YG);
