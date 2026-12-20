/* The shop ledger owns both the charge and the keepsake. No writes to FM. */
(function () {
  'use strict';
  const Y = window.YG, X = Y.shop.__x, B = X.bridge;
  if (Y.mods.t8shop) return;
  Y.esCss('t8-shop-css', 'v6-t8shop.css');
  const esc = Y.esc, pack = JSON.stringify, unit = X.CUR.per;
  const products = { pair: ['두 경기 한 표', 800], stitch: ['승점 바느질', 800], scarf: ['둘이 짠 머플러', 300] };
  const money = n => n.toLocaleString('ko-KR') + ' Y';
  const career = d => B.canon(d.career || d.club || '');
  const scope = (d, kind, sea) => [career(d), d.club, sea || d.season, kind];
  const awayId = (d, a) => pack([career(d), d.club, a.date, a.opp]);
  const prices = new WeakSet();

  function list(kind, past) {
    const d = Y.state.data, s = X.shop(), book = s?.x3?.t8 || {};
    return Object.values(book).filter(r => r && r.kind === kind && r.club === d.club && r.career === career(d) && (past || r.sea === d.season));
  }
  function awayOwned(s, d, key) {
    const [, opp, date] = JSON.parse(key);
    const a = s.x3?.away?.[awayId(d, {date, opp})];
    return !!(a && a.opp === opp && a.date === date && a.career === career(d) && a.club === d.club &&
      Number.isSafeInteger(a.gf) && Number.isSafeInteger(a.ga) && !a.penWin && a.gf > a.ga && a.ga >= 0);
  }
  function price(d, s, kind, key, sea) {
    const id = pack([...scope(d, kind, sea), key]), saved = s.x3?.t8?.[id], value = saved?.value || null;
    const owned = !!saved, credit = kind === 'pair' && !owned && awayOwned(s, d, key);
    const cost = owned || credit ? 0 : products[kind][1], wallet = Math.max(0, s.earned - s.spent) / unit;
    const blocked = !career(d) || !d.club || !sea || !key || d.archive || d.preview || X.ov || X.noPay() ||
      (sea !== d.season && !owned) || ![s.earned,s.spent].every(n=>Number.isSafeInteger(n) && n>=0) ||
      !Number.isSafeInteger(unit) || unit <= 0 || s.spent > s.earned ?
      '지금은 미리 보기만 할 수 있어요.' : wallet < cost ? money(cost - wallet) + '가 더 필요해요.' : '';
    const token = pack([B.key(), id, d.gameDate, d.season, d.division, s.rev, s.earned, s.spent, owned, cost]);
    return { id, kind, key, sea, owned, value, wallet, credit, cost, after: wallet-cost, blocked, token };
  }
  function quote(kind, key, sea) {
    const d = Y.state.data;
    const q = Object.freeze(price(d, X.shop(), kind, key, sea || d.season));
    prices.add(q);
    return q;
  }
  async function buy(q, value, valid) {
    const reject = why => ({ok:false, why});
    if (!q || !prices.has(q) || q.blocked || !value || typeof valid !== 'function') return reject(q?.blocked || '제작 조건을 다시 확인해 주세요.');
    prices.delete(q);
    const confirmed = pack(value);
    // Only the data visible at confirmation time is eligible. Recheck it *inside* the same
    // detached transaction used by the shop, including the old away-ticket receipt.
    const edit = () => {
      let why = '저장하지 못했어요. 코인은 그대로예요.';
      const ok = B.store(s => {
        const d = Y.state.data, fresh = price(d, s, q.kind, q.key, q.sea);
        if (fresh.token !== q.token || fresh.blocked || !valid(d)) {
          why = fresh.blocked || '지갑이나 경기 정보가 바뀌었어요. 다시 확인해 주세요.'; return false;
        }
        const x = s.x3 || (s.x3 = {}), book = x.t8 || (x.t8 = {}), now = Date.now();
        if (Array.isArray(book) || typeof book !== 'object') return false;
        const record = {kind:q.kind, key:q.key, club:d.club, career:career(d), sea:q.sea,
          value:JSON.parse(confirmed), at:book[q.id]?.at || now, cost:book[q.id]?.cost ?? q.cost};
        if (q.kind === 'pair') {
          const a = record.value.away;
          if (a.res === 'W' && !fresh.credit) {
            const away = x.away || (x.away = {}), k = awayId(d, a);
            if (typeof away !== 'object' || Array.isArray(away) || away[k]) return false;
            away[k] = {career:record.career,club:d.club,season:q.sea,date:a.date,opp:a.opp,gf:a.gf,ga:a.ga,penWin:false,
              color:/^#[a-f\d]{6}$/i.test(d.color) ? d.color : '#943320'};
          }
        }
        book[q.id] = record;
        if (!q.owned) {
          const log = x.log || (x.log = []);
          log.unshift({k:'t8.' + q.kind, at:now, pr:q.cost*unit, nm:products[q.kind][0] + ' · ' + q.sea});
          if (log.length > 40) log.length = 40;
          s.spent += q.cost * unit;
        }
      });
      if (ok && X.isOpen()) try { Y.shop.shop2?.refresh(); } catch (_) { /* Already saved. */ }
      return ok ? {ok:true, why:q.owned ? '무료로 바꿨어요.' : '기념품을 만들었어요.'} : reject(why);
    };
    try {
      return navigator.locks?.request ? await navigator.locks.request('yagobi.t8.' + B.key(), edit) : edit();
    } catch (_) { return reject('저장하지 못했어요. 코인은 그대로예요.'); }
  }
  function checkout(q) {
    const label = q.owned ? '무료로 변경하기' : q.credit ? '무료로 짝 만들기' : money(q.cost) + '로 만들기';
    return '<div class="tc-pay"><div><span>보유 코인</span><b>' + money(q.wallet) + '</b></div><div><span>제작비</span><b>' +
      (q.credit ? '원정 표 보유 · 무료' : q.owned ? '이미 보유 · 무료' : money(q.cost)) + '</b></div><div><span>제작 후</span><b>' +
      (q.after < 0 ? '잔액 부족' : money(q.after)) + '</b></div><p>' + esc(q.blocked || (q.owned ? '다시 열거나 바꿔도 무료예요.' :
      '제작한 기념품은 환불할 수 없어요. 다시 열 때는 무료예요.')) +
      '</p><button type="button" class="t8-btn t8-main" data-t8buy="' + q.kind + '"' + (q.blocked ? ' disabled' : '') + '>' + label + '</button></div>';
  }

  const safeDay = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) &&
    Number.isFinite(Date.parse(x)) && new Date(x).toISOString().slice(0,10) === x;
  const fixture = g => pack([g.date, g.opp, g.home, g.comp]);
  const pairId = (a, h) => pack([a.comp, a.opp, a.date, h.date]);
  const match = (a, b) => fixture(a) === fixture(b) && a.gf === b.gf && a.ga === b.ga;
  const points = g => g.res === 'W' ? 3 : g.res === 'D' ? 1 : 0;
  const side = g => g.home ? '홈' : '원정';
  const mark = g => ({W:'승', D:'무', L:'패'}[g.res] || '–');
  const result = g => g.gf + '–' + g.ga + ' ' + mark(g);
  const textDay = g => g.date.replace(/-/g,'.');
  const opt = (id, label, on) => '<option value="' + esc(String(id)) + '"' + (on ? ' selected' : '') + '>' + esc(label) + '</option>';
  const select = (key, label, options) => '<label class="tc-select"><span>' + label +
    '</span><select class="t8-select" data-tcpick="' + key + '" aria-label="' + label + '">' + options + '</select></label>';
  const btn = (id, txt, extra) => '<button type="button" class="t8-btn" data-tc="' + id + '" ' + (extra || '') + '>' + esc(txt) + '</button>';

  // The app's match log holds the older half of a season. A fresh FM result overrides it;
  // meetings without competition or league metadata are not evidence of league play.
  function matches(d) {
    const mc = Y.mcStore(d), live = d.liveMatch?.match;
    return (mc?.list || []).filter(m => m?.id && m.id === [m.date,m.home,m.away].join('|') && m.comp === d.division &&
      (m.home === d.club || m.away === d.club) && (!m.club || m.club === d.club) && (!m.season || m.season === d.season) &&
      (m.mineHome == null || !!m.mineHome === (m.home === d.club)) && m.league !== false &&
      !m.friendly && !m.replay && !m.multi && m.done !== false && (!m.live || m.done) &&
      !(mc.live?.id === m.id && !mc.live.done) && !(live?.live && !live.done && [live.date,live.home,live.away].join('|') === m.id) &&
      /^\d+$/.test(m.hs) && /^\d+$/.test(m.as));
  }
  function games(d) {
    const map = new Map(), year = parseInt(d.season, 10), july = /^\d{4}[\/-]\d{2}/.test(d.season);
    const start = year + (july ? '-07-01' : '-01-01'), end = (year+1) + (july ? '-07-01' : '-01-01');
    if (!year || !d.club || !d.division || !safeDay(d.gameDate) || d._skipLeague === d.division) return [];
    const live = d.liveMatch?.match;
    const active = live?.live && !live.done ? [live.date,live.home,live.away].join('|') : null;
    function take(g) {
      if (!g || !safeDay(g.date) || g.date < start || g.date >= end || g.date > d.gameDate || g.date < d.clubJoined ||
          (g.club && g.club !== d.club) || (g.season && g.season !== d.season) || g.comp !== d.division ||
          g.league === false || g.lg === false || g.friendly || g.pen || g.penWin || g.penLoss || g.aet || g.pens ||
          g.replay || g.done === false || (g.live && !g.done) ||
          /플레이\s*오프|play[\s-]?off/i.test(g.stage || g.st) || typeof g.home !== 'boolean' ||
          typeof g.opp !== 'string' || !g.opp.trim() || g.opp === d.club) return;
      const {date, opp, home, comp, gf, ga, res} = g;
      if (active && [date,home ? d.club : opp,home ? opp : d.club].join('|') === active) return;
      const played = Number.isSafeInteger(gf) && Number.isSafeInteger(ga) && gf >= 0 && ga >= 0 &&
        res === (gf === ga ? 'D' : gf > ga ? 'W' : 'L');
      if (!map.has(fixture(g)) || played) map.set(fixture(g), played ? {date,opp,home,comp,gf,ga,res} : {date,opp,home,comp});
    }
    for (const m of matches(d)) {
      const home = m.home === d.club, gf = +(home ? m.hs : m.as), ga = +(home ? m.as : m.hs);
      take({...m,home,opp:home ? m.away : m.home,gf,ga,res:gf===ga?'D':gf>ga?'W':'L'});
    }
    for (const m of Y.loadJson(Y.careerKey(d,'matchlog'),[]) || []) if (m?.club === d.club && m.season === d.season) take(m);
    (d.fixtures || []).forEach(f => {
      if (f) take({...f,date:f.d,opp:f.o,home:f.h,comp:f.c,res:f.r,st:f.s || f.st,lg:f.l == null ? f.lg : !!f.l});
    });
    (d.recent || []).forEach(take);
    // Reject contradictory venue metadata instead of treating it as a second meeting.
    return [...map.values()].filter(g=>!map.has(fixture({...g,home:!g.home}))).sort((a,b) => a.date.localeCompare(b.date));
  }
  function facts(d, cards, rows) {
    const perf = Y.xb?.perfAll(d)?.games || [], mc = matches(d);
    const clean = n=>String(Y.cleanName(n || '') || '').trim();
    const all = (cards?.list || []).filter(c=>c && c.club===d.club && c.sea===d.season && c.k && c.id && c.n &&
      Y.CARD_T[c.t] && !Y.CARD_T[c.t].unk);
    const names = new Map(), ids = new Map(), twins = new Set();
    function identity(n,id) {
      n=clean(n); id=String(id || '');
      if (!id || !n) return;
      if (names.has(n) && names.get(n)!==id) twins.add(n);
      if (ids.has(id) && ids.get(id)!==n) { twins.add(n); twins.add(ids.get(id)); }
      names.set(n,id); ids.set(id,n);
    }
    for (const c of all) identity(c.n,c.id);
    for (const p of d.squad || []) if (p) identity(p.name,p.id);
    return rows.map(g => {
      const p = perf.find(m => m && !m.multi && !m.replay && m.league !== false && match(m,g));
      const r = mc.find(m => m.date === g.date && m.home === (g.home ? d.club : g.opp) && m.away === (g.home ? g.opp : d.club) &&
        +m.hs === (g.home ? g.gf : g.ga) && +m.as === (g.home ? g.ga : g.gf));
      const people = new Map(), ambiguous = new Set(twins);
      const add = (n,id,m,goals,assists) => {
        n=clean(n);
        if (!n) return;
        if (id && names.has(n) && names.get(n)!==String(id)) ambiguous.add(n);
        if (!people.has(n)) people.set(n,{n,id,m,g:goals,a:assists});
      };
      const squad = (g.home ? r?.hMen : r?.aMen) || [];
      for (const line of [(p?.ps || []).map(a=>a?.n),squad.map(a=>a?.name)]) {
        const seen = new Set();
        for (const n of line.map(clean)) { if (seen.has(n)) ambiguous.add(n); seen.add(n); }
      }
      for (const a of p?.ps || []) if (a && a.m>0) add(a.n,a.id,a.m,a.g,a.a);
      for (const a of squad) if (a && (a.minutes>0 || a.rating>0))
        add(a.name,a.id,a.minutes,a.goals,a.assists);
      for (const e of r?.ev || []) if (e?.k === 'goal' && e.home === g.home && !e.og && !e.void && !e.cancelled && !e.canceled) {
        add(e.who); add(e.ast);
      }
      const sew = all.filter(c=>people.has(clean(c.n)) && !ambiguous.has(clean(c.n)));
      const hits = sew.filter(c=>c.t==='base' || c.date===g.date || (cards.nw || []).some(w=>w.gd===g.date && w.opp===g.opp && w.k?.includes(c.k)));
      return {g, players:[...people.values()], mc:r?.id, hits, sew};
    });
  }

  const repeat = (n,f) => Array.from({length:n}, (_,i) => f(i)).join('');
  // Two hand-drawn relief prints, with matching floodlights, crowds and a cut-paper edge.
  function ground(home) {
    const ink = 'currentColor', paper = 'var(--paper)';
    const path = (d, fill, stroke='none', w=1) => '<path d="' + d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + w + '"/>';
    const line = (d,c=ink,w) => path(d,'none',c,w);
    const lamp = (x,y,w) => '<g transform="translate(' + x + ' ' + y + ') scale(' + w + ')">' +
      line('M-3 105L-1 4H1L4 105 M-3 73L3 66L-2 60L2 54L-2 48L2 42L-2 36L2 30L-1 24L1 18L-1 12',ink,1.8) +
      path('M-14 -11h28v20h-28z',paper,ink,1.8) + repeat(20,i => '<circle cx="'+ ((i%5)*5.5-11) +
        '" cy="'+ (Math.floor(i/5)*4.8-8) +'" r="1.8" fill="' + ink + '"/>') + '</g>';
    return '<svg class="tc-ground" viewBox="0 0 360 168" aria-hidden="true" preserveAspectRatio="none">' +
      (home ? repeat(34,i => '<circle cx="' + i*79%360 + '" cy="' + (i*7%69) + '" r="'+ (i%4*.28+.2) + '" fill="' + ink + '"/>') :
        repeat(5,i => '<g transform="translate('+ (i*47-30) +' '+ ((i*13)%36+4) +')">' +
          repeat(7,j=>line('M'+ (j*j-12) +' '+ (j*2) +'l'+ (79-j*j) +' -2',ink,.55)) + '</g>')) +
      '<g' + (home ? ' transform="translate(360 0) scale(-1 1)"' : '') + '>' + lamp(292,24,.9) + lamp(185,57,.53) +
      path('M0 24L51 7L159 59L136 72L132 72V104L165 91L361 75V126H0Z',ink) +
      line('M0 29L51 12L159 64M51 8v22L140 70M0 50L51 30M0 68L134 89M0 71L134 92M134 106L165 94L360 78M135 110L165 98L360 82',paper,1.5) +
      repeat(9,i=>line('M'+ (i*14) +' '+ (21+i*5.3) +'v76M'+ (i*14) +' '+ (32+i*5.3) +'l14 12V'+(24+i*5.3),paper,.7)) +
      path('M72 45L130 72V86L72 77ZM165 99L360 83V95L165 105Z',paper) +
      repeat(10,i=>line('M'+(166+i*22)+' 80v31',ink,2)) +
      repeat(2,j => path(repeat(425,i => 'M' + ((i*109+19*j)%364) + ' ' + Math.round(119-(i*23%100)*(.33-Math.min(1,i*109%364/104)*.19)+2*j) + 'l1 -'+ (1+i%4)), 'none',paper,j?1:1.6)) +
      path('M0 119L360 116V168H0Z',ink) + line('M0 119L360 116M0 123L360 120M35 165L174 121L349 154M129 136L236 133L184 121M146 128L206 127',paper,1.5) +
      repeat(20,i => line('M'+ (i*18) +' 166L'+(118+i*7)+' 122',paper,.5)) +
      line('M39 165V128',paper,2) + path('M39 124L58 130L39 137Z',paper) + '</g></svg>';
  }
  function emblem() {
    return '<svg class="tc-seal" aria-hidden="true" viewBox="0 0 100 88" fill="currentColor">' +
      repeat(2,j => '<g transform="translate('+(j?100:0)+' 0) scale('+(j?-1:1)+' 1)">' +
        '<path d="M54 84Q-4 60 20 9Q-9 60 53 86Z"/>' +
        repeat(10,i => '<path transform="rotate('+(i*10-29)+' 50 38) translate(11 38)" d="M1 4Q-8 0 -6 -12Q2 -7 1 4M2 4Q2 -5 10 -8Q10 -1 2 4"/>') + '</g>') +
      '<circle cx="50" cy="38" r="27" fill="none" stroke="currentColor" stroke-width="2.3"/><path d="M50 26l11 8-4 13H43l-4-13Z"/>' +
      repeat(5,i => '<path transform="rotate('+(i*72)+' 50 38)" d="M49 28V19L39 13Q50 9 61 13L51 19V28Z"/>') + '</svg>';
  }
  function ticket(d,g,on) {
    const left = g.home ? d.club : g.opp, right = g.home ? g.opp : d.club;
    return '<button type="button" class="tc-ticket '+(g.home?'tc-home':'tc-away')+'" data-tc="'+ (g.home?'home':'away') +
      '" aria-pressed="'+on+'"><span class="tc-band"></span><span class="tc-print"><strong>'+side(g)+'</strong><b>'+textDay(g)+'</b>'+emblem()+
      '<span class="tc-score"><span>'+esc(left)+'</span><b>'+ (g.home?g.gf:g.ga)+' – '+(g.home?g.ga:g.gf) +'</b><span>'+esc(right)+'</span></span></span>'+
      ground(g.home) + '<span class="tc-bar"></span></button>';
  }
  function record(f,club) {
    const {g,hits,players,mc} = f;
    return '<div class="tc-record t8-panel"><div class="t8-title">' + textDay(g) + ' · ' + esc(g.opp) + ' ' + side(g) + ' · ' + esc(club) + ' ' + result(g) +
      '</div><div class="t8-actions">' + (mc ? btn('report','경기 보고서','data-mcsel="' + esc(mc) + '"') : '') +
      hits.map(c => btn('card',c.n + ' · ' + Y.CARD_T[c.t].ko,'data-ycard="' + esc(c.k) + '"')).join('') +
      '</div><div class="tc-men">' + players.map(p => '<span>'+esc(p.n) + (p.m ? ' ' + (+p.m) + '분' : '') +
      (p.g ? ' · ' + (+p.g) + '골' : '') + (p.a ? ' · ' + (+p.a) + '도움' : '') +'</span>').join('') + '</div></div>';
  }

  function pairs(d,rows) {
    const byTeam = new Map(), groups = [];
    for (const g of rows) if (g.res) {
      if (!byTeam.has(g.opp)) byTeam.set(g.opp, {opp:g.opp,sea:d.season,away:[],home:[]});
      byTeam.get(g.opp)[g.home?'home':'away'].push(g);
    }
    for (const p of byTeam.values()) if (p.away.length && p.home.length) groups.push(p);
    const last = p => [...p.home,...p.away].sort((a,b)=>b.date.localeCompare(a.date))[0].date;
    groups.sort((a,b) => last(b).localeCompare(last(a)));
    for (const r of list('pair',true)) {
      const {away:a,home:h} = r.value || {};
      if (!a || !h || h.date > d.gameDate || a.date > d.gameDate) continue;
      if (groups.some(p => p.away.some(g => match(g,a)) && p.home.some(g => match(g,h)))) continue;
      groups.push({opp:a.opp,sea:r.sea,away:[a],home:[h],stored:true});
    }
    return groups;
  }
  function pair({d,v,cards}) {
    const groups = pairs(d,games(d));
    const tag = p => pack([p.opp,p.sea,p.stored?p.away[0].date:'',p.stored?p.home[0].date:'']);
    const p = groups.find(o => tag(o)===v.team) || groups[0];
    if (!p) return '';
    v.team = tag(p);
    const a = p.away.find(g => g.date === v.a) || p.away[0], h = p.home.find(g => g.date === v.h) || p.home[0];
    const q = quote('pair',pairId(a,h),p.sea);
    v.offer = {q,value:{away:a,home:h},valid:fresh => {
      const rows = games(fresh);
      return rows.some(g => match(g,a)) && rows.some(g => match(g,h));
    }};
    const key = v.record, more = key ? facts({...d,season:p.sea},cards,[key==='home'?h:a])[0] : null;
    const menu = (arr,k,chosen) => arr.length>1 ? select(k,side(chosen),arr.map(g=>opt(g.date,textDay(g)+' · '+result(g),g===chosen)).join('')) : '';
    const count = ['W','D','L'].map(r => [a,h].filter(g=>g.res===r).length).map((n,i)=>n?n+'승무패'[i]:'').filter(Boolean).join(' ');
    return '<div class="tc-layout"><div><div class="tc-sheets">' + ticket(d,a,key==='away') + ticket(d,h,key==='home') +
      '</div><div class="t8-sub tc-hint">표를 눌러 그날의 경기 기록을 열어요. 출전 선수의 카드도 함께 볼 수 있어요.</div></div><div class="t8-panel tc-summary">' +
      (groups.length>1 ? select('team','상대',groups.map(o=>opt(tag(o),o.opp+(o.stored?' · '+o.sea+' 보관함':''),p===o)).join('')) : '') +
      '<div class="t8-title">'+esc(p.opp)+'전 기념표</div><div class="t8-sub">'+esc(p.sea)+' · '+esc(a.comp)+'</div>'+
      menu(p.away,'a',a)+menu(p.home,'h',h)+'<strong class="t8-num">'+count+' · 승점 '+(points(a)+points(h))+'</strong>'+
      (q.owned?'<div class="tc-owned">보관 중 · 무료로 다시 볼 수 있어요.</div>'+btn('away','원정 기록')+' '+btn('home','홈 기록'):checkout(q))+
      '</div></div>' + (more ? record(more,d.club) : '');
  }

  const visibleStitches = d => list('stitch',true).filter(r=>r.value?.rows?.some(g=>g.res && g.date<=d.gameDate));
  function season(d,cards,sea,saved) {
    const today = sea===d.season, stored = saved?.rows || [];
    const source = today ? d : {...d,season:sea,division:stored[0]?.comp,fixtures:[],recent:[],clubJoined:null};
    const fresh = games(source);
    const data = today ? facts(d,cards,fresh.filter(g => g.res)) : [];
    const pins = data.flatMap(({g,sew}) => sew.map(c => ({
      k:pack([fixture(g),c.k]),n:c.n,id:c.id,at:fixture(g),name:Y.CARD_T[c.t].ko
    })));
    // A paid name survives a trimmed performance log or an album cleanup. Never attach it
    // to a corrected result, move it to a different fixture or reveal a later match on rewind.
    const byDate = new Map(fresh.map(g=>[g.date,g])), rows = new Map(fresh.map(g=>[fixture(g),g]));
    const kept = stored.filter(g=>g.date<=d.gameDate), old = new Set();
    const matchNow = d.liveMatch?.match;
    let conflict = false;
    for (const g of kept) {
      const key = fixture(g), known = byDate.get(g.date);
      if ((known && (fixture(known)!==key || (g.res && known.res && !match(known,g)))) ||
          (matchNow?.live && !matchNow.done && matchNow.date===g.date) ||
          (today && ((d.division && d.division!==g.comp) || g.date<d.clubJoined))) {
        conflict = true;
        continue;
      }
      if (!known?.res) rows.set(key,g);
      if (g.res) old.add(key);
    }
    for (const p of saved?.pins || []) if (old.has(p.at) && !pins.some(x=>x.k===p.k)) pins.push(p);
    const rewind = kept.length!==stored.length;
    const played = Math.max(today ? Math.min(100,d.status?.played|0) : 0,rewind ? 0 : stored.length+(saved?.missing || 0));
    const snapshot = conflict && kept.some(g=>g.res) ? {
      rows:kept, pins:saved.pins.filter(p=>kept.some(g=>g.res && fixture(g)===p.at)),missing:rewind ? 0 : saved.missing
    } : null;
    return {rows:[...rows.values()].sort((a,b)=>a.date.localeCompare(b.date)),pins,missing:Math.max(0,played-rows.size),
      live:today && !rewind && !conflict,snapshot};
  }
  function stitch({d,v,cards}) {
    const kept = visibleStitches(d), prior = kept.filter(r=>r.sea!==d.season);
    const current = season(d,cards,d.season,list('stitch')[0]?.value);
    const seasons = [...(current.pins.length || kept.some(r=>r.sea===d.season) ? [d.season] : []), ...prior.map(r=>r.sea)];
    const sea = v.sea = seasons.includes(v.sea) ? v.sea : seasons[0];
    const q = quote('stitch','season',sea), saved = q.value || {};
    const merged = sea===d.season ? current : season(d,cards,sea,saved);
    const snapshot = !!merged.snapshot && v.copy!=='new';
    const data = snapshot ? merged.snapshot : merged;
    const {rows,pins,missing,live} = data, done = rows.filter(g=>g.res);
    const picked = (live && v.picks) || saved.picks || [];
    const selected = picked.map(k=>pins.find(x=>x.k===k)).filter(Boolean);
    if (!v.picks && !q.owned && pins.length) selected.push(pins[pins.length-1]);
    v.picks = selected.map(x=>x.k);
    const style = ((live && v.style) || saved.style)==='cross' ? 'cross' : 'rib';
    const at = new Map(rows.map(g=>[fixture(g),g]));
    const chosen = g => selected.find(x=>x.at===fixture(g));
    const value = {rows,pins:selected,picks:v.picks.slice(),missing,style};
    v.offer = {q,value,pins,valid:fresh => live && pack(season(fresh,Y.cardsAll(fresh),sea,saved)) === pack(data)};
    const menu = (i,x) => select('s'+i, (i+1)+'번', opt('','이름을 넣을 경기를 골라요',!x)+
      pins.filter(p=>!selected.some(a=>a!==x && a.at===p.at)).map(p=>{
        const g = at.get(p.at);
        return opt(p.k,g.date.slice(5).replace('-','.')+' '+g.opp+' · '+p.n+' · '+p.name,x===p);
      }).join(''));
    const swatch = g => {
      const n = g && chosen(g), title = g ? textDay(g)+' '+g.opp+' '+side(g)+' · '+(g.res ? result(g) : '결과 미확인') : '기록 없음';
      const can = g && live && pins.some(p=>p.at===fixture(g));
      return '<button type="button" class="tc-thread tc-'+(g?.res||'gap')+(n?' tc-pin':'')+'" title="'+esc(title)+
        '" aria-label="'+esc(title)+'"'+ (can?' data-tc="thread" data-at="'+esc(fixture(g))+'"':' disabled')+'>'+(g?mark(g):'–')+'</button>';
    };
    const labels = selected.map(x=>{
      const g = at.get(x.at);
      return '<div><span>'+textDay(g)+' · '+esc(g.opp)+' ' + mark(g) + '</span><b>'+esc(x.n)+'</b></div>';
    }).join('');
    return '<div class="tc-layout tc-sewing"><section><div class="tc-cloth tc-'+style+'"><div class="tc-trim"></div>'+
      '<div class="tc-club">'+esc(d.club)+' <b>'+esc(sea)+'</b></div><div class="tc-threads">'+repeat(missing,()=>swatch(null)) +
      rows.map(swatch).join('')+'</div><div class="tc-names">'+labels+'</div><div class="tc-trim"></div></div>'+
      '<div class="tc-legend"><b>'+done.length+'경기 · 승점 '+done.reduce((pts,g)=>pts+points(g),0)+'</b>'+
      ['W','D','L'].map(res=>'<span class="tc-'+res+'">'+done.filter(g=>g.res===res).length+mark({res})+'</span>').join('')+
      (rows.length+missing>done.length ? '<span>– 빈 땀 '+(rows.length+missing-done.length)+'</span>' : '')+'</div>'+
      '<div class="t8-sub">경기일 순서대로 이어져요. 기록이 없는 경기는 비워 둬요.'+
      (live?' 밝은 테두리가 있는 칸을 누르면 선수를 고를 수 있어요.':'')+'</div></section><section class="tc-summary t8-panel">'+
      (seasons.length>1?select('sea','시즌',seasons.map(s=>opt(s,s,s===sea)).join('')):'')+
      (merged.snapshot?select('copy','기록',opt('stored','제작 당시',snapshot)+opt('new','현재 결과',!snapshot)):'')+
      '<div class="t8-title">기억에 남는 세 경기</div>'+
      (live ? '<div class="t8-sub">출전한 선수의 카드에서 이름을 골라요. 다음 경기도 무료로 이어져요.</div>'+
        '<div class="t8-actions">' + [['rib','빗살무늬'],['cross','마름모']].map(([k,label])=>btn(k,label,'aria-pressed="'+(style===k)+'"')).join('')+'</div>'+
        repeat(Math.min(3, new Set(pins.map(p=>p.at)).size),i=>menu(i,selected[i]))+
        (selected.length?checkout(q):'<div class="t8-sub">이름을 한 명 이상 골라 주세요.</div>') :
        '<div class="tc-owned">'+(merged.snapshot?'경기 기록이 바뀌어 두 무늬를 나눠 보여 드려요.':'이 시즌에 간직한 무늬예요.')+'</div>')+'</section></div>';
  }
  function bind(ctx) {
    const {root,v,refresh,say} = ctx;
    root.addEventListener('change',e=>{
      const k = e.target.dataset.tcpick, value = e.target.value;
      if (!k) return;
      if (k === 'team') { delete v.a; delete v.h; delete v.record; }
      if (k === 'sea' || k === 'copy') { delete v.style; delete v.picks; delete v.copy; }
      if (/^s[012]$/.test(k)) { v.picks[+k[1]] = value; v.picks = v.picks.filter(Boolean); }
      else v[k] = value;
      refresh();
    });
    root.addEventListener('click',async e=>{
      const b = e.target.closest('button');
      if (!b || b.disabled) return;
      if (b.dataset.t8buy) {
        b.disabled = true;
        const {q,value,valid} = v.offer, result = await buy(q,value,valid);
        if (root.isConnected) { refresh(); say(result.why); }
        return;
      }
      const id = b.dataset.tc;
      if (id==='card' || id==='report') {
        ctx.close();
        if (X.isOpen()) document.querySelector('#ys2 [data-do="close"]')?.click();
        return;
      }
      if (id==='thread') {
        const all = v.offer.pins, selected = all.find(x=>x.at===b.dataset.at && v.picks.includes(x.k));
        const index = selected ? v.picks.indexOf(selected.k) : Math.min(2,v.picks.length);
        v.picks[index] = selected?.k || all.find(x=>x.at===b.dataset.at)?.k;
        refresh();
        document.querySelector('#t8-stage [data-tcpick=s'+index+']')?.focus();
      } else if (id==='rib' || id==='cross') {
        v.style=id; refresh();
      } else if (id==='away' || id==='home') {
        v.record = v.record===id ? null : id;
        refresh();
        document.querySelector('#t8-stage .tc-record')?.scrollIntoView({block:'nearest'});
      }
    });
  }
  function items({d,s,cards}) {
    if (!s || !d || !d.season || !d.club || !safeDay(d.gameDate) || !career(d)) return [];
    const rows = games(d), available = [];
    if (pairs(d,rows).length) available.push({id:'pair',render:pair,bind});
    if (facts(d,cards,rows.filter(g=>g.res)).some(f=>f.sew.length) || visibleStitches(d).length)
      available.push({id:'stitch',render:stitch,bind});
    return available;
  }
  Y.mods.t8shop = {items,quote,buy,list,checkout};
})();
