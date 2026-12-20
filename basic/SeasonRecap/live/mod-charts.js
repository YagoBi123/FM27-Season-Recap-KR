
(function(Y){
'use strict';
if(!Y||Y.charts)return;
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n=v=>(typeof v==='number'||typeof v==='string'&&v.trim())&&Number.isFinite(+v)?+v:null;
const fmt=(v,o)=>v==null?'—':(o.format?o.format(v):v.toLocaleString('ko-KR',{maximumFractionDigits:o.digits??2})+(o.unit||''));
const missing=t=>'<span class="gc-missing">'+esc(t)+'</span>';
const at=(o,i)=>o.labels?.[i]??(i+1)+'번째';
const cap=(o,i,v)=>esc([o.label,at(o,i),fmt(v,o)].filter(x=>x!=null&&x!=='').join(' · '));
const pct=(a,m)=>m>0?Math.min(100,Math.max(0,100*a/m)).toFixed(2):0;
function delta(a,o){
const b=a.at(-1),p=a.at(-2);
if(p==null||b==null)return '';
const diff=+(b-p).toFixed(o.digits??2),better=o.reverse?-diff:diff;
return '<small class="gc-delta" title="'+esc(at(o,a.length-2)+' 대비')+'">'+(diff?(better>0?'▲ ':'▼ ')+esc(fmt(Math.abs(diff),o.reverse&&o.unit==='위'?{...o,unit:'계단'}:o)):'변동 없음')+'</small>';
}
function plot(values,o,tiny){
const a=values.map(n),b=o.other?.values.map(n);
const valid=a.concat(b||[]).filter(v=>v!=null);
if(!valid.length)return tiny?'':missing('받은 기록이 없어요.');
if(a.length<2||valid.length<2)return tiny?'':missing('두 번의 기록부터 흐름이 보여요.');
const lo=Math.min(...valid,n(o.min)??Infinity),hi=Math.max(...valid,n(o.max)??-Infinity);
const domain=o.x?.map(n),axis=domain?.length===a.length&&domain.every((x,i)=>x!=null&&(!i||x>domain[i-1]));
const x=i=>+(6+388*(axis?(domain[i]-domain[0])/(domain.at(-1)-domain[0]):i/(a.length-1))).toFixed(2);
const y=v=>hi===lo?50:+(8+84*(o.reverse?v-lo:hi-v)/(hi-lo)).toFixed(2);
const title=esc(o.label||'기록 흐름');
function path(arr,opts,alt){
let from,seq=[],lines='',dots='';
function end(){
if(seq.length>1){
const xy=seq.join(' ');
if(!b&&!o.reverse)lines+='<polygon points="'+from+',96 '+xy+' '+seq.at(-1).split(',')[0]+',96" opacity=".10" fill="currentColor"/>';
lines+='<polyline points="'+xy+'" stroke="currentColor" fill="none" stroke-width="'+(tiny?1.7:2.3)+'" vector-effect="non-scaling-stroke" stroke-linejoin="round"'+(alt?' stroke-dasharray="5 4"':'')+'/>';
}
seq=[];
}
for(let i=0;i<arr.length;i++){
const v=arr[i];if(v==null){end();continue}
const xx=x(i),pos=xx+','+y(v);if(!seq.length)from=xx;
seq.push(pos);
const last=i===arr.length-1;
if(tiny&&!last)continue;
const dot=width=>'<path d="M'+pos+'h.01" vector-effect="non-scaling-stroke" stroke="currentColor" stroke-linecap="round" stroke-width="'+width+'"/>';
dots+='<g><title>'+cap(opts,i,v)+'</title>'+(last&&!tiny?'<g opacity=".19">'+dot(14)+'</g>':'')+dot(last?(tiny?4:7):arr.length>28?2:4)+(tiny?'':'<g opacity="0">'+dot(11)+'</g>')+'</g>';
}
end();
return '<g class="'+(alt?'gc-alt':'gc-primary')+'">'+lines+dots+'</g>';
}
const grid=tiny?'':'<path d="M6 8H394M6 50H394M6 92H394" fill="none" stroke="currentColor" opacity=".24" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>';
const svg='<svg class="'+(tiny?'gc-spark':'gc-plot')+'" viewBox="0 0 400 100" preserveAspectRatio="none" role="img" aria-label="'+title+' · '+cap(o,0,a[0])+' → '+cap(o,a.length-1,a.at(-1))+'">'+grid+path(a,o,false)+(b?path(b,{...o,...o.other},true):'')+'</svg>';
if(tiny)return svg;
let ticks=[o.reverse?lo:hi,o.reverse?hi:lo];
const legend=b?'<figcaption><span>'+title+' '+esc(fmt(a.at(-1),o))+'</span><span>'+esc(o.other.label)+' '+esc(fmt(b.at(-1),o))+'</span></figcaption>':'';
return '<figure class="gc-line">'+legend+'<div class="gc-scale"><span>'+esc(fmt(ticks[0],o))+'</span><span>'+(lo===hi?'':esc(fmt(ticks[1],o)))+'</span></div>'+svg+
'<div class="gc-axis"><span>'+esc(at(o,0))+'</span>'+(a.length>4?'<span>'+esc(at(o,Math.floor((a.length-1)/2)))+'</span>':'')+'<span>'+esc(at(o,a.length-1))+'</span></div></figure>';
}
function kpi(label,values,o={}){
const a=values.map(n),opts={...o,label};
return '<div class="gc-kpi"><span>'+esc(label)+'</span><strong>'+esc(fmt(a.at(-1),o))+'</strong>'+delta(a,o)+plot(a,opts,true)+'</div>';
}
function cell(value,max,o={}){
const v=n(value),label=esc(o.text??fmt(v,o)),p=pct(Math.abs(v),n(max));
return '<span class="gc-cell" style="--gc-p:'+p+'%" title="'+esc(o.label||'')+' '+label+'">'+label+'</span>';
}
function bars(labels,values,o={}){
const a=values.map(n),max=Math.max(0,n(o.max)??0,...a.filter(v=>v!=null));
if(!a.some(v=>v!=null))return missing('받은 기록이 없어요.');
return '<figure class="gc-bars" aria-label="'+esc(o.label)+'">'+a.map((v,i)=>'<div title="'+cap({...o,labels},i,v)+'"><b>'+esc(fmt(v,o))+'</b><i style="--gc-p:'+pct(v,max)+'%"></i><span>'+esc(labels[i])+'</span></div>').join('')+'</figure>';
}
function split(a,b,label,fa,fb){
const x=n(a),y=n(b);
return ' title="'+esc([label,fa??x??'—','대',fb??y??'—'].join(' '))+'"'+(x!=null&&y!=null&&x>=0&&y>=0&&x+y>0?' style="--split:'+pct(x,x+y)+'%"':'');
}
Y.charts=Y.mods.charts={line:(a,o={})=>plot(a,o,false),spark:(a,o={})=>plot(a,o,true),kpi,cell,bars,split};
})(window.YG);
(function(Y){
'use strict';
const C=Y.charts,esc=x=>Y.esc(String(x??'—')),state=Y.state;
const list=a=>Array.isArray(a)?a.filter(Boolean):[],num=x=>x==null||x===''||!Number.isFinite(+x)?null:+x;
const fmt=x=>num(x)==null?'—':(+x).toLocaleString('ko-KR',{maximumFractionDigits:2}),sum=(a,k)=>a.reduce((s,r)=>s+(num(r[k])||0),0);
const ratio=(n,d,u=1)=>num(n)!=null&&d>0?Math.round(n*u/d*100)/100:null;
const pct=(a,b)=>ratio(a,b,100)==null?'—':fmt(ratio(a,b,100))+'%';
const options=new Map(),seen=new Set(),get=k=>document.getElementById(k);
let root,model,key,scope,stamp;
const goto=k=>Y.mods.yg5?.go(k);
function currentMatch(d){
const m=d.liveMatch?.match;
if(!m?.live||m.done||Y.mcOver?.(m))return null;
if(m.date&&d.gameDate&&String(m.date).slice(0,10)!==String(d.gameDate).slice(0,10))return null;
if(d.club&&m.home!==d.club&&m.away!==d.club)return null;
return m;
}
function teamData(d,k){
const table=list(d.table),me=table.find(x=>x.mine||x.team===d.club)||{},next=list(d.next).filter(g=>g.opp&&(!g.date||g.date>=d.gameDate)),away=table.find(x=>x.team===next[0]?.opp);
const recent=list(d.recent).filter(x=>x.opp&&(!x.date||x.date<=d.gameDate)&&num(x.gf)!=null&&num(x.ga)!=null).sort((a,b)=>String(b.date).localeCompare(String(a.date)));
const sq=list(d.squad).filter(x=>x.name),active=sq.filter(p=>p.apps>0),fit=active.filter(p=>p.minutes>0),hist=list(d.chart?.rounds),last=hist.at(-1),yr=list(d.careerSeasons).filter(s=>!s.club||s.club===d.club);
const record=d.records||{},market=d.market||{},ach=d.achievements||{},rival=d.extras?.rival||{},past=(!d.past?.club||d.past.club===d.club)?list(d.past?.players):[];
const headers=(s,...rows)=>({head:s.split(' '),rows}),row=(r,values)=>({r,values});
const seasonTable=headers('시즌 리그 순위 결과',...yr.slice().reverse().map(y=>row(null,[y.season,y.division,y.position,y.outcome||'—'])));
const results=headers('경기 장소 득점 실점 득실',...recent.map(m=>row({match:m},[m.opp,m.home==null?'—':m.home?'홈':'원정',m.gf,m.ga,m.gf-m.ga])));
const standings=headers('구단 순위 경기 득점 실점 승점 경기당',...table.map(t=>row(null,[t.team,t.pos,t.played,t.gf,t.ga,t.points,ratio(t.points,t.played)])));
const profile=(a,mode='goal')=>{
const cols={
goal:['선수 경기 골 도움 공격P 평점',p=>[p.apps,p.goals,p.assists,num(p.goals)!=null&&num(p.assists)!=null?+p.goals+(+p.assists):null,p.rating>0&&p.rating<=10?p.rating:null],4],
minutes:['선수 출전분 선발 교체 분/경기 선발률',p=>[p.minutes,p.starts,num(p.starts)!=null&&p.apps>=p.starts?p.apps-p.starts:null,ratio(p.minutes,p.apps),pct(p.starts,p.apps)],1],
detail:['선수 나이 선발 분 골/90 도움/90',p=>[p.age,p.starts,p.minutes,p.minutes>=270?ratio(p.goals,p.minutes,90):null,p.minutes>=270?ratio(p.assists,p.minutes,90):null],3],
wage:['선수 계약만료 주급 출전분 경기',p=>[p.contract,p.wageText,p.minutes,p.apps],3],
youth:['선수 나이 경기 선발 분 골 도움',p=>[p.age,p.apps,p.starts,p.minutes,p.goals,p.assists],4],
fit:['선수 위치 나이 경기 선발 평점',p=>[p.pos,p.age,p.apps,p.starts,p.apps&&p.rating>0&&p.rating<=10?p.rating:null],5]
}[mode];
return headers(cols[0],...a.map(p=>row({player:p},[p.name,...cols[1](p)])).sort((a,b)=>(b.values[cols[2]]??-1)-(a.values[cols[2]]??-1)));
};
const history=hist.map(x=>x.points),labels=hist.map(x=>x.round+'R');
const differs=!!((d.chart?.teams&&table.length&&d.chart.teams!==table.length)||(d.chart?.length&&me.played!=null&&d.status?.remaining!=null&&d.chart.length!==me.played+d.status.remaining));
const progress=hist.length>1?C.kpi(differs?'별도 대회 기록 · 승점':'기록 구간 승점',history,{labels,unit:'점'}):'';
const career=yr.map(y=>parseInt(y.position,10)||null);
const timeline=yr.length>=2?C.kpi('시즌 최종 순위',career,{reverse:true,unit:'위',labels:yr.map(x=>x.season)}):'';
const line=recent.slice(0,5).reverse();
const form=line.length>=2?C.kpi('최근 득점',line.map(m=>m.gf),{labels:line.map(m=>m.opp),unit:'골'}):'';
const team=me.team?[[me.pos+'위',me.points+'점'],['남은 경기',d.status?.remaining],['경기당 승점',ratio(me.points,me.played)]]:[];
const attack=[['출전 선수',active.length],['골',sum(active,'goals')],['도움',sum(active,'assists')]];
const honours=[['시즌',yr.length],['트로피',d.trophyTotal??sum(list(d.trophies).map(t=>({n:t.seasons?.length})),'n')],['업적',ach.codexEarned]];
const stats=[['최다 연승',record.longestWin],['최다 무패',record.longestUnbeaten],['무실점',record.cleanSheets],['무득점',record.failedToScore]];
const seasonComp=table.filter(t=>t!==me&&t.played>0);
const avg=k=>ratio(sum(seasonComp,k),sum(seasonComp,'played'));
const compare=(a,b,keys,labels)=>({legend:labels,pairs:keys.map(([t,k])=>[t,num(a?.[k]),num(b?.[k])])});
const metrics=[['득점','gf'],['실점','ga'],['승점','points'],['승리','won']];
const per=t=>Object.fromEntries(metrics.map(([,k])=>[k,ratio(t[k],t.played)]));
const league=compare(per(me),Object.fromEntries(metrics.map(([,k])=>[k,avg(k)])),metrics,'경기당 · 우리 / 타 구단 평균');
const opp=away?compare(me,away,metrics,'리그 합계 · 우리 / '+away.team):league;
const previous=yr.at(-1);
const formTable=headers('경기일 상대 홈/원정 결과 득점 실점',...recent.map(m=>row({match:m},[m.date,m.opp,m.home==null?'—':m.home?'홈':'원정',({W:'승',D:'무',L:'패'})[m.res],m.gf,m.ga])));
const distribution=(title,a)=>({legend:title,pairs:a.map(([s,n,total])=>[s,num(n),num(total),true])});
const awards=distribution('업적 · 달성 / 전체',list(ach.categories).map(x=>[x.label,x.earned,x.total]));
const resultShare=distribution('리그 결과 · 경기 수',[['승',me.won,me.played],['무',me.drawn,me.played],['패',me.lost,me.played],['잔여',d.status?.remaining,num(me.played)!=null&&num(d.status?.remaining)!=null?+me.played+(+d.status.remaining):null]]);
const role=p=>p.keeper?'GK':/^(?:D|[CLR]B|WB)/.test(p.pos)?'수비':/^(?:ST|FW|CF)/.test(p.pos)?'공격':'중원';
const depth=distribution('등록 위치 · 인원 / 선수단',['GK','수비','중원','공격'].map(t=>[t,sq.filter(p=>role(p)===t).length,sq.length]));
const ages=distribution('선수 연령 · 인원 / 나이 확인',['21세 이하','22–25세','26–29세','30세 이상'].map((t,i)=>[t,sq.filter(p=>p.age>0&&(p.age<=21?0:p.age<=25?1:p.age<=29?2:3)===i).length,sq.filter(p=>p.age>0).length]));
const money=[['영입',market.paid],['판매',market.received],['주급',market.wages],['주급 여유',market.wageLeft??(market.budgetRaw!=null&&market.wagesRaw!=null&&/^£/.test(market.wages)?'£'+fmt(market.budgetRaw-market.wagesRaw):null)]];
const marketTable=headers('선수 원소속 이적료 날짜',...list(market.arrivals).map(x=>row(null,[x.player,x.club,x.fee,x.date])));
const games=recent.length?[['경기',recent.length],['승',recent.filter(g=>g.res==='W').length],['득점',sum(recent,'gf')],['실점',sum(recent,'ga')]]:[];
function extras(){
const outcome=(label,a)=>[label,a.map(v=>v??'–').join(' / ')];
const sorted=(field,min=1)=>active.filter(p=>p.apps>=min&&num(p[field])>0).sort((a,b)=>b[field]-a[field]);
const top=(label,field,min)=>{let a=sorted(field,min);return[label,a.length?a.slice(0,3).map(p=>[p.name,fmt(p[field])]).map(([p,n])=>p.split(' ').at(-1)+' '+n).join(' · '):null]};
const gamesOf=key=>recent.filter(m=>m.home!=null&&!!m.home===key);
const result=(label,a)=>a.length?outcome(label+' 승·무·패',['W','D','L'].map(key=>a.filter(m=>m.res===key).length)):[label,null];
const lastFive=[result('최근 홈',gamesOf(true)),result('최근 원정',gamesOf(false))];
const finished=list(d.careerSeasons).filter(x=>x.club===d.club&&x.season!==d.season);
const byAge=sq.filter(p=>p.age>0),starts=sq.filter(p=>p.starts>0);
const contract=sq.filter(p=>/^\d{4}-\d{2}-\d{2}/.test(p.contract)&&p.contract>=d.gameDate).sort((a,b)=>a.contract.localeCompare(b.contract));
const near=contract.filter(p=>(Date.parse(p.contract)-Date.parse(d.gameDate))/86400000<=183);
const exp=[['6개월 이내 만료',contract.length?near.length+'명':null],['가장 가까운 만료',contract[0]?.contract]];
const chart=hist.length>1?C.kpi(differs?'별도 대회 기록 · 순위':'기록 구간 순위',hist.map(m=>m.pos),{reverse:true,unit:'위',labels}):'';
switch(k){
case 'game':{
if(currentMatch(d))return[];
const g=next[0],st=me.team&&away&&Y.strengths?.(d),o=st?.map&&Y.matchOdds?.(st,me.team,g.opp,g.home);
return o?[outcome('예상 득점',[o.xg.toFixed(1),o.xga.toFixed(1)]),outcome('예측 승·무·패',[o.win,o.draw,o.loss].map(z=>Math.round(100*z)+'%'))]:lastFive;
}
case 'stats':return[top('득점','goals'),top('도움','assists'),top('평점 · 3경기↑','rating',3)];
case 'matches':case 'lab':case 'comps':return[...lastFive,...(chart?[[null,chart]]:[])];
case 'records':return[record.biggestWin,record.heaviestDefeat].map((m,i)=>[i?'최다 실점차':'최다 득점차',m?m.opp+' '+m.gf+'–'+m.ga:null]);
case 'recap':case '@report':return[...lastFive,...(chart?[[null,chart]]:[])];
case 'predict':return[['선두',table[0]?.team],['선두까지',me.points!=null&&table[0]?.points!=null?(table[0].points-me.points)+'점':null]];
case 'trophy@year':case 'trophy@stat2':case 'lobby':case 'mcard':case 'trophy':
return finished.slice(-3).reverse().map(y=>[y.season,[y.division,y.position].filter(Boolean).join(' · ')]);
case 'squad@list':case 'squad@mins':case 'squad@xi':case 'training':case 'tactic':return[top('선발','starts'),top('출전분','minutes')];
case 'youth':case 'squad@grow':case 'squad@now':case 'desk@check':
return[['평균 나이',ratio(sum(byAge,'age'),byAge.length)],['21세 이하 선발 경험',starts.filter(p=>p.age>0&&p.age<=21).length+'명']];
case 'scout':case 'nsp':case 'desk@alert':case 'desk@value':return exp;
case 'market':case 'xfer':case 'desk@ledger':return[['순지출',market.net],['주급 예산',market.wageBudget]];
case 'cards':case 'deck':case 'club@shirts':return[top('평점 · 3경기↑','rating',3),top('득점','goals')];
case 'rival':case 'stand':case 'story':case 'fans':case 'club':case 'diary':return lastFive;
default:return list(ach.categories).filter(v=>v.total>v.earned).slice(0,2).map(t=>[t.label,(t.total-t.earned)+'개 남음']);
}
}
const blocks=(title,summary,chart,comparison,grid,jump='records',dest='기록',note='')=>({title,summary,chart,comparison,grid,jump,dest,note,extras:extras()});
const triplets=headers('분류 달성 전체 달성률 남은수',...list(ach.categories).map(t=>row(null,[t.label,t.earned,t.total,pct(t.earned,t.total),t.total-t.earned])));
const lifetime=headers('선수 시즌 경기 골 도움 최근평점',...past.map(p=>{let a=list(p.s).slice().sort((a,b)=>a[1]-b[1]),total=i=>a.reduce((s,z)=>s+(+z[i]||0),0);return row({player:sq.find(t=>t.name===p.name&&String(p.id)===String(t.id))},[p.name,a.length,total(2),total(3),total(4),a.at(-1)?.[5]])}));
const splitFin=distribution('주급과 이적료 · 각 예산 대비',market.budgetRaw>0?[['사용',market.wagesRaw,market.budgetRaw],['여유',market.wageLeftRaw,market.budgetRaw],['이적 사용',market.transferBudgetStartRaw!=null&&market.transferBudgetRaw!=null?market.transferBudgetStartRaw-market.transferBudgetRaw:null,market.transferBudgetStartRaw],['이적 잔여',market.transferBudgetRaw,market.transferBudgetStartRaw]]:[]);
const sqInfo=[['선수',sq.length],['21세 이하',sq.filter(p=>p.age>0&&p.age<=21).length],['부상',sq.filter(p=>p.injured).length],['선발 경험',sq.filter(p=>p.starts>0).length]];
const mins=[['시간 기록',fit.length],['900분 이상',fit.filter(p=>p.minutes>=900).length],['270분 미만',fit.filter(p=>p.minutes<270).length],['합계',sum(fit,'minutes')]];
switch(k){
case 'lab':return blocks('최근 경기 흐름',games,form,league,formTable,'predict','시즌 전망','최근 경기 · 전체 대회');
case 'predict':return blocks('선두와의 거리',team,progress,resultShare,headers('구단 선두차 승률 경기당득점 실점 승점',...table.map(t=>row(null,[t.team,table[0]?.points!=null&&t.points!=null?table[0].points-t.points:null,pct(t.won,t.played),ratio(t.gf,t.played),ratio(t.ga,t.played),ratio(t.points,t.played)]))),'lab','데이터 랩','리그 · 구단별 경기당 승점');
case 'stats':return blocks('90분당 공격 생산성',attack,form,depth,profile(fit,'detail'),'squad@mins','출전','270분 이상부터 환산해요');
case 'records':{
let split=[record.home&&{...record.home,name:'홈'},record.away&&{...record.away,name:'원정'},...list(record.comps)].filter(Boolean);
return blocks('팀 기록과 전적',stats,progress,league,split.length?headers('구분 경기 승 무 패 득점 실점 무실점',...split.map(t=>row(null,[t.name,t.played,t.won,t.drawn,t.lost,t.gf,t.ga,t.cleanSheets]))):profile(active),'stats','선수 기록',split.length?'전체 대회 · 장소별 / 대회별':'공격P = 득점 + 도움');
}
case 'lobby':return blocks('감독의 발자취',honours,timeline,awards,seasonTable,'@report','결산 책','구단별 시즌 기록');
case '@report':case 'recap':return blocks(d.seasonComplete?'시즌을 마치며':'중간 결산',team,progress,league,profile(active),'trophy@year','연도별','선수별 시즌 기록');
case 'trophy@stat2':return blocks('시즌을 쌓아 온 선수',honours,timeline,awards,lifetime,'trophy@year','지난 시즌','수록된 시즌의 합계');
case 'trophy@year':return blocks('이전 시즌과 지금',team,timeline,resultShare,seasonTable,'trophy@stat2','통산 순위','직전 기록 '+(previous?.season||'확인 중'));
case 'rival':return blocks(rival.team?'기록된 맞대결 · '+rival.team:'맞대결 준비',[['대결',rival.played],['승',rival.won],['무',rival.drawn],['패',rival.lost]],'',distribution('맞대결 결과',[['승리',rival.won,rival.played],['무승부',rival.drawn,rival.played],['패배',rival.lost,rival.played]]),formTable,'matches','경기 기록','최근 상대 · 전체 대회');
case 'trophy':return blocks('우승과 승격',honours,timeline,awards,seasonTable,'lobby','기록 홈');
case 'mcard':return blocks('감독 성적표',honours,timeline,resultShare,triplets,'ach','업적','달성한 항목');
case 'ach':case 'bingo':return blocks('다음 이정표',[['달성',ach.codexEarned],['전체',ach.codexTotal],['달성률',pct(ach.codexEarned,ach.codexTotal)]],'',resultShare,triplets,k==='ach'?'bingo':'ach',k==='ach'?'빙고':'업적');
case 'diary':return blocks('최근 경기 일지',games,form,resultShare,formTable,'matches','전체 일정');
}
return more();
function more(){
switch(k){
case 'squad@list':return blocks('출전과 기여',mins,'',ages,profile(fit,'detail'),'stats','선수 기록','270분 이상부터 환산해요');
case 'squad@now':case 'desk@check':return blocks(k==='desk@check'?'포지션별 깊이':'선수단 구성',sqInfo,'',depth,profile(sq,'fit'),'squad@xi','베스트 11');
case 'squad@xi':return blocks('주전 경쟁',attack,'',depth,profile(fit,'minutes'),'squad@mins','출전');
case 'squad@mins':case 'training':return blocks('출전 부하',mins,'',ages,profile(fit,'minutes'),'squad@now','선수단');
case 'squad@grow':case 'youth':return blocks('다음 세대',sqInfo,'',ages,profile(sq.filter(p=>p.age>0&&p.age<=23),'youth'),'training','훈련','23세 이하');
case 'desk@value':case 'desk@alert':{
const payroll=profile(sq,'wage');
if(k==='desk@alert')payroll.rows.sort((a,b)=>String(a.values[1]||'힣').localeCompare(String(b.values[1]||'힣')));
else payroll.rows.sort((a,b)=>(b.r.player.wage||0)-(a.r.player.wage||0));
return blocks('계약과 주급',money,'',splitFin,payroll,'desk@ledger','장부','계약 만료일을 확인해요');
}
case 'scout':case 'nsp':return blocks(k==='scout'?'영입 전 확인할 자리':'보강 후보를 찾기 전에',sqInfo,'',depth,profile(sq,'wage'),'market','이적시장','현재 선수단 · 계약과 출전');
case 'market':case 'xfer':case 'desk@ledger':return blocks('영입과 급여',money,'',splitFin,marketTable,'scout','스카우팅','영입 내역');
case 'tactic':return blocks('선발과 배치',sqInfo,'',depth,profile(active,'fit'),'squad@xi','선발 비교');
case 'game':{
const m=currentMatch(d);
if(!m)return blocks('다음 경기의 변수',team,form,opp,formTable,'matches','일정');
const home=m.mineHome??(m.home===d.club);
const a=home?m.hStats:m.aStats,b=home?m.aStats:m.hStats;
const men=list(home?m.hMen:m.aMen).slice();
return blocks(m.home+' '+m.hs+' – '+m.as+' '+m.away,[['경기 시간',m.time],['점유율',a?.TotalPossession!=null?a.TotalPossession+'%':null],['기회',a?.ChancesCreated],['슈팅',a?.TotalShots]],'',compare(a,b,[['xG','ExpectedGoals'],['패스 %','PassCompletionPercentage'],['태클','TackleCompleted'],['코너킥','Corners']],'이번 경기 · 우리 / 상대'),headers('선수 골 도움 슈팅 패스성공 키패스 평점',...men.sort((a,b)=>b.rating-a.rating).map(p=>row({player:sq.find(t=>t.name===p.name)},[p.name,p.goals,p.assists,p.shots,pct(p.passesOk,p.passes),p.keyPasses,p.rating]))),'stats','선수 기록');
}
case 'comps':case 'matches':return blocks('일정과 전적',games,form,opp,results,'game','경기 준비');
case 'stand':case 'story':case 'fans':case 'club':return blocks('최근 경기 되짚기',games,form,league,results,'matches','경기 기록');
case 'club@shirts':case 'deck':case 'cards':return blocks('선수별 활약',attack,'',depth,profile(active),'squad@list','명단');
}
}
}
const coll=new Intl.Collator('ko',{numeric:true,sensitivity:'base'});
function sorted(rows,o){
let out=rows.filter(r=>!o.q||r.values.some(v=>String(v??'').toLowerCase().includes(o.q)));
if(o.col!=null)out.sort((a,b)=>{
const x=a.values[o.col],y=b.values[o.col];
if(x==null||y==null||x==='—'||y==='—')return +(x==null||x==='—')- +(y==null||y==='—');
const val=x=>{
const s=String(x).trim().replace(/[,위%]/g,'');
const price=/^([+−-]?)[£€$¥₩]([+-]?\d+(?:\.\d+)?)\s*([KMB]?)$/i.exec(s);
if(!price)return num(s);
return (price[1]&&price[1]!=='+'?-1:1)*Number(price[2])*({K:1e3,M:1e6,B:1e9}[price[3].toUpperCase()]||1);
};
const l=val(x),r=val(y);
return(o.asc?1:-1)*(l!=null&&r!=null?l-r:coll.compare(x,y));
});return out;
}
const search=()=>'<input type="search" maxlength="60" class="ds-query" placeholder="표에서 찾기" aria-label="요약 표에서 찾기">';
const opt=k=>{if(!options.has(k))options.set(k,{q:''});return options.get(k)};
const flip=(o,i)=>{o.asc=o.col===i?!o.asc:!i;o.col=i};
C.table=function table(host){
if(!host)return;
const body=host.querySelector('.yd-league .yd-body'),header=body?.querySelector('.yd-label');if(!header)return;
Y.esCss('v6s-v6-gfx7','v6-gfx7.css');
if(body.querySelector('.ds-query'))return body.querySelector('.ds-query').focus();
const rows=[...body.querySelectorAll('.yd-standing:not(.yd-label)')].map(el=>({el,values:[...el.children].map(c=>c.textContent.replace(/\*$/,'').trim())})),o={q:''};
header.insertAdjacentHTML('beforebegin','<div class="ds-filter">'+search()+'<output></output><button type="button">원래 순서</button></div>');
const bar=body.firstElementChild,query=bar.firstElementChild;
function refresh(){
const sortedRows=sorted(rows,o);for(const r of rows)r.el.hidden=true;
sortedRows.forEach(({el})=>{el.hidden=false;body.append(el)});
bar.querySelector('output').textContent=sortedRows.length+'팀';
for(const[i,h]of[...header.children].entries())h.dataset.dir=o.col===i?(o.asc?'▲':'▼'):'';
}
for(const[i,h]of[...header.children].entries()){
h.tabIndex=0;h.setAttribute('role','button');h.title=h.textContent+' 정렬';
h.onclick=()=>{flip(o,i);refresh()};h.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();h.click()}};
}
query.oninput=()=>{o.q=query.value.trim().toLowerCase();refresh()};
bar.lastElementChild.onclick=()=>{o.col=null;query.value=o.q='';refresh()};
refresh();body.scrollTop=0;query.focus();
};
function tight(t,r){
if(!t)return
let p=t.parentNode
if(p.className!='u9'){
t.insertAdjacentHTML('beforebegin','<div class="u9"><aside></aside></div>')
p=t.previousSibling;p.prepend(t)
}
let s='',n=0
let H=[...t.tHead.rows[0].cells]
for(let h of H.reverse()){
let k=h.textContent
if(/날짜|시기|시즌|경기일|^경기$/.test(k))continue
let a=r.map(x=>num(String(x.values[h.cellIndex]??'').replace(/[,위%]/g,''))).filter(x=>x!=null)
if(a.length<2)continue
let l=Math.min(...a),m=Math.max(...a),v=a.reduce((x,y)=>x+y)/a.length
s+='<span>'+esc(k)+'</span><i style="--u:'+pct(v-l,m-l||1)+'"></i>'+[l,v,m].map(x=>'<b>'+fmt(x)+'</b>').join('')
if(++n>=Math.min(7,r.length))break
}
p.lastChild.innerHTML=s?'<div><b>항목</b><i>평균 위치</i><b>최소</b><b>평균</b><b>최대</b>'+s+'</div>':r.length>1?'<small>다른 값의 수　'+H.map(h=>esc(h.textContent)+' '+new Set(r.map(x=>x.values[h.cellIndex])).size).join(' · ')+'</small>':''
}
C.enhance=function enhance(table){
if(!table?.matches?.('table')||!table.tHead||table.tBodies.length!==1||table.querySelector('thead :is(button,input),thead [aria-sort]'))return;
const body=table.tBodies[0],head=table.tHead.rows[0];
if(!head||body.rows.length<2||table._ds===body)return;
const rows=[...body.rows];
if(rows.some(r=>r.cells.length!==head.cells.length||[...r.cells].some(c=>c.colSpan>1)))return;
Y.esCss('v6s-v6-gfx7','v6-gfx7.css');
table._ds=body;
if(table.matches('#view-stats table.recs')&&head.cells.length===7){
const sq=list(state.data?.squad),ps=rows.map(r=>sq.filter(p=>p.name===r.dataset.pid));
if(ps.every(x=>x.length===1)){
const metrics=[['나이',p=>p.age],['선발',p=>p.starts],['선발률',p=>pct(p.starts,p.apps)],['공격P',p=>num(p.goals)!=null&&num(p.assists)!=null?+p.goals+(+p.assists):null],['분/경기',p=>ratio(p.minutes,p.apps)],['골/90',p=>p.minutes>=270?ratio(p.goals,p.minutes,90):null],['도움/90',p=>p.minutes>=270?ratio(p.assists,p.minutes,90):null]];
for(const[label,fn]of metrics){
const th=document.createElement('th');th.textContent=label;head.append(th);
const a=ps.map(x=>fn(x[0])),max=Math.max(0,...a.map(n=>num(n)||0));
rows.forEach((r,i)=>{const c=r.insertCell(),v=a[i];c.innerHTML=num(v)!=null&&max>0&&label!=='나이'?C.cell(v,max,{label}):esc(v)});
}
}
}
const data=rows.map(el=>({el,values:[...el.cells].map(e=>e.textContent.trim())})),o={q:''};
const bar=document.createElement('div');bar.className='ds-table-tools';
bar.innerHTML=search()+'<output></output><button type="button">원래 순서</button>';
if(table.previousElementSibling?.classList.contains('ds-table-tools'))table.previousElementSibling.remove();
table.before(bar);
function refresh(){
const a=sorted(data,o);for(const r of data)r.el.hidden=true;
for(const r of a){r.el.hidden=false;body.append(r.el)}
tight(table,a);
bar.querySelector('output').textContent=a.length+' / '+rows.length;
for(const[i,h]of[...head.cells].entries())h.setAttribute('aria-sort',o.col===i?(o.asc?'ascending':'descending'):'none');
}
for(const[i,h]of[...head.cells].entries()){
if(!h.textContent.trim()||h.dataset.sk||h.dataset.sort)continue;
const b=document.createElement('button');b.type='button';b.className='ds-sort';b.title=h.textContent.trim()+' 정렬';
while(h.firstChild)b.append(h.firstChild);h.append(b);b.onclick=e=>{e.stopPropagation();flip(o,i);refresh()};
}
const q=bar.firstElementChild;q.oninput=()=>{o.q=q.value.trim().toLowerCase();refresh()};
bar.lastElementChild.onclick=()=>{o.col=null;q.value=o.q='';refresh()};
tight(table,data);
bar.querySelector('output').textContent=rows.length+'건';
};
function improve(host){
badgeTeams(host);
for(const t of host.querySelectorAll('table.recs,table.fmt-lg,table.yb-grid,table.ld5-table,.cyr-wrap table,.r2-grid table,.lab-pane table'))C.enhance(t);
}
function badgeTeams(host){
const t=list(state.data?.table);if(!t.length||!host)return;
for(const table of host.querySelectorAll('table')){
const heads=[...(table.tHead?.rows[0]?.cells||[])].map(x=>x.textContent.trim());
const col=heads.findIndex(x=>/^(구단|팀|팀명|클럽)/.test(x));
if(col<0||!heads.some(h=>/승점|순위|득실|승률|선두차/.test(h)))continue;
for(const tr of table.tBodies[0]?.rows||[]){
const c=tr.cells[col];if(!c)continue;
const pre=c.querySelector('img.logo,img[src*="/img/club/"],img[src*="/img/crest"]');
if(pre){pre.loading='lazy';pre.onerror=()=>pre.style.visibility='hidden';continue}
if(c.querySelector('.ds-emblem,.logo'))continue;
const a=t.find(x=>x.team===c.textContent.trim()),src=a&&Y.logoSrc?.(a.logo,a.team);
const slot=document.createElement('span');slot.className='ds-emblem';slot.style.cssText='width:17px;height:17px;display:inline-block;vertical-align:middle;margin-inline-end:5px';
if(src){
const img=new Image(17,17);img.alt='';img.loading='lazy';img.decoding='async';img.style.objectFit='contain';img.onerror=()=>img.style.visibility='hidden';img.src=src;slot.append(img)
}
c.prepend(slot);
}
}
}
C.badges=badgeTeams;
function detailSection(k,d){
const sq=list(d.squad),tabs=[],table=list(d.table),mine=table.find(t=>t.mine||t.team===d.club);
const toRow=(title,a,b)=>[title,a,b].map(x=>x??'—');
function panel(title,head,rows,extra=''){
if(!rows.length)return;
const max=Math.max(0,...rows.map(r=>num(r.at(-1))||0));
tabs.push('<article><h4>'+esc(title)+'</h4>'+extra+'<table><thead><tr>'+head.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>'<td>'+(max&&v>=0&&i===r.length-1?C.cell(v,max,{label:head.at(-1)}):esc(v))+'</td>').join('')+'</tr>').join('')+'</tbody></table></article>');
}
if(k==='trophy@stat2'||k==='mcard'||k==='rival'){
const seasons=list(d.careerSeasons).filter(t=>t.club===d.club).slice(-5),found=list(d.past?.club===d.club?d.past?.players:null).find(x=>list(x.s).length>=2);
if(k==='trophy@stat2'&&found){
const a=list(found.s).slice().sort((a,b)=>a[1]-b[1]).slice(-5);
panel(found.name+' · 시즌별 기여',['시즌','출전','골','도움','평점'],a.map(x=>[x[0],x[2],x[3],x[4],x[5]]));
panel('공격 포인트 추세',['최근 시즌','골','도움','합계'],a.slice(-1).map(x=>[x[0],x[3],x[4],num(x[3])!=null&&num(x[4])!=null?+x[3]+(+x[4]):null]),C.line(a.map(x=>num(x[3])!=null&&num(x[4])!=null?+x[3]+(+x[4]):null),{labels:a.map(x=>x[0]),label:found.name+' · 골+도움'}));
}else if(k==='rival'){
const t=d.extras?.rival;
if(t?.played>0)panel('저장된 맞대결 · '+t.team,['항목','합계','경기당'],[['득점',t.gf],['실점',t.ga],['승점 환산',t.won!=null&&t.drawn!=null?3*t.won+(+t.drawn):null]].map(([name,a])=>toRow(name,a,ratio(a,t.played))));
const games=list(d.recent).filter(m=>m.opp&&m.gf!=null&&m.ga!=null).slice(0,6).reverse();
if(games.length>=2)panel('최근 모든 상대 · 득실',['최근 상대','득점','실점'],games.slice(-1).map(g=>toRow(g.opp,g.gf,g.ga)),C.line(games.map(m=>m.gf),{label:'득점',labels:games.map(m=>m.opp),other:{label:'실점',values:games.map(m=>m.ga)}}));
}else{
panel('구단의 평가',['분야','이사회','서포터'],[['종합','overall'],['경기','matches'],['선수단','squad'],['이적','transfers']].filter(([,x])=>d.board?.[x]||d.supporters?.[x]).map(([t,x])=>toRow(t,d.board?.[x],d.supporters?.[x])));
panel('업적 진행',['구분','획득','남은 수','전체'],list(d.achievements?.categories).filter(x=>x.total>0).slice(0,5).map(x=>[x.label,x.earned,x.total-x.earned,x.total]));
}
if(k==='rival'&&mine)panel('현재 리그 · 인접한 팀',['구단','순위','득실','승점'],table.filter(t=>Math.abs(mine.pos-t.pos)<=2).map(t=>[t.team,t.pos,t.gd,t.points]));
else panel('완료한 시즌',['시즌','리그','결과','순위'],seasons.map(y=>[y.season,y.division,y.outcome||'—',y.position]));
}
if(!tabs.length)return '';
return '<section class="ds-history">'+tabs.join('')+'</section>';
}
function grid(){
let{head,rows}=model.grid,o=opt(key),a=sorted(rows,o),out=root.querySelector('.ds-data'),max=head.map((_,i)=>Math.max(0,...rows.map(r=>num(r.values[i])||0)));
let content=a.map(r=>'<tr>'+r.values.map((v,i)=>{
const text=typeof v==='number'?fmt(v):v??'—';
return '<td>'+(!i&&(r.r?.player||r.r?.match)?'<button type="button" data-row="'+rows.indexOf(r)+'">'+esc(text)+' ↗</button>':i===1&&r.r?.match&&model.grid.head[0]==='경기일'?esc(text):i&&typeof v==='number'&&v>=0&&max[i]>0&&i===head.length-1&&head[i]!=='순위'?C.cell(v,max[i],{label:head[i],text}):esc(text))+'</td>';
}).join('')+'</tr>').join('');
out.innerHTML='<table><thead><tr>'+head.map((h,i)=>'<th scope="col" aria-sort="'+(o.col===i?o.asc?'ascending':'descending':'none')+'"><button type="button" data-col="'+i+'">'+esc(h)+(o.col===i?o.asc?' ↑':' ↓':'')+'</button></th>').join('')+'</tr></thead><tbody>'+content+'</tbody></table>'+(!a.length?'<p>'+(rows.length?'검색어를 줄이거나 지워 보세요.':'경기를 마치고 이 화면을 다시 열어 보세요.')+'</p>':'');
tight(out.querySelector('table'),a);badgeTeams(out);root.querySelector('output').textContent=a.length+'건';
}
function event(e){
const a=e.target.closest('button')?.dataset;if(!a)return;
if(a.go)goto(a.go);
if(a.col!=null){flip(opt(key),+a.col);grid();root.querySelector('[data-col="'+a.col+'"]')?.focus({preventScroll:true})}
if(a.row!=null){
const info=model.grid.rows[+a.row].r;
if(info?.player){const p=info.player;Y.openPlayer({name:p.name,id:p.id,row:p,chosen:true})}
if(info?.match)Y.loadMod('matchlinks',()=>Y.mods.matchlinks.open(info.match));
}
}
function compare({legend,pairs}){
const set=pairs.filter(r=>r[1]!=null&&r[2]!=null&&r[1]>=0&&r[2]>=0);
if(!set.length)return '<small>비교할 두 기록이 쌓이면 나란히 보여 드려요.</small>';
return '<h4>'+esc(legend)+'</h4>'+set.slice(0,4).map(([label,x,y,total])=>{
const m=total?y:x+y;
return '<div class="ds-pair"><span>'+esc(label)+'</span><b>'+fmt(x)+'</b><i title="'+esc(label)+' · '+fmt(x)+' / '+fmt(y)+'" class="'+(total||!m?'part':'')+'"><u style="width:'+(m?Math.min(100,x/m*100):0)+'%"></u></i><b>'+fmt(y)+'</b></div>'
}).join('');
}
function entrance(el,k){
if(seen.has(k)||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
seen.add(k);
for(const e of el.querySelectorAll('.ds-pair u'))e.animate?.([{transform:'scaleX(0)'},{transform:'scaleX(1)'}],{duration:230,easing:'ease-out'});
let target=[...el.querySelectorAll('.ds-row b')].find(n=>/^\d{1,5}$/.test(n.textContent)&&+n.textContent>1);
if(!target)return;
const value=+target.textContent,start=performance.now();
function tick(t){if(!target.isConnected)return;
let f=Math.min(1,Math.max(0,(t-start)/210));target.textContent=String(Math.round(value*f));if(f<1)requestAnimationFrame(tick)}
requestAnimationFrame(tick);
}
C.draw=function draw(k){
const d=state.data,b=document.body;
if(!k||!d||k==='now'||!b.classList.contains('yg5')){root?.remove();stamp=null;return}
const host=document.querySelector('#main .view.on')||document.querySelector('.view.on');
if(!host)return;
let here=[d.career,d.club,d.season].join('|');
if(here!==scope){options.clear();scope=here;seen.clear()}
const game=currentMatch(d);
const marker=[here,d.version,d.gameDate,k,game?.time,game?.home,game?.away,game?.hs,game?.as,host.id,b.dataset.y5key,document.documentElement.dataset.y7skin].join('|');
improve(host);
if(marker===stamp&&root?.isConnected)return;
model=teamData(d,k);key=k;stamp=marker;
if(!model){root?.remove();return}
if(!root){
root=document.createElement('section');root.id='ydLens';root.onclick=event;
root.oninput=e=>{if(e.target.matches('.ds-query')){opt(key).q=e.target.value.trim().toLowerCase();grid()}};
}
const{title,summary,chart,comparison,jump,dest,note}=model;
const valid=summary.filter(p=>p[1]!=null&&p[1]!=='');
root.dataset.lens=k;root.setAttribute('aria-label',title);
root.innerHTML='<div class="ds-focus"><h3>'+esc(title)+'</h3><div class="ds-row">'+valid.map(([s,n])=>'<span>'+esc(s)+'<b>'+esc(typeof n==='number'?fmt(n):n)+'</b></span>').join('')+'</div><div class="ds-foot"><button type="button" data-go="'+esc(jump)+'">'+esc(dest)+' ↗</button>'+chart+'</div></div>'+
'<div class="ds-compare">'+compare(comparison)+'</div><div class="ds-report"><div class="ds-tools"><b>'+esc(note||model.grid.head[0]+'별 기록')+'</b><output></output>'+search()+'</div><div class="ds-data"></div></div>';
const detail=model.extras.filter(([label,v])=>v!=null&&v!=='').map(([label,v])=>label==null?v:'<div><span>'+esc(label)+'</span><b title="'+esc(v)+'">'+esc(v)+'</b></div>').join('');
if(detail)root.querySelector('.ds-foot').insertAdjacentHTML('beforebegin','<div class="ds-detail">'+detail+'</div>');
root.querySelector('input').value=opt(key).q;grid();
const first=host.parentElement.querySelector(':scope > :is(#y5Desk,#y5Match,.ym-desk,.view.on)');
(first||host).before(root);
const extra=detailSection(k,d);
if(extra){
root.insertAdjacentHTML('beforeend',extra);
const target=root.querySelector('.ds-history');
badgeTeams(target);
  for(const table of target.querySelectorAll('table'))C.enhance(table);
 }
 entrance(root,k);
};
if(document.body.dataset.y5key)C.draw(document.body.dataset.y5key);
})(window.YG);

;(function(Y){
'use strict';
const C=Y?.charts;if(!C||C.popup)return;
const num=v=>v!==''&&v!=null&&Number.isFinite(+v)?+v:null;
const nums=a=>a.filter(v=>v!=null&&Number.isFinite(v));
const sum=a=>a.reduce((n,v)=>n+v,0),mean=a=>a.length?sum(a)/a.length:null;
const show=(v,tail='',k=0)=>v==null?null:v.toFixed(k)+tail;
const rate=(n,d)=>n!=null&&n>=0&&d>0?100*n/d:null;
const known=a=>Array.isArray(a)?a.length:null;
const val=e=>e?.textContent?.trim()||'';
const stat=(label,n,unit='',max,k=0)=>[label,show(n,unit,k),max,n];
const modes=new WeakSet();
function popup(ov,model){
 if(!ov?.matches||!ov.isConnected||!document.body.classList.contains('yg5')||!Y.rich7())return;
 try{
 const q=s=>ov.querySelector(s),all=s=>Array.from(ov.querySelectorAll(s)),d=Y.state?.data||{};
 function put(place,rows,how='before',name=''){
  if(!place)return;
  const fresh=rows.filter(a=>a&&a[1]!=null&&a[1]!=='');
  if(!fresh.length)return;
  const region=how==='prepend'||how==='append'?place:place.parentElement;
  if(!region||region.querySelector(':scope > .pp6'))return;
  const bar=document.createElement('div');bar.className='pp6'+(name?' pp6-'+name:'');
  for(const [label,v,max,n] of fresh){
   const pair=document.createElement('span'),a=document.createElement('span'),b=document.createElement('strong');
   pair.className='pp6-data';a.className='pp6-key';a.textContent=label;
   if(max>0&&n!=null&&n>=0&&n<=max&&C.cell)b.innerHTML=C.cell(n,max,{label,text:String(v)});
   else b.textContent=v;
   pair.title=label+' '+v;pair.append(a,b);bar.append(pair);
  }
  place[how](bar);
 }
 function refresh(){
  if(modes.has(ov))return;
  modes.add(ov);

  ov.addEventListener('change',()=>popup(ov));
  ov.addEventListener('click',e=>{if(e.target.closest('button'))popup(ov)});
 }
 if(ov.id==='drawer'){
  const block=q('.rw-sheet section'),name=val(q('.rw-person h2'));
  if(!block||!name)return;
  const ps=Array.isArray(d.squad)?d.squad:[],id=Y.state?.player?.id;
  const matches=ps.filter(p=>p?.name===name&&(id==null||String(p.id)===String(id)));
  if(matches.length!==1)return;
  const p=matches[0],a=num(p.apps),g=num(p.goals),h=num(p.assists),pts=g!=null&&h!=null?g+h:null;
  const peers=ps.filter(v=>num(v?.apps)>0&&num(v?.goals)!=null&&num(v?.assists)!=null);
  const rank=a>0&&pts!=null&&peers.length?1+peers.filter(v=>+v.goals + +v.assists>pts).length:null;
  put(block.querySelector('.rw-kpi')||block.querySelector('h3'),[
    stat('골 관여',pts,'개'),stat('경기당',pts!=null&&a>0?pts/a:null,'개',null,2),
    stat('팀 내 관여',rank,'위'),stat('비교 선수',rank?peers.length:null,'명')
  ],'after','roster');
 }else if(ov.id==='ys2'){
  const home=q('.ys2-home');if(!home||q('.ys2-veil'))return;
  model=model||ov._pp6Home;ov._pp6Home=null;
  const slots=all('.ys2-homecards .ys2-tilewrap'),list=Array.isArray(model?.home)?model.home:null;
  const available=list?.filter(i=>i.canBuy).length,owned=list?.filter(i=>i.own).length;
  put(home.querySelector('.ys2-feature'),[
   stat('단품 추천',list?.length??slots.length,'개'),stat('보유 중',owned,'개',list?.length),
   stat('지금 구매 가능',available,'개',list?.length), stat('찜 목록',model?.wishCount,'개'),
   stat('개별 장착',model?.overrides?.length,'개'),!list&&['상점 검색','/ 키']
  ],'before','store');
 }else if(ov.matches('.ht-ov')){
  const pitch=all('.ht-pitch .ht-pk[data-ht-man]'),rs=nums(pitch.map(p=>num(val(p.querySelector('.ht-r'))))).filter(n=>n>0&&n<=10);
  const cond=nums(pitch.map(p=>num(p.querySelector('.hti-cd')?.title?.match(/(\d{1,3})%/)?.[1]))).filter(n=>n>=0&&n<=100);
  const fields=all('.ht-sb[data-stat]'),dif=[];
  for(const [metric,label,k,unit] of [['TotalPossession','점유 차',0,'%p'],['PassCompletionPercentage','패스 성공 차',0,'%p'],['TotalShots','슈팅 차',0,'회']]){
   const row=fields.find(r=>r.dataset.stat===metric),ab=Array.from(row?.querySelectorAll(':scope>b')||[],e=>num(val(e).replace('%','')));
   if(ab.length===2&&ab.every(n=>n!=null))dif.push(stat(label,Math.abs(ab[0]-ab[1]),unit,null,k));
  }
  put(q('.ht-scroll'),[
    stat('배치도 평점',mean(rs),'',10,2),stat('7.0 이상',rs.length?rs.filter(n=>n>=7).length:null,'명',rs.length),
    stat('평균 체력',mean(cond),'%',100),stat('70% 미만',cond.length?cond.filter(n=>n<70).length:null,'명',cond.length),...dif
  ],'prepend','match');
 }else if(ov.matches('.mon-ov')){
  const table=all('.mon-table').find(x=>val(x.tHead).includes('평점')&&val(x.tHead).includes('도움'));
  if(!table)return;
  const rows=Array.from(table.tBodies[0]?.rows||[]);
  const col=i=>nums(rows.map(r=>num(val(r.cells[i]).replace('분',''))));
  const rates=col(4).filter(r=>r>0&&r<=10),total=i=>rows.length&&col(i).length===rows.length?sum(col(i)):null;
  put(q('.mon-scroll'),[
    stat('평점 표 기준',rates.length||null,'명'),stat('평균 평점',mean(rates),'',10,2),stat('출전 합계',total(1),'분'),stat('득점',total(2),'골'),stat('도움',total(3),'개')
  ],'prepend','month');
 }else if(ov.id==='yr71'){
  const rows=all('.yr-grid[data-year]').map(e=>Array.from(e.children,e=>num(val(e))).slice(4,7)).filter(a=>a.length===3&&a.every(n=>n!=null));
  const t=i=>rows.length?sum(rows.map(r=>r[i])):null;
  put(q('.yr-body section'),[
    stat('세 항목 확인',rows.length,'시즌'),stat('합산 출전',t(0),'경기'),stat('득점',t(1),'골'),stat('도움',t(2),'개'),
    rows.length>1&&stat('출전 최다',Math.max(...rows.map(r=>r[0])),'경기')
  ],'after','years');refresh();
 }else if(ov.matches('.sr-ov')){
  const data=all('.srv-final>div'),metric=s=>val(data.find(e=>val(e.querySelector('span'))===s)?.querySelector('b'));
  const wdl=metric('승-무-패').match(/^(\d+)[–-](\d+)[–-](\d+)$/),goals=metric('득실').match(/^(\d+):(\d+)$/);
  if(!wdl)return;
  const n=sum(wdl.slice(1).map(Number));if(!n)return;
  put(q('.srv-hero'),[stat('전적 기준',n,'경기'),stat('승률',rate(+wdl[1],n),'%',100),
    stat('무패',+wdl[1]+ +wdl[2],'경기',n),goals&&stat('득실차',+goals[1]- +goals[2],'골'),
    goals&&stat('경기당 득점',+goals[1]/n,'골',null,2),goals&&stat('경기당 실점',+goals[2]/n,'골',null,2)
  ],'after','review');
 }else if(ov.matches('.yc-ov')){
  const stats=nums(all('.yc-st>span>b').map(e=>num(val(e))));
  if(!stats.length)return;
  put(q('.yc-note'),[stat('카드 평균',mean(stats),'',null,1),stat('최고',Math.max(...stats)),stat('최저',Math.min(...stats))],'after','album');
 }else if(ov.matches('.celebrate')){
  const a=d.achievements;
  put(q('.cb-go'),[stat('시즌 달성',known(a?.earned),'개'),stat('달성 임박',known(a?.near),'개'),stat('분류',known(a?.categories),'개')],'before','award');
 }else if(ov.matches('.st-ov')){
  const target=q('#y5Prefs')||q('.sv-home');
  put(target,[stat('설정 분류',all('.sv-nav button').length||null,'개'),stat('고정 화면',known(Y.loadJson?.('yagobi.pins',['now','youth','scout'])),'개',8),['항목 검색','Ctrl+F'],['화면 찾기','Ctrl+K']],'before','settings');
 }else if(ov.matches('.yf-ov')){
  put(q('.yf-list'),[stat('명단',known(d.squad),'명'),stat('다가올 일정',known(d.next?.filter?.(g=>g?.opp&&(!g.date||!d.gameDate||g.date>=String(d.gameDate).slice(0,10)))),'경기'),['초성','ㅅㅈㄷㅇㅌ'],['날짜','월.일']],'before','find');
 }else if(ov.matches('.kh-ov')){
  put(q('.kh-body'),[stat('분류',all('.kh-body h4').length||null,'개'),stat('바로가기',all('.kh-row').length||null,'개'),['화면 찾기','Ctrl+K']],'prepend','keys');
 }else if(ov.matches('.hp-ov')){
  const list=q('.hp-list');
  if(!list)return;
  put(list,[stat('분류',all('[data-hpcat]:not([data-hpcat="all"])').length||null,'개'),stat('표시된 질문',all('.hp-it').length,'개'),['원하는 답 찾기','위에서 검색']],'prepend','faq');
  if(!modes.has(ov)){modes.add(ov);ov.addEventListener('input',()=>popup(ov));ov.addEventListener('click',e=>{if(e.target.closest('[data-hpcat]'))popup(ov)})}
 }else if(ov.matches('.diag-ov')&&q('#bkSave')){
  put(q('.bk-auto')||q('.diag-steps'),[stat('백업·복원 안내',all('.diag-steps>li').length,'개'),['사진','선택 포함'],['FM 세이브','별도 보관']]);
 }else if(ov.matches('.fb-pop')){
  const n=q('textarea')?.maxLength;
  put(q('textarea'),[stat('설명 한도',n>0?n:null,'자'),['전송','직접 첨부']],'before','feedback');
 }else if(ov.matches('.pn-ov')){
  put(q('.pn-body'),[stat('변경 내역',all('.pn-tab').length||null,'분류'),stat('설정 선택',all('.pn-askr').length||null,'건')],'prepend','patch');
 }else if(ov.id==='ypo'){
  const title=q('.ypo-title small'),base=q('[data-ypo-fmt="base"]')?.title;
  if(title&&!title.querySelector('.pp6-note')&&base){
   const note=document.createElement('span');note.className='pp6-note';note.textContent=' · 원본 '+base;title.append(note);
  }
  refresh();
 }else if(ov.id==='thqPop'){
  const label=q(':scope>b');if(label&&!label.querySelector('.pp6-note')){
   const count=document.createElement('span');count.className='pp6-note';count.textContent=' · 빠른 선택 '+all('button:not(.all)').length+'개';label.append(count);
  }
 }else if(ov.matches('.pm-dialog')){
  const row=q('.pm-post-st>div:last-child'), games=num(val(row?.querySelector('b'))),cap=row?.querySelector('small');
  const wins=num(val(cap).match(/(\d+)승/)?.[1]);
  if(games>0&&wins!=null&&wins<=games&&!q('.pp6-note')){
   const tag=document.createElement('span');tag.className='pp6-note';tag.textContent=' · '+show(rate(wins,games),'%');cap.append(tag);
  }
 }
 }catch(_){}
}
C.popup=ov=>{if(ov?.querySelectorAll)C.badges(ov);popup(ov)};
for(const p of document.querySelectorAll('#drawer,#yr71,#ys2,#thqPop,#ypo,.ht-ov,.yf-ov,.tw-ov,.diag-ov,.pn-ov,.fb-pop,.celebrate,.pm-dialog'))if(!p.hidden&&p.offsetWidth)popup(p);
})(window.YG);
