/* Starlizard B · 데이터랩과 경기 전 상대 분석 전용. */
(function(){
'use strict';
// begin makeTeamModel
function makeTeamModel() {
  'use strict';
  const nat = Number.isSafeInteger;
  const array = x => Array.isArray(x) ? x : [];
  const zeroes = n => new Float64Array(n);
  const blank = () => ({played:0, gf:0, ga:0, opp:new Set()});
  const pause = () => new Promise(resolve => setTimeout(resolve, 0));
  const clock = () => performance.now();

  // Both ends can report one match. Never choose between contradictory reports.
  function unique(list, size, ended) {
    const ids = new Map(), slots = new Map();
    for (const g of array(list)) {
      if (!g || !(typeof g.id === 'string' && g.id.trim() || nat(g.id) && g.id > 0) ||
          !/^\d{4}-\d{2}-\d{2}$/.test(g.date) || !Number.isFinite(Date.parse(g.date)) ||
          new Date(g.date).toISOString().slice(0,10) !== g.date ||
          !nat(g.h) || !nat(g.a) || Math.min(g.h,g.a)<0 || Math.max(g.h,g.a)>=size || g.h===g.a ||
          ended && (!nat(g.hg) || !nat(g.ag) || Math.min(g.hg,g.ag)<0 || Math.max(g.hg,g.ag)>99)) continue;
      const key = String(g.id), old = ids.get(key);
      if (!ids.has(key)) ids.set(key, g);
      else if (old && (old.date!==g.date || old.h!==g.h || old.a!==g.a ||
               ended && (old.hg!==g.hg || old.ag!==g.ag))) ids.set(key, null);
    }
    const games = [...ids.values()].filter(Boolean);
    for (const g of games) for (const i of [g.h,g.a]) {
      const slot = g.date+'|'+i;
      slots.set(slot, (slots.get(slot)||0)+1);
    }
    return games.filter(g=>slots.get(g.date+'|'+g.h)===1 && slots.get(g.date+'|'+g.a)===1)
      .sort((x,y)=>x.date<y.date ? -1 : x.date>y.date ? 1 : x.h-y.h || x.a-y.a);
  }

  function totals(size, games) {
    const rows = Array.from({length:size}, blank);
    let H=0, A=0;
    for (const g of games) {
      const h=rows[g.h], a=rows[g.a];
      h.opp.add(g.a); a.opp.add(g.h);
      h.played++; h.gf+=g.hg; h.ga+=g.ag; H+=g.hg;
      a.played++; a.gf+=g.ag; a.ga+=g.hg; A+=g.ag;
    }
    return {rows,H,A};
  }

  function connected(rows) {
    if (!rows.length || rows.some(x=>x.opp.size<2)) return false;
    const seen = new Set([0]);
    for (const i of seen) for (const j of rows[i].opp) seen.add(j);
    return seen.size===rows.length;
  }

  function finish(mode, reason, n, home, away, rows) {
    const avg = (home+away)/2;
    for (const x of rows) {
      x.gf = avg*Math.exp(x.attack);
      x.ga = avg*Math.exp(-x.defense);
    }
    return {mode, reason, n, rows, mu:Math.log(away), homeEffect:Math.log(home/away)};
  }

  // Table only. Ground effects need confirmed results; use them in the backtest only.
  function simple(teams,n,reason,past) {
    const no = why => ({mode:'none',reason:why,n,rows:[]});
    let total=0, played=0;
    if (teams.length<2) return no('리그 순위표가 없어요.');
    for (const t of teams) {
      if (!t || !nat(t.gf) || !nat(t.ga) || !nat(t.played) || Math.min(t.gf,t.ga)<0 ||
          t.played<1 || t.played>500 || Math.max(t.gf,t.ga)>99*t.played)
        return no('모든 팀의 경기 수와 득실 기록이 필요해요.');
      total+=t.gf+t.ga; played+=t.played;
    }
    const avg=total/(2*played);
    if (!avg) return no('아직 리그 득점 기록이 없어요.');
    const home=past ? (past.H+2*avg)/(n+2) : avg;
    const away=past ? (past.A+2*avg)/(n+2) : avg;
    return finish('simple',reason,n,home,away,teams.map(t=>{
      const denom=(t.played+5)*avg;
      return {played:t.played,attack:Math.log((t.gf+5*avg)/denom),defense:-Math.log((t.ga+5*avg)/denom)};
    }));
  }

  // Poisson block Newton step with L2 penalty and sum of coefficients fixed at zero.
  // The Lagrange multiplier is chosen so the increments sum to zero as well.
  function step(effect, expected, rows, sign) {
    const ridge=6;
    let sum=0, weight=0, max=0;
    for (let i=0;i<rows.length;i++) {
      const y=sign>0 ? rows[i].gf : rows[i].ga;
      const w=1/(expected[i]+ridge);
      weight+=w;
      sum+=(sign*(y-expected[i])-ridge*effect[i])*w;
    }
    const offset=sum/weight;
    for (let i=0;i<rows.length;i++) {
      const y=sign>0 ? rows[i].gf : rows[i].ga;
      expected[i]=(sign*(y-expected[i])-ridge*effect[i]-offset)/(expected[i]+ridge);
      max=Math.max(max,Math.abs(expected[i]));
    }
    for (let i=0;i<rows.length;i++) effect[i]+=expected[i]/Math.max(1,max);
    return max;
  }

  function adjusted(games,data) {
    const {rows,H,A}=data, size=rows.length, n=games.length;
    if (n<2*size || !H && !A || !connected(rows)) return null;
    const att=zeroes(size), def=zeroes(size), e=zeroes(size);
    const hf=zeroes(n), af=zeroes(n), avg=(H+A)/(2*n);
    let home,away;
    function rates() {
      let sh=2,sa=2;
      for (let j=0;j<n;j++) {
        const g=games[j];
        sh+=hf[j]=Math.exp(att[g.h]-def[g.a]);
        sa+=af[j]=Math.exp(att[g.a]-def[g.h]);
      }
      home=(H+2*avg)/sh; away=(A+2*avg)/sa;
    }
    function update(attack) {
      rates(); e.fill(0);
      for (let j=0;j<n;j++) {
        const g=games[j];
        e[attack ? g.h : g.a]+=home*hf[j];
        e[attack ? g.a : g.h]+=away*af[j];
      }
      return step(attack ? att : def,e,rows,attack ? 1 : -1);
    }
    let gap=Infinity;
    for (let k=0;k<48 && gap>1e-7;k++) gap=Math.max(update(true),update(false));
    if (!(gap<1e-4)) return null;
    rates();
    return finish('adjusted','',n,home,away,rows.map((x,i)=>({played:x.played,attack:att[i],defense:def[i]})));
  }

  function fit(teams,games) {
    teams=array(teams);
    const uniqueGames=unique(games,teams.length,true);
    const n=uniqueGames.length;
    return adjusted(uniqueGames,totals(teams.length,uniqueGames)) ||
      simple(teams,n,n<teams.length*2 ? '상대가 확인된 리그 경기가 적어요.' : '리그 전체의 상대 보정에 필요한 대진이나 득점 기록이 부족해요.');
  }

  // Cumulative Poisson mass; the last bucket absorbs a tail below 1e-12.
  function cdf(mean) {
    if (!Number.isFinite(mean) || mean<0 || mean>200) return null;
    let term=Math.exp(-mean), sum=term;
    const p=[sum];
    for (let k=1;sum<1-1e-12 && k<512;k++) {
      term*=mean/k;
      p.push(sum+=term);
    }
    p[p.length-1]=1;
    return p;
  }

  function odds(home,away) {
    const x=cdf(home), y=cdf(away);
    if (!x || !y) return null;
    let pW=0,pD=0;
    for (let k=0;k<x.length;k++) {
      const mass=x[k]-(x[k-1]||0), less=k ? y[k-1]??1 : 0;
      pW+=mass*less;
      pD+=mass*((y[k]??1)-less);
    }
    const pL=Math.max(0,1-pW-pD);
    return {home,away,pW,pD,pL,xp:3*pW+pD};
  }
  function predict(model,h,a) {
    if (!model || !nat(h) || !nat(a) || h===a || !model.rows[h] || !model.rows[a]) return null;
    const H=model.rows[h], A=model.rows[a];
    return odds(Math.exp(model.mu+model.homeEffect+H.attack-A.defense),
                Math.exp(model.mu+A.attack-H.defense));
  }

  function metrics() {
    return {brier:0,mae:0,bins:Array.from({length:5},()=>({n:0,p:0,actual:0}))};
  }
  function mark(m,p,g) {
    const actual=g.hg>g.ag ? 0 : g.hg===g.ag ? 1 : 2;
    m.mae+=Math.abs(p.xp-[3,1,0][actual]);
    [p.pW,p.pD,p.pL].forEach((q,i)=>{
      const observed=+(i===actual), bin=m.bins[Math.min(4,Math.floor(5*q))];
      m.brier+=(q-observed)**2;
      bin.n++; bin.p+=q; bin.actual+=observed;
    });
  }
  function average(m,n) {
    m.brier=n ? m.brier/n : null; m.mae=n ? m.mae/n : null;
    for (const b of m.bins) {
      b.p=b.n ? b.p/b.n : null;
      b.actual=b.n ? b.actual/b.n : null;
    }
    return m;
  }

  // Strict date boundary. No lookup of present-day points, goals or form.
  async function score(teams,games,alive=()=>true) {
    if (!alive()) return null;
    const size=array(teams).length, all=unique(games,size,true), adj=metrics(), base=metrics();
    let n=0, start=clock();
    for (let i=0,j=0;i<all.length;i=j) {
      for (j=i+1;j<all.length && all[j].date===all[i].date;j++) {}
      if (i<2*size) continue;
      if (clock()-start>=5) { await pause(); start=clock(); }
      if (!alive()) return null;
      const past=all.slice(0,i), data=totals(size,past), model=adjusted(past,data);
      if (!model) continue;
      const ref=simple(data.rows,i,'',data);
      for (let k=i;k<j;k++) {
        const g=all[k], p=predict(model,g.h,g.a), q=predict(ref,g.h,g.a);
        if (p && q) { mark(adj,p,g); mark(base,q,g); n++; }
      }
    }
    return {n,skipped:all.length-n,adjusted:average(adj,n),simple:average(base,n)};
  }

  async function simulate(teams,model,fixtures,alive=()=>true) {
    if (!alive()) return null;
    teams=array(teams);
    const size=teams.length, seed=6042, runs=10000;
    const no=reason=>({mode:'none',reason,runs:0,seed,rows:[],known:0,missing:0});
    if (!model || !size || model.mode==='none' || model.rows.length!==size)
      return no(model && model.reason || '팀별 득실 기록이 부족해요.');
    if (teams.some(t=>!t || !nat(t.left) || t.left<0 || t.left>200 || !nat(t.points) || Math.abs(t.points)>10000))
      return no('남은 경기 수와 현재 승점을 확인할 수 없어요.');
    if (!teams.some(t=>t.left)) return no('남은 리그 경기가 없어요.');
    const games=unique(fixtures,size,false), left=teams.map(t=>t.left), pairs=[];
    const bad='득점 기록을 확인해 주세요.';
    for (const {h,a} of games) {
      if (--left[h]<0 || --left[a]<0) return no('확인된 일정이 남은 경기 수보다 많아요.');
      const p=predict(model,h,a);
      if (!p) return no(bad);
      pairs.push({h,a,x:cdf(p.home),y:cdf(p.away)});
    }
    const missing=left.reduce((a,b)=>a+b,0);
    const neutral=model.rows.map((t,i)=>left[i] ? odds(t.gf,t.ga) : null);
    if (left.some((n,i)=>n && !neutral[i])) return no(bad);
    // Mulberry32 with a local state. A cancelled run cannot shift the next stream.
    let s=seed;
    function random() {
      let x=s=(s+0x6D2B79F5)|0;
      x=Math.imul(x^(x>>>15),x|1);
      x^=x+Math.imul(x^(x>>>7),x|61);
      return ((x^(x>>>14))>>>0)/4294967296;
    }
    function draw(c) {
      const r=random();
      let k=0;
      while (r>c[k]) k++;
      return k;
    }
    const hist=teams.map(t=>new Uint32Array(t.left*3+1));
    const points=zeroes(size), gd=zeroes(size);
    // Share the tied rank interval equally. No extra draws or inferred tie-break rules.
    const me=teams.findIndex(t=>t.mine), ranks=!missing && me>=0 ? new Float64Array(size) : null;
    for (let r=0;r<runs;) {
      await pause();
      if (!alive()) return null;
      const start=clock();
      do {
        points.fill(0); gd.fill(0);
        let drawn=0, balance=0, gained=0;
        for (const g of pairs) {
          const diff=draw(g.x)-draw(g.y);
          gd[g.h]+=diff; gd[g.a]-=diff;
          if (diff>0) points[g.h]+=3;
          else if (diff<0) points[g.a]+=3;
          else { points[g.h]++; points[g.a]++; drawn++; }
        }
        for (let i=0;i<size;i++) {
          balance+=gd[i]; gained+=points[i];
          // Unknown opponents are not joined into fabricated matches.
          for (let j=0;j<left[i];j++) {
            const q=neutral[i], u=random();
            points[i]+=u<q.pW ? 3 : u<q.pW+q.pD ? 1 : 0;
          }
          hist[i][points[i]]++;
        }
        if (ranks) {
          const mine=teams[me].points+points[me];
          let above=0,tied=0;
          for (let j=0;j<size;j++) {
            const delta=teams[j].points+points[j]-mine;
            if (delta>0) above++;
            else if (!delta) tied++;
          }
          for (let j=above;j<above+tied;j++) ranks[j]+=1/tied;
        }
        if (balance || gained+drawn!==3*pairs.length) return no('대진별 승점과 득실 합계가 맞지 않아요.');
        r++;
      } while (r<runs && r%256 && clock()-start<5);
    }
    const rows=hist.map((counts,i)=>{
      const start=teams[i].points;
      function quantile(p) {
        let total=0;
        for (let k=0;k<counts.length;k++) if ((total+=counts[k])>=p*runs) return start+k;
      }
      const mean=start+counts.reduce((s,n,k)=>s+n*k,0)/runs;
      return {lo:quantile(.1),median:quantile(.5),hi:quantile(.9),mean,
              known:teams[i].left-left[i],unknown:left[i]};
    });
    if (me>=0) {
      rows[me].hist=Array.from(hist[me]);
      if (ranks) rows[me].ranks=Array.from(ranks);
    }
    return {mode:missing ? 'counts' : 'fixtures',seed,runs,known:pairs.length,missing,rows,
      reason:missing ? '전체 대진이 없어 미확인 일정은 남은 경기 수로 계산했어요.' : ''};
  }

  return {fit,predict,score,simulate};
}
// end makeTeamModel
// Our league results. No I/O here. Caller supplies only this career's locked xp1 rows.
function makeTeamHistory(esc) {
  'use strict';
  const list = x => Array.isArray(x) ? x : [];
  const name = x => typeof x === 'string' ? x.trim() : '';
  const day = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) &&
    Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0, 10) === x;
  const id = x => Number.isSafeInteger(x) && x > 0;
  const key = x => id(x) ? String(x) : name(x);
  const goal = x => Number.isInteger(x) && x >= 0 && x <= 50;
  const venue = (date, club, opp, home) => [date, home ? club : opp, home ? opp : club].join('|');
  const num = x => x.toFixed(2);
  const signed = x => (x >= .005 ? '+' : '') + num(Math.abs(x) < .005 ? 0 : x);
  const delta = x => '<b class="' + (x >= .005 ? 'slt-up' : x <= -.005 ? 'slt-down' : '') + '">' + signed(x) + '</b>';
  const note = x => '<p class="slt-note">' + x + '</p>';
  function read(d, raw, extra) {
    const r = {games:[], joined:'', start:'', excluded:0, unknown:0, invalid:0, forecasts:0, n:0, brier:0, mae:0};
    const today = name(d?.gameDate).slice(0,10), club = name(d?.club), div = name(d?.division);
    const season = /^(\d{4})(?:[\/-](\d{2}|\d{4}))?$/.exec(name(d?.season));
    if (!day(today) || !season || !club || !div || !name(d.career) || d.noClub || d._tableOld) return r;
    // Same season boundaries as clvSeaStart, career suffix as in careerStartYmd.
    const year = +season[1], month = season[2] ? '-07-01' : '-01-01';
    if (season[2] && !String(year+1).endsWith(season[2])) return r;
    const from = year + month, to = (year+1) + month;
    if (today < from || today >= to) return r;
    const start = name(d.career).split('|').pop().match(/((?:19|20)\d\d)\D{1,4}(\d{1,2})\D{1,4}(\d{1,2})/);
    const cs = start && [start[1],start[2].padStart(2,'0'),start[3].padStart(2,'0')].join('-');
    if (day(cs) && cs <= today) r.start = cs;
    if (day(d.clubJoined) && d.clubJoined <= today && d.clubJoined >= r.start) r.joined = d.clubJoined;
    const inScope = x => (!x.career || x.career === d.career) && (!x.club || x.club === d.club) &&
      (!x.season || x.season === d.season) && (!x.division || x.division === d.division);
    const inSeason = date => day(date) && date >= from && date < to && date <= today;
    const byDay = new Map(), seen = new Map(), ambiguous = new Set();
    const clubs = new Map();
    for (const t of list(d.table)) if (name(t?.team)) {
      const k = name(t.team);
      clubs.set(k, clubs.has(k) ? false : t);
    }
    function add(g, fixture) {
      if (!g || !inScope(g)) return;
      const date = fixture ? g.d : g.date, league = fixture ? g.l : g.league;
      const comp = name(fixture ? g.c : g.comp), res = fixture ? g.r : g.res;
      if (!inSeason(date) || !(league === true || (fixture && league === 1)) || (fixture && !res)) return;
      const opp = name(fixture ? g.o : g.opp), ref = clubs.get(opp);
      if (!opp || opp === club || ref === false || ref?.mine) { r.unknown++; return; }
      const side = fixture ? g.h : g.home, home = fixture && (side === 1 || side === 0) ? !!side : side;
      const {gf, ga} = g;
      if ((comp && comp !== div && comp !== 'league') || g.friendly || g.penWin || g.penLoss ||
          g.cancelled || g.postponed || g.live || g.lv || g.done === false || typeof home !== 'boolean' ||
          !goal(gf) || !goal(ga) || res !== (gf > ga ? 'W' : gf < ga ? 'L' : 'D')) { r.excluded++; return; }
      const ids = [g.oppId, g.logo, ref?.logo].filter(id);
      if (new Set(ids).size > 1) { r.unknown++; ambiguous.add(date); return; }
      const oppId = ids[0] || null, mid = key(g.mid), prev = byDay.get(date);
      if (mid) {
        if (seen.has(mid) && seen.get(mid) !== date) { ambiguous.add(seen.get(mid)); ambiguous.add(date); }
        seen.set(mid,date);
      }
      if (prev) {
        if (prev.opp !== opp || prev.home !== home || prev.gf !== gf || prev.ga !== ga ||
            (prev.oppId && oppId && prev.oppId !== oppId) || (prev.mid && mid && prev.mid !== mid)) ambiguous.add(date);
        if (!prev.mid && mid) prev.id = prev.mid = mid;
        if (!prev.oppId) prev.oppId = oppId;
        return;
      }
      byDay.set(date, {id:mid || venue(date,club,opp,home), mid, date, opp, oppId, home, gf, ga, res,
        pts:gf > ga ? 3 : gf < ga ? 0 : 1, xp:null, pW:null, pD:null, pL:null});
    }
    for (const g of list(d.recent)) add(g,false);
    for (const g of list(d.fixtures)) add(g,true);
    for (const g of list(extra)) add(g,false);
    for (const date of ambiguous) if (byDay.delete(date)) r.excluded++;
    r.games = Array.from(byDay.values()).sort((a,b) => a.date < b.date ? -1 : 1);
    if (!raw || (day(cs) && cs > today) || (day(d.clubJoined) && d.clubJoined > today)) return r;
    let store;
    try { store = JSON.parse(raw); } catch (_) {}
    if (store?.v !== 1 || !inScope(store) || !Array.isArray(store.rows) || store.rows.length > 400) {
      r.broken = true; return r;
    }
    const ids = new Set(), blocked = new Set(), picks = new Map();
    for (const p of store.rows) {
      if (!p || !inScope(p) || !inSeason(p.date) || (day(p.fixedAt) && p.fixedAt > today) || p.comp !== 'league' || p.model !== 'xp1') continue;
      const {date, home, pW, pD, pL, xp} = p, mid = key(p.mid), opp = name(p.opp);
      if (!mid || !opp || typeof home !== 'boolean' || !(p.oppId === null || id(p.oppId)) ||
          !day(p.fixedAt) || p.fixedAt > date || p.fixedAt < r.start ||
          ![pW,pD,pL].every(x => Number.isFinite(x) && x >= 0 && x <= 1) ||
          !Number.isFinite(xp) || xp < 0 || xp > 3 || Math.abs(pW+pD+pL-1) > .002 || Math.abs(3*pW+pD-xp) > .01) {
        r.invalid++; continue;
      }
      // Older clubs share the career key. Respect explicit IDs, mcId and compact date|opp|side keys.
      const known = venue(date,club,opp,home), g = byDay.get(date), parts = mid.split('|');
      // A uses an immutable scoped application key. An FM result may also carry its own, separate ID.
      const scoped = mid.startsWith('[');
      if (scoped && mid !== JSON.stringify([JSON.stringify([club,div,d.season]),date,opp,home])) {
        r.invalid++; continue;
      }
      const triplet = !scoped && parts.length === 3 && day(parts[0]) && !g?.mid;
      const compact = triplet && /^(H|A|1|0|true|false|홈|원정)$/i.test(parts[2]);
      if ((!scoped && p.fixedAt < r.joined && p.club !== club && mid !== known) ||
          (triplet && mid !== known && !(compact && parts[0] === date && parts[1] === opp && /^(H|1|true|홈)$/i.test(parts[2]) === home))) {
        r.invalid++; continue;
      }
      r.forecasts++;
      if (ids.has(mid)) blocked.add(mid);
      ids.add(mid);
      if (!g || opp !== g.opp || home !== g.home || (g.oppId && p.oppId && g.oppId !== p.oppId) || (!scoped && g.mid && mid !== g.mid)) continue;
      picks.set(date, picks.has(date) ? null : {mid,pW,pD,pL,xp});
    }
    for (const g of r.games) {
      const p = picks.get(g.date);
      if (!p || blocked.has(p.mid)) continue;
      const {xp,pW,pD,pL} = p;
      Object.assign(g,{xp,pW,pD,pL});
      r.brier += (pW-(g.pts===3))**2 + (pD-(g.pts===1))**2 + (pL-(g.pts===0))**2;
      r.mae += Math.abs(g.pts-xp); r.n++;
    }
    if (r.n) { r.mae /= r.n; r.brier /= r.n; }
    return r;
  }
  function stats(games) {
    const a = {n:games.length,pts:0,home:0,pairs:0,actual:0,xp:0,diff:0};
    for (const g of games) {
      a.pts += g.pts; if (g.home) a.home++;
      if (g.xp === null) continue;
      a.pairs++; a.actual += g.pts; a.xp += g.xp;
    }
    a.diff = a.actual - a.xp;
    return a;
  }
  function limits(r) {
    const lines = [];
    if (!r.games.length) lines.push('자료 부족 · 이번 시즌에 확인한 리그 종료 경기가 없어요.');
    if (r.unknown) lines.push('상대 미확인 ' + r.unknown + '건을 뺐어요.');
    if (r.excluded) lines.push('대회·구장·결과가 맞지 않는 ' + r.excluded + '건을 뺐어요.');
    if (r.broken) lines.push('자료 부족 · 경기 전 기록을 읽을 수 없어요.');
    else if (!r.n) lines.push('이력 쌓는 중 · 경기 전 기록과 연결된 결과가 없어요.');
    return lines.length ? note(lines.join(' ')) : '';
  }
  function flow(r) {
    const games = r.games.slice(-20), paired = games.some(g => g.xp !== null);
    if (!games.length) return limits(r);
    const row = (title,gs) => {
      const s = stats(gs);
      return '<div>' + title + ' ' + s.n + '경기' + (s.n ? ' · ' + num(s.pts/s.n) + '점' : '') +
        (paired && s.n ? ' · ' + (s.pairs ? '차이 ' + delta(s.diff/s.pairs) + ' (' + s.pairs + '경기)' : '연결 없음') : '') + '</div>';
    };
    const part = (title,gs) => {
      const s = stats(gs);
      return '<div class="slt-stat"><strong>' + title + ' ' + s.n + '경기</strong>' +
        (s.n ? ' · 경기당 ' + num(s.pts/s.n) + '점' + row('홈',gs.filter(g=>g.home)) + row('원정',gs.filter(g=>!g.home)) : '') +
        (s.pairs ? '<div>경기당 차이 ' + delta(s.diff/s.pairs) + ' · 누적 ' + delta(s.diff) + ' (' + s.pairs + '경기)</div>' : '') + '</div>';
    };
    return '<div class="slt-grid">' + part('최근',games.slice(-5)) + part('직전',games.slice(0,-5)) + '</div>' +
      (paired ? note('홈·원정은 경기당 승점이에요. 차이는 이력이 있는 경기만 골라 실제 승점에서 경기 전 기대 승점을 뺐어요.') :
        r.n ? note('이력 쌓는 중 · 이 구간은 홈·원정 승점만 볼 수 있어요.') : '') + limits(r);
  }
  function tenure(r) {
    const {games,joined,start} = r;
    const cut = joined || start;
    let html = joined ? note('구단 이동을 확인한 ' + joined + '부터 부임 뒤로 구분해요. 실제 계약일과 다를 수 있어요.') :
      note('자료 부족 · 구단 이동일을 확인할 수 없어 날짜별로만 봐요.' + (start ? ' 커리어는 ' + start + '에 시작했어요.' : ''));
    if (!games.length) return html + limits(r);
    const post = games.filter(g=>g.date >= cut), pre = games.filter(g=>g.date < cut);
    const part = (title,gs) => {
      const s = stats(gs);
      return '<div class="slt-stat"><strong>' + title + ' · ' + s.n + '경기</strong><div>홈 ' + s.home + ' · 원정 ' +
        (s.n-s.home) + ' · 승점 ' + s.pts + '</div>' + (s.pairs ? '<div>연결 ' + s.pairs + '경기 · 실제 ' + s.actual +
        ' · 기대 ' + num(s.xp) + '</div><div>경기당 차이 ' + delta(s.diff/s.pairs) + ' · 누적 ' + delta(s.diff) + '</div>' : '') + '</div>';
    };
    const m = Math.min(10, pre.length, post.length);
    html += '<div class="slt-grid">';
    if (joined && m) {
      html += part('부임 직전',pre.slice(-m)) + part('부임 직후',post.slice(0,m));
      if (post.length > m) html += part('부임 뒤 누적',post.slice(0,20));
    } else {
      if (pre.length) html += part(joined ? '부임 전' : '커리어 시작 전',pre);
      if (post.length) html += part(joined ? '부임 뒤' : start ? '커리어 시작 이후' : '이번 시즌',post);
    }
    html += '</div>' + limits(r);
    if (joined && !m) html += note('자료 부족 · 부임 전후의 종료 경기가 모두 있어야 같은 경기 수로 비교할 수 있어요.');
    if (joined && m && (stats(pre.slice(-m)).pairs < m || stats(post.slice(0,m)).pairs < m))
      html += note('자료 부족 · 부임 전후에 경기 전 기록이 빠졌어요. 연결된 경기만 세어요.');
    html += note((r.n ? '차이는 같은 경기의 실제 승점에서 경기 전 기대 승점을 뺀 값이에요. ' : '') + '감독 교체 효과로 단정할 수 없어요.');
    return html + '<details><summary>날짜별 흐름 · ' + games.length + '경기</summary><div class="slt-scroll"><table><thead><tr>' +
      '<th>날짜</th><th>상대</th><th>구장</th><th>승점</th><th>기대</th><th>차이</th></tr></thead><tbody>' +
      games.slice().reverse().map(g=>'<tr><td>' + g.date + '</td><td>' + esc(g.opp) + '</td><td>' + (g.home?'홈':'원정') +
        '</td><td>' + g.pts + '</td><td>' + (g.xp===null?'–':num(g.xp)) + '</td><td>' + (g.xp===null?'–':delta(g.pts-g.xp)) + '</td></tr>').join('') +
      '</tbody></table></div></details>';
  }
  function trend(r) {
    const a=r.games.filter(g=>Number.isFinite(g.xp)&&Number.isFinite(g.pts)).slice(-10);
    if (a.length<2) return '';
    const x=i=>6+i*308/(a.length-1),y=p=>67-p*20;
    const line=(k,dash)=>'<polyline fill="none" stroke="'+(dash?'var(--muted)':'var(--acc)')+'" stroke-width="2.4" '+
      (dash?'stroke-dasharray="5 3" ':'')+'points="'+a.map((g,i)=>x(i)+','+y(g[k])).join(' ')+'"/>';
    const desc=a.map(g=>g.date+' '+g.opp+' · 예상 '+num(g.xp)+'점 · 실제 '+g.pts+'점').join(' / ');
    return '<div class="slt-lines"><b>최근 연결 '+a.length+'경기</b> · 기대 승점 (점선) · 실제 (실선)'+
      '<svg role="img" viewBox="0 0 320 74" aria-label="'+esc(desc)+'"><title>'+esc(desc)+'</title>'+
      [0,1,2,3].map(p=>'<path d="M6 '+y(p)+'H314" stroke="var(--line)"/>').join('')+
      line('xp',true)+line('pts',false)+a.map((g,i)=>'<circle cx="'+x(i)+'" cy="'+y(g.pts)+'" r="3.2" fill="var(--acc)"><title>'+
      esc(g.date+' '+g.opp+' · '+num(g.xp)+' → '+g.pts+'점')+'</title></circle>').join('')+
      '</svg><div class="slt-scale"><span>'+a[0].date+'</span><span>0–3점</span><span>'+a[a.length-1].date+'</span></div></div>';
  }
  function grade(r) {
    return '<strong>우리 팀 · 경기 전에 기록한 xp1</strong>' + (r.n ?
      '<div>브라이어 ' + r.brier.toFixed(3) + ' · 기대 승점 평균 절대오차 ' + r.mae.toFixed(3) + '점</div>' : '') +
      trend(r) + note('이번 시즌 오늘까지의 경기 예측 ' + r.forecasts + '건 · 종료 ' + r.games.length + '경기 · 연결 ' + r.n + '경기 · 미연결 예측 ' +
        (r.forecasts-r.n) + '건' + (r.invalid ? ' · 값이나 구단이 맞지 않아 제외 ' + r.invalid + '건' : '')) + limits(r);
  }
  return {read,flow,tenure,grade};
}
// The team-card tuple has no opponent. Only named pairings can join this set.
function teamData(d, ourGames) {
  const empty = reason => ({teams:[], games:[], fixtures:[], rejected:0, reason, warning:''});
  const list = a => Array.isArray(a) ? a : [];
  const str = v => typeof v === 'string' ? v.trim() : '';
  const day = v => /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) &&
    new Date(v).toISOString().slice(0,10) === v;
  const nat = v => Number.isSafeInteger(v) && v>=0;
  const date = str(d?.gameDate).slice(0,10), s = /^(\d{4})(?:[/-](\d{2}|\d{4}))?$/.exec(str(d?.season));
  if (!s || !day(date) || !d.career || !d.club || !d.division || d.noClub || d._tableOld)
    return empty('현재 구단과 시즌의 최신 리그 자료가 필요해요.');
  const month = s[2] ? '-07-01' : '-01-01', from = s[1]+month, to = (+s[1]+1)+month;
  if (date<from || date>=to || (s[2] && !String(+s[1]+1).endsWith(s[2])))
    return empty('시즌과 게임 날짜를 대조할 수 없어요.');
  const table=list(d.table), index=new Map();
  if (table.length<4 || table.length>48) return empty('팀별 리그 순위표가 필요해요.');
  const teams=[];
  for (const t of table) {
    const name = str(t?.team);
    if (!name || index.has(name) || !nat(t.played) || t.played>200 || !nat(t.gf) || !nat(t.ga) ||
        t.gf>t.played*50 || t.ga>t.played*50)
      return empty('팀 이름이나 경기 수·득실을 확인할 수 없어요.');
    index.set(name, teams.length);
    teams.push({team:name, mine:!!t.mine, pos:t.pos, zone:str(t.zone), logo:nat(t.logo) ? t.logo : null, points:t.points, played:t.played, gf:t.gf, ga:t.ga});
  }
  const me=teams.findIndex(t=>t.mine), st=d.status||{}, chart=d.chart||{};
  if (teams.filter(t=>t.mine).length!==1 || teams[me].team!==str(d.club) ||
      (nat(st.size) && st.size>0 && st.size!==teams.length))
    return empty('현재 구단과 리그 순위표가 맞지 않아요.');
  const played=teams[me].played, max=Math.max(...teams.map(t=>t.played));
  const count=nat(st.remaining) && st.remaining<=200 && (!nat(st.played)||st.played===played);
  const length=nat(chart.length) && chart.teams===teams.length && chart.length>=max && chart.length<=200;
  let total=count ? played+st.remaining : length ? chart.length : null;
  if (d.seasonComplete || total<max || total>200 || (!st.remaining && !played && count)) total=null;
  for (const t of teams) t.left=total===null ? null : total-t.played;
  const warning=teams.reduce((n,t)=>n+t.gf-t.ga,0)!==0 || teams.reduce((n,t)=>n+t.played,0)%2 ?
    '순위표의 리그 합계가 맞지 않아 참고용이에요.' : '';
  const rows=new Map(), ids=new Map(), slots=new Map(), bad=new Set();
  let rejected=0;
  function use(g) {
    return g && !g.cancelled && !g.postponed && !g.friendly && !g.lv && !g.live &&
      (!g.season || g.season===d.season) && (!g.club || g.club===d.club) &&
      (!g.career || g.career===d.career) && (!g.division || g.division===d.division);
  }
  function add(g, dt, h, a, ended, hg, ag) {
    if (!day(dt) || dt<from || dt>=to || (ended ? dt>date : dt<date) || h==null || a==null || h===a ||
        (ended && (!nat(hg) || !nat(ag) || hg>50 || ag>50))) { rejected++; return; }
    const id=JSON.stringify([dt,h,a]), old=rows.get(id);
    const mid=str(g.mid) || (nat(g.mid) && g.mid>0 ? String(g.mid) : '');
    if (mid) {
      if (ids.has(mid) && ids.get(mid)!==id) { bad.add(id); bad.add(ids.get(mid)); }
      ids.set(mid,id);
    }
    if (old) {
      if (old.ended!==ended || old.hg!==hg || old.ag!==ag) bad.add(id);
      return;
    }
    rows.set(id,{date:dt,id,h,a,ended,hg,ag});
    for (const t of [h,a]) {
      const key=dt+'|'+t;
      if (slots.has(key)) { bad.add(id); bad.add(slots.get(key)); }
      slots.set(key,id);
    }
  }
  const league=c=>!c || c===d.division || c==='league';
  for (const g of list(d.roundFx)) {
    if (!use(g) || g.league===false || !league(g.comp) || typeof g.r!=='boolean') continue;
    add(g,str(g.d).slice(0,10),index.get(str(g.h)),index.get(str(g.a)),g.r,g.r?g.hs:undefined,g.r?g.as:undefined);
  }
  for (const g of list(ourGames)) {
    const op=index.get(g.opp);
    add(g,g.date,g.home?me:op,g.home?op:me,true,g.home?g.gf:g.ga,g.home?g.ga:g.gf);
  }
  function future(g,dt,opp,home) {
    const op=index.get(str(opp)), logo=g.oppId || g.logo;
    if (typeof home!=='boolean' || (logo && teams[op]?.logo && teams[op].logo!==logo)) { rejected++; return; }
    add(g,dt,home?me:op,home?op:me,false);
  }
  for (const g of list(d.next)) if (use(g) && g.league===true && league(g.comp) && !g.done && !g.res)
    future(g,g.date,g.opp,g.home);
  for (const f of list(d.fixtures)) if (use(f) && (f.l===1 || f.l===true) && league(f.c) && !f.r && !f.done && f.d>=date)
    future(f,f.d,f.o,f.h===0 || f.h===1 ? !!f.h : f.h);
  const games=[], fixtures=[];
  for (const row of rows.values()) {
    if (bad.has(row.id)) rejected++;
    else (row.ended?games:fixtures).push(row);
  }
  const sort=(a,b)=>a.date.localeCompare(b.date)||a.h-b.h||a.a-b.a;
  games.sort(sort); fixtures.sort(sort);
  const seen=teams.map(()=>({n:0,gf:0,ga:0}));
  for (const g of games) {
    const h=seen[g.h], a=seen[g.a];
    h.n++; a.n++; h.gf+=g.hg; h.ga+=g.ag; a.gf+=g.ag; a.ga+=g.hg;
  }
  const conflict=teams.some((t,i)=>{
    const x=seen[i];
    return x.n>t.played || x.gf>t.gf || x.ga>t.ga || (x.n===t.played && (x.gf!==t.gf || x.ga!==t.ga));
  });
  if (conflict) {
    rejected+=games.length;
    games.length=0;
  }
  return {teams,me,games,fixtures,rejected,warning,reason:conflict?'확인한 결과와 순위표의 누계가 맞지 않아요.':'',count,total};
}
(function (Y) {
  'use strict';
  if (!Y || Y.mods.slteam) return;
  const esc=Y.esc, history=makeTeamHistory(esc), model=makeTeamModel();
  const state=Y.state, note=t=>'<p class="slt-note">'+t+'</p>';
  const lack=why=>note('자료 부족 · '+esc(why));
  const num=(v,k=2)=>Number.isFinite(v) ? v.toFixed(k) : '–';
  const pct=x=>Number.isFinite(x) ? num(x*100,1)+'%' : '–';
  const modeName=f=>f.mode==='adjusted' ? '상대 보정' : '순위표 단순판';
  const signed=x=>(x>=.005?'+':'')+num(Math.abs(x)<.005?0:x);
  const table=(heads,body)=>'<div class="slt-scroll"><table><thead><tr>'+heads.map(h=>'<th scope="col">'+h+'</th>').join('')+
    '</tr></thead><tbody>'+body+'</tbody></table></div>';
  const row=(a,mine)=>'<tr'+(mine?' class="slt-mine"':'')+'>'+a.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
  const style=document.createElement('style');
  style.id='slt-css';
  style.textContent=`
.slt{min-width:0;max-width:100%;font-size:14px;line-height:1.55;overflow-wrap:anywhere;word-break:keep-all;font-variant-numeric:tabular-nums;color:var(--ink)}
.slt .slt-viz{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,19em),1fr));gap:.8em;max-width:64em;margin:.6em 0}
.slt .slt-viz>div,.slt .slt-lines{min-width:0;background:var(--soft);border:1px solid var(--hair);border-radius:var(--yg-r,6px);padding:.68em .8em}
.slt .slt-lines{margin:.7em 0;max-width:32em}
.slt .slt-lines svg{display:block;width:100%;margin:.4em auto}
.slt .slt-hist{height:5.6em;display:flex;gap:3px;align-items:end;margin:.7em 0 .28em}
.slt .slt-hist i{flex:1;background:var(--muted);border-radius:3px 3px 0 0;max-width:4.5em}
.slt .slt-hist i.mid{background:var(--acc);box-shadow:0 -2px var(--ink)}
.slt .slt-zone{display:grid;align-items:center;grid-template-columns:minmax(6em,auto) minmax(1em,1fr) 4.3em;gap:.5em;margin:.48em 0}
.slt .slt-zone b{text-align:right}
.slt .slt-zone i,.slt .slt-odds{background:var(--hair);border-radius:3px;display:flex;overflow:hidden;height:.82em}
.slt .slt-zone i span{background:var(--acc)}
.slt .slt-zone .po,.slt .slt-odds i:first-child{background:var(--good,var(--ok,var(--acc)))}
.slt .slt-zone .down,.slt .slt-odds i:last-child{background:var(--bad)}
.slt .slt-zone .stay,.slt .slt-odds i:nth-child(2){background:var(--muted)}
.slt .slt-odds{gap:2px;margin:.45em 0;max-width:26em}
.slt .slt-trace{position:absolute;inset:0;height:100%;width:100%;pointer-events:none}
.slt .slt-trace line{stroke:var(--muted);stroke-width:1.35;stroke-dasharray:3 3;opacity:.68}
.slt .slt-trace line.mine{stroke:var(--acc);stroke-width:2.4;opacity:1}
.slt .slt-from{position:absolute;width:8px;height:8px;transform:translate(-50%,-50%);border:1px dashed var(--muted);border-radius:50%;pointer-events:none}
.slt .slt-from.ours{width:14px;height:14px;border:2px dashed var(--acc)}
.slt .lab-map:has(.slt-trace) .mp-p.mine{z-index:3}
.slt .lab-map:has(.slt-trace) .mp-p.mine u,.slt .lab-map:has(.slt-trace) .mp-p:not(.mine)>*{display:none}
.slt .lab-map:has(.slt-trace) .mp-p:not(.mine){width:12px;height:12px;background:var(--muted);border-radius:50%;border:1px solid var(--soft)}
.slt.card{margin:12px 0;padding:14px 18px}
.slt.slt-flow{flex:1 0 100%;width:100%;text-align:left}
.slt .slt-body{padding-top:10px}
.slt .slt-tools{display:flex;gap:.35em;flex-wrap:wrap;margin-bottom:10px}
.slt button[data-slt-toggle]{font:inherit;font-weight:750;cursor:pointer;line-height:1.5;color:var(--ink);padding:.4em .85em;white-space:normal;border:1px solid var(--line);background:var(--soft);border-radius:var(--yg-r,6px)}
.slt button[data-slt-toggle][aria-pressed=true]{background:var(--acc);color:var(--on-acc);border-color:var(--acc)}
.slt button[data-slt-toggle][aria-expanded]{background:transparent;border:0;padding:.12em 0;font-size:1.08em;color:var(--acc-t,var(--acc));text-align:left}
.slt button[data-slt-toggle]:focus-visible,.slt summary:focus-visible{outline:2px solid var(--acc);outline-offset:2px}
.slt button[data-slt-toggle]:hover,.slt summary:hover{text-decoration:underline}
.slt .slt-note{margin:.48em 0 .68em;font-size:1em;color:var(--muted);line-height:1.55}
.slt .slt-stat,.slt .slt-lead{background:var(--soft);border:1px solid var(--hair);border-radius:var(--yg-r,6px);padding:.72em .9em;min-width:0}
.slt .slt-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,17em),1fr));gap:.7em}
.slt .slt-up{color:var(--good,var(--ok))}.slt .slt-down{color:var(--bad)}
.slt .slt-scroll{width:100%;max-height:24em;overflow:auto;margin:.6em 0;scrollbar-width:thin}
.slt-season .slt-scroll{max-height:none}
.slt .slt-scroll table{width:100%;border-collapse:collapse;line-height:1.45;font-size:1em}
.slt .slt-scroll th,.slt .slt-scroll td{text-align:right;padding:.5em .55em;border-bottom:1px solid var(--hair);white-space:normal}
.slt .slt-scroll th{color:var(--muted);font-weight:600}
.slt .slt-scroll :is(th,td):first-child{text-align:left}
.slt .slt-scroll .slt-mine{background:var(--soft);color:var(--acc-t,var(--acc));font-weight:800}
.slt summary{cursor:pointer;color:var(--acc-t,var(--acc));padding:.55em 0;font-weight:700}
.slt hr{border:0;border-top:1px solid var(--line);margin:1em 0}
.slt .slt-lead,.slt .slt-scale{display:flex;flex-wrap:wrap;gap:.35em .7em;align-items:baseline;justify-content:space-between}
.slt .slt-lead strong{color:var(--acc-t,var(--acc));font-size:1.55em}
.slt .slt-range{position:relative;margin:1.2em 4px .6em;height:1em;border-radius:4px;background:var(--soft);border:1px solid var(--hair)}
.slt .slt-range i,.slt .slt-range b{position:absolute;background:var(--acc);inset-block:0}
.slt .slt-range i{opacity:.46}
.slt .slt-range b{width:3px;inset-block:-.25em;background:var(--ink);transform:translateX(-50%)}
.slt-map .lab-map{margin-bottom:2.1em}
#view-lab .lab-pair.one:has(.slt-map)>.rvx-col{grid-column:1/-1;width:100%}
#view-lab .lab-pair.one .slt-map{max-width:84em;margin-inline:auto}
#view-lab .lab-pair.one .slt-map .lab-map{height:clamp(260px,32vh,430px)}
.slt-grade .slt-body,.slt-tenure .slt-body{margin-inline:auto}
.slt .slt-tools button[aria-pressed=true]{font-weight:800}
.slt-map .mp-p.mine{z-index:3}
.slt-map .slt-stat{margin-bottom:.5em}
.slt :is(.slt-scroll,.slt-note,.slt-stat,.slt-grid,.slt-lead) b{font-variant-numeric:tabular-nums}
.slt-grade .slt-body,.slt-tenure .slt-body{max-width:78em}
.slt-season .slt-tools{position:sticky;top:0;background:var(--panel);z-index:2;padding:3px 0}
@media(max-width:1350px){.slt .slt-scroll td,.slt .slt-scroll th{padding:.48em .3em}}
`;
  document.head.appendChild(style);

  // The shell may be re-rendered or copied into the existing enlarged card.
  // Cache only the most recent inputs and never put model output into YG.state.sim.
  let cache, serial=0;
  function locked(d) {
    if (!d || Y.matchOn() || document.body.classList.contains('hts-on') ||
        /[?&](?:overlay|mini)=1/.test(location.search)) return true;
    const lm=d.liveMatch, m=lm?.match;
    return !!((m && !m.done && (m.live!==false || m.period || m.minute) && m.period!=='FullTime') ||
      (Array.isArray(lm?.scores) && lm.scores.some(x=>x?.mine && x.live && !x.done)));
  }
  const room=k=>k==='flow' ? state.view==='game' :
    state.view==='lab' && state.labTab===(k==='tenure'?'team':'race');
  function scope(d) {
    return JSON.stringify([d.careerRaw,d.career,d.club,d.clubJoined,d.division,d.season,d.gameDate,!!state.noClub,!!d.noClub,!!d.jobless,!!d.unemployed]);
  }
  function signature(d) {
    const table=Array.isArray(d.table) ? d.table.map(t=>t && [t.team,t.logo,t.mine,t.points,t.played,t.gf,t.ga,t.pos,t.zone]) : null;
    // Ignore transient clocks, commentary and unrelated display metadata in poll responses.
    const games=a=>Array.isArray(a)?a.map(g=>g&&[g.mid,g.date,g.d,g.l,g.league,g.comp,g.c,g.r,g.res,g.home,g.h,g.a,
      g.opp,g.o,g.logo,g.oppId,g.gf,g.ga,g.hs,g.as,g.season,g.club,g.career,g.division,g.done,g.friendly,g.penWin,
      g.penLoss,g.cancelled,g.postponed,g.live,g.lv]):null;
    return JSON.stringify([table,games(d.recent),games(d.fixtures),games(d.roundFx),games(d.next),d.status?.size,d.status?.played,d.status?.remaining,
      d.chart?.teams,d.chart?.length,!!d.seasonComplete,!!d._tableOld]);
  }
  function context(d,check=false) {
    const key=scope(d);
    let same=cache?.key===key;
    const sig=check || (same && cache.sig && (cache.data!==d || cache.tab!==state.labTab || cache.view!==state.view)) ? signature(d) : '';
    if (same && sig && cache.sig && sig!==cache.sig) same=false;
    if (!same) {
      closeClone();
      cache={key, serial:++serial, shown:{}, base:{}, output:{}, jobs:{}};
    }
    cache.data=d; cache.tab=state.labTab; cache.view=state.view;
    if (sig) cache.sig=sig;
    return cache;
  }
  const emptyClub=d=>state.noClub || d.noClub || d.unemployed || d.jobless || !d.club || !d.career;
  const labels={flow:'상대·구장에 따른 최근 흐름',grade:'모델 성적표',tenure:'감독 재임 구간'};
  function button(k,label,on,fold=false) {
    return '<button type="button" data-slt-toggle="'+k+'" '+(fold?'aria-expanded':'aria-pressed')+'="'+on+'">'+
      label+(fold?(on?' ▴':' ▾'):'')+'</button>';
  }
  function inner(c,k) {
    const on=!!c.shown[k], base=c.base[k]||'', out=c.output[k]||note('계산 중이에요…');
    if (k==='band') return c.shown.season ? c.output.band||note('시즌 승점을 계산하고 있어요…') : base;
    if (labels[k]) return button(k,labels[k],on,true)+(on?'<div class="slt-body" aria-live="polite">'+out+'</div>':'');
    const map=k==='map';
    return '<div class="slt-tools">'+button(k+'-base',map?'보정 전':'기존 확률표',!on)+button(k,map?'보정 후':'잔여 대진',on)+
      '</div><div aria-live="polite">'+(on?out:map&&Y.modPiece?Y.modPiece('leaguemove','panel',[c.data,base]):base||lack(map?'지도에 표시할 팀 기록이 적어요.':'순위 확률을 계산할 기록이 적어요.'))+'</div>';
  }
  function slot(d,k,b,labMap) {
    if (locked(state.data) || !room(k) || d!==state.data) return '';
    if (emptyClub(d)) return k==='flow' || k==='band' ? '' : lack('현재 맡은 구단이 있어야 분석할 수 있어요.');
    const c=context(d,!!cache?.sig && (k==='season'||k==='flow'||k==='tenure'));
    if (k==='map') c.labMap=labMap;
    c.base[k]=b||'';
    if (c.shown[k] && !c.output[k] && !c.jobs[k]) c.shown[k]=false;
    return '<div class="slt slt-'+k+(['tenure','grade'].includes(k)?' card':'')+'" data-slt="'+k+'" data-slt-id="'+c.serial+'">'+inner(c,k)+'</div>';
  }
  function paint(c,k) {
    if (c!==cache || !room(k) || locked(state.data) || emptyClub(state.data)) return;
    document.querySelectorAll('[data-slt="'+k+'"][data-slt-id="'+c.serial+'"]').forEach(el=>{
      const focus=el.contains(document.activeElement);
      el.innerHTML=inner(c,k);
      if (focus) el.querySelector('[aria-pressed="true"],[aria-expanded]')?.focus({preventScroll:true});
      el.scrollTop=0;
    });
    if (k==='season') paint(c,'band');
  }
  function readHistory(c,d) {
    let raw;
    try { raw=localStorage.getItem(Y.careerKey(d,'slxp')); }
    catch (_) { raw='!'; }
    if (!c.history || raw!==c.raw) {
      c.raw=raw;
      c.history=history.read(d,raw);
      for (const k of ['flow','tenure','grade']) delete c.output[k];
    }
    return c.history;
  }
  function getModel(c,d) {
    if (!c.dataSet) {
      c.dataSet=teamData(d,(c.history||history.read(d,null)).games);
      c.fit=model.fit(c.dataSet.teams,c.dataSet.games);
    }
    return c.dataSet;
  }
  function explain(set,f) {
    const miss=set.reason||f.reason;
    return (miss?lack(miss):'')+
      note(modeName(f)+' · 상대 확인 '+f.n+'경기'+(set.rejected?' · 제외 '+set.rejected+'건':'')+
      (set.warning?' · '+set.warning:''));
  }
  // Keep the app's interactive points and crests. Both endpoints share one scale.
  function traces(html,teams,f) {
    if (!html) return '';
    const tmpl=document.createElement('template');
    tmpl.innerHTML=html;
    const map=tmpl.content.querySelector('.lab-map'), pts=tmpl.content.querySelectorAll('.mp-p');
    const a=teams.map((t,i)=>({t,post:f.rows[i]})).filter(o=>o.t.played>=3);
    if (!map || a.length!==pts.length) return html;
    const axis=(k,pad,selector,prop)=>{
      const values=a.map(o=>o.post[k]).sort((x,y)=>x-y);
      const all=values.concat(a.map(o=>o.t[k]/o.t.played));
      const min=Math.min(...all), span=Math.max(...all)-min;
      const pos=v=>span<1e-8?50:pad+(v-min)*(100-2*pad)/span;
      const m=values.length/2;
      map.querySelector(selector).style[prop]=pos((values[Math.floor(m)]+values[Math.ceil(m)-1])/2)+'%';
      return pos;
    };
    const x=axis('gf',7,'.mp-v','left'), y=axis('ga',10,'.mp-h','top');
    let lines='',marks='';
    a.forEach(({t,post},i)=>{
      const X=x(post.gf),Y=y(post.ga),u=x(t.gf/t.played),v=y(t.ga/t.played);
      pts[i].style.left=X+'%';pts[i].style.top=Y+'%';
      pts[i].title=t.team+' · 득점 '+num(t.gf/t.played)+' → '+num(post.gf)+' · 실점 '+num(t.ga/t.played)+' → '+num(post.ga);
      lines+='<line class="'+(t.mine?'mine':'')+'" x1="'+u+'%" y1="'+v+'%" x2="'+X+'%" y2="'+Y+'%"/>';
      marks+='<i aria-hidden="true" class="slt-from'+(t.mine?' ours':'')+'" style="left:'+u+'%;top:'+v+'%"></i>';
    });
    map.insertAdjacentHTML('afterbegin','<svg class="slt-trace" aria-hidden="true">'+lines+'</svg>'+marks);
    return note('빈 원은 시즌 평균이에요. 점선을 따라가면 '+(f.mode==='adjusted'?'상대 보정 후':'리그 평균 반영 후')+' 위치를 볼 수 있어요.')+map.outerHTML;
  }
  function mapHtml(c,s,f) {
    if (f.mode==='none') return lack(s.reason||f.reason);
    const {teams,me}=s;
    const adjusted=f.mode==='adjusted', r=teams[me], mine=f.rows[me];
    const map=c.labMap({table:teams.map((r,i)=>({team:r.team,mine:r.mine,logo:r.logo,
      played:r.played,gf:f.rows[i].gf*r.played,ga:f.rows[i].ga*r.played}))});
    let forecast='';
    const next=s.fixtures.find(g=>g.h===me || g.a===me);
    if (next) {
      const p=model.predict(f,next.h,next.a), home=next.h===me;
      if (p) {
        const win=home?p.pW:p.pL, loss=home?p.pL:p.pW;
        forecast='<div class="slt-stat"><strong>'+next.date.slice(5).replace('-','.')+' · '+(home?'홈':'원정')+' · '+
          esc(teams[home?next.a:next.h].team)+'</strong> · 예상 득실 '+num(home?p.home:p.away)+' – '+num(home?p.away:p.home)+
          '<div class="slt-odds" aria-hidden="true">'+[win,p.pD,loss].map(q=>'<i style="flex:'+q+'"></i>').join('')+'</div>'+
          '<div>승 '+pct(win)+' · 무 '+pct(p.pD)+' · 패 '+pct(loss)+' · 기대 승점 <b>'+num(3*win+p.pD)+'</b></div></div>';
      }
    }
    const all=table(['팀','득점 전 → 후','실점 전 → 후','표본'],teams.map((r,i)=>{
      const t=f.rows[i];
      return row([esc(r.team),num(r.gf/r.played)+' → '+num(t.gf),num(r.ga/r.played)+' → '+num(t.ga),t.played+'경기'],r.mine);
    }).join(''));
    return explain(s,f)+'<div class="slt-stat"><strong>'+esc(r.team)+'</strong> · 경기당 득점 '+num(mine.gf)+
      ' ('+signed(mine.gf-r.gf/r.played)+') · 실점 '+num(mine.ga)+' ('+signed(mine.ga-r.ga/r.played)+')</div>'+
      (traces(map,teams,f)||lack('지도에는 세 경기 이상 뛴 팀이 네 팀 이상 필요해요.'))+forecast+'<details><summary>팀별 전후 비교와 계산 기준</summary>'+
      note(adjusted?'홈 효과와 상대의 공격·수비를 반영해 평균 상대 기준으로 환산했어요. 괄호 안은 시즌 실제 평균과의 차이예요.':
        '상대 보정은 보류했어요. 순위표의 경기당 득실을 리그 평균 쪽으로 당겨서 표시해요. 홈과 원정은 같게 봐요.')+
      all+'</details>';
  }
  function distribution(s,v,m) {
    const marked=s.teams[s.me], a=m.hist;
    if (!a) return '';
    const start=a.findIndex(n=>n>0),end=a.length-1-a.slice().reverse().findIndex(n=>n>0);
    if (start<0) return '';
    const bins=[],w=Math.ceil((end-start+1)/10);
    for (let i=start;i<=end;i+=w) {
      const lo=marked.points+i,hi=marked.points+Math.min(i+w-1,end);
      const n=a.slice(i,i+w).reduce((t,q)=>t+q,0);
      bins.push({n,mid:lo<=m.median && hi>=m.median,label:lo+(lo===hi?'':'–'+hi)+'점 · '+pct(n/v.runs)});
    }
    const max=Math.max(...bins.map(b=>b.n));
    const hist='<div><strong>최종 승점 분포</strong> · 막대당 '+w+'점 · 윗줄은 중앙값 구간'+
      '<div role="img" class="slt-hist" aria-label="'+bins.map(b=>b.label).join(', ')+'">'+
      bins.map(b=>'<i class="'+(b.mid?'mid':'')+'" title="'+b.label+'" style="height:'+(100*b.n/max)+'%"></i>').join('')+
      '</div><div class="slt-scale"><span>'+(marked.points+start)+'점</span><b>'+bins.find(b=>b.mid).label+'</b><span>'+
      (marked.points+end)+'점</span></div></div>';
    const zones=()=>{
      if (!m.ranks) return note('전체 대진을 확인해야 순위 구간별 확률을 계산해요.');
      const table=s.teams.slice().sort((a,b)=>a.pos-b.pos);
      const showUp=table.some(t=>t.zone==='up'), showDown=table.some(t=>t.zone==='down');
      if (s.warning || s.reason || !showUp && !showDown || table.some((t,i)=>t.pos!==i+1 || !['','champion','up','playoff','down'].includes(t.zone) || t.zone==='champion' && i!==0))
        return note('순위 구간이나 리그 합계를 확인할 수 없어 구간별 확률은 보류해요.');
      const bands=[];
      const order=['champion','up','playoff','','down'];
      for (let i=0;i<table.length;i++) {
        const z=table[i].zone;
        if (i && order.indexOf(z)<order.indexOf(table[i-1].zone)) return note('순위 구간이 연속되지 않아 확률은 보류해요.');
        const key=z==='champion'&&showUp?'up':z||'stay';
        const name=({up:'자동 승격',playoff:'PO 진출',stay:showDown?'잔류':'그 외',down:'강등',champion:'우승'})[key];
        let band=bands[bands.length-1];
        if (!band || band.key!==key) {band={name,key,start:i+1,p:0};bands.push(band);}
        band.end=i+1;band.p+=m.ranks[i]/v.runs;
      }
      return '<div class="slt-zones"><strong>순위 구간별 확률</strong>'+bands.map(b=>
        '<div class="slt-zone"><span>'+b.name+' '+b.start+(b.end===b.start?'':'–'+b.end)+'위</span><i aria-hidden="true"><span class="'+
        (b.key==='playoff'?'po':b.key)+'" style="width:'+Math.min(100,100*b.p)+'%"></span></i><b>'+pct(b.p)+'</b></div>').join('')+
        '현재 구간 기준이에요. 동점은 균등하게 나누고 PO 결과는 제외해요.</div>';
    };
    return '<div class="slt-viz">'+hist+zones()+'</div>';
  }
  function seasonHtml(s,f,v) {
    if (v.mode==='none') return lack(s.reason||v.reason);
    const m=v.rows[s.me];
    const title=v.mode==='fixtures'?'전체 대진':'남은 경기 수 기준';
    return '<div class="slt-lead"><span>우리 팀 최종 승점</span><strong>'+m.median+'점</strong><span>중앙 80% · '+m.lo+'–'+m.hi+'점</span></div>'+
      note(title+' · '+v.known+'경기 확인 · 1만 번 · '+modeName(f))+
      (v.reason?lack(v.reason):'')+(s.reason||f.reason?lack(s.reason||f.reason):'')+(s.warning?note(s.warning):'')+
      distribution(s,v,m)+table(['팀','현재','남음','중앙값','80% 범위'],s.teams.map((t,i)=>{
        const x=v.rows[i];
        return row([esc(t.team),t.points,t.left,'<b>'+x.median+'</b>',x.lo+'–'+x.hi],t.mine);
      }).join(''))+
      note((s.count?'우리 팀의 전체 경기 수를 리그에 적용했어요.':'시즌 차트의 전체 경기 수를 사용했어요.')+
        ' 표는 현재 순위 순서예요. 분할 리그와 동률 세부 규정은 반영하지 않아요. 기존 결승선과 경쟁 팀 전망은 기존 확률표 기준이에요.');
  }
  function bandHtml(s,v) {
    if (v.mode==='none') return lack(s.reason||v.reason);
    const r=s.teams[s.me], q=v.rows[s.me], x=p=>100*(p-r.points)/Math.max(1,3*r.left);
    return '<strong>최종 승점 · 잔여 대진</strong>'+note('현재 '+r.points+'점 · 남은 '+r.left+'경기 중 '+q.known+'경기 상대 확인')+
      '<div class="slt-range" aria-hidden="true"><i style="left:'+x(q.lo)+'%;width:'+(x(q.hi)-x(q.lo))+'%"></i><b style="left:'+x(q.median)+'%"></b></div>'+
      '<div class="slt-scale"><span>'+r.points+'점</span><strong>중앙값 '+q.median+'점</strong><span>'+(r.points+r.left*3)+'점</span></div>'+
      note('중앙 80% 범위는 '+q.lo+'–'+q.hi+'점이에요. 일정 중요도는 기존 확률표 기준이에요.');
  }
  function gradeHtml(c,s,z) {
    const metric=(name,m)=>row([name,num(m.brier,3),num(m.mae,3)]);
    const bins=z.adjusted.bins;
    return '<strong>상대 보정 모형 · 날짜별로 다시 예측</strong>'+note('채점 '+z.n+'경기 · 학습 자료 부족 '+z.skipped+'경기 · 대진 확인 제외 '+s.rejected+'건')+
      (z.n?table(['같은 경기','브라이어','기대 승점 평균 절대오차'],metric('상대 보정',z.adjusted)+metric('단순 기준',z.simple))+
      note('각 경기 전날까지 확인된 결과로 홈팀을 예측했어요. 두 오차 모두 작을수록 좋아요. 다른 시즌에도 나아지는지 확인해야 해요.')+
      '<details><summary>승·무·패 확률대별 실제 빈도</summary>'+table(['구간','건수','평균 예측','실제'],bins.map((b,i)=>
        row([i*20+'–'+(i+1)*20+'%',b.n,pct(b.p),pct(b.actual)])).join(''))+
      note('한 경기의 세 결과를 따로 세요. 경계값은 높은 구간에 넣어요.')+'</details>':
      lack(s.reason||'이전 날짜까지의 대진으로 보정한 뒤 채점할 경기가 없어요.'))+
      '<hr>'+history.grade(c.history);
  }
  async function toggle(root,key) {
    const d=state.data, k=root.dataset.slt;
    if (locked(d) || !room(k) || !cache || emptyClub(d)) return;
    const c=context(d,true);
    if (String(c.serial)!==root.dataset.sltId) {
      root.innerHTML=note('자료가 바뀌었어요. 탭을 다시 열어 주세요.');
      return;
    }
    const show=key===k && (!labels[k] || !c.shown[k]);
    c.shown[k]=show;
    // A quick toggle shares the pending run. Leaving the room or entering a match still cancels it.
    if (!show) { if(k!=='season')delete c.jobs[k]; paint(c,k); return; }
    if (labels[k]) readHistory(c,d);
    if (c.output[k] || c.jobs[k]) { paint(c,k); return; }
    const token=c.jobs[k]={};
    const alive=()=>c===cache && c.jobs[k]===token && room(k) && !locked(state.data) && !emptyClub(state.data) &&
      (k==='season'||c.shown[k]) && scope(state.data)===c.key && (state.data===c.data || signature(state.data)===c.sig);
    paint(c,k);
    try {
      let html;
      if (k==='flow' || k==='tenure') html=history[k](c.history);
      else {
        const s=getModel(c,d), f=c.fit;
        if (k==='map') html=mapHtml(c,s,f);
        if (k==='season') {
          const v=c.sim || await model.simulate(s.teams,f,s.fixtures,alive);
          if (!v || !alive() || signature(state.data)!==c.sig) return;
          c.sim=v;
          c.output.band=bandHtml(s,v);
          html=seasonHtml(s,f,v);
        }
        if (k==='grade') {
          const z=c.score || await model.score(s.teams,s.games,alive);
          if (!z || !alive()) return;
          c.score=z;
          html=gradeHtml(c,s,z);
        }
      }
      if (alive() && signature(state.data)===c.sig) c.output[k]=html;
    } finally {
      if (c.jobs[k]===token) {
        delete c.jobs[k];
        if (!c.output[k]) c.shown[k]=false;
        paint(c,k);
      }
    }
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest?.('[data-slt-toggle]'), root=b?.closest('[data-slt]');
    if (!root) return;
    e.preventDefault();
    toggle(root,b.dataset.sltToggle).catch(()=>{
      if (root.isConnected && !locked(state.data)) root.innerHTML=lack('입력 자료를 확인할 수 없어요.');
    });
  });
  function closeClone() {
    document.querySelector('.lq-ov .slt-season')?.closest('.lq-ov')?.querySelector('.tw-x')?.click();
  }
  window.addEventListener('yagobi:view',()=>{
    if (state.view!=='lab' || state.labTab!=='race' || locked(state.data)) closeClone();
  });
  Y.mods.slteam={slot};
})(window.YG);
})();
