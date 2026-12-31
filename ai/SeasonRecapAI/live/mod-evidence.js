/* Yagobi | 영입 근거 Scout Studio v3 | local scouting observations */
(function (root, make) {
  'use strict';
  const api = make(root && root.YG);
  if (typeof module === 'object' && module.exports) module.exports = {...api,opposition:require('./mod-oppflow.js').opposition};
  else { root.YG.mods.evidence = api; api.install(); }
})(typeof window === 'object' ? window : null, function (Y) {
  'use strict';
  const profiles = {
    GK:{rating:35,svp:65}, CB:{rating:20,aer:25,tkp:15,int:25,prog:15},
    FB:{rating:15,tkp:20,pwon:15,prog:25,kp:25}, DM:{rating:15,tkp:20,int:25,pwon:20,prog:20},
    CM:{rating:15,kp:25,prog:25,pwon:20,a:15}, AM:{rating:15,kp:30,prog:15,g:15,a:25},
    W:{rating:15,kp:25,prog:15,g:25,a:20}, ST:{rating:15,g:45,a:15,kp:25}
  };
  const labels={rating:'평점',aer:'공중볼 성공률',tkp:'태클 성공률',svp:'선방률',int:'가로채기/90',pwon:'소유권 회복/90',prog:'전진 패스/90',kp:'키패스/90',g:'골/90',a:'도움/90'};
  const fallback={ST:'n_chf',LW:'n_wgip',RW:'n_if',CAM:'n_fr',CM:'n_b2b',CDM:'n_dlp',LB:'n_fbip',RB:'n_wbip',CB:'n_bpcb',GK:'n_skp'};
  const sourceName={list:'영입 명단',search:'검색',scouted:'보고',focus:'집중',world:'전체 선수'};
  const attrKeys=('Acceleration AerialReach Aggression Agility Anticipation Balance Bravery CommandOfArea Communication Composure Concentration Crossing Decisions Dribbling Finishing FirstTouch Flair Handling Heading JumpingReach Kicking LongShots Marking Movement OneOnOnes Pace Passing Positioning Reflexes RushingOut Stamina Strength Tackling Teamwork Technique Throwing Vision WorkRate').split(' ');
  const finite=(v,min=0,max=1e7)=>Number.isFinite(v)&&v>=min&&v<=max?v:null;
  const count=(v,max=1e6)=>Number.isInteger(v)?finite(v,0,max):null;
  const str=x=>typeof x==='string'?x.trim().slice(0,120):'';
  const esc=x=>String(x==null?'':x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const id=v=>(typeof v==='string'||Number.isSafeInteger(v))&&/^[1-9]\d{0,18}$/.test(String(v))?'i'+v:'';
  const round=x=>Math.round(x*10)/10;
  // Check currency, sign and payment period before calling the app's permissive number reader.
  const numeral=String.raw`(?:\d{1,3}(?:,\d{3})+(?:\.\d+)?|\d+(?:[.,]\d+)?)`;
  const western=new RegExp('^([£€$₩])('+numeral+')([KMB]?)$','i');
  const korean=new RegExp('^₩?(?:('+numeral+')억)?(?:('+numeral+')만)?(?:('+numeral+')천)?(?:('+numeral+'))?원?$');
  function money(v){
    const s=str(v).replace(/\s/g,''), w=s.match(western), kr=!w&&s.match(korean);
    if(!w&&(!kr||!/[억만천원₩]/.test(s)||!/\d/.test(s)))return null;
    const unit=w?w[1]:'₩';
    let n;
    if(Y)n=Y.parseMoney(s);
    else {
      // CommonJS harness only. The browser always uses parseMoney.
      const val=x=>!x?0:Number(x.includes('.')||/^\d{1,3}(,\d{3})+$/.test(x)?x.replace(/,/g,''):x.replace(',','.'));
      n=w?val(w[2])*({K:1e3,M:1e6,B:1e9}[w[3].toUpperCase()]||1):
        val(kr[1])*1e8+val(kr[2])*1e4+val(kr[3])*1e3+val(kr[4]);
      if(!n&&/[억만천]/.test(s))return null;
    }
    return finite(n,0,1e15)!=null?{unit,n}:null;
  }
  function transferBudget(m){
    if(m.transferBudgetRaw==null)return money(m.transferBudget);
    const s=str(m.transferBudget),u=s.match(/[£€$₩]/g)||[],n=finite(m.transferBudgetRaw,0,1e15);
    if(n==null||u.length>1||/[-−/]|주급|일급|연봉/.test(s))return null;
    const unit=u[0]||(/[억만천원]/.test(s)?'₩':'');
    const amount=unit==='₩'?Math.round(n*contractRate(m)):n;
    return unit&&finite(amount,0,1e15)!=null?{unit,n:amount}:null;
  }
  function attrs(p) {
    const out=Object.create(null);
    for(const k of attrKeys){
      const r=p.arng&&p.arng[k];
      if(r!=null){
        if(Array.isArray(r)&&r.length===2&&count(r[0],20)>0&&count(r[1],20)>=r[0])out[k]=[r[0],r[1]];
      }else {const v=p.attrs&&p.attrs[k];if(count(v,20)>0)out[k]=[v,v];}
    }
    return out;
  }
  function fit(a,role){
    if(!role||!a)return null;
    let lo=0,hi=0,n=0,full=0,missing=[];
    for(const [keys,w] of [[role[3],2],[role[4],1]]){
      for(const k of keys){
        full+=w;
        if(!a[k]){missing.push(k);continue;}
        n+=w;lo+=w*(a[k][0]-1);hi+=w*(a[k][1]-1);
      }
    }
    if(!full||n/full<0.7)return null;
    return {lo:100*lo/(19*n),hi:100*hi/(19*n),coverage:n/full,missing};
  }
  // The standalone v1 API keeps its original default. All B1v2 observations use the app threshold below.
  function metrics(p,world,minTries=Y?15:20){
    const m=count(p.minutes,12000),s=(world&&p.st)||{};
    const per=v=>m>=450&&count(v)!=null?v*90/m:null;
    const ratio=(v,n)=>count(n)>=minTries&&count(v)!=null&&v<=n?100*v/n:null;
    return {rating:finite(p.rating,1,10),g:per(p.goals),a:per(p.assists),
      aer:ratio(s.hdc,s.hda),tkp:ratio(s.tkc,s.tka),svp:count(s.sv)>=minTries?finite(s.svp,1.01,100):null,
      int:per(s.int),prog:per(s.prog),kp:per(s.kp),pwon:per(s.pwon)};
  }
  // Take one observation per player. Never graft statistics from another screen onto its minutes.
  function project({d,list,world,worldAge,enabled,slot,role,opposite,sides,groups,makeList,months,prices}){
    const by=new Map(),conflict=new Set(),own=new Set((d.squad||[]).map(x=>id(x.id)));
    function add(p,source){
      if(!p||!enabled[source])return;
      const k=id(p.id); if(!k||!str(p.name))return;
      const old=by.get(k), club=id(p.clubId);
      if(old&&(str(old.p.name)!==str(p.name)||(old.club&&club&&old.club!==club))){
        conflict.add(k);return;
      }
      if(!old)by.set(k,{p,source,club,src:{[source]:1}});
      else {old.src[source]=1;if(!old.club)old.club=club;}
    }
    if(Number.isInteger(worldAge)&&worldAge>=0&&worldAge<=30)(world||[]).forEach(p=>add(p,'world'));
    (d.scouting||[]).forEach(p=>add(p,'list'));
    (d.scouted||[]).forEach(p=>add(p,p&&p.focus?'focus':'scouted'));
    (d.scoutSearch||[]).forEach(p=>add(p,'search'));
    if(makeList) list=makeList(by,own);
    const starters=(slot.st||[]).map(p=>id(p.id)).filter(Boolean);
    const anchors=(d.squad||[]).filter(p=>starters.includes(id(p.id))).map(p=>fit(attrs(p),role)).filter(f=>f&&f.coverage===1);
    const anchor=anchors.length?Math.max(...anchors.map(f=>f.hi)):null;
    const rows=[],used=new Set(),budget=transferBudget(d.market||{});
    let skipped=0;
    for(const x of list||[]){
      if(!x||x.mine||x.moved||x.agreed||x.old||x.sticky||!Array.isArray(x.groups)||!x.groups.includes(slot.group))continue;
      const k=x.key,entry=by.get(k);
      if(!entry||own.has(k)||conflict.has(k)||used.has(k)||!x.src||!x.src[entry.source]){skipped++;continue;}
      const {p,source}=entry;
      if(!groups(p.pos,p.group).includes(slot.group)){skipped++;continue;}
      used.add(k);
      const side=/^(L|R)(B|W)$/.test(slot.k)?slot.k[0]:'',pos=sides(p.pos||'');
      const [min,max]=prices&&prices.get(p)||[p.valueMin,p.valueMax];
      const low=money(min),high=money(max);
      const price=low&&high&&low.unit===high.unit&&high.n>=low.n&&low.n>0?{unit:low.unit,lo:low.n,hi:high.n}:null;
      const rawPrice=[str(min),str(max)].filter(Boolean).join(' ~ ');
      const a=attrs(p);
      rows.push({key:k,clubKey:id(p.clubId),name:str(p.name),club:str(p.club),age:count(p.age,60)||null,league:str(p.lg),source,
        ageDays:source==='world'?worldAge:0,minutes:count(p.minutes,12000),price,rawPrice,
        sideCheck:!!(side&&!pos.includes(side)),injured:!!(p.inj||p.injured||finite(p.injDays)>0),
        blocked:/매각\s*불가|판매\s*불가|not\s*for\s*sale/i.test(rawPrice),
        months:months?months(d,p.contract):null,fit:fit(a,role),off:fit(a,opposite),visible:a,stats:metrics(p,source==='world',15),
        tries:source==='world'&&p.st?{aer:count(p.st.hda),tkp:count(p.st.tka),svp:count(p.st.sv)}:{}});
    }
    return {rows,anchor,skipped,budget,group:slot.group};
  }
  function percentile(sorted,v){
    function bound(right){let l=0,r=sorted.length;while(l<r){const m=(l+r)>>1;if(sorted[m]<v||(right&&sorted[m]===v))l=m+1;else r=m;}return l;}
    return (bound(false)+bound(true))*50/sorted.length;
  }
  const scoreCache=new Map();
  let scoreOwner='';
  function scoreRows(rows,group,weights,d){
    const owner=d?JSON.stringify([d.careerRaw,d.career,d.club,d.season,d.division,d.gameDate]):'';
    if(owner!==scoreOwner){scoreCache.clear();scoreOwner=owner;}
    // Keep one public-stat vector per group. Same-day edits and changed observations invalidate it.
    const stamp=d&&JSON.stringify([weights,rows.map(r=>[r.key,r.league,r.minutes,r.ageDays,r.stats,r.tries])]);
    const hit=scoreCache.get(group);
    if(hit&&hit.stamp===stamp)return hit.out;
    const buckets=new Map();
    for(const r of rows){
      if(!r.league||!(r.minutes>=450)||r.ageDays>14)continue;
      if(!buckets.has(r.league))buckets.set(r.league,{n:0,values:{}});
      const b=buckets.get(r.league);b.n++;
      for(const k of Object.keys(weights))if(r.stats[k]!=null)(b.values[k]||(b.values[k]=[])).push(r.stats[k]);
    }
    for(const b of buckets.values())for(const ar of Object.values(b.values))ar.sort((a,b)=>a-b);
    const out=rows.map(r=>{
      const b=buckets.get(r.league),parts=[];
      let w=0,avg=0;
      if(b&&r.minutes>=450&&r.ageDays<=14)for(const [k,weight] of Object.entries(weights)){
        const values=b.values[k],v=r.stats[k];if(v==null||!values||values.length<8)continue;
        const pct=percentile(values,v);parts.push({k,v,pct,n:values.length,weight,tries:r.tries&&r.tries[k]});w+=weight;avg+=pct*weight;
      }
      const form=w>=60&&parts.length>=2?50+(avg/w-50)*r.minutes/(r.minutes+900):null;
      const samples=Object.fromEntries(Object.keys(weights).map(k=>[k,b&&b.values[k]?b.values[k].length:0]));
      return {samples,n:b?b.n:0,form,parts,coverage:w,league:r.league};
    });
    // A display percentile only. The shrunk score and recommendation order stay intact.
    const forms=new Map();
    for(const r of out)if(Number.isFinite(r.form)){
      if(!forms.has(r.league))forms.set(r.league,[]);
      forms.get(r.league).push(r.form);
    }
    for(const a of forms.values())a.sort((a,b)=>a-b);
    for(const r of out)if(Number.isFinite(r.form)){
      const a=forms.get(r.league);
      if(a.length>=8){r.formPctl=percentile(a,r.form);r.formN=a.length;}
    }
    if(stamp)scoreCache.set(group,{stamp,out});
    return out;
  }
  function assess({rows,group,anchor,budget}){
    const weights=profiles[group];if(!weights)return [];
    const d=Y?.state?.data;
    if(d&&yeLocked(d))return [];
    const stats=scoreRows(rows,group,weights,d);
    const out=rows.map((r,i)=>{
      const f=r.fit,c=r.price,{form}=stats[i];
      const reasons=[],blocks=[],holds=[];
      const costKnown=!!(budget&&c&&budget.unit===c.unit);
      if(r.blocked)blocks.push('매각 불가 표시');
      if(costKnown&&c.lo>budget.n)blocks.push('시세 하한이 이적 예산 초과');
      if(!costKnown)reasons.push(!c?'양쪽 시세 확인':!budget?'이적 예산 확인':'예산과 다른 통화');
      else if(c.lo<=budget.n&&c.hi>budget.n)holds.push('예산에 걸침');
      if(!r.league)reasons.push('리그 미상');
      if(!(r.minutes>=450))reasons.push('450분 미만 또는 출전 시간 미상');
      else if(r.minutes<900)holds.push('900분까지 관찰');
      if(r.ageDays>14)reasons.push('14일이 지난 기록 갱신');
      if(form==null)reasons.push('비교할 경기 수나 경기 지표가 모자라요');
      if(!f)reasons.push('역할 능력치 추가 확인');
      else {
        if(f.coverage<1||f.hi-f.lo>10)holds.push('가려진 역할 능력치 재확인');
        if(f.lo<58)holds.push('역할 하한 58점 미만');
        if(anchor!=null&&f.lo<anchor)holds.push('기존 주전 대비 우위 불확실');
      }
      if(r.sideCheck)holds.push('측면 적응 확인');
      if(r.injured)holds.push('부상 상태 확인');
      if(form!=null&&form<60)holds.push('경기 지수 60점 미만');
      const status=blocks.length?'red':reasons.length?'gray':holds.length?'amber':'green';
      return {...r,...stats[i],group,anchor,status,why:[...blocks,...reasons,...holds],costKnown};
    });
    // The price signal uses only comparable, sufficiently observed candidates, including the candidate.
    const priceGroups=new Map();
    for(const r of out)if(r.form!=null&&r.form>=55&&r.minutes>=900&&r.price&&!r.blocked){
      const key=r.league+'|'+r.price.unit;
      if(!priceGroups.has(key))priceGroups.set(key,[]);
      priceGroups.get(key).push(r.price.lo);
    }
    for(const a of priceGroups.values())a.sort((a,b)=>a-b);
    for(const r of out){
      const a=r.price&&priceGroups.get(r.league+'|'+r.price.unit);
      if(a&&a.length>=8&&r.form>=55&&r.minutes>=900&&!r.blocked){
        r.marketN=a.length;r.median=(a[(a.length-1)>>1]+a[a.length>>1])/2;
        r.discount=r.price.hi<r.median;
      }
    }
    const priority={green:0,amber:1,gray:2,red:3};
    return out.sort((a,b)=>priority[a.status]-priority[b.status]||a.league.localeCompare(b.league,'ko')||
      Number(!!b.discount)-Number(!!a.discount)||(b.form??-1)-(a.form??-1)||a.key.localeCompare(b.key));
  }
  const statusText={green:'먼저 관찰',amber:'재검토',gray:'정보 부족',red:'조건 밖'};
  const fmt=n=>n==null?'—':String(round(n));
  const range=f=>!f?'—':fmt(f.lo)+(round(f.lo)!==round(f.hi)?'–'+fmt(f.hi):'');

  const nav={list:'후보',tactic:'후보 비교',cost:'계약 계산',history:'관찰 일지'};
  const poses={ST:'최전방',LW:'왼쪽 윙',RW:'오른쪽 윙',CAM:'공격형 미드필더',CM:'중앙 미드필더',CDM:'수비형 미드필더',LB:'왼쪽 풀백',RB:'오른쪽 풀백',CB:'센터백',GK:'골키퍼'};
  const plans={
    ST:['n_chf','n_tcf','n_dlf','n_cf'], LW:['n_wgip','n_twg','n_isw','n_wg'], RW:['n_if','n_wg','n_wf','n_twg'],
    CM:['n_b2b','n_pcm','n_dlp','n_scm'],CDM:['n_dlp','n_sdm','n_hb','n_dm'],CAM:['n_fr','n_am','n_ap','n_tam'],
    LB:['n_fbip','n_fb','n_ifb','n_hfb'],RB:['n_invwb','n_pfb','n_wbip','n_fb'],CB:['n_bpcb','n_ccb','n_nncb','n_cb'],GK:['n_bpgk','n_skp','n_nngk','n_lhk']
  };
  const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
  const signed=v=>v==null?'—':(round(v)>0?'+':'')+fmt(v);
  const diff=(f,a)=>f&&f.coverage===1&&a!=null?f.lo-a:null;
  const ordinal={green:0,amber:1,gray:2,red:3};
  const day=t=>typeof t==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(t)&&Number.isFinite(Date.parse(t))&&new Date(t).toISOString().slice(0,10)===t?Date.parse(t)/86400000:null;
  const cutoff=d=>str(d.gameDate).slice(0,10);
  const owner=d=>JSON.stringify([d.career,d.club,d.season]);
  const cap=(v,n)=>Number.isInteger(v)?Math.max(0,Math.min(n,v)):0;
  function paired(a,b){return a&&b&&a.coverage===1&&b.coverage===1?Math.min(a.lo,b.lo):null}
  function model(ctx){
    const {d,slots,roles,choice:q={},selected}=ctx;
    const valid=slots.filter(s=>own(plans,s.k)&&own(profiles,s.group));
    const slot=valid.find(s=>s.k===q.slot)||valid.find(s=>s.k===selected)||valid.find(s=>s.k==='ST')||valid[0];
    if(!slot)return null;
    const k=slot.k, plan=plans[k], phase=t=>Object.keys(roles).filter(r=>roles[r][2]===t&&roles[r][1].includes(slot.group));
    const ip=phase('ip'),op=phase('oop'); if(!ip.length||!op.length)return null;
    const get=(keys,...args)=>args.find(x=>keys.includes(x))||keys[0];
    const mode=['a','b','manual'].includes(q.mode)?q.mode:'manual';
    const a=mode==='a'?0:mode==='b'?2:-1;
    const I=a<0?get(ip,q.ip,q.role,ctx.roleFor&&ctx.roleFor(k),fallback[k],plan[0]):get(ip,plan[a]);
    const O=a<0?get(op,q.op,q.role,ctx.oopFor&&ctx.oopFor(k),plan[1]):get(op,plan[a+1]);
    const p=project({...ctx,slot,role:roles[I],opposite:roles[O]});
    const st=(slot.st||[]).map(x=>id(x.id)).filter(Boolean);
    const squad=(d.squad||[]).filter(x=>x&&id(x.id));
    const options=squad.filter(x=>st.includes(id(x.id))).map(x=>{
      const v=attrs(x),f=fit(v,roles[I]),b=fit(v,roles[O]);
      return {key:id(x.id),name:str(x.name)||'현재 주전',f,b,v,level:paired(f,b)};
    }).sort((x,y)=>(y.level??-1)-(x.level??-1)||x.key.localeCompare(y.key));
    const base=options.find(x=>x.key===q.base)||options[0];
    const A=base&&base.f&&base.f.coverage===1?base.f.hi:null,B=base&&base.b&&base.b.coverage===1?base.b.hi:null;
    p.anchor=A;
    let all=assess(p);
    for(const r of all){
      const hold=(reason,level='amber')=>{
        r.why.push(reason);if(ordinal[level]>ordinal[r.status])r.status=level;
      };
      r.delta=diff(r.fit,A);r.back=diff(r.off,B);r.level=paired(r.fit,r.off);
      if(!r.off)hold('비소유 능력치 확인 필요','gray');
      else {
        if(r.off.coverage<1||r.off.hi-r.off.lo>10)hold('비소유 능력치 범위 재확인');
        if(r.off.lo<58)hold('비소유 적합도 58점 미만');
        if(r.back!=null&&r.back<0)hold('공이 없을 때 주전보다 낮음');
      }
      if(st.length&&(A==null||B==null))hold('주전과 양쪽 역할 비교 미완료');
    }
    all.sort((x,y)=>ordinal[x.status]-ordinal[y.status]||x.league.localeCompare(y.league,'ko')||
      Number(!!y.discount)-Number(!!x.discount)||(y.level??-1)-(x.level??-1)||(y.form??-1)-(x.form??-1)||x.key.localeCompare(y.key));

    const chosen=Array.isArray(q.pins?.[k])?q.pins[k]:[];
    const pins=[...new Set(chosen)].map(key=>all.find(x=>x.key===key)).filter(Boolean).slice(0,3);
    const matches={
      all:()=>true, green:x=>x.status==='green', value:x=>!!x.discount&&x.status!=='red'&&x.status!=='gray'&&x.costKnown&&x.price.hi<=p.budget.n,
      budget:x=>x.costKnown&&x.price.hi<=p.budget.n&&x.status!=='red',young:x=>x.age&&x.age<=21,
      amber:x=>x.status==='amber',gray:x=>x.status==='gray',red:x=>x.status==='red'
    };
    const filter=own(matches,q.filter)?q.filter:'all';
    const counts=Object.fromEntries(Object.entries(matches).map(([k,fn])=>[k,all.filter(fn).length]));
    return selectRows({d,q,valid,roles,ip,op,I,O,slot,k,plan,mode,p,options,base,A,B,all,filter,squad,pins,counts,matches});
  }
  // Search changes only the displayed subset, not the population used for prices or percentiles.
  function selectRows(data){
    const {q,all,pins,matches,filter}=data;
    const view=viewRows(all,q,matches,filter);
    const pool=view.show,idx=pool.findIndex(x=>x.key===q.key),pages=Math.max(1,Math.ceil(pool.length/12));
    const page=idx>=0?Math.floor(idx/12):cap(q.page,pages-1);
    const rows=pool.slice(page*12,page*12+12),r=idx>=0?pool[idx]:q.tab==='cost'&&q.key?null:rows[0];
    const board=q.autoPair&&q.tab==='tactic'&&r?[r]:pins.slice();
    if(!board.length&&r)board.push(r);
    if(board.length===1){
      const eligible=all.filter(t=>!board.includes(t)&&t.league&&t.league===board[0].league);
      const peer=eligible.find(t=>t.key===q.peer)||eligible.find(t=>t.level!=null&&t.status!=='red')||eligible[0];
      if(peer)board.push(peer);
    }
    return {...data,pool,idx,page,pages,rows,r,board,view};
  }
  function compare(m,idx){
    const {plan,roles,r,base}=m, I=plan[idx],O=plan[idx+1];
    const calc=v=>{
      const a=fit(v,roles[I]),b=fit(v,roles[O]);return {a,b,score:paired(a,b)};
    };
    const self=calc(r.visible),ref=calc(base&&base.v);
    return {I,O,self,ref,da:diff(self.a,ref.a&&ref.a.coverage===1?ref.a.hi:null),db:diff(self.b,ref.b&&ref.b.coverage===1?ref.b.hi:null)};
  }
  function successors(m,ctx){
    const {k,slot,roles,I,O}=m;
    return m.squad.filter(x=>!m.options.some(y=>y.key===id(x.id))&&str(x.name)&&
       ctx.groups(x.pos,x.group).includes(slot.group)&&(!/^[LR][BW]$/.test(k)||ctx.sides(x.pos||'').includes(k[0])))
       .map(x=>{const v=attrs(x),a=fit(v,roles[I]),b=fit(v,roles[O]);return {name:str(x.name),age:count(x.age,60),a,b,score:paired(a,b)}})
       .filter(x=>x.score!=null).sort((a,b)=>b.score-a.score).slice(0,3);
  }
  function normalize(x){
    return str(x).normalize('NFKC').toLocaleLowerCase('ko').replace(/[\s·.-]+/g,'');
  }
  function runRate(r,minutes){
    if(!r||!(r.minutes>=900)||r.ageDays>14||![900,1800,2700].includes(minutes))return [];
    return ['g','a','kp','prog','int','pwon'].filter(k=>r.stats[k]!=null)
      .map(k=>[labels[k].replace('/90',''),round(r.stats[k]*minutes/90)]);
  }
  const sel=(a,b)=>a===b?' selected':'';
  const klass=n=>n==null?'gray':n>=0?'green':'red';
  const cash=(unit,n,short=false)=>n==null?'—':(n<0?'−':'')+esc(unit)+(short&&Math.abs(n)>=1000?Math.abs(n).toLocaleString('en-US',{notation:'compact',maximumFractionDigits:2}):Math.abs(n).toLocaleString('en-US'));
  const price=r=>!r.price?'시세 미상':cash(r.price.unit,r.price.lo,true)+'–'+cash(r.price.unit,r.price.hi,true);
  const shortPrice=r=>!r.price?'—':cash(r.price.unit,r.price.hi,true);
  const fixed=(n,p=2)=>n==null?'—':n.toFixed(p);
  const commas=n=>n==null?'—':n.toLocaleString('ko-KR');
  const tag=r=>'<span class="ye-status '+r.status+'">'+symbols[r.status]+' '+statusText[r.status]+'</span>';
  const small=(t,cl='')=>'<small class="'+cl+'">'+t+'</small>';
  const title=t=>'<div class="ye-title">'+t+'</div>';
  const box=s=>'<div class="ye-box ye-pad">'+s+'</div>';
  const empty=t=>'<div class="ye-empty">'+t+'</div>';
  const pair=(a,b)=>'<div class="ye-ends">'+a+'<b>'+b+'</b></div>';
  const stats=a=>'<div class="ye-stats">'+a.map(([k,v])=>'<div>'+small(k)+'<b>'+v+'</b></div>').join('')+'</div>';
  const opt=(k,t,v)=>'<option value="'+esc(k)+'"'+sel(k,v)+'>'+esc(t)+'</option>';
  const select=(k,t,items,v)=>'<select aria-label="'+esc(t)+'" data-ye="'+k+'">'+items.map(([x,y])=>opt(x,y,v)).join('')+'</select>';
  const labelled=(t,s)=>'<label class="ye-label">'+t+s+'</label>';
  const btn=(k,t,on,cl='',off=false)=>'<button type="button" class="ghost sm cursor-interaction '+cl+'" data-ye="'+esc(k)+'"'+(on===null?'':' aria-pressed="'+!!on+'"')+(off?' disabled':'')+'>'+t+'</button>';
  const age=r=>r.age?r.age+'세':'나이 미상';
  const identity=(ctx,r)=>'<div class="ye-portrait">'+face(ctx,r)+'<div>'+tag(r)+'<div class="ye-name" data-slpid="'+esc(r.key)+'">'+esc(r.name)+'</div>'+small([esc(r.club)||'소속 미상',age(r),esc(r.league)||'리그 미상'].join(' · '))+'</div></div>';

  const symbols={green:'✓',amber:'↻',gray:'?',red:'×'};
  const columns=[['status','관찰 순서'],['name','선수 · 리그'],['minutes','출전'],['fit','역할 범위'],['form','경기 지수'],['price','시세 · 예산']];
  const sortValue={status:r=>4-Object.keys(statusText).indexOf(r.status),name:r=>r.name,minutes:r=>r.minutes,
    fit:r=>r.fit&&r.fit.lo,form:r=>r.form,price:r=>r.costKnown?r.price.lo:null};
  const signs={none:'↕',desc:'↓',asc:'↑'};
  const states=Object.keys(statusText);
  const note='같은 리그와 포지션에서 비교해요.';
  function pick(label,k,options,selected){
    return `<label>${label}<select aria-label="${label}" data-yev="${k}">${options.map(([v,t])=>
      `<option value="${esc(v)}"${v===selected?' selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
  }
  function button(attrs,text,extra=''){
    return `<button type="button" class="ghost sm ${extra}" ${attrs}>${text}</button>`;
  }
  function missing(rows){
    const groups=new Map(),total=[0,0,0,0],keys=['리그 없음','기록 없음','시세 없음','오래된 기록'];
    for(const r of rows){
      if(!groups.has(r.source))groups.set(r.source,{n:0,counts:[0,0,0,0]});
      const g=groups.get(r.source);g.n++;
      [!r.league,!r.minutes||Object.values(r.stats).every(v=>v==null),!r.price,r.ageDays>14]
        .forEach((b,i)=>{if(b){total[i]++;g.counts[i]++;}});
    }
    const split=[...groups].map(([source,g])=>`<div><b>${sourceName[source]} · ${g.n}명</b>${g.counts.map((n,i)=>
      `<span>${keys[i]} ${n}명 (${fmt(100*n/g.n)}%)</span>`).join('')}</div>`).join('');
    return {split,summary:total.map((n,i)=>`<span>${keys[i]} <b>${n}</b></span>`).join('')};
  }
  function bar(lo,hi,mark,limit=100,tone='',title=''){
    const end=x=>Math.max(0,Math.min(100,x*100/limit)).toFixed(2);
    const fill=hi==null?'':`<i style="left:${end(lo)}%;width:${end(hi-lo)}%"></i>`;
    const pin=mark==null?'':`<s style="left:${end(mark)}%"></s>`;
    return `<span aria-hidden="true" class="ye-bar ${tone}" title="${esc(title)}">${fill}${pin}</span>`;
  }
  function metricCells(r){
    const by=new Map(r.parts.map(p=>[p.k,p]));
    return Object.keys(profiles[r.group]).map(k=>{
      const p=by.get(k),v=r.stats[k],t=r.tries[k],pct=p?p.pct:null;
      const n=r.samples[k]||0;
      const sample=t==null?'':` · ${k==='svp'?'선방':'시도'} ${t}회`;
      return `<div><div class="ye-flex"><b>${labels[k]}</b><strong>${v==null?'—':Number(v.toFixed(2))+(t!=null?'%':'')}</strong></div>
      ${bar(0,pct,null,100,p?'':'thin')}<small>${p?'백분위 '+fmt(pct):'비교 보류'} · n=${n}${sample}</small></div>`;
    }).join('');
  }
  function card(r,opened,ctx,budget){
    const key=esc(r.key),f=r.fit,p=r.price, comparable=f&&f.coverage===1&&r.anchor!=null;
    const delta=comparable?r.fit.lo-r.anchor:null;
    const diff=delta==null?'비교 보류':(round(delta)>0?'+':'')+round(delta).toFixed(1);
    const against=r.anchor==null?'주전 상한 미상':'주전 상한 '+fmt(r.anchor);
    const cross=r.costKnown&&p.lo<=budget.n&&p.hi>budget.n;
    const priceTone=!r.costKnown?'thin':cross?'amber':p.lo>budget.n?'red':'green';
    const hint=r.blocked?'매각 불가':!r.costKnown?'비교 보류':cross?'예산에 걸침':p.lo>budget.n?'예산 초과':r.discount?'낮은 시세':'예산 안';
    const moneyBar=r.costKnown?bar(p.lo,p.hi,budget.n,Math.max(budget.n,p.hi)*1.06,priceTone,'세로선은 이적 예산이에요'):bar(0,null,null,100,'thin');
    const status=`<b class="ye-status ${r.status}"><i>${symbols[r.status]}</i>${statusText[r.status]}</b>`;
    const caution=r.why.length?r.why.join(' · '):'기준을 충족했어요. 영상에서 상대 수준과 움직임을 살펴보세요.';
    const board=ctx.board&&ctx.board[r.key];
    const actions=pinButton(ctx.m,r)+(ctx.star?ctx.star(r.key):'')+button(`data-scadd="${key}"${board?' disabled':''}`,board?'✓ 영입 보드에 있음':'＋ 영입 보드에 올리기');
    const meta=[r.club,r.league||'리그 미상',r.age?r.age+'세':''].filter(Boolean).join(' · ');
    const form=fmt(r.form);
    return `<article class="ye-item ye-entry">
      <div class="sc-row yer" data-scp="${key}" tabindex="0" role="button" aria-label="${esc(r.name)} 선수 카드 열기">
        <div>${status}</div>
        <div class="ye-person">${face(ctx,r)}<div class="ye-id"><b>${esc(r.name)}</b><small>${esc(meta)}</small></div></div>
        <div><b>${r.minutes==null?'시간 미상':r.minutes.toLocaleString('ko-KR')+'분'}</b><small>${sourceName[r.source]}${r.ageDays?' · '+r.ageDays+'일 전':''}</small></div>
        <div><span class="ye-mob">역할 범위</span><div class="ye-flex"><b>${range(f)}</b><small title="${against}">${diff}</small></div>
          ${bar(f&&f.lo,f&&f.hi,r.anchor,100,f?'':'thin',against)}</div>
        <div><span class="ye-mob">경기 지수</span><div class="ye-flex"><b>${form}</b><small>n=${r.n}</small></div>
          ${r.formPctl==null?(r.form==null?'':small('비교할 선수 부족')):bar(0,r.formPctl,null,100,'form ye-pctl','같은 리그 · 같은 자리 · 경기 지수 산출 선수')+small('백분위 '+Math.round(r.formPctl)+' · n='+r.formN)}</div>
        <div><span class="ye-mob">시세 · 예산</span><div class="ye-flex"><b>${esc(r.rawPrice||'시세 미상')}</b><small class="${priceTone}">${hint}</small></div>${moneyBar}</div>
      </div>
      ${Y?.modPiece?.("slwatch","compare",[ctx.d,ctx.m.k,r])||""}
      <div class="ye-more">
        <details data-yev-key="${key}"${opened?' open':''}>
          <summary>판단 근거 <span>${esc(r.why[0]||'영상에서 움직임 확인')}</span></summary>
          <div class="ye-detail">
            <div class="ye-phases">${dualFit(ctx.m,r)}</div><div class="ye-metrics">${metricCells(r)}</div>
            <p>${esc(caution)}</p>
            <small>역할 항목 ${f?fmt(f.coverage*100)+'% 확인':'70% 미만 또는 미상'} · ${against} · 경기 지표 가중치 ${r.coverage}% · 계약 ${r.months!=null&&r.months>=0?r.months+'개월 남음':'미상'}
            ${r.median!=null?' · 유사 성과 '+r.marketN+'명 시세 하한 중앙값 '+esc(p.unit)+r.median.toLocaleString('ko-KR'):''}</small>
            <div class="ye-actions">${btn("quick."+r.key,"바로 비교",null)}${btn("offer."+r.key,"계약 계산",null)}${journalButton(ctx,ctx.m,r)}${button(`data-scp="${key}"`,'선수 카드 열기 ▸')}</div>
          </div>
        </details>
        <div class="ye-actions">${actions}</div>
      </div>
    </article>`;
  }
  function viewRows(out,c,matches,filter){
    const leagues=[...new Set(out.map(r=>r.league).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko'));
    const lg=leagues.includes(c.league)?c.league:'';
    const age=['21','23'].includes(c.age)?c.age:'all',contract=c.contract==='12'?'12':'all';
    // Controls narrow the display, never the percentile or price reference populations.
    const subset=out.filter(r=>(age==='all'||r.age&&r.age<=+age)&&(!lg||r.league===lg)&&
      (contract==='all'||r.months!=null&&r.months>=0&&r.months<=12));
    const needle=normalize(c.search);
    const show=subset.filter(r=>matches[filter](r)&&(!needle||normalize(r.name).includes(needle)||normalize(r.club).includes(needle)));
    const sort=Object.hasOwn(sortValue,c.sort)?c.sort:'',dir=sort&&c.dir==='asc'?'asc':'desc';
    if(sort)show.sort((a,b)=>{
      const x=sortValue[sort](a),y=sortValue[sort](b);
      if(x==null||y==null)return Number(x==null)-Number(y==null);
      return (dir==='desc'?-1:1)*(sort==='name'?x.localeCompare(y,'ko'):x-y);
    });
    return {leagues,lg,age,contract,filter,subset,sort,dir,show};
  }
  function listView(ctx,m,partial=false){
    const {valid:slots,roles,q:c,slot,I:key,p:data,all:out}=m,budget=data.budget;
    const {leagues,lg,age,contract,filter,subset,sort,dir,show}=m.view;
    const size=12,pages=Math.max(1,Math.ceil(show.length/size)),idx=ctx.jump?show.findIndex(r=>r.key===ctx.jump):-1;
    const page=idx>=0?Math.floor(idx/size):m.page;
    if(ctx.current)Object.assign(ctx.current,{slot:slot.k,page,found:idx>=0});
    const sel=configuration(m)+searchPanel(m);
    const filters=['all',...states].map(f=>{
      const n=f==='all'?subset.length:subset.filter(r=>r.status===f).length;
      return button(`data-yef="${f}" aria-pressed="${filter===f}"`,`${symbols[f]?'<i>'+symbols[f]+'</i> ':''}${statusText[f]||'전체'} <b>${n}</b>`,f+(filter===f?' on':''));
    }).join('');
    const {summary,split}=missing(subset);
    const headers=columns.map(([k,t])=>{
      const dirNow=k===sort?dir:'none';
      return button(`data-yesort="${k}" data-dir="${dirNow}" aria-pressed="${k===sort}" aria-label="${t} 정렬 · ${dirNow==='none'?'기본':dirNow==='desc'?'내림차순':'오름차순'}"`,t+' '+signs[dirNow]);
    }).join('');
    const nav=`<div class="ye-pages">${page?button('data-yep="'+(page-1)+'"','‹ 이전'):''}<b>${page+1} / ${pages}</b>${page+1<pages?button('data-yep="'+(page+1)+'"','다음 ›'):''}</div>`;
    // Adjacent positions are allowed on 추천, but not in B1's comparison population.
    let msg='';
    if(ctx.jump&&idx<0){
      const x=ctx.lookup?.(ctx.jump);
      const adjacent=x&&!x.groups.includes(slot.group)&&!x.agreed&&!x.moved;
      const alt=adjacent&&slots.find(s=>x.groups.includes(s.group));
      const why=adjacent?'이 자리와 포지션이 달라 비교에서 제외했어요.':
        x?.agreed?'이미 이적에 합의했어요.':x?.moved?'최근에 이적했어요.':'출처와 관측 날짜, 선수 정보를 확인해 주세요.';
      const link=alt?button(`data-yejump="${esc(x.key)}" data-yeslot="${esc(alt.k)}"`,esc(alt.k)+' 근거 보기 ▸'):'';
      msg=`<article class="ye-item ye-notes"><details data-yev-key="${esc(ctx.jump)}" open><summary>${esc(x?.name||'선택한 선수')} · ${esc(slot.k)} 비교 보류</summary><p>${why} ${link}</p></details></article>`;
    }
    const bg=budget?budget.unit+budget.n.toLocaleString('ko-KR'):'미상';
    const header=`<div class="ye-listview" aria-label="영입 근거">
      <div class="ye-top"><h3>영입 근거</h3><div class="ye-filters">${filters}</div></div>
      <div class="ye-gaps">
        <details data-yev-info="sources"${c.sources?' open':''}><summary>출처별 결측률　${summary}</summary>
          <div class="ye-source">${split||'이 조건에 맞는 관측이 없어요.'}</div>
          <small>현재 조건의 전체 상태가 기준이에요. 출전 분이나 경기 기록이 없으면 기록 없음으로 세고, 15~30일 전 기록은 따로 표시해요. 한 선수가 여러 항목에 포함될 수 있어요.</small>
        </details>
        ${button('data-sctab="world"','🌍 전체 선수 훑기 다시')}
      </div>
      ${ctx.ageNote?`<p role="status">${esc(ctx.ageNote)}</p>`:''}
      ${sel}<div data-ye-list>`;
    const content=`${tray(m)}
      <div class="ye-flex ye-result-count"><span role="status">조건에 맞는 후보 <b>${show.length}</b>명 · 전체 ${out.length}명</span>${show.length?btn('quick',esc(m.r.name)+' 바로 비교',null):''}</div>
      <div class="ye-context"><span>${m.mode==='a'?'4-3-3 전환':m.mode==='b'?'4-2-3-1 연계':'검토용 역할'} · ${data.anchor==null?'주전 비교 보류':'공격 주전 상한 '+fmt(data.anchor)} · 이적 예산 ${esc(bg)}</span>
      <span>세로선은 주전 상한과 예산이에요. ${note}</span></div>
      ${msg}
      <div class="pl-rows"><div class="yer ye-sort">${headers}</div>
        ${show.length?show.slice(page*size,(page+1)*size).map(r=>card(r,(c.opened||[]).includes(r.key)||r.key===ctx.jump,ctx,budget)).join(''):
        '<p class="empty">맞는 후보가 없어요. 거르기 조건과 전체 목록의 출처를 확인해 주세요. '+btn('reset','검색·조건 해제',null)+'</p>'}
      </div>${pages>1?nav:''}
      <details class="ye-notes" data-yev-info="notes"${c.notes?' open':''}><summary>계산 기준과 제외 사유</summary>
        <p>표에는 공격 역할 범위를, 판단 근거에는 두 국면을 모두 표시해요. 소유·비소유 중 낮은 하한부터 확인해요. 역할은 공개 능력치의 하한과 상한을 100점으로 바꿔요. 핵심은 2배로 보고, 가중치의 70% 이상을 확인해야 계산해요. 전 항목이 보이면 후보 하한에서 선택한 주전의 상한을 뺀 값을 표시해요.</p>
        <p>450분 이상 뛴 같은 리그·포지션의 후보를 비교해요. 경기 지수 옆 n은 비교군 인원이고, 지표별 n은 값이 있는 인원이에요. 성공률은 시도 15회, 선방률은 선방 15회부터 봐요. 8명 이상인 지표가 두 개 이상이고 가중치가 60% 이상이면 백분위 평균을 내고, 출전 분을 출전 분과 900의 합으로 나눈 비율만큼 50점에서 옮겨요.</p>
        <p>가격은 요구액과 다를 수 있어요. 주급은 포함하지 않아요. 같은 리그·포지션·통화에서 900분 이상, 경기 지수 55 이상인 매각 가능 후보가 8명 이상이면 시세 상한이 하한 중앙값보다 작은지 봐요.</p>
        <p>먼저 관찰은 영입 성공 확률이 아니에요. 출처·신원 확인 과정에서 ${data.skipped}건을 더 제외했어요. 우리 선수, 이적·합의, 보관 후보와 지난 기록, 30일 넘은 관측은 쓰지 않아요.</p>
      </details>
    `;
    return partial?content:header+content+'</div></div>';
  }

  function face(ctx,r){
    if(Y&&r.key&&/^i[1-9]\d*$/.test(r.key))return Y.faceHtml(r.key.slice(1),r.name,'face sm');
    return '<span class="initials" aria-hidden="true">'+esc(r.name.slice(0,1))+'</span>';
  }
  const roleTitle=(m,k)=>str(m.roles[k]?.[0]).replace(/\s*\((공격|수비) 시\)$/,'');
  function roleSelect(m,k){
    return select(k,k==='ip'?'공격 역할':'수비 역할',m[k].map(v=>[v,roleTitle(m,v)]),k==='ip'?m.I:m.O);
  }
  function dualFit(m,r){
    return [[m.I,r.fit,m.A,r.delta],[m.O,r.off,m.B,r.back]].map(([k,f,a,d],i)=>
      `<div><div class="ye-flex">${small((i?'수비':'공격')+' · '+esc(roleTitle(m,k)))} <b>${range(f)}</b> ${small(d==null?'비교 보류':'주전 대비 '+signed(d))}</div>
      ${bar(f&&f.lo,f&&f.hi,a,100,f?i?'green':'':'thin')}</div>`).join('');
  }
  function configuration(m){
    const {q,k,valid,mode,options,base}=m;
    const slot=select('slot','자리',valid.map(s=>[s.k,s.k+' · '+poses[s.k]]),k).replace('data-ye=', 'data-yev="slot" data-ye=');
    return '<div class="ye-config"><div class="sc-ctl ye-controls">'+
      labelled('자리',slot)+'<div class="ye-shapes seg" role="group" aria-label="전술 선택">'+
      btn('shape.a','4-3-3',mode==='a')+btn('shape.b','4-2-3-1',mode==='b')+'</div>'+
      '<small>'+esc(roleTitle(m,m.I))+' / '+esc(roleTitle(m,m.O))+'</small>'+
      btn('roles',q.rolesOpen?'역할·주전 접기 ▴':'역할·주전 설정 ▾',!!q.rolesOpen)+'</div>'+
      '<div class="ye-advanced" '+(q.rolesOpen?'':'hidden')+'><div class="sc-ctl ye-controls">'+
      labelled('공격',roleSelect(m,'ip').replace('data-ye=', 'data-yev="role" data-ye='))+
      labelled('수비',roleSelect(m,'op'))+
      (options.length>1?labelled('비교 주전',select('base','비교 주전',options.map(t=>[t.key,t.name]),base.key)):
        small(base?'주전 · '+esc(base.name):'주전 비교 보류'))+btn('default','기본 역할로',null)+'</div></div></div>';
  }
  function searchPanel(m){
    const {leagues,lg,age,contract}=m.view;
    const fields=pick('나이','age',[['all','전체'],['21','U21 · 21세 이하'],['23','U23 · 23세 이하']],age)+
      pick('계약','contract',[['all','전체'],['12','12개월 이하']],contract)+
      pick('리그','league',[['','전체'],...leagues.map(l=>[l,l])],lg);
    const filters=[['all','전체'],['young','21세 이하'],['budget','예산 이내'],['value','저렴한 후보'],
      ...Object.entries(statusText)].map(([k,t])=>[k,t+' '+m.counts[k]]);
    return '<div class="sc-ctl ye-controls ye-search"><input type="search" data-ye="find" aria-label="선수 이름 또는 구단명" '+
      'autocomplete="off" maxlength="70" placeholder="선수·구단 검색" value="'+esc(m.q.search||'')+'">'+
      labelled('조건',select('filter','후보 조건',filters,m.filter))+fields+btn('reset','검색·조건 해제',null)+'</div>';
  }
  function pinButton(m,t){
    const marked=m.pins.includes(t);
    return '<button type="button" class="ghost sm ye-pin" data-ye="pin.'+t.key+'" aria-label="'+esc(t.name)+
      (marked?' 비교함에서 빼기':' 비교함에 담기')+'" aria-pressed="'+marked+'">'+(marked?'✓ 비교함':'＋ 비교함')+'</button>';
  }
  function tray(m){
    const {pins,q}=m;
    if(!pins.length)return '';
    return '<div class="ye-tray"><b>비교함 '+pins.length+' / 3</b>'+pins.map(t=>btn('pin.'+t.key,esc(t.name)+' ×',true,'ye-token')).join('')+
      btn('openboard',pins.length===1?'다른 후보와 비교':pins.length+'명 비교',null,'ye-main')+btn('clearPins','비우기',null)+
      (q.trayMsg?'<span role="status" class="amber">'+esc(q.trayMsg)+'</span>':'')+'</div>';
  }
  function render(ctx){
    const m=model(ctx);
    if(!m)return '<div class="card yev">'+empty('분석할 자리와 역할을 확인해 주세요.')+'</div>';
    const {q,r}=m,t=own(nav,q.tab)?q.tab:'list';
    if(ctx.current)Object.assign(ctx.current,{m,slot:m.k,page:m.page});
    const p={...ctx,m};
    const menu=Object.entries(nav).map(([k,v])=>btn('tab.'+k,v,t===k,t===k?'on':'')).join('');
    const extra=t==='list'||t==='cost'&&q.twoOpen?'':t==='tactic'?configuration(m):`<div class="sc-ctl ye-controls">
      ${labelled('자리',select('slot','검토 자리',m.valid.map(s=>[s.k,s.k+' · '+poses[s.k]]),m.k))}
      ${t==='cost'&&r?labelled('검토 후보',select('player','검토 후보',m.pool.map(x=>[x.key,x.name+' · '+(x.club||'소속 미상')]),r.key)):''}
      ${t==='cost'?btn('two.open','두 자리 예산 · 매각 가정',null,'ye-main'):''}
      ${t==='cost'&&r?button('data-scp="'+esc(r.key)+'"','선수 카드 ▸'):''}
    </div>`;
    const sl=Y?.slp?(t==='tactic'?Y.slp('compare','검증된 기여 · 이적 경로와 성장'):t==='cost'?Y.slp('deal','재계약과 교체 · 순매각 손익분기'):t==='history'?Y.slp('history','하한 변화 · 보고 정밀도와 상승'):''):'';
    const content=t==='list'?listView(p,m):t==='tactic'?tactic(p,m):t==='cost'?contract(p,m):diary(p,m);
    return `<section class="card pl-card yev" aria-label="영입 분석실">
      <div class="ye-studio"><strong>영입 분석실</strong><div class="seg small ye-tabs" role="group" aria-label="분석 메뉴">${menu}</div></div>
      ${journalNotice(p)}${q.message?'<p role="status">'+esc(q.message)+'</p>':''}${extra}${t==="cost"?content+sl:sl+content}
    </section>`;
  }
  const configCSS=`
.yev .ye-config .ye-controls{align-items:center}
.yev .ye-advanced[hidden]{display:none!important}
.yev .ye-advanced{padding:.65em .8em .08em;background:var(--yg-inset);margin-bottom:.65em}
.yev .ye-shapes{display:flex;gap:0;flex-wrap:wrap}
#view-scout .yev .ye-shapes button[aria-pressed=true],#view-scout .yev .ye-pin[aria-pressed=true]{background:var(--yg-key);color:var(--yg-paper);border-color:var(--yg-key)}
.yev .ye-tray{display:flex;align-items:center;flex-wrap:wrap;gap:.5em;background:var(--yg-inset);padding:.6em .75em;margin:.6em 0;border-inline-start:var(--yg-border) solid var(--yg-key)}
#view-scout .yev .ye-tray button{white-space:normal;max-width:100%;height:auto}
.yev .ye-search input{flex:1 1 10em;font:inherit;padding:.45em .8em;min-height:2.4em;max-width:24em;color:var(--yg-ink);background:var(--yg-inset);border:var(--yg-line);border-radius:var(--yg-r)}
.yev .ye-search input::placeholder{color:var(--yg-sub)}
.yev .ye-search{margin:.5em 0;gap:.48em .75em}
.yev .ye-search :is(label,select){max-width:100%}
.yev .ye-result-count{justify-content:space-between;gap:.4em;padding:.35em 0}
.yev .ye-more details[open] summary{max-width:calc(100% - 31em)}
@container(max-width:55em){
 .yev .ye-more{display:flex;align-items:stretch;flex-direction:column}
 .yev .ye-more details[open] summary{max-width:none}
 .yev .ye-more .ye-actions{justify-content:flex-start}
}
@container(max-width:28em){
 .yev .yer[data-scp]{grid-template-columns:1fr}
 .yev .ye-search input{max-width:100%;flex-basis:100%}
}
`;

  // v3 비교함과 바로 비교를 같은 표로 보여 줘요. 공격과 수비는 같은 주전을 기준으로 해요.
  function tactic(ctx,m){
    const {board,pins,q,base}=m;
    if(!board.length)return box(empty('이 자리에서 비교할 후보를 먼저 골라 주세요.')+btn('tab.list','후보 보기',null));
    const first=board[0],manual=pins.length>=2&&!q.autoPair;
    const same=!!first.league&&board.every(t=>t.league===first.league);
    const unit=first.price?.unit;
    const sameUnit=!!unit&&board.every(t=>t.price?.unit===unit&&Number.isFinite(t.price.hi));
    const peers=m.all.filter(t=>t.key!==first.key&&t.league&&t.league===first.league);
    const player=m.r&&(!pins.length||q.autoPair)?labelled('검토 후보',select('player','검토 후보',
      m.pool.map(t=>[t.key,t.name+' · '+(t.club||'소속 미상')]),first.key)):'';
    const selector=!manual&&peers.length>1&&board[1]?labelled('비교 대상',select('peer','비교 대상',
      peers.map(t=>[t.key,t.name+' · '+(t.club||'소속 미상')]),board[1].key)):'';
    const toggle=manual?btn('clearPins','비교함 비우기',null):q.autoPair&&pins.length?btn('openboard','비교함 보기',null):'';
    const heading=manual?'비교함 · '+board.length+'명':board.length>1?'바로 비교 · 같은 리그':'같은 리그의 비교 후보가 없어요.';
    const tools=`<div class="sc-ctl ye-ends ye-controls">${title(heading)}<div class="ye-actions">${player}${selector}${toggle}${btn('tab.list','후보로 돌아가기',null)}</div></div>`;
    // 같은 값, 불완전한 범위, 자료가 없는 선수에는 우열 표시를 붙이지 않아요.
    function winner(values,ok,low=false){
      if(!ok||values.length<2||!values.every(Number.isFinite))return -1;
      const numbers=values.map(v=>round(v));
      const best=low?Math.min(...numbers):Math.max(...numbers);
      return numbers.indexOf(best)===numbers.lastIndexOf(best)?numbers.indexOf(best):-1;
    }
    const top=['fit','off'].map(k=>winner(board.map(t=>t[k]?.coverage===1?t[k].lo:null),same));
    function grade(f,ref,mine,phase,i){
      const delta=diff(f,ref),win=!mine&&i!=null&&top[phase]===i;
      const note=mine?(ref==null?'상한 미상':'기준'):delta==null?'비교 보류':'주전 대비 '+signed(delta);
      return `<div class="ye-grade"><div class="ye-flex"><b>${win?'<span class="green">↑ </span>':''}${range(f)}</b>${small(note,mine?'':klass(delta))}</div>
        ${bar(f?.lo,f?.hi,ref,100,f?mine?'gray':phase?'green':'':'thin')}</div>`;
    }
    const lines=[...board,base].map((t,i)=>{
      const mine=i===board.length;
      const meta=mine?'현재 주전':(t.club||'소속 미상')+' · '+(t.league||'리그 미상');
      return `<div class="ye-chart-line${mine?' ye-starter':''}">
        <div class="${mine?'ye-base':'ye-person'}">${t?face(ctx,t):''}<div><b>${esc(t?.name||'주전 모름')}</b>${small(esc(meta))}</div></div>
        ${grade(mine?t?.f:t.fit,m.A,mine,0,i)}${grade(mine?t?.b:t.off,m.B,mine,1,i)}
        <div><b>${fmt(t?.level)}</b>${small('낮은 하한')}</div></div>`;
    }).join('');
    const chart=box(`<div class="ye-flex">${title('두 국면의 역할 범위')}${small('세로선은 주전 상한이에요. '+(!same?'다른 리그의 경기 지수는 순위를 매기지 않아요.':top.some(n=>n>=0)?'↑는 가장 높은 하한이에요.':''))}</div>
      <div class="ye-chart"><div class="ye-chart-line ye-axis"><span>선수</span><span>공격 · ${esc(roleTitle(m,m.I))}</span><span>수비 · ${esc(roleTitle(m,m.O))}</span><span>두 국면</span></div>${lines}</div>`);

    const plansView=[0,2].map(index=>board.map(r=>compare({...m,r},index)));
    const bills=board.map(r=>summaryOf(m,r));
    const sums=board.map(r=>contractUnit({...m,r}));
    const comparable=!!sameUnit&&sums.every(u=>u===unit)&&(!m.p.budget?.unit||m.p.budget.unit===unit);
    const lineup=(label,values,kind='')=>`<div class="ye-lineup ${kind}"><span>${label}</span>${values.map(v=>'<div>'+v+'</div>').join('')}</div>`;
    function metric(label,values,display,ok,low=false){
      const best=winner(values,ok,low);
      const limit=low?Math.max(1,...values.filter(Number.isFinite)):100;
      const meter=(v,i)=>ok&&Number.isFinite(v)&&v>=0&&values.filter(Number.isFinite).length>=2
        ?bar(0,v,null,limit,i===best?'form':'',label):'';
      return lineup(label,values.map((v,i)=>`<b${i===best?' class="green"':''}>${i===best?(low?'↓ ':'↑ '):''}${display(v,i)}</b>${meter(v,i)}`));
    }
    const prices=board.map(t=>t.price?.hi);
    const cheapest=winner(prices,sameUnit,true);
    let verdict='';
    if(cheapest>=0){
      const gap=Math.min(...prices.filter((_,i)=>i!==cheapest))-prices[cheapest];
      verdict=small(esc(board[cheapest].name)+'의 시세 상한이 다음 후보보다 '+cash(unit,gap,true)+' 낮아요.','green');
    }
    const comparison=(!same?'다른 리그이거나 리그가 불분명하면 경기 지수의 우열을 표시하지 않아요. ':'')+
      (!sameUnit?'시세의 통화나 범위가 달라 비용 비교를 보류해요.':!comparable&&bills.some(Boolean)?'시세의 통화와 계산 통화가 달라 보장 지출을 비교하지 않아요.':'');
    const facts=lineup('후보',board.map(t=>`<b>${esc(t.name)}</b>${small(esc(t.club||'소속 미상')+' · '+age(t))}${tag(t)}`),'ye-leadrow')+
      metric('4-3-3',plansView[0].map(x=>x.self.score),fmt,same)+
      metric('4-2-3-1',plansView[1].map(x=>x.self.score),fmt,same)+
      metric('경기 지수',board.map(t=>t.form),(n,i)=>fmt(n)+' '+small('n='+board[i].n),same)+
      metric('시세 상한',prices,(_,i)=>shortPrice(board[i]),sameUnit,true)+
      (bills.some(Boolean)?metric('첫해 보장 지출',bills.map(v=>v?.fixed),(v,i)=>cash(sums[i],v,true),comparable,true):'')+
      lineup('검토',board.map(t=>`<div class="ye-actions">${btn('jump.'+t.key,'상세 보기',null)}${journalButton(ctx,m,t)}${btn('offer.'+t.key,'계약 계산',null,'ye-main')}</div>`),'ye-pickrow');
    const matrix=`<div class="ye-box ye-facts">
      <div class="ye-flex">${title('전술별 점수와 비용')}${small('전술별 점수는 두 역할 중 낮은 하한이에요. ↑ 높은 점수 · ↓ 낮은 비용')}</div>
      <div class="ye-matrix" style="--ye-n:${board.length}">${facts}</div>${verdict}${comparison?small(comparison):''}</div>`;

    const focusIndex=Math.max(0,board.findIndex(t=>t.key===m.r?.key));
    const focus=board[focusIndex],bench=successors(m,ctx);
    const plansHtml=plansView.map((vs,i)=>{
      const a=vs[focusIndex],gap=a.da==null||a.db==null?null:Math.min(a.da,a.db);
      return box(`<div class="ye-flex">${title(i?'4-2-3-1 · 연계':'4-3-3 · 빠른 전환')}${btn('apply.'+(i?'b':'a'),'이 역할로 후보 보기',null)}</div>
        ${small('공격 · '+esc(roleTitle(m,a.I)))}${grade(a.self.a,a.ref.a?.coverage===1?a.ref.a.hi:null,false,0)}
        ${small('수비 · '+esc(roleTitle(m,a.O)))}${grade(a.self.b,a.ref.b?.coverage===1?a.ref.b.hi:null,false,1)}
        ${pair('주전과의 최저 차이',gap==null?'비교 보류':signed(gap)+'점')}`);
    }).join('');
    const alternatives=box(title('우리 팀 대안')+small('현재 선택한 공격 / 수비 역할 범위')+
      (bench.length?bench.map(t=>pair(esc(t.name)+' · '+age(t),range(t.a)+' / '+range(t.b))).join(''):empty('두 역할을 모두 확인할 수 있는 대안이 없어요.')));
    return `<div class="ye-tactic">${tools}${chart}${Y?.modPiece?.("slwatch","watch",[ctx.d,m,focus])||""}${matrix}
      <div class="ye-foot">${title(esc(focus.name)+' · 주전 대비')}${small('영입 검토용이에요. 전술 설정은 바꾸지 않아요.')}${button('data-nav="tactic"','전술 연구실에서 보기 ▸')}</div>
      <div class="ye-cases">${plansHtml}${alternatives}</div></div>`;
  }
  const matrixCSS=`
.yev .ye-tactic .ye-label{display:flex;align-items:center;flex-wrap:wrap;gap:.5em;max-width:100%}
.yev .ye-tactic .ye-ends.ye-controls{color:var(--yg-ink)}
.yev .ye-base{display:flex;align-items:center;gap:.65em}
.yev .ye-base .face{flex:none;max-width:2.6em}
.yev .ye-starter{background:var(--yg-paper)}
.yev .ye-facts{margin:1em 0}
.yev .ye-facts>small{display:block;margin-top:.5em}
.yev .ye-matrix{margin-top:.7em}
.yev .ye-matrix .ye-bar{max-width:14em;margin-top:.4em;height:.56em}
.yev .ye-bar.ye-pctl{margin:.4em .16em .18em;height:.53em}
.yev .ye-bar.ye-pctl i{mask-image:repeating-linear-gradient(to right,black 0 calc(1em - 2px),transparent calc(1em - 2px) 1em)}
.yev .ye-matrix .ye-bar i,.yev .ye-bar.ye-pctl i{min-width:0}
.yev .ye-lineup{display:grid;grid-template-columns:9.5em repeat(var(--ye-n),minmax(0,1fr));gap:.5em 1em;align-items:center;padding:.52em .3em;border-top:var(--yg-line)}
.yev .ye-lineup>span{color:var(--yg-sub);font-weight:600}
.yev .ye-lineup .ye-actions{justify-content:flex-start}
.yev .ye-lineup small{font-weight:400}
.yev .ye-leadrow{align-items:start}
.yev .ye-leadrow small{display:block;margin:.15em 0}
.yev .ye-tactic .ye-cases{margin-top:.5em}
.yev .ye-tactic .ye-grade .ye-flex{align-items:baseline}
@container(max-width:55em){
  .yev .ye-base{display:block}
  .yev .ye-base .face{display:none}
  .yev .ye-lineup{grid-template-columns:6.3em repeat(var(--ye-n),minmax(0,1fr));gap:.5em}
}
@container(max-width:38em){
  .yev .ye-lineup{grid-template-columns:repeat(var(--ye-n),minmax(0,1fr));padding-inline:0}
  .yev .ye-lineup>span{grid-column:1/-1}
  .yev .ye-lineup .ye-actions{align-items:stretch;flex-direction:column}
  .yev .ye-chart .ye-axis>span:first-child,.yev .ye-chart .ye-axis>span:last-child{display:none}
}
`;

  function snapshot(m){
    const {d,r,k,I,O,p,all,base}=m;
    if(!r||!d.season||!d.club||!d.career||day(cutoff(d))==null)return null;
    const o={v:2,revision:3,owner:owner(d),date:cutoff(d),slot:k,ip:I,op:O,base:base?base.key:'',pid:r.key,
      clubKey:r.clubKey,source:r.source,lg:r.league,team:r.club,ageDays:r.ageDays,full:!!(r.fit&&r.fit.coverage===1),minutes:r.minutes,
      ipFit:r.fit?round(r.fit.lo):null,opFit:r.off?round(r.off.lo):null,form:r.form==null?null:round(r.form),
      sample:r.n,status:r.status,price:r.price,budget:p.budget,total:all.length,top:all.slice(0,5).map(x=>x.key),basis:m.mode};
    o.key=JSON.stringify([o.date,k,I,O,o.base,r.key]);return o;
  }
  function validSnap(x,d){
    return !!x&&x.v===2&&own(plans,x.slot)&&typeof x.base==='string'&&/^n_[a-z0-9_]+$/.test(x.ip)&&/^n_[a-z0-9_]+$/.test(x.op)&&x.owner===owner(d)&&day(x.date)!=null&&day(cutoff(d))!=null&&x.date<=cutoff(d)&&
      /^i[1-9]\d{0,18}$/.test(x.pid)&&own(plans,x.slot)&&own(statusText,x.status)&&typeof x.ip==='string'&&typeof x.op==='string'&&
      typeof x.team==='string'&&typeof x.lg==='string'&&typeof x.key==='string'&&count(x.ageDays,30)!=null&&
      ['minutes','ipFit','opFit','form'].every(k=>x[k]===null||finite(x[k],0,k==='minutes'?12000:100)!=null);
  }
  function review(m,items){
    return items.filter(x=>validSnap(x,m.d)&&x.slot===m.k)
      .sort((x,y)=>y.date.localeCompare(x.date)).map(x=>{
        const now=m.all.find(t=>t.key===x.pid),mine=m.squad.find(t=>id(t.id)===x.pid);
        const days=day(cutoff(m.d))-day(x.date);
        let state='새 관찰 대기',gain=null,change=null;
        if(mine)state='우리 선수단 합류';
        else if(!now)state='현재 명단 밖';
        else if(!now.clubKey||!x.clubKey||!x.lg||!now.league)state='구단·리그 확인 필요';
        else if(now.clubKey!==x.clubKey||now.league!==x.lg)state='팀·리그 변경';
        else if(now.source!==x.source)state='자료 출처 변경';
        else if(now.ageDays>14)state='자료 갱신 필요';
        else if(days>0&&days+x.ageDays-now.ageDays>0){
          if(x.minutes==null||now.minutes==null||now.minutes<x.minutes)state='누적 기준 확인 필요';
          else {
            state='후속 관찰';gain=now.minutes-x.minutes;
            const v=own(m.roles,x.ip)?fit(now.visible,m.roles[x.ip]):null;
            if(v&&v.coverage===1&&x.ipFit!=null&&x.full===true)change=round(v.lo-x.ipFit);
          }
        }
        return {x,days,state,gain,change,now,name:str(mine&&mine.name)||str(now&&now.name)||'선수 '+x.pid.slice(1)};
      });
  }

  // scobs v2. A single career key covers all clubs and seasons, with an explicit
  // owner on each record. Only the projection below ever reaches storage.
  const journalColumns='v owner date slot ip op base pid clubKey source lg team ageDays full minutes ipFit opFit form sample status price budget total top'.split(' ');
  const journalKey=x=>JSON.stringify([x.date,x.slot,x.ip,x.op,x.base,x.pid]);
  const journalMax=60,journalBytes=60*1024;
  function journalSize(key,text){
    // Count both the app's UTF-16 quota and UTF-8 bytes, including the key.
    return Math.max((key.length+text.length)*2,new TextEncoder().encode(key+text).byteLength);
  }
  function journalEncode(rows){
    return JSON.stringify(rows.map(row=>{const a=journalColumns.map(k=>row[k]);if(row.sl)a.push(row.sl);return a;}));
  }
  function journalDecode(raw,d){
    if(raw===null)return [];
    if(raw.length>journalBytes)throw Error('size');
    const values=JSON.parse(raw);
    if(!Array.isArray(values)||values.length>journalMax)throw Error('records');
    return values.map(a=>{
      if(!Array.isArray(a)||![journalColumns.length,journalColumns.length+1].includes(a.length))throw Error('format');
      const row=Object.fromEntries(journalColumns.map((k,n)=>[k,a[n]]));
      if(a.length>journalColumns.length){
        row.sl=a[journalColumns.length];
        if(!Array.isArray(row.sl)||row.sl[0]!==1)throw Error('player');
      }
      const [career,club,season]=JSON.parse(row.owner);
      row.key=journalKey(row);
      if(career!==d.career||!validSnap(row,{career,club,season,gameDate:'9999-12-31'})||
         typeof row.clubKey!=='string'||typeof row.source!=='string'||!Array.isArray(row.top))throw Error('record');
      return row;
    });
  }
  let journalTemp, journalToast, journalPending;
  function journalRead(d){
    const key=Y.careerKey(d,'scobs'),stamp=owner(d),book={key,stamp,date:cutoff(d),rows:[],raw:null};
    let persistent=false;
    try { persistent=typeof navigator.locks?.request==='function'; } catch(_) {}
    if(!persistent){
      if(!journalTemp||journalTemp.stamp!==stamp)journalTemp={stamp,rows:[]};
      return {...book,temporary:true,rows:journalTemp.rows};
    }
    try {
      const parked=JSON.parse(localStorage.getItem('yagobi.park.idx')||'{}');
      if(parked&&Object.hasOwn(parked,d.career))return {...book,issue:'창고에서 이 커리어를 불러온 뒤 다시 열어 주세요.'};
      book.raw=localStorage.getItem(key);
      book.rows=journalDecode(book.raw,d);
    } catch(_){book.issue='일지를 읽지 못했어요. 저장소와 백업을 확인해 주세요.';}
    return book;
  }
  function journalBind(ctx){
    const d=ctx.d,b=journalRead(d),same=x=>x&&x.stamp===b.stamp&&x.date===b.date;
    if(!same(journalPending))journalPending=null;
    if(!same(journalToast))journalToast=null;
    if(b.rows.some(x=>x.date>b.date))b.issue='날짜를 되돌렸어요. 나중 기록은 숨기고 저장과 정리는 잠시 멈춰요.';
    if(!d.season||day(b.date)==null)b.issue='시즌과 게임 날짜를 확인한 뒤 저장할 수 있어요.';
    b.size=journalSize(b.key,journalEncode(b.rows));
    ctx.journal=b;
    ctx.items=b.rows.filter(x=>validSnap(x,d));
    ctx.journalButtons=new Map();
    ctx.save=x=>journalCommit(ctx,x,false);
    return ctx;
  }
  function journalButton(ctx,m,r=m.r){
    if(!r)return '';
    const x=snapshot({...m,r}),b=ctx.journal;
    const saved=!!x&&(ctx.items||[]).some(t=>t.key===x.key&&validSnap(t,m.d));
    if(x&&ctx.journalButtons)ctx.journalButtons.set(x.pid,x);
    return '<button type="button" class="ghost sm" data-yej="save.'+esc(r.key)+'"'+
      (saved||!x||b?.issue?' disabled':'')+'>'+(saved?'✓ 기록 완료':'일지에 저장')+'</button>';
  }
  function journalFits(key,rows){
    return rows.length<=journalMax&&journalSize(key,journalEncode(rows))<=journalBytes;
  }
  // At the limit, show precisely which entries will be removed. A later
  // explicit click is required. Another window invalidates the proposal.
  function journalPrune(b,x){
    const rows=b.rows.slice().sort((a,c)=>a.date.localeCompare(c.date));
    const dropped=[];
    do {if(!rows.length)return null;dropped.push(rows.shift());}
    while(!journalFits(b.key,x?rows.concat(x):rows));
    return {dropped,rows};
  }
  function journalNotice(ctx){
    const b=ctx.journal;
    if(!b)return '';
    const msg=b.issue||journalToast?.message||'';
    const pending=journalPending&&journalPending.raw===b.raw?journalPending.item:null;
    const full=pending||b.rows.length>=journalMax||b.size>=journalBytes;
    const plan=full&&!b.issue?journalPrune(b,pending):null;
    let html=msg?'<span role="status">'+esc(msg)+'</span>':'';
    if(b.temporary)html+='<span>여러 창을 잠글 수 없어 이 창에서만 기록해요. 창을 닫거나 커리어를 바꾸면 사라져요.</span>';
    if(plan){
      const n=plan.dropped.length;
      html+='<span>커리어 전체에서 가장 오래된 '+n+'건('+esc(plan.dropped[0].date)+
        (n>1?' ~ '+esc(plan.dropped[n-1].date):'')+')을 지워요.'+
        (pending?' 정리하면 방금 선택한 기록을 저장해요.':'')+'</span>'+
        '<button type="button" class="ghost sm" data-yej="clean">오래된 기록 정리</button>';
      if(pending)html+='<button type="button" class="ghost sm" data-yej="cancel">저장 취소</button>';
    }
    return html?'<div class="ye-flex ye-jnotice">'+html+'</div>':'';
  }
  function journalCommit(ctx,item,clean){
    const b=ctx.journal,d=ctx.d;
    const current=()=>Y.state.data===d&&Y.state.view==='scout'&&Y.state.scTab==='evidence'&&
      !yeLocked(d)&&owner(d)===b.stamp&&cutoff(d)===b.date;
    if(!current()||b.issue||(!clean&&!item)||item&&(!validSnap(item,d)||item.date!==b.date))return;
    const report=message=>{
      if(!current())return;
      journalToast={stamp:b.stamp,date:b.date,message};
      Y.renderScout(d);
    };
    const inside=async()=>{
      if(!current()||Y.state.noClub)return;
      if(item&&!clean){
        if(!Y.mods.slplayer){
          const loaded=await new Promise(ok=>Y.loadMod('slplayer',()=>ok(true),()=>ok(false)));
          if(!current()||Y.state.noClub)return;
          if(!loaded||!Y.mods.slplayer)return report('선수 모듈을 열 수 없어 저장을 보류했어요.');
        }
        item=Y.mods.slplayer.capture(ctx,item);
      }
      const fresh=journalRead(d);
      if(fresh.issue||!!fresh.temporary!==!!b.temporary)return report('일지를 다시 열고 확인해 주세요.');
      const rows=fresh.rows;
      // Merge only append-only races. A deletion, restore or cleanup seen
      // during lock acquisition must never be overwritten by a stale view.
      if((clean&&b.raw!==fresh.raw)||b.rows.some((x,i)=>!rows[i]||x.owner!==rows[i].owner||x.key!==rows[i].key))
        return report('다른 창에서 일지가 바뀌었어요. 내용을 확인한 뒤 다시 눌러 주세요.');
      if(rows.some(x=>x.date>b.date))return report('이전 날짜에는 저장하거나 정리하지 않아요.');
      if(item&&rows.some(x=>x.owner===item.owner&&x.key===item.key))return report('이미 저장한 기록이에요.');
      let next=rows;
      if(clean){
        const plan=journalPrune(fresh,item);
        if(!plan)return report('정리할 기록이 없어요.');
        next=plan.rows;
      }
      if(item)next=next.concat(item);
      if(!journalFits(b.key,next)){
        if(!journalPrune(fresh,item))return report('이 기록 한 건이 용량 한도를 넘어요.');
        journalPending={stamp:b.stamp,date:b.date,raw:fresh.raw,item};
        return report('일지 한도는 커리어당 60건, 60 KB예요. 기존 기록은 그대로예요.');
      }
      const raw=journalEncode(next);
      if(fresh.temporary)journalTemp.rows=next;
      else {
        if(localStorage.getItem(b.key)!==fresh.raw)return report('일지가 바뀌었어요. 다시 확인해 주세요.');
        localStorage.setItem(b.key,raw);
        if(localStorage.getItem(b.key)!==raw)throw Error('write');
      }
      journalPending=null;
      report(item?(fresh.temporary?'이 창에 기록했어요.':'관찰 일지에 저장했어요.'):'오래된 기록을 정리했어요.');
    };
    const fail=()=>report('저장하지 못했어요. 기기의 여유 공간과 백업을 확인해 주세요.');
    try {
      if(b.temporary)inside().catch(fail);
      else navigator.locks.request(b.key,inside).catch(fail);
    } catch(_){fail();}
    return '일지를 확인하고 있어요.';
  }
  function journalControl(ctx,e){
    const el=e.target.closest?.('[data-yej]');
    if(!el||e.type!=='click'||!ctx?.journal||el.disabled)return false;
    const [op,k]=el.dataset.yej.split('.'),b=ctx.journal;
    if(op==='save')journalCommit(ctx,ctx.journalButtons.get(k),false);
    else if(op==='clean'){
      const pending=journalPending?.raw===b.raw?journalPending.item:null;
      if(pending||b.rows.length>=journalMax||b.size>=journalBytes)journalCommit(ctx,pending,true);
    } else if(op==='cancel'){journalPending=journalToast=null;Y.renderScout(ctx.d);}
    else if(op==='trend'){ctx.choice.jTrend=decodeURIComponent(k);Y.renderScout(ctx.d);}
    return true;
  }

  function journalChart(reviews,m){
    const focus=reviews.find(t=>t.x.key===m.q.jTrend)||reviews.find(t=>t.x.pid===m.q.jTrend)||reviews[0];
    if(!focus)return '';
    const a=focus.x,series=new Map();
    for(const {x} of reviews)if(x.pid===a.pid&&x.ip===a.ip&&x.source===a.source&&x.lg===a.lg&&x.clubKey===a.clubKey&&x.ipFit!=null&&x.full)
      series.set(x.date,x.ipFit);
    const data=[...series].sort(([a],[b])=>a.localeCompare(b));
    const n=data.length,first=data[0],last=data[n-1],subject='공격 역할 하한 · '+esc(m.roles[a.ip]?.[0]||'역할 미상');
    if(n===0)return '<div class="ye-jplot"><div><b>'+esc(focus.name)+'</b><small>'+subject+'</small></div><span>공개 항목이 모두 확인된 날부터 그려요.</span></div>';
    const low=Math.max(0,Math.min(...series.values())-3),high=Math.min(100,Math.max(...series.values())+3);
    const at=([date,v])=>[(n===1?140:8+(day(date)-day(first[0]))*264/(day(last[0])-day(first[0]))).toFixed(1),
      (8+(high-v)*54/(high-low)).toFixed(1)];
    const path=data.map(t=>at(t).join(',')).join(' ');
    const dots=data.map(t=>{const [cx,cy]=at(t);return '<circle cx="'+cx+'" cy="'+cy+'" r="3"><title>'+esc(t.join(' · '))+'</title></circle>';}).join('');
    return '<div class="ye-jplot"><div><b>'+esc(focus.name)+'</b><small>'+subject+'</small>'+
      '<strong>'+fmt(first[1])+(n>1?' → '+fmt(last[1]):'')+'</strong><small>'+n+'일 기록'+(n===1?' · 두 번째 기록부터 선으로 이어요.':'')+'</small></div>'+
      '<div><svg role="img" aria-label="날짜별 역할 하한 '+esc(data.map(t=>t.join(' ')).join(', '))+'" viewBox="0 0 280 70">'+
      '<polyline fill="none" stroke="currentColor" stroke-width="2" points="'+path+'"/>'+dots+'</svg>'+
      '<small class="ye-flex"><span>'+first[0]+'</span>'+(n>1?'<span>'+last[0]+'</span>':'')+'</small></div></div>';
  }
  function diary(ctx,m){
    const all=review(m,ctx.items||[]),n=all.length,page=Math.min(Math.max(0,Math.ceil(n/5)-1),m.q.logPage||0),b=ctx.journal;
    const totals=b?'커리어 전체 '+b.rows.length+' / 60건 · '+(b.size/1024).toFixed(1)+' / 60 KB':'';
    const cards=all.slice(page*5,page*5+5).map(y=>{
      const {x,now}=y;
      return '<article class="ye-jrow"><div><b>'+esc(y.name)+'</b><small>'+esc(x.team||'소속 미상')+' · '+esc(x.date)+'</small>'+
        '<small>'+esc(m.roles[x.ip]?.[0]||'역할 미상')+' / '+esc(m.roles[x.op]?.[0]||'역할 미상')+'</small></div>'+
        '<div><b class="ye-status '+x.status+'">'+symbols[x.status]+' '+statusText[x.status]+'</b><small>'+esc(y.state)+'</small></div>'+
        '<div><small>당시 경기 지수</small><b>'+fmt(x.form)+'</b><small>출전 '+(x.minutes==null?'미상':x.minutes.toLocaleString('ko-KR')+'분')+'</small></div>'+
        '<div><small>누적 출전 변화</small><b>'+(y.gain==null?'—':'+'+y.gain.toLocaleString('ko-KR')+'분')+'</b></div>'+
        '<div><small>공격 하한 변화</small><b>'+signed(y.change)+'</b></div>'+
        '<div class="ye-flex"><button type="button" class="ghost sm" data-yej="trend.'+encodeURIComponent(x.key).replace(/\./g,'%2E')+'">흐름 보기</button>'+
        (now?btn('recall.'+x.pid+'.'+x.ip+'.'+x.op+'.'+x.base,'다시 보기',null,'ghost sm'):'')+'</div></article>';
    }).join('');
    return '<div class="ye-journal"><div class="ye-flex"><h3>'+esc(m.k)+' 관찰 일지 · '+n+'건</h3><small>'+esc(m.d.season||'시즌 미상')+(totals?' · '+totals:'')+'</small></div>'+
      journalChart(all,m)+(cards||'<p class="empty">후보에서 선수를 골라 ‘일지에 저장’을 눌러 주세요.</p>')+
      (n>5?'<div class="ye-pages">'+btn('logprev','‹ 이전',null,'ghost sm',!page)+'<b>'+(page+1)+' / '+Math.ceil(n/5)+'</b>'+btn('lognext','다음 ›',null,'ghost sm',page*5+5>=n)+'</div>':'')+
      '<small>같은 시즌·구단·리그·출처의 후속 기록만 비교해요. 공개 범위가 좁아져도 역할 하한은 오를 수 있어요.</small></div>';
  }
  const journalCSS=[
    '.yev .ye-journal{display:grid;gap:.8em;min-width:0;text-align:left}',
    '.yev .ye-jnotice,.yev .ye-jplot{margin:.6em 0;padding:.8em 1em;background:var(--yg-paper);color:var(--yg-ink);border:1px solid var(--yg-rule)}',
    '.yev .ye-jnotice,.yev .ye-journal .ye-flex{flex-wrap:wrap;gap:.6em}',
    '.yev .ye-jplot{display:grid;grid-template-columns:minmax(12em,1fr) minmax(11em,1.5fr);gap:1em;align-items:center;max-width:55em}',
    '.yev .ye-jplot svg{display:block;color:var(--yg-key);fill:currentColor;width:100%;max-width:34em}',
    '.yev .ye-jplot strong{display:block;font-family:var(--yg-num);font-size:1.4em;margin:.25em 0}',
    '.yev .ye-jrow{display:grid;grid-template-columns:2fr 1.15fr 1fr 1fr 1fr 1.3fr;align-items:center;gap:.8em;padding:.8em 0;border-top:1px solid var(--yg-rule)}',
    '.yev .ye-journal small{display:block;line-height:1.6}.yev .ye-journal .ye-flex{display:flex;justify-content:space-between}',
    '.yev .ye-journal :is(div,b,small){min-width:0;white-space:normal;overflow-wrap:anywhere}',
    '.yev .ye-journal button{white-space:normal}',
    '@container (max-width:68em){.yev .ye-jrow{grid-template-columns:1.6fr 1fr 1fr}}',
    '@container (max-width:40em){.yev .ye-jrow{grid-template-columns:1fr 1fr}.yev .ye-jplot{grid-template-columns:1fr}}'
  ].join('\n');

  // First-year scenarios only. Keep typed amounts in display units, in memory.
  const costLabels={fee:'보장 이적료',wage:'주급',agent:'계약금·수수료',bonus:'첫해 최대 옵션',sale:'매각 수입',old:'기존 선수 주급'};
  function contractRate(m){
    // The host's moneyRate derives the display scale for 원 and ₩ budgets.
    if(!/[원₩]/.test(str(m.transferBudget))||!(m.transferBudgetRaw>0))return 1;
    const ratio=Y?.state?.data?.market===m&&Y.moneyRate?Y.moneyRate():
      money(m.transferBudget)?.n/m.transferBudgetRaw;
    return Number.isFinite(ratio)&&ratio>0?ratio:1;
  }
  const wagePeriodRE=/p\s*\/\s*(?:w(?:eek)?|a(?:nnum)?|y(?:ear)?)\b|\/(?:주|년)|주급|연봉|매주|연간|주당|연당|per\s+(?:week|year|annum)\b/i;
  function wageBudget(m={}){
    const texts=[m.wageLeft,m.wageBudget,m.wages].map(str);
    const periodText=texts.find(t=>wagePeriodRE.test(t)||/p\s*\/\s*\w|월급|일급|\/월|\/일/i.test(t));
    const tag=periodText?.match(wagePeriodRE)?.[0];
    const period=!periodText?'pw':!tag?null:/주|w/i.test(tag)?'pw':'pa';
    const unit=texts.map(t=>t.match(/[£€$₩]/)?.[0]||(/[원억만천]/.test(t)?'₩':'')).find(Boolean)||
      transferBudget(m)?.unit||'';
    let n=null;
    if(period&&unit){
      if(m.wageLeftRaw!=null){
        // scWageOver compares wageLeftRaw with one week's pay, even on annual displays.
        const raw=finite(m.wageLeftRaw,-1e15,1e15);
        if(raw!=null){
          const v=raw*(unit==='₩'?contractRate(m):1)*(period==='pa'?52:1);
          if(Number.isSafeInteger(Math.round(v)))n=Math.round(v);
        }
      }else{
        const text=texts[0].replace(wagePeriodRE,'').trim();
        const value=money(text.replace(/^[-−]\s*/, ''));
        if(value?.unit===unit)n=/^[-−]/.test(text)?-value.n:value.n;
      }
    }
    return {unit,period,n};
  }
  // User-entered amounts follow the v3 grammar, independently of the host's permissive quote reader.
  // Shift decimal digits before converting to Number so e.g. 1.3333K cannot be rounded to an integer.
  function amount(v,unit){
    if(typeof v!=='string'||v.length>35||!['£','€','$','₩'].includes(unit))return null;
    let s=v.trim().normalize('NFKC');
    if(!s||/\d\s+\d/.test(s))return null;
    if(s[0]===unit)s=s.slice(1).trim();
    if(/[£€$₩]/.test(s))return null;
    if(unit==='₩'&&s.endsWith('원'))s=s.slice(0,-1).trim();
    const num='(\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.(\\d{1,6}))?';
    const scale=(digits,fraction='',places=0)=>{
      if(/[1-9]/.test(fraction.slice(places)))return NaN;
      return Number(digits.replace(/,/g,'')+fraction.slice(0,places).padEnd(places,'0'));
    };
    let value=NaN;
    if(unit==='₩'&&/[억만천]/.test(s)){
      let last=9;
      value=0;
      while(s){
        const a=s.match(new RegExp('^'+num+'\\s*([억만천]|$)'));
        if(!a)return null;
        const places={억:8,만:4,천:3,'':0}[a[3]];
        if(places>=last)return null;
        value+=scale(a[1],a[2],places);last=places;
        s=s.slice(a[0].length).trim();
      }
    }else{
      const a=s.match(new RegExp('^'+num+'\\s*([KMB]?)$','i'));
      if(a)value=scale(a[1],a[2],{K:3,M:6,B:9,'':0}[a[3].toUpperCase()]);
    }
    return Number.isSafeInteger(value)&&value>=0&&value<=9999999999999?value:null;
  }
  function deal(v,limit,unit,period='pw'){
    if(!v||!['£','€','$','₩'].includes(unit)||!['pw','pa'].includes(period))return null;
    const take=k=>amount(v[k],unit);
    const [fee,wage,agent,bonus,sale,old]=Object.keys(costLabels).map(take);
    if([fee,wage,agent,bonus].some(n=>n==null)||
       ['sale','old'].some(k=>v[k]!=null&&String(v[k]).trim()&&take(k)==null))return null;
    const factor=period==='pa'?1:52,fixed=fee+wage*factor+agent;
    return {fixed,high:fixed+bonus,head:limit?.unit===unit&&Number.isFinite(limit.n)?limit.n-fee:null,
      net:sale==null||old==null?null:fixed-sale-old*factor};
  }
  function contractUnit(m){
    return m.p.budget?.unit||wageBudget(m.d?.market).unit||m.r?.price?.unit||'';
  }
  function offerScope(m){
    const d=m.d||{};
    return JSON.stringify([d.career,d.club,d.season,str(d.gameDate).slice(0,10)]);
  }
  function dealKey(m){
    if(!m.r)return '';
    const r=m.r;
    return JSON.stringify([offerScope(m),r.key,r.clubKey,r.club,r.price?.unit||'',
      contractUnit(m),wageBudget(m.d?.market).period]);
  }
  function offers(m){
    const q=m.q,scope=offerScope(m);
    if(q.offerScope!==scope){
      q.offerScope=scope;delete q.offers;delete q.undo;delete q.draft;delete q.draftKey;delete q.computed;
    }
    return q.offers||(q.offers=Object.create(null));
  }
  function draft(m){return offers(m)[dealKey(m)]||{};}
  function setDraft(m,v){
    if(!m.r)return;
    const rows=offers(m),key=dealKey(m);
    if(v===null){delete rows[key];delete m.q.draft;delete m.q.draftKey;}
    else {m.q.draft=rows[key]={...v};m.q.draftKey=key;}
  }
  function summaryOf(m,x){
    if(!x)return null;
    const chosen={...m,r:x},w=wageBudget(m.d?.market);
    return deal(draft(chosen),m.p.budget,contractUnit(chosen),w.period);
  }
  function contractEdit(q,m,k,v,value){
    if(!m.r)return;
    const key=dealKey(m),values={...draft(m)};
    if(k==='extras'){q.extras=!q.extras;return 'paint';}
    if(k==='calc'){q.computed=true;q.draftKey=key;return 'paint';}
    q.computed=false;
    if(k==='clear'){
      if(Object.keys(values).length)q.undo={key,value:values};
      setDraft(m,null);return 'paint';
    }
    if(k==='undo'){
      if(q.undo?.key!==key)return;
      setDraft(m,q.undo.value);delete q.undo;return 'paint';
    }
    if(k==='money'&&Object.hasOwn(costLabels,v)){
      values[v]=String(value??'').slice(0,36);
    }else if(k==='quote'&&['lo','hi'].includes(v)&&m.r.price&&m.r.price.unit===contractUnit(m)){
      const fee=String(m.r.price[v]);
      if(amount(fee,m.r.price.unit)==null)return;
      values.fee=fee;
    }else if(k==='zeros'){
      for(const name of ['agent','bonus'])if(!str(values[name]))values[name]='0';
    }else return;
    setDraft(m,values);delete q.undo;return k==='money'?'edit':'paint';
  }
  function opportunity(m){
    const {r,q,k}=m,mins=[900,1800,2700].includes(q.exposure)?q.exposure:1800;
    const values=runRate(r,mins).filter(x=>!['GK','CB','RB','LB','CDM'].includes(k)||!['골','도움'].includes(x[0])).slice(0,3);
    if(!values.length)return small('출전 시간별로 환산하려면 14일 이내에 확인한 900분 이상의 기록이 필요해요.');
    return '<div class="ye-flex"><b>출전 시간별 환산</b>'+select('exposure','가정한 출전 시간',
      [900,1800,2700].map(x=>[String(x),commas(x)+'분']),String(mins))+'</div>'+
      '<div class="ye-cost-rate">'+values.map(([name,n])=>'<span>'+esc(name)+' <b>'+fmt(n)+'</b></span>').join('')+'</div>'+
      small('지금의 90분당 기록이 이어진다고 가정해요. 리그 차이와 성장 효과는 반영하지 않아요.');
  }
  function contractGraph(v,x,unit,annual,budget){
    const amounts=[['이적료',amount(v.fee,unit)], [annual?'연봉':'주급 × 52',amount(v.wage,unit)*(annual?1:52)], ['계약금·수수료',amount(v.agent,unit)]];
    const cap=x.head==null?null:budget.n,scale=Math.max(x.fixed,cap||0,1);
    const pct=n=>(100*Math.max(0,Math.min(n/scale,1))).toFixed(4)+'%';
    const stack=amounts.map(([,n],i)=>'<i class="ye-seg'+i+'" style="width:'+pct(n)+'"></i>').join('');
    const line=cap==null?'':'<i class="ye-limit" style="left:'+pct(cap)+'"></i>';
    const labels=amounts.map(([label,n],i)=>'<span><i class="ye-seg'+i+'"></i>'+label+' <b>'+cash(unit,n)+'</b></span>').join('');
    return '<div class="ye-cost-graph"><div class="ye-flex"><b>첫해 보장 지출</b><strong>'+cash(unit,x.fixed)+'</strong></div>'+
      '<div class="ye-stack" aria-hidden="true">'+stack+line+'</div><div class="ye-cost-key">'+labels+'</div>'+
      small(cap==null?'이적 예산을 확인할 수 없어 예산선은 생략했어요.':
        '세로선은 이적 예산이에요. 첫 구간인 보장 이적료만 예산과 비교해요.')+'</div>';
  }
  function bill(m){
    if(!m.r)return empty('선택한 선수가 현재 후보에서 빠졌어요.');
    const {q,p}=m,w=wageBudget(m.d?.market),annual=w.period==='pa',unit=contractUnit(m);
    const v=draft(m),x=deal(v,p.budget,unit,w.period);
    const period=annual?'연봉':'주급',suffix=annual?'p/a':'p/w';
    const keys=Object.keys(costLabels);
    const missing=keys.slice(0,4).filter(k=>!str(v[k]));
    const wrong=keys.filter(k=>str(v[k])&&amount(v[k],unit)==null);
    const names=list=>list.map(k=>costLabels[k].replace('주급',period)).join(' · ');
    if(wrong.length)return '<div role="alert" class="ye-cost-over">'+names(wrong)+' 금액을 확인해 주세요. '+
      esc(unit)+' 단위로 0 이상, 13자리 이내의 정수가 되도록 입력해 주세요.</div>';
    if(!x)return '<div role="'+(q.computed&&q.draftKey===dealKey(m)?'alert':'status')+'"><b>계산에 필요한 항목</b><p>'+
      (names(missing)||'통화와 지급 주기를 확인해 주세요.')+'</p></div>';
    const check=(label,remain)=>pair(label,remain==null?'비교 보류':
      '<span class="ye-cost-'+(remain<0?'over':'ok')+'">'+(remain<0?'! 초과 ':'✓ 여유 ')+cash(unit,Math.abs(remain))+'</span>');
    return contractGraph(v,x,unit,annual,p.budget)+
      pair('옵션 포함 최대 지출',cash(unit,x.high))+check('보장 이적료 차감 후',x.head)+
      check(period+' 차감 후 · '+suffix,w.n==null||w.unit!==unit?null:w.n-amount(v.wage,unit))+
      pair('기존 선수 유지 대비 순지출',x.net==null?'계산 보류':cash(unit,x.net))+
      small('보장 지출에서 매각 수입과 기존 선수의 1년치 급여를 빼요. 두 선택값이 모두 필요해요.');
  }
  let pairBudget;
  function budgetAction(ctx,e,el){
    const q=ctx.choice;
    if(el.dataset.ye!=='two.open')return pairBudget?.handle(ctx,e,el);
    if(e.type!=='click'||el.disabled)return;
    const valid=()=>active()&&choice===q&&q.tab==='cost'&&frame?.d===Y.state.data&&!yeLocked(frame.d)&&offerScope(ctx.current.m)===offerScope(frame.current.m);
    const ready=()=>{
      if(!valid())return;
      if(!Y.mods.slbudget){q.message='자료 부족 · 두 자리 예산을 불러오지 못했어요.';Y.renderScout();return;}
      if(!pairBudget)pairBudget=Y.mods.slbudget({id,str,esc,select,btn,pair,box,small,title,labelled,stats,empty,
        poses,contractUnit,summaryOf,draft,cash,price,money,amount,offerScope,project,wageBudget,remember,focus});
      q.twoOpen=true;q.message='';Y.renderScout();
      focus(document.getElementById('view-scout'),'two.slot0');
    };
    const data=()=>{if(valid()){if(Y.mods.dbuy)ready();else Y.loadMod('dbuy',ready,ready);}};
    if(Y.mods.slbudget)data();else Y.loadMod('slbudget',data,ready);
  }
  function contract(ctx,m){
    if(m.q.twoOpen&&pairBudget)return pairBudget.panel(ctx,m);
    const {q,r,p}=m;
    if(!r)return box(empty(q.key?'선택한 선수가 현재 후보에서 빠졌어요.':'계약을 검토할 선수를 먼저 선택해 주세요.')+
      btn('tab.list','후보 찾기로',null));
    const w=wageBudget(m.d?.market),annual=w.period==='pa',unit=contractUnit(m);
    if(!unit||!w.period)return box(identity(ctx,r)+empty('금액의 통화와 지급 주기(주급 또는 연봉)를 확인해 주세요.'));
    const v=draft(m),period=annual?'연봉':'주급',suffix=annual?'p/a':'p/w';
    const fields=(start,end)=>'<div class="ye-cost-fields">'+Object.entries(costLabels).slice(start,end).map(([k,t])=>{
      const text=t.replace('주급',period);
      return labelled('<span>'+text+(start?' (선택)':'')+'</span>',
        '<input type="text" maxlength="36" autocomplete="off" aria-label="'+text+'" data-ye="money.'+k+
        '" placeholder="'+(start?'선택':'금액 입력')+'" value="'+esc(v[k])+'">');
    }).join('')+'</div>';
    const quote=r.price?.unit===unit?'<div class="ye-actions">'+['lo','hi'].map(k=>btn('quote.'+k,
      (k==='lo'?'시세 하한 ':'시세 상한 ')+cash(unit,r.price[k],true),null,'',amount(String(r.price[k]),unit)==null)).join('')+'</div>':'';
    const input=box(identity(ctx,r)+'<div class="ye-flex">'+title('첫해 계약 조건')+
      small('입력 단위 '+esc(unit)+' · '+period+' '+suffix)+'</div>'+quote+fields(0,4)+
      small((annual?'연봉은 한 해 금액 그대로 써요. ':'주급은 52주로 계산해요. ')+
        (unit==='₩'?'1억 2,500만원':'260,000 또는 260K')+'처럼 입력해요. 비용이 없으면 0을 적어 주세요.')+
      '<div class="ye-actions">'+btn('extras',q.extras?'매각 조건 접기 ▴':'선수 매각도 계산 ▾',!!q.extras)+
        btn('zeros','빈 수수료·옵션에 0 입력',null)+'</div>'+
      '<div'+(q.extras?'':' hidden')+'>'+fields(4,6)+'</div>'+
      '<div class="ye-actions">'+btn('clear','비우기',null)+
      (q.undo?.key===dealKey(m)?btn('undo','되돌리기',null):'')+btn('calc','입력 확인',null,'ye-main')+'</div>'+
      small('게임 날짜가 바뀌면 선수별 입력값을 비워요. 계약은 제안하지 않아요.'));
    const review=box(title('자동 계산')+pair('선수 시세',price(r))+
      pair('이적 예산',p.budget?cash(p.budget.unit,p.budget.n):'미상')+
      pair('남은 '+period+' 예산 · '+suffix,w.n==null?'미상':cash(w.unit,w.n))+
      (r.price&&r.price.unit!==unit?small('선수 시세와 입력 통화가 달라요. 자동 환산하지 않아요.'):'')+
      '<div data-ye-result aria-live="polite">'+bill(m)+'</div>'+
      '<div class="ye-cost-exposure">'+opportunity(m)+'</div>');
    return '<div class="ye-cost">'+input+review+'</div>';
  }
  const contractCSS=`
.yev .ye-cost,.yev .ye-cost-fields{display:grid;gap:1em;grid-template-columns:repeat(auto-fit,minmax(min(100%,25em),1fr));align-items:start}
.yev .ye-cost-fields{grid-template-columns:repeat(2,minmax(0,1fr));gap:.85em .9em;margin:.8em 0}
.yev .ye-cost-fields label{display:flex;flex-direction:column;align-items:stretch;gap:.35em;justify-content:end}
.yev .ye-cost input{width:100%;min-height:2.55em;padding:.45em .65em;font:inherit;font-size:max(13px,1em);color:var(--yg-ink);background:var(--yg-inset);border:1px solid var(--yg-rule);border-radius:var(--yg-r);font-variant-numeric:tabular-nums}
.yev .ye-cost input::placeholder{color:var(--yg-sub)}
.yev .ye-cost .ye-actions{margin:.9em 0}
.yev .ye-cost .ye-ends,.yev .ye-cost .ye-flex{margin:.42em 0}
.yev .ye-cost :is(.ye-cost-exposure,[data-ye-result]){margin-top:.85em;padding-top:.72em;border-top:1px solid var(--yg-rule)}
.yev .ye-stack{position:relative;display:flex;height:1.12em;background:var(--yg-track);margin:1.1em .15em}
.yev .ye-stack i{display:block;flex-shrink:0}
.yev .ye-stack .ye-limit{position:absolute;top:-.35em;bottom:-.35em;transform:translateX(-50%);width:3px;background:var(--yg-ink);box-shadow:0 0 0 1px var(--yg-paper)}
.yev .ye-cost-key,.yev .ye-cost-rate{display:flex;gap:.45em 1em;flex-wrap:wrap;margin:.45em 0}
.yev .ye-cost-key i{display:inline-block;width:.78em;height:.78em;margin-right:.35em}
.yev .ye-seg0{background:var(--yg-key)}
.yev .ye-seg1{background:var(--yg-good)}
.yev .ye-seg2{background:repeating-linear-gradient(120deg,var(--yg-warn) 0 4px,var(--yg-track) 4px 6px)}
.yev .ye-cost-graph strong{font-size:1.22em}
.yev .ye-cost-ok{color:var(--yg-good)}.yev .ye-cost-over{color:var(--yg-bad)}
@container (max-width:25em){.yev .ye-cost-fields{grid-template-columns:1fr}}
`;

  function act(ctx,action,value){
    if(typeof action!=='string')return;
    const q=ctx.choice,[k,v,x,y,z]=action.split('.');
    const m=ctx.current?.m||model(ctx);
    if(!m)return;
    const fresh=()=>{delete q.key;q.page=0;q.proof=false;q.filter='all';q.logPage=0;q.search='';q.autoPair=false;delete q.peer;delete q.computed};
    const focusOn=t=>{fresh();clearFilters();q.key=t.key;q.opened=[t.key];q.tab='list';q.slot=m.k};
    const clearFilters=()=>{q.age='all';q.league='';q.contract='all';};
    q.message='';q.trayMsg='';
    if(k==='tab'||k==='offer'){delete q.twoOpen;if(q.two)q.two.include=false;}
    if(k==='return')return 'return';
    if(k==='slot'&&m.valid.some(t=>t.k===value)){
      q.slot=value;delete q.base;delete q.ip;delete q.op;delete q.role;fresh();clearFilters();q.opened=[];
    }else if(k==='mode'&&['manual','a','b'].includes(value)||k==='shape'&&['a','b'].includes(v)||k==='default'){
      q.mode=k==='mode'?value:k==='default'?'manual':v;
      if(q.mode==='manual'){delete q.ip;delete q.op;delete q.role}
    }else if(k==='roles'){q.rolesOpen=!q.rolesOpen}
    else if((k==='ip'||k==='op')&&m[k].includes(value)){
      q.ip=m.I;q.op=m.O;q[k]=value;q.mode='manual';q.slot=m.k;
    }else if(k==='tab'&&own(nav,v)){
      q.tab=v;if(v==='tactic'){q.autoPair=false;delete q.peer}
    }else if(k==='filter'&&own(m.counts,value)){const s=q.search;fresh();q.search=s;q.filter=value}
    else if(k==='find'){const f=m.filter;fresh();q.search=String(value||'').slice(0,70);q.filter=f;return 'find'}
    else if(k==='reset'){fresh();clearFilters();q.sort='';q.dir=''}
    else if(k==='pick'&&m.rows.some(t=>t.key===v)){q.key=v;q.proof=false;q.autoPair=false;delete q.peer}
    else if(k==='player'&&m.pool.some(t=>t.key===value)){q.key=value;}
    else if(k==='quick'&&v){
      if(!m.all.some(t=>t.key===v))return;
      q.tab='tactic';q.key=v;q.autoPair=true;if(!q.base&&m.base)q.base=m.base.key;delete q.peer;return 'paint';
    }else if(k==='jump'||k==='offer'){
      const t=m.all.find(t=>t.key===v);if(!t)return;
      focusOn(t);if(k==='offer')q.tab='cost';
    }else if(k==='pin'&&m.all.some(t=>t.key===v)){
      const pin=m.pins.map(x=>x.key);
      if(pin.includes(v))pin.splice(pin.indexOf(v),1);
      else if(pin.length<3)pin.push(v);
      else q.trayMsg='최대 3명까지 비교할 수 있어요. 담은 이름을 눌러 빼세요.';
      (q.pins||(q.pins={}))[m.k]=pin;q.autoPair=false;delete q.peer;
    }else if(k==='clearPins'){if(q.pins)q.pins[m.k]=[];q.autoPair=false;delete q.peer}
    else if(k==='openboard'||k==='quick'){
      q.tab='tactic';q.autoPair=k==='quick';delete q.peer;
    }else if(k==='prev'||k==='next'){delete q.key;q.page=cap(m.page+(k==='prev'?-1:1),m.pages-1);q.proof=false;delete q.peer}
    else if(k==='apply'&&['a','b'].includes(v)){
      if(!q.base&&m.base)q.base=m.base.key;
      const selected=m.board.find(t=>t.key===m.r?.key)||m.board[0];if(!selected)return;
      focusOn(selected);q.mode=v;
    }else if(k==='base'&&m.options.some(x=>x.key===value)){q.base=value}
    else if(k==='proof')q.proof=!q.proof;
    else if(k==='peer'&&m.all.some(t=>t.key===value&&t.league&&t.league===m.board[0]?.league))q.peer=value;
    else if(k==='exposure'&&['900','1800','2700'].includes(value))q.exposure=Number(value);
    else if(['money','quote','zeros','extras','clear','undo','calc'].includes(k)){
      if(m.r)q.key=m.r.key;
      return contractEdit(q,m,k,v,value);
    }
    else if(k==='save'){
      const item=snapshot(m);
      if(item&&!(ctx.items||[]).some(s=>s.key===item.key&&validSnap(s,m.d))){
        q.message=ctx.save?(ctx.save(item)||'일지에 저장했어요.'):'기록 저장소를 확인하세요.';
      }
    }else if(k==='logprev'||k==='lognext'){q.logPage=cap((q.logPage||0)+(k==='lognext'?1:-1),999)}
    else if(k==='recall'&&m.all.some(t=>t.key===v)&&m.ip.includes(x)&&m.op.includes(y)){
      const snap=(ctx.items||[]).find(t=>validSnap(t,m.d)&&t.pid===v&&t.slot===m.k&&t.ip===x&&t.op===y&&(!z||t.base===z));
      if(!snap)return;
      focusOn(m.all.find(t=>t.key===v));q.ip=x;q.op=y;q.mode='manual';delete q.base;
      if(m.options.some(t=>t.key===snap.base))q.base=snap.base;
      else if(snap.base)q.message='기록 당시 주전이 없어 현재 라인업을 기준으로 보여 드려요.';
    }else return;
    if(m.r&&['mode','shape','default','ip','op','base','tab','quick','openboard','save','pin','proof'].includes(k)){
      q.key=m.r.key;q.slot=m.k;
      if(['mode','shape','default','ip','op','base'].includes(k)){q.filter='all';if(!q.base&&m.base)q.base=m.base.key}
    }
    return 'paint';
  }
  function handle(ctx,e,el){
    const action=el.getAttribute('data-ye');
    if(!action||el.disabled)return;
    const type=action.startsWith('money.')||action==='find'?'input':['player','slot','ip','op','base','mode','filter','peer','exposure'].includes(action)?'change':'click';
    if((e.type!==type&&!(type==='input'&&e.type==='compositionend'))||e.isComposing)return;
    const out=act(ctx,action,el.value);
    if(out==='return'){
      const root=el.closest('.yev'),row=root?.querySelector('.ye-entry.ye-picked button.ye-row');
      if(row){row.focus({preventScroll:true});row.scrollIntoView({block:'center'});}
      return out;
    }
    if(out==='edit'||out==='find'){
      const root=el.closest('.yev');
      if(!root||!root.querySelector)return out;
      const target=root.querySelector(out==='find'?'[data-ye-list]':'[data-ye-result]');
      if(target){
        const cached=ctx.current?.m;
        const m=!cached?model(ctx):out==='find'?selectRows(cached):cached;if(!m)return;
        if(ctx.current)Object.assign(ctx.current,{m,slot:m.k,page:m.page});
        if(out==='find')ctx.journalButtons?.clear();
        if(out==='edit')root.querySelector('[data-ye="undo"]')?.remove?.();
        target.innerHTML=out==='edit'?bill(m):listView({...ctx,m},m,true);
      }
    }
    return out;
  }
  function focus(root,action){
    if(!root||!/^[a-zA-Z0-9_.]+$/.test(action))return;
    const hit=root.querySelector('[data-ye="'+action+'"]:not(:disabled)')||
      root.querySelector('.ye-tabs [aria-pressed=true]');
    if(hit)hit.focus({preventScroll:true});
  }

  const css=`
/* Match-overlay variables can carry a different palette. Bind them locally to the current scouting skin. */
#view-scout .yev{
 --yg-ink:var(--ink);--yg-paper:var(--panel);--yg-inset:var(--soft);--yg-sub:var(--muted);
 --yg-key:var(--acc-t,var(--acc));--yg-assist:var(--yg-key);--yg-rule:var(--line);--yg-line:1px solid var(--yg-rule);
 --yg-good:color-mix(in srgb,var(--ok) 82%,var(--ink));--yg-bad:color-mix(in srgb,var(--bad) 68%,var(--ink));
 --yg-warn:var(--warn);--yg-mid:var(--yg-warn);--yg-r:var(--r);
 --yg-track:color-mix(in srgb,var(--line) 86%,var(--ink));--yg-average:var(--soft);
 container-type:inline-size;max-width:none;margin-inline:0;color:var(--yg-ink);font-size:1rem;line-height:1.45;font-family:inherit;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.yev *{box-sizing:border-box;min-width:0}
.yev b,.yev strong{font-family:inherit;font-weight:700}
.yev .ye-id b{font-family:inherit;font-size:1.06em}
.yev :is(button,select,summary,.yer[data-scp]){cursor:pointer}
.yev :is(button,select){max-width:100%;font-family:inherit}
body #view-scout .card.yev :is(button,select,small,summary,.ye-context,.ye-controls,.ye-source,.ye-mob){font-size:max(.88rem,13px)!important;line-height:1.42!important}
.yev small,.yev .ye-context,.yev .ye-controls,.yev .ye-mob{color:var(--yg-sub)}
.yev :focus-visible{outline:var(--yg-border) solid var(--yg-key);outline-offset:2px}
.yev .ye-top,.yev .ye-gaps,.yev .ye-filters,.yev .ye-context,.yev .ye-flex,.yev .ye-actions,.yev .ye-pages,.yev .ye-controls label{display:flex;align-items:center;gap:.5em;flex-wrap:wrap}
.yev .ye-top,.yev .ye-flex,.yev .ye-context,.yev .ye-gaps{justify-content:space-between}
.yev .ye-top h3{margin:0;font-size:1.25em}
.yev .ye-filters{gap:.4em}
.yev .ye-filters button{display:flex;align-items:center;gap:.42em;white-space:normal;padding:.38em .72em}
.yev .ye-filters button.all{color:var(--yg-ink)}
.yev .ye-filters b{font-size:1.15em}
.yev .ye-filters [aria-pressed=true]{background:var(--yg-inset)!important;box-shadow:inset 0 0 0 1px currentColor}
.yev :is(.ye-filters,.ye-status) i{font-style:normal;font-weight:800}
.yev .ye-status{display:flex;align-items:center;gap:.4em;line-height:1.4}
.yev .ye-status i{display:inline-grid;place-content:center;width:1.45em;height:1.45em;background:color-mix(in srgb,currentColor 13%,var(--yg-paper));border-radius:var(--yg-r)}
#view-scout .yev .green{color:var(--yg-good)}
#view-scout .yev .amber{color:var(--yg-mid)}
#view-scout .yev .gray{color:var(--yg-sub)}
#view-scout .yev .red{color:var(--yg-bad)}
.yev .ye-gaps{margin:.6em 0 .8em;padding:.55em 0;border-block:var(--yg-line)}
.yev .ye-gaps details{flex:1 1 30em}
.yev .ye-gaps summary span{display:inline-block;color:var(--yg-sub);margin-right:1em;font-weight:400}
.yev .ye-source>div{display:flex;flex-wrap:wrap;gap:.4em 1.2em;padding:.35em 0;border-top:var(--yg-line)}
.yev .ye-source b{min-width:9em}
.yev summary{color:var(--yg-key);font-weight:700}
.yev .ye-controls{gap:.65em 1.2em;margin-bottom:.6em}
.yev .ye-controls label{max-width:100%;font-weight:600}
.yev .ye-controls select{font-weight:600;max-width:min(100%,23em)}
.yev .ye-context{margin-bottom:.75em;gap:.25em .8em}
.yev .yer{display:grid;grid-template-columns:1fr 1.95fr 1fr 1.47fr 1.27fr 2.2fr;gap:.9em;align-items:center;padding:.8em .65em .25em;border:none}
.yev .yer>*{min-width:0;white-space:normal;overflow:visible}
.yev .yer>div>small{display:block;margin-top:.16em}
.yev .ye-flex{gap:.15em .7em;justify-content:flex-start}
.yev .ye-metrics .ye-flex{justify-content:space-between}
.yev .ye-metrics>div+div{padding-left:.78em;border-inline-start:var(--yg-line)}
.yev .ye-flex small{font-weight:600}
.yev .ye-sort{padding-block:.4em;background:var(--yg-inset);scroll-margin-top:7rem}
#view-scout .yev .ye-sort button{display:inline-flex;justify-content:start;padding:.15em 0;border:none;color:var(--yg-sub);text-align:left;white-space:normal;background:none;box-shadow:none}
#view-scout .yev .ye-sort button:is(:hover,[aria-pressed=true]){color:var(--yg-key)}
.yev .ye-item{border-bottom:var(--yg-line);padding-block:.15em}
.yev .ye-item:has(.yer:hover),.yev .ye-item:has(.yer:focus-visible){background:color-mix(in srgb,var(--yg-key) 5%,var(--yg-paper))}
.yev .ye-mob{display:none}
.yev .ye-bar{display:block;position:relative;height:.46em;margin:.52em .16em .32em;background:var(--yg-track);border-radius:var(--yg-r);color:var(--yg-assist)}
.yev .ye-bar.form,.yev .ye-metrics .ye-bar{color:var(--yg-key)}
.yev .ye-bar i{display:block;position:absolute;top:0;height:100%;min-width:3px;background:currentColor;border-radius:var(--yg-r)}
.yev .ye-bar s{position:absolute;width:2px;top:-.24em;bottom:-.24em;transform:translateX(-50%);background:var(--yg-ink);box-shadow:0 0 0 1px var(--yg-paper)}
.yev .ye-bar.thin{background:repeating-linear-gradient(125deg,var(--yg-track) 0 3px,var(--yg-average) 3px 6px)}
.yev .ye-more{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.5em;align-items:center;padding:.08em .65em .56em}
.yev .ye-more details{grid-area:1/1/2/2}
.yev .ye-more summary span{color:var(--yg-sub);margin-left:.6em;font-weight:400}
.yev .ye-actions{justify-content:flex-end}
.yev .ye-more>.ye-actions{grid-area:1/2}
.yev .ye-more:has(details[open]){align-items:start}
.yev .ye-more details[open]{grid-column:1/-1}
.yev .ye-more details[open] summary{max-width:calc(100% - 24em);padding:.32em 0}
.yev .ye-more:has(details[open])>.ye-actions{align-self:start;z-index:1}
#view-scout .yev .ye-actions button{padding:.28em .68em;line-height:1.45;white-space:normal;max-width:100%;height:auto}
.yev .ye-detail{margin:.55em 0;padding:.9em 1em;background:var(--yg-inset);border-inline-start:var(--yg-border) solid var(--yg-key)}
.yev .ye-detail p,.yev .ye-notes p{margin:.65em 0 .25em}
.yev .ye-detail .ye-actions{margin-top:.5em}
.yev .ye-metrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(14em,100%),1fr));gap:1em}
.yev .ye-metrics>div{max-width:28em}
.yev .ye-pages{justify-content:center;gap:1em;margin:1em 0}
.yev .ye-notes{padding:.75em;max-width:68em}
@container(max-width:1240px){
  .yev .yer{grid-template-columns:1fr 1.55fr 1.3fr;gap:.62em 1.25em}
  .yev .ye-sort{display:flex;flex-wrap:wrap;gap:.35em 1.1em}
  .yev .ye-mob{display:block}
  .yev .ye-item{padding-block:.3em}
  .yev .ye-more{padding-top:.44em}
}
@container(max-width:660px){
  .yev .yer{grid-template-columns:1fr 1fr}
  .yev .ye-sort{display:flex}
  .yev .ye-more{display:flex;align-items:stretch;flex-direction:column}
  .yev .ye-more details[open] summary{max-width:none}
  .yev .ye-actions{justify-content:flex-start}
}
`;

  const studioCSS=`
#view-scout .yev{scroll-margin-top:5rem}
.yev .ye-studio,.yev .ye-foot,.yev .ye-ends,.yev .ye-portrait,.yev .ye-person,.yev .ye-tabs,.yev .ye-stats{display:flex;align-items:center;gap:.65em;flex-wrap:wrap}
.yev .ye-studio{gap:.65em 1.3em;border-bottom:var(--yg-line);padding:.1em 0 .6em;margin-bottom:.65em}
.yev .ye-studio>strong{font-size:1.22em}
.yev .ye-tabs{gap:0;max-width:100%}
#view-scout .yev .ye-tabs button{padding:.44em .95em;white-space:normal}
.yev .ye-tabs [aria-pressed=true],.yev button.ye-main{border-color:var(--yg-key);background:var(--yg-key);color:var(--yg-paper)}
.yev .ye-person,.yev .ye-portrait{flex-wrap:nowrap}
.yev .ye-person .face,.yev .ye-portrait .face{flex:none;max-width:2.6em}
.yev .ye-person .ye-id small,.yev .ye-chart .ye-person b{display:block}
.yev .ye-portrait{margin-bottom:.75em}
.yev .ye-name{font-size:1.1em;font-weight:750}
.yev .ye-top h3{font-size:1.08em}
.yev .ye-controls{gap:.5em .95em}
.yev .ye-controls select{max-width:min(100%,20em)}
.yev .ye-controls select:is([data-ye="ip"],[data-ye="op"]){width:14em;max-width:100%}
.yev .ye-ends,.yev .ye-foot{justify-content:space-between;padding:.34em 0;gap:.35em 1em}
.yev .ye-ends b{color:var(--yg-ink)}
.yev .ye-box{background:var(--yg-inset);padding:1em;border:var(--yg-line);border-radius:var(--yg-r)}
.yev .ye-box .ye-flex{justify-content:space-between}
.yev .ye-title{font-weight:750;font-size:1.08em}
.yev .ye-empty{padding:.9em 0;color:var(--yg-sub)}
.yev .ye-chart{margin-top:.8em}
.yev .ye-chart-line{display:grid;grid-template-columns:1.1fr 1.35fr 1.35fr .48fr;align-items:center;gap:.5em 1.45em;padding:.75em .3em;border-top:var(--yg-line)}
.yev .ye-chart-line small{display:block}
.yev .ye-axis{font-weight:700;color:var(--yg-sub);font-size:.94em;grid-template-columns:1.1fr 1.35fr 1.35fr .48fr}
.yev .ye-cases,.yev .ye-phases{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:1em;margin:1em 0}
.yev .ye-phases{grid-template-columns:repeat(2,minmax(0,1fr));margin:0 0 .9em;padding-bottom:.8em;border-bottom:var(--yg-line)}
.yev .ye-cases .ye-title{font-size:1em}
.yev .ye-cases small{display:block;margin:.4em 0}
.yev .ye-tactic,.yev .ye-cost,.yev .ye-journal{max-width:86em;margin-inline:auto}
.yev .ye-tactic .ye-status{font-size:1em}
.yev .ye-journal .ye-jplot strong{font-family:inherit}
.yev .ye-actions{flex-wrap:wrap}
.yev .ye-actions button,.yev .ye-box button{white-space:normal;overflow-wrap:anywhere}
html[data-uiskin="pixel-town"] .yev .ye-studio{position:relative}
html[data-uiskin="pixel-town"] .yev .ye-studio::after{content:"";position:absolute;inset:0 0 .36em auto;width:12em;background:linear-gradient(to right,var(--yg-paper),transparent 50%),url('/pt-stadium-art.webp') center 47%/cover no-repeat;pointer-events:none}
html[data-uiskin="pixel-town"] .yev .ye-studio::before{content:"";position:absolute;right:.6em;bottom:.36em;width:2.55em;aspect-ratio:1;background:url('/pt-people.webp') 0 0/400% 400% no-repeat;z-index:1;pointer-events:none;image-rendering:pixelated}
html[data-uiskin="pixel-town"] .yev .ye-studio>strong{font-family:PT11,var(--yg-sans)}
@container(max-width:70em){
  .yev .ye-cases{grid-template-columns:repeat(2,minmax(0,1fr))}
  .yev .ye-cases>div:last-child{grid-column:1/-1}
}
@container(max-width:55em){
  .yev .ye-chart-line{gap:.55em}
  .yev .ye-chart-line .ye-person{display:block}
  .yev .ye-chart-line .ye-person .face{display:none}
  html[data-uiskin="pixel-town"] .yev .ye-studio::before,html[data-uiskin="pixel-town"] .yev .ye-studio::after{display:none}
}
@container(max-width:38em){
  .yev .ye-cases,.yev .ye-phases{grid-template-columns:1fr}
  .yev .ye-chart-line{grid-template-columns:1fr 1fr}
  .yev .ye-chart-line>:nth-child(4){grid-area:1/2}
}
`;

  // Browser boundary. Every read starts from the current panelOwner, never from a delayed response.
  function yeOwner(d){return JSON.stringify([d.career,d.club]);}
  function yeNoClub(d){
    return !str(d?.club)||!!d.unemployed||!!d.jobless||!!Y?.state?.noClub;
  }
  function yeLocked(d){
    const m=d&&d.liveMatch&&d.liveMatch.match;
    return !d||!d.gameDate||!d.career||yeNoClub(d)||day(cutoff(d))==null||
      !!(m&&!m.done&&(m.live!==false||m.period||m.minute)&&!/^FullTime$/i.test(String(m.period||'')))||
      !!d.liveMatch?.scores?.some(x=>x&&x.mine&&x.live&&!x.done)||
      !!(Y&&Y.matchOn())||!!(typeof document!=='undefined'&&document.body.classList.contains('hts-on'));
  }
  let panelOwner='',choice={},revision=0,returnKey='';
  let frame=null,ime=null,lastDate='',seasonOwner='';
  const remembered=['tab','mode','ip','op','key','base','peer','slot','role','age','contract','league','filter','sort','dir','search'];
  function restore(key){
    const next={};
    try{
      const saved=JSON.parse(sessionStorage.getItem('yagobi.evidence.'+key)||'{}');
      for(const k of remembered)if(typeof saved[k]==='string')next[k]=k==='search'?saved[k].slice(0,70):str(saved[k]);
      next.autoPair=saved.autoPair===true;next.pins={};
      for(const slot of Object.keys(plans)){
        const ids=saved.pins?.[slot];
        if(Array.isArray(ids))next.pins[slot]=ids.filter(v=>typeof v==='string'&&/^i[1-9]\d{0,18}$/.test(v)).slice(0,3);
      }
    }catch(_){}
    return next;
  }
  function remember(){
    try{sessionStorage.setItem('yagobi.evidence.'+panelOwner,JSON.stringify({...Object.fromEntries(remembered.map(k=>[k,choice[k]])),autoPair:choice.autoPair,pins:choice.pins}));}catch(_){}
  }
  function active(){
    const s=Y.state;
    return s.view==='scout'&&s.scTab==='evidence'&&!yeLocked(s.data)&&panelOwner===yeOwner(s.data);
  }
  // Only public observations. Share the host's exclusion rules, without scTick, its ranking or its merged rows.
  function candidates(d,h,by,own,world){
    const mine=new Set((d.squad||[]).map(p=>Y.cleanName(p.name||'')));
    for(const a of d.market?.arrivals||[])if(a.player)mine.add(Y.cleanName(a.player));
    const rows=[];
    for(const [key,{p,src}] of by){
      const name=Y.cleanName(p.name);
      if(own.has(key)||mine.has(name))continue;
      if(src.world&&p.sl)src.list=1;
      rows.push({key,name,groups:h.scGroups(p.pos,p.group),src,age:p.age,lg:p.lg,raw:{club:p.club,nation:p.nation}});
    }
    h.scTransferFlags(d,rows,null,true);
    // scWorldF also cleans stale local preferences. Check validity on a detached object instead.
    const f=Y.loadJson(Y.careerKey(d,'worldf'),null);
    if(!f)return rows;
    const valid={age:[21,24,28].includes(+f.age)?+f.age:0,
      lg:f.lg&&world.some(p=>p.lg===f.lg)?f.lg:'',nat:f.nat&&world.some(p=>p.nation===f.nat)?f.nat:''};
    return rows.filter(x=>!h.scWorldOut(x,valid));
  }
  // Lineup identities only. Do not use depth-chart scores, even as a tie-break.
  function yeSlots(d,h){
    const found=new Map(),used=new Set();
    for(const row of d.lineup||[]){
      if(!row?.pos||!row.id&&!row.name)continue;
      const hits=(d.squad||[]).filter(p=>p&&id(p.id)&&(row.id?id(row.id)===id(p.id):p.name&&Y.cleanName(row.name)===Y.cleanName(p.name)));
      if(hits.length!==1||used.has(id(hits[0].id)))continue;
      const pos=Y.posName(row.pos);
      if(![...h.DK_POS,'LWB','RWB','SW','DM','LM','RM','CF'].includes(pos))continue;
      const k=Y.dkPos(row.pos);
      if(!found.has(k))found.set(k,[]);
      found.get(k).push({id:hits[0].id});used.add(id(hits[0].id));
    }
    return h.DK_POS.map(k=>({k,group:h.SC_DK2G[k],st:found.get(k)||[]}));
  }
  function yePanel(d,v,h){
    const s=Y.state,turn=++revision;
    if(s.data!==d||s.view!=='scout'||s.scTab!=='evidence')return;
    if(ime?.isConnected&&document.activeElement===ime&&frame&&owner(d)===seasonOwner&&lastDate===cutoff(d)&&!s.yeJump&&!yeLocked(d))return;
    ime=null;
    const previous=frame;frame=null;
    if(yeLocked(d)){
      delete s.yeJump;
      if(yeNoClub(d)){
        choice={};panelOwner='';returnKey='';
        v.innerHTML='<p class="empty" role="status">자료 부족 · 맡은 구단을 확인하면 영입 분석실을 다시 열 수 있어요.</p>';
        return;
      }
      let head='';try{const st=Y.scStore(d);head=h.scHeader(d,{list:[]},st,'evidence',h.scLabCur(d),h.scFormOf(d,st));}catch(_){}
      v.innerHTML=head+'<p class="empty" role="status">경기 종료 후 커리어와 날짜가 확인되면 영입 근거를 다시 보여 드려요.</p>';
      return;
    }
    const key=yeOwner(d),same=panelOwner===key&&v.querySelector('.yev'),y=window.scrollY,top=v.scrollTop;
    if(panelOwner!==key||seasonOwner!==owner(d)||lastDate>cutoff(d)){
      panelOwner=key;seasonOwner=owner(d);choice=restore(key);returnKey='';
    }
    const dayChanged=lastDate!==cutoff(d)||previous&&previous.choice!==choice;
    if(dayChanged){
      delete choice.two;delete choice.twoOpen;
      delete choice.offers;delete choice.draft;delete choice.draftKey;delete choice.undo;delete choice.computed;
      delete choice.message;delete choice.trayMsg;
    }
    lastDate=cutoff(d);
    const keep=s.slpKeep;delete s.slpKeep;
    const fromRenew=keep&&keep[0]===JSON.stringify([d.career,d.club,d.season,d.gameDate])&&!s.noClub;
    if(fromRenew){
      if(keep[2]!==choice.slot)Object.assign(choice,{slot:keep[2],key:'',ip:'',op:'',base:''});
      Object.assign(choice,{tab:'cost',search:'',age:'all',contract:'all',league:'',filter:'all'});
    }
    const pending=s.yeJump;delete s.yeJump;
    const jump=pending&&pending[0]===d.career&&pending[1]===d.club?pending[3]:null;
    if(jump){
      if(choice.slot!==pending[2]){delete choice.role;delete choice.ip;delete choice.op;delete choice.base;}
      if(choice.key!==jump){delete choice.draft;delete choice.draftKey;delete choice.computed;}
      returnKey='';
      Object.assign(choice,{tab:'list',key:jump,search:'',autoPair:false,slot:pending[2],age:'all',league:'',contract:'all',filter:'all',opened:[jump],page:0});
    }
    const store=Y.scStore(d),slots=yeSlots(d,h),enabled=Y.scSrcOn();
    if(!choice.slot&&!jump)try{const k=Y.urgList(Y.dkUrgent(d).rows)[0]?.k;if(k&&plans[k])choice.slot=k;}catch(_){}
    const world=enabled.world?Y.scWorldRows(d)||[]:[],meta=enabled.world&&Y.scWorldMeta(d);
    const worldAge=meta&&meta.date?Y.lfDays(meta.date,d.gameDate):null;
    const ageNote=!enabled.world?'전체 선수 출처가 꺼져 있어요. 전체 목록에서 켤 수 있어요.':
      !meta?'전체 선수 기록이 없어요. 전체 선수 훑기에서 후보를 확인해 보세요.':
      worldAge==null||worldAge<0||worldAge>30?'전체 선수 기록이 30일을 넘었거나 날짜를 확인할 수 없어 제외했어요.':'';
    const fo=h.scFormOf(d,store),lc=h.scLabCur(d),sx=Y.mods.scoutx;
    let lab;
    if(fo==='lab'&&sx&&sx.lab)try{lab=sx.lab(d);}catch(_){}
    const current={},model={list:[]};
    const ctx={d,slots,enabled,world,worldAge,ageNote,choice,current,jump,roles:Y.SC_ROLES,selected:s.scSlot,
      lookup:k=>model.list.find(x=>x.key===k),
      makeList:(by,own)=>model.list=(ctx.liveRows??=candidates(d,h,by,own,world)),sides:h.scSides,groups:h.scGroups,
      roleFor:k=>lab&&lab.ip(k)||store.roles[k],oopFor:k=>lab?.oop?.(k)||store.roles[k],months:h.scMonths,prices:h.scOriginalPrice,board:store.board,
      star:k=>Y.modPiece('follow','star',[k],'fw-starw')};
    ctx.dkVets=h.dkVets;
    journalBind(ctx);
    const html=render(ctx);
    frame=ctx;
    if(current.m&&choice.draftKey&&choice.draftKey!==dealKey(current.m)){
      delete choice.draftKey;delete choice.draft;delete choice.computed;
    }
    if(current.slot){choice.slot=current.slot;choice.page=current.page;}
    if(jump)remember();
    ctx.jump=null;
    const activeNode=same&&same.contains(document.activeElement)?document.activeElement:null;
    const edit=!dayChanged&&activeNode?.matches('input[data-ye]')&&
      (activeNode.dataset.ye==='find'||previous?.current?.m&&current.m&&dealKey(previous.current.m)===dealKey(current.m))?
      [activeNode.dataset.ye,activeNode.selectionStart,activeNode.selectionEnd,activeNode.selectionDirection]:null;
    const focus=activeNode?[...same.querySelectorAll('button,select,summary,[tabindex]')].indexOf(activeNode):-1;
    v.innerHTML=h.scHeader(d,model,store,'evidence',lc,fo)+html;
    h.scPipe?.(d,v);
    if(fromRenew){const entry=v.querySelector('[data-slp="deal"] button');if(entry){entry.dataset.keep=keep[1];entry.click();}}
    if(focus>=0)v.querySelectorAll('.yev :is(button,select,summary,[tabindex])')[focus]?.focus({preventScroll:true});
    if(edit){
      const field=[...v.querySelectorAll('.yev input[data-ye]')].find(i=>i.dataset.ye===edit[0]);
      if(field&&field.value===activeNode.value){field.focus({preventScroll:true});field.setSelectionRange(...edit.slice(1));}
    }
    if(returnKey&&!document.querySelector('.sc-ov')){
      v.querySelector('.yev .yer[data-scp="'+returnKey+'"]')?.focus({preventScroll:true});
      returnKey='';
    }
    if(same&&!jump){v.scrollTop=top;if(window.scrollY!==y)window.scrollTo(0,y);}
    if(jump)requestAnimationFrame(()=>{
      if(turn!==revision||!active())return;
      const row=v.querySelector('.yev details[open][data-yev-key]');
      const to=row?row.closest('article'):v.querySelector('.yev [role=status]');
      if(to)to.scrollIntoView({block:'center'});
      if(row)row.querySelector('summary').focus({preventScroll:true});
    });
  }
  function currentPlayer(k){
    const m=frame?.current.m,r=m?.rows.find(t=>t.key===k);
    if(!r)return;
    m.r=r;choice.key=k;
    const compare=document.querySelector('.yev [data-ye="quick"]');
    if(compare)compare.textContent=r.name+' 바로 비교';
    remember();
  }
  function toggle(e){
    const t=e.target;
    if(!t.isConnected||!t.closest?.('#view-scout .yev')||!active())return;
    const k=t.dataset.yevKey,info=t.dataset.yevInfo;
    if(k){
      const kept=(choice.opened||[]).filter(x=>x!==k);
      if(t.open){
        kept.push(k);
        if(!choice.opened?.includes(k))currentPlayer(k);
      }
      choice.opened=kept.slice(-12);
    }else if(['notes','sources'].includes(info))choice[info]=t.open;
  }
  // The file and map use the evidence cutoffs. Keep one sample together:
  // scModel can attach a world stats block to a different scout observation.
  const fileKeys=['g','a','kp','int','tkp','aer','svp','rating'];
  const worldIndex=new WeakMap();
  function worldSample(d,pl){
    const s=Y?.state, rows=s?.scM?.d===d&&s.scM.world;
    if(!Array.isArray(rows)||!id(pl.raw.id))return null;
    let idx=worldIndex.get(rows);
    if(!idx){
      idx=new Map();
      for(const p of rows){
        const k=id(p?.id);
        if(k)idx.set(k,idx.has(k)?null:p);
      }
      worldIndex.set(rows,idx);
    }
    const w=idx.get(id(pl.raw.id)),p=pl.raw;
    if(!w||p.name!==w.name||p.club&&w.club&&p.club!==w.club||p.clubId&&w.clubId&&String(p.clubId)!==String(w.clubId))return null;
    return w;
  }
  function squadSample(d,p){
    const rows=d?.stats?.players||[];
    const matches=id(p.id)?rows.filter(r=>r&&id(r.id)===id(p.id)):[];
    if(matches.length===1)return matches[0].s;
    if(matches.length||!p.name||d.squad?.filter(q=>q?.name===p.name).length!==1)return null;
    const byName=rows.filter(r=>r&&!id(r.id)&&r.name===p.name);
    return byName.length===1?byName[0].s:null;
  }
  function scMetrics(d,pl){
    let p=pl?.raw||pl||{};
    if(pl?.old||pl?.sticky)p={};
    else if(pl?.mine||!pl?.raw&&d?.squad?.includes(p)){
      const st=squadSample(d,p);
      if(st)p={...p,st};
    }else if(pl?.src?.world||p.world){
      const age=Y?.scWorldMeta?.(d)?.age;
      const fresh=!Y?.scWorldMeta||Number.isInteger(age)&&age>=0&&age<=30;
      if(!p.world&&pl.raw){
        const w=fresh&&worldSample(d,pl);
        if(w&&count(w.minutes,12000)!=null)p=w;
        else if(p.st)p={...p,st:null};
      }else if(!fresh)p={};
    }
    const minutes=count(p.minutes,12000),m=metrics(p,true,15);
    return {g:m.g,a:m.a,kp:m.kp,int:m.int,tkp:m.tkp,aer:m.aer,svp:m.svp,rating:m.rating,
      minutes,low:minutes!=null&&minutes<450};
  }
  function fileValue(k,v){
    if(v==null)return '기록 없음';
    return ['tkp','aer','svp'].includes(k)?v.toFixed(1)+'%':v.toFixed(2);
  }
  const minutesText=m=>[m.minutes==null?'출전 시간 미상':commas(m.minutes)+'분',m.low?'출전 적음':''].filter(Boolean).join(' · ');
  function filePair(d,pl,starter){
    const pair=[pl];
    if(starter&&!starter.raw){
      const hits=Y.scModel(d).mine.filter(p=>id(starter.id)?id(p.raw.id)===id(starter.id):starter.name&&p.raw.name===starter.name);
      starter=hits.length===1?hits[0]:null;
    }
    if(starter&&starter.key!==pl.key)pair.push(starter);
    return pair.map(p=>({pl:p,m:scMetrics(d,p)}));
  }
  function scKeys(pl,slot){
    const group=slot?.group||Y?.SC_DK2G?.[slot?.k||slot]||pl.groups?.[0]||'ST';
    return fileKeys.filter(k=>(profiles[group]||profiles.ST)[k]);
  }
  function scStats(d,pl,starter,slot){
    const pair=filePair(d,pl,starter),keys=scKeys(pl,slot);
    const names=pair.map(({pl:p,m})=>'<span><b>'+esc(p.name)+'</b> · '+minutesText(m)+'</span>').join('');
    const available=keys.filter(k=>pair.some(x=>x.m[k]!=null));
    const info='90분당 기록은 450분 이상, 성공률은 시도나 선방 15회 이상일 때 보여요.';
    if(!available.length)return '<div class="sm-stats"><strong>기록 없음</strong>'+names+'<span>'+info+'</span></div>';
    const buttons=available.map(k=>{
      const max=k==='rating'?10:['tkp','aer','svp'].includes(k)?100:Math.max(...pair.map(x=>x.m[k]||0));
      const cells=pair.map(({pl:p,m})=>{
        const v=m[k],bar=v==null?'':'<i aria-hidden="true"><u style="width:'+(max?v*100/max:0).toFixed(2)+'%"></u></i>';
        return '<span aria-label="'+esc(p.name+' '+fileValue(k,v))+'">'+fileValue(k,v)+bar+'</span>';
      }).join('');
      return '<button type="button" data-smstat="'+k+'" aria-haspopup="dialog"><b>'+labels[k]+' ›</b>'+cells+'</button>';
    }).join('');
    const absent=keys.filter(k=>!available.includes(k)).map(k=>labels[k]);
    return '<div class="sm-stats" data-smpair="'+esc(JSON.stringify(pair.map(x=>x.pl.key)))+'"><strong>'+
      (pair.length===2?'주전과 기록 비교':'선수 기록')+' · 기록을 눌러 데이터 랩 열기</strong><div>'+names+'</div>'+
      buttons+(absent.length?'<span>'+absent.join(' · ')+' 기록 없음</span>':'')+'<span>'+info+'</span></div>';
  }
  function fileCard(b){
    const state=Y.state,d=state.data,k=b.dataset.smstat;
    if(!d||state.view!=='scout'||!fileKeys.includes(k)||b.disabled)return;
    const keys=JSON.parse(b.closest('[data-smpair]').dataset.smpair);
    const all=Y.scModel(d).all,rows=[];
    for(const key of keys){
      const pl=all.find(p=>p.key===key);
      if(!pl)return;
      const m=scMetrics(d,pl);
      rows.push({n:'',name:pl.name,smKey:key,mine:pl.mine,small:(pl.mine?'우리 팀 · ':'')+minutesText(m),
        val:fileValue(k,m[k]),w:m[k]});
    }
    if(!rows.some(r=>r.w!=null))return;
    rows.sort((a,b)=>(b.w??-1)-(a.w??-1));
    const open=()=>{
      b.disabled=false;
      if(!b.isConnected||state.view!=='scout'||state.data!==d)return;
      Y.labOpenCard({id:'sc-'+k,scFile:true,title:labels[k],metric:labels[k],rows,
        sub:'이름을 누르면 선수 파일이 열려요.',kick:'스카우팅 · '+d.season});
      document.querySelector('.lab-ov [data-smplayer]')?.focus({preventScroll:true});
    };
    if(Y.mods.labcard)return open();
    b.disabled=true;
    Y.loadMod('labcard',open,()=>{
      b.disabled=false;
      if(b.isConnected&&state.view==='scout'&&state.data===d)Y.toast('데이터 랩','카드를 불러오지 못했어요. 다시 눌러 주세요.');
    });
  }
  const fileCSS=`
.sm-stats{display:grid;gap:5px;min-width:0;overflow-wrap:anywhere;font-size:13px;line-height:1.45;color:var(--sm-text)}
.sm-stats>span,.sm-stats>div{font-size:12px;color:var(--sm-muted)}
.sm-stats>div{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
.sm-stats b{color:var(--sm-text)}
.sm-stats button[data-smstat]{display:grid;align-items:center;width:100%;min-width:0;height:auto;margin:0;padding:5px 8px;border:1px solid var(--sm-line);border-radius:6px;grid-template-columns:minmax(68px,.85fr);grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:7px;font:inherit;font-weight:600;white-space:normal;text-align:left;color:var(--sm-text);background:var(--sm-bg);cursor:pointer;font-variant-numeric:tabular-nums}
.sm-stats button[data-smstat]:is(:hover,:focus-visible){background:var(--sm-soft);outline:2px solid var(--sm-accent);outline-offset:-2px}
.sm-stats button[data-smstat]>span{text-align:right;color:inherit;font-size:13px}
.sm-stats button[data-smstat] i,.sm-stats button[data-smstat] u{display:block;height:5px;border-radius:4px;background:var(--sm-line)}
.sm-stats button[data-smstat] u{background:var(--sm-accent)}
.sm-stats button[data-smstat] span+span u{background:var(--sm-muted)}
`;
  function control(e){
    if(e.type==='click'&&e.target.closest?.('#view-scout [data-smstat]')){
      e.preventDefault();e.stopImmediatePropagation();
      return fileCard(e.target.closest('[data-smstat]'));
    }
    const el=e.target.closest?.('#view-scout .yev');
    if(!el)return;
    if(e.type==='compositionstart'&&e.target.dataset.ye==='find'){ime=e.target;return;}
    if(e.type==='input'&&e.isComposing&&e.target.dataset.ye==='find'){ime=e.target;return;}
    if(ime===e.target){
      if(e.type==='input'||e.type==='keydown')return;
      if(e.type==='compositionend'){
        ime=null;
        if(active()&&seasonOwner===owner(Y.state.data)&&lastDate===cutoff(Y.state.data)&&frame?.d!==Y.state.data){
          choice.search=e.target.value.slice(0,70);choice.page=0;delete choice.key;
          remember();Y.renderScout();return;
        }
      }
    }
    if(!active()||!frame||frame.d!==Y.state.data||owner(frame.d)!==seasonOwner||cutoff(frame.d)!==lastDate){e.preventDefault();e.stopImmediatePropagation();Y.renderScout();return;}
    if(e.type==='keydown'){
      if(e.target.matches('.yer[data-scp]')&&['Enter',' '].includes(e.key)){e.preventDefault();e.target.click();}
      return;
    }
    if(journalControl(frame,e))return;
    const input=e.target.closest('[data-ye]');
    if(input){
      const a=input.dataset.ye;
      if(a.startsWith('two.'))return budgetAction(frame,e,input);
      const result=handle(frame,e,input);
      if(result==='find')remember();
      if(result==='paint'){
        remember();Y.renderScout();
        focus(document.getElementById('view-scout'),a);
        if(/^(jump|recall|apply)\./.test(a)){
          const expanded=document.querySelector('.yev details[open][data-yev-key] summary');
          if(expanded){expanded.focus({preventScroll:true});expanded.closest('article').scrollIntoView({block:'center'});}
        }else if(/^(tab\.|quick|openboard|offer\.)/.test(a)){
          const panel=document.querySelector('.yev');
          if(panel&&panel.getBoundingClientRect().top<55)panel.scrollIntoView({block:'start'});
        }
      }
      return;
    }
    const card=e.target.closest('[data-scp]');
    if(card&&e.type==='click'){
      returnKey=card.dataset.scp;
      currentPlayer(returnKey);
      queueMicrotask(()=>{if(active())document.querySelector('.sc-ov .tw-x')?.focus({preventScroll:true});});
      return;
    }
    const b=e.target.closest('[data-yev],[data-yef],[data-yep],[data-yesort]');
    if(!b)return;
    const {yev,yef,yep,yesort}=b.dataset;
    if(e.type==='change'&&yev){
      if(yev==='slot'){act(frame,'slot',b.value);}
      choice[yev]=b.value;
    }else if(e.type==='click'&&!yev){
      if(yef)choice.filter=yef;
      if(yesort){
        const dir=choice.sort!==yesort?'desc':choice.dir==='desc'?'asc':'';
        choice.sort=dir?yesort:''; choice.dir=dir;
      }
    }else return;
    delete choice.key;
    delete choice.draft;delete choice.draftKey;delete choice.computed;
    choice.page=yep==null?0:+yep;
    remember();Y.renderScout();
    if(yep!=null){
      const head=document.querySelector('.yev .ye-sort');
      head?.scrollIntoView({block:'start'});head?.querySelector('button')?.focus({preventScroll:true});
    }
  }
  function install(){
    if(document.getElementById('yev-css'))return;
    const style=document.createElement('style');style.id='yev-css';style.textContent=css+studioCSS+contractCSS+journalCSS+configCSS+matrixCSS+fileCSS;document.head.appendChild(style);
    document.addEventListener('toggle',toggle,true);
    for(const type of ['click','change','input','keydown','compositionstart','compositionend'])document.addEventListener(type,control,true);
  }
  function leaveScout(){
    // Keep any unsaved temporary journal. Release the rendered analysis only.
    revision++;
    frame=ime=null;
    scoreCache.clear();scoreOwner='';
    choice={};panelOwner=seasonOwner=lastDate=returnKey='';
  }
  return {leaveScout,scKeys,scMetrics,scStats,model,compare,successors,snapshot,review,validSnap,act,handle,focus,owner,day,runRate,
    contractRate,journalRead,slFrame:()=>active()&&frame?.d===Y.state.data?frame:null,slCost:()=>active()&&frame?.d===Y.state.data?frame.current.m:null,
    deal,amount,draft,setDraft,wageBudget,contract,contractEdit,dealKey,render,project,assess,metrics,fit,attrs,money,profiles,percentile,transferBudget,install,panel:yePanel,yeLocked,yeOwner};
});
