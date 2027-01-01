// Final standings only. The per-row sources, dates and scope of each record are in NOTES.md.
(function(){
  'use strict';
  const Y=window.YG,E=Y.esc;
  const DATA={"eng1":{"name":"잉글랜드 1부","rows":[["2015/16","레스터",81,38],["2016/17","첼시",93,38],["2017/18","맨체스터 시티",100,38],["2018/19","맨체스터 시티",98,38],["2019/20","리버풀",99,38],["2020/21","맨체스터 시티",86,38],["2021/22","맨체스터 시티",93,38],["2022/23","맨체스터 시티",89,38],["2023/24","맨체스터 시티",91,38],["2024/25","리버풀",84,38],["2025/26","아스널",85,38]],
    "records":[["points","2017/18","맨체스터 시티",100],["goals","1930/31","애스턴 빌라",128],["unbeaten","1888/89","프레스턴 노스 엔드",22],["unbeaten","2003/04","아스널",38]]},
    "eng2":{"name":"잉글랜드 2부","rows":[["2015/16","번리",93,46],["2016/17","뉴캐슬",94,46],["2017/18","울버햄튼",99,46],["2018/19","노리치",94,46],["2019/20","리즈",93,46],["2020/21","노리치",97,46],["2021/22","풀럼",90,46],["2022/23","번리",101,46],["2023/24","레스터",97,46],["2024/25","리즈",100,46],["2025/26","코번트리",95,46]],
    "records":[["points","2005/06","레딩",106],["goals","1926/27","미들즈브러",122],["unbeaten","1893/94","리버풀",28]]},
    "eng3":{"name":"잉글랜드 3부","rows":[["2015/16","위건",87,46],["2016/17","셰필드 유나이티드",100,46],["2017/18","위건",98,46],["2018/19","루턴 타운",94,46],["2019/20","코번트리",67,34],["2020/21","헐 시티",89,46],["2021/22","위건",92,46],["2022/23","플리머스 아가일",101,46],["2023/24","포츠머스",97,46],["2024/25","버밍엄 시티",111,46],["2025/26","링컨 시티",103,46]],
    "records":[["points","2024/25","버밍엄 시티",111],["goals","1928/29","브래드퍼드 시티",128],["unbeaten","2025/26까지","없음",0]]},
    "eng4":{"name":"잉글랜드 4부","rows":[["2015/16","노샘프턴 타운",99,46],["2016/17","포츠머스",87,46],["2017/18","애크링턴 스탠리",93,46],["2018/19","링컨 시티",85,46],["2019/20","스윈던 타운",69,36],["2020/21","첼트넘 타운",82,46],["2021/22","포리스트 그린",84,46],["2022/23","레이턴 오리엔트",91,46],["2023/24","스톡포트 카운티",92,46],["2024/25","돈캐스터 로버스",84,46],["2025/26","브롬리",87,46]],
    "records":[["points","1985/86","스윈던 타운",102],["points","2001/02","플리머스 아가일",102],["goals","1960/61","피터버러 유나이티드",134],["unbeaten","2025/26까지","없음",0]]},
    "esp1":{"name":"스페인 1부","rows":[["2015/16","바르셀로나",91,38],["2016/17","레알 마드리드",93,38],["2017/18","바르셀로나",93,38],["2018/19","바르셀로나",87,38],["2019/20","레알 마드리드",87,38],["2020/21","아틀레티코 마드리드",86,38],["2021/22","레알 마드리드",86,38],["2022/23","바르셀로나",88,38],["2023/24","레알 마드리드",95,38],["2024/25","바르셀로나",88,38],["2025/26","바르셀로나",94,38]],
    "records":[["points","2011/12","레알 마드리드",100],["points","2012/13","바르셀로나",100],["goals","2011/12","레알 마드리드",121],["unbeaten","1929/30","아틀레틱 빌바오",18],["unbeaten","1931/32","레알 마드리드",18]]},
    "ger1":{"name":"독일 1부","rows":[["2015/16","바이에른 뮌헨",88,34],["2016/17","바이에른 뮌헨",82,34],["2017/18","바이에른 뮌헨",84,34],["2018/19","바이에른 뮌헨",78,34],["2019/20","바이에른 뮌헨",82,34],["2020/21","바이에른 뮌헨",78,34],["2021/22","바이에른 뮌헨",77,34],["2022/23","바이에른 뮌헨",71,34],["2023/24","레버쿠젠",90,34],["2024/25","바이에른 뮌헨",82,34],["2025/26","바이에른 뮌헨",89,34]],
    "records":[["points","2012/13","바이에른 뮌헨",91],["goals","2025/26","바이에른 뮌헨",122],["unbeaten","2023/24","레버쿠젠",34]]},
    "ita1":{"name":"이탈리아 1부","rows":[["2015/16","유벤투스",91,38],["2016/17","유벤투스",91,38],["2017/18","유벤투스",95,38],["2018/19","유벤투스",90,38],["2019/20","유벤투스",83,38],["2020/21","인터 밀란",91,38],["2021/22","AC 밀란",86,38],["2022/23","나폴리",90,38],["2023/24","인터 밀란",94,38],["2024/25","나폴리",82,38],["2025/26","인터 밀란",87,38]],
    "records":[["points","2013/14","유벤투스",102],["goals","1947/48","토리노",125],["unbeaten","1991/92","AC 밀란",34],["unbeaten","2011/12","유벤투스",38]]},
    "fra1":{"name":"프랑스 1부","rows":[["2015/16","파리 생제르맹",96,38],["2016/17","AS 모나코",95,38],["2017/18","파리 생제르맹",93,38],["2018/19","파리 생제르맹",91,38],["2019/20","파리 생제르맹",68,27],["2020/21","릴 OSC",83,38],["2021/22","파리 생제르맹",86,38],["2022/23","파리 생제르맹",85,38],["2023/24","파리 생제르맹",76,34],["2024/25","파리 생제르맹",84,34],["2025/26","파리 생제르맹",76,34]],
    "records":[["points","2015/16","파리 생제르맹",96],["goals","1959/60","RC 파리",118],["unbeaten","2025/26까지","없음",0]]},
    "kor1":{"name":"K리그1","rows":[["2016","FC 서울",70,38],["2017","전북 현대",75,38],["2018","전북 현대",86,38],["2019","전북 현대",79,38],["2020","전북 현대",60,27],["2021","전북 현대",76,38],["2022","울산 현대",76,38],["2023","울산 현대",76,38],["2024","울산 HD",72,38],["2025","전북 현대",79,38],["2026","FC 서울",74,38]],
    "records":[["points","2012","FC 서울",96],["goals","2003","성남 일화",85],["unbeaten","2026까지","없음",0]]}};
  const norm=v=>String(v||'').toLowerCase().replace(/[\s.·_\-]/g,'');
  const countries={eng:/^(eng|england|english|잉글랜드|영국)$/,esp:/^(esp|spain|españa|스페인)$/,
    ger:/^(ger|germany|deutschland|독일)$/,ita:/^(ita|italy|italia|이탈리아)$/,
    fra:/^(fra|france|프랑스)$/,kor:/^(kor|southkorea|korearepublic|republicofkorea|korea|대한민국|한국)$/};
  const leagues={
    eng1:/^(?:(?:english|잉글랜드|잉글리시)?(?:프리미어리그|premierleague)|epl)$/,
    eng2:/^(?:skybet|efl|스카이벳|잉글랜드|english)?(?:championship|챔피언십|챔피언쉽)$/,
    eng3:/^(?:skybet|efl|스카이벳|잉글랜드|english)?(?:leagueone|리그원)$/,
    eng4:/^(?:skybet|efl|스카이벳|잉글랜드|english)?(?:leaguetwo|리그투)$/,
    esp1:/^(?:스페인|spanish)?(?:laliga(?:easports)?|라리가(?:ea스포츠)?|프리메라디비시온|primeradivision)$/,
    ger1:/^(?:1|독일|german)?(?:분데스리가|bundesliga)$/,
    ita1:/^(?:이탈리아|italian)?(?:seriea|세리에a)(?:tim|enilive)?$/,
    fra1:/^(?:프랑스|french)?(?:ligue1|리그앙)(?:mcdonald['’]?s|ubereats)?$/,
    kor1:/^(?:하나은행|하나원큐|한국|대한민국)?(?:k리그1|kleague1)$/};
  function compare(S) {
    if(!S || !Y.reviewFinal(S) || !S.club) return null;
    const div=norm(S.division), nation=norm(S.nation);
    const id=Object.keys(leagues).find(k=>leagues[k].test(div) && (!nation||countries[k.slice(0,3)].test(nation)));
    const me=S.table?.find(r=>r?.mine);
    if(!id || me?.points==null || me.points==='' || !Number.isInteger(+me.points) ||
       !(me.played>0) || (S.status?.played!=null && +S.status.played!==+me.played))return null;
    const points=+me.points,played=+me.played,L=DATA[id],rows=[];
    for(const [season,club,p,games] of L.rows)if(games===played)rows.push({season,club,points:p,mine:false});
    if(!rows.length)return null;
    const mine={season:S.season,club:S.club,points,mine:true};
    rows.push(mine);rows.sort((a,b)=>b.points-a.points||Number(b.mine)-Number(a.mine));
    rows.forEach((x,i)=>x.rank=i&&x.points===rows[i-1].points?rows[i-1].rank:i+1);
    return {id,rows,rank:mine.rank,points,played,name:L.name,records:L.records,
      tied:rows.some(x=>!x.mine&&x.points===points)};
  }
  function bars(z,story) {
    const top=Math.max(1,z.rows[0].points);
    return z.rows.map(x=>'<div style="display:grid;grid-template-columns:2em minmax(7em,1fr) 5em minmax(30px,1.4fr) 2.4em;gap:6px;align-items:center;border-radius:7px;padding:'+
      (story?'8px 6px':'6px 9px')+';'+(x.mine?'background:var(--rv-band,#f7c55b);color:var(--rv-band-ink,#211c14);font-weight:850;':'')+'"><b>'+x.rank+'</b><span style="overflow-wrap:anywhere">'+E(x.club)+'</span><span>'+E(x.season)+'</span>'+
      '<i style="display:block;height:9px;border-radius:3px;width:'+Math.max(0,x.points/top*100).toFixed(2)+'%;background:'+(x.mine?'currentColor':'var(--rv-bar,#518fde)')+'"></i><b style="text-align:right">'+x.points+'</b></div>').join('');
  }
  // Below every champion a place says nothing. Say how far the lowest one was.
  const head=(z,short)=>{const low=Math.min(...z.rows.filter(x=>!x.mine).map(x=>x.points)),gap=low-z.points;
    return gap>0?z.points+'점, '+(short?'우승팀보다 ':'가장 낮은 우승 승점보다 ')+gap+'점 적어요':z.points+(short?'점, ':'점이면 실제 우승팀 사이에서 ')+pos(z);};
  const pos=z=>(z.tied?'공동 ':'')+z.rank+'위';
  function html(S) {
    const z=compare(S); if(!z)return '';
    const facts=z.records.map(([kind,season,club,n])=>'<div style="border-top:1px solid #8a98b744;padding:9px 0"><b>'+
      ({points:'최다 승점',goals:'최다 득점',unbeaten:'무패 우승'})[kind]+'</b><div>'+E(club)+(n?' '+n+({points:'점',goals:'골',unbeaten:'경기'})[kind]:'')+' · '+E(season)+'</div></div>').join('');
    return '<section class="da-box" data-yg-extra="realhist" style="grid-column:1/-1;min-width:0"><header><b>역사 속 우리</b></header>'+
      '<div class="da-in" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,370px),1fr));gap:24px;padding:20px;font-size:14px;line-height:1.45;font-variant-numeric:tabular-nums;overflow-wrap:anywhere">'+
      '<div><strong style="font-size:clamp(24px,2vw,34px);line-height:1.3">'+E(head(z))+'</strong>'+
      '<p style="margin:12px 0 18px">'+z.name+'에서 같은 '+z.played+'경기를 치른 우승팀 '+(z.rows.length-1)+'팀과 비교했어요.</p>'+facts+'</div>'+
      '<div style="align-self:center;min-width:0">'+bars(z,false)+'</div></div></section>';
  }
  function story(S) {
    const z=compare(S);if(!z)return '';
    return '<div style="position:absolute;inset:94px 26px 118px;display:flex;flex-direction:column;justify-content:center;gap:18px;color:white;text-align:left;font-size:17px;line-height:1.35">'+
      '<b style="font-size:26px">역사 속 우리 · '+z.name+'</b><strong style="font-size:48px;color:#ffda81">'+E(head(z,1))+'</strong>'+
      '<div>같은 '+z.played+'경기를 치른 실제 우승팀과 비교했어요.</div><div style="background:#0a1426b5;padding:10px;border-radius:14px">'+bars(z,true)+'</div></div>';
  }
  Y.mods.realhist={compare,html,story};
})();
