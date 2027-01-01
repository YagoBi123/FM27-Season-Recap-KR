// 팬방 시상식. Match results and current-play 2D reports only. No rewards or new clock.
(function (Y) {
  'use strict';
  if (!Y?.mods || Y.mods.fcawards) return;
  const day = x => String(x || '').slice(0,10);
  const name = x => Y.cleanName(String(x || '')).trim();
  const esc = x => Y.esc(String(x ?? ''));
  const key = d => Y.careerKey(d,'fcawards')+'.'+encodeURIComponent(JSON.stringify([d.club,d.season]));
  const wordsOn = () => Y.loadJson('yagobi.fanchat',{})?.words !== false;
  const official = g => g && !g.friendly && !Y.isFriendlyComp(g.comp || g.c);
  const score = n => /^\d{1,2}$/.test(String(n));
  const inSeason = (d,t,season) => {
    if (!t || t > day(d.gameDate) || t < day(d.clubJoined)) return false;
    if (season) return d.season === season;
    const y = parseInt(d.season), from = String(d.season).includes('/') ? '-07-01' : '-01-01';
    return t >= y+from && t < (y+1)+from;
  };
  // The fixtures fill holes left by missing recordings. A conflicting final score cancels a recording.
  function games(d, reports, log) {
    const matches = new Map(), tag = (t,o) => t+'|'+name(o);
    function add(g, source) {
      if (!official(g) || g.club && g.club !== d.club) return;
      const t = day(g.date || g.d), opp = name(g.opp || g.o);
      if (!opp || !inSeason(d,t,g.season) || !score(g.gf) || !score(g.ga)) return;
      const gf=+g.gf, ga=+g.ga, k=tag(t,opp);
      const previous=matches.get(k);
      if (previous && previous.gf===gf && previous.ga===ga) return;
      matches.set(k,{t,opp,gf,ga,source});
    }
    for (const r of reports || []) {
      if (!official(r) || r.live || r.done===false || !score(r.hs) || !score(r.as)) continue;
      const t=day(r.date), h=r.mineHome==null ? name(r.home)===name(d.club) : !!r.mineHome;
      if (name(h?r.home:r.away)!==name(d.club) || !inSeason(d,t,r.season)) continue;
      const opp=name(h?r.away:r.home), k=tag(t,opp);
      if (!opp || matches.has(k) && !matches.get(k).r.restored) continue;
      matches.set(k,{t,opp,gf:+(h?r.hs:r.as),ga:+(h?r.as:r.hs),h,r});
    }
    for (const g of log || []) if (g?.club===d.club && g.season===d.season) add(g,'record');
    for (const g of d.fixtures || []) if (/^[WDL]$/.test(g?.r)) add(g,'fixture');
    for (const g of d.recent || []) add(g,'recent');
    return [...matches.values()].sort((a,b)=>a.t<b.t?-1:a.t>b.t?1:0);
  }
  const validGoal = v => v && (v.k==='goal'||v.k==='og') && !v.so && !v.shootout && !v.cancelled && !v.void;
  function stamp(s) {
    const m = /^(\d{1,3})(?:\s*\+\s*(\d+))?/.exec(String(s||''));
    return m && +m[1]<=150 ? +m[1]*100+(+m[2]||0) : 0;
  }
  // Do not infer a comeback from an incomplete event trail or two goals at an unresolvable minute.
  function deficit(g) {
    if (!g.r || g.gf<=g.ga || !g.ga) return 0;
    const list = (g.r.ev||[]).filter(validGoal).map(v=>{
      const sc=/^(\d+)\s*[-–:]\s*(\d+)$/.exec(v.sc||'');
      return {home:v.home, sc, order:sc?+sc[1]+ +sc[2]:0, at:stamp(v.tx||v.t)};
    });
    if (list.length!==g.gf+g.ga || list.some(v=>typeof v.home!=='boolean')) return 0;
    const byScore=list.every(v=>v.sc);
    list.sort((a,b)=>byScore?a.order-b.order:a.at-b.at);
    let hs=0, as=0, gap=0, prev=0;
    for (const v of list) {
      if (!byScore && v.at<=prev) return 0;
      prev=v.at;
      if (v.home) hs++; else as++;
      if (v.sc && (+v.sc[1]!==hs || +v.sc[2]!==as)) return 0;
      gap=Math.max(gap,g.h?as-hs:hs-as);
    }
    return hs===+g.r.hs && as===+g.r.as ? gap : 0;
  }
  const date = g => +g.t.slice(5,7)+'월 '+ +g.t.slice(8)+'일';
  const mark = g => g.opp+'전 '+g.gf+' 대 '+g.ga;
  function choose(d, rows, clips, wins, word) {
    const awards=[], top=Object.entries(wins).sort((a,b)=>b[1]-a[1]);
    const count=top.reduce((n,p)=>n+p[1],0);
    if (count>=5) {
      const first=top.filter(p=>p[1]===top[0][1]);
      awards.push({kind:'player',who:first.map(p=>p[0]).join(' · '),
        why:'팬 투표 '+count+'경기 중 '+top[0][1]+'경기에서 '+(first.length>1?'공동 ':'')+'1위예요.',top:top.slice(0,3)});
    }
    let best=null;
    for (const {g,x} of clips) {
      const v=g.r?.ev?.[x.evIndex], minute=stamp(x.minute);
      if (x.home!==g.h || !v || !validGoal(v) || v.og || v.k==='og' || v.home!==g.h ||
          !minute || !name(x.who) || /^(모름|unknown|\?)$/i.test(name(x.who))) continue;
      const us=+(g.h?x.hs:x.as), them=+(g.h?x.as:x.hs);
      if (!score(us) || !score(them) || us<1 || us>g.gf || them>g.ga) continue;
      const decisive=g.gf>g.ga && us===g.ga+1;
      const rank=(decisive?100000:0)+minute;
      if (!best || rank>best.rank) best={g,x,rank,decisive};
    }
    if (best) {
      const {g,x,decisive}=best;
      const why=decisive?'결승골이에요.':stamp(x.minute)>=8000?'막판에 넣은 골이에요.':'보관된 골 중 경기 시간이 가장 늦어요.';
      awards.push({kind:'goal',who:name(x.who),why:date(g)+' '+g.opp+'전 '+(x.minute?x.minute+'분 ':'')+why});
    }
    let gap=0, turn, drought=0, lost=0, most=1, grit;
    for (const g of rows) {
      if (g.gf<=g.ga) { drought++; if (g.gf<g.ga) lost++; continue; }
      const n=deficit(g);
      if (n>gap) {turn=g;gap=n;}
      if (drought>most || grit && drought===most && lost>grit.lost) {most=drought;grit={g,lost};}
      drought=lost=0;
    }
    if (turn) awards.push({kind:'turn',who:mark(turn),why:date(turn)+'에 '+gap+'골 차로 뒤지다 이겼어요.'});
    const joined=new Set((d.market?.arrivals||[]).filter(v=>v && (!v.date || inSeason(d,day(v.date),v.season))).map(v=>name(v.player)));
    const p=(d.squad||[]).filter(p=>p && name(p.name) && Number.isInteger(+p.apps) && +p.apps>0 &&
      (p.joinedMid || joined.has(name(p.name)))).sort((a,b)=>b.apps-a.apps || (+b.rating||0)-(+a.rating||0))[0];
    if (p) awards.push({kind:'new',who:name(p.name),why:'올해 합류해 '+ +p.apps+'경기에 나왔어요.'});
    if (grit) awards.push({kind:'grit',who:mark(grit.g),why:date(grit.g)+'에 '+most+'경기 무승을 끝냈어요.'});
    return {awards,word:word||''};
  }
  const load = k => Y.mods[k] ? Promise.resolve(Y.mods[k]) :
    new Promise(ok=>Y.loadMod(k,()=>ok(Y.mods[k]),()=>ok(null)));
  async function collect(d) {
    const reports=Y.mcStore(d)?.list||[], log=Y.loadJson(Y.careerKey(d,'matchlog'),[]);
    const rows=games(d,reports,log), last=rows.at(-1);
    const entries=Y.loadJson('yagobi.gclip.idx',{})||{};
    const have=rows.filter(g=>g.r && g.gf && entries[[g.t,name(g.r.home),name(g.r.away)].join('|')]);
    const clips=[];
    if (have.length) {
      const reader=await load('clip642');
      if (reader) {
        // Bound outstanding IndexedDB requests and discard each report's frame arrays in its reader.
        for (let i=0;i<have.length;i+=4) {
          const chunk=have.slice(i,i+4);
          const batch=await Promise.all(chunk.map(g=>reader.list(d,g.r).catch(()=>[])));
          batch.forEach((items,j)=>items.forEach(x=>clips.push({g:chunk[j],x})));
        }
      }
    }
    let word='';
    if (wordsOn()) {
      try {
        const [W,G]=await Promise.all([load('fcwords'),load('clubgoal')]);
        if (W && G) word=W.build(d,reports).sort((a,b)=>b.hits-a.hits||a.age-b.age)[0]?.text||'';
      } catch (_) {}
    }
    return {...choose(d,rows,clips,Y.fanSeasonWins(d),word),day:last?.t||day(d.gameDate),
      opp:last?.opp||'',score:last?last.gf+'-'+last.ga:''};
  }

  const titles={player:'올해의 선수',goal:'올해의 골',turn:'올해의 역전승',new:'올해의 새 얼굴',grit:'올해의 버팀'};
  const cheers={player:['이름 부를 일이 많았지 ㅋㅋ','다들 같은 마음이었네'],goal:['이 골 또 보고 싶다','이날 진짜 소리 질렀는데'],turn:['끝까지 보길 잘했지','역시 끝날 때까진 모른다니까'],new:['벌써 우리 팀 같아 ㅋㅋ','와 줘서 고마워'],grit:['이날은 진짜 오래 기억날 듯','다 같이 버텼지']};
  const line='white-space:normal;overflow-wrap:anywhere;word-break:keep-all;text-align:left;line-height:1.55;';
  function bars(a) {
    if (!a.top?.length) return '';
    return a.top.slice(0,3).map(([n,c],i)=>{
      const pct=Math.max(0,Math.min(100,100*(+c||0)/Math.max(1,+a.top[0][1]||1)));
      return '<div style="display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr) auto;align-items:center;gap:9px;margin:5px 0;font-size:14px">'+
        '<strong>'+esc(n)+'</strong><div style="background:#8892a323;border-radius:4px"><div style="height:11px;border-radius:4px;width:'+pct+
        '%;background:'+(i?'#8793a6':'#de9c27')+'"></div></div><span>'+esc(c)+'경기</span></div>';
    }).join('');
  }
  function ribbon(d,count) {
    return '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:7px 12px;border-radius:7px;color:var(--rv-band-ink,#2d1b02);background:var(--rv-band,linear-gradient(105deg,#f4be53,#ffdc91));font-size:15px;font-weight:800">'+
      '<span>'+esc(d.club)+' 팬방 시상식</span><span style="flex:none">'+esc(count)+'</span></div>';
  }
  function phrase(z) {
    return z.word && wordsOn()?'<div style="border-top:1px solid #8793a64d;margin-top:8px;padding-top:8px;font-size:14px">올해의 유행어　<strong>“'+esc(z.word)+'”</strong></div>':'';
  }
  function banner(d,z,i) {
    const a=z.awards[i];
    return '<div class="cc-sum" style="'+line+'font-size:14px;width:100%">'+ribbon(d,(i+1)+' / '+z.awards.length)+
      '<div style="padding:7px 2px 0;font-size:14px"><strong>'+esc(titles[a.kind])+'</strong> · '+esc(a.who)+'<div>'+esc(a.why)+'</div></div>'+
      bars(a)+(i===z.awards.length-1?phrase(z):'')+'</div>';
  }
  function panel(d,z,hasWords) {
    if (!z?.awards?.length) return '';
    return '<section class="da-box" style="'+line+'font-size:17px;padding:20px;grid-column:1/-1;min-width:0">'+ribbon(d,'상 '+z.awards.length+'개')+
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,'+(z.awards[0].top?330:305)+'px),1fr));gap:12px 26px;margin-top:8px">'+
      z.awards.map(a=>'<div style="'+(a.top&&z.awards.length>3?'grid-row:span 2;':'')+'border-top:1px solid #8793a645;padding-top:8px;min-width:0"><div style="font-size:15px">'+esc(titles[a.kind])+
        '</div><strong style="font-size:24px;line-height:1.3">'+esc(a.who)+'</strong><div style="font-size:16px">'+esc(a.why)+'</div>'+bars(a)+'</div>').join('')+
      '</div>'+(hasWords?'':phrase(z))+'</section>';
  }
  const latest = d => (d.recent||[]).find(g=>official(g) && score(g.gf) && score(g.ga) && inSeason(d,day(g.date),g.season));
  function fits(d,z) {
    if (!Array.isArray(z?.awards) || z.day>day(d.gameDate)) return false;
    const g=latest(d);
    return !g || day(g.date)<z.day || (day(g.date)===z.day && name(g.opp)===z.opp && g.gf+'-'+g.ga===z.score);
  }
  let memo, show;
  function build(d) {
    const g=latest(d), token=JSON.stringify([key(d),day(d.gameDate),g?.date,g?.opp,g?.gf,g?.ga,wordsOn()]);
    if (memo?.token!==token) {
      const m=memo={token};
      m.pending=collect(d).then(z=>m.z=z).catch(err=>{if (memo===m) memo=null; Y.diag('fcawards',err);});
    }
    return memo;
  }
  async function hydrate(d) {
    const saved=Y.loadJson(key(d),null);
    return fits(d,saved)?saved:build(d).pending;
  }
  function recap(d,redraw,hasWords) {
    if (!Y.reviewFinal(d)) return '';
    const z=Y.loadJson(key(d),null);
    if (fits(d,z)) return panel(d,z,hasWords);
    if (Y.matchOn?.()) return '';
    const m=build(d);
    if (!m.z && redraw && !m.wait) { m.wait=true; m.pending.then(v=>{if (v && memo===m) redraw();}); }
    return panel(d,m.z,hasWords);
  }
  // SeasonComplete includes play-offs and cups, before dated review.
  function ready(d,room) {
    if (Y.isHelper || !d?.seasonComplete || !d.club || !d.season || d.archive || d._rvArchived || d.status?.remaining>0 ||
        !room?.over || room.rep || room.waitPk || room.lost || !room.snap || Y.state?.offline || Y.state?.fails>0) return false;
    if ((d.next||[]).some(g=>official(g) && !g.res && g.date>=day(d.gameDate) && inSeason({...d,gameDate:g.date},day(g.date),g.season))) return false;
    const m=d.liveMatch?.match;
    if (m?.live && !m.done && !Y.mcConfirmedFT?.(d,m)) return false;
    if (!official(room.snap) || !inSeason(d,day(room.id))) return false;
    const g=latest(d);
    return !g || day(g.date)===day(room.id) && +g.gf===+room.snap.us && +g.ga===+room.snap.ts;
  }
  function running(room,now) {
    const z=show?.z;
    return !!(z && show.room===room && show.lead() && now-z.at<80000 &&
      (z.step<z.awards.length || show.reply?.length));
  }
  function tick(d,room,lead,send,beat) {
    if (!ready(d,room) || !lead()) return;
    const k=key(d);
    if (show?.room===room && show.k===k) {advance(Date.now()); return;}
    const s=show={room,k,lead,send};
    const saved=Y.loadJson(k,null);
    function start(z) {
      if (show!==s || !z || !z.awards.length || !fits(d,z) || z.day!==day(room.id) ||
          z.score!==room.snap.us+'-'+room.snap.ts || !room.id.split('|').slice(1).some(t=>name(t)===z.opp)) return;
      const at=z.at || Math.max(Date.now(),(room.overAt||0)+6500);
      s.z={...z,at,step:z.step||0};
      if(running(room,Date.now()))beat?.();
      advance(Date.now());
    }
    if (fits(d,saved)) start(saved); else build(d).pending.then(start);
  }
  // Room pump. Commit before each line.
  function advance(now) {
    const s=show, z=s?.z;
    if (!z || now<z.at || s.next>now) return;
    if (now-z.at>=80000) {s.z=null;return;}
    const d=Y.state?.data;
    if (!ready(d,s.room) || key(d)!==s.k || !s.lead() || !fits(d,z)) return;
    try {
      if (s.reply?.length) {s.send(null,s.reply.shift()); s.next=now+(s.reply.length?2400:4300);return;}
      const i=z.step;
      if (i>=z.awards.length) {s.z=null;return;}
      if (now<z.at+i*9000) {s.next=z.at+i*9000;return;}
      const other=Y.loadJson(s.k,null);
      if (fits(d,other) && other.step>i) {s.z=other;return;}
      const html=banner(d,z,i);
      if (Y.saveJson(s.k,{...z,step:i+1})===false) {s.z=null;return;}
      z.step++; s.reply=cheers[z.awards[i].kind].slice(); s.next=now+2200;
      s.send(html);
    } catch (err) { s.z=null;Y.diag('fcawards',err); }
  }
  function leave(r){if(show?.room===r)show=null;}
  Y.mods.fcawards={tick,advance,running,leave,banner,panel,recap,html:recap,hydrate,collect,_:{games,choose,ready,key,deficit}};
})(window.YG);
