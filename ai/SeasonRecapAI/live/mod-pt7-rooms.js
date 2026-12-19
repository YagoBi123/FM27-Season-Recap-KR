// These rooms project YG's current snapshot. They never submit a game action.
(function(Y){
  'use strict';
  const $=x=>document.querySelector(x),body=document.body,nav=Y.mods.yg5;
  const esc=x=>Y.esc(String(x??'')),rows=x=>Array.isArray(x)?x.filter(v=>v&&typeof v==='object'):[];
  const known=x=>x!==''&&x!=null&&Number.isFinite(+x), val=x=>known(x)?(+x).toLocaleString('ko-KR'):'—';
  const date=x=>{
    const s=String(x||'').slice(0,10);
    return /^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s?s:''
  };
  const md=x=>date(x)?date(x).slice(5).replace('-','.'):'날짜 미정',place=x=>x===true?'홈':x===false?'원정':'장소 미정';
  const own=(x,d)=>x&&(!x.club||x.club===d.club)&&(!x.career||x.career===d.career)&&(!x.season||x.season===d.season)&&!x.projected&&!x.archive;
  const league=d=>rows(d.table).filter(x=>own(x,d)&&x.team&&!x.predicted).sort((a,b)=>a.pos-b.pos);
  const mine=d=>league(d).find(x=>x.mine&&x.team===d.club)||league(d).find(x=>x.team===d.club);
  const rank=x=>x?.pos>0?val(x.pos)+'위':'순위 미확인';
  const fixtures=d=>rows(d.next).filter(g=>own(g,d)&&g.opp&&(!g.date||date(g.date)&&date(g.date)>=date(d.gameDate)));
  const signature=g=>JSON.stringify([g.date,g.opp,g.home,g.comp]), person=p=>JSON.stringify([p.id,p.name]);
  const roster=d=>rows(d.squad).filter(p=>p.name&&own(p,d)),same=(a,b)=>a?.id&&b?.id&&String(a.id)===String(b.id)&&a.name===b.name;
  const action=(k,label,cls='',on)=>`<button type="button" data-p7="${esc(k)}" class="${cls}"${on==null?'':' aria-pressed="'+!!on+'"'}>${label}</button>`;
  const title=(label,tail='')=>`<div class="p7-label"><h3>${label}</h3><span>${tail}</span></div>`;
  const stats=a=>`<div class="p7-stats">${a.map(([k,v])=>`<div><small>${k}</small><b>${v}</b></div>`).join('')}</div>`;
  const art=(n,content='')=>`<div class="p7-scene p7-scene${n}">${content}</div>`;
  const empty=s=>'<p class="p7-none">'+s+'</p>';
  const foot=(a,b)=>`<footer>${a}${b}</footer>`;
  let box,link,returnBtn,scope,key,sub='',chosen='',fx='',filter='',sort='apps',native=false,ready=false;
  const pages={ach:'업적 도감',fans:'서포터스 펍',youth:'아카데미',lobby:'구단 기록관',story:'마을 신문',cards:'카드 진열대',game:'경기 준비','squad@list':'1군 라커룸',market:'영입과 이탈'};
  function board(d,team){
    const all=league(d),leader=all.find(x=>x.pos===1),m=mine(d),r=all.find(x=>x.team===team);
    const around=all.filter(x=>x===m||x===r||Math.abs(x.pos-(m?.pos||1))<=2).slice(0,6);
    const hi=Math.max(1,...all.map(x=>+x.points||0));
    const list=around.map(x=>`<div class="p7-rank ${x===m?'our':''}"><span>${rank(x)}</span><b>${esc(x.team)}</b><small>${val(x.played)}경기</small><i><i style="width:${Math.max(0,+x.points||0)*100/hi}%"></i></i><b>${val(x.points)}</b></div>`).join('');
    return title(m?.pos<=4?'선두 경쟁':'리그 순위',leader?'승점':'')+(list||empty('순위표를 기다려요.'))
  }
  function live(d){
    const raw=d.liveMatch?.match||rows(d.liveMatch?.scores).find(x=>x.mine&&x.live&&!x.done);
    if(!raw||!raw.live&&!raw.done||!own(raw,d)||!raw.live&&raw.date&&date(raw.date)!==date(d.gameDate))return;
    const home=raw.mineHome??(raw.home===d.club?true:raw.away===d.club?false:null);
    if(home==null||raw.home&&raw.away&&![raw.home,raw.away].includes(d.club)&&!raw.mine)return;
    const safe=Y.spoilSc?.(raw,1),wait=!safe||safe.wait||!known(raw.hs)||!known(raw.as);
    const finished=!!(raw.done||Y.mcOver?.(raw));
    return {home,opp:home?raw.away:raw.home,date:raw.date,comp:raw.comp,wait,finished,
      clock:finished?'경기 종료':/half[ -]?time/i.test(raw.period||'')?'하프타임':esc(raw.time||'경기 중'),
      score:wait?'점수 대기':esc(home?safe.hs:safe.as)+' : '+esc(home?safe.as:safe.hs)}
  }
  function meetings(g,d){
    return rows(g?.meetings).filter(a=>date(a.date)&&date(a.date)<=date(d.gameDate)&&!a.multi&&!a.replay&&known(a.gf)&&known(a.ga)&&
      (!a.club||a.club===d.club)&&(!a.opp||a.opp===g.opp)).sort((a,b)=>date(b.date).localeCompare(date(a.date)))
  }
  const result=g=>g?place(g.home)+' '+val(g.gf)+'–'+val(g.ga)+' '+(+g.gf>+g.ga?'승':+g.gf<+g.ga?'패':'무'):'맞대결 기록이 없어요';
  function pitch(d){
    const list=rows(d.lineup).filter(x=>x.name&&own(x,d)).slice(0,11);
    const columns=[...new Set(list.map(p=>p.line))].sort((a,b)=>a-b);
    return title('최근 등록 배치','선발 미확정')+(list.length?`<div class="p7-pitch">${columns.map(line=>'<div>'+list.filter(p=>p.line===line).map(p=>{
      const q=roster(d).find(r=>same(r,p));
      return `<span title="${esc(p.name)}"><b>${esc(q?.number||p.pos||'·')}</b>${esc(p.name.split(' ').pop())}</span>`
    }).join('')+'</div>').join('')}</div>`:empty('등록 명단을 기다려요.'))+foot(esc(d.formation),action('pitch','경기표로 돌아가기'))
  }
  function match(d){
    const m=live(d),next=fixtures(d).slice(0,3),g=m||next.find(x=>signature(x)===fx)||next[0],t=m?.wait?[]:league(d);
    const info=x=>`<div><b>${esc(x||'상대 미정')}</b><small>${((r)=>r?rank(r)+'　·　'+val(r.points)+'점':'')(t.find(r=>r.team===x))}</small></div>`;
    const n=g&&date(g.date)&&date(d.gameDate)?(Date.parse(g.date)-Date.parse(d.gameDate))/86400000:null;
    const a=meetings(g,d)[0];
    const hero=art(1)+(g?`<div class="p7-versus">${info(d.club)}<div><small>${m?m.clock:md(g.date)+'　·　'+place(g.home)}</small><strong>${m?m.score:n==null?'VS':n?'D−'+n:'오늘'}</strong><small>${esc(g.comp)}</small></div>${info(g.opp)}</div>`:empty('다음 경기를 기다려요'))+
      (m?empty(m.wait?'공개할 점수를 기다려요.':m.finished?'경기가 끝났어요. 리포트를 확인해 보세요.':'중계실에서 경기 흐름을 확인해 보세요.'):
        `<div class="p7-meet"><b>직전 맞대결</b><span>${a?date(a.date).replaceAll('-','.') :''}</span><b>${result(a)}</b></div>`)+
      foot(action('pitch','최근 등록　'+esc(d.formation||'배치')+' · 선발 미확정'),m?.wait?'':!m&&g!==next[0]?action('go:matches','일정 보기 →','p7-gold'):action('original',m?.finished?'리포트 보기 →':m?'중계실 열기 →':'경기 상세 →','p7-gold'));
    const list=next.map((x,i)=>action('fixture:'+i,`<span>${md(x.date)}</span><small>${place(x.home)}</small><b>${esc(x.opp)}</b><span>${rank(t.find(r=>r.team===x.opp))}</span><small>${result(meetings(x,d)[0])}</small>`,'p7-ticket',x===g)).join('');
    return `<section>${sub==='notes'&&!m?notebook(d):sub==='pitch'?pitch(d):hero}</section><section>${title('다음 일정',action('go:matches','일정 전체 ↗'))}${m?empty(m.wait?'경기 중에는 새 기록을 잠시 가려요.':'진행 상황은 전광판에서 확인해요.'):list||empty('다음 경기를 기다려요')}<div class="p7-below">${m?.wait?'':sub==='cup'&&!m||!m&&g?.league===false&&sub!=='league'?cup(d):board(d,g?.opp)}</div></section>`
  }
  const validContract=(p,d)=>date(d.gameDate)&&date(p.contract)>=date(d.gameDate)?date(p.contract):'';
  function teamModel(d){
    const all=roster(d),cutoff=new Date(date(d.gameDate)||NaN);
    const end=new Date(cutoff);end.setUTCMonth(end.getUTCMonth()+6);
    const hurt=all.filter(p=>p.injured===true),due=all.filter(p=>validContract(p,d)&&Date.parse(p.contract)<=end.getTime());
    const list=(filter==='hurt'?hurt:filter==='due'?due:all).slice().sort((a,b)=>(+b[sort]||0)-(+a[sort]||0));
    const p=list.find(x=>person(x)===chosen)||list[0];
    return {p,list,hurt,due}
  }
  const form=p=>stats([['출전',val(p.apps)+'경기'],['득점',val(p.goals)+'골'],['도움',val(p.assists)+'개']]);
  function team(d){
    if(sub==='duo')return comparison(d);
    const {p,list,hurt,due}=teamModel(d);
    const rail=action('filter:hurt','부상 표시　'+hurt.length+'명','',filter==='hurt')+action('filter:due','6개월 내 계약 만료　'+due.length+'명','',filter==='due')+action('filter:','전체','',!filter);
    if(!p)return '<section>'+art(2)+empty('해당하는 선수가 없어요.')+'</section><section>'+title('코치의 확인판')+rail+'</section>';
    const first=Math.max(0,Math.min(list.length-5,list.indexOf(p)-2));
    const rack=list.slice(first,first+5).map((x,i)=>action('player:'+(first+i),esc(x.number||'–'),'p7-shirt',x===p)).join('');
    const injury=p.injured&&rows(d.injuries).find(i=>same({...i,name:i.player||i.name},p)&&own(i,d));
    const bio=`<small class="p7-mint">${esc(p.pos)}　·　등번호 ${esc(p.number||'미정')}${p.injured?'　·　부상 표시 '+esc(injury?.what):''}</small><h2>${esc(p.name)}</h2>`+form(p)+
      foot('계약 만료　'+(validContract(p,d)?.replaceAll('-','.')||'확인 필요'),action('profile','선수 기록 보기 →','p7-gold'));
    const row=(x,i)=>action('player:'+i,`<span>${esc(x.number||'–')}</span><b>${esc(x.name)}</b><span>${esc(x.pos)}</span><span>${val(x.apps)}</span><span>${val(x.goals)}</span><span>${val(x.assists)}</span>`,'p7-player',x===p)+(x===p&&chosen?'<div class="p7-inline">'+bio+'</div>':'');
    const order=['apps','goals','assists','minutes'];
    return `<section>${art(2,'<div class="p7-rack">'+rack+'</div>')}<div class="p7-bio">${bio}</div><div class="p7-filters">${rail}</div></section><section>${title('선수 명단',action('sort',['출전','득점','도움','출전 시간'][order.indexOf(sort)]+' 순 ▾')+action('original','전체 표 ↗'))}<div class="p7-player"><span>번호</span><span>선수</span><span>위치</span><span>출전</span><span>골</span><span>도움</span></div><div class="p7-scroll">${list.map(row).join('')}</div>${foot('1군　'+list.length+'명',action('go:market','영입과 이탈 ↗'))}</section>`
  }
  function market(d){
    const a=own(d.market,d)?d.market:{},money=x=>esc(x==null||x===''?'확인 필요':x).replace(/ p\/w$/,'');
    const slips=(k,h)=>'<section>'+title(h,action('original','전체 장부 ↗'))+'<div class="p7-scroll">'+(rows(a[k]).map((x,i)=>{
      const p=roster(d).find(p=>same(p,{...x,name:x.player}));
      const v=`<span>${md(x.date)}</span><b>${esc(x.player)}</b><span>${esc(x.club)}</span><b>${x.loan?'임대 · ':''}${x.free?'자유 계약':money(x.fee)}</b>`;
      return p?action('slip:'+k+':'+i,v,'p7-slip'):'<div class="p7-slip">'+v+'</div>'
    }).join('')||empty('등록된 전표가 없어요.'))+'</div></section>';
    return '<div class="p7-cost">주급　'+money(a.wages)+'　 /　예산　'+money(a.wageBudget)+'</div>'+slips('arrivals','영입')+slips('departures','이탈')
  }


  // Optional secondary pages. Join only scoped, unambiguous observations.
  let pair=[],cohort='',fanPage=0,category='';
  const enabled=()=>YgTown.plaza.extra();
  function notebook(d){
    const g=fixtures(d).slice(0,3).find(x=>signature(x)===fx)||fixtures(d)[0];
    if(!g||live(d))return empty('지금 펼칠 경기표가 없어요.');
    const raw=YgTown.plaza.book(d),actual=raw?.meetings(g)||[];
    const details=meetings(g,d).map(a=>({...a,opp:g.opp})),combined=details.slice();
    for(const a of actual)if(!details.some(b=>date(b.date)===date(a.date)&&a.home===b.home&&a.comp===b.comp&&+a.gf===+b.gf&&+a.ga===+b.ga))combined.push(a);
    const table=combined.sort((a,b)=>date(b.date).localeCompare(date(a.date))).slice(0,7).map(x=>{
      const hits=raw?.notes.filter(n=>date(n.date)===date(x.date)&&n.opp===x.opp)||[];
      const memo=x.comp&&typeof x.home==='boolean'&&!x.uncertain&&hits.length===1&&hits[0].comp===x.comp&&hits[0].home===x.home?raw.match(x):null;
      return `<div class="p7-line"><span>${esc(x.date)}</span><b>${result(x)}</b><small>${esc(x.comp||'대회 미확인')}</small></div>`+(memo?'<p>'+esc(memo.note)+'</p>':'')
    }).join('');
    const note=raw?.match(g);
    return title('원정 수첩',esc(g.opp)+' · '+md(g.date))+(table||empty('맞대결 기록이 없어요.'))+
      empty(note&&note.comp===g.comp&&typeof g.home==='boolean'&&note.home===g.home?esc(note.note):'이 경기표에 연결된 메모가 없어요.')+foot(action('shelf','경기표 앞면'),action('go:matches','일정 전체 →','p7-gold'))
  }
  function cup(d){
    const a=rows(d.cupRuns).filter(x=>own(x,d)),b=rows(d.cups).filter(x=>own(x,d));
    const list=[...new Set([...a,...b].map(x=>x.name).filter(Boolean))];
    return title('컵 대회 입장구',action('go:comps','참가 대회 ↗'))+(list.map(name=>{
      const run=a.find(x=>x.name===name),last=rows(run?.games).filter(x=>date(x.date)&&date(x.date)<=date(d.gameDate)&&own(x,d)).sort((x,y)=>date(y.date).localeCompare(date(x.date)))[0],next=run?.next;
      const status=b.find(x=>x.name===name)?.outcome||last?.stage||'라운드 미확인';
      const planned=own(next,d)&&next.opp&&(!next.comp||next.comp===name)&&date(d.gameDate)&&date(next.date)>=date(d.gameDate);
      return `<div class="p7-line"><b>${esc(name)}</b><span>${esc(status)}</span><small>${planned?md(next.date)+'　'+esc(next.opp):'다음 상대 미정'}</small></div>`
    }).join('')||empty('확인한 컵 기록이 없어요.'))
  }
  function academy(d){
    const members=rows(d.youth?.players).filter(p=>p.name&&own(p,d)),events=[];
    for(const p of members){
      const t=p.track;
      if(!t||t.name!==p.name||!own(t,d)||!p.cohort||t.cohort!==p.cohort||t.id&&String(p.id)!==String(t.id)||members.filter(x=>x.name===p.name).length!==1)continue;
      for(const [k,label] of Object.entries({firstApp:'첫 출전',firstStart:'첫 선발',firstAssist:'첫 도움',firstGoal:'첫 골'})){
        const day=date(t[k]);if(day&&day<=date(d.gameDate)&&day>=date(t.joined))events.push({p,label,day})
      }
    }
    events.sort((a,b)=>a.day.localeCompare(b.day));
    const groups=[...new Set(members.map(x=>x.cohort).filter(Boolean))].sort();
    if(!groups.includes(cohort))cohort=events[0]?.p.cohort||groups.at(-1);
    const grid=members.filter(x=>x.cohort===cohort).map(x=>`<div class="p7-line"><b>${esc(x.name)}</b><span>${esc(x.pos)}</span><span>${val(x.apps)}경기</span></div>`).join('');
    return `<section>${art(2)}${title('아카데미 발자국',action('original','유스 전체 ↗'))}${events.map(({p,label,day})=>action('class:'+groups.indexOf(p.cohort),esc(day)+'　'+esc(p.name)+'　'+label,'p7-line',p.cohort===cohort)).join('')||empty('선수와 날짜가 확인된 첫 기록을 기다려요.')}</section><section>${title('기수별 앨범')}<div class="p7-chips">${groups.map((g,i)=>action('class:'+i,esc(g),'',cohort===g)).join('')}</div>${grid||empty('등록된 기수가 없어요.')}</section>`
  }
  function comparison(d){
    const people=roster(d),xi=rows(d.lineup).filter(x=>own(x,d)&&people.filter(p=>same(x,p)).length===1).slice(0,11);
    const selected=pair.map(id=>people.find(x=>person(x)===id&&xi.some(p=>same(p,x)))).filter(Boolean);
    const cols=[...new Set(xi.map(x=>x.line))].sort((a,b)=>a-b);
    const field=cols.map(line=>'<div>'+xi.filter(p=>p.line===line).map(x=>action('compare:'+people.findIndex(p=>same(x,p)),esc(x.name.split(' ').pop()),'',pair.includes(person(x)))).join('')+'</div>').join('');
    const metrics=['apps','starts','minutes'].map((k,i)=>{
      const hi=Math.max(1,...selected.map(p=>+p[k]||0));
      return title(['출전','선발','출전 시간'][i])+selected.map(p=>`<div class="p7-bench"><span>${esc(p.name)}</span><meter aria-label="${esc(p.name)}" min="0" max="${hi}" value="${Math.max(0,+p[k]||0)}"></meter><b>${k==='minutes'&&p.apps>0&&!+p.minutes?'시간 확인 필요':val(p[k])}</b></div>`).join('')
    }).join('');
    return `<section>${title('최근 등록 배치','선발 미확정')}<div class="p7-pitch">${field||empty('등록 명단을 기다려요.')}</div>${foot(esc(d.formation),action('shelf','명단으로'))}</section><section>${title('출전 비교','두 선수를 골라 보세요.')}${selected.length?metrics:empty('등록 명패를 누르면 같은 단위로 두 선수를 비교해요.')}</section>`
  }
  function history(d){
    const p=teamModel(d).p;
    const people=d.past?.club===d.club?rows(d.past.players).filter(x=>same(x,p)):[];
    const a=people.length===1?(people[0].c||[]):[];
    const list=(Array.isArray(a)?a:[]).filter(r=>Array.isArray(r)&&r[2]===d.club&&r[0]&&r[0]<d.season).map(r=>[r[0],r[4],r[5],r[6]]);
    if(p)list.push([d.season,p.apps,p.goals,p.assists]);
    const rows4=list.map(([y,a,g,h])=>`<div class="p7-line"><b>${esc(y)}</b><span>${val(a)}경기</span><span>${val(g)}골</span><span>${val(h)}도움</span></div>`).join('');
    const now=YgTown.plaza.years(d),last=now.filter(x=>x.club===d.club&&x.season<d.season&&date(x.date)&&date(x.date)<date(d.gameDate)).sort((a,b)=>date(b.date).localeCompare(date(a.date)))[0];
    const growth=[['훈련장','train','trainingTier'],['아카데미','kids','youthTier']].map(([label,k,f])=>{
      const a=last?.[k],b=d.facilities?.[f],valid=n=>Number.isInteger(n)&&n>=1&&n<=4;
      return `<div class="p7-line"><b>${label}</b>${valid(b)?(valid(a)?a+'단계 → ':'')+b+'단계'+(valid(a)&&a<b?'　개선':''):'단계 미확인'}</div>`
    }).join('');
    const passage=seasons(d).filter(x=>!x.now&&x.outcome);
    return `<section>${art(2)}${title('선수 연감',esc(p?.name))}${rows4||empty('일치하는 기록이 없어요.')}${foot(action('shelf','서가로'),action('go:squad@list','선수 바꾸기'))}</section><section>${title('마을이 자란 날')}${passage.map(x=>action('growth:'+seasons(d).findIndex(y=>x.season===y.season),esc(x.season)+'　'+esc(x.outcome),'p7-line')).join('')||empty('기록된 시즌을 기다려요.')}<div class="p7-below">${title('구단 시설',esc(last?.season))}${growth}</div></section>`
  }
  function fans(d){
    const f=own(d.fans,d)?d.fans:{},mood=String(f.label||''),posts=Array.isArray(f.posts)?f.posts.filter(t=>typeof t==='string'&&t.trim()):[];
    const trends=Array.isArray(f.trends)?f.trends.filter(x=>typeof x==='string').slice(0,2):[];
    if(live(d)?.wait)return '<section>'+empty('점수 공개 뒤에 응원석을 열어요.')+'</section>';
    return `<section>${art(4)}${title('응원석 게시판',action('original','팬 광장 전체 ↗'))}<div class="p7-flag" data-tone="${/들뜸|열광|기쁨/.test(mood)?1:0}">${esc(mood||'반응 미수신')}　${esc(trends.map(s=>'#'+s).join('　'))}</div>${empty(esc(f.text||'읽을 수 있는 반응이 없어요.'))}${foot('서포터스 종합',esc(d.supporters?.overall||'미수신'))}</section><section>${title('응원석에서 온 글')+posts.map((x,i)=>action('post:'+i,esc(fanPage===i?x:x.slice(0,60)+(x.length>60?'…':'')),'p7-line',fanPage===i)).join('')}${posts.length?'':empty('아직 올라온 글이 없어요.')}</section>`
  }
  function collection(d){
    const a=rows(d.achievements?.categories),owned=album(d).filter(x=>x.owned);
    return `<section>${art(3)}${title('이번 호 수집면','업적 도감')}<div class="p7-scroll">${a.map((x,i)=>action('category:'+i,esc(x.label)+'　'+val(x.earned)+' / '+val(x.total),'p7-line')).join('')||empty('수집 기록을 기다려요.')}</div>${action('shelf','신문 앞면')}</section><section>${title('소장 선수',owned.length+'명')}<div class="p7-scroll">${owned.map(x=>action('collect:'+album(d).findIndex(y=>same(y.p,x.p)),esc(x.p.name)+'　·　'+x.owned+'장','p7-line')).join('')||empty('수집한 카드가 없어요.')}</div>${action('go:cards','카드 진열대 →','p7-gold')}</section>`
  }


  function achievements(d){
    const a=d.achievements,group=rows(a?.categories).find(x=>x.label===category)||rows(a?.categories)[0];
    const list=rows(a?.earned).filter(x=>x.category===group?.label);
    return '<section>'+art(3)+title('업적 도감',esc(group?.label))+'<div class="p7-scroll">'+rows(a?.categories).map((x,i)=>action('category:'+i,esc(x.label)+'　'+val(x.earned)+' / '+val(x.total),'p7-line',x===group)).join('')+'</div>'+action('original','업적 전체 ↗')+'</section>'+
      '<section>'+title(esc(group?.label||'받은 업적'),'상세 수신 '+list.length+'건')+(list.map(x=>'<div class="p7-line"><b>'+esc(x.name)+'</b><span>'+esc(x.detail)+'</span></div>').join('')||empty('해당 분류의 상세 기록을 기다려요.'))+'</section>'
  }
  function seasonTrim(){
    const v=YgTown.plaza.climate(),s=({spring:'봄',summer:'여름',fall:'가을',winter:'겨울'})[v.s];
    if(!s)return '';
    return `<span class="p7-trim" data-season="${esc(v.s)}" title="풍경 연출">${s} · ${({gold:'노을',day:'낮',night:'야간'})[v.hour]||'풍경'}</span>`
  }
  function plus(d){
    if(!enabled())return '';
    const actions={
      game:live(d)?[]:[['notes','원정 수첩'],['cup',sub==='cup'?'리그 입장구':'컵 입장구']],
      'squad@list':[['duo','출전 비교'],['go:youth','아카데미']],
      lobby:[['past','선수 연감 · 마을 기록']],
      story:live(d)?.wait?[]:[['go:fans','응원석'],['collectpage','이번 호 수집면']]
    };
    const a=actions[key]||[];
    return a.length?'<div class="p7-more">'+a.map(([c,label])=>action(c,label,'',c===sub)).join('')+'</div>':''
  }

  let year='',card='';
  function seasons(d){
    const a=rows(d.careerSeasons).filter(x=>x.club===d.club&&x.season&&x.season!==d.season&&(!d.season||x.season<d.season));
    a.sort((x,y)=>String(x.season).localeCompare(String(y.season)));
    const m=mine(d);
    if(d.season)a.push({season:d.season,club:d.club,division:d.division,position:rank(m),outcome:d.seasonComplete?'시즌 종료':'진행 중',now:true});
    return a
  }
  function prizes(d){
    const awards=new Map(),past=rows(d.careerSeasons);
    function add(c,s,n){
      if(!c||!s||!n)return;
      const k=JSON.stringify([c,s,n.trim()]);
      awards.set(k,{c,s,n})
    }
    for(const x of past)if(typeof x.trophies==='string')for(const t of x.trophies.split(/[,·]/))add(x.club,x.season,t);
    for(const room of rows(d.trophyRooms))for(const shelf of rows(room.shelves))
      for(const w of rows(shelf.wins))if(past.some(x=>x.club===w.club&&x.season===w.season)||w.club===d.club&&w.season===d.season)add(w.club,w.season,shelf.name);
    const club=[...awards.values()].filter(w=>w.c===d.club);
    const item=(a,b,c)=>`<div class="p7-line"><span>${esc(a)}</span><b>${esc(b)}</b><span>${esc(c)}</span></div>`;
    return '<section>'+art(3)+title('구단 진열장',esc(d.club))+(club.map(w=>item(w.s,w.n,'우승')).join('')||empty('확인된 우승 기록이 없어요.'))+foot(action('shelf','서가로 돌아가기'),action('go:trophy','명예의 전당 →','p7-gold'))+'</section><section>'+
      title('감독이 거친 구단','시즌별 기록')+(past.map(x=>item(x.season,x.club,x.outcome||x.position)).join('')||empty('첫 시즌을 기록하고 있어요.'))+'</section>'
  }
  function record(d){
    if(sub==='prizes')return prizes(d);
    if(sub==='past')return history(d);
    const a=seasons(d),x=a.find(x=>x.season===year)||a.findLast(x=>!x.now)||a.at(-1)||{},m=mine(d),ach=d.achievements;
    const shelf=a.map((q,i)=>action('season:'+i,`<b>${esc(q.season)}</b><i></i><strong>${esc(q.division||'대회 미상')}</strong><small>${esc(q.position||'—')} · ${esc(q.outcome||'종료')}</small>`,'p7-volume',q===x)).join('');
    const table=league(d).filter(q=>Math.abs(+q.pos-m?.pos)<=2).map(q=>{
      const gap=known(m?.points)&&known(q.points)?Math.abs(m.points-q.points):null;
      return `<div class="p7-line"><span>${rank(q)}</span><b>${esc(q.team)}</b><small>${val(q.played)}경기</small><b>${val(q.points)}점</b><small>${q.team===d.club?'우리 팀':gap==null?'':gap?gap+'점 차':'동점'}</small></div>`
    }).join('');
    const h=esc(x.outcome||'시즌 기록');
    const intro=x.now?title('우리 팀 주변 순위',own(d.status,d)&&known(d.status?.remaining)?'리그 '+val(d.status.remaining)+'경기 남음':'')+(table||empty('순위표를 기다려요.')):
      `<h2>${esc(x.division||'리그')}　${h}</h2><p>${x.position?esc(x.season)+' 시즌은 '+esc(x.position)+'로 마쳤어요.':'시즌을 고르면 받은 기록을 펼쳐요.'} ${m?.pos?'현재 '+esc(d.division)+'에서는 '+rank(m)+'예요.':''}</p>`+
      stats([['리그',esc(x.division||'—')],['최종 순위',esc(x.position||'—')],['결과',h]]);
    return `<section>${art(3,enabled()&&x.outcome&&!x.now?'<span class="p7-trim">'+esc(x.season)+' · '+esc(x.division)+'</span>':'')}<small class="p7-mint">${x.now?'이번 시즌':'구단 연감'}　·　${esc(x.season)}</small>${intro}${foot(action('prizes','구단과 감독 진열장'),action('original','기록 전체 보기 →','p7-gold'))}</section>
      <section>${title('시즌별 발자취',esc(d.club))}<div class="p7-shelf">${shelf||empty('시즌을 기다려요.')}</div><div class="p7-below">${title('업적 도감',val(ach?.codexEarned)+' / '+val(ach?.codexTotal))}<div class="p7-chips">${rows(ach?.categories).slice(0,3).map(q=>action('go:ach',esc(q.label)+'　'+val(q.earned)+' / '+val(q.total))).join('')}</div></div></section>`
  }
  function album(d){
    const list=rows(Y.loadJson(Y.careerKey(d,'cards'),null)?.list).filter(c=>c.club===d.club&&c.sea===d.season&&c.k&&c.t!=='shame');
    const deck=Y.loadJson(Y.careerKey(d,'deck'),null)?.decks?.[d.club+'|'+d.season]?.picks||{};
    const picked=new Set(Object.values(deck));
    return roster(d).slice().sort((a,b)=>(+a.number||999)-(+b.number||999)).map(p=>{
      const cards=list.filter(c=>c.id&&String(c.id)===String(p.id)&&c.n===(Y.cleanName||String)(p.name));
      return {p,owned:cards.length,used:cards.some(c=>picked.has(c.k))}
    })
  }
  function cards(d){
    const all=album(d),x=all.find(q=>person(q.p)===card)||all.find(q=>q.owned)||all[0];
    const pile=all.map(({p,owned,used},i)=>action('card:'+i,`<b>${esc(p.number||'–')}</b><span>${owned?esc(p.name):'미보유'}</span><small>${used?'덱에 등록':owned?owned+'장':'수집 전'}</small>`,'p7-collect',p===x?.p)).join('');
    const hero=x?.owned?`<div class="p7-large"><strong>${esc(x.p.number||'–')}</strong><h2>${esc(x.p.name)}</h2><small>${esc(x.p.pos)}　·　${x.owned}장</small>${form(x.p)}</div>`:
      empty('이번 시즌에 받은 선수 카드가 여기에 놓여요. 카드 앨범에서 수집 조건을 확인해 보세요.');
    return '<section>'+art(2)+hero+foot(action('go:deck','시즌 덱'),action('original','카드 앨범 →','p7-gold'))+'</section><section>'+title('선수 카드',esc(d.season))+'<div class="p7-collection">'+pile+'</div></section>'
  }
  function lounge(d){
    if(sub==='collectpage'&&!live(d)?.wait)return collection(d);
    const g=fixtures(d)[0],m=mine(d),o=league(d).find(x=>x.team===g?.opp),a=d.paper||{},s=own(d.supporters,d)?d.supporters:{},wait=live(d)?.wait;
    const trusted=a.club===d.club&&date(a.date)&&date(a.date)===date(d.gameDate)&&own(a,d);
    const headline=wait?'중계실에서 점수를 기다려요':trusted&&a.headline?esc(a.headline):
      (m?.pos?rank(m)+' ':'')+esc(d.club)+(g?', '+(o?.pos?rank(o)+' ':'')+esc(g.opp)+'전 '+place(g.home)+' 일정':'의 오늘');
    const gap=league(d).find(x=>+x.pos===m?.pos-1);
    const lead=trusted&&a.lead?esc(a.lead):[gap&&known(gap.points)&&known(m?.points)?rank(gap)+' '+esc(gap.team)+'와 승점 차는 '+Math.abs(m.points-gap.points)+'점이에요.':'',
      g?md(g.date)+'에 '+esc(g.opp)+'과의 경기가 열려요.':'다음 경기를 기다려요.'].join(' ');
    const paper=`<section class="p7-news">${title('구단 소식',date(d.gameDate).replaceAll('-','.'))}${art(4,enabled()?seasonTrim():'')}<h2>${headline}</h2><p>${wait?'점수 공개 뒤에 기사를 다시 열어요.':lead}</p>
      ${wait?'':stats([['팬 반응',esc(s.overall||'—')],['경기 만족도',esc(s.matches||'—')],['선수단',esc(s.squad||'—')]])}${foot('구단 인쇄소',wait?'':action('original','지난 신문 보기 →','p7-gold'))}</section>`;
    const news=(n,go,a,b)=>action(go,art(n)+'<span><small>'+a+'</small><b>'+b+'</b></span><span>›</span>','p7-story');
    const links=news(2,'go:cards','소장품','이번 시즌 선수 카드')+news(1,'go:matches','경기 일정',g?md(g.date)+'　'+esc(g.opp)+'　'+place(g.home):'다음 경기를 기다려요')+(wait?'':news(4,'go:fans','서포터스 펍',esc(own(d.fans,d)&&d.fans.label||'팬 소식')));
    return paper+'<section>'+title('마을 소식',esc(d.club))+links+
      '<div class="p7-below">'+title('수집과 꾸미기')+'<div class="p7-chips">'+action('go:deck','시즌 덱')+action('store','마을 꾸미기')+action('go:shop','일반 상점')+'</div></div></section>'
  }


  function choose(p){
    if(!p)return;
    const match=roster(Y.state.data).filter(q=>same(q,p));
    if(match.length!==1)return;
    chosen=person(p);
    const buttons=[...document.querySelectorAll('#y5Desk button[data-pick]')];
    buttons.find(b=>b.dataset.pick===String(p.id)&&b.textContent.includes(p.name))?.click()
  }
  function flip(){
    native=!native;
    paint();YgTown.draw();
    window.scrollTo(0,0);if(layout)layout.scrollTop=0;
    if(native)returnBtn.focus({preventScroll:true})
  }
  function click(e){
    const b=e.target.closest?.('[data-p7]');if(!b)return;
    const d=Y.state.data,[cmd,arg,id]=b.dataset.p7.split(':');
    if(!d||box._date!==d.gameDate||owner(d)!==scope)return;
    switch(cmd){
      case 'original':if(!live(d)?.wait)flip();return;
      case 'go':nav.go(arg);return;
      case 'fixture':{
        const g=fixtures(d)[+arg];if(!g||live(d))return;
        fx=signature(g);sub='';break
      }
      case 'notes':case 'duo':case 'past':case 'collectpage':sub=sub===cmd?'':cmd;break;
      case 'cup':sub=sub==='cup'?'league':'cup';break;
      case 'growth':year=seasons(d)[+arg]?.season||'';sub='';break;
      case 'post':fanPage=+arg;break;
      case 'compare':{
        const p=roster(d)[+arg];if(!p||!same(p,roster(box._data)[+arg]))return;
        const t=person(p);pair=pair.includes(t)?pair.filter(x=>x!==t):[...pair,t].slice(-2);break
      }
      case 'class':{
        const a=rows(d.youth?.players).filter(p=>p.name&&own(p,d));
        cohort=[...new Set(a.map(x=>x.cohort).filter(Boolean))].sort()[+arg];break
      }
      case 'category':category=d.achievements?.categories?.[+arg]?.label;if(key!=='ach'){nav.go('ach');return}break;
      case 'collect':{
        const pick=album(d)[+arg];if(pick){card=person(pick.p);nav.go('cards')}return
      }
      case 'season':{
        const q=seasons(d)[+arg];if(!q)return;
        year=q.season;
        try{localStorage.setItem(Y.careerKey(d,'pt7.book.'+encodeURIComponent(d.club)),year)}catch{}
        break
      }
      case 'prizes':sub='prizes';break;
      case 'shelf':sub='';break;
      case 'card':{
        const item=album(d)[+arg];if(!item)return;
        card=person(item.p);break
      }
      case 'store':YgTown.plaza.shop();return;
      case 'pitch':sub=sub?'':'pitch';break;
      case 'sort':sort=({apps:'goals',goals:'assists',assists:'minutes',minutes:'apps'})[sort];break;
      case 'filter':filter=filter===arg?'':arg;break;
      case 'player':{
        const before=teamModel(box._data).list[+arg],now=teamModel(d).list[+arg];
        if(same(before,now))choose(now);break
      }
      case 'slip':{
        const x=d.market?.[arg]?.[+id],p=x&&roster(d).find(p=>same(p,{...x,name:x.player}));
        if(!p)return;
        filter='';choose(p);nav.go('squad@list');return
      }
      case 'profile':{
        const {p}=teamModel(d);
        if(p&&same(p,teamModel(box._data).p)&&p.id&&roster(d).filter(q=>same(q,p)).length===1)Y.openPlayer({name:p.name,id:p.id,row:p,chosen:true});
        return
      }
    }
    paint()
  }
  function hide(){
    $('#pt7More')?.remove();$('#pt7Groups')?.remove();$('#y5Nav')?.removeAttribute('data-plaza');
    if(body.classList.contains('pt7-front'))body.classList.remove('pt7-front');box?.remove();returnBtn?.remove();box=returnBtn=null
  }
  function off(){
    free();hide();link?.remove();link=scope=key=null;ready=false
  }
  function back(){
    if(!box?.isConnected)return false;
    if(native){flip();return true}
    if(sub||filter){sub=filter='';paint();return true}
    return false
  }
  const owner=d=>JSON.stringify([d.career,d.club,d.clubId,d.season]);
  function heading(rail,d){
    const header=$('#y5Nav');
    if(header)header.dataset.plaza=({game:'경기',story:'라운지',cards:'라운지',fans:'라운지',lobby:'기록',ach:'기록'}[key]||'팀')+'　 /　 '+pages[key];
    if(!['market','squad@list'].includes(key)||$('#pt7Groups'))return;
    const groups=[
      ['선수 명단','squad@list','squad@now','squad@xi','squad@mins','squad@grow'],
      ['전술과 훈련','tactic','training','youth'],
      ['계약과 주급','desk@check','desk@alert','desk@value','nsp'],
      ['영입과 장부','scout','market','desk@ledger','xfer']
    ];
    const bar=document.createElement('div');bar.id='pt7Groups';
    for(const [label,...keys] of groups){
      const items=keys.map(k=>rail.querySelector('[data-y5tab="'+k+'"]')).filter(Boolean);
      if(!items.length)continue;
      const select=document.createElement('select');select.setAttribute('aria-label',label);
      select.add(new Option(label,''));select.options[0].disabled=true;
      for(const b of items)select.add(new Option(b.textContent,b.dataset.y5tab));
      if(keys.includes(key))select.className='p7-active';
      select.onchange=()=>{const dest=select.value;select.selectedIndex=0;if(dest===key){if(native)flip()}else nav.go(dest)};
      bar.append(select)
    }
    rail.querySelector('.y5-tabs')?.before(bar)
  }


  function paint(){
    const d=Y.state.data,rail=$('#y5Rail');
    if(!d||!ready||!rail||!body.classList.contains('pt7')||!pages[key])return hide();
    heading(rail,d);
    if(!box?.isConnected){
      box=document.createElement('section');box.id='pt7Room';box.onclick=click;box.setAttribute('aria-label',pages[key]);rail.after(box);
      returnBtn=document.createElement('button');returnBtn.id='pt7Resume';returnBtn.textContent='← '+pages[key]+' 돌아가기';returnBtn.onclick=flip;box.before(returnBtn)
    }
    if(live(d)?.wait&&['game','story','fans'].includes(key))native=false;
    body.classList.toggle('pt7-front',!native);box.hidden=native;returnBtn.hidden=!native;
    if(native)return;
    box._data=d;box._date=d.gameDate;
    const more=plus(d),host=$('#y5Nav');
    if(host){
      let strip=$('#pt7More');
      if(!strip&&more){strip=document.createElement('div');strip.id='pt7More';strip.onclick=click;host.prepend(strip)}
      if(strip&&strip._html!==more)strip.innerHTML=strip._html=more
    }
    const html=({game:match,market,story:lounge,cards,lobby:record,ach:achievements,youth:academy,fans}[key]||team)(d);
    if(html===box._html)return;
    const pos=box._scrollY||0,a=document.activeElement;
    const active=box.contains(a)?a?.dataset.p7:null,cls=a?.className;
    box.innerHTML=box._html=html;box.dataset.page=key;
    const scroll=box.querySelector('.p7-scroll');
    if(scroll){
      scroll.onscroll=()=>{if(scroll.isConnected&&box?.contains(scroll))box._scrollY=scroll.scrollTop};
      if(pos)scroll.scrollTop=pos
    }else box._scrollY=0;
    if(active){
      const target=[...box.querySelectorAll('[data-p7]')].find(b=>b.dataset.p7===active&&b.className===cls);
      target?.focus({preventScroll:true});
      if(active.startsWith('player:'))box.querySelector('.p7-player[aria-pressed=true]')?.scrollIntoView({block:'nearest'})
    }
  }
  let sizes,layout,focusedKey='',pagesY=new Map();
  // Remember offsets while scrolling, before any route teardown. A new view starts at zero.
  let lastY=0;
  function remember(){
    if(!layout||!focusedKey||body.classList.contains('y5-town'))return;
    lastY=layout.scrollTop;
    pagesY.set(focusedKey,lastY)
  }
  function bounds(r){
    const dock=$('#pt7Dock'),header=$('header.top'),rail=$('#y5Rail'),wrap=$('body>.layout');
    if(!dock||!header||!rail||!wrap)return;
    if(!sizes||layout!==wrap){
      sizes?.disconnect();layout?.removeEventListener('scroll',remember);
      layout=wrap;lastY=0;
      layout.addEventListener('scroll',remember,{passive:true});
      sizes=new ResizeObserver(()=>{
        if(!dock.isConnected||!body.classList.contains('pt7')||body.classList.contains('y5-town'))return;
        // All measurements share the same zoom. Only the content pane scrolls.
        const z=parseFloat(getComputedStyle(body).zoom)||1;
        const avail=Math.floor((dock.getBoundingClientRect().top-layout.getBoundingClientRect().top)/z-14);
        const room=Math.floor(avail-rail.offsetHeight-26);
        if(avail>140)layout.style.setProperty('--p7-available',avail+'px');
        if(room>100)layout.style.setProperty('--p7-room',room+'px')
      });
      for(const el of [header,dock,rail,document.documentElement])sizes.observe(el)
    }
    if(focusedKey!==r.key){
      focusedKey=r.key;
      const y=pagesY.get(r.key)||0;
      if(y||lastY)requestAnimationFrame(()=>{
        if(layout&&focusedKey===r.key&&!body.classList.contains('y5-town'))layout.scrollTop=lastY=y
      })
    }
  }
  function free(){
    sizes?.disconnect();sizes=null;layout?.removeEventListener('scroll',remember);lastY=0;
    layout?.style.removeProperty('--p7-available');layout?.style.removeProperty('--p7-room');
    layout=null;focusedKey='';pagesY.clear()
  }


  function sync(r){
    if(!body.classList.contains('pt7'))return off();
    const d=Y.state.data;
    if(owner(d)!==scope){
      pagesY.clear();focusedKey='';scope=owner(d);key=chosen=fx=filter=sub=year=card=category=cohort='';sort='apps';pair=[];fanPage=0;
      try{year=localStorage.getItem(Y.careerKey(d,'pt7.book.'+encodeURIComponent(d.club)))||''}catch{}
    }
    if(key!==r.key){hide();key=r.key;sub='';native=false;filter=''}
    if(body.classList.contains('y5-town'))return;
    bounds(r);
    if(!enabled()&&['duo','notes','past','collectpage','cup'].includes(sub))sub='';
    if(!link){
      const css=link=document.createElement('link');
      css.rel='stylesheet';css.href='/v6-pt7-rooms.css?v=7026';
      css.onload=()=>{if(css===link){ready=true;YgTown.draw()}};
      css.onerror=()=>{if(css===link)off()};
      document.head.append(css)
    }
    if(!Object.hasOwn(pages,key)||!enabled()&&['fans','youth','ach'].includes(key)){if(box)hide();return}
    if(ready)try{paint()}catch{hide()}
  }
  Y.mods.pt7rooms={sync,off,back}
})(window.YG);
