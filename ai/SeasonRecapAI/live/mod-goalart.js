// One season on the same pitch. Coordinates are from gpath4, never remeasured.
(function(){
  'use strict';
  const Y=window.YG,E=Y.esc;
  // Keep only the score attached to a clip UID. Coordinates always come from goalhall's gpath4.
  const artDay=v=>String(v||'').slice(0,10);
  const artKey=S=>Y.careerKey(S,'goalart')+'.'+encodeURIComponent(S.club);
  const artWay=w=>w && Number.isFinite(w.x) && w.x>=30 && w.x<=38 &&
    Array.isArray(w.p) && w.p.length>=1 && w.p.length<=5 && w.p.every(q=>
      Array.isArray(q) && Number.isFinite(q[0]) && Number.isFinite(q[1]) &&
      q[0]>=0 && q[0]<=68 && q[1]>=0 && q[1]<=105) && w.p.some(q=>q[0]!==w.x || q[1]!==0);
  let artMemo;
  function artLinks(S) {
    const k=artKey(S);
    if(artMemo?.k===k) return artMemo.links;
    const data=Y.loadJson(k,[]);
    const links=new Map(Array.isArray(data)?data.filter(a=>Array.isArray(a)&&typeof a[0]==='string'&&Array.isArray(a[1])):[]);
    artMemo={k,links};
    return links;
  }
  function remember(S,G,W) {
    if(!S?.club || !Array.isArray(G) || !W) return;
    const links=artLinks(S);
    let changed=false;
    for(const g of G) {
      const id=g?.uid;
      if(!id || id[0]!=='[' || !artWay(W[id]) || g.og || g.o || g.hs==null || g.as==null ||
          (g.side!=='h' && g.side!=='a')) continue;
      const next=[g.side,+g.hs,+g.as];
      if(links.get(id)?.join()===next.join()) continue;
      links.set(id,next); changed=true;
    }
    if(!changed) return false;
    for(const id of links.keys()) if(!artWay(W[id]) || links.size>260) links.delete(id);
    if(!Y.isHelper && Y.saveJson) Y.saveJson(artKey(S),[...links]);
    return true;
  }
  function artSeason(S) {
    if(!S?.club || !S.season || !Y.mods.clubgoal) return null;
    const y=parseInt(S.season,10), boundary=String(S.season).includes('/')?'-07-01':'-01-01';
    const W=Y.loadJson(Y.careerKey(S,'gpath4'),{})||{};
    const games=new Map();
    let total=0;
    for(const g of Y.mods.clubgoal.book(S).goals) {
      const {t,k,r}=g.x;
      if(g.og || t<artDay(S.clubJoined) || (r.season ? r.season!==S.season :
          !(t>=y+boundary && t<(y+1)+boundary))) continue;
      total++;
      if(!games.has(k)) games.set(k,{r,h:g.x.h,goals:new Map()});
      games.get(k).goals.set(g.i,g);
    }
    return {W,games,total};
  }
  function artUID(id,ck,games) {
    if(id[0]!=='[') return;
    try {
      const [career,k,run,n]=JSON.parse(id), r=games.get(k)?.r;
      if(career===ck && r && run && n>0 && (!r.gcRun || r.gcRun===run) && (!r.gcFirst || n>=r.gcFirst)) return k;
    } catch(_) {}
  }
  function collect(S) {
    const season=artSeason(S);
    if(!season?.total) return null;
    const {W,games,total}=season, found=new Map(), ck=Y.careerKey(S,'');
    const add=(id,k,side,hs,as,run)=>{
      const game=games.get(k), w=W[id];
      if(!game || !artWay(w) || side!==(game.h?'h':'a') || !/^\d+$/.test(hs) || !/^\d+$/.test(as) ||
         +hs>+game.r.hs || +as>+game.r.as || (run && game.r.gcRun && run!==game.r.gcRun)) return;
      const g=game.goals.get(+(game.h?hs:as)), v=g?.v;
      if(!v || found.has(g.no) || v.og || v.k==='og' || !v.who || !!v.home!==game.h) return;
      const m=/^(\d+)\s*[-–:]\s*(\d+)$/.exec(v.sc||'');
      if(m ? +m[1]!==+hs || +m[2]!==+as :
          (v.hs!=null && +v.hs!==+hs) || (v.as!=null && +v.as!==+as)) return;
      found.set(g.no,{name:g.who,p:w.p,x:w.x,sure:w.who!==0,date:g.x.t,
        opp:game.h?game.r.away:game.r.home,minute:v.tx||v.t});
    };
    const photos=Y.loadJson(Y.careerKey(S,'gshot'),[]);
    if(Array.isArray(photos)) for(const x of photos) {
      if(!x?.n || x.o || !W[x.n]) continue;
      add(x.n,[artDay(x.d),Y.cleanName(x.h||''),Y.cleanName(x.a||'')].join('|'),x.side,x.hs,x.as,x.r);
    }
    const links=artLinks(S);
    for(const id of Object.keys(W)) {
      const k=artUID(id,ck,games), link=links.get(id);
      if(k && link) add(id,k,link[0],link[1],link[2]);
      else {
        const m=/^(.+\|.+\|.+)\|[^|]+\|(\d+)-(\d+)\|([ha])$/.exec(id);
        if(m) add(id,m[1],m[4],m[2],m[3]);
      }
    }
    return found.size?{total,paths:[...found.values()]}:null;
  }
  async function hydrate(S) {
    const need=name=>Y.mods[name] || !Y.loadMod ? Promise.resolve() :
      new Promise(done=>Y.loadMod(name,done,done));
    if(!S?.club) return;
    const hadBook=!!Y.mods.clubgoal;
    await need('clubgoal');
    const season=artSeason(S);
    if(!season?.total) return;
    const {games,W}=season, links=artLinks(S), ck=Y.careerKey(S,''), keys=new Set();
    for(const id of Object.keys(W)) if(!links.has(id) && artWay(W[id])) {
      const k=artUID(id,ck,games);
      if(k) keys.add(k);
    }
    if(!keys.size) return !hadBook && !!collect(S);
    await need('goalclip');
    const G=Y.mods.goalclip?._;
    if(!G?.byMatch) return !hadBook && !!collect(S);
    const before=hadBook ? collect(S)?.paths.length||0 : 0, rows=[];
    for(const k of keys) {
      try {
        const game=games.get(k);
        for(const c of await G.byMatch(k,S,game.r)) {
          if(c && c.mine===game.h && c.side===(game.h?'h':'a') &&
             c.uid && artUID(c.uid,ck,games)===k && artWay(W[c.uid]))
            rows.push({uid:c.uid,hs:c.hs,as:c.as,side:c.side});
        }
      } catch(_) {}
    }
    if(rows.length && Y.careerKey(S,'')===ck) remember(S,rows,W);
    return (collect(S)?.paths.length||0)>before;
  }

  const palette=['#ffcb61','#74b9ff','#71e0b8','#ff9188'];
  const field='<rect x="-1" y="-2" width="110" height="72" fill="#101c29"/>'+
    '<g stroke="#afc7cf" stroke-opacity=".45" fill="none" stroke-width=".26"><path d="M0 0H105V68H0ZM52.5 0V68M105 13.84H88.5V54.16H105M105 24.84H99.5V43.16H105M88.5 26.7A9.15 9.15 0 0 0 88.5 41.3M0 13.84H16.5V54.16H0M0 24.84H5.5V43.16H0"/><circle cx="52.5" cy="34" r="9.15"/></g>'+
    '<path d="M105 30.34H106.7V37.66H105" fill="none" stroke="#fff" stroke-width=".36"/>';
  function paint(z,story) {
    const counts=new Map();
    z.paths.forEach(g=>counts.set(g.name,(counts.get(g.name)||0)+1));
    const scorers=[...counts].sort((a,b)=>b[1]-a[1]), order=new Map(scorers.map(([n],i)=>[n,i]));
    const color=i=>palette[i]||'#e3ebf5';
    const point=([x,y])=>[+(105-y).toFixed(1),+x].join(' ');
    const paths=z.paths.map(g=>{
      const i=order.get(g.name),shot=g.p.at(-1),c=color(i),alpha=i>=4?.16:Math.min(.72,4.6/Math.sqrt(z.paths.length));
      return '<g data-ga-line="'+i+'" stroke="'+c+'" fill="none" stroke-width=".19" stroke-linecap="round" stroke-linejoin="round" opacity="'+alpha.toFixed(2)+'">'+
        '<title>'+E(g.name)+'</title><path d="M'+g.p.map(point).join('L')+'L105 '+(+g.x)+'"/>'+
        (g.sure===false?'':'<circle cx="'+(105-shot[1]).toFixed(1)+'" cy="'+(+shot[0])+'" r=".48" stroke-width=".14" stroke="#122130" fill="'+c+'"/>')+'</g>';
    });
    const pitch='<svg role="img" aria-label="왼쪽에서 오른쪽 골문으로 향한 득점 경로" viewBox="-1 -2 110 72" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block;border-radius:12px">'+field+paths.join('')+'</svg>';
    const title=z.total+'골 중 '+z.paths.length+'골의 길';
    const item=([n,count],i)=>'<'+(story?'div':'button type="button" data-ga-pick="'+i+'" aria-pressed="false"')+
      ' style="display:grid;align-items:center;grid-template-columns:12px minmax(0,1fr) 2.5em;gap:9px;color:#f6f8fc;background:transparent;border:0;border-bottom:1px solid #ffffff24;width:100%;padding:9px 5px;text-align:left;white-space:normal;overflow-wrap:anywhere;font-size:'+(story?18:15)+'px;line-height:1.35">'+
      '<i style="width:10px;height:10px;border-radius:50%;background:'+color(i)+'"></i><span>'+E(n)+'</span><b style="text-align:right">'+count+'</b></'+(story?'div':'button')+'>';
    const main=scorers.slice(0,4).map(item).join(''), rest=scorers.slice(4);
    if(story)return '<div style="position:absolute;inset:98px 24px 116px;display:flex;justify-content:center;flex-direction:column;gap:19px;color:#fff">'+
      '<strong style="font-size:38px;letter-spacing:-1.4px">'+title+'</strong>'+pitch+'<div style="padding:8px 12px;background:#0c1826cc;border-radius:12px">'+main+
      (rest.length?item(['다른 선수',rest.reduce((a,r)=>a+r[1],0)],4):'')+'</div></div>';
    return '<section class="da-box" data-yg-extra="goalart" style="grid-column:1/-1;min-width:0"><header style="padding:4px 6px 10px;font-size:16px"><b>골 길 한 장</b></header>'+
      '<div class="da-in" style="padding:16px;display:flex;flex-wrap:wrap;gap:22px;align-items:center;background:#101c29;color:#f5f8fa;border-radius:14px;line-height:1.45">'+
      '<div style="flex:2 1 410px;min-width:0">'+pitch+'</div><div style="flex:1 1 218px;min-width:0">'+
      '<strong style="font-size:clamp(20px,1.7vw,31px);line-height:1.3">'+title+'</strong><div style="font-size:14px;color:#c0ccda;padding:7px 0">점은 슛을 한 자리예요. 이름을 누르면 그 선수의 길만 보여요.</div>'+main+
      (rest.length?'<details style="font-size:14px;padding:10px 4px"><summary style="cursor:pointer">다른 선수 '+rest.reduce((a,r)=>a+r[1],0)+'골</summary>'+rest.map((a,i)=>item(a,i+4)).join('')+'</details>':'')+
      '<button type="button" data-ga-pick="all" aria-pressed="true" style="font-size:14px;padding:7px 13px;border-radius:20px;border:1px solid #afc7cf88;color:#fff;background:#ffffff15;margin-top:10px">모두 보기</button></div></div></section>';
  }
  function select(root,id) {
    for(const g of root.querySelectorAll('[data-ga-line]')){
      g.style.display=id==='all'||id===g.dataset.gaLine?'':'none';
      g.style.opacity=id==='all'?'':'.92';
    }
    for(const b of root.querySelectorAll('[data-ga-pick]')){
      const on=b.dataset.gaPick===id;b.setAttribute('aria-pressed',String(on));
      b.style.background=on?'#ffffff19':'transparent';
    }
  }
  if(typeof document!=='undefined')document.addEventListener('click',event=>{
    const b=event.target.closest?.('[data-ga-pick]'),root=b?.closest('[data-yg-extra="goalart"]');
    if(root)select(root,b.getAttribute('aria-pressed')==='true'?'all':b.dataset.gaPick);
  });
  function draw(S,story,z=collect(S)){
    if(!Y.reviewFinal(S))return '';
    return z?.paths?.length?paint(z,story):'';
  }
  Y.mods.goalart={collect,hydrate,remember,select,html:(S,again,words,z)=>draw(S,false,z),story:S=>draw(S,true)};
})();
