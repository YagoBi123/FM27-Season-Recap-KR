/* Four read-only match views. This module and its stylesheet are loaded on demand.
 * Never synthesize events, league standings, sanctions, or detailed match statistics. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.match642) return;

  const state = Y.state, esc = x => Y.esc(String(x == null ? '' : x));
  const rows = l => Array.isArray(l) ? l.filter(Boolean) : [];
  const num = n => n == null || typeof n === 'boolean' || String(n).trim() === '' || !Number.isFinite(+n) ? null : +n;
  const show = (n, dp, unit = '') => num(n) == null ? '—' : (dp == null ? +n : (+n).toFixed(dp)) + unit;
  const day = x => String(x || '').slice(0, 10);
  const valid = s => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s));
  const md = s => valid(day(s)) ? day(s).slice(5).replace('-', '.') : '—';
  const ahead = (s,n) => valid(s) && num(n) != null && Math.abs(n) < 10000 ? new Date(Date.parse(s) + n * 86400000).toISOString().slice(0,10) : '';
  const gap = (a,b) => valid(a) && valid(b) ? Math.round((Date.parse(b)-Date.parse(a))/86400000) : null;
  const el = (cls, h, attrs = '') => '<div class="md-' + cls + '"' + attrs + '>' + h + '</div>';
  const note = s => '<span class="md-note">' + esc(s) + '</span>';
  const b = (s,c='') => '<b class="' + (c ? 'md-' + c : '') + '">' + esc(s) + '</b>';
  const tag = (s,c='muted') => '<span class="md-tag md-' + c + '">' + esc(s) + '</span>';
  const ha = h => h == null ? note('—') : tag(h ? '홈' : '원정',h ? 'gold' : 'blue');
  const flex = h => el('flex',h), pair = h => el('pair',h);
  const panel = (title, hint, body, cls='') => el('panel ' + cls,el('head','<strong>' + esc(title) + '</strong>' + hint) + el('body',body));
  const button = (act, key, h, cls='') => '<button type="button" class="md-btn ' + cls + '" data-md642="' + act + '" data-value="' + esc(key) + '">' + h + '</button>';
  const bar = (value, color = 'mint') => el('rail',el('ink','',' style="background:var(--md-' + color + ');width:' + Math.min(100,Math.max(0,value)) + '%"'));
  const result = (us,them) => num(us) == null || num(them) == null ? note('—') : b(+us + ' – ' + +them, +us > +them ? 'mint' : +us < +them ? 'red' : 'muted');
  const form = str => flex(String(str || '').replace(/[^WDL]/g,'').slice(-5).split('').map(x => tag(({W:'승',D:'무',L:'패'})[x],({W:'mint',D:'muted',L:'red'})[x])).join('') || note('—'));
  const total = ns => ns.reduce((a,c) => a+c,0);
  const mean = values => { const ns = values.map(num).filter(n => n != null); return ns.length ? total(ns)/ns.length : null; };
  const choice = (field, values, selected, name) => '<select data-md-filter="' + field + '" aria-label="' + name + '">' + values.map(([k,v]) =>
    '<option value="' + esc(k) + '"' + (k === selected ? ' selected' : '') + '>' + esc(v) + '</option>').join('') + '</select>';
  const grid = (heads, body, cls = '') => '<div class="md-grid"><table class="md-table ' + cls + '"><thead><tr>' +
    heads.map(h => '<th scope="col">' + esc(h) + '</th>').join('') + '</tr></thead><tbody>' + body + '</tbody></table></div>';
  const tr = (cells, cls='') => '<tr class="' + cls + '">' + cells.map(v => '<td>' + v + '</td>').join('') + '</tr>';
  function crest(d,name,id) {
    if (id == null) id = (rows(d.table).find(t => t.team === name) || {}).logo;
    const src = name && Y.logoSrc(num(id),name);
    return src ? '<img loading="lazy" class="md-logo" src="' + esc(src) + '" alt="" onerror="this.hidden=true">' : '';
  }
  const team = (d,name,id) => flex(crest(d,name,id) + b(name || '상대 미정'));
  function face(d,p) {
    const person = rows(d.squad).find(x => x.name === p.name);
    return Y.faceHtml(num(person && person.id) ?? num(p.id),p.name,'md-face');
  }
  // A dotted stroke marks a skipped observation, never a computed value.
  function plot(series, colors, labels, step = false, baseline = 0, ceiling = null) {
    const vals = series.flat().filter(x => x != null);
    if (vals.length < 2) return note('기록이 두 건 이상 필요합니다.');
    const lo = baseline ?? Math.min(...vals), hi = Math.max(lo+0.1,ceiling ?? Math.max(...vals));
    const lines = series.map((l,j) => {
      let prev = null, path = '';
      l.forEach((v,i) => {
        if (v == null) return;
        const x = 6 + (i*488)/Math.max(1,l.length-1), y = 143 - 136*(v-lo)/(hi-lo);
        if (prev) {
          const dotted = i !== prev.i + 1;
          const route = 'M' + prev.x + ' ' + prev.y + (step && !dotted ? ' H'+x+' V'+y : ' L'+x+' '+y);
          path += '<path d="' + route + '" fill="none" stroke="currentColor" vector-effect="non-scaling-stroke" stroke-width="2.2"' + (dotted ? ' stroke-dasharray="3 4"' : '') + '/>';
        }
        if (l.length <= 12) path += '<ellipse cx="' + x + '" cy="' + y + '" rx="4" ry="5" fill="currentColor"/>';
        prev = {i,x,y};
      });
      return '<g class="md-' + colors[j] + '">' + path + '</g>';
    }).join('');
    return el('plot','<svg viewBox="0 0 500 150" preserveAspectRatio="none" aria-hidden="true"><path d="M6 7H494 M6 41H494 M6 75H494 M6 109H494 M6 143H494" stroke="#47505c" stroke-dasharray="5 6"/>' + lines + '</svg>') +
      (labels ? el('axis',labels.map(note).join('')) : '');
  }

  // A club change must not attach a previous club's statistics to this season.
  function archive(d) {
    const games = [], seen = new Set(), today = day(d.gameDate);
    function add(r) {
      const h = r.mineHome == null ? r.home === d.club : !!r.mineHome;
      const when = day(r.date), opp = h ? r.away : r.home;
      if ((h ? r.home : r.away) !== d.club || !opp || !valid(when) || (valid(today) && when > today)) return;
      if (num(r.hs) == null || num(r.as) == null) return;
      const key = [when,r.home,r.away].join('|');
      if (seen.has(key)) return;
      seen.add(key);
      games.push({r, id:String(r.id || key), when, home:h, opp, comp:r.comp || '', logo:h?r.awayLogo:r.homeLogo,
        season:r.season || Y.seasonOfDate(when), gf:+(h?r.hs:r.as), ga:+(h?r.as:r.hs),
        us:(h?r.hStats:r.aStats)||{}, them:(h?r.aStats:r.hStats)||{}, players:rows(h?r.hMen:r.aMen)});
    }
    rows(Y.mcStore(d).list).forEach(add);
    if (d.lastMatch && d.lastMatch.done) add(d.lastMatch);
    rows(d.recent).forEach(g => {
      if (!g.opp || g.home == null) return;
      add({date:g.date,mineHome:g.home,home:g.home?d.club:g.opp,away:g.home?g.opp:d.club,
        hs:g.home?g.gf:g.ga,as:g.home?g.ga:g.gf,homeLogo:g.home?null:g.logo,awayLogo:g.home?g.logo:null,comp:g.comp});
    });
    return games.sort((a,c) => c.when.localeCompare(a.when));
  }

  function competition(d) {
    const C = Y.mods.comphub;
    const list = C.list(d);
    let mode = 'a';
    try { mode = localStorage.getItem('yagobi.comphub.lay') || 'a'; } catch (_) {}
    if (mode === 'b' || mode === 'c') return C.html(d);
    if (!list.length) return panel('참가 대회','',note('대회 일정이 아직 없습니다.'));
    const layout = flex(button('layout','a','대회 판','md-on') + button('layout','b','목록 + 큰 판') + button('layout','c','한 줄씩'));
    const colors = {facup:'red',eflcup:'mint',uel:'blue',ucl:'blue',uecl:'mint'};
    function league(c) {
      if (!c.table.length) return note('첫 경기 후 순위표가 열립니다.');
      const body = c.table.map(t => tr([b(show(t.pos),t.zone === 'down'?'red':t.zone === 'playoff'?'mint':t.zone?'gold':'muted'),
        team(d,t.team,t.logo),show(t.played),show(t.won),show(t.drawn),show(t.lost),show(t.gd),b(show(t.points)),form(t.form)],t.mine?'md-on':'')).join('');
      return grid(['순','팀','경기','승','무','패','득실','승점','최근 5'],body,'md-standings');
    }
    function cup(c) {
      const run = c.run || {}, games = rows(run.games), next = c.next, out = c.st === 'out';
      const top = (out ? games.at(-1) : next || games.at(-1)) || {opp:run.outBy,stage:run.outStage,logo:run.outLogo};
      const pending = next && next === top;
      const stale = pending && day(top.date) < day(d.gameDate);
      const score = pending ? b('VS','gold') : num(top.gf) == null ? b(run.outScore || '—') : result(top.gf,top.ga);
      const hero = el('tie',pair(b(top.stage || '대진','gold') + note(stale ? '일정 갱신 대기' : md(top.date))) +
        el('versus',team(d,d.club) + score + team(d,top.opp,top.logo)) +
        pair(ha(top.home) + note(out ? '탈락' : c.outcome || (top.penWin?'승부차기 승':top.penLoss?'승부차기 패':pending?'대진':'지난 경기'))));
      const path = games.concat(next || []).map(g => pair(flex(note(g.stage || md(g.date)) + team(d,g.opp,g.logo)) +
        (g===next ? tag(stale?'갱신 대기':md(g.date),'blue') : g.penWin || g.penLoss ? tag(g.penWin?'PK 승':'PK 패',g.penWin?'mint':'red') : result(g.gf,g.ga)))).join('');
      const complete = games.filter(g => num(g.gf)!=null && num(g.ga)!=null);
      const summary = complete.length ? pair(b(complete.length+'경기') + note(total(complete.map(g=>+g.gf))+'득점 · '+total(complete.map(g=>+g.ga))+'실점')) : '';
      return hero + el('path',b('진출 경로') + (path || note(c.outcome || '대진 발표 전')) + summary);
    }
    function card(c) {
      const tone = c.lg ? 'gold' : colors[c.kc] || 'blue';
      const status = c.lg && c.me ? show(c.me.pos,null,'위')+' · '+show(c.me.points,null,'점') :
        ({out:'탈락',pre:'시작 전',wait:'대진 대기',alive:'진행 중',old:c.outcome||'종료',win:'우승',done:'종료'})[c.st];
      const logo = '<span class="md-badge">'+esc(c.name.split(' ')[0].slice(0,3))+(c.img?'<img src="'+esc(c.img)+'" alt="" onerror="this.hidden=true">':'')+'</span>';
      const head = el('caph',flex(logo + b(c.name,tone)) + pair(note('목표 · '+(c.obj || '미정'))+tag(status,c.st==='out'?'red':tone)));
      const players = c.pl.map(p => button('player',p.n,pair(flex(face(d,{name:p.n,id:p.id})+b(p.n))+flex(note(p.t)+b(p.v,'mint'))),'md-person')).join('');
      const leaders = el('leaders',b('활약 선수') + (players || note('대회별 선수 기록이 없습니다.')));
      const foot = flex(button('detail',c.name,'대회 자세히 ›') + button('go',c.lg?'predict':'matches',c.lg?'시즌 전망 ›':'경기 일정 ›'));
      return el('competition',head+el('cbody',c.lg?league(c):cup(c))+leaders+foot,' style="--stripe:var(--md-'+tone+')"');
    }
    const only = list.length === 1 && list[0].lg;
    const extra = only ? el('single',pace(d) + difficulty(d, upcoming(d)) + preview(d,upcoming(d)[0])) : '';
    return el('tools',b('참가 대회 '+list.length+'개') + layout) + el('competitions n'+Math.min(list.length,5),list.map(card).join('')+extra);
  }

  const controls = {schedule:'',competition:'',season:'',site:''};
  const today = d => day((Y.topDate && Y.topDate(d)) || d.gameDate);
  const upcoming = d => rows(d.next).filter(g=>!g.res && valid(day(g.date)) && day(g.date)>=today(d)).sort((a,c)=>day(a.date).localeCompare(day(c.date)));
  const lookup = (d,name) => rows(d.table).find(t=>t.team===name);
  function pace(d) {
    const tb = rows(d.table), me = tb.find(t=>t.mine) || {}, other = tb.find(t=>t.pos===(me.pos===1?2:1));
    const diff = other && num(me.points)!=null && num(other.points)!=null ? me.points-other.points : null;
    const chart = d.chart || {}, rounds = rows(chart.rounds).filter(g=>num(g.round)>0 && num(g.points)!=null);
    const tail = rounds.at(-1), current = tail && (!chart.teams || !tb.length || tb.length===+chart.teams) &&
      (me.played==null || Math.abs(+tail.round - me.played)<=1) && (me.points==null || +tail.points===+me.points);
    const span = current ? Array.from({length:Math.min(10,+tail.round)},(_,i)=>Math.max(1,+tail.round-9)+i) : [];
    const pts = span.map(n=>num((rounds.find(g=>+g.round===n)||{}).points));
    const info = diff==null ? note('순위 집계 전') : tag(other.pos+'위와 '+Math.abs(diff)+'점 차','gold');
    return panel('누적 승점',info,pair(b(d.club+' · '+show(me.points,null,'점'),'mint') + (other?note(other.team+' · '+show(other.points,null,'점')):'')) +
      (pts.filter(p=>p!=null).length>=2 ? plot([pts],['mint'],span.map(n=>n+'R'),false,null) +
        (pts.includes(null)?note('점선은 기록이 없는 구간입니다.'):'') :
        pair(note('최근 리그 전적') + form(me.form)) + pair(note('현재 순위') + b(show(me.pos,null,'위'),'gold'))));
  }
  function difficulty(d,nx) {
    const n = rows(d.table).length;
    const list = nx.slice(0,5);
    const body = list.map(g => {
      const t = lookup(d,g.opp), p = num(t && t.pos);
      const color = p<=n/3?'red':p>n*2/3?'mint':'gold';
      return el('difficulty',note(md(g.date)) + ha(g.home)+team(d,g.opp,g.logo)+ (p>0?bar((n+1-p)/n*100,color)+b(p+'위',color):note('순위 미상')));
    }).join('');
    return panel('다음 5경기 난이도',note('확인 '+list.length+'경기'),body || note('다음 경기 일정이 없습니다.'));
  }
  function preview(d,g) {
    if (!g) return panel('다음 상대 미리보기','',note('대진이 확정되면 표시됩니다.'));
    const t = lookup(d,g.opp)||{};
    const h = rows(g.meetings).sort((a,c)=>day(c.date).localeCompare(day(a.date))).slice(0,3);
    const leaders = rows(d.stats && d.stats.league).flatMap(cat=>rows(cat.rows).filter(r=>r.team===g.opp && r.name).slice(0,1));
    return panel('다음 상대 미리보기',flex(note(md(g.date))+ha(g.home)),pair(team(d,g.opp,g.logo) + note(show(t.pos,null,'위')+' · '+show(t.points,null,'점')) + form(t.form)) +
      pair(note('누적 득실') + b(show(t.gf)+'득 '+show(t.ga)+'실') + note('맞대결') + flex(h.length?h.map(m=>result(m.gf,m.ga)).join(''):note('—'))) +
      pair(note('주요 선수')+b(leaders[0]?.name || '—') + note('부상 정보 미제공')));
  }
  function calendar(d,nx) {
    const begin = today(d);
    if (!valid(begin)) return panel('경기 몰림 달력','',note('기준일을 확인할 수 없습니다.'));
    const days = Array.from({length:21},(_,i)=>ahead(begin,i));
    const matches = nx.filter(g=>days.includes(day(g.date)));
    const cells = days.slice(0,7).map(s=>note('일월화수목금토'[new Date(s).getUTCDay()])).join('') +
      days.map(s=>{
        const f = matches.find(g=>day(g.date)===s), t=+s.slice(-2)===1 ? (+s.slice(5,7))+'/1': +s.slice(-2);
        return f ? '<span title="'+esc(f.opp)+'">'+tag(t,f.home?'gold':'blue')+'</span>' : b(t);
      }).join('');
    const gaps = matches.slice(1).map((g,i)=>gap(day(matches[i].date),day(g.date)));
    const shortest = gaps.length?Math.min(...gaps):null;
    return panel('경기 몰림 달력',note(md(begin)+' – '+md(days.at(-1))),el('calendar',cells)+
      pair(note(gaps.length?'휴식 '+gaps.map(n=>Math.max(0,n-1)+'일').join(' → '):matches.length+'경기')+
      (shortest && shortest<=3 ? b(shortest+'일 만에 또 경기','red'):flex(ha(true)+ha(false)))));
  }
  function availability(d,nx) {
    const names = rows(d.injuries).map(i=>{
      const back = ahead(today(d),num(i.days));
      const first = back && nx.find(g=>day(g.date)>=back);
      return pair(b(i.player || '—') + note(back?md(back):i.duration||'미정') + (first?b(first.opp+'전','mint'):note('대진 미정')));
    });
    if (Y.sched && Y.sched.amOf) {
      const mail = Y.sched.amOf(d) || {};
      Object.entries(mail).forEach(([p,o]) => { if (o.sus) names.push(pair(b(p)+tag('징계','red')+note('복귀일 확인 필요'))); });
    }
    const yc = rows(d.stats && d.stats.players).filter(p => p.s && num(p.s.yc)>=4 && p.name).sort((a,c)=>c.s.yc-a.s.yc);
    return panel('부상·징계 복귀',tag('예상','blue'), names.join('') || note('복귀 예정 정보가 없습니다.'))+
      panel('경고 누적 위험',tag('4장 이상','gold'),(yc.map(p=>pair(b(p.name)+tag(p.s.yc+'장','gold'))).join('') || note('확인된 누적 기록이 없습니다.'))+
        note('출전 정지 기준은 대회마다 다릅니다.'));
  }
  function races(d,nx) {
    const tb=rows(d.table), me=tb.find(t=>t.mine), n=tb.length, st=d.status||{}, left=num(st.remaining);
    const rivals=tb.filter(t=>!t.mine && t.pos && t.team).sort((a,c)=>a.pos-c.pos).slice(0,2);
    const fx=rows(d.roundFx).filter(g=>!g.r && !g.lv && valid(g.d) && g.d>=today(d)).sort((a,c)=>a.d.localeCompare(c.d));
    const fixtures=t=>t.mine?nx.filter(g=>g.league || g.comp===d.division):fx.filter(g=>g.h===t.team || g.a===t.team).map(g=>({opp:g.h===t.team?g.a:g.h,date:g.d}));
    const compare=panel('남은 상대 평균 순위',note('확인된 일정'), [me,...rivals].filter(Boolean).map(t=>{
      const rank=fixtures(t).map(g=>num(lookup(d,g.opp)?.pos)).filter(p=>p>0), avg=mean(rank);
      return pair(team(d,t.team,t.logo)+(avg?bar((n+1-avg)/n*100,t.mine?'red':'blue')+note(rank.length+'경기')+b(show(avg,1,'위')):note('대진 미확인')));
    }).join('')||note('순위표 집계 전'));
    const games=panel('경쟁 팀 다음 경기',note('리그'),rivals.map(t=>{
      const f=fixtures(t)[0];
      return pair(team(d,t.team,t.logo)+(f?note(md(f.date))+b(f.opp):note('일정 미확인')));
    }).join('')||note('순위표 집계 전'));
    // Conservative ceiling. A win over another contender reduces their maximum.
    let calc='';
    if (me && left!=null && left>=0 && n>1 && +st.size===n && num(me.points)!=null && num(me.played)!=null &&
        tb.every(t=>num(t.points)!=null && num(t.played)!=null && +t.played<=+me.played+left)) {
      const rivals=tb.filter(t=>!t.mine);
      const upper=t=>+t.points+3*(+me.played+left-t.played);
      const max=rivals.map(upper).sort((a,c)=>c-a);
      const ours=fixtures(me);
      const won=rivals.map(t=>upper(t)-3*(ours.length===left?ours.filter(g=>g.opp===t.team).length:0)).sort((a,c)=>c-a);
      const target=(k,name)=>{
        const need=max[k-1]+1-me.points;
        const desc=need<=0?'확정':need<=3*left?'+'+need+'점':won[k-1]<+me.points+3*left?'전승 시 확정':'다른 결과에 달림';
        return pair(note(name)+b(desc,need<=0?'mint':'gold'));
      };
      const promotion=tb.filter(t=>t.zone==='up').map(t=>num(t.pos)).filter(Boolean);
      if (promotion.length) calc+=target(Math.max(...promotion),'자동 승격');
      calc+=target(1,'우승')+note('승점 단독 우위 기준');
    }
    return [compare,games+panel('승격·우승 확정',note(show(left,null,'경기 남음')),calc||note('남은 경기 수와 순위표가 필요합니다.'))];
  }
  function schedule(d,games) {
    const formats = rows(d.fixtures).map(g=>({date:g.d,comp:g.c,stage:g.s,opp:g.o,home:g.h,res:g.r,gf:g.gf,ga:g.ga,league:g.l}));
    const key=g=>[day(g.date),g.opp,g.home].join('|'), all=new Map();
    const recorded=games.filter(g=>(!d.season || g.season===d.season) && !Y.isFriendlyComp(g.comp));
    const sources=[...recorded.map(g=>({...g,date:g.when,res:'played'})),...rows(d.recent),...rows(d.next),...formats];
    sources.forEach(g=>{
      const date=day(g.date); if (!valid(date) || Y.isFriendlyComp(g.comp)) return;
      if (!g.res && num(g.gf)==null && date<today(d)) return;
      const k=key(g), old=all.get(k) || {};
      all.set(k,{...old,...g,date,logo:g.logo??old.logo,meetings:g.meetings||old.meetings});
    });
    const list=[...all.values()].sort((a,c)=>a.date.localeCompare(c.date));
    const nx=list.filter(g=>!g.res && num(g.gf)==null && g.date>=today(d));
    const comps=[...new Set(list.map(g=>g.comp).filter(Boolean))];
    if (!comps.includes(controls.schedule)) controls.schedule='';
    const selected=list.filter(g=>!controls.schedule || g.comp===controls.schedule);
    const html=selected.map((g,i)=>{
      const tone=['blue','gold','mint','red'][Math.max(0,comps.indexOf(g.comp))%4], m=g.date.slice(0,7);
      const first=!i||selected[i-1].date.slice(0,7)!==m;
      const days=gap(today(d),g.date);
      const played=g.res || num(g.gf)!=null;
      const prior=rows(g.meetings)[0];
      const memo=g.id?button('open',g.id,'경기 분석 ›'):prior?result(prior.gf,prior.ga):note(g.stage||'—');
      return tr([note(first?m.replace('-','.'):'') + b(md(g.date)),tag(g.comp || '—',tone),team(d,g.opp,g.logo),ha(g.home),
        played?result(g.gf,g.ga):b(days===0?'오늘':'D-'+days,'gold'),memo],g===nx[0]?'md-on':first?'md-month':'');
    }).join('');
    const table=panel('일정 · 결과 (FM 순서)',choice('schedule',[['','전체 대회'],...comps.map(c=>[c,c])],controls.schedule,'대회'),html?
      grid(['날짜','대회','상대','장소','결과','메모'],html,'md-fx'):note('확인된 일정이 없습니다.'),'md-schedule');
    const [compare,race]=races(d,nx);
    return el('upper',pace(d)+difficulty(d,nx)+preview(d,nx[0])) +
      el('lower',table+el('context',calendar(d,nx)+compare+availability(d,nx)+race));
  }

  function shotMap(d,m) {
    const v=d.vizFm;
    const direct=v && [v.date,v.home,v.away].join('|')===m.id && v.raw;
    let shots=direct && direct.shots;
    if (!shots) {
      const read=Y.mods.viz?.rec ? Y.mods.viz.rec(d,m.id) : Y.loadJson(Y.careerKey(d,'viz'),null)?.m?.[m.id];
      if (read && (!read.club || read.club===d.club)) shots=read.shots;
    }
    const sums=pair(b(show(m.us.TotalShots),'mint')+note('슈팅')+b(show(m.them.TotalShots),'blue')) +
      pair(b(show(m.us.ShotsOnTarget),'mint')+note('유효 슈팅')+b(show(m.them.ShotsOnTarget),'blue'));
    if (!shots) return panel('슈팅 기록',note('우리 · 상대'),sums+note('구역 정보가 없어 경기 합계만 표시합니다.'));
    // 1-based ShotLocationPitchReference data. Areas, never fabricated shot coordinates.
    const locations=[null,[90,179],[58,144],[13,27],[122,144],[167,27],[13,102],[167,102],
      [49,48],[47,91],[90,82],[131,48],[133,91],[90,28]];
    function half(key,offset,color) {
      const points=rows(shots[key]).filter(p=>locations[p[0]] && num(p[1])>0);
      const dots=points.map(p=>{
        const [x,y]=locations[p[0]];
        return '<circle cx="'+x+'" cy="'+y+'" r="13" fill="currentColor"/><text font-size="17" font-weight="800" text-anchor="middle" x="'+x+'" y="'+(y+6)+'" fill="#101823">'+Number(p[1])+'</text>';
      }).join('');
      return '<g class="md-'+color+'" transform="translate('+offset+' 0)"><rect x="1" y="12" width="178" height="188" fill="#183237" stroke="#587779"/><path d="M74 12V3H106V12 M50 12V54H130V12 M25 12V113H155V12 M58 113Q90 150 122 113 M60 200Q90 164 120 200" fill="none" stroke="#86a8a6"/>'+dots+'</g>';
    }
    return panel('슈팅 지도',note('구역별 횟수'),pair(b('우리','mint')+b('상대','blue'))+
      el('pitch','<svg viewBox="0 0 370 202">'+half('us',0,'mint')+half('op',190,'blue')+'</svg>')+sums);
  }

  function flow(m) {
    const pts=rows(m.r.pts).filter(p=>num(p.t)!=null && +p.t>=0 && +p.t<=150).sort((a,c)=>a.t-c.t);
    if (pts.length<2) return {body:'',interval:''};
    const end=Math.ceil(pts.at(-1).t);
    if (!end) return {body:'',interval:''};
    let idx=-1;
    const perMinute=Array.from({length:end+1},(_,minute)=>{
      while (idx+1<pts.length && pts[idx+1].t<=minute) idx++;
      return pts[idx] || {};
    });
    const xg=(p,home)=>p.tv!=null && !(p.tv & (home?4:8)) ? null : num(home?p.hx:p.ax);
    const xs=perMinute.map(p=>xg(p,m.home)), ys=perMinute.map(p=>xg(p,!m.home));
    const pos=perMinute.map(p=>num(p.hp)>0 && +p.hp<=100 ? (m.home?+p.hp:100-p.hp) : null);
    const ticks=Array.from({length:7},(_,i)=>Math.round(i*end/6)+'′');
    const ok=pts.some(p=>num(p.hx)>0 || num(p.ax)>0) || (num(m.us.ExpectedGoals)===0 && num(m.them.ExpectedGoals)===0);
    const x=ok ? panel('누적 xG',flex(b(show(m.us.ExpectedGoals,2),'mint')+b(show(m.them.ExpectedGoals,2),'blue')),
      plot([xs,ys],['mint','blue'],ticks,true)) : '';
    const p=pos.filter(n=>n!=null).length>=2 ? panel('점유율 흐름',note('우리 팀 · 누적'),plot([pos],['mint'],ticks,false,0,100)) : '';
    let interval='';
    if (ok && pts.length>=6) {
      const ranges=[];
      for (let start=0;start<end;start+=15) {
        if (start>=90 && end<=100) break;
        const at=Math.min(end,start===75 && end<=100?end:start+15);
        const delta=a=>a[at]==null || (start>0 && a[start]==null) || (!start && pts[0].t>5) ? null : Math.max(0,a[at]-(start?a[start]:0));
        ranges.push({start,at,x:delta(xs),y:delta(ys)});
      }
      const peak=Math.max(.01,...ranges.flatMap(r=>[r.x||0,r.y||0]));
      const cell=(n,t)=>pair((n!=null?bar(100*n/peak,t):'')+b(show(n,2),t));
      interval=panel('15분 구간별 xG',flex(b('우리','mint')+b('상대','blue')),
        el('intervals',ranges.map(g=>el('period',note(g.start+'–'+g.at+'′')+cell(g.x,'mint')+cell(g.y,'blue'))).join('')));
    }
    return {body:x || p ? el('flows',x+p):'',interval};
  }

  const fields=[['점유율','TotalPossession','%'],['슈팅','TotalShots'],['유효 슈팅','ShotsOnTarget'],
    ['기대 득점','ExpectedGoals'],['패스 성공률','PassCompletionPercentage','%'],['코너킥','Corners']];
  function analysis(d,list) {
    if (!list.length) return panel('경기 분석','',note('경기 종료 후 기록이 여기에 표시됩니다.'));
    const m=list.find(g=>g.id===state.mcSel)||list[0], r=m.r;
    const selection=panel('경기 선택',note(list.length+'경기'),list.map(g=>button('select',g.id,
      note(md(g.when))+ha(g.home)+team(d,g.opp,g.logo)+result(g.gf,g.ga),'md-game'+(g===m?' md-on':''))).join(''),'md-select');
    const stats=fields.map(([label,k,s=''])=>{
      const u=num(m.us[k]), v=num(m.them[k]);
      if (u==null && v==null) return '';
      return el('stat',pair(b(show(u,null,s),'mint')+note(label)+b(show(v,null,s),'blue'))+
        (u!=null && v!=null && u+v>0 ? bar(100*u/(u+v)): ''));
    }).join('');
    const totalStats=stats?panel('팀 기록',note('우리 · 상대'),stats):'';
    const score=el('score',el('meta',b(m.comp)+note(m.when+' · '+(m.home?'홈':'원정'))+(r.att?note('관중 '+Number(r.att).toLocaleString()+'명'):''))+
      el('vs',team(d,d.club)+result(m.gf,m.ga)+team(d,m.opp,m.logo))+
      el('meta',(r.potm?b('최우수 선수','gold')+b(r.potm)+note(show(r.potmRating,1)):'')+button('go','trend','시즌 흐름 ›')));
    const rating=m.players.filter(p=>num(p.rating)>0 && p.name).sort((a,c)=>c.rating-a.rating).map(p=>
      el('rating',face(d,p)+b(p.name)+bar(+p.rating*10,p.rating>=7?'mint':'blue')+b(show(p.rating,1),p.rating>=7?'mint':'blue'))).join('');
    const players=rating?panel('선수 평점',note('우리 팀 ↓'),rating):'';
    const events=rows(r.ev).filter(e=>e.k==='goal').sort((a,c)=>a.t-c.t).map(e=>pair(flex(
      tag(show(e.t,null,'′'),e.home===m.home?'mint':'blue') + b(e.who || (e.home===m.home?d.club:m.opp))) + b(e.sc || '—'))).join('');
    const goals=events || r.scorers ? panel('득점 장면',note('홈 – 원정'),events || note(r.scorers)) : '';
    const {body,interval}=flow(m);
    const details=stats || rating || events || body || d.vizFm ? el('graphics',shotMap(d,m)+body+players):panel('경기 기록','',note('이 경기는 결과만 남아 있습니다.'));
    return el('history',selection+totalStats)+el('report',score+details+(goals || interval?el('key',goals+interval):''));
  }

  function trend(d,all) {
    const seasons=[...new Set(all.map(m=>m.season).filter(Boolean))].sort().reverse();
    if (d.season && !seasons.includes(d.season)) seasons.unshift(d.season);
    if (!seasons.includes(controls.season)) controls.season=d.season || seasons[0] || '';
    const within=all.filter(m=>!controls.season || controls.season===m.season);
    const comps=[...new Set(within.map(m=>m.comp).filter(Boolean))];
    if (!comps.includes(controls.competition)) controls.competition='';
    const list=within.filter(m=>(!controls.competition || m.comp===controls.competition) && (!controls.site || m.home===(controls.site==='H')));
    const active=list.find(m=>m.id===state.mcSel) || list[0];
    const head=el('tools',flex(b('시즌 흐름')+choice('season',seasons.map(v=>[v,v]),controls.season,'시즌') +
      choice('competition',[['','전체 대회'],...comps.map(v=>[v,v])],controls.competition,'대회')+
      choice('site',[['','홈 · 원정'],['H','홈'],['A','원정']],controls.site,'장소')) +
      (active?flex(note('기록된 '+list.length+'경기')+button('open',active.id,esc(md(active.when)+' '+active.opp)+' · 경기 분석 ›')):''));
    if (!active) return head+panel('경기별 기록','',note('이 조건에 맞는 경기 기록이 없습니다.'));
    const rest=list.filter(m=>m!==active), values=[
      ['기대 득점','us','ExpectedGoals',2],['허용 xG','them','ExpectedGoals',2],
      ['유효 슈팅','us','ShotsOnTarget',1],['점유율','us','TotalPossession',1,'%'],['패스 성공률','us','PassCompletionPercentage',1,'%']];
    const cards=values.map(([title,which,key,dp,s=''])=>{
      const sample=rest.map(m=>num(m[which][key])).filter(n=>n!=null);
      const now=num(active[which][key]);
      if (now==null || sample.length<3) return '';
      const avg=mean(sample), delta=now-avg, tone=(which==='them'?delta<=0:delta>=0)?'mint':'red';
      const series=list.slice(0,10).reverse().map(m=>num(m[which][key]));
      return panel(title,tag((delta>0?'+':'')+show(delta,dp,s?'%p':''),tone),pair(b(show(now,null,s))+note('다른 '+sample.length+'경기 평균 '+show(avg,dp,s)))+
        plot([series],[tone],null,false,null));
    }).join('');
    const recent=list.slice(0,5).reverse();
    const peak=Math.max(.01,...recent.flatMap(m=>[num(m.us.ExpectedGoals)||0,num(m.them.ExpectedGoals)||0]));
    const column=(v,c)=>el('column',b(show(v,2),c)+(num(v)!=null?el('pillar','',' style="height:'+68*v/peak+'%;background:var(--md-'+c+')"'):''));
    const compare=panel('최근 '+recent.length+'경기',flex(b('기대 득점','mint')+b('허용 xG','blue')),
      el('bars',recent.map(m=>el('group',el('columns',column(m.us.ExpectedGoals,'mint')+column(m.them.ExpectedGoals,'blue'))+
      team(d,m.opp,m.logo)+pair(note(md(m.when))+result(m.gf,m.ga)))).join('')));
    const side=panel('홈과 원정',note('승부차기 전 결과'),[true,false].map(h=>{
      const matches=list.filter(m=>m.home===h), n=matches.length;
      if (!n) return pair(ha(h)+note('기록 없음'));
      const w=matches.filter(m=>m.gf>m.ga).length, dr=matches.filter(m=>m.gf===m.ga).length;
      const pct=Math.round(100*w/n);
      return el('side',el('ring',b(pct+'%'),' style="--win:'+pct+'%"')+el('venue',pair(ha(h)+b(w+'승 '+dr+'무 '+(n-w-dr)+'패'))+
        pair(note('경기당 xG')+b(show(mean(matches.map(m=>m.us.ExpectedGoals)),2),'mint'))));
    }).join(''));
    const summary=list.length>=3 && list.some(m=>Object.keys(m.us).length)?el('plots',compare+side):'';
    const table=grid(['날짜','대회','상대','장소','결과','xG','허용 xG','슈팅','유효','점유율','패스 성공','코너킥'],list.map(m=>
      tr([button('select',m.id,md(m.when)),tag(m.comp||'—','blue'),team(d,m.opp,m.logo),ha(m.home),result(m.gf,m.ga),
        show(m.us.ExpectedGoals,2),show(m.them.ExpectedGoals,2),show(m.us.TotalShots),show(m.us.ShotsOnTarget),
        show(m.us.TotalPossession,null,'%'),show(m.us.PassCompletionPercentage,null,'%'),show(m.us.Corners)],active===m?'md-on':'')).join(''),'md-record');
    return head + (cards?el('metrics',cards):'') + summary + panel('경기별 기록',note('날짜를 눌러 비교 경기 선택'),table,'md-records');
  }


  let identity='', loading=false;
  function render(view,d,force=false) {
    const host=document.getElementById('view-'+view);
    if (!d || !host || !d.club) return;
    const key=[d.career,d.club,d.season].join('|');
    if (key!==identity) {
      identity=key;
      for (const k of Object.keys(controls)) controls[k]='';
      if (!state.mcDirect) state.mcSel=null;
    }
    if (view==='comps' && !Y.mods.comphub) {
      if (!loading) {
        loading=true;
        Y.loadMod('comphub',()=>{ loading=false; if (state.view==='comps') render('comps',state.data,true); },
          ()=>{ loading=false; host.innerHTML='<p>대회 자료를 불러오지 못했습니다.</p>'; });
      }
      return;
    }
    let root=host.querySelector(':scope > .match642');
    if (!root) {
      root=document.createElement('div');
      root.className='match642 md-'+view;
      host.appendChild(root);
      root.addEventListener('change',e=>{
        const name=e.target.dataset.mdFilter;
        if (!Object.hasOwn(controls,name)) return;
        controls[name]=e.target.value;
        render(view,state.data,true);
      });
      root.addEventListener('click',e=>{
        const t=e.target.closest('[data-md642],[data-chlay],[data-chsel],[data-chopen],[data-chfull]');
        if (!t) return;
        const command=t.dataset.md642, value=t.dataset.value;

        e.stopPropagation();
        if (view==='comps') {
          const u=Y.mods.comphub.ui;
          if (t.dataset.chsel) u.sel=t.dataset.chsel;
          if (t.dataset.chopen) u.open=u.open===t.dataset.chopen?'':t.dataset.chopen;
          if (t.dataset.chfull) {
            const name=t.dataset.chfull;
            u.full[name]=t.closest('.ch-lb')?u.full[name]===false:!u.full[name];
          }
        }
        if (command==='go') { Y.navGo(value); return; }
        if (command==='player') { Y.openPlayer(value); return; }
        if (command==='open' || command==='select') {
          state.mcSel=value;
          state.mcDirect=true;
          if (command==='open') { Y.navGo('analysis'); return; }
        }
        if (command==='detail' || command==='layout' || t.hasAttribute('data-chlay')) {
          if (command==='detail') Y.mods.comphub.ui.sel=value;
          const layout=command==='detail'?'b':t.dataset.chlay || value;
          try { localStorage.setItem('yagobi.comphub.lay',layout); } catch (_) {}
        }
        render(view,state.data,true);
      });
    }
    const stamp=[key,d.version,d.gameDate,state.mcSel].join('|');
    if (!force && d.version!=null && root._stamp===stamp) return;
    let html;
    if (view==='comps') html=competition(d);
    else {
      const list=archive(d);
      if (view==='matches') html=schedule(d,list);
      if (view==='analysis') html=analysis(d,list);
      if (view==='trend') html=trend(d,list);
    }
    if (html==null) return;
    root._stamp=stamp;
    if (root._markup===html && root.firstChild) return;
    const scroll=root.querySelector('.md-select .md-body')?.scrollTop;
    root.innerHTML=html;
    root._markup=html;
    const gameList=root.querySelector('.md-select .md-body');
    if (gameList && scroll) gameList.scrollTop=scroll;
    const active=root.querySelector('.md-fx .md-on');
    if (active) {
      const scroller=active.closest('.md-grid');
      requestAnimationFrame(()=>{ if(scroller && active.isConnected) scroller.scrollTop=active.offsetTop - scroller.clientHeight*.45; });
    }
  }
  Y.mods.match642={render};
})(window.YG);
