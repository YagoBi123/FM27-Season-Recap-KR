/* The places and points of a whole league after each of our rounds, for mod-rankline.js and mod-ranktale.js. No drawing, polling or network. */
(function () {
  'use strict';
  const Y=window.YG;
  if(!Y || Y.mods.race)return;
  const esc=Y.esc, date=s=>String(s||'').slice(0,10);
  const key=S=>JSON.stringify([S.careerRaw||S.career,S.career,S.club,S.division,S.season,date(S.gameDate),
    (S.table||[]).reduce((sum,t)=>sum+(t?.played||0),0)]);
  const alone='이 시즌은 다른 팀들의 라운드별 기록이 없어서 그릴 수 없어요. 이번 시즌이라면 몇 경기 뒤에 다시 열어 주세요.';
  function model(S,T,F) {
    const us=T.find(t=>t.mine || t.team===S.club);
    if(!us || T.length<2 || !F?.all || !F.cum || !Number.isInteger(F.n) || F.n<2)return {reason:alone};
    const n=F.n, frames=[], error={reason:'순위표와 라운드별 기록이 맞지 않아 그릴 수 없어요.'};
    if(n!==us.played || T.some((t,i)=>t.pos!==i+1 || !t.team || F.all[t.pos]?.length!==n || F.cum[t.pos]?.length!==n))return error;
    for(let i=0;i<n;i++){
      const rows=new Array(T.length), prev=Math.max(0,i-5);
      for(const t of T){
        const r=F.all[t.pos][i], p=F.cum[t.pos][i];
        if(!Number.isInteger(r)||r<1||r>T.length||rows[r-1]||!Number.isFinite(p))return error;
        rows[r-1]={rank:r,id:t.pos,team:t.team,us:t===us,pts:p,move:F.all[t.pos][prev]-r};
      }
      const max=Math.max(1,...rows.map(t=>t.pts));
      frames.push({rows,max,rank:F.all[us.pos][i],pts:F.cum[us.pos][i]});
    }
    if(T.some(t=>F.all[t.pos][n-1]!==t.pos || t.points!=null && +t.points!==F.cum[t.pos][n-1]))return error;
    return {n,frames,T,club:S.club,season:S.season,division:S.division||'',size:Math.min(10,T.length)};
  }
  let memo;
  function fromReview(S) {
    const d=Y.state.data, T=(S.table||[]).filter(t=>t?.pos>0).sort((a,b)=>a.pos-b.pos);
    const me=T.find(t=>t.mine||t.team===S.club);
    if(!me||!d||(!S._rvArchived&&(S.club!==d.club||S.season!==d.season))||
      (S.careerRaw&&d.careerRaw&&S.careerRaw!==d.careerRaw)||date(S.gameDate)>date(d.gameDate)||
      parseInt(S.season,10)>parseInt(d.season,10))return {reason:'이 시즌의 전체 순위표가 없어요.'};
    const k=key(S),cached=Y.seasonFlow,lab=Y.state.labLeagueDay;
    const shared=cached?.key===k&&cached.teams?.length===T.length&&T.every((t,i)=>cached.teams[i]===t.team)?cached.f:null;
    const teams=S._rvArchived?null:Y.seasonTeams?.key===k?Y.seasonTeams.teams:lab?.key===k?lab.teams:null;
    const fingerprint=JSON.stringify([k,T.map(t=>[t.team,t.points,t.zone,t.played]),!!S._rvArchived]);
    if(memo?.fingerprint===fingerprint && memo.shared===shared && memo.teams===teams)return memo.value;
    // Flow can use the existing table cache or decode the archived graph. Never call its read() method.
    const kit=Y.mods.seasondata({state:Y.state,final:()=>false});
    // A partially decoded team list must never drop the whole chapter or treat a missing score as zero.
    const usable=teams==null || Array.isArray(teams)&&teams.length===T.length&&teams.every(t=>{
      if(!Array.isArray(t)||!Array.isArray(t[3]))return false;
      const row=(t[1]!=null&&T.find(r=>r.logo===t[1])) || T.find(r=>r.team===t[0]) || (t[2]&&me);
      return row && (row.played==null||row.played===t[3].length) &&
        t[3].every(g=>Array.isArray(g)&&g.length>=4&&Number.isInteger(g[0])&&g[0]>0&&
          Number.isInteger(g[2])&&g[2]>=0&&Number.isInteger(g[3])&&g[3]>=0);
    });
    const F=usable&&shared || kit.flow(S,me,T,{teams:usable?teams:null});
    const value=!usable&&!F?.all ? {reason:'리그 전체 기록에서 빠진 팀이나 점수가 있어 아직 그릴 수 없어요.'} : model(S,T,F);
    memo={fingerprint,shared:F?.all?F:null,teams,value};
    return value;
  }
  Y.mods.race={model,fromReview};
})();
