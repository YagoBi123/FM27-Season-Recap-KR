/* Additional editorial views, fetched only when one of these editions is active. */
(function (Y){
'use strict';
const esc=x=>Y.esc(String(x??'—')), list=a=>Array.isArray(a)?a.filter(Boolean):[];
const num=x=>x!=null&&x!==''&&Number.isFinite(+x)?+x:null;
const edition=()=>document.documentElement.dataset.y7skin;
const active=()=>['team-rank','sport-press'].includes(edition());
const ap=p=>p.apps>0&&num(p.goals)!=null&&num(p.assists)!=null?+p.goals+(+p.assists):null;
const metric=(p,k)=>k==='ap'?ap(p):p.apps>0&&num(p[k])!=null&&(k!=='rating'||p.rating>0&&p.rating<=10)?+p[k]:null;
function rank(players,k='ap'){
 const all=players.map(p=>metric(p,k)).filter(x=>x!==null).sort((a,b)=>a-b);
 function of(p){
  const v=metric(p,k),i=all.indexOf(v);
  if(i<0||all.length<2)return null;
  return Math.round((i+all.lastIndexOf(v))*50/(all.length-1));
 }
 return {n:all.length,of};
}
function scale(v,label){
 return v==null?'<span title="비교하려면 출전 기록이 있는 선수가 두 명 이상 필요해요">—</span>':
 '<span class="ed-percent" title="'+esc(label)+' · 팀 내 백분위 '+v+'"><i style="--mark:'+v+'%"></i><b>'+v+'</b></span>';
}
function profile(p,ps){
 if(!active())return '';
 if(edition()==='sport-press'){
 const total=ap(p);
 return '<div class="ed-quote">'+esc(p.name)+'<strong>'+esc(p.apps!=null?p.apps+'경기 출전':'출전 대기')+(total!=null?' · 공격 포인트 '+total+'개':'')+'</strong></div>';
 }
 return '<div class="ed-bars"><h4>팀 내 백분위</h4>'+[['분','minutes'],['선발','starts'],['득점','goals'],['도움','assists'],['공격 P','ap'],['평점','rating']].map(([s,k])=>{
 const r=rank(ps,k);
 return '<div><span>'+s+'</span><b>'+esc(metric(p,k))+'</b>'+scale(r.of(p),s+' · 출전 선수 '+r.n+'명')+'</div>'
 }).join('')+'<small>0–100 · 지표별 출전 선수 기준, 동률은 중간 순위</small></div>';
}
function home(d,ps){
 if(!active())return '';
 const f=list(d.next).find(g=>g.opp&&(!d.gameDate||!g.date||g.date>=d.gameDate)),t=list(d.table),me=t.find(x=>x.mine||x.team===d.club),lead=t.find(x=>x.pos===1),up=t.filter(x=>x.zone==='up').at(-1);
 const rest=d.status?.remaining,gap=me&&up&&me.points!=null&&up.points!=null&&up.pos<me.pos?up.points-me.points:null;
 const title=(gap!=null&&gap>0?'자동 승격까지 '+gap+'점 차':me?.pos===1?'선두를 지키는 '+d.club:me?.pos&&lead?.points!=null&&me?.points!=null?'선두와 '+(lead.points-me.points)+'점 차':d.club)+(rest!=null?' · '+rest+'경기 남았어요':'');
 const text=f?[f.date,f.home===true?'홈':f.home===false?'원정':'',f.opp+'전',f.comp].filter(Boolean).join(' · '):d.seasonComplete?'시즌을 마쳤어요. 결산에서 기록을 확인하세요.':'다음 일정이 확정되면 상대를 비교해요.';
 if(edition()==='sport-press')return '<section class="ed-story"><small>'+esc(d.division)+'　/　'+esc(d.season)+'</small><h2>'+esc(title)+'</h2><p>'+esc(text)+'</p><button data-jump="'+(f?'game':'lobby')+'">'+(f?'경기 준비':'기록 홈')+' ↗</button></section>';
 const r=rank(ps);
 const players=ps.filter(p=>ap(p)!=null).sort((a,b)=>ap(b)-ap(a)||b.apps-a.apps);
 const row=a=>a.map(x=>'<span>'+x+'</span>').join('');
 return '<section class="ed-story"><h2>'+esc(title)+'</h2><p>'+esc(text)+'</p></section><section class="ed-ranks"><h3>공격 포인트 상위 '+Math.min(8,players.length)+'명 <small>출전 선수 '+r.n+'명 기준</small></h3><div>'+row(['번호','이름','골','도움','합계','팀 내 백분위'])+'</div>'+
 (players.slice(0,8).map(p=>'<button data-pick="'+esc(p.id||p.name)+'">'+row([esc(p.number),esc(p.name),esc(p.goals),esc(p.assists),ap(p),scale(r.of(p),'공격 포인트')])+'</button>').join('')||'<p>경기 후 골과 도움을 기록하면 이곳에 순위가 보여요.</p>')+
 '<small>0–100 · 동률은 같은 값, 공동 순위의 중간값을 써요.</small></section>';
}
function mast(){
 const prev=document.getElementById('sportHead');
 if(document.documentElement.dataset.uiskin!=='sport-press'&&edition()!=='sport-press'){prev?.remove();return}
 if(prev)return;
 const el=document.createElement('div');el.id='sportHead';el.textContent='야고비 축구일보';
 document.querySelector('header.top')?.prepend(el);
}
window.addEventListener('yagobi:uiskin',mast);
mast();
Y.mods.edition={active,home,profile,rank,scale,mast};
})(window.YG);
