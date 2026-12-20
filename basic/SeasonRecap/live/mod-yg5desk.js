(function (Y) {
'use strict';
if(!Y?.mods||Y.mods.yg5desk)return;
const S=Y.state,LIST='squad@list',esc=x=>Y.esc(x??'—');
const rows=a=>Array.isArray(a)?a.filter(Boolean):[];
const num=x=>x==null||x===''||!Number.isFinite(+x)?null:+x;
const fmt=x=>num(x)===null?'—':Number(x).toLocaleString('ko-KR');
const gap=(a,b)=>a&&b?Math.round((Date.parse(a)-Date.parse(b))/86400000):NaN;
const md=s=>String(s||'—').slice(5,10).replace('-','.')||'—';
const points=p=>(num(p.goals)||0)+(num(p.assists)||0);
const btn=(k,v,t='')=>'<button type="button" '+k+(t?' title="'+esc(t)+'"':'')+'>'+v+'</button>';
const go=(k,v)=>btn('data-jump="'+k+'"',esc(v)+' <span aria-hidden="true">↗</span>');
const spans=a=>a.map(x=>'<span>'+x+'</span>').join('');
const cell=(...a)=>'<div class="yd-row">'+spans(a)+'</div>';
const empty=t=>'<div class="yd-empty">'+t+'</div>';
const pair=(s,v)=>cell(esc(s),'<b>'+esc(v)+'</b>');
const form=f=>'<span class="yd-form">'+(String(f||'').toUpperCase().match(/[WDL]/g)||[]).slice(-5).map(x=>'<i data-res="'+x+'">'+({W:'승',D:'무',L:'패'})[x]+'</i>').join('')+'</span>';
const bar=(v,m)=>'<span class="yd-track"><i style="width:'+Math.max(0,Math.min(100,m>0?100*v/m:0))+'%"></i></span>';
const tile=(k,v)=>'<div class="yd-num"><span>'+esc(k)+'</span><strong>'+esc(v)+'</strong></div>';
function box(c,n,t,a,h) {
return '<section class="y5-panel yd-'+c+'"><div class="y5-head"><i>'+String(n).padStart(2,'0')+'</i><strong>'+esc(t)+'</strong><div>'+(a||'')+'</div></div><div class="yd-body">'+h+'</div></section>';
}
function plot(a,reverse=false) {
if(a.length<2)return empty('두 경기부터 그래프가 보여요.');
const vals=a.map(x=>+x.val),min=Math.min(...vals),max=Math.max(...vals);
const pts=a.map((x,i)=>[+(5+390*i/(a.length-1)).toFixed(1),+(max===min?41:10+62*(reverse?x.val-min:max-x.val)/(max-min)).toFixed(1)]);
return '<svg class="y5-chart" viewBox="0 0 400 82" preserveAspectRatio="none" role="img" aria-label="'+esc(a.map(x=>x.label+' '+x.val).join(', '))+'">'+
'<path d="M4 10H396 M4 41H396 M4 72H396" stroke="var(--y5-line)" stroke-dasharray="4 4"/>'+
'<polygon points="5,81 '+pts.join(' ')+' 395,81" fill="currentColor" opacity=".12"/>'+
'<polyline points="'+pts.join(' ')+'" stroke="currentColor" stroke-width="2.4" vector-effect="non-scaling-stroke" fill="none"/>'+
pts.map(([x,y],i)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(i===pts.length-1?4.3:3.3)+'" fill="var(--y5-card)" stroke="currentColor" stroke-width="2"><title>'+esc(a[i].label+' · '+a[i].val)+'</title></circle>').join('')+'</svg>'+
'<div class="yd-axis">'+a.map(x=>'<span title="'+esc(x.label)+'">'+esc(x.val)+'</span>').join('')+'</div>';
}
const id=p=>String(p.id||p.name), player=p=>btn('data-pick="'+esc(id(p))+'"',esc(p.name),p.name+' 프로필');
function leaders(ps) {
return cell('선수','골','도움','공격 포인트')+ps.slice().sort((a,b)=>points(b)-points(a)).slice(0,5).map(p=>
cell(player(p),fmt(p.goals),fmt(p.assists),'<b>'+points(p)+'</b>')).join('');
}
function today(d,ps,live){
Y.mods.yg5desk.fx='';
const v=document.documentElement.dataset.y7skin==='yagobi-seven',pre=shell.beforeLeague(d),ts=pre?[]:rows(d.table?.length?d.table:d._tableShow),find=t=>ts.find(x=>x.team===t),s=d.status||{},m=ts.find(x=>x.mine)||find(d.club)||(pre?{}:s),p=m.pos||m.position,
date=d.gameDate,fs=rows(d.next).filter(x=>x.opp&&(!date||!x.date||x.date>=date.slice(0,10))),g=fs[0],o=find(g?.opp),days=gap(g?.date,date),how=f=>f.home==null?'미정':f.home?'홈':'원정',
up=ts.filter(x=>x.zone==='up').at(-1),r=up&&up.pos<p?up:ts.find(x=>x.pos==p-1),delta=r&&num(r.points)!=null&&num(m.points)!=null?r.points-m.points:null,
past=a=>rows(a).filter(x=>x.date&&(!date||x.date<=date)&&!x.replay&&!x.multi&&num(x.gf)!=null&&num(x.ga)!=null).sort((a,b)=>String(b.date).localeCompare(String(a.date))),prev=past(g?.meetings)[0],
join=(a,f)=>a.map(f).join(''),short=(a,f)=>join(a.slice(0,5),f),
team=(t,n)=>'<div><b>'+(t===d.club&&!d.hasCrest?'':Y.teamLogo?.(d,t,'yd-logo')||'')+(v?'<i class=shield></i>':'')+esc(t)+'</b><span>' +((n?.pos||n?.position)?fmt(n.pos||n.position)+'위 · '+fmt(n.points)+'점':'')+'</span>'+form(n?.form)+'</div>',
last=prev?'직전 맞대결 '+md(prev.date)+' '+how(prev)+' '+prev.gf+' − '+prev.ga:'',
h=g?'<div class="yd-vs" style="--opp:'+(/^#[a-f0-9]{6}$/i.test(g.color||o?.color)?g.color||o.color:'#4279ce')+'">' +team(d.club,m)+'<div><strong>'+(days>0?'D−'+days:days===0?'오늘':'VS')+'</strong><span>'+esc(md(g.date))+' · '+how(g)+'</span></div>'+team(g.opp,o)+'</div>':'',
title=delta>=0&&delta!=null?(r===up?'자동 승격권':fmt(r.pos)+'위')+'까지 승점 '+delta+'점 차예요':g?.comp||'다음 경기',
track=rows(d.chart?.rounds).filter(x=>!pre&&x.pos>0).slice(-10),graph=k=>plot(track.map(x=>({label:x.round+'R',val:x[k]})),k==='pos'),
zone=t=>'<i class="z'+(['champion','up','playoff','down','europe','europe2','europe3'].includes(t?.zone)?t.zone:'')+'"></i>',
fx=short(fs,f=>cell(esc(md(f.date)),btn('data-fx="'+esc([f.date,f.opp,f.home,f.comp].join('|'))+'"',esc(f.opp)+' ↗'),how(f),find(f.opp)?zone(find(f.opp))+fmt(find(f.opp).pos)+'위':'—')),
formOk=ts.filter(t=>/[WDL]/i.test(String(t.form||''))).length>=Math.min(3,ts.length),
    rank=join(ts,t=>'<div class="yd-standing'+(t===m?' yd-mine':'')+'">'+spans([zone(t)+fmt(t.pos),esc(t.team),formOk?form(t.form):'',fmt(t.won),fmt(t.drawn),fmt(t.lost),shell.goalDiff(t,fmt),'<b>'+fmt(t.points)+'</b>'])+'</div>'),
news=join(rows(d.news).filter(x=>x.title).slice(0,3),x=>pair(x.kicker||'기사',x.title)),
recent=short(past(d.recent).filter(x=>x.opp),x=>'<div class="yd-result">'+form(x.res)+spans([esc(md(x.date))])+'<b>'+esc(x.opp)+'</b><strong>'+fmt(x.gf)+' − '+fmt(x.ga)+'</strong></div>'),
avg=(t,k)=>num(t?.[k])!=null&&t.played>0?(t[k]/t.played).toFixed(2):null,
cmp=join(['gf','ga','points','won'],(k,i)=>{let a=avg(m,k),b=avg(o,k);if(i===3&&a&&b){a=Math.round(a*100);b=Math.round(b*100)}return a!=null&&b!=null?cell(a,['경기당 득점','경기당 실점','경기당 승점','승률 (%)'][i]+bar(+a,+a+ +b),b):''}),
hurt=ps.filter(x=>x.injured),odd=ps.filter(x=>!x.loanedIn&&x.contract&&!Y.activeContract(d,x)).length,until=ps.filter(x=>!x.loanedIn&&x.contract&&Y.activeContract(d,x)&&gap(x.contract,date)<=183).length,
info=(ps.length?pair('부상 '+hurt.length+'명',hurt.map(x=>x.name).join(' · ' )||'없음')+pair('6개월 내 계약 만료',until+'명')+(odd?pair('만료일 확인 필요',odd+'명'):''):'')+(d.market?.wageLeft?pair('주급 여유',d.market.wageLeft):''),
grade=short(ps.filter(x=>x.rating>0&&x.rating<=10&&x.apps>0).sort((a,b)=>b.rating-a.rating),x=>cell(player(x),fmt(x.apps)+'경기','<b>'+Number(x.rating).toFixed(2)+'</b>')),
z=track[0]?.pos-track.at(-1)?.pos,line=track.length?track[0].round+' – '+track.at(-1).round+'R':'',
b=(c,t,a,x)=>x?box(c,(['alerts','fx','league','race','trend','leaders','paper','pace','results','grade'].indexOf(c)+2),t,a,x):'';
return box('next y5-hero',1,v?title:g?.comp||'다음 경기',go('game',live?'라이브':'경기 준비'),h?'<small>'+esc([v?g.comp:'',last].filter(Boolean).join('　·　'))+'</small>'+h:empty('다음 대진을 기다려요.'))+
'<div class="yd-kpis">'+join([['순위',p?p+'위':'—'],['승점',fmt(m.points)],['경기당 승점',avg(m,'points')||'—'],['승 · 무 · 패',[m.won,m.drawn,m.lost].map(fmt).join(' · ')],['득점 · 실점',fmt(m.gf??m.goalsFor)+' · '+fmt(m.ga??m.goalsAgainst)],['남은 경기',fmt(s.remaining)],...v?[]:[['경기',fmt(m.played)],['득실차',fmt(num(m.gf??m.goalsFor)!=null&&num(m.ga??m.goalsAgainst)!=null?(m.gf??m.goalsFor)-(m.ga??m.goalsAgainst):m.gd)]]],x=>tile(...x))+'</div>'+
box('league',4,'리그 순위',esc(d.division||'')+' '+btn('data-source','홈 상세'),rank?'<div class="yd-standing yd-label">'+spans(['순위','구단',formOk?'최근':'','승','무','패','득실','승점'])+'</div>'+rank:empty('개막 전이에요.'))+
b('race',g?.opp+'전 미리 보기','우리 팀 · 상대',cmp)+b('fx','다음 일정',go('matches','전체 일정'),fx)+b('leaders','공격 포인트',go(LIST,'명단'),ps.length?leaders(ps):'')+
b('alerts','오늘 확인할 일',go('desk@alert','계약 보기')+(d.seasonComplete&&!live?go('nsp','보강 계획'):''),info)+b('trend','순위 흐름',esc(line)+(z?' · '+(z>0?'▲':'▼')+Math.abs(z):''),track.length>1?graph('pos'):'')+b('paper','구단 소식',go('story','신문 읽기'),news)+
b('results','최근 결과','우리 팀 먼저',recent)+(v?b('pace','누적 승점',esc(line),track.length>1&&track.every(x=>num(x.points)!=null)?graph('points'):'')+b('grade','평점 상위','출전 · 평점',grade):'')
}
let showTeam,pending=false,order='apps';
function squad(d,ps){
if(showTeam)return showTeam.draw(root,d,ps,choice,order);
if(!pending){
pending=true;
const loaded=()=>{
pending=false;
if(Y.mods.yg5roster)showTeam=Y.mods.yg5roster({rows,num,points,md,fmt,plot,cell,bar,id,esc,box,btn,empty,pair,tile,go,leaders,redraw,pick:v=>choice=v,sort:v=>order=v});
if(root&&key===LIST) {
if(!showTeam)detail=true;
redraw();
}
};
Y.loadMod('yg5roster',loaded,loaded);
}
return empty('명단을 여는 중…');
}
let root,host,key,choice,scope,markup,detail=false;
const memory=new Map(), listSel='.yd-roster .yd-body,.yd-league .yd-body';
const $=s=>root.querySelector(s);
function off(){
if(root){
const list=$(listSel);
if(list)memory.set(key,list.scrollTop);
root.remove();
}
host?.classList.remove('yd-under'); root=host=markup=key=null; detail=false;
}
const shell=Y.mods.yg5,redraw=()=>draw(shell.route());
function clicked(e){
const b=e.target.closest('button');if(!b)return;
const a=b.dataset;
if(a.fx){Y.mods.yg5desk.fx=a.fx;shell.go('matches');}
else if(a.jump) {
if(a.jump==='nsp') S.nspOpenPlan=true;
shell.go(a.jump);
}
else if(a.pick&&key==='now'){
choice=a.pick; memory.delete(LIST); shell.go(LIST);
} else if('source' in a){
if (!detail) host.y5Open?.();
detail=!detail;redraw();
$('[data-source]')?.focus({preventScroll:true});window.scrollTo(0,0);
} else showTeam?.click(root,b,a,e.target);
}
function draw(r) {
const d=S.data;
if(!r.host||!['now',LIST].includes(r.key)||!d?.club)return off();
const stamp=JSON.stringify([d.club,d.season,d.career]);
if(stamp!==scope){off();scope=stamp;Y.mods.yg5desk.fx='';choice=null;order='apps';memory.clear();}
if(host!==r.host||key!==r.key||!root?.isConnected){
off();key=r.key;host=r.host;root=document.createElement('div');root.id='y5Desk';
root.onclick=clicked;host.before(root);
}
if(key===LIST && S.squad?.openContractList) {
delete S.squad.openContractList;
detail=true;
}
const ps=rows(d.squad).filter(x=>x.name);
const html=detail?btn('data-source','← 요약으로 돌아가기'):key==='now'?today(d,ps,r.live):squad(d,ps);
if(markup!==html){
const y=$(listSel)?.scrollTop??memory.get(key)??0;
memory.set(key,y);
root.className=detail?'yd-detail':key==='now'?'yd-home':'yd-team';
root.style.setProperty('--yd-club',/^#[a-f0-9]{6}$/i.test(d.color)?d.color:'var(--y5-accent)');
root.innerHTML=markup=html;
const list=$(listSel);if(list){
list.scrollTop=y;
if(key===LIST&&choice&&!y)showTeam?.reveal(root);
}
}
host.classList.toggle('yd-under',!detail);
}
Y.mods.yg5desk={draw,off};
})(window.YG);