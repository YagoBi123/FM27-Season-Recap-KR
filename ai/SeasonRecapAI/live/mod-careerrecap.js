/* The club book shares the wiki's chronicle, result ledger and player rows. */
(function(){
  'use strict';
  const Y=window.YG, day=v=>String(v||'').slice(0,10), key=s=>s.club+'|'+s.s;
  const esc=v=>Y.esc(String(v??'')).replace(/"/g,'&quot;'), name=n=>Y.cleanName(n||''), year=s=>Y.seasonSortKey(s);
  const compact=s=>String(s).replace(/^(\d{2})(\d{2})(?:\/(?:\d{2})?(\d{2}))?$/,(_,a,b,c)=>b+(c?'/'+c:''));
  const byDay=(a,b)=>a.date<b.date?-1:a.date>b.date?1:0;
  const count=s=>s.w==null?0:+s.w+(+s.dr||0)+(+s.l||0);
  const get=(d,k,def)=>Y.loadJson(Y.careerKey(d,k),def)||def;
  function headline(club,L) {
    const end=L.at(-1), done=L.filter(s=>!s.cur), best=done.filter(s=>s.pos>0&&s.div===end.div);
    if(!end.cur && /경질|dismissed|sacked/i.test(end.outcome))return club+'에서 임기를 마친 시즌';
    if(!end.cur && /강등|relegat/i.test(end.outcome))return club+'의 강등으로 마친 시즌';
    const up=done.filter(s=>/승격|promoted/i.test(s.outcome));
    const titles=done.filter(s=>s.pos===1 || /리그 우승|league champions/i.test(s.outcome));
    const euro=done.find(s=>/유럽.*진출|챔피언스리그 진출|유로파리그 진출/i.test(s.outcome));
    const from=done[0]&&done[0]!==euro&&done[0].pos>0&&done[0].div?done[0].div+' '+done[0].pos+'위에서 ':'';
    if(titles.length>1)return club+'에서 리그 우승 '+titles.length+'번';
    if(euro)return from?from+'유럽까지':club+'에서 이룬 첫 유럽 진출';
    if(up.length&&titles.some(s=>up.includes(s)))return club+'에서 리그 우승과 승격까지';
    if(up.length)return club+'에서 일군 승격 '+up.length+'번';
    if(titles.length)return club+'에서 리그 우승 '+titles.length+'번';
    if(!end.cur&&/잔류|stayed up/i.test(end.outcome))return club+'의 '+end.div+' 잔류';
    if(end.div && best.length>1 && end.pos>0 && !end.cur && best.every(s=>s===end||s.pos>end.pos))
      return club+'에서 최고 순위, '+end.div+' '+end.pos+'위';
    return club+'에서 보낸 '+L.length+'시즌';
  }
  function bands(L) {
    const sizes=new Map(), order=[];
    for(const s of L)if(s.div&&s.teams>1){
      if(!sizes.has(s.div))order.push(s.div);
      sizes.set(s.div,Math.max(sizes.get(s.div)||0,+s.teams));
    }
    const above=new Map(order.map(n=>[n,new Set()]));
    // One country's ladder: the first match wins, so 2부 names come before the 1부 names inside them.
    const LV=[[2,/챔피언[십쉽]|championship|k ?리그 ?2|k league 2|j2|2\. ?(분데스|bundes)|(세리에|serie) ?b|리그 ?(되|2$)|ligue 2|세군다|segunda|(라 ?리가|la ?liga) ?2/i],[3,/리그 ?원|league one|3\. ?(리가|liga)|(세리에|serie) ?c|k3|j3/i],[4,/리그 ?투|league two|(세리에|serie) ?d|k4|레기오날|regionalliga/i],
      [6,/(내셔널 ?리그|national league) ?(북부|남부|노스|사우스|north|south)/i],[5,/^(잉글랜드 |vanarama |바나라마 )?(내셔널 ?리그|national league)$/i],[1,/프리미어 ?리그$|premier league$|라 ?리가|la ?liga|프리메라|분데스리가|bundesliga|(세리에|serie) ?a|리그 ?앙|ligue 1|k ?리그 ?1|k league 1|j1|에레디비시|eredivisie/i]];
    const level=n=>+(/(\d+)\s*부/.exec(n)||[])[1]||(LV.find(q=>q[1].test(n))||[0])[0];
    for(const a of order)for(const b of order)if(level(a)>0&&level(a)<level(b))above.get(b).add(a);
    L.forEach((s,i)=>{
      const p=L[i-1]; if(!p||p.div===s.div||!above.has(s.div)||!above.has(p.div))return;
      if(/승격|promoted/i.test(p.outcome))above.get(p.div).add(s.div);
      if(/강등|relegat/i.test(p.outcome))above.get(s.div).add(p.div);
    });
    const rows=[],seen=new Set();
    function add(n){if(seen.has(n))return;seen.add(n);above.get(n).forEach(add);rows.push(n);}
    order.forEach(add);
    let height=0;
    const offset=new Map(rows.map(n=>{const at=height;height+=sizes.get(n);return [n,at];}));
    const widths=L.map(s=>count(s)||s.pr?.length||Math.max(1,...L.map(count)));
    return {rows,height,offset,widths,width:widths.reduce((a,b)=>a+b,0)};
  }
  function chart(L,mini=false) {
    const {rows,height,offset,width,widths}=bands(L), H=mini?175:Math.max(185,Math.min(360,rows.length*108));
    const tags=!mini&&L.length<7&&L.some(s=>s.outcome&&!s.cur), top=tags?48:12, y=x=>Math.round(top+x*(H-12-top)/Math.max(1,height));
    const rule=rows.map((n,i)=>'<div class="cr-rule" style="top:'+(i?y(offset.get(n)):0)+'px"><span>'+esc(n)+'</span></div>').join('');
    // A small card holds the places of a long career, not every round, and names three of them.
    const few=mini&&L.length>8, peak=few?L.reduce((b,s,i)=>{const v=s.pos>0&&offset.has(s.div)?offset.get(s.div)+ +s.pos:Infinity;return v<b[0]?[v,i]:b;},[Infinity,-1])[1]:-1;
    let last=null;
    const cols=L.map((s,i)=>{
      const n=widths[i], w=n/width*100;
      const known=s.teams>1&&offset.has(s.div), pos=v=>v>0&&(!known||v<=s.teams)?(known?y(offset.get(s.div)+v-.5):H-10):null;
      const end=pos(+s.pos), history=known&&!few?s.pr:null;
      let svg='',prev=null;
      const line=(x1,y1,x2,y2,dash)=>'<line x1="'+x1+'%" y1="'+y1+'" x2="'+x2+'%" y2="'+y2+'" stroke="currentColor" stroke-width="2.8" stroke-linecap="round"'+(dash?' stroke-dasharray="3 6"':'')+'/>';
      if(history?.length)history.forEach((v,j)=>{
        const yy=pos(+v), x=96*(j+1)/Math.max(n,history.length);
        if(yy==null){prev=null;return;}
        if(prev)svg+=line(prev.x,prev.y,x,yy,false);
        else svg+='<circle cx="'+x+'%" cy="'+yy+'" r="2.4" fill="currentColor"/>';
        prev={x,y:yy};
      });
      if(end!=null){
        if(known&&!history?.length&&!(few&&last==null))svg+=line(few?-4:1,last??end,96,end,!few);
        svg+='<circle cx="96%" cy="'+end+'" r="4.6" fill="currentColor"/>';
      }
      last=known?end:null;
      const label=s.s+' · '+(s.div||'리그 미상')+(end==null?'':' '+s.pos+'위')+(s.outcome?' · '+s.outcome:'');
      return '<button type="button" class="cr-col" style="width:'+w+'%" data-cr-year="'+i+'" title="'+esc(label)+'" aria-label="'+esc(label)+'">'+
        '<svg width="100%" height="'+H+'" aria-hidden="true">'+svg+'</svg>'+
        (end!=null&&(!few||i===0||i===peak||i===L.length-1)?'<b style="top:'+(end<27||few&&!i?end+6:end-23)+'px">'+(+s.pos)+'위</b>':'')+
        (tags&&end!=null&&s.outcome&&!s.cur?'<em style="top:'+(end-44)+'px">'+esc(s.outcome)+'</em>':'')+
        '<span>'+esc(L.length>10||mini&&L.length>8?compact(s.s).slice(0,2):L.length>5||w<10?compact(s.s):s.s)+'</span></button>';
    }).join('');
    return '<div class="cr-chart" style="--crh:'+H+'px">'+rule+cols+'</div>';
  }
  function roster(d,L,snaps) {
    const club=L[0].club, data=club===d.club?d:{career:d.career,club,gameDate:d.gameDate};
    const pool=new Map();
    function put(k,n,i,a,g) {
      const r=pool.get(k)||{name:name(n),apps:0,goals:0,by:Array(L.length).fill(null)};
      if(a==null||!Number.isFinite(+a)||r.by[i]!=null)return;
      r.by[i]=+a;r.apps+=+a;r.goals+=+g||0;pool.set(k,r);
    }
    for(const p of Y.lgAll(data)||[])L.forEach((s,i)=>{
      const v=p.rows?.[s.s]; if(v&&!(s.cur&&s.club===d.club))put(p.id!=null?'i'+p.id:name(p.n),p.n,i,v[0],v[1]);
    });
    L.forEach((s,i)=>{
      for(const p of snaps.get(key(s))?.squad||[])put(p.id!=null?'i'+p.id:name(p.name),p.name,i,p.apps,p.goals);
    });
    return [...pool.values()].filter(p=>p.apps>0).sort((a,b)=>b.apps-a.apps||b.goals-a.goals).slice(0,6);
  }
  function compare(d,L,snaps,records,H) {
    if(L.length<2)return [];
    const starters=(s,m)=>{
      const r=m&&records.find(r=>day(r.date)===day(m.date)&&
        ((r.home===s.club&&r.away===m.opp)||(r.away===s.club&&r.home===m.opp)));
      if(!r)return [];
      return ((s.club===r.home?r.hMen:r.aMen)||[]).slice(0,11).filter(p=>p&&p.name&&p.on==null);
    };
    const first=L[0], xi=first.pre?[]:starters(first,first.M[0]);
    const same=(p,q)=>p.id!=null&&q.id!=null?p.id===q.id:name(p.name)===name(q.name);
    function side(s) {
      const S=snaps.get(key(s)),sq=S?.squad||[], rate=Y.moneyRate(S||{}), wage=S?.market?.wagesRaw;
      const ages=starters(s,s.M.at(-1)).map(p=>sq.find(q=>same(p,q))?.age).filter(n=>n>0);
      let top=null;
      for(const p of sq) {
        const mid=Y.careerBook.valueMid(p.valueMin,p.valueMax), won=/원|₩/.test([p.valueMin,p.valueMax].join(''));
        if(!mid||p.loanedIn||(won&&!rate))continue;
        const raw=mid/(won?rate:1);
        if(!top||raw>top.raw)top={n:name(p.name),raw};
      }
      return [s.div&&s.pos>0?s.div+' '+s.pos+'위':'', ages.length===11?(ages.reduce((a,b)=>a+b,0)/11).toFixed(1)+'세':'',
        wage>0?H.money(d,wage):'',top?top.n+' '+H.money(d,top.raw):'',
        count(s)>0&&s.gf!=null?(s.gf/count(s)).toFixed(2):'',
        xi.length===11&&sq.length>=11?(s===first?11:xi.filter(p=>sq.some(q=>same(p,q))).length)+'명':''];
    }
    const a=side(first),b=side(L.at(-1));
    return ['리그','마지막 선발 평균 나이','한 주 주급','가장 비싼 선수','리그 경기당 득점','첫 경기 선발 중 남은 선수'].flatMap((t,i)=>a[i]&&b[i]?[[t,a[i],b[i]]]:[]);
  }
  function model(d,club,H){
    const now=day(d.gameDate), W=Y.mods.wiki._, J=get(d,'clubjoin',{}).J||{};
    const all=W.seasons(d).filter(s=>!year(d.season)||year(s.s)<=year(d.season));
    if(d.club&&d.season&&!all.some(s=>s.club===d.club&&s.s===d.season))all.push({s:d.season,club:d.club,div:d.division,M:[],tro:[],cur:true});
    const snaps=new Map(), books=H.career.seasons();
    for(const b of books)if(b.d&&(!now||day(b.d.gameDate)<=now))snaps.set(b.club+'|'+b.season,b.d);
    snaps.set(d.club+'|'+d.season,d);
    const list=all.filter(s=>!club||s.club===club), groups=new Map(), nums=new Map();
    all.forEach(s=>nums.set(s.s,(nums.get(s.s)||0)+1));
    for(const s of list){
      const live=s.club===d.club&&s.s===d.season, start=J[s.club]?.at;
      const b=books.find(b=>b.season===s.s&&(b.club||d.club)===s.club);
      s.sid=b?.id||'past|'+key(s);
      s.M=(s.M||[]).filter(m=>(!now||day(m.date)<=now)&&(!start||day(m.date)>=start)&&(m.club||nums.get(s.s)===1)).sort(byDay);
      if(live){
        const t=d.status||{};
        Object.assign(s,{pos:t.position,teams:t.size,div:d.division,w:t.won,dr:t.drawn,l:t.lost,gf:t.goalsFor,cur:!Y.reviewFinal(d)});
        if(s.pr?.length> (+t.played||0)+1)s.pr=null;
        if(s.cur){s.outcome='';if(d.chart?.rounds?.length && d.chart.rounds.length<= (+t.played||0)+1)s.pr=d.chart.rounds.map(r=>+r?.pos||0);else if(d.chart?.rounds?.length===0||!t.played)s.pr=null;if(!d.careerSeasons?.some(x=>x.club===d.club&&x.season===s.s&&x.trophies))s.tro=[];}
      }
      if(!groups.has(s.club))groups.set(s.club,[]);
      groups.get(s.club).push(s);
    }
    const games=list.flatMap(s=>s.M).sort(byDay), R=Y.mods.wikiResults, result=R.wdl(games);
    const best=games.reduce((b,m)=>m.res==='W'&&(!b||m.gf-m.ga>b.gf-b.ga||m.gf-m.ga===b.gf-b.ga&&m.gf>b.gf)?m:b,null);
    const days=[],add=(t,m)=>{if(m&&!days.some(x=>x.m===m)&&days.length<3)days.push({t,m});};
    add('첫 승',games.find(m=>m.res==='W'));
    add('결승에서 거둔 승리',games.find(m=>m.res==='W'&&/^(결승전?|final)$/i.test(m.st||m.stage)));
    add('가장 큰 승리',best);add('가장 최근 경기',games.at(-1));add('첫 경기',games[0]); add('두 번째 경기',games[1]);
    const start=club?J[club]?.at:'', since=start||(!club||all[0]?.club===club?Y.careerBook.start(d):'');
    const end=club&&club!==d.club?Object.values(J).map(j=>j.at).filter(at=>at>=(day(games.at(-1)?.date)||since)&&at>since&&at<=now).sort()[0]||day(games.at(-1)?.date):now;
    const n=1+Math.floor((Date.parse(end)-Date.parse(since))/86400000);
    const matches=H.matches(d), blocks=[...groups].map(([c,L])=>({club:c,L,men:roster(d,L,snaps),rows:compare(d,L,snaps,matches,H)}));
    const title=club&&list.length?headline(club,list):'감독으로 보낸 '+new Set(list.map(s=>s.s)).size+'시즌';
    return {club:club||'감독 인생 전체',all:!club,title,blocks,result,days,best,run:R.runs(games).u,
      trophies:list.reduce((n,s)=>n+(s.tro||[]).length,0),up:list.filter(s=>!s.cur&&/승격|promoted/i.test(s.outcome)).length,
      date:n>0?since.split('-').map(Number).join('.')+(start?' 부임':' 커리어 시작')+' · '+n.toLocaleString('ko-KR')+(end===now?'일째':'일 동안'):list[0]?.s?list[0].s+(list[0].s===list.at(-1).s?' 시즌':'부터'):'커리어 결산'};
  }
  const css=`
.cr8{max-width:1370px;margin:0 auto;background:var(--bg);border-radius:16px;padding:24px 22px;color:var(--ink);font:500 16px/1.5 YgLatin,"Pretendard Variable","Pretendard","Malgun Gothic",sans-serif;overflow-wrap:anywhere;container-type:inline-size}
.cr8 *{box-sizing:border-box;min-width:0}.cr8 button{font:inherit;font-size:15px;cursor:pointer;border:1px solid var(--line);color:inherit;border-radius:7px;background:var(--soft);padding:8px 13px}
.cr8 button:hover,.cr8 button[aria-pressed=true]{background:var(--acc);color:var(--on-acc);border-color:var(--acc)}
.cr8 .cr-top,.cr8 .cr-nav,.cr8 .cr-lead{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
.cr8 .cr-top{justify-content:space-between;margin-bottom:19px}.cr8 .cr-top>div:first-child{flex:1 1 450px}
.cr8 h2{margin:4px 0;color:inherit;font-size:clamp(24px,3.1cqw,40px);font-weight:850;letter-spacing:-.04em;line-height:1.24}
.cr8 h3{font-size:20px;color:inherit;margin:0 0 12px}.cr8 .cr-lead{justify-content:space-between;margin-bottom:10px}.cr8 .cr-lead h3{margin:0}
.cr8 small,.cr8 .cr-soft{color:var(--muted);font-size:14px}.cr8 .cr-hi{color:var(--acc);font-weight:750}
.cr8 .cr-box{padding:20px 23px;border:1px solid var(--line);background:var(--panel);border-radius:12px}
.cr8 .cr-stats{display:grid;grid-template-columns:repeat(5,1fr) 1.6fr 2fr;gap:12px;border-top:3px solid var(--acc);margin-bottom:14px}
.cr8 .cr-stats b{display:block;font-size:clamp(21px,2.4cqw,31px);line-height:1.35;font-variant-numeric:tabular-nums}
.cr8 .cr-stats b+small{display:block}.cr8 .cr-chart{position:relative;display:flex;margin:6px 4px 0;background:linear-gradient(180deg,#4571ba21,transparent);border-radius:6px}
.cr8 .cr-rule{position:absolute;left:0;right:0;border-top:1px dashed var(--muted);line-height:1.1;color:var(--muted);font-size:13px;padding:6px;pointer-events:none}
.cr8 .cr-rule:first-child{border:0}.cr8 .cr-rule span{background:var(--panel);border-radius:4px;padding:1px 5px}
.cr8 button.cr-col{flex:auto;position:relative;min-width:44px;display:block;padding:0;border:0;border-radius:0;border-left:1px solid var(--line);background:transparent;color:var(--ink);font-weight:700;font-size:14px;white-space:nowrap}
.cr8 .cr-col:hover{background:#c2a66c18;color:var(--ink)}.cr8 .cr-col svg{display:block;overflow:visible;color:var(--acc)}.cr8 .cr-col b{position:absolute;right:3%;font-size:15px;line-height:1.15;border-radius:4px;background:var(--panel);padding:1px 3px}
.cr8 .cr-col span{display:block;padding:8px 0 3px}.cr8 .cr-pair,.cr8 .cr-days{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(min(100%,435px),1fr));margin:14px 0}
.cr8 .cr-days{grid-template-columns:repeat(auto-fit,minmax(min(100%,248px),1fr))}.cr8 .cr-days strong{display:block;margin:7px 0 1px;font-size:20px}
.cr8 .cr-mat{display:grid;gap:5px;align-items:center;font-size:14px;text-align:center;font-variant-numeric:tabular-nums}
.cr8 .cr-mat>span{text-align:left;font-weight:650}.cr8 .cr-mat i{font-style:normal;border-radius:4px;padding:5px 0;font-weight:700}
.cr8 .cr-mat i.na{color:var(--muted);font-size:13px;font-weight:500;border:1px dashed var(--line)}
.cr8 .cr-comp{display:grid;grid-template-columns:1.1fr 1fr 1fr;align-items:stretch;font-size:15px}.cr8 .cr-comp>*{border-bottom:1px solid var(--line);padding:8px 4px}
.cr8 .cr-col em{position:absolute;right:3%;font-style:normal;font-size:14px;line-height:1.15;color:var(--acc);max-width:94%;overflow:hidden;text-overflow:ellipsis}
.cr8 .cr-wide{grid-template-columns:1fr}.cr8 .cr-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,380px),1fr));gap:14px 26px}.cr8 .cr-tiles div{border-top:1px solid var(--line);padding-top:9px}.cr8 .cr-tiles small,.cr8 .cr-tiles span,.cr8 .cr-tiles b{display:block}.cr8 .cr-pair+.cr-box{margin-top:20px}
@container(max-width:790px){.cr8 .cr-stats{grid-template-columns:repeat(4,1fr)}.cr8 .cr-scroll{overflow-x:auto}.cr8 .cr-mat{min-width:var(--crmin)}}
@container(max-width:1000px){.cr8 .cr-col span{font-size:13px}.cr8 .cr-box{padding:16px}}
`;
  const dots=v=>day(v).split('-').map(Number).join('.');
  const score=m=>m?m.gf+'-'+m.ga:'기록 없음';
  const stats=rows=>'<div class="cr-box cr-stats">'+rows.map(([t,n,h])=>'<div><small>'+t+'</small><b>'+esc(n)+'</b>'+(h?'<small>'+esc(h)+'</small>':'')+'</div>').join('')+'</div>';
  function block(x,i){
    const {L,men,rows}=x, long=L.length>=8;
    const mat=men.length?'<div class="cr-box"><h3>함께 걸어온 선수</h3><div class="cr-scroll"><div class="cr-mat" style="--crmin:'+(180+L.length*36)+'px;grid-template-columns:minmax(90px,1.8fr) repeat('+L.length+',minmax(30px,1fr)) 43px 29px"><span></span>'+
      L.map(s=>'<small title="'+esc(s.s)+'">'+esc(long?compact(s.s).slice(0,2):compact(s.s))+'</small>').join('')+'<small>경기</small><small>골</small>'+
      men.map(p=>'<span>'+esc(p.name)+'</span>'+p.by.map((v,j)=>v==null?
        '<i class="na">'+(L[j].pre?'모름':'·')+'</i>':'<i style="background:color-mix(in srgb,var(--acc) '+Math.min(85,Math.round(8+v*1.55))+'%,var(--panel));color:var('+(v>30?'--on-acc':'--ink')+')">'+v+'</i>').join('')+
        '<b>'+p.apps+'</b><strong>'+p.goals+'</strong>').join('')+'</div></div></div>':'';
    const compare=rows.length?'<div class="cr-box"><h3>첫 시즌과 '+(L.at(-1).sid==='live'?'지금':'마지막 시즌')+'</h3>'+(long?'<div class="cr-tiles">'+rows.map(r=>'<div><small>'+esc(r[0])+'</small><span>'+esc(L[0].s+' '+r[1])+'</span><b>'+esc(L.at(-1).s+' '+r[2])+'</b></div>').join('')+'</div></div>':'<div class="cr-comp"><span></span><small>'+esc(L[0].s)+'</small><b class="cr-hi">'+esc(L.at(-1).s)+'</b>'+
       rows.map(r=>'<small>'+esc(r[0])+'</small><span>'+esc(r[1])+'</span><b>'+esc(r[2])+'</b>').join('')+'</div></div>'):'';
    const notes=L.length<7&&L.every(s=>s.pos)?'':L.filter(s=>s.outcome&&!s.cur).map(s=>esc(compact(s.s)+' '+s.outcome)).join(' · ');
    return '<section data-cr-block="'+i+'" class="cr-box"><div class="cr-lead"><h3>'+esc(x.club)+' · 순위 한 줄</h3><small>시즌을 누르면 그해 결산이 열려요</small></div>'+
      (L.some(s=>s.pos||s.pr)?'<div class="cr-scroll">'+chart(L)+'</div>'+(L.some(s=>s.pos&&!(s.pr&&s.teams>1))?'<small style="display:block;margin-top:9px">점선은 마지막 순위만 있어요. 팀 수를 모르면 점만 남겨요.</small>':''):'<small>리그 순위가 들어오면 여기에 이어져요.</small>')+
      (notes?'<div class="cr-hi">'+notes+'</div>':'')+'</section><div class="cr-pair'+(long?' cr-wide':'')+'">'+mat+compare+'</div>';
  }
  function render(m,d,shot){
    const r=m.result, old=!m.all&&m.club!==d.club;
    return '<article class="cr8"><div class="cr-top"><div><span class="cr-hi">'+esc(m.date)+'</span><h2>'+esc(m.title)+'</h2></div>'+
      (shot?'':'<div class="cr-nav"><button data-cr-mode="club" aria-pressed="'+(!m.all&&!old)+'">이 구단</button><button data-cr-mode="all" aria-pressed="'+m.all+'">감독 인생 전체</button><button data-rvlive="mcard">감독 커리어</button>'+(m.blocks.length&&!m.all?'<button data-cr-card>자랑 카드 저장</button>':'')+'</div>')+
      '</div>'+stats([['경기',r.p],['승',r.w],['무',r.d],['패',r.l],['트로피',m.trophies],['가장 긴 무패',m.run+'경기'],['가장 크게 이긴 날',score(m.best),m.best&&[dots(m.best.date),m.best.opp].join(' · ')]])+
      '<div class="cr-lead"><small>승무패와 무패 기록은 보관된 공식전 기준이에요.</small></div>'+m.blocks.map(block).join('')+
      (m.days.length?'<h3>기억에 남은 '+['','한','두','세'][m.days.length]+' 경기</h3><div class="cr-days">'+m.days.map(({t,m})=>'<div class="cr-box"><div class="cr-lead"><b class="cr-hi">'+t+'</b><small>'+esc(dots(m.date))+'</small></div><strong>'+esc([m.club||d.club,score(m),m.opp].join(' '))+'</strong><small>'+esc([m.comp,m.st||m.stage].filter(Boolean).join(' · '))+'</small></div>').join('')+'</div>':'')+'</article>';
  }
  const art=css+`
.cr8.cr-print{--panel:#142851;--ink:#fff;--line:#ffffff29;--acc:#ffd164;--muted:#cfdbed;--on-acc:#191408;box-sizing:border-box;width:540px;height:675px;background:linear-gradient(150deg,#1e427d,#0b1830 85%);padding:32px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;font-size:17px}
.cr-print .cr-title{font-size:32px;font-weight:900;line-height:1.25;letter-spacing:-.8px}.cr-print .cr-stats{grid-template-columns:repeat(4,1fr);padding:16px 0;margin:0;background:none;border:0;border-top:1px solid #ffffff45;border-radius:0}.cr-print .cr-stats b{font-size:27px}
.cr-print .cr-col{min-width:0!important}.cr-print .cr-col b{font-size:13px;padding:1px 0}.cr-print img{width:45px;height:45px;object-fit:contain;float:left;margin-right:14px}.cr-print .cr-lead{margin:0;font-size:15px}
`;
  function card(m,d){
    const x=m.blocks[0],p=x.men[0],r=m.result,clip=(s,n)=>Array.from(s).length>n?Array.from(s).slice(0,n-1).join('')+'…':s;
    const url=m.club===d.club&&d.hasCrest?'/img/crest?v='+encodeURIComponent(d.club):'';
    return '<article class="cr8 cr-print"><div>'+(url?'<img src="'+esc(url)+'" alt="">':'')+'<b>'+esc(clip(m.club,29))+' · '+x.L.length+'시즌</b><br><small>'+esc(m.date)+'</small></div>'+
      '<div class="cr-title">'+esc(clip(m.title,38))+'</div>'+chart(x.L,true)+stats([['경기',r.p],['승',r.w],['트로피',m.trophies],['승격',m.up]])+
      '<div class="cr-lead"><span>'+(p?'가장 오래 함께한 선수 <b>'+esc(clip(p.name,18))+' '+p.apps+'경기</b>':'커리어 결산')+'</span><b class="cr-hi">야고비</b></div></article>';
  }
  function make(H) {
    const state=H.state;
    let last;
    function page(S){
      const d=state.data||S;
      if(state.crCareer!==d.career){if(state.crCareer!=null){state.crAll=false;state.crBookClub='';}state.crCareer=d.career;}
      const m=model(d,state.crAll?'':state.crBookClub||d.club,H);
      if(!state.rvShot)last=m;
      return render(m,d,state.rvShot);
    }
    function run(root,look,kit,context){
      const el=root.querySelector('.cr8'), m=last;
      if(!m||!el||context==='shot')return;
      const save=()=>{if(m.blocks.length&&!m.all)H.career.save(m,card(m,state.data),art);};
      if(state.crSave){state.crSave=false;save();}
      el.onclick=e=>{
        const b=e.target.closest('button'); if(!b)return;
        if(b.hasAttribute('data-cr-mode')){state.crAll=b.dataset.crMode==='all';state.crBookClub='';H.redraw();}
        if(b.hasAttribute('data-cr-card'))save();
        if(b.hasAttribute('data-cr-year')){
          const s=m.blocks[+b.closest('[data-cr-block]').dataset.crBlock].L[+b.dataset.crYear];
          Y.careerBook.reviewOpen('home',s.sid);
        }
      };
    }
    return {css,page,run};
  }
  make._={model,bands,chart,card,art,render,headline,compare};
  Y.mods.careerrecap=make;
})();
