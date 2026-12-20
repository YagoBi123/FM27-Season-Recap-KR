/* 7.1 분석 데스크. The chart and its table always use the same sorted page.
   Read-only, loaded on first visit. The promotion assumptions come from question 01. */
(function (Y) {
  'use strict';
  if (!Y?.mods || Y.mods.labdesk) return;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const list = a => Array.isArray(a) ? a : [];
  const num = x => typeof x === 'number' && Number.isFinite(x) ? x :
    typeof x === 'string' && x.trim() && Number.isFinite(+x) ? +x : null;
  const count = x => Number.isSafeInteger(num(x)) && +x >= 0 ? +x : null;
  const per = (x,n,k=1) => x == null || !(n > 0) ? null : x*k/n;
  const clean = x => String(x ?? '').trim();
  const roles = {ST:'최전방',CB:'중앙 수비',FB:'측면 수비',CM:'중앙 미드필더',AM:'공격형 미드필더',W:'측면 공격'};
  const size = 12;
  const formats = [0,1,2].map(n=>new Intl.NumberFormat('ko-KR',{minimumFractionDigits:n,maximumFractionDigits:n}));
  // Key → [axis name, compact column name, decimal places, unit]
  const teamFields = {
    pos:['리그 순위','순위',0,'위'], played:['리그 경기','경기',0,'경기'], points:['승점','승점',0,'점'],
    ppg:['경기당 승점','경기당',2,'점'], gf:['득점','득점',0,'골'], ga:['실점','실점',0,'골'],
    max:['최대 승점','최대',0,'점'], won:['승리','승',0,'승'], win:['승률','승률',1,'%'],
    gfpg:['경기당 득점','득/경기',2,'골'], gapg:['경기당 실점','실/경기',2,'골']
  };
  const playerFields = {
    minutes:['출전 시간','분',0,'분'], rating:['평균 평점','평점',2], goals:['골','골',0,'골'],
    assists:['도움','도움',0,'도움'], g90:['90분당 골','골/90',2], a90:['90분당 도움','도움/90',2],
    ga90:['90분당 골+도움','공격/90',2], apps:['출전 경기','경기',0,'경기'], age:['나이','나이',0,'세'],
    xg:['90분당 기대 득점','xG/90',2], shots:['90분당 슈팅','슛/90',2], xa:['90분당 기대 도움','xA/90',2],
    kp:['90분당 키패스','키패스',2], cc:['90분당 기회 창출','창출',2], prog:['90분당 전진 패스','전진',2],
    drb:['90분당 드리블','돌파',2], tkc:['90분당 태클 성공','태클',2], int:['90분당 가로채기','가로채기',2],
    hdc:['90분당 공중볼 승리','공중볼',2], pcp:['패스 성공률','성공률',1,'%']
  };
  function fresh() {
    return {x:'',y:'',order:'',dir:1,page:0,selected:'',mins:'180',role:'',scenario:'0'};
  }
  let scope, mode='team', team=fresh(), player=fresh(), latest;
  const current = () => mode === 'team' ? team : player;
  function teams(d, option) {
    const caps = new Map(list(option?.ends).map(t=>[t.team,num(t.max)]));
    const opponents = new Set((Y.mods.labdata?.upcoming?.(d)||[]).map(g=>g.opp));
    return list(d.table).filter(t=>t && clean(t.team) && count(t.played)>0).map(t=>{
      const mine=!!t.mine || t.team===d.club, played=count(t.played), points=num(t.points), won=count(t.won);
      const gf=count(t.gf), ga=count(t.ga), max=mine ? num(option?.pts) : caps.get(t.team);
      return {key:t.team,name:t.team,mine,peer:opponents.has(clean(t.team)),pos:count(t.pos)||null,points,played,won,gf,ga,
        max:max!=null && points!=null && max>=points ? max : null,
        ppg:per(points,played),win:won<=played ? per(won,played,100) : null,gfpg:per(gf,played),gapg:per(ga,played)};
    });
  }
  function players(d, ctx) {
    const source=d.stats;
    // An id can be reused in another club/save. Do not attach an older team's detailed season line.
    const stats=source && (!source.club || source.club===d.club) && (!source.season || source.season===d.season)
      && (!source.date || !d.gameDate || clean(source.date).slice(0,10)===clean(d.gameDate).slice(0,10)) ? list(source.players) : [];
    return list(ctx.players).filter(r=>r?.p && clean(r.p.name) && !r.p.keeper && !r.p.loanedOut &&
      r.p.pos!=='GK' && count(r.p.minutes)>=180).map(({p,v,has},i)=>{
      const minutes=count(p.minutes), goals=count(p.goals), assists=count(p.assists), rating=num(p.rating);
      const position=clean(Y.posName?.(p.pos) || p.pos || p.bestPos || p.group), group=ctx.league?.group?.(p) || position;
      const row={key:p.id!=null ? 'i'+p.id : 'n'+p.name+'#'+i, id:p.id, name:p.name, position, group, number:count(p.number),
        minutes,goals,assists,rating:rating>0 && rating<=10 ? rating : null,age:count(p.age)||null,apps:count(p.apps),
        g90:per(goals,minutes,90),a90:per(assists,minutes,90),
        ga90:goals!=null && assists!=null ? (goals+assists)*90/minutes : null};
      if (has && v && stats.length) {
        const matches=stats.filter(s=>s?.s && (p.id!=null && s.id!=null ? String(p.id)===String(s.id) : clean(s.name)===clean(p.name)));
        if (matches.length===1 && clean(matches[0].name)===clean(p.name) &&
          (p.id!=null && matches[0].id!=null || list(d.squad).filter(q=>clean(q?.name)===clean(p.name)).length===1)) {
          for (const k of ['xg','shots','xa','kp','cc','prog','drb','tkc','int','hdc','pcp']) {
            const value=num(v[k]);
            if (value!=null && value>=0 && num(matches[0].s[k])!=null && (k!=='pcp' || value<=100)) row[k]=value;
          }
        }
      }
      return row;
    });
  }
  function model(d, ctx) {
    const isTeam=mode==='team', s=current(), fields=isTeam ? teamFields : playerFields;
    const scenarios=list(list(ctx.questions).find(q=>q?.id==='01')?.scenarios);
    if (!scenarios[+s.scenario]) s.scenario='0';
    const option=isTeam && scenarios[+s.scenario];
    const all=/^(preseason|pre)$/.test(d.phase) ? [] : isTeam ? teams(d,option) : players(d,ctx);
    const groups=[...new Set(all.map(r=>r.group).filter(Boolean))].sort();
    if (!groups.includes(s.role)) s.role='';
    const pool=isTeam ? all : all.filter(r=>r.minutes>=+s.mins && (!s.role || r.group===s.role));
    const keys=Object.keys(fields).filter(k=>all.some(r=>r[k]!=null));
    const canRange=isTeam && !!option && all.length>0 && all.every(r=>r.max!=null && r.points!=null);
    if (!keys.includes(s.x) && !(canRange && s.x==='range'))
      s.x=canRange ? 'range' : keys.includes(isTeam?'gfpg':'minutes') ? (isTeam?'gfpg':'minutes') : keys[0];
    const range=s.x==='range', preferred=isTeam?'gapg':'rating';
    if (range) s.y='order';
    else if (s.y===s.x || !keys.includes(s.y)) s.y=keys.includes(preferred) && preferred!==s.x ? preferred : keys.find(k=>k!==s.x);
    if (!keys.includes(s.order) && s.order!=='name') {
      s.order=isTeam && keys.includes('pos') ? 'pos' : isTeam ? 'points' : 'minutes';
      s.dir=s.order==='pos' ? 1 : -1;
    }
    const k=s.order;
    pool.sort((a,b)=>a[k]==null ? b[k]==null ? 0 : 1 : b[k]==null ? -1 :
      s.dir*(k==='name' ? a.name.localeCompare(b.name,'ko') : a[k]-b[k]));
    const pages=Math.max(1,Math.ceil(pool.length/size));
    let selected=pool.find(r=>r.key===s.selected);
    if (!selected && !s.selected) selected=isTeam ? pool.find(r=>r.mine) :
      pool.find(r=>r.name===Y.state?.labWho) || pool.reduce((a,b)=>!a || b.goals>a.goals ? b : a,null);
    if (selected) s.page=Math.floor(pool.indexOf(selected)/size);
    s.page=Math.max(0,Math.min(s.page,pages-1));
    const page=pool.slice(s.page*size,(s.page+1)*size);
    selected=selected || page[0];
    s.selected=selected?.key||'';
    const peer=r=>isTeam ? r.peer : selected && selected.group && r.group===selected.group;
    const tone=r=>r===selected?' pick':peer(r)?' peer':'';
    const fmt=(k,x,unit=false)=>x==null || !Number.isFinite(x) ? '—' :
      formats[fields[k][2]].format(x)+(unit ? fields[k][3]||'' : '');
    return {s,isTeam,d,fields,scenarios,option,all,pool,keys,groups,canRange,range,selected,page,pages,tone,fmt};
  }
  function control(label, key, value, pairs) {
    return '<label><span>'+label+'</span><select aria-label="'+label+'" data-ld71-field="'+key+'">'+
      pairs.map(([k,title])=>'<option value="'+esc(k)+'"'+(value===k?' selected':'')+'>'+esc(title)+'</option>').join('')+'</select></label>';
  }
  function toolbar(m) {
    const {s,isTeam,fields,groups,keys,range,canRange,scenarios}=m;
    const button=(name,title)=>'<button type="button" data-ld71-mode="'+name+'" aria-pressed="'+(mode===name)+'">'+title+'</button>';
    const axes=keys.map(k=>[k,fields[k][0]]);
    let html='<div class="ld71-bar"><div class="ld71-toggle">'+button('team','리그 팀')+button('player','선수')+'</div>';
    if (axes.length>1) {
      html+=control('가로축','x',s.x,canRange ? [['range','현재 → 최대 승점'],...axes] : axes);
      html+=control('세로축','y',s.y,range ? [['order','비교표 순서'],...axes] : axes);
    }
    if (isTeam && canRange) html+=control('우리 결과','scenario',s.scenario,scenarios.map((q,i)=>[String(i),q.label]));
    if (!isTeam) {
      html+=control('최소 출전','mins',s.mins,['180','450','900'].map(v=>[v,v+'분']));
      html+=control('위치','role',s.role,[['','전체'],...groups.map(g=>[g,roles[g]||g])]);
    }
    return html+'<button type="button" data-ld71-reset>조건 지우기</button></div>';
  }
  function title(number, name, note='') {
    return '<div class="ld71-heading"><span>'+number+'</span><strong>'+esc(name)+'</strong>'+note+'</div>';
  }
  function scale(values, divisions=5) {
    let low=Math.min(...values), high=Math.max(...values);
    const gap=high-low || Math.max(1,Math.abs(high)*0.1), unit=10**Math.floor(Math.log10(gap/divisions));
    const step=[1,2,2.5,5,10].find(x=>x*unit>=gap/divisions)*unit || gap;
    const start=Math.floor(low/step)*step,end=Math.ceil(high/step)*step;
    const n=Math.max(1,Math.round((end-start)/step));
    return {pct:v=>((v-start)/(n*step)*100).toFixed(3), ticks:Array.from({length:n+1},(_,i)=>[i*100/n,Number((start+i*step).toFixed(3))])};
  }
  const pointLabel = (r,m) => esc(r.name+' · '+[m.s.x,m.s.y].map(k=>m.fields[k][0]+' '+m.fmt(k,r[k],true)).join(' · '));
  function ranges(m) {
    const scaleX=scale(m.page.flatMap(r=>[r.points,r.max]));
    const lines=scaleX.ticks.map(([x,v])=>'<i style="left:'+x+'%"><span>'+v+'</span></i>').join('');
    const rows=m.page.map((r,i)=>{
      const a=scaleX.pct(r.points),b=scaleX.pct(r.max);
      return '<button type="button" data-ld71-select="'+i+'" aria-pressed="'+(r===m.selected)+'" class="ld71-track'+m.tone(r)+
        '" title="'+esc(r.name)+' · '+r.points+' → '+r.max+'점"><span>'+esc(r.name)+'</span><span class="ld71-line"><i style="left:'+a+'%;width:'+(b-a)+'%"></i></span><b>'+r.max+'</b></button>';
    }).join('');
    return '<div class="ld71-range"><div class="ld71-ticks">'+lines+'</div><div class="ld71-tracks">'+rows+'</div></div>';
  }
  function plot(m) {
    const {x,y}=m.s;
    const pts=m.page.filter(r=>r[x]!=null && r[y]!=null);
    if (!pts.length) return '<div class="ld71-empty">두 기록이 모두 있는 대상이 없어요. 축이나 조건을 바꿔 보세요.</div>';
    const sx=scale(pts.map(r=>r[x])), sy=scale(pts.map(r=>r[y]));
    const dots=pts.map(r=>({r,x:+sx.pct(r[x]),y:+sy.pct(r[y])}));
    let html='<div class="ld71-plot">';
    for (const [at,v] of sx.ticks) html+='<i class="ld71-v" style="left:'+at+'%"><span>'+v+'</span></i>';
    for (const [at,v] of sy.ticks) html+='<i class="ld71-h" style="bottom:'+at+'%"><span>'+v+'</span></i>';
    // Reserve space for other points and previously placed captions. Overlapping
    // values stay individually selectable in the adjacent table.
    const occupied=dots.map(t=>[t.x-2,t.x+2,t.y-3,t.y+3]);
    dots.sort((a,b)=>Number(b.r===m.selected)-Number(a.r===m.selected));
    for (const dot of dots) {
      const {r,x:cx,y:cy}=dot;
      const text=m.isTeam ? r.name : r.name.split(/\s+/).pop();
      const width=Math.min(30,5+text.replace(/[^\x00-\x7f]/g,'..').length*1.9);
      let label='';
      for (const side of (cx>50?[-1,1]:[1,-1])) {
        const left=side>0 ? cx+3 : cx-3-width, right=left+width;
        if (left<0 || right>100 || occupied.some(([l,h,b,t])=>left<h && right>l && cy-4<t && cy+4>b)) continue;
        label='<span class="'+(side<0?'ld71-left':'ld71-right')+'">'+esc(text)+'</span>';
        occupied.push([left,right,cy-4,cy+4]);
        break;
      }
      const name=pointLabel(r,m);
      html+='<button type="button" class="ld71-dot'+m.tone(r)+'" style="left:'+cx+'%;bottom:'+cy+'%" data-ld71-select="'+m.page.indexOf(r)+
        '" aria-label="'+name+'" title="'+name+'" aria-pressed="'+(r===m.selected)+'">'+label+'</button>';
    }
    return html+'</div>';
  }
  function graph(m) {
    const {s,range,fields}=m;
    const name=range ? '현재와 최대 승점' : fields[s.x][0]+' × '+fields[s.y][0];
    const note=range ? '빈 점은 현재, 채운 점은 최대예요.' : '가로 · '+fields[s.x][0]+'　세로 · '+fields[s.y][0];
    return '<div class="ld71-box ld71-graph">'+title('01',name,'<small>'+esc(note)+'</small>')+
      (range ? ranges(m) : plot(m))+
      '<div class="ld71-footer"><span class="ld71-legend"><b class="pick">선택</b><b class="peer">'+(m.isTeam?'남은 상대':'같은 위치')+'</b><b>나머지</b></span>'+
      '<span>'+(range ? '우리 팀 '+esc(m.option.label)+' 가정' : '두 기록이 모두 있는 점만 표시해요.')+'</span></div></div>';
  }
  function comparison(m) {
    const {s,fields,range,isTeam,page,pool,selected}=m;
    const defaults=isTeam ? ['played','points','ppg','gf','ga','max'] : ['minutes','goals','assists','rating','g90'];
    const fixed=isTeam ? ['pos','name'] : ['number','name','position'];
    const extra=range ? [] : [s.x,s.y].filter(k=>!defaults.includes(k) && !fixed.includes(k));
    const metrics=[...new Set([...extra,...defaults])].filter(k=>m.keys.includes(k));
    if (metrics.length>defaults.length) {
      const priority=new Set([s.x,s.y,s.order]);
      for (let i=metrics.length-1;i>=0 && metrics.length>defaults.length;i--) if (!priority.has(metrics[i])) metrics.splice(i,1);
    }
    const columns=[...fixed,...metrics];
    const head=columns.map(k=>{
      if (k==='number') return '<span>번호</span>';
      if (k==='position') return '<span>위치</span>';
      const name=k==='name' ? (isTeam?'팀':'선수') : fields[k][1];
      const label=k==='name' ? name : fields[k][0];
      return '<button type="button" data-ld71-sort="'+k+'" title="'+label+' 정렬" aria-label="'+label+' 정렬">'+name+
        (s.order===k ? (s.dir===1?'↑':'↓') : '')+'</button>';
    }).join('');
    const kit=document.documentElement.dataset.y7skin==='yagobi-seven'&&Y.charts;
    const maxima=new Map();
    if(kit)for(const k of metrics)if(k!=='pos')maxima.set(k,Math.max(0,...pool.map(r=>r[k]).filter(Number.isFinite)));
    const rows=page.map((r,i)=>{
      const cells=columns.map(k=>{
        const value=k==='name' || k==='position' || k==='number' ? r[k] || '—' : m.fmt(k,r[k]);
        const bar=maxima.get(k)>0&&Number.isFinite(r[k])&&r[k]>=0?
          kit.cell(r[k],maxima.get(k),{text:value,label:r.name+' · '+fields[k][0],unit:fields[k][3]||''}):esc(value);
        return '<span'+(k===s.order ? ' class="ld71-order"' : '')+'>'+bar+'</span>';
      }).join('');
      return '<button type="button" class="ld71-row'+m.tone(r)+'" aria-pressed="'+(r===selected)+'" data-ld71-select="'+i+
        '" title="'+esc(r.name)+' 선택">'+cells+'</button>';
    }).join('');
    const paging=m.pages>1 ? '<button type="button" class="linkbtn" data-ld71-page="-1" aria-label="이전 '+size+'개"'+(s.page?'':' disabled')+'>‹</button>'+
      '<span>'+(s.page+1)+' / '+m.pages+'</span><button type="button" class="linkbtn" data-ld71-page="1" aria-label="다음 '+size+'개"'+
      (s.page+1<m.pages?'':' disabled')+'>›</button>' : '<span>전체 '+pool.length+(isTeam?'팀':'명')+'</span>';
    const first=s.page*size+1;
    const titleText=isTeam ? m.d.division||'리그 순위표' : (m.d.club||'우리 팀')+' 필드 선수';
    const note=first+'–'+(first+page.length-1)+' / '+pool.length+(isTeam?'팀':'명');
    const label=isTeam && range ? '최대 승점은 우리 팀 '+esc(m.option.label)+' 가정이에요.' :
      isTeam ? '경기당은 경기당 승점이에요.' : '시즌 기록 · /90은 90분당 수치예요.';
    return '<div class="ld71-box ld71-data" style="--ld71-cols:'+metrics.length+'">'+
      title('02',titleText,'<small>'+note+'</small><button type="button" class="linkbtn" data-ld71-shot>표 저장</button>')+
      '<div class="ld71-grid"><div class="ld71-head">'+head+'</div><div class="ld71-list">'+rows+'</div></div>'+
      '<div class="ld71-footer"><span>'+label+'</span><div>'+paging+'</div></div></div>';
  }
  function summary(m) {
    const {s,isTeam,selected:r,fields,fmt}=m;
    const x=m.range?'points':s.x, y=m.range?'max':s.y;
    const link=isTeam ? '' : '<button type="button" data-pid="'+esc(r.name)+'"'+(r.id!=null?' data-puid="'+esc(r.id)+'"':'')+'>선수 창 ↗</button>';
    const id=isTeam ? r.pos!=null ? r.pos+'위' : '' : roles[r.group]||r.position;
    const data=[x,y].map(k=>'<div><small>'+fields[k][0]+'</small><strong>'+fmt(k,r[k],true)+'</strong></div>').join('');
    const situation=isTeam ? '리그 '+fmt('played',r.played,true)+' · 득점 '+fmt('gf',r.gf)+' · 실점 '+fmt('ga',r.ga) :
      '시즌 '+fmt('minutes',r.minutes,true)+' · '+fmt('goals',r.goals,true)+' · '+fmt('assists',r.assists,true);
    return '<div class="ld71-box ld71-focus" aria-live="polite">'+title('03',r.name,'<small>'+esc(id)+'</small>')+
      '<div class="ld71-pair">'+data+'</div><div class="ld71-footer"><span>'+situation+'</span>'+link+'</div></div>';
  }
  function smallRow(cells,cls='') {
    return '<div class="ld71-mini '+cls+'">'+cells.map(c=>'<span title="'+esc(c)+'">'+esc(c)+'</span>').join('')+'</div>';
  }
  function insights(m) {
    const {s,isTeam,selected:r,fields,all,fmt,range}=m;
    let compare='',text='',bars='',sub='',caption='',side='';
    if (range) {
      const rival=r.mine ? all.find(t=>t.name===m.option.near?.[0]?.team) || all.filter(t=>!t.mine).sort((a,b)=>a.pos-b.pos)[0] : r;
      caption='우리 결과에 따른 최대 승점';
      compare=smallRow(['우리 결과','우리 팀',rival?.name||'경쟁 팀','보장 범위'],'muted');
      for (const [i,sc] of m.scenarios.entries()) {
        const limit=list(sc.ends).find(t=>t.team===rival?.name)?.max;
        compare+=smallRow([sc.label,fmt('points',sc.pts,true),fmt('max',limit,true),
          Number.isFinite(sc.worst)?sc.worst+'위 이내':'—'],+s.scenario===i?'accent':'');
      }
      text='보장 범위는 승격 계산에서 나온 우리 팀 기준이에요.';
    } else {
      const peers=all.filter(t=>isTeam || (t.group===r.group && t.minutes>=+s.mins));
      caption=isTeam?'리그와 나란히':(roles[r.group]||r.position||'선수')+'끼리 비교';
      compare=smallRow(['지표','선택','중간값','표본'],'muted');
      for (const k of [s.x,s.y]) {
        const v=peers.map(t=>t[k]).filter(Number.isFinite).sort((a,b)=>a-b),n=v.length;
        const med=n?(v[Math.floor(n/2)]+v[Math.floor((n-1)/2)])/2:null;
        const stat=med==null?'—':med.toLocaleString('ko-KR',{maximumFractionDigits:2});
        compare+=smallRow([fields[k][1],fmt(k,r[k]),stat,n+(isTeam?'팀':'명')]);
      }
      text=isTeam ? '경기를 치른 리그 팀 가운데 해당 값이 있는 팀만 셌어요.' :
        '우리 팀에서 '+s.mins+'분 이상 뛴 같은 위치 선수만 비교해요.';
    }
    const metric=isTeam?'ppg':'ga90';
    let ranked=all.filter(t=>Number.isFinite(t[metric]) && (isTeam || t.group===r.group && t.minutes>=+s.mins))
      .sort((a,b)=>b[metric]-a[metric]);
    const index=ranked.indexOf(r);
    if (isTeam) {
      side='경기당 승점이 비슷한 팀';
      sub='선택 팀과 경기당 승점이 가까운 순서예요.';
      ranked=ranked.filter(t=>t!==r && r[metric]!=null).sort((a,b)=>Math.abs(a.ppg-r.ppg)-Math.abs(b.ppg-r.ppg));
    } else {
      side='90분당 공격 포인트';
      sub='시즌 골과 도움을 더해 90분당으로 환산했어요.';
    }
    const top=Math.max(0,...ranked.map(t=>t[metric]));
    const show=ranked.slice(0,3);
    if (!isTeam && index>2) show[2]=r;
    for (const t of show) {
      const percentage=top>0 ? Math.max(0,100*t[metric]/top) : 0;
      bars+='<div class="ld71-meter'+m.tone(t)+'"><span title="'+esc(t.name)+'">'+esc(t.name)+'</span>'+
        '<i><b style="width:'+percentage.toFixed(2)+'%"></b></i><b>'+fmt(metric,t[metric])+'</b></div>';
    }
    if (!bars) bars='<small>비교할 시즌 기록이 더 필요해요.</small>';
    return '<div class="ld71-strip">'+summary(m)+'<div class="ld71-box">'+title('04',caption)+
      '<div class="ld71-stack">'+compare+'</div><small>'+text+'</small></div><div class="ld71-box">'+
      title('05',side)+'<div class="ld71-stack">'+bars+'</div><small>'+sub+'</small></div></div>';
  }
  function waiting(m) {
    const preseason=/^(preseason|pre)$/.test(m.d.phase), need=m.isTeam?1:+m.s.mins;
    const times=list(m.d.squad).filter(p=>p?.name && !p.keeper && p.pos!=='GK' && !p.loanedOut && count(p.minutes)!=null && (!m.s.role ||
      (latest.ctx.league?.group?.(p) || p.pos)===m.s.role)).map(p=>count(p.minutes)||0);
    const now=preseason || m.isTeam ? 0 : Math.max(0,...times);
    const why=preseason ? '새 시즌이 시작되면 이번 시즌 기록만 비교해요.' :
      m.pool.length ? '함께 비교할 수 있는 시즌 기록이 두 가지 이상 필요해요.' :
      m.isTeam ? '첫 리그 경기 뒤 순위표가 들어오면 비교해요.' :
      '필드 선수가 '+need+'분 이상 뛰면 비교해요.'+(times.length ? ' 가장 긴 출전 시간은 '+now+'분이에요.' : '');
    return '<div class="ld71-box ld71-wait"><strong>'+why+'</strong><progress aria-label="비교 준비" max="'+need+'" value="'+
      Math.min(now,need)+'"></progress><small>'+(m.isTeam?'선수 기록은 선수 탭에서 확인할 수 있어요.':'최소 출전 시간과 위치를 바꿔 보세요.')+'</small></div>';
  }
  function render(d,ctx={}) {
    d=d||{};
    const key=JSON.stringify([d.careerRaw||d.career,d.career,d.club,d.division,d.season,!!d.archive]);
    if (key!==scope) {scope=key; mode='team'; team=fresh(); player=fresh();}
    Y.esCss?.('labdesk-css','v6-labdesk.css');
    latest={d,ctx};
    const m=model(d,ctx);
    latest.m=m;
    const body=m.selected && m.keys.length>=2 ? '<div class="ld71-main">'+graph(m)+comparison(m)+'</div>'+insights(m) : waiting(m);
    return '<div class="ld71 ld71-'+mode+'" style="--ld71-rows:'+Math.max(5,m.page.length)+'">'+toolbar(m)+body+'</div>';
  }
  function update(root,selector) {
    const parent=root.parentNode;
    if (!latest || !parent) return;
    root.outerHTML=render(latest.d,latest.ctx);
    parent.querySelector('.ld71 '+selector)?.focus({preventScroll:true});
  }
  function change(e) {
    const field=e.target.closest?.('#view-lab .ld71 select[data-ld71-field]');
    if (!field || !latest) return;
    const s=current(), k=field.dataset.ld71Field, val=field.value;
    if (!['x','y','mins','role','scenario'].includes(k)) return;
    if (k==='y' && s.x==='range' && val!=='order') s.x=val==='points'?'max':'points';
    if (k==='x' && val===s.y) s.y=s.x;
    if (k==='y' && val===s.x) s.x=s.y;
    s[k]=val;
    if (k==='mins' || k==='role') {s.page=0; s.selected='';}
    update(field.closest('.ld71'),'[data-ld71-field="'+k+'"]');
  }
  function click(e) {
    const b=e.target.closest?.('#view-lab .ld71 button');
    if (!b || b.disabled || !latest) return;
    const a=b.dataset, s=current(), m=latest.m;
    let back='';
    if (a.ld71Mode==='team' || a.ld71Mode==='player') {
      mode=a.ld71Mode;
      back='[data-ld71-mode="'+mode+'"]';
    } else if ('ld71Reset' in a) {
      if (mode==='team') team=fresh(); else player=fresh();
      back='[data-ld71-reset]';
    } else if (a.ld71Sort && (m.keys.includes(a.ld71Sort) || a.ld71Sort==='name')) {
      s.dir=s.order===a.ld71Sort ? -s.dir : ['name','pos'].includes(a.ld71Sort) ? 1 : -1;
      s.order=a.ld71Sort;
      s.page=0; s.selected='first';
      back='[data-ld71-sort="'+s.order+'"]';
    } else if (a.ld71Page) {
      s.page+=+a.ld71Page; s.selected='first';
      back='[data-ld71-page]:not(:disabled)';
    } else if ('ld71Select' in a && m.page[+a.ld71Select]) {
      s.selected=m.page[+a.ld71Select].key;
      back=(b.closest('.ld71-data')?'.ld71-data ':'.ld71-graph ')+'[data-ld71-select="'+a.ld71Select+'"]';
    } else if ('ld71Shot' in a) {
      const box=b.closest('.ld71-data');
      const save=()=>{if (box?.isConnected) Y.mods.labx?.snap(box);};
      if (Y.mods.labx) save(); else Y.loadMod?.('labx',save);
      return;
    } else return;
    update(b.closest('.ld71'),back);
  }
  document.addEventListener('click',click);
  document.addEventListener('change',change);
  Y.mods.labdesk={render};
})(window.YG);
