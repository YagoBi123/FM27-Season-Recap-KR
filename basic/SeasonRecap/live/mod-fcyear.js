(function(){
  'use strict';
  const Y=window.YG, E=Y.esc, day=x=>String(x||'').slice(0,10);
  const tag=y=>String(y).slice(-2)+'학번';
  function year(d,iso){
    const t=day(iso), now=day(d?.gameDate), season=String(d?.season||'');
    if(!/^\d{4}(?:\/\d{2,4})?$/.test(season) || !/^\d{4}-\d\d-\d\d$/.test(t) || !now || t>now)return 0;
    const [y,m,n]=t.split('-').map(Number);
    if(y<1000 || m<1 || m>12 || n<1 || n>new Date(Date.UTC(y,m,0)).getUTCDate())return 0;
    return season.includes('/') && m<7?y-1:y;
  }
  const eligible=w=>w && !w.cc && !w.staff && !/^(rival|mom|bj|mgr)$/.test(w.per);
  function group(d,w,FC,C) {
    if(C?.ccNick || !eligible(w))return 0;
    const f=FC?.fans?.[w.nick];
    if(!eligible(f))return 0;
    const y=year(d,f.since);
    return y<=parseInt(d.season)?y:0;
  }
  function badge(d,w,FC,C,all){   // in the chat only from an earlier season: a first season would mark every line
    const y=group(d,w,FC,C);
    return y && (all || y<parseInt(d.season))?'<i class="fc-bd" style="font-size:13px;line-height:1.35;white-space:nowrap;color:inherit;background:#669cca36;padding:1px 5px;border-radius:5px" title="'+y+'시즌에 처음 왔어요">'+tag(y)+'</i>':'';
  }
  function cohorts(d,FC,C,people){
    const g=new Map();
    if(!d?.club || C?.ccNick)return [];
    const roster=people || Object.keys(FC?.fans||{}).map(nick=>({nick}));
    for(const w of roster){
      const y=group(d,w,FC,C);
      if(!y)continue;
      if(!g.has(y))g.set(y,[]);
      g.get(y).push(w);
    }
    return [...g.keys()].sort((a,b)=>a-b).map(y=>({
      y, members:g.get(y),fresh:y===parseInt(d.season),
      up:y<parseInt(d.season) && (d.careerSeasons||[]).some(r=>r && r.club===d.club && !r.current && r.tone==='up' && /^\d{4}(?:\/\d{2,4})?$/.test(r.season) && parseInt(r.season)===y)
    }));
  }
  function table(d,FC,C){
    const rows=cohorts(d,FC,C);
    if(!rows.length)return '';
    const max=Math.max(...rows.map(r=>r.members.length));
    return '<details data-fc-life="y" style="padding:11px 12px;font-size:14px;line-height:1.65;overflow-wrap:anywhere;text-align:left">'+
      '<summary style="cursor:pointer;font-size:15px"><strong>팬 학번</strong> · '+tag(rows[0].y)+(rows.length>1?'부터 '+tag(rows.at(-1).y)+'까지':'')+'</summary><div style="font-size:13px;opacity:.85">처음 함께한 시즌으로 나눴어요.</div>'+
      rows.map(({y,up,fresh,members},i)=>'<div style="padding-top:14px"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">'+
        badge(d,members[0],FC,C,1)+'<b>'+members.length+'명</b><span style="margin-left:auto;font-size:13px">'+
        (up?'승격한 해':fresh?'올해부터':!i?'첫 학번':'')+'</span></div>'+
        '<div style="height:5px;margin:7px 0;border-radius:3px;background:#7b8ea42b"><div style="border-radius:3px;height:100%;width:'+100*members.length/max+'%;background:'+(fresh?'#19afa1':'#6d94d1')+'"></div></div>'+
        '<div style="font-size:13px">'+members.slice(0,5).map(w=>E(w.nick)).join(' · ')+(members.length>5?' 외 '+(members.length-5)+'명':'')+'</div></div>').join('')+'</details>';
  }
  function speak(d,C,s,FC,people) {
    if(!C?.prev || C.over || C.so || C.spW || C.prev.yearTalk || C.ccNick || !s?.scoreOK || s.min<12 || s.min>73 || s.so || s.done || !people?.length)return [];
    const L=cohorts(d,FC,C,people);
    if(L.length<2)return [];
    let seed=0;
    for(const c of String(C.id))seed=(Math.imul(seed,37)+c.codePointAt(0))>>>0;
    const newest=L.at(-1), prior=L.slice(0,-1), senior=prior.find(x=>x.up)||prior[seed%prior.length];
    const pick=q=>q.members[seed%q.members.length], a=pick(newest), b=pick(senior);
    const question=newest.fresh?
      ['올해 왔어요. 다들 오래되셨어요?','다들 첫 시즌엔 어땠어요?','처음 왔어요. 기억나는 순간 있어요?','다들 언제부터 팬이셨어요?']:
      ['첫 시즌 기억나세요?','처음 응원할 때 어땠어요?','기억에 남는 순간 하나만요','우리 처음 만난 시즌 생각나요'];
    const first=senior.y===cohorts(d,FC,C)[0]?.y;
    const answer=senior.up?
      ['저는 승격하던 해부터요!','승격한 해에 왔어요. 아직도 생생해요','첫해에 승격해서 신났죠','승격하던 시즌부터 여기 있었어요']:
      first?['첫 학번이에요. 힘들 때도 같이 봤죠','힘든 날도 같이 보니 버틸 만했죠','힘들 땐 여기서 같이 응원해요','첫 학번이에요. 오래 같이 봐요']:
      ['처음엔 저도 눈팅만 했어요','첫날부터 소리 질렀죠 ㅋㅋ','처음 여기서 같이 골 외친 순간이요','저는 '+tag(senior.y)+'이에요. 반가워요'];
    const i=seed%4;
    C.prev.yearTalk=1;
    return [[a,question[i]],[b,answer[i]]];
  }
  Y.mods.fcyear={year,cohorts,badge,table,speak};
})();
