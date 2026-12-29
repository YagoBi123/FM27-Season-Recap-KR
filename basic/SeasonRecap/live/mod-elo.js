/* 리그 힘 곡선. Reuse only the league tables already read by 데이터 랩 or 시즌 결산.
   The fifth column is an index into this response, never a club ID or a table position. */
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || Y.mods.elo) return;
  const BASE = 1500, HOME = 60, K = 24;
  const esc = x => Y.esc(String(x ?? ''));
  const int = n => Number.isSafeInteger(n) && n >= 0;
  const normDay = x => +String(x ?? '').slice(0,10).replace(/-/g,'');
  const signed = n => (n > 0 ? '+' : '') + n;
  const keyOf = (n,id) => int(id) && id ? 'i'+id : 'n'+n;
  function validDay(n) {
    if (!int(n) || n < 10000101 || n > 99991231) return false;
    const y=Math.floor(n/10000), m=Math.floor(n/100)%100, d=n%100;
    return m>0 && m<=12 && d>0 && d<=new Date(Date.UTC(y,m,0)).getUTCDate();
  }

  function swing(home, away, gf, ga) {
    const score = gf === ga ? .5 : gf > ga ? 1 : 0;
    const margin = 1 + .08 * Math.min(3, Math.max(0, Math.abs(gf-ga)-1));
    return K * margin * (score - 1 / (1 + Math.pow(10, (away-home-HOME)/400)));
  }

  function model(d, raw) {
    const day = normDay(d.gameDate), table = (d.table || []).filter(Boolean), owner = table.find(t => t.mine);
    const missing = { status: owner && int(owner.played) && owner.played < 5 ? 'early' : 'empty' };
    if (!Array.isArray(raw) || !raw.length || !day || !d.club) return missing;
    if (raw.some(r => !Array.isArray(r) || !r[0] || !Array.isArray(r[3]))) return {status:'empty'};
    if (raw.some(r => r[3].some(g => Array.isArray(g) && g.length === 4)) &&
        !raw.some(r => r[3].some(g => Array.isArray(g) && g.length >= 5))) return {status:'old'};
    const sides = raw.map(([name,id,mine],i) => {
      const t = table.find(x => x.team === name || id != null && x.logo === id);
      return { i, name, key: keyOf(name,id), mine: mine === 1, table: t, trail: [BASE], score: BASE, last: 0 };
    });
    const ours = sides.find(t => t.mine);
    if (!ours || sides.filter(t => t.mine).length !== 1 || new Set(sides.map(t => t.key)).size !== sides.length ||
        ours.name !== d.club && (!owner || ours.table !== owner) || ours.table && !ours.table.mine) return {status:'empty'};

    // The home and away rows describe the same match. A single valid side suffices.
    // A contradictory score discards that fixture rather than privileging the first row.
    const games = new Map(), invalid = new Set();
    let incomplete = false;
    for (let i=0; i<raw.length; i++) for (const g of raw[i][3]) {
      if (!Array.isArray(g)) { incomplete = true; continue; }
      const [date,home,scored,lost,j] = g;
      if (!int(j) || j === i || j >= sides.length || !validDay(date) || date > day ||
          (home !== 0 && home !== 1) || !int(scored) || !int(lost)) { incomplete = true; continue; }
      const h = home ? i : j, a = home ? j : i, gf = home ? scored : lost, ga = home ? lost : scored;
      const k = date + '|' + h + '|' + a, old = games.get(k);
      if (old && (old.gf !== gf || old.ga !== ga)) { invalid.add(k); incomplete = true; }
      if (!old) games.set(k, {date,h,a,gf,ga});
    }
    for (const k of invalid) games.delete(k);
    const sorted = [...games.values()].sort((a,b) => a.date-b.date || a.h-b.h || a.a-b.a);
    for (const g of sorted) {
      const h = sides[g.h], a = sides[g.a], delta = swing(h.score,a.score,g.gf,g.ga);
      h.score += delta; a.score -= delta;
      h.trail.push(h.score); a.trail.push(a.score);
      h.last = a.last = g;
    }
    const n = ours.trail.length-1;
    if (n < 5) return {status: owner?.played >= 5 ? 'unknown' : 'early', n};
    const ranking = sides.filter(t => t.last).sort((a,b) => b.score-a.score || a.i-b.i);
    const top = ranking[0], bottom = ranking.at(-1);
    const complete = !incomplete && sides.length === table.length && new Set(sides.map(t => t.table)).size === table.length && sides.every(t =>
      t.table?.played === t.trail.length-1 && t.table.played === raw[t.i][3].length);
    return {status:'ready', sides, ours, top, low:bottom.score < BASE ? bottom : null, ranking,
      count: sorted.length, day: sorted.at(-1).date, first: sorted[0].date, complete,
      rounds: Math.max(...sides.map(t => t.trail.length-1)), season:String(d.season || '')};
  }

  // Finished, complete league seasons only. Store rounded changes, never fixtures.
  // K and the capped margin keep each change within 30 points, so one printable character is enough.
  const pack = trail => trail.slice(1).map((v,i) => String.fromCharCode(65+Math.round(v)-Math.round(trail[i]))).join('');
  function unpack(str) {
    const a = [BASE];
    if (typeof str !== 'string' || !str || str.length > 200) return null;
    for (let i=0; i<str.length; i++) {
      const delta = str.charCodeAt(i)-65;
      if (Math.abs(delta)>30) return null;
      a.push(a.at(-1)+delta);
    }
    return a;
  }
  let archiveKey = '', saved = [], current;
  function history(d, m, finished) {
    if (!Y.careerKey || !Y.loadJson || !d.career || !d.club || !d.division || !d.season) return [];
    const key = Y.careerKey(d,'elo') + '.' + JSON.stringify([d.careerRaw || d.career, d.club, d.division]);
    if (key !== archiveKey) {
      archiveKey = key;
      try { const rows = Y.loadJson(key,[]); saved = Array.isArray(rows) ? rows : []; } catch (_) { saved = []; }
    }
    if (finished && m.complete && Y.saveJson) {
      const row = {s:m.season, d:m.day, p:m.sides.map(t => [t.key, t.name, t.mine?1:0, pack(t.trail)])};
      const same = saved.find(e => e?.s === row.s);
      if ((!same || same.d <= row.d) && JSON.stringify(same) !== JSON.stringify(row)) {
        const next = saved.filter(e => e && e.s !== row.s).concat(row);
        try { if (Y.saveJson(key,next) !== false) saved = next; } catch (_) {}
      }
    }
    const out = [];
    for (const r of saved) {
      if (!r || r.s === m.season || !int(r.d) || r.d >= m.first || !Array.isArray(r.p) || r.p.length < 2) continue;
      if (r.p.some(p => !Array.isArray(p) || typeof p[0] !== 'string' || typeof p[1] !== 'string')) continue;
      const sides = r.p.map(([key,name,mine,s]) => ({ key, name, mine:mine===1, trail:unpack(s) }));
      if (sides.some(t=>!t.trail) || sides.filter(t=>t.mine).length!==1) continue;
      out.push({season:r.s, day:r.d, sides, rounds:Math.max(...sides.map(t=>t.trail.length-1))});
    }
    return out.sort((a,b) => a.day-b.day);
  }
  window.addEventListener?.('storage',e => { if (!e.key || e.key === archiveKey) { archiveKey=''; current=null; } });

  function role(m,t,picked) {
    if (t.mine) return 'mine';
    if (t.key === m.top.key) return 'top';
    if (t.key === m.low?.key) return 'low';
    return t.key === picked ? 'pick' : 'mute';
  }
  function plot(s, chosen) {
    const m=s.m, tracks=s.full ? [...s.past,m] : [m], slots=tracks.length;
    const bound = Math.max(50, Math.ceil(Math.max(...tracks.map(g =>
      Math.max(...g.sides.map(t=>Math.max(...t.trail.map(v=>Math.abs(v-BASE)))))))/50)*50);
    const y = v => 50 - 47*(v-BASE)/bound;
    const legend = [];
    let lines = '', ticks = '';
    tracks.forEach((season,i) => {
      const start = 100*i/slots, length=100/slots;
      const x = n => start + n*length/season.rounds;
      const tick = (p,t) => `<i class="el-vert" style="left:${p}%"></i><span class="el-x" style="left:${p}%">${esc(t)}</span>`;
      if (slots===1) {
        const step = season.rounds <= 10 ? 2 : season.rounds <= 24 ? 5 : 10;
        ticks += tick(0,'시작');
        for(let j=step; j<=season.rounds-step*.38; j+=step) ticks += tick(x(j),j+'경기');
        ticks += tick(100,season.rounds+'경기');
      } else {
        ticks += `<i class="el-vert" style="left:${start}%"></i><span class="el-x" style="left:${start + length/2}%">${esc(season.season)}</span>`;
      }
      const items = [];
      for (const t of season.sides) {
        if (t.trail.length < 2) continue;
        const active = t.key===chosen.key, r=role(m,t,chosen.key), highlight = r!=='mute';
        const pos = t.trail.map((v,n) => (x(n)*10).toFixed(2)+','+(y(v)*4).toFixed(2)).join(' ');
        const linked = m.sides.find(q=>q.key===t.key && q.last);
        const path = `<polyline class="el-${r}${active?' el-active':''}" points="${pos}" vector-effect="non-scaling-stroke"
          ${linked ? 'data-el-team="'+ linked.i +'"' : ''}><title>${esc(t.name)} · ${esc(season.season)} · ${Math.round(t.trail.at(-1))}점</title></polyline>`;
        items.push([active?2:highlight?1:0,path]);
        if (season===m && highlight) legend.push({ t,r,x:x(t.trail.length-1),y:y(t.score) });
      }
      lines += items.sort((a,b)=>a[0]-b[0]).map(a=>a[1]).join('');
    });
    // Stagger the endpoint labels when several clubs finish close together.
    legend.sort((a,b)=>a.y-b.y);
    let last = -9;
    for(const r of legend) last=r.label=Math.max(last+9,r.y);
    last = 109;
    for(const r of legend.slice().reverse()) last=r.label=Math.min(last-9,r.label);
    const labels = legend.map(({t,r,x,y,label})=>`<i class="el-end el-${r}" style="left:${x}%;top:${y}%"></i>
      <button type="button" class="el-tag el-${r}" style="top:${label}%" title="${esc(t.name)} · ${Math.round(t.score)}점" data-el-team="${t.i}">${esc(t.name)}</button>`).join('');
    const axis = [-1,-.5,0,.5,1].map(p=>`<div class="el-hor${p===0?' el-zero':''}" style="top:${y(BASE+p*bound)}%"><span>${BASE+p*bound}</span></div>`).join('');
    return `<div class="el-scroll"><div class="el-width" style="min-width:${Math.max(530,slots*205)}px"><div class="el-plot">
      ${axis}${ticks}<svg role="img" aria-label="팀별 리그 경기 수에 따른 힘 점수" viewBox="0 0 1000 400" preserveAspectRatio="none">${lines}</svg>${labels}
      </div></div></div>`;
  }
  function card(s) {
    const m=s.m, p=m.sides[s.i] || m.ours, total=p.trail.length-1;
    const recent = Math.min(8,total), delta = Math.round(p.score)-Math.round(p.trail[total-recent]);
    const who = role(m,p,p.key), g=p.last, home=g.h===p.i, opponent=m.sides[home?g.a:g.h];
    const option = t => `<option value="${t.i}"${t===p?' selected':''}>${esc(t.name)}</option>`;
    const teams = m.ranking.map((t,j) => {
      const r = role(m,t,p.key), n=Math.round(t.score);
      return `<button type="button" class="el-rank el-${r}" data-el-team="${t.i}" aria-pressed="${t===p}">
        <span>${j+1}</span><b title="${esc(t.name)}">${esc(t.name)}</b><span>${t.table?.pos>0 ? esc(t.table.pos)+'위' : ''}</span><strong>${n}</strong></button>`;
    }).join('');
    const label = (kind, t, r) => !t ? '' : `<button type="button" class="el-key el-${r}" data-el-team="${t.i}">
      <i></i>${kind} <b>${esc(t.name)}</b></button>`;
    const scope = s.past.length ? `<div class="el-seg">
      <button type="button" data-el-scope="season" aria-pressed="${!s.full}">이번 시즌</button>
      <button type="button" data-el-scope="career" aria-pressed="${s.full}">커리어 전체</button></div>` :
      `<span class="el-season">${esc(m.season)}</span>`;
    const list = `<aside class="el-board"><h4>지금 가장 센 팀</h4><div class="el-rank el-caps"><span></span><span>구단</span><span>순위표</span><span>힘 점수</span></div>
      <div class="el-rows">${teams}</div></aside>`;
    return `<div class="el-cap"><h3>리그 힘 곡선</h3>${scope}<label>팀 고르기<select data-el-select>${m.ranking.map(option).join('')}</select></label></div>
      <div class="el-body"><div class="el-chart">
      <div class="el-keys">${label('우리 팀',m.ours,'mine')}${m.top!==m.ours ? label('가장 센 팀',m.top,'top') : ''}
      ${m.low!==m.ours ? label('시작보다 가장 내려간 팀',m.low,'low') : ''}</div>
      ${plot(s,p)}</div>${list}</div>
      <div class="el-info el-${who}" aria-live="polite">
        <b>${esc(p.name)}</b><strong>${Math.round(p.score)}점</strong>
        <span>최근 ${recent}경기 <b>${signed(delta)}점</b></span>
        <span>${String(g.date).slice(4,6)}.${String(g.date).slice(6)} · ${home?'홈':'원정'} · ${esc(opponent.name)}전 ${home?g.gf:g.ga} - ${home?g.ga:g.gf}</span>
      </div>
      <p>파워 랭킹은 승점과 최근 5경기, 득실을 봐요. 힘 점수는 만난 상대와 홈 이점, 골 차를 반영해요.</p>
      <p>${s.full ? '보관한 '+(s.past.length+1)+'시즌을 이어 봐요. 매 시즌 1,500점에서 다시 시작해요.' : '모두 1,500점에서 출발해요. 가로축은 팀마다 치른 경기 수예요.'} ${m.count}경기를 셌어요.${m.complete?'':' 상대와 점수가 온전한 경기만 썼어요.'}</p>`;
  }
  function panel(d, teams, finished) {
    css();
    const sig = JSON.stringify([d.careerRaw,d.career,d.club,d.division,d.season,d.gameDate,
      (d.table||[]).map(t => [t?.team,t?.pos,t?.played]),!!finished]);
    if (!current || current.sig!==sig || current.raw!==teams) {
      const m=model(d,teams);
      current={sig,raw:teams,m,full:false,i:m.ours?.i,past:m.status==='ready'?history(d,m,finished):[]};
    }
    const status = current.m.status;
    const text = status==='old' ? '새 버전의 플러그인이 필요해요' :
      status==='early' ? '아직 일러요. 우리 팀이 리그 5경기를 마치면 볼 수 있어요.' :
      status==='unknown' ? '상대와 점수를 확인할 수 있는 우리 경기가 5번은 필요해요.' :
      '우리 팀에서 리그 전체 카드를 열어 주세요. 거기에 모인 경기 기록을 함께 써요.';
    return '<section class="el-outer"><div class="el-shell">' + (status==='ready' ? card(current) :
      '<div class="el-wait">'+(status==='old'?'':'<h3>리그 힘 곡선</h3>')+'<p>'+text+'</p>'+
      (status==='empty'?'<button type="button" class="ghost" data-labelo="teams">우리 팀에서 리그 전체 열기</button>':'')+'</div>') +
      '</div></section>';
  }
  function action(e) {
    const btn=e.target.closest?.(e.type==='change'?'[data-el-select]':'[data-el-team],[data-el-scope]');
    const box=btn?.closest('.el-shell'), s=current;
    if (!box || s?.m.status!=='ready') return;
    const scroll = box.querySelector('.el-rows')?.scrollTop || 0;
    const x = box.querySelector('.el-scroll')?.scrollLeft || 0;
    const scope=btn.dataset.elScope, select=e.type==='change';
    if (scope) s.full=scope==='career' && !!s.past.length;
    else {
      const i=Number(select ? btn.value : btn.dataset.elTeam);
      if (!s.m.sides[i]?.last) return;
      s.i=i;
    }
    const focus=scope?'[data-el-scope="'+scope+'"]':select?'[data-el-select]':'.el-rank[data-el-team="'+s.i+'"]';
    box.innerHTML=card(s);
    const list=box.querySelector('.el-rows'), chart=box.querySelector('.el-scroll');
    list.scrollTop=scroll;
    chart.scrollLeft=scope ? chart.scrollWidth : x;
    const active=box.querySelector(focus);
    if (active) {
      if (!scope && !select && (active.offsetTop < list.scrollTop || active.offsetTop+active.offsetHeight > list.scrollTop+list.clientHeight))
        list.scrollTop = active.offsetTop-list.clientHeight/2;
      active.focus({preventScroll:true});
    }
  }
  document.addEventListener('click',action);
  document.addEventListener('change',action);

  function css() {
    if (document.getElementById('el-style')) return;
    const st=document.createElement('style'); st.id='el-style';
    st.textContent=`
.el-outer{container-type:inline-size;min-width:0;margin:12px 0;color:var(--ink);font-size:15px;line-height:1.45;font-variant-numeric:tabular-nums;--gray:color-mix(in srgb,var(--muted) 82%,var(--ink));--base:var(--panel);--rad:var(--r,12px);--gold:#f4bd4d;--blue:#79b9ec;--red:#ed7d6b}
[data-uiskin=pixel-town] .el-outer{--gold:#ffda69;--blue:#66cadd;--red:#f08a9f;--rad:3px}
[data-theme=light] .el-outer{--gold:#966000;--blue:#185e9f;--red:#b32c28}
.el-shell{border:1px solid var(--line);border-radius:var(--rad);background:var(--base);padding:20px 24px}
.el-shell .el-mine{--line-color:var(--gold)}.el-shell .el-top{--line-color:var(--blue)}.el-shell .el-low{--line-color:var(--red)}.el-shell .el-pick{--line-color:var(--ink)}.el-shell .el-mute{--line-color:var(--muted)}
.el-shell :is(h3,h4,p){margin:0;color:var(--ink);overflow-wrap:anywhere}.el-shell h3{font-size:23px;font-weight:850}.el-shell h4{font-size:17px}
.el-shell p{font-size:14px;color:var(--gray);margin-top:8px}
.el-shell button,.el-shell select{display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer;border:none;background:transparent;font:inherit;color:inherit;margin:0;padding:0;white-space:nowrap}
.el-shell :is(select,button):focus-visible{outline:2px solid var(--acc);outline-offset:-2px}
.el-shell :is(.el-cap,.el-seg,.el-cap label,.el-keys,.el-info){display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.el-cap{padding-bottom:15px;border-bottom:1px solid var(--line)}.el-cap label{margin-left:auto;font-size:14px;color:var(--gray)}
.el-cap select,.el-shell .el-wait button{background:var(--soft);border:1px solid var(--line);border-radius:calc(var(--rad)*.7);color:var(--ink);padding:7px 12px;max-width:224px;font-size:14px}
.el-shell .el-seg,.el-shell .el-season{font-size:14px;border-radius:var(--rad);background:var(--soft);gap:3px;padding:3px}
.el-shell .el-season{padding:4px 11px;color:var(--gray)}.el-seg button{padding:5px 14px;font-weight:650;border-radius:calc(var(--rad)*.75);font-size:14px}
.el-seg button[aria-pressed=true]{background:var(--acc);color:var(--on-acc)}
.el-body{display:grid;gap:24px;grid-template-columns:minmax(0,1fr) minmax(290px,25%);padding:18px 0}
.el-shell .el-chart{min-width:0}.el-shell .el-keys{font-size:13px;gap:8px 21px;color:var(--gray)}
.el-keys .el-key b{font-size:14px;color:var(--ink)}.el-key i{width:14px;height:4px;border-radius:3px;background:var(--line-color)}
.el-shell .el-scroll{overflow-x:auto;scrollbar-width:thin}.el-width{padding:14px 145px 38px 51px}
.el-plot{position:relative;height:clamp(306px,29cqw,425px)}.el-plot svg{display:block;position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.el-plot polyline{stroke:var(--line-color);stroke-linejoin:round;stroke-linecap:round;fill:none;stroke-width:3.2;pointer-events:stroke}
.el-plot polyline.el-mute{stroke-width:1.45;opacity:.35}.el-plot polyline.el-active{stroke-width:4.2}
.el-plot polyline[data-el-team]{cursor:pointer}.el-plot polyline[data-el-team]:hover{opacity:1;stroke-width:4.5}
.el-plot :is(.el-hor,.el-vert,.el-x,.el-end,.el-tag,.el-hor span){position:absolute}
.el-vert{height:100%;top:0;border-left:1px solid var(--line)}.el-hor{height:0;width:100%;border-top:1px solid var(--line)}
.el-hor.el-zero{border-top:1px dashed var(--gray)}.el-hor span,.el-x{color:var(--gray);font-size:13px;white-space:nowrap}
.el-hor span{right:calc(100% + 12px);transform:translateY(-50%)}.el-x{top:calc(100% + 8px);transform:translateX(-50%)}
.el-plot .el-end{background:var(--line-color);width:10px;height:10px;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none}
.el-plot .el-tag{display:block;left:calc(100% + 13px);color:var(--line-color);font-weight:800;overflow:hidden;max-width:131px;text-overflow:ellipsis;transform:translateY(-50%)}
.el-board{border-left:1px solid var(--line);padding-left:20px}.el-shell .el-rank{display:grid;grid-template-columns:22px minmax(0,1fr) 50px 56px;gap:5px;align-items:center;text-align:right;font-size:14px;width:100%;padding:10px 7px;border-top:1px solid var(--line)}
.el-rank span{color:var(--gray);font-size:13px}.el-rank :is(b,span:nth-child(2)){text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.el-rank strong{font-size:16px;color:var(--line-color)}.el-rank.el-mute strong{color:var(--ink)}
.el-shell .el-caps{border:none;padding:10px 7px 6px}.el-rows{overflow:auto;max-height:clamp(285px,29cqw,424px);scrollbar-width:thin;position:relative}
.el-rank[aria-pressed=true],.el-rank:hover{background:color-mix(in srgb,var(--line-color) 14%,var(--base));box-shadow:inset 3px 0 var(--line-color)}
.el-shell .el-info{gap:8px 18px;color:var(--ink);font-size:15px;background:color-mix(in srgb,var(--line-color) 10%,var(--base));border-left:3px solid var(--line-color);padding:10px 16px;margin-bottom:13px}
.el-info strong{font-size:21px;color:var(--line-color)}.el-info span:last-child{font-size:14px;color:var(--gray);margin-left:auto}
.el-shell .el-wait{text-align:center;padding:48px 0}.el-shell .el-wait p{font-size:16px}.el-shell .el-wait button{margin-top:14px}
@container (max-width:935px){.el-body{grid-template-columns:1fr;gap:12px}.el-board{border-left:none;border-top:1px solid var(--line);padding:14px 0 0}.el-rows{max-height:224px}.el-shell{padding:16px}}
@container (max-width:610px){.el-cap label{margin-left:0}.el-info span:last-child{margin-left:0;width:100%}.el-shell :is(.el-key,.el-key b){font-size:13px}}
`;
    document.head.appendChild(st);
  }
  Y.mods.elo={panel,model,swing,history,pack,unpack};
})();
