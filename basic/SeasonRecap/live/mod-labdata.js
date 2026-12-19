/* Season Data | Pure, lazy projections. No fetches, storage, timers or FM actions.
   Keep raw values until display. Rows: label first, headline measure last. */
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.labdata) return;
  const list = a => Array.isArray(a) ? a : [];
  const rows = a => list(a).filter(p => p && typeof p === 'object');
  const num = x => typeof x === 'number' ? x : typeof x === 'string' && x.trim() ? Number(x) : NaN;
  const ok = x => Number.isFinite(num(x)) && num(x) >= 0;
  const count = x => Number.isSafeInteger(num(x)) && num(x) >= 0;
  const standing = x => Number.isSafeInteger(num(x)); // Point deductions can take a team below zero.
  const valid = s => typeof s === 'string' && !!s.trim();
  const sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
  const mean = a => sum(a, x => x) / a.length;
  const desc = f => (a, b) => f(b) - f(a);
  const f1 = x => Number(x.toFixed(1)).toString();
  const f2 = x => x.toFixed(2);
  const sign = (x, digits = 1) => (Number(x.toFixed(digits)) > 0 ? '+' : '') + Number(x.toFixed(digits));
  const pc = x => f1(x) + '%';
  const pp = x => sign(x) + '%p';
  const bar = (label, value, text) => ({ label, value, text });
  const ratio = (a, b) => a * 100 / b;
  const points = (a, b) => a > b ? 3 : a < b ? 0 : 1;
  const score = g => g.gf + '–' + g.ga;
  const rate = a => sum(a, g => g.pts) / a.length;
  function by(items, key) {
    const map = new Map();
    for (const x of items) {
      const k = key(x);
      if (k == null || k === '') continue;
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(x);
    }
    return map;
  }
  function day(value) {
    const date = String(value || '').slice(0, 10);
    if (!/^[1-9]\d{3}-\d\d-\d\d$/.test(date)) return '';
    const t = Date.parse(date);
    return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === date ? date : '';
  }
  const roleNames = {CB:'중앙 수비', FB:'측면 수비', CM:'중앙 미드필더', DM:'수비형 미드필더', AM:'공격형 미드필더', CDM:'수비형 미드필더',W:'측면 공격', ST:'최전방', GK:'골키퍼'};
  const positionName = code => Object.hasOwn(roleNames,code) ? roleNames[code] : Y.posName?.(code) || code;
  const role = (p, league) => {
    if (p.keeper || p.pos === 'GK') return 'GK';
    const code = league?.group?.(p) || p.group || p.bestPos || p.pos;
    if (/^(?:DM|CDM)/.test(code)) return 'DM';
    return Object.hasOwn(roleNames, code) ? code : '';
  };
  function matchPlayer(a, b) {
    const name = b.name || b.n;
    if (!valid(name) || a.name.trim() !== name.trim()) return false;
    return a.id == null || b.id == null || String(a.id) === String(b.id);
  }
  const table = d => rows(d.table).filter(t => valid(t.team));
  const mode = d => d.phase !== 'preseason' && d.phase !== 'pre';
  const fit = d => mode(d) ? rows(d.squad).filter(p => valid(p.name) && count(p.minutes) && +p.minutes > 0 && !p.loanedOut) : [];
  const myRow = (d, T) => T.find(t => t.mine) || T.find(t => t.team === d.club);
  function leagueGame(d, g) {
    const tag = g.league ?? g.lg ?? g.l;
    const comp = g.comp || g.c;
    return tag !== false && (tag === true || !!comp && comp === d.division)
      && (!d.division || !comp || comp === d.division);
  }
  function eligible(d, g, ctx) {
    return (!g.club || g.club === d.club) && (!g.season || g.season === d.season)
      && !g.friendly && !g.playOff && !g.playoff && !g.replay && !g.multi
      && !/(?:play[- ]?off|플레이\s*오프|승강전|친선|friendly)/i.test([g.comp || g.c,g.stage || g.st || g.s].join(' '))
      && !ctx.friendly?.(g.comp || g.c || '');
  }
  function upcoming(d) {
    if (d.status?.remaining===0) return [];
    return raceFixtures(d).filter(g=>valid(g.opp) && g.date && (!d.gameDate || g.date>=day(d.gameDate)));
  }

  // TOP5 owns the points model and contract projection. Translate only inputs
  // and display fields here, including its explicit hold and missing states.
  const shared = Y.mods.labShared || (Y.mods.labShared = {});
  // Select future fixtures for the three picks. A missing league flag is
  // different from an explicit cup. Fx uses the compact d/o/l field names.
  function raceFixtures(d) {
    const raw=list(d.fixtures).length?rows(d.fixtures):rows(d.next);
    return raw.filter(g=>!g.r && !g.res && g.gf==null && g.ga==null && eligible(d,g,{}))
      .map(g=>({...g,home:g.home??g.h,league:g.league??g.lg??g.l,date:day(g.date||g.d),opp:String(g.opp||g.o||'').trim()}))
      .filter(g=>leagueGame(d,g) || (g.league==null && !g.comp && !g.c && table(d).some(t=>t.team.trim()===g.opp)))
      .sort((a,b)=>a.date.localeCompare(b.date));
  }
  shared.promoLine = function(d) {
    if (!Y.mods.race?.calc) return {reason:'승격 계산을 불러오지 못했어요.'};
    const left = d.status?.remaining;
    if (!count(left) || !mode(d)) return null;
    if (left > 6) return {reason:'남은 리그 경기가 6경기 이하가 되면 계산해요.', have:0, goal:left-6};
    if (left===0) {
      const run=Y.mods.race.calc(d,{},[]);
      return run.ok ? {final:run} : {reason:run.reason};
    }
    const fx=raceFixtures(d);
    if (fx.length!==left) return {reason:'남은 리그 대진을 모두 확인해야 해요.',have:Math.min(fx.length,left),goal:left};
    const last=fx.at(-1).opp, options=[];
    for (const [label,end] of [['전승','W'],['마지막 무','D'],['마지막 패','L']]) {
      const pick=Object.fromEntries(fx.map((g,i)=>[g.date+'|'+g.opp,i===fx.length-1?end:'W']));
      const run=Y.mods.race.calc(d,pick,fx);
      if(!run.ok) return {reason:run.reason};
      const opponent=run.rivals.find(t=>t.team.trim()===last);
      options.push({label,pts:run.me.min,limit:opponent?.max,
        worst:run.rank,state:run.state,ends:run.rivals,near:run.near,goal:run.goal,slots:run.slots});
    }
    return {last,options};
  };
  shared.expiryGap = function(d,date,keep=[]) {
    if(!Y.mods.expiry?.calculate || !mode(d))return null;
    let x=Y.mods.expiry.calculate(d,date||undefined,keep);
    const dates=x.dates.filter(k=>Date.parse(k)-Date.parse(x.day)<=90*86400000);
    if(dates.length&&!dates.includes(x.date))x=Y.mods.expiry.calculate(d,dates[0],keep);
    return dates.length?{...x,dates}:null;
  };

  function fixtures(d, ctx) {
    const compact = rows(d.fixtures);
    const source = compact.length ? compact : [...rows(ctx.games), ...rows(d.recent)];
    const games = new Map();
    for (const g of source) {
      const date = day(g.date || g.d), opp = g.opp || g.o, home = g.home ?? g.h;
      if (!date || !valid(opp) || !eligible(d,g,ctx) || (d.gameDate && date > day(d.gameDate)) ||
          !count(g.gf) || !count(g.ga) || typeof home !== 'boolean') continue;
      const league = leagueGame(d,g), comp = g.comp || g.c || '';
      if (!league && ((g.league ?? g.lg ?? g.l) !== false || !comp)) continue;
      games.set(date + '|' + opp, {date,opp,home,league,comp,gf:+g.gf,ga:+g.ga,pts:points(+g.gf,+g.ga)});
    }
    return [...games.values()].sort((a,b) => a.date.localeCompare(b.date));
  }

  // Only confirmed own games. Score linkage rejects stale events from a replay.
  function recorded(d, ctx, games) {
    const existing = new Map(games.map(g => [g.date + '|' + g.opp, g]));
    const found = new Map();
    for (const g of rows(ctx.events)) {
      const date = day(g.date), home = g.mineHome ?? (g.home === d.club);
      const opp = home ? g.away : g.home;
      if (!eligible(d,g,ctx) || !date || (d.gameDate && date > day(d.gameDate)) || !valid(opp)
          || (home ? g.home : g.away) !== d.club || !count(g.hs) || !count(g.as)) continue;
      const key = date + '|' + opp, match = existing.get(key);
      const gf = +(home ? g.hs : g.as), ga = +(home ? g.as : g.hs);
      if (match && (match.gf !== gf || match.ga !== ga || match.home !== home)) continue;
      const league = match ? match.league : leagueGame(d,g);
      const goals = rows(g.ev).filter(e => e.k === 'goal');
      const complete = Array.isArray(g.ev) && goals.length === gf + ga
        && goals.every(e => count(e.t) && e.t > 0 && e.t <= 130 && typeof e.home === 'boolean')
        && goals.filter(e => e.home === home).length === gf;
      const events = complete ? goals.map(e => ({min:+e.t, own:e.home === home, added:/\+\d+/.test(e.tx || '')}))
        .sort((a,b) => a.min-b.min) : null;
      found.set(key,{date,home,opp,gf,ga,league,events,att:num(g.att)});
    }
    return [...found.values()];
  }

  function eligibleLeague(d, ctx) {
    const b = ctx.league?.base;
    if (!b || (b.date && (!day(b.date) || (d.gameDate && day(b.date)>day(d.gameDate))))
        || (b.div && b.div !== d.division) || (b.season && b.season !== d.season)
        || (b.c && b.c !== (d.careerRaw || d.career))) return null;
    return b;
  }
  function statRows(d, players) {
    const stats = d.stats;
    if (!stats || (stats.club && stats.club !== d.club) || (stats.season && stats.season!==d.season)
        || (stats.career && stats.career!==d.career && stats.career!==d.careerRaw)
        || (stats.date && (!day(stats.date) || (d.gameDate && day(stats.date)>day(d.gameDate))))) return [];
    const lookup = by(players, p => p.name.trim());
    const result = [];
    for (const row of rows(stats.players)) {
      if (!valid(row.name) || !row.s) continue;
      const same = (lookup.get(row.name.trim()) || []).filter(p => matchPlayer(p,row));
      if (same.length === 1) result.push({p:same[0], s:row.s});
    }
    const grouped=by(result,r=>r.p);
    return result.filter(r=>grouped.get(r.p).length===1);
  }

  function models() {
    const cards = [];
    function card(id, group, title, question, source, need, have=0, goal=1, controls={}) {
      const c = {id,group,title,question,source,need,have,goal,answer:'',detail:'',columns:[],rows:[],chart:[],...controls};
      cards.push(c);
      return (answer,detail,columns,rows,chart,extra) => Object.assign(c,
        {answer,detail,columns,rows,chart,need:'',have:Math.max(goal,have)},extra);
    }
    return {cards,card};
  }

  function promotion(d, card) {
    const r = shared.promoLine(d);
    const finish = card('01','race','맞대결 반영 목표선',
      d.status?.remaining===0 ? '우리 리그 일정이 끝난 지금, 승점 상황은요?' : '남은 리그 경기를 다 이기면 어떻게 될까요?',
      '리그 순위표 · 현재 승점 기준 · 맞대결 반영',
      r?.reason || '순위표와 남은 경기 수, 목표 순위가 필요해요.',
      r?.have || 0, r?.reason && r.goal || 1);
    if (!r || r.reason) return;
    const verdict = x => ({
      safe:'다른 팀 결과와 관계없이 '+x.goal+' 조건을 충족해요.',
      out:'승점 기준으로 '+x.goal+' 조건에 못 미쳐요.',
      tie:x.goal+' 기준에서 동점이 될 수 있어 순위 결정 규정을 확인해야 해요.',
      open:x.goal+' 여부는 다른 팀 결과도 봐야 해요.'
    })[x.state] || '판정을 기다려요.';
    if (r.final) {
      const run=r.final, show=[run.me,...(run.near||run.rivals).slice(0,4)];
      finish('우리 팀 '+run.me.min+'점, '+(run.official?'최종 '+run.rank+'위예요.':verdict(run)),
        run.official ? '리그 일정이 끝나 동점 팀도 최종 순위표를 따랐어요.' :
          '우리 팀의 리그 일정이 끝났어요. 현재 승점과 다른 팀의 남은 일정까지 고려한 최대 승점을 함께 봐요.',
        ['팀','현재 승점','최대 승점'],show.map(t=>[t.team,t.points+'점',t.max+'점']),
        show.map(t=>bar(t.team,t.max,t.max+'점')));
      return;
    }
    const lead=r.options[0];
    const answer='전승하면 '+lead.pts+'점, '+verdict(lead);
    const detail=(lead.limit==null?'':r.last+'전 승리로 상대는 최대 '+lead.limit+'점이에요. ')+
      '우리 팀은 '+lead.worst+'위 이내예요. '+(d.status.remaining>1?'다른 두 경우도 마지막 경기 전까지는 모두 이긴다고 봐요. ':'')+'다른 팀끼리의 대진은 제외해요.';
    finish(answer,detail,['우리 결과','우리 승점',r.last+' 최대','보장 범위'],
      r.options.map(o=>[o.label,o.pts+'점',o.limit==null?'미확인':o.limit+'점',o.worst+'위 이내']),
      [{team:d.club || myRow(d,table(d)).team,max:lead.pts},...(lead.near||lead.ends).slice(0,4)].sort(desc(o=>o.max))
        .map(o=>bar(o.team,o.max,o.max+'점')), {scenarios:r.options});
  }

  function scoring(ctx, groups, card) {
    const available = [];
    for (const [pos, team] of groups) {
      if (team.length<2 || team.some(p=>!count(p.goals))) continue;
      const goals = sum(team,p=>+p.goals), metric = goals ? 'goals' : 'assists';
      if (!goals && team.some(p=>!count(p.assists))) continue;
      const total = goals || sum(team,p=>+p.assists);
      if (!total) continue;
      const minutes = sum(team,p=>+p.minutes);
      const people = team.map(p=>({p,part:ratio(p[metric],total),time:ratio(p.minutes,minutes)})).sort(desc(x=>x.part));
      available.push({pos,unit:goals?'골':'도움',metric,total,minutes,people});
    }
    available.sort((a,b)=>b.total-a.total || +(b.pos==='ST')-+(a.pos==='ST'));
    const q = available.find(x=>x.pos===ctx.role) || available[0];
    const finish = card('02','player','포지션별 득점 쏠림','같은 자리에서 누가 골을 책임졌나요?',
      '시즌 누적 · 대표 포지션 · 1분 이상 · 득점이 없으면 도움',
      '같은 자리에 출전한 선수 두 명과 골 또는 도움이 필요해요.',groups.size ? 1 : 0,2);
    if (!q) return;
    const x = q.people[0], name = positionName(q.pos);
    const data = (ctx.role===q.pos ? [q] : [q,...available.filter(v=>v!==q)]).flatMap(o=>o.people.map(v=>
      [v.p.name,o.pos, v.p[o.metric]+o.unit, pc(v.time), pp(v.part-v.time),pc(v.part)]));
    finish(name+' '+q.total+q.unit+' 중 '+x.p.name+' 몫은 '+pc(x.part)+'예요.',
      x.p[q.metric]+q.unit+'을 기록했어요. '+q.minutes+'분 중 '+x.p.minutes+'분을 뛰어 출전 비중은 '+pc(x.time)+'예요.',
      ['선수','위치','기록','출전 비중','차이','기록 비중'],data,
      q.people.map(o=>bar(o.p.name,o.part,pc(o.part))),{roles:available.map(z=>z.pos)});
  }

  function contracts(d, ctx, card) {
    const keep = new Set(list(ctx.keep).map(String));
    const x=shared.expiryGap(d,ctx.expiryDate,keep);
    const finish=card('03','team','계약 만료로 비는 시간','같은 날 계약이 끝나면 어느 자리의 공백이 클까요?',
      (x?.date||'90일 이내')+' · 명단상 포지션 · 임대로 온 선수 제외',
      !Y.mods.expiry?.calculate?'계약 계산을 불러오지 못했어요.':x?'선택한 만료일에 포지션과 출전 분이 확인된 선수가 필요해요.':'90일 안에 계약이 끝나는 선수와 출전 시간 기록이 필요해요.',
        0,1,x?{dates:x.dates,date:x.date}:{});
    if(!x)return;
    const options=x.groups.slice().sort((a,b)=>(b.due??-1)-(a.due??-1)).flatMap(g=>g.players.map(p=>({...p,group:g.pos,kept:keep.has(p.id)})));
    const items=x.groups.filter(g=>g.pos && g.due>0 && g.remainingPct!=null)
      .sort((a,b)=>b.remainingPct-a.remainingPct || b.remaining-a.remaining || b.due-a.due);
    const top=items[0];
    if(!top)return;
    const remaining=g=>g.players.length-g.retained;
    const player=top.players.find(p=>p.id && p.minutes>0 && !keep.has(p.id));
    const alt=player && shared.expiryGap(d,x.date,[...keep,player.id])?.groups.find(g=>g.pos===top.pos);
    const partial=x.groups.some(g=>g.missing || !g.pos);
    const risk=g=>pc(g.remainingPct);
    const detail=top.remaining+' / '+top.total+'분이에요.'+
      (alt?.remainingPct!=null?' '+player.name+' 선수가 더 남으면 공백은 '+risk(alt)+'예요.':'')+
      (partial?' 포지션이나 출전 시간이 미확인인 기록이 있어요. 확인된 분만 비교해요.':'')+
      (x.unknown?' 만료일을 알 수 없는 선수는 대상에서 뺐어요.':'');
    finish(top.remaining?positionName(top.pos)+' '+remaining(top)+'명, 출전 시간의 '+risk(top)+'예요.':
      '확인된 출전 시간에서 비는 분은 없어요.',detail,
      ['포지션','대상','비는 분','전체 분','공백 비중'],
      items.map(g=>[positionName(g.pos),remaining(g)+'명',g.remaining+'분',g.total+'분',risk(g)]),
      items.map(g=>bar(positionName(g.pos),g.remainingPct,risk(g))),{options});
  }

  function afterGoals(records, card) {
    const totals = [[0,0,0],[0,0,0]], ledger = [];
    let gained=0, lost=0, complete=0;
    for (const g of records) {
      if (!g.events) continue;
      complete++;
      let gf=0, ga=0;
      for (const [i, e] of g.events.entries()) {
        if (e.min<=75) e.own ? gf++ : ga++;
        // Only a complete ten-minute window in the same half.
        if (e.added || e.min>80 || (e.min>35 && e.min<=45)) continue;
        const next = g.events[i+1];
        const index = !next || next.added || next.min-e.min>10 ? 2 : next.own ? 0 : 1;
        totals[e.own ? 0 : 1][index]++;
      }
      if (!g.league) continue;
      const delta = points(g.gf,g.ga) - points(gf,ga);
      gained+=Math.max(delta,0); lost+=Math.max(-delta,0);
      ledger.push([g.opp, g.date.slice(5),gf+'–'+ga,score(g),sign(delta)+'점']);
    }
    const samples = totals.map(t=>sum(t,v=>v));
    const soon = card('04','team','한 골 뒤의 10분','골이 터진 뒤 바로 또 실점하나요?',
      '직접 기록한 공식전 '+complete+'경기 · 같은 전후반 안의 10분 · 시각 추정 포함',
      '골 시각과 최종 점수가 맞고 이후 10분을 볼 수 있는 골이 필요해요.');
    if (samples.some(Boolean)) {
      const l = ['득점 뒤','실점 뒤'], seen = [0,1].filter(i=>samples[i]), i=seen[0];
      soon(l[i]+' '+samples[i]+'번 중 '+totals[i][1]+'번은 상대가 다음 골을 넣었어요.',
        '10분 안에 먼저 터진 한 골만 세요. 전반 35분과 후반 80분까지의 골을 기준으로 봐요.',
        ['시작','우리 골','상대 골','변화 없음','다시 실점'],seen.map(i=>[l[i],...totals[i].map(n=>n+'회'),pc(ratio(totals[i][1],samples[i]))]),
        seen.map(i=>bar(l[i],ratio(totals[i][1],samples[i]),totals[i][1]+' / '+samples[i]+'회')));
    }
    const late = card('07','team','75분 이후 승점 장부','75분 뒤 승점을 얼마나 지켰나요?',
      '직접 기록한 리그 '+ledger.length+'경기 · 골 시각 추정 포함',
      '75분 스코어와 최종 점수가 확인된 리그 경기 1개가 필요해요.');
    if (ledger.length) {
      const diff = gained-lost;
      late('마지막 15분과 추가 시간에 승점 '+sign(diff)+'점이에요.',
        '75분 점수에서 더 얻은 승점은 '+gained+'점, 잃은 승점은 '+lost+'점이에요.',
        ['상대','경기일','75분','종료','승점 변화'],ledger.reverse(),
        [bar('얻은 승점',gained,gained+'점'),bar('잃은 승점',-lost,sign(-lost)+'점')]);
    }
  }

  function roles(ctx, b, people, card) {
    const pool = [];
    const keys = ['prog','cc','int','hdc'], names = ['전진 패스','기회 창출','가로채기','공중볼 승리'];
    const {metric,league} = ctx;
    const byId = by(people,p=>p.id!=null ? String(p.id) : '');
    const enough = people.filter(p=>!p.keeper && p.minutes>=450);
    if (b?.q && b.n && metric && Array.isArray(league.keys) && count(b.ours)) {
      for (const [i,row] of list(b.p).slice(0,b.ours).entries()) {
        if (!Array.isArray(row) || !(row[1]>=450)) continue;
        const id = b.ids?.[i], match = id == null ? people.filter(p=>p.name===row[2]) : (byId.get(String(id))||[]);
        const p = match[0];
        if (match.length!==1 || p.minutes<450 || role(p,league)!==row[0] || !valid(row[2]) || !p.name.startsWith(row[2])) continue;
        const metrics = keys.map(k => {
          const at = league.keys.indexOf(k);
          return at>=0 && ok(row[at+3]) ? metric(b,row[0],k,+row[at+3]) : null;
        });
        if (metrics.some(Boolean)) pool.push({p,group:row[0],metrics});
      }
    }
    // Keep each manual selection in its original column, including [auto, player].
    const pairs = [], [left,right] = list(ctx.pair);
    const fits = (p,x) => x==null || x==='' || String(x)===p.name || (p.id!=null && String(x)===String(p.id));
    for (const group of by(pool,q=>q.group).values()) {
      group.sort(desc(q=>q.p.minutes));
      for (const a of group) for (const z of group) {
        if (a.p===z.p || !fits(a.p,left) || !fits(z.p,right)) continue;
        if (a.metrics.some((x,i)=>x && z.metrics[i])) pairs.push([a,z]);
      }
    }
    pairs.sort(desc(v=>sum(v,x=>+x.p.minutes)));
    const finish = card('05','player','둘이 채우는 역할','두 선수의 강점은 얼마나 겹치나요?',
      '같은 자리 450분 이상 · 리그 백분위 75부터 강점'+(b?.date?' · '+b.date:''),
      left && left===right ? '서로 다른 두 선수를 골라 주세요.' :
      b ? '같은 포지션에서 450분씩 뛴 두 명의 공통 기록이 필요해요.' : '경기 없는 날 모인 리그 기준과 같은 자리 두 명이 필요해요.',
      Math.min(1,Math.max(0,...[...by(enough,p=>role(p,league)).values()].map(v=>v.length))),2);
    if (!pairs.length) return;
    const [a,z] = pairs[0], result=[], chart=[];
    let both=0, one=0, low=0;
    keys.forEach((_,i)=>{
      const x=a.metrics[i], y=z.metrics[i];
      if (!x || !y) return;
      const top = +(x.pc>=75) + +(y.pc>=75);
      const label = top===2 ? '둘 다 강점' : top===1 ? (x.pc>=75?'첫째':'둘째')+' 강점' : Math.max(x.pc,y.pc)<50 ? '둘 다 중간 미만' : '중간권 포함';
      if (top===2) both++;
      if (top===1) one++;
      if (Math.max(x.pc,y.pc)<50) low++;
      const pct = o => (o.approx?'약 ':'')+o.pc;
      result.push([names[i],pct(x),pct(y),x.n+'명',label]);
      chart.push(bar(names[i],Math.max(x.pc,y.pc),pct(x)+' / '+pct(y)));
    });
    if (!result.length) return;
    finish('공통 강점 '+both+'개, 한 명만 강한 항목은 '+one+'개예요.',
      a.p.name+' · '+z.p.name+' 두 선수 모두 중간 미만인 기록은 '+low+'개예요. 막대는 두 백분위 중 큰 값이에요.',
      ['기록',a.p.name,z.p.name,'표본','구분'],result,chart,{pair:[a.p.name,z.p.name]});
  }

  function rematch(games, card) {
    const pairs = [];
    for (const [opp, fixtures] of by(games,g=>g.opp)) {
      if (fixtures.length!==2 || fixtures[0].home === fixtures[1].home) continue;
      const [a,b]=fixtures;
      pairs.push({opp,a,b,delta:b.pts-a.pts});
    }
    const finish = card('06','team','다시 만난 상대 성적표','다시 만났을 때 승점이 달라졌나요?',
      '이번 리그 · 홈과 원정 한 번씩 마친 상대','같은 상대와 리그 홈·원정 경기가 한 번씩 필요해요.',games.length?1:0,2);
    if (!pairs.length) return;
    pairs.sort(desc(p=>p.delta));
    const describe = g => (g.home?'홈 ':'원정 ')+score(g);
    finish('두 번째 경기에서 더 많은 승점을 얻은 상대는 '+pairs.filter(x=>x.delta>0).length+'팀이에요.',
      pairs.length+'팀을 두 번 만났어요. 첫 경기와 비교해 승점이 줄어든 상대는 '+pairs.filter(x=>x.delta<0).length+'팀이에요.',
      ['상대','첫 경기','두 번째','승점 차'],pairs.map(x=>[x.opp,describe(x.a),describe(x.b),sign(x.delta)+'점']),
      pairs.map(x=>bar(x.opp,x.delta,sign(x.delta)+'점')));
  }

  function similar(d,T,me,games,card) {
    const opp = upcoming(d)[0]?.opp, next = T.find(t=>t.team===opp);
    const usable = t => t && count(t.played) && t.played>0 && count(t.gf) && count(t.ga);
    const finish = card('08','race','다음 상대와 닮은 팀','다음 상대와 경기당 득실이 가까운 팀은요?',
      '이번 리그 경기당 득점·실점 · 두 차이의 절댓값 합이 작은 순',
      !next ? '다음 리그 상대와 순위표가 필요해요.' : '다음 상대와 비교할 팀의 득실 기록을 기다려요.');
    if (!mode(d) || !usable(next) || !me) return;
    const diff = (t,k) => Math.abs(t[k]/t.played-next[k]/next.played);
    const found = T.filter(t=>t!==me && t!==next && usable(t))
      .map(t=>({t, value:diff(t,'gf')+diff(t,'ga'),us:games.filter(g=>g.opp===t.team)}))
      .sort((a,b)=>a.value-b.value).slice(0,3);
    if (!found.length) return;
    const n = sum(found,x=>x.us.length);
    finish(opp+'에 가장 가까운 팀은 '+found[0].t.team+'예요.',
      opp+'의 경기당 득점은 '+f2(next.gf/next.played)+'골, 실점은 '+f2(next.ga/next.played)+'골이에요. '+
      (n?'비슷한 상대와 치른 '+n+'경기를 붙였어요.':'우리 팀과의 경기 기록은 아직 없어요.'),
      ['팀','득점','실점','우리 결과','거리'],found.map(({t,us,value})=>[t.team,f2(t.gf/t.played),f2(t.ga/t.played),us.map(score).join(' · ')||'미확인',f2(value)]),
      found.map(({t,value})=>bar(t.team,value,f2(value))));
  }

  function wages(groups, ctx, card) {
    const available = [];
    for (const [pos, group] of groups) {
      const ps = group.filter(p=>!p.loanedIn);
      if (ps.length<2 || !ps.every(p=>ok(p.wage) && !p.wageOdd)) continue;
      const money = sum(ps,p=>+p.wage), minutes = sum(ps,p=>+p.minutes);
      if (!money) continue;
      for (const p of ps) {
        const time=ratio(p.minutes,minutes), wage=ratio(p.wage,money);
        available.push({name:p.name, pos,time,wage,gap:time-wage});
      }
    }
    const finish = card('09','player','주급과 출전의 간격','주급 몫에 비해 누가 많이 뛰었나요?',
      '같은 자리 · 1분 이상 · 임대 및 주급이 불완전한 그룹 제외',
      '주급을 비교할 수 있는 같은 자리의 출전 선수 2명이 필요해요.',groups.size?1:0,2);
    if (!available.length) return;
    const ordered = available.sort(desc(p=>p.gap));
    const view = ordered.some(p=>p.pos===ctx.role)?ordered.filter(p=>p.pos===ctx.role):ordered;
    const top = view[0];
    finish(top.name+'의 출전 비중은 주급 비중과 '+pp(top.gap)+' 차이예요.',
      positionName(top.pos)+' 안에서 주급 '+pc(top.wage)+'와 출전 시간 '+pc(top.time)+'를 비교했어요.',
      ['선수','위치','주급 비중','출전 비중','차이'],view.map(o=>[o.name,o.pos,pc(o.wage),pc(o.time),pp(o.gap)]),
      view.map(p=>bar(p.name,p.gap,pp(p.gap))),{roles:[...new Set(available.map(p=>p.pos))]});
  }

  function monthChange(games, card) {
    const months = by(games,g=>g.date.slice(0,7));
    const current = games.at(-1)?.date.slice(0,7);
    const time = current && new Date(current+'-01');
    const previous = time && new Date(Date.UTC(time.getUTCFullYear(),time.getUTCMonth()-1,1)).toISOString().slice(0,7);
    const a=months.get(previous)||[], b=months.get(current)||[];
    const have = Math.min(a.length,3)+Math.min(b.length,3);
    const finish = card('10','team','이달의 변곡점','경기당 기록은 전달과 어떻게 달라졌나요?',
      '리그 · 최근 경기 월과 전달 · 각각 3경기 이상', '연속한 두 달에 리그 경기가 각각 3경기씩 필요해요.',have,6);
    if (have<6) return;
    const result = ['pts','gf','ga'].map((key,i)=>{
      const x = sum(a,g=>g[key])/a.length, y=sum(b,g=>g[key])/b.length;
      return {x,y,delta:y-x,change:x?(y-x)*100/x:null,title:['승점','득점','실점'][i]};
    });
    const top = result.slice().sort(desc(o=>o.change==null?-1:Math.abs(o.change)))[0];
    const game = b.slice().sort(desc(g=>Math.abs(g.gf-g.ga)))[0];
    finish(top.change==null ? '전달 기준이 0이라 수치 차이만 비교해요.' :
      '경기당 '+top.title+' 변화율이 '+sign(top.change)+'%예요.',
      previous+' '+a.length+'경기와 '+current+' '+b.length+'경기를 비교했어요. 이번 구간 최대 점수 차는 '+game.opp+'전 '+score(game)+'예요.',
      ['경기당',previous,current,'변화율','차이'],result.map(o=>[o.title,f2(o.x),f2(o.y),o.change==null?'계산 제외':sign(o.change)+'%',sign(o.delta,2)]),
      result.map(o=>bar(o.title,o.delta,sign(o.delta,2))));
  }

  function rivalPoints(T,me,games,card) {
    const played=me?.played, seen=by(games,g=>g.opp), other=T.filter(t=>t!==me && count(t.played) && t.played>0 && standing(t.points));
    const complete=me && played>0 && games.length===+played && [...seen.keys()].every(name=>other.some(t=>t.team===name));
    const finish=card('11','race','우리를 빼면 달라지는 경쟁','우리와의 경기만 빼면 누가 앞서나요?',
      '리그 · 경기당 승점 · 공식 순위와 별개',
      '우리 리그 전 경기와 상대별 승점이 확인돼야 해요.',games.length,Math.max(1,+played||0));
    if (!complete) return;
    const rivals=[];
    for (const t of other) {
      const matches=seen.get(t.team)||[], n=t.played-matches.length;
      if (n<=0) continue;
      const total=t.points-sum(matches,g=>points(g.ga,g.gf));
      const before=t.points/t.played, after=total/n;
      rivals.push({name:t.team,n,before,after,delta:after-before});
    }
    if (!rivals.length) return;
    rivals.sort(desc(t=>t.after));
    const up = rivals.slice().sort(desc(t=>t.delta))[0];
    finish('맞대결을 빼면 '+rivals[0].name+'의 경기당 승점이 가장 높아요.',
      up.name+'의 경기당 승점은 '+f2(up.before)+'점에서 '+f2(up.after)+'점이 돼요.',
      ['상대','남은 표본','원래','차이','제외 후'],rivals.map(t=>[t.name,t.n+'경기',f2(t.before),sign(t.delta,2),f2(t.after)]),
      rivals.map(t=>bar(t.name,t.after,f2(t.after)+'점')));
  }

  function leagueResults(d,ctx,T,me,games,card) {
    const lookup = new Map(T.map(t=>[t.team,t]));
    const season = new Map();
    for (const team of rows(ctx.teams)) {
      const info = lookup.get(team[0]);
      if (!info || !(info.played>0) || !Array.isArray(team[3]) || team[3].length!==+info.played) continue;
      const data = rows(team[3]).filter(g=>count(g[0]) && g[0]>=10000101 && (!d.gameDate || g[0]<=Number(day(d.gameDate).replaceAll('-','')))
        && (g[1]===0 || g[1]===1) && count(g[2]) && count(g[3]));
      if (data.length!==+info.played || new Set(data.map(g=>g[0])).size!==data.length) continue;
      season.set(info.team,data.sort((a,b)=>a[0]-b[0]).map(g=>({home:!!g[1],pts:points(+g[2],+g[3])})));
    }
    if (me && games.length && games.length===+me.played) season.set(me.team,games);
    const balance=[], response=[];
    for (const [team,played] of season) {
      const h=played.filter(g=>g.home), a=played.filter(g=>!g.home), ppg=rate(played);
      if (h.length && a.length) {
        const equal=(rate(h)+rate(a))/2;
        balance.push({team,home:h.length,away:a.length,ppg,equal,delta:equal-ppg});
      }
      const after=played.filter((g,i)=>i && played[i-1].pts===0);
      if (after.length) response.push({team,n:after.length,ppg,after:rate(after),delta:rate(after)-ppg});
    }
    const who = arr => arr.find(t=>t.team===me?.team)||arr[0];
    const note = n => '리그 결과 확인 '+n+'팀 · 경기당 승점';
    const eq = card('12','race','홈·원정 수를 맞춘 승점','홈과 원정을 반씩 치렀다면요?',note(balance.length),
      '홈과 원정 각각 한 경기 이상, 리그 전 경기의 결과가 있어야 해요.',season.size?1:0,2);
    if (balance.length) {
      balance.sort(desc(x=>x.equal));
      const x = who(balance);
      eq(x.team+'의 보정 승점은 경기당 '+f2(x.equal)+'점이에요.',
        '홈 '+x.home+'경기와 원정 '+x.away+'경기의 평균에 반씩 비중을 줬어요. 실제 평균과 '+sign(x.delta,2)+'점 차예요.',
        ['팀','홈 / 원정','실제','차이','보정 후'],balance.map(t=>[t.team,t.home+' / '+t.away,f2(t.ppg),sign(t.delta,2),f2(t.equal)]),
        balance.map(t=>bar(t.team,t.equal,f2(t.equal)+'점')));
    }
    const back = card('13','race','패배 뒤 첫 경기','패배 다음 경기에서 승점을 되찾았나요?',note(response.length),
      '패한 뒤 다음 리그 경기까지 확인된 팀이 필요해요.',games.some(g=>g.pts===0)?1:0,2);
    if (response.length) {
      response.sort(desc(x=>x.after));
      const x=who(response);
      back(x.team+'의 패배 직후 경기당 승점은 '+f2(x.after)+'점이에요.',
        '패배 다음 '+x.n+'경기를 봤어요. 평소 '+f2(x.ppg)+'점과 비교하면 '+sign(x.delta,2)+'점 차예요.',
        ['팀','경기 수','평균','차이','패배 직후'],response.map(t=>[t.team,t.n+'경기',f2(t.ppg),sign(t.delta,2),f2(t.after)]),
        response.map(t=>bar(t.team,t.after,f2(t.after)+'점')));
    }
  }

  function chase(d,ctx,T,me,card) {
    const snap=ctx.snapshots;
    const opponent = me && T.filter(t=>t!==me && standing(t.points)).sort((a,b)=>Math.abs(a.points-me.points)-Math.abs(b.points-me.points) || a.pos-b.pos)[0];
    const months=new Map();
    if (opponent && standing(me.points) && snap?.season===d.season && (!snap.div || snap.div===d.division)) {
      for (const rec of Object.values(snap.m||{})) {
        const a=rec?.t?.[me.team], b=rec?.t?.[opponent.team], date=day(rec?.d);
        if (!date || date>day(d.gameDate) || !count(a?.[0]) || !count(b?.[0]) || !standing(a[6]) || !standing(b[6])) continue;
        const key=date.slice(0,7);
        if (!months.has(key) || months.get(key).date>date)
          months.set(key,{date,ours:+a[6],other:+b[6],n:a[0]-b[0],gap:a[6]-b[6]});
      }
    }
    const history=[...months.values()].sort((x,y)=>x.date.localeCompare(y.date));
    const finish=card('14','race','경쟁 팀을 따라잡은 달','가장 가까운 경쟁 팀과의 차이는 어떻게 변했나요?',
      '이번 시즌 월별 첫 저장일 · 우리 승점에서 상대 승점을 빼요.',
      '서로 다른 두 달의 순위표가 필요해요.',history.length,2);
    if (history.length<2) return;
    const delta=history.at(-1).gap-history[0].gap;
    finish(opponent.team+' 상대 승점 차가 '+sign(delta)+'점 변했어요.',
      history[0].date+'부터 '+history.at(-1).date+'까지 비교했어요. 경기 수 차이도 확인해요.',
      ['저장일','우리',opponent.team,'경기 차','승점 차'],history.map(o=>[o.date,o.ours+'점',o.other+'점',sign(o.n)+'경기',sign(o.gap)+'점']),
      history.map(o=>bar(o.date.slice(2,7),o.gap,sign(o.gap)+'점')));
  }

  function cups(games,card) {
    const pairs = [];
    for (let i=1;i<games.length-1;i++) {
      if (games[i].league || !games[i-1].league) continue;
      const a=games[i-1], start=i;
      while (i<games.length && !games[i].league) i++;
      if (i===games.length) break;
      const b=games[i], name=[...new Set(games.slice(start,i).map(g=>g.comp))].join(' · ');
      pairs.push({name,a,b,delta:b.pts-a.pts,def:b.ga-a.ga});
    }
    const finish=card('15','team','컵 대회 앞뒤 리그 성적','컵을 치른 다음 리그 성적이 달라졌나요?',
      '이번 시즌 공식전 · 연속 비리그 경기는 한 묶음',
      '컵 앞뒤로 리그 경기가 한 번씩 필요해요.',games.some(g=>!g.league)?1:0,3);
    if (!pairs.length) return;
    const label=g=>g.opp+' '+score(g);
    finish('컵 직후 경기당 승점은 '+sign(mean(pairs.map(p=>p.delta)),2)+'점 달라졌어요.',
      pairs.length+'개 구간에서 실점은 경기당 '+sign(mean(pairs.map(p=>p.def)),2)+'골 바뀌었어요.',
      ['컵 대회','직전','직후','실점 차','승점 차'],pairs.map(p=>[p.name,label(p.a),label(p.b),sign(p.def)+'골',sign(p.delta)+'점']),
      pairs.map(p=>bar(p.b.date.slice(5),p.delta,sign(p.delta)+'점')));
  }

  function details(stats,card,when) {
    const sample = key => Math.max(0,...stats.map(t=>ok(t.s[key])?+t.s[key]:0));
    const shots=[], passes=[], recovery=[];
    for (const {p,s} of stats) {
      if (count(s.shots) && s.shots>=10 && ok(s.xg) && +s.xg<=+s.shots)
        shots.push({name:p.name,n:s.shots,volume:s.shots*90/p.minutes,quality:s.xg/s.shots,total:s.xg*90/p.minutes});
      if (count(s.pa) && s.pa>=100 && count(s.prog) && +s.prog<= +s.pa) {
        const success = count(s.pcmp)&& +s.pcmp<= +s.pa ? ratio(s.pcmp,s.pa) :
          ok(s.pcp) && s.pcp<=100 ? +s.pcp : null;
        if (success!=null) passes.push({name:p.name,n:s.pa,volume:s.prog,share:ratio(s.prog,s.pa),success});
      }
      if (p.minutes>=450 && count(s.pwon) && count(s.plost)) {
        const won=s.pwon*90/p.minutes, lost=s.plost*90/p.minutes;
        recovery.push({name:p.name, pos:p.pos||'미분류',won,lost,net:won-lost});
      }
    }
    const shoot=card('16','player','한 번의 슈팅 가치','어느 선수의 슈팅 한 번이 가장 위협적이었나요?',
      '시즌 기대 득점 · 슈팅 10회 이상'+when,
      '같은 구단·선수의 기대 득점과 슈팅 10회 이상이 필요해요.',sample('shots'),10);
    if (shots.length) {
      const top = shots.sort(desc(o=>o.quality))[0];
      shoot(top.name+'의 슈팅당 기대 득점은 '+f2(top.quality)+'골이에요.',
        '90분당 슈팅 '+f2(top.volume)+'회와 한 번의 가치를 곱하면 90분당 '+f2(top.total)+'골을 기대할 수 있어요.',
        ['선수','슈팅','슈팅 /90','기대 골 /90','기대 골 /회'],shots.map(o=>[o.name,o.n+'회',f2(o.volume),f2(o.total),f2(o.quality)]),
        shots.map(o=>bar(o.name,o.quality,f2(o.quality))));
    }
    const pass=card('17','player','패스 100개 중 전진 패스 비중','누가 가장 자주 공을 앞으로 보냈나요?',
      '시즌 패스 시도 100회 이상'+when,
      '패스 100회 이상과 전진 패스·성공률을 함께 확인해야 해요.',sample('pa'),100);
    if (passes.length) {
      const top=passes.sort(desc(o=>o.share))[0];
      pass(top.name+'의 패스 100개 중 '+f1(top.share)+'개가 전진 패스예요.',
        '패스 '+top.n+'회 가운데 '+top.volume+'회예요. 전체 패스 성공률은 '+pc(top.success)+'예요.',
        ['선수','시도','전진','패스 성공률','전진 비중'],passes.map(o=>[o.name,o.n+'회',o.volume+'회',pc(o.success),pc(o.share)]),
        passes.map(o=>bar(o.name,o.share,pc(o.share))));
    }
    const ball=card('18','player','공을 찾고 잃은 횟수','공을 되찾는 횟수와 잃는 횟수의 차이는요?',
      '시즌 450분 이상 · 90분당 횟수'+when,'450분 이상 뛴 선수의 회복과 손실 기록이 필요해요.',
      Math.max(0,...stats.filter(x=>ok(x.s.pwon)&&ok(x.s.plost)).map(x=>+x.p.minutes)),450);
    if (recovery.length) {
      const top = recovery.sort(desc(o=>o.net))[0];
      ball(top.name+'의 90분당 회복과 손실 차이는 '+sign(top.net,2)+'회예요.',
        '회복 '+f2(top.won)+'회, 손실 '+f2(top.lost)+'회예요. 공격을 많이 시도한 역할도 고려해요.',
        ['선수','위치','회복','손실','차이'],recovery.map(o=>[o.name,o.pos,f2(o.won),f2(o.lost),sign(o.net,2)+'회']),
        recovery.map(o=>bar(o.name,o.net,sign(o.net,2)+'회')));
    }
  }

  function performance(d,ctx,games,card) {
    const people=by(rows(d.squad).filter(p=>valid(p.name)),p=>p.name.trim());
    const players=new Map(), seen=new Set(), match=new Map(games.map(g=>[g.date+'|'+g.opp,g]));
    for (const g of rows(ctx.players)) {
      const date=day(g.date), key=date+'|'+g.opp, original=match.get(key);
      if (!date || !valid(g.opp) || (d.gameDate && date>day(d.gameDate)) || seen.has(key) || !eligible(d,g,ctx)) continue;
      if (original && (original.gf!==num(g.gf) || original.ga!==num(g.ga))) continue;
      if (g.league && !leagueGame(d,g)) continue;
      seen.add(key);
      const used=new Set();
      for (const row of rows(g.ps)) {
        if (!valid(row.n)) continue;
        const same=(people.get(row.n.trim())||[]).filter(p=>matchPlayer(p,row));
        if (same.length!==1 || used.has(same[0])) continue;
        const p=same[0];
        used.add(p);
        if (!players.has(p)) players.set(p,{name:p.name,goals:[],ratings:[]});
        const person=players.get(p);
        if (count(row.g) && (!ok(g.gf)|| +row.g<= +g.gf)) person.goals.push(+row.g);
        if (row.r>0 && row.r<=10) person.ratings.push(+row.r);
      }
    }
    const goals=[],rating=[];
    let sample=0;
    for (const {name,goals:g,ratings:r} of players.values()) {
      const total=sum(g,x=>x);
      if (total) goals.push({name,total,n:g.length,scored:g.filter(x=>x>0).length,peak:ratio(Math.max(...g),total)});
      sample=Math.max(sample,r.length);
      if (r.length<5) continue;
      const avg=mean(r), peak=Math.max(...r), without=(avg*r.length-peak)/(r.length-1);
      rating.push({name,n:r.length,avg,peak,without,delta:avg-without});
    }
    const spread=card('19','player','골이 터진 경기의 폭','여러 경기에 걸쳐 득점한 선수는 누구인가요?',
      '야고비가 기록한 이번 시즌 출전 경기 · 여러 경기가 섞인 기록 제외',
      '경기별 출전 기록에서 한 골 이상 확인돼야 해요.');
    if (goals.length) {
      const x=goals.sort((a,b)=>b.scored-a.scored || b.total-a.total)[0];
      spread(x.name+'의 '+x.total+'골은 '+x.scored+'경기에서 나왔어요.',
        '확인한 '+x.n+'경기 중 가장 많이 넣은 하루가 '+pc(x.peak)+'를 차지해요.',
        ['선수','출전','골','최다 득점일 비중','득점 경기'],goals.map(t=>[t.name,t.n+'경기',t.total+'골',pc(t.peak),t.scored+'경기']),
        goals.map(t=>bar(t.name,t.scored,t.scored+'경기')));
    }
    const remove=card('20','player','가장 잘한 하루를 빼면','최고 평점 한 경기를 빼면 평균은요?',
      '기록된 출전 5경기 이상 · 시즌 평균에서 추정한 평점 포함',
      '한 선수의 평점이 확인된 경기가 '+Math.max(0,5-sample)+'개 더 필요해요.',sample,5);
    if (rating.length) {
      const x=rating.sort(desc(o=>o.without))[0];
      remove(x.name+'의 최고점을 빼면 평균 '+f2(x.without)+'점이에요.',
        '확인된 '+x.n+'경기 중 '+f2(x.peak)+'점 한 경기를 뺐어요. '+(f2(x.avg)===f2(x.without)?'소수 둘째 자리까지 평균이 같아요.':x.delta<0.005?'평균이 0.01점 미만으로 낮아져요.':'전체 평균보다 '+f2(x.delta)+'점 낮아요.'),
        ['선수','경기 수','평균','최고','제외 후'],rating.map(t=>[t.name,t.n+'경기',f2(t.avg),f2(t.peak),f2(t.without)]),
        rating.map(t=>bar(t.name,t.without,f2(t.without))));
    }
  }

  function seasonPoints(d,ctx,card) {
    const season=parseInt(d.season,10), prior=d.past;
    const archive=ctx.prior;
    const full=archive?.seasonComplete && valid(archive.club) && archive.club===d.club &&
      parseInt(archive.season,10)===season-1 && (!archive.career || archive.career===d.career) && list(archive.squad).length;
    const result=[];
    if (mode(d) && season>0 && (full || (!d.pastOff && prior?.club && prior.club===d.club && (!prior.season || prior.season===d.season)))) {
      const index=by(rows(full?archive.squad:prior.players).filter(p=>valid(p.name)),p=>p.name.trim());
      for (const p of rows(d.squad)) {
        if (!valid(p.name) || !count(p.apps) || +p.apps<=0 || !count(p.goals) || !count(p.assists)) continue;
        const history=(index.get(p.name.trim())||[]).filter(q=>matchPlayer(p,q));
        if (history.length!==1) continue;
        const old=history[0];
        const previous=full ? [[archive.season,season-1,old.apps,old.goals,old.assists]] : rows(old.s).filter(s=>Array.isArray(s) && s[1]===season-1);
        if (previous.length!==1) continue;
        const [,year,n,g,a]=previous[0];
        if (!count(n) || +n<=0 || !count(g) || !count(a)) continue;
        const before=+g + +a, now=+p.goals + +p.assists, more=(p.apps-n)*before/n;
        result.push({name:p.name,before,now,year,n,apps:p.apps,delta:now-before,more,rate:now-before-more});
      }
    }
    const finish=card('21','player','공격 포인트가 달라진 이유','이번 시즌 출전 수와 경기당 활약 중 무엇이 달라졌나요?',
      full ? '이번 시즌 누적과 직전 시즌 결산 · 전체 대회' : '이번 시즌 누적과 직전 시즌 · FM 경력의 직전 도움은 리그만 집계 · 참고치',
      '같은 구단의 직전 시즌과 이번 시즌 출전·골·도움이 모두 필요해요.',mode(d)&&rows(d.squad).some(p=>p.apps>0)?1:0,2);
    if (!result.length) return;
    const x=result.sort(desc(o=>o.delta))[0];
    finish(x.name+'의 골과 도움 합계는 직전 시즌 대비 '+sign(x.delta)+'개예요.',
      x.n+'경기 '+x.before+'개에서 '+x.apps+'경기 '+x.now+'개로 달라졌어요. '+
      (d.seasonComplete?'두 시즌이 끝난 시점의 기록이에요.':'이번 시즌은 진행 중이라 출전 기회가 달라요.'),
      ['선수','직전 → 이번','출전 수 몫','경기당 변화 몫','증감'],
      result.map(o=>[o.name,o.before+' → '+o.now,sign(o.more,2),sign(o.rate,2),sign(o.delta)+'개']),
      [bar('출전 수 몫',x.more,sign(x.more,2)),bar('경기당 변화 몫',x.rate,sign(x.rate,2))]);
  }

  function attendance(records,card) {
    const sides=[[],[]];
    for (const g of records) {
      if (!g.home || !g.league || !count(g.att) || !g.att) continue;
      const wknd=[0,6].includes(new Date(g.date).getUTCDay());
      sides[+wknd].push(g.att);
    }
    const have=sum(sides,a=>Math.min(3,a.length));
    const missing=sides.map((a,i)=>a.length<3?(i?'주말 ':'주중 ')+(3-a.length)+'경기':'').filter(Boolean);
    const finish=card('22','team','관중이 모인 요일','홈경기 관중은 주중과 주말 중 언제 더 많은가요?',
      '직접 기록한 홈 리그 · 토·일을 주말로 집계 · 관중 중간값',
      '관중 수가 확인된 홈 리그 경기가 '+missing.join(', ')+' 더 필요해요.',have,6);
    if (have<6) return;
    const data=sides.map((a,i)=>{
      a.sort((a,b)=>a-b);
      const m=Math.floor(a.length/2);
      return {title:i?'주말':'주중',n:a.length,median:(a[m]+a[(a.length-1)>>1])/2};
    });
    const gap=data[1].median-data[0].median;
    const number=x=>x.toLocaleString('ko-KR')+'명';
    finish(gap ? (gap>0?'주말':'주중')+' 중간값이 '+number(Math.abs(gap))+' 더 많아요.' : '주중과 주말의 중간값이 같아요.',
      '주중 '+data[0].n+'경기와 주말 '+data[1].n+'경기만 비교했어요.',
      ['요일','표본','관중 중간값'],data.map(o=>[o.title,o.n+'경기',number(o.median)]),
      data.map(o=>bar(o.title,o.median,number(o.median))));
  }

  function leagueExtras(ctx,groups,stats,b,card) {
    const ages=[],cross=[];
    for (const [pos,players] of groups) {
      const pair=b?.y21?.[pos], valid=players.filter(p=>count(p.age) && p.age>0);
      if (!valid.length || pos==='GK' || !count(pair?.[0]) || !count(pair?.[1]) || +pair[1]===0 || +pair[0]>+pair[1]) continue;
      const total=sum(valid,p=>+p.minutes), under=sum(valid.filter(p=>p.age<=21),p=>+p.minutes);
      const ours=ratio(under,total), league=ratio(pair[0],pair[1]);
      ages.push({pos,under,total,ours,league,delta:ours-league});
    }
    const date=b?.date?' · 리그 '+b.date:'';
    const youth=card('23','team','어린 선수에게 열린 자리','21세 이하 선수가 리그보다 많이 뛴 자리는요?',
      '나이·포지션을 확인한 선수 · 출전 1분 이상 · 골키퍼 제외'+date,
      '우리 팀과 리그의 같은 포지션 출전 분 합계를 확인해야 해요. 경기 없는 날 집계해요.',
      [...groups].some(([k,v])=>k!=='GK' && v.some(p=>p.age>0))?1:0,2);
    if (ages.length) {
      const x=ages.sort(desc(o=>o.delta))[0];
      youth(x.delta>0 ? roleNames[x.pos]+'의 21세 이하 비중이 리그보다 '+pc(x.delta)+'p 높아요.' : '비교한 자리에서 리그보다 높은 곳은 없어요.',
        roleNames[x.pos]+' 선수의 '+x.total+'분 중 21세 이하가 '+x.under+'분을 뛰었어요.',
        ['포지션','21세 이하','우리 팀','리그','차이'],ages.map(o=>[roleNames[o.pos],o.under+'분',pc(o.ours),pc(o.league),pp(o.delta)]),
        ages.map(o=>bar(roleNames[o.pos],o.delta,pp(o.delta))));
    }
    let ready=false;
    for (const {p,s} of stats) {
      if (p.minutes<450 || !count(s.cra) || s.cra<20 || !count(s.crc) || +s.crc>+s.cra) continue;
      const pos=role(p,ctx.league), ref=b?.cross?.[pos];
      if (!pos || pos==='GK') continue;
      ready=true;
      if (!count(ref?.[0]) || +ref[0]<3 || !ok(ref[1]) || +ref[1]>100) continue;
      const pct=ratio(s.crc,s.cra);
      cross.push({name:p.name,pos,success:+s.crc,tries:+s.cra,pct,n:+ref[0],median:+ref[1],delta:pct-ref[1]});
    }
    const crosses=card('24','player','측면 크로스 기준선','크로스 성공률이 같은 자리의 중간값보다 높은가요?',
      '시즌 450분·20회 이상 · 같은 자리 리그 3명 이상'+date,
      ready?'같은 포지션의 리그 크로스 값이 확인되면 비교해요.':'시즌 450분·크로스 20회 이상인 선수와 리그 자료 확인이 필요해요.',ready?1:0,2);
    if (!cross.length) return;
    const x=cross.sort(desc(o=>o.delta))[0];
    crosses(x.name+'의 성공률은 리그 중간값과 '+pp(x.delta)+' 차이예요.',
      x.tries+'번 중 '+x.success+'번 성공했어요. '+roleNames[x.pos]+' '+x.n+'명의 중간값은 '+pc(x.median)+'예요.',
      ['선수','위치','성공 / 시도','성공률','리그 중간','차이'],
      cross.map(o=>[o.name,o.pos,o.success+' / '+o.tries,pc(o.pct),pc(o.median),pp(o.delta)]),
      cross.map(o=>bar(o.name,o.delta,pp(o.delta))));
  }

  function build(d,ctx) {
    d=d||{}; ctx=ctx||{};
    const {cards,card}=models();
    const T=table(d), me=myRow(d,T), players=fit(d);
    const groups=by(players,p=>role(p,ctx.league));
    const byPosition=by(players,p=>valid(p.pos)?Y.posName?.(p.pos)||p.pos:role(p,ctx.league));
    const games=mode(d)?fixtures(d,ctx):[], league=games.filter(g=>g.league);
    const records=mode(d)?recorded(d,ctx,games):[];
    const base=mode(d)?eligibleLeague(d,ctx):null;
    const stats=statRows(d,players);
    promotion(d,card);
    scoring(ctx,byPosition,card);
    contracts(d,ctx,card);
    afterGoals(records,card);
    roles(ctx,base,players,card);
    rematch(league,card);
    similar(d,T,me,league,card);
    wages(byPosition,ctx,card);
    monthChange(league,card);
    rivalPoints(T,me,league,card);
    leagueResults(d,mode(d)?ctx:{},T,me,league,card);
    chase(d,mode(d)?ctx:{},T,me,card);
    cups(games,card);
    details(stats,card,stats.length && day(d.stats?.date)?' · '+day(d.stats.date):'');
    performance(d,mode(d)?ctx:{},games,card);
    seasonPoints(d,ctx,card);
    attendance(records,card);
    leagueExtras(ctx,groups,stats,base,card);
    return cards.sort((a,b)=>+a.id - +b.id);
  }

  Y.mods.labdata = { build, upcoming };
})(window.YG);
