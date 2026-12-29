// Rebuild from the official match book. No mutable counts to repair after a replay.
(function(){
  'use strict';
  const Y=window.YG,E=Y.esc, bank={
  "assist": [
    "도움 해트트릭 %",
    "골 설계자 %",
    "택배 왔다 %",
    "골 배달부 %",
    "패스 맛집 %",
    "도움 장인 %",
    "%의 패스 교실",
    "찬스 메이커 %",
    "세 골을 빚은 %",
    "마지막 패스는 %",
    "골 앞엔 % 패스"
  ],
  "hat": [
    "해트트릭 장인 %",
    "매치볼 챙겨 %",
    "세 골 몰아친 %",
    "골 잔치엔 %",
    "몰아치면 %",
    "%의 세 골 쇼",
    "세 번의 함성 %",
    "세 골 주인공 %",
    "골 폭풍 %",
    "세 골의 이름 %",
    "세 골이야 %"
  ],
  "late": [
    "극장골은 %",
    "추가시간엔 %",
    "끝내기 장인 %",
    "막판 해결사 %",
    "끝까지 믿을 %",
    "지금은 % 타임",
    "90분 뒤엔 %",
    "아직 % 있다",
    "끝은 % 몫",
    "마지막 한 방 %",
    "휘슬 전엔 %"
  ],
  "turn": [
    "역전의 이름 %",
    "아직 % 남았다",
    "역전극엔 %",
    "반전의 주역 %",
    "판을 바꾼 %",
    "역전 공식 %",
    "두 골 차도 %",
    "뒤집자 %",
    "역전하면 %",
    "흐름 바꾼 %",
    "%의 대역전극"
  ],
  "streak": [
    "또 터진 %",
    "어김없이 %",
    "오늘도 골맛 %",
    "멈추지 마 %",
    "경기마다 %",
    "연속골은 %",
    "쉬지 않는 %",
    "또 골이야 %",
    "득점 단골 %",
    "%의 골 행진",
    "또 골망 흔든 %"
  ],
  "save": [
    "PK는 %",
    "11m의 벽 %",
    "PK 막아줘 %",
    "골문은 % 몫",
    "막았다 %",
    "%의 PK 선방",
    "승부처의 벽 %",
    "페널티 지킴이 %",
    "결정적 선방 %",
    "PK 앞엔 %",
    "철벽 수문장 %"
  ],
  "away": [
    "원정 가면 %",
    "원정길엔 %",
    "원정 강자 %",
    "원정 가자 %",
    "원정 승리엔 %",
    "원정 연승엔 %",
    "원정 믿을맨 %",
    "% 믿고 원정",
    "적지에서도 %",
    "원정 필승 %",
    "원정도 안방 %"
  ]
};
  const labels={assist:'한 경기 도움 3개',hat:'해트트릭',late:'90분 뒤 결승골',turn:'0-2에서 역전승',streak:'5경기 연속골',save:'페널티 선방',away:'원정 5연승'};
  function hash(t){let v=7;for(const c of t)v=(Math.imul(31,v)+c.codePointAt(0))>>>0;return v;}
  const name=v=>Y.cleanName(String(v||'')).trim(), day=v=>String(v||'').slice(0,10);
  const short=(s,n)=>Array.from(s).slice(0,n).join('');
  const saves=d=>Y.careerKey(d,'fcwords')+'.'+encodeURIComponent(d.club);
  function keepSave(d,id,n,score=''){
    if(!d?.season || !id || !n || Y.isHelper || d.archive || day(id)>day(d.gameDate))return;
    const k=saves(d), L=Y.loadJson(k,[])||[];
    const a=L.filter(v=>v[0]!==id && day(v[0])<=day(d.gameDate));
    a.push([id,name(n),score]);Y.saveJson(k,a.slice(-40));
  }
  function build(d,list){
    const G=Y.mods.clubgoal;
    if(!G || !d?.season || !d.club)return [];
    const year=parseInt(d.season), start=String(d.season).includes('/')?'-07-01':'-01-01';
    const book=[...G.count(d,list).by.values()].filter(({r,t})=>
      (!d.clubJoined || t>=day(d.clubJoined)) && (r.season?r.season===d.season:t>=year+start && t<(year+1)+start));
    const savesById=new Map((Y.loadJson(saves(d),[])||[]).map(v=>[v[0],v]));
    const squad=new Set((d.squad||[]).map(p=>name(p?.name)).filter(Boolean));
    const fixtures=(d.fixtures||[]).filter(f=>f?.d && !f.friendly && !Y.isFriendlyComp(f.c||f.comp)).sort((a,b)=>a.d<b.d?-1:1);
    let prev='',fi=0,run=new Map(),away=0, L=[];
    for(const {r,t,k,n,h} of book) {
      while(fi<fixtures.length && day(fixtures[fi].d)<t){
        const f=fixtures[fi++];
        if(day(f.d)>prev){run.clear(); if(!f.h) away=0;}
      }
      prev=t;
      const against=+(h?r.as:r.hs), won=n>against;
      const a=G.events(r,h), b=G.events(r,!h);
      const good=v=>!v.og && v.k!=='og' && name(v.who) && !/^(모름|unknown|\?)$/i.test(name(v.who));
      const scores=new Map(),assists=new Map(), hits=new Map(),birth=new Map();
      const plus=(m,n)=>m.set(n,(m.get(n)||0)+1);
      function touch(kind,n,born){
        if(!n)return;
        const key=kind+'|'+n;
        hits.set(key,true);
        if(born)birth.set(key,{kind,name:n});
      }
      const complete=a.length===n && b.length===against;
      if(a.length<=n)for(const v of a)if(good(v)){
        plus(scores,name(v.who));
        if(name(v.ast) && name(v.ast)!==name(v.who) && !/^(모름|unknown|\?|-)$/i.test(name(v.ast)))plus(assists,name(v.ast));
      }
      for(const [n,c] of assists)touch('assist',n,c>=3);
      const next=new Map();
      for(const [p,c] of scores){
        touch('hat',p,c>=3);
        const s=(run.get(p)||0)+1;next.set(p,s);
        touch('streak',p,s===5);
      }
      run=next;
      if(!h && !r.neutral){
        away=won?away+1:0;
        if(won)for(const p of scores.keys())touch('away',p,false);
      }
      if(complete && won){
        const all=(r.ev||[]).filter(v=>a.includes(v)||b.includes(v));
        const minute=v=>{const m=/^(\d+)(?:\s*\+\s*(\d+))?/.exec(String(v.tx||v.t||''));return m?+m[1]+(m[1]==='90'?+m[2]||0:0):0;};
        const order=all.every(v=>/^\d+\s*[-:]\s*\d+$/.test(v.sc||''));
        const seq=v=>order?v.sc.split(/[-:]/).reduce((x,y)=>x+(+y),0):minute(v);
        all.sort((a,b)=>seq(a)-seq(b));
        const scorer=all.filter(v=>!!v.home===h)[against];
        if(scorer && good(scorer)){
          const p=name(scorer.who);
          if(minute(scorer)>90)touch('late',p,true);
          if(against>=2 && all.slice(0,2).every(v=>!!v.home!==h) && (order || all.every(minute)))touch('turn',p,true);
          if(!h && !r.neutral && away===5)touch('away',p,true);
        }
      }
      const id=[r.date,r.home,r.away].join('|'), proof=savesById.get(id)||savesById.get(k);
      if(proof && (!proof[2] || proof[2]===n+'-'+against))touch('save',proof[1],true);
      for(const w of L){
        w.age++;
        if(!w.forgotten && hits.has(w.key)){w.hits++;w.age=0;w.last=k;}
      }
      for(const [key,x] of birth){
        if(L.some(w=>w.key===key))continue;
        const choices=bank[x.kind],tpl=choices[hash(k+key)%choices.length];
        const nick=short(x.name.split(/\s+/).pop(),12);   // a surname is never cut in the middle
        L.push({...x,key,text:tpl.replace('%',()=>nick),day:t,opp:h?r.away:r.home,
          hits:1,age:0,last:k,forgotten:squad.size>=11 && !squad.has(x.name)});
      }
      L.sort((a,b)=>a.forgotten-b.forgotten||a.age-b.age||b.hits-a.hits||b.day.localeCompare(a.day));
      L=L.filter((w,i)=>i<5||w.forgotten).slice(0,12);
    }
    return L;
  }
  function table(d){
    const L=build(d,Y.mcStore(d)?.list);
    if(!L.length)return '';
    return '<details data-fc-life="w" style="font-size:14px;line-height:1.65;overflow-wrap:anywhere;padding:11px 12px;text-align:left"><summary style="cursor:pointer;font-size:15px"><strong>유행어 사전</strong> · '+L.length+'개</summary>'+
      L.map(w=>'<div style="padding:11px 0;border-bottom:1px solid #8295ab50"><div style="display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center">'+
        '<b style="flex:1 1 120px;font-size:16px">'+E(w.text)+'</b><span style="font-size:13px;border-radius:6px;padding:1px 9px;background:'+
        (w.forgotten?'#8896a626':w.age>=8?'#d5a02f2b':'#13b68d2b')+'">'+(w.forgotten?'잊힘':w.age>=8?'가끔':'한창')+'</span>'+
        '<span>'+w.hits+'경기</span></div><div style="font-size:13px;opacity:.88">'+E(w.day)+' · '+E(w.opp)+'전 · '+E(w.name)+' · '+labels[w.kind]+'</div></div>').join('')+'</details>';
  }
  function recap(d){
    if(!Y.reviewFinal(d) || Y.loadJson('yagobi.fanchat',{})?.words===false)return '';
    const w=build(d,Y.mcStore(d)?.list).sort((a,b)=>b.hits-a.hits||a.age-b.age)[0];
    return w?'<section class="da-box" data-yg-extra="fcwords" style="padding:18px;font-size:15px;line-height:1.6;overflow-wrap:anywhere"><strong>올해의 유행어</strong><div style="font-size:22px;font-weight:750">“'+E(w.text)+'”</div>'+
      +w.day.slice(5,7)+'월 '+ +w.day.slice(8)+'일 '+E(w.opp)+'전에서 나온 말이에요. '+E(w.name)+' · '+labels[w.kind]+(w.hits>1?' · 그 뒤로 '+w.hits+'경기에서 들렸어요':'')+'</section>':'';
  }
  function speak(d,C,s,FC,people) {
    const P=C.prev;
    if(!P || P.wordsDone || s.scoreOK===false || !Y.mods.clubgoal)return [];
    const store=Y.mcStore(d), list=store?.list||[], [date,home,away]=C.id.split('|');
    if(!date || d.gameDate && day(date)>day(d.gameDate))return [];
    const same=r=>r && [r.date,r.home,r.away].join('|')===C.id;
    const live=store?.live, pt=live?.pts?.at(-1);
    const rec=live?.id===C.id && pt ? {date,home,away,hs:pt.hs,as:pt.as,comp:s.comp,ev:live.ev,neutral:P.bf?.neutral} : list.find(same) || (same(live)?live:null);
    if(!rec || rec.friendly || rec.hs==null || rec.as==null || +(s.mh?rec.hs:rec.as)!==s.us || +(s.mh?rec.as:rec.hs)!==s.ts || Y.isFriendlyComp(rec.comp))return [];
    P.wordsDone=1;
    if(P.pkKeeperName)keepSave(d,C.id,P.pkKeeperName,s.us+'-'+s.ts);
    else if(!Y.isHelper && !d.archive){
      const a=Y.loadJson(saves(d),[])||[];
      if(a.some(x=>x[0]===C.id))Y.saveJson(saves(d),a.filter(x=>x[0]!==C.id));
    }
    const k=[day(date),name(home),name(away)].join('|');
    const L=build({...d,gameDate:date},[...list.filter(r=>!same(r)),{...rec,season:d.season,mineHome:s.mh}])
      .filter(w=>!w.forgotten && w.last===k && !(C.prev?.bf?.neutral && w.kind==='away'));
    if(!L.length || !people.length)return [];
    const reg=w=>w.reg || FC?.fans?.[w.nick]?.reg;
    const first=people.find(reg)||people[hash(C.id)%people.length];
    const newbie=people.find(w=>!reg(w) && w!==first && (FC?.fans?.[w.nick]?.n||0)<=4);
    const w=L[0];
    if(w.hits>1 && reg(first) && newbie && hash(C.id+w.text)%4===0) {
      return [[newbie,w.text+' 무슨 뜻이에요?'],[first,w.day.slice(5).replace('-','/')+' '+short(w.opp,9)+'전 '+labels[w.kind]+' 때부터요']];
    }
    return L.slice(0,2).map((w,i)=>[i?people.find(p=>p!==first)||first:first,w.text+'!']);
  }
  Y.mods.fcwords={build,table,html:recap,recap,speak,keepSave};
})();
