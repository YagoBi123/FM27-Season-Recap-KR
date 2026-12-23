/* Starlizard · 선수와 계약 | Yagobi 6.0.42 + Scout Studio r1
 * Module loading, model evaluation and observation capture all require a user action.
 * No host calls. The v3 journal remains the only persistence boundary.
 */
(function (root, build) {
  'use strict';
  if (typeof module==='object' && module.exports) module.exports=build(null);
  else if(root?.YG?.mods && !root.YG.mods.slplayer) root.YG.mods.slplayer=build(root.YG);
})(typeof window==='object'?window:null,function(Y){
  'use strict';
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const list=a=>Array.isArray(a)?a:[];
  const clean=x=>typeof x==='string'?x.trim().slice(0,120):'';
  const iid=x=>(typeof x==='string'||Number.isSafeInteger(x))&&/^[1-9]\d{0,18}$/.test(x)?'i'+x:'';
  const day=d=>clean(d.gameDate).slice(0,10);
  const stamp=d=>JSON.stringify([d.career,d.club,d.season,d.division,day(d)]);
  const groups={ST:'ST',LB:'FB',RB:'FB',CB:'CB',CM:'CM',CDM:'DM',CAM:'AM',LW:'W',RW:'W',GK:'GK'};
  const number=(x,max=1e5)=>Number.isSafeInteger(x)&&x>=0&&x<=max?x:null;
  const counters=['g','a','kp','int','tkc','tka','hdc','hda'];
  const srcNames={squad:'선수단',world:'전체 선수',list:'영입 명단',focus:'집중',scouted:'보고',search:'검색'};
  const metric=(n,rate)=>!Number.isFinite(n)?'—':rate?(100*n).toFixed(1)+'%':n.toFixed(2);
  const card=(t,s)=>'<div class="slp-card"><strong>'+t+'</strong>'+s+'</div>';
  const note=s=>'<div class="slp-note">'+s+'</div>';
  const row=(t,s)=>'<div class="slp-row"><span>'+t+'</span><b>'+s+'</b></div>';
  const missing=s=>'<div class="slp-warn">자료 부족 · '+s+'</div>';
  const details=(title,body)=>'<details><summary>'+title+'</summary>'+body+'</details>';
  const grid=a=>'<div class="slp-grid">'+a.join('')+'</div>';
  const action=(k,t)=>'<button type="button" data-slp-run="'+k+'">'+t+'</button>';
  const option=(k,t,cur)=>'<option value="'+esc(k)+'"'+(cur===k?' selected':'')+'>'+esc(t)+'</option>';

  // Inputs are scoped by the caller to this manager's club and career. Never
  // rebuild old forecasts with today's peer pool or infer a player's minutes.
  const stats = (function () {
    const metrics = [
      ['g','골'], ['a','도움'], ['kp','키패스'], ['int','가로채기'],
      ['tkc','태클 성공률','tka'], ['hdc','공중볼 성공률','hda']
    ];
    const count = x => Number.isSafeInteger(x) && x >= 0 && x <= 1e5;
    const id = x => typeof x === 'string' && /^i[1-9]\d{0,18}$/.test(x);
    const text = x => typeof x === 'string' && x.trim().length > 0 && x.length <= 120;
    const day = x => {
      if (typeof x !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(x)) return NaN;
      const t = Date.parse(x+'T00:00:00Z');
      return Number.isFinite(t) && new Date(t).toISOString().slice(0,10) === x ? t/86400000 : NaN;
    };
    const sane = p => p && id(p.pid) && [p.lg,p.group,p.season,p.source].every(text)
      && (id(p.club) || text(p.club) && /^our:.+/.test(p.club))
      && Number.isFinite(day(p.date)) && Number.isFinite(year(p.season));
    const scope = (a,b) => a.career === b.career && a.group === b.group;
    const same = (a,b) => a.lg === b.lg && a.club === b.club && a.season === b.season && a.source === b.source;
    const validMin = x => count(x) && x > 0 && x <= 12000;
    const age = x => count(x) && x >= 12 && x <= 60;
    const avg = a => a.reduce((s,x)=>s+x,0)/a.length;
    const diff = (a,b) => Math.abs(a-b);

    // Equal-tail quantiles of the underlying rate, not an interval for the
    // number of matches played or a forecast of a particular game's score.
    const lanczos = [676.5203681218851,-1259.1392167224028,771.3234287776531,
      -176.6150291621406,12.507343278686905,-0.13857109526572,9.98436957801957e-6,1.50563273514931e-7];
    function logGamma(z) {
      if (z < 1) return logGamma(z+1)-Math.log(z);
      const t=z+6.5;
      let a=0.9999999999998099;
      for (let i=0; i<lanczos.length; i++) a+=lanczos[i]/(z+i);
      return 0.9189385332046727+(z-0.5)*Math.log(t)-t+Math.log(a);
    }
    const nz = x => Math.abs(x)<1e-200 ? 1e-200 : x;
    function gammaCdf(a) {
      const lg=logGamma(a);
      return x=>{
        if (x<=0) return 0;
        const f=Math.exp(a*Math.log(x)-x-lg);
        if (x<a+1) {
          let term=1/a, sum=term;
          for (let i=1;i<=3000;i++) {
            term*=x/(a+i); sum+=term;
            if (term<=sum*1e-12) return f*sum;
          }
        } else {
          let b=x+1-a, c=1e200, d=1/b, h=d;
          for (let i=1;i<=3000;i++) {
            const w=i*(a-i);
            b+=2; d=1/nz(b+w*d); c=nz(b+w/c);
            h*=c*d;
            if (Math.abs(c*d-1)<1e-12) return 1-f*h;
          }
        }
        return NaN;
      };
    }
    function betaFrac(a,b,x) {
      let c=1, d=1/nz(1-(a+b)*x/(a+1)), h=d;
      for (let i=1;i<=1000;i++) {
        const v=a+2*i;
        const u=i*(b-i)*x/((v-1)*v);
        d=1/nz(1+u*d); c=nz(1+u/c); h*=d*c;
        const w=-(a+i)*(a+b+i)*x/(v*(v+1));
        d=1/nz(1+w*d); c=nz(1+w/c); h*=d*c;
        if (Math.abs(d*c-1)<1e-12) return h;
      }
      return NaN;
    }
    function betaCdf(a,b) {
      const lg=logGamma(a+b)-logGamma(a)-logGamma(b);
      return x=>{
        if (x<=0 || x>=1) return x<1 ? 0 : 1;
        const f=Math.exp(lg+a*Math.log(x)+b*Math.log1p(-x));
        return x<(a+1)/(a+b+2) ? f*betaFrac(a,b,x)/a : 1-f*betaFrac(b,a,1-x)/b;
      };
    }
    function quantile(cdf,max,p) {
      let lo=0,hi=max;
      for (let i=0;i<48;i++) {
        const m=(lo+hi)/2, v=cdf(m);
        if (!Number.isFinite(v)) return NaN;
        if (v<p) lo=m; else hi=m;
      }
      return (lo+hi)/2;
    }
    function amounts(p,k,trials) {
      if (!p || !validMin(p.minutes) || !count(p[k])) return null;
      if (trials && (!count(p[trials]) || p[trials]<15 || p[k]>p[trials])) return null;
      return [p[k],trials ? p[trials] : p.minutes/90];
    }
    function forecast(target,pool) {
      if (!sane(target) || !validMin(target.minutes) || !Array.isArray(pool)) return [];
      const peers=new Map(), now=day(target.date);
      for (const p of pool) {
        if (!sane(p) || !scope(target,p) || p.pid===target.pid || p.season!==target.season
          || p.lg!==target.lg || p.date>target.date || now-day(p.date)>14 || !(p.minutes>=450)) continue;
        // Upstream passes a single observation per player. Ambiguous duplicates
        // cannot safely contribute a second exposure to the peer mean.
        peers.set(p.pid,peers.has(p.pid)?null:p);
      }
      const out=[];
      for (const [k,label,trials] of metrics) {
        const obs=amounts(target,k,trials);
        if (!obs) continue;
        let y=0,x=0,n=0;
        for (const peer of peers.values()) {
          const z=amounts(peer,k,trials);
          if (z) { y+=z[0]; x+=z[1]; n++; }
        }
        if (n<8 || !y || trials && y===x) continue;
        const rate=!!trials, prior=y/x, weight=rate?30:10;
        const a=obs[0]+prior*weight, denom=obs[1]+weight, mean=a/denom;
        const cdf=rate ? betaCdf(a,denom-a) : gammaCdf(a);
        const max=rate?1:a+10*Math.sqrt(a)+10, scale=rate?1:denom;
        const lo=quantile(cdf,max,.05)/scale, hi=quantile(cdf,max,.95)/scale;
        if (Number.isFinite(lo) && Number.isFinite(hi) && lo<=hi)
          out.push({k,label,rate,n,prior,raw:obs[0]/obs[1],mean,lo,hi,exposure:rate?obs[1]:target.minutes});
      }
      return out;
    }
    function freeze(rows) {
      // Fixed order, millionths of the rate. Null and zero have different meanings.
      return metrics.map(([k])=>{
        const x=Array.isArray(rows) && rows.find(r=>r && r.k===k);
        return x && Number.isFinite(x.mean) && x.mean>=0 ? Math.round(x.mean*1e6) : null;
      });
    }
    const recordKeys=['lg','club','source','season','age','minutes','g','a','int','kp','tkc','tka','hdc','hda'];
    function timeline(t,history) {
      const people=new Map();
      if (!sane(t) || !Array.isArray(history)) return people;
      for (const p of history) {
        if (!sane(p) || !scope(t,p) || p.date>t.date) continue;
        if (!people.has(p.pid)) people.set(p.pid,new Map());
        const byDate=people.get(p.pid), old=byDate.get(p.date);
        if (!old) byDate.set(p.date,{...p,day:day(p.date)});
        else if (recordKeys.some(k=>old[k]!==p[k]) || old.pred && p.pred && JSON.stringify(old.pred)!==JSON.stringify(p.pred)) old.bad=true;
        else {
          if (!old.pred) old.pred=p.pred;
          if (p.top===true) old.top=true;
          if (old.form!==p.form) old.form=null;
        }
      }
      for (const [pid,m] of people) people.set(pid,Array.from(m.values()).sort((a,b)=>a.day-b.day));
      return people;
    }
    function errors(rows) {
      const n=rows.length;
      return {n,mae:n?avg(rows.map(z=>diff(z.mean,z.actual))):null,
        base:n?avg(rows.map(z=>diff(z.raw,z.actual))):null};
    }
    function rankErrors(rows) {
      const byDate=new Map(), ranked=[];
      for (const r of rows) {
        if (!Number.isFinite(r.p.form) || r.p.form<0 || r.p.form>100) continue;
        if (!byDate.has(r.p.date)) byDate.set(r.p.date,[]);
        byDate.get(r.p.date).push(r);
      }
      for (const list of byDate.values()) {
        if (list.length<3) continue;
        const rank=(item,val)=>list.reduce((s,r)=>s+(val(r)<val(item)?1:val(r)===val(item) ? .5 : 0),-.5)/(list.length-1);
        for (const item of list) ranked.push({mean:rank(item,z=>z.mean),
          raw:rank(item,z=>z.p.form),actual:rank(item,z=>z.actual)});
      }
      return errors(ranked);
    }
    function delta(list,i,end,k,trials) {
      const p=list[i];
      for (let j=i+1;j<list.length && list[j].day<=end;j++) {
        const a=list[j-1], b=list[j];
        if (b.bad || !same(p,b) || !validMin(b.minutes) || b.minutes<a.minutes
          || !count(b[k]) || b[k]<a[k] || trials && (!count(b[trials]) || b[trials]<a[trials]
          || b[k]-a[k]>b[trials]-a[trials])) return null;
        if (b.day!==end) continue;
        const mins=b.minutes-p.minutes;
        if (mins<90 || trials && b[trials]-p[trials]<15) return null;
        return (b[k]-p[k])/(trials?b[trials]-p[trials]:mins/90);
      }
      return null;
    }
    // Keep each comparison date separate. Average only paired, locked forecasts.
    function trend(rows,horizon){
      const dates=new Map();
      for(const r of rows){
        const end=r.p.day+horizon;
        if(!dates.has(end))dates.set(end,{n:0,sum:0,obs:0});
        const v=dates.get(end);v.n++;v.sum+=r.mean;v.obs+=r.actual;
      }
      return [...dates].sort((a,b)=>a[0]-b[0]).slice(-8).map(([end,x])=>({
        date:new Date(end*86400000).toISOString().slice(0,10),n:x.n,mean:x.sum/x.n,actual:x.obs/x.n
      }));
    }
    function validate(target,history,horizon=90) {
      const people=timeline(target,history), cutoff=day(target?.date), result={};
      metrics.forEach(([k,label,trials],col)=>{
        const rows=[], seasons=new Map();
        let total=0, overlap=0;
        if (horizon===90 || horizon===180) for (const list of people.values()) {
          let used=-Infinity;
          list.forEach((p,i)=>{
            if (p.lg!==target.lg || p.source!==target.source || p.day+horizon>cutoff
              || !Array.isArray(p.pred) || p.pred.length!==metrics.length || p.pred[col]==null) return;
            if (p.day<used) { overlap++; return; }
            total++;
            const z=amounts(p,k,trials), m=p.pred[col];
            if (p.bad || !z || !Number.isSafeInteger(m) || m<0 || trials && m>1e6) return;
            const actual=delta(list,i,p.day+horizon,k,trials);
            if (actual==null) return;
            used=p.day+horizon;
            const item={p,mean:m/1e6,raw:z[0]/z[1],actual,first:i===0};
            rows.push(item);
            const s=year(p.season);
            if (!seasons.has(s)) seasons.set(s,[]);
            seasons.get(s).push(item);
          });
        }
        const all=errors(rows), first=errors(rows.filter(z=>z.first)), short=errors(rows.filter(z=>z.p.minutes<450)),
          young=errors(rows.filter(z=>age(z.p.age) && z.p.age<=21)), top=errors(rows.filter(z=>z.p.top===true)),
          rank=rankErrors(rows), players=new Set(rows.map(z=>z.p.pid)).size,
          periods=Array.from(seasons.values()).filter(a=>a.length>=3).map(errors);
        const pass=all.n>=8 && players>=4 && all.n*3>=total*2 && all.mae+1e-6<all.base
          && periods.length>=2 && periods.every(v=>v.mae+1e-6<v.base)
          && [first,short,young,top].every(v=>v.n<3 || v.mae<=v.base*1.1+1e-6)
          && (rank.n<6 || rank.mae<=rank.base+.05);
        result[k]={...all,label,total,miss:total-all.n,overlap,players,pass,periods:periods.length,
          first,short,young,top,rank,series:trend(rows,horizon)};
      });
      return result;
    }
    // Compare like-season snapshots only. Team promotion, a second entry
    // for a different role and two moves inside the observed season are
    // insufficient to identify the origin and destination of this path.
    function year(season) {
      const m=/^(\d{4})(?:[\/-](\d{2}|\d{4}))?$/.exec(season);
      if (!m) return NaN;
      const n=Number(m[1]);
      return !m[2] || String(n+1).slice(-m[2].length)===m[2] ? n : NaN;
    }
    function pairs(t,history) {
      const rows=[], counts={movers:0,stayers:0,miss:0,unused:0};
      if (!sane(t) || !age(t.age) || !validMin(t.minutes) || t.minutes<900) return {rows,counts};
      const people=timeline(t,history), now=day(t.date);
      for (const [pid,list] of people) {
        if (pid===t.pid) continue;
        const byYear=new Map();
        let due=false, seen=false;
        for (const p of list) {
          if (p.bad || p.lg!==t.lg || !id(p.club) || p.source!==t.source || !age(p.age)
            || diff(p.age,t.age)>2 || !validMin(p.minutes) || p.minutes<900
            || p.minutes*2<t.minutes || p.minutes>t.minutes*2 || now-p.day<335) continue;
          if (now-p.day>=395) due=true;
          for (const q of list) {
            const dt=q.day-p.day;
            if (dt<335 || dt>395 || year(q.season)!==year(p.season)+1 || q.source!==p.source) continue;
            seen=true;
            if (q.bad || !id(q.club) || !validMin(q.minutes) || q.minutes<900 || !age(q.age)
              || q.age<p.age || q.age>p.age+2 || (p.lg===q.lg)!==(p.club===q.club)) continue;
            if (list.some(r=>r.day>=p.day && r.day<=q.day && (r.bad || !same(r,p) && !same(r,q)))) continue;
            const prev=byYear.get(p.season);
            if (prev && diff(prev.dt,365)<=diff(dt,365)) continue;
            byYear.set(p.season,{pid,p,q,dt,move:p.lg!==q.lg});
          }
        }
        const good=Array.from(byYear.values());
        if (good.length) {
          rows.push(...good);
          if (good.some(r=>r.move)) counts.movers++;
          if (good.some(r=>!r.move)) counts.stayers++;
        } else if (seen) counts.unused++;
        else if (due) counts.miss++;
      }
      return {rows,counts};
    }
    function routeCounts(target,history) { return pairs(target,history).counts; }
    const latest = rows => {
      const chosen=new Map();
      for (const r of rows) if (!chosen.has(r.pid) || chosen.get(r.pid).q.day<r.q.day) chosen.set(r.pid,r);
      return Array.from(chosen.values());
    };
    function estimate(rows,to) {
      const sample=latest(rows), values=a=>a.map(r=>r.change);
      const stay=values(sample.filter(r=>!r.move)), move=values(sample.filter(r=>r.move && r.q.lg===to));
      if (stay.length<3 || move.length<3) return null;
      const other=values(sample.filter(r=>r.move && r.q.lg!==to));
      const s=avg(stay), m=avg(move), prior=other.length>=3?avg(other):s;
      const adj=(m*move.length+3*prior)/(move.length+3);
      const se2=(a,x)=>avg(a.map(v=>(v-x)**2))/(a.length-1);
      if (diff(m,s)<=Math.sqrt(se2(move,m)+se2(stay,s)) || (m-s)*(adj-s)<=0) return null;
      return {stay,move,s,m,adj};
    }
    const positive=x=>Math.max(0,x);
    function observed(a,base,shift) {
      const sorted=a.slice().sort((x,y)=>x-y);
      const q=f=>{
        const i=f*(sorted.length-1), j=Math.floor(i);
        return positive(base+shift+sorted[j]+(sorted[Math.ceil(i)]-sorted[j])*(i-j));
      };
      return [q(.1),q(.9)];
    }
    function changes(rows,k) {
      return rows.filter(r=>count(r.p[k]) && count(r.q[k])).map(r=>{
        const raw=90*r.p[k]/r.p.minutes, actual=90*r.q[k]/r.q.minutes;
        return {...r,raw,actual,change:actual-raw};
      });
    }
    function routes(target,history) {
      const out=[], {rows}=pairs(target,history);
      if (!rows.length) return out;
      const atStart=new Map();
      for (const [k,label,trials] of metrics) {
        if (trials || !count(target[k])) continue;
        const sample=changes(rows,k);
        for (const to of new Set(sample.filter(r=>r.move).map(r=>r.q.lg))) {
          const fit=estimate(sample,to);
          if (!fit) continue;
          const tests=[];
          for (const test of latest(sample.filter(r=>r.move && r.q.lg===to))) {
            // Rebuild matched controls at the actual origin day. A later
            // observation cannot replace an earlier control in a backtest.
            if (!atStart.has(test.p)) atStart.set(test.p,pairs(test.p,history).rows);
            const old=estimate(changes(atStart.get(test.p),k),to);
            if (!old) continue;
            const [l,h]=observed(old.move,test.raw,old.adj-old.m);
            tests.push({...test,mean:positive(test.raw+old.adj),peer:positive(test.raw+old.s),
              hit:test.actual>=l && test.actual<=h});
          }
          const {n:checked,mae,base}=errors(tests);
          if (checked<3 || mae+1e-6>=base || tests.filter(r=>r.hit).length*2<checked) continue;
          const peer=avg(tests.map(r=>diff(r.peer,r.actual)));
          if (mae+1e-6>=peer) continue;
          const x=90*target[k]/target.minutes, stay=positive(x+fit.s), move=positive(x+fit.adj);
          const [sl,sh]=observed(fit.stay,x,0), [ml,mh]=observed(fit.move,x,fit.adj-fit.m);
          out.push({k,label,to,movers:fit.move.length,stayers:fit.stay.length,
            stay,lo:Math.min(sl,stay),hi:Math.max(sh,stay),
            move,mlo:Math.min(ml,move),mhi:Math.max(mh,move),mae,base,peer,checked,
            hits:tests.filter(r=>r.hit).length});
        }
      }
      return out;
    }
    return {forecast,freeze,validate,routeCounts,routes};
  })();

  // 6 · A plan is an eleven-slot constraint, never eleven independent recommendations.
  const tactic = (function () {
    const list = x => Array.isArray(x) ? x : [];
    const key = v => (typeof v === 'string' || Number.isSafeInteger(v)) && /^[1-9]\d{0,18}$/.test(v) ? String(v) : '';
    const text = x => typeof x === 'string' ? x.trim() : '';
    const own = (x,k) => Object.prototype.hasOwnProperty.call(x || {},k);
    const byId = (a,b) => a.id.length - b.id.length || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

    // Keep side information on its own position segment (RB + LW does not mean LB).
    function positions(p,h) {
      const out = new Set();
      if (p.keeper) return new Set(['GK']);
      for (const raw of [p.poss,p.poss2,p.positions,p.bestPos,p.pos]) {
        for (const part of text(raw).split(',')) {
          if (!part.trim()) continue;
          const pos = h.posName(part.trim()), named = pos.match(/\(([^)]*)\)/);
          const sides = named ? h.scSides(named[0]) : h.scSides(pos);
          for (const g of h.scGroups(pos)) {
            if (['FB','W','WM'].includes(g)) {
              for (const side of sides) out.add((g === 'WM' ? 'W' : g) + side);
            } else out.add(g);
          }
        }
      }
      if (['CB','DM','CM','AM','ST','GK'].includes(p.group)) out.add(p.group);
      return out;
    }
    function pool(d,ev,h) {
      const all = list(d.squad), tac = h.mods.tactic.slp;
      const ids = new Map(), names = new Map(), starters = new Set();
      for (const p of all) {
        const id = key(p?.id), name = text(p?.name);
        ids.set(id, (ids.get(id) || 0) + 1);
        names.set(name, (names.get(name) || 0) + 1);
      }
      list(d.lineup).forEach((p,i) => {
        if (p && (p.index ?? i) >= 0 && (p.index ?? i) < 11) starters.add(key(p.id));
      });
      // Batch the same availability sources as the lab once per calculation.
      const gone = tac.goneOf(d), leaving = h.leaveSet?.(d), unreg = h.unregSet?.(d), mail = h.sched?.amOf?.(d);
      const injured = new Set(list(d.injuries).map(p => h.cleanName(text(p?.player))).filter(Boolean));
      const away = new Set(list(d.market?.loanedOut).map(p=>h.cleanName(text(p))).filter(Boolean));
      const people = [], omitted = {id:0, out:0, pos:0};
      for (const p of all) {
        const id = key(p?.id), name = text(p?.name);
        if (!id || ids.get(id) !== 1 || !name) { omitted.id++; continue; }
        const n = h.cleanName(name), m = mail?.[n];
        if (p.injured || p.unavailable || p.loanedOut || away.has(n) || injured.has(n) || own(gone,n) || own(leaving,n) ||
            own(unreg,n) || m?.sus || m?.ill || m?.intl) { omitted.out++; continue; }
        const pos = positions(p,h);
        if (!pos.size) { omitted.pos++; continue; }
        people.push({id,name:names.get(name)>1 ? name+' #'+id : name, starter:starters.has(id),
          pos:[...pos], visible:ev.attrs(p)});
      }
      people.sort((a,b) => Number(b.starter)-Number(a.starter) || byId(a,b));
      return {people,omitted};
    }
    function plans(d,h) {
      const lab = h.mods.tactic, store = lab.slp.load(d);
      return [store.cur,...list(store.saved).slice(0,3)].map((t,i) => {
        const form = text(t?.form), name = text(t?.name);
        const label = (i ? '저장 '+i : '현재') + ' · ' + (name || form || '전술 미확인') +
          (name && form && !name.includes(form) ? ' · '+form : '');
        const slots = own(lab.FORMS,form) ? lab.sim.slotsOf(form) : [];
        return {label,id:String(i),slots:slots.map(s => {
          const pair = t?.roles?.[s.id], options = lab.sim.SLOT_ROLES[s.k];
          const short = s.lab + (s.lane === 'LC' ? ' 좌' : s.lane === 'RC' ? ' 우' : '');
          const pairOK = options?.[0].includes(pair?.ip) && options?.[1].includes(pair?.oop);
          return {short, natural:lab.slp.KIND[s.k][2], side:/^[LR]$/.test(s.lane) ? s.lane : '',
            ip:pairOK ? pair.ip : '', oop:pairOK ? pair.oop : ''};
        })};
      });
    }
    function signature(d,ev=Y.mods.evidence,h=Y) {
      return JSON.stringify([plans(d,h),pool(d,ev,h)]);
    }
    function candidates(slots,people,h,ev) {
      return slots.map(s => {
        const ip = h.SC_ROLES[s.ip], oop = h.SC_ROLES[s.oop], miss = [], edges = [];
        const roles = ip && oop ? ip[0]+' / '+oop[0] : '';
        if (roles) for (const p of people) {
          if (!s.natural.some(g => p.pos.includes(g + s.side))) continue;
          const a = ev.fit(p.visible,ip), b = ev.fit(p.visible,oop);
          if (a?.coverage !== 1 || b?.coverage !== 1) { miss.push(p.id); continue; }
          edges.push({id:p.id,name:p.name,ip:a.lo,oop:b.lo,score:Math.min(a.lo,b.lo)});
        }
        edges.sort((a,b) => b.score-a.score);
        return {slot:s.short, roles, miss, edges};
      });
    }

    // Rectangular Hungarian assignment. At most n-1 other slots can take a player's place
    // among a row's top n, so truncating after n (incumbent first on ties) is exact.
    function assign(rows,prior=[]) {
      const n = rows.length, radix = BigInt(n+1);
      const edges = rows.map((arr,i) => {
        const prev = prior[i]?.id;
        const top = prev ? arr.slice().sort((a,b) => b.score-a.score ||
          Number(b.id===prev)-Number(a.id===prev)) : arr;
        return new Map(top.slice(0,n).map(a => [a.id,a]));
      });
      // Digits represent vacancy count, then counts at each score from worst to best,
      // then changes. Base n+1 prevents any number of better scores offsetting a gap.
      const ids = [...new Set(edges.flatMap(row => [...row.keys()]))];
      const scores = [...new Set(edges.flatMap(row => [...row.values()].map(e => e.score)))].sort((a,b)=>b-a);
      let digit = 1n;
      const loss = new Map(scores.map(x => [x,digit *= radix]));
      const empty = digit*radix, forbidden = empty*radix, m = ids.length+n;
      const cost = edges.map((row,i) => ids.map(id => {
        const e = row.get(id);
        return e ? loss.get(e.score) + (prior[i] && prior[i].id !== id ? 1n : 0n) : forbidden;
      }).concat(Array(n).fill(empty + (prior[i] ? 1n : 0n))));
      const u = Array(n+1).fill(0n), v = Array(m+1).fill(0n);
      const owner = Array(m+1).fill(0), via = Array(m+1).fill(0);
      for (let row=1; row<=n; row++) {
        owner[0]=row;
        const dist = Array(m+1).fill(forbidden*radix), seen = new Set();
        let j=0;
        do {
          seen.add(j);
          const i=owner[j];
          let step=forbidden*radix, next=0;
          for (let k=1; k<=m; k++) if (!seen.has(k)) {
            const c = cost[i-1][k-1]-u[i]-v[k];
            if (c<dist[k]) { dist[k]=c; via[k]=j; }
            if (dist[k]<step) { step=dist[k]; next=k; }
          }
          for (let k=0; k<=m; k++) {
            if (seen.has(k)) { u[owner[k]]+=step; v[k]-=step; }
            else dist[k]-=step;
          }
          j=next;
        } while (owner[j]);
        while (j) { owner[j]=owner[via[j]]; j=via[j]; }
      }
      const out = Array(n).fill(null);
      ids.forEach((id,j) => { if (owner[j+1]) out[owner[j+1]-1]=edges[owner[j+1]-1].get(id); });
      return out;
    }
    function overlaps(rows,used) {
      const leaders = new Map();
      rows.forEach(r => {
        let first;
        for (const e of r.after) {
          if (used?.has(e.id)) continue;
          if (first != null && first !== e.score) break;
          first=e.score;
          if (!leaders.has(e.id)) leaders.set(e.id,{name:e.name,slots:[]});
          leaders.get(e.id).slots.push(r.slot);
        }
      });
      return [...leaders.values()].filter(x => x.slots.length>1).sort((a,b)=>b.slots.length-a.slots.length);
    }
    function simulate(rows,absent,omitted,before) {
      const choices = rows.map(r => r.edges.filter(e=>e.id!==absent));
      const after = assign(choices,before), used = new Set(after.filter(Boolean).map(e=>e.id));
      const result = rows.map((r,i) => {
        const e=after[i], candidates=choices[i], miss=r.miss.filter(id=>id!==absent).length;
        const lack = !r.roles ? '두 역할 미확인' : miss ? '공개값 부족 '+miss+'명' :
          omitted.pos || omitted.id ? '포지션이나 ID 미확인' : '';
        const short = !e && !!lack;
        const delta = e && before[i] ? e.score-before[i].score : null;
        const note = !e ? (short ? '자료 부족 · '+lack : candidates.length ?
          '공백 · 후보 '+candidates.length+'명 모두 다른 자리' : '공백 · 해당 포지션 없음') :
          candidates[0].score>e.score ? '다른 자리와 겹쳐 1순위보다 '+(candidates[0].score-e.score).toFixed(1)+'점 낮아요' :
          before[i]?.id===e.id ? '유지' : '새 배치';
        return {...r, before:before[i], pick:e, after:candidates, note, delta, short};
      });
      const shared = overlaps(result), bench = overlaps(result,used);
      result.sort((a,b) => (a.pick?.score??-1)-(b.pick?.score??-1) || (a.delta??0)-(b.delta??0));
      return {result,shared,bench};
    }
    function overlapText(title,all) {
      if (!all.length) return '';
      const body = all.slice(0,6).map(x => esc(x.name)+' ('+esc(x.slots.join(' · '))+')').join(' / ');
      return '<div><b>'+title+' '+all.length+'명</b> · '+body+(all.length>6?' 외 '+(all.length-6)+'명':'')+'</div>';
    }
    function table(plan,absent,omitted) {
      const {result,shared,bench} = simulate(plan.rows,absent,omitted,plan.before);
      const n=result.filter(r=>r.pick).length, shortage=result.filter(r=>r.short).length;
      const gap=result.length-n-shortage;
      const summary = esc(plan.label)+' · 배치 '+plan.before.filter(Boolean).length+' → '+n+'/11자리 · 공백 '+gap+' · 자료 부족 '+shortage+
        ' · 1순위 중복 '+shared.length+'명 · 대기 중복 '+bench.length+'명';
      const lines = result.map(r => {
        const e = r.pick, b=r.before;
        const delta = r.delta == null ? '' : (r.delta>0?'+':'')+r.delta.toFixed(1);
        const cells = [esc(r.slot)+'<small>'+esc(r.roles || '역할 미확인')+'</small>',
          b ? esc(b.name)+'<small>'+b.score.toFixed(1)+'</small>' : '미배치',
          e ? '<b>'+esc(e.name)+'</b>' : '미배치',
          e ? '<b>'+e.score.toFixed(1)+'</b><small>공 '+e.ip.toFixed(1)+' · 수 '+e.oop.toFixed(1)+'</small>' : '—',
          '<span'+(!e || r.delta<0?' class="slp-warn"':'')+'>'+esc(r.note)+(delta && delta!=='0.0'?' ('+delta+')':'')+'</span>'];
        const heads=['자리 · 공격 / 수비','결장 전','결장 후','두 국면 하한','배치 변화'];
        return '<tr>'+cells.map((c,i)=>'<td data-col="'+heads[i]+'">'+c+'</td>').join('')+'</tr>';
      }).join('');
      return '<details'+(plan.first?' open':'')+'><summary>'+summary+'</summary>'+
        overlapText('자리별 1순위 중복',shared)+overlapText('배치 후 남은 1순위 중복',bench)+
        '<div class="slp-tac"><table aria-label="'+esc(plan.label)+' 동시 배치"><thead><tr><th>자리 · 공격 / 수비</th>'+
        '<th>결장 전</th><th>결장 후</th><th>두 국면 하한</th><th>배치 변화</th></tr></thead><tbody>'+lines+'</tbody></table></div></details>';
    }
    function render(d,ev,params={},h=Y) {
      const low = msg => '<p class="slp-warn">자료 부족 · '+msg+'</p>';
      if (!d?.club || !list(d.squad).length) return low('현재 소속 선수단이 없어요.');
      if (!h?.mods?.tactic?.slp || !ev?.fit) return low('전술과 역할 자료를 확인할 수 없어요.');
      const {people,omitted} = pool(d,ev,h);
      const notes = '<p class="slp-note">대상 '+people.length+'명 · 출전 제한·이탈 '+omitted.out+'명 · ID·이름 미확인 또는 중복 ID '+
        omitted.id+'건 · 포지션 미확인 '+omitted.pos+'명</p>';
      if (!people.length) return notes+low('배치할 선수를 확인할 수 없어요.');
      if (!people.some(p=>Object.keys(p.visible).length)) return notes+low('선수단의 공개 역할 항목이 없어요.');
      const plansHere = plans(d,h), all = plansHere.filter(t=>t.slots.length===11);
      if (!all.length) return notes+low('11자리가 확인된 연구실 계획이 없어요.');
      const selected = all.some(t=>t.id===params.plan) ? params.plan : 'all';
      const chosen = all.filter(t=>selected==='all'||t.id===selected);
      chosen.forEach((t,i) => {
        t.first=i===0;
        t.rows=candidates(t.slots,people,h,ev);
        t.before=assign(t.rows.map(r=>r.edges));
      });
      const xi = new Set(chosen[0].before.filter(Boolean).map(e=>e.id));
      const preferred = people.find(p=>xi.has(p.id) && !p.pos.includes('GK')) || people.find(p=>xi.has(p.id)) || people[0];
      const absent = people.find(p=>p.id===params.absent) || preferred;
      const option=(k,name,v)=>'<option value="'+esc(k)+'"'+(v===k?' selected':'')+'>'+esc(name)+'</option>';
      const controls = '<div class="slp-controls"><label>빠질 선수<select name="absent">'+people.map(p=>
        option(p.id,p.name+(p.starter?' · 선발 명단':''),absent.id)).join('')+'</select></label>'+
        '<label>연구실 계획<select name="plan">'+option('all','모든 계획',selected)+all.map(t=>option(t.id,t.label,selected)).join('')+
        '</select></label><button type="button" class="ghost sm" data-slp-run="tactic">다시 배치</button></div>';
      if (params.absent && absent.id!==params.absent) return controls+notes+low('이전 선수가 빠졌어요. 새로 골라 다시 배치해 주세요.');
      const warn = plansHere.length!==all.length ? low('11자리를 확인하지 못한 계획은 뺐어요.') : '';
      const tip = all.length===1 ? '<p class="slp-note">다른 전술을 저장하면 같은 결장 조건으로 함께 비교해요.</p>' : '';
      return controls+'<div><b>'+esc(absent.name)+' 결장 가정</b> · '+esc(String(d.gameDate||'').slice(0,10))+
        ' · 한 명씩만 배치하고 빈자리와 하한이 낮은 자리부터 보여 드려요.</div>'+
        chosen.map(t=>table(t,absent.id,omitted)).join('')+warn+tip+
        '<details><summary>배치 기준과 제외 인원</summary>'+notes+
        '<p>전술 연구실 계획의 포지션과 측면을 확인해요. 공개된 역할 항목이 모두 있을 때 공격·수비 하한 중 작은 값을 써요. '+
        '먼저 가능한 많은 자리를 채우고, 가장 낮은 값부터 차례로 높여요. 동점이면 결장 전 배치를 최대한 지켜요.</p>'+
        '<p>중복은 두 자리 이상에서 1순위인 선수 수예요. 공동 1순위도 포함해요. 대기 중복은 배치 후 남은 선수만 따져요. '+
        '괄호 안은 결장 전과의 점수 차이예요. 선발 명단과 연구실에서 고정한 선수도 자리를 바꿀 수 있어요.</p></details>';
    }
    const css = `
.slp .slp-tac{container-type:inline-size;min-width:0}
.slp .slp-tac table{width:100%;table-layout:fixed;border-collapse:collapse;font-size:inherit;color:inherit}
#main .slp .slp-tac :is(th,td){padding:.5em;text-align:left;white-space:normal;overflow-wrap:anywhere;vertical-align:middle;border-bottom:1px solid var(--yg-rule);font-size:max(13px,1em);color:var(--yg-ink)}
.slp .slp-tac small{display:block;font-size:max(12px,.93em);line-height:1.5}
.slp .slp-tac th:first-child{width:24%}
@container (max-width:47em){
  .slp .slp-tac :is(table,tbody){display:block}
  .slp .slp-tac thead{display:none}
  .slp .slp-tac tr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));padding:.4em 0;border-top:1px solid var(--yg-border)}
  .slp .slp-tac td{display:block;border:0;padding:.25em .5em}
  .slp .slp-tac td:first-child{grid-column:1/-1}
  .slp .slp-tac td::before{content:attr(data-col);display:block;font-size:max(12px,.9em);font-weight:bold}
}`;
    return {render,signature,css,assign,simulate};
  })();

  // Reuse the active Studio draft. Its optional one-year sale and old-pay assumptions
  // are independent of this net-receipts scenario and cannot stand in for it.
  const deal = (function () {
    const uid=x=>((typeof x==='string'||Number.isSafeInteger(x))&&/^[1-9]\d{0,18}$/.test(x))?String(x):'';
    const date=x=>typeof x==='string'?x.slice(0,10):'';
    function eligible(d,ev) {
      const today=ev.day(date(d.gameDate)),unique=new Map();
      if(today==null||!d.career||!d.club||!Array.isArray(d.squad))return [];
      for(const p of d.squad) {
        const key=uid(p?.id);
        if(!key)continue;
        const until=ev.day(date(p.contract));
        unique.set(key,unique.has(key)||p.loanedIn||p.mine===false||!p.name||until==null||until<=today?
          null:{key,p,days:until-today});
      }
      return Array.from(unique.values()).filter(Boolean).sort((a,b)=>a.days-b.days||a.key.localeCompare(b.key));
    }
    function prepare(d,ev,m,a={}) {
      const market=d.market||{},pool=eligible(d,ev),keep=pool.find(x=>x.key===uid(a.keep)),w=ev.wageBudget(market);
      const r=m?.d===d&&m.r&&/^i[1-9]\d{0,18}$/.test(m.r.key)?m.r:null;
      const unit=m?.p?.budget?.unit||w.unit||r?.price?.unit,annual=w.period==='pa',pay=annual?'연봉':'주급';
      const link=JSON.stringify([d.career,d.club,d.season,d.gameDate,unit,w.period,m?.k,r?.key,r?.clubKey,r?.club,keep?.key,keep?.p.contract]);
      const stale=!!a.link&&link!==a.link;
      const data=stale?{}:a;
      const x={d,m,unit,pay,annual,pool,keep,r,link,data};
      if(!pool.length)return {...x,reason:'계약 만료 전인 우리 선수의 ID와 계약일이 필요해요.'};
      if(!r)return {...x,reason:'같은 자리에 대체 후보가 없어요. 위에서 자리를 바꾸거나 후보 탭에서 먼저 골라 주세요.'};
      if(!unit||!w.period||w.unit&&w.unit!==unit)return {...x,reason:'이적료와 급여의 통화 또는 지급 주기가 불분명해요.'};
      if(!keep||r.key==='i'+keep.key)return {...x,reason:'계약 중인 우리 선수와 다른 대체 선수를 골라 주세요.'};
      const p=keep.p,tag=String(p.wageText||''),currency=tag.match(/[£€$₩]/)?.[0]||(/원|억|만/.test(tag)?'₩':'');
      const rate=unit==='₩'?ev.contractRate(market):1;
      const weekly=Number.isFinite(p.wage)&&p.wage>0&&(!currency||currency===unit)&&
        Number.isSafeInteger(Math.round(p.wage*rate*104))?p.wage*rate:null;
      x.old=weekly==null?null:Math.round(weekly*(annual?52:1));
      if(stale)return {...x,reason:'선수나 계약 기준이 달라져 이전 조건을 비웠어요. 새 금액을 입력해 주세요.'};
      const v=ev.draft(m),budget=market.transferBudgetRaw==null?null:ev.transferBudget(market);
      const first=ev.deal({fee:v.fee,wage:v.wage,agent:v.agent,bonus:v.bonus},budget,unit,w.period);
      if(!first)return {...x,reason:'위 첫해 계약 조건에서 이적료와 급여, 계약금·수수료, 최대 옵션을 확인해 주세요.'};
      x.first=first;
      const weeks=['52','104'].includes(data.weeks)?Number(data.weeks):0;
      if(!weeks||!['now','expiry'].includes(data.start))return {...x,reason:'두 계약이 모두 보장되는 기간과 재계약 시작일을 정해 주세요.'};
      const prior=data.start==='expiry'?keep.days:0,days=weeks*7;
      if(prior>=days)return {...x,reason:'비교 기간 안에 재계약이 시작되지 않아요. 기간이나 시작일을 바꿔 주세요.'};
      if(prior&&weekly==null)return {...x,reason:'만료 전 급여를 확인할 수 없어요. 현재 선수의 통화와 주급을 확인해 주세요.'};
      const take=k=>ev.amount(data[k],unit),renew=take('renew'),sign=take('sign'),extra=take('extra'),
        settle=take('settle'),second=weeks===104?take('second'):0,net=take('net'),reserve=take('reserve');
      if([renew,sign,extra,settle,second].some(n=>n==null)||
        ['net','reserve'].some(k=>String(data[k]??'').trim()&&take(k)==null))
        return {...x,reason:'필수 금액을 같은 통화의 0 이상 정수로 입력해 주세요. 비용이 없으면 0을 적어요.'};
      const oldCost=prior?weekly*prior/7:0;
      const stay=sign+Math.round(oldCost+renew*(days-prior)/(annual?364:7));
      const add=weeks===104?ev.amount(v.wage,unit)*(annual?1:52):0;
      const buy=first.fixed+add+settle,high=first.high+add+settle+second;
      const base=buy-stay,lo=base-extra,hi=high-stay;
      const room=market.wageLeftRaw!=null&&w.n!=null&&w.unit===unit&&x.old!=null?w.n+x.old:null;
      return {...x,calc:{weeks,prior,oldCost:Math.round(oldCost),stay,stayMax:stay+extra,buy,high,base,lo,hi,net,reserve,
        head:reserve==null||first.head==null?null:first.head-reserve,
        buyRoom:room==null?null:room-ev.amount(v.wage,unit),stayRoom:room==null||prior?null:room-renew}};
    }
    const row=(k,v)=>'<div class="slp-row"><span>'+k+'</span><b>'+v+'</b></div>';
    const note=s=>'<div class="slp-note">'+s+'</div>';
    function purchase(x,ev,cash){
      const v=ev.draft(x.m),fee=ev.amount(v.fee,x.unit),agent=ev.amount(v.agent,x.unit);
      const wage=x.first.fixed-fee-agent,head=x.calc.reserve==null?x.first.head:x.calc.head;
      const cap=head==null?null:fee+head,top=Math.max(1,x.first.fixed,cap||0);
      const pct=n=>(100*Math.max(0,n)/top).toFixed(4)+'%';
      const items=[['이적료',fee],[x.annual?'연봉':'주급 × 52',wage],['계약금·수수료',agent]];
      const text=(cap==null?'이적 예산 미확인':'이적 예산선 '+cash(cap))+(x.calc.reserve!=null?' · 다른 자리 차감 후':'');
      return '<div class="slp-stack slp-viz">'+row('첫해 보장 지출',cash(x.first.fixed))+
        '<div class="slp-stripcost" aria-hidden="true">'+items.map(([,n],i)=>'<i class="slp-v'+i+'" style="width:'+pct(n)+'"></i>').join('')+
        (cap==null?'':'<i class="slp-vmark" style="left:'+pct(cap)+'"></i>')+'</div>'+
        '<div class="slp-keys">'+items.map(([label,n],i)=>'<span><i class="slp-v'+i+'"></i>'+label+' '+cash(n)+'</span>').join('')+'</div>'+
        '<div>│ '+text+'</div>'+note('세로선은 이적료만 비교해요. 급여는 따로 확인해요.')+'</div>';
    }
    function even(c,cash){
      const base=Math.max(0,c.base),lo=Math.max(0,c.lo),hi=Math.max(0,c.hi);
      const scale=Math.max(1,hi,c.net||0)*1.06;
      const pct=n=>(n*100/scale).toFixed(4)+'%';
      return '<div class="slp-even slp-viz">'+
        '<div class="slp-stripcost" aria-hidden="true">'+
        (c.net==null?'':'<i class="slp-v0" style="width:'+pct(c.net)+'"></i>')+
        '<i class="slp-optional" style="left:'+pct(lo)+';width:'+pct(hi-lo)+'"></i>'+
        '<i class="slp-vmark" style="left:'+pct(base)+'"></i></div>'+
        '<div class="slp-row"><b>│ 손익분기 '+cash(base)+'</b><span>'+(c.net==null?'순매각액 미입력':'예상 순매각액 '+cash(c.net))+'</span></div>'+
        (hi>lo?note('빗금은 옵션을 포함한 범위예요.'):'')+'</div>';
    }
    function roles(x,ev){
      const {m,r,keep}=x,p=keep.p;
      const keeper=p.keeper||p.group==='GK',pos=keeper?'GK':p.pos&&Y?.posName?.(p.pos);
      if(!pos||![m.k,'LWB','RWB','SW','DM','LM','RM','CF'].includes(pos)||(!keeper&&Y.dkPos(p.pos)!==m.k))
        return note('자료 부족 · 같은 자리에서 맡을 역할인지 확인할 수 없어요.');
      const rates=[[m.I,r.fit,'공을 가졌을 때'],[m.O,r.off,'공이 없을 때']].map(([key,after,label])=>{
        const before=ev.fit(ev.attrs(p),m.roles?.[key]);
        const band=f=>f.lo.toFixed(1)+'–'+f.hi.toFixed(1);
        if(before?.coverage!==1||after?.coverage!==1||r.sideCheck||r.ageDays>14)return row(label,'자료 부족 · 공개 범위 확인 필요');
        return row(label,band(before)+' → '+band(after))+
          (before.lo>after.hi?note('대체 후보의 상한이 현재 선수의 하한보다 낮아요.'):'');
      });
      return '<details><summary>같은 자리의 역할 적합도 · 현재 → 대체</summary>'+rates.join('')+
        note('공개 항목의 적합도예요. 실제 출전 시간과 기여는 선수 비교에서 따로 확인해요.')+
        '<button type="button" class="ghost sm" data-ye="quick.'+r.key+'">선수 비교 ▸</button></details>';
    }
    function render(d,ev,params={}) {
      const x=prepare(d,ev,ev.slCost(),params),{keep,pool,r,unit,pay,first,calc:c,data:a}=x;
      const cash=n=>n==null?'미상':(n<0?'−':'')+esc(unit)+Math.abs(n).toLocaleString('en-US');
      const range=(lo,hi)=>lo===hi?cash(lo):cash(lo)+' ~ '+cash(hi);
      const select=(k,t,options,value=a[k])=>'<label><span>'+t+'</span><select name="'+k+'">'+
        [['','선택해 주세요'],...options].map(([v,s])=>'<option value="'+esc(v)+'"'+(value===v?' selected':'')+'>'+esc(s)+'</option>').join('')+'</select></label>';
      const field=(k,t)=>'<label><span>'+t+'</span><input type="text" autocomplete="off" maxlength="36" name="'+k+
        '" value="'+esc(a[k]??'')+'" placeholder="'+esc(unit||'금액')+'"></label>';
      const summary='<div class="slp-controls">'+select('keep','재계약할 선수',pool.map(({key,p})=>[key,p.name+' · '+(p.pos||'자리 미상')+' · '+date(p.contract)]),keep?.key)+
        (r?'<span>대체 후보 <b>'+esc(r.name)+'</b> · '+esc(x.m.k)+'</span>':'')+'</div>';
      const apply='<button type="button" class="ghost sm" data-slp-run="deal">손익분기 계산</button>';
      const form=!r||!unit?'':'<input type="hidden" name="link" value="'+esc(keep?x.link:'')+'">'+
        '<div class="slp-controls">'+select('weeks','두 계약의 공통 보장 기간',[['52','52주'],['104','104주']])+
        select('start','재계약 급여 적용',[['now','오늘부터'],['expiry','기존 계약 만료 시']])+'</div>'+
        '<div class="slp-grid"><div class="slp-card"><b>유지 · '+esc(unit)+'</b><div class="slp-controls">'+
        field('renew','재계약 '+pay)+field('sign','계약금·수수료')+field('extra','기간 내 최대 옵션')+'</div></div>'+
        '<div class="slp-card"><b>매각 후 교체 · '+esc(unit)+'</b><div class="slp-controls">'+field('settle','미지급금·정산액')+
        field('second','2년 차 최대 옵션 (104주만)')+field('net','예상 순매각액 (선택)')+field('reserve','다른 자리 이적료 (선택)')+'</div></div></div>'+
        note('1년은 52주예요. 오늘부터 두 선수의 급여가 비교 기간까지 보장될 때만 입력해 주세요. 예상 순매각액은 위 정산액을 빼기 전 금액이에요. 다른 자리 이적료는 예산에서만 빼요.');
      let result='<div class="slp-note" role="status">자료 부족 · '+esc(x.reason||'')+'</div>';
      if(c){
        const min=n=>Math.max(0,n);
        const balance=n=>n==null?'자료 부족 · 현재 예산 확인 필요':(n<0?'초과 ':'여유 ')+cash(Math.abs(n));
        const gap=n=>n===0?'유지와 같아요':'유지보다 '+cash(Math.abs(n))+(n<0?' 적어요':' 많아요');
        result='<div class="slp-grid" role="status"><div class="slp-card"><b>'+c.weeks+'주 · 최소 순매각 수입</b>'+
          even(c,cash)+row('옵션에 따른 손익분기 범위',range(min(c.lo),min(c.hi)))+
          note('매각 전 교체 비용에서 유지 비용을 빼요. 필요한 수입이 음수면 0으로 표시해요.')+
          (c.net==null?'':row('예상액 반영 후 교체 지출',gap(c.base-c.net))+
            note(c.net>c.hi?'옵션을 고려해도 교체가 저렴해요.':c.net<c.lo?'옵션을 고려해도 유지가 저렴해요.':
              c.hi===c.lo?'두 경로의 지출이 같아요.':'옵션에 따라 차이가 달라져요.'))+'</div>'+
          '<div class="slp-card"><b>보장 지출 ~ 최대 지출</b>'+row('유지',range(c.stay,c.stayMax))+
          row('교체 · 정산 포함, 매각 전',range(c.buy,c.high))+purchase(x,ev,cash)+(c.prior?row('유지에 포함한 기존 급여 · '+c.prior+'일',cash(c.oldCost)):'')+
          row('보장 이적료 차감 후',balance(first.head))+(c.reserve==null?'':row('두 자리 이적료 차감 후',balance(c.head)))+
          row('교체 후 '+pay,balance(c.buyRoom))+
          (c.prior?note('만료 시점의 급여 예산은 아직 몰라요.'):row('재계약 후 '+pay,balance(c.stayRoom)))+
          note('매각 수입은 현재 예산에 더하지 않아요. 분할 납부 일정이나 예산 배정률은 알 수 없어요.')+'</div></div>'+roles(x,ev);
      }
      return summary+(keep?'<div class="slp-note" data-slp-terms>기존 '+pay+' '+cash(x.old)+' · 만료 '+esc(date(keep.p.contract))+
        (first?' · 위 후보의 첫해 보장 지출 '+cash(first.fixed):'')+'</div>':'')+form+'<div class="slp-controls">'+apply+'</div>'+result;
    }
    return {render,prepare,eligible};
  })();

  // Keep the counts, minutes, date and source together. Never turn a missing count into zero.
  function observations(d,ev,h=Y){
    const data=[],seen=new Map(),bad=new Set(),enabled=h.scSrcOn(),today=day(d);
    const extra=new Map(),s=d.stats;
    if(s&&d.club&&s.club===d.club&&s.date===today&&(!s.season||s.season===d.season))
      for(const p of list(s.players)){
        const k=iid(p?.id);
        if(k)extra.set(k,extra.has(k)?null:p);
      }
    const add=(p,source,date=today)=>{
      const pid=iid(p?.id),name=clean(p?.name),mine=source==='squad';
      if(!pid||!name||!mine&&!enabled[source])return;
      const club=mine?'our:'+d.club:iid(p.clubId),lg=clean(mine?d.division:p.lg);
      const prior=seen.get(pid);
      if(prior){
        if(prior.name!==name||source===prior.source||prior.source!=='squad'&&
          (prior.club&&club&&prior.club!==club||prior.lg&&lg&&prior.lg!==lg))bad.add(pid);
        return;
      }
      const detail=extra.get(pid);
      const z=(mine?detail?.name===name&&(!detail.pos||detail.pos===p.pos)&&
        (detail.minutes==null||detail.minutes===p.minutes)&&detail.s:source==='world'&&p.st)||{};
      const allowed=h.scGroups(p.pos,p.group).filter(k=>Object.hasOwn(ev.profiles,k));
      if(!allowed.length&&mine&&p.pos){
        const k=h.posName(p.pos);
        if(Object.hasOwn(groups,k))allowed.push(groups[k]);
      }
      const r={pid,name,club,source,lg,date,age:number(p.age,60),season:d.season,group:allowed[0],positions:allowed,
        minutes:number(p.minutes,12000),g:number(p.goals),a:number(p.assists)};
      for(const k of counters.slice(2))r[k]=number(z[k]);
      seen.set(pid,r);data.push(r);
    };
    for(const p of list(d.squad))add(p,'squad');
    let scan='';
    if(enabled.world){
      const meta=h.scWorldMeta(d),date=clean(meta?.date),t=ev.day(date),now=ev.day(today);
      // Legacy scworld has no season. Do not label a prior scan a new-season record.
      const sameSeason=meta?.season?meta.season===d.season:date===today||list(d.recent).some(m=>
        m?.league&&m.comp===d.division&&m.season===d.season&&ev.day(m.date)!=null&&m.date<=date);
      if(t!=null&&now!=null&&t<=now&&now-t<=14&&sameSeason){
        scan=date;
        for(const p of list(h.scWorldRows(d)))add(p,'world',date);
      }
    }
    for(const p of list(d.scouting))add(p,'list');
    for(const p of list(d.scouted))add(p,p?.focus?'focus':'scouted');
    for(const p of list(d.scoutSearch))add(p,'search');
    const rows=data.filter(r=>!bad.has(r.pid));
    return {rows,scan};
  }
  const cohort=(rows,group)=>rows.filter(r=>r.positions.includes(group)).map(r=>r.group===group?r:{...r,group});
  function findCandidate(rows,r,g){
    const p=rows.find(x=>x.pid===r?.key&&x.positions.includes(g));
    if(!p||p.name!==r.name||p.source!==r.source||p.club!==r.clubKey||!p.club||!p.lg||p.lg!==r.league||p.minutes!==r.minutes)return null;
    return {...p,group:g,form:r.form};
  }

  // scobs v2 keeps its 24 legacy columns. Optional column 25 is local extension 1.
  // Store only public, fully observed weighted role ranges, plus eight raw counts and six frozen rates.
  function band(f){
    return f?.coverage===1&&Number.isFinite(f.lo)&&Number.isFinite(f.hi)&&f.lo>=0&&f.lo<=f.hi&&f.hi<=100?
      [Math.round(f.lo*1e5),Math.round(f.hi*1e5)]:null;
  }
  function capture(ctx,x,h=Y){
    const m=ctx.current.m,r=m.all.find(a=>a.key===x.pid),ev=h.mods.evidence;
    if(!r)return x;
    const {rows}=observations(ctx.d,ev,h),g=m.slot.group;
    const target=findCandidate(rows,r,g);
    const sl=[1,band(r.fit),band(r.off)];
    if(target&&target.date===x.date&&x.ageDays===0)
      sl.push(g,target.age,counters.map(k=>target[k]),stats.freeze(stats.forecast(target,cohort(rows,g))));
    return {...x,sl};
  }
  function historyRows(d,ev,book){
    const records=[];
    for(const x of list(book?.rows)){
      if(x.date>day(d)||!x.sl||x.sl[0]!==1||x.sl.length!==7||x.sl[3]!==groups[x.slot])continue;
      const [career,club,season]=JSON.parse(x.owner),[,,,group,age,counts,pred]=x.sl;
      if(career!==d.career||club!==d.club||!season||!x.lg||!x.clubKey||x.ageDays!==0||
        !Array.isArray(counts)||counts.length!==8||!Array.isArray(pred)||pred.length!==6||
        !Object.hasOwn(srcNames,x.source)||x.source==='squad')continue;
      const date=new Date((ev.day(x.date)-x.ageDays)*86400000).toISOString().slice(0,10);
      const rec={pid:x.pid,club:x.clubKey,lg:x.lg,group,season,date,age:number(age,60),
        source:x.source,minutes:x.minutes,form:x.form,top:x.top.includes(x.pid),pred};
      counters.forEach((k,i)=>rec[k]=number(counts[i]));
      records.push(rec);
    }
    return records;
  }
  // An enclosed, narrower report is evidence of precision, never sufficient evidence of improvement.
  function precision(before,after){
    const ok=a=>Array.isArray(a)&&a.length===2&&a.every(n=>number(n,1e7)!=null)&&a[0]<=a[1];
    if(!ok(before)||!ok(after))return ['방향 미상','자료 부족 · 두 시점의 공개 상·하한이 필요해요.'];
    if(after[0]>before[1])return ['확인된 상승','새 하한이 이전 상한을 넘었어요.'];
    if(after[0]>=before[0]&&after[1]<=before[1]&&after[1]-after[0]<before[1]-before[0])
      return ['보고 정밀해짐','이전 범위 안에서 폭이 줄었어요. 실제 상승은 확인되지 않아요.'];
    if(after[1]<before[0])return ['확인된 하락','새 상한이 이전 하한보다 낮아요.'];
    return ['방향 미상','두 범위가 겹치거나 경계가 맞닿아요.'];
  }
  const bandText=a=>a?[...new Set(a.map(z=>(z/1e5).toFixed(1)))].join('–'):'미상';
  function history(ctx,ev){
    if(ctx.journal.issue)return missing(esc(ctx.journal.issue));
    const m=ctx.current.m,rows=ev.review(m,ctx.items),page=Math.min(Math.max(0,Math.ceil(rows.length/5)-1),m.q.logPage||0);
    if(!rows.length)return missing('이 자리와 시즌에 저장한 관찰이 없어요.');
    const cards=rows.slice(page*5,page*5+5).map(({x,now,name,state,days})=>{
      const title=esc(name)+' · '+esc(x.date);
      if(state!=='후속 관찰'||x.ageDays>14||!now)
        return card(title,missing('방향 미상 · '+esc(x.ageDays>14?'당시 기록이 오래됐어요':state)));
      const gap=days+x.ageDays-now.ageDays;
      const broken=ctx.items.some(o=>o.pid===x.pid&&o.date>x.date&&o.date<=day(m.d)&&
        (o.clubKey!==x.clubKey||o.lg!==x.lg||o.source!==x.source));
      if(broken||gap<=0)return card(title,missing('방향 미상 · 같은 구단·리그·출처의 연속 기록이 필요해요.'));
      const body=[x.ip,x.op].map((key,i)=>{
        const old=x.sl?.[i+1],next=band(ev.fit(now.visible,m.roles[key]));
        const [kind,reason]=precision(old,next);
        const good=kind==='확인된 상승';
        return '<div><b>'+esc(m.roles[key]?.[0]||key)+'</b>'+row((i?'수비':'공격')+' 하한·상한',
          '<span class="'+(good?'slp-good':'')+'">'+kind+'</span>')+
          (old&&next&&!reason.startsWith('자료 부족')?'<span>'+bandText(old)+' → '+bandText(next)+'</span>':'')+note(reason)+'</div>';
      }).join('');
      return card(title,note('관측 간격 '+gap+'일 · '+esc(srcNames[x.source]||''))+body);
    });
    return note('일지의 현재 쪽을 당시 두 역할로 다시 계산해요. 범위가 좁아진 것만으로 성장했다고 판단하지 않아요.')+grid(cards);
  }

  function miniTrend(f,series){
    if(!series?.length)return '';
    const latest=series.at(-1),value=n=>metric(n,f.rate),last=series.length-1;
    const max=f.rate?1:Math.max(...series.flatMap(r=>[r.mean,r.actual]))||1;
    const x=i=>last?8+284*i/last:150,y=n=>64-54*n/max;
    const line=(field,pred)=>{
      const pts=series.map((r,i)=>x(i).toFixed(2)+','+y(r[field]).toFixed(2)).join(' ');
      const ink=pred?'var(--yg-key)':'var(--yg-ink)';
      return '<g fill="'+ink+'">'+(last?'<polyline fill="none" stroke="'+ink+'" stroke-width="2.4" '+(pred?'stroke-dasharray="6 4" ':'')+'points="'+pts+'"/>':'')+
        series.map((r,i)=>pred?'<circle cx="'+x(i)+'" cy="'+y(r.mean)+'" r="4.5"/>':'<rect x="'+(x(i)-3)+'" y="'+(y(r.actual)-3)+'" width="6" height="6" stroke="var(--yg-paper)"/>').join('')+'</g>';
    };
    const label=series.map(r=>r.date+' '+r.n+'명 · 예측 '+value(r.mean)+' · 실제 '+value(r.actual)).join(' / ');
    return '<div class="slp-trend slp-viz"><div class="slp-row"><b>검증일별 평균</b><span>최근 '+latest.n+'명</span></div>'+
      '<svg viewBox="0 0 300 72" role="img" aria-label="'+esc(label)+'"><title>'+esc(label)+'</title>'+
      '<path d="M6 10H294 M6 37H294 M6 64H294" stroke="var(--yg-rule)" fill="none"/>'+line('mean',true)+line('actual',false)+'</svg>'+
      '<div class="slp-row">'+(last?'<span>'+series[0].date+'</span>':'')+'<span>'+latest.date+'</span></div>'+
      '<div class="slp-row"><b><i class="slp-dash"></i>예측 '+value(latest.mean)+'</b><b><i class="slp-solid"></i>실제 '+value(latest.actual)+'</b></div></div>';
  }
  function rateCard(f,v,lab){
    const amount=x=>metric(x,f.rate), range=amount(f.lo)+' – '+amount(f.hi);
    const max=f.rate?1:Math.max(f.raw,f.prior,f.hi,f.mean)*1.08;
    const pct=x=>(100*x/max).toFixed(3)+'%';
    const axis='<div class="slp-axis" aria-hidden="true"><i style="left:'+pct(f.lo)+';width:'+pct(f.hi-f.lo)+'"></i>'+
      '<s style="left:'+pct(f.prior)+'"></s><b style="left:'+pct(f.mean)+'"></b></div>';
    const summary='<div class="slp-num">'+amount(f.mean)+'</div>'+axis+'<div>90% 구간 '+range+'</div>'+
      row('직전 기록',amount(f.raw))+row('비교군 평균 · '+f.n+'명',amount(f.prior))+
      note('표본 '+f.exposure.toLocaleString('ko-KR')+(f.rate?'회 시도':'분 출전'));
    const result=v.pass?'<b class="slp-good">✓ 비교에 사용</b>':'<b>검증 보류</b>';
    const error=(n)=>n==null?'—':f.rate?(100*n).toFixed(2)+'%p':n.toFixed(3);
    const scores=(key,t,rank=false)=>row(t+' '+v[key].n+'건',v[key].n?
      (rank?[v[key].mae,v[key].base].map(z=>z.toFixed(3)).join(' / '):error(v[key].mae)+' / '+error(v[key].base)):'미확인');
    return card(esc(f.label)+(f.rate?'':' / 90분'),summary+result+
      note('대조 '+v.n+' / '+v.total+'건 · 미확인 '+v.miss+'건 · '+v.periods+'시즌')+
      miniTrend(f,v.series)+(lab?details('오차와 검증 표본',note('평균 절대오차 · 모형 / 직전 기여 유지')+
        row('전체 '+v.players+'명',error(v.mae)+' / '+error(v.base))+
        scores('first','첫 관찰')+scores('short','450분 미만')+scores('young','21세 이하')+scores('top','저장 당시 상위 5명')+
        note('상대 순위 오차 · 모형 / 직전 경기 지수순')+scores('rank','순위 대조',true)+note('기간 중복 제외 '+v.overlap+'건')):''));
  }
  function contribution(p,rows,history,horizon,lab){
    if(!p||!p.group||!p.lg||!p.club||!(p.minutes>0))return missing('선수 ID와 소속·리그·포지션·출전 분을 확인해 주세요.');
    const forecasts=stats.forecast(p,cohort(rows,p.group));
    const check=stats.validate(p,history,horizon);
    const visible=forecasts.filter(f=>lab||check[f.k]?.pass);
    const title='<div class="slp-row"><b>'+esc(p.name)+' · '+esc(p.group)+'</b><span>'+esc(p.lg)+' · '+esc(p.date)+' · '+esc(srcNames[p.source])+'</span></div>';
    const empty=forecasts.length?'아직 검증을 통과한 지표가 없어요. 데이터랩 › 선수에서 확인할 수 있어요.':
      '같은 리그·포지션에서 450분 이상 뛴 동료 8명과 지표별 기록이 필요해요.';
    return title+(visible.length?grid(visible.map(f=>rateCard(f,check[f.k],lab))):missing(empty))+
      (lab&&visible.length<6?note('보류한 항목 '+(6-visible.length)+'개 · 사건 수나 시도 수, 비교군 또는 평균의 변동이 부족해요.'):'');
  }
  const method=()=>details('기여율과 검증 기준',
    '<p>막대는 90% 구간, 점은 추정치, 세로선은 비교군 평균이에요. 지표마다 눈금이 달라요.</p>'+
    '<p>실제 수행 역할을 확인할 수 없어 소속 리그와 포지션으로 묶어요. 골·도움·키패스·가로채기는 90분당 횟수, 태클과 공중볼은 15회 이상 시도했을 때의 성공률이에요. 대회별 출전 내역과 앞으로 뛸 시간은 알 수 없어요.</p>'+
    '<p>포아송 모형에 비교군 평균 900분, 이항 모형에 30회분의 가중치를 더해 짧은 관찰의 영향을 줄여요. 90% 구간은 출전했을 때 기여율의 불확실성이에요.</p>'+
    '<p>영입 분석실에서 일지에 직접 저장한 후보를 90일 또는 180일 뒤 같은 출처에서 다시 저장해 주세요. 전체 선수는 당일 훑기와 당일 저장이 모두 필요해요. 소속·리그·시즌이 바뀌었거나 90분을 더 뛰지 못한 기간은 제외해요.</p>'+
    '<p>검증 8건·4명 이상, 두 시즌 이상에서 시즌별 3건 이상을 확인하고 직전 기록 유지보다 오차가 작아야 비교에 써요. 추적률이 3분의 2에 못 미치거나 집단별 오차나 순위 오차가 기준을 넘으면 보류해요.</p>');
  function pathReport(p,hist){
    const why='경로 자료 부족 · 같은 시기 두 시즌의 이적·잔류와 이후 검증 기록이 필요해요.';
    if(!p||!p.age||!(p.minutes>=900))return missing('경로 자료 부족 · 나이와 900분 이상의 관측이 필요해요.');
    const a=stats.routeCounts(p,hist),paths=stats.routes(p,hist);
    return '<div><b>이적 경로와 성장 · '+esc(p.name)+'</b>'+
      note('비슷한 이적 '+a.movers+'명 · 잔류 '+a.stayers+'명 · 추적 실패 '+a.miss+'명 · 비교 불가 '+a.unused+'명')+'</div>'+
      (paths.length?grid(paths.map(z=>card(esc(p.lg)+' → '+esc(z.to)+' · '+esc(z.label)+'/90',
        row('잔류 '+z.stayers+'명',metric(z.stay)+' ('+metric(z.lo)+'–'+metric(z.hi)+')')+
        row('이적 '+z.movers+'명',metric(z.move)+' ('+metric(z.mlo)+'–'+metric(z.mhi)+')')+
        note('후속 대조 '+z.checked+'명 · 구간 안 '+z.hits+'명 · 평균 절대오차 '+metric(z.mae)+
          ' · 직전 유지 '+metric(z.base)+' · 잔류 평균 적용 '+metric(z.peer))))):missing(why));
  }
  function research(kind,d,ev,m,params,data,book){
    const lab=kind==='lab',horizon=params.horizon==='180'?180:90;
    const hist=historyRows(d,ev,book),rows=data.rows;
    const saved=new Map(hist.map(a=>[a.pid,a.group]));
    const select=lab?rows.filter(p=>p.source==='squad'||saved.has(p.pid)).sort((a,b)=>Number(saved.has(b.pid))-Number(saved.has(a.pid))||
      Number(b.name===Y.state.labWho)-Number(a.name===Y.state.labWho)||(b.minutes||0)-(a.minutes||0)):[];
    let picked=select.find(r=>r.pid===params.pid)||select[0];
    if(picked&&picked.positions.includes(saved.get(picked.pid)))picked={...picked,group:saved.get(picked.pid)};
    const controls='<div class="slp-controls">'+(lab&&picked?
      '<label>선수단과 일지 후보<select name="pid">'+select.map(r=>option(r.pid,r.name+' · '+r.lg+' · '+srcNames[r.source],picked.pid)).join('')+'</select></label>':'')+
      '<label>다음 관측까지<select name="horizon">'+[90,180].map(n=>option(n,n+'일',horizon)).join('')+'</select></label>'+
      action(kind,lab?'기여율과 오차 확인':'다시 대조')+'</div>';
    const tip=book.issue?missing(esc(book.issue)):book.temporary?note('이 창에 임시로 기록한 관찰만 사용해요.'):'';
    const scan=data.scan?'전체 선수 관측 '+esc(data.scan):'전체 선수 출처와 이번 시즌의 당일 훑기 자료를 확인해 주세요.';
    if(book.rows.some(x=>x.date>day(d)))return missing('기준일 이후 일지가 있어요. 날짜를 되돌린 상태에서 검증과 경로 연결을 멈춰요.');
    if(lab)return controls+tip+note(scan+' · 일지의 기간별 관측 '+hist.length+'건 · 출전 기회는 따로 봐요.')+
      (picked?.source==='squad'?note('우리 선수는 기여율만 추정해요. 기간별 오차는 일지에 저장한 외부 후보를 골라 확인해 주세요.'):'')+
      (picked?contribution(picked,rows,hist,horizon,true):missing('선수단이나 저장한 후보의 현재 관측이 없어요.'))+method();
    if(!m?.board?.length)return missing('비교할 후보를 먼저 골라 주세요.');
    return controls+tip+note('검증을 통과한 지표만 보여 드려요. '+scan)+
      m.board.map(r=>{
        const p=findCandidate(rows,r,m.slot.group);
        return '<div class="slp-person slp-pair"><div>'+(p?contribution(p,rows,hist,horizon,false):
          missing(esc(r.name)+' · 최근 소속과 포지션, 같은 출처 기록을 확인해 주세요.'))+'</div><div>'+pathReport(p,hist)+'</div></div>';
      }).join('')+details('경로를 대조하는 방법',
      '<p>인접 시즌의 335~395일 간격 관찰에서 나이 ±2세·같은 포지션·출전 분 0.5~2배인 선수끼리 비교해요. 같은 팀의 승격은 이적으로 세지 않아요. 두 시점 모두 900분 이상이어야 해요.</p>'+
      '<p>이적과 잔류가 각각 3명 이상인 과거 자료에서 이후 이적 3명 이상을 검증해요. 직전 기여 유지와 잔류 평균 적용보다 오차가 작고, 실제 결과의 절반 이상이 구간 안에 들어야 해요. 괄호 안은 관측 변화의 10~90 백분위를 보정한 범위예요. 이적만의 효과로 단정할 수 없어요.</p>')+method();
  }

  const css=`
#main section.slp{--yg-ink:var(--ink);--yg-paper:var(--panel);--yg-inset:var(--soft);--yg-sub:var(--muted);--yg-rule:var(--line);--yg-border:var(--line);--yg-key:var(--acc-t,var(--acc));--yg-warn:var(--warn,var(--acc));--yg-good:var(--good,var(--acc));font-size:max(13px,1em)}
#main section[data-slp].slp{display:grid;gap:.9em;padding:1em;margin:.7em 0;min-width:0;max-width:100%;line-height:1.55;text-align:left;color:var(--yg-ink);background:var(--yg-paper);border:1px solid var(--yg-rule);border-radius:var(--yg-r);container-type:inline-size;overflow-wrap:anywhere}
#main .slp :is(div,span,b,label,summary,details){min-width:0;max-width:100%;white-space:normal;overflow-wrap:anywhere}
#main .slp .slp-row,#main .slp .slp-controls{display:flex;flex-wrap:wrap;align-items:center;gap:.55em 1em;justify-content:space-between}
#main .slp .slp-controls{justify-content:flex-start;align-items:end}
#main .slp label{display:grid;gap:.25em;text-align:left;font-size:inherit;color:var(--yg-ink)}
#main .slp .slp-head{font-size:1.14em;font-weight:800;color:var(--yg-ink)}
#main .slp .slp-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,18em),1fr));gap:.8em;align-items:start}
#main .slp .slp-pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:1em;align-items:start}
#main .slp .slp-pair>div{display:grid;gap:.75em}
#main .slp .slp-viz{display:grid;gap:.38em;font-size:max(14px,.94em);line-height:1.45;font-variant-numeric:tabular-nums;padding:.68em .8em;background:var(--yg-paper);border:1px solid var(--yg-rule);border-radius:var(--yg-r);width:min(100%,38em);box-sizing:border-box}
#main .slp .slp-trend{width:min(100%,25em)}
#main .slp .slp-trend svg{width:100%;height:auto;max-height:6em;display:block}
#main .slp .slp-viz .slp-row{gap:.2em .7em}
#main .slp :is(.slp-dash,.slp-solid){display:inline-block;width:1.3em;vertical-align:middle;margin-inline-end:.35em;border-top:3px dashed var(--yg-key)}
#main .slp .slp-solid{border-top:3px solid var(--yg-ink)}
#main .slp .slp-stripcost{position:relative;display:flex;height:.96em;background:var(--yg-rule);border-radius:.18em;margin:.45em 3px}
#main .slp .slp-stripcost>i{display:block;flex:none;box-sizing:border-box}
#main .slp .slp-stack .slp-stripcost>i+i:not(.slp-vmark){box-shadow:inset 2px 0 var(--yg-paper)}
#main .slp .slp-stack .slp-v1{background-image:repeating-linear-gradient(120deg,transparent 0 3px,color-mix(in srgb,var(--yg-paper) 45%,transparent) 3px 5px)}
#main .slp .slp-keys{display:flex;flex-wrap:wrap;gap:.18em .9em}
#main .slp .slp-keys i{display:inline-block;width:.74em;height:.74em;border-radius:2px;margin-inline-end:.36em}
#main .slp .slp-v0{background:var(--yg-key)}
#main .slp .slp-v1{background:var(--yg-good)}
#main .slp .slp-v2{background:var(--yg-warn)}
#main .slp .slp-vmark{position:absolute;inset-block:-.32em;width:3px;transform:translateX(-50%);background:var(--yg-ink);box-shadow:0 0 0 1px var(--yg-paper)}
#main .slp .slp-optional{position:absolute;inset-block:0;background:repeating-linear-gradient(-45deg,transparent 0 4px,var(--yg-ink) 4px 6px);opacity:.6}
#main .slp .slp-axis{position:relative;height:.52em;margin:.25em 0;background:var(--yg-rule);border-radius:.3em}
#main .slp .slp-axis>i{position:absolute;top:0;height:100%;background:var(--yg-key);border-radius:.3em}
#main .slp .slp-axis>b{position:absolute;top:50%;transform:translate(-50%,-50%);width:.9em;height:.9em;background:var(--yg-ink);border:.12em solid var(--yg-paper);border-radius:50%}
#main .slp .slp-axis>s{position:absolute;top:-.2em;height:.92em;border-inline-start:2px dashed var(--yg-ink)}
#main .slp .slp-grid>.slp-card:only-child{width:min(100%,40em)}
#main .slp .slp-person .slp-grid>.slp-card:only-child{width:100%}
@container(max-width:48em){#main .slp .slp-pair{grid-template-columns:minmax(0,1fr)}}
#main .slp .slp-card,#main .slp .slp-person{display:grid;gap:.65em;padding:.85em;background:var(--yg-inset);border:1px solid var(--yg-rule);border-radius:var(--yg-r)}
#main .slp .slp-person{background:var(--yg-paper);border-inline-start:.22em solid var(--yg-key)}
#main .slp .slp-note{font-size:.94em;line-height:1.55;color:var(--yg-sub)}
#main .slp .slp-num{font-family:var(--yg-num);font-size:1.65em;font-weight:bold;line-height:1.2}
#main .slp :is(.slp-good,.slp-warn){font-weight:700;color:var(--yg-ink)}
#main .slp .slp-warn{border-inline-start:3px solid var(--yg-warn);padding-inline-start:.5em}
#main .slp .slp-good{border-inline-start:3px solid var(--yg-good);padding-inline-start:.5em}
#main .slp :is(input:not([type=hidden]),button,select){font:inherit;box-sizing:border-box;min-height:2.35em;min-width:0;max-width:100%;width:auto;height:auto;white-space:normal;padding:.32em .68em;border-radius:var(--yg-r);border:1px solid var(--yg-rule);color:var(--yg-ink);background:var(--yg-paper)}
#main .slp :is(select,input:not([type=hidden])){width:100%;max-width:min(100%,27em)}
#main .slp label:has(input){flex:1 1 10em}
#main .slp button{cursor:pointer;font-weight:bold;border-color:var(--yg-key)}
#main .slp button[data-slp-run]{background:var(--yg-key);color:var(--yg-paper)}
#main .slp button:hover{text-decoration:underline}
#main .slp summary{font-weight:700;cursor:pointer;padding:.38em 0}
#main .slp details[open]>summary{margin-bottom:.45em;border-bottom:1px solid var(--yg-rule)}
#main .slp :focus-visible{outline:2px solid var(--yg-key);outline-offset:2px}
#main .slp [hidden]{display:none!important}
#main section.slp[data-slp]{scroll-margin-block-start:4rem}
#main #view-lab section.slp[data-slp=lab]{max-width:min(100%,76rem)}
#main section.slp[data-slp=history]:not(:has(.slp-grid,.slp-card,details)){max-width:min(100%,25rem)}
`;
  const titles={lab:'다음 기간 기여 · 검증',tactic:'한 명이 빠지면 · 전술별 동시 배치',history:'하한 변화 · 보고 정밀도와 상승',
    deal:'재계약과 교체 · 순매각 손익분기',compare:'검증된 기여 · 이적 경로와 성장'};
  const recent=new Map(),session=new Map();
  let scope='';
  function blocked(d){
    const m=d?.liveMatch?.match;
    return !d||Y.matchOn()||!!(m&&!m.done&&(m.live!==false||m.period||m.minute)&&!/^FullTime$/i.test(String(m.period||'')))||
      !!d.liveMatch?.scores?.some(x=>x&&x.mine&&x.live&&!x.done)||document.body.classList.contains('hts-on');
  }
  function valid(root,d){
    if(!root?.isConnected||Y.state.data!==d||blocked(d))return false;
    const k=root.dataset.slp,s=Y.state;
    if(k==='lab')return s.view==='lab'&&s.labTab==='player';
    if(k==='tactic')return s.view==='tactic';
    return s.view==='scout'&&s.scTab==='evidence';
  }
  function read(root){
    return Object.fromEntries([...root.querySelectorAll('input[name],select[name]')].map(n=>[n.name,n.value]));
  }
  function draw(root,d,params){
    if(!valid(root,d))return;
    const ev=Y.mods.evidence,k=root.dataset.slp;
    if(scope!==stamp(d)){scope=stamp(d);recent.clear();session.clear();}
    const m=ev.slCost(),ctx=ev.slFrame();
    const id=k==='deal'&&m?ev.dealKey(m):k;
    if(!params)params=session.get(id)||{};
    const report=s=>{
      root.classList.add('slp');
      root.innerHTML='<div class="slp-row"><strong class="slp-head">'+titles[k]+'</strong><button type="button" data-slp-close>접기</button></div>'+s;
      session.set(id,read(root));
      if(session.size>20)session.delete(session.keys().next().value);
    };
    if(Y.state.noClub||ev.yeLocked(d)||!d.season)return report(missing('현재 구단과 커리어·시즌·날짜가 필요해요.'));
    if(!['lab','tactic'].includes(k)&&!ctx)return report(missing('분석실에서 선수를 다시 선택해 주세요.'));
    let inputs,render;
    if(k==='tactic'){
      inputs=tactic.signature(d,ev);
      render=()=>tactic.render(d,ev,params);
    }else if(k==='deal'){
      inputs=[m?.k,m?.I,m?.O,m?.r?.key,m?.r?.clubKey,m?.r?.price,m?.r?.fit,m?.r?.off,m?.r?.ageDays,m?.r?.sideCheck,m&&ev.draft(m),
        list(d.squad).map(p=>p&&[p.id,p.name,p.pos,p.group,p.wage,p.wageText,p.contract,p.loanedIn,p.mine,p.keeper,p.attrs,p.arng]),
        d.market?.transferBudgetRaw,d.market?.wageLeftRaw,d.market?.transferBudget,d.market?.wageLeft,d.market?.wageBudget,d.market?.wages,d.market?.moneyRate];
      render=()=>deal.render(d,ev,params);
    }else if(k==='history'){
      inputs=[ctx.journal.issue,m.k,m.q.logPage,ctx.items,m.all.filter(r=>ctx.items.some(t=>t.pid===r.key)).map(r=>[r.key,r.name,r.clubKey,r.league,r.source,r.ageDays,r.minutes,r.visible]),m.squad.map(p=>p.id)];
      render=()=>history(ctx,ev);
    }else{
      const data=observations(d,ev),book=ev.journalRead(d);
      inputs=[data,book.rows,book.issue,book.temporary,Y.state.labWho,m?.board?.map(r=>[r.key,r.name,r.source,r.clubKey,r.league,r.minutes]),m?.slot?.group];
      render=()=>research(k,d,ev,m,params,data,book);
    }
    const signature=JSON.stringify([scope,params,inputs]),entry=recent.get(k);
    const hit=entry?.signature===signature;
    const html=hit?entry.html:render();
    if(!valid(root,d)||scope!==stamp(d))return;
    recent.set(k,{signature,html});
    root.dataset.cached=hit?'1':'0';report(html);
  }
  function run(root,d,params){
    try{draw(root,d,params);}
    catch(err){
      if(valid(root,d))root.innerHTML=missing('선수 기록의 형식을 확인해 주세요.')+'<button type="button" data-slp-open>다시 열기</button>';
      Y.diag?.('slplayer',err);
    }
  }
  function open(entry,restore=false){
    const original=entry.closest('[data-slp]'),d=Y.state.data;
    const tacticCard=original?.dataset.slp==='tactic';
    // Resolve the current card again after *each* lazy load. A close supersedes a pending open.
    const target=()=>tacticCard ? Y.mods.tactic?.slp?.absenceTarget?.()?.closest('[data-slp]') : original;
    if(!valid(target(),d))return;
    const token=stamp(d);
    const ready=()=>{
      const root=target(),now=Y.state.data;
      if(!valid(root,now)||token!==stamp(now)||(!tacticCard&&now!==d))return;
      run(root,now,entry.dataset.keep?{keep:entry.dataset.keep}:null);
      if(!restore)root.scrollIntoView({block:'start'});
    };
    if(Y.mods.evidence)ready();else Y.loadMod('evidence',ready,()=>{
      const b=target()?.querySelector('[data-slp-open]');if(b)b.textContent='공개 자료 다시 열기';
    });
  }
  function events(e){
    const d=Y.state.data;
    if(e.type!=='click'&&!e.target.closest?.('.slp,[data-ye^="money."]'))return;
    const edit=e.type==='input'&&e.target.matches?.('[data-ye^="money."]');
    const root=edit?document.querySelector('.slp[data-slp="deal"]'):e.target.closest?.('section.slp[data-slp]');
    if(!root||!valid(root,d))return;
    const k=root.dataset.slp;
    if(e.type==='click'){
      if(e.target.closest('[data-slp-close]')){
        root.outerHTML=Y.slp(k,titles[k]);
      }else if(e.target.closest('[data-slp-run]'))run(root,d,read(root));
      return;
    }
    if(scope!==stamp(d))return;
    const m=k==='deal'?Y.mods.evidence.slCost():null;
    session.set(m?Y.mods.evidence.dealKey(m):k,read(root));
    if(k==='deal'){
      const old=root.querySelector('[role=status]');
      if(edit||e.target.name==='keep')for(const a of root.querySelectorAll('[data-slp-terms],details'))a.hidden=true;
      if(old){old.className='slp-note';old.textContent='조건이 바뀌었어요. 손익분기를 다시 계산해 주세요.';}
    }else if(e.type==='change'){
      const c=root.querySelector('.slp-controls');
      if(c){
        for(let p=c.nextElementSibling;p;p=p.nextElementSibling)p.hidden=true;
        c.insertAdjacentHTML('afterend',note('선택을 바꿨어요. 위 버튼으로 다시 계산해 주세요.'));
      }
    }
  }
  if(Y){
    if(!document.getElementById('slp-css')){
      const s=document.createElement('style');s.id='slp-css';s.textContent=css+tactic.css;document.head.appendChild(s);
    }
    for(const t of ['click','change','input'])document.addEventListener(t,events);
  }
  return {stats,tactic,deal,open,precision,historyRows,observations,capture,band,findCandidate,cohort};
});
