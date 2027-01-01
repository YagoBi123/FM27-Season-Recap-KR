/* 시즌 영상 한 편 · Web only. Read the selected season, never subscribe to the match collector. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.seasonreel) return;
  const day = s => String(s || '').slice(0,10);
  const name = s => Y.cleanName(String(s || ''));
  const nat = x => /^\d{1,3}$/.test(String(x)) ? +x : null;
  const active = () => {
    const m = Y.state?.data?.liveMatch?.match;
    return Y.isHelper || !!(m?.live && !m.done);
  };
  const load = k => Y.mods[k] ? Promise.resolve(Y.mods[k]) :
    new Promise(resolve => Y.loadMod(k, () => resolve(Y.mods[k]), () => resolve(null)));
  const order = (a,b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0;
  const validSeason = (d,S) => !!(d && S?.club && S.season && d.gameDate &&
    (!S.career || !d.career || S.career === d.career) &&
    (!S.careerRaw || !d.careerRaw || S.careerRaw === d.careerRaw) &&
    day(S.gameDate) <= day(d.gameDate) && !(parseInt(S.season,10) > parseInt(d.season,10)) &&
    (S._rvArchived || S.club === d.club && S.season === d.season));

  // Match log and fixtures provide the season/league labels that older full reports lack.
  // Never enumerate report properties: pts is a lazy, disk-backed getter.
  function model(d,S,reports,log) {
    if (!validSeason(d,S)) return null;
    const club=name(S.club), limit=day(S.gameDate || d.gameDate), matches=new Map();
    const key=(date,opp)=>day(date)+'|'+name(opp);
    const accept=(date,comp,gf,ga)=> /^\d{4}-\d\d-\d\d$/.test(date) && date<=limit &&
      (!S.clubJoined || date>=day(S.clubJoined)) && !Y.isFriendlyComp(comp||'') && nat(gf)!=null && nat(ga)!=null;
    function add(m) {
      const date=day(m.date);
      if(!m.opp || m.club && name(m.club)!==club || m.season && m.season!==S.season ||
         !accept(date,m.comp,m.gf,m.ga)) return;
      matches.set(key(date,m.opp),{date,opp:name(m.opp),gf:+m.gf,ga:+m.ga,league:m.lg ?? (!!S.division && m.comp===S.division)});
    }
    for (const m of log || []) if (m?.season===S.season && m.club) add(m);
    for (const f of S.fixtures || []) if (/^[WDL]$/.test(f?.r))
      add({date:f.d,opp:f.o,gf:f.gf,ga:f.ga,comp:f.c,lg:f.l,club:f.club,season:f.season});
    for (const r of reports || []) {
      if (!r || r.live || r.done===false || r.season && r.season!==S.season ||
          r.career && r.career!==d.career || r.club && name(r.club)!==club) continue;
      const date=day(r.date);
      if (!accept(date,r.comp,r.hs,r.as)) continue;
      const home=r.mineHome ?? (name(r.home)===club);
      if (name(home?r.home:r.away)!==club) continue;
      const opp=name(home?r.away:r.home),gf=+(home?r.hs:r.as),ga=+(home?r.as:r.hs);
      const k=key(date,opp), old=matches.get(k);
      if (!opp || old?.report || !old && !r.season && Y.seasonOfDate(date)!==S.season) continue;
      if (old && (old.gf!==gf || old.ga!==ga)) continue;  // save was rolled back
      matches.set(k,{date,opp,gf,ga,home,report:r,league:old?.league ?? (r.league ?? (!!S.division && r.comp===S.division))});
    }
    const games=[...matches.values()].sort(order), league=games.filter(g=>g.league);
    const st=S.status || {}, table=(S.table || []).find(t=>t && (t.mine || t.team===S.club));
    const played=nat(st.played) ?? nat(table?.played);
    const rounds=(S.chart?.rounds || []).filter(q=>nat(q?.round)>0 && (played==null || +q.round<=played))
      .map(q=>({round:+q.round,pos:nat(q.pos)||null,points:nat(q.points),res:/^[WDL]$/.test(q.res)?q.res:''}))
      .sort((a,b)=>a.round-b.round);
    const ranks=rounds.filter(q=>q.pos), pos=played===0 ? null :
      nat(st.position) || nat(table?.pos) || (ranks.at(-1)?.round===(played||rounds.at(-1)?.round) && ranks.at(-1)?.pos) || null;
    // A change in position belongs to a particular goal only when we can align every result.
    const result=g=>g.gf>g.ga?'W':g.gf<g.ga?'L':'D';
    const aligned=league.length===rounds.length && rounds.every((q,i)=>q.round===i+1 && result(league[i])===q.res);
    if(aligned) league.forEach((g,i)=>{
      const p=rounds[i].pos;
      if (p && rounds[i-1]?.pos>p) g.rose=p;
    });
    const trophies=new Set();
    const done=Y.reviewFinal(S);
    for (const t of S.trophies || []) if (t?.name && t.seasons?.includes(S.season)) trophies.add(name(t.name));
    for (const t of S.cupRuns || []) if(t?.name && t.status==='winner') trophies.add(name(t.name));
    for (const t of S.cups || []) if(t?.name && t.winner) trophies.add(name(t.name));
    if(done && pos===1 && S.division) trophies.add(name(S.division));
    const results=games.length ? games.map(result) : rounds.map(q=>q.res).filter(Boolean);
    // The last page stands under the league place, so its record is the league's alone.
    const own=[st.won,st.drawn,st.lost].map(nat), lr=league.map(result);
    const wdl=own.every(n=>n!=null) ? own : [...'WDL'].map(w=>lr.filter(q=>q===w).length);
    return {club,season:String(S.season),color:/^#[0-9a-f]{6}$/i.test(S.color)?S.color:'#325c74',
      games,ranks,rounds,results,scope:games.length?'기록된 공식전':'리그',leagueWdl:wdl,pos,done,trophies:[...trophies],
      division:name(S.division),teams:Math.max(nat(S.chart?.teams)||nat(st.size)||2,...ranks.map(q=>q.pos)),
      incomplete:played!=null && played!==league.length, squad:S.squad || []};
  }

  // A missing scorer breaks the numbering chain. A roster total may independently
  // confirm all of one player's goals even when some other reports were lost.
  function scoring(M) {
    const totals=new Map(), squad=new Map(), ordinal=new Map(), info=new Map();
    for(const p of M.squad) if(p?.name) {
      const k=name(p.name);
      squad.set(k,squad.has(k)?null:p);
    }
    let complete=!M.incomplete;
    for (const g of M.games) {
      const ev=(g.report?.ev||[]).filter(e=>e && (e.k==='goal'||e.k==='og'));
      const minute=e=>{const s=String(e.tx||e.t||'').match(/^(\d+)(?:\s*\+\s*(\d+))?/);return s?+s[1]*100+(+s[2]||0):null;};
      ev.sort((x,y)=>(minute(x)??Infinity)-(minute(y)??Infinity));
      const own=ev.filter(e=>e.home===g.home);
      if(own.length!==g.gf || own.some(e=>!e.who && !e.og && e.k!=='og')) complete=false;
      let a=0,b=0,trailed=false;
      const full=own.length===g.gf && ev.length===g.gf+g.ga && ev.every(e=>typeof e.home==='boolean' && minute(e)!=null);
      for(const e of ev){
        if(e.home===g.home) {
          a++;
          if(!e.og && e.k!=='og' && e.who && own.length===g.gf) {
            const k=name(e.who), n=(totals.get(k)||0)+1;
            totals.set(k,n);ordinal.set(e,n);
            info.set(e,{k,trailed:full && trailed && a===b+1,a,b,full});
          }
        } else b++;
        if(a<b) trailed=true;
      }
    }
    const lead=Math.max(0,...totals.values());
    for(const [e,z] of info){
      const player=squad.get(z.k), total=totals.get(z.k), official=nat(player?.goals);
      z.confirmed=(complete && official==null) || official===total;
      z.n=ordinal.get(e);
      z.top=complete && z.confirmed && total===lead && lead>0;
      z.no=nat(player?.number)||0;
    }
    return info;
  }

  function mark(g,x,e,z) {
    const a=+(g.home?x.hs:x.as), b=+(g.home?x.as:x.hs);
    const min=Y.mods.clip642.minute(e?.tx)||Y.mods.clip642.minute(e?.t)||Y.mods.clip642.minute(x.min);
    const first=a===1 && b===0, winner=g.gf>g.ga && a===g.ga+1;
    const comeback=z?.trailed && z.a===a && z.b===b;
    const cues=[
      [comeback && winner,110,'경기를 뒤집은 결승골'],
      [comeback,90,'다시 앞서간 골'],
      [first && winner,82,'선제골이 결승골이 됐어요'],
      [g.rose,70,g.rose+'위로 올라선 날의 골'],
      [winner,58,'승리를 결정한 골'],
      [z?.top,44,'기록상 팀 최다 득점자의 골'],
      [a===b,32,'따라붙은 동점골'],
      [first,22,'먼저 앞서간 골'],
      [parseInt(min,10)>=80,18,'80분이 지나서 나온 골']
    ].filter(v=>v[0]);
    return {g,x,min,z,cues,why:cues[0]?.[2] || (min?min+'분에 넣은 골':'우리 팀이 넣은 골'),
      score:cues.reduce((s,q)=>s+q[1],0), who:z?.k || name(e?.who) || '득점자 미상'};
  }

  // Read only indexed matches. byMatch delegates replay selection to clip642.current.
  async function clips(S,M,box,still,probe=false) {
    const I=box?.idx(), out=[];
    if(!I) return out;
    const scores=scoring(M);
    for(const g of M.games) {
      if(!still()) return [];
      const r=g.report;
      if(!g.gf || !r) continue;
      const mk=box.mkey(r.home,r.away,r.date);
      if(!I[mk])continue;
      let rows;
      try {rows=await box.byMatch(mk,S,r);} catch(_){continue;}
      if(!still())return [];
      const reader=Y.mods.clip642, events=Array.isArray(r.ev)?r.ev:[];
      const links=rows.map(x=>reader.eventIndex(x,events));
      for(const [i,x] of rows.entries()) {
        if(x.mine!==g.home || x.side!==(g.home?'h':'a') || x.ck!==Y.careerKey(S,'') ||
           x.clip?.f?.length<6 || !Array.isArray(x.clip?.f) || nat(x.hs)==null || nat(x.as)==null ||
           +x.hs>+r.hs || +x.as>+r.as || !(g.home?+x.hs:+x.as)) continue;
        const j=links[i], e=j!=null && links.indexOf(j)===links.lastIndexOf(j)?events[j]:null;
        if(e?.og || e?.k==='og') continue;
        out.push(mark(g,x,e,scores.get(e)));
        if(probe)return out;
      }
    }
    return out;
  }
  function choose(rows,box,scene) {
    const kept=[], used=new Set(), categories=new Set();
    const pending=rows.slice();
    // Keep the earliest playable goal first. Give distinct reasons and matches a chance.
    while(pending.length && kept.length<8) {
      const priority=q=>q.score + (used.has(q.g)?0:90) + (q.cues.some(c=>!categories.has(c[1]))?100:0);
      const best=kept.length ? pending.reduce((i,q,j)=>priority(q)>priority(pending[i])?j:i,0) : 0;
      const q=pending.splice(best,1)[0];
      try {
        const clip=scene.turn(box,q.x.clip,q.z?.no||0,0)?.play();
        if(!clip || clip.f.length<2)continue;
        const fresh=q.cues.find(c=>!categories.has(c[1]));
        if(fresh)categories.add(fresh[1]);
        const why=!kept.length?'보관한 첫 골':fresh?.[2]||q.why;
        const date=(+q.g.date.slice(5,7))+'월 '+(+q.g.date.slice(8,10))+'일';
        const n=q.z ? ', '+(q.z.confirmed?'시즌 ':'기록상 ')+q.z.n+'호':'';
        kept.push({k:'play',...clip,cry:'골!',t:q.who+n,s:date+' · '+why,date:q.g.date,
          min:q.min,home:name(q.x.home),away:name(q.x.away),hs:+q.x.hs,awayGoals:+q.x.as,as:false,mh:!!q.g.home});
        used.add(q.g);
      } catch (_) {} // A malformed or too short clip cannot take the next one's place.
    }
    return kept.sort((x,y)=>order(x,y)||x.hs+x.awayGoals-y.hs-y.awayGoals);
  }

  // The review's own SVG supplies grid, line and result colours. A clip rectangle
  // uncovers it over time. Unknown rounds stay gaps, never synthetic positions.
  async function graph(M,chartSvg) {
    if(M.ranks.length<2 || !chartSvg) return null;
    const length=M.rounds.at(-1).round;
    if(length>200) return null;
    const by=new Map(M.rounds.map(r=>[r.round,r]));
    const rounds=Array.from({length},(_,i)=>by.get(i+1)||{round:i+1,pos:null,points:null,res:''});
    try {
      const raw=chartSvg({rounds,teams:M.teams,length,reelRank:true},false).split('</svg>')[0];
      const css='<style>text{font:700 13px "Malgun Gothic",sans-serif;fill:#ddd9d3}.grid-line{stroke:#ffffff30}'+
        '.pos{fill:none;stroke:#ffcb56;stroke-width:3;stroke-linejoin:round}.pts,[stroke-dasharray]{display:none}.now{fill:#ffcb56}</style>';
      const svg=raw.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" width="1520" height="480" ')
        .replace(/var\(--(win|loss|draw|acc)\)/g,(_,k)=>({win:'#7bf2b9',loss:'#ff978b',draw:'#fff',acc:'#ffcb56'})[k]) + css+'</svg>';
      const image=new Image();
      image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
      await image.decode();
      return image;
    } catch(_) { return null; }
  }

  function timeline(M,goals) {
    const full=goals.length>=3, scenes=[], duration=full?54:30;
    let elapsed=0;
    const add=(k,len,title,data={})=>{
      const a=elapsed;
      elapsed+=len;
      scenes.push({a,z:elapsed,len,title,k,...data});
    };
    add('cover',4,'시작');
    const R=['W','D','L'].map((w,i)=>[M.results.filter(x=>x===w).length,['승','무','패'][i]]);
    const n=M.results.length;
    const record={R,t:M.scope+' '+n+'경기',s:M.division && M.scope==='리그'?M.division:'경기 결과'};
    const rank=(a,b)=>add('rank',2,'순위',{from:a,to:b});
    if(full) {
      const count=goals.length, steps=M.ranks.length>=2?Math.min(3,count-1,M.ranks.length-1):0;
      const marks=new Map(Array.from({length:steps},(_,i)=>[Math.ceil((i+1)*count/(steps+1)),i]));
      const results=count<6 && n?5:0;
      const len=(duration-10-2*steps-results)/count;
      goals.forEach((q,i)=>{
        add('play',len,i?'골 '+(i+1):'첫 골',{q});
        if(marks.has(i+1)) {
          const j=marks.get(i+1);
          rank(j/steps,(j+1)/steps);
        }
      });
      if(results)add('count',results,'결과',{q:record});
    } else {
      const body=[];
      if(n)body.push(['count','경기 결과',{q:record}]);
      const scored=M.games.map(g=>g.gf), conceded=M.games.map(g=>g.ga);
      if(scored.length) body.push(['squares','득점',{q:{k:'games',w:'득점',L:scored,t:'골을 넣은 날',s:'한 칸이 한 경기예요'}}]);
      if(M.ranks.length)body.push(['rank','순위',{from:0,to:1}]);
      if(conceded.length)body.push(['squares','무실점',{q:{k:'clean',L:conceded,t:'골문을 지킨 날',s:'숫자는 내준 골이에요'}}]);
      else if(n) body.push(['squares','승리',{q:{k:'games',w:'승리',L:M.results.map(r=>+(r==='W')),t:'이긴 경기',s:'한 칸이 한 경기예요'}}]);
      if(!body.length)body.push(['rank','순위',{from:0,to:1}]);
      for(const [k,title,v] of body)add(k,20/body.length,title,v);
    }
    add('end',duration-elapsed,'결산');
    return {M,scenes,duration,full};
  }

  function paint(g,kit,P,t) {
    const {M,scenes}=P, s=scenes.find(x=>x.z>t)||scenes.at(-1);
    const u=Math.max(0,t-s.a), p=Math.min(1,u/s.len), {text,plate,rays,GOLD}=kit;
    g.save();
    g.setTransform(2/3,0,0,2/3,0,0);
    const center=(v,y,z,c='#fff',max=1640)=>text(g,String(v),960,y,z,{a:'center',max,c});
    const row=(v,x,y,z,max,c='#fff',a='left')=>text(g,String(v),x,y,z,{a,max,c});
    const bar=(x,y,w,h,c)=>{plate(g,x,y,w,h,13);g.fillStyle=c;g.fill();};
    if(s.k==='play') {
      const q=s.q;
      kit.play(g,M,q,u,s.len);
      bar(90,19,1120,88,'#101411ed');
      bar(q.mh?90:654,19,556,88,'#1e427f');
      row(q.home,122,80,43,380);
      row(q.hs,580,80,50,88,q.mh?GOLD:'#fff','center');
      row(q.awayGoals,707,80,50,88,q.mh?'#fff':GOLD,'center');
      row(q.away,785,80,43,392);
      if(q.min)row(q.min+'분',1800,81,44,190,GOLD,'right');
    } else if(s.k==='count') {
      kit.count(g,M,s.q,u);
    } else if(s.k==='squares') {
      kit.squares(g,M,s.q,u,s.len);
    } else {
      rays(g,M,t);
      center(M.season+'   /   '+(M.division||'시즌 결산'),172,52,GOLD);
      const rise=36*(1-Math.min(1,u/.55))**3;
      if(s.k==='cover'){
        center(M.club,550+rise,169);
        center(P.full?'이 골, 기억나요?':'한 경기씩 돌아봐요',713+rise,78,GOLD);
        if(M.results.length) center(M.scope+' '+M.results.length+'경기',900,44);
      } else if(s.k==='rank') {
        const n=M.ranks.length;
        const f=s.from+(s.to-s.from)*Math.min(1,u/2);
        const r=M.ranks[Math.floor((n-1)*f)];
        if(P.image && r) {
          const first=M.ranks[0], last=M.ranks.at(-1);
          const to=first.round+(last.round-first.round)*f;
          const visible=M.ranks.filter(q=>q.round<=to).at(-1)||first;
          center(visible.round+'라운드   ·   '+visible.pos+'위',338,95);
          const width=f>=1?1520:84+1368*(to-.5)/M.rounds.at(-1).round;
          g.drawImage(P.image,0,0,width,480,200,398,width,480);
          center('리그 순위',973,40,GOLD);
        } else {
          center((r?.pos||M.pos||'')+'위',617+rise,218);
          center(r?r.round+'라운드':M.division,813,67,GOLD);
        }
      } else {
        center(M.club,372+rise,94);
        center(M.pos?(M.done?'최종 ':'현재 ')+M.pos+'위':M.results.length+'경기',635+rise,193,GOLD);
        if(M.trophies.length){
          center('트로피 '+M.trophies.length+'개',812,64);
          center(M.trophies.slice(0,3).join('   ·   ')+(M.trophies.length>3?' 외 '+(M.trophies.length-3)+'개':''),914,49);
        } else {
          const n=M.pos?M.leagueWdl:[...'WDL'].map(w=>M.results.filter(r=>r===w).length);
          center(n.some(Boolean)?(M.pos?'리그 ':'')+['승','무','패'].map((v,i)=>n[i]+v).join('   '):'시즌 결산',836,62);
        }
      }
    }
    if (p>0 && t>0 && t<P.duration) {
      const fade=Math.max(0,1-Math.min(u,s.len-u)/.13);
      if(fade>0){g.globalAlpha=fade*.75;g.fillStyle='#090b0d';g.fillRect(0,0,1920,1080);}
    }
    g.restore();
    return s;
  }

  const types=['video/mp4;codecs=avc1.42E01F','video/mp4','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'];
  // The recorder writes a streamed MP4 with no length in its head, and Windows shows such a film as 0:00.
  // Write the seconds into the three duration fields, in place. Anything unexpected leaves the film as it was.
  async function stamp(blob,secs) {
    if(!/mp4/i.test(blob.type) || !(secs>0))return blob;
    try {
      const size=Math.min(blob.size,65536), v=new DataView(await blob.slice(0,size).arrayBuffer());
      const kind=i=>String.fromCharCode(v.getUint8(i+4),v.getUint8(i+5),v.getUint8(i+6),v.getUint8(i+7));
      let scale=0, wrote=0;
      const put=(i,at,rate)=>{
        const n=Math.round(secs*rate), wide=v.getUint8(i+8)===1;
        if(wide){v.setUint32(i+at[1],0);v.setUint32(i+at[1]+4,n);}else v.setUint32(i+at[0],n);
        ++wrote;
      };
      const walk=(i,end)=>{
        while(i+8<=end){
          const n=v.getUint32(i), k=kind(i);
          if(n<8 || i+n>end)return;
          const wide=v.getUint8(i+8)===1;
          if(k==='moov'||k==='trak'||k==='mdia'||k==='mvex')walk(i+8,i+n);
          else if(k==='mvhd')put(i,[24,32],scale=v.getUint32(i+(wide?28:20)));
          else if(k==='tkhd'&&scale)put(i,[28,36],scale);
          else if(k==='mdhd')put(i,[24,32],v.getUint32(i+(wide?28:20)));
          else if(k==='mehd'&&scale)put(i,[12,12],scale);
          if(k==='moov')return;
          i+=n;
        }
      };
      walk(0,size);
      return wrote>2 ? new Blob([v.buffer,blob.slice(size)],{type:blob.type}) : blob;
    } catch (_) { return blob; }
  }

  function record(cv,box,finish,fail) {
    const formats=types.slice();
    while(formats.length){
      const {media,release,mimeType}=box.recorder(cv,formats);
      let chunks=[], ended=false;
      const clear=()=>{
        media.onstop=media.onerror=media.ondataavailable=null;
        chunks=[];
        if(media.state!=='inactive')try{media.stop();}catch(_){}
        release();
      };
      media.ondataavailable=e=>{if(e.data?.size)chunks.push(e.data);};
      media.onstop=()=>{
        const data=new Blob(chunks,{type:media.mimeType||mimeType});
        clear();
        if(ended && data.size)finish(data);else fail();
      };
      media.onerror=()=>{clear();fail();};
      try {
        media.start(1000);
        return {abort:clear,stop(){ended=true;media.stop();}};
      } catch (_) {
        clear();
        formats.splice(0,formats.indexOf(mimeType)+1);
      }
    }
    throw Error('no encoder');
  }

  function save(blob,M) {
    const a=document.createElement('a'), url=URL.createObjectURL(blob);
    try {
      a.href=url;
      a.download='Yagobi_시즌영상_'+M.season.replace(/[^\d]/g,'_')+(/mp4/i.test(blob.type)?'.mp4':'.webm');
      document.body.append(a);
      a.click();
    } finally {
      a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),1500);
    }
  }

  function view(el) {
    el.style.cssText='width:min(1050px,94vw,calc((100dvh - 145px)*16/9));max-width:96vw;box-sizing:border-box;padding:15px;border:1px solid #524c40;border-radius:16px;background:#171612;color:#fff;font:15px/1.4 "Malgun Gothic",sans-serif';
    el.innerHTML='<div style="display:flex;align-items:center;gap:16px;margin:0 0 12px"><b style="font-size:19px">시즌 영상 한 편</b>'+
      '<span style="margin-left:auto;color:#ffcc64" role="status">장면을 골라요</span>'+
      '<button type="button" style="font:inherit;color:#fff;border:1px solid #847964;border-radius:6px;padding:6px 15px;background:#302c23;cursor:pointer">취소</button></div>'+
      '<canvas width="1280" height="720" style="width:100%;display:block;border-radius:9px;background:#0e1816"></canvas>'+
      '<div data-reel-line style="display:flex;gap:4px;margin-top:11px"></div>';
    const cv=el.querySelector('canvas'), status=el.querySelector('[role=status]'), line=el.querySelector('[data-reel-line]');
    function marks(P){
      const goals=P.scenes.filter(x=>x.k==='play');
      const labels=P.full?['시작','첫 골','경기들','마지막 골','결산']:P.scenes.map(s=>s.title);
      const starts=P.full?[0,goals[0].a,goals[1].a,goals.at(-1).a,P.scenes.at(-1).a]:P.scenes.map(s=>s.a);
      const nodes=labels.map((label,i)=>{
        const e=document.createElement('div');
        e.style.cssText='min-width:0;flex:1;font-size:14px;white-space:nowrap;color:#cdc9be';
        const bar=document.createElement('div');
        bar.style.cssText='height:6px;border-radius:5px;margin-bottom:6px;background:#595447';
        e.append(bar,label);line.append(e);
        return bar;
      });
      return t=>nodes.forEach((e,i)=>{
        const z=starts[i+1]??P.duration;
        const pct=Math.max(0,Math.min(100,(t-starts[i])*100/(z-starts[i])));
        e.style.background='linear-gradient(to right,#ffcb56 '+pct+'%,#595447 '+pct+'%)';
      });
    }
    return {cv,status,marks};
  }

  let busy=false;
  async function open(M,S,film,chartSvg,ok) {
    if(busy || !ok())return;
    busy=true;
    const dlg=document.createElement('dialog');
    dlg.setAttribute('aria-label','시즌 영상 한 편');
    const {cv,status,marks}=view(dlg);
    let raf=0, closed=false, job=null, P, watchdog;
    const still=()=>!closed && ok() && !document.hidden && dlg.isConnected;
    function close() {
      if(closed)return;
      closed=true;busy=false;
      cancelAnimationFrame(raf);clearTimeout(watchdog);job?.abort();job=null;
      document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',close);
      if(P?.image)P.image.removeAttribute('src');
      cv.width=cv.height=0;
      dlg.close();dlg.remove();
    }
    const hide=()=>{if(document.hidden)close();};
    const fail=()=>{if(!closed){close();Y.toast?.('🎬','영상 저장을 마치지 못했어요.','결산을 다시 열고 시도해 주세요.');}};
    try {
      document.body.append(dlg);dlg.showModal();
      dlg.querySelector('button').onclick=close;
      dlg.oncancel=dlg.onclose=close;
      document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',close);
      watchdog=setTimeout(fail,15000);
      const scene=(await film(S)).scene;
      if(!still())return close();
      const box=Y.mods.goalclip?._, rows=await clips(S,M,box,still);
      if(!still())return close();
      const chosen=choose(rows,box,scene);
      rows.length=0;
      if(!chosen.length && !M.pos && !M.ranks.length && !M.results.length)return close();
      P=timeline(M,chosen);
      if(P.scenes.some(s=>s.k==='rank'))P.image=await graph(M,chartSvg);
      if(!still())return close();
      const g=cv.getContext('2d',{alpha:false}),progress=marks(P);
      paint(g,scene,P,0);
      const done=async blob=>{
        try{blob=await stamp(blob,P.duration);if(still())save(blob,M);close();}catch(_){fail();}
      };
      try{job=record(cv,box,done,fail);}catch(_){job=null;}
      clearTimeout(watchdog);
      watchdog=setTimeout(fail,(P.duration+7)*1000);
      const start=performance.now();
      let last=-1,sec=-1;
      function frame(now) {
        if(!still())return close();
        try{
          const t=Math.max(0,(now-start)/1000),remain=Math.ceil(P.duration-t);
          if(t>=P.duration){if(job)job.stop();else close();return;}
          if(t-last>=.031){
            paint(g,scene,P,t);progress(t);last=t;
            if(sec!==remain){
              sec=remain;
              status.textContent=(job?'영상 저장 중':'저장할 수 없어 재생만 해요')+' · '+sec+'초 남음';
            }
          }
          raf=requestAnimationFrame(frame);
        }catch(_){fail();}
      }
      raf=requestAnimationFrame(frame);
    }catch(_){fail();}
  }

  async function mount(place,S,film,chartSvg) {
    if(active())return;
    try {
      const d=Y.state.data;
      const current=()=>!active() && validSeason(Y.state.data,S) &&
        d.club===Y.state.data.club && d.gameDate===Y.state.data.gameDate && d.career===Y.state.data.career;
      const ok=()=>place.isConnected && current();
      if(!ok())return;
      const M=model(d,S,Y.mcStore(d).list,Y.loadJson(Y.careerKey(d,'matchlog'),[]));
      if(!M)return;
      if(!M.pos && !M.ranks.length){
        const I=Y.loadJson('yagobi.gclip.idx',{});
        if(!M.games.some(g=>g.gf && g.report && I[[g.date,name(g.report.home),name(g.report.away)].join('|')]))return;
        const box=(await load('goalclip'))?._;
        if(!ok() || !(await clips(S,M,box,ok,true)).length)return;
      }
      if(!ok())return;
      const b=document.createElement('button');
      b.type='button';
      if(place.dataset.bar){b.className='da-look';b.textContent='시즌 영상';b.setAttribute('aria-label','시즌 영상 한 편 · 저장');place.style.display='contents';}
      else{place.style.cssText='box-sizing:border-box;width:min(100%,1420px);margin:10px auto 0;padding:0 16px;text-align:right';
      b.style.cssText='font:700 clamp(15px,.85vw,20px)/1.45 "Malgun Gothic",sans-serif;color:var(--ink);background:var(--panel);border:1px solid var(--acc);border-radius:8px;padding:8px 16px;cursor:pointer';
      b.textContent='▶ 시즌 영상 한 편 · 저장';}
      b.title='보면서 저장해요. 2D 골이 세 개보다 적으면 순위와 경기 결과를 담아요.';
      b.onclick=()=>open(M,S,film,chartSvg,current);
      place.append(b);place.hidden=false;
    } catch(_) { place.hidden=true; }
  }
  Y.mods.seasonreel={mount,_:{model,stamp,clips,choose,timeline,paint,record,graph,view,active}};
})(window.YG);
