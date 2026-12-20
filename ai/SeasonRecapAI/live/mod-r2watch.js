/* A single match-scoped pin. Both the app and the overlay consume the same snapshots. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.r2watch) return;
  const KEY = 'yagobi.r2watch', esc = Y.esc;
  const metrics = {cross:'크로스',shots:'슈팅',keyPasses:'키패스'};
  const clean = s => typeof s === 'string' ? Y.cleanName(s).trim() : '';
  const idOf = p => /^[1-9]\d*$/.test(p?.id) && +p.id <= 4294967295 ? String(p.id) : '';
  const short = p => Y.lastName(p.name) || p.name;
  const out = p => p.red || p.gone || p.off != null;
  const asBool = x => /^true$/i.test(String(x));
  const breakTime = p => /^(HT|half\s*-?\s*time|HalfTimeTeamTalk|FirstHalfEnd|EndOfFirstHalf|전반\s*종료|하프타임)$/i.test(p);
  const minute = t => {
    const m = /^(\d{1,3})(?:\s*\+\s*(\d+))?/.exec(String(t ?? '').trim());
    return m ? +m[1] + +(m[2] || 0) : null;
  };
  const count = (p,k) => {
    const n = k === 'cross' ? p.cross ?? p.x?.CrossAttempts : p[k];
    return Number.isSafeInteger(n) && n >= 0 ? n : null;
  };
  function frame(d) {
    const m = d?.liveMatch?.match;
    if (!m || !d.club || !d.career || !d.season || !m.home || !m.away || m.home === m.away ||
        !/^\d{4}-\d\d-\d\d/.test(m.date) || (m.mineHome ? m.home : m.away) !== d.club ||
        d.archive || d.preview) return null;
    const key = JSON.stringify([d.career,d.club,d.season,m.date,m.home,m.away]);
    const period = (m.period || '').trim(), t = String(m.time || '').trim();
    // Do not mistake a compact HT clock tick with first-half stats for a full read.
    const ht = breakTime(period) && breakTime(m.menPeriod);
    const second = /^(SecondHalf|2nd\s*Half|후반|2H)$/i.test(period);
    const end = m.done || /^(FT|FullTime|경기\s*종료|After.*|PenaltyShootout)$/i.test(period);
    const pre = (/^(PreMatch|BeforeKickOff|PreGame|NotStarted|경기\s*전)$/i.test(period) ||
      /^(KickOff|FirstHalf|킥오프)$/i.test(period) && /^(0?0(:00)?|[-−]\d{1,2}:[0-5]\d)$/.test(t)) &&
      !asBool(m.playing) && !+m.hs && !+m.as &&
      !m.hInc?.length && !m.aInc?.length;
    const men = (m.mineHome ? m.hMen : m.aMen) || [], incidents = (m.mineHome ? m.hInc : m.aInc) || [];
    const seen = new Set(), dup = new Set();
    for (const p of men) {
      const id = idOf(p);
      if (seen.has(id)) dup.add(id);
      seen.add(id);
    }
    const byId = new Map();
    for (const p of men) if (idOf(p) && clean(p.name) && !dup.has(idOf(p))) byId.set(idOf(p),p);
    return {key,m,men,incidents,byId,pre,ht,second,end,usable:m.live && !end && !asBool(m.replay)};
  }
  function read(f) {
    try {
      const r = JSON.parse(localStorage.getItem(KEY));
      if (r && r.key === f?.key && ['relay','half'].includes(r.mode) && Array.isArray(r.line) && r.line.length) return r;
    } catch (_) { /* no stored pin */ }
    return null;
  }
  function save(r) {
    try {
      if (r) localStorage.setItem(KEY,JSON.stringify(r));
      else localStorage.removeItem(KEY);
      return true;
    } catch (_) { return false; }
  }
  const person = p => ({id:idOf(p),name:clean(p.name),no:p.no});
  const same = (p,a) => p && clean(p.name) === a.name;
  // The incident carries two names, never a guaranteed order. Direction comes from
  // the tracked outgoing ID. A timestamp, formation slot or lone new face cannot pair them.
  function partner(f,r,a) {
    const {men,incidents,byId,m} = f, next = new Set();
    const unique = n => men.filter(p => clean(p?.name) === n).length === 1;
    if (!unique(a.name)) return null;
    for (const e of incidents) {
      if (!e || !/^(sub|substitution|substitute|교체|선수\s*교체)$/i.test(e.type) || e.void || e.cancelled) continue;
      const b = clean(e.p), c = clean(e.p2);
      if (b !== a.name && c !== a.name) continue;
      const n = b === a.name ? c : b;
      if (!n || !unique(n)) return null;
      const p = men.find(x => clean(x.name) === n), id = idOf(p);
      if (!byId.has(id) || n === a.name) return null;
      if (r.line.length > 1 && r.line[r.line.length-2].id === id) continue;
      if (r.starters.includes(id) || r.line.some(x => x.id === id)) return null;
      if (m.cs != null && e.slice != null && +e.slice > +m.cs) return null;
      if (minute(e.time) != null && minute(m.time) != null && minute(e.time) > minute(m.time)+1) return null;
      next.add(id);
    }
    return next.size === 1 ? byId.get([...next][0]) : null;
  }
  function follow(f,r) {
    let changed = false;
    for (;;) {
      const a = r.line[r.line.length-1], p = f.byId.get(a.id);
      if (!same(p,a) || p.red) return '';
      if (!out(p)) break;
      const b = partner(f,r,a);
      if (!b) return '';
      r.line.push(person(b)); changed = true;
    }
    if (changed && !save(r)) return '';
    return '관전 카드 · ' + r.line.slice(-2).map(short).join(' → ');
  }
  function compare(f,r) {
    if (!(f.ht || f.second) || !Object.prototype.hasOwnProperty.call(metrics,r.metric) || r.line.length !== 2) return '';
    if (f.ht && r.started) { save(null); return ''; }
    let changed = false;
    for (const a of r.line) {
      if (a.off) continue;
      const p = f.byId.get(a.id);
      if (!same(p,a)) return '';
      const n = count(p,r.metric);
      if (n == null) return '';
      if (n < a.last) { save(null); return ''; }
      if (n !== a.last) {
        a.last = n;
        if (f.ht) a.base = n;
        changed = true;
      }
      if (out(p)) { a.off = true; changed = true; }
    }
    if (f.second && !r.started) { r.started = true; changed = true; }
    if (changed && !save(r)) return '';
    return '후반 ' + metrics[r.metric] + ' · ' +
      r.line.map(a => short(a)+' '+(a.last-a.base)+(a.off?' (종료)':'')).join(' / ');
  }
  function tick(d) {
    try {
      if (!localStorage.getItem(KEY)) return '';
      const f = frame(d), r = read(f);
      if (!r) return '';
      if (f.end) { save(null); return ''; }
      if (!f.usable || !f.byId.size) return '';
      return r.mode === 'relay' ? follow(f,r) : compare(f,r);
    } catch (_) { return ''; }
  }
  function options(d,cards) {
    const f = frame(d);
    if (!f?.usable) return null;
    const r = read(f);
    const album = new Map();
    for (const c of cards?.list || []) {
      if (!c?.k || c.sea !== d.season || c.club !== d.club || !idOf(c) || !clean(c.n)) continue;
      const p = f.byId.get(idOf(c));
      if (p && !out(p) && clean(p.name) === clean(c.n) && (!album.has(idOf(c)) || c.t === 'base')) album.set(idOf(c),p);
    }
    const players = [...album.values()].sort((a,b) => (a.no || 100)-(b.no || 100));
    const starters = f.pre && f.men.length === 11 && f.byId.size === 11 && f.men.every(p=>!out(p) && !p.on);
    const relay = starters ? players.filter(p=>f.men.filter(x=>clean(x.name)===clean(p.name)).length===1) : [];
    const half = {};
    if (f.ht) for (const k of Object.keys(metrics)) {
      const list = players.filter(p=>count(p,k)!=null);
      if (list.length >= 2) half[k] = list;
    }
    return {f,r,relay,half};
  }

  function shirt(p,i) {
    const no = Number.isInteger(p.no) && p.no > 0 && p.no <= 999 ? p.no : '•', id = 'r2shirt'+i;
    return '<svg aria-hidden="true" viewBox="0 0 208 178"><defs><linearGradient id="'+id+'" x2="95%" y2="20%">'+
      '<stop stop-color="#000" stop-opacity=".65"/><stop offset=".16" stop-color="white" stop-opacity=".24"/>'+
      '<stop offset=".24" stop-color="black" stop-opacity=".48"/><stop offset=".33" stop-color="white" stop-opacity=".1"/>'+
      '<stop offset=".7" stop-color="black" stop-opacity=".04"/><stop offset=".78" stop-color="black" stop-opacity=".48"/>'+
      '<stop offset=".86" stop-color="white" stop-opacity=".2"/><stop offset="1" stop-color="black" stop-opacity=".55"/></linearGradient>'+
      '<path id="'+id+'P" d="M81 10Q104 17 127 10L172 28L201 76L164 95L156 84L159 164Q104 172 49 164L52 84L44 95L7 76L36 28Z"/></defs>'+
      '<use href="#'+id+'P" fill="var(--r2w-club)" stroke="#fff9" stroke-width="1.6"/>'+
      '<path d="M58 21L76 13L77 165L57 164ZM94 14H114V167H94ZM132 13L150 21L151 164L131 165ZM11 70L47 89L44 95L7 76ZM197 70L161 89L164 95L201 76Z" fill="#ffad2b"/>'+
      '<path d="M81 10Q104 17 127 10Q104 41 81 10Z" fill="#38111f" stroke="#ffc36b" stroke-width="3"/>'+
      '<path d="M37 30Q55 41 52 84M171 30Q153 41 156 84M50 158Q104 166 158 158" stroke="#0005" stroke-width="2" fill="none"/>'+
      '<use href="#'+id+'P" fill="url(#'+id+')"/><text x="104" y="118" text-anchor="middle" font-family="Arial,sans-serif" font-size="'+
      (no>99?52:no>9?74:88)+'" fill="#fff" font-weight="900" stroke="#1c1019" stroke-width="6" paint-order="stroke">'+no+'</text></svg>';
  }
  function card(p,i,cap) {
    return '<div class="r2w-card"><div>'+shirt(p,i)+'<b title="'+esc(p.name)+'">'+esc(p.name)+'</b><span>'+esc(cap)+'</span></div></div>';
  }
  const button = (k,txt,on) => '<button type="button" class="r2-btn" data-r2wm="'+k+'" aria-pressed="'+on+'">'+esc(txt)+'</button>';
  function layout(d,f,r,body,caption,action) {
    const color = /^#[0-9a-f]{6}$/i.test(d.color) ? d.color : '#792333';
    return '<div class="r2w" style="--r2w-club:'+color+'"><div class="r2w-columns">'+body+'</div>'+
      '<footer><span class="r2-sub">'+esc(caption)+'</span><button type="button" class="r2-btn r2-primary" data-r2w-action="'+
      action+'">'+(action==='stop'?'관전 종료':r && r.mode!==action?'관전 전환':'관전 시작')+'</button></footer></div>';
  }
  const label = f => esc(f.m.home)+' <b>'+esc(f.m.hs ?? '–')+' – '+esc(f.m.as ?? '–')+'</b> '+esc(f.m.away);
  function render(ctx,o,mode) {
    Y.esCss('r2watchCss','v6-r2watch.css');
    const {d,v} = ctx, {f,r,relay,half} = o;
    const active = r?.mode === mode, which = mode === 'relay';
    const head = '<div class="r2w-fixture">'+label(f)+'</div>';
    if (active && !(which ? relay.length : f.ht && Object.keys(half).length)) {
      const status = tick(d);
      const list = r.line.slice(-2);
      const cards = list.map((p,i)=>card(p,i,which?(i===list.length-1?'관전 카드':'교체 전'):'전반 '+metrics[r.metric]+' '+p.base+'회')).join('');
      return layout(d,f,r,'<section class="r2w-cards">'+cards+'</section><div class="r2-panel r2w-detail">'+head+
        '<h3 class="r2-title">'+esc(status || '경기 기록을 확인하고 있어요.')+'</h3><p class="r2-sub">'+
        (which ? r.line.map(p=>esc(p.name)).join(' → ') : '전반 종료 때의 기록을 뺀 후반 기록이에요.')+'</p></div>',
        '관전을 마치면 경기 화면의 한 줄도 사라져요.','stop');
    }
    const ending = r && r.mode!==mode ? '지금 보고 있는 관전 카드는 이 선택으로 바뀌어요.' : '';
    if (which) {
      const p = relay.find(x=>idOf(x)===(v.player || r?.line[0].id)) || relay[0];
      v.player = idOf(p);
      const menu = relay.map(x=>'<button type="button" data-r2wp="'+idOf(x)+'" aria-pressed="'+(p===x)+'" title="'+esc(x.name)+'"><b>'+
        (Number.isInteger(x.no)?x.no:'–')+'</b><span>'+esc(short(x))+'</span></button>').join('');
      const body = '<section class="r2w-pitch"><div class="r2w-cards">'+card(p,1,'선발 · 관전 카드')+'</div></section>'+
        '<section class="r2-panel r2w-detail">'+head+'<h3 class="r2-title">어느 선수부터 볼까요?</h3>'+
        '<div class="r2w-men">'+menu+'</div><div class="r2-sub">선수가 나가면 교체로 들어온 선수를 따라가요.</div></section>';
      return layout(d,f,r,body,ending || '교체 짝이 확인되지 않으면 핀이 멈춰요.',active && r.line[0].id===v.player?'stop':'relay');
    }
    const k = v.metric = half[v.metric] ? v.metric : active && half[r.metric] ? r.metric : Object.keys(half)[0], list = half[k];
    const a = list.find(x=>idOf(x)===(v.a || (active && r.line[0].id))) || list[0];
    const b = list.find(x=>x!==a && idOf(x)===(v.b || (active && r.line[1].id))) || list.find(x=>x!==a);
    v.a = idOf(a); v.b = idOf(b);
    const cards = [a,b].map((p,i)=>card(p,i,'전반 '+metrics[k]+' '+count(p,k)+'회')).join('');
    const rows = [a,b].map((p,i)=>'<div class="r2w-row"><select class="r2-select" data-r2ws="'+(i?'b':'a')+'" aria-label="'+
      (i?'두 번째':'첫 번째')+' 선수">'+list.filter(x=>x===p || (x!==a && x!==b)).map(x=>'<option value="'+idOf(x)+'"'+
      (x===p?' selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select><strong>0회</strong></div>').join('');
    const body = '<section class="r2w-cards">'+cards+'</section><section class="r2-panel r2w-detail">'+head+
      '<h3 class="r2-title">어떤 기록을 볼까요?</h3><div class="r2w-metrics">'+Object.keys(half).map(x=>button(x,metrics[x],k===x)).join('')+
      '</div><h4>후반 시작</h4>'+rows+'</section>';
    return layout(d,f,r,body,ending || '전반 기록은 그대로 남아요. 교체된 선수의 기록은 그때 멈춰요.',
      active && r.metric===k && r.line[0].id===v.a && r.line[1].id===v.b ? 'stop' : 'half');
  }
  function bind({v,root,refresh,say},o) {
    root.querySelectorAll('[data-r2wp]').forEach(b=>b.addEventListener('click',()=>{v.player=b.dataset.r2wp;refresh();}));
    root.querySelectorAll('[data-r2wm]').forEach(b=>b.addEventListener('click',()=>{v.metric=b.dataset.r2wm;refresh();}));
    root.querySelectorAll('[data-r2ws]').forEach(b=>b.addEventListener('change',()=>{v[b.dataset.r2ws]=b.value;refresh();}));
    root.querySelector('[data-r2w-action]').addEventListener('click',e=>{
      const mode = e.currentTarget.dataset.r2wAction, d = Y.state.data;
      const fresh = options(d,Y.cardsAll(d)), key = o.f.key, metric = v.metric;
      const stale = () => { refresh(); say('경기 기록이 바뀌었어요. 다시 골라 주세요.'); };
      if (!fresh || fresh.f.key!==key || fresh.r?.mode!==o.r?.mode) return stale();
      let r = null;
      if (mode==='relay') {
        const p = fresh.relay.find(x=>idOf(x)===v.player);
        if (!p) return stale();
        r = {key,mode,line:[person(p)],starters:[...fresh.f.byId.keys()]};
      } else if (mode==='half') {
        const line = [v.a,v.b].map(id=>fresh.half[metric]?.find(x=>idOf(x)===id));
        if (v.a===v.b || !line.every(p=>p && count(p,metric)===count(o.f.byId.get(idOf(p)),metric))) return stale();
        r = {key,mode,metric,line:line.map(p=>({...person(p),base:count(p,metric),last:count(p,metric)}))};
      }
      if (!save(r)) { say('관전 카드를 저장하지 못했어요.'); return; }
      window.dispatchEvent(new Event('r2watchchange'));
      refresh(); say(r?'경기 화면에서 한 줄로 볼 수 있어요.':'관전을 마쳤어요.');
    });
  }
  function items({d,cards}) {
    const o = options(d,cards);
    if (!o) return [];
    const ids = [];
    if (o.relay.length || o.r?.mode==='relay') ids.push('relay');
    if (Object.keys(o.half).length || o.r?.mode==='half') ids.push('half');
    return ids.map(id=>({id,render:ctx=>render(ctx,o,id),bind:ctx=>bind(ctx,o)}));
  }
  Y.mods.r2watch = {items,tick};
})(window.YG);
