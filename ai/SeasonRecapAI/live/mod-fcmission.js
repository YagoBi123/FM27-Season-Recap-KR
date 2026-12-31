/* 후원 미션. Live results are provisional until the room's existing match settlement. */
(function () {
  'use strict';
  const Y=window.YG, esc=Y.esc;
  const rules={first:['첫 골',15],catch:['따라가기',30],guard:['지키기',20],
    wait:['기다림',40],rival:['라이벌',50],record:['기록',40]};
  const date=x=>String(x||'').slice(0,10);
  const valid=(C,d,lead)=>!!(lead&&!Y.isHelper&&d&&!d.archive&&C?.prev&&C.id&&!C.rep&&!C.syncAt);
  const number=x=>Number.isFinite(+x)?Math.max(0,Math.floor(+x)):0;
  const coin=x=>Math.round(number(x)/1000).toLocaleString('ko-KR');
  function split(mpay,amount) {
    const total=number(mpay), mission=Math.min(total,number(amount));
    return {normal:total-mission,mission};
  }
  function player(rows,p) {
    const list=(rows||[]).filter(q=>q && (q.id && p.id ? String(q.id)===String(p.id) : q.name===p.name));
    return list.length===1?list[0]:null;
  }
  function waiting(d,s,m) {
    const starters=(s.men||[]).slice(0,11).filter(p=>{
      if(!p?.name||p.goals==null||p.on>0||p._cameOn||p._gone||p.off>0||+p.goals!==0||!player(s.men,p))return false;
      const sq=player(d.squad,p);
      const pos=Y.mcBitPos?.(p)||p._ps||p.pos||sq?.group||sq?.pos||'';
      return /^(?:ST|FW|CF|FWD|STRIKER|FORWARD)\b|^(?:중앙 )?공격수|스트라이커/i.test(pos);
    });
    if(!starters.length)return;
    const seen=new Set(), games=[];
    for(const r of Y.mcStore?.(d)?.list||[]) {
      const day=date(r.date), home=r.mineHome??(r.home===d.club);
      if(!day||day>=date(m.date)||seen.has(day)||(home?r.home:r.away)!==d.club||
         r.friendly||Y.isFriendlyComp?.(r.comp))continue;
      seen.add(day);games.push([day,home?r.hMen:r.aMen]);
    }
    games.sort((a,b)=>a[0]<b[0]?1:-1);
    return starters.find(p=>{
      let n=0;
      for(const [,team] of games) {
        if(!team?.length)break;
        const q=player(team,p);
        if(!q){if(team.some(t=>t?.name===p.name))break;continue}
        if(q.goals==null||+q.goals!==0)break;
        if(++n===6)return true;
      }
      return false;
    });
  }
  function sponsors(C) {
    const busy=new Set((C.tick||[]).filter(x=>x.wait&&!x.mission).map(x=>x.nick));
    if(C.evd?.plg)busy.add(C.evd.plg.n);
    for(const x of C.prev.missions||[]) {busy.add(x.nick);busy.add(x.plus)}
    return (C.roster||[]).filter(w=>w?.nick&&!w.staff&&!w.cc&&!busy.has(w.nick)&&
      !/^(rival|mom|troll|bj|mgr)$/.test(w.per)&&!(w.mutedTill>Date.now()));
  }
  function choose({C,FC,d,m,s,scale,half},list) {
    const {us:u,ts:v,min:t}=s;
    if(s.so||C.so||s.pso||s.paused||s.done||C.over||C.waitPk||C.quick||C.ccNick||C.spW||
       half==='ht'||/half[ -]?time|^ht$|하프타임|shoot|승부차기|^pk$|full.?time/i.test(s.per||'')||
       !Number.isFinite(t)||t<0||t>88||v-u>=2||C.dqPg&&!C.dqPg.done)return;
    const pool=sponsors(C), fan=pool.find(w=>!(w.reg||FC.fans?.[w.nick]?.reg))||pool[0];
    if(!fan)return;
    const unused=k=>!list.some(x=>x.k===k);
    let k,title,p,goal;
    if(v===u+1&&unused('catch')) {k='catch';title=(t+15)+'분까지 동점'}
    else if(u===v+1&&t>=75&&unused('guard')) {k='guard';title='남은 시간 실점하지 않기'}
    else if(unused('record')&&(goal=Y.mods.clubgoal?.close(d,m,u))) {k='record';title='오늘 구단 '+goal.target+'호 골'}
    else if(unused('rival')&&(C.prev.bf?.derby||C.bm?.kind==='derby')&&u-v<2) {k='rival';title='라이벌전 두 골 차 승리'}
    else if(unused('wait')&&t<60&&(p=waiting(d,s,m))) {k='wait';title=Y.lastName(p.name)+'의 골'}
    else if(!u&&!v&&t<30&&half!=='2h'&&unused('first')) {k='first';title='전반 안에 선제골'}
    if(!k)return;
    // At most twice the base, so a rich league keeps the gaps between easy and hard missions.
    const am=1000*Math.max(1,Math.round(rules[k][1]*Math.min(2,+scale||1)));
    return {k,title,start:t,u,v,am,nick:fan.nick,result:'open',
      name:p?.name,id:p?.id,need:goal?u+goal.left:undefined,target:goal?.target};
  }

  // Use the room's released score and the same match's existing events only.
  // A missing minute or a partial event list never invents a time-limited win.
  function evidence({C,d,m,s}) {
    const S=Y.state?.mcS||Y.mcStore?.(d), r=S?.live?.id===C.id?S.live:
      (S?.list||[]).find(g=>g.id===C.id||[g.date,g.home,g.away].join('|')===C.id);
    const ev=(r?.ev||m?.ev||[]).filter(g=>g&&g.k==='goal'&&!g.cancelled&&!g.void&&!g.so&&!g.shootout);
    if(!ev.length||ev.length!==s.us+s.ts||ev.some(g=>g.home==null||g.t==null||!Number.isFinite(+g.t)))return;
    ev.sort((a,b)=>a.t-b.t);
    let u=0,v=0;
    const points=ev.map(g=>{
      const ours=!!g.home===(s.mh??r?.mineHome??(C.id.split('|')[1]===d.club));
      if(ours)u++;else v++;
      return {u,v,t:+g.t,ours,who:!g.og&&g.who,first:g.hf===1||g.hf==='1h'||/^45\+/.test(g.tx||'')||g.hf!==2&&+g.t<=45};
    });
    if(u===s.us&&v===s.ts)return points;
  }
  function witness(C,key) {
    const g=C.prev.fanGoals?.[key];
    return g&&(g.cut||g.dip||g.meta&&Y.cancelledGoal?.(g.meta))?null:(g?.rid||'');
  }
  function decide(x,ctx,final,points) {
    const {C,s,half}=ctx, {us:u,ts:v,min:t}=s;
    const pending=final?'lost':'open', first=x.k==='first';
    if(u<x.u||v<x.v||t<x.start) {delete x.hit;return 'lost'}
    if(x.k==='guard')return v>x.v?'lost':final?'won':'open';
    if(x.k==='rival')return final?(u-v>=2?'won':'lost'):'open';
    if(x.k==='record')return u>=x.need&&witness(C,'us'+x.need)!=null?'won':pending;
    const hit=x.hit;
    const generation=hit&&witness(C,'us'+hit.u);
    if(hit&&(u<hit.u||v<hit.v||generation===null||generation&&hit.rid&&generation!==hit.rid))delete x.hit;
    if(x.k==='wait') {
      const p=player(s.men,x);
      if(u<=x.u||p&&p.goals!=null&&+p.goals===0&&!points&&!C.quick)delete x.hit;
      const scorer=points?.find(g=>g.ours&&g.u>x.u&&g.who===x.name);
      const complete=points&&points.filter(g=>g.ours).every(g=>g.who);
      if(complete&&!scorer)delete x.hit;
      if(u>x.u&&(scorer||!complete&&(p?.goals>0||s.scorerOK&&s.t3Scorer===x.name))) {
        const slot=scorer?.u||u, rid=witness(C,'us'+slot);
        if(rid!=null&&!x.hit)x.hit={u:slot,v:x.v,rid};
      }
      return x.hit?'won':pending;
    }
    const deadline=x.start+15;
    if(points) {
      const goal=first?(points[0].ours&&points[0].first?points[0]:null):
        points.find(g=>g.ours&&g.u>x.u&&g.v>=x.v&&g.u===g.v&&g.t>=x.start&&g.t<=deadline);
      if(!goal)delete x.hit;
      else {
        const rid=witness(C,'us'+goal.u);
        if(rid!=null)x.hit={u:goal.u,v:goal.v,rid};
      }
    } else if(!x.hit&&u>x.u&&(!C.quick||!final)) {
      const ok=first?!v&&half!=='2h'&&(t<=45||half==='1h'&&!final):u===v&&t<=deadline;
      const slot=first?1:u,rid=witness(C,'us'+slot);
      if(ok&&rid!=null)x.hit={u:slot,v,rid};
    }
    if(x.hit)return 'won';
    if(first?(v>0||half==='ht'||half==='2h'||t>51):t>deadline)return 'lost';
    return pending;
  }
  function refresh(x,ctx,final,points) {
    const {C,s,FC}=ctx, result=decide(x,ctx,final,points);
    const end=x.k==='catch'?x.start+15:x.k==='first'?45:90;
    const p=result==='open'?Math.min(99,Math.max(1,Math.round(100*(s.min-x.start)/Math.max(1,end-x.start)))):100;
    if(result==='open'&&p>=35&&!x.plus&&!final&&!s.so&&ctx.half!=='ht') {
      const fan=sponsors(C).find(w=>w.reg||FC.fans?.[w.nick]?.reg);
      const extra=1000*Math.min(Math.floor(x.am/4000),100-x.am/1000);
      if(fan&&extra>0) {x.plus=fan.nick;x.extra=extra;x.am+=extra}
    }
    if(x.result!==result)x.until=result==='open'?0:Date.now()+(result==='won'?8000:6000);
    x.p=p;x.result=result;
  }
  function show(ctx,list) {
    const {C,api}=ctx, now=Date.now();
    const current=list.find(x=>x.result==='open')||list.slice().reverse().find(x=>x.until>now);
    C.missionActive=!!current;
    C.missionWon=list.reduce((n,x)=>n+(x.result==='won'?x.am:0),0);
    for(const x of list) {
      const step=x.result==='open'?Math.max(1,Math.floor(x.p/5)*5):x.p;   // the bar moves in steps of five: every match minute redrew and saved the whole chat
      const sig=current===x?[step,x.result,x.am].join('/'):'';
      if((x.shown||'')===sig&&(!sig||!C.tick||C.tick.some(i=>i.id===x.cid&&i.mission)))continue;
      const {k,title,am,plus,extra,result,nick}=x, p=step;
      const ms=result==='open'?3*3600000:Math.max(1,x.until-now);
      x.shown=sig;
      if(sig&&x.cid&&api?.chipMission?.(x.cid,ms,{k,title,p,am,plus,extra,result}))continue;   // the same chip, new numbers
      if(x.cid&&(!C.tick||C.tick.some(i=>i.id===x.cid&&i.mission)))api?.unchip?.(x.cid);
      x.cid=0;
      if(!sig)continue;
      x.cid=api?.chip?.({nick,ms,mission:{k,title,p,am,plus,extra,result}})||0;
    }
  }
  // Loaded with the live chat. Restore only this club's current match, never
  // an already paid game or a later point in a rewound one.
  function live(ctx,k,stSave) {
    const {C,FC,d,m,s}=ctx;
    if(C.prev.missionKey!==k) {
      C.prev.missionKey=k; C.prev.missionUsed=0; delete C.prev.missionCheck;
      C.prev.missions=[];
      C.missionWon=0; C.missionActive=false;
      const prior=Y.loadJson(k+'.live',null);
      if(prior?.id===C.id && prior.day<=date(d.gameDate || m.date) && prior.min<=s.min+1 && !FC.paid?.[C.id]) {
        C.prev.missions=prior.items||[];
        C.prev.missionUsed=Math.max(0,Math.min(2,prior.used|0));
      }
    }
    ctx.save=()=>{
      Y.saveJson(k+'.live',{id:C.id,day:date(d.gameDate || m.date),min:s.min,used:C.prev.missionUsed||0,items:C.prev.missions});
      stSave(true);
    };
    tick(ctx);
  }
  function tick(ctx) {
    const {C,FC,d,m,s,lead,enabled,save}=ctx;
    if(!valid(C,d,lead)||!FC||!m||!s||C.settled||C.lost)return;
    const P=C.prev;
    if(!enabled) {
      if(P.missions?.length) {
        for(const x of P.missions)if(x.cid)ctx.api?.unchip?.(x.cid);
        P.missionUsed=(P.missionUsed||0)+P.missions.length; P.missions=[]; C.missionActive=false; C.missionWon=0; save?.();
      }
      return;
    }
    if(C.spW||s.scoreOK===false||C.so||s.so||C.over||s.done||
      !Number.isInteger(s.us)||!Number.isInteger(s.ts))return;
    const key=l=>JSON.stringify(l,(k,v)=>k==='p'||k==='shown'?undefined:v);   // progress alone needs no save, it is worked out again
    const list=P.missions||(P.missions=[]), before=key(list);
    while(list.length&&list.at(-1).start>s.min+1){const x=list.pop();if(x.cid)ctx.api?.unchip?.(x.cid);delete P.missionCheck}
    const points=list.length&&s.us+s.ts?evidence(ctx):null;
    for(const x of list)refresh(x,ctx,false,points);
    if(list.length+(P.missionUsed||0)<2&&!list.some(x=>x.result==='open'||x.until>Date.now())) {
      const sig=[s.min,s.us,s.ts,s.paused,ctx.half,!!C.prev.bf?.derby,s.men?.length,list.length].join('/');
      if(P.missionCheck!==sig) {
        P.missionCheck=sig;
        const x=choose(ctx,list);
        if(x) {list.push(x);refresh(x,ctx,false,points)}
      }
    }
    show(ctx,list);
    if(before!==key(list))save?.();
  }
  // Called inside econSettle after its replay, leader and saved-payment checks.
  // Never credit a second wallet. Even instant results split only the actual pay.
  function settle(ctx) {
    const {C,FC,d,s,mpay,lead,enabled}=ctx;
    if(!valid(C,d,lead)||!enabled||!FC||!s||C.lost||!C.prev.missions?.length)return 0;
    const list=C.prev.missions,season=d.season||date(C.id).slice(0,4);
    if(FC.missionYear?.season!==season)FC.missionYear={season,games:[]};
    const games=FC.missionYear.games;
    if(games.some(g=>g.id===C.id))return 0;
    const points=evidence(ctx), r=[];
    let remaining=number(mpay);
    for(const x of list) {
      refresh(x,ctx,true,points);
      const pay=split(remaining,x.result==='won'?x.am:0);
      if(x.result==='won')x.am=pay.mission;
      remaining=pay.normal;
      r.push([x.k,pay.mission]);
    }
    games.push({id:C.id,r});
    show(ctx,list);
    C.missionActive=false;
    return number(mpay)-remaining;
  }
  function book(d,FC,k) {
    if (!FC.missionYear || FC.missionYear.k!==k || FC.missionYear.season!==d.season) {
      FC.missionYear=Y.loadJson(k,null);
      if (FC.missionYear?.season!==d.season) FC.missionYear={k,season:d.season,games:[]};
    }
    return FC.missionYear;
  }
  // Keep wallet mutations in the chat. Only label a paid receipt and its log row.
  function record(ctx,year,receipt,row) {
    const {C,FC,mpay}=ctx, prior=year.games.find(g=>g.id===C.id);
    const amount=prior?prior.r.reduce((n,r)=>n+r[1],0):settle(ctx);
    receipt.mission=Math.max(0,Math.min(mpay,+amount||0));
    receipt.normal=mpay-receipt.mission;
    delete receipt.pendingMission;
    FC.missionYear.k=C.prev.missionKey;
    Y.saveJson(C.prev.missionKey,FC.missionYear);
    if (row && row.day===date(C.id)) {
      row.mission=receipt.mission;
      row.normal=receipt.normal;
    }
  }
  function chip(x) {
    const a=x.mission,ok=a.result==='won',fail=a.result==='lost', pct=Math.min(100,number(a.p));
    const [bg,edge,ink]=ok?['#173e2e','#5bce98','#c2f9d9']:fail?['#282e35','#8d99a6','#eef1f5']:['#302716','#f4c45a','#fff2c9'];
    const amount=fail?'0코인':(ok?'+':'')+coin(a.am)+'코인';
    const text=ok?'미션 성공':fail?'미션 끝':x.nick+(a.plus?' 외 1명':'');
    const tip=x.nick+' · '+a.title+(a.plus?' · '+a.plus+'님이 '+coin(a.extra)+'코인을 보탰어요':'');
    return '<button type="button" class="fc-tk fc-mission" data-fctk="'+number(x.id)+'" data-at="'+number(x.at)+'" title="'+esc(tip)+'" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;width:clamp(200px,100%,300px);max-width:100%;flex:none;box-sizing:border-box;padding:6px 10px;border-radius:9px;border:1px solid '+edge+';background:'+bg+';color:'+ink+';font-size:13px;line-height:1.35;white-space:normal;text-align:left;overflow-wrap:anywhere">'+
      '<b style="font-weight:500">'+esc(text)+'</b><b style="text-align:right">'+amount+'</b>'+
      '<strong style="grid-column:1/-1;font-size:14px">'+esc(a.title)+'</strong>'+
      '<b style="grid-column:1/-1;display:block;height:4px;border-radius:2px;background:#ffffff30;margin-top:3px"><b style="display:block;border-radius:inherit;height:100%;background:'+edge+';width:'+pct+'%"></b></b></button>';
  }
  function table(C,FC,d) {
    const year=FC?.missionYear;
    const games=year&&year.season===(d.season||date(C?.id).slice(0,4))?year.games:[];
    const rows=games.filter(g=>!d.gameDate||date(g.id)<=date(d.gameDate)).flatMap(g=>g.r);
    const count=rows.filter(r=>r[1]>0).length, sum=rows.reduce((n,r)=>n+number(r[1]),0);
    if(!rows.length)return '';
    return '<details data-fc-life="m" style="font-size:14px;padding:11px 12px;border-radius:12px;background:#8296ad15;margin-top:12px">'+
      '<summary style="cursor:pointer;font-size:15px"><strong>올해 미션 '+rows.length+'개 중 '+count+'개 성공</strong> · <b>+'+coin(sum)+'코인</b></summary>'+
      Object.keys(rules).filter(k=>rows.some(r=>r[0]===k)).map(k=>{
        const results=rows.filter(r=>r[0]===k), win=results.filter(r=>r[1]>0).length;
        return '<div style="display:grid;grid-template-columns:4.4em minmax(0,1fr) auto;align-items:center;gap:8px;padding:7px 0;font-size:13px"><b>'+rules[k][0]+'</b>'+
          '<div style="display:flex;gap:3px;flex-wrap:wrap">'+results.map(r=>'<span title="'+(r[1]?'성공 · '+coin(r[1])+'코인':'미달성')+'" style="width:16px;height:14px;border-radius:4px;background:'+(r[1]?'#46b887':'#8296ad59')+'"></span>').join('')+'</div>'+
          '<b style="font-variant-numeric:tabular-nums">'+win+' / '+results.length+'</b></div>';
      }).join('')+'</details>';
  }
  Y.mods.fcmission={live,book,record,tick,settle,chip,table,split};
})();
