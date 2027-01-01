(function () {
  'use strict';
  const Y=window.YG, e=Y.esc, day=x=>String(x||'').slice(0,10), nm=x=>Y.cleanName(x||'');
  // Older generated shells keep the same flag private. WebView side panels can be the owner.
  if(Y.isHelper==null && window.location)Y.isHelper=/[?&]overlay=1/.test(window.location.search) ||
    /[?&]mini=1/.test(window.location.search) && !window.chrome?.webview;
  const key=r=>[day(r.date),nm(r.home),nm(r.away)].join('|');
  const mine=(d,r)=>r.mineHome==null?nm(r.home)===nm(d.club):!!r.mineHome;
  const legal=(d,r)=>r && d.club && day(r.date) && nm(mine(d,r)?r.home:r.away)===nm(d.club) &&
    !r.friendly && !Y.isFriendlyComp(r.comp);
  const events=(r,h)=>(r.ev||[]).filter(v=>v && (v.k==='goal'||v.k==='og') && !!v.home===h &&
    !v.void && !v.cancelled && !v.shootout && !v.so);
  function archive(d,list) {
    const seen=new Map(), now=day(d.gameDate);
    for(const r of list||[]) {
      if(!legal(d,r) || now && day(r.date)>now || r.hs==null || r.as==null) continue;
      const h=mine(d,r), n=+(h?r.hs:r.as), k=key(r), prev=seen.get(k);
      if(!Number.isInteger(n) || n<0 || n>99 || prev && !prev.r.restored) continue;
      seen.set(k,{r,n,h,k,t:day(r.date)});
    }
    return [...seen.values()].sort((a,b)=>a.k<b.k?-1:a.k>b.k?1:0);
  }

  // Only fold the head when it is displaced by incoming matches, never on deletion alone.
  const prefixKey=d=>Y.careerKey(d,'clubgoal')+'.'+encodeURIComponent(d.club);
  function prefix(d,rows,keep) {
    const k=prefixKey(d), now=day(d.gameDate), old=Y.loadJson(k,null)||{n:0,cut:'',a:[]};
    const head=rows[0]?.t, tail=rows.at(-1)?.t, before=old.a;
    if(keep && !Y.isHelper && now && head && now>=(old.day||'')) {
      const a=rows.map(x=>x.t.replaceAll('-','')+String(x.n).padStart(2,'0'));
      const dt=x=>x.slice(0,4)+'-'+x.slice(4,6)+'-'+x.slice(6,8);
      if(before.length && a.length>=before.length && tail>dt(before.at(-1)) &&
          head>dt(before[0]) && before.some(x=>dt(x)===head)) {
        for(const x of before) if(dt(x)<head && dt(x)>old.cut) {old.n+=+x.slice(8);old.cut=dt(x);}
      }
      if(a.join()!==before.join()) Y.saveJson(k,{n:old.n,cut:old.cut,day:now,a});
    }
    return {n:old.cut && now && now<old.cut?0:old.n,cut:old.cut,uncertain:!!(old.cut && now && now<old.cut)};
  }
  function count(d,list,keep=false) {
    const rows=archive(d,list), p=prefix(d,rows,keep), by=new Map(), goals=[];
    let n=p.n;
    for(const x of rows) {
      if(x.t<=p.cut) continue;
      x.start=n; by.set(x.k,x);
      const L=events(x.r,x.h);
      for(let i=1;i<=x.n;i++) {
        const v=L.length===x.n?L[i-1]:L.find(v=>{
          const sc=/^(\d+)\s*[-–:]\s*(\d+)$/.exec(v.sc||'');
          return (sc?+sc[x.h?1:2]:+(x.h?v.hs:v.as))===i;
        });
        const og=!!(v?.og || v?.k==='og');
        goals.push({no:++n,x,i,v,og,who:og?'상대 자책골':nm(v?.who)||'모름'});
      }
    }
    return {n,goals,by,prefix:p.n,uncertain:p.uncertain};
  }
  function book(d,keep=false) {return count(d,Y.mcStore(d)?.list||[],keep);}
  function base(d,m) {
    if(!legal(d,m) || m.so || /shoot|승부차기|^pk$|penalties/i.test(m.period||'')) return -1;
    const z=book(d);
    if(z.uncertain) return -1;
    let n=z.prefix;
    for(const x of z.by.values()) if(x.t<day(m.date)) n+=x.n;
    return n;
  }
  function live(d,m,us) {
    if(!(us>0)) return 0;
    const b=base(d,m); return b<0?0:b+(+us);
  }
  function close(d,m,us) {
    const b=base(d,m); if(b<0)return null;
    const n=b+(+us||0), left=100-n%100;
    return left<=5 ? {n,left,target:n+left} : null;
  }
  // Same released score used by the room. Mention a milestone only once per game.
  function cheer(d,m,us,C,pickChatter,rnd) {
    const P=C.prev;
    P.cgScore=us;
    if(P.cgSaid)return;
    const near=close(d,m,us);
    if(!near || near.left>3)return;
    const fan=pickChatter('crowd');
    if(!fan)return;
    const rid=P.fanGoals?.['us'+us]?.rid;
    P.cgSaid=rid||1;
    C.q.push({at:Date.now()+(rid?5400:1600),rid,cg:us,keep:1,ev:1,who:fan,tpl:rnd(['이제 '+near.left+'골이면 구단 '+near.target+'호네',near.target+'호까지 '+near.left+'골 남았다','벌써 '+near.n+'호야? '+near.target+'호 누가 넣을까']),x:{},sit:'idle',st:1});
  }
  let last;
  function sync(d,m,store) {
    if(Y.isHelper || !store || !d.club || !m?.live || m.done) return;
    const id=Y.careerKey(d,'cg')+key(m), now=Date.now();
    if(last?.id===id && last.size===store.list.length && now-last.at<15000) return;
    const data={date:m.date,home:m.home,away:m.away,mineHome:mine(d,m),base:base(d,m)};
    last={id,size:store.list.length,at:now};
    fetch('/api/clubgoal',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)})
      .then(r=>{if(!r.ok && last?.at===now)last=null;}).catch(()=>{if(last?.at===now)last=null;});
  }
  function season(d,z=book(d)) {
    const start=parseInt(d.season,10), on=String(d.season).includes('/')?'-07-01':'-01-01';
    const L=z.goals.filter(g=>g.x.r.season?g.x.r.season===d.season:g.x.t>=start+on && g.x.t<(start+1)+on);
    return L.length && !z.uncertain?{L,t:'올해의 골 '+L[0].no+'호'+(L.length>1?'부터 '+L.at(-1).no+'호까지':'')}:null;
  }
  function html(S) {
    const z=season(S);
    if(!z)return '';
    // one line under the title: who began it, who closed it, who scored most (a title alone said nothing)
    const ok=g=>g.who&&g.who!=='모름',F=z.L[0],E=z.L.at(-1),who=g=>'<b>'+e(g.who)+'</b>',n=new Map();   // a scorer FM never named is left out
    for(const g of z.L)if(ok(g)&&!g.og)n.set(g.who,(n.get(g.who)||0)+1);
    const top=[...n].sort((a,b)=>b[1]-a[1])[0];
    const line=(z.L.length===1?ok(F)?who(F)+(F.og?'이에요.':'의 골이에요.'):'':[ok(F)&&'첫 골은 '+who(F),ok(E)&&'마지막 골은 '+who(E)].filter(Boolean).join(', ')+(ok(F)||ok(E)?'.':''))+(z.L.length<2?'':top&&top[1]>1?' 가장 많이 넣은 선수는 <b>'+e(top[0])+'</b> '+top[1]+'골이에요.':'');
    return '<section class="da-box" data-yg-extra="clubgoal" style="padding:16px;font-size:16px;line-height:1.5"><b>'+e(z.t)+'</b><div style="font-size:14px;margin-top:4px">'+line.trim()+'</div></section>';
  }
  function mark(d,G,z=book(d)) {
    for(const g of G) {
      const x=z.by.get(g.mk), i=g.home?g.hs:g.as;
      g.clubNo=!z.uncertain && x && x.h===g.home && i>0 && i<=x.n?x.start+i:0;
    }
    return z;
  }
  function strip(z,G) {
    const link=new Map(G.filter(g=>g.clubNo).map(g=>[g.clubNo,g.key])), map=new Map(), marks=[];
    const attrs=g=>link.has(g.no)?' data-ghg="'+e(link.get(g.no))+'"':' disabled';
    const list=z.uncertain?[]:z.goals;
    for(const g of list) {
      if(!map.has(g.who)) map.set(g.who,[]);
      map.get(g.who).push(g);
      if(g.no%100===0) marks.push('<button type="button" style="font-size:13px;white-space:normal"'+attrs(g)+'>'+g.no+'호 · '+e(g.who)+'</button>');
    }
    const bars=[...map].sort((a,b)=>b[1].length-a[1].length).map(([who,L],i)=>{
      const c=['#f5bb47','#659fec','#41bd95','#ee8a7e'][i%4];
      return '<div style="display:grid;grid-template-columns:30% 1fr 44px;gap:8px;align-items:center;margin:7px 0"><b>'+e(who)+'</b><div style="position:relative;height:18px;background:#8597ad2b;border-radius:4px">'+
        L.map(g=>'<button type="button" aria-label="'+e(who)+' '+g.no+'호" title="'+g.no+'호" style="position:absolute;left:'+((g.no-z.prefix-1)/list.length*99)+'%;width:max(2px,'+(84/list.length)+'%);padding:0;border:0;height:18px;background:'+c+';min-width:0"'+attrs(g)+'></button>').join('')+'</div><b style="text-align:right">'+L.length+'골</b></div>';
    });
    return '<details class="cg-wall" style="margin-bottom:8px;padding:9px 14px;background:#8296ad15;border-radius:12px;overflow-wrap:anywhere;font-size:14px;line-height:1.6"><summary style="cursor:pointer"><b>누가 몇 호를 넣었나</b>'+(list.length?' · 구단 '+z.n+'골':'')+'</summary><div style="font-size:13px">야고비가 본 골부터 세요. 영상이나 사진이 있는 번호를 누르면 열려요.</div>'+
      (bars.length?bars.slice(0,4).join('')+(bars.length>4?'<details><summary>다른 득점자 '+(bars.length-4)+'명</summary>'+bars.slice(4).join('')+'</details>':'')+
      '<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:12px">'+marks.join('')+'</div>':'')+'</details>';
  }
  Y.mods.clubgoal={count,book,base,live,close,cheer,sync,season,html,mark,strip,events};
})();
