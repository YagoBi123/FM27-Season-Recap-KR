(function (Y){
	'use strict';
	if(!Y?.mods||Y.mods.yg5match)return;
	const S=Y.state,esc=Y.esc,bc=document.body.classList;
	const gfx=()=>Y.rich7()||/^(team-rank|sport-press)$/.test(document.documentElement.dataset.y7skin);
	const btn='<button type="button" ';
	const overlay=btn+'data-ym-ov aria-haspopup="dialog" title="빠른 표시 6개 · 전체 22개">경기 오버레이 ↗</button>';
	const arr=a=>Array.isArray(a)?a.filter(Boolean):[];
	const val=n=>((typeof n==='number'||typeof n==='string')&&String(n).trim()&&Number.isFinite(+n))?+n:null;
	const n=x=>val(x)??'–';
	const fmt=x=>val(x)==null?'–':(val(x)>0?'+':'')+Number(x);
	const label=s=>esc(s==null||s===''?'–':String(s));
	const loc=g=>g.home===true?'홈':g.home===false?'원정':'장소 미정';
	const md=g=>/^\d{4}-\d\d-\d\d/.test(g?.date)?g.date.slice(5,10).replace('-','.'): '날짜 미정';
	const who=p=>(Y.cleanName?Y.cleanName(p?.name||''):p?.name||'').trim().split(/\s+/).pop();
	const form=r=>'<span class="ym-form">'+(String(r?.form||'').toUpperCase().match(/[WDL]/g)||[]).slice(-5).map(k=>
		'<b class="ym-'+k+'">'+({W:'승',D:'무',L:'패'})[k]+'</b>').join('')+'</span>';
	const crest=(d,t)=>Y.teamLogo&&typeof t==='string'&&t?Y.teamLogo(d,t,'ym-logo'):'';
	const card=(name,title,note,html)=>'<section class="y5-panel ym-panel ym-'+name+'"><header><h3>'+title+'</h3><span>'+note+'</span></header>'+html+'</section>';
	const link=(key,text)=>btn+'data-ym-go="'+key+'">'+text+' ↗</button>';
	const pid=p=>'data-pid="'+label(p.name)+'"'+(p.id!=null?' data-puid="'+label(p.id)+'"':'');
	const blank=s=>'<p class="ym-empty">'+s+'</p>';
	function findPlayer(d,p){
		const roster=arr(d.squad);
		return roster.find(x=>p.id!=null&&String(p.id)===String(x.id)&&p.name===x.name) ||
	roster.find(x=>x.name===p.name&&roster.filter(z=>z.name===p.name).length===1);
	}
	const keyOf=g=>[g.date,g.opp,g.home,g.comp].join('|');
	let root=null, host=null, selected='', owner='', version='', open=false, want=false, tick=0, observer=null;
	const states=new Map(), saved=new Map();
	function model(d,schedule){
		const feed=d.liveMatch||{}, raw=feed.match||arr(feed.scores).find(g=>g.mine===true&&g.live&&!g.done);
		const done=Y.mcOver(raw);
		const sameDay=!raw?.date||!d.gameDate||String(raw.date).slice(0,10)===String(d.gameDate).slice(0,10);
		const ours=raw&&(!d.club||raw.home===d.club||raw.away===d.club||(!raw.home&&!raw.away&&raw.mine===true));
		const m=!schedule&&sameDay&&ours&&(raw.live||done)?raw:null;
		const next=arr(d.next).filter(g=>g.opp&&(!g.date||!d.gameDate||g.date>=d.gameDate.slice(0,10)));
		const g=(schedule&&next.find(x=>keyOf(x)===selected))||next[0]||{};
		const table=Y.mods.yg5.beforeLeague(d)?[]:arr(d.table), mine=table.find(x=>x.mine||x.team===d.club);
		const home=m?(m.mineHome!=null?!!m.mineHome:(m.home===d.club?true:m.away===d.club?false:null)):g.home;
		const other=m?(home==null?'':home?m.away:m.home):g.opp;
		const opponent=other&&table.find(x=>x.team===other);
		const lineup=arr(d.lineup).filter(p=>p.name).slice(0,11);
		const current=m&&home!=null&&m._menOld==null?arr(home?m.hMen:m.aMen).filter(p=>
	p.name&&val(p.off)==null&&!p.red&&p._mtOff!==true).map(p=>{
		const slot=Y.mcBitSlot?.(p);
		return slot?{id:p.id,name:p.name,line:slot.line,index:-slot.side,pos:slot.pos,slot}:null;
	}):[];
		const situated=current.length>=9&&current.length<=11&&current.every(p=>p&&val(p.line)!=null);
		const pitchPlayers=situated?current:lineup;
		return {d,m,next,g,table,mine,home,other,opponent,lineup,schedule,pitchPlayers,situated,
	finished:Y.mcOver(m)};
	}
	function lastGame(d,g){
		const a=arr(g.meetings).filter(x=>x.date&&(!d.gameDate||x.date<=d.gameDate)&&!x.replay&&!x.multi&&val(x.gf)!=null&&val(x.ga)!=null)
	.sort((x,y)=>String(y.date).localeCompare(String(x.date)))[0];
		return a?loc(a)+' '+n(a.gf)+'–'+n(a.ga)+' '+(+a.gf>+a.ga?'승':+a.gf<+a.ga?'패':'무'):'기록 없음';
	}
	function hero(c){
		const {d,m,g,home,other,table,finished,schedule}=c;
		const left=m?.home||(home===false?other:d.club), right=m?.away||(home===false?d.club:other);
		const team=t=>{
	const row=table.find(r=>r.team===t);
	const logo=crest(d,t);
	return '<div class="ym-side">'+(gfx()?'<i aria-hidden="true">'+logo+'</i>':logo)+'<div><b>'+label(t||'상대 미정')+'</b><small>'+
		(Y.mods.yg5.beforeLeague(d)?'개막 전':row?[val(row.pos)>0?n(row.pos)+'위':'순위 미확인',val(row.points)!=null?n(row.points)+'점':''].filter(Boolean).join(' · '):t===d.club?'우리 팀':'')+'</small>'+form(row)+'</div></div>';
		};
		const dt=(Date.parse(g.date)-Date.parse(d.gameDate))/86400000;
		const score=m?n(m.hs)+' : '+n(m.as):Number.isInteger(dt)&&dt>=0?dt===0?'오늘':'D−'+dt:'VS';
		const phase=finished?'경기 종료':m?/^(ht|half\s*-?\s*time|하프타임|전반\s*종료)$/i.test(String(m.period||'').trim())?'하프타임':'라이브':g.date&&schedule?'선택 경기':g.date?'다음 경기':'일정 대기';
		const tm=m?'':md(g);
		const title=m?[m.comp||'경기 점수',m.date&&md(m)].filter(Boolean).join(' · '):[g.comp||d.division,g.opp&&loc(g)].filter(Boolean).join(' · ');
		const sub=m?([m.hStats,m.aStats].some(v=>v&&Object.keys(v).length)?'경기 기록 수신':m.hMen?.length||m.aMen?.length?'선수 명단 수신':'점수판 수신'):'직전 맞대결　'+lastGame(d,g);
		const hex=x=>/^#[0-9a-f]{6}$/i.test(x),color=hex(d.color)?d.color:'var(--y5-accent)';
		const hue=(t,x)=>t===d.club?'var(--g-club)':hex(x)?x:'#3462a6';
		return '<section class="ym-hero" style="--ym-shirt:'+color+(gfx()?';--yl:'+hue(left,m?.hcol)+';--yr:'+hue(right,m?.acol):'')+'"><header><b>'+label(title)+'</b><strong>'+phase+'</strong>'+overlay+'</header>'+
	'<div class="ym-pair">'+team(left)+'<div class="ym-score"><strong>'+score+'</strong><span>'+label(tm)+'</span></div>'+team(right)+'</div>'+
	'<footer><span>'+sub+'</span>'+(!schedule&&!finished&&!(m&&m.live)&&g.opp&&!g.friendly&&!Y.isFriendlyComp(g.comp)&&Y.mods.fanchat?.ybLink?.(d)?btn+'data-ym-bet>🎫 YagoBet ↗</button>':'')+(finished&&other?btn+'data-ym-report>경기 결과 · 리포트 ↗</button>':'')+btn+'data-ym-detail aria-expanded="false">'+(schedule?'일정 · 리포트 전체':m&&!d.liveMatch.match?'기존 매치센터':'경기 상세')+' ↗</button></footer></section>';
	}
	function pitch(c){
		const {d,pitchPlayers, situated}=c, groups=new Map();
		for(const p of pitchPlayers) if(val(p.line)!=null){
	if(!groups.has(+p.line)) groups.set(+p.line,[]);
	groups.get(+p.line).push(p);
		}
		const lines=[...groups.keys()].sort((a,b)=>a-b);
		const dots=lines.map((k,i)=>{
	const row=groups.get(k).sort((p,q)=>+p.index-+q.index);
	return row.map((p,j)=>{
		const player=findPlayer(d,p), number=player?.number;
		const x=lines.length===1?50:10+80*i/(lines.length-1), y=100-(j+.5)*100/row.length;
		return btn+(c.pc?.pin(p)||(player?pid(player):'disabled'))+' style="left:'+x+'%;top:'+y+'%" title="'+label(p.name)+' · '+label(p.pos)+'">'+
			'<i>'+label(val(number)>0?number:p.pos||'–')+'</i><b>'+label(who(p))+'</b><small>'+label(p.pos)+'</small></button>';
	}).join('');
		}).join('');
		const graphic='<div class="ym-pitch"><svg viewBox="0 0 300 152" preserveAspectRatio="none" aria-hidden="true">'+
	'<g fill="none" stroke="currentColor" stroke-width=".85"><path d="M5 5H295V147H5ZM150 5V147M5 35H49V117H5M295 35H251V117H295M5 58H20V94H5M295 58H280V94H295"/>'+
	'<circle cx="150" cy="76" r="23"/><circle cx="150" cy="76" r="1.5"/><path d="M49 58Q68 76 49 94M251 58Q232 76 251 94"/></g></svg>'+dots+'</div>';
		const note=situated?(Y.mcPairsKnown?.(pitchPlayers.map(p=>p.slot))?'FM 수신 위치':'같은 위치의 좌우 미확인') :
	label(d.formation)+(c.m?' · 등록 기준':' · 선발 미확정');
		return card('field',situated?'경기 중 배치':'최근 등록 배치',note,dots?graphic:blank('등록된 배치가 없어요.'));
	}
	function league(c,wide=false){
		const {d,table,mine,other}=c;
		const more=wide&&innerWidth>=1650;
		wide=wide||innerWidth>=1650;
		const early=Y.mods.yg5.beforeLeague(d);
		const rows=table.map(t=>'<tr '+(gfx()&&t.zone?'data-zone="'+label(t.zone)+'" ':'')+'class="'+(t===mine?'ours':t.team===other?'opp':'')+'"><td>'+(early?'–':n(t.pos))+'</td><td><div>'+crest(d,t.team)+'<b title="'+label(t.team)+'">'+label(t.team)+'</b></div></td>'+
	[t.played,t.won,t.drawn,t.lost,...(more?[t.gf,t.ga]:[])].map(x=>'<td>'+n(x)+'</td>').join('')+'<td>'+Y.mods.yg5.goalDiff(t,fmt)+'</td><td><strong>'+n(t.points)+'</strong></td>'+(wide?'<td>'+form(t)+'</td>':'')+'</tr>').join('');
		return card('league',early?'리그 개막 전':'리그 순위',link('predict','시즌 전망'),!rows?blank('리그 순위를 기다려요.'):
	'<div class="ym-scroll"><table><thead><tr><th>#</th><th>구단</th><th>경기</th><th>승</th><th>무</th><th>패</th>'+(more?'<th>득</th><th>실</th>':'')+'<th>득실</th><th>승점</th>'+(wide?'<th>흐름</th>':'')+'</tr></thead><tbody>'+rows+'</tbody></table></div>');
	}
	function bars(c){
		const {m,mine,opponent}=c, pair=(a,b,k)=>c.home===false?[b?.[k],a?.[k]]:[a?.[k],b?.[k]];
		const rows=m?[['점유율','TotalPossession','Possession'],['슈팅','TotalShots','Shots'],['유효 슈팅','ShotsOnTarget'],['xG','ExpectedGoals'],['패스 성공','PassCompletionPercentage'],['코너킥','Corners']]:
	[['승점','points'],['득점','gf'],['실점','ga'],['승리','won'],['무승부','drawn'],['패배','lost']];
		const items=(c.schedule?rows.slice(0,4):rows).map(([label,k,fallback])=>{
	const [a,b]=(m?[m.hStats,m.aStats].map(t=>t?.[k]??t?.[fallback]):pair(mine,opponent,k)).map(val);
	if(a==null&&b==null) return '';
	const max=/Possession|Percentage/.test(k)?100:Math.max(a||0,b||0,1), part=x=>'<span><i style="width:'+(x==null?0:Math.max(0,Math.min(100,x/max*100)))+'%"></i></span>';
	const text=x=>x==null?'–':k==='ExpectedGoals'?x.toFixed(2):x+(/Possession|Percentage/.test(k)?'%':'');
	if(gfx()){
		const ratio=a!=null&&b!=null&&a>=0&&b>=0&&a+b?' style="--split:'+100*a/(a+b)+'%"':'';
		return '<div'+(window.YG.charts?.split(a,b,label,text(a),text(b))??ratio)+'><b>'+text(a)+'</b><em>'+label+'</em><b>'+text(b)+'</b></div>';
	}
	return '<div><b>'+text(a)+'</b>'+part(a)+'<em>'+label+'</em>'+part(b)+'<b>'+text(b)+'</b></div>';
		}).join('');
		if(m&&!items){
	const scores=arr(c.d.liveMatch?.scores).filter(g=>!g.mine&&g.home&&g.away&&(g.home!==m.home||g.away!==m.away)&&val(g.hs)!=null&&val(g.as)!=null);
	if(scores.length) return card('other','다른 경기',scores.length+'경기',
		'<div class="ym-results ym-scroll">'+scores.map(g=>'<div><span>'+label(g.done?'종료':g.time)+'</span><b>'+label(g.home)+'</b><strong>'+n(g.hs)+':'+n(g.as)+'</strong><b>'+label(g.away)+'</b></div>').join('')+'</div><small>세부 기록을 기다려요.</small>');
		}
		return card('compare',m?'경기 기록':'리그 성적',m?'홈 / 원정':c.home==null?'우리 팀 / 상대':c.home?'홈 · 우리 / 원정':'홈 / 원정 · 우리',
	items?'<div class="ym-bars">'+items+'</div>':blank(m?'세부 경기 기록 수신 대기':'두 팀의 기록을 기다려요.'));
	}
	function health(c){
		const {d}=c, roster=arr(d.squad), injuries=roster.filter(x=>x.injured);
		const dates=roster.filter(x=>x.contract&&!x.loanedIn);
		const iso=t=>typeof t==='string'&&/^[1-9]\d{3}-\d{2}-\d{2}$/.test(t)&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString().slice(0,10)===t;
		const day=String(d.gameDate||'').slice(0,10);
		const valid=dates.filter(x=>typeof Y.activeContract==='function'?Y.activeContract(d,x):iso(day)&&iso(x.contract)&&x.contract>=day).sort((a,b)=>a.contract.localeCompare(b.contract));
		const count=valid.filter(x=>x.contract===valid[0].contract).length;
		const row=(k,v)=>'<div><span>'+k+'</span><b>'+v+'</b></div>';
		return card('health','선수단 점검',link('squad@list','명단'),'<div class="ym-check">'+
	(c.pc?.check||row('부상 표시', injuries.length?injuries.slice(0,2).map(x=>btn+pid(x)+'>'+label(who(x))+'</button>').join(' · ')+(injuries.length>2?' 외 '+(injuries.length-2)+'명':''):roster.length?'0명':'미집계'))+
	row('첫 계약 만료',valid.length?label(valid[0].contract)+' · '+count+'명':'미확인')+
	row('계약 재확인',dates.length?dates.length-valid.length+'명':'미집계')+row('주급 여유',label(d.market?.wageLeft))+'</div>');
	}
	function fixtures(c,wide){
		const {d,next,g,table}=c;
		const rows=next.map((x,i)=>{
	const row=table.find(t=>t.team===x.opp);
	const gap=i?(Date.parse(x.date)-Date.parse(next[i-1].date))/86400000:NaN;
	const tag=Number.isInteger(gap)&&gap>=0?(gap?'+'+gap+'일':'당일'):'–';
	return btn+'data-ym-date="'+i+'" aria-pressed="'+(g===x)+'"><time>'+label(wide?x.date:md(x))+'</time><span>'+loc(x)+'</span>'+
		'<span>'+crest(d,x.opp)+'<b>'+label(x.opp)+'</b></span><span>'+(!Y.mods.yg5.beforeLeague(d)&&val(row?.pos)>0?n(row.pos)+'위':'–')+'</span>'+
		(wide?'<span>'+tag+'</span><span>'+n(row?.points)+'</span><span>'+Y.mods.yg5.goalDiff(row,fmt)+'</span><span>'+lastGame(d,x)+'</span>':'')+'</button>';
		}).join('');
		return card('fixtures','다가오는 경기',wide?next.length+'경기 · 날짜를 눌러 비교':link('matches','일정'),
	rows?'<div class="ym-dates ym-scroll">'+(wide?'<div><span>날짜</span><span>장소</span><span>상대</span><span>순위</span><span>간격</span><span>승점</span><span>득실</span><span>직전 맞대결</span></div>':'')+rows+'</div>':blank('다음 일정이 아직 없어요.'));
	}
	function players(c){
		const {m,d,home,lineup}=c, men=arr(home==null?[]:home?m.hMen:m.aMen).filter(p=>p.name);
		const actual=men.length>0&&m._menOld==null, entries=actual?men:lineup;
		const rows=entries.map(p=>{
	const player=findPlayer(d,p), x=actual?p:player||{}, rating=val(x.rating);
	const data=actual?[x.shots,x.goals,rating>0&&rating<=10?rating.toFixed(1):'–']:[x.apps,x.goals,x.assists];
	return btn+(player?pid(player):'disabled')+'><span>'+label(p.name)+'</span><span>'+label((actual&&Y.mcBitSlot?.(p)?.pos)||p.pos||player?.pos)+'</span>'+
		data.map(v=>'<span>'+label(v)+'</span>').join('')+'</button>';
		}).join('');
		return card('players',actual?'경기 명단':'등록 선수',actual?'경기 중 수치':'시즌 수치',rows?'<div class="ym-men ym-scroll"><div><span>선수</span><span>위치</span>'+
	(actual?'<span>슛</span><span>골</span><span>평점</span>':'<span>출전</span><span>골</span><span>도움</span>')+'</div>'+rows+'</div>':blank('선수 명단을 기다려요.'));
	}
	function commentary(c){
		const {m}=c;
		const events=[...arr(m.hInc).map(e=>[e,'홈']),...arr(m.aInc).map(e=>[e,'원정'])].sort((a,b)=>parseInt(b[0].time)-parseInt(a[0].time));
		const bits=events.slice(0,6).map(([x,t])=>'<p><b>'+label(x.time)+' '+t+'</b> '+label(({1:'득점',38:'경고',6:'부상'})[x.type]||'기록')+' · '+label(x.p)+'</p>').join('');
		const brief=host.querySelector('.sbx-co .co-b>p,.sbh-co>span:last-of-type,.sbx-co .mtc-say')?.textContent.trim();
		const fan=host.querySelector('.fc-rows>.fc-m:last-child .fc-t')?.textContent.trim();
		return card('notes','경기 소식',btn+'data-cochat="1">비서 대화 ↗</button>',
	'<div class="ym-ticker ym-scroll">'+(bits||'<p>장면 기록을 기다려요.</p>')+
	'<p><b>비서</b> '+label(brief||'의견 대기')+'</p><p><b>팬</b> '+label(fan&&fan!==brief?fan:'채팅 대기')+'</p></div>');
	}
	function display(c){
		const col=(mode,...items)=>'<div class="ym-col ym-'+mode+'">'+items.join('')+'</div>';
		if(c.schedule) return col('agenda',hero(c),fixtures(c,true),'<div class="ym-bottom">'+health(c)+bars(c)+'</div>')+league(c,true);
		if(c.m) return col('left',league(c),bars(c))+col('focus',hero(c),pitch(c))+col('right',players(c),commentary(c));
		return col('focus',hero(c),c.pc?.detail||pitch(c))+col('mid',bars(c),health(c))+col('right',league(c),fixtures(c,false));
	}
	function sync(){
		try { paint(); } catch (e){ off(); Y.diag?.('yg5match',e); }
	}
	const scope=()=>JSON.stringify([S.data.career,S.data.club,S.data.season]);
	function paint(){
		tick=0;
		if(!root||!host?.classList.contains('on')||!bc.contains('yg5'))return;
		const key=scope();
		if(owner!==key){owner=key; selected=version=''; states.clear();saved.clear();}
		const desk=Y.mods.yg5desk;
		if(host.id==='view-matches'&&desk?.fx){
	selected=desk.fx;desk.fx='';open=false;
	states.delete('schedule');saved.delete('schedule');
		}
		const c=model(S.data,host.id==='view-matches');
		const mode=c.schedule?'schedule':c.m?'live':'prep';
		if(version!==mode){version=mode;open=!!states.get(mode);}
		if(want){want=false;open=true;states.set(mode,true);}
		if(!open&&mode==='prep')c.pc=Y.mods.pitchcare?.view(c,root)||(Y.loadMod('pitchcare',sync),null);
		if(!root.classList.contains('ym-'+mode))root.className='ym-stage ym-'+mode;
		bc.toggle('y5-match-short',!open);
		bc.toggle('y5-match-long',open);
		const live=mode==='live'&&!c.finished;
		if(live&&!Y.mods.livecenter&&!root._lc){
	root._lc=1;
	Y.loadMod('livecenter',sync);
		}
		const more=live&&Y.mods.livecenter?.view(c,open,host,root,{hero,pitch,bars,league,players,commentary,card});
		bc.toggle('ym-full',!!more);
		const html=open?btn+'class="ym-return" data-ym-detail aria-expanded="true">← '+(mode==='schedule'?'일정 요약':mode==='live'?'경기 한눈에':'경기 준비')+'</button>'+overlay+(more||''):more||display(c);
		if(root._markup!==html){
	const scrolls=open?[]:(root.querySelector('.ym-scroll')?positions():saved.get(mode)||[]);
	const focus=[...root.querySelectorAll('button')].indexOf(document.activeElement);
	root.innerHTML=root._markup=html;
	if(!open) Y.mods.round2?.summary(root);
	root.querySelectorAll('.ym-scroll').forEach((e,i)=>{e.onscroll=()=>e._top=e.scrollTop;if(scrolls[i])e.scrollTop=e._top=scrolls[i]});
	const league=root.querySelector('.ym-league .ym-scroll'), own=league?.querySelector('tr.ours');
	if(!scrolls.length&&own&&own.offsetTop>league.clientHeight-45)league.scrollTop=own.getBoundingClientRect().top-league.getBoundingClientRect().top-league.clientHeight*.5;
	if(focus>=0)root.querySelectorAll('button')[focus]?.focus({preventScroll:true});
	root._clock=root.querySelector('.ym-score span');
		}
		if(!open&&c.m&&root._clock){
	const t=c.finished?'종료':String(c.m.time||'시간 미수신');
	if(root._clock.textContent!==t)root._clock.textContent=t;
		}
	}
	function anchor(g,schedule){
		if(!g.date||!g.comp||!g.opp||typeof g.home!=='boolean')return;
		const same=x=>x.date===g.date&&x.comp===g.comp&&x.opp===g.opp&&x.home===g.home;
		if(model(S.data,schedule).next.filter(same).length!==1)return;
		return ()=>{
	if(!root||open||schedule!==(version==='schedule'))return;
	const {next}=model(S.data,schedule);
	if(next.filter(same).length!==1)return;
	const i=next.findIndex(same);
	if(schedule&&selected!==keyOf(next[i])){selected=keyOf(next[i]);sync();}
	const b=root.querySelector('[data-ym-date="'+i+'"]');
	b?.focus({preventScroll:true});
	b?.scrollIntoView({block:'center',behavior:'instant',container:'nearest'});
		};
	}
	function click(e){
		const btn=e.target.closest('button'); if(!btn)return;
		const a=btn.dataset;
		if(a.pc)return Y.mods.pitchcare.pick(root,btn,sync);
		if('ymDetail' in a){remember();open=!open;states.set(version,open);sync();root.querySelector('[data-ym-detail]')?.focus({preventScroll:true});}
		else if('ymReport' in a){
	const d=S.data,{m,home,other}=model(d,false);
	if(m&&other)Y.loadMod('matchlinks',()=>{
		if(btn.isConnected&&owner===scope())
			Y.mods.matchlinks.open({opp:other,date:m.date||d.gameDate,home,comp:m.comp});
	},()=>Y.toast?.('⚠','경기 기록을 열지 못했어요','잠시 뒤 다시 시도해 주세요.'));
		}
		else if('ymBet' in a) Y.ybGo?.();
		else if('ymOv' in a) Y.openSettings('match');
		else if(a.ymGo) Y.mods.yg5.go(a.ymGo);
		else if('ymDate' in a){
	const g=model(S.data,true).next[+a.ymDate]; if(!g) return;
	Y.mods.yg5.row=anchor({date:g.date,comp:g.comp,opp:g.opp,home:g.home},host.id==='view-matches');
	selected=keyOf(g);states.set('schedule',false);
	if(host.id!=='view-matches')Y.mods.yg5.go('matches');else sync();
		}
	}
	const positions=()=>Array.from(root.querySelectorAll('.ym-scroll'),e=>e._top||0);
	function remember(){
		if(!open&&root){let a=positions();if(a.length)saved.set(version,a)}
	}
	function off(){
		remember();
		observer?.disconnect();observer=null;
		cancelAnimationFrame(tick);tick=0;
		bc.remove('y5-match-short','y5-match-long','ym-full');
		root?.remove();root=host=null;version='';
	}
	function draw(route){
		if(!route?.host||!['game','matches'].includes(route.key)||!S.data||!bc.contains('yg5'))return off();
		if(host!==route.host||!root?.isConnected){
	off();host=route.host;root=document.createElement('div');root.id='y5Match';
	root.onclick=click;host.before(root);
	observer=new MutationObserver(()=>{if(!tick&&(!open||version==='live'))tick=requestAnimationFrame(sync);});
	observer.observe(host,{childList:true,subtree:true,characterData:true});
		}
		sync();
	}
	function detail(){want=true;if(root?.isConnected){remember();sync();}}
	Y.mods.yg5match={draw,off,detail};
})(window.YG);
