(function () {
  'use strict';
  const Y=window.YG, e=Y.esc;
  const list=x=>Array.isArray(x)?x.filter(Boolean):[];
  const join=(...v)=>v.filter(x=>x!==undefined && x!==null && x!=='').join(' · ');
  const num=x=>x!==undefined && x!==null && x!=='' && Number.isFinite(+x);
  const roomArt={today:'touch',match:'stand',squad:'room',buy:'room',rec:'archive',play:'stand'};
  let root, context, selected='', watched='', cacheData, scoutCache={}, last='';
  function btn(attr,value,body,active=false){
    return '<button type="button" data-tc-'+attr+'="'+e(value)+'"'+(active?' aria-pressed="true"':'')+'>'+body+'</button>';
  }
  function who(p,action='player',key=p.name,meta=''){
    return btn(action,key,Y.faceHtml(Number(p.id)>0?Number(p.id):null,p.name,'face xs')+'<span><b>'+e(p.name)+'</b><small>'+e(meta)+'</small></span>');
  }
  function hero(art,kicker,title,caption){
    return '<header class="tc-hero tc-'+art+'"><small>'+e(kicker)+'</small><h1>'+e(title)+'</h1><p>'+e(caption)+'</p></header>';
  }
  function group(title,items,empty){
    return '<section class="tc-group"><h3>'+e(title)+'</h3>'+ (items.join('')||'<p>'+e(empty)+'</p>')+'</section>';
  }
  function home(d){
    const n=list(d.next)[0]||{};
    const xi=list(d.lineup).filter(p=>p.name&&p.pos);
    return hero('touch','TOUCHLINE  /  MATCHDAY',d.club||'감독 브리핑',n.opp?join(n.date,n.home===true?'홈':n.home===false?'원정':'',n.opp+'전',n.comp):'다음 경기 일정 대기')+
    '<div class="tc-strip"><h2>선발 전술판</h2><div>'+ (xi.map(p=>who(p,'slot',Y.dkPosition(p.pos),p.pos)).join('')||'선발 명단 대기')+'</div></div>';
  }
  function board(d){
    if(cacheData!==d){cacheData=d;scoutCache={};}
    const rows=(Y.dkUrgent||Y.dkCheck)(d).rows, row=rows.find(r=>r.k===selected)||rows[0];
    if(!row)return hero('room','TACTICS ROOM','전술실','선수단 데이터 대기');
    const slot=row.k;
    if(!scoutCache[slot])scoutCache[slot]=Y.touchScout(d,slot);
    // tc-xi-map-v1 (PC 12-10: '4-2-2-2' title over a generic 10-slot map): draw the real starting XI by line, so 2 CB / 2 ST show as two
    const LINES=[['ST'],['LW','CAM','RW'],['CDM','CM'],['LB','CB','RB'],['GK']], SIDE={LW:0,LB:0,CAM:1,CM:1,CDM:1,CB:1,ST:1,GK:1,RW:2,RB:2};
    const has=k=>rows.some(r=>r.k===k);
    const xi=list(d.lineup).filter(p=>p.name&&p.pos).map(p=>({p,k:Y.dkPosition(p.pos)})).filter(x=>LINES.some(l=>l.includes(x.k)));
    const off=xi.length>=7?LINES.flat().filter(k=>has(k)&&!xi.some(x=>x.k===k)):[];   // tc-xi-off-v1: positions the XI doesn't use stay reachable, under the pitch
    const pitch=xi.length>=7
      ? LINES.map(line=>'<div>'+xi.filter(x=>line.includes(x.k)&&has(x.k)).sort((a,b)=>SIDE[a.k]-SIDE[b.k]).map(x=>btn('slot',x.k,e(x.k)+'<small>'+e(String(x.p.name).split(' ').slice(-1)[0])+'</small>',x.k===slot)).join('')+'</div>').join('')
      : LINES.map(line=>'<div>'+line.filter(k=>rows.some(r=>r.k===k)).map(k=>btn('slot',k,e(k),k===slot)).join('')+'</div>').join('');
    const stat=p=>join(p.club,num(p.rating)&&+p.rating>0?'평점 '+p.rating:'',num(p.minutes)?p.minutes+'분':'');
    return hero('room','TACTICS ROOM',d.formation||'전술실',join(d.club,'포지션별 선수 비교'))+
    '<div class="tc-board"><div><div class="tc-pitch" aria-label="포지션 선택">'+pitch+'</div>'+(off.length?'<div class="tc-off"><span>선발에 없는 자리</span>'+off.map(k=>btn('slot',k,e(k),k===slot)).join('')+'</div>':'')+'</div><section><h2>'+e(join(slot,(Y.DK_KO||{})[slot]))+'</h2><div class="tc-cols">'+
    group('선발 후보',list(row.st).map(p=>who(p,'player',p.name,stat(p))),'선수 없음')+
    group('백업',list(row.bk).map(p=>who(p,'player',p.name,stat(p))),'선수 없음')+
    group('영입 후보',scoutCache[slot].map(p=>who(p,'scout',p.key,stat(p))),'등록된 후보 없음')+'</div></section></div>';
  }
  function match(d,m){
    const side=m.mineHome===false?'a':'h', men=list(Y.mcMarkCopy?Y.mcMarkCopy(list(m[side+'Men'])):m[side+'Men']);
    const available=p=>p.name&&!p.gone&&p._mtOff!==true&&!p.red&&p.off==null;
    const field=men.filter(available).sort((a,b)=>Number(!!(b.injured||b._inj))-Number(!!(a.injured||a._inj))||(num(a.cond)?+a.cond:101)-(num(b.cond)?+b.cond:101));
    const target=field.find(p=>p.name===watched)||field[0], squad=list(d.squad), lineup=list(d.lineup);
    const info=p=>squad.find(x=>x.name===p.name)||{};
    function pos(p){const raw=p.pos||(lineup.find(x=>x.name===p.name)||{}).pos||info(p).pos;return raw?Y.dkPosition(raw):'';}
    const bench=list(m[side+'Bench']).map(x=>typeof x==='string'?{name:x}:x).filter(p=>available(p)&&!men.some(q=>q.name===p.name));
    const same=p=>target&&pos(target)&&pos(p)===pos(target);
    bench.sort((a,b)=>Number(!!same(b))-Number(!!same(a)));
    const alerts=field.filter(p=>(p.injured||p._inj)||(num(p.cond)&&+p.cond<70));
    const minute=parseInt(m.time,10);
    const incidents=list(m[side+'Inc']).filter(x=>parseInt(x.time,10)<=minute&&parseInt(x.time,10)>=minute-3);
    const injury=incidents.find(x=>(String(x.type)==='6'||/injur|부상/i.test(x.type))),goal=incidents.find(x=>String(x.type)==='1');
    const notice=injury?join('부상 확인',injury.p):alerts.length?join((alerts[0].injured||alerts[0]._inj)?'부상 확인':'체력 확인',alerts[0].name,num(alerts[0].cond)?alerts[0].cond+'%':''):goal?join('득점',goal.time+'′',goal.p):'출전 선수 상태';
    return '<div class="tc-match"><small>TOUCHLINE  /  LIVE</small><h2>'+e(notice)+'</h2><div class="tc-livegrid">'+
    group('출전 선수',field.map(p=>btn('watch',p.name,e(join(p.name,num(p.cond)?p.cond+'%':'—')),p===target)),'출전 명단 대기')+
    group(target?target.name+' 교체 검토':'교체 명단',bench.map(p=>who(Object.assign({},info(p),p),'player',p.name,join(pos(p),same(p)?'동일 포지션':''))),'벤치 명단 미수신')+'</div></div>';
  }
  function full(m){
    const potm=m.potm||m.pom;
    return hero('stand','FULL TIME',join(m.home,m.hs+' – '+m.as,m.away),join(m.comp,m.date,potm?'경기 MVP '+(potm.name||potm):''));
  }
  function paint(room,key,live){
    const d=Y.state.data,bar=document.getElementById('v6bar');
    if(!d||!room||!bar){close();return;}
    context=[room,key,live];
    const m=(d.liveMatch||{}).match||{}, isMatch=room.k==='match' && key==='game';
    const anchor=isMatch&&live?document.getElementById('sbSlim'):null;
    if(!root){root=document.createElement('section');root.id='tc-desk';root.setAttribute('aria-label','터치라인');root.onclick=action;}
    if(anchor){if(anchor.nextElementSibling!==root)anchor.after(root);}
    else if(bar.previousElementSibling!==root)bar.before(root);
    const tab=list(room.tabs).flatMap(t=>[t,...list(t[3])]).find(t=>t[0]===key), recent=list(d.recent)[0];
    let html;
    if(isMatch&&live)html=match(d,m);
    else if(isMatch&&m.home&&(m.done||/full.?time/i.test(m.period||'')))html=full(m);
    else if(isMatch&&recent)html=hero('stand','LAST MATCH',join(d.club,recent.gf+' – '+recent.ga,recent.opp),join(recent.date,recent.comp));
    else if(key==='now')html=home(d);
    else if(key==='squad')html=board(d);
    else html=hero(roomArt[room.k]||'touch','TOUCHLINE  /  '+room.k.toUpperCase(),tab&&tab[1]||room.n,join(d.club,d.gameDate));
    root.dataset.key=key;
    if(html!==last){
      const focus=root.contains(document.activeElement)?document.activeElement:null;
      const attr=focus&&Array.from(focus.attributes).find(a=>a.name.startsWith('data-tc-'));
      last=html;root.innerHTML=html;
      if(attr){const next=Array.from(root.querySelectorAll('button')).find(b=>b.getAttribute(attr.name)===attr.value);if(next)next.focus({preventScroll:true});}
    }
  }
  function action(ev){
    const b=ev.target.closest('button');if(!b)return;
    if(b.dataset.tcSlot){selected=b.dataset.tcSlot;if(context[1]!=='squad')Y.navGo('squad');else paint(...context);}
    else if(b.dataset.tcWatch){watched=b.dataset.tcWatch;paint(...context);}
    else if(b.dataset.tcScout)Y.touchScoutOpen(b.dataset.tcScout);
    else if(b.dataset.tcPlayer)Y.openPlayer(b.dataset.tcPlayer);
  }
  function close(){if(root)root.remove();root=context=cacheData=null;scoutCache={};last=selected=watched='';}
  Y.mods.touchline={paint,close};
})();
