/* 7.1 */
(function (Y){
  'use strict';
  if (!Y?.mods?.rooms||Y.mods.yg5) return;
  const R=Y.mods.rooms,B=R.bridge,S=Y.state,doc=document,body=doc.body;
  const $=s=>doc.querySelector(s),esc=Y.esc,cls=body.classList;
  const rooms={today:'오늘',match:'경기',team:'팀',season:'시즌 데이터',rec:'결산·커리어',lounge:'라운지'};
  const origins={today:'today',match:'match',team:'squad',season:'rec',rec:'rec',lounge:'play'};
  const order={
	today:['now'],
	match:['game','matches','comps'],
	team:['squad@list','squad@now','squad@xi','squad@mins','squad@grow','tactic','training','youth','desk@check','desk@alert','desk@value','nsp','scout','market','desk@ledger','xfer'],
	season:['lab','predict','stats','records'],
	rec:['lobby','@report','recap','trophy@stat2','trophy@year','rival','trophy','diary','mcard','ach','bingo'],
	lounge:['story','stand','club','fans','club@shirts','cards','deck','shop']
  };
  const labels={
	game:'경기 준비','squad@list':'명단','squad@xi':'베스트 11',
	'squad@mins':'출전','squad@grow':'성장',youth:'유스','desk@check':'뎁스','desk@value':'주급 · 방출',
	market:'이적시장','desk@ledger':'장부',
	stats:'선수 기록','trophy@stat2':'통산 순위·시즌 비교','trophy@year':'지난 시즌 기록',
	lobby:'기록 홈',trophy:'명예의 전당',story:'신문',cards:'카드',bingo:'빙고'
  };
  const keys=Object.keys(order),byKey=new Map(keys.flatMap(k=>order[k].map(v=>[v,k])));
  const catalogue=new Map(R.ROOMS.flatMap(r=>r.tabs.flatMap(t=>t[3]||[t])).map(t=>[t[0],t]));
  const roomFor=k=>byKey.get(k)||'today';
  const title=(k,live)=>{
	if (k==='game'&&live) return '라이브';
	const t=catalogue.get(k),text=t&&B.label(t);
	return String((t&&text!==t[1]&&text)||labels[k]||text||B.pinTitle(k)).replace(/^[^가-힣A-Za-z0-9]+/u,'');
  };
  const aliases={squad:'squad@list',desk:'desk@check',home:'now',today:'now',match:'game',team:'squad@list',buy:'scout',season:'lab',career:'lobby',rec:'lobby',play:'story',lounge:'story',
	'team@list':'squad@list','team@roster':'squad@list','match@prep':'game','match@live':'game','match@schedule':'matches',
	'team@transfer':'market','lounge@paper':'story','rec@report':'@report','rec@year':'trophy@year','rec@stat2':'trophy@stat2','today@home':'now',report:'@report'};
  function alias(key){
	const raw=String(key||'').replace(/^#/,'');
	if (Object.hasOwn(aliases,raw)) return aliases[raw];
	if (byKey.has(raw)) return raw;
	const [r,t]=raw.split('@');
	if (Object.hasOwn(rooms,r)||R.ROOMS.some(o=>o.k===r)){
	  const nested=raw.slice(r.length+1);
	  if (t&&byKey.has(nested)) return nested;
	}
	if (/^(squad|desk|club|trophy|cards|scout|ach|yach|pledge|track)(@[a-z0-9_-]+)?$/.test(raw)&&B.has(raw)) return raw;
	return '';
  }
  const pin=B.pinKey||alias;
  const usable=key=>B.has(key)&&!B.hidden(key.startsWith('trophy@')?'trophy':key);
  const read=k=>({...Y.loadJson(k,{})});
  const lastKey='yagobi.yg5.last',last=read(lastKey),trail=[],positions=new Map();
  const prior=read('yagobi.v6.last');
  for(const k of keys){
    const key=[last.rec,prior[origins[k]],prior.buy,prior.play].map(alias).find(t=>order[k].includes(t));
    if(key&&!order[k].includes(alias(last[k]))) last[k]=key;
  }
  let enabled=false,current=null,returning=null,pending=0,nav,rail,seen,scope;
  const active=()=>enabled&&R.on()&&!!S.data?.club&&!S.data.archive;
  const page=()=>B.key()==='trophy'&&/^(year|stat2)$/.test(S.trTab)?'trophy@'+S.trTab:B.key();
  function route(){
	const key=page(),view=S.mode==='report'?'review':S.view,feed=S.data?.liveMatch,
	  m=feed?.match||feed?.scores?.find?.(g=>g?.mine&&g.live&&!Y.mcOver(g));
	return{key,room:roomFor(key),view,done:m&&Y.mcOver(m)&&!(m.date<S.data.gameDate),live:!!(m?.live&&!Y.mcOver(m)),
	  host:doc.getElementById('view-'+view)};
  }
  const scrolled=new Set();
  doc.addEventListener('scroll',e=>{if (active()&&current?.host?.contains(e.target)) scrolled.add(e.target);},{capture:true,passive:true});
  function point(){
	const r=current,el=doc.activeElement;
	const p={key:r.key,y:window.scrollY,x:window.scrollX,focus:r.host?.contains(el)?el:null,inner:[]};
	for (const e of scrolled){
	  const{scrollTop:y,scrollLeft:x}=e;
	  if((x||y)&&r.host?.contains(e)) p.inner.push([e,x,y]);
	}
	scrolled.clear(); positions.set(r.key,p);
  }
  function restore(p){
	if (current?.key!==p.key) return;
	if (p.focus?.isConnected) p.focus.focus({preventScroll:true});
	for (const [el,x,y] of p.inner) if (el.isConnected) el.scrollTo(x,y);
	window.scrollTo({left:p.x,top:p.y,behavior:'instant'});
  }
  function go(raw){
	const key=alias(raw);
	if (!active()||!key||!B.has(key)) return false;
	if(key==='shop') Y.navGo(key); else B.go(key==='trophy'?'trophy@room':key);
	sync(); return true;
  }
  const detailBtn=()=>$('#y5Desk.yd-detail [data-source], #y5Match [data-ym-detail][aria-expanded=true]');
  function closeTown(){cls.remove('y5-town'); $('#y5Exit')?.remove();}
  function back(){
	if (!active()) return false;
	const btn=detailBtn();
	if(btn){btn.click();return true;}
	if(cls.contains('pt7')&&window.YgTown?.plaza.back())return true;
	if (cls.contains('y5-town')){closeTown(); return true;}
	while (trail.length){
	  const p=trail.pop(); if (!p||!usable(p.key)||p.key===current?.key) continue;
	  returning=p; if (go(p.key)) return true;
	  returning=null;
	}
	return false;
  }
  function room(k){
	if (!Object.hasOwn(order,k)) return;
	if(cls.contains('pt7')&&origins[k]!=='rec')return go(order[k][0]);
	const target=[last[k],...order[k]].map(alias).find(t=>order[k].includes(t)&&t!=='shop'&&t!=='@report'&&usable(t));
	if (target) go(target);
  }
  function step(dir) {
	const r = route(), tabs = B.strip(order[r.room]).filter(k=>k!=='shop' && usable(k));
	if (tabs.length) go(tabs[(Math.max(0,tabs.indexOf(r.key))+dir+tabs.length)%tabs.length]);
  }
  function hash(){
	if (!active()||!location.hash) return;
	try{const key=alias(decodeURIComponent(location.hash)); if (key&&key!==page()) go(key);} catch{}
  }
  function view(){
	if (!active()) return;
	closeTown();
	if (current&&current.key!==page()&&!returning) point();
	sync();
  }
  function bar(id,label,before){
	const n=doc.createElement('nav');
	n.id='y5'+id; n.className='y5-'+id.toLowerCase();
	n.setAttribute('aria-label',label); $(before).before(n); return n;
  }
  const button=(prop,text,on,tip)=>'<button type="button" '+prop+(on?' aria-current="page"':'')+
	(tip?' title="'+esc(tip)+'"':'')+'>'+text+'</button>';
  const replace=B.replaceRail||((n,h)=>n.innerHTML=n._html=h);
  function show(r){
	if(!nav?.isConnected) nav=bar('Nav','야고비 방','header.top .state');
	if(!rail?.isConnected) rail=bar('Rail','화면 선택','#v6bar');
	const icon=path=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
	const html=keys.map(k=>{
	  const badge=k==='match'&&r.live?'<small>중계 중</small>':'';
	  return button('data-y5room="'+k+'"',B.icon(k==='rec'?'career':origins[k])+rooms[k]+badge,k===r.room);
	}).join('')+button('data-y5settings',icon('<path d="M3 6h5m4 0h9M3 12h11m4 0h3M3 18h3m4 0h11"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>')+'설정');
	if (nav._html!==html) replace(nav,html);
	const pins=Y.loadJson('yagobi.pins',['now','youth','scout']),
	  stars=new Set(Array.isArray(pins)?pins.map(pin):[]),
	  tabs=B.strip(order[r.room]).filter(k=>k===r.key||usable(k)),
	  today=r.room==='today',alerts=$('#v6alerts'),
	  prep=r.room!=='match'&&B.prep(last)&&usable('game'),
	  quick=today?['squad@now','predict']:[],
	  here=tabs.concat(quick),
	  pinned=[...stars].filter(k=>k&&usable(k)&&!here.includes(k)&&!(prep&&k==='game')),
	  link=(k,t)=>button('class="y5-tab" data-y5tab="'+esc(k)+'"',t,k===r.key),
	  tab=k=>link(k,(stars.has(k)&&here.includes(k)?'★ ':'')+
	  (today&&k==='squad@now'?'선수단 점검':esc(k==='game'&&r.done?'경기 종료':title(k,r.live)))),
	  home=today?button('data-y5news aria-expanded="'+cls.contains('y5-news')+'"'+(alerts?'':' disabled'),
	  '확인할 일 '+(alerts?B.alerts()+'건':'없음'))+quick.map(tab).join('')+
	  (doc.documentElement.dataset.uiskin==='pixel-town'?button('data-y5map','마을 지도'):''):'';
	const controls=button('data-y5back aria-label="이전 화면"'+(trail.length||detailBtn()?'':' disabled'),
	  icon('<path d="M20 12H4m7-7-7 7 7 7"/>'),false,'이전 화면 (Esc)');
	const tools=button('data-y5find','찾기 <kbd>Ctrl K</kbd>') +
	  button('data-y5more aria-expanded="'+cls.contains('y5-tools')+'"','화면 도구',0,'방 안내 · 배치');
	const utility=cls.contains('y5-tools')&&Y.mods.yg5tools?.(r.key,button,pin)||'';
	const links=utility+controls+'<div class="y5-tabs">'+tabs.map(tab).join('')+home+
	  (r.room==='lounge'&&!S.data?.archive?button('class="y5-tab" data-y5-record','야고벳 기록 ↗',false,'YagoBet · 통산과 시즌별 기록'):'')+
	  (pinned.length ? '<span class="y5-star">★ 고정</span>'+pinned.map(tab).join('') : '')+'</div>'+(prep?link('game',r.live?'⚽ 라이브 ↗':'⚽ 경기 준비 ↗'):'')+tools;
	if (rail._html!==links) {
	  replace(rail,links);
	  const selected=rail.querySelector('[aria-current]');
	  if (selected){
	    const row=selected.parentNode;
	    row.scrollLeft=Math.max(0,selected.offsetLeft-row.clientWidth+selected.clientWidth+10);
	  }
	}
  }
  const loading=new Set(),panels=['yg5desk','yg5match','yg5lounge'];
  function panel(name,r){
	const mod=Y.mods[name];
	if(name==='yg5match'&&!['game','matches'].includes(r.view)) return mod?.off();
	if(mod){try{return mod.draw(r)}catch(err){try{Y.diag?.(name,err)}catch(_){} try{mod.off?.()}catch(_){} if(name==='yg5desk') document.getElementById('view-now')?.y5Open?.(); return}}
	if(loading.has(name)) return;
	if(name==='yg5desk'&&!['now','squad@list'].includes(r.key)) return;
	if(name==='yg5lounge'){
	  if(seen==null)try{seen=localStorage.getItem('yagobi.yg5.guide')==='1'}catch{}
	  if(seen&&r.key!=='story'&&!$('.st-ov'))return;
	}
	loading.add(name); B.sheet('v6-'+name,true);
	const clear=()=>loading.delete(name);
	Y.loadMod(name,()=>{clear(); if(active()&&Y.mods[name]) panel(name,route());},clear);
  }
  function draw(){
	pending=0; if (!active()) return suspend();
	if (!$('#v6bar')||!$('header.top .state')) return;
	const next=route();
	const id=JSON.stringify([S.data.club,S.data.career,S.data.season]);
	if (scope!==id){scope=id; trail.length=0; positions.clear(); scrolled.clear(); current=returning=null;}
	const changed=next.key!==current?.key;
	const dest=returning||positions.get(next.key);
	if (changed){
	  cls.remove('y5-tools','y5-town','y5-news');
	  if (current&&!returning){
	    trail.push(positions.get(current.key)||{key:current.key,y:0,x:0,inner:[]});
	    if (trail.length>40) trail.shift();
	  }
	  returning=null;
	  if (next.key!=='@report'&&order[next.room].includes(next.key)){
	    last[next.room]=next.key;
	    try{localStorage.setItem(lastKey,JSON.stringify(last));} catch{}
	  }
	}
	current=next;
	if(!cls.contains('yg5')){cls.add('yg5'); B.refresh();}
	body.dataset.y5key=next.key; body.dataset.y5section=next.room;
	B.reviewTabs(); show(next);
	if(doc.documentElement.dataset.uiskin==='pixel-town'&&changed)window.YgTown?.draw();
	for(const name of panels) panel(name,next);
	if (changed&&dest) requestAnimationFrame(()=>restore(dest));
  }
  function sync(){
	if (enabled&&!pending) pending=requestAnimationFrame(draw);
  }
  function off(){enabled=false; suspend();}
  function suspend(){
	cancelAnimationFrame(pending); pending=0;
	if (!nav&&!rail) return;
	cls.remove('yg5','y5-town','y5-tools','y5-news');
	B.refresh(); delete body.dataset.y5section; delete body.dataset.y5key;
	$('#y5Exit')?.remove(); nav?.remove(); rail?.remove(); nav=rail=null;
	current=returning=null; positions.clear(); scrolled.clear(); trail.length=0;
	for(const name of panels) Y.mods[name]?.off();
	window.YgTown?.draw();
  }
  function set(on){
	try{localStorage.setItem('yagobi.yg5',on?'1':'0');} catch{}
	B.prefs();
	if (!on){off(); R.draw(); return;}
	enabled=true; if (!R.on()) return suspend();
	$('#v6tour')?.remove();
	B.sheet('v6-yg5',true); hash(); sync();
  }
  window.addEventListener('hashchange',hash);
  window.addEventListener('yagobi:view',view);
  doc.addEventListener('click',e=>{
	if (!active()) return;
	const b=e.target.closest('#y5Nav button,#y5Rail button');
	if (!b){
	  if (e.target.closest('[data-source],[data-ym-detail]')) sync();
	  return;
	}
	const a=b.dataset;
	if (a.y5room) room(a.y5room);
	else if (a.y5tab) go(a.y5tab);
	else if ('y5Record' in a) Y.loadMod('fanchat',()=>Y.ybRecords());
	else if ('y5back' in a) back();
	else if ('y5settings' in a) Y.openSettings();
	else if ('y5find' in a) Y.loadMod('find',()=>$('#yfBtn')?.click());
	else if ('y5news' in a||'y5more' in a){
	  b.setAttribute('aria-expanded',String(cls.toggle('y5news' in a?'y5-news':'y5-tools')));
	  rail._html=null;
	  if ('y5more' in a && cls.contains('y5-tools')) Y.loadMod('yg5tools',sync,()=>{
        cls.remove('y5-tools');sync();Y.toast?.('⚠','화면 도구를 열지 못했어요','잠시 뒤 다시 시도해 주세요.');
      });
	}
	else if ('y5map' in a){cls.add('y5-town'); window.YgTown?.draw();
	  const exit=doc.createElement('button'); exit.id='y5Exit'; exit.type='button'; exit.textContent='오늘로 돌아가기';
	  exit.onclick=closeTown; body.append(exit);}
  });
  window.addEventListener('keydown',e=>{
	if (!active()||e.defaultPrevented||e.repeat||e.key!=='Escape'||e.isComposing||
	  e.target.closest?.('input,textarea,select,[contenteditable=true]')) return;
	const layers = doc.querySelectorAll('dialog[open],[aria-modal=true],[role=dialog],:is(#drawer,.modal,#v6morep):not([hidden]),body>[class*="-ov"],.fb-pop,.rs-card,#yqAl,.packpop,#thqPop,.tw-ov,.yf-ov');
	if ([...layers].some(n=>n.getClientRects().length && getComputedStyle(n).visibility!=='hidden')) return;
	const open=['y5-tools','y5-news'].find(k=>cls.contains(k));
	if(open){$(open==='y5-tools'?'[data-y5more]':'[data-y5news]')?.focus();cls.remove(open);sync();}
	else if (!back()) return;
	e.preventDefault(); e.stopImmediatePropagation();
  },true);
  function goalDiff(row,fmt) {
	const {gf,ga,gd}=row||{};
	const valid=x=>x!=null && String(x).trim()!=='' && Number.isInteger(+x);
	if (!valid(gf)||!valid(ga)||gf<0||ga<0) return fmt(gd);
	const value=gf-ga,text=fmt(value);
	if (!valid(gd)||+gd===value) return text;
	const tip='득점 '+(+gf)+' − 실점 '+(+ga)+' = '+value+' · 순위표 원본 '+(+gd)+' 확인 필요';
	return '<abbr title="'+tip+'" aria-label="'+tip+'">'+text+'<sup>*</sup></abbr>';
  }
  function beforeLeague(d){
	const rows=Array.isArray(d?.table)?d.table:[];
	return /^(pre|preseason)$/.test(d?.phase)||(!+d?.status?.played&&rows.length>0&&rows.every(t=>t?.played!=null&&+t.played===0));
  }
  Y.mods.yg5={rooms,order,labels,alias,roomFor,title,go,back,room,route,set,off,step,sync,goalDiff,suspend,beforeLeague};
})(window.YG);
