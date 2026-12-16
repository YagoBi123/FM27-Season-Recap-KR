(()=>{
'use strict';
// Clubhouse 13. A snapshot is built only on explicit open, never by a match tick.
function makeClub13(Y,art){
'use strict';
const text=x=>typeof x==='string'||typeof x==='number'?String(x).trim():'';
const esc=x=>text(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=a=>Array.isArray(a)?a.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)):[];
const num=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:null;
const fmt=x=>num(x)==null?'—':x.toLocaleString('ko-KR');
const day=x=>{if(!/^\d{4}-\d\d-\d\d(?:$|[T ])/.test(text(x)))return '';const s=text(x).slice(0,10);return /^[1-9]\d{3}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s?s:''};
const id=x=>/^[1-9]\d{0,18}$/.test(text(x?.id))?text(x.id):'';
const yes=x=>x===true||x===1||x==='1'||x==='true';
const playing=d=>{const m=d?.liveMatch?.match;return !!(yes(m?.live)&&!yes(m?.done)||d?.archive||!d?.club||!d?.career||!day(d?.gameDate)||Y.state?.noClub)};
const identity=d=>JSON.stringify([d.career,d.club]),key=d=>'yagobi.club13.v1.'+identity(d);
const pos=x=>text(x?.pos||x?.position||x?.posName).toUpperCase().replace(/\s/g,'');
function role(x){
 const p=pos(x);
 if(/^(GK|골키퍼)/.test(p))return 'GK';
 if(/^(WB|[LR]WB|[LR]B|FB|D[LR]|D\([RL]|풀백|윙백)/.test(p))return 'FB';
 if(/^(DC|CB|D\(C|센터백|중앙수비)/.test(p))return 'CB';
 if(/^(DM|CDM|CM|MC|M\(C|중앙미드|수비형미드)/.test(p))return 'CM';
 if(/^(CAM|AMC|AM\(C|공격형미드)/.test(p))return 'AM';
 if(/^(AM[RL]|M[RL]|[LR][WM]|윙)/.test(p))return 'W';
 if(/^(ST|CF|FW|FC|공격수)/.test(p))return 'ST';return ''
}
const roles={GK:'골키퍼',FB:'측면 수비',CB:'중앙 수비',CM:'중앙·수비형 미드필더',AM:'공격형 미드필더',W:'측면 공격',ST:'최전방'};
const plans={'4-2-3-1':[1,2,2,2,1,2,1],'4-3-3':[1,2,2,3,0,2,1],'4-4-2':[1,2,2,2,0,2,2]};
const slots=['펍','팬숍','호텔','기념 광장'],widgets=['다음 경기','선수단','최근 전적','주인공','계약','관중'];
const defaults=()=>({ver:1,focus:'',quality:'auto',layout:[0,1,2,3],home:[0,1,2],plan:'4-2-3-1',cards:[],xi:[],marks:[],lots:null,book:[],boards:[],date:''});
const valid=p=>p&&p.ver===1&&extraOK(p)&&Array.isArray(p.marks)&&p.marks.length<=100&&p.marks.every(x=>x&&text(x.club)&&[x.x,x.y].every(q=>Number.isInteger(q)&&q>=0&&q<=1000))&&typeof p.plan==='string'&&typeof p.focus==='string'&&(!p.focus||id({id:p.focus})===p.focus)&&['auto','lite','high'].includes(p.quality)&&Object.hasOwn(plans,p.plan)&&
 [p.layout,p.home].every((a,i)=>Array.isArray(a)&&a.length===(i?3:4)&&new Set(a).size===a.length&&a.every(v=>Number.isInteger(v)&&v>=0&&v<(i?6:4)))&&
 Array.isArray(p.cards)&&p.cards.length<=50&&p.cards.every(c=>c&&day(c.date)===c.date&&c.date&&text(c.name)&&text(c.season)&&['명예','작별','사진'].includes(c.type)&&['apps','goals','assists'].every(k=>c[k]==null||num(c[k])!=null))&&
 Array.isArray(p.xi)&&p.xi.length<=11&&p.xi.every(c=>id(c)&&text(c.name))&&new Set(p.xi.map(id)).size===p.xi.length&&(!p.date||day(p.date)===p.date);
function load(d){
 const a={raw:null,p:defaults(),lock:false};
 try{a.raw=localStorage.getItem(key(d));if(a.raw!==null){
  const q=JSON.parse(a.raw);if(!valid(q)||q.date>day(d.gameDate)||q.cards.some(x=>x.date>day(d.gameDate)))a.lock=true;else a.p={...defaults(),...q}
 }}catch(_){a.lock=true}return a
}
function read(k){try{return JSON.parse(localStorage.getItem(k)||'[]')}catch(_){return []}}
function usable(d){return d&&d.career&&d.club&&day(d.gameDate)&&!playing(d)}
function data(d){
 const today=day(d.gameDate),season=text(d.season),club=d.club;
 const past=x=>!!day(x)&&day(x)<=today, before=s=>!!text(s)&&(s===season||/^\d{4}/.test(text(s))&&text(s).slice(0,4)<season.slice(0,4));
 const many=new Map(),bad=new Set();
 function match(x,s,local){
  const date=day(x.date),opp=text(x.opp),gf=num(x.gf),ga=num(x.ga),res=text(x.res),comp=text(x.comp);
  if(!past(date)||!before(s)||!opp||!['W','L','D'].includes(res)||![gf,ga].every(Number.isInteger)||x.friendly||Y.isFriendlyComp?.(comp)||/친선|friendly/i.test(comp)||!local&&day(d.clubJoined)>date||gf>ga&&res!=='W'||ga>gf&&res!=='L')return;
  const k=JSON.stringify([s,date,opp,comp]),v={date,season:s,opp,gf,ga,res,comp,home:typeof x.home==='boolean'?x.home:null};
  const a=many.get(k);if(a&&(a.gf!==gf||a.ga!==ga||a.res!==res||a.home!=null&&v.home!=null&&a.home!==v.home))bad.add(k);
  if(!a||a.home==null)many.set(k,v)
 }
 for(const x of arr(read('yagobi.matchlog.'+d.career)))if(x.club===club)match(x,x.season,true);
 for(const x of arr(d.fixtures))if((!x.club||x.club===club)&&(!x.season||x.season===season))match({date:x.d,opp:x.o,gf:x.gf,ga:x.ga,comp:x.c,home:x.h,res:x.r,friendly:x.friendly},season,false);
 for(const x of arr(d.recent))if((!x.club||x.club===club)&&(!x.season||x.season===season))match(x,season,false);
 const all=[...many].filter(([k])=>!bad.has(k)).map(x=>x[1]).sort((a,b)=>b.date.localeCompare(a.date));
 const games=all.filter(x=>x.season===season),sq=arr(d.squad).filter(x=>text(x.name)),leg=arr(d.legends).filter(x=>x.name&&(!x.club||x.club===club)&&(!x.first||before(x.first)));
 const pupils=new Map(),add=(x,c)=>{if(!id(x)||!x.name||c&&!before(c)||x.joined&&!past(x.joined))return;const old=pupils.get(id(x))||{};pupils.set(id(x),{...old,...x,cohort:c||old.cohort})};
 for(const c of arr(d.youth?.cohorts))if(!c.guess)for(const u of arr(c.members))add(u,c.season);
 for(const u of [...arr(d.youth?.alumni),...arr(d.youth?.players)])add({...u,...u.track},u.cohort||u.track?.cohort);
 const players=new Map();
 for(const [field,items] of [['sq',sq],['leg',leg],['y',[...pupils.values()]]]){
  const seen=new Set(),duplicate=new Set();
  for(const x of items)if(id(x)){if(seen.has(id(x)))duplicate.add(id(x));seen.add(id(x))}
  for(const x of items)if(id(x)&&!duplicate.has(id(x))){
   const a=players.get(id(x))||{id:id(x),name:x.name};a[field]=x;players.set(id(x),a)
  }
 }
 const cups=[],seen=new Set();
 const cup=(s,n)=>{const k=s+'|'+n;if(before(s)&&n&&!seen.has(k)){seen.add(k);cups.push({s,n})}};
 for(const r of arr(d.trophyRooms))for(const sh of arr(r.shelves))for(const w of arr(sh.wins))if(w.club===club&&(!w.date||past(w.date)))cup(w.season,sh.name);
 const seasons=arr(d.careerSeasons).filter(x=>x.club&&before(x.season)&&(!x.date||past(x.date)));
 for(const x of seasons)if(x.club===club&&/^(리그\s*우승|우승|champions?|league champions?)$/i.test(text(x.outcome)))cup(x.season,x.division);
 const moves=k=>arr(d.market?.[k]).filter(x=>text(x.player||x.name)&&past(x.date)&&(!x.season||x.season===season));
 const away=moves('departures'),arrive=moves('arrivals'),next=arr(d.next).filter(x=>x.opp&&day(x.date)>=today&&(!x.club||x.club===club)).sort((a,b)=>day(a.date).localeCompare(day(b.date)));
 const health=sq.filter(x=>yes(x.injured)||text(x.injury)&&x.injury!=='0'&&x.injury!=='-'&&x.injury!=='없음'),exp=sq.filter(x=>!x.loanedIn&&day(x.contract)>=today&&(Date.parse(day(x.contract))-Date.parse(today))/864e5<=180).sort((a,b)=>day(a.contract).localeCompare(day(b.contract)));
 const hist=arr(read('yagobi.pixel-town.years.v1.'+identity(d))).filter(x=>x.club===club&&(!x.career||x.career===d.career)&&past(x.date)&&before(x.season)).sort((a,b)=>a.date.localeCompare(b.date)).slice(-50);
 const pool=[],seenP=new Set();
 for(const x of [...arr(d.scouted),...arr(d.scouting),...arr(d.scoutSearch)]){
  const n=text(x.name||x.player),k=id(x)||JSON.stringify([n,x.club,x.age,pos(x)]);
  if(!n||seenP.has(k)||x.club===club||x.date&&!past(x.date)||id(x)&&players.get(id(x))?.sq)continue;
  seenP.add(k);pool.push({...x,name:n})
 }
 return {today,season,club,past,before,all,games,sq,leg,pupils,players,cups,seasons,away,arrive,next,health,exp,hist,pool}
}
const summary=list=>list.reduce((t,x)=>{t[x.res]++;t.gf+=x.gf;t.ga+=x.ga;return t},{W:0,D:0,L:0,gf:0,ga:0});
const form=list=>{const a=summary(list);return list.length?a.W+'승 '+a.D+'무 '+a.L+'패':'기록 없음'};
let dlg,d,m,store,p,tab,sel,notice='',back,bridge,stamp='',preview=null;
const tabs={town:'도시',office:'감독실',hero:'주인공',museum:'박물관',class:'유스',house:'자택',rival:'라이벌',tactics:'전술',scout:'영입',stats:'분석',press:'구단 신문',film:'다큐',career:'연대기',settings:'설정'};
const $=s=>dlg.querySelector(s), make=(k,n,c='')=>'<button type="button" data-a="'+esc(k)+'" class="'+c+'">'+esc(n)+'</button>';
const options=(k,items,current,title)=>'<select aria-label="'+esc(title)+'" data-v="'+k+'">'+items.map(([v,n])=>'<option value="'+esc(v)+'" '+(String(current)===String(v)?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>';
const empty=t=>'<p class="yempty">'+esc(t)+'</p>';
const block=(label,html,tag='')=>'<section class="yc"><h3>'+esc(label)+(tag?'<small>'+esc(tag)+'</small>':'')+'</h3>'+html+'</section>';
const row=(...a)=>'<div class="yr">'+a.map((v,i)=>'<span>'+esc(v==null?'—':v)+'</span>').join('')+'</div>';
const grid=(...a)=>'<div class="yg">'+a.filter(Boolean).join('')+'</div>';
const line=(...a)=>'<div class="yl">'+a.join('')+'</div>';
const over=(title,sub='',ctrl='')=>'<div class="ytitle"><div><h2>'+esc(title)+'</h2><p>'+esc(sub)+'</p></div>'+ctrl+'</div>';
const metric=(n,x,sub='')=>'<div class="ym"><small>'+esc(n)+'</small><strong>'+esc(x)+'</strong><small>'+esc(sub)+'</small></div>';
const hero=()=>m.players.get(p.focus);
const label=x=>text(x?.name||x?.player);
const fnum=(x,u='')=>num(x)==null?'—':fmt(x)+u;
const badge=(n,t='')=>'<b class="yb">'+esc(n)+'</b>'+esc(t);
const stats=x=>line(metric('출전',fnum(x?.apps,'경기')),metric('득점',fmt(x?.goals)),metric('도움',fmt(x?.assists)),metric('평점',rating(x)));
const rating=x=>{const a=num(x?.rating??x?.avg);return a>0?a.toFixed(2):'—'};
const jersey=(x,big=false)=>'<div class="yshirt '+(big?'big':'')+'"><b>'+esc(x?.number||'★')+'</b></div>';
const score=x=>row(x.date.slice(5),x.home===true?'홈':x.home===false?'원정':'—',x.opp,x.gf+' – '+x.ga,({W:'승',D:'무',L:'패'})[x.res],x.comp);
const save=(edit,msg='저장했어요.')=>{
 if(!dlg||playing(Y.state.data)||store.lock||identity(d)!==identity(Y.state.data)||m.today!==day(Y.state.data.gameDate)){notice='기록을 보호하기 위해 저장을 중단했어요.';return false}
 try{
  if(localStorage.getItem(key(d))!==store.raw)throw Error();
  const q={...p,date:m.today};edit(q);
  if(!valid(q)){notice='입력 항목을 확인하세요.';return false}
  const s=JSON.stringify(q);localStorage.setItem(key(d),s);store.raw=s;store.p=p=q;notice=msg;return true
 }catch(_){store.lock=true;notice='다른 창의 변경 또는 저장소 오류가 있어 읽기만 가능해요.';return false}
};
function office(){
 const nx=m.next[0],r=m.games.slice(0,5),x=hero();
 const widgetsHTML=[['다음 경기',nx?.opp||'일정 없음',nx?[day(nx.date),nx.home===true?'홈':nx.home===false?'원정':'',nx.comp].filter(Boolean).join(' · '):'','press'],
 ['선수단',m.sq.length+'명','부상 표시 '+m.health.length+'명','tactics'],['최근 전적',form(r),'최근 '+r.length+'경기','stats'],
 ['주인공',x?.name||'지정하기',x?fnum(x.sq?.goals,'골'):'선수 기록 보기','hero'],['계약 만료 임박',m.exp.length+'명','180일 이내 · 임대 제외','office'],['평균 관중',fnum(d.crowd?.average,'명'),'수용 '+fnum(d.crowd?.capacity,'명'),'career']];
 const panel=p.home.map(i=>{const [n,v,b,k]=widgetsHTML[i];return '<button class="ytile" data-a="tab:'+k+'">'+metric(n,v,b)+'</button>'});
 return over('감독의 책상',m.season+'  /  '+text(d.division)+'  ·  '+m.today,make('tab:settings','위젯 설정'))+line(...panel)+grid(
 block('의무실',m.health.map(x=>row(x.name,pos(x),text(x.injury)||'부상',fnum(x.cond,'%'))).join('')||empty('표시된 부상 선수가 없어요.'),'부상 표시'),
 block('계약 확인',m.exp.map(x=>row(x.name,pos(x),day(x.contract))).join('')||empty('확인된 만료 예정 계약이 없어요.'),'180일 이내'),
 block('앞으로의 일정',m.next.slice(0,6).map(x=>row(day(x.date).slice(5),x.opp,x.home===true?'홈':x.home===false?'원정':'—',x.comp)).join('')||empty('예정된 경기 없음')),
 block('최근 경기',r.map(score).join('')||empty('공식전 기록 대기')))+line(make('go:tactic','전술판 열기 ↗'),make('go:scout','스카우팅 ↗'),make('tab:press','이번 주 신문'))
}
function people(){
 const a=new Map(m.players);
 for(const h of p.book)if(!a.has(h.id))a.set(h.id,{id:h.id,name:h.name,archive:true});
 return [...a.values()]
}
function moments(x){
 const y=x?.y||{},t=[['joined','유스 입단'],['firstTeam','1군 합류'],['firstApp','데뷔'],['firstStart','첫 선발'],['firstGoal','첫 골'],['firstAssist','첫 도움'],['hattrick','해트트릭'],['captain','주장'],['intDebut','대표팀 데뷔'],['left','팀을 떠난 날']].filter(([k])=>m.past(y[k])).map(([k,v])=>[day(y[k]),v]);
 for(const [list,tag] of [[m.arrive,'영입'],[m.away,'이적']])for(const a of list)if(id(a)===x.id)t.push([day(a.date),tag+' '+text(a.other||a.to||a.team||a.club)]);
 return t.sort((a,b)=>a[0].localeCompare(b[0]))
}
function realFace(x){
 if(!Y.faceHtml||x.archive||!x.sq||p.quality==='lite')return '';
 return '<span class="por14">'+Y.faceHtml(x.id,text(x.name),'portrait14')+'</span>'
}
function portrait(x,type){
 const a=x.sq||x.leg||x.y||{},statsLabel=x.archive?'보관한 일지':x.sq?'현재 선수단 기록':x.leg?'구단 통산':'유스 기록';
 const items=moments(x),seasonList=arr(x.leg?.list).filter(l=>m.before(l.s)).sort((a,b)=>text(b.s).localeCompare(text(a.s)));
 const saved=p.cards.filter(v=>v.id===x.id);
 return '<div class="yportrait">'+realFace(x)+jersey(a,true)+'<div><small>'+esc(type)+'　/　'+esc(statsLabel)+'</small><h2>'+esc(x.name)+'</h2><p>'+esc([pos(a),fnum(a.age,'세'),x.y?.cohort?x.y.cohort+' 동기':''].filter(v=>v&&v!=='—').join('　·　'))+'</p></div>'+(x.archive?'':make('pin:'+x.id,p.focus===x.id?'★ 주인공 해제':'☆ 주인공 지정','gold'))+'</div>'+chronicle(x,seasonList)+(x.archive?'':stats(a))+
 grid(block('선수의 발자취',items.map(([date,n])=>row(date,n)).join('')||empty('날짜가 확인된 사건이 아직 없어요.')),
 block('시즌별 활약',seasonList.map(l=>row(l.s,fnum(l.a,'경기'),fnum(l.g,'골'),fnum(l.x,'도움'))).join('')||empty('시즌별 구단 기록 대기')))+
 (x.leg?block('구단 통산',row(fnum(x.leg.apps,'경기'),fnum(x.leg.goals,'골'),fnum(x.leg.assists,'도움'),x.leg.first||'—',x.leg.last&&m.before(x.leg.last)?x.leg.last:'—')):'')+
 (x.archive?'':line(make('keep:명예:'+x.id,'명예 카드 보관'),make('keep:사진:'+x.id,'기념사진 보관'),make('add:'+x.id,'베스트 11에 추가'),make('tab:house','감독 자택 ▶')))+
 (saved.length?block('보관된 기록',saved.map(c=>row(c.date,c.type,fnum(c.apps,'경기'),fnum(c.goals,'골'))).join('')):'')
}
function person(){
 const list=people(),x=list.find(h=>h.id===sel.who)||hero()||list[0];
 if(!x)return empty('선수 ID가 확인되면 여기서 주인공을 고를 수 있어요.');
 sel.who=x.id;
 return over('나의 주인공',hero()?'현재 지정  ·  '+hero().name:'한 명을 골라 ★로 지정해 보세요.',options('who',list.map(v=>[v.id,v.name+'  ·  '+(v.archive?'보관한 일지':pos(v.sq||v.leg)||'기록')+' · '+v.id]),x.id,'주인공 후보'))+portrait(x,'PLAYER STORY')
}
const star=x=>num(x.goals)>=150||num(x.apps)>=300?'동상':num(x.goals)>=50||num(x.apps)>=100?'벽화':'명판';
function souvenir(c){return '<div class="yphoto">'+jersey(c)+'<div><small>'+esc(c.type)+'　'+esc(c.date)+'</small><h3>'+esc(c.name)+'</h3><p>'+esc(c.season)+'　'+esc(c.other||pos(c))+'</p>'+row(fnum(c.apps,'경기'),fnum(c.goals,'골'),fnum(c.assists,'도움'))+'</div></div>'}
function museum(){
 const list=people().filter(x=>x.leg).sort((a,b)=>(b.leg.apps||0)-(a.leg.apps||0)),x=list.find(v=>v.id===sel.legend)||list[0];
 return over('레전드 박물관','통산 100경기 또는 50골부터 벽화 · 300경기 또는 150골부터 동상',x?options('legend',list.map(v=>[v.id,v.name+' · '+star(v.leg)]),x.id,'선수 전시관'):'')+
 (x?portrait(x,'명예의 전당　·　'+star(x.leg)):empty('통산 기록에 선수 ID가 있는 선수를 전시합니다.'))+
 block('작별 인사',m.away.map((a,i)=>line(row(day(a.date),label(a),a.other||a.to||a.team||a.club||'행선지 미확인'),make('bye:'+i,'작별 카드 보관'))).join('')||empty('날짜가 확인된 이적이 없어요.'))+
 (p.cards.length?grid(...p.cards.slice().reverse().map(souvenir)):'')
}
function academy(){
 const pupils=[...m.pupils.values()].filter(x=>x.cohort),years=[...new Set(pupils.map(x=>text(x.cohort)))].sort().reverse(),year=sel.cohort||years[0];
 const group=pupils.filter(x=>text(x.cohort)===year);
 if(!group.length)return over('유스 졸업 앨범','확인된 입단 기수와 선수 ID가 필요해요.')+make('go:youth','야고비 아카데미 ↗');
 return over('유스 졸업 앨범','기수별 1군 데뷔와 현재까지의 구단 통산 기록',options('cohort',years.map(y=>[y,y+' 기수']),year,'입단 기수'))+
 line(metric('동기',group.length+'명'),metric('데뷔 확인',group.filter(x=>m.past(x.firstApp)).length+'명'),metric('첫 골 확인',group.filter(x=>m.past(x.firstGoal)).length+'명'))+
 block(year+' 동기',group.map(x=>{const a=m.players.get(id(x))?.leg;return line(make('who:'+id(x),x.name),row(m.past(x.firstApp)?day(x.firstApp):'데뷔 미확인',m.past(x.firstGoal)?day(x.firstGoal):'첫 골 미확인',fnum(a?.apps,'경기'),fnum(a?.goals,'골')))}).join(''))
}
function house(){
 const optionsXI=people().filter(x=>!x.archive&&!p.xi.some(z=>id(z)===x.id));
 const chosen=optionsXI.find(x=>x.id===sel.recruit)||optionsXI[0];
 const c=p.cards;
 return over('감독의 자택',text(d.manager)+'　/　'+m.club+'　·　기념 카드 '+c.length+' / 50')+
 block('트로피 선반',m.cups.length?'<div class="ycups">'+m.cups.map(x=>'<div><i></i><b>'+esc(x.n)+'</b><small>'+esc(x.s)+'</small></div>').join('')+'</div>':empty('확인된 구단 우승 기록이 없어요.'))+
 block('내가 고른 역대 베스트 11',line(chosen&&p.xi.length<11?options('recruit',optionsXI.map(x=>[x.id,x.name]),chosen.id,'선수 추가')+make('add:'+chosen.id,'추가'):'',make('tab:hero','선수 찾기'))+
 '<div class="yxi">'+p.xi.map((x,i)=>'<button data-a="drop:'+i+'" title="명단에서 빼기">'+jersey(x)+esc(x.name)+'  ×</button>').join('')+'</div>',p.xi.length+' / 11')+
 block('기념사진과 작별 카드',c.length?grid(...c.slice().reverse().map(souvenir)):empty('주인공 화면에서 유니폼과 기록을 기념사진으로 보관해 보세요.'))
}
function rival(){
 const names=[...new Set([...(Array.isArray(d.rivalsFierce)?d.rivalsFierce:[]),...(Array.isArray(d.rivals)?d.rivals:[]),...m.all.map(x=>x.opp)].map(x=>text(x?.name||x)).filter(Boolean))];
 const n=sel.rival||names[0],l=m.all.filter(x=>x.opp===n);
 return over('라이벌 연대기','같은 구단에서 치른 공식전 · 이름이 정확히 일치하는 상대만 비교',n?options('rival',names.map(x=>[x,x]),n,'라이벌 선택'):'')+
 (l.length?line(metric(n,form(l)),metric('가장 큰 승리',l.filter(x=>x.gf>x.ga).sort((a,b)=>b.gf-b.ga-(a.gf-a.ga)).map(x=>x.gf+' – '+x.ga)[0]||'—'),metric('무실점',l.filter(x=>!x.ga).length+'경기'))+
 [...new Set(l.map(x=>x.season))].map(s=>{const a=l.filter(x=>x.season===s);return block(s,a.map(score).join(''),form(a))}).join(''):empty('보관한 맞대결이 없어요.'))+make('go:rival','야고비 라이벌 기록 ↗')
}
function tactics(){
 const plan=p.plan,needed=plans[plan],rows=Object.keys(roles).map((k,i)=>{
 const a=m.sq.filter(x=>role(x)===k&&!m.health.includes(x)),n=needed[i];
 return {k,a,n,warning:!n?'선택':a.length<n?'부족':a.length===n?'후보 없음':'여유'}
 });
 const f=[['ST'],['W','AM','W'],['CM','CM'],['FB','CB','CB','FB'],['GK']];
 if(plan==='4-3-3')f.splice(0,3,['W','ST','W'],['CM','CM'],['CM']);
 if(plan==='4-4-2')f.splice(0,3,['ST','ST'],['W','CM','CM','W']);
 const use={};
 return over('전술 분석실','선발 기준 인원과 부상 표시가 없는 선수 비교 · 첫 표기 포지션 기준',options('plan',Object.keys(plans).map(v=>[v,v]),plan,'포메이션'))+lab()+
 grid('<div class="ypitch">'+f.map(a=>'<div>'+a.map(k=>{const i=use[k]||0;use[k]=i+1;const slot=rows.find(x=>x.k===k);return '<button data-a="need:'+k+'" class="'+(i>=slot.a.length?'warn':'')+'"><b>'+k+'</b><small>'+slot.a.length+' / '+slot.n+'</small></button>'}).join('')+'</div>').join('')+'</div>',
 block('포지션별 인원',rows.map(x=>'<button class="ydepth" data-a="need:'+x.k+'"><b>'+x.k+'</b><span>'+roles[x.k]+'</span><strong>'+x.a.length+' / '+x.n+'</strong><em class="'+(x.a.length<x.n?'bad':'')+'">'+x.warning+' ↗</em></button>').join('')+empty('미분류 '+m.sq.filter(x=>!role(x)).length+'명 · 포지션을 누르면 영입 후보로 이동해요.'),'가용 / 필요'))+
 line(make('go:tactic','야고비 전술판 ↗','gold'),make('tab:scout','영입 비교'),make('go:training','훈련장 ↗'))
}
function scout(){
 const k=sel.filter||'all',a=m.pool.filter(x=>k==='all'||role(x)===k),b=a.map((x,i)=>[i,x.name+'  ·  '+(x.club||pos(x)||'—')]);
 const box=(j,i)=>{const n=+(sel[j]??i),x=a[n];return !x?'':block(j==='left'?'후보 A':'후보 B',options(j,b,n,'영입 후보 '+j)+row('구단',x.club)+row('포지션',pos(x)||'—')+row('나이',fnum(x.age,'세'))+row('표시 가치',text(x.valueText)||text(x.value)||'—')+row('출전',fnum(x.apps,'경기'))+row('골 / 도움',fmt(x.goals)+' / '+fmt(x.assists))+row('평점',rating(x)))};
 return over('영입 비교','야고비가 전달한 스카우팅 명단과 검색 결과에서 '+a.length+'명',options('filter',[['all','모든 포지션'],...Object.entries(roles)],k,'영입 포지션'))+
 (a.length?grid(box('left',0),box('right',1)):empty('이 포지션에 표시할 후보가 없어요. 스카우팅에서 명단을 확인해 주세요.'))+
 (k!=='all'?block('현재 선수단 · '+roles[k],m.sq.filter(x=>role(x)===k).map(x=>row(x.name,pos(x),rating(x),fnum(x.apps,'경기'))).join('')||empty('분류된 선수 없음')):'')+line(make('go:scout','야고비 스카우팅 ↗','gold'),make('tab:tactics','전술 분석실'))
}
function analytics(){
 const comps=[...new Set(m.games.map(x=>x.comp).filter(Boolean))],list=m.games.filter(x=>!+sel.comp||x.comp===comps[sel.comp-1]);
 const v=summary(list);
 const pane=(n,a)=>{const t=summary(a);return block(n,a.length?'<div class="yform">'+a.slice(0,10).map(x=>'<i class="'+x.res+'" title="'+esc(x.opp+' '+x.gf+'–'+x.ga)+'">'+({W:'승',L:'패',D:'무'})[x.res]+'</i>').join('')+'</div>'+row('경기당 득점',(t.gf/a.length).toFixed(2))+row('경기당 실점',(t.ga/a.length).toFixed(2))+row('무실점',a.filter(x=>x.ga===0).length+'경기')+row('2실점 이상',a.filter(x=>x.ga>=2).length+'경기'):empty('기록 없음'),form(a))};
 const top=Math.max(1,...list.flatMap(x=>[x.gf,x.ga]));
 return over('데이터 분석실',m.season+' · 확인된 공식전만 집계 · 최근 순',options('comp',[[0,'모든 대회'],...comps.map((s,i)=>[i+1,s])],sel.comp||0,'대회'))+
 line(metric('전적',form(list),list.length+'경기'),metric('득점',list.length?v.gf:'—','무득점 '+list.filter(x=>x.gf===0).length+'경기'),metric('실점',list.length?v.ga:'—','장소 미확인 '+list.filter(x=>x.home==null).length+'경기'))+
 grid(pane('홈',list.filter(x=>x.home===true)),pane('원정',list.filter(x=>x.home===false)))+
 block('최근 12경기',list.slice(0,12).map(x=>'<div class="ybar"><small>'+x.date.slice(5)+'</small><b>'+esc(x.opp)+'</b><i><u style="width:'+100*x.gf/top+'%"></u></i><strong>'+x.gf+' – '+x.ga+'</strong><i><u style="width:'+100*x.ga/top+'%"></u></i></div>').join('')||empty('공식전 결과가 없습니다.'),'민트 득점　/　주황 실점')+make('go:lab','야고비 데이터 랩 ↗')
}
function events(){
 const a=m.games.map(x=>({kind:'match',date:x.date,tag:x.comp||'공식전',title:x.opp+'전 '+x.gf+'–'+x.ga+' '+({W:'승리',D:'무승부',L:'패배'})[x.res],body:x.home===true?'홈 경기':x.home===false?'원정 경기':'장소 미확인'}));
 for(const [k,l] of [['영입',m.arrive],['이적',m.away]])for(const x of l)a.push({date:day(x.date),tag:k,title:label(x),body:text(x.club||x.to||x.other)});
 for(const x of m.pupils.values())if(x.debut===m.season&&m.past(x.firstApp))a.push({date:day(x.firstApp),tag:'아카데미',title:x.name+' 1군 데뷔',body:text(x.cohort)});
 return a.sort((x,y)=>x.date.localeCompare(y.date))
}
function press(){
 const start=new Date(Date.parse(m.today)-6*864e5).toISOString().slice(0,10),a=events().filter(x=>x.date>=start).reverse(),lead=a[0],nx=m.next[0];
 return '<div class="ypaper"><div class="yphead">'+esc(m.club)+'　주간지</div><div class="ypdate">'+start+' — '+m.today+'　 /　'+esc(m.season)+'</div><h2>'+esc(lead?lead.title:nx?nx.opp+'전 준비':'이번 주 소식 대기')+'</h2>'+
 '<p>'+esc(lead?[lead.date,lead.tag,lead.body].filter(Boolean).join(' · '):'최근 7일 동안 확인된 새 기록이 없습니다.')+'</p>'+
 grid(block('이번 주 기록',a.length?a.map(x=>row(x.date.slice(5),x.tag,x.title)).join(''):empty('확인된 경기나 이적 없음')),block('다가오는 경기',m.next.slice(0,4).map(x=>row(day(x.date),x.opp,x.comp)).join('')||empty('일정 대기')))+
 '<div class="ypdate">'+esc(m.club)+'　·　'+esc(form(m.games.filter(x=>x.date>=start)))+'　/　확인된 경기 기준</div></div>'+make('tab:film','시즌 다큐 보기 ▶')
}

function chapters14(){
 if(sel.filmId){
  const x=people().find(z=>z.id===sel.filmId);
  if(x){
   const main=x.sq||x.leg||x.y||{};
   const facts=moments(x).map(([date,title])=>({date,title,body:x.name,tag:'선수의 발자취'}));
   const seasons=arr(x.leg?.list).filter(y=>m.before(y.s)).sort((a,b)=>text(a.s).localeCompare(text(b.s))).map(y=>({date:y.s,tag:'시즌별 기록',title:x.name,body:[fnum(y.a,'경기'),fnum(y.g,'골'),fnum(y.x,'도움')].join(' · ')}));
   return [{date:m.season,tag:'선수 다큐',title:x.name,body:m.club,kind:'player'},...facts,...seasons,
     {date:m.today,tag:x.sq?'선수단 기록':x.leg?'구단 통산':'기록 보관함',title:x.name,body:x.archive?m.club:[fnum(main.apps,'경기'),fnum(main.goals,'골'),fnum(main.assists,'도움')].join(' · '),kind:'player'}]
  }
 }
 const a=events();if(!a.length)return [];
 const matches=m.games.slice().reverse(),s=summary(matches);
 return [{date:m.season,tag:'프롤로그',title:m.club,body:matches.length?'공식전 '+matches.length+'경기의 이야기':'구단의 기록',kind:'open'},...a,{date:m.today,tag:'에필로그',title:form(matches),body:matches.length?s.gf+'득점 · '+s.ga+'실점　'+m.cups.filter(c=>c.s===m.season).map(c=>c.n+' 우승').join('　'):'기록 기준일 '+m.today,kind:'end'}]
}
function film(){
 const a=chapters14();if(!a.length)return empty('시즌 경기와 날짜가 있는 사건이 쌓이면 여기서 넘겨 볼 수 있어요.');
 const n=Math.min(a.length-1,+sel.frame||0),e=a[n];if(n===a.length-1)sel.play=false;
 return over(sel.filmId?'선수 다큐':'시즌 다큐',m.season+' · '+m.club+'　/　기록을 따라가는 무성 단편',badge((n+1)+' / '+a.length))+
 '<article class="yframe'+(sel.play?' playing':'')+'"><canvas width="1280" height="720" aria-label="'+esc(e.title)+'"></canvas></article>'+
 '<input aria-label="다큐 장면" data-v="frame" type="range" min="0" max="'+(a.length-1)+'" value="'+n+'">'+
 line(sel.filmId?make('who:'+sel.filmId,'선수 기록으로'):'',n<a.length-1?make('play',sel.play?'일시정지':'자동 재생 ▷'):'',n?make('frame:'+(n-1),'◀ 이전'):'',make('frame:0','처음'),n<a.length-1?make('frame:'+(n+1),'다음 장면 ▶'):'',make('movie','영상 저장','gold'),options('length',[[0,'요약 · 최대 6장'],[1,'전체 · '+a.length+'장']],sel.length||0,'영상 분량'))+
 '<p>'+esc([e.date,e.tag,e.title,e.body].filter(Boolean).join('　·　'))+'</p>'+
 block('장면 선택',a.map((x,i)=>'<button class="ydepth '+(n===i?'sel':'')+'" data-a="frame:'+i+'">'+esc(x.date+'　'+x.tag+'　'+x.title)+'</button>').join(''))
}
function filmBind(){
 const canvas=$('.yframe canvas'),ctx=canvas.getContext('2d'),all=chapters14(),index=+sel.frame||0,still=p.quality==='lite'||matchMedia('(prefers-reduced-motion: reduce)').matches;
 let frame=0,stop=false,rec=null,stream=null;
 const shirt=dlg.style.getPropertyValue('--shirt'),gold='#f6cf81',light='#fffaeb';
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 function label14(t,x,y,s,c=light,max=1110){
  ctx.font='750 '+s+'px system-ui,sans-serif';ctx.fillStyle=c;ctx.fillText(t,x,y,max)
 }
 function paint(e,k,n,part){
  const u=1-(1-Math.min(part*3.5,1))**3,mx=62*(1-u),g=ctx.createLinearGradient(0,0,1210,720);
  g.addColorStop(0,'#11192a');g.addColorStop(.52,'#252039');g.addColorStop(1,shirt);
  rect(0,0,1280,720,g);ctx.save();ctx.translate(0,0);
  const games=m.games.filter(v=>e.kind==='end'||e.kind!=='open'&&v.date<=e.date).slice(0,12).reverse();
  const isGame=e.kind==='match',end=e.kind==='end',trans=!isGame&&(!e.kind||e.kind==='player');
  ctx.save();ctx.globalAlpha=.53;
  if(!trans){
   const x=831+part*65;
   for(let i=0;i<10;i++){
    ctx.beginPath();ctx.ellipse(x,338,444-i*21,233-i*11,-.24,0,Math.PI*2);ctx.lineWidth=i===0?8:2;ctx.strokeStyle=i%2?'#fbebbc87':'#f4ba9278';ctx.stroke()
   }
   ctx.translate(x,337);ctx.rotate(-.24);ctx.scale(1,.6);ctx.strokeStyle=gold;ctx.strokeRect(-210,-130,420,260);ctx.strokeRect(-210,-70,62,140);ctx.strokeRect(148,-70,62,140);ctx.strokeRect(-1,-130,2,260);
   ctx.beginPath();ctx.arc(0,0,50,0,Math.PI*2);ctx.stroke()
  }else{
   ctx.translate(966-60*part,315);ctx.rotate(-.15);ctx.lineWidth=3;
   for(let j=0;j<9;j++){
    ctx.beginPath();ctx.moveTo(-89,-164);for(const [x,y] of [[-198,-75],[-139,9],[-108,-12],[-108,165],[108,165],[108,-12],[139,9],[198,-75],[89,-164],[48,-178],[0,-145],[-48,-178]])ctx.lineTo(x,y);
    ctx.closePath();ctx.strokeStyle=j?'#ffcc8877':light;ctx.stroke();ctx.scale(.94,.94)
   }
  }
  ctx.restore();for(let j=0;j<90;j++)rect((j*243+part*65)%1280,(j*j*53+part*30)%720,3,3,'#ffe8975c');
  rect(75,73,38,5,gold);label14('YAGOBI    /    SEASON FILM',132,84,23,gold);
  label14(String(k+1).padStart(2,'0')+'    /    '+n,1037,84,24,light,165);
  rect(70,204,1130,241,'#10142296');rect(70,204,6,241,gold);
  label14(e.date+'     /     '+e.tag,107,263,28,gold);label14(e.title,106+mx,355,69,light,1030);label14(e.body,108,412,30,light,1040);
  if((isGame||end)&&games.length){
   label14('최근 전적   /   '+form(games),76,500,24,gold);
   games.forEach((v,i)=>{
    const col={W:'#89edd0',L:'#ff9893',D:'#e6d6b3'}[v.res],x=76+i*94;
    rect(x,594,80,-(v.res==='W'?77:v.res==='D'?50:31)*u,col);label14(v.gf+'–'+v.ga,x+6,585,22,'#17142c',70)
   })
  }else{
   label14(e.kind==='open'?'감독의 기록　·　'+m.season:m.club,76,565,27,light);rect(75,588,1100*u,2,'#f2cd83ac')
  }
  rect(75,648,1128,3,'#ffffff42');rect(75,648,1128*(k+part)/n,3,gold);
  ctx.restore()
 }
 let start=performance.now(),last=-999;
 const ok=()=>!stop&&dlg&&canvas.isConnected&&!playing(Y.state.data);
 const step=now=>{if(!ok())return;if(now-last>60){last=now;paint(all[index],index,all.length,Math.min(1,(now-start)/4000))}if(now-start<4000)frame=requestAnimationFrame(step)};
 paint(all[index],index,all.length,1);if(sel.play&&!still)frame=requestAnimationFrame(step);
 const halt=()=>{if(stream)stream.getTracks().forEach(t=>t.stop());stream=null};
 dispose=()=>{stop=true;cancelAnimationFrame(frame);if(rec?.state==='recording')rec.stop();halt()};
 const bt=$('[data-a="movie"]'),status=$('#ynotice');
 bt.onclick=e=>{
  e.stopPropagation();
  if(rec||sel.play){sel.play=false;render($('main').scrollTop);if(!rec)$('#ynotice').textContent='재생을 멈췄어요. 영상 저장을 다시 눌러 주세요.';return}
  const fmt=['video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm'].find(x=>window.MediaRecorder?.isTypeSupported(x));
  if(!fmt||!canvas.captureStream){status.textContent='이 환경에서는 녹화를 지원하지 않아요. 브라우저에서 재생할 수 있어요.';return}
  const scenes=+sel.length||all.length<=6?all:[0,1,...[.33,.66].map(v=>Math.round((all.length-1)*v)),all.length-2,all.length-1].map(i=>all[i]);
  const chunks=[];let done=false;
  try{
   stream=canvas.captureStream(20);rec=new MediaRecorder(stream,{mimeType:fmt,videoBitsPerSecond:2600000});
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   rec.onerror=()=>{halt();if(ok()){status.textContent='영상 인코딩을 중지했어요.';bt.textContent='돌아가기'}};
   rec.onstop=()=>{
    halt();if(!done||!ok()||!chunks.length)return;
    const url=URL.createObjectURL(new Blob(chunks,{type:'video/webm'})),link=document.createElement('a');
    link.href=url;link.download='Yagobi-'+(sel.filmId?'Player-'+sel.filmId+'-':'')+m.season.replace(/[^0-9-]/g,'-')+'.webm';dlg.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    status.textContent='영상 파일을 만들었어요. 다운로드를 확인하세요.';rec=null;bt.textContent='영상 저장';paint(all[index],index,all.length,1)
   };
   bt.textContent='저장 취소';rec.start(1000);start=performance.now();let completed=0;
   const exportFrame=now=>{
    if(!ok()){halt();return}
    if(document.hidden){if(rec.state==='recording')rec.pause();frame=requestAnimationFrame(exportFrame);return}
    if(rec.state==='paused'){rec.resume();start=now}
    const time=completed+Math.max(0,Math.min(now-start,100));completed=time;start=now;
    if(time>=scenes.length*2300){done=true;rec.stop();return}
    const pos=Math.floor(time/2300);
    if(now-last>=48){paint(scenes[pos],pos,scenes.length,time/2300-pos);last=now;status.textContent='영상 만드는 중　'+(pos+1)+' / '+scenes.length+'　·　화면을 유지해 주세요.'}
    frame=requestAnimationFrame(exportFrame)
   };frame=requestAnimationFrame(exportFrame)
  }catch(_){halt();rec=null;bt.textContent='영상 저장';status.textContent='이 브라우저에서 영상 저장을 시작할 수 없어요.'}
 }
}

function geography(clubs){
 const names=[...new Set(clubs.map(c=>c.club))];
 if(!names.includes(sel.mapClub))sel.mapClub=d.club;
 const marks=clubs.map(c=>p.marks.find(v=>v.club===c.club));
 const xy=a=>a.x+','+(a.y*.35).toFixed(1);
 const route=marks.map((v,i)=>v&&marks[i-1]?'<path d="M'+xy(marks[i-1])+' L'+xy(v)+'" stroke="#ffcd6a" stroke-width="2" stroke-dasharray="5 5"/>':'').join('');
 return block('부임 지도',line(options('mapClub',names.map(x=>[x,x]),sel.mapClub,'지도에 표시할 구단'),make('unpin','위치 지우기'))+
 '<svg id="ygeo" viewBox="0 0 1000 350" role="img" aria-label="대륙 윤곽을 단순화한 부임 지도. 선택한 팀의 위치를 누르세요."><g fill="#436d70" stroke="#63958e" stroke-width="1.3">'+
 '<path d="M53 65L80 35 170 34 199 22 296 48 269 69 326 93 247 133 209 134 216 156 188 142 162 149 200 189 165 175 128 117 101 73 62 81Z M288 20L376 12 347 65 309 62Z M208 177L253 163 330 206 288 263 250 285 237 331 221 287 229 247 200 209Z M438 107L458 79 482 85 503 47 520 35 548 55 585 24 786 32 843 50 921 48 877 76 860 74 815 117 778 123 748 169 714 165 718 204 673 170 642 213 607 162 589 181 565 179 548 136 510 126 501 108 481 115 469 104 438 121Z M445 126L508 121 554 151 565 178 600 176 560 215 558 267 511 306 485 246 471 203 429 196 408 166Z M774 246L822 217 851 238 876 222 913 263 886 304 852 278 807 289 781 277Z M936 308L949 276 953 293 941 309Z M449 79L445 94 455 92Z M824 107L817 132 803 137 M715 199L737 221 802 229 777 210Z M586 245L579 268 587 263Z"/></g>'+route+
 marks.map((v,i)=>v?'<g transform="translate('+xy(v)+')"><circle r="7" fill="'+(v.club===sel.mapClub?'#ffda73':'#89efd0')+'" stroke="#19172e" stroke-width="3"/><text text-anchor="'+(v.x>800?'end':'start')+'" x="'+(v.x>800?-10:10)+'" y="'+(v.y>900?-7:6)+'">'+esc(v.club)+'</text></g>':'').join('')+'</svg>'+empty('구단을 고르고 지도에서 위치를 눌러 보세요. 직접 표시한 구단끼리 이동 경로가 연결됩니다. 실제 좌표를 표시하는 지도는 아닙니다.'))
}
function career(){
 const grouped=new Map();
 for(const a of m.seasons){const k=JSON.stringify([a.season,a.club]);if(!grouped.has(k))grouped.set(k,a)}
 const own={club:d.club,season:d.season,division:d.division,position:d.status?.position,points:d.status?.points};
 if(!grouped.has(JSON.stringify([own.season,d.club])))grouped.set(JSON.stringify([own.season,d.club]),own);
 const rows=[...grouped.values()].sort((a,b)=>text(a.season).localeCompare(text(b.season)));
 const clubs=rows.filter((x,i)=>rows[i-1]?.club!==x.club);
 const titles=new Set(m.cups.map(x=>x.s));let best=0,run=0,last=-2;
 for(const year of [...titles].map(x=>parseInt(x)).filter(Number.isInteger).sort((a,b)=>a-b)){run=year===last+1?run+1:1;best=Math.max(best,run);last=year}
 const comparison=(k,i)=>{const r=rows[+(sel[k]??i)],c=r.club===m.club?m.hist.find(x=>x.season===r.season):null;
  return block(r.club,options(k,rows.map((x,j)=>[j,x.season+' · '+x.club]),sel[k]??i,'비교할 시즌 '+k)+row('리그',r.division)+row('순위 / 승점',text(r.position||r.pos||c?.pos)||'—',fmt(r.points??r.pts??c?.points))+row('성적',r.outcome||'—')+row('평균 관중',fnum(c?.avg,'명'))+row('수용 인원',fnum(c?.cap,'명')))};
 return over('감독의 세계 지도','시즌 순으로 연결한 부임 경로 · 같은 시즌의 순서는 제공된 순서를 따릅니다.')+
 '<div class="yroute">'+clubs.map(x=>'<div><small>'+esc(x.season)+'</small><b>'+esc(x.club)+'</b></div>').join('<span>→</span>')+'</div>'+
 line(metric('거친 구단',new Set(rows.map(x=>x.club)).size+'팀'),metric('현재 구단 우승',m.cups.length+'회'),metric('최장 연속 우승 시즌',best?best+'시즌':'—','현재 구단 · 모든 대회'))+
 geography(clubs)+grid(comparison('early',0),comparison('late',rows.length-1))+
 block('역대 시즌',rows.slice().reverse().map(x=>row(x.season,x.club,x.division,x.position||x.pos||'—',x.outcome||'—')).join(''))
}
function settings(){
 const editable=(a,n,k)=>a.map((v,i)=>line('<b>'+(i+1)+'</b>',options(k+i,n.map((x,j)=>[j,x]),v,'배치 '+k+' '+(i+1)))).join('');
 return over('내 화면 설정','같은 커리어 · 같은 구단에 저장합니다. 위치를 바꾸면 두 칸을 맞바꿉니다.')+
 grid(block('감독실 위젯',editable(p.home,widgets,'home')),block('기본 거리 순서 · 변경 시 자유 배치 초기화',editable(p.layout,slots,'slot')))+
 block('화질과 움직임',line(options('quality',[['auto','기본'],['lite','절전 · 정지'],['high','고화질 · 인파 추가']],p.quality,'화질'),make('tab:office','감독실 보기'),art?make('tab:town','도시 보기'):'')+empty('시스템 동작 줄이기와 픽셀 타운의 움직임 끄기를 우선합니다. 경기 중에는 새 화면을 닫습니다.'))+
 block('14.0 기록과 설정 백업',empty('선수 일지와 전술판, 거리 배치, 지도, 카드, 명단과 화면 설정을 담습니다. 같은 구단과 커리어에서만 가져올 수 있습니다. 적용하면 위 설정과 기록을 교체합니다. 이전 연감과 수첩은 기존 기록 보관소에서 따로 백업하세요.')+
 '<textarea id="ybackup" aria-label="설정 백업" placeholder="백업을 만들거나 여기에 붙여넣으세요."></textarea>'+
 line(make('export','백업 만들기'),make('inspect','가져오기 확인'),preview?make('restore','일지 '+preview.book.length+'개 · 카드 '+preview.cards.length+'개 · 명단 '+preview.xi.length+'명으로 교체','gold'):''))+
 (art?make('locker','기존 기록 보관소 ↗'):'')
}

// Version 14. Data is scoped by the existing career and club key.
const shops=[...slots,'아카데미','기차역','신문사','감독 자택'];
const seedLots=()=>[...p.layout.map((_,i)=>[[39,129],[127,136],[452,132],[535,128]][p.layout.indexOf(i)]),[82,194],[209,200],[367,200],[493,194]];
const coords=()=>p.lots||seedLots();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function canLand(a,i,x,y){
 return Number.isInteger(x)&&Number.isInteger(y)&&x>=33&&x<=543&&y>=111&&y<=204&&
  !(x>133&&x<443&&y<179)&&!a.some(([u,v],j)=>i!==j&&Math.abs(x-u)<64&&Math.abs(y-v)<48)
}
function extraOK(q){
 const a=q.lots;
 if(a!=null&&(!Array.isArray(a)||a.length!==8||!a.every(t=>Array.isArray(t)&&t.length===2)||!a.every(([x,y],i)=>canLand(a,i,x,y))))return false;
 if(q.book!==undefined&&(!Array.isArray(q.book)||q.book.length>160||!q.book.every(x=>x&&id(x)===x.id&&text(x.name)&&text(x.name).length<=120&&text(x.date)&&day(x.date)===x.date&&x.date<=q.date&&text(x.season)&&text(x.season).length<=32&&typeof x.body==='string'&&x.body.length<=280&&text(x.body))))return false;
 return q.boards===undefined||Array.isArray(q.boards)&&q.boards.length<=6&&q.boards.every(checkBoard)&&new Set(q.boards.map(b=>b.plan+b.phase)).size===q.boards.length
}
function chronicle(x,list){
 const a=x.sq||{},c=x.leg||{},history=p.book.map((h,j)=>({...h,j})).filter(h=>x.id===h.id),u=x.y,steps=moments(x),facts=[];
 const joined=day(u?.joined),first=day(u?.firstApp),out=m.away.find(h=>id(h)===x.id),inside=m.arrive.find(h=>id(h)===x.id);
 const say=(title,s)=>facts.push([title,s]);
 if(x.sq){
  const ranking=[['goals','득점','골'],['assists','도움','개'],['apps','출전','경기']].map(([k,title,unit])=>{
   const l=m.sq.filter(z=>num(z[k])!=null);
   const rank=l.filter(z=>z[k]>a[k]).length+1,tied=l.filter(z=>z[k]===a[k]).length>1;
   return {k,title,unit,rank,tied,n:l.length}
  }).filter(v=>v.n>1&&num(a[v.k])>0).sort((x,y)=>x.rank-y.rank)[0];
  if(ranking){
   const {k,title,unit,rank,tied,n}=ranking;
   say('팀에서 빛난 기록',title+' 기록이 있는 '+n+'명 중 '+(tied?'공동 ':'')+rank+'위. '+x.name+'의 기록은 '+fmt(a[k])+unit+'다.')
  }
 }
 const peak=list.filter(z=>num(z.g)>0).sort((a,b)=>b.g-a.g)[0];
 if(peak&&list.length>1)say('골이 가장 많았던 시즌','기록이 있는 '+list.length+'시즌 중 '+peak.s+'에 '+peak.g+'골을 넣었다.'+(peak.a>0?' 경기당 '+(peak.g/peak.a).toFixed(2)+'골이다.':''));
 if(m.past(u?.firstApp)&&m.past(u?.firstGoal)&&day(u.firstGoal)>=day(u.firstApp)){
  const diff=Math.round((Date.parse(day(u.firstGoal))-Date.parse(day(u.firstApp)))/86400000);
  say('첫 골',diff?day(u.firstGoal)+', 데뷔 후 '+fmt(diff)+'일 만에 첫 골을 기록했다.':'데뷔 당일 첫 골도 기록했다.')
 }
 if(m.past(first))say('데뷔의 날',first+'에 1군 데뷔를 기록했다.'+(m.past(joined)&&joined<=first?' 유스 입단 후 '+fmt(Math.round((Date.parse(first)-Date.parse(joined))/864e5))+'일 만이다.':''));
 if(inside)say('새 유니폼',day(inside.date)+'에 영입 명단에 올랐다.'+(a.number?' 이번 시즌 등번호는 '+a.number+'번이다.':''));
 if(list.length>=2){
  const [l,b]=list,values=[['a','출전','경기'],['g','득점','골'],['x','도움','개']].filter(([k])=>num(l[k])!=null&&num(b[k])!=null);
  if(values.length)say('두 시즌의 차이',l.s+' 기록을 '+b.s+'와 비교하면 '+values.map(([k,t,v])=>t+' '+(l[k]===b[k]?'동일':(l[k]>b[k]?'+':'−')+Math.abs(l[k]-b[k])+v)).join(', ')+'.')
 }
 const totals=[['apps','경기', [10,25,50,100,150,200,250,300,400,500]],['goals','골',[1,10,25,50,100,150,200,300]]];
 for(const [k,n,targets] of totals)if(num(c[k])>0){
  const next=targets.find(v=>v>c[k]),prev=targets.filter(v=>v<=c[k]).pop();
  say('통산 '+fmt(c[k])+n,(prev?'구단에서 '+prev+n+'을 '+(prev===c[k]?'채웠다.':'넘어섰다.'):'')+(next?' '+next+n+'까지 '+(next-c[k])+n+' 남았다.':''))
 }
 if(num(a.apps)>0)say('이번 시즌',fmt(a.apps)+'경기를 뛰었다.'+([a.goals,a.assists].every(v=>num(v)!=null)?' 득점과 도움을 합쳐 '+fmt(a.goals+a.assists)+'개, 출전당 '+((a.goals+a.assists)/a.apps).toFixed(2)+'개를 기록했다.':'')+(rating(a)!=='—'?' 평균 평점은 '+rating(a)+'점이다.':''));
 if(out)say('작별의 날',day(out.date)+'에 이적 명단에 올랐다.'+(text(out.other||out.to||out.club)?' 이적 기록에 적힌 구단은 '+text(out.other||out.to||out.club)+'다.':''));
 if(!facts.length)say('첫 페이지',x.sq?m.today+' 기준 '+m.club+'의 선수단에 이름을 올렸다.'+(pos(a)?' 등록 포지션은 '+pos(a)+'.':''):history.length?'선수단을 떠나도 이곳에서 기록해 둔 이야기를 읽을 수 있어요.':'확인할 수 있는 기록이 더 쌓이면 이야기가 이어집니다.');
 const edited=history.find(h=>h.j===sel.edit),title=out?'마지막 페이지':m.past(first)?'아카데미에서 1군으로':c.apps>=300?'세 자릿수의 발자취':inside?'우리 팀의 새 얼굴':x.sq?'시즌의 한가운데':'기록 보관함';
 return '<section class="bio14"><small>PLAYER JOURNAL　/　'+esc(m.season)+'　·　'+esc(title)+'</small>'+make('playerfilm:'+x.id,'선수 다큐 ▶','playerfilm14')+'<div class="story14">'+facts.map(([t,v],i)=>'<article><small>'+String(i+1).padStart(2,'0')+'　'+esc(t)+'</small><p>'+esc(v)+'</p></article>').join('')+'</div></section>'+
 block('감독이 남긴 이야기',history.slice().reverse().map(h=>'<div class="memo14"><small>'+esc(h.season)+'　·　'+h.date+'</small><p>'+esc(h.body)+'</p>'+line(make('edit:'+h.j,'수정'),make('erase:'+h.j,sel.erase===h.j?'한 번 더 눌러 삭제':'삭제'))+'</div>').join('')+
 '<textarea id="entry14" placeholder="이 선수의 어떤 장면을 기억하고 싶나요?" aria-label="선수별 감독 일지" maxlength="280">'+esc(edited?.body)+'</textarea>'+
 line(make('write:'+x.id,edited?'수정 저장':'오늘 기록 남기기','gold'),edited?make('edit:-1','취소'):'',badge(p.book.length+' / 160','  ·  구단 전체')),'내가 쓴 글　/　'+history.length+'편')
}
function record14(n){
 const x=people().find(x=>x.id===n),body=$('#entry14').value.trim(),old=p.book[sel.edit],edit=old&&old.id===n;
 if(!body||!x||!m.season||(!edit&&p.book.length>=160)){ $('#ynotice').textContent='내용, 시즌과 저장 한도를 확인해 주세요.';return false }
 const page=edit?{...old,body}:{id:n,name:text(x.name).slice(0,120),date:m.today,season:m.season,body};
 if(!save(q=>q.book=edit?q.book.map((h,i)=>i===sel.edit?page:h):q.book.concat(page),'선수 이야기를 보관했어요.')){$('#ynotice').textContent=notice;return false}
 delete sel.edit;return true
}
function groundInfo(){
 const c=d.crowd||{},rows=[...m.hist,{date:m.today,stadium:c.stadium,cap:c.capacity,season:m.season}].filter(x=>num(x.cap)>0);
 const changes=[];
 rows.forEach((x,i)=>{
  if(!i)return;
  const b=rows[i-1],other=!!text(b.stadium)&&!!text(x.stadium)&&![b.stadium,x.stadium].includes('홈구장')&&text(b.stadium)!==text(x.stadium);
  if(other||x.cap!==b.cap)changes.push({b,x,other})
 });
 const recent=changes.at(-1),now=rows.at(-1)||{cap:12000},n=sel.ground||'now';
 const choice=n==='new'||n==='expand'?{b:now,x:{cap:Math.round(now.cap*(n==='new'?1.8:1.25))},other:n==='new'}:changes[+n];
 return {now,changes,recent,choice}
}
function groundBar(){
 const {changes,choice,recent}=groundInfo(),as=x=>(x.other?'구장명 변경':x.x.cap>x.b.cap?'좌석 증가':'좌석 감소')+' · '+fmt(x.b.cap)+' → '+fmt(x.x.cap)+'석';
 return line(options('ground',[['now','현재 구장'],...changes.map((c,i)=>[i,c.x.date+' '+as(c)]).reverse(),['expand','가상 증축 +25%'],['new','가상 신축 +80%']],sel.ground||'now','구장 변화'),choice?options('phase',[[0,'이전'],[1,'골조 공사'],[2,'지붕 조립'],[3,'완성']],sel.phase??3,'공사 단계'):'',
 choice?make('build',sel.build?'정지':'공사 재생 ▶','gold'):make('place',sel.place?'편집 끝내기':'자유 배치','gold'),
 choice?'<small>'+esc(['new','expand'].includes(sel.ground)?fmt(choice.b.cap)+' → '+fmt(choice.x.cap)+'석':as(choice))+'　·　공사 과정은 가상 연출</small>':sel.place?make('undo','되돌리기')+make('resetlots','기본 배치'):'<small>'+esc(recent?recent.x.date+' '+as(recent):'구장 기록이 쌓이면 이곳에서 변화를 볼 수 있어요.')+'</small>')
}
function townBind(){
 const el=$('.yscene'),{choice}=groundInfo(),v=art.model(d,m,p),phase=+(sel.phase??3),a=coords();
 const tune={...v,phase:choice?phase:3,other:!!choice?.other&&phase>0,capacity:choice?(phase===0?choice.b.cap:choice.x.cap):d.crowd?.capacity};
 art.scene(el,d,m,p,tune,a,sel.place);
 if(sel.build&&choice&&phase<3){
  const timer=setTimeout(()=>{if(dlg&&el.isConnected&&!playing(Y.state.data)){sel.phase=phase+1;if(phase>=2)sel.build=false;render($('main').scrollTop)}},1350);
  dispose=()=>clearTimeout(timer)
 }
 const targets=['rival','hero','office','museum','class','career','press','house'];
 function move(i,x,y){
  if(x===a[i][0]&&y===a[i][1])return;
  if(!canLand(a,i,x,y)){$('#ynotice').textContent='구장이나 다른 건물을 피해 빈 땅에 놓아 주세요.';return}
  if(save(q=>q.lots=a.map((z,j)=>j===i?[x,y]:z),shops[i]+' 위치를 저장했어요.')){
   sel.lastLots=a;render($('main').scrollTop);$('.lot14[data-i="'+i+'"]')?.focus({preventScroll:true})
  }else $('#ynotice').textContent=notice
 }
 a.forEach(([x,y],i)=>{
  const bt=document.createElement('button');bt.className='lot14';bt.dataset.i=i;bt.type='button';bt.title=shops[i]+(sel.place?' · 드래그 또는 화살표':' 열기');bt.setAttribute('aria-label',bt.title);
  const put=(u,v)=>{bt.style.left=(u/5.76)+'%';bt.style.top=(v/2.5)+'%'};
  put(x,y);el.append(bt);
  if(!sel.place){bt.dataset.a='tab:'+targets[i];return}
  el.classList.add('edit14');bt.textContent=shops[i];
  bt.onkeydown=e=>{const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(!delta)return;e.preventDefault();e.stopPropagation();move(i,x+delta[0]*(e.shiftKey?5:1),y+delta[1]*(e.shiftKey?5:1))};
  bt.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   e.preventDefault();bt.setPointerCapture(e.pointerId);const box=el.getBoundingClientRect();let u=x,v=y;
   bt.onpointermove=f=>{
    u=clamp(x+Math.round((f.clientX-e.clientX)*576/box.width),33,543);v=clamp(y+Math.round((f.clientY-e.clientY)*250/box.height),111,204);
    put(u,v);bt.classList.toggle('no14',!canLand(a,i,u,v))
   };
   function end(){bt.onpointermove=bt.onpointerup=bt.onpointercancel=null;put(x,y);bt.classList.remove('no14')}
   bt.onpointercancel=end;bt.onpointerup=()=>{end();move(i,u,v)}
  }
 })
}


const setup14={
 '4-2-3-1':[[50,92],[13,74],[38,77],[62,77],[87,74],[36,57],[64,57],[13,31],[50,33],[87,31],[50,11]],
 '4-3-3':[[50,92],[13,74],[38,77],[62,77],[87,74],[50,61],[32,43],[14,23],[68,43],[86,23],[50,11]],
 '4-4-2':[[50,92],[13,74],[38,77],[62,77],[87,74],[36,52],[64,52],[13,45],[36,19],[87,45],[64,19]]};
const role14={GK:['GK','SK'],FB:['FB','WB','IWB','IFB'],CB:['CB','BPD','COVER'],CM:['DM','DLP','BTB','CM','AP','SCREEN'],W:['W','WFD','IW','IF','WM'],AM:['FR','AM','SS','AP'],ST:['CFD','CF','AF','DLF']};
const groups14=plan=>['GK','FB','CB','CB','FB','CM','CM','W',plan==='4-4-2'?'ST':plan==='4-3-3'?'CM':'AM','W','ST'];
function checkBoard(b){
 if(!b||!Object.hasOwn(setup14,b.plan)||!['on','off'].includes(b.phase)||!Array.isArray(b.team)||b.team.length!==11)return false;
 const used=new Set(),g=groups14(b.plan);
 return b.team.every((a,i)=>{
  if(!a||![a.x,a.y].every(u=>Number.isInteger(u)&&u>=7&&u<=93)||!role14[g[i]].includes(a.r)||a.id!==''&&(!id(a)||id(a)!==a.id||used.has(a.id)))return false;
  if(a.id)used.add(a.id);return true
 })
}
function spot(i,r,phase){
 let [x,y]=setup14[p.plan][i],sign=x>50?-1:1;
 if(phase==='on'){
  if(['WB','BTB','SS','WFD','SK','AP','IF','IWB'].includes(r))y-=r==='WB'?20:r==='SS'||r==='BTB'||r==='IWB'?12:7;
  if(['IFB','IWB','WFD','IF','IW'].includes(r))x+=sign*13;
  if(r==='DLF')y+=8;
  if(r==='CFD')x+=8
 }else{
  if(i>4)y+=i===7||i===9?15:8;
  if(r==='COVER')y+=4;
  if(r==='SCREEN')y=66;
  if(i>0&&i<5)x+=sign*4
 }
 return {x:clamp(x,7,93),y:clamp(y,7,93)}
}
function board(phase=sel.ball||'on',fresh=false){
 const stored=!fresh&&p.boards.find(b=>b.plan===p.plan&&b.phase===phase);
 if(stored)return stored.team.map(h=>({...h}));
 const g=groups14(p.plan),used=new Set(),first=phase==='on'?['GK','FB','CB','BPD','WB','DM','DLP','WFD',p.plan==='4-4-2'?'DLF':p.plan==='4-3-3'?'BTB':'FR','IW','CFD']:['GK','FB','CB','CB','FB','SCREEN','DM','WM',p.plan==='4-4-2'?'CF':p.plan==='4-3-3'?'CM':'AM','WM','CF'];
 return g.map((k,i)=>{
  const ok=v=>role(v.sq)===k&&!used.has(v.id)&&!m.health.includes(v.sq);
  const all=[...m.players.values()].filter(ok),x=all.find(v=>[1,7].includes(i)?/L/.test(pos(v.sq)):[4,9].includes(i)?/R/.test(pos(v.sq)):true)||all[0];
  if(x)used.add(x.id);
  return {r:first[i],id:x?.id||'',...spot(i,first[i],phase)}
 })
}
function layoutSave(team){
 const phase=sel.ball||'on',plan=p.plan;
 return save(q=>q.boards=[...q.boards.filter(b=>b.phase!==phase||b.plan!==plan),{phase,plan,team}],'이 전술 배치를 저장했어요.')
}
function assess14(team){
 const a=team.slice(1),gap=(a,b)=>Math.hypot((a.x-b.x)*.68,(a.y-b.y)*1.05),size=k=>Math.round((Math.max(...a.map(t=>t[k]))-Math.min(...a.map(t=>t[k])))*(k==='x'?.68:1.05));
 const joins=[],alone=[],overlap=[];
 a.forEach((t,i)=>{
  const near=a.filter(o=>o!==t&&gap(t,o)<=23);
  if(!near.length)alone.push(t.r+' '+(i+2)+'번 칸');
  for(const v of near)if(a.indexOf(v)>i){
   const tight=gap(t,v)<8;if(tight)overlap.push(t.r+'·'+v.r);
   joins.push('<line x1="'+t.x+'" y1="'+t.y+'" x2="'+v.x+'" y2="'+v.y+'" stroke="'+(tight?'#ff8d75':'#f3efa888')+'" stroke-width="'+(tight?1.1:.4)+'"/>')
  }
 });
 return {joins:joins.join(''),alone,overlap,values:[size('x')+'m',size('y')+'m',alone.length+'명',overlap.length+'쌍',a.filter(t=>t.y>60).length+'명']}
}
function lab(){
 const a=board(),other=board(sel.ball==='off'?'on':'off'),i=+(sel.dot??4),v=a[i],g=groups14(p.plan),pool=[...m.players.values()].filter(x=>x.sq),now=assess14(a),b=assess14(other);
 const compare=sel.ball==='off'?'공 소유':'공 미소유',title=sel.ball==='off'?'공 미소유':'공 소유';
 const player=e=>m.players.get(e.id)?.sq;
 const names=pool.sort((x,y)=>(role(y.sq)===g[i])-(role(x.sq)===g[i])).map(x=>[x.id,x.name+' · '+pos(x.sq)+(m.health.includes(x.sq)?' · 부상':'')]);
 return grid('<div class="field14"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path fill="none" stroke="#ccebdd85" stroke-width=".38" d="M3 3H97V97H3Z M3 50H97 M23 3V19H77V3 M23 97V81H77V97 M37 3V9H63V3 M37 97V91H63V97"/><ellipse cx="50" cy="50" rx="12" ry="9" stroke="#ccebdd85" fill="none" stroke-width=".4"/>'+now.joins+'</svg>'+a.map((t,j)=>'<button type="button" data-dot="'+j+'" style="left:'+t.x+'%;top:'+t.y+'%" class="'+(i===j?'sel':'')+'"><b>'+t.r+'</b><span>'+esc(player(t)?.name||'미배정')+'</span></button>').join('')+'</div>',
 block('전술 실험실',line(options('ball',[['on','공 소유'],['off','공 미소유']],sel.ball||'on','플레이 상황'),options('dot',g.map((k,j)=>[j,(j+1)+' · '+a[j].r]),i,'수정할 위치'),options('assignment',role14[g[i]].map(k=>[k,k]),v.r,'역할'))+
 line(options('pick14',[['','미배정'],...names],player(v)?v.id:'','배치 선수'),make('mirror14','좌우 반전'),make('reform','이 단계 초기화'))+
 '<p>'+esc((player(v)&&role(player(v))!==g[i]?'주 포지션과 달라요. ':'')+(m.health.includes(player(v))?'부상 표시가 있어요. ':'')+'드래그나 방향키로 이동합니다. 역할을 바꾸면 추천 위치로 옮깁니다.')+'</p>'+
 row('필드 선수',title,compare)+['폭','깊이','고립','밀집','후방 40%'].map((k,j)=>row(k,now.values[j],b.values[j])).join('')+
 '<p>'+esc((now.alone.length?'고립 · '+now.alone.join(', '):'23m 안에 동료가 있습니다.')+(now.overlap.length?'　8m 미만 · '+now.overlap.join(', '):''))+'</p><small>105 × 68m 기준의 배치 비교입니다. 실제 경기 예측과 무관합니다.</small>',p.plan))
}
function labChange(k,n){
 const a=board(),i=+(sel.dot??4);
 if(k==='assignment')a[i]={...a[i],r:n,...spot(i,n,sel.ball||'on')};
 if(k==='pick14'){
  const j=n?a.findIndex(h=>h.id===n):-1;
  if(j>=0)a[j].id=a[i].id;a[i].id=n
 }
 layoutSave(a)
}
function labBind(){
 const field=$('.field14');
 field.querySelectorAll('button').forEach(bt=>{
  const i=+bt.dataset.dot;
  const select=()=>{sel.dot=i;render($('main').scrollTop);$('.field14 [data-dot="'+i+'"]').focus({preventScroll:true})};
  const move=(x,y)=>{const a=board();a[i].x=clamp(Math.round(x),7,93);a[i].y=clamp(Math.round(y),7,93);layoutSave(a);select()};
  bt.onclick=e=>{if(!e.detail)select()};
  bt.onkeydown=e=>{
   const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(!delta)return;
   e.preventDefault();e.stopPropagation();const t=board()[i];move(t.x+delta[0],t.y+delta[1])
  };
  bt.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;e.preventDefault();bt.setPointerCapture(e.pointerId);
   const r=field.getBoundingClientRect(),t=board()[i];let x=t.x,y=t.y;
   bt.onpointermove=f=>{x=clamp(t.x+100*(f.clientX-e.clientX)/r.width,7,93);y=clamp(t.y+100*(f.clientY-e.clientY)/r.height,7,93);bt.style.left=x+'%';bt.style.top=y+'%'};
   bt.onpointerup=()=>Math.abs(x-t.x)+Math.abs(y-t.y)>1?move(x,y):select();
   bt.onpointercancel=select
  }
 })
}


function town(){
 const v=art.model(d,m,p),a=m.hist.find(x=>x.season!==m.season),c=d.crowd||{},n=m.next[0],flags=v.win?'우승 퍼레이드':v.match?'매치데이':'마을 광장';
 const stage=['동네 거리','역 앞 상권','호텔 거리','구단 광장','기념 지구'][v.lv-1];
 return over(flags+'　·　'+v.name,v.desc,make('tab:settings','화면 설정'))+groundBar()+
 '<div class="yscene" aria-label="구단의 성장과 계절을 반영한 픽셀 거리"></div>'+
 (sel.place?'<p>건물을 끌거나 방향키로 옮기세요. Shift와 방향키를 함께 누르면 다섯 칸씩 움직입니다.</p>':'')+
 '<div class="ytalk"><b>'+esc(v.host)+'</b><span>'+esc(v.voice)+'</span>'+make('tab:press','주간지 ▶')+'</div>'+
 line(metric('마을 연출 단계 '+v.lv+' / 5',stage,'리그 성장 · 관중 · 우승 반영'),metric(text(c.stadium)||'홈구장',fnum(c.capacity,'석'),a?.cap&&num(c.capacity)!=null?'첫 기록 대비 '+(c.capacity>a.cap?'+':'')+(c.capacity-a.cap).toLocaleString('ko-KR')+'석':'수용 인원'),metric('평균 관중',fnum(c.average,'명'),n?day(n.date)+'　'+text(n.opp):'일정 미확인'))+
 line(make('scene','도시 변경'),make('weather','계절과 조명'),make('years','구장 기록'),v.win?make('fest','우승 행사 ▶','gold'):'')
}
function keep(type,x){
 if(p.cards.length>=50){notice='기념 카드 50장이 모두 찼어요.';return}
 const r=x.leg||x.sq||x,which=type==='작별'?day(x.date):m.today;
 const c={type,id:id(x),name:label(x),date:which,season:m.season,other:type==='작별'?text(x.club||x.to||x.other):'',apps:num(r.apps),goals:num(r.goals),assists:num(r.assists),number:text(x.sq?.number||r.number),pos:pos(x.sq||r)};
 if(p.cards.some(a=>a.type===type&&a.date===which&&a.name===c.name&&a.id===c.id)){notice='이미 보관한 카드예요.';return}
 save(q=>q.cards=[...q.cards,c],c.name+' · '+type+' 카드 보관 완료')
}
function act(a){
 const [k,n,z]=a.split(':');notice='';
 const old=tab,top=$('main').scrollTop;
 if(k==='exit')return close();
 if(k==='write'&&!record14(n))return;
 if(k==='edit')sel.edit=+n;
 if(k==='erase'&&sel.erase===+n){
  save(q=>q.book=q.book.filter((h,i)=>i!==+n),'일지를 삭제했어요.');delete sel.edit;delete sel.erase
 }else if(k==='erase')sel.erase=+n;else delete sel.erase;
 if(k==='reform')layoutSave(board(sel.ball||'on',true));
 if(k==='mirror14'){
  const a=board(),pairs=[[1,4],[2,3],[7,9],...(p.plan==='4-3-3'?[[6,8]]:p.plan==='4-4-2'?[[5,6],[8,10]]:[[5,6]])];
  for(const h of a)h.x=100-h.x;
  for(const [i,j] of pairs)[a[i],a[j]]=[a[j],a[i]];
  layoutSave(a)
 }
 if(k==='place')sel.place=!sel.place;
 if(k==='resetlots'){const last=coords();if(save(q=>q.lots=null))sel.lastLots=last}
 if(k==='undo'){if(sel.lastLots){if(save(q=>q.lots=sel.lastLots,'위치를 되돌렸어요.'))delete sel.lastLots}else notice='되돌릴 배치가 없어요.'}
 if(k==='build'){sel.build=!sel.build;if(sel.build)sel.phase=0}
 if(k==='playerfilm'){sel.frame=0;sel.filmId=n;tab='film';sel.play=false}
 if(k==='tab'&&n==='film'){delete sel.filmId;sel.frame=0;sel.play=false}
 if(k==='tab'){sel.build=false;sel.place=false;delete sel.edit}

 if(k==='tab'&&Object.hasOwn(tabs,n))tab=n;
 if(k==='go'){close();Y.navGo(n);return}
 if(['years','scene','weather','fest','locker'].includes(k)&&art){close();art.link(k);return}
 if(k==='who'){delete sel.edit;delete sel.erase;sel.who=n;tab='hero'}
 if(k==='pin')save(q=>q.focus=p.focus===n?'':n,p.focus===n?'주인공 지정을 해제했어요.':'내 주인공으로 지정했어요.');
 if(k==='keep'){const x=m.players.get(z);if(x)keep(n,x)}
 if(k==='bye'){
  const x=m.away[+n];if(x)keep('작별',{...x,name:label(x),leg:m.players.get(id(x))?.leg})
 }
 if(k==='add'){
  const x=m.players.get(n);if(x&&!p.xi.some(c=>id(c)===n)&&p.xi.length<11)save(q=>q.xi=[...q.xi,{id:n,name:x.name,pos:pos(x.sq||x.leg),number:text(x.sq?.number)}],'명단에 추가했어요.');
  else notice='이미 명단에 있거나 11명이 찼어요.'
 }
 if(k==='drop')save(q=>q.xi=q.xi.filter((_,i)=>i!==+n),'명단에서 뺐어요.');
 if(k==='need'){sel.filter=n;delete sel.left;delete sel.right;tab='scout'}
 if(k==='frame'){sel.frame=n;sel.play=false}
 if(k==='play')sel.play=!sel.play;
 if(k==='unpin')save(q=>q.marks=q.marks.filter(x=>x.club!==sel.mapClub),'지도에서 위치 표시를 지웠어요.');
 if(k==='export'){
  const field=$('#ybackup');field.value=JSON.stringify({type:'club13',who:identity(d),when:m.today,p});field.select();$('#ynotice').textContent='선택된 내용을 복사해 개인 문서에 보관하세요.';return
 }
 if(k==='inspect'){
  preview=null;
  try{
   const raw=$('#ybackup').value;if(raw.length>480000)throw Error();
   const f=JSON.parse(raw);
   if(f.type!=='club13'||f.who!==identity(d)||!m.past(f.when)||!valid(f.p)||f.p.date>f.when||f.p.cards.some(c=>c.date>f.when))throw Error();
   preview={...defaults(),...f.p};notice='교체할 카드와 명단 수를 확인해 주세요.'
  }catch(_){notice='날짜나 구단, 형식을 확인하세요. 기존 자료는 유지했어요.'}
 }
 if(k==='restore'&&preview){delete sel.lastLots;delete sel.edit;delete sel.erase;const q=preview;save(r=>{for(const prop of Object.keys(defaults()))if(prop!=='date')r[prop]=q[prop]},'가져왔어요.');preview=null}
 if(tab!=='settings')preview=null;if(tab!=='film')sel.play=false;
 render(old===tab&&k!=='frame'?top:0,a)
}
function change(k,n){
 notice='';const match=/^(home|slot)(\d)$/.exec(k);
 if(k==='ground'){sel.build=false;sel.phase=3;sel.place=false}
 if(k==='phase')sel.build=false;
 if(['who','legend'].includes(k)){delete sel.edit;delete sel.erase}
 if(k==='pick14'||k==='assignment')labChange(k,n);
 else if(match){
  const prop=match[1]==='home'?'home':'layout',i=+match[2],a=[...p[prop]],at=a.indexOf(+n);
  if(at>=0)a[at]=a[i];a[i]=+n;save(q=>{q[prop]=a;if(prop==="layout"){q.lots=null;delete sel.lastLots}})
 }else if(k==='quality'||k==='plan')save(q=>q[k]=n);
 else{sel[k]=n;if(k==='filter'){delete sel.left;delete sel.right}}
 render(k==='frame'?0:$('main').scrollTop,'',k)
}
let dispose=()=>{};
function render(top=0,a='',k=''){
 dispose();dispose=()=>{};
 const body=({town,office,hero:person,museum,class:academy,house,rival,tactics,scout,stats:analytics,press,film,career,settings})[tab]();
 const nav=$('nav');nav.innerHTML=Object.entries(tabs).filter(([key])=>art||key!=='town').map(([key,t])=>make('tab:'+key,t,key===tab?'sel':'')).join('');
 const main=$('main');main.innerHTML=body;main.scrollTop=top;
 $('#ynotice').textContent=store.lock?'날짜 역행, 저장소 오류 또는 다른 창의 변경으로 읽기 전용입니다.':notice;
 if(tab==='film'&&sel.play){const frame=$('.yframe');frame.onanimationend=e=>{if(dlg&&frame.isConnected&&tab==='film'&&e.animationName==='ycount'&&sel.play&&!playing(Y.state.data)){sel.frame=String(+(sel.frame||0)+1);render()}}}
 if(tab==='career'){
  const map=$('#ygeo');
  map.onclick=e=>{const b=map.getBoundingClientRect(),point={club:sel.mapClub,x:Math.round(1000*(e.clientX-b.left)/b.width),y:Math.round(1000*(e.clientY-b.top)/b.height)};
   save(q=>q.marks=[...q.marks.filter(x=>x.club!==sel.mapClub),point],'선택한 지점에 구단을 표시했어요.');render(main.scrollTop)}
 }
 if(tab==='town')townBind();
 if(tab==='tactics')labBind();
 if(tab==='film')filmBind();
 const focus=(k&&$('[data-v="'+k+'"]'))||(a&&!a.startsWith('tab:')&&main.querySelector('[data-a="'+a+'"]'))||$('nav .sel');
 focus?.focus({preventScroll:true});$('nav .sel')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function close(){
 const old=dlg;dlg=null;if(!old)return;dispose();dispose=()=>{};
 old.close();old.remove();m=d=p=store=preview=sel=null;notice='';stamp='';
 if(back?.isConnected)back.focus({preventScroll:true});back=null;
 bridge?.();bridge=null
}
function open(which='office',after){
 if(dlg||!usable(Y.state.data))return;
 d=Y.state.data;stamp=identity(d)+day(d.gameDate)+d.season;store=load(d);p=store.p;m=data(d);sel={};tab=art?which:which==='town'?'office':which;
 back=document.activeElement;bridge=after;
 dlg=document.createElement('dialog');dlg.id='y13';dlg.className=art?'ypixel':'yink';
 dlg.setAttribute('aria-label','야고비 구단 본부');dlg.style.setProperty('--shirt',/^#[0-9a-f]{6}$/i.test(d.color||d.clubColor)?d.color||d.clubColor:'#822a45');
 dlg.innerHTML='<header><div><small>YAGOBI　/　'+(art?'PIXEL TOWN':'CLUB')+'　14</small><b>'+esc(m.club)+'</b></div><span id="ynotice" role="status"></span><small>'+m.today+'</small>'+make('exit','닫기 ×')+'</header><nav aria-label="구단 본부 메뉴"></nav><main></main>';
 dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
 dlg.onclick=e=>{const a=e.target.closest('[data-a]');if(a&&dlg){e.stopPropagation();act(a.dataset.a)}};
 dlg.onchange=e=>{if(e.target.dataset.v)change(e.target.dataset.v,e.target.value)};
 dlg.oninput=e=>{if(e.target.id==='ybackup'&&preview){preview=null;$('[data-a="restore"]')?.remove()}};
 document.body.append(dlg);dlg.showModal();render()
}
function sync(d,hide){if(dlg&&(hide||playing(d)||stamp!==identity(d)+day(d.gameDate)+d.season))close()}
return {open,sync,close,load,playing,identity,active:()=>!!dlg,inspect:data}
}

// A painted pixel street. Cached while mounted. Motion uses only CSS transforms.
function townArt13(getView,link){
 const seasons={spring:'봄',summer:'여름',fall:'가을',winter:'겨울'};
 function model(d,m,p){
  const a=getView(),c=d.crowd||{},cup=m.cups.find(x=>x.s===m.season),next=m.next[0],match=!!next&&next.date.slice(0,10)===m.today;
  const run=m.games.slice(0,3),known=m.seasons.find(x=>x.club===d.club&&x.season===d.season)?.outcome;
  const lv=Math.min(5,Math.max(1,a.lv||1)+(c.average>=20000?1:0)+(m.cups.length?1:0));
  const voice=cup?cup.n+' 우승! 우승 버스가 광장을 지나가요.':match?next.opp+'전이 열리는 날이에요. '+(next.home===true?'홈구장으로 함께 가요!':next.home===false?'원정 열차를 타러 가요!':'응원할 준비 됐나요?'): /^(승격|강등)( 확정)?$/.test(known||'')?(known.startsWith('승격')?'승격 기념 깃발을 걸었어요!':'다음 시즌에도 함께 응원해요.'):run.length===3&&run.every(x=>x.res==='W')?'최근 세 경기 모두 승리! 펍에 오늘도 자리가 없겠어요.':run.length===3&&run.every(x=>x.res==='L')?'세 경기 연속 패배해도 우리 응원은 멈추지 않아요.':next?'다음 상대는 '+next.opp+'예요. 주간지 한 부 가져가세요.':'역 앞에서 구단의 지난 발자취를 둘러보세요.';
  return {...a,lv,win:!!cup,match,host:cup?'퍼레이드 진행자':match?'서포터':'가판대 주인',voice,on:[true,lv>=2,lv>=3,lv>=4||!!cup],desc:seasons[a.s]+' · '+({day:'낮',night:'밤',gold:'노을'})[a.hour]+'　/　'+(match?next.opp+'전　/　':'')+'거리와 건물은 테마 연출입니다.'}
 }
 const col=d=>/^#[0-9a-f]{6}$/i.test(d.color||d.clubColor)?d.color||d.clubColor:'#8c284c';
 function draw(c,d,t,p,lots){
  const w=c.width=576,h=c.height=250,g=c.getContext('2d'),night=t.hour==='night',gold=t.hour==='gold',winter=t.s==='winter',holiday=String(d.gameDate).slice(5,7)==='12';
  const k=col(d),ink='#281f3e',cream='#fff0bc',sun='#ffce66',lit=night?'#ffdd83':'#93d3e6',grass=winter?'#c4d9e3':'#669e68',roof=winter?'#fff9ee':'#a33e42';
  let seed=13;for(const s of d.club+t.map)seed=(seed*31+s.charCodeAt(0))>>>0;
  const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
  const r=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  const b=(x,y,w,h,f)=>{r(x-1,y-1,w+2,h+2,ink);r(x,y,w,h,f)};
  const dot=(x,y,s,f)=>{for(let j=-s;j<=s;j++){let n=Math.round(Math.sqrt(s*s-j*j));r(x-n,y+j,n*2+1,1,f)}};
  const fill=(f,a)=>{g.fillStyle=f;g.beginPath();a.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};
  const letters=(x,y,f,n,size=7)=>{g.textAlign='center';g.font='bold '+size+'px monospace';g.fillStyle=f;g.fillText(n,x,y)};
  const sky=g.createLinearGradient(0,0,0,64);
  sky.addColorStop(0,night?'#161935':gold?'#7562ac':'#449be3');sky.addColorStop(.68,night?'#535088':gold?'#ff9072':'#b9e5f7');sky.addColorStop(1,night?'#c76b84':'#ffe2ad');r(0,0,w,70,sky);
  const orb=night?85:468;dot(orb,19,11,night?'#f1f4db':'#ffeba1');if(night)dot(orb+4,16,9,'#353562');
  for(let j=0;j<28;j++){let x=rnd(w),y=5+rnd(25);if(night){r(x,y,1,1,cream);continue}r(x,y,10+rnd(19),2,'#fff2d3a8');r(x+6,y-2,13,2,'#fff9dda8')}
  for(let x=0;x<600;x+=28){const high=t.map==='alps'?8+rnd(16):26+rnd(17);
   fill(night?'#40395b':'#7d98b0',[[x-52,62],[x,high],[x+59,62]]);
   if(t.map==='alps'||winter)fill('#f0f6ff',[[x-11,high+10],[x,high],[x+13,high+10],[x+3,high+7]])
  }
  const sea=['coast','port','capital'].includes(t.map);
  for(let i=0;i<(t.map==='green'?13:36)+t.lv*5;i++){
   const x=rnd(576),n=6+rnd(t.map==='metro'?44:7+t.lv*3),y=65-n;
   if(sea&&x<140)continue;
   r(x,y,13,n,night?'#29294f':['#796780','#c28977','#807694','#657494'][rnd(4)]);
   r(x+2,y-2,6,2,'#554764');for(let j=y+3;j<63;j+=4)for(let u=0;u<3;u++)r(x+1+4*u,j,2,2,rnd(3)===1?lit:'#514660')
  }
  if(sea){
   r(0,49,150,17,'#388bb2');for(let i=0;i<29;i++)r(rnd(140),50+rnd(15),8,1,'#96e5e4');
   if(t.map==='port')for(let i=0;i<3;i++){const x=23+36*i;r(x,23,3,29,'#d65d37');r(x-9,23,34,2,sun);r(x+19,25,1,14,ink);r(x+15,39,9,4,k)}
   if(t.map==='coast'){b(61,21,8,34,cream);for(let j=0;j<4;j++)r(61,24+j*9,8,4,'#dd3948');b(59,17,12,6,sun);r(61,14,8,3,k)}
   if(t.map==='capital'){for(const x of [17,103]){b(x,20,5,38,'#bb5348');r(x-2,24,9,4,sun)}for(let i=0;i<91;i++){let y=26+12*Math.sin(i/90*Math.PI);r(19+i,y,2,2,cream);if(!(i%6))r(19+i,y,1,19-(y-26),cream)}r(0,44,141,3,ink)}
  }
  if(t.map==='mill')for(let x=28;x<114;x+=31){b(x,17,7,43,'#974440');for(let j=0;j<3;j++){r(x,20+j*12,7,5,'#efceb0');dot(x+3+j*5,13-j*4,5,'#d7bfc099')}}
  if(t.map==='green'){b(64,35,12,28,cream);for(let a of [1,-1])for(let i=-17;i<18;i++)r(69+i,38+a*i,3,3,'#965035');dot(70,38,4,sun)}
  if(t.map==='hill'){dot(72,79,48,'#507758');b(69,11,7,23,'#9b675b');b(66,12,13,4,cream);r(72,4,1,8,ink);r(73,4,10,5,k)}
  r(0,65,w,60,grass);r(0,58,w,6,'#695060');r(0,58,w,1,cream);
  for(let x=0;x<576;x+=23)r(x,63,5,20,'#795567');
  const leaves=({spring:['#b44978','#ec7aa1','#ffbbbf','#ffe6ca'],summer:['#154643','#256658','#6cb847','#c1db60'],fall:['#863943','#ce542d','#f69033','#ffe481'],winter:['#486174','#819bb4','#d0e4f0','#fefff9']})[t.s]||['#334','#787','#ad8','#fff'];
  function tree(x,y,n=8){
   r(x-1,y-n,3,n,'#744132');for(let j=0;j<4;j++){const u=x-n+rnd(n*2),v=y-n*1.6+rnd(5);dot(u,v,n,leaves[0]);dot(u,v-2,n-1,leaves[1]);dot(u-2,v-4,n-3,leaves[2]);for(let i=0;i<6;i++)r(u+rnd(n)-n/2,v-rnd(n),2,1,leaves[3])}
  }
  for(let i=0;i<39;i++)tree(rnd(w),80+rnd(20),6+rnd(7));

  // The district extends south of the stadium into a canal and a double promenade.
  const club=String(d.club),brand=/bradford|브래드포드/i.test(club)?0:/birmingham|버밍엄/i.test(club)?1:/leyton|레이턴|찰턴|charlton/i.test(club)?2:seed%4;
  const metal=['#d69237','#b1d8eb','#fff1c9','#8de7d9'][brand],color2=winter?'#f4fdff':[k,'#485879','#c55536','#327573'][brand];
  const stripe=(x,y,w,n,f)=>{for(let j=x;j<x+w;j+=n*2)r(j,y,n,2,f)};
  const lamp=(x,y)=>{r(x,y-17,2,18,ink);b(x-2,y-21,6,6,sun);r(x-3,y-22,8,1,ink);if(night){dot(x,y-18,11,'#ffba531a');dot(x,y-18,7,'#ffba532b')}};
  // Green, cobbles and tree-lined walks.
  r(0,112,w,113,winter?'#c9d6da':night?'#544869':'#ac8e82');
  for(let i=0;i<1160;i++)r(rnd(w),113+rnd(106),4,1,i%2?'#fce3be36':'#56365333');
  function road(y,n){
   r(0,y,w,n,'#5b526a');for(const z of [y,y+n-1]){r(0,z,w,1,'#302b46');r(0,z+(z===y?-1:1),w,1,cream)}
   for(let i=0;i<w;i+=16)r(i,y+n/2,9,1,'#e5b392')
  }
  road(143,17);road(208,14);
  r(0,224,w,29,night?'#203e63':'#3d91ad');
  for(let i=0;i<246;i++)r(rnd(w),224+rnd(28),2+rnd(10),1,i%3?'#8de3ef70':'#ffdfa470');
  for(let i=0;i<576;i+=11){r(i,222,2,4,ink);if(night&&i%3===0)for(let j=0;j<9;j++)r(i+rnd(6),227+j*3,rnd(7),1,'#ffa95180')}
  for(const x of [137,436]){
   fill(ink,[[x-16,220],[x+16,220],[x+24,250],[x-24,250]]);
   fill('#ad7365',[[x-12,220],[x+12,220],[x+19,250],[x-19,250]]);
   for(let j=0;j<29;j+=3)r(x-12-j/5,222+j,24+2*j/5,1,'#d7a477')
  }
  for(let j=0;j<w;j+=54){tree(j,183+rnd(8),6+rnd(3));lamp(j+21,205)}
  for(const u of [14,59,160,414,516,564])lamp(u,140);
  // Architecture varies by club. Mill, canal warehouse, station, observatory.
  function landmark(x,y){
   b(x-22,y-32,44,33,'#96595b');r(x-24,y-34,49,4,color2);
   for(let u=x-18;u<x+20;u+=9){b(u,y-27,5,8,lit);b(u,y-12,5,8,lit)}
   if(brand===0||brand===2){
    b(x-10,y-57,21,53,brand===0?'#c98356':'#a24b48');r(x-11,y-55,24,2,cream);
    for(let i=0;i<13;i++)r(x-12+i,y-58-i,25-2*i,1,brand===0?'#516c76':k);
    dot(x,y-43,8,ink);dot(x,y-43,7,cream);r(x,y-48,1,6,ink);r(x,y-43,5,1,ink);
    for(let u=-6;u<=6;u+=6)b(x+u-1,y-29,3,17,ink)
   }else{
    for(let j=0;j<3;j++){const z=x+j*14-21;fill('#db9f70',[[z,y-33],[z+14,y-45],[z+14,y-33]]);r(z+10,y-46,4,4,k)}
    if(brand===1){b(x-16,y-65,6,31,'#c57762');r(x-16,y-60,6,3,cream)}
    else{dot(x,y-45,14,'#489399');b(x-14,y-43,28,7,'#c58361');r(x,y-69,2,13,ink);r(x-3,y-65,8,2,sun)}
   }
  }
  landmark(470,99);for(const u of [6,77,122,410,512,562])tree(u,105,8);
  const cap=t.capacity,l=cap>0?clampArt(Math.round(cap/1900),3,29):12,H=45-l*.68,phase=t.phase,neo=t.other;
  function clampArt(x,a,b){return Math.max(a,Math.min(b,x))}
  const flag=(x,y)=>{r(x,y,1,16,ink);r(x+1,y,13,8,k);r(x+1,y+4,13,2,metal);r(x+10,y+2,6,5,k)};
  const truss=neo?'#81ced7':metal;
  for(const x of [178,394]){
   b(x,25,3,76,'#aaa0ad');b(x-9,16,21,10,'#544961');for(let u=0;u<4;u++)for(let j=0;j<2;j++)r(x-8+5*u,17+j*4,4,3,night?'#ffec99':'#eff6ff');
   if(night&&phase===3){fill('#ffe4a11f',[[x-8,22],[x+9,22],[x+74,121],[x-69,121]]);dot(x,21,17,'#ffe8842e')}
  }
  const wide=95+l;
  b(288-wide,H,wide*2,63,'#5b4161');
  for(let j=H+5;j<77;j+=3)for(let i=289-wide;i<287+wide;i+=3)r(i,j,2,2,t.match||t.win?[k,sun,'#fff0d3','#4982b9'][rnd(4)]:Math.floor(i/16)%2?k:'#e69655');
  for(let j=0;j<10;j++){
   const left=216-j*3,ww=144+j*6;
   r(left,67+j*3,ww,3,j%2?'#53b378':'#389967')
  }
  r(221,68,134,1,cream);r(287,68,1,25,cream);for(let j=0;j<80;j++){const a=j*Math.PI/40;r(287+Math.cos(a)*14,79+Math.sin(a)*6,1,1,cream)}
  for(const s of [-1,1]){
   const x=288+s*wide;
   fill(k,[[x,H+3],[288+s*74,65],[288+s*91,104],[x+s*13,107]]);
   for(let i=0;i<4;i++){
    const u=x-s*i*7;
    fill(i%2?metal:cream,[[u,H+6+i*6],[u-s*3,H+9+i*6],[u+s*14,98],[u+s*18,98]])
   }
   for(let j=0;j<17;j++)r(288+s*(68+j*.97),68+j,1,1,cream)
  }
  if(phase!==1){
   for(let j=0;j<2*wide;j++){
    const dy=neo?-8*Math.sin(j*Math.PI/(2*wide)):brand===0?Math.abs((j%26)-13)*.31:0;
    r(288-wide+j,H-3+dy,1,8,j%31<4?truss:color2);r(288-wide+j,H-4+dy,1,2,cream)
   }
  }
  const front=wide+11;
  b(288-front,91,front*2,37,neo?'#396193':'#9c5049');
  for(let x=291-front;x<288+front-12;x+=14){
   b(x,100,10,25,neo?'#368aaf':'#b97254');r(x+1,102,8,8,lit);
   r(x+4,102,1,8,ink);r(x+1,112,8,13,ink);r(x+11,99,2,29,truss);
   r(x+1,113,8,1,cream)
  }
  for(let i=0;i<front*2+6;i++){
   const y=neo?85+Math.sin(i/26)*4:86;
   r(285-front+i,y,1,12,i%36<12?truss:k);r(285-front+i,y,1,2,cream)
  }
  b(231,83,114,25,cream);b(233,85,110,21,k);
  letters(288,98,cream,t.win?'CHAMPIONS':t.match?'MATCH DAY':neo?'NEW GROUND':'HOME GROUND',10);
  for(let i=0;i<5;i++)flag(204+i*41,H-18);
  if(phase===1||phase===2){
   for(let x=159;x<412;x+=15){
    r(x,phase===1?33:80,2,phase===1?99:52,sun);stripe(x,120,14,4,ink);
    for(let i=0;i<15;i++)r(x+i,109+i,2,2,'#9cacc1')
   }
   r(372,12,6,118,'#e89025');r(305,14,110,4,sun);r(312,17,1,36,ink);b(292,50,40,6,metal);
   b(217,105,146,21,ink);letters(290,120,sun,phase===1?'01   STEEL FRAME':'02   ROOF',11)
  }
  // Each lot is painted at its own coordinates, sorted by ground contact.
  const names=['PUB','CLUB SHOP','HOTEL','FC','ACADEMY','STATION','PRESS','HOME'];
  function shop(x,y,i){
   const high=[29,25,43,26,33,24,34,24][i],top=y-high,face=['#ad5040','#ca8056','#d59f70','#ae8744','#985560','#bc7f5d','#67949e','#d58d67'][i];
   r(x-30,y-1,60,4,'#43234469');r(x-25,y+3,55,2,'#4323444a');
   if(i===3){
    for(let j=0;j<3;j++)b(x-25+j*5,y-5-j*6,50-j*10,6,['#a7785b','#c99769','#ffe49a'][j]);
    for(let j=0;j<13;j++)r(x-12+j/2,y-42+j*1.5,24-j,2,j%3?'#ffbd3d':'#ffdf77');
    for(const u of [x-16,x+11]){b(u,y-41,5,12,sun);r(u+1,y-39,3,7,ink)}
    b(x-3,y-23,6,6,sun);letters(x,y-6,ink,'FC',7);return
   }
   b(x-27,top,46,high,face);
   fill('#6b444f',[[x+19,top],[x+27,top-8],[x+27,y-7],[x+19,y]]);
   for(let j=top+4;j<y-24;j+=9)for(let u=x-23;u<x+16;u+=9){b(u,j,5,6,lit);r(u+2,j,1,6,ink)}
   for(let j=0;j<10;j++)r(x-29+j,top-j,49,1,winter?'#f4f6fb':j%4?i%2?color2:roof:'#d68970');
   r(x-29,top,50,2,cream);
   if([0,7].includes(i))b(x-16,top-14,5,9,face);
   if(i===4||i===5){dot(x-4,top-4,6,ink);dot(x-4,top-4,5,cream);r(x-4,top-7,1,4,ink);r(x-4,top-4,3,1,ink)}
   b(x-25,y-24,42,11,k);letters(x-4,y-16,cream,names[i],7);
   b(x-9,y-12,10,12,ink);r(x-7,y-9,1,7,sun);
   for(const u of [-24,4]){b(x+u,y-10,12,8,lit);r(x+u+5,y-10,1,8,ink)}
   for(let j=0;j<12;j++)r(x-28+j*4,y-13,4,3,j%2?k:cream);
   if(t.match||t.win)flag(x+12,top-19);
   if(t.lv>=2){r(x-26,y-1,5,2,'#517944');r(x-25,y-3,3,2,'#ff9998')}
   if(t.lv>=3&&i!==3){r(x-27,top+2,46,1,metal);for(let u=0;u<4;u++)r(x-24+u*11,y-18,1,1,cream)}
   if(t.lv>=4&&i%2){for(let j=0;j<3;j++)b(x-19+j*11,top-8,7,5,lit)}
   if(t.lv===5)for(let j=0;j<9;j++)r(x-25+j*5,top-1,2,2,j%2?sun:cream)
  }
  lots.map(([x,y],i)=>[x,y,i]).sort((a,b)=>a[1]-b[1]).forEach(z=>shop(...z));
  if(night)r(0,60,w,190,'#1711372a');
  for(let j=0;j<w;j+=46)lamp(j+4,223);
  if(holiday)for(let x=0;x<w;x+=5){let y=17+Math.sin(x*.04)*6;r(x,y,5,1,ink);r(x,y+1,3,3,[sun,'#ff6660','#9cffe3'][x%3])}
 }

 function scene(el,d,m,p,v,lots,editing){
  const color=col(d),lite=editing||p.quality==='lite'||v.move==='off';
  el.dataset.rest=lite?'1':'0';el.style.setProperty('--shirt',color);
  const c=document.createElement('canvas');el.append(c);draw(c,d,v,p,lots);
  const marker=document.querySelector('#ptBadge img:not([hidden])');
  if(marker?.complete&&marker.naturalWidth){const badge=marker.cloneNode();badge.className='ycrest';el.append(badge)}
  const lane=(name,n,x,y,s,lag,range)=>'<i class="ydoll '+name+'" style="left:'+x+'%;top:'+y+'%;--speed:'+s+'s;--lag:-'+lag+'s;--range:'+range+'cqw"><i></i></i>';
  let a='<span class="train14">'+lane('ytrain',0,-28,18.8,26,5,136)+'</span>'+lane('ycar',0,-9,57.7,20,13,118)+lane('ycar back',0,104,84,16,2,-115);
  const n=(v.win||v.match&&m.next[0]?.home!==false?23:v.match?12:7)*(p.quality==='high'?2:1);
  for(let i=0;i<n;i++)a+=lane('yfan f'+i%3,i,i%2?2+i*37%30:92-i*7%30,50+i%3,13+i%6,i*7%17,i%2?36:-38);
  if(v.win)a+=lane('ybus',0,-20,54,36,16,130);
  for(let i=0;i<4;i++)a+=lane('gull14',i,25+i*1.8,4+i%2,32,6,90);
  a+='<span class="water14">'+lane('boat14',0,-10,93,43,18,122)+'</span>';
  for(let i=0;i<(v.match?11:4);i++)a+=lane('yfan gate14 f'+i%3,i,i%2?39:59,80,8+i%3,i*4.31%8,i%2?10:-10);
  for(let i=0;i<5;i++)a+=lane('flag14',i,35.55+i*7.11,(27-(v.capacity>0?Math.max(3,Math.min(29,Math.round(v.capacity/1900))):12)*.68)/2.5,1.8,i*.25,1);
  if(v.win||['leaves','snow','petals','rain'].includes(v.effect))for(let i=0;i<(p.quality==='high'?47:20);i++)a+=lane('yfall '+(v.win?'win':v.effect),i,i*23%100,-3,4+i%6,i*3.7%7,4);
  el.insertAdjacentHTML('beforeend',a)
 }
 return {scene,model,link}
}

const Y=window.YG,S=Y.state;
const rooms=()=>Y.mods.rooms,on=()=>rooms()?.on(),openRoom=k=>rooms()?.open(k);
const flat=r=>r.tabs.flatMap(t=>t[3]||[t]);
const go=k=>{if(k==='@report')document.querySelector('.mode[data-mode="report"]')?.click();else Y.navGo(k)};
function curKey(){
 if(S.mode==='report')return '@report';
 switch(S.view){
 case 'desk':return 'desk@'+(['ledger','loan'].includes(S.dkTab)?'ledger':['alert','value'].includes(S.dkTab)?S.dkTab:'check');
 case 'squad':return 'squad@'+(['list','xi','mins','grow'].includes(S.sqTab)?S.sqTab:'now');
 case 'club':return S.chTab==='shirts'?'club@shirts':'club';
 case 'pledge':case 'track':return 'ach';
 default:return S.view
 }
}
function roomOf(k){
 const all=rooms()?.ROOMS||[];
 return all.find(r=>flat(r).some(t=>t[0]===k))||all.find(r=>flat(r).some(t=>t[0].split('@')[0]===String(k).split('@')[0]));
}
let active=false,fail=()=>{},raf=0,style=null,ready=false;
let stamp='';
function tick(d){
 if(!active||!ready||!d||document.hidden)return;
 const m=d.liveMatch?.match||{};
 const signal=[d.club,d.career,d.division,d.gameDate,d.season,d.color,d.hasCrest,S.noClub,S.view,S.mode,S.rvPage,S.sqTab,S.dkTab,S.chTab,m.home,m.away,String(m.time||'').split(':')[0],m.live,m.done,m.period,m.hs,m.as,m.live?'':[d.version,d.facilities?.training,d.facilities?.youth,d.facilities?.trainingTier,d.facilities?.youthTier,d.crowd?.capacity,d.next?.[0]?.opp].join('~')].join('|');
 if(signal!==stamp){stamp=signal;draw()}
}
function draw(){
 if(!active||!ready||raf||document.hidden||/[?&](mini|overlay|note|win)=/.test(location.search))return;
 raf=requestAnimationFrame(()=>{
  raf=0;if(!active||document.hidden)return;
  try{const key=curKey();pixelTown.paint(roomOf(key),key)}catch(e){console.warn('Pixel Town',e);fail()}
 });
}
function moduleLoaded(e){
 if(e.target.tagName==='SCRIPT'&&/\/mod-(dash|rooms|squad|halftime|outlets|olboard|olcol|oltoon)\.js/.test(e.target.src))draw();
}
function attach(method){
 document[method]('load',moduleLoaded,true);
 window[method]('yagobi:view',draw);
 document[method]('visibilitychange',draw);
 document[method]('click',draw);
 window[method]('resize',draw);
}
   /* Pixel Town · uses only the rooms module's current snapshot and navigation.
     No additional data requests, remote images, host messages or changes to match logic. */
  var pixelTown = (function () {
    'use strict';
    const html=document.documentElement, body=document.body;
    const special=/[?&](overlay|note|mini|win)=/.test(location.search);
    const by=id=>document.getElementById(id);
    const set=(id,value)=>{const el=by(id);value=String(value==null?'':value);if(el.textContent!==value){el.textContent=value;el.removeAttribute('data-ytt');if(value.length>12)el.title=value;else el.removeAttribute('title');}};
    const sprite=n=>'<i aria-hidden="true" class="pt-icon p'+n+'"></i>';
    const houses=['today','match','squad','buy','rec','play'];
    const names=['홈','매치센터','선수단','이적시장','기록실','클럽하우스'];
    const scenes=['town-day','stadium-art','rooms-art','rooms-art','rooms-art','stadium-art'];
    const bands=[0,0,0,1,2,1];
    const first=['now','game','squad@now','scout','lobby','story'];
    let root=null, overview=false, roomNow='', paintKey='', badgeKey='', lastClub='';
    const button=(action,text,style='',title='')=>'<button type="button" data-pt="'+action+'" class="'+style+'"'+(title?' title="'+title+'" aria-label="'+title+'"':'')+'>'+text+'</button>';
    // Reuse the regular home's kiosk. No subscriptions, news, or match data are written.
    const stand=(()=>{
      let pending='',last='',dialog=null,seen='',lastRows='',past='';
      const markup='<button type="button" id="ptPress" data-pt="press" aria-haspopup="dialog"><i aria-hidden="true"></i><span><strong>가판대 <em id="ptIssue">새 호</em></strong><span id="ptLead"></span></span></button>';
      const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch(_){return {}}};
      const close=()=>{if(dialog){dialog.close();dialog.remove();dialog=null}};
      function stop(){close();pending=last=seen=lastRows=past=''}
      // Use the same 8-match order as the native rack. Revalidate the chosen match on arrival.
      const games=d=>Array.isArray(d.recent)?d.recent.filter(x=>x&&x.gf!=null).slice(0,8):[];
      const matchKey=g=>JSON.stringify([g.date,g.opp,g.gf,g.ga]);
      function previousGame(d){
       const nx=d.next?.[0];
       if(!nx?.opp||!nx.date||!d.gameDate||day(nx.date)<day(d.gameDate))return;
       return games(d).find(g=>g.opp===nx.opp&&g.date&&day(g.date)<day(nx.date)&&day(g.date)<=day(d.gameDate)&&g.ga!=null);
      }
      function current(d){
       const g=Array.isArray(d.recent)&&d.recent.find(x=>x&&x.gf!=null);
       const id=g&&g.ga!=null&&g.date&&g.opp?[g.date,g.opp,g.gf+'-'+g.ga,d.club].join('|'):'';
       const key='yagobi.pixel-town.issue.'+JSON.stringify([d.career||'',d.club]);
       const cache=id?read('yagobi.kiosk'):{},pf=read('yagobi.outlets');
       let papers=[];
       if(id&&cache.id===id){
        papers=[cache.big,...(Array.isArray(cache.rows)?cache.rows.slice(0,4):[])].filter(r=>r&&/^[a-z]+$/.test(r.k)&&typeof r.n==='string'&&typeof r.h==='string'&&r.h.trim()&&!/&(quot|amp|#39|lt|gt);/.test(r.h)&&pf.sub?.[r.k]!==false);
        papers.sort((a,b)=>Number(b.k===pf.star)-Number(a.k===pf.star));
       }
       return {id,key,papers,game:g,date:id?day(g.date):'',score:id?g.opp+'  '+g.gf+'–'+g.ga+' '+(Number(g.gf)>Number(g.ga)?'승':Number(g.gf)<Number(g.ga)?'패':'무'):''};
      }
      function refresh(f){
       const {key,id,papers,score}=f,head=papers[0]?.h||score||'첫 경기 후 발행';
       const fresh=!!id&&seen!==key+id&&read(key)!==id;
       const signature=JSON.stringify([key,id,head,fresh]);
       if(signature===last)return;
       last=signature;
       set('ptLead',head);set('ptIssue',fresh?'새 호':'');
       by('ptIssue').hidden=!fresh;
       by('ptPress').title=head+' · 가판대 열기';
      }
      function sync(d,mode,live){
       if(mode!=='map')close();
       if(S.view==='stand'&&pending){
        const shell=by('view-stand'),sel=q=>shell?.querySelector(q);
        if(!sel('[data-olmode]'))return;
        const k=pending;pending='';
        const book=sel('[data-olbook]');
        if(book&&book.classList.contains('on')!==(k==='book'))book.click();
        if(k==='book')return;
        if(k==='past'){
         const ix=games(d).findIndex(g=>matchKey(g)===past);past='';
         if(ix>=0){
          sel('[data-oldate="'+ix+'"]')?.click();
          sel('[data-olmode="one"]')?.click();
         }
         return
        }
        sel('[data-oldate="0"]')?.click();
        if(k==='rack')sel('[data-olmode="rack"]')?.click();
        else sel('[data-olpick="'+k+'"]:not(.off)')?.click();
        return
       }
       pending='';
       if(mode!=='map')return;
       const b=by('ptPress');
       if(b.hidden!==live)b.hidden=live;
       if(live){close();return}
       const f=current(d);
       if(dialog&&lastRows!==f.key+f.id)close();
       refresh(f);
      }
      function open(){
       if(dialog||!S.data||by('ptPress').hidden)return;
       const f=current(S.data);
       const follow=k=>{close();pending=k;overview=false;go('stand');draw();window.scrollTo(0,0);const sc=document.querySelector('.layout>.content');if(sc)sc.scrollTop=0};
       if(!f.id){follow('');return}
       lastRows=seen=f.key+f.id;
       try{localStorage.setItem(f.key,JSON.stringify(f.id))}catch(_){}
       refresh(f);
       if(!f.papers.length){follow('rack');return}
       const q=dialog=document.createElement('dialog');q.id='ptPressDesk';q.dataset.cover=root.classList.contains('pt-alt')?'ground':Number(f.game.gf)>Number(f.game.ga)?'win':'venue';
       q.setAttribute('aria-labelledby','ptDeskTitle');
       q.innerHTML='<div class="pt-newshead"><div><strong id="ptDeskTitle">마을 가판대</strong><span></span></div><button type="button" aria-label="닫기" data-issue="exit">×</button></div><div class="pt-newsgrid"></div><div class="pt-newsfoot"><button type="button" data-issue="book">스크랩북</button><button type="button" data-issue="rack">진열대 전체 보기 ▶</button></div>';
       q.querySelector('.pt-newshead span').textContent=f.date+'　·　'+f.score;
       const wrap=q.querySelector('.pt-newsgrid');
       for(const [i,r] of f.papers.entries()){
        const b=document.createElement('button');b.type='button';b.dataset.issue=r.k;
        b.innerHTML=i?'<small></small><b></b>':'<small></small><i aria-hidden="true"></i><b></b><em>1면 읽기 ▶</em>';
        b.querySelector('small').textContent=r.n;b.querySelector('b').textContent=r.h;wrap.appendChild(b);
       }
       const old=previousGame(S.data);
       if(old){
        const ticket=document.createElement('button');ticket.type='button';ticket.dataset.issue='past';
        ticket.innerHTML='<small>지난 맞대결</small><b></b><span>그날 신문 읽기 ▶</span>';
        ticket.querySelector('b').textContent=day(old.date)+'　'+old.opp+'　'+old.gf+'–'+old.ga;
        wrap.after(ticket);
       }
       q.addEventListener('cancel',e=>{e.preventDefault();close()});
       q.onclick=e=>{const a=e.target.closest('button');if(e.target===q||a?.dataset.issue==='exit')close();else if(a){if(a.dataset.issue==='past'&&old)past=matchKey(old);follow(a.dataset.issue)}};
       document.body.appendChild(q);q.showModal();
      }
      return {markup,open,sync,stop};
    })();
        // League, stadium and trophy records are independent. Never infer a win from rank.
    const city=(()=>{
      const maps={hill:['언덕 도시','town-day'],coast:['해안 도시','coast'],metro:['야경 도시','metro'],port:['무역항','town-day',0],mill:['공업 도시','town-day',1],alps:['설산 도시','town-day',2],green:['전원 마을','town-day',3],capital:['강변 대도시','town-day',4]};
      const levels=['동네 구장','클럽하우스','이적 본부','기념 광장'];
      const list=v=>Array.isArray(v)?v.filter(Boolean):[];
      const num=v=>v==null||v===''||!Number.isFinite(+v)||+v<0?null:Math.round(+v);
      const fmt=v=>v==null?'—':v.toLocaleString('ko-KR')+'명';
      const norm=v=>String(v||'').toLowerCase().replace(/[. ·_-]/g,'');
      const tiers=[
       /^(?:epl|(?:english|잉글랜드|잉글리시)?(?:프리미어리그|premierleague)|라리가|laliga|분데스리가|bundesliga|세리에a|seriea|리그앙|ligue1|에레디비시|eredivisie|k리그1|kleague1|j리그1|j1리그|j1league|mls|스코티시프리미어십|scottishpremiership|포르투갈프리메이라리가|primeiraliga)$/,
       /^(?:(?:efl|skybet|스카이벳|잉글랜드|english)?(?:챔피언십|챔피언쉽|championship)|2분데스리가|2bundesliga|세리에b|serieb|리그되|ligue2|세군다디비시온|laliga2|k리그2|kleague2|j2리그|j2league)$/,
       /^(?:(?:efl|skybet|스카이벳|잉글랜드|english)?(?:리그원|leagueone)|3liga|3리가|세리에c|seriec|k3리그|j3리그|j3league)$/,
       /^(?:(?:efl|skybet|스카이벳|잉글랜드|english)?(?:리그투|leaguetwo)|k4리그)$/,
       /^(?:vanarama|바나라마)?(?:내셔널리그|nationalleague)$/,
       /^(?:vanarama|바나라마)?(?:내셔널리그(?:북부|남부|노스|사우스)|nationalleague(?:north|south))$/
      ];
      function tier(v){return tiers.findIndex(r=>r.test(norm(v)))+1}
      const base=t=>Math.max(1,5-t);
      const uid=d=>'yagobi.pixel-town.city.v1.'+JSON.stringify([d.career||'',d.club]);
      let eventProbe=null;
      let id='',opt={},data=null,dlg=null,origin=null,previous=null,prevSig='',asset=null;
      function save(){
       try{localStorage.setItem(id,JSON.stringify(opt));return true}catch(_){return false}
      }
      function history(d){
       const club=String(d.club).trim(),records=new Map(),titles=new Set();
       const rows=list(d.careerSeasons).filter(x=>x.season&&String(x.club||'').trim()===club);
       const wins=(season,name)=>{
        if(!season||!name)return;
        const top=tier(name)===1;
        const k=norm(season)+'|'+(top?'top':norm(name));
        if(!records.has(k))records.set(k,{season:String(season),name:String(name),top});
        if(top)titles.add(String(season));
       };
       for(const room of list(d.trophyRooms))for(const sh of list(room.shelves))for(const w of list(sh.wins)){
        if(String(w.club||'').trim()===club)wins(w.season,sh.name);
       }
       const known=tier(d.division)||tier(rows.find(x=>x.current||x.season===d.season)?.division);
       let peak=known?base(known):1;
       const ups=new Set();
       for(const x of rows){
        const t=tier(x.division),out=String(x.outcome||'').trim();
        const promoted=/(?:승격(?:\s*(?:확정|성공))?|\bpromoted|\bpromotion)$/i.test(out)&&!/(?:목표|가능|예상|실패|좌절|경쟁|miss|fail|not |no |denied|avoid)/i.test(out);
        if(promoted)ups.add(x.season);
        if(t)peak=Math.max(peak,base(promoted?Math.max(1,t-1):t));
        if(/^(?:리그\s*우승|우승|champions?|league champions?)$/i.test(out)&&x.division)wins(x.season,x.division);
       }
       return {known,peak,ups:ups.size,stars:titles.size,wins:[...records.values()].sort((a,b)=>b.season.localeCompare(a.season)||Number(b.top)-Number(a.top))};
      }
      // Visual groupings of public descriptions, not raw database ratings.
      const bands=[
       ['열악함','열악한','열악','매우열악함','형편없음','빈약함','기본','기본적','기본적인','기본수준','최소한의','poor','basic','minimal'],
       ['평균이하','평균이하의','보통','평범함','평균','평균적','평균적인','적절함','준수함','쓸만함','belowaverage','adequate','average'],
       ['평균이상','평균이상의','양호','양호함','좋음','좋은','훌륭함','훌륭한','매우좋음','우수','우수함','우수한','good','verygood','aboveaverage','great','impressive'],
       ['최고','최고급','최상급','최상','최첨단','일류','세계최고','세계적','세계적인','최고수준','훌륭한수준','뛰어남','뛰어난','탁월함','매우우수함','excellent','superb','stateoftheart','top','topclass','outstanding','worldclass']
      ];
      function facility(d,k){
       const src=d.facilities||{},label=typeof src[k]==='string'?src[k].trim().slice(0,80):'';
       const word=norm(label).replace(/(?:1군|유소년|청소년|훈련|youth|training|facilities|facility|시설|수준의|등급|[():：])/g,'');
       const explicit=src[k+'Tier'];
       const step=[1,2,3,4].includes(explicit)?explicit:bands.findIndex(group=>group.includes(word))+1;
       return {label,step};
      }
      let sheet=null;
      function syncCampus(d,v){
       const today=/^\d{4}-\d{2}-\d{2}/.test(d.gameDate||'')?Date.parse(String(d.gameDate).slice(0,10)+'T00:00:00Z')/86400000:NaN;
       let changed=false;
       for(const [k,label] of [['training','훈련장'],['youth','아카데미']]){
        const b=by('ptSite-'+k),f=v[k];
        b.hidden=!f.step;
        if(!f.step){
         b.classList.remove('up');b.style.removeProperty('--plot-x');b.firstElementChild.textContent='';
         b.removeAttribute('title');b.removeAttribute('aria-label');continue;
        }
        if(!sheet){
         const probe=sheet=new Image();
         probe.onerror=()=>{if(sheet===probe&&root)fail()};probe.src='/pt-facilities.webp';
        }
        let record=opt[k];
        if(!d.archive&&Number.isFinite(today)&&(!record||today>=record.date)){
         if(!record||record.step!==f.step){
          record=opt[k]={step:f.step,date:today,up:!!record&&record.step<f.step};
          changed=true;
         }
        }
        const improved=!!record?.up&&record.step===f.step&&today>=record.date&&today-record.date<7;
        b.classList.toggle('up',improved);b.style.setProperty('--plot-x',((f.step-1)*100/3)+'%');
        const text=label+' '+f.step;
        if(b.firstElementChild.textContent!==text)b.firstElementChild.textContent=text;
        b.title=label+' · '+(f.label||f.step+'단계')+(improved?' · 최근 시설 개선':'');
        b.setAttribute('aria-label',b.title);
       }
       root.toggleAttribute('data-campus',!!(v.training.step||v.youth.step));
       if(changed)save();
      }
      function model(d){
       const hist=history(d),c=d.crowd||{},cap=num(c.capacity)||null,avg=num(c.average);
       const ratio=cap&&avg!=null?Math.min(100,Math.round(avg/cap*100)):null;
       const park=cap&&cap<15000?'small':cap>=40000?'large':'standard';
       const stage=hist.known?hist.peak:Math.min(4,Math.max(hist.peak,hist.ups+1));
       if(stage>(opt.high||0)&&!d.archive&&d.career){opt.high=stage;opt.highDate=String(d.gameDate||'').slice(0,10);save()}
       const start=hist.known?1:Math.min(4,(opt.start||1)+hist.ups);
       const peak=opt.highDate&&d.gameDate&&d.gameDate<opt.highDate?1:opt.high;
       const lv=Math.min(4,Math.max(stage,peak||1,start));
       return {...hist,lv,cap,avg,ratio,park,stadium:String(c.stadium||'홈구장'),tickets:num(c.tickets),division:String(d.division||'리그 미확인'),map:opt.map||'hill',club:clean(d.club),
        training:facility(d,"training"),youth:facility(d,"youth")};
      }
      function close(back=false){
       if(dlg){if(dlg.open)dlg.close();dlg.remove();dlg=null}
       if(back&&origin?.isConnected)origin.focus({preventScroll:true});
       origin=null;
      }
      function stop(){close();previous=data=asset=eventProbe=sheet=null;id=prevSig='';opt={}}
      function update(d,mode){
       const key=uid(d);
       if(key!==id){
        stop();id=key;
        try{
         const x=JSON.parse(localStorage.getItem(id)||'{}');
         if(Object.hasOwn(maps,x.map))opt.map=x.map;
         for(const k of ['training','youth'])if([1,2,3,4].includes(x[k]?.step)&&Number.isInteger(x[k]?.date))opt[k]={step:x[k].step,date:x[k].date,up:x[k].up===true};
         if(/^\d{4}-\d\d-\d\d$/.test(x.highDate))opt.highDate=x.highDate;
         for(const k of ['high','start'])if([1,2,3,4].includes(x[k]))opt[k]=x[k];
        }catch(_){}
       }
       if(mode!=='map'){if(previous!==d)data=null;return}
       if(data&&d.liveMatch?.match?.live&&previous?.gameDate===d.gameDate&&previous?.division===d.division&&previous?.liveMatch?.match?.live)return;
       const sig=[d.division,d.season,d.gameDate,d.version,d.crowd?.capacity,d.crowd?.average,d.crowd?.stadium,d.facilities?.training,d.facilities?.youth,d.facilities?.trainingTier,d.facilities?.youthTier,d.next?.[0]?.opp,d.next?.[0]?.date,d.youth?.intakeDays].join('|');
       if(data&&previous===d&&prevSig===sig)return;
       previous=d;prevSig=sig;
       const v=data=model(d);
       syncCampus(d,v);
       root.dataset.city=v.map;root.dataset.level=v.lv;
       set('ptCityName',maps[v.map][0]);set('ptLevel','Lv.'+v.lv);
       const count=v.wins.length;
       set('ptStars',v.stars?(v.stars<5?'★'.repeat(v.stars):'★ × '+v.stars):'');
       by('ptStars').hidden=!v.stars;
       by('ptLand1').hidden=v.lv<2;by('ptLand2').hidden=v.lv<3;
       by('ptLand3').hidden=v.lv<4&&!count;
       by('ptLand3').classList.toggle('locked',!count);
       by('ptLand3').title=count?'구단 우승 기록 '+count+'회':'기념 광장 · 우승 기록';
       set('ptCupCount',count?'우승 '+count+'회':'기념 광장');
       if((v.lv>1||count)&&!asset){
        const probe=asset=new Image();probe.onerror=()=>{if(probe===asset&&root)fail()};probe.src='/pt-buildings.webp';
       }
       const next=d.next?.[0],today=!!next?.opp&&!!d.gameDate&&day(next.date)===day(d.gameDate);
       const atHome=today&&yes(next.home);
       const fierce=list(d.rivalsFierce).some(r=>clean(r)===clean(next?.opp));
       const rivalry=today&&(fierce||list(d.rivals).some(r=>clean(r)===clean(next.opp)));
       const expected=num(d.crowd?.expected);
       const rush=atHome&&v.cap&&(expected??v.avg)>=v.cap*.95;
       const intake=d.youth?.intakeDays===0;
       if((rush||rivalry||intake)&&!eventProbe){
        const probe=eventProbe=new Image();probe.onerror=()=>{if(probe===eventProbe&&root)fail()};probe.src='/pt-events.webp';
       }
       by('ptBus').hidden=!rivalry;by('ptQueue').hidden=!rush;by('ptIntake').hidden=!intake;
       by('ptBus').title=fierce?'더비 · '+clean(next?.opp):'라이벌전 · '+clean(next?.opp);
       by('ptQueue').title=expected!=null?'예상 관중 '+fmt(expected):'평균 관중 '+fmt(v.avg);
       v.derby=rivalry?(fierce?'DERBY DAY':'RIVAL DAY'):'';
       const ground=by('ptGround');ground.hidden=!v.cap&&v.stadium==='홈구장'&&v.avg==null;
       set('ptGroundName',v.stadium);
       set('ptAttendance',v.cap?'수용 '+fmt(v.cap)+(v.ratio==null?'':'  ·  평균 '+v.ratio+'%'):v.avg!=null?'평균 관중 '+fmt(v.avg):'');
       by('ptSeats').hidden=v.ratio==null;
       by('ptSeats').style.setProperty('--sold',(v.ratio||0)+'%');
      }
      const buildings='<i class="pt-land l1"></i><i class="pt-land l2"></i><i class="pt-land l3"></i>';
      const html=()=>'<button type="button" data-pt="training-site" class="pt-site" id="ptSite-training" hidden><span></span></button><button type="button" data-pt="intake" class="pt-site" id="ptSite-youth" hidden><span></span></button><button type="button" data-pt="game" id="ptBus"  class="pt-event" hidden aria-label="오늘 라이벌전"></button><button type="button" data-pt="city" id="ptQueue" class="pt-event" hidden aria-label="홈 관중 정보"></button><button type="button" data-pt="intake" id="ptIntake" class="pt-event" title="오늘 유스 입단 · 아카데미" hidden><span>유스 입단</span></button>'+button('city','<span id="ptCityName"></span><b id="ptLevel"></b> ▾','pt-city pt-frame','도시 선택과 성장 기록').replace('<button ','<button id="ptCityButton" ')+
       '<button type="button" id="ptGround" data-pt="city"><b id="ptGroundName"></b><span id="ptAttendance"></span><i id="ptSeats"></i></button>'+
       '<button type="button" class="pt-land l1" id="ptLand1" data-pt="play" aria-label="클럽하우스" hidden></button>'+
       '<button type="button" class="pt-land l2" id="ptLand2" data-pt="buy" aria-label="이적 본부" hidden></button>'+
       '<button type="button" class="pt-land l3" id="ptLand3" data-pt="honours" hidden><span id="ptCupCount"></span></button>';
      function open(from,awards){
       if(dlg||!S.data?.club)return;
       const v=model(S.data);
       origin=from;
       const pane=dlg=document.createElement('dialog');pane.id='ptCities';pane.setAttribute('aria-labelledby','ptCityTitle');
       const items=Object.entries(maps).map(([k,[name]])=>'<button type="button" data-city-option="'+k+'">'+world.thumb(k)+'<b>'+name+'</b></button>').join('');
       const steps=levels.map((s,i)=>'<button type="button" data-step="'+(i+1)+'"><b>Lv.'+(i+1)+'</b> '+s+'</button>').join('');
       pane.innerHTML='<header><div><small></small><h2 id="ptCityTitle">도시와 구단 시설</h2></div><button data-cancel aria-label="닫기">×</button></header>'+
        '<section class="pt-choices">'+items+'</section><div class="pt-body"><div class="pt-sample"><img alt="선택한 도시 미리보기">'+buildings+'<b></b></div>'+
        '<aside><h3>도시 성장</h3><div class="pt-levels">'+steps+'</div><p class="pt-rule"></p>'+
        '<label>시작 단계 <select aria-label="시작 단계">'+levels.map((s,i)=>'<option value="'+(i+1)+'">'+(i+1)+'단계 · '+s+'</option>').join('')+'</select></label>'+
        '<h3 class="pt-ground-title"></h3><div class="pt-smallstats"></div><p class="pt-fac"></p></aside></div>'+
        '<details><summary>우승 기록</summary><div class="pt-winners"></div></details>'+
        '<footer><button data-more>명예의 전당</button><span></span><button data-cancel>취소</button><button data-save>도시 적용</button></footer>';
       const q=s=>pane.querySelector(s);
       q('header small').textContent=v.club+'  /  '+v.division+'  ·  현재 Lv.'+v.lv;
       q('.pt-rule').textContent=(v.known?'리그와 승격 기록에 따라 성장해요. 강등돼도 시설은 남아요.':'리그 단계를 알 수 없어 시작 단계를 직접 고를 수 있어요.')+' 단계 버튼은 미리보기예요.';
       q('label').hidden=!!v.known;
       q('select').value=opt.start||1;
       q('.pt-ground-title').textContent=v.stadium;
       const facts=[['수용 인원',fmt(v.cap)],['평균 관중',fmt(v.avg)],['평균 점유율',v.ratio==null?'—':v.ratio+'%'],['시즌권',fmt(v.tickets)]];
       for(const [k,z] of [['1군 훈련 시설',v.training],['유소년 시설',v.youth]])if(z.label||z.step)facts.push([k,(z.label||'')+(z.step?(z.label?' · ':'')+z.step+'단계':'')]);
       for(const [k,z] of facts){
        const line=document.createElement('div'),b=document.createElement('b');line.textContent=k;b.textContent=z;line.appendChild(b);q('.pt-smallstats').appendChild(line);
       }
       q('.pt-fac').textContent=!v.cap?'수용 인원 미확인 · 기본 구장 표시':(v.park==='large'?'대형 아레나':v.park==='small'?'소형 구장':'일반 구장')+'  ·  수용 인원 기준';
       q('summary').textContent='우승 기록  '+v.wins.length+'회　·　1부 리그 우승  '+v.stars+'회';
       for(const w of v.wins){
        const row=document.createElement('div');row.textContent=w.season+'　'+(w.top?'★  ':'')+w.name;q('.pt-winners').appendChild(row);
       }
       if(!v.wins.length)q('.pt-winners').textContent='이 구단의 우승이 기록되면 여기에 전시해요.';
       q('details').open=awards;
       let choice=v.map,step=v.lv,currentSrc='';
       const plate=v.park==='standard'?null:new Image();
       const photo=q('.pt-sample>img');
       function renderSample(){
        if(dlg!==pane||!photo.complete||!photo.naturalWidth||(plate&&!plate.naturalWidth))return;
        const sample=q('.pt-sample');
        try{
         let art=venue(photo,plate,v.park,v.ratio);
         const color=root.style.getPropertyValue('--shirt');
         if(root.classList.contains('pt-alt')&&color)art=uniform(art,'town-day',0,color);
         sample.querySelector('canvas')?.remove();
         sample.appendChild(art)
        }catch(_){}
       }
       if(plate){plate.onload=renderSample;plate.src='/pt-'+v.park+'.webp'}
       photo.onload=renderSample;
       function preview(){
        const h=q('.pt-sample');h.dataset.step=step;
        world.sky(h,choice);if(currentSrc!==choice){currentSrc=choice;h.querySelector('canvas')?.remove();photo.src='/pt-'+maps[choice][1]+'.webp'}
        h.querySelector('b').textContent=maps[choice][0]+'   /   Lv.'+step+'  '+(step===v.lv?'현재 단계':'미리보기');
        for(const b of pane.querySelectorAll('[data-city-option]'))b.setAttribute('aria-pressed',String(b.dataset.cityOption===choice));
        for(const b of pane.querySelectorAll('[data-step]'))b.setAttribute('aria-pressed',String(+b.dataset.step===step));
        h.querySelector('.l1').hidden=step<2;h.querySelector('.l2').hidden=step<3;h.querySelector('.l3').hidden=step<4&&!v.wins.length;
        h.querySelector('.l3').classList.toggle('locked',!v.wins.length);
       }
       q('select').addEventListener('change',()=>{step=Math.min(4,Math.max(opt.high||1,+q('select').value+v.ups));preview()});
       pane.addEventListener('cancel',e=>{e.preventDefault();close(true)});
       pane.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close(true)}e.stopPropagation()});
       pane.addEventListener('click',e=>{
        const b=e.target.closest('button');if(!b)return;
        if(b.dataset.cityOption){choice=b.dataset.cityOption;preview();return}
        if(b.dataset.step){step=+b.dataset.step;preview();return}
        if(b.hasAttribute('data-save')){
         if(uid(S.data)!==id){close();return}
         opt.map=choice;if(!v.known)opt.start=+q('select').value;
         save();previous=null;close(true);overview=false;go('now');draw();return;
        }
        const more=b.hasAttribute('data-more');close(true);if(more){go('trophy');draw()}
       });
       body.appendChild(pane);preview();pane.showModal();
       if(awards){q('summary').focus();q('details').scrollIntoView({block:'nearest'})}
       else q('[data-city-option][aria-pressed=true]').focus({preventScroll:true});
      }
      return {maps,update,stop,open,html,facility,history,model,get value(){return data},get scene(){return maps[data?.map||'hill'][1]}};
    })();

        const world=(()=>{
      const arr=v=>Array.isArray(v)?v.filter(Boolean):[];
      const txt=v=>String(v??'').trim();
      const esc=v=>txt(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
      const int=v=>v!=null&&v!==''&&Number.isFinite(+v)?Math.round(+v):null;
      const fmt=v=>int(v)!=null?int(v).toLocaleString('ko-KR'):'—';
      const dt=s=>/^\d{4}-\d\d-\d\d/.test(s||'')?String(s).slice(0,10):'';
      const identity=d=>JSON.stringify([d.career||'',d.club||'']);
      let pendingLoad=false,uid='',host=null,from=null,page='',game=null,busy=false,stamp='',saved=true;
      const tabs={route:'노선도',walk:'마을 산책',travel:'원정 수첩',events:'광장 소식',hero:'명예의 거리',youth:'유스 앨범',years:'타임머신',annual:'구단 연감',post:'우체국',climate:'풍경',check:'연동 점검'};
      const btn=(k,v,c='')=>'<button type="button" class="'+c+'" data-w="'+esc(k)+'">'+esc(v)+'</button>';
      const stat=(n,v)=>'<div class="wt-stat"><small>'+esc(n)+'</small><b>'+esc(v||'—')+'</b></div>';
      const line=(n,v)=>'<div class="wt-line"><span>'+esc(n)+'</span><b>'+esc(v||'—')+'</b></div>';
      function check(d){
        const f=k=>{const v=city.facility(d,k);return [v.label,v.step?v.step+'단계':v.label?'분류 대기':'미수신'].filter(Boolean).join(' · ')};
        return '<div class="wt-head"><span>DATA</span><h3>'+esc(d.club)+'</h3><p>야고비가 마지막으로 전달한 항목을 확인해요.</p></div><div class="wt-grid">'+
         stat('게임 날짜',day(d.gameDate))+stat('시즌',d.season)+stat('커리어 구분',d.career?'확인':'미수신')+'</div>'+
         line('리그',d.division)+line('구장',d.crowd?.stadium)+line('1군 훈련 시설',f('training'))+line('유소년 시설',f('youth'))+
         line('통산 기록',Array.isArray(d.legends)?d.legends.length+'명':'미수신')+line('유소년 명단',Array.isArray(d.youth?.players)?d.youth.players.length+'명':'미수신')+
         (!busy&&body.dataset.pt==='map'?'<div class="wt-row">'+btn('tab:locker','기록 보관소 ▶','wt-on')+'</div>':'')+line('기기 저장',!d.career?'커리어 확인 대기':saved?'사용 가능':'공간 또는 권한 확인')+
         '<p class="wt-tip">미수신 항목은 추정하지 않아요. 두 시설의 설명은 야고비의 시설 연동 패치를 적용한 뒤 전체 정보를 갱신하면 확인할 수 있어요.</p>';
      }
      function close(back=false){locker.reset();
        keepDraft();
        if(host){host.close();host.remove();host=null}
        if(back&&from?.isConnected)from.focus({preventScroll:true});
        from=null;page='';ground=-1;recallIndex=0;recallSeason='';ticketQuery='';pair=[];glassOn=false;split=50;
      }
      function stop(){close();pendingLoad=false;uid='';game=null;stamp='';busy=false;saved=true;reset()}
      function goPage(k){close();overview=false;go(k);draw();window.scrollTo(0,0);const box=document.querySelector('.layout>.content');if(box)box.scrollTop=0}
      function paint(k){
       if(!host||!game)return;
       if(k!=='tickets')ticketQuery='';if(k!=='ground')ground=-1;
       if(k!=='locker')locker.reset();if(k!=='years')glassOn=false;
       if(page!==k||k!=='walk')roomIndex=-1;page=k;

       host.innerHTML='<div class="wt-bar"><b id="wtLabel">'+esc(game.club)+'</b><small>'+esc(game.season)+'</small>'+btn('exit','닫기 ×')+'</div><nav>'+Object.entries(tabs).filter(([v])=>v==='check'||!busy&&(body.dataset.pt==='map'||v==='years'||v==='post'||v==='annual')).map(([v,n])=>btn('tab:'+v,n,k===v||k==='tickets'&&v==='annual'||k==='ground'&&v==='years'?'wt-on':'')).join('')+'</nav><div class="wt-body">'+(k==='check'?check(game):content(k,game))+'</div>';
       host.querySelector('.wt-body').scrollTop=0;
       post(k);
      }
      function open(k,t){
       if(!game||host)return;
       if(busy&&k!=='check')return;
       from=t.closest('#ptMenu')?by('ptMenuButton'):t;
       host=document.createElement('dialog');host.id='ptWorldBook';host.setAttribute('aria-labelledby','wtLabel');
       host.addEventListener('cancel',e=>{e.preventDefault();close(true)});
       host.onclick=e=>{
        const match=e.target.closest('[data-w]');
        if(e.target===host){close(true);return}
        if(!match)return;
        const a=match.dataset.w;
        if(a==='exit')close(true);
        else if(a.startsWith('tab:')){keepDraft();if(!busy||a==='tab:check')paint(a.slice(4))}
        else if(a.startsWith('go:'))goPage(a.slice(3));
        else action(a);
       };
       body.appendChild(host);paint(k);host.showModal()
      }
      function sync(d,mode,live){
       const id=identity(d);
       if(id!==uid){stop();uid=id;pendingLoad=true}
       if(!live&&pendingLoad){pendingLoad=false;load(d)}
       if(game&&(game.season!==d.season||game.gameDate!==d.gameDate||!!game.archive!==!!d.archive)){
        if(host)close();
        annualStop();routeReset()
       }
       if(host&&page==='travel'&&!live&&game?.next!==d.next&&scheduleKey(game)!==scheduleKey(d)){close();routeReset()}
       if(host&&(game?.season!==d.season||mode!=='map'&&!['check','years','post','annual','tickets','ground'].includes(page)||live&&!busy||game?.gameDate!==d.gameDate))close();
       if(fest&&game?.gameDate!==d.gameDate)stopFest();
       if(busy!==live)stamp='';
       busy=live;game=d;
       if(live){const summary=by('wtSummary');if(!summary.hidden)summary.hidden=true;if(display!=='off'||fest||!by('wtEvents').hidden)pause();return}
       const key=[d.version,d.gameDate,d.season,d.division,mode,city.value?.map,city.value?.lv,d.crowd?.capacity,d.facilities?.training,d.facilities?.youth,d.recent?.[0]?.date,d.next?.[0]?.opp,d.status?.played,d.seasonComplete].join('|');
       if(key===stamp)return;stamp=key;
       update(d,mode)
      }
      function reset(){ticketFlash=null;ticketDay='';resetTickets();annualStop();routeReset();chronStop();memoryStop();stopFest();shopStop();wipeWeather()}
      function load(d){chronLoad(d);memoryLoad(d);loadWeather(d);try{saved=!!window.localStorage}catch(_){saved=false}}
      function pause(){stopFest();by('wtEvents').hidden=true;stamp='';hideWeather()}
      function markup(){return weatherMarkup()+'<button id="wtEvents" data-pt="world" data-to="events" type="button" hidden></button>'}
      function scene(){}
      function content(k,d){if(k==='ground')return groundPage(d);if(k==='locker'){takeCare();return locker.render()}if(k==='tickets')return tickets(d);if(k==='annual'){takeCare();return showAnnual(d)}if(k==='life')return storyPage(d);if(k==='travel')return drawTravel(d);if(k==='post')return postbox(d);if(k==='years')return timeline(d);if(k==='route')return routes(d);if(k==='events')return events(d);if(k==='hero'||k==='youth')return gallery(k==='youth',d);if(k==='walk')return streets(d);if(k==='climate')return climate(d);return ''}
      function post(k){if(k==='ground')gatePost();if(k==='tickets')wireTickets();if(k==='annual')annualPost();
       if(k==='travel'){
        const el=host.querySelector('.wt-trips .wt-on');if(el&&el.offsetTop>0)el.parentElement.scrollTop=Math.max(0,el.offsetTop-el.parentElement.offsetTop-el.parentElement.clientHeight/2);
        const t=host.querySelector('#wtTravelMemo');
        if(t)t.oninput=()=>{const z=host.querySelector('.wt-write [role=status]');if(z)z.textContent='아직 저장하지 않은 메모예요.'}
       }
       if(k==='years')timePost();decorate(k);if(k==='climate')sky(by('wtWeatherView'),city.value?.map||'hill')}
      function action(a){if(a.startsWith('lock:')){locker.act(a.slice(5));return}if(a.startsWith('ticket:')){ticketAct(a.slice(7));return}if(a.startsWith('annual')){annualAction(a);return}if(a.startsWith('life')){storyAction(a);return}if(a.startsWith('travel')){keepDraft();travelAction(a);return}if(a==='seal'){seal(game);return}chronAction(a);if(a.startsWith('tab:')){paint(a.slice(4));return}if(a.startsWith('go:')){goPage(a.slice(3));return}memories(a);if(a==='talk'||a.startsWith('visit:')){visit(a);return}if(a==='map'){close();city.open(by('ptCityButton'));return}if(a.startsWith('sky:'))weatherChange(a)}
      function update(d,mode){
       if(by('wtSummary').hidden!==busy)by('wtSummary').hidden=busy;
       if(mode==='map'){showWeather(d);prepare(d);record(d,city.value)}
       else{stopFest();hideWeather();if(!d.archive&&d.seasonComplete)record(d,city.model(d))}
      }
            const seasons={auto:'날짜에 맞춤',spring:'봄',summer:'여름',fall:'가을',winter:'겨울'};
      const lights={auto:'도시 기본',day:'낮',gold:'노을',night:'야간'};
      const skies={auto:'계절 효과',clear:'맑음',rain:'비',snow:'눈',mist:'안개'};
      const prefs={season:seasons,hour:lights,weather:skies,move:{auto:'시스템 설정',off:'움직임 끄기'},hemi:{auto:'북반구',south:'남반구'}};
      let settings={},skyProbe=null,skyStamp='',display='',weatherKey='';
      function get(key,def){try{return JSON.parse(localStorage.getItem(key))??def}catch(_){return def}}
      function put(key,obj){try{if(!game?.career)return false;localStorage.setItem(key,JSON.stringify(obj));return true}catch(_){saved=false;return false}}
      function loadWeather(d){
       weatherKey='yagobi.pixel-town.weather.'+uid;
       const x=d.career?get(weatherKey,{}):{};
       for(const [k,v] of Object.entries(prefs))settings[k]=Object.hasOwn(v,x?.[k])?x[k]:'auto'
      }
      function wipeWeather(){skyProbe=null;settings={};weatherKey='';display=skyStamp=''}
      function weatherMarkup(){return '<div aria-hidden="true" id="wtSky"></div><div id="wtAir" aria-hidden="true"></div><div id="yhighstreet" aria-hidden="true"></div><div id="wtRoute"><button type="button" data-pt="centre" id="ycenter">구단 본부</button><button type="button" data-pt="world" data-to="walk" id="wtWalk">마을 산책 ▶</button><button type="button" data-pt="world" data-to="climate" id="wtClimate" title="계절과 시간대 연출"></button></div>'}
      function ensureSky(){
       if(skyProbe)return;
       const probe=skyProbe=new Image();
       probe.onerror=()=>{if(root&&skyProbe===probe)fail()};
       probe.src='/pt-skylines.webp'
      }
      const bands=[0,20,40,60,80,100];
      function strip(i){
       const a=bands[i]+.45,b=bands[i+1]-.45;
       return '--sh:'+10000/(b-a)+'%;--sy:'+a/(100-(b-a))*100+'%;'
      }
      function thumb(k){
       const m=city.maps[k]||city.maps.hill;
       if(m[2]==null)return '<img alt="" src="/pt-'+m[1]+'.webp">';
       return '<i class="wt-skyline" style="'+strip(m[2])+'" aria-hidden="true"></i>'
      }
      function sky(h,k){
       const i=city.maps[k]?.[2];
       let item=h.querySelector('.wt-horizon');
       if(i==null){item?.remove();return}
       ensureSky();
       if(!item){item=document.createElement('i');item.className='wt-horizon wt-skyline';h.appendChild(item)}
       item.style.cssText=strip(i)
      }
      function season(d){
       let m=Number(dt(d.gameDate).slice(5,7));
       if(settings.season!=='auto')return settings.season;
       if(!m)return 'summer';
       if(settings.hemi==='south')m=(m+5)%12+1;
       return m===12||m<3?'winter':m<6?'spring':m<9?'summer':'fall'
      }
      const label=k=>city.maps[k]?.[0]||'도시';
      function weather(d){
       const map=city.value?.map||'hill',s=season(d);
       const hour=settings.hour==='auto'?(map==='metro'?'night':map==='mill'?'gold':'day'):settings.hour;
       const effect=settings.weather==='auto'?({winter:'snow',fall:'leaves',spring:'petals'}[s]||'clear'):settings.weather;
       return {map,s,hour,effect}
      }
      function climate(d){
       const {map,s,hour}=weather(d);
       const group=(k,n)=>'<div class="wt-option"><strong>'+n+'</strong><div>'+Object.entries(prefs[k]).map(([v,name])=>btn('sky:'+k+':'+v,name,v===settings[k]?'wt-on':'')).join('')+'</div></div>';
       return '<div class="wt-head"><span>SCENERY</span><h3>'+esc(label(map))+'의 '+seasons[s]+' · '+lights[hour]+'</h3><p>계절은 게임 날짜를 따릅니다. 비와 눈, 시간대는 마을에서만 보이는 연출이에요.</p></div>'+
        '<div id="wtWeatherView" data-s="'+s+'" data-time="'+hour+'"><img src="/pt-'+city.maps[map][1]+'.webp" alt=""><div></div></div>'+
        group('season','계절')+group('hemi','위치')+group('hour','빛')+group('weather','날씨')+group('move','효과')+
        '<div class="wt-row">'+btn('map','도시 바꾸기')+btn('sky:reset','기본값')+btn('exit','풍경 보기 ▶','wt-on')+'</div>'
      }
      function weatherChange(a){
       const [,key,v]=a.split(':');
       if(key==='reset')for(const k in prefs)settings[k]='auto';
       else if(Object.hasOwn(prefs,key)&&Object.hasOwn(prefs[key],v))settings[key]=v;
       put(weatherKey,settings);showWeather(game);paint('climate')
      }
      function hideWeather(){
       if(!root||display==='off')return;
       display='off';skyStamp='';
       by('wtAir').replaceChildren();by('wtAir').hidden=true;by('wtSky').hidden=true;by('wtRoute').hidden=true;
       delete root.dataset.time;delete root.dataset.season;
      }
      function weatherFX(h,effect,s,night,d){
       let parts='';
       const holiday=dt(d.gameDate).slice(5,7)==='12';
       if(night)for(const [x,y] of [[15,28],[35,25],[58,25]])parts+='<i class="wt-lamp" style="left:'+x+'%;top:'+y+'%"></i>';
       if(holiday)parts+='<i class="wt-lights"></i>';
       if(['snow','rain','petals','leaves'].includes(effect)){
        const count=effect==='rain'?64:effect==='snow'?48:24;
        for(let i=0;i<count;i++){
         const a=(i*73+7)%103,b=(i*41+19)%108;
         parts+='<i class="wt-dot" style="left:'+a+'%;top:'+b+'%;--speed:'+(effect==='rain'?1.5+i%4*.2:7+i%5)+'s;--offset:-'+(i*2.31%9).toFixed(2)+'s"></i>'
        }
       }
       h.dataset.fx=effect;h.dataset.anim=settings.move;h.innerHTML=parts;
      }
      function showWeather(d){
       const {map,s,hour,effect}=weather(d);
       const key=[map,s,hour,effect,settings.move,dt(d.gameDate).slice(5,7)].join('|');
       if(key===skyStamp)return;
       skyStamp=key;display='on';
       for(const id of ['wtAir','wtSky','wtRoute'])by(id).hidden=false;
       sky(by('wtSky'),map);
       root.dataset.time=hour;root.dataset.season=s;
       const desc=seasons[s]+' · '+lights[hour];
       set('wtClimate',desc+'  ▾');
       weatherFX(by('wtAir'),effect,s,hour==='night',d)
      }

      const roomsData=[
       ['서포터스 펍','펍 주인','fans','팬 광장','rival','라이벌 기록'],
       ['중앙역','역장','records','팀 기록 · 원정 티켓','matches','경기 일정'],
       ['구단 병원','팀 닥터','desk@check','스쿼드 점검','training','훈련장'],
       ['유소년 학교','유스 코치','youth','아카데미','squad@grow','성장 기록'],
       ['구단 상점','매장 직원','club@shirts','등번호 계보','cards','선수 앨범'],
       ['구단 박물관','학예사','trophy','명예의 전당','recap','시즌 리캡'],
       ['축구 방송국','진행자','predict','시즌 전망','lab','데이터 랩'],
       ['감독 자택','수석 코치','mcard','감독 카드','diary','다이어리'],
       ['재무 사무실','재무 담당자','market','시장 현황','desk@ledger','이적 장부']
      ];
      let roomIndex=-1,answer=0,shopArt=null;
      function shopStop(){shopArt=null;roomIndex=-1;answer=0}
      function district(i){
       if(!shopArt){const a=shopArt=new Image();a.onerror=()=>{if(shopArt===a&&root)fail()};a.src='/pt-shops.webp'}
       return '<i aria-hidden="true" class="wt-shop" style="--cx:'+(i%3*49.5+.5)+'%;--cy:'+(Math.floor(i/3)*49.5+.5)+'%"></i>'
      }
      const showCount=(v,n)=>int(v)==null?'미수신':fmt(v)+n;
      const score=g=>g&&g.gf!=null&&g.ga!=null?g.gf+'–'+g.ga:'—';
      const valid=g=>g?.opp&&g.gf!=null&&g.ga!=null;
      function details(i,d){
       const st=d.status||{},ma=d.market||{},y=d.youth||{},fans=d.fans||{},nx=arr(d.next),past=arr(d.recent).filter(valid),last=past[0];
       const a=arr(d.injuries).sort((a,b)=>(a.days??9999)-(b.days??9999)),train=nx.find(g=>g.home===false&&g.opp),names=arr(d.squad).filter(p=>p.name);
       const row=(n,v)=>[n,txt(v)||'—'];
       const fy=city.facility(d,'youth'),aw=city.history(d).wins;
       switch(i){
       case 0:{
        const run=past.slice(0,5),r=run.filter(g=>g.gf>g.ga).length;
        return [fans.label||'응원석',fans.text||'다음 경기 응원 준비 중이에요.',run.length?'최근 '+run.length+'경기에서 '+r+'승을 거뒀어요.':'첫 경기 소식을 기다리고 있어요.',
         row('팬 분위기',fans.label),row('응원석 화제',arr(fans.trends).slice(0,3).map(k=>'#'+k).join(' ')),row('직전 경기',last&&last.opp+'  '+score(last))]}
       case 1:{
        const prior=past.find(x=>x.home===false&&x.opp===train?.opp);
        return [train?.opp||'운행 안내',train?day(train.date)+'에 '+train.opp+' 원정이 있어요.':'다음 원정 일정이 확인되면 알려 드릴게요.',prior?'지난 원정 결과는 '+score(prior)+'였어요.':'기록실의 원정 티켓 여권에서 지난 방문을 볼 수 있어요.',
          ...nx.filter(x=>x.home===false).slice(0,3).map(v=>row(day(v.date),v.opp+' · '+(v.comp||'원정')))]}
       case 2:return [Array.isArray(d.injuries)?'부상 '+a.length+'명':'의무실',a.length?a[0].player+' 선수의 상태부터 확인해 보세요.':'전달된 부상 기록이 없어요.','복귀 기간은 FM에 표시된 예상치예요. 경기 출전 가능 여부는 선수 상태에서 확인해요.',...a.slice(0,4).map(p=>row(p.player,[p.what,p.duration].filter(Boolean).join(' · ')))];
       case 3:return ['아카데미',y.intakeDays===0?'오늘 새 기수가 들어왔어요!':int(y.intakeDays)>0?'새 기수를 만나기까지 '+y.intakeDays+'일 남았어요.':'유스 선수의 첫 출전을 함께 지켜봐요.',y.previewTitle||'선수 성장 기록에서 우리가 함께한 시간을 살펴봐요.',row('유소년 시설',fy.label||(fy.step?fy.step+'단계':'')),row('1군 데뷔',showCount(y.debuts,'명')),row('기록된 유망주',Array.isArray(y.players)?y.players.length+'명':'—')];
       case 4:{
        const lead=names.filter(n=>int(n.goals)>0).sort((a,b)=>b.goals-a.goals)[0],join=arr(ma.arrivals).filter(n=>n.player).sort((a,b)=>txt(b.date).localeCompare(txt(a.date)))[0];
        return [lead?.name||'구단 유니폼',lead?'이번 시즌 '+lead.goals+'골을 넣은 '+lead.name+' 선수의 유니폼을 걸어 뒀어요.':'우리 팀의 역대 등번호를 살펴보세요.',join?'가장 최근 영입 기록은 '+join.player+' 선수예요.':'카드 앨범에서 팀의 선수들을 모아 보세요.',row('주목할 등번호',lead?.number?'No. '+lead.number:'—'),row('최근 합류',join?.player),row('선수 명단',Array.isArray(d.squad)?names.length+'명':'—')]}
       case 5:return ['우승 기록 '+aw.length+'회',aw.length?aw[0].season+' 시즌의 '+aw[0].name+' 우승 기록이 있어요.':'첫 우승을 기다리며 자리를 비워 두었어요.','우리 팀에서 쌓인 우승 기록만 진열해요.',...aw.slice(0,4).map(w=>row(w.season,w.name))];
       case 6:return [nx[0]?.opp||'경기 브리핑',nx[0]?.opp?'다음 상대는 '+nx[0].opp+'입니다.':'예정된 다음 경기가 아직 없어요.',last?'직전 경기는 '+last.opp+'전 '+score(last)+'로 마쳤습니다.':'첫 경기 이후 결과를 전해 드릴게요.',row('리그 순위',showCount(st.position,'위')),row('승점',showCount(st.points,'점')),row('남은 리그 경기',showCount(st.remaining,'경기'))];
       case 7:return [d.level?.title||'감독의 하루',d.board?.overall?'이사회 평가가 도착했어요. 현재 평가는 ‘'+d.board.overall+'’입니다.':'여기에 이번 시즌의 생각을 남겨 보세요.',st.played!=null?'리그 '+st.played+'경기를 치렀어요. 다음 경기를 위해 기록을 돌아봐요.':'다이어리에 이번 시즌의 계획을 남겨 보세요.',row('시즌',d.season),row('리그',d.division),row('포메이션',d.formation)];
       default:return ['구단 회계',ma.transferBudget?'현재 이적 예산은 '+ma.transferBudget+'예요.':'이적 예산이 아직 전달되지 않았어요.',ma.wageLeft?'주급 여유분은 '+ma.wageLeft+'예요.':'이적 장부에서 우리 팀의 영입 기록을 살펴볼 수 있어요.',row('영입 지출',ma.paid),row('이적 수입',ma.received),row('주급 예산',ma.wageBudget)]
       }
      }
      function streets(d){
       if(roomIndex<0)return '<div class="wt-head wt-district"><h3>'+esc(label(city.value?.map))+' 산책</h3><small>건물을 골라 주민과 이야기하세요.</small></div><div class="wt-street">'+roomsData.map(([n],i)=>'<button type="button" data-w="visit:'+i+'">'+district(i)+'<span><b>'+n+'</b><small>'+esc(details(i,d)[0])+'</small></span></button>').join('')+'</div>';
       const i=roomIndex,[n,who,k,a,k2,b]=roomsData[i],facts=details(i,d);
       return '<div class="wt-room"><div class="wt-picture">'+district(i)+'<strong>'+esc(n)+'</strong></div><article><div class="wt-head"><span>'+esc(who)+'</span><h3>'+esc(facts[0])+'</h3></div><div class="wt-speech">'+esc(facts[answer+1])+'</div>'+
       facts.slice(3).map(([n,v])=>line(n,v)).join('')+'<div class="wt-row">'+btn('talk',answer?'처음 대화':'더 듣기 ▸')+btn('go:'+k2,b)+btn('go:'+k,a,'wt-on')+'</div>'+bonus(i,d)+'</article></div>'+
       '<div class="wt-row">'+btn('visit:'+(i+8)%9,'◀ 이전 건물')+btn('visit:-1','전체 건물')+btn('tab:route','노선도')+btn('visit:'+(i+1)%9,'다음 건물 ▶')+'</div>'
      }
      function bonus(i,d){return ({1:btn('tab:travel','원정 수첩 ▶')+btn('ticket:open','입장권 수첩 ▶'),3:btn('tab:youth','유스 앨범 ▶'),5:btn('tab:hero','명예의 거리 ▶')+btn('tab:annual','구단 연감 ▶'),7:btn('tab:post','시즌 우체국 ▶')+btn('tab:locker','기록 보관소 ▶')})[i]||''}
      function visit(a){
       if(a==='talk')answer=1-answer;
       else {roomIndex=Number(a.slice(6));answer=0}
       if(page!=='walk')page='walk';paint('walk')
      }

            let honoree='',reader=0,student=0,album=[],panel=[],memKey='',memo={},souvenir=null,fest=false,spot=0,seenEvent='',notices=[];
      function sticker(i){return '<i class="wt-gift" aria-hidden="true" style="--col:'+((i%3)*50)+'%;--row:'+(Math.floor(i/3)*50)+'%"></i>'}
      function identify(x){return x.id!=null?'id:'+x.id:'nm:'+txt(x.name)+'|'+(dt(x.joined)||txt(x.cohort))}
      const stripDate=g=>dt(g)?.replace(/-/g,'.');
      function memoryLoad(d){
       memKey='yagobi.pixel-town.stories.v1.'+uid;
       const v=d.career?get(memKey,{}):{};
       memo=v&&typeof v==='object'&&!Array.isArray(v)?v:{};
       if(dt(memo.date)>dt(d.gameDate))memo={};
       honoree=typeof memo.pin==='string'?memo.pin:'';
      }
      function memoryStop(){lifeId='';lifeTab='dates';lifeFrom='youth';honoree=memKey=seenEvent='';memo={};reader=student=spot=0;album=[];panel=[];notices=[];souvenir=null;fest=false}
      function takeCare(){
       if(souvenir)return;
       const probe=souvenir=new Image();probe.onerror=()=>{if(souvenir===probe&&root)fail()};probe.src='/pt-keepsakes.webp'
      }
      function getStudents(d){
       const y=d.youth||{},all=new Map();
       function add(r,base={}){
        if(!r?.name)return;
        const x={...base,...r,name:r.name,id:r.id??base.id,cohort:r.cohort||base.cohort};
        const k=identify(x),old=all.get(k)||{};
        if(!r.cohort&&old.cohort)x.cohort=old.cohort;
        all.set(k,{...old,...Object.fromEntries(Object.entries(x).filter(([,v])=>v!=null&&v!==''))})
       }
       for(const c of arr(y.cohorts))if(!c.guess)for(const u of arr(c.members))add(u,{cohort:c.season});
       for(const t of arr(y.alumni))add(t);
       for(const z of arr(y.players))if(z.track||z.cohort)add(z.track||z,{...z,name:z.name,cohort:z.cohort});
       return [...all.values()].sort((a,b)=>txt(b.cohort).localeCompare(txt(a.cohort))||a.name.localeCompare(b.name));
      }
      function reach(x){
       if(x.goals>=150||x.apps>=300)return '동상';
       if(x.goals>=50||x.apps>=100)return '벽화';
       return '선수 명판'
      }
      function recent(d,date,n=7){
       if(!dt(d.gameDate)||!dt(date))return false;
       const days=(Date.parse(dt(d.gameDate))-Date.parse(dt(date)))/86400000;
       return days>=0&&days<n;
      }
      function pulse(d){
       const out=[],next=d.next?.[0],g=arr(d.recent).find(valid),campus=city.value;
       const add=(icon,n,v,k)=>out.push({icon,n,v,k});
       if(campus?.wins?.some(w=>w.season===d.season))add(4,'우승을 축하해요',campus.wins.filter(w=>w.season===d.season).map(w=>w.name).join(' · '),'party');
       for(const [j,name] of [['training','훈련장'],['youth','유소년 시설']])if(by('ptSite-'+j).classList.contains('up'))add(3,name+' 개선',campus[j].label||campus[j].step+'단계','go:'+j);
       const flash=flashback(d);if(flash)out.push(flash);
       if(d.youth?.intakeDays===0)add(7,'유스 입단일','새 기수가 도착했어요.','tab:youth');
       if(next?.opp&&dt(d.gameDate)&&dt(next.date)===dt(d.gameDate)&&next.home===false)add(0,'오늘 원정 출발',next.opp+' · '+(next.comp||'원정'),'visit:1');
       const rivals=[...arr(d.rivalsFierce),...arr(d.rivals)];
       if(g&&+g.gf>+g.ga&&recent(d,g.date)&&rivals.some(k=>clean(k)===clean(g.opp)))add(5,'더비 승리',g.opp+'  '+score(g),'visit:0');
       const arrival=arr(d.market?.arrivals).filter(x=>x.player&&recent(d,x.date)).sort((a,b)=>txt(b.date).localeCompare(txt(a.date)))[0];
       if(arrival)add(6,'새 유니폼이 도착했어요',arrival.player+' · '+day(arrival.date),'visit:4');
       const youth=album.find(x=>recent(d,x.firstGoal)||recent(d,x.firstApp));
       if(youth)add(7,recent(d,youth.firstGoal)?'첫 골 기념구':'1군 데뷔',youth.name,'young:'+album.indexOf(youth));
       if(+d.status?.winRun>=3)add(5,'응원 열기',int(d.status.winRun)+'연승','visit:0');
       const fav=panel.find(x=>identify(x)===honoree)||panel.find(x=>reach(x)!=='선수 명판');
       if(fav)add(reach(fav)==='동상'?2:6,fav.name+' · '+reach(fav),fmt(fav.apps)+'경기  '+fmt(fav.goals)+'골','hero:'+panel.indexOf(fav));
       if(!out.length)add(1,'동네 고양이',next?.opp?'다음 상대 · '+next.opp:'마을 산책을 떠나요','tab:walk');
       return out;
      }
      function badgeEvents(){
       const b=by('wtEvents');if(!b)return;
       b.hidden=busy;
       if(busy||!notices.length)return;
       takeCare();
       const v=notices[spot%notices.length];
       const sig=[v.icon,v.n,v.v,notices.length].join('~');
       if(sig!==seenEvent){
        seenEvent=sig;
        b.title=v.n+' · '+v.v;
        b.innerHTML=sticker(v.icon)+'<span><strong>'+esc(v.n)+'</strong><small>'+esc(v.v)+'</small></span>'+ (notices.length>1?'<em>+'+(notices.length-1)+'</em>':'')
       }
      }
      function prepare(d){
       panel=arr(d.legends).filter(x=>x.name&&int(x.apps)>0).sort((a,b)=>b.goals-a.goals||b.apps-a.apps);
       reader=Math.max(0,panel.findIndex(x=>identify(x)===honoree));
       album=getStudents(d);
       student=Math.max(0,album.findIndex(x=>identify(x)===memo.follow));
       notices=pulse(d);spot=Math.max(0,notices.findIndex(n=>n.k==='hero:'+reader&&honoree));badgeEvents();
      }
      function cardPerson(x,i,young){
       const year=young?(x.cohort||'기수 미확인'):(x.first||'')+(x.last&&x.last!==x.first?' – '+x.last:'');
       const badge=young?'유소년 학교':reach(x);
       const name=arr(game.squad).find(y=>x.id!=null&&String(y.id)===String(x.id))||x;
       return '<div class="wt-photo" data-type="'+badge+'" data-person="'+i+'">'+places.portrait(name)+'<b>'+esc(x.name)+'</b><small>'+esc(year)+'</small><strong>'+esc(badge)+'</strong></div>'
      }
      function gallery(young,d){
       const list=young?album:panel;
       let index=young?student:reader;
       if(!list[index])index=0;
       const x=list[index],tag=young?'young':'hero';
       const title=young?'유스 졸업앨범':'명예의 거리';
       if(!x)return '<h3>'+title+'</h3><p class="wt-tip">아직 이 구단에서 전달된 '+(young?'유스 이력':'통산 선수 기록')+'이 없어요.</p>'+btn('go:'+(young?'youth':'trophy'),young?'아카데미':'명예의 전당');
       const fav=young?memo.follow:honoree;
       let lines='';
       if(young){
        const entries=[['joined','입단'],['firstApp','1군 데뷔'],['firstStart','첫 선발'],['firstGoal','첫 골'],['firstAssist','첫 도움'],['hattrick','첫 해트트릭'],['captain','첫 주장'],['intDebut','국가대표 데뷔'],['left','팀을 떠난 날'],['returned','복귀']].filter(([k])=>dt(x[k])&&dt(x[k])<=dt(d.gameDate)).sort(([a],[b])=>dt(x[a]).localeCompare(dt(x[b])));
        lines=entries.map(([k,n])=>line(n,day(x[k]))).join('')||'<p>아직 날짜가 남은 이정표가 없어요.</p>';
        if(x.leftTo&&dt(x.left)&&dt(x.left)<=dt(d.gameDate))lines+=line('이적한 구단',x.leftTo);
        if(x.loanClub)lines+=line('임대 구단',x.loanClub);
       }else{
        lines=arr(x.list).map(z=>line(z.s,fmt(z.a)+'경기　'+fmt(z.g)+'골　'+fmt(z.x)+'도움')).join('');
        lines+='<p class="wt-tip">야고비가 기록한 100경기 또는 50골부터 벽화, 300경기 또는 150골부터 동상을 기념관에 전시해요.</p>'
       }
       const listbox='<div class="wt-names">'+list.map((r,i)=>btn(tag+':'+i,(identify(r)===fav?'★ ':'')+r.name+(young?'　'+(r.cohort||''):'　'+showCount(r.apps,'경기')),i===index?'wt-on':'')).join('')+'</div>';
       const studentCard=young?x:playerPair(x,album);
       const number=(r,k)=>showCount(r[k],k==='apps'?'경기':k==='goals'?'골':'도움');
       return '<div class="wt-district"><h3>'+title+'</h3><small>'+list.length+'명 · 야고비 기록 기준</small></div><div class="wt-gal">'+listbox+
        '<div>'+cardPerson(x,index,young)+'<div class="wt-decor">'+sticker(young?7:reach(x)==='동상'?2:6)+'</div></div><article>'+
        '<div class="wt-grid">'+stat('출전',number(x,'apps'))+stat('득점',number(x,'goals'))+stat('도움',number(x,'assists'))+'</div>'+lines+
        '<div class="wt-row">'+btn('pin:'+(young?'y':'p'),identify(x)===fav?'★ 선택 해제':young?'☆ 성장 지켜보기':'☆ 홈에 명판 걸기','wt-on')+(studentCard?btn('life:'+album.indexOf(studentCard),'성장 앨범 ▶'):'')+btn('go:'+(young?'youth':'trophy'),young?'아카데미':'명예의 전당')+'</div></article></div>';
      }
      function events(d){
       return '<div class="wt-district"><h3>광장 소식</h3><small>'+esc(day(d.gameDate))+'</small></div><div class="wt-posts">'+notices.map((r,i)=>'<button data-w="bulletin:'+i+'" type="button">'+sticker(r.icon)+'<span><strong>'+esc(r.n)+'</strong><small>'+esc(r.v)+'</small></span><b>▶</b></button>').join('')+'</div><div class="wt-row">'+btn('cycle','다음 소식을 홈에')+btn('go:stand','가판대 열기')+'</div>'
      }
      function decorate(k){
       if(k!=='hero'&&k!=='youth'&&k!=='life')return;
       const name=host.querySelector('.wt-names .wt-on');if(name)name.parentNode.scrollTop=Math.max(0,name.offsetTop-name.parentNode.offsetTop-40);
       host.querySelectorAll('[data-person] .initials').forEach(n=>places.stamp(n))
      }
      function memories(a){
       const [key,arg]=a.split(':');
       if(key==='hero'){reader=+arg;paint('hero')}
       if(key==='young'){student=+arg;paint('youth')}
       if(key==='bulletin'&&notices[+arg])action(notices[+arg].k);
       if(key==='cycle'){spot=(spot+1)%notices.length;badgeEvents();close(true)}
       if(key==='pin'){
        const y=arg==='y',f=y?'follow':'pin',id=identify(y?album[student]:panel[reader]);
        memo[f]=memo[f]===id?'':id;memo.date=dt(game.gameDate);honoree=memo.pin||'';
        put(memKey,memo);notices=pulse(game);spot=y?0:Math.max(0,notices.findIndex(n=>n.k==='hero:'+reader));badgeEvents();paint(page)
       }
       if(key==='party'&&city.value?.wins.some(w=>w.season===game.season)){
        close();festival();
       }
      }
      function stopFest(){by('wtParade')?.remove();fest=false}
      function festival(){
       stopFest();fest=true;
       const n=document.createElement('div');n.id='wtParade';
       n.dataset.anim=settings.move;
       n.innerHTML='<div>'+sticker(0)+sticker(5)+'</div><button type="button" data-pt="endfest">★ '+esc(game.season)+' 우승 축하　×</button>';
       by('pt').appendChild(n)
      }

      // Store compact visual facts, never screenshots, portraits or full game data.
      let decades=[],chronKey='',compare=[],pair=[],lastRecord='',replay=false,zone=0,streetProbe=null;
      let yearRaw=null,yearLock=false;
      function chronLoad(d){
       chronKey='yagobi.pixel-town.years.v1.'+uid;
       yearRaw=null;yearLock=false;
       let rows=[];
       if(d.career&&d.club)try{
        yearRaw=localStorage.getItem(chronKey);
        if(yearRaw!==null)rows=JSON.parse(yearRaw)
       }catch(_){yearLock=true}
       const seen=new Set(),dups=new Set();
       const valid=arr(rows).filter(r=>{
        if(typeof r.season!=='string'||!r.season.trim()||r.club!==d.club||r.career&&r.career!==d.career||
           !bookDay(r.date)||bookDay(r.date)!==r.date||typeof r.map!=='string'||!Object.hasOwn(city.maps,r.map)||
           ['division','stadium','caption','col'].some(k=>r[k]!=null&&typeof r[k]!=='string')||
           ['avg','cap','train','kids','ratio','stars','trophies','pos','points'].some(k=>r[k]!=null&&!Number.isSafeInteger(r[k]))||
           ![1,2,3,4].includes(r.lv)||!['small','standard','large'].includes(r.park))return false;
        if(seen.has(r.season))dups.add(r.season);
        seen.add(r.season);return true
       });
       decades=valid.filter(x=>!dups.has(x.season)).sort((a,b)=>a.date.localeCompare(b.date)).slice(-50);
       if(!Array.isArray(rows)||decades.length!==rows.length)yearLock=true;
       replay=!!(decades.length&&decades.at(-1).date>bookDay(d.gameDate))
      }
      function saveYears(rows){
       if(yearLock)return;
       try{
        if(localStorage.getItem(chronKey)!==yearRaw){yearLock=true;return}
        const raw=JSON.stringify(rows);
        if(raw!==yearRaw)localStorage.setItem(chronKey,raw);
        yearRaw=raw;decades=rows
       }catch(_){yearLock=true;saved=false}
      }
      function chronStop(){yearRaw=null;yearLock=false;ground=-1;decades=[];compare=[];pair=[];lastRecord=chronKey='';replay=false;streetProbe=null;zone=0}
      function record(d,v){
       if(!d.career||!d.club||!d.season||!bookDay(d.gameDate)||d.archive||busy||!v||yearLock)return;
       replay=!!(decades.length&&decades.at(-1).date>dt(d.gameDate));
       if(replay)return;
       const pos=arr(d.table).find(x=>yes(x.mine))?.pos??d.status?.position;
       const row={club:d.club,season:String(d.season),date:dt(d.gameDate),division:d.division||'',map:v.map,lv:v.lv,park:v.park,stadium:v.stadium,cap:v.cap,avg:v.avg,ratio:v.ratio,stars:v.stars,trophies:v.wins.length,train:v.training.step||null,kids:v.youth.step||null,pos:int(pos),points:int(d.status?.points),col:root.style.getPropertyValue('--shirt'),complete:yes(d.seasonComplete)};
       const key=JSON.stringify(row);if(key===lastRecord)return;lastRecord=key;
       const i=decades.findIndex(x=>x.season===row.season),old=decades[i];
       if(old?.complete&&!row.complete)return;
       if(old?.caption)row.caption=old.caption;
       const next=decades.slice();
       if(old)next[i]=row;else next.push(row);
       saveYears(next.slice(-50))
      }
      function previousLines(d){
       const all=new Map(),firstYear=Number(String(d.season||'').slice(0,4));
       for(const row of arr(d.seasonLines)){
        const yy=Number(String(row.season).slice(0,4));
        if(!d.club||row.club!==d.club||!row.season||yes(row.current)||!(yy>1800&&yy<firstYear&&yy<=Number(dt(d.gameDate).slice(0,4))))continue;
        all.set(row.season,all.has(row.season)?null:row);
       }
       return [...all.values()].filter(Boolean)
      }
      function getYears(d){
       const list=decades.filter(x=>x.date<=bookDay(d.gameDate)).map(x=>({...x}));
       for(const row of previousLines(d)){
        const entry=list.find(x=>x.season===row.season);
        if(entry){
         if(!entry.complete&&(!entry.division||!row.division||entry.division===row.division)&&int(row.pos)>0&&int(row.played)>0){
          entry.final={pos:int(row.pos),points:int(row.points)}
         }
         continue;
        }
        list.push({season:row.season,pos:int(row.pos),points:int(row.points),avg:int(row.crowd),division:row.division,prior:true});
       }
       return list.sort((x,y)=>String(x.season).localeCompare(String(y.season),undefined,{numeric:true}))
      }
      // Share the same snapshot across the annual, side-by-side and interactive views.
      function landmarks(x){
       return [1,2,3].filter(n=>x.lv>n||n===3&&int(x.trophies)>0).map(n=>'<i class="wt-monument m'+n+(n===3&&!int(x.trophies)?' locked':'')+'" aria-hidden="true"></i>').join('')+
         [x.train,x.kids].map((s,i)=>[1,2,3,4].includes(s)?'<i aria-hidden="true" class="wt-campus c'+i+'" style="--step:'+((s-1)*100/3)+'%"></i>':'').join('')
      }
      let glassOn=false,split=50;
      function overlayYears(a,b){
       const cut=(x,i)=>'<div class="wt-print" data-print="'+i+'"><img alt="'+esc(x.season+' '+label(x.map))+'" src="/pt-'+city.maps[x.map][1]+'.webp">'+landmarks(x)+'</div>';
       const name=x=>'<span><b>'+esc(x.season)+'</b>　'+esc(label(x.map))+'　Lv.'+int(x.lv)+'</span>';
       const statPair=(k,title,suffix='')=>{
        const av=int(a[k]),bv=int(b[k]);if(av===null&&bv===null)return '';
        const valid=av!==null&&bv!==null;
        const mark=valid&&av!==bv?(av<bv?'up':'down'):'';
        const fmtit=v=>v===null?'미확인':fmt(v)+suffix;
        return '<div class="wt-vs '+mark+'"><small>'+title+'</small><p><span>'+fmtit(av)+'</span><i>→</i><b>'+fmtit(bv)+'</b></p></div>'
       };
       const hint='두 시즌 사이의 선을 좌우로 움직여 보세요.';
       const facts=[['cap','경기장 수용 인원','명'],['avg','평균 관중','명'],['train','1군 훈련장','단계'],['kids','유소년 아카데미','단계'],['trophies','누적 우승','회']].map(x=>statPair(...x)).join('');
       return '<div class="wt-district"><h3>마을의 변천사</h3><small>'+hint+'</small></div>'+
        '<div class="wt-glass"><section><div class="wt-ends">'+name(a)+name(b)+'</div>'+
        '<div id="wtWipe" style="--cut:'+split+'%">'+cut(b,1)+cut(a,0)+'<i class="wt-edge" aria-hidden="true"></i>'+
        '<input type="range" id="wtHandle" min="0" max="100" step="1" value="'+split+'" aria-label="왼쪽 시즌이 차지하는 비율"></div>'+
        '<div class="wt-ends wt-controls">'+btn('reveal:100','◀ '+a.season)+btn('reveal:50','반씩 보기')+btn('reveal:0',b.season+' ▶')+'</div></section>'+
        '<aside><h4>두 시즌의 차이</h4>'+facts+'</aside></div>'+
        '<div class="wt-row">'+btn('glass','◀ 시즌 선택')+btn('swap','앞뒤 바꾸기')+'<strong>'+esc(a.division||'미확인')+' → '+esc(b.division||'미확인')+'</strong></div>'
      }
      function updateCut(n){
       const input=by('wtHandle'),box=by('wtWipe');if(!box||!input)return;
       split=Math.min(100,Math.max(0,Math.round(n)));
       input.value=split;
       input.setAttribute('aria-valuetext','왼쪽 '+split+'%, 오른쪽 '+(100-split)+'%');
       box.style.setProperty('--cut',split+'%');
       box.toggleAttribute('data-edge',split===0||split===100);
       host.querySelectorAll('.wt-controls button').forEach(b=>{const active=b.dataset.w==='reveal:'+split;b.setAttribute('aria-pressed',String(active));b.classList.toggle('wt-on',active)})
      }
      // Changing the range only updates the clipping boundary. No rebuilding or decoding.
      function wireCut(){
       const input=by('wtHandle');
       if(!input)return;
       input.oninput=()=>updateCut(+input.value);updateCut(split)
      }
      function frame(x,slot){
       if(!x)return '';
       const options=compare.map((v,i)=>'<option value="'+i+'" '+(v===x?'selected':'')+'>'+esc(v.season)+(v.prior?' · 기록만':'')+'</option>').join('');
       const pic=x.prior?'<div class="wt-empty">'+sticker(8)+'<span>마을 기록을 시작하기 전이에요.</span></div>':
       '<div class="wt-print" data-print="'+slot+'"><img src="/pt-'+city.maps[x.map][1]+'.webp" alt="'+esc(label(x.map))+'"><b>Lv.'+x.lv+' · '+esc(label(x.map))+'</b>'+
       landmarks(x)+'</div>';
       return '<section class="wt-frame"><div class="wt-year"><select aria-label="'+(slot?'오른쪽':'왼쪽')+' 시즌" data-year="'+slot+'">'+options+'</select><small>'+esc(x.prior?'시즌 기록':day(x.date)+(x.complete?' · 결산':''))+'</small></div>'+pic+
        '<p>'+esc(x.division||'리그 미확인')+'　'+esc(showCount(x.pos,'위'))+' · '+esc(showCount(x.points,'점'))+'</p>'+
        (x.final?line('시즌 최종 기록',fmt(x.final.pos)+'위'+(x.final.points!=null?' · '+fmt(x.final.points)+'점':'')):'')+line('구장',x.stadium)+line('평균 관중 / 수용 인원',fmt(x.avg)+' / '+fmt(x.cap))+line('훈련장 / 아카데미',showCount(x.train,'단계')+' / '+showCount(x.kids,'단계'))+line('누적 우승',showCount(x.trophies,'회'))+(x.caption?'<p class="wt-note">'+esc(x.caption)+'</p>':'')+'</section>'
      }
      // Read only the selected club's dated snapshots, not the undated season lines.
      let ground=-1;
      const seats=(n,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=1e9?n:null;
      function gates(d){
       const now=bookDay(d.gameDate);
       if(!now||busy||!d.club||!d.career||d.archive)return [];
       return decades.filter(x=>x.date<=now).map(x=>{
        const avg=seats(x.avg),cap=seats(x.cap,1);
        const rate=cap&&avg!=null&&avg<=cap?Math.round(1000*avg/cap):null;
        return {...x,avg,cap,rate}
       })
      }
      function groundPage(d){
       const rows=gates(d),a=rows[0],end=rows.length-1;
       if(!a)return btn('tab:years','타임머신으로');
       if(!rows[ground])ground=end;
       const x=rows[ground],top=Math.max(1,...rows.flatMap(v=>[v.avg,v.cap]));
       const unit=Math.max(2,2*10**(Math.floor(Math.log10(top))-2)),max=Math.ceil(top/unit)*unit;
       const peak=rows.reduce((p,v,i)=>v.avg!=null&&(p<0||v.avg>=rows[p].avg)?i:p,-1);
       const val=(v,k)=>v==null?'—':k==='rate'?(v/10).toFixed(1)+'%':fmt(v)+'명';
       const metric=(k,title)=>{
        const t=x[k],diff=t!=null&&a[k]!=null?t-a[k]:null;
        const delta=diff==null?'비교 불가':diff===0?'변화 없음':(diff>0?'+':'')+(k==='rate'?(diff/10).toFixed(1)+'%p':fmt(diff)+'명');
        return '<div class="wt-stat"><small>'+title+'</small><b>'+val(t,k)+'</b>첫 기록 '+val(a[k],k)+'　'+delta+'</div>'
       };
       const bars=rows.map((v,i)=>{
        const desc=esc(v.season+' · 평균 관중 '+val(v.avg)+' · 수용 인원 '+val(v.cap));
        const year=i%Math.ceil(rows.length/10)===0?esc(v.season.slice(0,4)):'';
        return '<button type="button" data-w="gate:'+i+'" aria-pressed="'+(i===ground)+'" tabindex="'+(i===ground?0:-1)+'" title="'+desc+'" aria-label="'+desc+'">'+
          [v.avg,v.cap].map(t=>'<i style="height:'+((t||0)/max*100)+'%">'+(t==null?'—':t===0?'0':'')+'</i>').join('')+'<small>'+year+'</small></button>'
       }).join('');
       const info=r=>esc([r.season,r.division,r.stadium].filter(Boolean).join(' · '));
       const facility=r=>[r.train,r.kids].map(v=>[1,2,3,4].includes(v)?v+'단계':'—').join(' / ');
       return '<section id="wtGround"><div class="wt-year"><h3>구장 일지</h3><small>'+rows.length+'개 시즌 · 기록일 순</small>'+
        '<select id="wtGatePick" aria-label="기록 시즌">'+rows.map((r,i)=>'<option value="'+i+'" '+(ground===i?'selected':'')+'>'+esc(r.season)+'</option>').join('')+'</select>'+
        btn('gate:0','처음')+btn('gate:'+end,'최근')+btn('tab:years','◀ 타임머신')+'</div>'+
        '<div class="ga-chart"><div><b>▮ 평균 관중</b>　<span>▮ 수용 인원</span>'+(peak<0?'':btn('gate:'+peak,'최고 평균 관중　'+rows[peak].season+' · '+val(rows[peak].avg,'avg')+' ↗'))+'</div>'+
        '<div class="ga-bars"><div class="ga-axis" aria-hidden="true"><span>'+fmt(max)+'</span><span>'+fmt(max/2)+'</span><span>0</span></div>'+bars+'</div></div>'+
        '<div aria-live="polite"><div class="wt-grid">'+metric('avg','평균 관중')+metric('cap','수용 인원')+metric('rate','수용 인원 대비 평균 관중')+'</div>'+
        '<div class="ga-table"><small>기록일</small><small>시즌 · 리그 · 구장</small><small>훈련장 / 아카데미</small>'+
        [a,x].map((r,i)=>'<span>'+(i?'선택':'최초')+'　'+day(r.date)+'</span><strong>'+info(r)+'</strong><span>'+facility(r)+'</span>').join('')+'</div></div>'+
        '<div class="wt-row"><small>'+(x.avg!=null&&x.cap&&x.avg>x.cap?'관중이 수용 인원보다 많아 비율을 생략했어요.':'시즌별 마지막 기록 · 미확인은 — · 막대는 0명부터')+'</small>'+
        (ground?btn('gateGlass','첫 기록과 겹쳐 보기 ▶','wt-on'):'')+'</div></section>'
      }
      function gatePost(){
       const pick=by('wtGatePick');
       if(!pick)return;
       pick.onchange=()=>selectGate(+pick.value,'#wtGatePick');
       const active=host.querySelector('.ga-bars [aria-pressed=true]');
       active.onkeydown=e=>{
        const i=({ArrowLeft:ground-1,ArrowRight:ground+1,Home:0,End:pick.length-1})[e.key];
        if(!Number.isInteger(i))return;
        e.preventDefault();selectGate(Math.min(pick.length-1,Math.max(0,i)))
       }
      }
      function selectGate(i,focus='.ga-bars [aria-pressed=true]'){
       ground=i;paint('ground');host.querySelector(focus)?.focus({preventScroll:true})
      }
      function timeline(d){
       compare=getYears(d);
       if(!compare.length&&yearLock)return '<h3>시즌 타임머신</h3><p>저장된 기록을 확인할 수 없어 원본을 유지했어요.</p>';
       if(!compare.length)return '<h3>시즌 타임머신</h3><p class="wt-tip">커리어와 구단, 시즌, 게임 날짜가 확인되면 이 기기에 시즌별 풍경을 기록해요.</p>';
       if(!pair.length||pair[0]===pair[1]||!compare[pair[0]]||!compare[pair[1]]){
        const start=Math.max(0,compare.findIndex(x=>!x.prior));
        pair=[start===compare.length-1?0:start,compare.length-1];
       }
       const a=compare[pair[0]],b=compare[pair[1]];
       const canSlide=a!==b&&!a.prior&&!b.prior;
       if(canSlide&&glassOn)return overlayYears(a,b);
       glassOn=false;
       const delta=(k,n)=>{if(int(a[k])==null||int(b[k])==null)return '';const x=b[k]-a[k];return n+' '+(x>0?'+':'')+fmt(x)};
       const change=[delta('avg','관중'),delta('points','승점'),delta('trophies','우승')].filter(Boolean).join('　·　');
       const guide=yearLock?'기록이 손상됐거나 다른 창에서 바뀌어 읽기만 가능해요.':replay?'이전 날짜를 열어 이후 기록은 숨겼어요. 비교 기록은 덮어쓰지 않아요.':compare.length===1&&b.prior?'지난 시즌의 통계를 확인했어요.':compare.length===1?'첫 풍경을 기록했어요. 다음 시즌을 만나면 두 장을 비교할 수 있어요.':'마지막으로 확인한 각 시즌의 풍경입니다. 선택한 오른쪽 시즌과 왼쪽 시즌의 차이를 표시해요.';
       const active=!yearLock&&!replay&&!b.prior&&!d.archive&&d.career;
       return '<div class="wt-district"><h3>시즌 타임머신</h3><small>'+esc(guide)+'</small>'+(gates(d).length>1?btn('gates','구장 일지','wt-on'):'')+(canSlide?btn('glass','겹쳐 보기 ◀▶'):'')+'</div>'+
       '<div class="wt-pair">'+(a===b?'':frame(a,0))+frame(b,1)+'</div>'+
       '<div class="wt-row"><strong>'+esc(a===b?'한 시즌 보기':change)+'</strong>'+(compare.length>1?btn('swap','앞뒤 바꾸기')+btn('resetpair','처음과 최근'):'')+'</div>'+
       (active?'<div class="wt-row wt-save"><input aria-label="이 시즌의 한 줄" placeholder="기억하고 싶은 순간을 남겨 보세요" maxlength="70" value="'+esc(b.caption||'')+'">'+btn('caption','이 시즌에 저장','wt-on')+'</div>':'')+
       '<p class="wt-tip">'+(saved?'각 시즌의 최근 모습만 남겨요. 이전 시즌에 시설 기록이 없으면 표의 수치만 보여요.':'기기 저장에 실패했어요. 현재 창에서만 볼 수 있어요.')+'</p>';
      }
      function makePrint(el,x){
       sky(el,x.map);
       const img=el.querySelector('img'),plate=x.park==='standard'?null:new Image();
       const render=()=>{
        if(!el.isConnected||!img.naturalWidth||plate&&!plate.naturalWidth||el.querySelector('canvas'))return;
        try{
         let town=venue(img,plate,x.park,int(x.ratio));
         if(!/브래드포드|bradford/i.test(x.club)&&/^#[0-9a-f]{6}$/i.test(x.col))town=uniform(town,'town-day',0,x.col);
         el.appendChild(town)
        }catch(_){}
       };
       if(plate){plate.onload=render;plate.src='/pt-'+x.park+'.webp'}
       img.onload=render;render()
      }
      function timePost(){wireCut();
       host.querySelectorAll('[data-print]').forEach(el=>makePrint(el,compare[pair[+el.dataset.print]]));
       host.querySelectorAll('[data-year]').forEach(el=>el.onchange=()=>{
        const s=+el.dataset.year,idx=+el.value;
        if(idx===pair[1-s])pair[1-s]=pair[s];pair[s]=idx;paint('years')
       })
      }
      function chronAction(a){
       if(a==='gates'){
        const input=host.querySelector('.wt-save input');
        if(input&&input.value!==input.defaultValue){input.focus();input.setCustomValidity('작성한 한 줄을 저장하거나 원래대로 돌려주세요.');input.reportValidity();input.oninput=()=>input.setCustomValidity('');return}
        selectGate(-1);return
       }
       if(a.startsWith('gate:')){selectGate(+a.slice(5));return}
       if(a==='gateGlass'){
        const all=gates(game);
        compare=getYears(game);
        pair=[all[0],all[ground]].map(x=>compare.findIndex(c=>!c.prior&&c.season===x?.season));
        glassOn=pair[0]>=0&&pair[1]>=0;split=50;paint('years');by('wtHandle')?.focus({preventScroll:true});return
       }
       if(a==='glass'){glassOn=!glassOn;split=50;paint('years');by('wtHandle')?.focus({preventScroll:true});return}
       if(a.startsWith('reveal:')){updateCut(+a.slice(7));return}
       if(a==='swap'){pair.reverse();paint('years')}
       if(a==='resetpair'){pair=[];paint('years')}
       if(a==='caption'){
        const x=compare[pair[1]],r=decades.find(e=>e.season===x?.season);
        if(r&&!yearLock&&!replay&&!game.archive&&game.career){
         const caption=txt(host.querySelector('.wt-save input')?.value).slice(0,70);
         saveYears(decades.map(item=>item===r?{...item,caption}:item));paint('years')
        }
       }
       if(a.startsWith('zone:')){zone=+a.slice(5);paint('route')}
      }
      // Read the existing season forecast and pledge verdict only on demand. No awards or writes to the host.
      function forecast(d){
       let capsule=null,goals=null;
       try{
        const c=Y.capsuleKept?.(d);
        if(c?.y===d.season&&c.picks?.club===d.club&&c.lockedAt&&(!dt(c.lockedAt)||dt(c.lockedAt)<=dt(d.gameDate)))capsule=c;
        if(Y.careerKey)goals=get(Y.careerKey(d,'pledge'),null);
       }catch(_){}
       const verdict=arr(goals?.hist).find(x=>x.club===d.club&&x.season===d.season&&!x.left&&int(x.of)>0);
       const cur=goals?.cur;
       return {pick:int(capsule?.picks?.rank)>0?int(capsule.picks.rank):null,hit:yes(d.seasonComplete)&&int(capsule?.result?.total)>0?fmt(capsule.result.hit)+' / '+fmt(capsule.result.total):'',
        pledge:yes(d.seasonComplete)&&verdict?fmt(verdict.got)+' / '+fmt(verdict.of)+' 달성':cur?.club===d.club&&cur.season===d.season&&arr(cur.list).length?arr(cur.list).length+'개 등록':''}
      }
      const boxKey=()=>'yagobi.pixel-town.post.v1.'+uid;
      const letters=d=>d.career?arr(get(boxKey(),[])).filter(x=>x.club===d.club&&dt(x.date)&&typeof x.season==='string'&&typeof x.body==='string').slice(-50):[];
      function canSend(d){
       return !!(d.career&&d.club&&d.season&&dt(d.gameDate)&&!busy&&!d.archive&&!yes(d.seasonComplete)&&!replay&&d.phase!=='review'&&!letters(d).some(x=>x.season===d.season||x.date>dt(d.gameDate)));
      }
      function readLetter(x,d,lines){
       const now=x.season===d.season;
       const row=lines.find(v=>v.season===x.season&&int(v.played)>0&&int(v.pos)>0);
       const old=decades.find(v=>v.season===x.season&&v.date<=dt(d.gameDate)&&v.complete);
       const done=now?yes(d.seasonComplete):!!(row||old);
       const finalPos=now?(arr(d.table).find(t=>yes(t.mine))?.pos??d.status?.position):row?.pos??old?.pos;
       const result=done&&int(finalPos)>0?fmt(finalPos)+'위':'기록 대기';
       const rank=int(x.pick)>0?'예상 '+fmt(x.pick)+'위　→　':'';
       return '<section class="wt-letter'+(done?' open':'')+'"><div class="wt-stamp" aria-hidden="true"><i></i></div><div><b>'+esc(x.season)+'　·　'+esc(day(x.date))+' 발송</b>'+
        (done?'<blockquote>'+esc(x.body)+'</blockquote><strong>'+esc(rank)+'최종 '+result+'</strong>':'<p>봉인 중　·　같은 구단의 시즌 결산이 확인되면 편지가 열려요.</p>')+'</div></section>';
      }
      function postbox(d){
       const lines=previousLines(d),have=letters(d), rows=have.filter(x=>x.date<=dt(d.gameDate)).reverse();
       const fresh=canSend(d),v=forecast(d);
       const guide=!d.career||!d.club||!d.season||!dt(d.gameDate)?'커리어와 시즌, 게임 날짜 확인 대기':replay?'이전 날짜에는 이후의 편지를 숨겨요.':fresh?'이번 시즌이 끝날 때 읽을 편지를 한 통 남겨 보세요.':'시즌마다 한 통씩, 이 기기에 최근 50통을 보관해요.';
       return '<div class="wt-district"><h3>시즌 우체국</h3><small>'+esc(guide)+'</small></div>'+
        (!replay&&d.career?'<div class="wt-grid">'+stat('시즌 전 순위 예상',v.pick?fmt(v.pick)+'위':'저장된 예상 없음')+stat('타임캡슐 적중',v.hit||'결과 대기')+stat('감독 공약',v.pledge||'기록 대기')+'</div>':'')+
        (fresh?'<section class="wt-write"><label for="wtLetter">시즌 마지막 날의 나에게</label><textarea id="wtLetter" maxlength="240" rows="4" placeholder="올해는 우리 유스가 처음 골을 넣는 순간을 놓치지 말자."></textarea><div class="wt-row"><span role="status">이 기기에만 보관해요. 보내면 수정할 수 없어요.</span>'+btn('seal','편지 봉인하기','wt-on')+'</div></section>':'')+
        rows.map(x=>readLetter(x,d,lines)).join('')+(!rows.length&&!fresh?'<p class="wt-tip">아직 보관한 편지가 없어요.</p>':'')+
        '<div class="wt-row">'+btn('tab:years','시즌 타임머신')+(!d.archive&&!replay?btn('go:pledge','감독 공약 보기 ▶'):'')+'</div>';
      }
      function seal(d){
       const input=host?.querySelector('#wtLetter'),status=host?.querySelector('.wt-write [role=status]');
       if(!input||!status||!canSend(d))return;
       const message=txt(input.value).slice(0,240);
       if(!message){status.textContent='편지 내용을 입력해 주세요.';input.focus();return}
       const rows=letters(d);
       rows.push({season:String(d.season),date:dt(d.gameDate),club:d.club,pick:forecast(d).pick,body:message});
       if(!put(boxKey(),rows.slice(-50))){status.textContent='저장하지 못했어요. 내용을 복사해 두고 저장 공간을 확인해 주세요.';return}
       paint('post')
      }
  // Notes share a key across optional ink and town views, but never with a different career or club.
  function bookDay(value){
    if(typeof value!=='string'||!/^\d{4}-\d\d-\d\d(?:$|[T ])/.test(value))return '';
    const iso=value.slice(0,10),y=+iso.slice(0,4),m=+iso.slice(5,7),d=+iso.slice(8);
    if(y<1||m<1||m>12||d<1||d>31)return '';
    if(d<=28)return iso;
    const feb=y%4===0&&(y%100!==0||y%400===0)?29:28;
    const end=m===2?feb:([4,6,9,11].includes(m)?30:31);
    return d<=end?iso:''
  }
  // Same rules in both lazy modules. Never infer aliases or use a different club's log.
  const norm=v=>String(v??'').trim().toLowerCase().replace(/\s+/g,' ');
  const ref=x=>typeof x.matchId==='string'||Number.isSafeInteger(x.matchId)?String(x.matchId).trim():'';
  const sameSide=(a,b)=>typeof a.home!=='boolean'||typeof b.home!=='boolean'||a.home===b.home;
  const sameGame=(a,b)=>!!(sameSide(a,b)&&norm(a.opp)&&norm(a.opp)===norm(b.opp)&&
    ((ref(a)&&ref(b))?ref(a)===ref(b):norm(a.comp)&&norm(a.comp)===norm(b.comp))&&
    bookDay(a.date)&&bookDay(a.date)===bookDay(b.date));
  const scoreOk=v=>typeof v==='number'?Number.isSafeInteger(v)&&v>=0:typeof v==='string'&&/^\d{1,4}$/.test(v);
  const validScore=x=>scoreOk(x.gf)&&scoreOk(x.ga)&&x.res===(+x.gf>+x.ga?'W':+x.gf<+x.ga?'L':'D');
  const scoped=(x,d)=>!!(x&&(!x.club||x.club===d.club)&&(!x.career||x.career===d.career));
  const gameId=x=>JSON.stringify([bookDay(x.date),norm(x.opp),norm(x.comp)]);
  const safeNote=(x,d)=>scoped(x,d)&&typeof x.opp==='string'&&norm(x.opp)&&bookDay(x.date)&&bookDay(x.written)&&
    (x.matchId==null||!!ref(x)&&ref(x).length<=96)&&(x.comp==null||typeof x.comp==='string')&&(x.home==null||typeof x.home==='boolean')&&
    typeof x.note==='string'&&x.note.trim().length>0&&x.note.length<=180;
  function oneNote(x,notes){
    if(!x||x.uncertain)return;
    const candidates=notes.filter(n=>gameId(x)===gameId(n)||ref(x)&&ref(n)===ref(x));
    if(candidates.length===1&&sameGame(x,candidates[0]))return candidates[0]
  }
  function opponentBook(d){
    const text=x=>String(x??'').trim(), day=bookDay, id=gameId;
    const list=x=>Array.isArray(x)?x.filter(Boolean):[];
    const key='yagobi.opponents.notes.v1.'+JSON.stringify([d.career,d.club]);
    const today=day(d.gameDate), active=!!(today&&d.career&&d.club&&!d.archive);
    const valid=x=>scoped(x,d)&&day(x.date)&&typeof x.opp==='string'&&norm(x.opp)&&(x.home==null||typeof x.home==='boolean')&&(x.comp==null||typeof x.comp==='string');
    const future=today?list(d.next).filter(f=>valid(f)&&day(f.date)>=today).sort((a,b)=>day(a.date).localeCompare(day(b.date))):[];
    function load(k){
      try{const t=localStorage.getItem(k);if(t===null)return [];const x=JSON.parse(t);return Array.isArray(x)?x:null}catch(_){return null}
    }
    const rows=active?load(key):null, values=list(rows).filter(x=>safeNote(x,d));
    const notes=values.filter(x=>day(x.written)<=today).sort((a,b)=>day(b.date).localeCompare(day(a.date)));
    const available=!!(rows&&rows.length===notes.length&&rows.length<=120&&new Set(notes.map(id)).size===notes.length);
    const match=x=>oneNote(x,notes);
    const canEdit=x=>available&&ref(x).length<=96&&!!(norm(x.comp)||ref(x))&&future.filter(z=>id(x)===id(z)).length===1&&
      !notes.some(n=>(id(x)===id(n)||ref(x)&&ref(n)===ref(x))&&!sameGame(x,n));
    const earlier=(n,x)=>norm(n.opp)===norm(x.opp)&&day(n.date)<day(x.date)&&day(n.date)<today;
    const lastNote=x=>notes.find(n=>earlier(n,x)&&match(n)===n);
    function past(){
      if(!active)return [];
      const data=new Map();
      const log=list(load('yagobi.matchlog.'+d.career)).filter(x=>x.club===d.club);
      // One observation may be in both feeds. Conflicting rows are not evidence of a result.
      for(const feed of [log,list(d.recent)]){
        const seen=new Set();
        for(const x of feed){
          if(!valid(x)||day(x.date)>today||!validScore(x))continue;
          const k=id(x),prior=data.get(k);
          if(prior===null)continue;
          if(prior&&(!sameSide(prior,x)||+prior.gf!==+x.gf||+prior.ga!==+x.ga||ref(prior)&&ref(x)&&ref(prior)!==ref(x))){data.set(k,null);continue}
          data.set(k,{...x,home:x.home??prior?.home,matchId:ref(x)||ref(prior||{}),uncertain:seen.has(k)||!!prior?.uncertain});
          seen.add(k)
        }
      }
      return [...data.values()].filter(Boolean).sort((a,b)=>day(b.date).localeCompare(day(a.date)));
    }
    const meetings=(x,results=past())=>results.filter(n=>earlier(n,x)).slice(0,5);
    function save(x,note){
      if(!canEdit(x)||!valid(x)||!text(note)||day(x.date)<today)return false;
      try{
        const live=load(key);
        if(!live||JSON.stringify(live)!==JSON.stringify(rows))return false;
        const one={opp:text(x.opp),date:day(x.date),comp:text(x.comp),season:text(d.season),home:x.home,written:today,note:text(note).slice(0,180)};
        if(ref(x))one.matchId=ref(x);
        const out=values.filter(n=>id(n)!==id(x)&&!(ref(x)&&ref(n)===ref(x)));
        out.push(one);localStorage.setItem(key,JSON.stringify(out.slice(-120)));return true;
      }catch(_){return false}
    }
    return {notes,match,lastNote,future,past,save,available,canEdit,meetings,id};
  }
      // Only the notebook looks up prior encounters. Keep the user's draft while switching matches.
      let recallIndex=0,recallSeason='';
      function recall(d,focus,past){
       recallSeason='';
       if(!d.career||!d.club||d.archive||busy)return '';
       const games=routeBook.meetings(focus,past);
       if(!games[recallIndex])recallIndex=0;
       const g=games[recallIndex],exact=routeBook.match(g),other=exact?null:routeBook.lastNote(focus);
       if(!g&&!other)return '';
       const result=x=>({W:'승',D:'무',L:'패'})[x.res];
       const meta=x=>[day(x.date),x.comp||'대회 미확인',x.home===true?'홈':x.home===false?'원정':''].filter(Boolean).join(' · ');
       const score=x=>fmt(x.gf)+'–'+fmt(x.ga)+' '+result(x);
       const chips=games.map((x,i)=>'<button type="button" data-w="travelRecall:'+i+'" aria-label="'+esc(meta(x)+' '+score(x))+'" aria-pressed="'+(i===recallIndex)+'" data-r="'+x.res+'">'+esc(score(x))+'</button>').join('');
       if(g&&!g.uncertain){
        const stubs=collection(d).filter(t=>sameGame(g,t.match)&&validScore(t.match)&&+t.match.gf===+g.gf&&+t.match.ga===+g.ga);
        if(stubs.length===1)recallSeason=stubs[0].season
       }
       const extra=other?'<details class="wt-other"><summary>별도 메모 · '+esc(meta(other))+'</summary><p>'+esc(other.note)+'</p></details>':'';
       return '<section class="wt-recall" aria-label="감독의 기억"><div><b>감독의 기억</b>'+chips+'</div>'+
        (g?'<div aria-live="polite"><span>'+esc((recallIndex?'이전 맞대결':'최근 맞대결')+'　'+meta(g))+'</span>'+(recallSeason?btn('travelStub','입장권 보기 ▶'):'')+'</div>':'')+
        (exact?'<p>'+esc(exact.note)+'</p>':'')+extra+'</section>'
      }
      // All views of this notebook consume a single club's existing snapshots.
      let routeBook=null, chosenGame='', viewTrips='all',tripList=[],drafts=new Map(),tripSaved=false;
      function routeReset(){recallIndex=0;recallSeason='';routeBook=null;chosenGame='';viewTrips='all';tripList=[];drafts.clear();tripSaved=false}
      const scheduleKey=d=>JSON.stringify(arr(d?.next).map(x=>[x.date,x.opp,x.comp,x.home,x.matchId,x.club,x.career]));
      function keepDraft(){
       const input=host?.querySelector('#wtTravelMemo');
       if(input&&chosenGame&&!input.readOnly){
        const memo=routeBook.match(tripList.find(t=>routeBook.id(t)===chosenGame))?.note||'';
        const initial=drafts.get(chosenGame)?.initial??memo;
        if(input.value===initial)drafts.delete(chosenGame);
        else drafts.set(chosenGame,{initial,value:input.value})
       }
      }
      function drawTravel(d){
       routeBook=opponentBook(d);
       const past=routeBook.past(),staff=routeBook.future,places=['홈','원정','미정'];
       const h=x=>places[x.home===true?0:x.home===false?1:2];
       const history=viewTrips==='past';
       tripList=(history?past:viewTrips==='away'?staff.filter(f=>f.home===false):staff).slice(0,history?40:16);
       const focus=tripList.find(x=>routeBook.id(x)===chosenGame)||tripList[0];
       chosenGame=focus?routeBook.id(focus):'';
       const head='<div class="wt-district"><h3>원정 수첩</h3><small>'+esc(d.club)+'　·　지난 상대와 메모를 다시 만나는 곳</small></div>'+
         '<div class="wt-rail">'+[['all','다가오는 경기'],['away','원정만'],['past','지난 경기']].map(([key,l])=>btn('travelMode:'+key,l,key===viewTrips?'wt-on':'')).join('')+'</div>';
       if(!focus)return head+'<div class="wt-travel-blank"><b>확인되는 '+(history?'경기 기록이':viewTrips==='away'?'원정 일정이':'경기 일정이')+' 없어요.</b>'+btn('go:matches','전체 일정 보기 ▶')+'</div>';
       const listHTML=tripList.map((x,i)=>'<button type="button" data-w="travelGame:'+i+'" '+(x===focus?'class="wt-on" aria-current="true"':'')+'><small>'+esc(day(x.date))+'　'+h(x)+(routeBook.match(x)?'　✎':'')+'</small><b>'+esc(x.opp)+'</b></button>').join('');
       const current=routeBook.match(focus);
       const memory=recall(d,focus,past);
       const tag=history?'경기 기록':focus.home===true?'홈 경기':focus.home===false?'원정 티켓':'경기 일정';
       const editable=!history&&!replay&&routeBook.canEdit(focus);
       const write=editable?'<div class="wt-write"><label for="wtTravelMemo">이번 경기 메모</label><textarea id="wtTravelMemo" rows="2" maxlength="180" placeholder="다시 만날 때 기억하고 싶은 점은?">'+esc(drafts.get(chosenGame)?.value??current?.note)+'</textarea>'+
        '<div class="wt-row"><span role="status">'+(tripSaved?'저장했어요.':drafts.has(chosenGame)?'아직 저장하지 않은 메모예요.':'같은 기기의 상대별 수첩과 공유해요.')+'</span>'+btn('travelSave','메모 저장','wt-on')+'</div></div>':current?'<div class="wt-speech"><b>이날의 메모</b><p>'+esc(current.note)+'</p></div>':history?'<p>이 경기에 남긴 메모가 없어요.</p>':'<p>날짜, 일정 또는 메모를 확인할 수 없어 읽기만 가능해요.</p>';
       tripSaved=false;
       return head+'<div class="wt-trip"><div class="wt-trips">'+listHTML+'</div><article><div class="wt-ticket"><div><small>'+esc(day(focus.date))+'　·　'+esc(focus.comp||'대회 미확인')+'</small><strong>'+esc(focus.opp)+'</strong></div><b>'+tag+'<br>'+esc(history?fmt(focus.gf)+'–'+fmt(focus.ga):focus.round?focus.round+'R':day(focus.date).slice(5))+'</b></div>'+
         memory+
         write+'<div class="wt-row">'+btn('visit:1','◀ 중앙역')+btn('go:matches','경기 일정 ▶')+'</div></article></div>';
      }
      function travelAction(a){
       const [k,v]=a.split(':');
       if(!routeBook)return;
       if(k==='travelRecall'){
        recallIndex=Number(v);paint('travel');
        host.querySelector('.wt-recall [aria-pressed=true]')?.focus({preventScroll:true});return
       }
       if(k==='travelStub'&&recallSeason){
        resetTickets();ticketKey=recallSeason;paint('tickets');by('wtTicketChoice')?.focus({preventScroll:true});return
       }
       if(k==='travelSave'){
        const input=host.querySelector('#wtTravelMemo'),status=host.querySelector('.wt-write [role=status]');
        const focus=tripList.find(x=>routeBook.id(x)===chosenGame);
        if(!input||!status||!focus||replay||busy)return;
        if(!input.value.trim()){status.textContent='메모를 입력해 주세요.';input.focus();return}
        if(drafts.has(chosenGame)&&drafts.get(chosenGame).initial!==(routeBook.match(focus)?.note||'')){
         status.textContent='저장된 메모가 바뀌었어요. 초안을 복사한 뒤 새로고침해 주세요.';return
        }
        if(!opponentBook(game).future.some(n=>routeBook.id(n)===chosenGame&&sameGame(n,focus))||!routeBook.save(focus,input.value)){
         status.textContent='저장 실패. 내용과 일정을 확인하고 수첩을 다시 열어 주세요.';return
        }
        drafts.delete(chosenGame);tripSaved=true
       }else if(k==='travelMode'){recallIndex=0;viewTrips=v;chosenGame=''}
       else if(k==='travelGame'&&tripList[+v]){recallIndex=0;chosenGame=routeBook.id(tripList[+v])}
       paint('travel')
      }
      // Player story views use the public youth timeline. A matching name alone cannot join two careers.
      let lifeId='',lifeTab='dates',lifeFrom='youth';
      const milestoneLabels=[['joined','유스 입단',7],['firstTeam','1군 합류',3],['firstApp','1군 데뷔',6],['firstStart','첫 선발',4],['firstGoal','첫 골',0],['firstAssist','첫 도움',7],['hattrick','첫 해트트릭',0],['captain','첫 주장',6],['intDebut','대표팀 데뷔',5],['left','이적',3],['returned','구단 복귀',1]];
      function timelineOf(x,d){
       const rows=[];
       for(const [k,n,icon] of milestoneLabels){
        const t=dt(x[k]);if(!t||t>dt(d.gameDate))continue;
        const extra=k==='firstApp'&&int(x.debutAge)>0?' · '+fmt(x.debutAge)+'세':k==='left'&&x.leftTo?' · '+x.leftTo:'';
        rows.push({date:t,title:n+extra,icon,k})
       }
       for(const z of arr(x.teams)){
        const team={U18:'U18',U19:'U19',U21:'U21',U23:'U23',first:'1군',reserve:'리저브'}[z.T];
        if(!team||!dt(z.D)||dt(z.D)>dt(d.gameDate)||z.T==='first'&&dt(x.firstTeam)===dt(z.D))continue;
        rows.push({date:dt(z.D),title:team+' 합류',icon:4,k:'team'})
       }
       return rows.sort((a,b)=>a.date.localeCompare(b.date))
      }
      function playerPair(x,set){
       if(!x||!x.id)return null;
       const rows=set.filter(v=>v.id&&String(x.id)===String(v.id));
       return rows.length===1?rows[0]:null
      }
      function lifeOpen(i,via){
       const ref=album[i];if(!ref)return;
       lifeId=identify(ref);student=i;lifeTab='dates';lifeFrom=via;paint('life')
      }
      function storyAction(a){
       const [k,arg]=a.split(':');
       if(k==='life')lifeOpen(+arg,page);
       if(k==='lifeTab'&&['dates','stats','keepsake'].includes(arg)){lifeTab=arg;paint('life')}
       if(k==='lifeBack')paint(lifeFrom==='hero'?'hero':'youth');
       if(k==='lifePrev'||k==='lifeNext'){
        const index=album.findIndex(x=>identify(x)===lifeId);
        if(album.length)lifeOpen((index+(k==='lifeNext'?1:-1)+album.length)%album.length,'youth')
       }
       if(k==='lifeHero'){
        const legend=playerPair(album.find(x=>identify(x)===lifeId),panel);
        if(legend){reader=panel.indexOf(legend);paint('hero')}
       }
      }
      function storyPage(d){
       const x=album.find(v=>identify(v)===lifeId);
       if(!x)return '<p>현재 이 선수의 성장 기록을 확인할 수 없어요.</p>'+btn('tab:youth','유스 앨범');
       const legend=playerPair(x,panel),rows=timelineOf(x,d);
       const clubData=legend||x,award=legend?reach(legend):'';
       const first=rows.find(r=>r.k==='firstApp'),goal=rows.find(r=>r.k==='firstGoal'),start=rows.find(r=>r.k==='joined');
       const days=(a,b)=>a&&b&&a.date<=b.date?Math.round((Date.parse(b.date)-Date.parse(a.date))/86400000):null;
       const debut=days(start,first),scored=days(first,goal);
       const place=arr(x.teams).filter(v=>v.T&&dt(v.D)&&dt(v.D)<=dt(d.gameDate)).sort((a,b)=>dt(a.D).localeCompare(dt(b.D))).map(v=>v.T==='first'?'1군':v.T);
       const book=[['dates','성장 일지'],['stats','시즌 기록'],['keepsake','기념품']].map(([k,n])=>btn('lifeTab:'+k,n,k===lifeTab?'wt-on':'')).join('');
       const bar='<div class="wt-district"><h3>한 선수의 발자취</h3><small>'+esc(d.club)+'　·　'+esc(x.cohort||'기수 미확인')+'</small></div>';
       const annual=arr(legend?.list).filter(v=>/^\d{4}/.test(v.s||'')&&Number(String(v.s).slice(0,4))<=Number(String(d.season).slice(0,4))).sort((a,b)=>String(a.s).localeCompare(String(b.s)));
       let inner='';
       if(lifeTab==='dates'){
        const track=rows.map(z=>'<li><time>'+esc(day(z.date))+'</time><b>'+esc(z.title)+'</b></li>').join('');
        inner=(place.length?'<div class="wt-stops">'+place.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>':'')+
          (track?'<ol class="wt-steps">'+track+'</ol>':'<p class="wt-tip">날짜가 확인된 이정표가 아직 없어요.</p>')+
          (debut!=null||scored!=null?'<div class="wt-byline">'+esc([debut!=null?'입단 후 1군 데뷔까지 '+fmt(debut)+'일':'',scored!=null?scored===0?'데뷔전 득점':'데뷔 후 첫 골까지 '+fmt(scored)+'일':''].filter(Boolean).join('　·　'))+'</div>':'')
       }else if(lifeTab==='stats'){
        inner='<div class="wt-grid">'+stat('구단 출전',showCount(clubData.apps,'경기'))+stat('득점',showCount(clubData.goals,'골'))+stat('도움',showCount(clubData.assists,'도움'))+'</div>';
        if(annual.length){
         const max=Math.max(1,...annual.map(v=>int(v.a)||0));
         inner+='<div class="wt-season-list"><div><b>시즌</b><span>출전</span><span>득점</span><span>도움</span></div>'+
          annual.map(v=>'<div><b>'+esc(v.s)+'</b><span><i style="width:'+Math.min(100,Math.max(0,Math.round(100*(int(v.a)||0)/max)))+'%"></i>'+fmt(v.a)+'</span><span>'+fmt(v.g)+'</span><span>'+fmt(v.x)+'</span></div>').join('')+'</div><p class="wt-tip">이 선수의 최다 출전 시즌을 기준으로 막대 길이를 표시해요.</p>'
        }else inner+='<p class="wt-tip">같은 선수 ID로 확인되는 시즌별 기록이 아직 없어요. 유스 기록에서 확인한 수치만 표시해요.</p>'
       }else{
        const items=[['firstApp','데뷔 유니폼',6],['firstGoal','첫 골 기념구',7],['captain','주장 완장',9],['intDebut','대표팀 데뷔',5]].map(([k,n,i])=>({n,i,r:rows.find(v=>v.k===k)})).filter(o=>o.r).map(o=>[o.n,o.i,day(o.r.date)]);
        if(award)items.push([award,award==='동상'?2:6,showCount(legend.apps,'경기')+' · '+showCount(legend.goals,'골')]);
        inner=items.length?'<div class="wt-shelf">'+items.map(([n,i,t])=>'<section>'+(i===9?'<div class="wt-armband" aria-hidden="true"><span>C</span></div>':sticker(i))+'<b>'+esc(n)+'</b><small>'+esc(t)+'</small></section>').join('')+'</div>':'<p class="wt-tip">1군 데뷔처럼 확인되는 순간부터 이곳에 기념품이 모여요.</p>';
        if(legend)inner+='<div class="wt-row">'+btn('lifeHero','명예의 거리에서 보기 ▶')+'</div>'
       }
       return bar+'<div class="wt-biography"><aside>'+cardPerson(x,album.indexOf(x),true)+'<strong>'+esc(award||'성장 기록')+'</strong><small>'+esc(rows.length+'개의 이정표')+'</small></aside><article><div class="wt-rail">'+book+'</div>'+inner+'</article></div>'+
        '<div class="wt-row">'+btn('lifeBack','◀ 목록으로')+(album.length>1?btn('lifePrev','이전 선수')+btn('lifeNext','다음 선수 ▶'):'')+'</div>'
      }
      // The annual is assembled on demand. Only a user-approved, small summary is kept.
      let yearPage=0,yearSeason='',yearSaved='',bookDraft=null,featuredMatch='';
      function annualStop(){yearPage=0;yearSeason=yearSaved=featuredMatch='';bookDraft=null}
      const archiveKey=()=>'yagobi.pixel-town.annual.v1.'+uid;
      function published(d){
       return d.career?arr(get(archiveKey(),[])).filter(x=>x.club===d.club&&x.season&&dt(x.date)&&typeof x.season==='string'&&Object.hasOwn(city.maps,x.map)&&[1,2,3,4].includes(x.lv)&&['large','standard','small'].includes(x.park)).slice(-50):[];
      }
      function yearMatches(d){
       const date=dt(d.gameDate),after=dt(d.clubJoined);
       const seen=new Map(), id=x=>dt(x.date)+'|'+txt(x.opp).toLowerCase();
       function push(x){
        if(!x||!dt(x.date)||dt(x.date)>date||dt(x.date)<after||!txt(x.opp)||!/^[WLD]$/.test(x.res)||x.friendly||Y.isFriendlyComp?.(x.comp||'')||
         ![x.gf,x.ga].every(q=>int(q)!=null&&int(q)>=0))return;
        seen.set(id(x),{date:dt(x.date),opp:txt(x.opp).slice(0,84),comp:txt(x.comp).slice(0,75),home:x.home,res:x.res,gf:int(x.gf),ga:int(x.ga)})
       }
       const history=d.career?arr(get('yagobi.matchlog.'+d.career,[])):[];
       for(const f of history)if(f.season===d.season&&f.club===d.club)push(f);
       for(const f of arr(d.fixtures))if((!f.season||f.season===d.season)&&(!f.club||f.club===d.club)){
        push({date:f.d,opp:f.o,gf:f.gf,ga:f.ga,comp:f.c,home:f.h,res:f.r,friendly:f.friendly})
       }
       const items=[...seen.values()].sort((a,b)=>b.date.localeCompare(a.date));
       const best=items.filter(x=>x.res==='W').sort((a,b)=>(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf)[0];
       return {items,best:best||items[0]||null}
      }
      function yearRoster(d){
       const season=txt(d.season);
       const list=[];
       for(const x of arr(d.legends)){
        const ln=arr(x.list).filter(z=>z.s===season);
        if(ln.length!==1||!x.name||int(ln[0].a)<=0)continue;
        const row=ln[0];
        list.push({name:txt(x.name).slice(0,64),a:int(row.a),g:int(row.g),x:int(row.x)})
       }
       return list.sort((a,b)=>(b.g??-1)-(a.g??-1)||(b.x??-1)-(a.x??-1)||b.a-a.a).slice(0,3)
      }
      function makeAnnual(d,existing){
       const x=decades.find(v=>v.season===d.season&&v.date===dt(d.gameDate));
       if(!x||!d.career||!dt(d.gameDate)||replay||d.archive)return null;
       const {items,best}=yearMatches(d),id=g=>g&&JSON.stringify([g.date,g.opp]);
       const m=existing?.match;
       if(m&&dt(m.date)&&dt(m.date)<=dt(d.gameDate)&&dt(m.date)>=dt(d.clubJoined)&&txt(m.opp)&&/^[WDL]$/.test(m.res)&&[m.gf,m.ga].every(v=>int(v)!=null&&int(v)>=0)&&!items.some(g=>id(g)===id(m)))items.push(m);
       const pick=items.find(g=>id(g)===featuredMatch)||items.find(g=>id(g)===id(m))||best;
       const full=city.value||city.model(d);
       const cups=full.wins.filter(w=>w.season===d.season).map(w=>txt(w.name).slice(0,72)).slice(0,12);
       const rookies=getStudents(d).filter(z=>z.debut===d.season&&dt(z.firstApp)&&dt(z.firstApp)<=dt(d.gameDate)).map(z=>({name:txt(z.name).slice(0,60),date:dt(z.firstApp)})).sort((a,b)=>a.date.localeCompare(b.date));
       return {entry:{...x,match:pick,roster:yearRoster(d),cups,rookies:rookies.slice(0,4),count:rookies.length},items}
      }
      function showAnnual(d){
       const savedRows=published(d),rows=savedRows.filter(x=>x.date<=dt(d.gameDate)).reverse();
       const now=makeAnnual(d,rows.find(x=>x.season===d.season));
       const locked=savedRows.some(x=>x.date>dt(d.gameDate));
       const all=now?[now.entry,...rows.filter(x=>x.season!==d.season)]:rows;
       bookDraft=null;
       if(!all.length)return '<h3>구단 연감</h3><p class="wt-tip">커리어와 구단, 시즌, 게임 날짜를 확인하면 연감을 만들 수 있어요. 홈 지도에 한 번 들어가 주세요.</p>';
       const x=all.find(z=>z.season===yearSeason)||all[0];
       yearSeason=x.season;
       const active=!!(now&&x===now.entry&&!locked);
       const prev=savedRows.find(z=>z.season===yearSeason);
       bookDraft={x,active,choices:now?.items||[],stamp:JSON.stringify(savedRows)};
       const list=all.map(z=>'<option value="'+esc(z.season)+'" '+(x===z?'selected':'')+'>'+esc(z.season)+(now&&z===now.entry?' · 현재':' · 보관')+'</option>').join('');
       const print='<div class="wt-print" id="wtAnnualCover"><img src="/pt-'+city.maps[x.map][1]+'.webp" alt="'+esc(label(x.map))+'"><b>'+esc(label(x.map))+'　Lv.'+x.lv+'</b>'+landmarks(x)+'</div>';
       const chapters=['표지','한 경기','선수들','기념실'];
       const top='<div class="wt-year"><h3>구단 연감</h3>'+btn('ticket:open','입장권 수첩 ▶')+'<select id="wtAnnualList"  aria-label="연감 시즌 선택">'+list+'</select></div>';
       const row='<div class="wt-chapters">'+chapters.map((s,i)=>btn('annualPage:'+i,'0'+(i+1)+'　'+s,i===yearPage?'wt-on':'')).join('')+'</div>';
       let bodyHTML='';
       if(!yearPage){
        bodyHTML='<article class="wt-cover">'+print+'<div class="wt-cover-text"><small>'+esc(x.division||'리그 미확인')+'</small><h4>'+esc(x.season)+'</h4><b>'+esc(x.club)+'</b><em>'+esc((x.complete?'최종 ':'기록 당시 ')+showCount(x.pos,'위')+' · '+showCount(x.points,'점'))+'</em><small>'+esc(x.stadium)+'<br>평균 관중 '+esc(showCount(x.avg,'명'))+'</small></div></article>'
       }else if(yearPage===1){
        const g=x.match;
        const options=active?bookDraft.choices.map((z,i)=>'<option value="'+i+'" '+(g===z?'selected':'')+'>'+esc(day(z.date)+'　'+z.opp+'　'+z.gf+'–'+z.ga)+'</option>').join(''):'';
        bodyHTML=g?'<article class="wt-highlight"><small>'+esc([day(g.date),g.comp,g.home===true?'홈':g.home===false?'원정':''].filter(Boolean).join('　·　'))+'</small><div><b>'+esc(d.club)+'</b><strong>'+fmt(g.gf)+'–'+fmt(g.ga)+'</strong><b>'+esc(g.opp)+'</b></div><p>'+(g.res==='W'?'승리':g.res==='L'?'패배':'무승부')+'</p></article>'+
          (active?'<div class="wt-choice"><label for="wtMatchList">기억하고 싶은 경기</label><select id="wtMatchList">'+options+'</select></div>':''):'<div class="wt-year-empty">기록된 공식 경기 결과가 아직 없어요.</div>'
       }else if(yearPage===2){
        const players=arr(x.roster).slice(0,3);
        bodyHTML='<section class="wt-stars"><h4>시즌을 빛낸 선수들</h4>'+
          (players.length?players.map((p,i)=>'<div><strong>0'+(i+1)+'</strong><b>'+esc(p.name)+'</b><span>'+fmt(p.a)+'경기</span><span>'+fmt(p.g)+'골</span><span>'+fmt(p.x)+'도움</span></div>').join(''):'<p>시즌별 선수 기록을 기다리고 있어요.</p>')+
          '<small>야고비의 구단 통산 명단에 있는 선수 중 이번 시즌 득점·도움·출전 순으로 최대 3명을 골랐어요.</small></section>';
       }else{
        const cups=arr(x.cups).slice(0,12),young=arr(x.rookies).slice(0,4);
        bodyHTML='<section class="wt-honour"><div>'+sticker(cups.length?4:8)+'<b>우승 기록</b>'+(cups.length?cups.map(n=>'<span>'+esc(n)+'</span>').join(''):'<span>확인된 우승 기록 없음</span>')+'</div><div>'+sticker(7)+'<b>유스 1군 데뷔'+(int(x.count)>0?' · '+fmt(x.count)+'명':'')+'</b>'+(young.length?young.map(z=>'<span>'+esc(z.name)+'　'+esc(day(z.date))+'</span>').join(''):'<span>이 시즌에 확인된 데뷔 기록 없음</span>')+'</div></section>'
       }
       const saveLabel=prev?'현재 내용으로 갱신':'이 시즌 보관';
       return top+row+'<div class="wt-annual">'+bodyHTML+(x.caption?'<p class="wt-hand">'+esc(x.caption)+'</p>':'')+'</div>'+
        '<div class="wt-row">'+btn('annualBack','◀ 앞장')+btn('annualNext','다음 장 ▶')+'<strong id="wtAnnualStatus" role="status">'+esc(yearSaved||(active?(prev?'마지막 보관 '+day(prev.date):'아직 보관 전'):'보관일 '+day(x.date)))+'</strong>'+(active?btn('annualSave',saveLabel,'wt-on'):'')+'</div>'+
        '<p class="wt-tip">'+(active?'보관하면 이 기기에 구단별 최대 50시즌을 남겨요. 대표 경기는 승리 중 점수 차가 가장 큰 경기로 시작하고 직접 바꿀 수 있어요.':(locked?'이전 날짜를 열어 이후의 연감은 숨기고 보관을 잠갔어요.':'지난 시즌 연감은 보관 당시의 모습으로 표시해요.'))+'</p>';
      }
      function annualPost(){
       if(!bookDraft)return;
       const img=by('wtAnnualCover');
       if(img)makePrint(img,bookDraft.x);
       if(by('wtAnnualList'))by('wtAnnualList').onchange=e=>{yearSeason=e.target.value;yearPage=0;featuredMatch=yearSaved='';paint('annual')};
       if(by('wtMatchList'))by('wtMatchList').onchange=e=>{
        const f=bookDraft.choices[+e.target.value];if(!f)return;
        featuredMatch=JSON.stringify([f.date,f.opp]);yearSaved='경기를 골랐어요. 보관하면 다음 시즌에도 남아요.';paint('annual')
       }
      }
      function annualAction(a){
       if(!bookDraft)return;
       yearSaved='';
       if(a==='annualNext')yearPage=(yearPage+1)%4;
       else if(a==='annualBack')yearPage=(yearPage+3)%4;
       else if(a.startsWith('annualPage:'))yearPage=+a.split(':')[1];
       else if(a==='annualSave'&&bookDraft.active&&!replay&&!game.archive&&!busy){
        const rows=published(game),x=bookDraft.x;
        if(x.date!==dt(game.gameDate)||x.club!==game.club||x.season!==game.season||JSON.stringify(rows)!==bookDraft.stamp){
         by('wtAnnualStatus').textContent='정보가 바뀌었어요. 연감을 다시 열어 주세요.';return
        }
        const fresh=rows.filter(v=>v.season!==x.season).concat(x).slice(-50);
        if(!put(archiveKey(),fresh)){by('wtAnnualStatus').textContent='저장 공간을 확인해 주세요.';return}
        ticketDay='';ticketFlash=null;yearSaved='이 기기에 보관했어요.'
       }
       paint('annual')
      }
            // A ticket is a view of the saved annual, not a second copy of the match.
      let ticketKey='',ticketFilter='all',ticketBack=false,ticketQuery='';
      function resetTickets(){ticketQuery='';ticketFilter='all';ticketBack=false;ticketKey=''}
      const ticketFilters={all:'전체',home:'홈',away:'원정'};
      const ticketSide=m=>m.home===true?'home':m.home===false?'away':'';
      function collection(d){
       const today=bookDay(d.gameDate);
       if(!today||!d.club||!d.career||busy)return [];
       return published(d).filter(x=>{
        const m=x.match;
        return scoped(x,d)&&bookDay(x.date)&&bookDay(x.date)<=today&&scoped(m,d)&&bookDay(m.date)&&bookDay(m.date)<=bookDay(x.date)&&txt(m.opp)&&/^[WLD]$/.test(m.res)&&[m.gf,m.ga].every(scoreOk)
       }).sort((a,b)=>b.match.date.localeCompare(a.match.date))
      }
      // Compare calendar days in the save, with no local timezone conversion.
      function validDay(s){
       const iso=dt(s);
       if(!iso)return '';
       const check=new Date(iso+'T00:00:00Z');
       return Number.isFinite(check.getTime())&&check.toISOString().slice(0,10)===iso?iso:''
      }
      function onThisDay(d,all){
       const today=validDay(d.gameDate);
       if(!today||busy||d.archive)return [];
       return all.filter(x=>{
        const then=validDay(x.match.date);
        return then&&then<today&&then.slice(5)===today.slice(5)
       })
      }
      // Read at most once per club and date for the square. Never look up a future result.
      let ticketDay='',ticketFlash=null;
      function flashback(d){
       const t=dt(d.gameDate),k=JSON.stringify([uid,t,d.archive]);
       if(!t||!d.career||d.archive||busy)return null;
       if(k!==ticketDay){
        ticketDay=k;ticketFlash=null;
        const dayTickets=onThisDay(d,collection(d)),x=dayTickets[0];
        if(x)ticketFlash={n:(+t.slice(0,4)-Number(x.match.date.slice(0,4)))+'년 전 오늘',v:x.match.opp+'전 · '+(dayTickets.length>1?'입장권 '+dayTickets.length+'장':'기념 입장권'),k:'ticket:anniversary',icon:5,season:x.season}
       }
       return ticketFlash
      }
      const clubNotes=()=>arr(get('yagobi.opponents.notes.v1.'+uid,[]));
      function ticketMemo(d,m,notes=clubNotes()){
       const today=bookDay(d.gameDate);
       if(!today||!d.career||!d.club||d.archive)return '';
       return oneNote(m,notes.filter(n=>safeNote(n,d)&&bookDay(n.written)<=today))?.note||''
      }
      function tickets(d){
       takeCare();
       const full=collection(d),days=onThisDay(d,full);
       if(ticketFilter==='today'&&!days.length)resetTickets();
       const special=ticketFilter==='today';
       // Only look at this club's published tickets, on explicit search.
       const fold=v=>txt(v).normalize('NFKC').toLowerCase();
       const terms=fold(ticketQuery).split(/\s+/).filter(Boolean);
       const notes=terms.length?clubNotes():null;
       const all=!notes?full:full.filter(x=>{
        const m=x.match, fields=[x.season,dt(m.date),m.opp,m.comp,x.caption,ticketMemo(d,m,notes)].map(fold);
        return terms.every(t=>fields.some(f=>f.includes(t)))
       });
       const filters=days.length?{...ticketFilters,today:'그날의 경기'}:ticketFilters;
       const subset=k=>k==='all'?all:k==='today'?all.filter(x=>days.includes(x)):all.filter(x=>ticketSide(x.match)===k);
       const tabs=Object.entries(filters).map(([k,v])=>btn('ticket:'+k,v+'　'+subset(k).length,ticketFilter===k?'wt-on':'')).join('');
       const today=dt(d.gameDate);
       const desc=special?(+today.slice(5,7))+'월 '+(+today.slice(8,10))+'일에 열린 역대 경기':'구단 연감에서 고른 공식 경기';
       const find=full.length?'<form id="wtFind" role="search" autocomplete="off"><input id="wtQuery" maxlength="60" spellcheck="false" aria-label="시즌, 상대, 대회, 시즌 한 줄 또는 경기 메모 검색" placeholder="시즌 · 상대 · 대회 · 메모" value="'+esc(ticketQuery)+'"><button type="submit">찾기</button>'+(ticketQuery?btn('ticket:clear','지우기'):'')+'</form>':'';
       const head='<div class="wt-district wt-index"><h3>입장권 수첩</h3><small>'+esc(desc)+'</small>'+find+'</div><div class="wt-row wt-filters">'+tabs+btn('tab:annual','구단 연감 ▶')+'</div>';
       const rows=subset(ticketFilter);
       if(!rows.length&&ticketQuery)return head+'<div class="wt-blank-stub" role="status">'+sticker(5)+'<h4>일치하는 입장권이 없어요.</h4><p>'+(all.length?'다른 분류에 '+all.length+'장이 있어요. 전체를 눌러 확인하세요.':'다른 검색어를 쓰거나 지우기를 눌러 보세요.')+'</p></div>';
       if(!rows.length)return head+'<div class="wt-blank-stub">'+sticker(5)+'<h4>'+(all.length?'이 조건의 입장권이 없어요.':'아직 모은 입장권이 없어요.')+'</h4><p>구단 연감의 ‘한 경기’에서 경기 결과를 고르고 그 시즌을 보관하세요.</p></div>';
       const index=Math.max(0,rows.findIndex(x=>x.season===ticketKey)),x=rows[index],m=x.match;
       ticketKey=x.season;
       const seats=ticketFilters[ticketSide(m)]||'장소 미확인';
       const date=dt(m.date);
       const ink=/^#[0-9A-Fa-f]{6}$/.test(x.col)?x.col:'#743646';
       const outcome=m.res==='W'?'승리':m.res==='L'?'패배':'무승부';
       const age=special?(+today.slice(0,4)-Number(date.slice(0,4)))+'년 전 오늘':'';
       const ageHint=age?age+'　·　'+nameDate(date):'';
       function nameDate(s){return s.slice(0,4)+'년 '+Number(s.slice(5,7))+'월 '+Number(s.slice(8,10))+'일'}
       const name=x=>esc(txt(x).slice(0,110));
       const mark=sticker(m.res==='W'?5:7);
       const memo=ticketBack?ticketMemo(d,m,notes||undefined):'';
       const front='<div class="wt-tfront"><div class="wt-tphoto"></div><div class="wt-tcopy"><small>'+name(m.comp||'공식전')+'　/　'+esc(seats)+'</small>'+
        '<h4>'+name(x.club)+'</h4><b>'+fmt(m.gf)+' – '+fmt(m.ga)+'</b><h4>'+name(m.opp)+'</h4></div></div>';
       const back=ticketBack?'<div class="wt-tback"><h4>'+name(m.opp)+'전　·　'+esc(day(date))+'</h4>'+
        (memo?'<strong>경기 메모</strong><p>'+esc(memo)+'</p>':'')+
        (x.caption?'<strong>시즌 한 줄</strong><p>'+esc(x.caption)+'</p>':'')+
        (!memo&&!x.caption?'<p>이 경기에 연결된 메모와 시즌 한 줄이 없어요.</p>':'')+'</div>':'';
       const stub='<div class="wt-tstub"><strong>'+esc(x.season)+'</strong>'+mark+'<span>'+outcome+'</span><b>'+esc(day(date))+'</b><i></i><small>PIXEL TOWN</small></div>';
       const options=rows.map(r=>'<option value="'+esc(r.season)+'" '+(r===x?'selected':'')+'>'+esc(r.season)+'　'+name(r.match.opp)+'</option>').join('');
       return head+'<div class="wt-ticket" style="--ticket-color:'+ink+'">'+(ticketBack?back:front)+stub+'</div>'+
       '<div class="wt-row wt-browse">'+(rows.length>1?btn('ticket:prev','◀'):'')+'<select id="wtTicketChoice" aria-label="보관한 입장권">'+options+'</select>'+(rows.length>1?btn('ticket:next','▶'):'')+
        '<small>'+(index+1)+' / '+rows.length+'</small>'+btn('ticket:flip',ticketBack?'앞면 보기':'뒤집어 보기','wt-on')+btn('ticket:year','이 시즌 연감')+'</div>'+
        '<p class="wt-tip" aria-live="polite">'+(special?esc(ageHint)+'　·　'+name(m.opp)+'전':'한 시즌에 한 장씩 모아요. 연감의 대표 경기를 바꿔 저장하면 해당 입장권도 바뀌어요.')+'</p>'
      }
      function wireTickets(){
       const form=by('wtFind');
       if(form)form.onsubmit=e=>{
        e.preventDefault();
        const q=by('wtQuery');
        if(!q||busy)return;
        ticketQuery=txt(q.value).slice(0,60);
        ticketKey='';ticketBack=false;paint('tickets');
        by('wtQuery')?.focus({preventScroll:true})
       };
       const list=by('wtTicketChoice');
       for(const [k,label] of [['prev','이전 입장권'],['next','다음 입장권']]){
        const b=host.querySelector('[data-w="ticket:'+k+'"]');
        if(b){b.setAttribute('aria-label',label);b.title=label}
       }
       if(list)list.onchange=()=>{ticketKey=list.value;ticketBack=false;paint('tickets')}
      }
      function ticketAct(k){
       const choice=by('wtTicketChoice');
       if(k==='year'&&choice){
        yearSaved=featuredMatch='';yearPage=1;yearSeason=choice.value;paint('annual');return
       }
       if(k==='flip')ticketBack=!ticketBack;
       else{
        ticketBack=false;
        if(k==='clear'){ticketQuery='';ticketKey=''}
        else if(k==='anniversary'||k==='today'){ticketFilter='today';ticketKey=flashback(game)?.season||''}
        else if(k==='open'){resetTickets()}
        else if(Object.hasOwn(ticketFilters,k)){ticketFilter=k;ticketKey=''}
        else if(choice&&(k==='next'||k==='prev')){
         const n=choice.options.length;ticketKey=choice.options[(choice.selectedIndex+(k==='next'?1:-1)+n)%n].value
        }
       }
       paint('tickets');
       if(k==='clear')by('wtQuery')?.focus({preventScroll:true});
       if(k==='next'||k==='prev'||k==='flip')host?.querySelector('[data-w="ticket:'+k+'"]')?.focus({preventScroll:true})
      }

      // Portable device-local records. No file, network, FM or clipboard reads.
      const locker=(()=>{
       const format='yagobi.pixel-town.records/1';
       const kinds=['years','annual','post','notes'];
       const names=['마을 풍경','구단 연감','시즌 편지','경기 메모'];
       const limit=k=>k==='notes'?120:50;
       const current=d=>!!(d?.career&&d.club&&dt(d.gameDate)&&!d.archive&&!busy&&!replay);
       let plan=null;
       function reset(){plan=null}
       const keys=()=>[chronKey,archiveKey(),boxKey(),'yagobi.opponents.notes.v1.'+uid];
       const base=()=>({format,club:game.club,career:game.career,date:dt(game.gameDate)});
       const want=test=>{if(!test)throw Error('invalid')};
       const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
       function text(x,n=180){want(typeof x==='string'&&x.length<=n);return x}
       function num(x){if(x==null)return null;want(Number.isInteger(x)&&x>=0&&x<=1e9);return x}
       function date(x){
        want(typeof x==='string'&&dt(x)===x&&x.length===10&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x);
        return x
       }
       const bool=x=>x===true?true:x===false?false:null;
       const arrMax=(v,n)=>{want(Array.isArray(v)&&v.length<=n);return v};
       const validStep=(n)=>{want(n==null||[1,2,3,4].includes(n));return n??null};
       function cleanRecord(x,k,at){
        want(object(x));
        const season=text(x.season,64),when=date(x.date);
        if(k==='notes'){
         const written=date(x.written);
         want(written<=at&&txt(x.opp)&&txt(x.note));
         return {date:when,opp:text(x.opp),comp:text(x.comp??''),home:bool(x.home),season,written,note:text(x.note,180),...(ref(x)?{matchId:text(ref(x),96)}:{})}
        }
        want(x.club===game.club&&when<=at&&season.length>0);
        const out={season,date:when,club:game.club};
        if(k==='post'){want(txt(x.body));return {...out,pick:num(x.pick),body:text(x.body,240)}}
        want(Object.hasOwn(city.maps,x.map)&&typeof x.map==='string'&&['small','standard','large'].includes(x.park)&&[1,2,3,4].includes(x.lv));
        const row={...out,division:text(x.division??''),map:x.map,lv:x.lv,park:x.park,stadium:text(x.stadium??''),train:validStep(x.train),kids:validStep(x.kids),complete:x.complete===true};
        for(const field of ['avg','cap','ratio','stars','trophies','pos'])row[field]=num(x[field]);
        row.points=x.points!=null&&Number.isInteger(x.points)&&x.points<0&&x.points>=-1e5?x.points:num(x.points);
        if(x.caption)row.caption=text(x.caption,70);
        row.col=typeof x.col==='string'&&/^#[a-f0-9]{6}$/i.test(x.col)?x.col:'';
        if(k==='annual'){
         const m=x.match;
         if(m){
          want(object(m)&&date(m.date)<=when&&/^[WLD]$/.test(m.res)&&typeof m.res==='string'&&txt(m.opp)&&num(m.gf)!=null&&num(m.ga)!=null);
          row.match={date:m.date,opp:text(m.opp),comp:text(m.comp??''),home:bool(m.home),res:m.res,gf:num(m.gf),ga:num(m.ga)}
         }else row.match=null;
         row.roster=arrMax(x.roster||[],3).map(p=>({name:text(p.name),a:num(p.a),g:num(p.g),x:num(p.x)}));
         row.cups=arrMax(x.cups||[],12).map(c=>text(c));
         row.rookies=arrMax(x.rookies||[],4).map(z=>{want(date(z.date)<=when);return {name:text(z.name),date:z.date}});
         row.count=num(x.count)??row.rookies.length
        }
        return row
       }
       function snapshot(){
        want(current(game));
        const raw=keys().map(k=>localStorage.getItem(k));
        const data=base(),existing=[];
        for(const [i,k] of kinds.entries()){
         const values=arrMax(raw[i]==null?[]:JSON.parse(raw[i]),limit(k));
         existing.push(values);
         data[k]=values.map(x=>cleanRecord(x,k,data.date))
        }
        return {raw,existing,data}
       }
       function identifyRow(x,k){
        return k==='notes'?JSON.stringify([x.date,txt(x.opp).toLowerCase().replace(/\s+/g,' '),txt(x.comp).toLowerCase().replace(/\s+/g,' ')]):x.season
       }
       function previewFile(input){
        want(input.length<=1000000);
        const from=JSON.parse(input);want(object(from)&&from.format===format);
        if(from.club!==game.club||from.career!==game.career)throw Error('club');
        if(date(from.date)>dt(game.gameDate))throw Error('future');
        const state=snapshot(),changes=[],items=[];
        for(const [i,k] of kinds.entries()){
         const known=state.existing[i].slice(),map=new Map(known.map((x,j)=>[identifyRow(x,k),j]));
         const incoming=arrMax(from[k],limit(k)).map(x=>cleanRecord(x,k,from.date));
         incoming.sort((a,b)=>(b.written||b.date).localeCompare(a.written||a.date));
         let kept=0,added=0,skipped=0,filled=0;
         for(const x of incoming){
          const id=identifyRow(x,k);
          if(map.has(id)){
           const j=map.get(id),v=known[j];
           if(k==='years'&&x.caption&&!v.caption){known[j]={...v,caption:x.caption};filled++}
           else kept++;
           continue
          }
          if(known.length>=limit(k)){skipped++;continue}
          map.set(id,known.length);known.push(x);added++
         }
         if(added||filled){
          known.sort((a,b)=>(a.written||a.date).localeCompare(b.written||b.date));
          changes.push({i,value:JSON.stringify(known)})
         }
         items.push({name:names[i],added,kept,skipped,filled})
        }
        return {raw:state.raw,identity:uid,when:dt(game.gameDate),input,changes,items}
       }
       function commit(){
        const active=plan;plan=null;
        if(!current(game)||!active||active.identity!==uid||active.when!==dt(game.gameDate)||active.input!==by('wtImport').value)throw Error('changed');
        const names=keys();
        const same=i=>localStorage.getItem(names[i])===active.raw[i];
        if(!names.every((_,i)=>same(i)))throw Error('changed');
        const updated=[];
        try{
         for(const change of active.changes){
          if(!same(change.i))throw Error('changed');
          localStorage.setItem(names[change.i],change.value);
          updated.push(change)
         }
        }catch(e){
         let partial=false;
         for(const {i,value} of updated.reverse())try{
          if(localStorage.getItem(names[i])!==value){partial=true;continue}
          if(active.raw[i]==null)localStorage.removeItem(names[i]);else localStorage.setItem(names[i],active.raw[i])
         }catch(_){partial=true}
         throw Error(partial?'partial':e.message==='changed'?'changed':'storage')
        }
        chronLoad(game);pair=[];lastRecord='';stamp='';ticketFlash=null;ticketDay='';annualStop();resetTickets();
        if(body.dataset.pt==='map')prepare(game);
        return active.items.reduce((n,x)=>n+x.added+x.filled,0)
       }
       function render(){
        reset();
        const head='<div class="wt-district"><h3>기록 보관소</h3><small>'+esc(game.club)+'　·　'+esc(day(game.gameDate))+'</small></div>';
        if(!current(game))return head+'<p class="wt-tip">최근 게임 날짜의 홈에서 커리어와 구단이 확인되면 열 수 있어요.</p>';
        let data;
        try{data=snapshot().data}catch(_){return head+'<p class="wt-tip">기록에 더 나중 날짜가 있거나 저장 내용을 읽지 못했어요. 기기의 기록을 그대로 뒀어요.</p>'}
        return head+'<section class="wt-locker">'+kinds.map((k,i)=>'<div>'+sticker([1,4,6,5][i])+'<span>'+names[i]+'<b>'+data[k].length+' / '+limit(k)+'</b></span></div>').join('')+'</section>'+
          '<div class="wt-row">'+btn('lock:export','백업 만들기','wt-on')+btn('lock:import','백업 가져오기')+btn('tab:check','연동 점검')+'</div>'+
          '<div id="wtTransfer"></div><div id="wtStatus" role="status" aria-live="polite"></div>'+
          '<p class="wt-tip">이 기기에 보관한 기록만 옮겨요. 백업에는 구단과 커리어 정보, 메모, 봉인한 편지 원문이 포함됩니다. 개인 보관용으로만 사용하세요. FM 세이브와 그래픽은 포함되지 않아요.</p>'
       }
       function act(k){
        const area=by('wtTransfer'),status=by('wtStatus');
        if(!area||!status||!current(game))return;
        status.textContent='';
        try{
         if(k==='export'||k==='import')area.classList.remove('wt-preview');
         if(k==='export'){
          reset();const data=JSON.stringify(snapshot().data);
          area.innerHTML='<label for="wtExport">아래 내용을 복사해 개인 문서에 보관하세요.</label><textarea id="wtExport" readonly spellcheck="false"></textarea>'+btn('lock:copy','전체 복사');
          by('wtExport').value=data
         }else if(k==='copy'){
          const box=by('wtExport');box.focus();box.select();
          let copied=false;try{copied=!!document.execCommand('copy')}catch(_){}
          status.textContent=copied?'복사했어요. 개인 문서에 붙여넣고 저장하세요.':'전체를 선택했어요. Ctrl+C로 복사하세요.'
         }else if(k==='edit'){
          reset();area.classList.remove('wt-preview');by('wtReview').replaceChildren();by('wtImport').focus()
         }else if(k==='import'){
          reset();
          area.innerHTML='<label for="wtImport">같은 커리어와 구단의 백업 내용을 붙여넣으세요.</label><textarea id="wtImport" maxlength="1000000" spellcheck="false"></textarea>'+
           btn('lock:review','가져올 기록 확인')+'<div id="wtReview"></div>';
          const input=by('wtImport');input.focus();
          input.oninput=()=>{reset();by('wtReview').replaceChildren();status.textContent=''}
         }else if(k==='review'){
          const target=by('wtReview');reset();target.replaceChildren();
          plan=previewFile(by('wtImport').value);
          area.classList.add('wt-preview');
          target.innerHTML='<div class="wt-row"><strong>복원 전 확인</strong>'+btn('lock:edit','붙여넣은 내용 수정')+'</div>'+plan.items.map(x=>line(x.name,'추가 '+x.added+' · 기존 유지 '+x.kept+(x.filled?' · 빈 한 줄 채우기 '+x.filled:'')+(x.skipped?' · 한도 초과 '+x.skipped:''))).join('')+
           (plan.changes.length?'<p class="wt-tip">기존 기록은 유지하고 빈자리만 채웁니다. 한도를 넘는 기록은 건너뜁니다.</p>'+btn('lock:apply','확인한 기록만 추가','wt-on'):'<p>추가할 기록이 없어요.</p>');
          target.scrollIntoView({block:'nearest'})
         }else if(k==='apply'){
          const n=commit();paint('locker');by('wtStatus').textContent=fmt(n)+'건을 추가했어요.'
         }
        }catch(e){
         reset();area.classList.remove('wt-preview');by('wtReview')?.replaceChildren();
         const message={club:'현재 구단과 커리어에 맞는 백업을 선택해 주세요.',future:'현재 게임 날짜보다 나중에 만든 백업이에요.',changed:'기록이 달라졌어요. 가져올 기록을 다시 확인하세요.',storage:'저장 공간을 확인하세요. 추가한 기록은 되돌렸어요.',partial:'일부 저장을 되돌리지 못했어요. 다시 열어 기기 기록을 확인하세요.'};
         status.textContent=Object.hasOwn(message,e.message)?message[e.message]:'기록 형식과 날짜를 확인해 주세요. 저장된 기록은 바뀌지 않았어요.'
        }
       }
       return {render,act,reset}
      })();
      const zones=['역전 거리','경기장 거리','강변 거리'];
      function routes(d){
       if(!streetProbe){const a=streetProbe=new Image();a.onerror=()=>{if(root&&streetProbe===a)fail()};a.src='/pt-streets.webp'}
       const k=zone,l=city.value?.lv||1;
       const extra=[['광장 안내소','events'],['선수 기념관','hero'],['유스 기념관','youth'],['도시 사진관','years']];
       return '<div class="wt-district"><h3>'+esc(label(city.value?.map))+' 노선도</h3><small>Lv.'+l+'　·　방문할 거리를 고르세요.</small></div>'+
       '<div class="wt-rail">'+zones.map((z,i)=>btn('zone:'+i,'0'+(i+1)+'　'+z,i===zone?'wt-on':'')).join('')+'</div>'+
       '<div class="wt-view" style="--street:'+k*50+'%">'+[0,1,2].map(i=>btn('visit:'+(k*3+i),roomsData[k*3+i][0]+' ▶')).join('')+'</div>'+
       '<div class="wt-row">'+btn('zone:'+(k+2)%3,'◀ 이전 거리')+'<strong>'+zones[k]+'</strong>'+btn('zone:'+(k+1)%3,'다음 거리 ▶')+'</div>'+
       '<div class="wt-row wt-growth"><strong>광장 지름길</strong>'+extra.slice(0,l).map(([n,t])=>btn('tab:'+t,n)).join('')+'</div>'+
       '<p class="wt-tip">마을 단계가 오를 때마다 광장에 지름길이 생겨요. 모든 기록은 위 메뉴에서도 볼 수 있어요.</p>';
      }

      return {stopFest,markup,open,sync,scene,stop,thumb,sky,festival,weather13:()=>({...weather(game),move:settings.move})};
    })();

    let streetKey='',styleKey='',quality='auto';
    const village=townArt13(()=>({...(city.value||{}),...world.weather13(),name:city.maps[city.value?.map]?.[0]||'구단 도시'}),k=>{
      if(k==='scene')city.open(by('ycenter'));else if(k==='fest')world.festival();
      else world.open(k==='weather'?'climate':k,by('ycenter'))
    });
    const centre=makeClub13(Y,village);
    function street(d,visible){
      const box=by('yhighstreet'),button=by('ycenter');
      centre.sync(d,!visible);
      if(!visible||centre.playing(d)){
        if(!button.hidden)button.hidden=true;
        if(box.firstChild||streetKey){box.replaceChildren();streetKey=''}
        return
      }
      if(button.hidden)button.hidden=false;
      if(centre.active())return;
      const view=world.weather13(),today=String(d.gameDate).slice(0,10),key=centre.identity(d)+today;
      if(styleKey!==key){quality=centre.load(d).p.quality;styleKey=key}
      const day=d.next?.[0]?.date?.slice?.(0,10)===today;
      const sig=[key,view.move,quality,day,view.map,view.hour,view.effect].join('|');
      if(streetKey===sig)return;streetKey=sig;box.replaceChildren();
      if(quality==='lite'||view.move==='off')return;
      const add=(type,x,y,sec,range,delay)=>{
        const item=document.createElement('i');item.className='ydoll '+type;
        item.style.cssText='left:'+x+'%;top:'+y+'%;--speed:'+sec+'s;--lag:-'+delay+'s;--range:'+range+'cqw';
        item.append(document.createElement('i'));box.append(item)
      };
      if(view.hour!=='night'&&view.effect!=='rain')for(let i=0;i<5;i++)add('gull14',2+i*1.8,10+i%3,46,108,13);
      if(view.map==='hill')add('ytrain',51,21.8,47,108,23);
      add('ycar',35,80,18,30,5);
      for(let i=0;i<(day?12:quality==='high'?6:3);i++)add('yfan f'+i%3,43+i*2.1,70-i*1.5,19+i,-13,i*6);
      if(day){const f=document.createElement('i');f.className='yflag';box.append(f)}
    }

    function menu(show) {
      by('ptMenu').hidden=!show;
      by('ptMenuButton').setAttribute('aria-expanded',String(show));
      if(show) by('ptMenu').querySelector('button').focus();
    }
    function onOutside(e){if(root&&!by('ptMenu').hidden&&!root.contains(e.target))menu(false);}
    function onKey(e){
      if(root&&e.key==='Escape'&&!by('ptMenu').hidden){menu(false);by('ptMenuButton').focus();e.stopPropagation();}
    }
    function click(e){
      const t=e.target.closest('[data-pt]'), key=t&&t.dataset.pt;
      if(key==='menu'){menu(by('ptMenu').hidden);return;}
      menu(false);
      if(!key)return;
      if(key==='review'){
        const target=Array.from(document.querySelectorAll('#rsubs button[data-rv]')).find(b=>b.dataset.rv===t.dataset.page);
        if(target)target.click();draw();return;
      }
      if(key==='city'||key==='honours'){city.open(t.closest('#ptMenu')?by('ptMenuButton'):t,key==='honours');return;}
      if(key==='centre'){centre.open('town',()=>{styleKey=streetKey='';draw()});return}
      if(key==='press'){stand.open();return;}
      if(key==='endfest'){world.stopFest();return}
      if(key==='world'){world.open(t.dataset.to||'check',t);return;}
      if(key==='tools'){overview=true;go('now');draw();return;}
      if(key==='face-style'){places.configure(by('ptMenuButton'));return;}
      if(key==='facepack'){if(Y.openFacePack)Y.openFacePack();else by('notiBtn').click();return;}
      if(key==='settings'){by('notiBtn').click();return;}
      if(key==='sound'||key==='refresh'||key==='help'){const b=by(key==='refresh'?key:key+'Btn');if(b)b.click();return;}
      if(key==='restore'){
        let prev='claude-classic';
        try{const v=localStorage.getItem('yagobi.uiskin.prev');if(v&&v!=='pixel-town'&&/^[a-z][a-z0-9-]{1,19}$/.test(v))prev=v;}catch(_){}
        Y.uiSkin(prev);return;
      }
      if(key==='win'){by('winBtns').querySelector('[data-win="'+t.dataset.kind+'"]')?.click();return;}
      overview=false;
      if(key==='training-site')go('training');
      else if(key==='intake')go('youth');
      else if(key==='hall')go(t.dataset.to);
      else if(key==='game'||key==='today')go(key==='today'?'now':'game');
      else if(houses.includes(key))openRoom(key);
      else if(key==='schedule')go('matches');
      else if(key==='venue')go(first[houses.indexOf(roomNow)]||'now');
      draw();
      window.scrollTo(0,0);
      const content=document.querySelector('.layout>.content');if(content)content.scrollTop=0;
    }
    function fit(){
      if(!root)return;
      const zoom=parseFloat(getComputedStyle(body).zoom)||1;
      root.style.setProperty('--pt-vh', Math.floor(window.innerHeight/zoom)+'px');
      root.style.setProperty('--ui',Math.max(12,Math.min(38,window.innerWidth*.0175/zoom,window.innerHeight*.028/zoom))+'px');
      root.classList.toggle('pt-narrow',window.innerWidth/zoom<1130);
      root.classList.toggle('pt-tight',window.innerWidth/zoom<880);
    }
    const doors={
      'squad@now':['선수단','라커룸','선수 수첩','squad@list','전술 보드','tactic'],
      scout:['이적시장','스카우트 사무실','이적 시장','market','거래 장부','desk@ledger'],
      lobby:['기록실','구단 박물관','명예의 전당','trophy','시즌 결산','@report'],
      story:['클럽하우스','서포터스 펍','응원석','fans','카드 가게','cards']
    };
    function enter(key){
      const data=doors[key],panel=by('ptHall');
      if(!data||panel.dataset.room===key)return;
      panel.dataset.room=key;
      set('ptLocation',data[0]);set('ptBuilding',data[1]);
      panel.querySelectorAll('button').forEach((b,i)=>{b.textContent=data[2+i*2];b.dataset.to=data[3+i*2]});
    }
    function mount(){
      root=document.createElement('section');root.id='pt';root.setAttribute('aria-label','픽셀 타운');
      root.innerHTML='<div id="ptWorld" aria-hidden="true"></div>'+
        '<div id="ptHud">'+button('tools','<span id="ptBadge"></span><span class="pt-owner"><strong id="ptClub"></strong><span id="ptRank"></span></span><b class="pt-brand">YAGOBI</b>','pt-id pt-frame','오늘 요약과 기존 메뉴 열기')+
        '<div class="pt-right"><div class="pt-date pt-frame">'+sprite(7)+'<span id="ptDate"></span><button type="button" id="ptMenuButton" data-pt="menu" aria-label="설정과 도구" title="설정과 도구" aria-controls="ptMenu" aria-expanded="false">'+sprite(9)+'</button></div><div id="ptWin">'+['최소화','최대화','닫기'].map((v,i)=>'<button type="button" data-pt="win" data-kind="'+['min','max','close'][i]+'" aria-label="'+v+'">'+['−','□','×'][i]+'</button>').join('')+'</div></div></div>'+
        '<div id="ptMenu" class="pt-frame" hidden><strong id="ptStatus"></strong>'+button('tools','오늘 요약 · 전체 도구')+button('world','연동 점검')+'<button type="button" data-pt="world" data-to="years">시즌 타임머신</button>'+button('city','도시 배경')+button('settings','설정 · 화면 테마')+button('face-style','선수 얼굴 표시')+button('facepack','사진 폴더 연결')+button('refresh','지금 갱신')+button('sound','효과음 전환')+button('help','도움말')+button('restore','이전 테마로')+'</div>'+
        '<div class="pt-places">'+city.html()+world.markup()+stand.markup+'<button id="ptStars" data-pt="honours" title="1부 리그 우승 기록" hidden></button>'+button('game','','pt-hit pt-pitch','경기장으로')+button('squad','','pt-hit pt-field','훈련장으로')+button('rec','','pt-hit pt-hall','박물관으로')+
        button('game','<span id="ptStage"></span><strong id="ptOpp"></strong><span id="ptKick"></span>','pt-match')+
        button('squad','선수단','pt-pin pt-sq')+button('rec','기록실','pt-pin pt-rc')+button('buy','이적시장','pt-pin pt-buy')+button('play','클럽하우스','pt-pin pt-pub')+'</div>'+
        '<div class="pt-heading">'+button('venue','<small id="ptKicker"></small><strong id="ptTitle"></strong>','pt-caption pt-frame','이 방의 첫 화면')+
        button('schedule','<b id="ptGame"></b><small id="ptNext"></small>','pt-game pt-frame','일정과 경기 리포트')+'</div>'+
        '<div id="ptHall"><div class="pt-frame"><small id="ptLocation"></small><strong id="ptBuilding"></strong></div>'+button('hall','','pt-link pt-left')+button('hall','','pt-link pt-rightward')+'</div>'+
        '<nav aria-label="야고비 주요 메뉴" id="ptDock" class="pt-frame">'+houses.map((v,i)=>button(v,sprite(i)+'<span>'+names[i]+'</span>','pt-go','')).join('')+'</nav><button type="button" id="wtSummary" class="wt-summary pt-frame" data-pt="world" data-to="years">타임머신</button>';
      const reports=document.createElement('nav');reports.id='ptReport';reports.hidden=true;
      reports.setAttribute('aria-label','시즌 결산 메뉴');
      for(const old of document.querySelectorAll('#rsubs button[data-rv]')){
        const item=document.createElement('button');item.type='button';item.dataset.pt='review';item.dataset.page=old.dataset.rv;
        item.textContent=old.querySelector('span')?.textContent||old.textContent;reports.appendChild(item);
      }
      root.appendChild(reports);
      document.querySelector('.layout').before(root);
      // The kiosk and room art share a sheet. Guard it from the first map
      // and ignore late failures from a previous mount.
      const mounted=root;
      for(const src of ['/pt-atlas.webp','/pt-places.webp']){
        const probe=new Image();
        probe.onerror=()=>{if(root===mounted)fail()};
        probe.src=src;
      }
      places.connect();root.addEventListener('click',click);fit();window.addEventListener('resize',fit);
      document.addEventListener('pointerdown',onOutside,true);document.addEventListener('keydown',onKey,true);
    }
    const places=(()=>{
 const arr=x=>Array.isArray(x)?x.filter(Boolean):[];
 const esc=x=>String(x??'—').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
 const names=new Map();
 let currentClub='',lastSheet=null;
 function hash(s){
  const key=String(s),d=S.data||{},team=[d.club,d.career].join('|');
  if(currentClub!==team){currentClub=team;names.clear();lastSheet=null}
  if(lastSheet!==d.squad){
   lastSheet=d.squad;
   const taken=new Set(names.values());
   for(const p of arr(d.squad)){
    const nm=clean(p.name);if(!nm||names.has(nm))continue;
    if(taken.size===16)taken.clear();
    let n=seed(nm);while(taken.has(n))n=(n+1)%16;
    taken.add(n);names.set(nm,n);
   }
  }
  return names.get(key)??seed(key);
 }
 function seed(s){return [...s].reduce((a,c)=>(a*31+c.codePointAt(0))%65536,17)%16}

 const pos=n=>'--sx:'+(0.5+33*(n%4))+'%;--sy:'+(0.5+33*Math.floor(n/4))+'%';
 const portrait=p=>'<span class="px-pic" style="'+pos(hash(clean(p.name)))+'">'+Y.faceHtml(/^\d+$/.test(String(p.id))?p.id:null,p.name,'px-img')+'</span>';
 const player=(p,box='',extra='',attr='')=>'<button type="button" class="px-player '+box+'" data-pname="'+esc(p.name)+'" data-puid="'+esc(p.id??'')+'" '+attr+' title="'+esc(clean(p.name))+'">'+portrait(p)+'<b>'+esc(clean(p.name))+'</b>'+extra+'</button>';
 const data=(label,value,unit='')=>'<div class="px-data"><small>'+esc(label)+'</small><strong>'+esc(value==null||value===''?'—':value)+((value!=null&&value!=='')?'<i>'+esc(unit)+'</i>':'')+'</strong></div>';
 const info=(a,b,c)=>'<div class="px-line"><small>'+esc(a)+'</small><b>'+esc(b)+'</b><span>'+esc(c??'')+'</span></div>';
 const action=(k,n,sel=false)=>'<button type="button" class="px-action'+(sel?' chosen':'')+'" data-px="'+esc(k)+'">'+esc(n)+'</button>';
 const wrap=(k,body)=>'<div class="px-'+k+'">'+body+'</div>';
 const dates=s=>day(s).slice(5);
 const roles=['전체','GK','DF','MF','FW'];
 const role=p=>p.keeper||/GK|골키퍼/.test(p.pos)?1:/^(D(?!M)|[RCL]?B|[RL]?WB)|수비/.test(p.pos)?2:/^(ST|FW|CF|[RL]W)|공격수/.test(p.pos)?4:3;
 const ranking=(list,k)=>list.filter(p=>p[k]!=null&&p[k]!==''&&Number.isFinite(+p[k])).sort((a,b)=>b[k]-a[k]);
 const book={
 'squad@now':[1,'라커룸','오늘의 선수단'],'squad@list':[14,'선수 수첩','등록 선수'],'squad@xi':[0,'선발 명단','기록된 라인업'],'squad@mins':[1,'출전 기록','출전 시간'],'squad@grow':[2,'성장 기록','어린 선수'],
 'tactic':[0,'전술 보드','기록된 라인업'],'desk@check':[3,'메디컬 센터','부상자'],'desk@alert':[7,'계약 관리','계약 만료순'],'desk@value':[5,'급여 명세서','주급 현황'],'training':[1,'훈련장','출전 부담'],'youth':[2,'아카데미','유소년 선수'],
 'scout':[4,'스카우트 본부','포지션별 인원'],'market':[5,'이적 사무실','구단 재정'],'nsp':[6,'보강 작전실','포지션 깊이'],'desk@ledger':[7,'이적 장부','거래 내역'],'xfer':[12,'이적 일기','새로 온 선수'],
 'lobby':[8,'구단 박물관','시즌 기록'],'predict':[9,'순위 예측실','리그 현황'],'stats':[8,'선수 기록실','득점 · 도움'],'records':[7,'팀 기록실','시즌 최고 기록'],'rival':[10,'라이벌 관중석','순위 경쟁'],'lab':[9,'분석 컴퓨터','경기당 기록'],
 'trophy':[8,'명예의 전당','트로피 진열장'],'recap':[11,'시즌 상영관','최근 경기'],'diary':[7,'감독 일지','구단 소식'],'mcard':[14,'감독 카드','감독 프로필'],
 'story':[12,'구단 인쇄소','헤드라인'],'stand':[15,'가판대','구단 소식'],'club':[13,'기자회견장','다음 상대'],'fans':[10,'홈 응원석','서포터스 반응'],'club@shirts':[14,'유니폼 보관실','등번호순'],
 'cards':[14,'카드 가게','선수 앨범'],'deck':[14,'시즌 덱','최다 출전'],'ach':[8,'업적 보관실','수집 현황'],'bingo':[15,'시즌 빙고','이번 시즌 목표'],
 'matches':[6,'원정 노선도','다음 일정'],'comps':[11,'대회 안내소','참가 대회']
 };
 const reviews={home:[11,'시즌 결산'],table:[10,'리그와 대회'],players:[14,'선수 성적표'],market:[5,'이적 결산'],honours:[8,'시상식'],story:[12,'시즌 이야기'],timeline:[6,'시즌 연표'],club:[13,'구단 결산'],next:[0,'다음 시즌'],recap:[14,'리캡 이미지'],old:[7,'예전 결산 리포트']};
 let host=null,signature='',page='',owner='',filter=0,index=0,sort='goals',focus='',fold=false;
 function stop(){host?.remove();host=null;signature=owner=page='';filter=index=0;focus='';fold=false;delete body.dataset.pxPage}
 function act(e){
  const t=e.target.closest('button');if(!t)return;
  if(t.dataset.rchapter){by('ptReport').querySelector('[data-page="'+t.dataset.rchapter+'"]')?.click();return}
  if(t.dataset.pname){
   if(page==='youth'){
    const who=arr(S.data.youth?.players).find(p=>p.name===t.dataset.pname);
    const box=host.querySelector('.px-young');
    if(who&&box)box.textContent=[who.name,who.pos,who.age?who.age+'세':'',who.apps!=null?who.apps+'경기':'',who.minutes!=null?who.minutes+'분':''].filter(Boolean).join('  ·  ');
    return
   }
   if(t.classList.contains('px-pin')&&focus!==t.dataset.pname){focus=t.dataset.pname;signature='';draw();return}
   Y.openPlayer(t.dataset.puid?{name:t.dataset.pname,id:t.dataset.puid}:t.dataset.pname);return
  }
  const k=t.dataset.px;if(!k)return;
  if(k==='fold')fold=!fold;
  else if(k==='face-style'){configure(t);return}
  else if(k==='facepack'){Y.openFacePack?.();return}
  else if(k.startsWith('filter')){filter=Number(k.slice(6));index=0}
  else if(k==='prev'||k==='next')index+=k==='prev'?-1:1;
  else if(k==='goals'||k==='assists')sort=k;
  else {go(k);draw();return}
  signature='';draw();
 }
 function update({d,key,mode,label,club,col}){
  const rev=key.startsWith('rv-')?reviews[key.slice(3)]:null,meta=key.startsWith('rv-')?rev:book[key];
  if(mode!=='room'||!meta){if(host)stop();return false}
  if(!host?.isConnected){
   host=document.createElement('section');host.id='pxStage';host.addEventListener('click',act);
   by('view-now').before(host);signature='';
  }
  if(owner!==club||page!==key){owner=club;page=key;filter=index=0;focus='';fold=false;signature='';sort='goals'}
  if(body.dataset.pxPage!==key)body.dataset.pxPage=key;
  const sig=[key,d.version,d.gameDate,d.season,club,col,label,filter,index,sort,fold,focus,arr(d.squad).length].join('|');
  if(sig===signature&&host._data===d)return true;host._data=d;
  const [tile,title,sub]=meta;
  const ps=arr(d.squad).filter(p=>p.name),st=d.status||{},m=d.market||{},y=d.youth||{},fans=d.fans||{},rec=d.records||{},nx=arr(d.next),news=arr(d.news);
  const leaders=(field,count=3)=>ranking(ps,field).slice(0,count);
  const card=(p,v)=>player(p,'px-tile','<em>'+esc(v)+'</em>');
  const bio=p=>player(p,'px-bio','<em>'+esc([p.pos,p.number?'#'+p.number:''].filter(Boolean).join('  '))+'</em>')+wrap('metrics',data('출전',p.apps,'경기')+data('득점',p.goals,'골')+data('도움',p.assists,'개')+data('평점',p.rating)) ;
  const line=p=>player(p,'px-row','<em>'+esc(p.pos)+'</em><strong>'+esc(p.contract?day(p.contract):'—')+'</strong>');
  const table=arr(d.table),mine=table.findIndex(r=>yes(r.mine));
  const featured=ps.length;
  const group=g=>ps.filter(p=>role(p)===g);
  const tag=n=>'<strong class="px-marker">'+esc(n)+'</strong>';

  const back=host.contains(document.activeElement)?document.activeElement.dataset.px:null;
  let main='',tools='',kind='rail',caption=sub||label;
  if(!fold&&!rev)switch(key){
  case 'squad@list':case 'club@shirts':case 'cards':{
    const all=key==='club@shirts'?ps.filter(p=>p.number).sort((a,b)=>a.number-b.number):filter?group(filter):ps;
    const count=Math.max(1,Math.ceil(all.length/8));index=(index+count)%count;
    kind=key==='cards'?'album':key==='club@shirts'?'shirts':'roster';
    caption=all.length+'명  ·  '+(index+1)+' / '+count;
    if(key==='squad@list')tools=roles.map((v,i)=>action('filter'+i,v,i===filter)).join('')+action('face-style','얼굴 표시');
    if(count>1)tools+=action('prev','◀ 이전')+action('next','다음 ▶');
    main=wrap('tiles',all.slice(index*8,index*8+8).map(p=>card(p,key==='club@shirts'?'No. '+p.number:[p.pos,p.number?'#'+p.number:''].filter(Boolean).join(' · '))).join(''));break
  }
  case 'squad@xi':case 'tactic':{
    const xi=arr(d.lineup).filter(p=>p.name&&p.line!=null&&Number.isFinite(+p.line)&&+p.line>=0&&+p.line<=6).slice(0,11);
    if(!xi.length)break;
    const field=[...new Set(xi.map(p=>+p.line))].sort((a,b)=>b-a);
    const chosen=xi.find(p=>p.name===focus)||xi.at(-1);
    const selected=ps.find(p=>p.id!=null&&p.id===chosen.id)||ps.find(p=>p.name===chosen.name)||chosen;
    kind='tactics';caption=d.formation||sub;
    const pitch=wrap('pitch',field.map(i=>wrap('strip',xi.filter(p=>+p.line===i).map(p=>player(p,'px-pin'+(p===chosen?' chosen':''),'<small>'+esc(p.pos)+'</small>')).join(''))).join(''));
    const side=wrap('dossier',bio(selected)+action('squad@list','선수 수첩 열기 →'));
    main=key==='tactic'?pitch+side:side+pitch;break
  }
  case 'squad@now':
    kind='squad';tools=action('squad@list','선수 수첩')+action('tactic','전술 보드');
    main=wrap('metrics',data('등록 선수',ps.length,'명')+data('부상 명단',arr(d.injuries).length,'명')+data('포메이션',d.formation))+wrap('stars',['goals','assists','minutes'].map((k,i)=>{const p=leaders(k,1)[0];return p?card(p,['득점 ','도움 ','출전 '][i]+p[k]+['골','개','분'][i]):''}).join(''));break;
  case 'squad@mins':case 'training':case 'deck':{
    const k=key==='deck'?'apps':'minutes',list=leaders(k,5);
    kind=key==='deck'?'album':'minutes';
    main=wrap('bars',list.map(p=>player(p,'px-meter','<span><i style="width:'+Math.max(0,100*p[k]/(list[0][k]||1))+'%"></i></span><strong>'+esc(p[k])+(k==='apps'?'경기':'분')+'</strong>')).join(''));break
  }
  case 'squad@grow':case 'youth':
    kind='academy';main=wrap('tiles',(key==='youth'?arr(y.players):ps.filter(p=>p.age>0).sort((a,b)=>a.age-b.age)).slice(0,6).map(p=>card(p,[p.pos,p.age?p.age+'세':''].filter(Boolean).join(' · '))).join(''));
    if(key==='youth'&&arr(y.players).length)main=wrap('cadets',main+wrap('young',esc(y.previewTitle||'선수 얼굴을 눌러 보세요')));
    if(key==='youth'&&y.intakeDays!=null)caption='신입생 합류까지 '+y.intakeDays+'일';break;
  case 'desk@check':
    kind='medical';main=wrap('notes',arr(d.injuries).slice(0,3).map(p=>info(p.what,p.player,p.duration)).join('')||info('현황','부상 기록 없음',''))+wrap('metrics',[1,2,3,4].map(i=>data(roles[i],group(i).length,'명')).join(''));break;
  case 'desk@alert':
    kind='contracts';main=wrap('notes',ps.filter(p=>p.contract).sort((a,b)=>String(a.contract).localeCompare(b.contract)).slice(0,4).map(line).join(''));break;
  case 'desk@value':case 'market':
    kind='finance';main=wrap('metrics',(key==='market'?data('영입 지출',m.paid)+data('방출 수입',m.received)+data('순지출',m.net):data('주급 합계',m.wages)+data('주급 예산',m.wageBudget)))+
     (m.budgetRaw>0&&m.wagesRaw>=0?wrap('wage','<b>주급 예산 사용률</b><span><i style="width:'+Math.min(100,m.wagesRaw/m.budgetRaw*100)+'%"></i></span>'+tag(Math.round(m.wagesRaw/m.budgetRaw*100)+'%')):'');
    tools=action('desk@ledger','이적 장부')+action('desk@value','주급 관리');break;
  case 'scout':case 'nsp':
    kind=key;main=wrap('depth',[1,2,3,4].map(i=>'<div>'+data(roles[i],group(i).length,'명')+wrap('dots',group(i).slice(0,14).map(p=>'<i title="'+esc(clean(p.name))+'"></i>').join(''))+'</div>').join(''));
    tools=action('nsp','보강판')+action('desk@alert','계약 관리');break;
  case 'desk@ledger':case 'xfer':{
    kind='ledger';
    const deals=(rows,t)=>wrap('notes',tag(t)+arr(rows).slice(0,3).map(v=>info(v.club,v.player,v.fee)).join(''));
    main=deals(m.arrivals,'영입')+deals(m.departures,'방출');break
  }
  case 'lobby':case 'stats':{
    kind='podium';tools=action('goals','득점',sort==='goals')+action('assists','도움',sort==='assists');
    const top=leaders(sort);main=wrap('winners',top.map((p,i)=>player(p,'px-winner','<strong>'+esc(p[sort])+(sort==='goals'?'골':'도움')+'</strong>')).join(''))+(key==='lobby'?wrap('metrics',data('리그',st.position,'위')+data('승점',st.points)+data('트로피',d.trophyTotal,'개')):'');break
  }
  case 'rival':case 'predict':{
    kind='ladder';const ix=mine<0?0:Math.max(0,mine-1);
    main=wrap('notes',table.slice(ix,ix+3).map(t=>wrap(yes(t.mine)?'our':'other',info(t.pos+'위',clean(t.team),t.points+'점'))).join(''))+wrap('metrics',data('남은 경기',st.remaining)+data('선두',st.leader));break
  }
  case 'lab':case 'records':{
    const avg=x=>x!=null&&st.played>0?(+x/st.played).toFixed(2):null;
    main=wrap('metrics',key==='lab'?data('평균 승점',avg(st.points))+data('평균 득점',avg(st.goalsFor))+data('평균 실점',avg(st.goalsAgainst)):data('최다 연승',rec.longestWin,'경기')+data('최다 무패',rec.longestUnbeaten,'경기')+data('무실점',rec.cleanSheets,'경기'));break
  }
  case 'trophy':case 'comps':
    kind='cabinet';main=wrap('shelf',arr(key==='trophy'?d.trophies:d.cups).slice(0,4).map(t=>data(t.name,key==='trophy'?arr(t.seasons).join(' · '):t.outcome)).join(''));break;
  case 'matches':case 'recap':case 'club':
    kind=key==='recap'?'film':'journey';main=wrap('route',arr(key==='recap'?d.recent:nx).slice(0,key==='club'?1:5).map(r=>'<div>'+tag(dates(r.date))+data(clean(r.opp),key==='recap'?[r.gf,r.ga].join(' – '):r.home?'홈':'원정')+'</div>').join(''));tools=action('game','매치센터 열기');break;
  case 'story':case 'stand':case 'diary':
    kind=key;main=wrap('press',news.slice(0,key==='story'?1:3).map(n=>info(n.kicker,n.title,n.text)).join(''));break;
  case 'fans':
    kind='fans';main=wrap('press',info(fans.label,fans.text,arr(fans.trends).slice(0,3).map(n=>'#'+n).join('  ')));break;
  case 'mcard':case 'ach':{
    const lv=d.level||{},a=d.achievements||{};kind='badge';main=wrap('metrics',key==='mcard'?data('레벨',lv.level)+data('칭호',lv.title)+data('특기',lv.specialty):data('점수',a.score)+data('획득',a.codexEarned,'개')+data('전체 업적',a.codexTotal,'개'));break
  }
  case 'bingo':main=wrap('notes',arr(d.missions).slice(0,3).map(a=>info(a.category,a.name,a.status)).join(''));break
  }
  if(rev){kind='review';
   const ks=Object.keys(reviews),i=ks.indexOf(key.slice(3));
   caption=i<9?'시즌 결산  ·  '+String(i+1).padStart(2,'0')+' / 09':'시즌 결산';
   const turn=n=>'<button type="button" class="px-action" data-rchapter="'+ks[n]+'">'+(n<i?'◀ ':'')+esc(reviews[ks[n]][1])+(n>i?' ▶':'')+'</button>';
   tools=(i>0&&i<9?turn(i-1):'')+(i<8?turn(i+1):turn(0));main=''}
  if(key==='squad@now'&&featured)caption=club;
  if(!rev&&(!main||!main.replace(/<[^>]*>/g,'').trim())){kind='brief';main='';caption='아래에서 세부 기록 확인'}
  if(key==='training'||key==='youth'){
   const fac=city.facility(d,key);
   if(fac.label||fac.step)caption=(key==='youth'?'유소년 시설':'1군 훈련 시설')+'  ·  '+(fac.label||'')+(fac.step?'  '+fac.step+'단계':'');
  }
  const art='<div class="px-art"  aria-hidden="true" style="'+pos(tile)+'"><i></i></div>';
  host.dataset.format=kind;host.classList.toggle('folded',fold);host.setAttribute('aria-label',title);
  const markup=art+wrap('stagebody',wrap('title','<h2>'+esc(title)+'</h2><span>'+esc(caption)+'</span>'+wrap('tools',tools)+(rev?'':action('fold',fold?'펼치기':'접기')))+(fold?'':wrap('main',main)));
  if(host._markup!==markup){
   host._markup=markup;host.innerHTML=markup;
   host.querySelectorAll('.px-pic .initials').forEach(n=>stamp(n));
   if(key==='squad@list'&&!fold){
    const totals=document.createElement('span');totals.dataset.photoCount='';totals.className='px-photo-count';totals.setAttribute('role','status');
    host.querySelector('.px-stagebody').appendChild(totals);reportPhotos();
   }
  }
  if(back)[...host.querySelectorAll('[data-px]')].find(b=>b.dataset.px===back)?.focus({preventScroll:true});
  signature=sig;return true
 }
 // Graphics resolver stays native. Only the element revealed by faceHtml is decorated.
 const faceKey='yagobi.pixel-town.missing-face.v1';
 const labels={pixel:'픽셀 초상',shirt:'등번호 유니폼',letters:'이니셜',silhouette:'실루엣'};
 let preference='pixel',modal=null,origin=null,probe=null,photoFrame=0,broken=false;
 const readMode=()=>{try{const v=localStorage.getItem(faceKey);return Object.hasOwn(labels,v)?v:'pixel'}catch(_){return preference}};
 function initials(n){
  const parts=String(n||'').trim().split(/[ .\-]+/).filter(Boolean);
  return (parts.length>1?parts[0][0]+parts.at(-1)[0]:Array.from(parts[0]||'?').slice(0,2).join('')).toUpperCase();
 }
 function loadArt(){
  if(probe||broken)return;
  const img=probe=new Image();
  img.onerror=()=>{
   if(probe!==img)return;
   broken=true;
   if(preference==='pixel')applyMode('shirt',false);
   if(modal){modal.querySelector('[data-choice="pixel"]').disabled=true;modal.querySelector('[data-notice]').textContent='초상 파일을 찾지 못해 유니폼을 사용해요.';choose(preference)}
  };
  img.src='/pt-people.webp';
 }
 function applyMode(k,persist){
  preference=Object.hasOwn(labels,k)?k:'pixel';
  if(preference==='pixel'&&broken)preference='shirt';
  if(persist)try{localStorage.setItem(faceKey,preference)}catch(_){}
  if(html.dataset.ptFace!==preference)html.dataset.ptFace=preference;
  reportPhotos();
 }
 function stamp(face,player){
  if(!face?.classList.contains('initials')||face.hasAttribute('data-px-face'))return;
  const row=face.closest('[data-pname],[data-pid]');
  const nm=clean(player?.name||face.title||row?.dataset.pname||row?.dataset.pid);
  if(!nm)return;
  const uid=row?.dataset.puid||row?.dataset.puid0;
  const roster=S.data?.squad||[];
  const p=player||(uid&&roster.find(p=>String(p.id)===uid))||roster.find(p=>clean(p.name)===nm);
  const n=hash(nm);
  face.dataset.pxFace=String(n);
  const no=String(p?.number??'');
  face.dataset.pxShirt=/^[0-9]{1,3}$/.test(no)&&+no>0?no:'–';
  face.dataset.pxInitials=initials(nm);
  face.style.setProperty('--sx',(0.5+33*(n%4))+'%');
  face.style.setProperty('--sy',(0.5+33*Math.floor(n/4))+'%');
  if(!face.hidden&&preference==='pixel')loadArt();
 }
 function reportPhotos(){
  if(photoFrame||!host||page!=='squad@list'||document.hidden)return;
  photoFrame=requestAnimationFrame(()=>{
   photoFrame=0;
   const summary=host?.querySelector('[data-photo-count]');
   if(!summary)return;
   let actual=0,alt=0;
   for(const pic of host.querySelectorAll('.px-pic')){
    const img=pic.querySelector('img');
    if(img&&!img.hidden&&img.complete&&img.naturalWidth>=8&&img.naturalHeight>=8){actual++;pic.title='그래픽 팩 사진'}
    else if(!img||img.hidden){alt++;pic.title='사진 없음 · '+labels[preference]}
   }
   const str='현재 페이지　사진 '+actual+'명　·　'+labels[preference]+' '+alt+'명';
   if(summary.textContent!==str)summary.textContent=str;
  });
 }
 function sourceEvent(e){
  const img=e.target;
  if(img.tagName!=='IMG'||!img.getAttribute('src')?.startsWith('/img/face/'))return;
  const face=img.nextElementSibling;
  if(!face?.classList.contains('initials'))return;
  if(special&&/^#[0-9a-f]{6}$/i.test(S.data?.color)){
   const c=S.data.color;
   body.style.setProperty('--pt-kit',c);
   const [r,g,b]=c.match(/[0-9a-f]{2}/gi).map(x=>parseInt(x,16));
   body.style.setProperty('--pt-trim-color',r*.299+g*.587+b*.114>148?'#21182e':'#fff7dc');
  }
  if(e.type==='error'||img.naturalWidth<8||img.naturalHeight<8){
   img.hidden=true;face.hidden=false;stamp(face);
   if(preference==='pixel')loadArt();
  }
  if(img.closest('#pxStage'))reportPhotos();
 }
 function faces(live){
  const drawer=by('drawer');
  if(drawer&&!drawer.hidden)drawer.querySelectorAll('.pd-face.initials:not([data-px-face])').forEach(n=>stamp(n,S.player?.row));
  if(live)return;
  by('main')?.querySelector('.view.on')?.querySelectorAll('.jback.initials[title]:not([hidden]):not([data-px-face]),tr[data-pid] .initials:not([hidden]):not([data-px-face])').forEach(n=>stamp(n));
 }
 function choose(k){
  if(!modal)return;
  for(const card of modal.querySelectorAll('[data-choice]')){
   const checked=card.dataset.choice===k;card.setAttribute('aria-pressed',String(checked));
   card.querySelector('.pt-check').textContent=checked?'선택됨':'';
  }
 }
 function dismiss(back=true){
  const pane=modal;modal=null;
  if(pane){if(pane.open)pane.close();pane.remove()}
  if(back&&origin?.isConnected)origin.focus({preventScroll:true});
  origin=null;
 }
 function configure(from){
  if(modal)return;
  origin=from;
  const p=arr(S.data?.squad).find(p=>p.name&&p.number===9)||arr(S.data?.squad).find(p=>p.number&&p.name);
  const sample=p||{name:'김민우',number:9};
  const pane=modal=document.createElement('dialog');
  pane.id='ptPortraits';pane.setAttribute('aria-labelledby','ptPortraitTitle');pane.setAttribute('aria-describedby','ptPortraitDesc');
  pane.innerHTML='<header><div><small>PIXEL TOWN　/　선수 수첩</small><h2 id="ptPortraitTitle">선수 얼굴 표시</h2></div><button type="button" data-dismiss aria-label="닫기">×</button></header>'+
   '<div class="pt-pad"><p id="ptPortraitDesc"><b>그래픽 팩 사진을 먼저 사용해요.</b> 사진이 없는 선수에게 보여 줄 모습을 고르세요.</p>'+
   '<div class="pt-examples">'+Object.entries(labels).map(([k,v])=>'<button type="button" data-choice="'+k+'"><i class="pt-check"></i><span class="initials" aria-hidden="true"></span><b>'+v+'</b></button>').join('')+'</div>'+
   '<p data-notice>예시 선수　'+esc(clean(sample.name))+'　·　등록된 등번호가 없으면 – 로 표시해요.</p></div>'+
   '<footer><button type="button" data-folder>사진 폴더</button><span></span><button type="button" data-dismiss>취소</button><button type="button" data-apply>선택 적용</button></footer>';
  for(const face of pane.querySelectorAll('.initials'))stamp(face,sample);
  choose(preference);
  if(broken){pane.querySelector('[data-choice="pixel"]').disabled=true;pane.querySelector('[data-notice]').textContent='초상 파일을 찾지 못했어요. 다른 모습을 골라 주세요.'}
  pane.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  pane.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();dismiss()}e.stopPropagation()});
  pane.addEventListener('click',e=>{
   const t=e.target.closest('button');
   if(!t)return;
   if(t.dataset.choice){choose(t.dataset.choice);return}
   const k=pane.querySelector('[aria-pressed="true"]')?.dataset.choice;
   if(t.hasAttribute('data-apply')&&k)applyMode(k,true);
   const pack=t.hasAttribute('data-folder');dismiss();
   if(pack)Y.openFacePack?.();
  });
  body.appendChild(pane);pane.showModal();pane.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});loadArt();
 }
 function storeChanged(e){if(e.key===faceKey)applyMode(readMode(),false)}
 // The scorer renderer sometimes returns initials without a companion IMG.
 // Only decorate these two fallback tags. Native photos, timing and data are left intact.
 const restore=[];
 function patchCard(){
  const api=Y.mods?.fjcard;if(!api||restore.length)return;
  for(const method of ['goal','calm']){
   const prev=api[method];
   if(typeof prev!=='function')continue;
   function show(d,sh){
    const r=prev.apply(this,arguments);
    try{
     if(!r||sh?.photo||!sh?.who||!r.html?.includes('class="initials '))return r;
     const nm=clean(sh.who),p=(d?.squad||[]).find(s=>s&&clean(s.name)===nm);
     const markup=r.html.replace(/<span class="initials (f7face|fjq-img)"[^>]*>/,(tag)=>{
      const face=document.createElement('span');face.className='initials';stamp(face,p||{name:nm});
      const attr=Array.from(face.attributes).filter(a=>a.name.startsWith('data-px-')).map(a=>a.name+'="'+esc(a.value)+'"').join(' ');
      const painted=tag.replace('style="','style="'+face.style.cssText+' ').replace('<span ','<span '+attr+' ');
      return painted;
     });
     return markup===r.html?r:{...r,html:markup};
    }catch(_){return r}
   }
   try{api[method]=show;restore.push(()=>{if(api[method]===show)api[method]=prev})}catch(_){}
  }
 }
 function onCardModule(e){if(e.target.tagName==='SCRIPT'&&/\/mod-fjcard\.js/.test(e.target.src))patchCard()}
 function connect(){
  document.addEventListener('load',onCardModule,true);patchCard();
  applyMode(readMode(),false);
  document.addEventListener('error',sourceEvent,true);document.addEventListener('load',sourceEvent,true);
  window.addEventListener('storage',storeChanged);
 }
 function disconnect(){
  document.removeEventListener('load',onCardModule,true);
  while(restore.length)restore.pop()();
  dismiss(false);
  document.removeEventListener('error',sourceEvent,true);document.removeEventListener('load',sourceEvent,true);window.removeEventListener('storage',storeChanged);
  if(probe)probe.onerror=null;probe=null;broken=false;
  if(photoFrame)cancelAnimationFrame(photoFrame);photoFrame=0;
  document.querySelectorAll('[data-px-face]').forEach(n=>{delete n.dataset.pxFace;delete n.dataset.pxInitials;delete n.dataset.pxShirt;n.style.removeProperty('--sx');n.style.removeProperty('--sy')});
  delete html.dataset.ptFace;body.style.removeProperty('--pt-kit');body.style.removeProperty('--pt-trim-color');
 }
 return {stamp,portrait,update,stop,faces,configure,connect,disconnect};
})();

    function close(){
      centre.close();styleKey=streetKey='';world.stop();city.stop();stand.stop();places.stop();places.disconnect();
      if(root){window.removeEventListener('resize',fit);root.remove();root=null;document.removeEventListener('pointerdown',onOutside,true);document.removeEventListener('keydown',onKey,true);}
      document.querySelectorAll('[data-pt-previous]').forEach(b=>delete b.dataset.ptPrevious);
      delete body.dataset.pt;delete body.dataset.ptRoom;delete body.dataset.ptState;delete body.dataset.ptHall;
      paintKey=badgeKey=roomNow=lastClub='';overview=false;
    }
    function badge(d,club,base,col){
      const b=by('ptBadge'), key=[club,d.hasCrest,base,col].join('|');
      if(key===badgeKey)return;
      badgeKey=key;
      b.replaceChildren();
      const fallback=document.createElement('span');
      if(base)fallback.innerHTML=sprite(6);
      else{
        const words=club.trim().split(/\s+/);
        fallback.textContent=(/^[A-Za-z]/.test(club)&&words.length>1?words.map(w=>w[0]).slice(0,3).join(''):Array.from(club).slice(0,2).join('')).toUpperCase();
        fallback.className='pt-monogram';
      }
      b.appendChild(fallback);
      if(d.hasCrest){
        const img=new Image();img.alt='';img.hidden=true;
        img.onload=()=>{if(img.isConnected&&badgeKey===key&&img.naturalWidth){img.hidden=false;fallback.hidden=true;}};
        img.onerror=()=>{img.remove();fallback.hidden=false;};
        b.appendChild(img);img.src='/img/crest?v='+encodeURIComponent(d.club);
      }
    }
    // Re-colour red, maroon and amber kit pixels only inside the marked art regions.
    // Never writes the source files or touches FM. Draw once per room/colour, not per tick.
    function uniform(img,scene,band,color){
      const can=document.createElement('canvas'),w=can.width=img.naturalWidth||img.width,h=can.height=img.naturalHeight||img.height;
      const ctx=can.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
      const rgb=color.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16));
      const ranges=scene==='town-day'?[
        [.114,.29,.647,.435],[.065,.429,.203,.479],[.277,.439,.68,.595,1],
        [.085,.803,.135,.914],[.182,.834,.218,.911],[.383,.717,.428,.824],[.534,.715,.582,.803],[.746,.81,.802,.92],[.883,.854,.946,.951],
        [.843,.257,.911,.31],[.798,.488,.86,.523],[.59,.57,.64,.63]]:
          scene==='rooms-art'?[[.32,.052,.391,.222],[.406,.05,.499,.22],[.513,.05,.611,.22],[.62,.05,.72,.22],[.731,.05,.83,.22],[.844,.05,.935,.22],[.17,.68,.31,.845],[.66,.68,.80,.85]]:
          [[.83,0,1,.145],[.2,.15,.93,.215],[.15,.36,1,.665],[0,.855,1,1]];
      const frame=ctx.getImageData(0,0,w,h), p=frame.data;
      const denom=Math.max(92,...rgb), pale=rgb[0]*.28+rgb[1]*.62+rgb[2]*.1>175;
      const trim=pale?[49,55,75]:[237,240,252];
      for(const [x1,y1,x2,y2,roof] of ranges)for(let y=Math.floor(y1*h);y<y2*h;y++)
        for(let x=Math.floor(x1*w);x<x2*w;x++){
          const i=(y*w+x)*4,r=p[i],g=p[i+1],b=p[i+2];
          if(roof&&(y/h<.638-x/w*.319||y/h>.697-x/w*.339))continue;
          if(scene==='town-day'&&x1===.114&&y/h>.369&&x/w<.385)continue;
          if(scene!=='stadium-art'&&r>154&&g>104&&b<g*.58&&r>g*1.06&&r<g*1.84){
            const t=.38+.62*g/193;
            for(let c=0;c<3;c++)p[i+c]=Math.min(255,Math.round(trim[c]*t));
            continue;
          }
          if(r<44||r<g*1.4||r<b*1.035||g>145||g>69&&b>60)continue;
          if(scene==='stadium-art'&&g>50&&g>b*1.4)continue;
          const light=Math.min(1.32,r/204);
          for(let c=0;c<3;c++)p[i+c]=Math.min(255,Math.round(light*(14+rgb[c]*220/denom)+Math.max(0,r-205)*.4));
        }
      ctx.putImageData(frame,0,0);return can;
    }
    function venue(img,layer,style,occupancy){
      const can=document.createElement('canvas'),w=can.width=img.naturalWidth,h=can.height=img.naturalHeight;
      const g=can.getContext('2d');g.drawImage(img,0,0);
      if(layer){
       // Clip the registered stadium plate to the original site, preserving each skyline.
       const pts=style==='large'?[[.047,.596],[.047,.413],[.067,.38],[.103,.348],[.14,.33],[.21,.306],[.285,.28],[.37,.261],[.463,.248],[.531,.26],[.598,.295],[.657,.348],[.684,.402],[.68,.55],[.54,.65],[.36,.777],[.305,.76]]:
        [[.041,.596],[.041,.404],[.129,.333],[.143,.321],[.244,.291],[.364,.273],[.46,.264],[.574,.292],[.606,.32],[.689,.403],[.679,.55],[.54,.65],[.36,.777],[.305,.76]];
       g.save();g.beginPath();
       pts.forEach(([x,y],i)=>i?g.lineTo(w*x,h*y):g.moveTo(w*x,h*y));g.closePath();g.clip();
       g.drawImage(layer,0,h*.2,w*.7,h*.6);g.restore();
       if(style==='small'){
        // Restore the lamp supports where the roof has been replaced with terraces.
        for(const [x,y,y2] of [[.154,.29,.37],[.355,.271,.34],[.58,.263,.375]]){
         g.fillStyle='#524355';g.fillRect(Math.round(x*w),Math.round(y*h),3,Math.round((y2-y)*h));
         g.fillStyle='#e8d4b8';g.fillRect(Math.round(x*w),Math.round(y*h),1,Math.round((y2-y)*h));
        }
       }
      }
      if(occupancy!=null&&occupancy<99){
       // Deterministic seating pattern. The unoccupied fraction never changes match data.
       const runs=style==='large'?[[.195,.399,.367,.324,.246,.474,.386,.423],[.38,.324,.57,.353,.386,.423,.50,.45]]:
        style==='small'?[[.429,.388,.517,.402,.428,.417,.515,.433]]:
        [[.181,.434,.36,.368,.218,.479,.369,.428],[.383,.36,.565,.399,.384,.425,.504,.456]];
       for(const [a,b,c,d,e,f,i,j] of runs){
        for(let r=0;r<1;r+=.006/Math.max(.025,f-b))for(let t=0;t<1;t+=.004/(c-a)){
         const x=(a+(c-a)*t)*(1-r)+(e+(i-e)*t)*r,y=(b+(d-b)*t)*(1-r)+(f+(j-f)*t)*r;
         if((Math.floor(x*893)*17+Math.floor(y*1931)*37)%100<occupancy)continue;
         g.fillStyle='#372839e0';g.fillRect(Math.round(x*w),Math.round(y*h),Math.ceil(.004*w),Math.ceil(.005*h));
        }
       }
      }
      return can;
    }
    function art(scene,band,kit){
      const map=['town-day','coast','metro'].includes(scene),style=map?city.value?.park:null,occupancy=map?city.value?.ratio:null;
      const key=[scene,kit,style,occupancy].join('|'),host=by('ptWorld');
      if(host.style.getPropertyValue('--band')!==String(band))host.style.setProperty('--band',band);
      if(key===paintKey)return;
      paintKey=key;
      const src=getComputedStyle(host).getPropertyValue('--pt-'+scene).trim();
      host.dataset.art=scene;
      const img=new Image(),layer=map&&style!=='standard'?new Image():null;
      let finished=false;
      const apply=()=>{
        if(finished||!root||paintKey!==key||!host.isConnected||!img.naturalWidth||(layer&&!layer.naturalWidth))return;
        try{
          finished=true;
          let picture=map&&(layer||occupancy!=null)?venue(img,layer,style,occupancy):img;
          if(kit)picture=uniform(picture,map?'town-day':scene,band,kit);
          host.replaceChildren(picture);world.scene();
        }catch(_){host.replaceChildren(img)}
      };
      const error=()=>{if(paintKey===key&&root&&host.isConnected)fail()};
      if(layer){layer.onload=apply;layer.onerror=error;layer.src='/pt-'+style+'.webp'}
      img.onload=apply;img.onerror=error;img.src=src.slice(1,-1);
    }
    const yes=x=>x===true||x===1||/^true$/i.test(String(x));
    const day=x=>String(x||'').slice(0,10).replace(/-/g,'.');
    const clean=x=>x?(Y.cleanName?Y.cleanName(String(x)):String(x)):'';
    function render(r,key){
      const d=S.data;
      if(special||html.dataset.uiskin!=='pixel-town'||!d||!d.club||S.noClub||!r||!on()){
        if(root)close();return;
      }
      if(!root)mount();
      roomNow=r.k;
      const n=houses.indexOf(r.k);
      const report=key==='@report';
      const reviewMenu=by('ptReport'), selectedPage=S.rvPage||'home';
      if(reviewMenu.hidden!==!report)reviewMenu.hidden=!report;
      if(report)for(const item of reviewMenu.children)item.classList.toggle('sel',item.dataset.page===selectedPage);
      const reportLabel=report?reviewMenu.querySelector('button.sel')?.textContent:'';
      root.classList.toggle('pt-review',report);
      if(n<0){close();return;}
      const club=clean(d.club), base=/브래드포드|bradford/i.test(club);
      if(lastClub!==club){overview=false;lastClub=club;menu(false);if(by('ftip')&&root.matches(':hover'))by('ftip').style.display='none';}
      document.querySelectorAll('.celebrate.matchres .mr-team.me b').forEach(t=>{
        const box=t.closest('.celebrate.matchres');
        box.toggleAttribute('data-pt-previous',!!t.textContent&&clean(t.textContent)!==club);
      });
      if(n)overview=false;
      if(root.dataset.zoom!==body.style.zoom){root.dataset.zoom=body.style.zoom;fit();}
      const mode=n?'room':overview||d.archive||d.phase==='review'?'summary':'map';
      city.update(d,mode);
      const col=/^#[0-9a-f]{6}$/i.test(d.color||d.clubColor)?d.color||d.clubColor:base?'#832340':'#526391';
      if(root.style.getPropertyValue('--shirt')!==col){
        root.style.setProperty('--shirt',col);
        body.style.setProperty('--pt-kit',col);
        const [red,green,blue]=col.match(/[a-f0-9]{2}/gi).map(x=>parseInt(x,16));
        body.style.setProperty('--pt-trim-color',red*.299+green*.587+blue*.114>148?'#21182e':'#fff7dc');
        const hue=Math.round(Math.atan2(Math.sqrt(3)*(green-blue),2*red-green-blue)*180/Math.PI);
        root.style.setProperty('--pt-filter',Math.max(red,green,blue)-Math.min(red,green,blue)<24?'grayscale(1)':'hue-rotate('+hue+'deg)');
      }
      root.classList.toggle('pt-alt',!base);
      const me=(Array.isArray(d.table)?d.table:[]).find(row=>row&&yes(row.mine))||{}, status=d.status||{};
      const pos=me.pos||status.position, pts=me.points??status.points;
      const desc=[pos?('리그 '+pos+'위'):'',pts!=null&&pts!==''?'승점 '+pts:''].filter(Boolean).join('  ·  ')||d.division||d.season||'오늘 요약';
      const nx=(d.next||[])[0]||{},candidate=d.liveMatch?.match||{};
      const m=candidate.home&&candidate.away&&candidate.mineHome==null&&![clean(candidate.home),clean(candidate.away)].includes(club)?{}:candidate;
      const ft=Y.mcOver?Y.mcOver(m):/full[ -]?time/i.test(m.period||'')||yes(m.done);
      const active=yes(m.live)&&!ft,ht=active&&/half[ -]?time/i.test(m.period||'');
      const match=active||ft&&m.home&&m.away&&(!m.date||day(m.date)===day(d.gameDate));
      const home=m.mineHome==null?clean(m.home)===club:yes(m.mineHome);
      const opponent=clean(match?(home?m.away:m.home):nx.opp);
      const safe=match&&Y.spoilSc?Y.spoilSc(m,1):null;
      const score=safe&&safe.hs!=null&&safe.as!=null?(home?safe.hs+' : '+safe.as:safe.as+' : '+safe.hs):'';
      const stage=ht?'HALF TIME':active?'LIVE'+(m.time?'  '+(Y.mcMinute?Y.mcMinute(m):String(m.time).split(':')[0])+'′':''):match?'FULL TIME':nx.opp&&day(nx.date)===day(d.gameDate)?'MATCH DAY':nx.opp?'NEXT MATCH':'MATCH CENTER';
      const min=parseInt(m.time,10), goalTime=inc=>Math.max(-100,...(Array.isArray(inc)?inc:[]).filter(e=>e&&String(e.type)==='1').map(e=>parseInt(e.time,10)).filter(v=>v<=min));
      const a=goalTime(home?m.hInc:m.aInc), b=goalTime(home?m.aInc:m.hInc);
      const goal=active&&!ht&&safe&&!safe.wait&&(home?safe.hs:safe.as)>0&&a>b&&min-a<=4;
      const conceded=active&&!ht&&safe&&!safe.wait&&(home?safe.as:safe.hs)>0&&b>a&&min-b<=4;
      const state=ht?'ht':goal?'goal':active?'live':match?'ft':'pre';
      stand.sync(d,mode,!!(active||safe?.wait||(yes(candidate.live)&&!yes(candidate.done)&&!/^full[ -]?time$/i.test(candidate.period||''))));
      world.sync(d,mode,!!(active||safe?.wait||yes(candidate.live)&&!yes(candidate.done)&&!/^full[ -]?time$/i.test(candidate.period||'')));
      street(d,mode==='map'&&!active&&!safe?.wait&&!yes(candidate.live));
      const tag=flat(r).find(t=>t[0]===key);
      const label=String(tag?tag[1]:r.n).replace(/^[^가-힣A-Za-z0-9]+/u,'');
      set('ptClub',club);set('ptRank',desc);set('ptDate',day(d.gameDate)||d.season||'야고비');
      set('ptStatus',by('liveText')?.textContent||'야고비');
      badge(d,club,base,col);
      set('ptStage',!match&&mode==='map'&&city.value?.derby||stage);set('ptOpp',opponent?(score?score+'  ':'vs ')+opponent:'다음 경기 미정');
      by('ptOpp').classList.toggle('pt-long',by('ptOpp').textContent.replace(/[A-Za-z0-9 ]/g,'').length>6||by('ptOpp').textContent.length>12);
      set('ptKick',match&&ft?'경기 결과  ▶':'매치센터  ▶');
      set('ptKicker',report?'시즌 결산':n===1?stage:['오늘','중계석','라커룸','이적 사무실','구단 박물관','서포터스 펍'][n]);
      set('ptTitle',report?reportLabel||'결산 리포트':key!=='game'?label:goal?'우리 팀 득점!':conceded?'상대 팀 득점':ht?'하프타임':active?'경기 중':match?'경기 종료':'다음 경기');
      set('ptGame',opponent?(score?score+'  ':'vs ')+opponent:desc);
      set('ptNext',match?[m.comp,ht?'하프타임':ft?'경기 종료':m.time].filter(Boolean).join(' · '):[day(nx.date),nx.comp||d.division].filter(Boolean).join(' · '));
      const hasWin=by('winBtns')&&!by('winBtns').hidden;
      const win=by('ptWin');if(win.hidden!==!hasWin)win.hidden=!hasWin;root.classList.toggle('pt-has-win',!!hasWin);

      for(const btn of by('ptDock').children){
        const sel=btn.dataset.pt===r.k&&mode!=='summary';btn.classList.toggle('sel',sel);
        if(sel&&!btn.hasAttribute('aria-current'))btn.setAttribute('aria-current','page');else if(!sel&&btn.hasAttribute('aria-current'))btn.removeAttribute('aria-current');
      }
      if(body.dataset.pt!==mode)body.dataset.pt=mode;if(body.dataset.ptRoom!==r.k)body.dataset.ptRoom=r.k;if(body.dataset.ptState!==state)body.dataset.ptState=state;
      let show=false;
      try{show=places.update({d,key:report?'rv-'+selectedPage:key,mode,label:report?reportLabel:label,state,match,club,col});}
      catch(err){console.warn('Pixel Town pages fallback',err);fail();return;}
      places.faces(active);
      const entrance=show&&!report&&Object.hasOwn(doors,key);
      body.toggleAttribute('data-pt-hall',entrance);
      if(entrance)enter(key);
      if(show&&!entrance&&paintKey){paintKey='';by('ptWorld').replaceChildren()}
      if(mode!=='summary'&&(!show||entrance))art(n?scenes[n]:city.scene,n===1&&goal?2:bands[n],base?'':col);
    }
    function paint(r,key){
      try{render(r,key);}catch(err){console.warn('Pixel Town fallback',err);fail();}
    }
    return {paint,close,connectFaces:places.connect};
  })();

window.YgTown={
 draw,tick,
 start(recover){
  if(active)return;
  active=true;fail=()=>{const st=window.YG&&YG.state;if(st&&(st.fails||st.offline)){stamp='';return}if(active){window.YgTown.stop();recover()}};   // fable 9.3 S-2: FM away/restarting = keep the theme, retry on next tick
  const css=style=document.createElement('link');css.rel='stylesheet';css.href='/v6-pixel-town.css?v=140';
  css.onerror=()=>{if(style===css)fail()};
  css.onload=()=>{
   if(!active||style!==css)return;
   if(getComputedStyle(document.documentElement).getPropertyValue('--pt-ready').trim()!=='140'){fail();return}
   ready=true;
   if(!/[?&](mini|overlay|note|win)=/.test(location.search)){attach('addEventListener');draw()}else pixelTown.connectFaces()
  };
  document.head.appendChild(css);
 },
 stop(){if(!active)return;active=false;ready=false;stamp='';attach('removeEventListener');cancelAnimationFrame(raf);raf=0;pixelTown.close();style?.remove();style=null}
};
})();
