/* 오늘의 맞대결 · The main window owns one pair. Both boards get its same, short turn. */
(function(Y){
  'use strict';
  if(!Y || Y.mods.faceoff)return;
  const day=s=>String(s||'').slice(0,10);
  const name=s=>Y.cleanName(String(s||'')).replace(/[<>&\x00-\x1f]/g,'').trim();
  const short=s=>{
    const k=Array.from(name(s)),v=k.length<=9?k:Array.from(name(Y.lastName?.(s)||s));
    return v.length<=9?v.join(''):v.slice(0,8).join('')+'…';
  };
  const num=x=>x!=null && x!=='' && Number.isFinite(+x) && +x>=0 ? +x : null;
  const rate=p=>num(p?.rating)>0 && +p.rating<=10 ? +p.rating : null;
  const out=p=>p && (p.gone || p.red || p._mtOff===true || num(p.off)!=null);
  const status=(m,h)=>[h?m.hMen:m.aMen,h?m.aMen:m.hMen].map(a=>Array.isArray(a)?a:[]);
  const side=(d,m)=>m.mineHome==null?name(m.home)===name(d.club):!!m.mineHome;
  const id=(d,m)=>JSON.stringify([d.career,d.club,d.season,day(m.date),m.home,m.away]);
  const run=m=>String(m.gcRun||m.gcStart||'');
  const replay=m=>/^(1|true)$/i.test(m?.replay);
  const minute=m=>{
    const q=/^\s*(\d+)(?::\d\d|['′]?\s*$)/.exec(m?.time||'');
    return q?+q[1]:Y.mcMinute(m);
  };
  const key=d=>Y.careerKey(d,'faceoff');
  function enabled(){
    try{return !Y.isHelper && localStorage.getItem('yagobi.board.card.face')!=='off';}
    catch(_){return !Y.isHelper;}
  }
  function present(d,m) {
    return !!(d?.club && m?.date && m.live && !m.done && !d.archive && enabled() &&
      !replay(m) && !/shoot|penalt|full.?time|승부차기/i.test(m.period||'') &&
      day(d.gameDate)>=day(m.date) && name(side(d,m)?m.home:m.away)===name(d.club));
  }
  const posName={RB:'오른쪽 수비',LB:'왼쪽 수비',RWB:'오른쪽 윙백',LWB:'왼쪽 윙백',RW:'오른쪽 윙',LW:'왼쪽 윙',
    RM:'오른쪽 미드필더',LM:'왼쪽 미드필더',CB:'중앙 수비',SW:'중앙 수비',ST:'공격수',CF:'공격수',CAM:'공격형 미드필더'};
  const cardPlayer=slot=>({n:name(slot.man.name),no:num(slot.man.no),pos:slot.pos});
  function find(men,who) {
    const all=men.filter(p=>p && name(p.name)===who.n);
    if(all.length===1)return all[0];
    const same=all.filter(p=>who.no && +p.no===who.no);
    return same.length===1?same[0]:null;
  }
  // LiveMatch.Man.goals is today's number. The existing league scoring list
  // is the only source for the fallback with a centre-back.
  function leader(d,opp) {
    const stats=d.stats;
    if(!stats || stats.season && stats.season!==d.season || stats.club && stats.club!==d.club ||
       day(stats.date)>day(d.gameDate))return '';
    const board=(stats.league||[]).find(x=>x && /^(?:득점|골|최다 득점|득점 순위|goals|top goalscorers?)$/i.test(String(x.title||'').trim()));
    if(!board || day(board.kept)>day(d.gameDate))return '';
    const rows=(board.rows||[]).filter(r=>r?.name && name(r.team)===name(opp) && num(r.value)>0);
    return name(rows.sort((a,b)=>+b.value-+a.value)[0]?.name);
  }
  function pick(d,m) {
    const h=side(d,m), [us,them]=status(m,h);
    const slots=L=>L.filter(p=>p?.name && !out(p)).map(man=>({man,pos:Y.mcBitPos(man)})).filter(s=>s.pos);
    const A=slots(us),B=slots(them);
    if(!A.length||!B.length)return null;
    const wings=L=>L.filter(s=>/^(LW|RW|LM|RM)$/.test(s.pos)).sort((a,b)=>(rate(b.man)||0)-(rate(a.man)||0));
    const pack=(a,b)=>{
      const one=cardPlayer(a),two=cardPlayer(b);
      return one.n && two.n && find(us,one) && find(them,two)?[one,two]:null;
    };
    for(const b of wings(B)){const a=Y.facingSlot(b.pos,A);if(a)return pack(a,b);}
    for(const a of wings(A)){const b=Y.facingSlot(a.pos,B);if(b)return pack(a,b);}
    const star=leader(d,h?m.away:m.home);
    const b=star && B.find(s=>name(s.man.name)===star);
    const a=A.find(s=>s.pos==='CB'||s.pos==='SW');
    return a&&b?pack(a,b):null;
  }
  const metrics=[['rating','평점'],['dribbles','드리블'],['tackles','태클'],['keyPasses','키패스'],['interceptions','가로채기'],['shots','슈팅']];
  function measures(a,b){
    const rows=[];
    for(const [k,label] of metrics){
      const v=p=>k==='rating'?rate(p):num(p?.[k]);
      const x=v(a),y=v(b);
      if(x==null || y==null)continue;
      const show=t=>k==='rating'?t.toFixed(1):String(t);
      rows.push({k:label,a:show(x),b:show(y)});
      if(rows.length===4)break;
    }
    return rows;
  }
  function previous(d,m,pair){
    let found='',when='';
    for(const r of Y.mcStore(d).list || []){
      const date=day(r?.date);
      if(!date || date>=day(m.date) || date<=when || r.live || r.done===false || r.restored ||
         r.career && r.career!==d.career || r.club && r.club!==d.club)continue;
      const h=side(d,r);
      if(name(h?r.home:r.away)!==name(d.club))continue;
      const [us,them]=status(r,h), a=find(us,pair[0]), b=find(them,pair[1]);
      if(!a || !b || !(rate(a)&&rate(b)) || (num(a.on)??0)>=(num(b.off)??Infinity) ||
        (num(b.on)??0)>=(num(a.off)??Infinity))continue;
      when=date;
      found='지난 맞대결 평점 '+rate(a).toFixed(1)+' : '+rate(b).toFixed(1);
    }
    return found;
  }

  let current=null;
  // Only an identified run is safe to resume. Keep no history of the match here.
  function save(d,s){
    if(!s.run || Y.isHelper)return;
    const {id,run,pair,seen,untilMinute,ratings,rows,last}=s;
    try {localStorage.setItem(key(d),JSON.stringify({id,run,pair,seen,untilMinute,ratings,rows,last}));}catch(_){}
  }
  function observe(d) {
    const m=d?.liveMatch?.match;
    if(!present(d,m) || !(Y.mcMinute(m)>0) || /^0+:00$/.test(m.time||'') || /pre.?match|not.?started/i.test(m.period||''))return;
    const mid=id(d,m),token=run(m), t=minute(m);
    if(t==null)return;
    if(current && (current.id!==mid || token && current.run && current.run!==token))current=null;
    if(!current){
      const prev=token && Y.loadJson(key(d),null);
      const saved=prev && prev.id===mid && prev.run===token && prev.pair?.length===2 && prev.last<=t ? prev:null;
      const pair=saved?.pair || pick(d,m);
      if(!pair)return;
      current={id:mid,run:token,pair,seen:saved?.seen||[],untilMinute:saved?.untilMinute,
        ratings:saved?.ratings,rows:saved?.rows,prior:previous(d,m,pair),last:t};
      save(d,current);
    }
    const s=current;
    if(!s.run && token){s.run=token;save(d,s);}
    if(s.untilMinute!=null)return s;
    const [us,them]=status(m,side(d,m)), a=find(us,s.pair[0]), b=find(them,s.pair[1]);
    s.ready=!!(a && b);
    const off=[a,b].filter(out);
    if(off.length){
      s.untilMinute=Math.min(t,...off.map(p=>num(p.off)??t));
      if(s.untilMinute===t && a && b || !s.ratings && a && b){
        s.ratings=[rate(a),rate(b)];s.rows=measures(a,b);
      }
      s.lease=null;
      save(d,s);
      return s;
    }
    if(s.ready){
      s.rows=measures(a,b);s.ratings=[rate(a),rate(b)];
      s.last=t;
    }
    return s;
  }

  function card(s,t,now,base) {
    const metric=s.rows, first=metric[0], pair=s.pair.map(p=>({n:short(p.n),no:p.no,pos:posName[p.pos]||p.pos}));
    const top=pair.map(p=>(p.no?p.no+' ':'')+p.n).join(' 대 ');
    // The native story accepts three key/value rows. The headline carries
    // the fourth measurement and the existing subtitle carries the past meeting.
    return {k:'stake',key:'face',tag:'오늘의 맞대결',saidAt:now,saidMs:6500,c1:base?.c1,c2:base?.c2,
      top,main:first.k+' '+first.a+' : '+first.b,sub:s.prior,
      rows:metric.slice(1).map(r=>({k:r.k,a:'',b:r.a+' : '+r.b})),
      face:{pair,metric,t}};
  }
  function turn(d,m,now,clock,busy,priority,base,otherGoal) {
    const s=current;
    if(!s || !present(d,m) || s.id!==id(d,m) || s.run && run(m) && run(m)!==s.run ||
        s.untilMinute!=null || !s.ready)return null;
    const t=minute(m), period=Y.mcHalf?.(m);
    const blocked=busy || priority || period==='ht' || /half.?time|tactic|replay|extra/i.test(m.period||'') ||
      /^(1|true)$/i.test(m.replay) || !Number.isFinite(t);
    if(priority)s.pause=clock+6500;
    if(blocked || clock<s.pause) {s.lease=null;return null;}
    if(s.lease && clock<s.end){
      if(otherGoal?.()){s.lease=null;return null;}
      return s.lease;
    }
    s.lease=null;
    const n=[30,60,80].find(k=>t>=k && t<k+5 && !s.seen.includes(k));
    if(!n || n===30 && period==='2h' || n!==30 && period==='1h' ||
       s.rows?.length!==4 || otherGoal?.())return null;
    s.seen.push(n);
    s.lease=card(s,t,now,base);s.end=clock+s.lease.saidMs;
    save(d,s);
    return s.lease;
  }

  function result(d,g,r) {
    const s=current;
    if(!s || !enabled() || !g || !d || !g.date || day(g.date)>day(d.gameDate) || g.fast)return '';
    const [career,club,season,date,h,a]=JSON.parse(s.id);
    if(career!==d.career || club!==d.club || season!==d.season || date!==day(g.date) ||
       name(g.opp)!==name(name(h)===name(d.club)?a:h) || s.run && r && run(r) && run(r)!==s.run)return '';
    let [x,y]=s.ratings || [], stop=s.untilMinute;
    if(stop==null && r){
      const L=status(r,side(d,r)), one=find(L[0],s.pair[0]),two=find(L[1],s.pair[1]);
      if(one && two){
        const minuteOff=Math.min(num(one.off)??Infinity,num(two.off)??Infinity);
        if(Number.isFinite(minuteOff))stop=minuteOff;
        else if(rate(one) && rate(two)){x=rate(one);y=rate(two);}
      }
    }
    if(!(x>0 && y>0))return '';
    const verdict=Math.abs(x-y)<.3-1e-8?'비슷했어요':x>y?'우리 선수가 앞섰어요':'상대가 앞섰어요';
    return '맞대결'+(stop!=null?' '+stop+'분까지':'')+' · '+short(s.pair[0].n)+' '+x.toFixed(1)+' : '+y.toFixed(1)+' '+short(s.pair[1].n)+' · '+verdict;
  }
  Y.mods.faceoff={observe,turn,result,_:{pick,measures,previous,card}};
})(window.YG);
