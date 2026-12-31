// Regulars come from fcRegs.pick. Keep short evidence of what made it into the room.
(function(){
  'use strict';
  const Y=window.YG,E=Y.esc,stories=[
  {
    "title": "프러포즈",
    "start": "첫 데이트한 곳에서 청혼하려고요",
    "shake": "거기가 공사 중이래요. 어쩌죠",
    "hope": "우리 둘이 늘 걷는 길이 생각났어요",
    "good": "청혼했어요. 우리 결혼해요!",
    "fun": "같은 날 서로 반지를 꺼냈지 뭐예요",
    "calm": "산책하다 조용히 결혼 약속했어요",
    "next": "요즘도 둘이 그 길 자주 걸어요",
    "ask": "그때 청혼 준비는 잘돼 가요?"
  },
  {
    "title": "이직",
    "start": "하고 싶던 일에 지원서 냈어요",
    "shake": "면접만 가면 말이 자꾸 꼬여요",
    "hope": "친구랑 면접 연습하니 좀 낫네요",
    "good": "붙었어요! 다음 달부터 출근해요",
    "fun": "첫 출근했더니 옆자리도 우리 팬!",
    "calm": "면접 마쳤어요. 차분히 기다려야죠",
    "next": "작년 면접 보던 때가 생각나네요",
    "ask": "지원했던 곳에서 소식 좀 왔어요?"
  },
  {
    "title": "아이의 첫 직관",
    "start": "우리 애랑 첫 직관 약속했어요",
    "shake": "사람 많은 데가 좀 무섭대요",
    "hope": "통로 쪽에 앉자니까 좋대요",
    "good": "첫 직관 다녀왔어요. 또 가재요",
    "fun": "첫 직관 소감이요? 감자튀김 최고래요",
    "calm": "첫 직관은 전반만 보고 왔어요",
    "next": "애가 첫 직관 표를 책갈피로 써요",
    "ask": "아이랑 직관은 어떻게 돼 가요?"
  },
  {
    "title": "첫 자취방",
    "start": "첫 자취방 구하는 중이에요",
    "shake": "보러 간 방마다 책장이 안 들어가요",
    "hope": "창가에 책장 놓을 방 찾았어요",
    "good": "이사 끝! 햇살 드는 책방 같아요",
    "fun": "이사했는데 책보다 머플러가 많네요",
    "calm": "짐 다 풀었어요. 혼자 사니 조용하네",
    "next": "우리 집 책장 한 칸은 응원석이에요",
    "ask": "자취방은 좀 알아보셨어요?"
  },
  {
    "title": "다이어트 내기",
    "start": "친구랑 다이어트 내기 시작했어요",
    "shake": "같이 걷기로 했는데 시간이 안 맞네",
    "hope": "점심 먹고 한 바퀴씩 걷기로 했어요",
    "good": "둘 다 목표 달성! 내기는 무승부",
    "fun": "내기는 비기고 빵집 지도만 완성했어요",
    "calm": "승부는 접고 걷는 습관만 남겼어요",
    "next": "지금도 점심 먹고 같이 걸어요",
    "ask": "친구분이랑 내기는 어떻게 됐어요?"
  },
  {
    "title": "부모님과 화해",
    "start": "부모님께 먼저 사과하고 싶어요",
    "shake": "전화로는 사과할 말이 안 나오네요",
    "hope": "같이 밥 먹자고 문자 보냈어요",
    "good": "같이 밥 먹고 마음 다 풀었어요",
    "fun": "서로 미안하다고 동시에 말했어요",
    "calm": "밥 먹고 왔어요. 천천히 풀려고요",
    "next": "요샌 부모님께 안부 자주 여쭤요",
    "ask": "부모님하고 얘기 좀 나누셨어요?"
  },
  {
    "title": "유학",
    "start": "유학 가려고 서류 모으는 중이에요",
    "shake": "혼자 멀리 갈 생각에 망설여져요",
    "hope": "같이 갈 동기를 알게 됐어요",
    "good": "기숙사 도착! 창밖에 축구장이에요",
    "fun": "첫 수업보다 응원가를 먼저 배웠어요",
    "calm": "학교 근처에 짐 풀었어요",
    "next": "이젠 여기서도 같이 볼 친구가 있어요",
    "ask": "유학 준비 잘돼 가요?"
  },
  {
    "title": "자격증",
    "start": "퇴근하고 자격증 공부 시작했어요",
    "shake": "책 펴면 벌써 잘 시간이네요",
    "hope": "출근길에 한 문제씩 풀고 있어요",
    "good": "합격 문자 왔어요. 해냈어요!",
    "fun": "시험 끝! 책상이 다시 식탁이 됐어요",
    "calm": "시험은 봤어요. 결과는 기다려 봐야죠",
    "next": "작년 공부 노트 다시 보니 뿌듯해요",
    "ask": "자격증 공부는 할 만하세요?"
  },
  {
    "title": "가게 열기",
    "start": "작은 샌드위치 가게를 열려고요",
    "shake": "첫 메뉴를 못 정해서 고민이에요",
    "hope": "시식해 보니 달걀 샌드위치가 인기예요",
    "good": "문 열었어요! 벌써 단골도 생겼어요",
    "fun": "간판 달아 주신 분이 첫 손님이에요",
    "calm": "가게 열고 하루하루 익숙해지는 중",
    "next": "올해도 아침마다 달걀부터 삶아요",
    "ask": "샌드위치 가게 소식 궁금해요"
  },
  {
    "title": "군대 간 동생",
    "start": "군대 간 동생한테 편지 쓰고 있어요",
    "shake": "동생이랑 통화 시간이 자꾸 엇갈려요",
    "hope": "다음 휴가엔 같이 축구 보기로 했어요",
    "good": "동생 휴가라 옆에서 같이 봐요!",
    "fun": "휴가 온 동생이 제 유니폼부터 입네요",
    "calm": "동생이랑 집에서 조용히 축구 봤어요",
    "next": "올해도 동생이랑 같이 볼 날 잡았어요",
    "ask": "동생분하고는 연락 잘돼요?"
  },
  {
    "title": "첫 마라톤",
    "start": "생애 첫 마라톤에 도전해요",
    "shake": "혼자 뛰니까 긴 거리가 막막하네요",
    "hope": "같이 뛸 동네 친구를 찾았어요",
    "good": "끝까지 뛰었어요. 메달도 받았어요!",
    "fun": "완주하고도 버스 잡으러 또 뛰었어요",
    "calm": "기록은 안 보고 제 속도로 완주했어요",
    "next": "올해도 그 친구랑 천천히 뛰어요",
    "ask": "마라톤 준비는 잘돼 가요?"
  },
  {
    "title": "동네 합창단",
    "start": "동네 합창단에 들어갔어요",
    "shake": "자꾸 옆 파트를 따라 부르게 돼요",
    "hope": "둘씩 맞춰 보니 제 음이 들려요",
    "good": "첫 공연 끝! 다 같이 앙코르도 했어요",
    "fun": "첫 공연보다 뒤풀이 합창이 더 컸어요",
    "calm": "첫 무대 마치고 악보 잘 챙겨 왔어요",
    "next": "새 악보 받으니 첫 공연 생각나요",
    "ask": "합창단 연습은 재미있어요?"
  }
];
  const stages=['시작','흔들림','희망','결말','다음 시즌'];
  const ok=w=>w && !w.staff && !w.cc && !/^(rival|mom|troll|mgr|bj)$/.test(w.per);
  const day=x=>String(x||'').slice(0,10), month=t=>t.slice(0,7), year=d=>parseInt(d.season);
  const key=d=>Y.careerKey(d,'fcyearlife')+'.'+encodeURIComponent(d.club);
  const age=d=>(+day(d.gameDate).slice(0,4)-year(d))*12 + +day(d.gameDate).slice(5,7)-(String(d.season).includes('/')?7:1);
  const history=d=>(Y.loadJson(key(d),[])||[]).filter(x=>x && x.t<=day(d.gameDate) && x.y<=year(d) && x.y>=year(d)-1);
  // Fan club storage follows the manager. A chat room can outlive an
  // appointment, or a national fixture can run beside the club calendar.
  function active(d,C){
    if(!d?.club || d.archive || d._rvArchived || d.noClub || Y.state?.noClub ||
       C?.ctx?.club && C.ctx.club!==d.club)return false;
    const m=d.liveMatch?.match;
    if(!m?.live || !m.home || !m.away)return true;
    return m.mineHome==null ? m.home===d.club || m.away===d.club : (m.mineHome ? m.home : m.away)===d.club;
  }
  function reason(d){
    function mark(kind,hint,end='good'){return {kind,hint,end};}
    const table=d.table||[], r=table.find(r=>r.mine), pos=+r?.pos;
    if(Y.reviewFinal?.(d) && !d.status?.remaining && pos>0 && r.zone!=='playoff'){
      if(pos===1)return mark('champ','리그 우승');
      if(/^(up|promotion)$/.test(r.zone))return mark('up','승격 확정');
      if(!/^(down|relegation|playoff|qualifier)/.test(r.zone||'') &&
          table.some(q=>/^(down|relegation)$/.test(q.zone) && +q.pos>pos))return mark('stay','잔류 확정');
    }
    for(const cup of d.cupRuns||[]) {
      const t=day(cup?.games?.at(-1)?.date), gap=Date.parse(day(d.gameDate))-Date.parse(t);
      const first=year(d)+(String(d.season).includes('/')?'-07-01':'-01-01');
      if(cup?.status==='out' && t>=first && gap>=0 && gap<=30*86400000)return mark('out','컵 탈락 뒤','calm');
    }
    const n=+d.status?.winRun;
    if(Number.isInteger(n) && n>=3)return mark('win',n+'연승 중','fun');
    const points=d.chart?.rounds||[], a=+points.at(-2)?.pos, b=+points.at(-1)?.pos;
    if(a>0 && b>0 && a!==b)return b<a?mark('rise','순위 상승 뒤'):mark('fall','순위 하락 뒤','calm');
    return mark('steady','','fun');
  }
  function line(k,i,end){
    const row=stories[k];
    return row?.[['start','shake','hope',end||'calm','next'][i]]||'';
  }
  function plan(d,FC,C){
    if(!d?.club || !year(d) || !d.gameDate || !FC?.fans || C?.ccNick)return [];
    const L=history(d), y=year(d);
    const pool=Object.keys(FC.fans).filter(n=>{
      const f=FC.fans[n];
      return n && ok(f) && f.reg && (!f.since || day(f.since)<=day(d.gameDate));
    }).slice(0,12);
    if(!pool.length)return [];
    let seed=0;
    for(const c of d.club)seed=(Math.imul(31,seed)+c.codePointAt(0))>>>0;
    const picks=[];
    function add(nick,k) {
      if(!pool.includes(nick) || picks.some(p=>p.nick===nick) || !stories[k])return;
      const steps=L.filter(x=>x.nick===nick && x.y===y && x.k===k && !x.ask)
        .map(x=>({...x,body:line(k,x.i,x.end)}));
      picks.push({nick,k,title:stories[k].title,steps});
    }
    for(const x of L)if(x.y===y && !x.ask)add(x.nick,x.k);
    for(let i=0;i<pool.length && picks.length<3;i++){
      let k=(seed+5*y+5*i)%stories.length;
      while(picks.some(p=>p.k===k))k=(k+1)%stories.length;
      add(pool[(seed+3*y+i)%pool.length],k);
    }
    return picks.slice(0,3);
  }
  function nextYear(d,L){
    const y=year(d)-1;
    return L.filter(x=>x.y===y && x.i===3 && !x.ask && stories[x.k])
      .map(x=>({...x,follow:L.find(a=>a.y===y && a.nick===x.nick && a.i===4)}));
  }
  function heard(d,x){
    if(!x || !active(d) || Y.isHelper || x.t!==day(d.gameDate) || x.scope!==key(d) ||
       x.y!==year(d)-(x.i===4?1:0))return false;
    const L=history(d);
    if(L.some(a=>a.y===x.y && a.nick===x.nick && a.i===x.i && !!a.ask===!!x.ask))return false;
    if(!x.final && L.filter(a=>!a.final && month(a.t)===month(x.t)).length>=2)return false;
    const {scope,...row}=x;
    L.push(row);
    return Y.saveJson(key(d),L.slice(-46))!==false;
  }
  function quiet(C,s) {
    return !!(C?.prev && !C.over && !C.ccNick && !C.rep && !C.quick && !C.so && !C.spW &&
      !C.prev.bf?.hot && !C.prev.bf?.closed && s?.scoreOK && !s.so && !s.done && s.min>=8 && s.min<=70 &&
      !/half.?time|break|하프|interval|penalt|var|^ht$/i.test(s.per||'') &&
      !(Date.now()<C.bigTo) && !(C.gpin && Date.now()-C.gpin.at<20000) &&
      !(C.q||[]).some(j=>j.x?.priority || j.sys==='goal' || j.sys==='conc' || /^(goal|red|pk|inj)/.test(j.sit||'')));
  }
  function speak(d,C,s,FC,people){
    if(!quiet(C,s) || C.prev.lifeLine || Y.isHelper || !active(d,C) || !d.gameDate || !people?.length)return [];
    const t=day(d.gameDate),m=month(t),y=year(d),L=history(d),elapsed=age(d);
    const count=L.filter(x=>month(x.t)===m && !x.final).length;
    if(count>=2 || elapsed<0 || elapsed>11 || day(C.id)>t)return [];
    const actor=n=>people.find(w=>w.nick===n && ok(w) && ok(FC.fans[n]) && FC.fans[n].reg);
    const offer=(w,text,x)=>{C.prev.lifeLine=1;return [w,text,{...x,scope:key(d),t}];};
    const chosen=plan(d,FC,C);
    const prev=nextYear(d,L).find(x=>!x.follow && actor(x.nick));
    if(prev && elapsed<=4 && count===0)return [offer(actor(prev.nick),line(prev.k,4),{y:prev.y,nick:prev.nick,k:prev.k,i:4})];
    const fact=reason(d);
    const candidates=chosen.filter(p=>actor(p.nick) && p.steps.length<4 &&
      month(p.steps.at(-1)?.t||'')!==m && elapsed>=[0,2,5,8][p.steps.length])
      .sort((a,b)=>a.steps.length-b.steps.length || (a.steps.at(-1)?.t||'').localeCompare(b.steps.at(-1)?.t||''));
    const p=candidates[0];
    if(!p)return [];
    const {nick,k}=p,i=p.steps.length, speaker=actor(nick);
    const row={nick,k,i,y,hint:fact.hint,end:fact.end};
    if(i===3 && !fact.hint){
      const old=p.steps.slice().reverse().find(x=>x.hint);
      if(old)row.end=old.end;
    }
    const lines=[], who=people.find(w=>ok(w) && w.nick!==nick && w.nick===FC.fans[nick].pal)||
      people.find(w=>ok(w) && w.nick!==nick && FC.fans[w.nick]?.reg);
    if(i===1 && who && !count && elapsed<=4)lines.push(offer(who,stories[k].ask,{nick,k,i,y,ask:who.nick}));
    lines.push(offer(speaker,line(k,i,row.end),row));
    return lines;
  }
  function finish(d,FC,C){
    if(Y.isHelper || !active(d,C) || !Y.reviewFinal?.(d))return;
    const fact=reason(d);
    for(const {steps,k,nick} of plan(d,FC,C))if(steps.length===3)
      heard(d,{scope:key(d),t:day(d.gameDate),y:year(d),nick,k,i:3,hint:fact.hint,end:fact.end,final:1});
  }
  function table(d,FC,C) {
    const P=plan(d,FC,C);
    if(!P.length)return '';
    const L=history(d), old=nextYear(d,L);
    function detail(p,j){
      const {nick,k,title,steps}=p;
      const rows=stages.map((stage,i)=>{
        const x=steps.find(x=>x.i===i);
        const a=x && L.find(a=>a.y===x.y && a.nick===nick && a.ask && a.i===i);
        return '<div style="padding:4px 0 12px 15px;border-left:2px solid '+(x?'#22ad98':'#8093a644')+';font-size:14px;line-height:1.6">'+
          '<div style="font-size:13px;opacity:.82">'+stage+(x?' · '+E(x.t)+(x.hint?' · '+E(x.hint):''):'')+'</div>'+
          (a?'<div style="font-size:13px;opacity:.88">'+E(a.ask)+' · '+E(stories[k].ask)+'</div>':'')+
          (x?'<b>'+E(x.body)+'</b>':'')+'</div>';
      }).join('');
      return '<details data-fc-life="'+j+'" style="border-bottom:1px solid #8995aa47"><summary style="cursor:pointer;line-height:1.8;padding:12px 0;font-size:15px">'+
        '<b>'+E(nick)+'</b> · '+E(title)+' <span style="font-size:13px;opacity:.82">('+steps.length+'/5)</span></summary>'+
        '<div style="margin:4px 0 12px 8px">'+rows+'</div></details>';
    }
    return '<section style="padding:14px 12px;text-align:left;overflow-wrap:anywhere;font-size:14px;line-height:1.6"><strong style="font-size:17px">단골의 한 해</strong>'+
      '<div style="font-size:13px;opacity:.85">'+(P.some(p=>p.steps.length)?'이름을 누르면 지금까지 나눈 이야기가 보여요.':'단골 '+P.length+'명이 경기 중 조용할 때 이야기를 꺼내요.')+'</div>'+P.map((p,j)=>p.steps.length?detail(p,j):'').join('')+
      old.filter(x=>x.follow).map((x,j)=>detail({nick:x.nick,k:x.k,title:'지난 시즌 · '+stories[x.k].title,
        steps:L.filter(a=>!a.ask && a.y===x.y && a.nick===x.nick && a.k===x.k).map(a=>({...a,body:line(a.k,a.i,a.end)}))},j+3)).join('')+'</section>';
  }
  Y.mods.fcyearlife={plan,reason,quiet,speak,heard,finish,table};
})();
