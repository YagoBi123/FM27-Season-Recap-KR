/* Two small puzzles. Every board uses observed data and is checked before it reaches the shop. */
(function(Y) {
  'use strict';
  if (!Y || Y.mods.r2puzzle) return;
  Y.esCss('r2puzzleCss','v6-r2puzzle.css');
  const esc = Y.esc, pack = JSON.stringify;
  const text = v => typeof v==='string' ? v.trim().replace(/\s+/g,' ') : '';
  const valid = s => s && !/^(?:-|–|—|\?|미상|불명|없음|알 수 없음|unknown|n\/a|none)$/i.test(s);
  const day = s => typeof s==='string' && /^\d{4}-\d\d-\d\d$/.test(s) &&
    Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s;
  const clock = s => typeof s==='string' && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(s);
  const count = (rows,key) => {
    const m = new Map();
    for (const r of rows) m.set(r[key],(m.get(r[key])||0)+1);
    return m;
  };
  function unique(rows,keys) {
    const totals = keys.map(key=>count(rows,key));
    return rows.filter(r=>keys.every((key,i)=>totals[i].get(r[key])===1));
  }
  function foot(s) {
    const f = text(s).toLowerCase().replace(/[\s-]/g,'');
    if (['왼발','왼쪽','왼발만','left','leftfoot','leftfooted','leftonly','leftfootonly'].includes(f)) return '왼발';
    if (['오른발','오른쪽','오른발만','right','rightfoot','rightfooted','rightonly','rightfootonly'].includes(f)) return '오른발';
    if (['양발','either','eitherfoot','both','bothfeet','twofooted'].includes(f)) return '양발';
    return '';
  }
  function position(s) {
    const p = text(s).toUpperCase();
    if (!valid(p) || !/^[가-힣A-Z][가-힣A-Z (),/·-]{0,19}$/.test(p)) return '';
    return ({'D (C)':'CB','D (L)':'LB','D (R)':'RB'})[p] || p;
  }
  const link = (a,b) => a.foot===b.foot ? a.foot : a.pos===b.pos ? a.pos : '';
  function youthBoards(d,cards) {
    const byClass = new Map(), boards = [];
    const players = d.youth?.players;
    if (!Array.isArray(players)) return boards;
    // Initial age-based classes and approximate "~season" dates cannot identify an intake.
    for (const p of unique(players.filter(p=>p && p.id && p.name),['id','name'])) {
      const name = text(p.name), pos = position(p.pos), f = foot(p.foot), joined = p.track?.joined;
      if (!valid(name) || !pos || !f || p.cohortGuess!==false || !day(joined) || joined>d.gameDate ||
          !p.cohort || p.cohort!==Y.lfSeasonOf(joined) || p.track.cohort!==p.cohort ||
          !Number.isSafeInteger(p.id) || p.id<=0 || p.track.id!==p.id || text(p.track.name)!==name) continue;
      const held = Array.isArray(cards?.list) && cards.list.some(c=>c?.k && c.club===d.club && String(c.id)===String(p.id) && text(c.n)===name);
      if (!byClass.has(p.cohort)) byClass.set(p.cohort,[]);
      byClass.get(p.cohort).push({name,id:p.id,pos,foot:f,held,joined});
    }
    for (const [label,players] of byClass) {
      const seen = new Set(), corners = new Map();
      for (const p of players) corners.set(pack([p.foot,p.pos]),p);
      // A free path changes attributes at its centre. An actual fourth player in the
      // opposite corner proves that a four-player loop is possible before a charge.
      for (const b of players) {
        const left = players.filter(a=>a.foot===b.foot && a.pos!==b.pos);
        const right = players.filter(c=>c.pos===b.pos && c.foot!==b.foot);
        for (const a of left) for (const c of right) {
          const fourth = corners.get(pack([c.foot,a.pos])), base = [a,b,c];
          const extra = fourth ? [...base,fourth] : null;
          const key = (extra || base).map(p=>p.id).sort().join('|');
          if (seen.has(key)) continue;
          seen.add(key);
          boards.push({label,base,extra});
        }
      }
    }
    return boards.sort((a,b)=>Number(!!b.extra)-Number(!!a.extra) || b.label.localeCompare(a.label));
  }

  // "Date" on a normal transfer is not its announcement. The explicit deadline feed
  // is optional and currently absent from FM exports. Never order by fee or arrival date.
  function faxBoards(d) {
    const m = d.market, date = m?.deadlineDay, rows = [];
    if (!day(date) || date>d.gameDate || !Array.isArray(m.announcements)) return null;
    for (const a of m.announcements) {
      if (!a || a.confirmed!==true || a.date!==date || !clock(a.time) ||
          (date===d.gameDate && (!clock(m.asOfTime) || a.time>m.asOfTime)) ||
          !Number.isSafeInteger(a.id) || a.id<=0 || !valid(text(a.player)) || !valid(text(a.club))) continue;
      rows.push({name:text(a.player),id:a.id,club:text(a.club),time:a.time});
    }
    const sorted = unique(rows,['time','id','name']).sort((a,b)=>a.time.localeCompare(b.time));
    const own = sorted.filter(r=>r.club===d.club), others = new Map();
    for (const a of sorted) if (a.club!==d.club) {
      if (!others.has(a.club)) others.set(a.club,[]);
      others.get(a.club).push(a);
    }
    if (!own.length) return null;
    const base = own.length>=3 ? own.slice(0,3) : null;
    let extra = null;
    for (const group of others.values()) {
      const mixed = own.slice(0,2).concat(group.slice(0,3-Math.min(2,own.length)));
      if (mixed.length===3) { extra=mixed.sort((a,b)=>a.time.localeCompare(b.time)); break; }
    }
    if (!base && !extra) return null;
    return {label:date,base,extra};
  }
  function clues(rows) {
    const [early,middle,last] = rows;
    const hints = [
      {label:middle.name+' 발표는 '+early.name+' 발표보다 늦어요.',ok:s=>s.indexOf(middle)>s.indexOf(early)},
      {label:last.name+' 소식이 마지막이에요.',ok:s=>s[2]===last}
    ];
    const orders = [[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
    const possible = orders.map(a=>a.map(i=>rows[i])).filter(s=>hints.every(h=>h.ok(s)));
    return possible.length===1 && possible[0].every((r,i)=>r===rows[i]) ? hints : null;
  }

  const btn = (k,v,t,on) => '<button type="button" class="r2-btn" data-pz-'+k+'="'+v+'"'+
    (on==null?'':' aria-pressed="'+!!on+'"')+'>'+esc(t)+'</button>';
  function setup(ctx,boards,id) {
    const {v} = ctx, youth = id==='youth', paid = ctx.owned(id);
    const board = boards[v.board] || boards[0], {base,extra,label} = board;
    const extended = !!extra && (!base || v.mode==='extra' || (paid && !v.mode));
    const rows = extended ? extra : base;
    const preview = extended && !paid;
    const key = pack([id,label,rows,preview]);
    if (v.key!==key) {
      v.key=key;
      v.order=rows.length===4 ? [0,2,1,3] : youth?[0,2,1]:[2,0,1];
      v.selected=null; v.checked=false; v.complete=false; v.attempt=0;
    }
    const ordered = v.order.map(i=>rows[i]);
    const slots = (i,card) => '<button type="button" class="pz-slot" data-pz-slot="'+i+
      '" aria-pressed="'+(v.selected===i)+'"'+(preview || v.complete?' disabled':'')+'>'+card+'</button>';
    const mode = (!base || !extra || (youth && !paid)) ? '' : '<div class="pz-mode">'+
      btn('mode','base',youth?'기본판':'한 구단',!extended)+btn('mode','extra',youth?'고리판':'두 구단',extended)+'</div>';
    const pay = extra && (youth || extended) ? ctx.pay(id,true,pack([label,extra])) : '';
    return {rows,ordered,extended,paid,preview,slots,mode,label,pay};
  }
  function uniform(i) {
    const k = 'pz-u'+i;
    return '<svg viewBox="0 0 150 130" aria-hidden="true" class="pz-kit"><defs>'+
      '<linearGradient id="'+k+'"><stop stop-color="#260d19"/><stop offset=".25" stop-color="#aa392c"/>'+
      '<stop offset=".5" stop-color="#741e22"/><stop offset=".76" stop-color="#a23325"/><stop offset="1" stop-color="#260d19"/></linearGradient>'+
      '<linearGradient id="'+k+'g" x2="0" y2="1"><stop stop-color="#ffc85f"/><stop offset=".5" stop-color="#d86a0c"/><stop offset="1" stop-color="#ffbc38"/></linearGradient>'+
      '<linearGradient id="'+k+'s"><stop stop-color="#160607" stop-opacity=".8"/><stop offset=".4" stop-color="#160607" stop-opacity="0"/><stop offset="1" stop-color="#160607" stop-opacity=".62"/></linearGradient></defs>'+
      '<path d="M57 9Q75 1 93 9L121 20Q130 24 138 61L115 70 110 54 112 118Q75 128 38 118L40 54 35 70 12 61Q20 24 29 20Z" fill="url(#'+k+')" stroke="#eab088" stroke-width="1.3"/>'+
      '<path d="M51 12L66 9 65 121 48 120ZM84 9L99 12 102 120 85 121ZM14 54L37 63 34 69 13 60ZM136 54L113 63 116 69 137 60Z" fill="url(#'+k+'g)"/>'+
      '<path d="M30 22L40 60 38 117 60 119 45 93 49 65ZM120 22L110 60 112 117 91 119 105 93 101 65Z" fill="url(#'+k+'s)"/>'+
      '<path d="M56 9Q75 2 94 9Q92 19 75 22Q58 19 56 9" fill="#300e18" stroke="#ffb343" stroke-width="3"/>'+
      '<path d="M47 83L69 102 52 80ZM101 65L93 91 105 69ZM40 113Q76 120 110 113" stroke="#fff0b8" fill="none" opacity=".22"/></svg>';
  }
  function youth(ctx,boards) {
    const {v} = ctx, {ordered,extended,slots,mode,label,pay} = setup(ctx,boards,'youth');
    const joins = ordered.map((a,i)=>link(a,ordered[(i+1)%ordered.length]));
    if (!extended) joins.pop();
    const complete = v.complete = joins.every(Boolean);
    const connector = (s,end) => '<span class="pz-join '+(s ? s.includes('발')?'pz-foot':'pz-pos':'pz-open')+(end?' pz-end':'')+'">'+
      '<b>'+esc(s || '?')+'</b></span>';
    const cards = ordered.map((a,i)=>slots(i,
      '<span class="pz-shape"><span class="pz-face"><span class="pz-held">'+(a.held?'선수 카드':'이름표')+'</span>'+uniform(i)+
      '<strong>'+esc(a.name)+'</strong><span class="pz-tags"><b>'+esc(a.pos)+'</b><b>'+a.foot+'</b></span></span></span>')+
      (i<ordered.length-1?connector(joins[i]):'')).join('');
    const status = complete ? (extended?'마지막까지 이어서 고리를 닫았어요.':'세 명을 모두 이었어요!') :
      v.selected!=null?'자리를 바꿀 다른 선수를 골라요.':'두 장을 눌러 자리를 바꿔요.';
    return '<div class="pz-youth"><div class="pz-intro"><span><b>'+esc(label)+' 유스 기수</b>　주발이나 포지션이 같으면 이어요.</span>'+mode+'</div>'+
      '<div class="pz-table'+(extended?' pz-loop':'')+'">'+cards+(extended?connector(joins[3],true):'')+'</div>'+
      '<div class="pz-bottom"><div><strong>'+status+'</strong><div class="r2-sub">'+
      (extended||pay?'고리판은 처음과 끝도 이어요.':'야고비가 입단을 기록한 시즌별로 모았어요.')+'</div></div>'+
      '<div class="pz-actions">'+btn('action','restart','다시 놓기')+(boards.length>1?btn('action','next','다음 조합'):'')+'</div>'+pay+'</div></div>';
  }
  function fax(ctx,b) {
    const {v,d} = ctx, {rows,ordered,extended,preview,slots,mode,label,pay} = setup(ctx,[b],'fax');
    const hints = clues(rows), solved = v.complete = v.checked && hints.every(h=>h.ok(ordered));
    const notes = ordered.map((a,i)=>slots(i,
      '<span class="pz-note'+(a.club===d.club?'':' pz-blue')+'"><span class="pz-clip"></span>'+
      '<svg aria-hidden="true" class="pz-badge" viewBox="0 0 50 58"><path d="M25 3Q36 11 47 9V32Q45 45 25 55Q5 45 3 32V9Q14 11 25 3" fill="currentColor" stroke="#342521" stroke-width="2"/>'+
      '<path d="M13 17H37L25 41Z" fill="none" stroke="#fff3c6" stroke-width="3"/><circle cx="25" cy="22" r="4" fill="#fff3c6"/></svg>'+
      '<span>'+esc(a.club)+'</span><b>'+esc(a.name)+'</b>'+(solved?'<time>'+a.time+'</time>':'<i></i>')+'</span>')).join('');
    const status = solved ? '정답이에요! 쪽지에 실제 발표 시각을 적었어요.' : preview?'두 구단의 쪽지를 한데 섞어요.' :
      v.selected!=null?'바꿀 쪽지를 하나 더 골라요.':v.checked?'아직 순서가 달라요. 단서를 다시 읽어 보세요.':'두 쪽지를 눌러 자리를 바꿔요. 가장 이른 발표를 위에 놓아요.';
    return '<div class="pz-fax"><div class="pz-desk"><span class="pz-pen" aria-hidden="true"></span>'+notes+'</div>'+
      '<div class="r2-panel pz-info"><div class="pz-intro"><b>'+esc(label.replace(/-/g,'.'))+'</b>'+mode+'</div>'+
      '<div class="pz-clue">'+(preview?'단서 예시':'단서')+'</div>'+hints.map(h=>'<div class="r2-title">'+esc(h.label)+'</div>').join('')+
      '<div class="r2-sub">'+status+'</div>'+
      (preview?pay:'<div class="pz-actions">'+btn('action','restart','다시 놓기')+(solved?'':'<button type="button" data-pz-action="check" class="r2-btn r2-primary">순서 확인</button>')+'</div>')+'</div></div>';
  }

  function bind(ctx,boards) {
    const {root,v,refresh}=ctx;
    root.addEventListener('click',e=>{
      const b=e.target.closest('button');
      if (!b || b.disabled) return;
      const {pzMode:mode,pzAction:action,pzSlot:slot}=b.dataset;
      if (slot!=null) {
        const i=+slot, j=v.selected;
        if (j==null) v.selected=i;
        else {
          [v.order[i],v.order[j]]=[v.order[j],v.order[i]];
          v.selected=null; v.checked=false;
        }
      } else if (mode) v.mode=mode;
      else if (action==='check') { v.checked=true; v.selected=null; }
      else if (action==='next') { v.board=((v.board||0)+1)%boards.length; v.key=null; }
      else if (action==='restart') {
        v.selected=null; v.checked=false;
        const alt=++v.attempt%2;
        v.order=v.order.length===4 ? (alt?[1,3,0,2]:[0,2,1,3]) : alt?[1,0,2]:[0,2,1];
      } else return;
      refresh();
    });
  }
  function items(ctx) {
    const {d,cards}=ctx;
    if (!d?.club || !day(d.gameDate)) return [];
    const items=[], boards=youthBoards(d,cards), b=faxBoards(d);
    if (boards.length) items.push({id:'youth',render:c=>youth(c,boards),bind:c=>bind(c,boards)});
    if (b && (!b.base || clues(b.base)) && (!b.extra || clues(b.extra))) items.push({id:'fax',render:c=>fax(c,b),bind:c=>bind(c,[b])});
    return items;
  }
  Y.mods.r2puzzle={items};
})(window.YG);
