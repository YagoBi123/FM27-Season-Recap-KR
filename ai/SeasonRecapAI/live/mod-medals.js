// 기록실 전용. Existing season snapshots + the club's ledger, no new persistence or match listeners.
(() => {
  'use strict';
  const Y = window.YG, M = window.YG_MG(), H = window.YG_LG(), C = window.YG_CT();
  const {esc, cleanName: clean, seasonSortKey: year, lgId} = M;
  const missing = '아직 기록 없음';
  const labels = ['신의 한 수','폭풍 성장','숨은 보석','개근상','골 기계','킬패스 장인',
    '벤치의 반전','무실점 지킴이','한솥밥','뒷문 대장','대박 매각','아쉬운 이별'];
  const rules = ['영입 후 1군 900분 이상 · 출전 수 가중 평점','보이는 능력치 카드 점수 변화','영입 후 표시 가치 상승액',
    '출전 수','득점','도움','공식전에서 교체로 들어가 넣은 골','골키퍼 10경기 이상 · 무실점 비율',
    '재임 중 우리 팀에서 함께한 날 수','수비수 10경기 이상 · 출전 수 가중 평점','가장 높은 매각액','이적 시점과 현재의 표시 가치 상한 차이'];
  const axes = ['젊은 피 영입','영입 적중률','키워 낸 비율','젊은 피 출전','오래 두는 비율','베테랑 비중'];
  const criteria = ['영입 당시 21세 이하','1군 1,200분 이상 · 평점 7.0 이상','카드 점수 +5 이상',
    '21세 이하 출전 시간','함께한 기간 3년 이상','28세 이상 출전 시간'];
  const day = v => /^\d{4}-\d\d-\d\d/.test(v) ? v.slice(0,10) : '';
  const num = n => n.toLocaleString('ko-KR');
  const valid = n => n != null && n !== '' && Number.isFinite(+n);
  const known = n => n && !/^(?:[-?–—]|N\/A|기록 없음|자료 없음)$|미확인|모름|아직 없음|추정|확인 불가/.test(n);
  const uid = id => id != null && id !== '' && String(id) !== '0';
  const mid = (a,b) => a != null && b != null ? (a+b)/2 : a ?? b;
  const live = d => M.matchOnNow() || (d?.liveMatch?.match?.live && !d.liveMatch.match.done);
  const scope = d => JSON.stringify([d.career,d.club,d.clubJoined,d.season,!!d.archive]);
  function stamp(d) {
    const last=d.recent?.[0], market=d.market;
    return JSON.stringify([scope(d),d.gameDate,d.status?.played,d.seasonComplete,last?.date,last?.opp,last?.gf,last?.ga,
      market?.arrivals?.length,market?.departures?.length,market?.netRaw,d.squad?.length,d.version]);
  }
  let cache;

  // Use a single row for each player and season. An unambiguous name can fill a missing ID.
  function collect(d, legends, gone) {
    const today = day(d.gameDate), joined = day(d.clubJoined);
    // Same localized start dates as careerStartYmd, including Korean dates and split careers.
    const parts=String(d.career||'').split('|').at(-1).match(/((?:19|20)\d\d)\D{1,4}(\d{1,2})\D{1,4}(\d{1,2})/);
    const career=parts ? parts[1]+'-'+parts[2].padStart(2,'0')+'-'+parts[3].padStart(2,'0') : '';
    const start = joined>career ? joined : career;
    const join=M.loadJson(M.careerKey(d,'clubjoin'),{})?.J?.[d.club];
    const partSeason=joined && (d.clubJoinSea ? d.season : join?.sea || C.lfSeasonOf(joined));
    const partial=s=>s===partSeason && joined>year(s)+(/^\d{4}$/.test(s)?'-01-01':'-07-01');
    const first = year(C.lfSeasonOf(start)), current = year(d.season);
    const allowed = s => year(s) > 0 && year(s) >= first && year(s) <= current;
    const within = date => !date || (date >= start && (!today || date <= today));
    const seasons = new Set([d.season]), snapshots = new Map(), players = new Map(), names = new Map();
    for (const x of Y.xb.snaps(d) || []) {
      if (x?.club !== d.club || !x.d || !allowed(x.season) || !within(day(x.at || x.d.gameDate))) continue;
      snapshots.set(x.season, x.d);
    }
    snapshots.set(d.season,d);
    const lg = legends || H.lgAll(d), exits = gone || H.gnList(d);
    const ledger = (M.loadJson(C.dkLedgerKey(d),{})?.list||[]).filter(x=>x?.club===d.club);
    const buys = M.byList(d).map(x=>x.b);
    function register(id,n) {
      if (!uid(id) || !n) return;
      n = clean(n);
      const k = lgId(id,n);
      names.set(n,names.has(n) && names.get(n)!==k ? null : k);
    }
    for (const S of snapshots.values()) for (const p of S.squad||[]) if(p) register(p.id,p.name);
    for (const p of lg) register(p.id,p.n);
    for (const b of buys) register(b.id,b.n);
    for (const l of ledger) register(l.pid,l.n);
    for (const x of exits) register(x.e.id,x.e.n);
    function player(id,name) {
      const n = clean(name||'');
      if (!known(n) || (!uid(id) && names.get(n)===null)) return;
      const k = uid(id) ? lgId(id,n) : names.get(n) || lgId(null,n);
      if (!players.has(k)) players.set(k,{k,n,id:uid(id)?id:null,by:new Map()});
      const p = players.get(k);
      if (uid(id)) p.id=id;
      return p;
    }
    function row(p,s) {
      seasons.add(s);
      if (!p.by.has(s)) p.by.set(s,{s,sub:0});
      return p.by.get(s);
    }
    for (const l of lg) {
      const p = player(l.id,l.n);
      if (!p) continue;
      p.legend = l.k;
      p.pos = l.pos;
      for (const [s,v] of Object.entries(l.rows||{})) {
        if (!allowed(s) || l.pre?.[s]) continue;
        Object.assign(row(p,s),{a:+v[0],g:+v[1],x:v[4]?null:+v[2],r:+v[3]});
      }
    }
    const moves = new Map();
    function deal(x,incoming,s,src) {
      if (!x || x.loan) return;
      const date = day(x.date);
      s = s || C.lfSeasonOf(date);
      if (!within(date) || !allowed(s)) return;
      const p = player(src==='book'?x.pid:x.id,x.n||x.name||x.player);
      if (!p) return;
      seasons.add(s);
      const key = [p.k,incoming,s].join('|');
      if (!moves.has(key)) moves.set(key,{p,incoming,s});
      const m = moves.get(key);
      m[src] = x;
      m.date = date || m.date;
      m.fee = x.fee || m.fee;
      m.free = m.free || x.free || x.expired;
      if (x.amount>0) m.amount = +x.amount;
      if (incoming && date) p.inDate = date;
      if (!incoming && date) p.outDate = date;
      return m;
    }
    for (const l of ledger) {
      const m = deal(l,true,l.sea,'book');
      if (!m) continue;
      for (const [s,v] of Object.entries(l.seas||{})) {
        if (!allowed(s) || year(s)<year(m.s)) continue;
        const r = row(m.p,s);
        r.m = v.m;
        if (!r.a) Object.assign(r,{a:v.a,g:v.g,x:v.s,r:v.r});
      }
    }
    for (const b of buys) deal(b,true,b.s,'buy');
    for (const x of exits) {
      if (x.deal?.k==='pre') continue;
      const m = deal(x.e,false,x.e.s,'gone');
      if (m) m.p.legend = x.k;
    }
    for (const x of d.gone||[]) if (x?.date) deal(x,false,'','move');
    for (const [s,S] of snapshots) {
      seasons.add(s);
      for (const x of S.market?.arrivals||[]) deal(x,true,s,'market');
      for (const x of S.market?.departures||[]) deal(x,false,s,'market');
      for (const q of S.squad||[]) {
        if (!q || q.loanedOut || q.youthTeam || q.youth===true) continue;
        const p = player(q.id,q.name);
        if (!p) continue;
        if (s===d.season) p.here = q;
        const r = row(p,s);
        r.q=q;
        if (q.apps!=null) Object.assign(r,{a:+q.apps,g:+q.goals||0,x:+q.assists||0,r:+q.rating||0});
        if (valid(q.minutes)) r.m=+q.minutes;
        r.age=q.age;
        r.cs=q.stats?.cs ?? q.cleanSheets;
        if (q.joined) p.joined=day(q.joined);
      }
      for (const x of S.stats?.players||[]) {
        if (valid(x?.s?.cs)) {
          const r = player(x.id,x.name)?.by.get(s);
          if (r) r.cs=+x.s.cs;
        }
      }
    }
    const growth = M.sgrStore(d).p;
    for (const q of d.youth?.players||[]) {
      if (!q?.onLoan || q.borrowed || !(q.ovr>0)) continue;
      const p = player(q.id,q.name);
      if (p && growth[p.k]?.y) row(p,d.season).academy=q.ovr;
    }
    // After a mid-season appointment, club totals include games under the previous manager.
    // Keep the player's identity and card, and rebuild this season from verified appearances only.
    if (partSeason && partial(partSeason)) for (const p of players.values()) {
      const r=p.by.get(partSeason);
      if (r) Object.assign(r,{a:0,g:0,x:0,r:0,m:null,age:null,cs:null});
    }
    // Deduplicate reports and match the performance log by date/opponent. A goal alone never implies a substitution.
    const reports = new Map(), matchKey = (date,opp)=>date+'|'+clean(opp||'');
    for (const r of Y.mcStore(d)?.list||[]) {
      const date=day(r?.date);
      if (!date || !within(date) || date<=join?.cut || r.live || !valid(r.hs) || !valid(r.as) || Y.isFriendlyComp(r.comp)) continue;
      const home=r.mineHome ?? (r.home===d.club);
      if ((home?r.home:r.away)!==d.club) continue;
      const s=r.season || C.lfSeasonOf(date), key=matchKey(date,home?r.away:r.home);
      if (!allowed(s) || reports.has(key)) continue;
      const subOn=new Map();
      reports.set(key,{subOn,ga:+(home?r.as:r.hs),gf:+(home?r.hs:r.as)});
      for (const m of (home?r.hMen:r.aMen)||[]) {
        if (!m || !(valid(m.on) || m.subOn===true)) continue;
        const p=player(m.id,m.name);
        if (!p || subOn.has(p.k)) continue;
        subOn.set(p.k,+m.goals||0);
        row(p,s).sub+=+m.goals||0;
      }
    }
    for (const s of seasons) {
      const seen=new Set();
      for (const g of Y.perfAll({career:d.career,club:d.club,season:s})?.games||[]) {
        const date=day(g?.date);
        if (!date || !within(date) || date<=join?.cut || g.multi || g.replay || Y.isFriendlyComp(g.comp)) continue;
        const key=matchKey(date,g.opp), report=reports.get(key);
        if (seen.has(key) || report && (report.ga!==+g.ga || report.gf!==+g.gf)) continue;
        seen.add(key);
        for (const x of g.ps||[]) {
          const p=player(x.id,x.n);
          if (!p) continue;
          const r=row(p,s);
          if (partial(s)) {
            r.a=(r.a||0)+1;
            r.g=(r.g||0)+(+x.g||0);
            r.x=(r.x||0)+(+x.a||0);
            if (x.r>0) {
              r.rated=(r.rated||0)+1;
              r.sum=(r.sum||0)+x.r;
              r.r=r.sum/r.rated;
            }
          }
          if (x.g>0 && report?.subOn.get(p.k)===0) r.sub+=+x.g;
          if (x.m>0) {
            r.played=(r.played||0)+x.m;
            if (x.age>0) {
              r.timed=(r.timed||0)+x.m;
              if (x.age<=21) r.young=(r.young||0)+x.m;
              if (x.age>=28) r.senior=(r.senior||0)+x.m;
            }
          }
          if (x.k && x.m>=60 && valid(g.ga)) {
            r.kept=(r.kept||0)+1;
            r.clean=(r.clean||0)+(+g.ga===0?1:0);
          }
        }
      }
    }
    const tenure=M.loadJson(M.careerKey(d,'tenure.'+d.club),{})?.p||{};
    const ordered=[...seasons].filter(allowed).sort((a,b)=>year(b)-year(a));
    const balances=new Map([...snapshots].map(([s,S])=>[s,S.market?.netRaw]));
    return {players,moves,balances,growth,tenure,start,today,ordered};
  }

  function score(d, data, season) {
    const {players,moves,balances,growth,tenure,start,today,ordered}=data;
    const awards=labels.map(()=>null), bars=axes.map(()=>({hit:0,total:0}));
    const count=(i,ok,n=1)=>{ bars[i].total+=n; if (ok) bars[i].hit+=n; };
    const pick=(i,p,v,text,apps=0)=>{
      const old=awards[i];
      if (!Number.isFinite(v) || v<0 || (!v && i!==7)) return;
      if (old && (old.v>v || old.v===v && (old.apps>apps || old.apps===apps && old.p.n<=p.n))) return;
      awards[i]={p,v,text,apps};
    };
    const included=s=>!season || season===s;
    const seasonStart=y=>y+(/^\d{4}$/.test(d.season)?'-01-01':'-07-01');
    const from=season?seasonStart(year(season)):start;
    const until=season && season!==d.season?seasonStart(year(season)+1):today;
    const rate=v=>('평점 '+v.toFixed(2));
    for (const p of players.values()) {
      let apps=0,goals=0,assists=0,sub=0,cs=0,gk=0,def=0,points=0;
      const rows=[...p.by.values()].filter(r=>included(r.s));
      for (const r of rows) {
        apps+=+r.a||0; goals+=+r.g||0; assists+=+r.x||0; sub+=r.sub;
        const q=r.q||p.here, pos=String(q?.pos||p.pos||'').replace(/\s/g,'');
        const keeper=q?.keeper || q?.line===0 || /^(GK|골키퍼)/.test(pos);
        const back=q?.line>=0?q.line===1:/^(D(?!M)|WB|CB|[LR]WB|[LR]B|FB|센터백|중앙수비|풀백|윙백)/.test(pos);
        if (keeper && r.a>0 && valid(r.cs) && +r.cs<=r.a) { gk+=r.a; cs+=+r.cs; }
        else if (r.kept) { gk+=r.kept; cs+=r.clean; }
        if (!keeper && back && r.a>0 && r.r>0) { def+=r.rated||r.a; points+=(r.rated||r.a)*r.r; }
        if (r.m>0 && r.age>0) {
          count(3,r.age<=21,+r.m); count(5,r.age>=28,+r.m);
        } else if (r.timed>0) {
          bars[3].total+=r.timed; bars[3].hit+=r.young||0;
          bars[5].total+=r.timed; bars[5].hit+=r.senior||0;
        }
      }
      pick(3,p,apps,num(apps)+'경기');
      pick(4,p,goals,num(goals)+'골',apps);
      pick(5,p,assists,num(assists)+'도움',apps);
      pick(6,p,sub,'교체 '+num(sub)+'골',apps);
      if (gk>=10) pick(7,p,cs/gk,'무실점 '+Math.round(100*cs/gk)+'%',gk);
      if (def>=10) pick(9,p,points/def,rate(points/def),def);

      const e=growth[p.k], period=p.by.get(season||d.season);
      if (e && !period?.q?.loanedIn && (!e.d0 || !start || e.d0>=start)) {
        // Historical scores need an end-of-season observation. Never carry today's card into a past season.
        const last=period?.academy || period?.q?.card || (!season && p.outDate ? e.l : null);
        const dv=Y.mods.mgrcard.cardChange(e,season,last,!!period?.academy);
        if (dv!=null) {
          pick(1,p,dv,'카드 +'+dv,apps);
          count(2,dv>=5);
        }
      }
      const joined=p.joined||day(tenure[p.k]?.j)||p.inDate;
      if (!joined || !until || !start || (!p.here && !p.outDate && !rows.some(r=>r.q))) continue;
      const begin=joined>start?joined:start;
      const end=p.outDate && p.outDate<until && p.outDate>=joined?p.outDate:
        (p.here || p.outDate || p.by.get(season||d.season)?.q ? until : '');
      if (!end || end<=begin || end<=from || begin>=until) continue;
      const days=Math.floor((Date.parse(end)-Date.parse(begin>from?begin:from))/86400000);
      pick(8,p,days,num(days)+'일',apps);
      if (!p.here?.loanedIn) count(4,end>=String(+begin.slice(0,4)+3)+begin.slice(4));
    }
    // d.market.netRaw and ledger amounts are in base money. Value ranges are already in display money.
    const netBySeason=new Map(), incomplete=new Set();
    for (const m of moves.values()) {
      if (!included(m.s)) continue;
      const {p,s,buy:b,book:l,gone:g}=m;
      let fee=m.free?0:m.amount;
      if (fee==null && m.fee) {
        const won=/[원₩만억조]/.test(m.fee);
        const k=won?H.moneyRate(d):1;
        if (k>0) fee=(won?Y.parseMoney(m.fee):H.gnMoney(m.fee))/k || null;
      }
      if (fee!=null) netBySeason.set(s,(netBySeason.get(s)||0)+(m.incoming?fee:-fee));
      else incomplete.add(s);
      if (!m.incoming) {
        if (fee>0) pick(10,p,fee,H.moneyRaw(d,fee));
        const before=H.gnMoney(g?.v0?.[1]||g?.v0?.[0]), after=H.gnMoney(g?.now?.v2||g?.now?.v1);
        if (before>0 && after>before) pick(11,p,after-before,'떠난 뒤 +'+Y.moneyShown(after-before));
        continue;
      }
      const age=l?.snap?.ag || m.market?.age || p.by.get(s)?.age || b?.now?.ag;
      if (age>0) count(0,age<=21);
      const seas={};
      let minutes=0;
      for (const r of p.by.values()) {
        if (!included(r.s) || year(r.s)<year(s) || p.outDate && year(r.s)>year(C.lfSeasonOf(p.outDate))) continue;
        const min=valid(r.m)?+r.m:r.played;
        if (min>0) minutes+=min;
        if (r.a>0 && r.r>0) seas[r.s]={a:r.rated||r.a,m:min||0,g:r.g||0,s:r.x||0,r:r.r};
      }
      const grade=H.dkVerdict({seas});
      if (minutes>=900 && grade.r>0) pick(0,p,grade.r,rate(grade.r),grade.a);
      if (minutes>=1200 && grade.r>0) count(1,grade.r>=7);
      if (!(b?.v0>0)) continue;
      const q=season?p.by.get(s)?.q:p.here;
      const end=season && season!==d.season?b.cp?.end:b.now;
      const left=!season && !q && p.outDate ? growth[p.k]?.v : null;
      const now=mid(H.gnMoney(q?.valueMin || left?.[0] || end?.v1),H.gnMoney(q?.valueMax || left?.[1] || end?.v2));
      if (now>b.v0) pick(2,p,now-b.v0,'가치 +'+Y.moneyShown(now-b.v0));
    }
    for (const s of ordered) {
      const raw=balances.get(s);
      if (included(s) && valid(raw)) { netBySeason.set(s,+raw); incomplete.delete(s); }
    }
    const net=netBySeason.size && !incomplete.size ? [...netBySeason.values()].reduce((a,b)=>a+b,0) : null;
    for (const b of bars) b.pct=b.total?Math.round(100*b.hit/b.total):null;
    return {awards,bars,net};
  }

  // Use measured extremes only. Do not call a missing denominator a zero.
  function describe(bars) {
    const measured=bars.map((b,i)=>({i,v:b.pct})).filter(x=>x.v!=null).sort((a,b)=>b.v-a.v);
    if (!measured.length) return missing;
    const high=measured[0], low=measured.at(-1);

    const main=['어린 선수를 즐겨 데려오는 감독','영입한 선수가 좋은 평점을 받는 감독','선수의 성장을 이끄는 감독',
      '젊은 선수에게 출전 기회를 주는 감독','한번 만난 선수와 오래 가는 감독','베테랑에게 출전 시간을 맡기는 감독'];
    const rare=['어린 선수 영입은 드문 편','영입 후 평점 기준을 넘긴 선수는 적은 편','카드가 크게 오른 선수는 적은 편',
      '어린 선수의 출전 시간은 짧은 편','장기 동행은 드문 편','베테랑의 출전 시간은 짧은 편'];
    // Six main descriptions, one neutral and three paired descriptions.
    if (high.v<30 || high.v-low.v<10) return axes[high.i]+' '+high.v+'%'+(measured.length<2?'':high.v===low.v?' · 집계된 비율이 고른 편':' · '+axes[low.i]+' '+low.v+'%');
    if (high.i===0 && low.i===5 && bars[2].pct>=40) return '어린 선수를 데려와 키우는 감독';
    if (high.i===3 && low.i===5 && low.v<15) return '베테랑보다 젊은 선수에게 시간을 더 주는 감독';
    if (high.i===4 && low.i===0 && low.v<25) return '어린 선수 영입보다 기존 선수와의 동행을 택하는 감독';
    return main[high.i]+(low.v<30 && high.v-low.v>=25?' · '+rare[low.i]:'');
  }

  function style(){
    if (document.getElementById('ym-style')) return;
    const sheet=document.createElement('style');
    sheet.id='ym-style';
    sheet.textContent=`
.ymedals{--ym-text:var(--ink);--ym-dim:color-mix(in srgb,var(--ink) 72%,var(--panel));--ym-gold:var(--uic3_17_1,#e9c46a);--ym-base:var(--soft);font-variant-numeric:tabular-nums;min-width:0;container-type:inline-size}
html[data-theme="light"] .ymedals{--ym-gold:#805306}
#y13 .ymedals{--ym-text:var(--fg);--ym-dim:var(--mut);--ym-gold:var(--acc);--ym-base:var(--bg)}
.ymedals .ym-head{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.ymedals .ym-title{display:flex;align-items:center;gap:8px;font-size:17px;line-height:1.45;font-weight:850;color:var(--ym-text)}
.ymedals .ym-title svg,#y13 .ymedals .ym-title svg{width:21px;height:23px;flex:none;color:var(--ym-gold)}
.ymedals .ym-period{display:flex;gap:5px;flex-wrap:wrap;align-items:center}
.ymedals .ym-period button,.ymedals .ym-period select,#y13 .ymedals .ym-period :is(select,button){font:inherit;font-size:12px;font-weight:700;line-height:1.4;color:var(--ym-dim);background:var(--ym-base);box-shadow:none;border:1px solid var(--line);border-radius:7px;padding:5px 10px;min-height:28px;max-width:100%}
.ymedals .ym-period option{color:var(--ym-text);background:var(--panel)}
.ymedals .ym-period button[aria-pressed=true],#y13 .ymedals .ym-period button[aria-pressed=true]{border-color:var(--ym-gold);color:var(--ym-gold);background:color-mix(in srgb,var(--ym-gold) 9%,var(--panel))}
.ymedals .ym-desc,.ymedals .ym-say{font-size:13px;line-height:1.5;margin:5px 0 12px;color:var(--ym-dim);overflow-wrap:anywhere}
.ymedals .ym-say{font-size:16px;color:var(--ym-gold);font-weight:800;margin:11px 0}
.ymedals .ym-na.ym-say,.ymedals .ym-net .ym-na{color:var(--ym-dim)}
.ymedals .ym-grid{display:grid;gap:8px;grid-template-columns:minmax(190px,1.15fr) repeat(3,minmax(0,1fr))}
.ymedals .ym-grid .ym-t,#y13 .ymedals .ym-grid .ym-t{display:flex;align-items:center;gap:10px;width:100%;min-width:0;min-height:68px;height:auto;padding:8px 12px 8px 9px;background:var(--ym-base);border:1px solid var(--line);border-radius:9px;color:var(--ym-text);font:inherit;font-size:15px;line-height:1.4;text-align:left;white-space:normal;overflow-wrap:anywhere;box-shadow:none}
.ymedals .ym-grid:not(.ym-flat) .ym-t:last-child{grid-column:span 2}
.ymedals .ym-grid.ym-flat{grid-template-columns:repeat(4,minmax(0,1fr))}
.ymedals .ym-grid .ym-off{min-height:0;padding:8px 12px;background:transparent;border-style:dashed}
.ymedals .ym-grid .ym-top,#y13 .ymedals .ym-grid .ym-top{grid-row:1/span 4;flex-direction:column;justify-content:center;gap:10px;padding:14px 12px;text-align:center;background:radial-gradient(circle at 50% 34%,color-mix(in srgb,var(--ym-gold) 22%,var(--panel)),color-mix(in srgb,var(--ym-gold) 6%,var(--panel)) 72%);border-color:color-mix(in srgb,var(--ym-gold) 52%,var(--line))}
.ymedals .ym-t .ym-f{flex:none;display:flex;line-height:0}
.ymedals .ym-t .ym-f :is(.face,.initials){width:42px;height:42px;border-radius:50%;object-fit:cover;overflow:hidden}
.ymedals .ym-top .ym-f :is(.face,.initials){width:104px;height:104px;border:3px solid var(--ym-gold)}
.ymedals .ym-t .ym-f svg{width:100%;height:100%}
.ymedals .ym-t .ym-x{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}
.ymedals .ym-top .ym-x{flex:none;align-items:center;gap:3px}
.ymedals .ym-grid .ym-x>*{max-width:100%;min-width:0;color:inherit;white-space:normal;overflow:visible;line-height:1.4}
.ymedals .ym-t strong{font-weight:850;font-size:1.04em}
.ymedals .ym-t .ym-cat,.ymedals .ym-t .ym-none{font-size:13px;color:var(--ym-dim);font-weight:650}
.ymedals .ym-t .ym-val{color:var(--ym-gold);font-size:14px;font-weight:800}
.ymedals .ym-top .ym-cat{font-size:15px;color:var(--ym-gold);font-weight:800}
.ymedals .ym-top strong{font-size:19px}
.ymedals .ym-top .ym-val{font-size:26px;line-height:1.2;font-weight:850}
.ymedals .ym-t .ym-none{margin:0;color:color-mix(in srgb,var(--ym-dim) 65%,#999)}
.ymedals button,.ymedals select,.ym-picks summary{cursor:pointer}
.ymedals button:hover,.ymedals button:focus-visible,.ymedals select:focus-visible{outline:2px solid var(--ym-gold);outline-offset:1px}
.ym-picks{border-top:1px solid var(--line);margin-top:13px;padding:10px 0 0;color:inherit;font-size:13px;line-height:1.6}
.ym-picks summary{font-weight:750}
.ym-picks[open] summary{margin-bottom:8px}
.ymedals .ym-picks div,.ymedals .ym-inline{padding-top:6px;color:var(--ym-dim);overflow-wrap:anywhere}
.ymedals .ym-rows{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,max(360px,30%)),1fr));column-gap:30px}
.ymedals .ym-row{max-width:560px;display:grid;grid-template-columns:114px 1fr 63px;column-gap:15px;row-gap:3px;align-items:center;font-size:14px;line-height:1.55;padding:7px 0;color:var(--ym-text);border-top:1px solid var(--line)}
.ymedals .ym-row>strong{grid-row:span 2;font-weight:750}
.ymedals .ym-row>b,.ymedals .ym-net>b{font-size:16px;font-weight:850;text-align:right;grid-area:1/3/3/4}
.ymedals .ym-row>small{grid-column:2;font-size:12px;color:var(--ym-dim)}
.ymedals .ym-row .ym-rail{height:8px;background:color-mix(in srgb,var(--ym-text) 13%,var(--panel));border-radius:8px;overflow:hidden}
.ymedals .ym-rail span{display:block;height:100%;border-radius:8px;background:var(--ym-gold)}
.ymedals .ym-row .ym-none{color:var(--ym-dim);grid-column:2/-1;font-size:13px}
.ymedals .ym-net{display:flex;justify-content:space-between;gap:12px;align-items:center;border-top:1px solid var(--line);margin-top:4px;padding-top:12px;font-size:14px}
.ymedals .ym-net .ym-pos{color:var(--good,#54cf9a)}.ymedals .ym-net .ym-neg{color:var(--bad,#ff9185)}
html[data-theme="light"] .ymedals .ym-pos{color:#126338}html[data-theme="light"] .ymedals .ym-neg{color:#a42720}
@container (max-width:900px){.ymedals .ym-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}.ymedals .ym-grid .ym-top,#y13 .ymedals .ym-grid .ym-top{grid-row:auto;grid-column:1/-1;flex-direction:row;justify-content:flex-start;text-align:left;gap:14px;padding:10px 14px}.ymedals .ym-top .ym-x{flex:1;align-items:flex-start}.ymedals .ym-top .ym-f :is(.face,.initials){width:72px;height:72px}.ymedals .ym-top .ym-val{font-size:21px}.ymedals .ym-grid .ym-t{font-size:14px;padding:7px 9px 7px 7px}.ymedals .ym-t .ym-f :is(.face,.initials){width:36px;height:36px}.ymedals .ym-top .ym-f :is(.face,.initials){width:72px;height:72px}}
@container (max-width:600px){.ymedals .ym-grid,.ymedals .ym-grid.ym-flat{grid-template-columns:repeat(2,minmax(0,1fr))}.ymedals .ym-grid:not(.ym-flat) .ym-t:last-child{grid-column:auto}.ymedals .ym-grid .ym-t{font-size:13px}.ymedals .ym-t .ym-cat,.ymedals .ym-t .ym-val{font-size:12px}.ymedals .ym-row{grid-template-columns:94px 1fr 42px;column-gap:8px;font-size:13px}}
`;
    document.head.append(sheet);
  }
  const icon='<svg viewBox="0 0 24 26" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M10 11 3 2h6l5 7m-1-5 2-2h6l-7 9"/><circle cx="12" cy="17" r="7"/><path fill="currentColor" stroke="none" d="m12 12 1.4 3 3.4.5-2.5 2.4.6 3.3-2.9-1.6-2.9 1.6.6-3.3-2.5-2.4 3.4-.5Z"/></svg>';
  const chart='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 5v14h18M8 15v-4m5 4V5m5 10V8"/></svg>';
  function header(profile,s,ordered) {
    const options=ordered.map(v=>'<option '+(s===v?'selected ':'')+'value="'+esc(v)+'">'+esc(v)+'</option>').join('');
    return '<div class="ym-head"><div class="ym-title" role="heading" aria-level="3">'+(profile?chart+'선수 운영 지문':icon+'기록 훈장 12')+'</div>'
      +'<div class="ym-period" role="group" aria-label="기간"><button type="button" data-ym-period="" aria-pressed="'+!s+'">재임 전체</button>'
      +'<button type="button" data-ym-period="season" aria-pressed="'+!!s+'">시즌별</button>'
      +(s?'<select aria-label="시즌 선택" data-ym-year>'+options+'</select>':'')+'</div></div>';
  }
  function manual(d) {
    const key=JSON.stringify([d.career,d.club]);
    const book=M.loadJson(M.careerKey(d,'club13'),{})?.clubs?.[key] ?? M.loadJson('yagobi.club13.v1.'+key,{});
    const log=Array.isArray(book?.log30)?book.log30.filter(x=>x?.k==='hall' && x.a?.[0] && x.date<=d.gameDate):[];
    return '<details class="ym-picks"><summary>감독이 고른 이름 ('+log.length+'명)</summary>'
      +(log.map(x=>'<div>'+esc([x.date,x.a[0],x.a[1]].filter(Boolean).join(' · '))+'</div>').join('')||'<div>'+missing+'</div>')
      +'<div>왕조의 명예의 전당에서 선수를 직접 헌액하거나 취소할 수 있어요.</div></details>';
  }
  // medal-face-v1 (jacob 12-22 "셋 다 7에 넣기"): one award is a big tile with the player's FM face, the others carry a small face.
  // The big tile is the first award that has a winner (신의 한 수 when it exists), so it is never an empty box; with no winner at all
  // the grid stays four plain columns. Same winners, rules and click targets; no picture → the shirt back faceHtml already draws.
  function tiles(d,a,archive) {
    const lead=a.findIndex(Boolean), order=a.map((w,i)=>i);
    if (lead>0) { order.splice(lead,1); order.unshift(lead); }
    order.sort((x,y)=>!a[x]-!a[y]);   // the ones already given first
    return '<div class="ym-desc">'+esc(d.club||'')+' · 우리 팀 기록으로 선정해요. 이름을 누르면 선수 상세를 볼 수 있어요.</div>'
      +'<div class="ym-grid'+(lead<0?' ym-flat':'')+'">'+order.map(i=>{
        const w=a[i], title='<span class="ym-cat">'+labels[i]+'</span>', top=i===lead?' ym-top':'';
        if (!w) return '<div class="ym-t ym-off" title="'+rules[i]+'"><span class="ym-x">'+title+'<span class="ym-none">'+missing+'</span></span></div>';
        const ref=!w.p.here && w.p.legend?' data-lgp="'+esc(w.p.legend)+'"':'';
        return '<button type="button" class="ym-t'+top+'"'+ref+' data-ym-pick="'+i+'" title="'+esc(rules[i]+' · '+w.p.n)+'">'
          +'<span class="ym-f">'+M.faceHtml(uid(w.p.id)?w.p.id:null,w.p.n,'face ym-face')+'</span>'
          +'<span class="ym-x">'+title+'<strong>'+esc(w.p.n)+'</strong><span class="ym-val">'+esc(w.text)+'</span></span></button>';
      }).join('')+'</div><div class="ym-detail" aria-live="polite"></div>'+(archive?'':manual(d));
  }
  function profile(d,r) {
    const net=r.net, sign=net==null?'ym-na':net<0?'ym-pos':net>0?'ym-neg':'';
    const line=describe(r.bars);
    return '<div class="ym-say'+(line===missing?' ym-na':'')+'">'+esc(line)+'</div><div class="ym-rows">'+r.bars.map((b,i)=>
      '<div class="ym-row"><strong>'+axes[i]+'</strong>'+(b.pct==null?'<span class="ym-none">'+missing+'</span>':
        '<div class="ym-rail"><span style="width:'+b.pct+'%"></span></div><b>'+b.pct+'%</b>'
        +'<small>'+criteria[i]+' · '+num(b.hit)+' / '+num(b.total)+([3,5].includes(i)?'분':'명')+'</small>')+'</div>').join('')+'</div>'
      +'<div class="ym-net"><strong>이적 수지</strong><b class="'+sign+'">'+(net==null?missing:(net<0?'흑자 ':net>0?'적자 ':'균형 ')+esc(H.tfNet(d,net).v))+'</b></div>';
  }
  function view(d,kind,all,gone) {
    if (!d || live(d)) return '';
    style();
    const key=stamp(d);
    if (cache?.key!==key) {
      const data=collect(d,all,gone);
      const keep=cache?.scope===scope(d) && data.ordered.includes(cache.season);
      cache={key,scope:scope(d),data,scores:new Map(),season:keep?cache.season:''};
    }
    const {data,scores,season}=cache;
    if (!scores.has(season)) scores.set(season,score(d,data,season));
    const r=scores.get(season), fingerprint=kind==='profile';
    return '<div class="ymedals'+(kind==='archive'?'':' card')+'" data-ym="'+kind+'">'+header(fingerprint,season,data.ordered)
      +(fingerprint?profile(d,r):tiles(d,r.awards,kind==='archive'))+'</div>';
  }
  function selectPeriod(el,s) {
    const d=M.state.data;
    if (!d || live(d) || !cache || s && !cache.data.ordered.includes(s)) return;
    cache.season=s;
    const root=el.closest('[data-ym]'), html=view(d,root.dataset.ym);
    if (!html) return;
    const wrap=document.createElement('div');
    wrap.innerHTML=html;
    const next=wrap.firstElementChild;
    root.replaceWith(next);
    next.querySelector(s?'select':'button')?.focus({preventScroll:true});
  }
  document.addEventListener('change',e=>{
    if (e.target.matches('[data-ym-year]')) selectPeriod(e.target,e.target.value);
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-ym-period],[data-ym-pick]');
    if (!b || !cache || !M.state.data || live(M.state.data) || cache.scope!==scope(M.state.data)) return;
    if (b.hasAttribute('data-ym-period')) return selectPeriod(b,b.dataset.ymPeriod?M.state.data.season:'');
    const root=b.closest('[data-ym]'), s=root.querySelector('select')?.value||'';
    const w=cache.scores.get(s)?.awards[b.dataset.ymPick];
    if (!w) return;
    const p=w.p;
    if (p.here || p.legend) {
      // The archive is a modal dialog. Close it before showing the standard player sheet underneath.
      b.closest('#y13')?.querySelector('[data-a="exit"]')?.click();
      if (p.here) M.openPlayer({name:p.here.name,id:p.here.id,row:p.here});
      // Former players use the archive's existing [data-lgp] click handler.
      return;
    }
    // A former player or academy loan may have only a snapshot, without a current profile.
    const history=[...p.by.values()].filter(r=>!s||r.s===s).map(r=>[r.s,r.q?.pos,r.a!=null?num(r.a)+'경기':'',
      r.g!=null?num(r.g)+'골':'',r.x!=null?num(r.x)+'도움':'',r.r>0?'평점 '+r.r.toFixed(2):''].filter(Boolean).join(' · '));
    root.querySelector('.ym-detail').innerHTML='<div class="ym-inline"><strong>'+esc(p.n)+'</strong> · '+labels[b.dataset.ymPick]+' · '+esc(w.text)
      +history.map(line=>'<div>'+esc(line)+'</div>').join('')+'</div>';
  },true);
  Y.mods.medals={hall:(d,all,gone,archive)=>view(d,archive?'archive':'hall',all,gone),profile:d=>view(d,'profile')};
})();
