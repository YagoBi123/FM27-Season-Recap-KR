(()=>{
'use strict'
const Y=window.YG,S=Y.state,R=Y.mods.rooms,H=document.documentElement,M=document.getElementById('main'),C=M.parentNode,E=Y.esc
// Keep the original paper width. CSS anchors track the view even when its header changes.
let box,prev,key,html,frame
function show(on){
 if(on!=H.classList.contains('ysdOn')){
  if(box)box.hidden=!on
  H.classList.toggle('ysdOn',on)
  Y.mods.office?.stand()
 }
}
function paint(){
 frame=0
 let d=S.data,r=R.currentRoom(),t=R.curKey(),v=M.querySelector('.view.on'),m=d?.liveMatch?.match
 if(!d?.club||S.noClub||!r||!R.on()||!v||/^(office|lab|review|@report)$/.test(t)||v.id=='view-review'||(t=='game'&&m?.live&&!m.done)||document.body.matches('.vw-wide,.vw-live,.reportmode')||H.dataset.uiskin=='pixel-town')return show(false)
 let w=C.clientWidth*parseFloat(getComputedStyle(H).getPropertyValue('--ysd-share'))/100
 if(!w)document.getElementById('v6s-v6-base')?.addEventListener('load',update,{once:true})
 if(!(w>=251))return show(false)
 let a=sections(d,r,t)
 if(a.length<2)return show(false)
 let s=a.slice(0,5).map(([n,k,l])=>'<button type="button" data-ysd="'+E(k)+'"><strong>'+E(n)+'</strong>'+l.map(([x,y])=>'<span><span>'+E(x)+'</span><b>'+E(y)+'</b></span>').join('')+'</button>').join('')
 if(!box){
  box=document.createElement('aside')
  box.id='ysd'
  box.setAttribute('aria-label','더 살펴보기')
  box.onclick=e=>{let k=e.target.closest('button')?.dataset.ysd;if(k)Y.navGo(k)}
  M.after(box)
 }
 if(s===html&&H.classList.contains('ysdOn')&&w==box.w&&!box.fit)return
 if(s!==html){box.innerHTML=s;html=s}
 box.style.removeProperty('--ysd-pad')
 box.w=w
 box.fit=false
 H.style.setProperty('--ysd-h',w/2+'px')
 let cards=[...box.children]
 for(let c of cards)c.hidden=false
 show(true)
 let z=+document.body.style.zoom||1,top=box.getBoundingClientRect().top
 if(!CSS.supports('top:anchor(top)')){
  let c=C.getBoundingClientRect(),b=v.getBoundingClientRect()
  box.style.left=(b.right-c.left)/z+11+'px'
  box.style.top=(b.top-c.top)/z+'px'
  top=b.top
 }
 // Read all heights together, then fit whole cards in priority order.
 let foot=document.getElementById('fxfoot'),screen=(innerHeight-scrollY-top)/z
 // cc-space can add 72px below the sticky shortcut bar after the room paints.
 if(foot?.offsetHeight)screen-=foot.offsetHeight+72
 let limit=Math.max((M.getBoundingClientRect().bottom-top)/z,screen)
 let sizes=cards.map(c=>c.getBoundingClientRect().height/z),used=-11,rows=0,n=0
 cards.forEach((c,i)=>{
  if(used+11+sizes[i]>limit)c.hidden=true
  else{used+=sizes[i]+11;rows+=a[i][2].length;n++}
 })
 if(n<2)return show(false)
 let reserve=document.getElementById('v6sub')?.style.display===''?64:24
 let pad=Math.min(16,7+Math.floor((screen-used-reserve)/(2*rows)))
 if(pad>7)box.style.setProperty('--ysd-pad',pad+'px')
 if(H.classList.contains('ysdPhone'))Y.mods.office?.stand()
}
function update(force){
 let t=R.curKey()+'|'+R.currentRoom()+'|'+document.getElementById('v6sub')?.style.display+'|'+!!S.noClub+'|'+R.on()+'|'+document.body.matches('.vw-wide,.vw-live,.reportmode')
 if(!force&&key===t&&prev===S.data)return
 if(box&&(force||key!==t))box.fit=true
 prev=S.data
 key=t
 if(!frame)frame=requestAnimationFrame(paint)
}
Y.mods.side=update
for(let k of ['resize','yagobi:ownready','yagobi:uiskin'])addEventListener(k,update)
// Room changes arrive from rooms.draw after both tab rows are ready.
if(document.fonts.status=='loading')document.fonts.ready.then(()=>update(true))
update()
function sections(d,r,t){
 const out=[],list=x=>Array.isArray(x)?x.filter(Boolean):[],
 home=r=='today',buy=r=='buy',sq=r=='squad',rec=r=='rec',match=r=='match',data=r=='data',play=r=='play',
 m=d.market||{},f=d.fans||{},lv=d.level||{},w=d.records||{},s=d.status||{},
 squad='squad@now',records='records',deals='desk@alert',room='trophy@room',wiki=t=='trophy@wiki',
 desc=(l,k)=>list(l).sort((x,y)=>y[k]-x[k]),minutes=p=>p.minutes.toLocaleString()+'분',
 recent=l=>list(l).sort((x,y)=>String(y.date||'').localeCompare(x.date||'')),
 top=(k,fmt,l=d.squad)=>list(l).filter(p=>p[k]>0).sort((x,y)=>y[k]-x[k]).map(p=>[p.name,typeof fmt=='string'?p[k]+fmt:fmt(p)])
 function add(title,key,rows){
  rows=rows.filter(([x,y])=>x&&y).slice(0,5)
  if(t!=key&&rows.length)out.push([title,key,rows])
 }
 if(match){
  const l=list(d.table),i=l.findIndex(p=>p.mine),n=list(d.next)[0],
  score=p=>p.gf!=null&&p.ga!=null&&p.gf+' – '+p.ga,
  start=Math.max(0,Math.min(i-2,l.length-5))
  if(i>=0&&l[i].played>0)add('리그 순위','comps',l.slice(start,start+5).map(p=>[p.team&&p.pos&&p.pos+'위 '+p.team,p.points!=null&&p.points+'점']))
  if(n?.opp&&t!='matches')add(n.opp+' 맞대결','game',recent(n.meetings).map(p=>[p.date,score(p)]))
  if(t!='game'&&t!='analysis')add('최근 경기','matches',recent(d.recent).map(p=>[p.opp,score(p)]))
  add('컵 대회','comps',list(d.cupRuns).map(p=>[p.name,p.status=='winner'?'우승':p.status=='out'?(p.outStage||'')+' 탈락':p.next?.stage]))
 }
 const text=home?[...document.querySelectorAll('#view-now,#v6Next,.side')].map(x=>x.textContent).join(''):'',shown=x=>x&&text.includes(x)
 if(home||match&&t!='game'&&t!='matches')add('부상자',squad,list(d.injuries).filter(p=>!shown(p.player)||p.what&&!shown(p.what)||p.duration&&!shown(p.duration)).map(p=>[p.player,[p.what,p.duration].filter(Boolean).join(' · ')]))
 if(sq||data){
  const x=list(d.months).find(p=>p.current)
  const month=Number(x?.month?.slice?.(5,7))
  add((month?month+'월':'이달')+' 평점 · 2경기 이상',records,top('rating',p=>(+p.rating).toFixed(2),list(x?.players).filter(p=>p.apps>=2&&p.rating<=10)))
 }
 const fee=p=>p.loan?'임대':p.free?'자유 이적':p.fee
 if(buy){
  if(t!='nsp')add('남은 예산','market',[['이적료',t!='scout'&&m.transferBudget],m.wageLeftRaw<0?['주급 초과',m.wageLeft?.replace(/^-/,'')]:['주급 여유',m.wageLeft]])
  if(t!='desk@ledger'){
   const ins=list(m.arrivals)
   if(t=='market'){
    const ids=new Set(ins.map(p=>p.id).filter(Boolean))
    add('영입 선수 출전 시간','squad@mins',top('minutes',minutes,list(d.squad).filter(p=>ids.has(p.id))))
   }else add('최근 이적','market',recent(ins.concat(list(m.departures))).map(p=>[p.player&&(ins.includes(p)?'영입 · ':'방출 · ')+p.player,fee(p)]))
  }
 }
 if(home||sq||buy){
  const seen=home||t==squad?[...document.querySelectorAll(home?'#view-now .hat-i':'#view-squad .rc-l li')].map(e=>e.textContent):[]
  if(!['squad@list','desk@check','scout@cmp'].includes(t))add('1년 내 계약 만료',deals,list(d.squad)
   .filter(p=>!p.loanedIn&&p.contract&&d.gameDate&&p.contract>=d.gameDate&&Date.parse(p.contract)-Date.parse(d.gameDate)<=365*864e5&&!seen.some(x=>x.includes('계약')&&x.includes(p.name)))
   .sort((x,y)=>x.contract.localeCompare(y.contract)||y.minutes-x.minutes).map(p=>[p.name,p.contract]))
  if(home){
   add('약속 기한',squad,list(d.promises).filter(p=>p.ongoing&&p.daysLeft!=null&&!(shown(p.title)&&shown(p.daysLeft+'일 남음')))
    .sort((x,y)=>x.daysLeft-y.daysLeft).map(p=>[[p.target,p.title].filter(Boolean).join(' · '),p.daysLeft<0?'기한 지남':p.daysLeft?p.daysLeft+'일 남음':'오늘']))
   add('이적시장 · 최근 영입','market',[['남은 예산',!shown(m.transferBudget)&&m.transferBudget],...recent(m.arrivals).map(p=>[p.player,fee(p)])])
  }
  if(sq){
   if(t!='squad@list'&&t!='squad@xi')add('출전 시간','squad@mins',top('minutes',minutes).filter(([n])=>!seen.some(x=>x.includes(n))))
   if(t!='squad@mins'){
    const issues=desc(d.issues,'level').map(p=>[p.player,p.text])
    if(t!=squad&&t!='squad@list')for(const p of list(d.squad))if((window.YG.moraleLevel?.(p.morale)??2)<2&&!issues.some(v=>v[0]==p.name))issues.push([p.name,'사기 낮음'])
    add('불만 · 사기',squad,issues)
   }
  }
  if(buy&&t!='market')add('주급 순위',deals,top('wage',p=>p.wageShown!==false&&p.wageText))
  if(!home)add('유소년 유망주','youth',desc(d.youth?.players,'score').map(p=>[p.name,p.age&&p.age+'세'+(p.pos?' · '+p.pos:'')]))
 }
 if(rec&&!['lobby','trophy@year','trophy@eleven',room,'mcard'].includes(t))add('지난 시즌 순위','trophy@year',list(d.careerSeasons).reverse()
  .filter(p=>!p.current&&p.season!=d.season).map(p=>[p.season&&p.club&&p.season+' '+p.club,p.position]))
 if(data&&t!='insights'&&t!='stats'){
  add('팀 득점 순위','squad@xi',top('goals','골'))
  add('팀 도움 순위','squad@xi',top('assists','도움'))
 }
 if(data||rec||match){
  if(t!='matches')add('홈 · 원정 성적',records,[w.home,w.away].map((p,i)=>[i?'원정':'홈',p?.played&&p.won!=null&&p.drawn!=null&&p.lost!=null&&p.won+'승 '+p.drawn+'무 '+p.lost+'패']))
  if(!wiki&&t!=room)add('시즌 기록',records,[['최다 연승',t!='mcard'&&w.longestWin],['최장 무패',w.longestUnbeaten],['무실점',w.cleanSheets]].map(([x,y])=>[x,y&&y+'경기']))
 }
 if(data&&s.played&&s.position&&d.leagueObjective){
  const goal=window.YG.objTarget?.(d.leagueObjective,s.size||d.table?.length,d.table),gap=goal-s.position
  add('리그 목표','now',[[d.leagueObjective,'현재 '+s.position+'위'],[goal&&'목표 '+goal+'위 이내',gap?Math.abs(gap)+'계단 '+(gap>0?'위':'아래'):'목표 순위']])
 }
 if(play)add('진행 중인 목표','ach',list(d.missions).filter(p=>p.state===0).map(p=>[p.name,p.status]))
 if(play||home)add('팬 분위기','fans',[[f.text,f.label],[f.posts?.[0],'팬 한마디']])
 if(play)add('눈앞의 업적','ach',desc(d.achievements?.near,'progress').map(p=>[p.name,p.detail]))
 if(rec||play){
  if(!['lobby','mcard','trophy@year'].includes(t))add('트로피',room,[['감독 통산',d.trophyTotal&&d.trophyTotal+'개'],...list(d.trophyRooms?.[0]?.shelves).sort((x,y)=>y.wins?.length-x.wins?.length).map(p=>[p.name,p.wins?.length&&p.wins.length+'회'])])
  add('감독 레벨','ach',[[lv.title,lv.levelText],['다음 레벨',lv.next]])
  if(!wiki)add('공식 수상',records,recent(d.awards).filter(p=>t!=room&&t!='mcard'||!/감독/.test(p.name)).map(p=>[p.name,p.winner]))
 }
 return out.slice(0,5)
}

})()
