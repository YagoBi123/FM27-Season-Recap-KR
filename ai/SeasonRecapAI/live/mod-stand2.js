/* Stand 2. Only loaded on a newspaper surface. No polling, game commands, or network reads. */
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.stand2) return;
  const api = {}, styles = [], sessions = new WeakMap();
  const outlets = ['daily','whistle','locker','offside','pitch','chron','terrace','board'];
  const english = ['FM Sports Daily','Daily Whistle','Sunday Locker Room','Offside TV','Inside Pitch','The Chronicle','The Terrace','Back of the Net'];
  const korean = ['FM 스포츠 데일리','데일리 휘슬','선데이 라커룸','오프사이드 TV','인사이드 피치','크로니클','더 테라스','백 오브 더 넷'];
  const genres = ['종합 일간','타블로이드','가상 칼럼','방송 · 토론','데이터 분석','구단 소식','팬진 · 가상 기고','팬 게시판'];
  const str = x => x == null ? '' : String(x);
  const e = x => str(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const rawButton = (act, html, val='', cls='') => '<button type="button" class="s2-btn '+e(cls)+'" data-s2="'+e(act)+'" data-val="'+e(val)+'">'+html+'</button>';
  const button = (act,text,val,cls) => rawButton(act,e(text),val,cls);
  const day = g => str(g && g.date).slice(0,10);
  const natural = x => (typeof x==='number'||typeof x==='string' && /^\d+$/.test(x)) && Number.isSafeInteger(+x) && +x >= 0;
  const playing = d => !!(d.liveMatch && d.liveMatch.match && d.liveMatch.match.live && !d.liveMatch.match.done);
  const inScope = (d,i) => i && i.club === d.club && i.season === d.season;
  const scope = d => JSON.stringify([d.career||'',d.club,d.season]);
  // This key lives inside a career book. A result change is a new edition of the same fixture.
  function gameId(d,g) {
    return JSON.stringify([d.club,d.season,day(g),g && g.opp,g && g.comp,g && g.home]);
  }
  function versionId(d,g) {
    return gameId(d,g)+(g ? '/'+g.gf+'-'+g.ga : '/mid/'+((d.status||{}).played||0));
  }
  function games(d) {
    const gd = str(d.gameDate).slice(0,10);
    return (Array.isArray(d.recent) ? d.recent : []).filter(g => g && day(g) && g.opp && natural(g.gf) && natural(g.ga) &&
      (!gd || day(g)<=gd) && !(g.live && !g.done) && !g.cancelled && !g.abandoned && !g.postponed && g.done!==false)
      .slice().sort((a,b)=>day(b).localeCompare(day(a))).slice(0,8);
  }
  const isCurrent = (d,g) => !g || versionId(d,g)===versionId(d,games(d)[0]);
  const result = g => +g.gf>+g.ga ? '승' : +g.gf===+g.ga ? '무' : '패';
  const score = g => g.gf+'–'+g.ga+' '+result(g);
  const caption = (d,g) => g ? [day(g).slice(5).replace('-','.'),g.opp,score(g)].join(' · ') :
    d.seasonComplete ? '시즌 결산' : (d.status||{}).played ? '시즌 중간판' : '개막 전';
  const bytes = x => new TextEncoder().encode(JSON.stringify(x)).length;
  const storageKey = d => Y.careerKey(d,'stand2');
  let memo, memKey, memRaw;
  function read(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
  function getBook(d) {
    const k=storageKey(d), raw=read(k);
    if (memo && k===memKey && raw===memRaw) return memo;
    let b, old;
    try { b=JSON.parse(raw); } catch (_) {}
    if (!b || b.v!==2 || !Array.isArray(b.issues)) b={v:2,issues:[]};
    if (!b.prefs || typeof b.prefs!=='object') {
      try { old=JSON.parse(read('yagobi.outlets')); } catch (_) {}
      b.prefs=old && typeof old==='object'?old:{};
    }
    const p=b.prefs, sub=p.sub||{};
    p.star=outlets.includes(p.star)?p.star:'daily';
    p.en=p.en!==false;
    p.order=Array.from(new Set([...(Array.isArray(p.order)?p.order:[]),...outlets])).filter(x=>outlets.includes(x));
    p.sub={}; outlets.forEach(o=>{ p.sub[o]=sub[o]!==false; });
    if(!p.sub[p.star]) p.star=p.order.find(o=>p.sub[o])||'daily';
    p.sub[p.star]=true;
    p.mode=p.mode==='one'?'one':'rack';
    if (!p.sub[p.cur]) p.cur=p.star;
    b.issues=b.issues.filter(i=>i && i.id && i.articles);
    memKey=k; memRaw=raw; memo=b;
    return b;
  }
  function name(k,d) {
    const i=outlets.indexOf(k);
    const b=memKey===storageKey(d) && memo || getBook(d);
    return b.prefs.en ? english[i] : (k==='chron' ? (d.club||'')+' ' : '')+korean[i];
  }
  function save(d,b) {
    if (!d.club || playing(d)) return false;
    if (api.homeNames) api.homeNames(d,b);
    if (api.trim && !api.trim(d,b)) { memo=null; return false; }
    const raw=JSON.stringify(b), k=storageKey(d);
    try {
      if (raw!==read(k)) {localStorage.setItem(k,raw); if(api.refreshHome) api.refreshHome(d,b);}
      memRaw=raw; memKey=k; memo=b;
      return true;
    } catch (_) { memo=null; return false; }
  }
  function install() {
    if (document.getElementById('stand2-style')) return;
    const css=document.createElement('style'); css.id='stand2-style'; css.textContent=styles.join('\n'); document.head.appendChild(css);
  }
  function fonts(heavy,serif) {
    if (!Y.loadMod) return;
    if (heavy) Y.loadMod('olfont');
    if (serif) Y.loadMod('olserif');
  }
  function art(v,body) { return '<svg viewBox="0 0 '+v+'" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">'+body+'</svg>'; }
  function kit(no,label) {
    const short=str(label).trim().split(/\s+/).pop().slice(0,12);
    return art('180 180','<g transform="rotate(-7 90 90)"><path fill="#87233d" stroke="#f1cd8a" stroke-width="2" d="M68 12q22 19 44 0l31 10 31 41-27 20-9-12v99H42V71L33 83 6 63l31-41z"/>'+
      '<path fill="#edb550" d="M65 14q25 30 50 0l-6-4q-19 14-38 0zM11 56l28 19-6 8-27-20zm158 0-28 19 6 8 27-20zM42 158h96v5H42z"/>'+
      '<g text-anchor="middle" fill="#fff2ce"><text x="90" y="55" font-size="12" font-weight="bold">'+e(short)+'</text><text font-family="Anton,Arial" font-size="73" x="90" y="139">'+e(no)+'</text></g></g>');
  }
  function ball() {
    return art('200 180','<g transform="translate(98 90) rotate(16)" fill="#241b22"><circle r="78" fill="#ffeaca" stroke="#251923" stroke-width="5"/>'+
      '<path d="M-3-34 29-14 18 22-18 22-29-14ZM-30-72-10-54 13-54 27-73Q0-86-30-72M74-24 55-21 47 5 70 31Q84 2 74-24M42 63 38 43 9 48-3 78Q28 78 42 63M-61 48-40 46-37 23-60 9-76 16Q-74 33-61 48M-69-36-50-29-36-57-43-64Q-64-51-69-36"/><path d="M-3-34 0-61M25-12 57-13M15 21 27 47M-18 22-42 30M-28-14-53-43M-53-40-63 20M-46-60-20-70M-46 42 14 65M37 49 60 11M9-61 57-15" fill="none" stroke="#251923" stroke-width="3"/></g>');
  }
  function skyline() {
    function lights(x,y,s) {
      return '<g transform="translate('+x+' '+y+') scale('+s+') rotate(-5)" fill="#371b2c"><path d="M30 0 17 120h6L33 17l8 103h7L36 0"/><rect width="68" height="33"/>'+
        Array.from({length:18},(_,i)=>'<circle cx="'+(6+i%6*11)+'" cy="'+(6+11*Math.floor(i/6))+'" r="3.8" fill="#ffdda2"/>').join('')+'</g>';
    }
    return art('620 200','<path fill="#f9d593" d="M0 0H620V200H0z"/><circle cx="445" cy="92" r="74" fill="#edac47"/>'+
      '<path fill="#be5b3a" d="M0 115l17-24 18 11 28-15 73 19 38-14 34 8 3-71h8l3 77 35-10 2-46h5l4 53 26-11V63h20v30l40 14 32-19 21 10 12-9 22 10 29-10 26 15 32-16 5-76h7l4 93 26-15 17 11 19-18 29 18v70H0z"/>'+
      '<path stroke="#843147" stroke-width="2" fill="none" d="M113 43q6-2 11 4q3-7 12-7m22-10q7-2 11 5q3-7 10-6M378 37q6-2 10 4q3-7 11-7"/>'+
      '<path fill="#8e2941" d="M0 109l55-12 116 28 190-17 164 13 95-26v105H0Z"/>'+
      '<path fill="#301a2c" d="M0 66l227 57 12 17-52-6v17l196-12 237-46v107H0z"/><path d="M0 67l227 57 12 16-235-49M290 156l330-63M10 176l251-15 359-54" stroke="#efb65d" stroke-width="3" fill="none"/>'+
      lights(53,17,1)+lights(494,47,.68)+'<path fill="#882a43" d="M0 170l180-4 147 34H0zM152 166l228-12 240 11v35H297z"/><path d="M0 189q80-15 134 0t180 0 155 0 156-6" stroke="#392033" stroke-width="11" fill="none"/>');
  }
  const artBox=(cls,h)=>'<span class="s2-art '+cls+'">'+h+'</span>';
  function baseArticle(d,g,f,k) {
    const st=d.status||{}, now=isCurrent(d,g), sq=now?(d.squad||[]).filter(p=>p && p.name):[];
    const top=field=>sq.filter(p=>natural(p[field]) && +p[field]>0).sort((a,b)=>+b[field]-a[field])[0];
    const sl=top('goals'), as=top('assists'), lead=f.lead||caption(d,g);
    const rec=g ? g.opp+'전 '+score(g) : lead;
    const stat=natural(st.goalsFor)&&natural(st.goalsAgainst) ? st.goalsFor+'골, '+st.goalsAgainst+'실점' : '';
    const contracts=sq.filter(p=>/^\d{4}-\d\d-\d\d$/.test(p.contract||'') && (!d.gameDate || p.contract>=str(d.gameDate).slice(0,10))).sort((a,b)=>a.contract.localeCompare(b.contract));
    const first=contracts[0], n=first && contracts.filter(p=>p.contract===first.contract).length;
    let title=rec, lines=[lead], player;
    if (k==='daily') {
      if (!g && natural(st.position) && natural(st.points)) title=(st.unbeatenRun>=2 ? st.unbeatenRun+'경기 무패, ' : '')+'승점 '+st.points+'로 '+st.position+'위';
      if (g && f.scorers.length) lines.push('득점 명단 · '+f.scorers.map(p=>p.name).join(', '));
      if (now && !g && [st.won,st.drawn,st.lost].every(natural)) lines.push('리그에서 '+st.won+'승 '+st.drawn+'무 '+st.lost+'패를 기록했다.');
    } else if (k==='whistle') {
      title=g ? (+g.gf===1&&+g.ga===0 ? '한 골이면 충분했다!' : g.gf+'–'+g.ga+'! '+(result(g)==='승'?'승리를 잡았다':result(g)==='패'?'아쉬운 패배':'끝내 무승부')) : sl?sl.name+' '+sl.goals+'골!':'오늘의 승부';
      if(sl) lines.push('선수단 누적 · '+sl.name+' '+sl.goals+'골');
    } else if (k==='locker') {
      title=first ? first.contract.slice(0,7).replace('-','년 ')+'월 계약 만료 '+n+'명' : '다음 선발의 조건은?';
      if (first) { player=first; lines=[first.name+' · 계약 만료일 '+first.contract, '어느 포지션부터 다음 시즌을 준비할까?']; }
    } else if (k==='offside') {
      title=now && stat ? stat+' 어디가 과제일까?' : '승부를 가른 기록은?';
      if(now && stat) lines=['리그 누적 '+stat, '공격과 수비 중 어디부터 손볼까?'];
    } else if(k==='pitch') {
      const a=f.headers;
      if(!g && a) { title='헤더 성공 '+a.count+'회'+(a.rank?' · 리그 '+a.rank:''); lines=[a.name, '성공 횟수와 성공률을 나눠 읽는다.']; }
      else { title=g?g.gf+'–'+g.ga+', 기록으로 본 승부':'숫자로 읽는 시즌'; }
    } else if(k==='chron') title=(d.club||'우리 팀')+'의 '+(g?'경기 일지':'시즌 일지');
    else if(k==='terrace') {
      title=as ? as.name+'의 마지막 패스' : '다시 응원석에서';
      if (as) lines=['선수단 누적 · '+as.name+' '+as.assists+'도움'];
    } else if(k==='board') title=api.boardTitle ? api.boardTitle(d,g,f) : '다음 경기, 무엇을 바꿀까?';
    const a={title,lines};
    if(player && player.number) { a.no=player.number; a.by=player.name; }
    return a;
  }
  function issueFor(d,g,f,book) {
    const id=versionId(d,g), key=gameId(d,g);
    const found=book.issues.find(i=>i.id===id && inScope(d,i));
    if (found && outlets.every(k=>found.articles[k])) return found;
    const issue=found ? {...found,articles:{...found.articles},partial:true} : {id,key,club:d.club,season:d.season,date:day(g),opp:g&&g.opp,comp:g&&g.comp,home:g&&g.home,
      gf:g&&g.gf,ga:g&&g.ga,star:book.prefs.star,articles:{}};
    if (!found && api.boardStamp) api.boardStamp(d,g,f,issue,book);
    for (const k of outlets) {
      if (issue.articles[k]) continue;
      const base=baseArticle(d,g,f,k);
      issue.articles[k]=api.edit ? api.edit(d,g,f,book,issue,k,base) : base;
    }
    return issue;
  }
  function cover(d,k,i,p) {
    const a=i.articles[k], j=outlets.indexOf(k);
    const image=k==='daily'||k==='chron' ? artBox('s2-sky',skyline()) :
      k==='whistle'?artBox('s2-ball',ball()) : k==='locker'&&a.no?artBox('s2-kit',kit(a.no,a.by)):
      k==='terrace'?'<span class="s2-scarf">'+e(d.club)+'</span>':
      k==='pitch'?'<span class="s2-mesh"></span>':'';
    const body='<span class="s2-mast">'+e(name(k,d))+'</span><span class="s2-cover-body">'+image+
      '<strong>'+e(a.title)+'</strong></span><span class="s2-foot"><span>'+(p.star===k?'★ 대표 · ':'')+genres[j]+'</span><b>→</b></span>';
    return rawButton('read',body,k,'s2-cover s2-'+k+(!p.sub[k]?' off':''));
  }
  function settings(d,p,s) {
    return '<div class="s2-panel"><div class="s2-between"><h2 class="s2-title">구독 관리</h2><div class="s2-row">제호 '+
      button('lang','영어','en',p.en?'s2-primary':'')+button('lang','한글','ko',!p.en?'s2-primary':'')+button('close','완료')+'</div></div>'+
      '<p class="s2-muted">순서는 줄을 끌거나 화살표로 바꾸세요. 대표 매체는 홈의 첫 기사에 표시됩니다.</p>'+
      p.order.map((k,j)=>'<div class="s2-between s2-edit" draggable="true" data-move="'+k+'"><b>☷　'+e(name(k,d))+'</b><span class="s2-row">'+
        button('sub',p.sub[k]?'✓ 구독 중':'구독하기',k)+button('star',p.star===k?'★ 대표':'대표로',k,p.star===k?'s2-primary':'')+
        button('up','↑',k)+button('down','↓',k)+'</span></div>').join('')+
        '<div class="s2-row">'+button('all',s.all?'구독 매체만':'전체 매체 보기')+button('reset','기본 순서')+'</div></div>';
  }
  function nav(d,s) {
    const tab=(k,t)=>button('tab',t,k,'s2-tab'+(s.tab===k?' s2-on':''));
    return '<div class="s2-nav"><b class="s2-brand">▤　신문</b>'+tab('today','오늘 신문')+tab('stand','가판대')+
      (api.archive?tab('archive','보관함'):'')+(api.predictions?tab('pred','적중판'):'')+
      '<span class="s2-team">'+e(d.club)+'　'+e(d.season)+'</span>'+button('settings','구독 관리')+'</div>';
  }
  function readTools(d,g,s,i,b,f) {
    const k=s.outlet;
    return '<div class="s2-between s2-tools"><div class="s2-row">'+button('rack','← 진열대')+button('switch',name(k,d)+' ▾')+
      (api.editions?button('dates',caption(d,g)+' ▾'):'')+'</div><div class="s2-row">'+
      (api.daily&&k==='daily'?button('full',s.full?'요약':'전문 읽기')+button('zoom',s.zoom?'맞쪽 보기':'글자 확대'):'')+
      (api.compare && k!=='board'?button('compare','시선 비교'):'')+
      (api.sourcePanel?button('sources','기록 근거'):'')+
      (api.archive?button('arc-save',api.saved(b,i,k)?'✓ 스크랩됨':'스크랩'):'')+'</div></div>';
  }
  function paper(d,g,s,i,b,f) {
    const k=s.outlet, a=i.articles[k];
    if(k==='daily' && api.daily) return api.daily(d,g,f,b,s,i,a);
    if(k==='chron' && api.series) return api.series(d,g,b,i,a);
    if(k==='board' && api.voices) return api.voices(d,g,f,b,s,i,a);
    if(k==='pitch' && api.sourcePanel && !g) return api.sourcePanel(d,g,f);
    const debate=api.opinion && ['terrace','locker','offside'].includes(k) ? api.opinion(d,g,f,k,a,i) : '';
    return '<article class="s2-article s2-'+k+'"><div class="s2-mast">'+e(name(k,d))+'</div><div class="s2-poster">'+
      '<div><span>'+e(g?[g.comp,caption(d,g)].filter(Boolean).join(' · '):caption(d,g))+'</span><h2>'+e(a.title)+'</h2></div>'+
      (k==='whistle'?artBox('s2-globe',ball()):a.no?artBox('s2-globe',kit(a.no,a.by)):k==='terrace'?'<span class="s2-scarf">'+e(d.club)+'</span>':'')+'</div>'+
      '<div class="s2-copy">'+a.lines.map(x=>'<p>'+e(x)+'</p>').join('')+
      (k==='pitch' && api.sourcePanel?button('sources','기록표 열기 →'):'')+debate+'</div></article>';
  }
  function paint(ctx) {
    const {host,d,s}=ctx, b=getBook(d), p=b.prefs, list=games(d), latest=list[0]||null;
    ctx.book=b;
    let body='', g=list.find(x=>versionId(d,x)===s.selected)||null;
    if(!s.selected) { g=latest; s.selected=versionId(d,g); }
    if (!g && (latest || s.selected!==versionId(d,null))) {s.missing=true; if(!s.clip) s.clip=s.selected;}
    if (g) {s.missing=false; s.clip=null;}
    if(s.unread===s.selected) s.unread='';
    const frozen=playing(d);
    if(frozen) body='<p class="s2-panel">경기가 끝난 뒤 신문을 열 수 있습니다.</p>';
    else {
      const reader=s.tab==='stand'||s.tab==='today';
      const need=!s.missing && (reader || s.tab==='pred');
      const f=need && api.facts ? api.facts(d,g) : {lead:g?caption(d,g):(d.club||'')+' 시즌 기록',scorers:[],news:[]};
      ctx.f=f; ctx.g=g;
      const i=need ? issueFor(d,g,f,b) : null; ctx.issue=i;
      if(f.ai && api.checkAI && !api.checkAI(d,b,i,f)) f.ai='';
      s.issueNews=f.news.slice(0,3);
      if (api.publish && i) api.publish(d,b,i,g,s);
      else if(api.syncPred && api.syncPred(d,b)) save(d,b);
      if (s.panel==='settings') body=settings(d,p,s);
      else if (s.tab==='archive' && api.archive) body=api.archive(d,b,s);
      else if (s.tab==='pred' && api.predictions) body=api.predictions(d,b,s);
      else if (s.missing) body=(api.clip && api.clip(d,b,s))||'<div class="s2-panel">이 호의 기록이 없습니다. '+button('latest','최신 호로','','s2-primary')+'</div>';
      else if (s.panel==='dates' && api.editions) body=api.editions(d,g,s,b,i,f);
      else if (s.panel==='compare' && api.compare) body=api.compare(d,g,s,i);
      else if (s.panel==='sources' && api.sourcePanel) body=api.sourcePanel(d,g,f,s.sourceMode);
      else if (s.mode==='rack') {
        fonts(true,true);
        body='<div class="s2-between s2-tools"><div class="s2-row"><h2 class="s2-title">진열대</h2><span class="s2-muted">신문·방송 7곳　/　팬 게시판 1곳</span></div><div class="s2-row">'+
          (api.editions?button('dates',caption(d,g)+' ▾'):'')+button('one','한 곳씩')+
          (p.order.some(k=>!p.sub[k])?button('all',s.all?'구독만':'전체 매체'):'')+'</div></div>'+
          (!g?'<p class="s2-muted">'+(d.status&&d.status.played?'경기별 기록이 없어 시즌 누적으로 구성했습니다.':(d.next||[])[0]?'다음 경기 · '+e(d.next[0].date)+' '+e(d.next[0].opp):'첫 경기가 끝나면 경기 신문이 도착합니다.')+'</p>':'')+
          '<div class="s2-grid">'+p.order.filter(k=>s.all||p.sub[k]).map(k=>cover(d,k,i,p)).join('')+'</div>'+
          '<div class="s2-between s2-help"><span>표지를 눌러 기사를 읽으세요. 구독과 순서는 구독 관리에서 바꿀 수 있습니다.</span><span>Enter　열기　　 Esc　진열대</span></div>';
      } else {
        fonts(['whistle','offside','chron','board','pitch'].includes(s.outlet),['daily','chron','terrace'].includes(s.outlet));
        body=readTools(d,g,s,i,b,f)+(s.panel==='switch'?'<div class="s2-row s2-panel">'+p.order.map(k=>button('read',name(k,d),k,k===s.outlet?'s2-primary':'')).join('')+'</div>':'')+paper(d,g,s,i,b,f);
      }
    }
    host.innerHTML='<div class="s2" lang="ko">'+nav(d,s)+(api.notices&&!frozen?api.notices(d,s,b,ctx.issue):'')+
      (s.note?'<div class="s2-alert" role="status">'+e(s.note)+'</div>':'')+body+'</div>';
    // Keep Pixel Town's direct navigation contract without loading the legacy reader.
    const hooks=document.createElement('div'); hooks.hidden=true;
    function hook(data,a,v,cls) {
      const node=document.createElement('button'); node.type='button'; node.setAttribute('data-ol'+data,v);
      node.dataset.s2=a; node.dataset.val=v; node.className=cls||''; hooks.appendChild(node);
    }
    hook('mode','rack','rack'); hook('mode','one','one'); hook('book','legacy-book','t',s.tab==='archive'?'on':'');
    list.forEach((x,j)=>hook('date','legacy-date',j)); outlets.forEach(k=>hook('pick','read',k));
    host.appendChild(hooks); ctx.raw=memRaw;
  }
  function select(s,k) {
    s.outlet=k; s.mode='one'; s.panel=''; s.page=0; s.full=false; s.zoom=false; s.ai=false;
    if(k!=='daily') s.tab='stand';
  }
  function move(p,k,j) {
    if (!p.order.includes(k)) return;
    p.order.splice(p.order.indexOf(k),1);
    p.order.splice(Math.max(0,Math.min(p.order.length,j)),0,k);
  }
  function action(ctx,act,val,el) {
    const {d,s,host,book:b,issue:i}=ctx, p=b.prefs;
    if(playing(d)) return;
    let dirty=false;
    s.note='';
    if (act==='tab') {
      s.panel=''; s.tab=val;
      if(val==='stand' && s.missing) {s.selected='';s.missing=false;s.clip=null;}
      if(val==='today') { s.missing=false; s.selected=''; select(s,'daily'); }
      if(val==='stand') s.mode='rack';
    } else if (act==='settings') s.panel='settings';
    else if(act==='close') { if(s.panel) s.panel=''; else {s.mode='rack';s.tab='stand';} }
    else if(act==='lang') { p.en=val==='en'; dirty=true; }
    else if(act==='sub' && outlets.includes(val)) {
      if(p.sub[val] && p.order.filter(k=>p.sub[k]).length===1) s.note='한 곳 이상 구독해 주세요.';
      else { p.sub[val]=!p.sub[val]; if(!p.sub[p.star]) p.star=p.order.find(k=>p.sub[k]); dirty=true; }
    } else if(act==='star' && outlets.includes(val)) { p.star=val; p.sub[val]=true; dirty=true; }
    else if (act==='up'||act==='down') { move(p,val,p.order.indexOf(val)+(act==='up'?-1:1)); dirty=true; }
    else if (act==='reset') { p.order=outlets.slice(); dirty=true; }
    else if (act==='all') { s.all=!s.all; s.panel=''; s.tab='stand'; s.mode='rack'; }
    else if (act==='switch') s.panel=s.panel==='switch'?'':'switch';
    else if (act==='read' && outlets.includes(val)) {select(s,val); s.tab='stand'; p.cur=val; p.mode='one'; dirty=true;}
    else if(act==='rack') {s.panel='';s.mode=p.mode='rack';s.tab='stand';dirty=true;}
    else if(act==='one') {s.tab='stand';select(s,p.sub[p.cur]?p.cur:p.star);p.mode='one';dirty=true;}
    else if(act==='latest') {s.panel='';s.selected='';s.clip=null;s.missing=false;s.page=0;s.tab='stand';}
    else if(act==='compare') {s.panel='compare';s.against=val;}
    else if(act==='sources'||act==='headers') {s.panel='sources'; s.sourceMode=act;}
    else if(act==='full') {s.full=!s.full;s.page=0;}
    else if(act==='zoom') s.zoom=!s.zoom;
    else if(act==='ai') s.ai=!s.ai;
    else if(act==='page') {s.page=+val;s.full=true;}
    else if(act==='legacy-book') { s.tab=s.tab==='archive'?'stand':'archive';s.panel=''; }
    else if(act==='legacy-date') {const g=games(d)[+val];if(g){s.selected=versionId(d,g);s.missing=false;s.page=0;s.panel='';s.tab='stand';}}
    else if(act.startsWith('arc-') && api.archiveAction) dirty=api.archiveAction(act,val,d,b,s,i);
    else if(act.startsWith('voice-') && api.voiceAction) {
      const saved=i && b.issues.find(x=>x.id===i.id);
      dirty=api.voiceAction(act,val,d,b,s,saved||i,host);
    }
    else if(act.startsWith('pred-') && api.predictAction) api.predictAction(act,val,d,b,s);
    else if(api.editionAction) api.editionAction(ctx,act,val);
    if(dirty && !save(d,b)) s.note='저장할 수 없습니다. 저장 공간과 접근 권한을 확인하세요.';
    paint(ctx);
    const match=[...host.querySelectorAll('.s2 [data-s2]')].find(x=>x.dataset.s2===act&&x.dataset.val===val);
    if(match) match.focus({preventScroll:true});
    if(api.restore) api.restore(ctx);
  }
  function bind(host) {
    host.addEventListener('click',ev=>{
      const t=ev.target.closest('[data-s2]'), ctx=sessions.get(host);
      if (!ctx||!t||!host.contains(t)) return;
      ev.preventDefault(); ev.stopPropagation(); action(ctx,t.dataset.s2,t.dataset.val||'',t);
    });
    host.addEventListener('keydown',ev=>{
      if (ev.target.closest('textarea,input,select,[contenteditable=true]')) return;
      const ctx=sessions.get(host); if (!ctx) return;
      const {s}=ctx;
      let a='';
      if(ev.key==='Escape') a=s.panel?'close':'rack';
      if(!s.panel && s.mode==='one' && s.outlet==='daily' && (s.tab==='stand'||s.tab==='today') && s.pages && /^Arrow(Left|Right)$/.test(ev.key)) {
        const n=s.page+(ev.key==='ArrowLeft'?-1:1);
        if(n>=0 && n<s.pages) {ev.preventDefault();ev.stopPropagation();action(ctx,'page',String(n));}
      }
      if(a) {ev.preventDefault();ev.stopPropagation();action(ctx,a,'');}
    });
    let drag;
    host.addEventListener('dragstart',ev=>{const x=ev.target.closest('[data-move]');drag=x&&x.dataset.move;});
    host.addEventListener('dragover',ev=>{if(drag&&ev.target.closest('[data-move]'))ev.preventDefault();});
    host.addEventListener('drop',ev=>{
      const c=sessions.get(host), t=ev.target.closest('[data-move]');
      if(c&&t&&drag){ev.preventDefault();const p=c.book.prefs;move(p,drag,p.order.indexOf(t.dataset.move));save(c.d,c.book);paint(c);}
      drag=null;
    });
    host.addEventListener('dragend',()=>{drag=null;});
  }
  function render(d,host,today=false,jump=null) {
    if(!host || !d) return;
    install();
    let ctx=sessions.get(host);
    if (!ctx) bind(host);
    if(!ctx || ctx.scope!==scope(d)) {
      const p=getBook(d).prefs;
      ctx={host,scope:scope(d),s:{tab:today?'today':'stand',mode:today?'one':p.mode,outlet:today?'daily':p.cur,page:0,panel:'',selected:'',history:[]}};
      sessions.set(host,ctx);
    }
    const key=JSON.stringify([games(d).map(g=>versionId(d,g)),d.gameDate,playing(d),d.seasonComplete,
      d.ai && d.ai.writtenAt, d.next && d.next[0] && gameId(d,d.next[0]), d.status && d.status.points]);
    ctx.d=d;
    if(!jump && key===ctx.sig && host.querySelector('.s2') && getBook(d)===ctx.book && ctx.raw===memRaw) return;
    ctx.sig=key;
    if(api.arrive) api.arrive(ctx,jump);
    paint(ctx);
    if(api.restore) api.restore(ctx);
  }
  api.render=render;
  api.paper=(d,host)=>render(d,host,true);
  Y.mods.stand2=api;
  styles.push(`
.s2{--gold:#f5bb53;--muted:#b7c1c8;--line:#3d444b;--paper:#f5f0e4;--ink:#1c2224;--ser:Georgia,"Yagobi Paper Serif","Noto Serif KR",serif;--fat:Anton,"Black Han Sans","Malgun Gothic",sans-serif;
 container:stand2/inline-size;box-sizing:border-box;margin:0 auto;width:100%;max-width:1520px;min-width:0;padding:0 clamp(12px,1.5vw,26px) 20px;
 background:#161a1e;color:#f4f4ee;font:15px/1.56 Arial,"Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;letter-spacing:-.025em;word-break:keep-all;overflow-wrap:anywhere;border-radius:10px}
.s2 *{box-sizing:border-box;min-width:0}
.s2 :is(p,h2,h3,h4){color:inherit;margin:.55em 0;line-height:1.6}
.s2 :is(section,article,header,footer,aside,nav){position:static;width:auto;max-width:none;height:auto;background:none;padding:0;margin:0;box-shadow:none;border:none}
.s2 button.s2-btn{margin:0;padding:7px 13px;height:auto;min-height:36px;font:bold 14px/1.45 Arial,"Malgun Gothic",sans-serif;white-space:normal;
 letter-spacing:-.025em;border:1px solid #495159;border-radius:5px;color:#eef0ee;background:#242a30;cursor:pointer;text-align:center;text-transform:none;overflow-wrap:anywhere;box-shadow:none;transition:filter .12s}
.s2 .s2-btn:hover{filter:brightness(1.13);border-color:#b49e73}
.s2 :focus-visible{outline:3px solid #ffcb65;outline-offset:3px}
.s2 button.s2-primary,.s2 .s2-btn.is-on{background:#f5bb53;border-color:#f5bb53;color:#1f1c17}
.s2 .s2-row,.s2 .s2-between,.s2 .s2-nav{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.s2 .s2-between{justify-content:space-between}
.s2 .s2-panel{background:#20252a;color:#f1f3f4;border:1px solid #3d444b;border-radius:7px;padding:18px}
.s2 .s2-muted,.s2 .s2-help{color:#b7c1c8;font-size:14px}
.s2 .s2-gold{color:#f5bb53}
.s2 .s2-tag,.s2 .s2-alert{background:#3d3323;border:1px solid #7d6433;color:#ffcf79;border-radius:4px;padding:4px 9px;font-size:13px}
.s2 .s2-alert{padding:11px 14px;margin:8px 0}
.s2 .s2-title{color:#f5f5f2;font:bold clamp(22px,2.5cqw,29px)/1.36 Arial,"Malgun Gothic",sans-serif;letter-spacing:-.05em;margin:0}
.s2 .s2-nav{min-height:65px;border-bottom:1px solid var(--line);gap:6px 17px;padding:8px 0}
.s2 .s2-brand{font-size:19px;border-right:1px solid #41464b;padding-right:18px;color:#ffcd73}
.s2 .s2-btn.s2-tab{min-height:42px;color:#c6cdd1;border:0;background:none;border-bottom:3px solid transparent;border-radius:0;padding:8px 4px}
.s2 .s2-btn.s2-on{color:#f5bb53;border-color:#f5bb53}
.s2 .s2-team{margin-left:auto;font-size:14px;color:white;font-weight:bold}
.s2 .s2-team:before{content:'';display:inline-block;width:17px;height:16px;vertical-align:middle;transform:skew(-10deg);background:linear-gradient(110deg,#a93152 0 33%,#fcc053 33% 65%,#a93152 65%);margin-right:10px}
.s2 .s2-tools{padding:16px 0;min-height:76px}
.s2 .s2-edit{padding:9px 0;border-top:1px solid #3a444b;cursor:move}
.s2 .s2-help{padding-top:20px}
.s2 .s2-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:clamp(10px,1.35cqw,20px)}
.s2 button.s2-cover{display:flex;flex-direction:column;padding:0;text-align:left;min-height:clamp(245px,24cqw,340px);width:100%;border:1px solid #ffffff21;border-radius:5px;box-shadow:0 3px 6px #0003}
.s2 .s2-mast{display:block;padding:10px 5px;border-bottom:3px double currentColor;width:90%;margin:0 auto;text-align:center;font:800 clamp(20px,2.35cqw,34px)/1.35 var(--ser);letter-spacing:-.052em}
.s2 .s2-foot{display:flex;justify-content:space-between;gap:8px;width:100%;font-size:13px;border-top:1px solid #89898966;background:#10141b0a;padding:9px 12px}
.s2 .s2-cover-body{flex:1;display:flex;flex-direction:column;justify-content:center;gap:12px;padding:13px;width:100%;position:relative}
.s2 .s2-cover-body strong{display:block;font-size:clamp(19px,2.16cqw,32px);letter-spacing:-.05em;line-height:1.36}
.s2 .s2-art{display:block}.s2 .s2-art svg{display:block;width:100%;height:100%}
.s2 .s2-sky{order:2;height:clamp(63px,7.1cqw,110px);margin:auto -13px -13px}
.s2 .s2-ball,.s2 .s2-kit{position:absolute;right:0;width:42%;aspect-ratio:1}
.s2 .s2-ball+strong,.s2 .s2-kit+strong{width:61%}
.s2 .s2-scarf{display:block;font:bold clamp(16px,1.7cqw,24px)/1.4 Arial,"Malgun Gothic",sans-serif;text-align:center;background:#882341;color:#ffdf8d;padding:.42em;border-block:5px double #f4cd70;transform:rotate(-4deg);margin:6px}
.s2 .s2-mesh{height:46px;order:2;background:radial-gradient(#176d62 2.5px,transparent 3px) 0 0 / 10px 10px}
.s2 :is(button.s2-cover,article.s2-article).s2-daily{background:#f5f0e4;color:#272320}
.s2 :is(button.s2-cover,article.s2-article).s2-whistle{color:white;background:#c72a20}
.s2 :is(button.s2-cover,article.s2-article).s2-locker{background:#30243a;color:#faefff}
.s2 :is(button.s2-cover,article.s2-article).s2-offside{background:#22272c;color:#ffe16b}
.s2 :is(button.s2-cover,article.s2-article).s2-pitch{background:#cce8df;color:#123f3a}
.s2 :is(button.s2-cover,article.s2-article).s2-chron{background:#7a233a;color:#fff0cf}
.s2 :is(button.s2-cover,article.s2-article).s2-terrace{background:#f4cd70;color:#311f23}
.s2 :is(button.s2-cover,article.s2-article).s2-board{background:#1f322d;color:#c1f7d7;border-color:#50715f}
.s2 :is(.s2-daily,.s2-chron,.s2-terrace) strong{font-family:var(--ser)}
.s2 .s2-whistle .s2-mast{font:italic 400 clamp(22px,2.6cqw,35px)/1.3 var(--fat);letter-spacing:.01em;background:#ae211d;width:100%;border:0}
.s2 .s2-whistle strong,.s2 .s2-offside strong{font:400 clamp(23px,2.75cqw,36px)/1.23 var(--fat)}
.s2 .s2-offside strong{background:#f6d45a;color:#232329;padding:.4em;transform:rotate(-3deg)}
.s2 .s2-locker .s2-mast{font-size:clamp(17px,1.83cqw,27px);font-style:italic;color:#efbcf9}
.s2 .s2-board .s2-mast,.s2 .s2-pitch .s2-mast{font-family:Arial,"Malgun Gothic",sans-serif;font-weight:900;letter-spacing:-.04em;text-align:left}
.s2 .s2-terrace .s2-mast,.s2 .s2-offside .s2-mast{font-family:var(--fat);font-weight:400;letter-spacing:.01em}
.s2 .s2-article{border-radius:6px;max-width:1100px;margin:0 auto}
.s2 .s2-article .s2-mast{font-size:clamp(29px,3.5cqw,48px)}
.s2 .s2-poster{display:flex;align-items:center;gap:20px;justify-content:space-between;padding:clamp(20px,4cqw,60px)}
.s2 .s2-globe{width:30%;flex:none}
.s2 .s2-poster h2{font:800 clamp(32px,5.5cqw,70px)/1.22 var(--ser);margin:15px 0}
.s2 :is(.s2-offside,.s2-whistle) .s2-poster h2{font:400 clamp(38px,6.6cqw,90px)/1.12 var(--fat)}
.s2 .s2-copy{padding:20px clamp(16px,4cqw,60px);font-size:17px;color:#272320;background:#f7efdc}
@container stand2 (max-width:899px){.s2 .s2-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.s2 .s2-team{display:none}.s2 .s2-nav{gap:7px}.s2 .s2-brand{padding-right:8px}}
@container stand2 (max-width:479px){.s2 .s2-grid{grid-template-columns:1fr}.s2 .s2-poster{display:block}.s2 .s2-brand{display:none}.s2 .s2-btn{min-height:44px}.s2 .s2-panel{padding:12px}}
@media(prefers-reduced-motion:reduce){.s2 button.s2-btn{transition:none}}
`);
  // 02. Join only the evidence for this fixture. Missing, ambiguous and zero are different states.
  (function () {
    const list = v => Array.isArray(v) ? v.filter(Boolean) : [];
    const norm = s => String(s == null ? '' : s).normalize('NFC').trim().replace(/\s+/g, ' ').toLowerCase();
    const eq = (a, b) => !!norm(a) && norm(a) === norm(b);
    const number = v => (typeof v === 'number' || typeof v === 'string' && v.trim()) && Number.isFinite(+v) && +v >= 0 ? +v : null;
    const count = v => Number.isInteger(number(v)) ? +v : null;
    const day = v => {
      const x = String(v || '').match(/^(\d{4})\D{1,3}(\d{1,2})\D{1,3}(\d{1,2})/);
      return x ? x[1] + '-' + x[2].padStart(2, '0') + '-' + x[3].padStart(2, '0') : '';
    };
    const unique = (rows, fn) => { const a = list(rows).filter(fn); return a.length === 1 ? a[0] : null; };
    api.squadPlayer = (d, key) => {
      const obj = key && typeof key === 'object';
      const id = obj ? key.id : /^\d+$/.test(String(key)) ? key : null;
      const n = obj ? key.name : key;
      if (id == null) return unique(d.squad, x => eq(x.name, n));
      const p = unique(d.squad, x => eq(x.id, id));
      return p && (!obj || !n || eq(p.name, n)) ? p : null;
    };

    function matchRecord(d, g) {
      if (!g || !day(g.date) || typeof g.home !== 'boolean' || !g.opp || !d.club) return null;
      let rows;
      try { rows = (Y.mcStore(d) || {}).list; } catch (_) { return null; }
      const version = r => r.matchId != null ? r.matchId : r.fixtureId;
      return unique(rows, r => {
        if (r.season && d.season && !eq(r.season, d.season)) return false;
        const exact = version(g) != null && version(r) != null;
        if (exact && !eq(version(g), version(r))) return false;
        if ((!exact || g.comp && r.comp) && !eq(g.comp, r.comp)) return false;
        if (r.mineHome != null && !!r.mineHome !== g.home) return false;
        return day(r.date) === day(g.date) && eq(r.home, g.home ? d.club : g.opp) &&
          eq(r.away, g.home ? g.opp : d.club) && count(r.hs) === +(g.home ? g.gf : g.ga) &&
          count(r.as) === +(g.home ? g.ga : g.gf);
      });
    }

    function scoreNames(d, g, rec, men) {
      if (!+g.gf) return [];
      const events = list(rec.ev).filter(x => x.k === 'goal' && x.home != null && !!x.home === g.home);
      if (events.length > +g.gf) return [];
      // An own goal is not a goal by the named attacker. Preserve the added-time notation.
      let goals = events.filter(x => x.who && !x.og).map(x => ({ name: x.who, time: x.tx || x.t }));
      if (!events.length && rec.scorers) {
        let last = '';
        String(rec.scorers).split(';').slice(g.home ? 0 : 1, g.home ? 1 : 2).join('').split(',').forEach(part => {
          if (/자책|own goal|\bo\.?g\b/i.test(part)) { last = ''; return; }
          const m = part.replace(/\((?:pen(?:alty)?\.?|pk|p|페널티킥)\)/ig, '').trim().match(/^(.*?)\s*(\d{1,3}['′]?(?:\s*\+\s*\d{1,2})?)['′]?$/);
          if (!m) return;
          last = m[1].trim() || last;
          if (last) goals.push({ name: last, time: m[2] });
        });
      }
      if (!goals.length && !events.length) {
        men.forEach(p => {
          const n = count(p.goals);
          if (n && n <= +g.gf && n <= 30) for (let i = 0; i < n; i++) goals.push({ name: p.name });
        });
      }
      if (goals.length > +g.gf) return [];
      const tally = new Map(), seen = new Set(), safe = [];
      for (const x of goals) {
        const key = norm(x.name);
        if (!key) continue;
        const p = men.length ? unique(men, m => eq(m.name, x.name)) : isCurrent(d, g) && api.squadPlayer(d, x.name);
        if (!p) continue;
        if (isCurrent(d, g) && !api.squadPlayer(d, p.name) &&
            list(d.squad).some(s => norm(s.name).endsWith(' ' + key))) continue;
        const time = String(x.time || '').replace(/['′분\s]/g, '');
        const minute = /^\d{1,3}(\+\d{1,2})?$/.test(time) && parseInt(time, 10) <= 120 ? time : null;
        if (minute && seen.has(key + '|' + minute)) return [];
        if (minute) seen.add(key + '|' + minute);
        tally.set(key, (tally.get(key) || 0) + 1);
        if (count(p.goals) != null && men.length && tally.get(key) > +p.goals) return [];
        safe.push({ name: p.name, minute });
      }
      return safe;
    }
    function matchDetails(d, g, r, f) {
      const ours = (g.home ? r.hStats : r.aStats) || {}, theirs = (g.home ? r.aStats : r.hStats) || {};
      const men = list(g.home ? r.hMen : r.aMen);
      f.scorers = scoreNames(d, g, r, men);
      f.ratings = men.filter(x => norm(x.name) && number(x.rating) > 0 && +x.rating <= 10)
        .map(x => ({ name: x.name, rating: +x.rating, pos: x.pos || '' }));
      [['TotalShots', '슈팅'], ['ShotsOnTarget', '유효 슈팅'], ['ExpectedGoals', '기대 득점'],
       ['TotalPossession', '점유율', '%'], ['PassCompletionPercentage', '패스 성공률', '%']].forEach(([key, label, unit]) => {
        if (key === 'TotalShots' && ours[key] == null && theirs[key] == null) key = 'Shots';
        const read = o => key === 'ExpectedGoals' || unit ? number(o[key]) : count(o[key]);
        const a = read(ours), b = read(theirs);
        if (a == null || b == null || unit && Math.max(a, b) > 100) return;
        f.stats.push({ label, us: +a.toFixed(2), them: +b.toFixed(2), unit: unit || '' });
      });
    }

    // League ranks are the source's ranks, never row offsets. Keep player attempts separate.
    const board = (d, type) => list((unique((d.stats || {}).league, b => +b.type === type) || {}).rows);
    function rank(rows, row) {
      if (!row) return '';
      if (row.pos === '=') {
        const prev = rows.slice(0, rows.indexOf(row)).reverse().find(x => x.pos !== '=');
        return prev && count(prev.pos) && number(prev.value) != null && +prev.value === +row.value ? '공동 ' + (+prev.pos) + '위' : '공동';
      }
      return count(row.pos) ? +row.pos + '위' : '';
    }
    function aerial(d) {
      const totals = board(d, 52), rates = board(d, 30);
      const own = totals.filter(x => x.mine && x.id != null && count(x.value) != null && (!x.team || eq(x.team, d.club)))
        .sort((a, b) => b.value - a.value)[0];
      if (!own || !api.squadPlayer(d, own)) return null;
      const pct = unique(rates, x => x.mine && eq(x.id, own.id) && (!x.team || eq(x.team, d.club)));
      const s = (unique((d.stats || {}).players, x => eq(x.id, own.id)) || {}).s || {};
      const won = count(s.hdc), attempts = count(s.hda);
      const valid = attempts > 0 && won != null && won <= attempts;
      return { name: own.name, id: own.id, count: +own.value, rank: rank(totals, own),
        percent: pct && number(pct.value) != null && +pct.value <= 100 ? (/^\d+(?:\.\d+)?%$/.test(pct.text) ? parseFloat(pct.text) : +(+pct.value).toFixed(1)) : null,
        pctRank: rank(rates, pct), won: valid ? won : null, attempts: valid ? attempts : null };
    }
    function news(d, f) {
      const lines = [], sq = list(d.squad), market = d.market || {};
      const injured = Array.from(new Set(sq.filter(p => p.injured === true && p.name).map(p => p.name)
        .concat(list(d.injuries).map(x => x.player).filter(Boolean))));
      if (injured.length) lines.push('선수단 부상 명단 · ' + injured.slice(0, 4).join(', '));
      const con = sq.filter(p => p.name && day(p.contract) && (!day(d.gameDate) || day(p.contract) >= day(d.gameDate)))
        .sort((a, b) => day(a.contract).localeCompare(day(b.contract)));
      if (con.length) {
        const end = day(con[0].contract);
        lines.push('계약 만료일 ' + end + ' · ' + con.filter(p => day(p.contract) === end).slice(0, 4).map(p => p.name).join(', '));
      }
      for (const [key, verb] of [['arrivals', '합류'], ['departures', '이적']]) {
        const t = list(market[key]).filter(x => x.player && day(x.date) && day(x.date) <= day(d.gameDate))
          .sort((a, b) => day(b.date).localeCompare(day(a.date)))[0];
        if (t) lines.push(day(t.date) + ' · ' + t.player + ' ' + (t.loan ? '임대 ' : '') + verb +
          (t.loan ? '' : t.free === true ? ' · 자유 이적' : number(t.amount) > 0 && t.fee ? ' · ' + t.fee : ''));
      }
      const a = f.headers;
      if (a && a.rank) lines.push(a.name + ' · 리그 헤더 성공 ' + a.count + '회 (' + a.rank + ')');
      return lines;
    }

    // Allow only complete, evidence-backed sentences. Never splice unsupported clauses into the basic edition.
    function checkedCopy(d, g, f) {
      if (!g || !f.current || !Y.aiOn || !Y.aiOn(d) || !Y.aiFor ||
          Y.aiFeat && !Y.aiFeat('news', d) && !Y.aiFeat('paper', d)) return '';
      const p = Y.aiFor(d, 'last'), when = day(p && (p.writtenAt || (d.ai || {}).writtenAt));
      if (!p || !p.text || !eq(p.about, g.opp) || !when || !day(g.date) || when < day(g.date) ||
          day(d.gameDate) && when > day(d.gameDate) || p.comp && !eq(p.comp, g.comp) ||
          p.matchDate && day(p.matchDate) !== day(g.date) || p.matchId != null && !eq(p.matchId, g.matchId) ||
          p.fixtureId != null && !eq(p.fixtureId, g.fixtureId) || p.home != null && p.home !== g.home ||
          p.club && !eq(p.club, d.club) || p.season && !eq(p.season, d.season)) return '';
      const score = +g.gf + '-' + +g.ga;
      const compact = s => norm(s).replace(/[–—:]/g, '-').replace(/[\s.,!?]+/g, '');
      const allowed = new Set([compact(f.lead)]);
      const verbs = +g.gf > +g.ga ? ['이겼다','승리했다','승리를 거뒀다','승리'] :
        +g.gf < +g.ga ? ['졌다','패했다','패배했다','패배'] : ['비겼다','무승부를 기록했다','무승부'];
      const prefix = [d.club, g.opp + '전', ...['이','가','은','는'].flatMap(x =>
        [d.club + x, d.club + x + g.opp + '전에서', d.club + x + g.opp + '을', d.club + x + g.opp + '를'])];
      for (const a of prefix) for (const b of ['', '로', '으로']) for (const v of verbs) allowed.add(compact(a + score + b + v));
      for (const sc of f.scorers) for (const v of ['득점했다', '골을 넣었다']) {
        for (const sub of ['이', '가']) allowed.add(compact(sc.name + sub + (sc.minute ? sc.minute + '분에' : '') + v));
      }
      const text = String(p.text).trim();
      if (/\d[.,]\d/.test(text) || text.length > 500) return '';
      const parts = text.split(/[.!?\n]+/).map(compact).filter(Boolean);
      return parts.length && parts.every(x => allowed.has(x)) ? text : '';
    }

    api.facts = function (d, g) {
      const st = d.status || {}, current = !g || isCurrent(d, g);
      const league = !!g && (g.league === true || g.league == null && eq(g.comp, d.division)) && (!g.comp || !d.division || eq(g.comp, d.division));
      const f = { current, league, lead: '', scorers: [], ratings: [], stats: [], news: [], ai: '', headers: null, record: false };
      if (g && count(g.gf) != null && count(g.ga) != null) {
        const result = +g.gf > +g.ga ? '승리' : +g.gf < +g.ga ? '패배' : '무승부';
        f.lead = (d.club || '우리 팀') + ' · ' + (g.opp || '') + '전 ' + +g.gf + '–' + +g.ga + ' ' + result;
        const rec = matchRecord(d, g);
        if (rec) { f.record = true; matchDetails(d, g, rec, f); }
      } else if (!g && count(st.played)) {
        f.lead = [d.club, '리그 ' + +st.played + '경기', count(st.position) ? +st.position + '위' : '',
          count(st.points) != null ? '승점 ' + +st.points : ''].filter(Boolean).join(' · ');
      }
      if (current) {
        f.headers = aerial(d);
        f.news = news(d, f);
        try { f.ai = checkedCopy(d, g, f); } catch (_) { /* Basic stays available. */ }
      }
      return f;
    };

    function ratio(a) {
      if (!a.attempts) return '';
      const n = a.attempts, pct = +(a.won / n * 100).toFixed(1);
      const marks = n <= 150
        ? '<div class="s2f-dots" aria-hidden="true">' + Array.from({ length:n }, (_, i) => '<i' + (i < a.won ? ' class="hit"' : '') + '></i>').join('') + '</div>'
        : '<div class="s2f-bar" aria-hidden="true"><i class="hit" style="width:' + pct + '%"></i></div>';
      return '<div class="s2-between"><b>선수 상세 · 헤더 시도 ' + n + '회</b><span>성공 ' + a.won + ' · 실패 ' + (n - a.won) + '</span></div>' +
        marks + '<small>' + (n <= 150 ? '점 하나가 헤더 시도 한 번입니다.' : '진한 막대는 성공 비율입니다.') + '</small>';
    }
    const pair = (a,b) => '<div class="s2f-pair"><span>' + e(a) + '</span><b>' + e(b) + '</b></div>';
    const metric = (label,n,rank) => '<div><b>' + e(label) + '</b><div class="s2-between"><strong>' + e(n) + '</strong><b>' + e(rank) + '</b></div></div>';
    const tag = x => '<h4>' + e(x) + '</h4>';
    api.sourcePanel = function (d, g, f, mode) {
      const a = (!g || mode === 'headers') && f.current && f.headers;
      const st = d.status || {};
      let body, info;
      if (a) {
        const pr = a.percent == null ? '' : a.percent + '%';
        body = '<h2>헤더 성공 ' + e(a.rank || a.count + '회') +
          (pr ? ', 성공률은 ' + e(a.pctRank || pr) : '') + '</h2><p><b>' + e(a.name) +
          '</b>의 기록입니다. 성공한 횟수와 시도 대비 성공률은 서로 다른 순위표입니다.</p>' +
          '<div class="s2f-grid">' + metric('헤더 성공', a.count + '회', a.rank) +
          (pr ? metric('헤더 성공률', pr, a.pctRank) : '') + '</div>' + ratio(a);
        info = tag((d.division || '리그') + ' 순위표') +
          pair('헤더 성공', a.count + '회 ' + a.rank) + (pr ? pair('헤더 성공률', pr + ' ' + a.pctRank) : '') +
          tag('선수 상세 통계') + pair('선수', a.name) +
          (a.attempts ? pair('성공 / 시도', a.won + ' / ' + a.attempts) + '<p><b>' + a.won + ' ÷ ' + a.attempts + ' ≈ ' +
          +(100 * a.won / a.attempts).toFixed(1) + '%</b><br>순위는 리그 표에서, 성공과 시도는 선수 상세 기록에서 가져왔습니다.</p>' : '<p>선수 상세에 시도 횟수가 없어 비율은 따로 계산하지 않았습니다.</p>');
      } else if (g) {
        body = '<h2>' + e(f.lead) + '</h2><p>' + e([g.date,g.comp,typeof g.home === 'boolean' ? (g.home ? '홈' : '원정') : ''].filter(Boolean).join(' · ')) +
          '</p>' + pair(d.club, g.opp) + pair(g.gf + '골', g.ga + '골') +
          f.stats.map(x => pair(x.label, x.us + x.unit + ' / ' + x.them + x.unit)).join('') +
          '<p>두 팀의 수치는 우리 팀부터 표시합니다.</p>';
        info = tag('완료 경기') + pair('대회',g.comp || '확인 전') + pair('상대',g.opp) +
          tag('경기 상세') + (f.record ? '날짜·양 팀·대회 또는 경기 ID·점수 대조 완료' : '상세 기록을 한 경기로 확인할 수 없어 결과만 표시합니다.') +
          (f.scorers.length ? f.scorers.map(s => pair(s.name,s.minute ? s.minute + '분' : '시각 미확인')).join('') : '') +
          (+g.gf > f.scorers.length ? '<p>우리 팀 득점자 정보가 불완전합니다. 득점 순서는 추정하지 않습니다.</p>' : '');
      } else {
        body = '<h2>' + e(f.lead || '기록 대기 중') + '</h2>' +
          [['득점',st.goalsFor],['실점',st.goalsAgainst],['남은 경기',st.remaining]].filter(x => count(x[1]) != null).map(x => pair(x[0],x[1])).join('');
        info = tag('리그 현황') + pair('대회',d.division || '확인 전') + '<p>선수단 누적과 리그 성적은 따로 집계합니다.</p>';
      }
      return '<div class="s2f-wrap"><article><div class="s2f-logo"><b>'+e(typeof name==='function'?name('pitch',d):'Inside Pitch')+'</b><small>' +
        e(d.division || d.club) + '</small></div>' + tag([d.club, g && !a ? '경기 기록' : '시즌 기록'].filter(Boolean).join(' · ')) +
        body + '</article><div class="s2f-side"><div class="s2-between"><strong>기록 근거</strong>' +
        button('close','닫기') + '</div><small>' + e([d.season,d.club].filter(Boolean).join(' · ')) + '</small>' + info + '</div></div>';
    };
    styles.push([
      '.s2 .s2f-wrap{display:grid;grid-template-columns:minmax(0,1.8fr) minmax(260px,1fr);gap:16px;line-height:1.65;word-break:keep-all;overflow-wrap:anywhere}',
      '.s2 .s2f-wrap>article,.s2 .s2f-side{padding:clamp(16px,2.4cqw,30px);border-radius:5px;min-width:0}',
      '.s2 .s2f-wrap>article{background:#eef1e9;color:#192827;border-top:5px solid #2cb59e}',
      '.s2 .s2f-wrap :is(h2,p,small){color:inherit;margin:0 0 12px}.s2 .s2f-wrap h2{font-size:clamp(23px,3cqw,34px);line-height:1.35;letter-spacing:-.05em}',
      '.s2 .s2f-wrap h4{margin:18px 0 8px;color:#21635c;font-size:14px}.s2 .s2f-logo,.s2 .s2f-pair{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap}',
      '.s2 .s2f-logo{color:#105c54;border-bottom:2px solid}.s2 .s2f-logo b{font:900 31px Arial,sans-serif;letter-spacing:-.06em}.s2 .s2f-pair{padding:10px 0;border-bottom:1px solid #74868477}',
      '.s2 .s2f-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(175px,100%),1fr));gap:12px;margin:18px 0}',
      '.s2 .s2f-grid>div{padding:12px 16px;background:#d5e6df;color:#12483e;border-radius:4px}.s2 .s2f-grid>div:first-child{background:#105f57;color:#fff}',
      '.s2 .s2f-grid strong{font-size:clamp(25px,3.6cqw,44px);font-variant-numeric:tabular-nums}.s2 .s2f-wrap .s2-between{flex-wrap:wrap}',
      '.s2 .s2f-side{background:#202a2c;color:#e5eeec;border:1px solid #3e5656}.s2 .s2f-side h4,.s2 .s2f-side p b{color:#77d6bf}.s2 .s2f-side strong{font-size:20px}',
      '.s2 .s2f-side p{padding:14px;margin-top:16px;border-radius:4px;background:#162022}.s2 .s2f-side p b{font-size:18px}',
      '.s2 .s2f-dots{display:grid;grid-template-columns:repeat(25,1fr);gap:clamp(2px,.5cqw,7px);padding:14px 0}.s2 .s2f-dots i{aspect-ratio:1;border-radius:50%;background:#bdcbc4}',
      '.s2 .s2f-bar{background:#bdcbc4;height:16px;margin:16px 0}.s2 .s2f-bar i{display:block;height:100%}.s2 .s2f-wrap .hit{background:#14726a}',
      '@container stand2 (max-width:760px){.s2 .s2f-wrap{grid-template-columns:1fr}.s2 .s2f-side{grid-row:1}}'
    ].join(''));
  })();
  // 03. A short spread is always available. Only the active spread constructs its details.
  (function () {
    const para=t=>t?'<p>'+e(t)+'</p>':'';
    const head=t=>'<h3>'+e(t)+'</h3>';
    const pair=(a,b)=>'<div class="s2d-line"><span>'+e(a)+'</span><b>'+e(b)+'</b></div>';
    function season(st) {
      const form=String(st.form||'').slice(-6), n=form.length;
      const valid=n && /^[WDL]+$/.test(form);
      const pts=(form.match(/W/g)||[]).length*3+(form.match(/D/g)||[]).length;
      const formRow=valid ? head('최근 '+n+'경기')+'<div class="s2-row">'+Array.from(form,t=>'<b class="s2d-res s2d-'+t+'">'+({W:'승',D:'무',L:'패'}[t])+'</b>').join('')+'<small>이전 → 최근</small></div>'+
        para('최근 '+n+'경기 '+(form.match(/W/g)||[]).length+'승 '+(form.match(/D/g)||[]).length+'무 '+(form.match(/L/g)||[]).length+'패 · 경기당 승점 '+(pts/n).toFixed(2)) : '';
      const bar=[st.won,st.drawn,st.lost], ok=bar.every(natural)&&st.played>0&&bar.reduce((n,x)=>n+(+x),0)===+st.played;
      const line=ok?head('리그 '+st.played+'경기'+(natural(st.points)?' · 승점 '+st.points:''))+
        '<div class="s2d-bar">'+bar.map((x,j)=>'<i class="s2d-'+['W','D','L'][j]+'" style="flex:'+Number(x)+'"></i>').join('')+'</div>'+
        '<div class="s2-between">'+bar.map((x,j)=>'<b>'+x+['승','무','패'][j]+'</b>').join('')+'</div>':'';
      const pace=natural(st.remaining)&&st.remaining>0&&natural(st.points)&&st.played>0 ?
        '<div class="s2d-pull">'+pair('남은 리그 일정',st.remaining+'경기')+
        para('지금의 경기당 승점 '+(st.points/st.played).toFixed(2)+'점을 유지하면 시즌 종료 시 약 '+Math.round(st.points*(+st.played + +st.remaining)/st.played)+'점이다.')+'</div>':'';
      return formRow+line+pace;
    }
    function resultPage(d,g,f) {
      if(!g) return season(d.status||{});
      const scorers=f.scorers.map(p=>pair(p.name,p.minute?p.minute+'분':'시각 미확인')).join('');
      const data=f.stats.map(x=>pair(x.label,x.us+x.unit+' / '+x.them+x.unit)).join('');
      const players=f.ratings.map(p=>pair([p.pos,p.name].filter(Boolean).join(' · '),p.rating)).join('');
      return head('경기 결과')+pair(d.club,g.gf)+pair(g.opp,g.ga)+scorers+
        (+g.gf>f.scorers.length?para('득점자 기록이 완전하지 않아 순서는 생략했다.'):'')+
        (data?head('우리 팀 / 상대')+data:'')+
        (players?'<details><summary>선수 평점 · '+f.ratings.length+'명</summary>'+players+'</details>':'')+
        ((!data && !players && f.league && f.current)?season(d.status||{}):'');
    }
    function panels(d,g,f,b,s,i,a) {
      if(s.page===1) {
        const news=(f.current?f.news:(i.news||[])).map(para).join('');
        const choices=['whistle','pitch','terrace','offside','locker','chron'].map(k=>
          rawButton('read','<b>'+e(name(k,d))+'</b> '+e(i.articles[k].title),k,'s2d-link')).join('');
        return [head('선수단과 계약')+(news||para('이 호에 확인된 선수단 소식이 없습니다.'))+
          (s.ai && f.ai?'<div class="s2d-pull">'+head('AI 기자 · 기록 대조 완료')+para(f.ai)+'</div>':''),
          head('같은 경기, 다른 시선')+choices];
      }
      if(s.page===2) {
        const parts=i.articles;
        return [head('리그와 우리 팀')+para(a.leagueNote)+para(a.watch)+head('구단 칼럼 · '+parts.chron.title)+
          parts.chron.lines.map(para).join('')+para(parts.chron.q)+button('read','칼럼 펼치기','chron'),
          head('독자 편지 · 가상 기고')+parts.terrace.lines.map(para).join('')+
          '<div class="s2d-ink">'+skyline()+'</div>'+head(parts.board.title)+button('read','팬 게시판 열기','board')];
      }
      const st=d.status||{};
      const resultLine=g ? [g.comp,typeof g.home==='boolean'?(g.home?'홈':'원정'):'',score(g)].filter(Boolean).join(' · ') :
        [d.club,d.division,st.played?'리그 '+st.played+'경기':''].filter(Boolean).join(' · ');
      const mast='<div class="s2d-mast">'+e(name('daily',d))+'</div>';
      const ai=f.ai?button('ai',s.ai?'기본 기사':'AI 기사 보기'):'';
      const body=s.ai&&f.ai?[f.ai]:a.lines;
      const line=(!g && natural(st.goalsFor)&&natural(st.goalsAgainst))?para('리그에서 '+st.goalsFor+'골을 넣고 '+st.goalsAgainst+'골을 내줬다.'):'';
      const balance=!g && natural(st.won) && natural(st.played) && +st.played>0 && natural(st.drawn) &&
        +st.won + +st.drawn<=+st.played ? '리그에서 패하지 않은 경기는 '+(+st.won + +st.drawn)+'경기다. 전체의 '+Math.round(100*(+st.won + +st.drawn)/st.played)+'%다.' : '';
      const more=s.full ? para(balance)+para(a.watch)+(f.stats[0]?para('기록 비교 · '+f.stats[0].label+' '+f.stats[0].us+f.stats[0].unit+' 대 '+f.stats[0].them+f.stats[0].unit):'')+
        (g&&f.scorers.length?head('확인된 득점')+f.scorers.map(x=>pair(x.name,x.minute?x.minute+'분':'시간 미확인')).join(''):'')+
        (a.leagueNote?para(a.leagueNote):''):'';
      const card=mast+'<div class="s2d-kick">'+e(resultLine)+'</div><h2>'+e(a.title)+'</h2>'+
        '<div class="s2d-art">'+skyline()+'</div><div class="s2-between"><small>경기장 삽화</small><small>'+e(s.ai&&f.ai?'AI 기자 · 기록 대조 완료':'야고비 편집부')+'</small></div>'+
        '<div class="s2d-lead">'+body.map(para).join('')+line+'</div>'+more+ai;
      return [card,resultPage(d,g,f)+button('sources','기록 근거 ↗')+(f.headers && g?' '+button('headers','시즌 헤더 기록 ↗'):'')];
    }
    api.daily=(d,g,f,b,s,i,a)=>{
      const names=g && !i.rebuilt?['1–2면　종합·기록','3–4면　선수단·스튜디오','5–6면　칼럼·독자']:g?['1–2면　종합·기록','3–4면　선수단·시선']:['1–2면　종합·기록'];
      s.pages=names.length;
      if(s.page>=s.pages) s.page=0;
      const pages=panels(d,g,f,b,s,i,a);
      const leaf=(h,j)=>'<section class="s2d-leaf"><div class="s2-between s2d-meta"><b>'+e(j?name('daily',d):g?g.comp||d.club:d.division||d.club)+'</b><span>'+
        e(g?day(g):d.season)+'　'+(s.page*2+j+1)+'면</span></div>'+h+'</section>';
      return '<div class="s2d-spread'+(s.zoom?' s2d-zoom':'')+'">'+pages.map(leaf).join('')+'</div>'+
        '<div class="s2-between s2-tools"><div class="s2-row">'+names.map((t,j)=>button('page',t,j,j===s.page?'s2-primary':'')).join('')+'</div>'+
        button('full',s.full?'요약으로':'전문 읽기 →')+'</div>';
    };
    styles.push(`
.ol-ppov .pp-box-ov:has(.s2){width:min(1360px,100%);max-height:calc(100vh - 24px);padding:9px;overflow-y:auto;background:#161a1e}
.ol-ppov .s2 .s2-nav{padding-right:45px}
.s2 .s2d-spread{display:grid;grid-template-columns:minmax(0,1.14fr) minmax(0,1fr);margin:0 auto;max-width:1320px;color:#292421;background:#f5efdf;border-radius:4px;font-size:clamp(16px,1.48cqw,18px);line-height:1.68}
.s2 section.s2d-leaf{padding:clamp(15px,2.2cqw,34px);background:linear-gradient(90deg,transparent 96%,#73482118)}
.s2 section.s2d-leaf+section{background:linear-gradient(90deg,#73482118,transparent 5%);border-left:1px solid #c7bba5}
.s2 .s2d-zoom{display:block;font-size:20px;max-width:840px}
.s2 .s2d-meta{border-bottom:1px solid #403530;padding-bottom:5px;font-size:13px}
.s2 .s2d-mast{font:800 clamp(29px,4.5cqw,56px)/1.28 var(--ser);letter-spacing:-.06em;border-bottom:4px double;text-align:center;margin:7px 0 12px}
.s2 .s2d-kick{color:#84203b;font-weight:bold;font-size:14px}
.s2 .s2d-leaf h2,.s2 .s2d-leaf h3{font:800 clamp(26px,3cqw,39px)/1.36 var(--ser);letter-spacing:-.05em;margin:8px 0 14px}
.s2 .s2d-leaf h3{font-size:1.35em;margin-top:18px}
.s2 .s2d-art svg,.s2 .s2d-ink svg{width:100%;display:block;max-height:225px;margin:8px 0}
.s2 .s2d-ink{filter:grayscale(1)}
.s2 .s2d-lead p:first-of-type::first-letter{float:left;font:800 2.5em/1.2 var(--ser);margin-right:5px}
.s2 .s2d-line{display:flex;justify-content:space-between;gap:12px;border-bottom:1px solid #b3a897;padding:5px 0}
.s2 .s2d-bar{display:flex;gap:4px;height:14px;margin:14px 0 5px}
.s2 .s2d-res{padding:5px 9px;color:white;border-radius:3px;font-size:14px}
.s2 .s2d-W{background:#226856}.s2 .s2d-D{background:#66655f}.s2 .s2d-L{background:#942941}
.s2 .s2d-pull{padding:12px 14px;background:#ebe0ca;border-left:4px solid #86223c;margin:16px 0}
.s2 .s2d-leaf details{margin:16px 0}.s2 .s2d-leaf summary{cursor:pointer;font-weight:bold}
.s2 .s2d-leaf button{margin:6px 0}.s2 .s2d-link{display:block;width:100%;text-align:left}
@container stand2 (max-width:899px){.s2 .s2d-spread{display:block}.s2 section.s2d-leaf+section{border-top:1px solid #b3a897}}
`);
  })();
  // Compare the text already selected at publication, even without a match-centre record.
  api.compare=function(d,g,s,i) {
    const left=s.outlet, choices=outlets.filter(k=>k!==left && k!=='board');
    const right=choices.includes(s.against)?s.against:choices[0];
    const col=k=>{
      const a=i.articles[k];
      return '<div class="s2-panel"><b class="s2-gold">'+e(name(k,d))+'　/　'+genres[outlets.indexOf(k)]+'</b>'+
        '<h2>'+e(a.title)+'</h2>'+a.lines.slice(0,2).map(t=>'<p>'+e(t)+'</p>').join('')+
        (a.q?'<p>'+e(a.q)+'</p>':'')+button('read','지면 읽기 →',k)+'</div>';
    };
    return '<div class="s2-between s2-tools"><h2 class="s2-title">같은 기록, 다른 시선</h2>'+
      button('close','← 계속 읽기')+'</div><div class="s2-row">'+choices.map(k=>button('compare',name(k,d),k,k===right?'s2-primary':'')).join('')+
      '</div><p class="s2-muted">'+e(caption(d,g))+'</p><div class="s2d-compare">'+col(left)+col(right)+'</div>';
  };
  styles.push('.s2 .s2d-compare{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr));gap:17px}.s2 .s2d-compare p{margin:14px 0;font-size:17px}');
  // 04. Short front-page copy and its identity are the archive. No parallel per-feature logs.
  (function () {
    const pinned=i=>i.best || (i.scraps||[]).length || i.mine;
    const stamp = d=>str(d.gameDate).slice(0,10);
    api.trim=function(d,b) {
      const fits=()=>bytes(b)<=30*1024;
      if(fits()) return true;
      const order=b.issues.slice().reverse();
      // Older editions retain the chosen outlet and every explicit selection.
      for(const i of order) {
        if(b.issues.indexOf(i)<3) continue;
        for(const k of Object.keys(i.articles)) {
          if(k===i.star || k===i.best || (i.scraps||[]).includes(k) || k==='board' && i.mine) continue;
          delete i.articles[k];
        }
        if(fits()) return true;
      }
      for(const i of order) {
        if(pinned(i) || b.issues.indexOf(i)<3) continue;
        b.issues.splice(b.issues.indexOf(i),1);
        if(fits()) return true;
      }
      // Never evict the user's picks to make room for another automatic publication.
      return fits();
    };
    api.publish=function(d,book,issue,g,s) {
      if(!d.club || !d.season || playing(d)) return;
      const latest=isCurrent(d,g), today=stamp(d);
      let dirty=false;
      // A rewind must not bring future copy or a replayed score into this run.
      const visible=games(d);
      const keep=book.issues.filter(i=>{
        if(!inScope(d,i) || !i.date) return true;
        if(today && i.date>today) return false;
        return !visible.some(x=>gameId(d,x)===i.key && versionId(d,x)!==i.id);
      });
      if(keep.length!==book.issues.length) {book.issues=keep;dirty=true;}
      if(!book.issues.some(x=>x.id===issue.id)) {
        if(!latest) issue.rebuilt=true;
        if(g && latest && s.issueNews && s.issueNews.length) issue.news=s.issueNews;
        if(!g && !(d.status||{}).played && !(d.next||[]).length) return;
        book.issues.unshift(issue);
        book.issues.sort((x,y)=>str(y.date).localeCompare(str(x.date)));
        dirty=true;
      }
      if(api.syncPred && api.syncPred(d,book)) dirty=true;
      if(latest && !issue.rebuilt && api.publishPred && api.publishPred(d,book,issue)) dirty=true;
      if(dirty && !save(d,book)) s.note='저장 공간이 부족합니다. 이전 스크랩을 정리하면 다시 저장할 수 있습니다.';
    };
  })();
  // 04 — Final-copy checks, after choosing the subject. No read-time RNG or storage writes.
  (function () {
    const list = a => Array.isArray(a) ? a.filter(Boolean) : [];
    const count = x => (typeof x === 'number' || typeof x === 'string' && /^\d+$/.test(x)) && Number.isInteger(+x) && +x >= 0;
    const sentences = a => list(a).flatMap(s => String(s).split(/(?<=[.!?。！？])\s+|\n+/)).filter(t => t.trim());
    function mask(names) {
      const words = [...new Set(list(names).map(s => String(s).normalize('NFKC')))].sort((a,b) => b.length - a.length);
      const rx = words.length ? new RegExp(words.map(s => s.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g, '\\$&')).join('|'), 'gi') : null;
      return t => {
        let s = String(t).normalize('NFKC');
        if (rx) s = s.replace(rx, '@');
        return s.toLowerCase().replace(/\d+(?:[.,:/+–-]\d+)*/g, '#').replace(/[^\p{L}#@]/gu, '');
      };
    }
    function alike(a,b) {
      if (a === b) return true;
      if (Math.min(a.length,b.length) < 6) return false;
      const grams = s => new Set(Array.from({length:s.length-2}, (_,i) => s.slice(i,i+3)));
      const x=grams(a), y=grams(b); let common=0;
      x.forEach(t => { if (y.has(t)) common++; });
      return common >= .8 * (x.size + y.size - common);
    }
    function overlap(lines, before, norm) {
      const ref = sentences(before).map(norm), now = sentences(lines).map(norm);
      return now.length ? now.filter(t => ref.some(u => alike(t,u))).length / now.length : 0;
    }
    api.overlap = (lines,prev,names) => overlap(lines,prev,mask(names));
    function earlier(book, issue, key) {
      // Different scores on the same replayed fixture do not count as another issue.
      const seen = new Set([issue.key||issue.id]);
      return list(book.issues).filter(x => x.club === issue.club && x.season === issue.season &&
        x.date && x.date < issue.date && x.id !== issue.id && x.articles && x.articles[key])
        .sort((a,b) => String(b.date).localeCompare(String(a.date)))
        .filter(x => !seen.has(x.key||x.id) && seen.add(x.key||x.id)).slice(0,2);
    }
    function local(d,k) {
      try { return Y.loadJson(Y.careerKey(d,k),null); } catch (_) { return null; }
    }
    function leagueNotes(d) {
      const notes=[], snap=local(d,'tblsnap'), today=String(d.gameDate || '').slice(0,10);
      if (today && snap && snap.m && snap.season===d.season && snap.div===d.division) {
        const month=Object.keys(snap.m).filter(m => m < today.slice(0,7)).sort().pop(), s=snap.m[month];
        if (s && s.d && s.d < today && s.t) {
          for (const team of list(d.table)) {
            const x=s.t[team.team];
            if (team.mine!==true && team.team && team.team!==d.club && Array.isArray(x) &&
              [team.played,team.points,x[0],x[6]].every(count) && team.played>x[0] && team.points>=x[6]) {
              notes.push(team.team+' · '+s.d+' 집계 이후 '+(team.played-x[0])+'경기, 승점 '+(team.points-x[6])+'점 증가.');
              break;
            }
          }
        }
      }
      const stats=d.stats||{};
      for (const board of list(stats.league)) {
        const rows=list(board.rows), top=rows.find(r => +r.pos===1), second=rows.find(r => +r.pos===2);
        if (!top || !second || !/^(헤더 성공|소유권 획득|스프린트)$/.test(board.title) || !top.name || !second.name || !top.team || !second.team ||
            top.team===second.team || (top.team!==d.club && second.team!==d.club) ||
            !count(top.value) || !count(second.value) || +top.value <= +second.value ||
            String(top.text)!==String(top.value) || String(second.text)!==String(second.value)) continue;
        notes.push(board.title+' 1위 '+top.name+'('+top.team+') '+top.text+'회, 2위 '+second.name+'('+second.team+')와 '+(top.value-second.value)+'회 차이.');
        break;
      }
      const target=list(stats.transfers).find(r => r.team && !r.mine && r.team!==d.club && count(r.inCount));
      if (target) notes.push(target.team+'의 영입은 리그 이적 집계 기준 '+target.inCount+'명이다.');
      return notes;
    }
    // Follow a single target by player ID, never by surname. Do not date a cumulative milestone.
    function watch(d,last) {
      const players=list(d.squad).filter(p => p.id!=null && p.name);
      const career=local(d,'legend.'+(d.club||''));
      const total = (p,t) => {
        if (!p) return null;
        if (t==='goal') return count(p.goals) ? +p.goals : null;
        const v=career && career.p && career.p['i'+p.id];
        if (!v || !v.s || !count(p.apps)) return null;
        let n=+p.apps;
        for (const season of Object.keys(v.s)) {
          if (season===d.season) continue;
          if (/^\d{4}/.test(season) && /^\d{4}/.test(d.season) && parseInt(season,10)>parseInt(d.season,10)) continue;
          if (!v.s[season] || !count(v.s[season][0])) return null;
          n+=+v.s[season][0];
        }
        return n;
      };
      const line=(p,t,mark) => p.name+' · '+(t==='goal'?'시즌 '+mark+'호 골':'구단 통산 '+mark+'경기');
      if (last && Array.isArray(last.target) && last.target.length===3) {
        const [id,t,mark]=last.target, p=players.find(v=>v.id===id), n=total(p,t);
        if (n!=null && n>=mark) return {watch:'달성 · '+line(p,t,mark)};
        if (n===mark-1) return {watch:'계속 추적 · '+line(p,t,mark),target:last.target};
        return {watch:'기록 확인 보류 · 지난 호와 같은 범위의 집계가 필요합니다.'};
      }
      for (const t of ['apps','goal']) for (const p of players) {
        const n=total(p,t), step=t==='goal'?5:50;
        if (n!=null && (n+1)%step===0) return {watch:'한 걸음 남은 기록 · '+line(p,t,n+1),target:[p.id,t,n+1]};
      }
      return {};
    }
    function profiles(d,previous) {
      const used = new Set(previous.map(a=>a.by));
      const sq=list(d.squad).filter(p=>p.name && !used.has(p.name) && count(p.apps) && p.apps>0 &&
        count(p.goals) && count(p.assists) && (+p.goals + +p.assists)>0);
      const select=score=>sq.filter(p=>score(p)>0).sort((p,q)=>score(q)-score(p))[0];
      const angles=[
        [select(p=> +p.goals===+p.assists ? +p.goals:0),'의 두 가지 선택','직접 끝낼까, 한 번 더 내줄까?'],
        [select(p=> +p.assists),'의 마지막 패스','다음 기회는 누구에게 연결될까?'],
        [select(p=> +p.goals),'의 마무리','다음 경기에도 골문을 열 수 있을까?']
      ];
      return angles.map(([p,t,q],i)=>{
        if (!p) return null;
        const n=p.name;
        const extra=i===0 && count(p.starts) && p.starts<=p.apps ? '선발 출전은 '+p.starts+'경기다.' :
          count(p.minutes) ? (i===2?'그동안 그라운드에 머문 시간은 '+p.minutes+'분이다.':'지금까지 뛴 시간은 '+p.minutes+'분이다.') : '';
        const a={title:n+t, by:n, q, lines:[i===0 ? '선수단 기록 기준 '+p.apps+'경기 '+p.goals+'골 '+p.assists+'도움이다.' :
          i===1 ? '출전한 '+p.apps+'경기에서 동료의 득점을 '+p.assists+'번 도왔다.' : '지금까지 '+p.apps+'경기에 나서 '+p.goals+'골을 넣었다.', extra].filter(Boolean)};
        if (count(p.number) && +p.number) a.no=+p.number;
        return a;
      }).filter(Boolean);
    }
    const hooks = {
      daily:['최종 기록','결과로 읽는 승부','두 팀의 득실'],
      whistle:['승부의 한 줄','오늘의 숫자','끝까지 남은 건 점수다'],
      locker:['라커룸의 질문','다음 선발의 단서','경기 뒤의 선택'],
      offside:['토론의 시간','결과와 내용','다음 방송의 쟁점'],
      pitch:['득실의 균형','숫자 두 개로 읽는 경기','점수로 본 두 팀'],
      chron:['우리 팀의 한 페이지','구단 일지','시즌의 한 장면'],
      terrace:['응원석에서 돌아본 승부','다음에도 우리 팀','경기 뒤의 편지'],
      board:['오늘의 토론','어떤 변화가 필요할까?','팬에게 묻는다']
    };
    const questions = {
      daily:['다음 경기의 관건은 무엇일까?','결과가 다음 경기의 선택에 어떤 영향을 줄까?'],
      whistle:['축하할 일과 아쉬운 점, 어느 쪽이 더 클까?','다음엔 어떤 숫자가 눈길을 끌까?'],
      locker:['다음 경기도 같은 선발로 나설까?','출전 기회를 더 줄 선수는 누구일까?'],
      offside:['점수만으로 경기력을 설명할 수 있을까?','공격과 수비 중 무엇부터 짚어 볼까?'],
      pitch:['슈팅의 수와 질 중 어느 쪽을 먼저 살펴볼까?','한 경기의 결과가 시즌 전체를 말해 줄까?'],
      chron:['다음 호에서 다룰 선수는 누구일까?','다음 만남에는 무엇이 달라질까?'],
      terrace:['내가 다시 보고 싶은 장면은 무엇일까?','다음 경기에서 가장 기다려지는 이름은?'],
      board:['다음 경기에 바꾸고 싶은 한 가지는?','지금 가장 잘 맞는 선발 조합은?']
    };
    api.edit = (d,g,f,book,issue,k,base) => {
      if (issue.articles && issue.articles[k]) return issue.articles[k];
      const past=earlier(book,issue,k), prev=past.map(x=>x.articles[k]), old=prev.flatMap(a=>list(a.lines).concat(a.q||[]));
      const norm=mask([d.club, issue.opp, ...past.map(x=>x.opp), ...prev.map(a=>a.by), ...list(d.squad).map(x=>x.name),
        ...list(f.scorers).map(x=>x.name), ...list(f.ratings).map(x=>x.name)]);
      const freshTitle=t=>t && !prev.some(a=>a.title && alike(norm(a.title),norm(t))) &&
        !Object.values(issue.articles||{}).some(a=>a && a.title===t);
      const fresh=t=>t && overlap([t],old,norm)===0;
      const latest=!g || isCurrent(d,g);
      const score=g ? g.gf+'–'+g.ga : '';
      const opp=g && g.opp ? g.opp+'전' : '이번 경기';
      const choices=[];
      if (k==='chron' && latest) choices.push(...profiles(d,prev));
      const rival=d.extras && d.extras.rival;
      if (g && g.opp && rival && rival.team===g.opp && k==='daily') {
        choices.push({title:'라이벌전 '+score+' · '+opp,lines:[f.lead, '다음 맞대결에서는 어떤 선택이 달라질까?'].filter(Boolean)});
      }
      choices.push(Object.assign({},base,{lines:list(base.lines).slice(0,3)}));
      const alt=[];
      if (g) {
        const us=+g.gf, them=+g.ga, margin=Math.abs(us-them);
        alt.push(opp+'에서 '+us+'골을 넣고 '+them+'골을 내줬다.',
          margin ? margin+'골 차 '+(us>them?'승리':'패배')+'로 경기가 끝났다.' : '두 팀이 같은 수의 골을 넣었다.',
          '최종 점수는 우리 팀 기준 '+score+'이다.');
        const scorer=list(f.scorers).find(s=>s.name);
        if (scorer && us>0) alt.unshift('우리 팀 득점 명단에 '+scorer.name+'의 이름이 올랐다.');
        const met=list(f.stats).find(s=>s.label && s.us!=null && s.them!=null);
        if (met) alt.push(met.label+' · 우리 팀 '+met.us+(met.unit||'')+', 상대 '+met.them+(met.unit||''));
      }
      if (k==='locker') alt.unshift(...list(f.news));
      if (k==='pitch' && alt.length>1) alt.unshift(alt.pop());
      const hook=(hooks[k]||hooks.daily).find(t=>freshTitle(t+(g?' · '+score:'')));
      const q=(questions[k]||questions.daily).find(fresh);
      if (k==='board' && q) {
        const p=issue.voice;
        const titles=p ? [base.title,p[2]+'경기 중 선발 '+p[3]+'번, 다음엔 처음부터?',p[0]+'의 '+p[4]+'분, 기회를 더 줄까?'] : [base.title];
        const title=titles.find(freshTitle);
        if (title) choices.push({title,lines:[q]});
      }
      if (hook) choices.push({title:hook+(g?' · '+score:''),lines:alt.filter(fresh).slice(0,1).concat(q||[])});
      const limit = a => a.lines.concat(a.q||[]);
      let article=choices.find(a=>freshTitle(a.title) && a.lines.length && overlap(a.lines,old,norm)<.5 &&
        (!a.q || overlap(limit(a),old,norm)<.5));
      if (!article) {
        const line=alt.find(fresh);
        article={title:hook||('기록표 · '+(score||d.season||'')),lines:line?[line]:[]};
        if (!line) article.tableOnly=true;
      }
      if (k==='daily' && latest) {
        Object.assign(article,watch(d,prev[0]));
        const note=leagueNotes(d).find(t=>!prev.some(a=>a.leagueNote && alike(norm(a.leagueNote),norm(t))));
        if (note) article.leagueNote=note;
      }
      return article;
    };
    api.checkAI=(d,b,i,f)=>{
      const prev=earlier(b,i,'daily'), before=prev.flatMap(x=>list(x.articles.daily.lines));
      const names=[d.club,i.opp,...prev.map(x=>x.opp),...list(d.squad).map(p=>p.name)];
      return api.overlap([f.ai],before,names)<.5;
    };
    api.series = (d,g,book,issue,a) => {
      const last=earlier(book,issue,'chron');
      const prior = last.map(x=>{
        const p=x.articles.chron;
        return rawButton('open-issue','<small>'+e(x.date)+' · '+e(x.opp||x.comp||'지난 호')+
          ' &nbsp; ↗</small><strong>'+e(p.title)+'</strong><span>'+e(p.by||x.comp||'')+'</span>',x.id,'s2a-card');
      }).join('');
      return '<div class="s2a-layout"><article class="s2a-paper"><header><b>'+e(name('chron',d))+'</b><small>'+e(d.club)+
        ' &nbsp; / &nbsp; '+e(d.season)+'</small></header><div class="s2a-cover"><div><small>'+(a.by?'우리 팀의 얼굴':'구단 기록')+' &nbsp; / &nbsp; '+
        e(g ? g.date : '시즌 중간판')+'</small><h2>'+e(a.title)+'</h2>'+
        (a.by?'<span>선수단 누적 &nbsp; · &nbsp; '+e(a.by)+'</span>':g?'<span>'+e(g.opp)+'전 · '+e(g.gf)+'–'+e(g.ga)+'</span>':'')+
        '</div>'+(a.no?'<div class="s2a-shirt">'+kit(a.no,a.by)+'</div>':'')+'</div>'+
        (a.q?'<h3>'+e(a.q)+'</h3>':'')+list(a.lines).map(s=>'<p>'+e(s)+'</p>').join('')+
        '<footer>'+e(a.by?'선수단 기록':g?'경기 기록':'시즌 기록')+' &nbsp; / &nbsp; '+e(d.club)+'</footer></article>'+
        '<div class="s2a-rail"><strong>지난 호 이어 읽기</strong>'+
        (prior||'<p class="s2-muted">이전 발행본이 쌓이면 여기에 표시됩니다.</p>')+
        '<div class="s2-panel"><b class="s2-gold">다음 호의 질문</b><p>'+
        e(a.by?'이번에 조명한 선수 외에 누가 눈에 띌까?':'다음 경기에서는 어떤 선수가 중심에 설까?')+'</p></div></div></div>';
    };
    styles.push(''+
      '.s2 .s2a-layout{display:grid;grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);gap:18px;overflow-wrap:anywhere}'+
      '.s2 .s2a-paper{background:#f7edda;color:#282221;padding:clamp(16px,2.1cqw,30px);border-radius:4px}'+
      '.s2 .s2a-paper header,.s2 .s2a-paper footer{display:flex;align-items:baseline;justify-content:space-between;gap:12px;flex-wrap:wrap;color:#80223f}'+
      '.s2 .s2a-paper header{border-bottom:4px double currentColor;padding-bottom:12px}'+
      '.s2 .s2a-paper header b,.s2 .s2a-paper h2,.s2 .s2a-paper h3,.s2 .s2a-card strong{font:800 clamp(26px,3.25cqw,43px)/1.28 Georgia,"Yagobi Paper Serif","Noto Serif KR",serif;letter-spacing:-.045em;color:inherit;margin:0}'+
      '.s2 .s2a-cover{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:22px;background:#76243e;color:#fff2d6;border-radius:2px;margin:18px 0;min-height:214px}'+
      '.s2 .s2a-cover small{font-weight:700;color:#ffce7a}.s2 .s2a-cover h2{margin:16px 0}.s2 .s2a-shirt{flex:0 0 39%;border-radius:50%;background:#e1a54d}'+
      '.s2 .s2a-shirt svg{width:100%;height:auto;display:block;transform:scale(.9) rotate(-7deg)}.s2 .s2a-paper h3{font-size:1.38em;margin-bottom:10px}'+
      '.s2 .s2a-paper p,.s2 .s2a-rail p{font-size:1em;line-height:1.75;margin:5px 0;color:inherit}.s2 .s2a-paper footer{margin-top:22px;border-top:1px solid #b5a698;padding-top:12px;font-size:.875em}'+
      '.s2 .s2a-rail{display:flex;flex-direction:column;gap:14px;min-width:0}.s2 .s2a-rail>strong{font-size:1.2em}'+
      '.s2 .s2a-rail .s2a-card{display:flex;flex-direction:column;min-height:154px;height:auto;align-items:stretch;text-align:left;justify-content:space-between;white-space:normal;width:100%;padding:16px;gap:12px;background:#952745;color:#fff1d9;border:none;border-radius:4px}'+
      '.s2 .s2a-rail .s2a-card:nth-of-type(2){background:#f1cc77;color:#34242a}.s2 .s2a-card small{padding-bottom:8px;border-bottom:1px solid #8888}.s2 .s2a-card strong{font-size:clamp(19px,2.2cqw,29px)}'+
      '.s2 .s2a-rail .s2a-card:hover{box-shadow:inset 0 0 0 2px #fff}.s2 .s2a-rail .s2-panel{padding:15px}'+
      '@container stand2 (max-width:780px){.s2 .s2a-layout{grid-template-columns:minmax(0,1fr)}.s2 .s2a-cover{flex-wrap:wrap}.s2 .s2a-shirt{max-width:160px}}');
  })();
  // 05. Follow the issue printed on the link. Array indexes are never deep links.
  (function () {
    api.homeNames=(d,b)=>{
      b.prefs.names={};
      outlets.forEach((k,n)=>{b.prefs.names[k]=b.prefs.en?english[n]:korean[n];});
    };
    api.refreshHome=()=>{
      if(Y.state) {Y.state.dirty=Y.state.dirty||{}; Y.state.dirty.now=true;}
    };
    const fields=['selected','outlet','tab','mode','panel','page','full','zoom','ai','missing','clip','sourceMode'];
    function scrollBox(host) {
      for(let n=host;n && n!==document.body;n=n.parentElement)
        if(/^(auto|scroll)$/.test(getComputedStyle(n).overflowY)) return n;
      return document.scrollingElement;
    }
    const where=c=>scrollBox(c.host).scrollTop;
    const mark=s=>s.selected+'|'+s.outlet;
    function remember(ctx) {
      const s=ctx.s, pos={};
      if(!s.selected && !s.clip) return;
      fields.forEach(k=>{pos[k]=s[k];});
      pos.scroll=s.panel==='dates'?s.before:where(ctx);
      if(pos.panel==='dates') pos.panel='';
      if(!s.missing && s.mode==='one' && !pos.panel && s.tab!=='archive' && s.tab!=='pred') {
        if(!s.places) s.places=new Map();
        s.places.set(mark(s),pos);
        if(s.places.size>24) s.places.delete(s.places.keys().next().value);
      }
      s.history.push(pos);
      if(s.history.length>12) s.history.shift();
    }
    function visit(c,id,k,rack=false,page=null) {
      const {s,d}=c, book=getBook(d);
      remember(c);
      select(s,outlets.includes(k)?k:'daily');
      s.tab='stand'; s.selected=id||'missing'; s.missing=false; s.clip=null;
      s.mode=rack?'rack':'one'; s.scroll=0;
      const g=games(d).find(g=>versionId(d,g)===id);
      if(!g && id!==versionId(d,null)) {
        const old=book.issues.find(i=>inScope(d,i) && i.id===id && i.articles[s.outlet] && !i.rebuilt);
        if(old) s.clip=old.id;
        s.missing=true;
      } else if(!rack) {
        const pos=s.places && s.places.get(mark(s));
        if(pos && page==null) Object.assign(s,pos);
        else s.page=Math.max(0,Math.min(2,Number(page)||0));
      }
      if(g && isCurrent(d,g)) s.unread='';
    }
    api.arrive=(c,j)=>{
      const {d,s}=c, list=games(d), newest=list[0] && versionId(d,list[0]);
      if(s.head && newest && s.head!==newest && newest!==s.selected) s.unread=newest;
      s.head=newest || versionId(d,null);
      if(!j) return;
      let id;
      if((j.career||'')===(d.career||'') && j.club===d.club && j.season===d.season) {
        const matches=g=>day(g)===(j.day||day(j)) && g.opp===j.opp &&
          (!j.comp || g.comp===j.comp) && (j.home==null || j.home===g.home) &&
          (j.gf==null || +g.gf===+j.gf) && (j.ga==null || +g.ga===+j.ga);
        const hit=list.filter(matches);
        if(hit.length===1) id=versionId(d,hit[0]);
        if(!hit.length) {
          const old=getBook(d).issues.filter(i=>inScope(d,i) && matches(i) && (!d.gameDate || i.date<=day({date:d.gameDate})));
          if(old.length===1) id=old[0].id;
        }
      }
      visit(c,id,j.k,j.rack,j.page);
    };
    api.restore=ctx=>{
      if(ctx.s.scroll!=null) {scrollBox(ctx.host).scrollTop=ctx.s.scroll; delete ctx.s.scroll;}
    };
    api.notices=(d,s,b,i)=>{
      const target=games(d).find(x=>versionId(d,x)===s.unread);
      const prev=s.history.length ? button('back','← 뒤로'):'';
      const badge=target && !isCurrent(d,target) ? '' : target && s.selected!==s.unread?
        button('notice','새 호 도착　'+caption(d,target)+'　→',s.unread,'s2-primary'):'';
      const pred=i && i.pred;
      const tips=pred && s.tab!=='pred' && s.tab!=='archive' && !s.panel && !pred.end?
        button('tips','모의 예측 · '+pred.date+' '+pred.opp+'전  ↗'):'';
      const label=i && (i.rebuilt || i.articles[s.outlet]?.rebuilt || i.partial && !b.issues.find(x=>x.id===i.id)?.articles[s.outlet])?'<span class="s2-tag">경기 기록으로 재구성</span>':'';
      const row=prev+badge+label+tips;
      return row?'<div class="s2-row s2e-note">'+row+'</div>':'';
    };
    api.clip=(d,b,s)=>{
      const i=b.issues.find(x=>inScope(d,x) && x.id===s.clip), a=i && i.articles[s.outlet];
      if(!a) return '';
      return '<article class="s2-panel"><b class="s2-gold">보관한 발행본 · '+e(name(s.outlet,d))+'</b><p>'+
        e(caption(d,i))+'</p><h2>'+e(a.title)+'</h2>'+(a.lines||[]).map(t=>'<p>'+e(t)+'</p>').join('')+
        button('latest','최신 호로')+'</article>';
    };
    api.editionAction=(ctx,a,v)=>{
      const {s,d,issue}=ctx;
      if(a==='dates') {s.before=where(ctx); s.panel='dates';}
      else if(a==='more') s.more=!s.more;
      else if(a==='open-issue'||a==='edition'||a==='notice') visit(ctx,v,a==='notice'?'daily':s.outlet,a==='edition' && s.mode==='rack',a==='notice'?0:null);
      else if(a==='back' && s.history.length) Object.assign(s,s.history.pop());
      else if(a==='tips' && issue && issue.pred) {
        remember(ctx); s.tab='pred'; s.predHistory=true; s.predComp='';
        s.predTarget=gameId(d,issue.pred); s.predOutlet=s.outlet==='board'?'daily':s.outlet;
      }
    };
    api.editions=(d,g,s,b,i,f)=>{
      const list=games(d), k=s.outlet;
      const rows=list.slice(0,s.more?8:4).map(x=>{
        const id=versionId(d,x), active=id===s.selected;
        return rawButton('edition','<small>'+e([day(x),x.comp,x.home===true?'홈':x.home===false?'원정':''].filter(Boolean).join('　'))+
          '</small><span class="s2-between"><b>'+e(x.opp)+'</b><strong>'+e(score(x))+'</strong></span>'+(active?'<small>읽는 중</small>':''),id,'s2e-row'+(active?' s2e-current':''));
      }).join('');
      return '<div class="s2-between s2-tools"><h2 class="s2-title">발행일 선택</h2><div class="s2-row">'+button('switch',name(k,d)+' ▾')+
        button('close','계속 읽기 →','','s2-primary')+'</div></div><div class="s2e-grid"><div class="s2e-list">'+
        (rows||'<p>경기별 기록이 아직 없습니다.</p>')+(list.length>4?button('more',s.more?'최근 4경기':'이전 경기 더 보기'):'')+
        '<p class="s2-muted">우리 팀 점수를 먼저 표시합니다.</p></div><div>'+paper(d,g,s,i,b,f)+'</div></div>';
    };
    styles.push(`
.s2 .s2e-grid{display:grid;grid-template-columns:minmax(235px,24%) minmax(0,1fr);gap:22px;align-items:start}
.s2 .s2e-list{display:grid;gap:9px}
.s2 button.s2e-row{background:#242a30;border:1px solid #373e44;text-align:left;padding:13px 17px;font-size:17px}
.s2 .s2e-row small{display:block;color:#c6cfd4;margin:3px 0;font-size:13px;font-weight:normal}
.s2 .s2e-row strong{font-size:21px}
.s2 button.s2e-current{background:#3e3322;border-color:#dbac58;color:#ffcf80}
.s2 .s2e-note{padding:11px 0;border-bottom:1px solid #43484b}
.s2 .s2e-grid>div:last-child{container:stand2/inline-size}
@container stand2 (max-width:760px){.s2 .s2e-grid{display:block}.s2 .s2e-list{grid-template-columns:repeat(2,minmax(0,1fr))}}
`);
  })();
  // 06 — Keep fictional fan reactions, the evidence and the user's local note separate.
  (function () {
    const integer = n => Number.isSafeInteger(n) && n >= 0;
    function candidate(d, g) {
      if (g && !isCurrent(d, g)) return null;
      // Reserve regulars with some starts: too little evidence to split goals by role.
      let best;
      (Array.isArray(d.squad) ? d.squad : []).forEach(p => {
        if (!p || !p.name || p.injured || p.keeper || ![p.apps, p.starts, p.minutes, p.goals].every(integer)) return;
        if (p.apps < 4 || !p.starts || 2 * p.starts >= p.apps || p.minutes < 180 || !p.goals) return;
        if (!best || p.goals * best.minutes > best.goals * p.minutes) best = p;
      });
      return best && [best.name, integer(best.number) && best.number > 0 ? best.number : null, best.apps, best.starts, best.minutes, best.goals];
    }
    function playerTopic(p) {
      return p[4] + '분에 ' + p[5] + '골, ' + (p[1] ? p[1] + '번을' : '다음엔') + ' 선발로 쓸까?';
    }
    function resultTopic(g) {
      return !g ? '다음 경기에 바라는 한 가지는?' : g.gf > g.ga ? '승리의 흐름, 다음에도 이어질까?' :
        g.gf < g.ga ? '패배 뒤 첫 변화, 어디서부터?' : '무승부 뒤에 더 필요한 건?';
    }
    api.boardTitle = function (d, g) {
      const p = candidate(d, g);
      return p ? playerTopic(p) : resultTopic(g);
    };
    api.boardStamp = function (d, g, f, issue, book) {
      if (!issue || 'voice' in issue) return;
      issue.voice = candidate(d, g) || null;
      const previous = book && book.issues.find(x => x.club === issue.club && x.season === issue.season &&
        x.date < issue.date && integer(x.vt));
      issue.vt = previous ? (previous.vt + 1) % 3 : 0;
    };
    function reply(side, heading, body) {
      return '<div class="s2v-reply s2v-r' + side + '"><span aria-hidden="true">' + (side ? '원' : '봄') +
        '</span><div><strong>' + (side ? '원정길' : '봄날의 홈경기') +
        '</strong> <small>가상 팬</small><b>' + e(heading) + '</b>' + e(body) + '</div></div>';
    }
    function replies(p, g, v) {
      if (p && v === 1) return reply(0, '골문 앞에서 더 오래 보고 싶습니다.',
        '출전한 ' + p[2] + '경기 가운데 선발은 ' + p[3] + '경기군요. 다음번에는 시작부터 어떤 움직임을 보일지 궁금합니다.') +
        reply(1, '먼저 역할을 살펴보죠.', '골 수가 전부는 아니잖아요. 수비할 때 얼마나 힘을 보탤 수 있는지도 보고 싶어요.');
      if (p && v === 2) return reply(0, '저는 기회를 주는 쪽입니다.',
        '한 경기 내내 뛸 때 동료와 어떻게 호흡을 맞출지 보고 싶네요. 출전 기회가 늘어야 조합도 찾을 수 있겠죠.') +
        reply(1, '출전 시간보다 타이밍이죠.', '선발로 나서면 더 많은 골이 나올까요? 누가 먼저 뛰어야 할지는 상대에 따라 고르면 좋겠습니다.');
      if (!p && v === 1) return reply(0, '측면을 넓게 쓰면 어떨까요?', '한쪽에 몰렸을 때 반대편 빈 곳으로 공을 보내는 장면을 더 보고 싶어요.') +
        reply(1, '중앙에 한 명 더 두죠.', '공을 놓친 뒤 상대가 바로 치고 나오는 길을 막는 편이 마음 편할 것 같아요.');
      if (!p && v === 2) return reply(0, '먼저 압박할 때가 좋습니다.', '골문 가까이에서 공을 되찾으면 바로 슛으로 이어 갈 수 있지 않을까요?') +
        reply(1, '간격을 좁히는 게 먼저예요.', '앞에서 쫓다 보면 뒷공간이 걱정돼요. 저라면 수비 대형부터 챙기겠어요.');
      if (p) return reply(0, '선발로 한 번 더 보고 싶어요.',
        p[4] + '분을 뛰고 ' + p[5] + '골이면 더 긴 시간을 줘 볼 만하지 않나요? 처음부터 뛸 때도 골문 근처로 자주 들어가는지 궁금해요.') +
        reply(1, '아직은 판단을 미루겠습니다.',
          '선발로 나선 건 ' + p[3] + '경기예요. 득점 중에 선발로 뛸 때 넣은 골이 몇 개인지부터 보고 싶어요.');
      const win = g && g.gf > g.ga, loss = g && g.gf < g.ga;
      return reply(0, win ? '먼저 한 골을 더 노려 봅시다.' : '공격부터 보고 싶어요.',
        loss ? '다음 경기에선 공격 숫자를 늘리면 어떨까요? 앞에서 공을 잡았을 때 패스를 받을 동료가 더 많으면 좋겠어요.' :
        '다음엔 공을 잡자마자 앞쪽을 보면 좋겠어요. 수비가 자리 잡기 전에 한 발 먼저 뛰는 장면을 기대합니다.') +
        reply(1, win ? '저라면 빈 공간부터 챙기겠어요.' : '수비부터 단단하게요.',
          '앞으로 나가는 만큼 뒤도 살펴야죠. 공을 뺏겼을 때 누가 남아 있는지부터 볼 생각입니다.');
    }
    function evidence(d, p, g) {
      const rows = p ? [['출전', p[2], '경기'], ['선발', p[3], '경기'], ['출전 시간', p[4], '분'], ['득점', p[5], '골']] :
        g ? [['우리 팀', g.gf, '골'], ['상대 팀', g.ga, '골']] : [];
      return '<div class="s2v-proof"><div class="s2-between"><b>✓ 확인된 기록</b><span>' +
        (p ? '선수단 누적' : g ? '경기 결과' : '구단 정보') + '</span></div>' +
        (p && p[1] ? '<div class="s2v-shirt">' + kit(p[1], String(p[0]).split(/\s+/).pop().toUpperCase()) + '</div>' : '') +
        '<div class="s2v-player"><small>' + e(d.club || '') + (p && p[1] ? '　/　' + p[1] : '') + '</small><strong>' +
        e(p ? p[0] : g ? g.opp + '전' : d.division || d.season || '') + '</strong>' +
        (rows.length ? '<div class="s2v-numbers">' + rows.map(r => '<div>' + r[0] + '<div><b>' + e(r[1]) + '</b> ' + r[2] + '</div></div>').join('') + '</div>' : '') +
        '<b>이 기록만으로는 알 수 없는 것</b><p>' +
        (p ? '선발과 교체 출전 때 각각 몇 골을 넣었는지는 확인되지 않습니다.' :
          g ? '최종 점수만으로 어느 전술이 더 효과적이었는지 판단할 수는 없습니다.' : '선수별 기록이 충분히 쌓이면 출전 기회를 두고 이야기할 수 있어요.') +
        '</p></div></div>';
    }
    function personal(issue, key, editing) {
      const saved = issue.mine && issue.mine[key], vote = saved && saved[0], memo = saved && saved[1];
      const labels = key === 'p' ? ['선발 기회', '판단 유보'] : ['공격 먼저', '수비 먼저'];
      const title = '<div><b>내 의견</b><small>이 기기에만 저장합니다.</small></div>';
      if (!editing) return '<div class="s2v-mine"><div class="s2-between">' + title +
        button('voice-edit', saved ? '의견 수정' : '의견 남기기', key, 's2-primary') + '</div>' +
        (vote ? '<b class="s2v-vote">내 선택 · ' + e(labels[vote - 1]) + '</b>' : '') +
        (memo ? '<p>' + e(memo) + '</p>' : '') + '</div>';
      return '<div class="s2v-mine s2v-editor" data-thread="' + key + '">' + title +
        '<div class="s2-row">' + ['선택 안 함'].concat(labels).map((v, i) =>
          '<label><input type="radio" name="s2v-choice" value="' + i + '" ' + ((vote || 0) === i ? 'checked' : '') + '> ' + v + '</label>').join('') +
        '</div><textarea aria-label="내 의견" maxlength="75" rows="3" placeholder="이 주제에 대한 내 생각을 적어 보세요. 최대 75자">' + e(memo || '') +
        '</textarea><div class="s2-row">' + button('voice-save', '저장', key, 's2-primary') + button('voice-cancel', '취소') +
        (saved ? button('voice-drop', '삭제', key) : '') + '</div></div>';
    }
    api.voices = function (d, g, f, book, state, issue, article) {
      const p = 'voice' in issue ? issue.voice : candidate(d, g);
      const player = p && !(state.voiceIssue === issue.id && state.voiceTab === 'g');
      const key = player ? 'p' : 'g';
      const title = (player || !p) && article && article.title || (player ? playerTopic(p) : resultTopic(g));
      const edit = state.voiceIssue === issue.id && state.voiceEdit === key;
      const tabs = p ? button('voice-tab', '선수 이야기', 'p', player ? 's2v-on' : '') +
        button('voice-tab', g ? '경기 후' : '다음 경기', 'g', player ? '' : 's2v-on') : '';
      return '<div class="s2v-board"><div class="s2v-talk"><div class="s2-between"><b>가상 팬 토론</b><div class="s2-row">' +
        tabs + '</div></div><div class="s2v-question">' + e(title) + '</div>' +
        '<small>야고비가 구단 기록을 바탕으로 만든 가상 대화입니다.</small>' +
        replies(player && p, g, issue.vt) + personal(issue, key, edit) + '</div>' + evidence(d, player && p, g) + '</div>';
    };
    api.voiceAction = function (act, val, d, book, state, issue, host) {
      if (!issue) return false;
      const same = state.voiceIssue === issue.id;
      state.voiceIssue = issue.id;
      const key = val === 'p' ? 'p' : 'g';
      if (act === 'voice-tab') state.voiceTab = key;
      if (act === 'voice-edit') state.voiceTab = state.voiceEdit = key;
      if (act === 'voice-tab' || act === 'voice-cancel') state.voiceEdit = '';
      if (!same || state.voiceEdit !== key || (act !== 'voice-save' && act !== 'voice-drop')) return false;
      const box = host.querySelector('.s2v-editor[data-thread="' + key + '"]');
      if (!box) return false;
      const radio = box.querySelector('input:checked');
      const vote = act === 'voice-save' && radio && /^[12]$/.test(radio.value) ? +radio.value : 0;
      const note = act === 'voice-save' ? box.querySelector('textarea').value.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 75).replace(/[\uD800-\uDBFF]$/, '') : '';
      const mine = issue.mine || {};
      if (vote || note) { mine[key] = [vote, note]; issue.mine = mine; }
      else { delete mine[key]; if (!Object.keys(mine).length) delete issue.mine; }
      state.voiceEdit = '';
      return true;
    };
    api.opinion = function (d, g, f, k, article, issue) {
      const fact = g ? (g.opp + '전 · 우리 팀 기준 ' + g.gf + '–' + g.ga) : '';
      const text = {
        terrace: ['가상 팬의 편지', '내가 다음 경기에서 눈여겨볼 건 공을 받기 전의 움직임이다. 마지막 패스를 할 공간을 누가 먼저 만들어 주는지 보고 싶다.'],
        locker: ['가상 칼럼 · 의견', '지금 가장 필요한 자리는 어디일까? 다음 선발 명단에서 경쟁의 단서를 찾아보자. 명단 하나로 이적을 점치기는 이르다.'],
        offside: ['토론 · 의견', '골문 앞에서 더 과감해져야 할까? 슈팅 기회와 결정력을 구분해서 보자.']
      }[k];
      if (text && issue && issue.vt) {
        const alternatives = {
          terrace: ['난 득점 장면을 볼 때마다 골문 반대쪽을 찾는다. 수비수를 데려가는 한 번의 뜀박질도 박수를 받아 마땅하다.', '내가 기다리는 건 후보 명단에서 처음 불릴 이름이다. 짧은 출전 시간에도 경기 흐름은 바뀔 수 있으니까.'],
          locker: ['한 자리의 경쟁이 다른 자리의 선택까지 바꿀까? 개인 이름보다 함께 뛰는 조합이 궁금하다.', '선발 명단이 나오면 가장 먼저 벤치를 보자. 어떤 선택을 남겨 뒀는지도 흥미롭다.'],
          offside: ['빠른 공격과 차분한 전개 중 무엇이 어울릴까? 점수만으로 우열을 가리기는 어렵다.', '경기의 갈림길은 언제였을까? 득점 장면과 그 직전의 수비를 따로 살펴보자.']
        };
        text[1] = alternatives[k][issue.vt - 1] || text[1];
      }
      return text ? '<div class="s2v-opinion"><b>' + text[0] + '</b><p>' + text[1] + '</p>' +
        (k === 'offside' && fact ? '<b>확인된 기록</b> ' + e(fact) : '') + '</div>' : '';
    };
    styles.push(
      '.s2 .s2v-board{display:grid;grid-template-columns:minmax(0,1.85fr) minmax(300px,1fr);gap:16px;color:#edf6ef;letter-spacing:-.015em;word-break:keep-all;overflow-wrap:anywhere}' +
      '.s2 .s2v-talk,.s2 .s2v-proof{min-width:0;border-radius:7px;overflow:hidden}' +
      '.s2 .s2v-talk{padding:clamp(16px,2.2cqw,28px);background:#1b2626;border:1px solid #38514a;display:flex;flex-direction:column;gap:0}' +
      '.s2 .s2v-board .s2-between,.s2 .s2v-board .s2-row{display:flex;align-items:center;flex-wrap:wrap;gap:9px}.s2 .s2v-board .s2-between{justify-content:space-between}' +
      '.s2 .s2v-talk .s2-between>b,.s2 .s2v-talk .s2v-vote{color:#99dfbd}.s2 .s2v-board .s2-btn.s2v-on{color:#eafff4;background:#305c4b;border-color:#81cfae}' +
      '.s2 .s2v-question{font-size:clamp(21px,2.55cqw,33px);line-height:1.38;font-weight:750;letter-spacing:-.045em;margin:12px 0 6px;color:#fcfff5}' +
      '.s2 .s2v-talk small{font-size:13px;color:#bbc9bf}.s2 .s2v-talk>small{display:block;margin-bottom:18px}' +
      '.s2 .s2v-reply,.s2 .s2v-mine{border-top:1px solid #40534d;line-height:1.67;color:#e3eee7;font-size:clamp(15px,1.48cqw,18px)}' +
      '.s2 .s2v-reply{display:flex;gap:14px;padding:clamp(16px,2cqw,27px) 0;--tone:#9ddfbc}.s2 .s2v-r1{--tone:#f4c481}' +
      '.s2 .s2v-reply>span{background:var(--tone);border-radius:50%;width:36px;height:36px;flex:none;display:grid;place-items:center;font-weight:700;color:#13231e}' +
      '.s2 .s2v-reply strong{font-size:14px;color:#f7fff8}.s2 .s2v-reply b{display:block;color:var(--tone);font-size:1.1em;margin:5px 0 3px}' +
      '.s2 .s2v-mine{padding-top:16px;margin-top:auto}.s2 .s2v-mine small,.s2 .s2v-vote{display:block}.s2 .s2v-vote,.s2 .s2v-mine p{margin:8px 0 0;color:inherit}' +
      '.s2 .s2v-editor label{display:flex;align-items:center;gap:6px;font-size:14px;padding:6px 0;cursor:pointer}.s2 .s2v-editor input{width:auto;height:auto;margin:0;accent-color:#97dfb8}' +
      '.s2 .s2v-editor textarea{display:block;width:100%;resize:vertical;margin:6px 0 12px;min-height:72px;padding:9px;border:1px solid #58736b;border-radius:5px;background:#131b1a;color:#f5fff7;font:inherit}.s2 .s2v-editor textarea::placeholder{color:#b3c4ba}' +
      '.s2 .s2v-proof{color:#173a31;background:#e7eee5}.s2 .s2v-proof>.s2-between{padding:14px 19px;background:#c4dfce;font-size:13px}' +
      '.s2 .s2v-shirt{display:grid;place-items:center;background:repeating-linear-gradient(115deg,#1f5746 0 27px,#205c4b 27px 54px);padding:6px}' +
      '.s2 .s2v-shirt svg{height:clamp(139px,16cqw,210px);width:100%;max-width:215px;filter:drop-shadow(1px 6px 5px #112b2666)}' +
      '.s2 .s2v-player{padding:clamp(16px,2cqw,24px);line-height:1.64}.s2 .s2v-player small{font-size:12px;font-weight:700;letter-spacing:.06em;color:#326853}' +
      '.s2 .s2v-player strong{display:block;font-size:clamp(20px,2.25cqw,29px);color:#11332a;line-height:1.35;margin:6px 0 14px}.s2 .s2v-player p{color:#314f46;font-size:15px;margin:5px 0 0}' +
      '.s2 .s2v-numbers{display:flex;gap:10px;flex-wrap:wrap;justify-content:space-between;padding:12px 0;margin-bottom:18px;border-block:1px solid #acc3b8;font-size:13px}.s2 .s2v-numbers b{font-size:clamp(20px,2.4cqw,26px);line-height:1.5}' +
      '.s2 .s2v-opinion{overflow-wrap:anywhere;background:#ede4cd;color:#33261e;border-left:3px solid #93572f;padding:14px 18px;margin-block:16px;font:15px/1.65 Pretendard,"Malgun Gothic",sans-serif;font-style:normal}.s2 .s2v-opinion b{color:#73243a}.s2 .s2v-opinion p{color:#33261e;margin:6px 0 9px;font:inherit}' +
      '@container stand2 (max-width:795px){.s2 .s2v-board{grid-template-columns:minmax(0,1fr)}.s2 .s2v-reply{gap:10px}.s2 .s2v-reply>span{width:29px;height:29px}}'
    );
  }());
  (function archiveV2(){
    // 07. Keep references to the original publication, never a second copy of its text.
    const list = v => Array.isArray(v) ? v : [];
    const has = v => v != null && v !== '' && Number.isFinite(Number(v));
    const copy = (i,k) => i && i.articles && i.articles[k];
    const text = a => list(a && a.lines).filter(x=>typeof x==='string' && x.trim());
    const same = (i,d) => i && d.club && d.season && i.club === d.club && i.season === d.season;
    const issues = (b,d) => list(b && b.issues).filter(i=>same(i,d) && i.id && i.articles);
    const scored = i => has(i.gf) && has(i.ga) && i.gf>=0 && i.ga>=0;
    const score = i => scored(i) ? [i.home===true?'홈':i.home===false?'원정':'', i.gf+'–'+i.ga,+i.gf>+i.ga?'승':+i.gf<+i.ga?'패':'무'].filter(Boolean).join(' ') : '';
    const kind = (i,k) => {
      if (text(copy(i,k)).length && !i.rebuilt && !copy(i,k).rebuilt) return '발행본';
      if (i.club && i.opp && i.comp && i.date && typeof i.home==='boolean' && scored(i)) return '기록으로 재구성';
      return '제목만 보관';
    };
    const lines = (i,k) => kind(i,k)==='발행본' ? text(copy(i,k)) : kind(i,k)==='기록으로 재구성' ? [[i.date,i.comp,i.club,i.opp+'전',score(i)].join(' · ')] : [];
    const title = (i,k) => (copy(i,k)||{}).title || i.head || '보관한 지면';
    const mast = (k,d) => {
      try { return name(k,d); } catch (_) { return k==='daily' ? 'FM Sports Daily' : k; }
    };
    const scopes = (b,d) => [...new Set([d.season,...list(b.issues).filter(i=>i && i.club===d.club && i.season && i.articles).map(i=>i.season)])];
    const scope = (b,d,s) => ({club:d.club,career:d.career,season:scopes(b,d).includes(s.arcSeason)?s.arcSeason:d.season});
    api.saved = (b,i,k) => !!i && list(i.scraps).includes(k);

    // Old, unscoped scraps may belong to a different career. Do not auto-import them.
    function legacy(d) {
      let cal,old;
      try {
        cal = JSON.parse(localStorage.getItem('yagobi.outlets.cal') || '{}');
        old = JSON.parse(localStorage.getItem('yagobi.outlets.scrap') || '{}');
      } catch (_) { return ''; }
      const owned = cal && d.career && d.club && d.season && cal.key === [d.career,d.club,d.season].join('|');
      const rows = owned ? list(cal.list).filter(x=>x && x.head).slice(-70).reverse() : [];
      const html = rows.map(x=>{
        const i = Object.assign({},x.g,{club:d.club,rebuilt:true});
        return '<li><small>'+e([x.date,kind(i,x.k)].filter(Boolean).join(' · '))+'</small><br><b>'+e(x.head)+'</b>' +
          lines(i,x.k).map(line=>'<p>'+e(line)+'</p>').join('')+'</li>';
      }).join('');
      const n = list(old && old.list).length;
      if (!html && !n) return '';
      return '<details class="s2b-legacy"><summary>이전 보관분</summary>'+(html?'<ul>'+html+'</ul>':'')+
        (n?'<p>제목만 보관 · 이전 스크랩 '+n+'건은 소속을 확인할 수 없어 이 팀의 신문에 싣지 않았습니다.</p>':'')+'</details>';
    }
    function rows(b,d,s,tab) {
      const out = [];
      issues(b,scope(b,d,s)).forEach(i=>{
        if (tab==='cal' && !i.date) return;
        const keys = tab==='cal' ? [i.star || 'daily'] : list(i.scraps);
        keys.filter(k=>outlets.includes(k) && copy(i,k)).forEach(k=>out.push({i,k,id:JSON.stringify([i.id,k])}));
      });
      return out.sort((a,z)=>String(z.i.date||'').localeCompare(String(a.i.date||'')) * (s.arcOld ? -1 : 1));
    }
    const tabFor = (b,d,s) => s.arcTab || (rows(b,d,s,'scrap').length ? 'scrap' : 'cal');
    function toggle(i,k) {
      const keys = list(i.scraps);
      if (keys.includes(k)) {
        i.scraps = keys.filter(x=>x!==k);
        if (i.best===k) delete i.best;
      } else i.scraps = keys.concat([k]);
      return true;
    }
    api.archiveAction = function (act,val,d,b,s,issue) {
      if (act==='arc-save') {
        const i = issue && issues(b,d).find(x=>x.id===issue.id);
        if(!i || !outlets.includes(s.outlet)) return false;
        if(!copy(i,s.outlet) && copy(issue,s.outlet)) i.articles[s.outlet]={...copy(issue,s.outlet),rebuilt:true};
        return !!(copy(i,s.outlet) && toggle(i,s.outlet));
      }
      if (act==='arc-tab' || act==='arc-scope') {
        if (act==='arc-tab') s.arcTab = val;
        else s.arcSeason = val;
        s.arcPick = ''; s.arcFull = false;
      } else if (act==='arc-order') s.arcOld = !s.arcOld;
      else {
        const row = rows(b,d,s,tabFor(b,d,s)).find(x=>x.id===val);
        if (!row) return false;
        const {i,k} = row;
        s.arcPick = row.id;
        if (act==='arc-pick') s.arcFull = false;
        if (act==='arc-read') s.arcFull = !s.arcFull;
        if (act==='arc-drop') { s.arcFull = false; return toggle(i,k); }
        if (act==='arc-best' && kind(i,k)==='발행본') {
          const unset = i.best===k;
          issues(b,scope(b,d,s)).forEach(x=>{ delete x.best; });
          if (!unset) {
            if (!api.saved(b,i,k)) toggle(i,k);
            i.best = k;
          }
          return true;
        }
      }
      return false;
    };

    function ticket({i,k,id},d,active) {
      const date = String(i.date||'').match(/^(\d{4})-(\d\d)-(\d\d)/);
      const stub = date ? ['','JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'][+date[2]] : 'ISSUE';
      return rawButton('arc-pick',`<span class="s2b-ticket s2b-${k}"><small>${e(stub)}</small><b>${date?date[3]:'✦'}</b></span>
        <span class="s2b-meta"><small>${e([mast(k,d),score(i)].filter(Boolean).join(' · '))}</small>
        <strong>${e(title(i,k))}</strong><small>${kind(i,k)}</small></span>
        <span class="s2-gold">${i.best===k?'★':'›'}</span>`,id,'s2b-ticketrow'+(active?' s2b-on':''));
    }
    function preview({i,k,id},d,s,b) {
      const label = kind(i,k), best = i.best===k, saved = api.saved(b,i,k);
      const mark = best && k==='board' ? '★ 올해의 1면 · 가상 팬 글' : best ? '★ 올해의 1면' : k==='board' ? '팬 게시판 · 가상 글' : '보관한 지면';
      const art = label==='제목만 보관' ? '' : k==='whistle' || k==='offside' ? ball() : skyline();
      const body = lines(i,k);
      return `<div class="s2b-preview s2-panel"><div class="s2-row s2-between"><b class="s2-gold">${mark}</b><span class="s2-muted">${label}</span></div>
        <article class="s2b-card s2b-${k}"><div class="s2b-by"><b>${e([i.club,i.comp].filter(Boolean).join(' · '))}</b><span>${e(i.date||i.season)}</span></div>
        <div class="s2b-mast">${e(mast(k,d))}</div><div class="s2b-hero"><strong>${e(title(i,k))}</strong>${art?`<div>${art}</div>`:''}</div>
        <div class="s2b-by"><b>${e(i.opp?i.opp+'전':i.club)}</b><b>${e(score(i))}</b></div>
        ${body.slice(0,s.arcFull?body.length:1).map(line=>'<p>'+e(line)+'</p>').join('')}
        ${!body.length?'<p>당시 본문과 경기 기록이 남아 있지 않습니다.</p>':''}</article>
        <div class="s2b-controls">${button('arc-drop',saved?'스크랩 해제':'스크랩',id)}
        ${label==='발행본'?button('arc-best',best?'선택 해제':'올해의 1면으로',id)+button('arc-read',s.arcFull?'본문 접기':'발행본 열기',id,'s2-primary'):''}</div></div>`;
    }
    api.archive = function (d,b,s) {
      const tab = tabFor(b,d,s), edition = scope(b,d,s), current = edition.season===d.season;
      const options = scopes(b,d).map(v=>button('arc-scope',v||'현재 시즌',v,edition.season===v?'s2b-chosen':'')).join('');
      const tabs = [['scrap','스크랩북'],['cal','1면 달력'],['season','시즌 신문']].map(([v,t])=>button('arc-tab',t,v,tab===v?'s2b-chosen':'')).join('');
      const bar = `<div class="s2b-bar"><div class="s2b-controls"><b class="s2-title">보관함</b>${options}</div><div class="s2b-controls">${tabs}</div></div>`;
      if (tab==='season') return bar+seasonPaper(current?d:edition,b,!current);
      const data = rows(b,d,s,tab);
      const picked = data.find(x=>x.id===s.arcPick) || data.find(x=>x.i.best===x.k) || data[0];
      const label = tab==='cal'?'대표 매체의 1면':'모아 둔 지면';
      const tip = tab==='cal'?'첫 발행 뒤 대표 매체의 제목과 날짜가 여기 남습니다.':'기사에서 스크랩을 누르면 여기에 모입니다.';
      let previous = '';
      const clips = data.map(row=>{
        const month = String(row.i.date||'').slice(0,7);
        const group = month && month!==previous && /^\d{4}-\d\d$/.test(month)?'<div class="s2b-month">'+month.replace('-','년 ')+'월</div>':'';
        previous = month;
        return group + ticket(row,edition,row===picked);
      }).join('');
      const caption = current?(d.seasonComplete?'시즌 결산':'중간 결산'):'보관한 기록';
      return bar + `<div class="s2b-grid"><div><div class="s2b-bar"><b>${label} · ${data.length}</b>${button('arc-order',s.arcOld?'오래된순 ↓':'최신순 ↓')}</div>
        <div class="s2b-list">${clips||'<p class="s2-muted">'+tip+'</p>'}</div>
        ${button('arc-tab','시즌 신문 · '+caption+'  →','season','s2b-more')}</div>
        ${picked?preview(picked,edition,s,b):'<div class="s2-panel s2b-empty"><b class="s2-title">'+label+'</b><p>'+tip+'</p>'+button('arc-tab',tab==='cal'?'스크랩북 보기':'1면 달력 보기',tab==='cal'?'scrap':'cal')+'</div>'}
      </div>` + legacy(edition);
    };

    function seasonPaper(d,b,archived) {
      const st = d.status||{}, items = issues(b,d);
      const i = items.find(x=>x.best && outlets.includes(x.best) && kind(x,x.best)==='발행본');
      const done = !!(d.seasonComplete && d.paper && Number(st.played)>0);
      const tag = archived?'보관한 지면':done?'시즌 결산':d.seasonComplete?'시즌 기록':'중간 결산';
      const summary = [['리그 경기',st.played],['순위',st.position],['승점',st.points],['득점',st.goalsFor],['실점',st.goalsAgainst]]
        .filter(([,v])=>has(v)).map(([label,v])=>`<span>${label}<b>${e(v)}</b></span>`).join('');
      const details = [];
      if (i) details.push(`<div class="s2b-best"><b>★ 올해의 1면 · ${e(mast(i.best,d))} · ${e(i.date||i.season)}</b>
        <strong>${e(title(i,i.best))}</strong>${lines(i,i.best).map(x=>'<p>'+e(x)+'</p>').join('')}</div>`);
      const column = (heading,parts) => {
        if (parts.length) details.push(`<div><b>${heading}</b>${parts.map(x=>'<p>'+e(x)+'</p>').join('')}</div>`);
      };
      const record = [];
      if (['won','drawn','lost'].every(k=>has(st[k])) && (+st.won+ +st.drawn+ +st.lost)===+st.played)
        record.push(`리그 ${st.played}경기에서 ${st.won}승 ${st.drawn}무 ${st.lost}패를 기록했다.`);
      if (Number(st.played)>0 && has(st.points)) record.push(`경기당 승점은 ${(st.points/st.played).toFixed(2)}점이다.`);
      if (!done && Number(st.remaining)>0) record.push('남은 리그 일정은 '+st.remaining+'경기다.');
      const serial = items.map(x=>copy(x,'daily')).find(a=>a && a.watch);
      if (serial) record.push('지난 지면의 이정표 · '+serial.watch);
      column('시즌 칼럼',record);
      const studio = [];
      if (has(st.goalsFor) && has(st.goalsAgainst) && +st.played>0) {
        const diff = st.goalsFor-st.goalsAgainst;
        studio.push(`리그 득실 차는 ${diff>0?'+':''}${diff}골이다. 공격과 수비 중 어느 쪽을 먼저 보완할까?`);
      }
      if (api.predBrief && b && b.issues && d.gameDate) {
        const forecast = api.predBrief(d,b);
        if (forecast) studio.push(forecast);
      }
      column('스튜디오',studio);
      const market = d.market||{};
      const moves = ['arrivals','departures'].map((key,j)=>{
        const players = list(market[key]).filter(x=>x&&x.player).slice(0,4).map(x=>x.player+(x.loan?' (임대)':''));
        return players.length ? (j?'이탈 · ':'합류 · ')+players.join(', ') : '';
      }).filter(Boolean);
      const squad = list(d.squad).filter(p=>p && p.name && Number(p.apps)>0);
      const expiring = list(d.squad).filter(p=>p && p.name && /^\d{4}-\d\d-\d\d$/.test(p.contract) &&
        d.gameDate && p.contract >= String(d.gameDate).slice(0,10))
        .sort((x,y)=>x.contract.localeCompare(y.contract)).slice(0,3);
      expiring.forEach(p=>moves.push(p.name+' · 계약 만료일 '+p.contract));
      column('이적·계약',moves);
      const ratings = squad.filter(p=>Number(p.rating)>0 && +p.rating<=10).sort((a,z)=>+z.rating- +a.rating).slice(0,3);
      column('선수단 누적 평점',ratings.map(p=>`${p.name} · ${p.apps}경기 · ${(+p.rating).toFixed(2)}`));
      const fan = items.map(x=>copy(x,'board')).find(a=>a && a.title);
      if (fan) column('가상 팬 토론',[fan.title]);
      if (archived) column('발행한 경기',items.filter(x=>x.date && x.opp && scored(x)).slice(0,5).map(x=>[x.date,x.opp,score(x)].join(' · ')));
      return `<article class="s2b-season"><div class="s2b-by"><b>${e([d.club,d.division].filter(Boolean).join(' · '))}</b><span>${e(d.season||'')} · ${tag}</span></div>
        <strong>${e(mast('daily',d))}</strong>
        <h3>${e([d.club,tag,Number(st.played)>0?'리그 '+st.played+'경기':''].filter(Boolean).join(' · '))}</h3>
        ${summary?'<div class="s2b-numbers">'+summary+'</div>':''}
        <div class="s2b-columns">${details.join('')||'<p>확인된 시즌 기록이 들어오면 신문이 발행됩니다.</p>'}</div>
        </article>`;
    }
    api.season = function (d) {
      if (!d || !d.club) return '';
      install();
      let book;
      try { book=getBook(d); } catch (_) { book={issues:[]}; }
      return '<div class="s2">'+seasonPaper(d,book,false)+'</div>';
    };

    styles.push(`
.s2 .s2b-bar,.s2 .s2b-by,.s2 .s2b-controls { display:flex; align-items:center; justify-content:space-between; flex-wrap:wrap; gap:10px; min-width:0 }
.s2 .s2b-bar { margin:12px 0 16px }
.s2 .s2b-controls { justify-content:flex-start; gap:7px }
.s2 .s2b-chosen { color:#ffe3a6; background:#393229; border-color:#ad8440 }
.s2 .s2b-grid { display:grid; grid-template-columns:minmax(0,2fr) minmax(0,3fr); gap:22px; align-items:start; overflow-wrap:anywhere }
.s2 .s2b-grid>* { min-width:0 }
.s2 .s2b-list { display:grid; grid-template-columns:minmax(0,1fr); gap:9px; max-height:500px; overflow:auto; padding:3px }
.s2 .s2b-month,.s2 .s2b-meta small { color:#bfc9d2; font-size:13px }
.s2 .s2b-ticketrow.s2-btn { width:100%; font-size:15px; min-height:98px; height:auto; text-align:left; display:grid; grid-template-columns:60px minmax(0,1fr) 18px; padding:12px; gap:14px; white-space:normal; border-radius:6px; color:#f6f3ec; background:#262d32; border:1px solid transparent }
.s2 .s2b-ticketrow.s2b-on,.s2 .s2b-ticketrow:hover { border-color:#e6b85c; background:#373028 }
.s2 .s2b-meta { display:grid; gap:4px; min-width:0 }
.s2 .s2b-meta strong { font-size:17px; line-height:1.3 }
.s2 .s2b-ticket,.s2 .s2b-card { --accent:#822842; --txt:#fff0cb }
.s2 .s2b-whistle { --accent:#c6321e; --txt:#fff }
.s2 .s2b-pitch { --accent:#b9e5d8; --txt:#123e39 }
.s2 .s2b-board { --accent:#183e37; --txt:#bdf2dc }
.s2 .s2b-daily { --accent:#efe7d4; --txt:#252320 }
.s2 .s2b-locker { --accent:#482a54; --txt:#fae9ff }
.s2 .s2b-offside,.s2 .s2b-terrace { --accent:#f8c755; --txt:#272328 }
.s2 .s2b-ticket { background:var(--accent); color:var(--txt); display:grid; padding:6px; text-align:center; transform:rotate(-2deg); border-bottom:4px double; box-shadow:1px 3px 3px #12131466 }
.s2 .s2b-ticket small { color:inherit; letter-spacing:.12em; border-bottom:1px solid; padding-bottom:4px }
.s2 .s2b-ticket b { font:30px/1.4 Anton,Arial,sans-serif }
.s2 .s2b-preview,.s2 .s2b-empty { padding:22px; background:#24292d }
.s2 .s2b-empty p { margin:18px 0 }
.s2 .s2b-card,.s2 .s2b-season { margin:22px 6px; padding:14px 18px; color:#241e1b; background:#f8f0dc; box-shadow:0 9px 20px #0003; overflow-wrap:anywhere }
.s2 .s2b-card { box-shadow:-5px 5px #d8cfb8,0 10px 20px #0003; border:1px solid #b8b099 }
.s2 .s2b-by { font-size:13px; padding:7px 0; border-bottom:3px double #554b40 }
.s2 .s2b-mast,.s2 .s2b-season>strong { display:block; text-align:center; font:bold 31px/1.3 Georgia,'Yagobi Paper Serif',serif; letter-spacing:-.045em; padding:7px 4px }
.s2 .s2b-mast { background:var(--accent); color:var(--txt) }
.s2 .s2b-whistle .s2b-mast { font:italic 32px/1.3 Anton,'Black Han Sans',sans-serif; background:#b8261b; letter-spacing:.015em }
.s2 .s2b-hero { display:flex; align-items:center; background:var(--accent); color:var(--txt); min-height:145px; padding:15px; gap:9px }
.s2 .s2b-hero strong { flex:1; min-width:0; font:bold clamp(22px,3cqi,40px)/1.35 'Malgun Gothic',sans-serif; letter-spacing:-.05em }
.s2 .s2b-whistle .s2b-hero strong { font:clamp(27px,3.4cqi,44px)/1.18 Anton,'Black Han Sans',sans-serif; color:#ffefba }
.s2 .s2b-hero>div { width:40%; min-width:0 }
.s2 .s2b-hero svg { display:block; width:100%; height:auto; max-height:175px }
.s2 .s2b-season p,.s2 .s2b-card p { margin:12px 0 0; color:#312820; font-size:15px; line-height:1.73 }
.s2 .s2b-more { width:100%; margin-top:14px; min-height:50px; color:#ffd88f }
.s2 .s2b-legacy { margin:18px 0; padding:15px; background:#252a2d; color:#d2d5d8; overflow-wrap:anywhere }
.s2 .s2b-legacy summary { cursor:pointer }
.s2 .s2b-season { margin:14px 0; border-radius:3px }
.s2 .s2b-season h3 { font:800 clamp(19px,2.7cqi,29px)/1.35 'Yagobi Paper Serif',Georgia,serif; color:#361e24; margin:8px 0 17px }
.s2 .s2b-numbers { display:flex; flex-wrap:wrap; gap:14px; padding:15px; background:#e7dcc3; font-weight:700 }
.s2 .s2b-numbers span { flex:1 1 64px }
.s2 .s2b-numbers b { display:block; font-size:24px }
.s2 .s2b-columns { margin:17px 0; display:grid; grid-template-columns:repeat(auto-fit,minmax(min(240px,100%),1fr)); gap:22px }
.s2 .s2b-columns>div { padding-top:12px; border-top:1px solid #b9ae97; color:#75223b }
.s2 .s2b-best { grid-column:1/-1 }
.s2 .s2b-best strong { display:block; font-size:23px; margin:8px 0 }
@container stand2 (max-width:800px) { .s2 .s2b-grid { grid-template-columns:minmax(0,1fr) } .s2 .s2b-list { max-height:265px } }
@container stand2 (max-width:480px) { .s2 .s2b-hero>div { display:none } .s2 .s2b-preview { padding:10px } }
`);
  })();
  // 08 · The signed issue stores the seven picks. Never reconstruct a tip from results.
  (function () {
    const press = outlets.filter(k => k !== 'board');
    const day = x => /^\d{4}-\d{2}-\d{2}(?:T.*)?$/.test(x) ? x.slice(0, 10) : '';
    const pair = x => Array.isArray(x) && x.length === 2 && x.every(n => Number.isSafeInteger(n) && n >= 0);
    const live = d => d.liveMatch && d.liveMatch.match && d.liveMatch.match.live && !d.liveMatch.match.done;
    const hold = g => g.cancelled || g.postponed || g.abandoned || g.shootout || g.pens || g.aet || g.extraTime || (g.live && !g.done);
    const target = g => !!(g && day(g.date) && g.comp && g.opp && typeof g.home === 'boolean');
    const same = (p, g) => target(g) && p.date === day(g.date) && p.opp === g.opp && p.comp === g.comp && p.home === g.home;
    const scope = (d, a) => a.club === d.club && a.season === d.season;
    const distinct = (p, i, all) => all.filter(x => same(x, p)).length === 1;
    function published(d, book) {
      return book.issues.filter(a => scope(d, a) && a.pred).map(a => a.pred)
        .filter(p => target(p) && day(p.at) && p.at < p.date && p.at <= day(d.gameDate) &&
          Array.isArray(p.tips) && p.tips.length === press.length && p.tips.every(pair))
        .filter(distinct).sort((a, b) => b.date.localeCompare(a.date));
    }
    api.grade = function (p, g) {
      if (!pair(p) || !g || hold(g) || !pair([g.gf, g.ga])) return null;
      if (p[0] === g.gf && p[1] === g.ga) return 1.5;
      return Math.sign(p[0] - p[1]) === Math.sign(g.gf - g.ga) ? 1 : 0;
    };
    api.publishPred = function (d, book, issue) {
      const g = (d.next || [])[0], at = day(d.gameDate);
      if (!issue || !scope(d, issue) || issue.pred || !at || !target(g) || at >= day(g.date) ||
          !d.club || !d.season || d.seasonComplete || live(d) || hold(g) || g.done || g.gf != null || g.ga != null ||
          (d.recent || []).some(r => same(g, r)) || book.issues.some(a => scope(d, a) && a.pred && same(a.pred, g))) return false;
      // Explicitly simulated, anchored to the season averages available at publication.
      const s = d.status || {};
      if (!(s.played > 0) || !pair([s.goalsFor,s.goalsAgainst])) return false;
      const mean = v => Math.round(v / s.played);
      const f = mean(s.goalsFor), a = mean(s.goalsAgainst), clamp = v => Math.min(6, Math.max(0, v));
      let seed = 0;
      for (const ch of String(gameId(d, g))) seed = (Math.imul(seed, 31) + ch.charCodeAt(0)) >>> 0;
      const tweaks = { daily:[0,0], whistle:[1,1], locker:[seed%3-1,1], offside:[2,-1],
        pitch:[g.home ? 0 : -1, g.home ? -1 : 0], chron:[1,-1], terrace:[1,(seed >>> 3)%3-1] };
      issue.pred = { at, date:day(g.date), comp:g.comp, opp:g.opp, home:g.home,
        tips:press.map(k => [clamp(f + tweaks[k][0]), clamp(a + tweaks[k][1])]) };
      return true;
    };
    api.syncPred = function (d, book) {
      if (!day(d.gameDate) || live(d)) return false;
      const now = day(d.gameDate), recent = d.recent || [];
      let dirty = false;
      for (const a of book.issues) {
        if (!scope(d, a) || !a.pred) continue;
        const p = a.pred;
        if (p.at > now) { delete a.pred; dirty = true; continue; }
        const hit = recent.filter(r => same(p, r));
        const g = hit.length === 1 && hit[0];
        const pending = (d.next || []).some(n => same(p, n));
        if (p.date > now || pending || hit.length > 1 || (g && (g.done === false || api.grade([0,0],g) === null))) {
          if (p.end) { delete p.end; dirty = true; }
        } else if (g && (!pair(p.end) || p.end[0] !== g.gf || p.end[1] !== g.ga)) {
          p.end = [g.gf,g.ga]; dirty = true;
        }
      }
      return dirty;
    };
    function table(rows) {
      return press.map((k, i) => {
        const scores = rows.map(p => api.grade(p.tips[i], { gf:p.end[0], ga:p.end[1] }));
        const wins = scores.filter(n => n > 0).length, exact = scores.filter(n => n === 1.5).length;
        return {k, i, wins, exact, total:wins + exact * .5};
      }).sort((a,b) => b.total - a.total || a.i - b.i);
    }
    const played = (d,p) => p.date <= day(d.gameDate) && pair(p.end);
    api.predBrief = (d,book) => {
      const rows = published(d,book).filter(p => played(d,p)), rank = table(rows);
      return rows.length ? '모의 예측 ' + rows.length + '경기 · ' + rank.filter(t => t.total === rank[0].total)
        .map(t => name(t.k,d)).join(' · ') + ' ' + rank[0].total.toFixed(1) + '점' : '';
    };
    api.predictAction = (act, val, d, book, st) => {
      if (act === 'pred-outlet' && press.includes(val)) st.predOutlet = val;
      else if (act === 'pred-history') { st.predHistory = val === '1'; st.predTarget = ''; }
      else if (act === 'pred-game') st.predTarget = val;
      else if (act === 'pred-comp') { st.predComp = val; st.predTarget = ''; }
      else return false;
      return true;
    };
    const score = p => p.join('–'), label = p => p.date + ' · ' + p.opp + (p.home ? ' (홈)' : ' (원정)');
    function detail(d, p, t, n) {
      const done = played(d,p), pick = p.tips[t.i], pts = done ? api.grade(pick, {gf:p.end[0],ga:p.end[1]}) : null;
      const call = pick[0] === pick[1] ? '무승부' : pick[0] > pick[1] ? '승리' : '패배';
      const verdict = pts === 1.5 ? '점수까지 적중' : pts === 1 ? call + ' 적중' : pts === 0 ? '빗나감' : '채점 대기';
      const notes = pts === 1.5 ? '승무패 1점과 정확한 점수 0.5점을 더했습니다.' :
        pts === 1 ? '승무패를 맞혔습니다. 실제 점수가 달라 추가 점수는 없습니다.' :
        pts === 0 ? '예측한 승무패와 최종 결과가 다릅니다.' : '최종 결과를 확인할 때까지 집계에서 제외합니다.';
      return '<div class="s2p-proof"><div class="s2p-line"><b>발행한 예측 대조</b><span>' + e(label(p)) + '</span></div>' +
        '<div class="s2p-mast">' + e(name(t.k,d)) + '</div><div class="s2p-line"><b>' + e(p.comp) + '</b>우리 팀 점수 먼저</div>' +
        '<div class="s2p-pair"><div>' + e(p.at) + ' 발행<b>' + score(pick) + '</b></div>→<div>최종 결과<b>' +
        (done ? score(p.end) : '대기') + '</b></div></div><div class="s2p-line s2p-call">' + verdict +
        '<b>' + (done ? '+' + pts.toFixed(1) + '점' : '') + '</b></div><p>' + notes + '</p>' +
        '<div class="s2p-line"><b>적중 ' + t.wins + ' / ' + n + '경기</b><span>' + t.wins + ' × 1점</span></div>' +
        '<div class="s2p-line"><b>그중 점수까지 정확한 ' + t.exact + '회</b><span>' + t.exact + ' × 0.5점</span></div>' +
        '<div class="s2p-line s2p-total">총점<b>' + t.total.toFixed(1) + '점</b></div></div>';
    }
    function legacy(d) {
      try {
        const old = JSON.parse(localStorage.getItem('yagobi.outlets.pred'));
        if (!old || old.key !== [d.career || '',d.club || '',d.season || ''].join('|')) return '';
        const hits = Object.values(old.g || {});
        if (hits.length) return '<details class="s2p-old"><summary>이전 방식 · 새 순위에서 제외</summary>' +
          press.map(k => e(name(k,d)) + ' ' + hits.filter(x => x[k] === 'ok' || x[k] === 'hm').length +
            ' / ' + hits.filter(x => x[k]).length).join(' · ') + '</details>';
      } catch (_) {}
      return '';
    }
    api.predictions = function (d,book,st) {
      const list = published(d,book), comps = Array.from(new Set(list.map(p => p.comp)));
      const comp = comps.includes(st.predComp) ? st.predComp : '';
      const selected = list.filter(p => !comp || p.comp === comp), finished = selected.filter(p => played(d,p));
      const history = !!st.predHistory || !finished.length, n = finished.length, rank = table(finished);
      const focus = rank.find(t => t.k === st.predOutlet) || rank.find(t => t.k === 'daily');
      const p = (history && selected.find(x => gameId(d,x) === st.predTarget)) || (history ? selected[0] : finished[0]);
      const head = '<div class="s2-between s2p-head"><div class="s2-row"><strong class="s2-title">기자 적중판</strong>' +
        '<span class="s2-tag">모의 예측</span></div><div class="s2-row">' +
        (comps.length < 2 ? '<b>' + e(comps[0] || '') + '</b>' : [''].concat(comps).map(c =>
          button('pred-comp', c || '전체 대회', c, comp === c ? 's2-primary' : '')).join('')) +
        (n ? button('pred-history','시즌 순위','0',!history ? 's2-primary' : '') +
          button('pred-history','발행 내역','1',history ? 's2-primary' : '') : '') + '</div></div>';
      if (!p) return head + '<div class="s2-panel s2p-list"><strong>발행한 예측 없음</strong>' +
        '<p>경기 전날까지 발행된 일곱 매체의 예측만 채점합니다. 다음 일정이 확인되면 이곳에서 볼 수 있습니다.</p></div>' + legacy(d);
      const gamesList = history ? '<div class="s2-row s2p-games">' + selected.map(x =>
        button('pred-game',label(x),gameId(d,x),x === p ? 's2-primary' : '')).join('') + '</div>' : '';
      const columns = history ? '<span>예상</span><span>결과</span><span>점수</span>' :
        '<span class="s2p-bar">적중 내역</span><span>승무패</span><span>정확</span><span>총점</span>';
      const lines = rank.map(t => {
        const no = rank.findIndex(x => x.total === t.total) + 1;
        const bars = [t.exact,t.wins-t.exact,n-t.wins].map((z,i) => z ? '<i style="flex:' + z +
          ';background:' + ['#f6bd55','#77c9bc','#485259'][i] + '"></i>' : '').join('');
        const values = history ? '<span>' + score(p.tips[t.i]) + '</span><span>' +
          (played(d,p) ? score(p.end) : '대기') + '</span><b class="s2-gold">' +
          (played(d,p) ? api.grade(p.tips[t.i],{gf:p.end[0],ga:p.end[1]}).toFixed(1) : '—') + '</b>' :
          '<span class="s2p-bar" aria-hidden="true">' + bars + '</span><span>' + t.wins + ' / ' + n +
          '</span><span class="s2-gold">' + t.exact + '</span><b>' + t.total.toFixed(1) + '</b>';
        return rawButton('pred-outlet','<span>' + (history ? '·' : no) + '</span><b>' +
          e(name(t.k,d)) + '</b>' + values,t.k,'s2p-row' + (focus === t ? ' s2p-sel' : ''));
      }).join('');
      return head + gamesList + '<div class="s2p-main"><div class="s2p-list s2-panel' + (history ? ' s2p-log' : '') +
        '"><div class="s2p-line"><strong>신문·방송 7곳 · ' + n + '경기 채점</strong>' +
        (history ? '우리 팀 점수 먼저' : '<span><i>●</i> 승무패만　<span class="s2-gold">●</span> 정확한 점수</span>') +
        '</div><div class="s2p-row"><span>' + (history ? '' : '순위') + '</span><b>매체</b>' + columns +
        '</div>' + lines + '<div class="s2p-line s2-muted">승무패 적중 1점 · 정확한 점수는 추가 0.5점<span>' +
        (history ? '경기별' : '총점순') + '</span></div></div>' + detail(d,p,focus,n) + '</div>' +
        '<p class="s2-muted">시즌 평균 득실과 매체 성향으로 만든 모의 예측입니다. 보관 중인 사전 발행분만 집계하며 팬 게시판은 참여하지 않습니다.</p>' + legacy(d);
    };
    styles.push(
      '.s2 .s2p-head,.s2 .s2p-head .s2-row,.s2 .s2p-games{flex-wrap:wrap;gap:8px;margin:0 0 8px}' +
      '.s2 .s2p-games{max-height:150px;overflow-y:auto;padding:4px}' +
      '.s2 .s2p-main{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px;align-items:stretch;font-variant-numeric:tabular-nums}' +
      '.s2 .s2p-main *,.s2 .s2p-head *,.s2 .s2p-games *{min-width:0;overflow-wrap:anywhere;white-space:normal;word-break:keep-all;box-sizing:border-box}' +
      '.s2 .s2p-list{padding:8px 18px;display:flex;flex-direction:column;background:#20252a;color:#f5f5ed}' +
      '.s2 .s2p-line{display:flex;justify-content:space-between;gap:9px;align-items:center;flex-wrap:wrap;font-size:13px;padding:10px 0}' +
      '.s2 .s2p-line strong{font-size:17px}.s2 .s2p-line i{color:#77c9bc;font-style:normal}' +
      '.s2 .s2p-main .s2p-row{width:100%;height:auto;display:grid;gap:6px;align-items:center;text-align:center;grid-template-columns:32px minmax(0,1.4fr) minmax(0,1fr) 64px 42px 46px;border:0;border-top:1px solid #3c4348;border-radius:0;padding:9px 2px;color:#c6cdd1;font-size:13px;white-space:normal;background:none;line-height:1.5}' +
      '.s2 .s2p-main .s2p-log .s2p-row{grid-template-columns:20px minmax(0,1fr) repeat(3,56px)}' +
      '.s2 .s2p-main button.s2p-row{flex:1 0 auto;min-height:50px;color:#f5f5ef;font-weight:700;font-size:14px;cursor:pointer}' +
      '.s2 .s2p-main button.s2p-row:hover,.s2 .s2p-main button.s2p-row.s2p-sel{background:#3a3327;box-shadow:inset 3px 0 #f5bb53}' +
      '.s2 .s2p-row>b:nth-child(2){text-align:left}.s2 button.s2p-row .s2p-bar{display:flex;gap:2px;height:9px}.s2 .s2p-bar i{border-radius:2px}' +
      '.s2 .s2p-main .s2p-proof{background:#f7efdd;color:#25231e;border-radius:5px;padding:14px 22px}' +
      '.s2 .s2p-proof .s2p-mast{border-top:1px solid #554d41;border-bottom:4px double #514332;font:800 clamp(22px,3.3cqw,38px)/1.3 Georgia,"Yagobi Paper Serif",serif;text-align:center;letter-spacing:-.04em;padding:9px 0}' +
      '.s2 .s2p-pair{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;margin:10px 0;font-size:13px;text-align:center}' +
      '.s2 .s2p-pair div{background:#e6dfcd;padding:13px 5px;border-radius:5px}.s2 .s2p-pair div+div{background:#233e39;color:white}' +
      '.s2 .s2p-pair b{display:block;font:400 clamp(24px,4.1cqw,48px)/1.4 Anton,"Black Han Sans",sans-serif}' +
      '.s2 .s2p-main .s2p-call{color:#116356;font-size:20px;font-weight:bold}.s2 .s2p-proof p{color:#322f27;font-size:15px;line-height:1.6;margin:0 0 8px;padding-bottom:16px;border-bottom:1px dashed #aca48f}' +
      '.s2 .s2p-total{color:#86213c;font-size:19px;font-weight:bold;border-top:2px solid #544538}.s2 .s2p-old{padding:10px 0}' +
      '@container stand2 (max-width:920px){.s2 .s2p-main{grid-template-columns:minmax(0,1fr)}}' +
      '@container stand2 (max-width:600px){.s2 .s2p-main .s2p-row,.s2 .s2p-main .s2p-log .s2p-row{grid-template-columns:28px 1fr repeat(3,14%);gap:4px}.s2 .s2p-main .s2p-row .s2p-bar{display:none}.s2 .s2p-list{padding:8px}}'
    );
  })();
})(window.YG);
