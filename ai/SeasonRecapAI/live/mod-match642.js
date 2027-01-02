/* Four read-only match views. This module and its stylesheet are loaded on demand.
 * Never synthesize events, league standings, sanctions, or detailed match statistics. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.match642) return;

  const state = Y.state, esc = x => Y.esc(String(x == null ? '' : x));
  const rows = l => Array.isArray(l) ? l.filter(Boolean) : [];
  const num = n => (typeof n === 'number' || typeof n === 'string' && n.trim() !== '') && Number.isFinite(+n) ? +n : null;
  const validScore = n => Number.isInteger(num(n)) && +n >= 0;
  const show = (n, dp, unit = '') => num(n) == null ? '—' : (dp == null ? +n : (+n).toFixed(dp)) + unit;
  const day = x => String(x || '').slice(0, 10);
  const valid = s => /^\d{4}-\d\d-\d\d$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
  const md = s => valid(day(s)) ? day(s).slice(5).replace('-', '.') : '—';
  const ahead = (s,n) => valid(s) && num(n) != null && Math.abs(n) < 10000 ? new Date(Date.parse(s) + n * 86400000).toISOString().slice(0,10) : '';
  const gap = (a,b) => valid(a) && valid(b) ? Math.round((Date.parse(b)-Date.parse(a))/86400000) : null;
  const el = (cls, h, attrs = '') => '<div class="md-' + cls + '"' + attrs + '>' + h + '</div>';
  const note = s => '<span class="md-note">' + esc(s) + '</span>';
  const b = (s,c='') => '<b class="' + (c ? 'md-' + c : '') + '">' + esc(s) + '</b>';
  const tag = (s,c='muted') => '<span class="md-tag md-' + c + '">' + esc(s) + '</span>';
  const neutral = g => !!(g && Y.neutralCup && Y.neutralCup(g.comp)), site = g => neutral(g) ? '중립' : g.home ? '홈' : '원정';
  const ha = h => h == null ? note('—') : h && typeof h === 'object' ? (neutral(h) ? tag('중립') : ha(h.home)) : tag(h ? '홈' : '원정',h ? 'gold' : 'blue');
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
  const tr = (cells, cls='', date='') => '<tr class="' + cls + '">' + cells.map((v,i) => '<td' + (!i && date?' data-sort="'+esc(date)+'"':'') + '>' + v + '</td>').join('') + '</tr>';
  function crest(d,name,id) {
    if (id == null) id = (rows(d.table).find(t => t.team === name) || {}).logo;
    if(id==null) id=rows(d.recent).concat(rows(d.next)).find(t=>t.opp===name && t.logo!=null)?.logo;
    const src = name && Y.logoSrc(num(id),name);
    if(!src && name) return '<span aria-hidden="true" title="로고 없음" class="md-initial">'+esc(Array.from(name.trim())[0]||'')+'</span>';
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
    if (vals.length < 2) return note('기록이 두 건 이상 필요해요.');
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
      if (r.live || r.done===false || !validScore(r.hs) || !validScore(r.as)) return;
      const key = [when,r.home,r.away].join('|');
      if (seen.has(key)) return;
      seen.add(key);
      games.push({r, id:String(r.id || key), when, home:h, opp, comp:r.comp || '', logo:h?r.awayLogo:r.homeLogo,
        season:r.season || Y.seasonOfDate(when), gf:+(h?r.hs:r.as), ga:+(h?r.as:r.hs),
        us:(h?r.hStats:r.aStats)||{}, them:(h?r.aStats:r.hStats)||{}, players:rows(h?r.hMen:r.aMen)});
    }
    const filed=rows(Y.mcStore(d).list);
    // A report may be opened on the final whistle, before the archive writer runs.
    // Only use a confirmed final from this match day. Prefer the filed events and flow.
    const live=d.liveMatch?.match;
    if (live && day(live.date)===today && Y.mcConfirmedFT?.(d,live)) {
      const stored=filed.find(r=>day(r.date)===today && r.home===live.home && r.away===live.away);
      if (!stored || stored.restored) add({...live,live:false,done:true,fromLive:1});
    }
    filed.forEach(add);
    if (d.lastMatch && d.lastMatch.done) add(d.lastMatch);
    rows(d.recent).forEach(g => {
      if (!g.opp || g.home == null) return;
      add({date:g.date,mineHome:g.home,home:g.home?d.club:g.opp,away:g.home?g.opp:d.club,
        hs:g.home?g.gf:g.ga,as:g.home?g.ga:g.gf,homeLogo:g.home?null:g.logo,awayLogo:g.home?g.logo:null,comp:g.comp});
    });
    return games.sort((a,c) => c.when.localeCompare(a.when));
  }

  // Expected domestic cups are a guide, never confirmed competitions or played matches.
  function draws(d,list) {
    if (d.seasonComplete || d.archive || d._nxHeld || !Y.noLeagueYet?.(d) ||
        d.nation && !/^(잉글랜드|england|eng)$/i.test(d.nation) ||
        !/^(?:(?:잉글랜드|english)\s*)?(?:프리미어\s*리그|premier league|epl|efl\s*(?:챔피언십|리그\s*(?:원|투)|championship|league (?:one|two)))$/i.test(d.division||'')) return '';
    const known=list.map(c=>c.name).concat(rows(d.next).map(g=>g.comp),rows(d.fixtures).map(g=>g.c));
    const pending=[['FA컵',/FA\s*(컵|cup)/i],['리그컵',/EFL\s*(컵|cup)|리그\s*컵|league cup|카라바오|carabao/i]]
      .filter(([,test])=>!known.some(n=>test.test(n||'')));
    return pending.length ? el('tools md-draws',flex(b('참가 예상','gold')+pending.map(([name])=>tag(name+' · 추첨 전')).join(''))+note('소속 리그 기준 · FM에 대진이 나오면 참가 대회에 표시')) : '';
  }
  function competition(d) {
    const C = Y.mods.comphub;
    const list = C.list(d);
    let mode = 'a';
    try { mode = localStorage.getItem('yagobi.comphub.lay') || 'a'; } catch (_) {}
    const expected=draws(d,list);
    if (mode === 'b' || mode === 'c') return expected + C.html(d);
    if (!list.length) return panel('참가 대회','',note('대회 일정이 아직 없어요.'));
    const layout = flex(button('layout','a','대회 판','md-on') + button('layout','b','목록 + 큰 판') + button('layout','c','한 줄씩'));
    const colors = {facup:'red',eflcup:'mint',uel:'blue',ucl:'blue',uecl:'mint'};
    const hero = c => c.me && num(c.me.pos)>0 && num(c.me.points)!=null && !Y.preLeague(d);
    function league(c) {
      if(Y.preLeague(d))return note('개막 전 · 첫 경기 뒤 순위표가 나와요.');
      if (!c.table.length) return note('첫 경기 뒤 순위표가 나와요.');
      // md-zone-v1: rank in a zone chip, same colours as the home table (우승 · UCL · UEL · UECL · 승격 · PO · 강등).
      const zl = {champion:'우승',europe:'UCL',europe2:'UEL',europe3:'UECL',up:'승격',playoff:'플레이오프',down:'강등'};
      const rank = t => zl[t.zone] && num(t.pos) > 0 ? '<span class="md-pchip pz-'+t.zone+'">'+(+t.pos)+'</span>' : b(show(t.pos),'muted');
      const seen = [...new Set(c.table.map(t => t.zone).filter(z => zl[z]))];
      const legend = seen.length ? '<div class="md-zlegend">'+seen.map(z => '<span class="pz-'+z+'"><i></i>'+zl[z]+'</span>').join('')+'</div>' : '';
      const body = c.table.map(t => tr([rank(t),
        team(d,t.team,t.logo),show(t.played),show(t.won),show(t.drawn),show(t.lost),show(t.gd),b(show(t.points)),form(t.form)],t.mine?'md-on':'')).join('');
      // comp-r6 (jacob 12-22 시안 R6): our rank big, the gap to the lines that matter for this club, five teams around us; the full table stays one click away.
      const me = c.table.find(t => t.mine), pts = t => num(t.points);
      const full = () => grid(['순','팀','경기','승','무','패','득실','승점','최근 5'],body,'md-standings') + legend;
      if (!hero(c)) return full();
      const i = c.table.indexOf(me), good = ['champion','europe','europe2','europe3','up','playoff'];
      const goals = [], over = !(d.next || []).length && (d.seasonComplete || d.status?.remaining === 0 && d.status.played > 0);   // season over: the gaps are final, not something still ahead
      // Use the reported rank, not the first row of a partial league table.
      const first = +me.pos===1, other = c.table.find(t=>+t.pos===(first?2:1));
      if (!first) {
        const above = c.table.slice(0,i).reverse().find(t => t!==other && t.zone !== me.zone && good.includes(t.zone) && pts(t) != null);
        if (above) goals.push(b(zl[above.zone]+(over?' 자리와 ':'까지 ')+(pts(above)-pts(me))+(over?'점 차로 끝':'점'),'mint') + note(show(above.pos)+'위 '+above.team+' '+pts(above)+'점'));
        else if (i > 0 && c.table[i-1]!==other && pts(c.table[i-1]) != null) goals.push(b(show(c.table[i-1].pos)+(over?'위와 ':'위까지 ')+(pts(c.table[i-1])-pts(me))+(over?'점 차로 끝':'점'),'mint') + note(c.table[i-1].team+' '+pts(c.table[i-1])+'점'));
        const below = c.table.slice(i+1).find(t => t.zone !== me.zone && pts(t) != null);
        if (good.includes(me.zone) && below) goals.push(b(zl[me.zone]+' 자리 '+(pts(me)-pts(below))+'점 앞','gold') + note(show(below.pos)+'위 '+below.team+' '+pts(below)+'점'));
        else { const down = c.table.slice(i+1).find(t => t.zone === 'down' && pts(t) != null); if (down) goals.push(b('강등권과 '+(pts(me)-pts(down))+(over?'점 차로 끝':'점 차'),pts(me)-pts(down) <= 6 ? 'red' : 'muted') + note(show(down.pos)+'위 '+down.team+' '+pts(down)+'점')); }
      }
      if (other && pts(other)!=null) goals.push(b((first?'2위':'선두')+'와 '+Math.abs(pts(other)-pts(me))+'점 차','gold') + note(other.team+' '+pts(other)+'점'));
      const from = Math.max(0, Math.min(c.table.length-5, i-2));
      const near = c.table.slice(from, from+5).map(t => tr([rank(t),team(d,t.team,t.logo),show(t.played),show(t.gd),b(show(t.points)),form(t.form)],t.mine?'md-on':'')).join('');
      // The league can play more than two rounds or split. A team count is not a fixture count.
      const left = !over && num(d.status?.remaining);
      const summary = el('lghero', el('lgpos', b(show(me.pos)+'위') + note(pts(me)+'점 · '+show(me.played)+'경기'+(left > 0 && left < 60 ? ' · 남은 '+left+'경기' : ''))) + goals.map(g => el('lggoal', g)).join(''));
      if (c.table.length < 6) return summary + full();
      return summary +
        grid(['순','팀','경기','득실','승점','최근 5'],near,'md-standings md-near') +
        '<details class="md-fold md-lgall"><summary>전체 순위표 '+c.table.length+'팀 펼치기</summary>' + full() + '</details>';
    }
    function cup(c) {
      const run = c.run || {}, games = rows(run.games), next = c.next, out = c.st === 'out';
      const top = (out ? games.at(-1) : next || games.at(-1)) || {opp:run.outBy,stage:run.outStage,logo:run.outLogo};
      const pending = next && next === top;
      const stale = pending && day(top.date) < day(d.gameDate);
      const score = !top.opp ? '' : pending ? b('VS','gold') : num(top.gf) == null ? b(run.outScore || '—') : result(top.gf,top.ga);
      const hero = el('tie',pair(b(top.stage || '대진','gold') + note(stale ? '일정 갱신 대기' : md(top.date))) +
        (top.opp ? el('versus',team(d,d.club) + score + team(d,top.opp,top.logo)) : b(c.outcome || '대진 발표 전')) +
        pair(ha({...top,comp:top.comp||c.name}) + note(out ? '탈락' : c.outcome || (top.penWin?'승부차기 승':top.penLoss?'승부차기 패':pending?'대진':'지난 경기'))));
      const path = games.concat(next || []).map(g => pair(flex(note(g.stage || md(g.date)) + team(d,g.opp,g.logo)) +
        (g===next ? tag(stale?'갱신 대기':md(g.date),'blue') : g.penWin || g.penLoss ? tag(g.penWin?'PK 승':'PK 패',g.penWin?'mint':'red') : result(g.gf,g.ga)))).join('');
      const complete = games.filter(g => num(g.gf)!=null && num(g.ga)!=null);
      const summary = complete.length ? pair(b(complete.length+'경기') + note(total(complete.map(g=>+g.gf))+'득점 · '+total(complete.map(g=>+g.ga))+'실점')) : '';
      // comp-r6: how far we have come, one short bar per round we actually played (green = through, red = out, gold = next).
      const steps = games.concat(next || []).filter(g => g.stage).filter((g,i,all) => !all[i+1] || all[i+1].stage !== g.stage);
      const through = g => g !== next && !(out && g === games.at(-1));
      const track = steps.length > 1 ? el('track', steps.map(g => '<span class="md-step '+(g === next ? 'next' : through(g) ? 'ok' : 'out')+'"><i></i>'+esc(g.stage)+'</span>').join('')) : '';
      const met = c.obj && games.concat(next || []).some(g => g.stage && String(c.obj).includes(g.stage) ) ? pair(note('목표 · '+c.obj) + b('달성 ✓','mint')) : '';
      return track + hero + el('path',b('진출 경로') + (path || note(c.outcome || '대진 발표 전')) + summary + met);
    }
    function card(c) {
      const tone = c.lg ? 'gold' : colors[c.kc] || 'blue';
      const status = c.lg && Y.preLeague(d)?'개막 전':c.lg && c.me ? [num(c.me.pos)>0?+c.me.pos+'위':'',num(c.me.points)!=null?+c.me.points+'점':''].filter(Boolean).join(' · ')||'순위 나오기 전' :
        ({out:'탈락',pre:'시작 전',wait:'대진 대기',alive:'진행 중',old:c.outcome||'종료',win:'우승',done:'종료'})[c.st];
      const logo = '<span class="md-badge">'+esc(c.name.split(' ')[0].slice(0,3))+(c.img?'<img src="'+esc(c.img)+'" alt="" onerror="this.hidden=true">':'')+'</span>';
      const waiting=!c.lg && c.st==='pre' && !c.next;
      const head = el('caph',flex(logo + b(c.name,tone)) + pair(note('목표 · '+(c.obj || '미정'))+(c.lg && hero(c) ? '' : tag(waiting?'추첨 전':status,c.st==='out'?'red':tone))));
      const players = c.pl.map(p => button('player',p.n,pair(flex(face(d,{name:p.n,id:p.id})+b(p.n))+flex(note(p.t)+b(p.v,'mint'))),'md-person')).join('');
      const leaders = players ? el('leaders',b('활약 선수') + players) : '';   // comp-r6: no empty box when the competition has no player record
      const foot = flex(button('detail',c.name,'대회 자세히 ›') + (c.lg||/^(shield|usc)$/.test(c.kc)||waiting?'':button('tree',c.name,'대진표 ›')) + button('go',c.lg?'predict':'matches',c.lg?'시즌 전망 ›':'경기 일정 ›'));
      return el('competition',head+(waiting?'':el('cbody',c.lg?league(c):cup(c)))+leaders+foot,' style="--stripe:var(--md-'+tone+')"');
    }
    const only = list.length === 1 && list[0].lg;
    const trend=only && pace(d), official=only && upcoming(d).filter(g=>!friendly(g));
    // Let the remaining rows use the open space, up to a normal five-match card.
    // Expanding all standings must not stretch them to the height of a whole league.
    const fill=only && !trend && official.length>=3 ? ' style="align-content:stretch;max-height:'+ (10+Math.min(5,official.length)*5.25)+'em"' : '';
    const extra=only ? el('single',trend + difficulty(d,official,true),fill) : '';
    return el('tools',b('참가 대회 '+list.length+'개') + layout) + expected + el('competitions n'+Math.min(list.length,5),list.map(card).join('')+extra);
  }

  const controls = {schedule:'',competition:'',season:'',site:'',shots:'us'};
  const today = d => day((Y.topDate && Y.topDate(d)) || d.gameDate);
  const upcoming = d => d._nxHeld ? [] : rows(d.next).filter(g=>g.opp && !g.res && num(g.gf)==null && valid(day(g.date)) && day(g.date)>=today(d)).sort((a,c)=>day(a.date).localeCompare(day(c.date)));
  const lookup = (d,name) => rows(d.table).find(t=>t.team===name);
  function pace(d, schedule=false) {
    const tb = rows(d.table), me = tb.find(t=>t.mine) || {}, other = tb.find(t=>t.pos===(me.pos===1?2:1));
    const diff = !Y.preLeague(d) && other && num(me.points)!=null && num(other.points)!=null ? me.points-other.points : null;
    const chart = d.chart || {}, rounds = rows(chart.rounds).filter(g=>num(g.round)>0 && num(g.points)!=null);
    const tail = rounds.at(-1), current = tail && (!chart.teams || !tb.length || tb.length===+chart.teams) &&
      (me.played==null || Math.abs(+tail.round - me.played)<=1) && (me.points==null || +tail.points===+me.points);
    const span = current ? Array.from({length:Math.min(10,+tail.round)},(_,i)=>Math.max(1,+tail.round-9)+i) : [];
    const pts = span.map(n=>num((rounds.find(g=>+g.round===n)||{}).points));
    // Only the schedule needs a fallback. The competition card already shows our rank and form.
    const canPlot = pts.filter(p=>p!=null).length>=2;
    if (schedule ? (!current && !(num(me.played)>0) && !me.form) : (Y.preLeague(d) || !canPlot)) return '';
    const info = !schedule ? note(d.club) : diff==null ? note('순위 나오기 전') : tag(other.pos+'위와 '+Math.abs(diff)+'점 차','gold');
    return panel('누적 승점',info,(!schedule ? '' : pair(b(d.club+(num(me.points)!=null?' · '+me.points+'점':''),'mint') + (other && num(other.points)!=null?note(other.team+' · '+other.points+'점'):''))) +
      (canPlot ? plot([pts],['mint'],span.map(n=>n+'R'),false,null) +
        (pts.includes(null)?note('점선은 기록이 없는 구간이에요.'):'') :
        (me.form ? pair(note('최근 리그 전적') + form(me.form)):'') + (!Y.preLeague(d) && num(me.pos)>0 ? pair(note('현재 순위') + b(me.pos+'위','gold')):'')));
  }
  function difficulty(d,nx,inline=false) {
    const n = rows(d.table).length;
    const list = nx.slice(0,5);
    const body = list.map((g,i) => {
      const t = lookup(d,g.opp), p = Y.preLeague(d)?null:num(t && t.pos);
      const color = p<=n/3?'red':p>n*2/3?'mint':'gold';
      const rank = p>0 ? bar((n+1-p)/n*100,color)+b(p+'위',color) : '<span class="md-note" style="grid-column:4/-1;text-align:end">순위 미상</span>';
      const line = el('difficulty',note(md(g.date)) + ha(g)+team(d,g.opp,g.logo)+rank);
      if (!inline || i) return line;
      return el('firstmatch',line+preview(d,g,true),' style="padding:.75em .6em;border-top:1px solid var(--md-gold);background:color-mix(in srgb,var(--md-gold) 8%,transparent)"');
    }).join('');
    return panel(inline?'다음 공식전과 난이도':'다음 공식전 난이도',note('확인 '+list.length+'경기'),body || note('다음 경기 일정이 없어요.'));
  }
  function preview(d,g,inline=false) {
    if (!g) return panel('다음 상대 미리보기','',note('대진이 확정되면 표시돼요.'));
    const t = lookup(d,g.opp)||{};
    const h = rows(g.meetings).sort((a,c)=>day(c.date).localeCompare(day(a.date))).slice(0,3);
    const leaders = rows(d.stats && d.stats.league).flatMap(cat=>rows(cat.rows).filter(r=>r.team===g.opp && r.name).slice(0,1));
    const info = Y.preLeague(d)?['개막 전']:[num(t.pos)>0?t.pos+'위':'',num(t.points)!=null?t.points+'점':''].filter(Boolean);
    const scores = h.filter(m=>num(m.gf)!=null && num(m.ga)!=null).map(m=>result(m.gf,m.ga));
    if (inline) {
      const stats = Y.preLeague(d) ? note('개막 전') :
        (num(t.points)!=null ? b('승점 '+t.points,'gold') : '') +
        (num(t.gf)!=null && num(t.ga)!=null ? note('누적 '+t.gf+'득점 · '+t.ga+'실점') : '') +
        (t.form ? form(t.form) : '');
      const more = [scores.length?'맞대결':'',leaders.length?'주요 선수':''].filter(Boolean).join(' · ');
      return (stats ? el('flex',stats,' style="flex-wrap:wrap;gap:1em;margin:.55em 0 0 min(7.5em,16%)"') : '') +
        (more ? '<details class="md-fold md-opponent" style="margin-top:.6em"><summary>'+more+'</summary>'+
          (scores.length?pair(note('맞대결')+flex(scores.join(''))):'')+
          (leaders.length?pair(note('주요 선수')+b(leaders[0].name)):'')+'</details>' : '');
    }
    return panel('다음 공식전 상대',flex(note(md(g.date))+ha(g)),
      pair(team(d,g.opp,g.logo) + (info.length?note(info.join(' · ')):'') + (t.form?form(t.form):'')) +
      (num(t.gf)!=null && num(t.ga)!=null ? pair(note('누적 득실')+b(t.gf+'득 '+t.ga+'실')) : '') +
      (scores.length?pair(note('맞대결')+flex(scores.join(''))):'') +
      (leaders.length?pair(note('주요 선수')+b(leaders[0].name)):''));
  }
  const friendly=g=>!!g.friendly || Y.isFriendlyComp(g.comp);
  function calendar(d,nx) {
    const begin = today(d);
    if (!valid(begin)) return panel('경기 몰림 달력','',note('게임 날짜를 확인할 수 없어요.'));
    const days = Array.from({length:21},(_,i)=>ahead(begin,i));
    const matches = nx.filter(g=>days.includes(day(g.date)));
    const cells = days.slice(0,7).map(s=>note('일월화수목금토'[new Date(s).getUTCDay()])).join('') +
      days.map(s=>{
        const f = matches.find(g=>day(g.date)===s), t=+s.slice(-2)===1 ? (+s.slice(5,7))+'/1': +s.slice(-2);
        return f ? '<span title="'+esc([f.comp,f.opp].filter(Boolean).join(' · '))+'">'+tag(t,friendly(f)?'fr':f.home==null?'muted':f.home?'gold':'blue')+'</span>' : b(t);
      }).join('');
    const gaps = matches.slice(1).map((g,i)=>gap(day(matches[i].date),day(g.date)));
    const shortest = gaps.length?Math.min(...gaps):null;
    return panel('경기 몰림 달력',note(md(begin)+' – '+md(days.at(-1))),el('calendar',cells)+
      pair(note(matches.length+'경기'+(gaps.length?' · 휴식 '+gaps.map(n=>Math.max(0,n-1)+'일').join(' → '):''))+
      (matches.some(friendly)?tag('친선','fr'):'')+
      (shortest && shortest<=3 ? b(shortest+'일 만에 또 경기','red'):flex(ha(true)+ha(false)))));
  }
  function availability(d,nx) {
    const names = rows(d.injuries).filter(i=>i.player).map(i=>{
      const back = ahead(today(d),num(i.days)<0?null:num(i.days));
      const first = back && nx.find(g=>day(g.date)>=back);
      return pair(b(i.player || '—') + note(back?md(back):i.duration||'미정') + (first?b(first.opp+'전','mint'):note('대진 미정')));
    });
    if (Y.sched && Y.sched.amOf) {
      const mail = Y.sched.amOf(d) || {};
      Object.entries(mail).forEach(([p,o]) => { if (o?.sus && p) names.push(pair(b(p)+tag('징계','red')+note('복귀일 확인 필요'))); });
    }
    const yc = rows(d.stats && d.stats.players).filter(p => p.s && num(p.s.yc)>=4 && p.name).sort((a,c)=>c.s.yc-a.s.yc);
    const alerts=yc.length ? '<details class="md-warn"><summary>경고 4장 이상 · '+yc.length+'명</summary>'+
      yc.map(p=>pair(b(p.name)+tag(p.s.yc+'장','gold'))).join('')+note('출전 정지 기준은 대회마다 달라요.')+'</details>' : '';
    return names.length || alerts ? panel('부상·징계 복귀',tag('예상','blue'),names.join('')+alerts) : '';
  }
  function races(d,nx) {
    const tb=rows(d.table), me=tb.find(t=>t.mine), n=tb.length, st=d.status||{}, left=num(st.remaining);
    const table=tb.slice().sort((a,c)=>a.pos-c.pos);
    const validRank=t=>num(t.pos)>0 && num(t.pos)<=n;
    const aligned=me && !Y.preLeague(d) && !d._tableOld && !d._nxHeld && validRank(me) && !d.seasonComplete &&
      (st.position==null || +st.position===+me.pos) && (st.points==null || +st.points===+me.points) &&
      (st.played==null || +st.played===+me.played);
    const rivals=aligned ? table.filter(t=>!t.mine && validRank(t) && t.team)
      .sort((a,c)=>Math.abs(a.pos-me.pos)-Math.abs(c.pos-me.pos)).slice(0,2) : [];
    const fx=rows(d.roundFx).filter(g=>!g.r && !g.lv && valid(g.d) && g.d>=today(d)).sort((a,c)=>a.d.localeCompare(c.d));
    const ours=nx.filter(g=>g.league || (d.division && g.comp===d.division));
    const fixtures=t=>t.mine?ours:fx.filter(g=>g.h===t.team || g.a===t.team)
      .map(g=>({opp:g.h===t.team?g.a:g.h,date:g.d})).filter(g=>g.opp);
    const compareTeams=aligned?[me,...rivals.filter(t=>fixtures(t).some(g=>num(lookup(d,g.opp)?.pos)>0))]:[];
    const compare=panel('남은 상대 평균 순위','', compareTeams.map(t=>{
      const games=fixtures(t);
      const rank=games.map(g=>num(lookup(d,g.opp)?.pos)).filter(p=>p>0 && p<=n), avg=mean(rank);
      if (!avg) return '';
      const sum=pair('<span class="md-rk">'+team(d,t.team,t.logo)+'</span>'+bar((n+1-avg)/n*100,t.mine?'mint':'blue')+note(rank.length+'경기')+b('평균 '+Math.round(avg)+'위'));
      const details=compareTeams.length===1 ? games.slice(0,3).map(g=>{
        const opp=lookup(d,g.opp);
        return opp && validRank(opp)?pair(note(md(g.date))+team(d,g.opp,g.logo)+b(opp.pos+'위','blue')):'';
      }).join(''):'';
      return sum+details;
    }).join('')||note('순위표와 일정이 확인되면 표시돼요.'));
    const games=rivals.map(t=>{
      const f=fixtures(t)[0];
      return f?pair(team(d,t.team,t.logo)+note(md(f.date))+b(f.opp)):'';
    }).join('');
    // Strict points guarantee. A win or draw forced into a head-to-head lowers that rival's ceiling.
    let calc='';
    const total=me && +me.played+left;
    if (aligned && Number.isInteger(left) && left>0 && n>1 && +st.size===n && total<=100 && table.filter(t=>t.mine).length===1 &&
        new Set(table.map(t=>t.team)).size===n && table.every((t,i)=>t.team && t.pos===i+1 &&
          Number.isInteger(t.points) && Number.isInteger(t.played) && t.played>=0 && t.played<=total &&
          (!i || t.points<=table[i-1].points))) {
      const direct=ours.length===left && new Set(ours.map(g=>g.date)).size===left &&
        ours.every(g=>g.opp!==me.team && lookup(d,g.opp)) &&
        table.every(t=>ours.filter(g=>g.opp===t.team).length<=total-t.played);
      const rivals=table.filter(t=>!t.mine).map(t=>({max:t.points+3*(total-t.played),
        other:left-(direct?ours.filter(g=>g.opp===t.team).length:0)}));
      const target=(k,name)=>{
        if (!(k>0 && k<n)) return '';
        for(let pts=0;pts<=left*3;pts++){
          const wins=Math.floor(pts/3), draws=pts%3;
          if (wins+draws>left) continue;
          const above=rivals.filter(t=>t.max-3*Math.max(0,wins-t.other)-2*Math.max(0,draws-Math.max(0,t.other-wins))>=me.points+pts);
          if (above.length<k) return pair(note(name)+b(pts?'+'+pts+'점':'확정',pts?'gold':'mint'));
        }
        // race-out-v1 (PC 12-23 버밍엄: 13th on 57 with one match left, 2nd on 85, read '다른 결과에 달림'): points are never lost,
        // so when k clubs already hold more than our best possible total the place is out of reach. Level on points stays open (goal difference).
        if (table.filter(t=>!t.mine && t.points>me.points+left*3).length>=k) return pair(note(name)+b('불가능'));
        return pair(note(name)+b('다른 결과에 달림','gold'));
      };
      const promotion=table.filter(t=>t.zone==='up').map(t=>t.pos);
      if (promotion.length && table.slice(0,Math.max(...promotion)).every(t=>t.zone==='up'||t.zone==='champion')) calc+=target(Math.max(...promotion),'자동 승격');
      calc+=target(1,'우승')+note('자력 확정 · 승점 단독 우위 기준');
    }
    if (!left && !nx.length && st.played>0) return ['',''];   // season-over-v1: nothing left to race for
    return [compare,panel('순위 경쟁',left>0?note(left+'경기 남음'):'',calc+games||note('남은 경기 수와 순위표가 필요해요.'))];
  }
  function schedule(d,games) {
    const formats = rows(d.fixtures).map(g=>({date:g.d,comp:g.c,stage:g.s,opp:g.o,home:g.h,res:g.r,gf:g.gf,ga:g.ga,league:g.l}));
    const key=g=>[day(g.date),g.opp,g.home].join('|'), all=new Map();
    const recorded=games.filter(g=>!d.season || g.season===d.season);
    const fr=rows([d.nextFriendly,...rows(d.friendlies)]).map(g=>({...g,friendly:true,league:false,comp:g.comp||'친선 경기'}));
    const sources=[...recorded.map(g=>({...g,date:g.when,res:'played'})),...rows(d.recent),...(d._nxHeld?[]:rows(d.next)),...formats,...fr];
    sources.forEach(g=>{
      const date=day(g.date); if (!valid(date)) return;
      if (!g.opp || !g.res && num(g.gf)==null && (d._nxHeld || date<today(d))) return;
      const k=key(g), old=all.get(k) || {};
      if (old.res && !g.res && num(g.gf)==null) return;
      all.set(k,{...old,...g,date,logo:g.logo??old.logo,meetings:g.meetings||old.meetings});
    });
    const list=[...all.values()].sort((a,c)=>a.date.localeCompare(c.date));
    const nx=list.filter(g=>!g.res && num(g.gf)==null && g.date>=today(d));
    const comps=[...new Set(list.map(g=>g.comp).filter(Boolean))];
    if (!comps.includes(controls.schedule)) controls.schedule='';
    const selected=list.filter(g=>!controls.schedule || g.comp===controls.schedule);
    // sched-up-v1 (jacob 12-22 "추천하는대로 고치고", 시안 1): next games pinned on top, past results newest month first
    // (each month folds, one summary line), result rows carry our scorers · xG · top rating · attendance from the stored record.
    const tone=g=>['blue','gold','mint','red'][Math.max(0,comps.indexOf(g.comp))%4];
    const band=x=>x>=8?'top':x>=7?'good':x>=6.5?'mid':'low';
    const isPlayed=g=>g.res || num(g.gf)!=null;
    const last=x=>{ const t=String(x||'').trim().split(/\s+/); return t.length>1?t[t.length-1]:t[0]||''; };
    const ahead3=selected.filter(g=>!isPlayed(g) && g.date>=today(d));
    const nextRow=(g,i,a)=>{
      const days=gap(today(d),g.date), t=lookup(d,g.opp), pos=Y.preLeague(d)?null:num(t && t.pos);
      const rest=i?gap(a[i-1].date,g.date):null, prior=rows(g.meetings).find(r=>num(r.gf)!=null && num(r.ga)!=null);
      return tr([b(md(g.date))+note(days==null?'':days===0?'오늘':'D-'+days+(rest>0?' · 쉬는 날 '+(rest-1)+'일':'')),tag(g.comp||'—',friendly(g)?'fr':tone(g)),
        team(d,g.opp,g.logo)+(pos>0?note(pos+'위'):''),ha(g),prior?note('지난 맞대결')+result(prior.gf,prior.ga):note(g.stage||'—'),t&&t.form?form(t.form):note('—')],
        (friendly(g)?'md-friendly ':'')+(g===nx[0]?'md-on':''),g.date);
    };
    const shown=ahead3.slice(0,3), later=ahead3.slice(3);
    const coming=ahead3.length?grid(['날짜','대회','상대','장소','메모','상대 최근'],shown.map(nextRow).join(''),'md-fx md-fxn')+
      (later.length?'<details class="md-fold"><summary>이후 '+later.length+'경기 더 보기</summary>'+grid(['날짜','대회','상대','장소','메모','상대 최근'],later.map((g,i)=>nextRow(g,i+3,ahead3)).join(''),'md-fx md-fxn')+'</details>':''):'';
    const done=selected.filter(isPlayed).sort((a,c)=>c.date.localeCompare(a.date));
    const rich=done.some(g=>g.r);
    const doneRow=g=>{
      const r=g.r, out=+g.gf>+g.ga?tag('승','mint'):+g.gf<+g.ga?tag('패','red'):tag('무','muted');
      let goals='', xg='', top='', att='';
      if (r) {
        const by=new Map();
        rows(r.ev).filter(e=>e && (e.k==='goal'||e.k==='og') && !!e.home===!!g.home && num(e.t)!=null).sort((x,y)=>x.t-y.t).forEach(e=>{
          const who=(e.who?last(e.who):'골')+(e.og||e.k==='og'?' (자책)':''); by.set(who,(by.get(who)||0)+1); });
        goals=[...by].map(([w,n])=>w+(n>1?' '+n:'')).join(' · ');
        const u=num(g.us.ExpectedGoals), v=num(g.them.ExpectedGoals);
        if (u!=null && v!=null) xg=show(u,2)+' : '+show(v,2);
        const best=g.players.filter(p=>num(p.rating)>0).sort((x,y)=>y.rating-x.rating)[0];
        if (best) top=esc(last(best.name))+' <b class="md-chip md-'+band(+best.rating)+'">'+show(best.rating,1)+'</b>';
        if (num(r.att)>0) att=Number(r.att).toLocaleString('en-US');
      }
      return tr([b(md(g.date)),tag(g.comp||'—',friendly(g)?'fr':tone(g)),team(d,g.opp,g.logo),ha(g),out+result(g.gf,g.ga),
        ...(rich?[goals?esc(goals):note('—'),xg||note('—'),top||note('—'),att||note('—')]:[]),g.id?button('open',g.id,'분석 ›'):note(g.stage||'')],friendly(g)?'md-friendly':'',g.date);
    };
    const months=[...new Set(done.map(g=>g.date.slice(0,7)))];
    if (!controls.months) controls.months=new Set(months.slice(0,2));
    const past=months.map(m=>{
      const gs=done.filter(g=>g.date.slice(0,7)===m), w=gs.filter(g=>+g.gf>+g.ga).length, l=gs.filter(g=>+g.gf<+g.ga).length;
      return '<details class="md-fold md-mon" data-md-month="'+m+'"'+(controls.months.has(m)?' open':'')+'><summary>'+b(m.slice(0,4)+'년 '+(+m.slice(5))+'월')+
        note(gs.length+'경기')+'<span class="md-wdl">'+b(w+'승','mint')+'<i>'+(gs.length-w-l)+'무</i>'+b(l+'패',l?'red':'muted')+'</span>'+
        note('득점 '+total(gs.map(g=>+g.gf))+' · 실점 '+total(gs.map(g=>+g.ga)))+'</summary>'+
        grid(['날짜','대회','상대','장소','결과',...(rich?['득점','xG','평점 1위','관중']:[]),''],gs.map(doneRow).join(''),'md-fx md-fxp'+(rich?' md-rich':''))+'</details>';
    }).join('');
    const pick=choice('schedule',[['','전체 대회'],...comps.map(c=>[c,c])],controls.schedule,'대회');
    const table=(coming?panel('다가오는 경기',note(ahead3.length+'경기'),coming,'md-schedule md-coming'):'')+
      panel('지난 결과',pick,past||note(coming?'아직 치른 경기가 없어요.':'확인된 일정이 없어요.'),'md-schedule md-past');
    const offDone=list.filter(g=>isPlayed(g) && !friendly(g));
    const wdl=a=>{ const w=a.filter(g=>+g.gf>+g.ga).length, l=a.filter(g=>+g.gf<+g.ga).length; return [w,a.length-w-l,l]; };
    const big=offDone.filter(g=>+g.gf>+g.ga).sort((x,y)=>(y.gf-y.ga)-(x.gf-x.ga)||y.gf-x.gf)[0];
    const [sw,sd,sl]=wdl(offDone), hm=wdl(offDone.filter(g=>g.home && !neutral(g))), aw=wdl(offDone.filter(g=>!g.home && !neutral(g)));
    const season=offDone.length?panel('이번 시즌 한눈에',note(offDone.length+'경기'),
      el('wdl3','<span>'+b(sw,'mint')+note('승')+'</span><span>'+b(sd)+note('무')+'</span><span>'+b(sl,'red')+note('패')+'</span>')+
      pair(note('홈')+b(hm[0]+'승 '+hm[1]+'무 '+hm[2]+'패'))+pair(note('원정')+b(aw[0]+'승 '+aw[1]+'무 '+aw[2]+'패'))+
      (big?pair(note('가장 큰 승리')+flex(result(big.gf,big.ga)+note(big.opp))):''),'md-season'):'';
    const official=nx.filter(g=>!friendly(g)), trend=pace(d,true), cal=calendar(d,nx);
    const [compare,race]=trend ? races(d,official) : ['',''];
    const side=season+(trend?cal:'')+compare+availability(d,nx)+race;
    return el('upper',(trend||cal)+(official.length?difficulty(d,official)+preview(d,official[0]):'')) +
      el('lower',el('sched',table)+(side?el('context',side):''));
  }

  function flow(m,raced) {   // raced: the xG race already stands in the 왜 block
    const pts=rows(m.r.pts).filter(p=>num(p.t)!=null && +p.t>=0 && +p.t<=150).sort((a,c)=>a.t-c.t);
    if (pts.length<2) return {body:'',interval:''};
    const end=Math.ceil(pts.at(-1).t);
    if (!end) return {body:'',interval:''};
    // Keep gaps for plot() and require an observed cumulative value at each interval boundary.
    const perMinute=Array(end+1).fill({});
    for (const p of pts) perMinute[Math.ceil(p.t)]=p;
    const mask=p=>p.tv??p.xv;
    const xg=(p,home)=>mask(p)!=null && !(mask(p) & (home?4:8)) ? null : num(home?p.hx:p.ax);
    const xs=perMinute.map(p=>xg(p,m.home)), ys=perMinute.map(p=>xg(p,!m.home));
    const pos=perMinute.map(p=>num(p.hp)>0 && +p.hp<=100 ? (m.home?+p.hp:100-p.hp) : null);
    const ticks=Array.from({length:7},(_,i)=>Math.round(i*end/6)+'′');
    const ok=pts.some(p=>xg(p,true)>0 || xg(p,false)>0) || (num(m.us.ExpectedGoals)===0 && num(m.them.ExpectedGoals)===0);
    const x=ok && [xs,ys].some(a=>a.filter(v=>v!=null).length>=2) ? panel('누적 xG',flex(b(show(m.us.ExpectedGoals,2),'mint')+b(show(m.them.ExpectedGoals,2),'blue')),
      plot([xs,ys],['mint','blue'],ticks,true)) : '';
    const p=pos.filter(n=>n!=null).length>=2 ? panel('점유율 흐름',note('우리 팀 · 누적'),plot([pos],['mint'],ticks,false,0,100)) : '';
    let interval='';
    // Skipped minutes in the cumulative trace are not zero-xG periods. A split is
    // meaningful only with observations for both teams at every cut and at full time.
    const last=end>=90 && end<=100 ? 90 : end>=120 && end<=130 ? 120 : 0;
    if (x && last && pts[0].t<=5) {
      const cuts=Array.from({length:last/15},(_,i)=>i===last/15-1?end:15*(i+1));
      const split=(values,final)=>{
        const expected=num(final);
        if(expected==null || expected<0) return null;
        let prev=0;
        for(const value of values) {
          if(value==null) continue;
          if(value<prev) return null;
          prev=value;
        }
        if(values[end]==null || values[end].toFixed(2)!==expected.toFixed(2)) return null;
        const bins=[];
        let base=0;
        for(const at of cuts) {
          const v=values[at];
          // Old readers used zero for missing data when no validity mask was recorded.
          if(v==null || (v===0 && expected>0 && mask(perMinute[at])==null)) return null;
          const cents=Math.round(100*v);
          bins.push((cents-base)/100);
          base=cents;
        }
        return bins;
      };
      const us=split(xs,m.us.ExpectedGoals), them=split(ys,m.them.ExpectedGoals);
      if(us && them) {
        const peak=Math.max(.01,...us,...them);
        const cell=(n,t)=>pair(bar(100*n/peak,t)+b(show(n,2),t));
        interval=panel('15분 구간별 xG',flex(b('우리','mint')+b('상대','blue')),
          el('intervals',cuts.map((at,i)=>el('period',note(i*15+'–'+at+'′')+cell(us[i],'mint')+cell(them[i],'blue'))).join('')));
      }
    }
    return {body:(x && !raced) || p ? el('flows',(raced?'':x)+p):'',interval};
  }

  const fields=[['점유율','TotalPossession','%'],['슈팅','TotalShots'],['유효 슈팅','ShotsOnTarget'],
    ['기대 득점','ExpectedGoals'],['패스 성공률','PassCompletionPercentage','%'],['코너킥','Corners']];
  // Actual goals remain available when the source has no shot or xG breakdown.
  function recentBars(d,recent,expected,title) {
    const values=recent.map(m=>expected?[num(m.us.ExpectedGoals),num(m.them.ExpectedGoals)]:[m.gf,m.ga]);
    const peak=Math.max(.01,...values.flat());
    const column=(v,c)=>el('column',b(show(v,expected?2:null),c)+(v!=null?el('pillar','',' style="height:'+68*v/peak+'%;background:var(--md-'+c+')"'):''));
    const key=(t,c)=>'<span><i style="display:inline-block;width:10px;height:10px;margin-right:6px;border-radius:2px;background:var(--md-'+c+')"></i>'+b(t,c)+'</span>';   // the swatch is the bar's own colour, also where the words turn to ink
    return panel(title,flex(key(expected?'기대 득점':'득점','mint')+key(expected?'허용 xG':'실점','blue')),
      el('bars',recent.map((m,i)=>el('group',el('columns',column(values[i][0],'mint')+column(values[i][1],'blue'))+
      team(d,m.opp,m.logo)+pair(note(md(m.when))+result(m.gf,m.ga)))).join('')));
  }
  // why-a-v1 (jacob 12-24 picked 분석 A): one answer on top of the report. The strongest reason the stored record can prove, the xG race and
  // three numbers against the opponent and our own season average. A number the match does not hold is left out, never estimated.
  const em=s=>'<em>'+esc(s)+'</em>';
  const one=v=>(Math.round(v*10)/10).toString();
  const short=n=>{ const t=String(n||'').trim().split(/\s+/); return t[t.length-1]||''; };
  function whyFacts(list,m) {
    const v=(g,k,them)=>num((them?g.them:g.us)[k]);
    const past=list.filter(g=>g!==m && g.season===m.season && g.when<m.when && !friendly(g));
    const usual=k=>{ const a=past.map(g=>v(g,k)).filter(x=>x!=null); return a.length>=3?mean(a):null; };
    const goals=rows(m.r.ev).filter(e=>(e.k==='goal'||e.k==='og') && num(e.t)!=null).map(e=>({t:Math.round(e.t),us:!!e.home===m.home,who:e.who||'',og:!!e.og||e.k==='og'})).sort((a,c)=>a.t-c.t);
    const told=goals.length>0 && goals.filter(g=>g.us).length===m.gf && goals.filter(g=>!g.us).length===m.ga;   // the timeline explains the whole score
    // Shots by minute: only when the trace starts early and ends on FM's own totals.
    const pts=rows(m.r.pts).filter(p=>num(p.t)!=null && +p.t>=0 && +p.t<=150).sort((a,c)=>a.t-c.t);
    const side=(p,us)=>num(us===m.home?p.hh:p.ah), fin=pts[pts.length-1];
    const near=(a,c)=>a!=null && c!=null && Math.abs(a-c)<=1;
    const traced=pts.length>=10 && pts[0].t<=10 && near(side(fin,true),v(m,'TotalShots')) && near(side(fin,false),v(m,'TotalShots',true));
    const until=t=>{ let p=null; for(const q of pts) if(+q.t<=t) p=q; return p; };
    const after=t=>{ const p=traced && until(t); return p?[side(fin,true)-side(p,true),side(fin,false)-side(p,false)]:null; };
    const half=traced && pts.some(p=>p.hf===2) ? pts.filter(p=>p.hf===1).pop() : traced ? until(45) : null;
    const second=half?[side(fin,true)-side(half,true),side(fin,false)-side(half,false)]:null, first=half?[side(half,true),side(half,false)]:null;
    const res=wdl(m), key=!told?null:res==='W'?goals.filter(g=>g.us)[m.ga]:res==='L'?goals.filter(g=>!g.us)[m.gf]:goals[goals.length-1];
    return {v,past,usual,goals,told,pts,fin,after,first,second,res,key,
      xg:[v(m,'ExpectedGoals'),v(m,'ExpectedGoals',true)], sot:[v(m,'ShotsOnTarget'),v(m,'ShotsOnTarget',true)], shots:[v(m,'TotalShots'),v(m,'TotalShots',true)]};
  }
  function whyReason(m,F) {
    const out=[], add=(w,html,cells)=>out.push({w,html,cells}), [ux,tx]=F.xg, [us,ts]=F.sot, W=F.res==='W', L=F.res==='L', opp=m.opp;
    const both=ux!=null && tx!=null && ux+tx>0, red=rows(m.r.ev).filter(e=>e.k==='red' && num(e.t)!=null).sort((a,c)=>a.t-c.t);
    const mine=F.goals.filter(g=>g.us), theirs=F.goals.filter(g=>!g.us), lead=F.goals[0];
    const keeper=m.players.slice().sort((a,c)=>(+c.saves||0)-(+a.saves||0))[0], saves=keeper?+keeper.saves||0:0;
    const cut=red.find(e=>(!!e.home===m.home)===L);
    if ((W||L) && F.told && cut) {
      const n=(W?mine:theirs).filter(g=>g.t>cut.t).length;
      if (n) add(90,W?esc(Y.jos(opp,'이','가'))+' '+Math.round(cut.t)+'분에 한 명 퇴장당했고, <br>'+em('그 뒤에 '+n+'골')+'을 넣었어요.':Math.round(cut.t)+'분에 한 명이 퇴장당했고, <br>'+em('그 뒤에 '+n+'골')+'을 내줬어요.',['after:'+Math.round(cut.t)+':퇴장 뒤 슈팅']);
    }
    if (W) {
      const sub=F.key && m.players.find((p,i)=>i>=11 && p.name && p.name===F.key.who && num(p.on)>0);
      if (sub) add(85,Math.round(sub.on)+'분에 들어온 '+em(short(sub.name))+'의 골이 <br>승부를 갈랐어요.',['after:'+Math.round(sub.on)+':교체 뒤 슈팅']);
      if (F.told && lead && !lead.us) add(80,'먼저 골을 내줬지만, <br>'+em(mine[0].t+'분부터 '+m.gf+'골')+'을 넣어 뒤집었어요.',['half']);
      if (saves>=5 && tx!=null && tx-m.ga>=.7) add(75,'골키퍼 '+esc(short(keeper.name))+'의 '+em('선방 '+saves+'번')+'이 <br>승리를 지켰어요.',['saves','xg']);
      if (ux!=null && m.gf-ux>=1.2) add(70,'기대 득점 '+show(ux,2)+'에서 '+em(m.gf+'골')+'을 넣었어요. <br>마무리가 좋았던 경기예요.',['xg','sot']);
      if (F.second && F.second[0]>=F.first[0]+4 && F.second[0]>=F.first[0]*1.5 && mine.some(g=>g.t>45)) add(66,'전반에 '+F.first[0]+'개였던 슈팅을 <br>'+em('후반에 '+F.second[0]+'개')+'로 늘렸어요.',['half','xg']);
      if (both && ux-tx>=.7) add(50+Math.min(20,(ux-tx)*8),'좋은 기회를 훨씬 많이 만들었어요. <br>기대 득점 '+em(show(ux,2)+' 대 '+show(tx,2)),['xg','shots']);
      if (m.ga===0 && ts!=null && ts<=2) add(56,'한 골도 내주지 않았어요. <br>상대 유효 슈팅은 '+(ts?em(ts+'개')+'뿐이었어요.':em('하나도')+' 없었어요.'),['sot','xg']);
    } else if (L) {
      if (F.told && lead && lead.us) add(82,'먼저 앞섰지만, <br>'+em(theirs[0].t+'분부터 '+m.ga+'골')+'을 내줬어요.',['half']);
      if (both && ux>=tx && us!=null && us<=3) add(80,'기회는 우리가 더 좋았는데, <br>'+(us?em('골문 안으로 간 슈팅이 '+us+'개')+'뿐이었어요.':em('골문 안으로 간 슈팅이')+' 없었어요.'),['sot','xg']);
      if (F.key && F.key.t>=85 && m.ga-m.gf===1) add(76,'끝까지 버티던 경기를 <br>'+em(F.key.t+'분 실점')+'으로 놓쳤어요.',['xg','sot']);
      if (both && ux-tx>=.3 && ux-m.gf>=.8) add(72,'기대 득점 '+show(ux,2)+' 대 '+show(tx,2)+', 앞서고도 <br>'+em('그 기회를 넣지 못했어요')+'.',['xg','sot']);
      if (tx!=null && m.ga-tx>=1.2) add(65,'상대가 기대 득점 '+show(tx,2)+'에서 '+em(m.ga+'골')+'을 넣었어요. <br>상대 마무리가 좋았던 경기예요.',['xg','sot']);
      const n=F.usual('ShotsOnTarget');
      if (us!=null && n>=3 && us<=n*.6) add(62,(us?em('유효 슈팅이 '+us+'개')+'뿐이었어요.':em('유효 슈팅이')+' 하나도 없었어요.')+' <br>평소에는 '+one(n)+'개예요.',['sot','xg']);
      if (both && tx-ux>=.7) add(50+Math.min(20,(tx-ux)*8),'상대에게 좋은 기회를 더 많이 내줬어요. <br>기대 득점 '+em(show(ux,2)+' 대 '+show(tx,2)),['xg','shots']);
    } else {
      if (F.key && F.key.t>=80) add(80,F.key.us?F.key.t+'분에 나온 '+em('동점골')+'로 <br>승점 1점을 챙겼어요.':F.key.t+'분에 '+em('동점골')+'을 내줘서 <br>승점 2점을 놓쳤어요.',['xg','sot']);
      if (saves>=5 && tx!=null && tx-m.ga>=.7) add(74,'골키퍼 '+esc(short(keeper.name))+'의 '+em('선방 '+saves+'번')+'이 <br>승점 1점을 지켰어요.',['saves','xg']);
      if (both && ux-tx>=.5) add(64,'기회는 우리가 더 많았는데, <br>'+em('한 골이 모자랐어요')+'.',['xg','sot']);
      if (both && tx-ux>=.5) add(64,'상대 기회가 더 많았던 경기에서 <br>'+em('승점 1점')+'을 지켰어요.',['xg','sot']);
    }
    out.sort((a,c)=>c.w-a.w);
    return out[0]||{w:0,cells:['xg','sot'],html:(W||L)&&Math.abs(m.gf-m.ga)===1?'기록에서는 큰 차이가 안 보여요. <br>'+em('한 골')+'이 가른 경기예요.':W||L?'기록만으로는 '+em('뚜렷한 이유')+'를 <br>찾지 못했어요.':'기록도 결과처럼 <br>'+em('팽팽했어요')+'.'};
  }
  function whyCells(m,F,first) {
    const unit=(k,u,t,base,text,tone)=>({k,u,t,base,text,tone:tone??Math.sign(u-t)});
    const vs=(k,name,dp,s,text)=>{ const u=F.v(m,k), t=F.v(m,k,true); if (u==null || t==null) return null; const n=F.usual(k);
      return unit(name,show(u,dp,s),show(t,dp,s),n==null?'':'평소 '+(dp?n.toFixed(dp):one(n))+s,text(u,t,n),Math.sign(u-t)); };
    const usual=(u,n,more,less,same)=>n==null?'':u>=n*1.25?more:u<=n*.75?less:same;
    const make={
      xg:()=>F.xg[0]+F.xg[1]>0 ? vs('ExpectedGoals','기대 득점',2,'',(u,t)=>u-t>=.3?'기회의 질은 우리가 앞섰어요.':t-u>=.3?'기회의 질은 상대가 앞섰어요.':'기회의 질은 비슷했어요.') : null,
      sot:()=>vs('ShotsOnTarget','유효 슈팅',null,'',(u,t,n)=>{ const s=F.shots[0]; return s>=u && s>0?'슈팅 '+s+'개 가운데 '+u+'개가 골문 안으로 갔어요.':usual(u,n,'평소보다 많았어요.','평소보다 적었어요.','평소와 비슷했어요.'); }),
      shots:()=>vs('TotalShots','슈팅',null,'',(u,t,n)=>usual(u,n,'평소보다 많이 찼어요.','평소보다 적게 찼어요.','평소만큼 찼어요.')||(u>t?'상대보다 많이 찼어요.':u<t?'상대보다 적게 찼어요.':'두 팀이 같았어요.')),
      poss:()=>vs('TotalPossession','점유율',null,'%',(u,t,n)=>usual(u,n,'평소보다 공을 오래 가졌어요.','평소보다 공을 못 가졌어요.','평소와 비슷했어요.')||(u>t?'공은 우리가 더 오래 가졌어요.':'공은 상대가 더 오래 가졌어요.')),
      half:()=>F.second?unit('후반 슈팅',F.second[0],F.second[1],'전반 '+F.first[0]+'개',F.second[0]>F.first[0]?'전반 '+F.first[0]+'개에서 '+F.second[0]+'개로 늘었어요.':F.second[0]<F.first[0]?'전반 '+F.first[0]+'개에서 '+F.second[0]+'개로 줄었어요.':'전반과 같았어요.'):null,
      saves:()=>{ const p=m.players.slice().sort((a,c)=>(+c.saves||0)-(+a.saves||0))[0]; return p && +p.saves>0 ? {k:'선방',u:+p.saves,t:null,base:short(p.name),text:F.sot[1]!=null?'상대 유효 슈팅 '+F.sot[1]+'개를 상대했어요.':'',tone:1} : null; },
    };
    const get=id=>{ const a=id.split(':'); if (a[0]!=='after') return make[id] && make[id]();
      const s=F.after(+a[1]); return s && s[0]+s[1]>0 ? unit(a[2],s[0],s[1],a[1]+'′부터 끝까지',s[0]>s[1]?'그 뒤로 우리가 더 많이 찼어요.':s[0]<s[1]?'그 뒤로 상대가 더 많이 찼어요.':'그 뒤로는 똑같이 찼어요.') : null; };
    const rest=(F.res==='L' && F.key && F.key.t<80 ? ['after:'+F.key.t+':실점 뒤 슈팅'] : []).concat(['xg','sot','half','shots','poss']);
    const out=[];
    for (const id of first.concat(rest)) { const c=out.length<3 && get(id); if (c && !out.some(x=>x.k===c.k)) out.push(c); }
    return out;
  }
  function whyRace(m,F) {
    const mask=p=>p.tv??p.xv, at=(p,h)=>mask(p)!=null && !(mask(p)&(h?4:8)) ? null : num(h?p.hx:p.ax);
    const us=F.pts.map(p=>[+p.t,at(p,m.home)]).filter(p=>p[1]!=null), them=F.pts.map(p=>[+p.t,at(p,!m.home)]).filter(p=>p[1]!=null);
    if (us.length<5 || them.length<5 || us[0][0]>15 || them[0][0]>15) return '';
    const eu=F.xg[0]??us[us.length-1][1], et=F.xg[1]??them[them.length-1][1], end=Math.max(90,Math.ceil(us[us.length-1][0]),Math.ceil(them[them.length-1][0]));
    if (!(eu+et>0)) return '';
    const W=760,H=262,R=96,B=30,T=28,hi=Math.max(.3,eu,et)*1.1,X=t=>8+t/end*(W-8-R),Yv=v=>H-B-Math.min(v,hi)/hi*(H-B-T);
    const line=(a,last)=>{ let p='M'+X(0)+' '+Yv(0), top=0; for (const [t,v] of a) { if (v<=top) continue; top=v; p+='H'+X(t).toFixed(1)+'V'+Yv(v).toFixed(1); } return p+'H'+X(end).toFixed(1)+(last>top?'V'+Yv(last).toFixed(1):''); };
    const val=(a,t)=>{ let v=0; for (const [q,x] of a) if (q<=t) v=Math.max(v,x); return v; };
    const dot=g=>'<circle class="'+(g.us?'us':'op')+'" cx="'+X(Math.min(g.t,end)).toFixed(1)+'" cy="'+Yv(val(g.us?us:them,g.t+1)).toFixed(1)+'" r="8"><title>'+esc(g.t+'′ '+(g.who||(g.us?'우리 골':'상대 골')))+'</title></circle>';
    let yu=Yv(eu), yt=Yv(et); if (Math.abs(yu-yt)<44) { const mid=(yu+yt)/2, up=yu<=yt; yu=mid+(up?-22:22); yt=mid+(up?22:-22); }
    const lift=Math.min(0,H-B-24-Math.max(yu,yt)); yu+=lift; yt+=lift;
    const k=F.key, kx=k?X(Math.min(k.t,end)):0;
    return '<svg class="md-race" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="누적 기대 득점">'+
      (k?'<rect class="z" x="'+kx.toFixed(1)+'" y="'+T+'" width="'+(X(end)-kx).toFixed(1)+'" height="'+(H-B-T)+'"/><path class="k" d="M'+kx.toFixed(1)+' '+T+'V'+(H-B)+'"/><text class="k" x="'+Math.max(48,Math.min(W-R-30,kx)).toFixed(1)+'" y="19" text-anchor="middle">'+k.t+'′ '+(F.res==='W'?'결승골':F.res==='L'?'결승 실점':k.us?'동점골':'동점 실점')+'</text>':'')+
      '<path class="ax" d="M8 '+(H-B)+'H'+X(end)+'"/>'+[0,15,30,45,60,75,90].map(t=>'<text x="'+X(t).toFixed(1)+'" y="'+(H-8)+'" text-anchor="'+(t?'middle':'start')+'">'+t+'′</text>').join('')+
      '<path class="op" d="'+line(them,et)+'"/><path class="us" d="'+line(us,eu)+'"/>'+(F.told?F.goals.map(dot).join(''):'')+
      [['us','우리',yu,eu],['op','상대',yt,et]].map(a=>'<text class="'+a[0]+'" x="'+(X(end)+10).toFixed(1)+'" y="'+(a[2]-3).toFixed(1)+'">'+a[1]+'</text><text class="'+a[0]+'" x="'+(X(end)+10).toFixed(1)+'" y="'+(a[2]+17).toFixed(1)+'">'+show(a[3],2)+'</text>').join('')+'</svg>';
  }
  // One question per match, worked out only from the matches before it, so what is asked today is what gets answered after the whistle.
  function whyAsk(prior) {
    prior=prior.filter(g=>!friendly(g)); const last=prior[0]; if (prior.length<3) return null;
    const sot=prior.map(g=>num(g.us.ShotsOnTarget)).filter(x=>x!=null), avg=sot.length>=3?mean(sot):null, ls=num(last.us.ShotsOnTarget);
    if (avg>=3 && ls!=null && ls<=avg*.6) { const n=Math.round(avg);
      return {q:'유효 슈팅을 평소만큼 만들까?',hint:'기준 '+n+'개 이상 · 지난 경기 '+ls+'개',end:g=>{ const u=num(g.us.ShotsOnTarget); return u==null?null:[u>=n,u>=n?'평소만큼 만들었어요':'이번에도 모자랐어요','유효 슈팅 '+u+'개']; }}; }
    const tally=new Map(); prior.slice(0,10).forEach(g=>g.players.forEach(p=>{ if (+p.goals>0) tally.set(p.name,(tally.get(p.name)||0)+ +p.goals); }));
    const top=[...tally].filter(x=>x[1]>=2 && last.players.some(p=>p.name===x[0] && num(p.rating)>0)).sort((a,c)=>c[1]-a[1])[0];
    if (top) {
      const name=top[0], who=short(name), played=prior.map(g=>g.players.find(p=>p.name===name && num(p.rating)>0)).filter(Boolean);
      const hit=+played[0].goals>0; let n=0; while (played[n] && (+played[n].goals>0)===hit) n++;
      const end=(yes,no)=>g=>{ const p=g.players.find(x=>x.name===name && num(x.rating)>0); if (!g.players.length) return null; if (!p) return [null,'이 경기에는 나오지 않았어요','']; const ok=+p.goals>0;
        return [ok,ok?yes:no,(num(p.shots)!=null?'슈팅 '+ +p.shots+'번':'')+(num(p.onTarget)!=null?', 유효 슈팅 '+ +p.onTarget+'번':'')]; };
      if (n>=2 && n<=12) return hit ? {q:who+', '+(n+1)+'경기 연속 골?',hint:'지금 '+n+'경기 연속',end:end((n+1)+'경기 연속으로 넣었어요','연속 골은 '+n+'경기에서 멈췄어요')}
        : {q:who+', '+(n+1)+'경기 만에 골을 넣을까?',hint:'최근 '+n+'경기 무득점',end:end('기다리던 골을 넣었어요','이번에도 넣지 못했어요')};
    }
    let c=0; while (prior[c] && prior[c].ga>0) c++;
    if (c>=3) return {q:(c+1)+'경기 만에 무실점?',hint:'최근 '+c+'경기 연속 실점',end:g=>[g.ga===0,g.ga===0?'한 골도 내주지 않았어요':'이번에도 골을 내줬어요',g.gf+'–'+g.ga]};
    const open=g=>{ const e=rows(g.r.ev).filter(x=>(x.k==='goal'||x.k==='og') && num(x.t)!=null).sort((a,b)=>a.t-b.t)[0]; return e?!!e.home===g.home:null; };
    const seen=prior.map(open).filter(x=>x!=null); if (seen.length<3) return null;
    return {q:'먼저 골을 넣을까?',hint:'이번 시즌 '+seen.length+'경기 중 '+seen.filter(Boolean).length+'번',end:g=>{ const o=open(g); return g.gf+g.ga===0?[false,'골이 나오지 않았어요','']:o==null?null:[o,o?'먼저 넣었어요':'먼저 내줬어요','']; }};
  }
  function whyLinks(d,list,m) {
    const box=(small,q,rest)=>'<div class="md-wl"><small>'+esc(small)+'</small><b>'+esc(q)+'</b><span>'+rest+'</span></div>';
    const told=a=>a?'<em class="'+(a[0]===true?'ok':a[0]===false?'no':'')+'">'+esc(a[1])+'</em>'+(a[2]?' · '+esc(a[2]):''):'';
    const same=list.filter(g=>g.season===m.season && !friendly(g)), at=same.indexOf(m); if (at<0) return '';
    const before=whyAsk(same.slice(at+1)), a=before && before.end(m), later=same[at-1], q=whyAsk(same.slice(at)); let next='';
    if (q && later) { const r=q.end(later); if (r) next=box('그다음 경기에서 확인한 것 · '+later.opp+' · '+md(later.when),q.q,told(r)); }
    else if (q && at===0) { const g=rows(d.next).find(x=>x.opp && !friendly(x)); if (g && m.season===d.season) next=box('다음 경기에 확인할 것 · '+g.opp+' · '+site(g)+' · '+md(g.date),q.q,esc(q.hint)); }
    const h=(a?box('이 경기 전에 물은 것',before.q,told(a)):'')+next;
    return h?el('wlinks',h):'';
  }
  function why(d,list,m) {
    if (friendly(m) || num(m.gf)==null || num(m.ga)==null) return {html:'',race:false};
    const F=whyFacts(list,m); if (F.xg[0]==null && F.sot[0]==null && F.shots[0]==null && !F.told) return {html:'',race:false};
    const R=whyReason(m,F), cells=whyCells(m,F,R.cells), race=whyRace(m,F);
    return {race:!!race, html:'<section class="md-why'+(race?'':' solo')+'"><div class="md-wtop"><div><h3>'+({W:'왜 이겼지?',L:'왜 졌지?',D:'왜 비겼지?'})[F.res]+'</h3><p class="md-wa">'+R.html+'</p></div>'+
      (race?'<div><strong>기회가 쌓인 흐름</strong>'+note(F.told?'기대 득점 · 동그라미는 골':'기대 득점')+race+'</div>':'')+'</div>'+
      (cells.length?'<div class="md-wev">'+cells.map(c=>'<div><small>'+esc(c.k)+'</small><b class="'+(c.tone>0?'ok':c.tone<0?'no':'')+'">'+esc(c.u)+(c.t!=null?'<i>상대 '+esc(c.t)+'</i>':'')+'</b>'+(c.base?note(c.base):'')+(c.text?'<p>'+esc(c.text)+'</p>':'')+'</div>').join('')+'</div>':'')+'</section>'+whyLinks(d,list,m)};
  }
  // the same one sentence for the 라이벌 room (last meeting)
  function whyLine(d,date,opp) { const list=archive(d), m=list.find(g=>g.when===day(date) && g.opp===opp); if (!m) return null; const F=whyFacts(list,m);
    return F.xg[0]==null && F.sot[0]==null && !F.told ? null : {id:m.id,res:F.res,html:whyReason(m,F).html.replace(/<br>/g,' ')}; }

  // Only this report can change the last page. Keep the notebook and the town's archived ticket independent.
  function choiceOf(d,m) {
    if (!d || !m || d.archive || d._rvArchived || m.season!==d.season || !valid(day(d.gameDate)) || !Y.storyPick) return;
    const p={w:m.when,o:m.opp,h:m.home,c:m.comp,gf:m.gf,ga:m.ga,id:m.r.id||'',at:day(d.gameDate)};
    const ref=Y.storyPick(d,p);
    if (!ref) return;
    const key=Y.careerKey(d,'memo'), book=Y.loadJson(key,{})||{}, prev=book.picks?.[ref.slot];
    const selected=prev && Y.storyPick(d,prev) && prev.w===p.w && prev.o===p.o && prev.h===p.h;
    const token=JSON.stringify([key,ref.slot,{...p,at:null},ref.sig]);
    return {ref,key,book,prev,selected,token};
  }
  function pickBox(d,m) {
    const a=choiceOf(d,m);
    if (!a) return '';
    const label=a.selected?'한 줄 저장':a.prev?'이 경기로 바꾸기':'이 경기 고르기';
    return '<form class="md-pick" autocomplete="off"><label><strong><span aria-hidden="true">'+(a.selected?'★':'☆')+'</span> 내 한 경기</strong>'+
      '<input aria-label="결산에 남길 한 줄" maxlength="60" placeholder="기억할 한 줄"></label>'+
      '<div><button type="submit">'+label+'</button>'+(a.prev?'<button type="button" data-clear-pick>선택 지우기</button>':'')+'</div>'+
      '<small role="status"></small></form>';
  }
  function wirePick(root,d,m) {
    const f=root.querySelector('.md-pick'), a=f && choiceOf(d,m);
    if (!a) return;
    const field=f.querySelector('input'), status=f.querySelector('small'), prev=a.prev;
    // Rendering the analysis page in the background is not a visit.
    field.onfocus=()=>{
      if(state.view==='analysis'&&!document.hidden&&field.getClientRects().length&&field.closest('#view-analysis.on'))
        Y.way9?.('pick','visit');
    };
    const current=prev && Y.storyPick(d,prev);
    const hint='결산 마지막 장과 공유 그림에 이 한 줄만 실려요.';
    status.textContent=(a.selected?'이 경기를 골랐어요. ':current?md(prev.w)+' '+prev.o+'전을 골랐어요. ':prev?'기록이 달라져 지난 선택을 숨겼어요. ':'')+hint;
    if (a.selected) field.value=prev.line||'';
    function commit(clear) {
      const now=state.data, q=choiceOf(now,archive(now).find(x=>x.id===m.id));
      if (!q || q.ref.p.at<a.ref.p.at || q.token!==a.token || JSON.stringify(q.prev)!==JSON.stringify(prev)) {
        status.textContent='기록이 달라졌어요. 경기를 다시 열어 주세요.'; return;
      }
      const {ref,key,book}=q, picks={...book.picks};
      if (clear) delete picks[ref.slot];
      else picks[ref.slot]={...ref.p,sig:ref.sig,line:field.value.trim().slice(0,60)};
      if (!Y.saveJson(key,{...book,picks})) { status.textContent='저장하지 못했어요. 기기 용량을 확인해 주세요.'; return; }
      const fresh=pickBox(now,m);
      root._markup=root._markup?.replace(/<form class="md-pick"[^]*?<\/form>/,fresh) || '';
      f.outerHTML=fresh;
      wirePick(root,now,m);
      const next=root.querySelector('.md-pick');
      next.querySelector('small').textContent=(clear?'선택을 지웠어요. ':'이 경기를 저장했어요. ')+hint;
      next.querySelector('input').focus({preventScroll:true});
    }
    f.onsubmit=e=>{e.preventDefault();commit(false);};
    const clear=f.querySelector('[data-clear-pick]');
    if (clear) clear.onclick=()=>commit(true);
  }

  // xi-now-v1: where the eleven of an older match are now. Shown once one of them has left the squad.
  function elevenNow(d,m) {
    const men=rows(m.home?m.r.hMen:m.r.aMen).filter(p=>p.name).slice(0,11);
    if (men.length<11 || m.r[m.home?'home':'away']!==d.club) return '';
    const same=(p,id,name)=>num(p.id)>0 && num(id)>0 ? +p.id===+id : Y.cleanName(p.name)===Y.cleanName(name||'');
    const here=p=>rows(d.squad).find(x=>same(p,x.id,x.name));
    if (men.every(p=>{const x=here(p); return x && !x.loanedOut;})) return '';
    const gone=window.YG_LG().gnList(d), youth=rows(d.youth?.players).filter(x=>x.onLoan);
    const list=men.map(p=>{
      const x=here(p), y=youth.find(q=>same(p,q.id,q.name)), g=gone.find(q=>same(p,q.e.id,q.e.n));
      const club=y?y.loanClub:g?g.e.now?.c||g.e.to:'';
      if (y || x?.loanedOut || g?.e.loan) return {p,k:1,t:'임대'+(club?' · '+club:' 중')};
      if (x) return {p,k:0,t:'우리 팀'};
      return g ? {p,k:2,t:club||'무소속'} : {p,k:3,t:'기록 없음'};
    });
    const n=k=>list.filter(x=>x.k===k).length;
    const sum=[['떠남',2],['임대',1],['우리 팀',0],['기록 없음',3]].filter(x=>n(x[1])).map(x=>x[0]+' '+n(x[1])).join(' · ');
    return panel('그날의 선발 11명은 지금',note(sum),list.sort((a,c)=>[2,1,0,3][a.k]-[2,1,0,3][c.k]).map(x=>el('now md-now'+x.k,face(d,x.p)+'<span>'+b(x.p.name)+note(x.t)+'</span>')).join(''),'md-eleven');
  }
  function analysis(d,list) {
    if (!list.length) return Y.modPiece('empty','page',['analysis',d]);
    const m=list.find(g=>g.id===state.mcSel)||list[0], r=m.r;
    const selection=panel('경기 선택',note(list.length+'경기'),list.map(g=>button('select',g.id,
      note(md(g.when))+ha(g)+team(d,g.opp,g.logo)+result(g.gf,g.ga),'md-game'+(g===m?' md-on':''))).join(''),'md-select');
    const stats=fields.map(([label,k,s=''])=>{
      const u=num(m.us[k]), v=num(m.them[k]);
      if (u==null && v==null) return '';
      return el('stat',pair(b(show(u,null,s),'mint')+note(label)+b(show(v,null,s),'blue'))+
        (u!=null && v!=null && u+v>0 ? bar(100*u/(u+v)): ''));
    }).join('');
    const totalStats=stats?panel('팀 기록',note('우리 · 상대'),stats):'';
    // analysis-a-v1 (jacob 12-22 "이 화면도 더 · 보기좋게 · 정보도 더 넣고", mockup A 한 장 정리): one scrolling sheet,
    // score + scorers → event strip → player table | shots + goals → flow → 경기 지도. Stored record only, no new read.
    const ev=rows(r.ev).filter(e=>e && num(e.t)!=null);
    const last=x=>{ const t=String(x||'').trim().split(/\s+/); return t.length>1?t[t.length-1]:t[0]||''; };
    const goalsOf=h=>{
      const by=new Map();
      ev.filter(e=>(e.k==='goal'||e.k==='og') && !!e.home===h).sort((a,c)=>a.t-c.t).forEach(e=>{
        const who=(e.who?last(e.who):'골')+(e.og||e.k==='og'?' (자책)':'');
        by.set(who,(by.get(who)||[]).concat(Math.round(e.t)+'′'+(e.pen?' PK':'')));
      });
      return [...by].map(([who,t])=>who+' '+t.join(' ')).join(' · ');
    };
    const hg=goalsOf(true), ag=goalsOf(false);
    const scorers=hg||ag ? el('scorers','<span>'+(hg?'⚽ '+esc(hg):'')+'</span><span>'+(ag?'⚽ '+esc(ag):'')+'</span>') : '';
    const outcome=m.gf>m.ga?tag('승','mint'):m.gf<m.ga?tag('패','red'):tag('무','muted');
    const score=el('score',el('meta',b(m.comp)+note(m.when+' · '+site(m))+(r.fromLive && m.when===day(d.gameDate)?note('종료 직후 기록'):'')+(num(r.att)>0?note('관중 '+Number(r.att).toLocaleString()+'명'):''))+
      el('mid',el('vs',m.home?team(d,d.club)+result(m.gf,m.ga)+team(d,m.opp,m.logo):   // away-order-v1: home side first, as FM and the FT popup
        team(d,m.opp,m.logo)+(num(m.gf)==null||num(m.ga)==null?note('—'):b(+m.ga+' – '+ +m.gf,+m.gf>+m.ga?'mint':+m.gf<+m.ga?'red':'muted'))+team(d,d.club))+scorers)+
      el('meta',outcome+(r.potm?b('최우수 선수','gold')+b(r.potm)+(num(r.potmRating)>0?note(show(r.potmRating,1)):''):'')+button('series',m.id,'시즌 흐름 ›')));
    const reason=why(d,list,m), {body,interval}=flow(m,reason.race);
    const trace=rows(r.pts).map(p=>num(p.t)).filter(t=>t!=null && t<=150);
    const end=Math.max(90,...ev.map(e=>Math.ceil(e.t)),trace.length?Math.ceil(Math.max(...trace)):0);
    // Event strip: ours above the line, theirs below. Close marks step up a level so the labels stay readable.
    let strip='';
    const marks=ev.filter(e=>['goal','og','yellow','red','sub'].includes(e.k)).sort((a,c)=>a.t-c.t);
    if (marks.length) {
      const lane={true:[],false:[]};
      const items=marks.map(e=>{
        const ours=!!e.home===m.home, at=100*Math.min(e.t,end)/end, L=lane[ours];
        let level=0; while (L.some(x=>x.level===level && Math.abs(x.at-at)<7.5)) level++;
        L.push({at,level});
        const icon=e.k==='sub'?'🔁':e.k==='yellow'?'🟨':e.k==='red'?'🟥':'⚽';
        const who=e.who?last(e.who):(e.k==='goal'||e.k==='og'?(ours?'골':'실점'):'');
        return '<span class="md-mark'+(ours?' us':' op')+' k-'+e.k+'" style="left:'+at.toFixed(1)+'%;--lv:'+Math.min(level,2)+'" title="'+esc(Math.round(e.t)+'′ '+(e.who||''))+'">'+
          '<i>'+icon+'</i>'+esc(who)+(e.og||e.k==='og'?' (자책)':'')+'<em>'+Math.round(e.t)+'′</em></span>';
      }).join('');
      const depth=Math.max(0,...lane.true.map(x=>x.level),...lane.false.map(x=>x.level));
      strip=el('evstrip',el('evhead','<strong>경기 흐름</strong>'+note('위 '+d.club+' · 아래 '+m.opp))+
        el('evline',(end>45?'<span class="md-ht" style="left:'+(100*45/end).toFixed(1)+'%">HT</span>':'')+items,' style="--depth:'+Math.min(depth,2)+'"')+
        el('evaxis',["0′","15′","30′","45′","60′","75′",end+'′'].map(note).join('')));
    }
    // Player table. FM lists the eleven starters first and then each man who came on.
    const all=rows(m.home?r.hMen:r.aMen).filter(p=>p && p.name);
    // played-pos-v1 (PC 12-23 웨스트햄: right-back Laird shown LB, winger Millar CDM): the place he held in THIS match, from the record's own mask.
    // The squad's pos is his place in FM's line-up now, so without a mask his best position speaks instead.
    const posOf=p=>{ const at=Y.mcBitPos(p); if(at) return at; const s=rows(d.squad).find(x=>x.name===p.name); return s?String(s.bestPos||s.poss?Y.dkKey({keeper:s.keeper,bestPos:s.bestPos,poss:s.poss}):s.pos||'').toUpperCase():''; };
    const roleOf=pos=>/^GK/.test(pos)?'GK':/^(D|CB|LB|RB|WB|LWB|RWB|SW)/.test(pos)?'DF':/^(ST|CF|FW|LW|RW|W$)/.test(pos)?'FW':pos?'MF':'';
    const has=v=>num(v)!=null;
    function keyOf(p,role){
      const out=[], add=(label,v,extra='')=>{ if(has(v) && out.length<2) out.push(label+' '+ +v+extra); };
      const pass=()=>{ if(has(p.passes) && +p.passes>0 && has(p.passesOk) && out.length<2) out.push('패스 '+ +p.passes+' · '+Math.round(100*p.passesOk/p.passes)+'%'); };
      const air=()=>{ if(has(p.aerial) && +p.aerial>0 && has(p.aerialOk) && out.length<2) out.push('공중볼 '+ +p.aerialOk+'/'+ +p.aerial); };
      const shot=()=>{ if(has(p.shots) && out.length<2) out.push('슈팅 '+ +p.shots+(+p.onTarget>0?' (유효 '+ +p.onTarget+')':'')); };
      const xg=()=>{ if(has(p.xg) && +p.xg>0 && out.length<2) out.push('xG '+(+p.xg).toFixed(2)); };
      if(role==='GK'){ add('선방',p.saves); pass(); }
      else if(role==='DF'){ add('태클',p.tackles); add('가로채기',p.interceptions); air(); pass(); }
      else if(role==='FW'){ shot(); xg(); add('키패스',p.keyPasses); add('드리블',p.dribbles); }
      else { add('키패스',p.keyPasses); pass(); add('태클',p.tackles); shot(); }
      return out.join(' · ');
    }
    const band=x=>x>=8?'top':x>=7?'good':x>=6.5?'mid':'low';
    // ys-why-v1: a rating with a recorded place opens why it is that number (mod-ystat), under its row
    const chip=p=>{ const c='class="md-chip md-'+band(+p.rating)+'"', v=show(p.rating,1); return Y.mcBitPos(p)?'<button type="button" '+c+' data-md642="why" data-value="'+esc(p.name)+'" aria-expanded="false" title="왜 이 점수인지 보기">'+v+'</button>':'<b '+c+' title="교체 선수는 자리 기록이 없어 이유를 나눌 수 없어요">'+v+'</b>'; };
    const line=(p,i)=>{
      const came=i>=11, on=num(p.on) ?? (came && num(p.x?.MatchTime)>0 ? +p.x.MatchTime : null), off=num(p.off);
      const mins=came ? (on==null?null:Math.max(0,(off ?? end)-on)) : Math.max(0,(off!=null && off>0 ? off : end));
      const pos=posOf(p), role=roleOf(pos);
      const icons='⚽'.repeat(Math.min(5,Math.max(0,+p.goals||0)))+'🅰'.repeat(Math.min(5,Math.max(0,+p.assists||0)))+(p.red?'🟥':p.yellow?'🟨':'');
      return {p,came,mins,rating:num(p.rating),html:'<tr'+(came?' class="md-came"':'')+'><td>'+(pos?tag(pos.slice(0,3),'pos'):'')+'</td>'+
        '<td class="md-who"><div>'+face(d,p)+b(p.name)+(r.potm && r.potm===p.name?tag('MOM','gold'):'')+'</div></td>'+
        '<td>'+(mins==null?(came?'교체':'—'):Math.min(Math.round(mins),end)+'′')+'</td><td class="md-icons">'+icons+'</td>'+
        '<td class="md-keys">'+esc(keyOf(p,role))+'</td><td>'+(num(p.rating)>0?chip(p):'')+'</td></tr>'};
    };
    // A man FM listed who never played (no minute on, no rating, or 0′ without a number) is left out.
    const rated=all.map(line).filter(x=>x.rating>0 && !(x.came && x.mins===0 && !(+x.p.goals||+x.p.assists)));
    const order=(a,c)=>c.rating-a.rating;
    const first=rated.filter(x=>!x.came).sort(order), bench=rated.filter(x=>x.came).sort(order);
    const players=first.length||bench.length ? panel('선수 평점',note('평점을 누르면 왜 그 점수인지 나와요'),
      '<table class="md-men"><thead><tr><th>자리</th><th>선수</th><th>뛴 시간</th><th></th><th>이 선수의 핵심</th><th>평점</th></tr></thead><tbody>'+
      first.map(x=>x.html).join('')+(bench.length?'<tr class="md-sep"><td colspan="6">교체 출전</td></tr>'+bench.map(x=>x.html).join(''):'')+'</tbody></table>','md-squad') : '';
    const duo=el('duo'+(players?'':' md-solo'),players+el('side','<div class="md-shots" hidden></div><div class="s642"></div>'));
    const flowrow=body||interval ? el('flowrow',body+interval) : '';
    const prior=!body && !players && !totalStats ? list.filter(g=>g.season===m.season && g.when<m.when).slice(0,4).reverse() : [];
    const context=prior.length?el('result-context',recentBars(d,[...prior,m],false,'선택 경기와 직전 '+prior.length+'경기')):'';
    return el('history',selection+totalStats)+el('sheet',(friendly(m)?'':Y.modPiece('seasontale','line',[d,m.when,m.opp]))+score+pickBox(d,m)+reason.html+strip+duo+flowrow+elevenNow(d,m)+'<div class="mvz642" hidden></div>'+context);
  }

  // tr-flow-v1 (jacob 12-22 20:41 KST 'ㄱㄱ 더 다듬어' on the season-flow mockup): the season as one story. Every played fixture is a bar, months under them,
  // the league place round by round on top, one chosen match beside it, the per-match table folded.
  const WDL={W:'승',D:'무',L:'패'}, wdl=(g)=>g.gf>g.ga?'W':g.gf<g.ga?'L':'D';
  const tally=l=>['W','D','L'].map(k=>l.filter(g=>wdl(g)===k).length+WDL[k]).join(' ');
  function seasonList(d,all) {   // the archive plus the fixtures it never saw (score only)
    if (controls.season!==d.season) return all.filter(m=>!controls.season || controls.season===m.season);
    const seen=all.filter(m=>m.season===d.season), today=day(d.gameDate), have=new Set(seen.map(m=>m.when));
    const extra=rows(d.fixtures).filter(g=>g.o && /^[WDL]$/.test(g.r||'') && valid(day(g.d)) && day(g.d)<=today && validScore(g.gf) && validScore(g.ga) && !have.has(day(g.d)) && !/친선|friendl/i.test(g.c||''))
      .map(g=>({id:'',when:day(g.d),home:!!g.h,opp:g.o,comp:g.c||'',season:d.season,gf:+g.gf,ga:+g.ga,us:{},them:{},players:[]}));
    return [...seen,...extra].sort((a,b)=>b.when.localeCompare(a.when));
  }
  function journey(d,games) {   // league place by round; a dot opens its match only when the rounds and the league fixtures tell the same results
    const all=rows(d.chart?.rounds).filter(r=>num(r.round)>0), pts=all.filter(r=>num(r.pos)>0);
    if (pts.length<4) return null;
    const N=Math.max(+d.chart.teams||0,...pts.map(r=>+r.pos)), last=Math.max(+d.chart.length||0,+pts.at(-1).round), lg=games.filter(g=>rows(d.fixtures).some(f=>f.l && day(f.d)===g.when)).reverse();
    const same=lg.length===all.length && all.every((r,i)=>r.res===wdl(lg[i]));
    const W=Math.round(Math.min(1900,Math.max(820,(document.getElementById('view-trend')?.clientWidth||1400)-40))),H=250,X=r=>54+(r-1)*(W-84)/Math.max(1,last-1),Yp=p=>20+(p-1)/Math.max(1,N-1)*(H-56);
    const hi=pts.reduce((a,r)=>+r.pos<+a.pos?r:a), lo=pts.reduce((a,r)=>+r.pos>=+a.pos?r:a), now=pts.at(-1);
    const down=rows(d.table).filter(t=>t.zone==='down').map(t=>+t.pos).filter(Boolean), dz=down.length && rows(d.table).length===N?Math.min(...down):0;
    const step=N>16?5:N>8?4:2, marks=[1]; for (let p=step;p<=N;p+=step) marks.push(p);
    const line=pts.map(r=>X(+r.round).toFixed(1)+','+Yp(+r.pos).toFixed(1));
    const word=(r,t,c)=>r===now?'':'<text class="tf-w '+c+'" x="'+Math.min(W-90,Math.max(110,X(+r.round)))+'" y="'+(Yp(+r.pos)+(c==='hi'&&+r.pos>2?-14:26))+'" text-anchor="middle">'+t+' '+(+r.pos)+'위</text>';
    const svg='<svg class="tf-line" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="라운드별 순위">'+(dz?'<rect class="tf-down" x="54" y="'+Yp(dz-.5)+'" width="'+(W-84)+'" height="'+(Yp(N)-Yp(dz-.5)+6)+'"/><text class="tf-dt" x="'+(W-40)+'" y="'+(Yp(N)-3)+'" text-anchor="end">강등권</text>':'')+
      marks.map(p=>'<line x1="54" x2="'+(W-30)+'" y1="'+Yp(p)+'" y2="'+Yp(p)+'"/><text x="44" y="'+(Yp(p)+5)+'" text-anchor="end">'+p+'위</text>').join('')+
      [1,...Array.from({length:Math.floor(last/10)},(_,i)=>(i+1)*10).filter(n=>last-n>2),last].filter((n,i,a)=>a.indexOf(n)===i).map(n=>'<text x="'+X(n)+'" y="'+(H-6)+'" text-anchor="middle">'+n+'R</text>').join('')+
      '<polygon points="'+X(+pts[0].round)+','+Yp(N)+' '+line.join(' ')+' '+X(+now.round)+','+Yp(N)+'"/><polyline points="'+line.join(' ')+'"/>'+
      pts.map(r=>{const g=same&&lg[all.indexOf(r)], t=r.round+'라운드 '+r.pos+'위'+(g?' · '+md(g.when)+' '+g.opp+' '+g.gf+'–'+g.ga:'');
        return '<circle class="'+(r.res||'D')+'" cx="'+X(+r.round)+'" cy="'+Yp(+r.pos)+'" r="7"'+(g?' data-md642="day" data-value="'+g.when+'"':'')+'><title>'+esc(t)+'</title></circle>'}).join('')+
      word(hi,'가장 높을 때','hi')+word(lo,'가장 낮을 때','lo')+'<circle class="tf-now" cx="'+X(+now.round)+'" cy="'+Yp(+now.pos)+'" r="15"/><text class="tf-nt" x="'+X(+now.round)+'" y="'+(Yp(+now.pos)+6)+'" text-anchor="middle">'+(+now.pos)+'</text></svg>';
    const say=+now.pos===+hi.pos?'지금 '+now.pos+'위, 시즌 최고 순위':+now.pos===+lo.pos?'지금 '+now.pos+'위, 시즌 최저 순위':+lo.round>+hi.round?lo.pos+'위까지 내려갔다가 '+now.pos+'위로':hi.pos+'위까지 올랐다가 '+now.pos+'위로';
    return {svg,say,link:same};
  }
  function streak(l) {
    if (!l.length) return '';
    const k=wdl(l[0]); let n=0; while (l[n] && wdl(l[n])===k) n++;
    if (n>1) return n+(k==='D'?'경기 연속 무':'연'+WDL[k]);
    n=0; while (l[n] && wdl(l[n])!=='L') n++;
    if (n>2) return n+'경기 무패';
    n=0; while (l[n] && wdl(l[n])!=='W') n++;
    return n>2?n+'경기 무승':l.length>5?'최근 5경기 '+tally(l.slice(0,5)):'';
  }
  function trend(d,all) {
    const seasons=[...new Set(all.map(m=>m.season).filter(Boolean))].sort().reverse();
    if (d.season && !seasons.includes(d.season)) seasons.unshift(d.season);
    if (!seasons.includes(controls.season)) controls.season=d.season || seasons[0] || '';
    const within=seasonList(d,all), mine=controls.season===d.season;
    const comps=[...new Set(within.map(m=>m.comp).filter(Boolean))];
    if (!comps.includes(controls.competition)) controls.competition='';
    const list=within.filter(m=>(!controls.competition || m.comp===controls.competition) && (!controls.site || !neutral(m) && m.home===(controls.site==='H')));
    const active=list.find(m=>m.when===controls.day) || list.find(m=>m.id && m.id===state.mcSel) || list[0];
    const head=el('tools',flex(b('시즌 흐름')+choice('season',seasons.map(v=>[v,v]),controls.season,'시즌') +
      choice('competition',[['','전체 대회'],...comps.map(v=>[v,v])],controls.competition,'대회')+
      choice('site',[['','홈 · 원정'],['H','홈'],['A','원정']],controls.site,'장소')) + note('숫자와 막대는 고른 조건의 '+list.length+'경기'));
    if (!active && !within.length) return Y.modPiece('empty','page',['trend',d]);
    if (!active) return head+panel('경기별 기록','',note('이 조건에 맞는 경기 기록이 없어요.'));
    const way=mine?journey(d,within):null, me=rows(d.table).find(t=>t.mine), rounds=+d.chart?.length||0;
    const end=mine && me && num(me.points)!=null && +me.played>=5 && rounds>+me.played?Math.round(me.points/me.played*rounds):null;
    const stat=(v,t)=>'<div><b>'+esc(v)+'</b><span>'+esc(t)+'</span></div>', side=h=>list.filter(m=>m.home===h && !neutral(m));
    const hero='<section class="tf-hero"><div class="tf-say"><em>'+esc(controls.season)+'</em><strong>'+esc(way?way.say:list.length+'경기 '+tally(list))+'</strong></div>'+
      stat(tally(list),(controls.competition||'전체 대회')+' '+list.length+'경기')+stat(total(list.map(g=>g.gf))+' – '+total(list.map(g=>g.ga)),'득점 – 실점')+
      (streak(list)?stat(streak(list),mine?'지금 흐름':'마지막 흐름'):'')+
      (controls.site?'':[true,false].filter(h=>side(h).length).map(h=>stat(tally(side(h)),h?'홈':'원정')).join(''))+
      (end==null?'':stat(end+'점','이 속도면 리그 끝에'))+'</section>';
    const up=list.slice().reverse(), top=Math.max(3,...up.map(g=>Math.abs(g.gf-g.ga)));
    const bars='<div class="tf-bars">'+up.map(g=>{const k=wdl(g), n=Math.abs(g.gf-g.ga), t=md(g.when)+' '+site(g)+' '+g.opp+' '+g.gf+'–'+g.ga+(g.comp?' · '+g.comp:'');
      return '<button type="button" class="'+k+(g===active?' on':'')+'" data-md642="day" data-value="'+g.when+'" title="'+esc(t)+'" aria-label="'+esc(t)+'"><i style="--h:'+(n/top*100).toFixed(0)+'%">'+(n>2?'<b>'+g.gf+'-'+g.ga+'</b>':'')+'</i></button>'}).join('')+'</div>';
    const byMonth=new Map(); up.forEach(g=>{const k=g.when.slice(0,7); byMonth.set(k,[...(byMonth.get(k)||[]),g]);});
    const months='<div class="tf-mon">'+[...byMonth].map(([k,l])=>'<div><span>'+(+k.slice(5))+'월</span><u>'+['W','D','L'].map(x=>{const n=l.filter(g=>wdl(g)===x).length;return n?'<i class="'+x+'" style="flex:'+n+'"></i>':''}).join('')+'</u><b>'+tally(l)+'</b></div>').join('')+'</div>';
    // the chosen match: home side on the left, as on every other result
    const H=active.home, a=H?active.us:active.them, z=H?active.them:active.us, club=(n,l)=>'<div>'+crest(d,n,l)+'<b>'+esc(n)+'</b></div>';
    const vs=[['xG','ExpectedGoals',2],['슈팅','TotalShots'],['유효 슈팅','ShotsOnTarget'],['점유율','TotalPossession',null,'%'],['패스 성공','PassCompletionPercentage',null,'%'],['코너킥','Corners']].map(([t,k,dp,u=''])=>{const x=num(a[k]),y=num(z[k]);
      return x==null&&y==null?'':'<div class="tf-v'+(H?'':' aw')+'"><b>'+show(x,dp,u)+'</b><span>'+t+'</span><b>'+show(y,dp,u)+'</b><u><i style="width:'+(x+y>0?(x/(x+y)*100).toFixed(1):50)+'%"></i></u></div>'}).join('');
    const pick=panel('고른 경기',note([md(active.when),active.comp].filter(Boolean).join(' · ')),'<div class="tf-pk">'+club(H?d.club:active.opp,H?null:active.logo)+'<strong>'+(H?active.gf:active.ga)+'<small>–</small>'+(H?active.ga:active.gf)+'</strong>'+club(H?active.opp:d.club,H?active.logo:null)+'</div>'+
      (vs||note('야고비가 보지 못한 경기라 점수만 있어요.'))+(active.id?button('open',active.id,'경기 분석 열기 ›'):''),'tf-pick');
    const known=list.filter(m=>num(m.us.ExpectedGoals)!=null || num(m.us.TotalShots)!=null).length;
    const table=!controls.table?'':grid(['날짜','대회','상대','장소','결과','xG','허용 xG','슈팅','유효','점유율','패스 성공','코너킥'],list.map(m=>
      tr([button(m.id?'select':'day',m.id||m.when,md(m.when)),tag(m.comp||'—','blue'),team(d,m.opp,m.logo),ha(m),result(m.gf,m.ga),
        show(m.us.ExpectedGoals,2),show(m.them.ExpectedGoals,2),show(m.us.TotalShots),show(m.us.ShotsOnTarget),
        show(m.us.TotalPossession,null,'%'),show(m.us.PassCompletionPercentage,null,'%'),show(m.us.Corners)],active===m?'md-on':'',m.when)).join(''),'md-record');
    return head+hero+(way?panel('순위 여행',note('라운드마다 우리 리그 순위 · 점 색은 승무패'+(way.link?' · 점을 누르면 그 경기':'')),way.svg):'')+
      '<div class="tf-two">'+panel('골 차이',note('위는 이긴 경기, 아래는 진 경기 · 막대를 누르면 그 경기'),bars+months,'tf-gd')+pick+'</div>'+
      '<details class="tf-tb"'+(controls.table?' open':'')+'><summary>경기별 기록 표<span>'+list.length+'경기 · 자세한 숫자는 야고비가 본 '+known+'경기</span></summary>'+table+'</details>';
  }


  function why642(root,b) {
    const row=b.closest('tr'), open=root.querySelector('tr.md-why'), same=open && open.previousElementSibling===row, name=b.dataset.value;
    if (open) { open.previousElementSibling.querySelector('[data-md642="why"]')?.setAttribute('aria-expanded','false'); open.remove(); }
    root._why=same?'':name;
    if (same) return;
    const d=state.data, L=archive(d), m=L.find(g=>g.id===state.mcSel) || L[0], tr=document.createElement('tr');
    if (!m) return;
    root._whyId=m.r.id;
    tr.className='md-why'; tr.innerHTML='<td colspan="6">불러오는 중이에요.</td>';
    row.after(tr); b.setAttribute('aria-expanded','true');
    const fail=()=>{ tr.firstChild.textContent='이유를 불러오지 못했어요.'; };
    Y.loadMod('ystat',()=>{ try { Y.mods.ystat.one(d,m.r,name,h=>{ tr.firstChild.innerHTML='<div class="yx-wrap">'+h+'</div>'; const all=tr.querySelector('.yx-by'); if (all && tr.offsetWidth>=860) all.open=true; }); } catch(_) { fail(); } },fail);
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
          ()=>{ loading=false; host.innerHTML='<p>대회 자료를 불러오지 못했어요.</p>'; });
      }
      return;
    }
    let root=host.querySelector(':scope > .match642');
    if (!root) {
      root=document.createElement('div');
      root.className='match642 md-'+view;
      host.appendChild(root);
      root.addEventListener('toggle',e=>{   // sched-up-v1: remember which months are open across re-renders
        const m=e.target.dataset && e.target.dataset.mdMonth;
        if (m && controls.months) controls.months[e.target.open?'add':'delete'](m);
      },true);
      root.addEventListener('change',e=>{
        const name=e.target.dataset.mdFilter;
        if (!Object.hasOwn(controls,name)) return;
        controls[name]=e.target.value;
        render(view,state.data,true);
      });
      root.addEventListener('toggle',e=>{ if (e.target.classList.contains('tf-tb') && !!controls.table!==e.target.open) { controls.table=e.target.open?'1':''; if (e.target.open) render(view,state.data,true); } },true);   // the table is built only when it is opened
      root.addEventListener('click',e=>{
        const t=e.target.closest('[data-md642],[data-chlay],[data-chsel],[data-chopen],[data-chfull],[data-chtab]');
        if (!t) return;
        const command=t.dataset.md642, value=t.dataset.value;

        e.stopPropagation();
        if (view==='comps') {
          const u=Y.mods.comphub.ui;
          if (t.dataset.chsel) u.sel=t.dataset.chsel;
          if (t.dataset.chtab!=null) u.tab[t.closest('[data-chc]').dataset.chc]=t.dataset.chtab;   // cup-bracket-v1
          if (t.dataset.chopen) u.open=t.classList.contains('on')?'':t.dataset.chopen;
          if (t.dataset.chfull) {
            const name=t.dataset.chfull;
            u.full[name]=t.closest('.ch-lb')?u.full[name]===false:!u.full[name];
          }
        }
        if (command==='go') { Y.navGo(value); return; }
        if (command==='series') {
          const m=archive(state.data).find(x=>x.id===value);
          if (m) {
            state.mcSel=m.id;
            controls.season=m.season;
            controls.competition=controls.site=controls.day='';
          }
          Y.navGo('trend');
          return;
        }
        if (command==='why') { why642(root,t); return; }
        if (command==='player') { Y.openPlayer(value); return; }
        if (command==='shots') controls.shots=value==='op'?'op':'us';   // analysis-a-v1: which team's per-shot pitch
        if (command==='day') { controls.day=value; const m=archive(state.data).find(x=>x.when===value); if (m) state.mcSel=m.id; }   // tr-flow-v1
        if (command==='open' || command==='select') {
          controls.day='';
          state.mcSel=value;
          state.mcDirect=true;
          if (command==='open') { Y.navGo('analysis'); return; }
        }
        if (command==='detail' || command==='tree' || command==='layout' || t.hasAttribute('data-chlay')) {
          const one=command==='detail' || command==='tree';
          if (one) { Y.mods.comphub.ui.sel=value; Y.mods.comphub.ui.tab[value]=command==='tree'?'tree':''; }
          const layout=one?'b':t.dataset.chlay || value;
          try { localStorage.setItem('yagobi.comphub.lay',layout); } catch (_) {}
        }
        render(view,state.data,true);
      });
    }
    const lm=d.liveMatch?.match, viz=d.vizFm;
    const stamp=[key,d.version,d.gameDate,state.mcSel,lm?.done,lm?.period,lm?.gcRun,d.lastMatch?.date,d.vizHt?.key,
      controls.season,controls.site,controls.competition,controls.schedule].join('|');
    // A newly attached map can have the same fixture date and version as the score.
    const freshMap=view==='analysis' && root._viz!==viz;
    if (!force && !freshMap && d.version!=null && root._stamp===stamp && !root.querySelector('.s642:empty')) return;
    let html, report, picked;
    if (view==='comps') html=competition(d);
    else {
      const list=archive(d);
      if (view==='matches') html=schedule(d,list);
      if (view==='analysis') { html=analysis(d,list); picked=list.find(g=>g.id===state.mcSel)||list[0]; report=picked?.r; }
      if (view==='trend') html=trend(d,list);
    }
    if (html==null) return;
    root._stamp=stamp;
    if(view==='analysis') root._viz=viz;
    // flow-fit-v1: the running charts sit under the shorter of the two columns (ratings | shots and goals), so neither ends in a blank
    function place(){
      const duo=root.querySelector('.md-duo'), row=root.querySelector('.md-flowrow'), men=duo?.querySelector('.md-men'), side=duo?.querySelector('.md-side');
      if (!row || !men || !side) return;
      const two=getComputedStyle(duo).gridTemplateColumns.split(' ').length>1, gap=two && side.offsetHeight ? side.offsetHeight-(men.offsetHeight+70) : 0;
      const to=gap>230?'l':gap<-230?'r':'';
      if ((duo.dataset.flow||'')===to) return;
      duo.dataset.flow=to;
      if (to) duo.append(row); else duo.after(row);
    }
    function watch(){
      root._fit?.disconnect();
      const duo=root.querySelector('.md-duo');
      if (!duo || !root.querySelector('.md-flowrow') || !window.ResizeObserver) return;
      root._fit=new ResizeObserver(()=>requestAnimationFrame(place));
      for (const x of [duo.querySelector('.md-men'),duo.querySelector('.md-side')]) if (x) root._fit.observe(x);
    }
    function zones(slot){
      Y.loadMod('shot642',()=>{
        if (slot.isConnected && slot._match===report && state.view===view) Y.mods.shot642.mount(slot,d,report);
      },()=>{ if(slot.isConnected) slot.textContent='슈팅 지도를 불러오지 못했어요.'; });
    }
    // map-in-analysis-v2 (PC 4a117ba2 #34): 경기 분석 is drawn here, not by mod-analysis. Add the 🗺️ 경기 지도 card
    // (패스 연결 · 자리 · 슈팅) under the zone card; with per-shot dots the zone card steps aside, as in mod-analysis.
    function shots(){
      const slot=report && root.querySelector('.s642');
      if (!slot) return;
      slot._match=report;
      const box=root.querySelector('.mvz642');
      const vmr=report.id?report:{...report,id:[report.date||'',report.home||'',report.away||''].join('|')};
      Y.loadMod('viz',()=>{
        if (!slot.isConnected || slot._match!==report || state.view!==view) return;
        let card='', per=false;
        try {
          const V=Y.mods.viz, vr=V.recOf?.(d,vmr);
          per=!!(vr?.shotList?.length);
          card=V.report(d,vmr,'')||'';
        } catch(_) { card=''; per=false; }
        if (box) {
          if (box._html!==card) { box.innerHTML=card; box._html=card; }
          box.hidden=!card;
          const c=box.querySelector('.vz-card'); if (c) c._vzmr=vmr;
        }
        // analysis-a-v1: with per-shot dots the two pitches replace the zone map; 득점 장면 stays.
        const mini=root.querySelector('.md-shots');
        let dots=''; try { dots=per && Y.mods.viz.shotMini ? Y.mods.viz.shotMini(d,vmr,controls.shots) : ''; } catch(_) { dots=''; }
        if (mini) {
          // shot-key-v1: the line explains what is really drawn (a team without 2D scenes has zone numbers only)
          const spot=dots.includes('data-shot='), cell=/fill-opacity="0?\.\d/.test(dots);
          const key=[spot?'점 = 슈팅 위치 · 점 속 숫자 = 등번호':'',cell?(spot?'칸 숫자 = 위치를 모르는 슈팅':'칸 숫자 = 그 구역의 슈팅 수'):''].filter(Boolean).join(' · ');
          const html=dots?panel('슈팅 지도',note(key),dots):'';
          if (mini._html!==html) { mini.innerHTML=html; mini._html=html; }
          mini.hidden=!dots;
        }
        slot.classList.toggle('s642-dots',!!dots);
        zones(slot);
      },()=>zones(slot));
    }
    function bracket(){   // cup-bracket-v1: the 대진표 page of a cup
      const box=view==='comps' && root.querySelector('[data-cb]');
      if (box) Y.loadMod('cupbr',()=>{ if (box.isConnected) Y.mods.cupbr.mount(box,d,Y.mods.comphub.list(d).find(c=>c.name===box.dataset.cb)); },()=>{ box.textContent='대진표를 불러오지 못했어요.'; });
    }
    if (root._markup===html && root.firstChild) { shots(); bracket(); return; }
    const first=root.querySelector('.md-select .md-game')?.dataset.value;
    const scroll=root.querySelector('.md-select .md-body')?.scrollTop;
    root.innerHTML=html;
    root._markup=html;
    bracket();
    if (picked) wirePick(root,d,picked);
    if(view==='analysis' && report && (!Y.popOn||Y.popOn('space')&&Y.popOn('gclip'))){
      const target=root.querySelector('.md-duo')||root.querySelector('.md-flowrow');
      if(target){
        const box=document.createElement('section');box.hidden=true;
        target.before(box);
        Y.loadMod('space',()=>{
          if(box.isConnected&&state.view===view)Y.mods.space?.mount(d,report,box,'match');
        });
      }
    }
    if (view==='analysis' && root._why) {   // keep the opened reason when the same match is drawn again
      const id=report?.id, btn=root._whyId===id && [...root.querySelectorAll('[data-md642="why"]')].find(x=>x.dataset.value===root._why);
      root._why=''; if (btn) why642(root,btn);
    }
    shots();
    watch();
    const gameList=root.querySelector('.md-select .md-body');
    if (gameList && scroll && first===gameList.querySelector('.md-game')?.dataset.value) gameList.scrollTop=scroll;
    const active=root.querySelector('.md-fx .md-on');
    if (active) {
      const scroller=active.closest('.md-grid');
      requestAnimationFrame(()=>{
        if (!scroller || !active.isConnected) return;
        // Keep the first visible row clear of the sticky date header.
        const head=scroller.querySelector('thead')?.offsetHeight || 0;
        const target=Math.min(scroller.scrollHeight-scroller.clientHeight,active.offsetTop-scroller.clientHeight*.45);
        let first=active;
        while (first.previousElementSibling && first.offsetTop-head>target) first=first.previousElementSibling;
        scroller.scrollTop=Math.max(0,first.offsetTop-head);
      });
    }
  }
  function openPick9(d,id,close) {
    const m=archive(d).find(g=>g.id===id);
    if(!m||!choiceOf(d,m))return;
    close();
    state.mcSel=id;
    state.mcDirect=true;
    Y.navGo('analysis');
    const root=document.querySelector('#view-analysis.on .match642');
    if(root?.querySelector('.md-game.md-on')?.dataset.value!==id)return;
    const field=root.querySelector('.md-pick input');
    field?.scrollIntoView({block:'center'});
    field?.focus({preventScroll:true});
  }
  Y.mods.match642={render,whyLine,openPick9};
})(window.YG);
