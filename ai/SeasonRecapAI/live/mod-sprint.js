/* 시즌 지문 · 결산 첫 장을 펼쳤을 때만 사용한다. 다른 시즌의 순위표를 빌리지 않는다. */
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || Y.mods.sprint) return;
  const esc = Y.esc, day = v => String(v || '').slice(0, 10);
  const int = v => v != null && v !== '' && Number.isInteger(+v) ? +v : null;
  const year = s => parseInt(String(s), 10) || 0;
  const points = m => m.gf > m.ga ? 3 : m.gf === m.ga ? 1 : 0;
  const sum = (a, f) => a.reduce((s, g) => s + f(g), 0);
  const entries = a => (Array.isArray(a) ? a : []).filter(Boolean);
  const same = (a, b) => !a || !b || a === b;
  function collect(d, S, rows, fate, reports) {
    if (!S?.club || !d?.club || !S.season || !d.gameDate || year(S.season) > year(d.season) ||
        S._rvArchived && day(S.gameDate) > day(d.gameDate) || !same(S.careerRaw, d.careerRaw)) return [];
    const limit = day(d.gameDate), club = S.club, seasons = new Map();
    const belongs = m => m.club === club && year(m.season) <= year(S.season);
    const lines = entries(d.seasonLines).filter(belongs), history = entries(d.careerSeasons).filter(belongs);
    function group(season) {
      if (!seasons.has(season)) {
        const cur = season === S.season, line = lines.filter(l => l.season === season);
        const hist = history.find(l => l.season === season);
        const div = (cur && S.division) || hist?.division || (line.length === 1 && line[0].division) || '';
        const valid = line.filter(l => same(l.division, div));
        const h = hist?.outcome || '';
        const badge = cur && ['champ','up'].includes(fate?.k) ? fate.end : /^(?:리그 )?우승/.test(h) ? '우승' : /승격/.test(h) ? '승격' : '';
        seasons.set(season, { club, season, cur, div, line: valid.length === 1 ? valid[0] : {}, badge, matches: new Map() });
      }
      return seasons.get(season);
    }
    const current = group(S.season);
    function add(g, r, fixture) {
      const date = day(r.date), gf = int(r.gf), ga = int(r.ga);
      if (!date || date > limit || gf == null || ga == null || Math.min(gf, ga) < 0 ||
          !same(r.club, club) || r.league === false || (!r.league && (!g.div || r.comp !== g.div))) return;
      const prior = g.matches.get(date);
      if (prior && !fixture) return;
      const id = r.id ?? (prior && prior.gf === gf && prior.ga === ga && prior.opp === r.opp ? prior.id : null);
      g.matches.set(date, { date, gf, ga, opp: r.opp || '', home: r.home, id });
    }
    // The log belongs to the current club. Only a snapshot's own fixtures can stand for a previous club.
    if (d.club === club) for (const r of rows) {
      if (!r?.season || year(r.season) > year(S.season) || !same(r.club, club) || !same(r.career,d.career)) continue;
      if (reports && r.id != null && !reports.has(String(r.id))) continue;
      add(group(r.season), r);
    }
    for (const m of entries(S.fixtures)) if (m.l && /^[WDL]$/.test(m.r) && same(m.season,S.season))
      add(current, {date:m.d, gf:m.gf, ga:m.ga, opp:m.o, home:m.h, league:true, club:m.club}, true);
    const out = [];
    for (const g of seasons.values()) {
      const a = [...g.matches.values()].sort((l,r) => l.date.localeCompare(r.date)), n = a.length;
      if (!n && !g.cur) continue;
      const st = g.cur ? S.status || {} : {}, own = g.cur ? entries(S.table).find(t => t.mine || t.team === club) || {} : {};
      const played = Math.max(n, int(own.played) || 0, int(st.played) || 0, !g.cur || S._rvArchived ? int(g.line.played) || 0 : 0);
      const missing = played - n;
      const left = g.cur ? Math.max(0, int(st.remaining) ?? ((int(S.chart?.length) || played) - played)) : 0;
      const official = (own.played == null || +own.played === played ? int(own.points) : null) ??
        (st.played == null || +st.played === played ? int(st.points) : null) ??
        (!g.cur || S._rvArchived ? int(g.line.points) : null);
      const won = a.filter(m => points(m) === 3).length, draw = a.filter(m => points(m) === 1).length;
      const earned = won * 3 + draw, pts = official ?? (missing ? null : earned);
      const big = a.reduce((p, m) => m.gf - m.ga > (p ? p.gf - p.ga : 0) ? m : p, null);
      out.push({club, season:g.season, div:g.div, badge:g.badge, a, n, left, missing, pts, won, draw, lost:n-won-draw,
        gf:sum(a,m=>m.gf), ga:sum(a,m=>m.ga), big, adjusted:official!=null && (missing || official !== earned)});
    }
    return out.sort((a,b) => +(b.season === S.season) - +(a.season === S.season) || year(b.season)-year(a.season));
  }
  const fmt = g => g.won+'승 '+g.draw+'무 '+g.lost+'패';
  const score = m => (m.opp || '상대 미상')+'  '+m.gf+' : '+m.ga;
  const info = m => [m.date,m.home == null ? '' : m.home?'홈':'원정',score(m)].filter(Boolean).join('   ·   ');
  const round = x => Math.round(x*100)/100;
  function ring(g, mini) {
    const total = Math.max(1,g.n + g.missing + g.left), step = 360 / total;
    const w = Math.min(26, 680 / total), stop = Math.max(5,...g.a.map(m=>Math.max(m.gf,m.ga)));
    const top = 79 / stop, bottom = 60 / stop;
    let h = '<svg class="sp-fan" viewBox="-244 -244 488 488" role="group" aria-label="'+esc(g.season)+' 리그 경기">'+
      '<circle r="236" fill="none" stroke="currentColor" stroke-opacity=".16" stroke-dasharray="1 6"/>'+
      '<circle r="144" fill="none" stroke="currentColor" stroke-opacity=".18"/>';
    for (let i=0; i<total; i++) {
      const m = g.a[i], cls = !m?'gap':points(m)===3?'w':points(m)?'d':'l';
      const hint = m ? info(m) : i<g.n+g.missing?'점수가 빠진 경기':'남은 경기';
      h += '<g transform="rotate('+round(i*step)+')" class="'+cls+'"'+(m && !mini?' data-sp-game="'+i+'" tabindex="0" role="button" aria-label="'+esc(hint)+'"':'')+'>';
      if (!mini) h += '<title>'+esc(hint)+'</title>';
      if (!m) h += i<g.n+g.missing ? '<path d="M-3 -147l6 6m0 -6l-6 6" fill="none" stroke="currentColor" stroke-width="2"/>' :
        '<circle cy="-144" r="3" fill="currentColor" opacity=".3"/>';
      else {
        const up = round(6 + top*m.gf), down = round(bottom*m.ga);
        // A zero score still has a result mark. Draws have a round cap and a gap.
        h += '<path class="sp-hit" d="M0 -229V-80" stroke="transparent" stroke-width="'+round(w*1.15)+'"/>'+
          '<path d="M0 -147v-'+up+'" stroke="currentColor" stroke-width="'+round(w)+'"/>'+
          (down?'<path d="M0 -140v'+down+'" stroke="currentColor" stroke-width="'+round(w*.66)+'" opacity=".58"/>':'')+
          (cls==='d'?'<circle cy="'+(-151-up)+'" r="'+round(Math.min(3.5,w/3))+'" fill="currentColor"/>':'');
      }
      h += '</g>';
    }
    return h+'<g fill="currentColor" text-anchor="middle"><text y="'+(mini?24:9)+'" font-weight="850" font-size="'+(mini?78:52)+'">'+(g.pts??'·')+'</text>'+
      (mini?'':'<text y="39" font-size="18" font-weight="600">'+(g.pts==null?'승점 미상':'승점')+'</text>')+'</g>'+
      (g.badge?'<path d="M-14 -239l5 7 9-10 9 10 5-7-3 15h-22z" fill="var(--sp-gold)"/>':'')+'</svg>';
  }
  const css = `.sp-print,.sp-print *{box-sizing:border-box}.sp-print{font:16px/1.5 "Malgun Gothic",sans-serif}
.sp-book{--sp-gold:var(--acc,#ecb956);--sp-d:#94b4d7;--sp-l:#eb806c;color:var(--ink);width:min(100%,1460px);margin:20px auto 30px;flex:none;line-height:1.55;container-type:inline-size;text-align:left}
.sp-book *{box-sizing:border-box}.sp-book button{cursor:pointer;font:inherit;font-size:14px;color:inherit}
.sp-print .sp-book{margin:0}.sp-main{position:relative;display:grid;grid-template-columns:1.07fr 1fr;align-items:center;gap:3%;background:radial-gradient(ellipse at 20% 60%,color-mix(in srgb,var(--sp-gold) 6%,transparent),transparent 55%),var(--panel);border:1px solid var(--line);padding:30px 5% 30px 3%;border-radius:12px}
.sp-book .sp-fan{display:block;width:100%;max-width:530px;overflow:visible;margin:auto;aspect-ratio:1;color:var(--ink);font-family:inherit;user-select:none}
.sp-book .w,.sp-highlight{color:var(--sp-gold)}.sp-book .d{color:var(--sp-d)}.sp-book .l{color:var(--sp-l)}
.sp-fan [data-sp-game]{cursor:pointer;outline:none}.sp-fan [data-sp-game]:is(:hover,:focus-visible,.sp-selected) .sp-hit{stroke:var(--ink);stroke-opacity:.21}
.sp-copy{min-width:0;overflow-wrap:anywhere}.sp-eyebrow{display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:16px;font-weight:750;color:var(--sp-gold)}
.sp-book .sp-tag{font-size:13px;padding:2px 9px;border:1px solid currentColor;border-radius:20px}
.sp-heading{display:block;letter-spacing:-.045em;font-weight:850;font-size:clamp(26px,3.1cqw,44px);line-height:1.3;margin:8px 0 18px}
.sp-pair,.sp-actions,.sp-led{display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;font-size:15px;color:var(--muted)}
.sp-pair{padding:11px 0;border-bottom:1px solid var(--line)}.sp-pair b{color:var(--ink);font-size:18px}.sp-led{justify-content:start;font-size:14px;margin:18px 0 6px}
.sp-book .sp-help{font-size:14px;color:var(--muted);margin:6px 0 0}.sp-actions{margin-top:18px}.sp-actions button,.sp-book .sp-return{border:1px solid var(--line);border-radius:6px;padding:9px 16px;background:var(--soft);font-weight:bold}
.sp-actions .sp-save{background:var(--sp-gold);color:var(--on-acc,#181510);border-color:transparent}
html[data-theme=light] .sp-actions .sp-save{color:white}html[data-theme=light] .sp-book{--sp-d:#43698c;--sp-l:#b94939}
.sp-book .sp-peek{display:block;text-align:center;min-height:24px;font-size:15px;margin-top:9px;color:var(--ink);overflow-wrap:anywhere}
.sp-book .sp-library{margin:26px 0 12px;font-weight:750;font-size:18px}.sp-list{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(216px,100%),1fr))}
.sp-book .sp-mini{display:flex;gap:12px;align-items:center;background:var(--panel);text-align:left;white-space:normal;border:1px solid var(--line);border-radius:9px;padding:14px;min-width:0;justify-content:center}
.sp-book .sp-mini:is(:hover,:focus-visible,[aria-current=true]){border-color:var(--sp-gold)}.sp-mini .sp-fan{width:min(43%,125px);margin:0;flex:none}.sp-mini b{display:block;font-size:17px}.sp-mini span{font-size:13px;color:var(--muted)}.sp-mini strong{font-size:14px;font-weight:650}
.sp-book .sp-extra{margin-top:16px;font-size:15px}.sp-book .sp-extra summary{cursor:pointer}.sp-print .sp-actions,.sp-print .sp-peek{display:none}
@container(max-width:790px){.sp-main{grid-template-columns:1fr;padding:20px;gap:14px}.sp-main .sp-fan{max-width:380px}.sp-book .sp-pair b{font-size:16px}}
@media(prefers-reduced-motion:no-preference){.sp-enter .sp-main .sp-fan{animation:sp-appear .48s ease-out both}}
@keyframes sp-appear{from{opacity:0;transform:rotate(-9deg) scale(.97)}to{opacity:1;transform:none}}`;
  function card(g) {
    const split = Math.ceil(g.n/2), parts = g.n>1 && !g.missing ? ['앞 '+split+'경기 · 뒤 '+(g.n-split)+'경기', sum(g.a.slice(0,split),points)+'점 · '+sum(g.a.slice(split),points)+'점'] : null;
    const vals = [[(g.missing?'남은 기록 ':'리그 ')+g.n+'경기',fmt(g)],['득점 · 실점',g.gf+'골 · '+g.ga+'골'],parts,
      g.big && ['가장 크게 이긴 경기',score(g.big)]].filter(Boolean);
    const note = [g.left?'남은 '+g.left+'경기는 흐린 점이에요.':'',g.missing?'점수가 빠진 '+g.missing+'경기는 끝에 ×로 표시했어요.':'',
      g.adjusted?'가운데는 순위표 승점이에요.':''].filter(Boolean).join(' ');
    return '<div class="sp-main"><div>'+ring(g,false)+'<span class="sp-peek" aria-live="polite">한 줄을 고르면 그 경기를 볼 수 있어요.</span></div>'+
      '<div class="sp-copy"><div class="sp-eyebrow">'+esc(g.club)+(g.div?' · '+esc(g.div):'')+(g.badge?'<span class="sp-tag">'+esc(g.badge)+'</span>':'')+'</div>'+
      '<strong class="sp-heading">'+esc(g.season)+' 시즌 지문</strong>'+
      vals.map(([k,v])=>'<div class="sp-pair"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>').join('')+
      '<div class="sp-led"><span><b class="w">■</b> 이긴 경기</span><span><b class="d">●</b> 비긴 경기</span><span><b class="l">■</b> 진 경기</span></div>'+
      '<p class="sp-help">맨 위부터 시계 방향으로 한 줄이 한 경기예요.<br>바깥은 넣은 골, 안쪽은 먹은 골이에요.</p>'+
      (note?'<p class="sp-help">'+esc(note)+'</p>':'')+
      '<div class="sp-actions"><button type="button" class="sp-save">그림으로 저장</button><span role="status"></span></div></div></div>';
  }
  function gallery(all, at) {
    const btn = (g,i) => '<button type="button" class="sp-mini" data-sp-pick="'+i+'" aria-current="'+(at===i)+'">'+ring(g,true)+
      '<div><b>'+esc(g.season)+'</b><strong>'+fmt(g)+'</strong><br><span>'+esc([g.badge,g.pts!=null?'승점 '+g.pts:'',g.missing?g.missing+'경기 누락':''].filter(Boolean).join(' · '))+'</span></div></button>';
    const list = (start,end) => '<div class="sp-list">'+all.slice(start,end).map((g,i)=>btn(g,start+i)).join('')+'</div>';
    return all.length < 2 ? '' : '<div class="sp-library">시즌별로 모아 보기</div>'+list(0,4)+
      (all.length>4?'<details class="sp-extra"'+(at>=4?' open':'')+'><summary>더 지난 시즌 '+(all.length-4)+'개</summary>'+list(4)+'</details>':'');
  }
  function save(root, g, png, btn) {
    const msg = btn.nextElementSibling, host = document.createElement('div');
    const cs = getComputedStyle(root), style = ['--panel','--ink','--muted','--line','--soft','--sp-gold','--sp-d','--sp-l'].map(k=>k+':'+cs.getPropertyValue(k)).join(';');
    host.style.cssText = 'position:fixed;top:0;left:-10000px;width:1180px';
    host.innerHTML = '<div class="sp-print"><div class="sp-book">'+card(g)+'</div></div>';
    const panel = host.querySelector('.sp-book');
    panel.style.cssText = style;
    document.body.appendChild(host); btn.disabled = true;
    const done = blob => {
      host.remove(); btn.disabled = false;
      if (!blob) { msg.textContent = '그림을 만들지 못했어요.'; return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
      a.download = ('Yagobi_시즌지문_'+g.club+'_'+g.season).replace(/[\\/:*?"<>|]/g,'-')+'.png';
      document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(a.href);
      msg.textContent = '그림을 만들었어요.';
    };
    try { png(host.firstChild,done,1.5,css); } catch (_) { done(null); }
  }
  let last;
  function mount(slot, d, S, fate, png) {
    if (!slot?.isConnected || !Y.mods.recq) return;
    if (!document.getElementById('sp-style')) {
      const st = document.createElement('style'); st.id = 'sp-style'; st.textContent = css; document.head.appendChild(st);
    }
    // Share the query result across chapter redraws; a new data snapshot invalidates the local reference.
    const key = [d.career,d.club,d.gameDate,d.season,Y.state.version,S.season,S.club,S.gameDate,S.status?.played,fate?.k].join('|');
    if (last?.d !== d || last.key !== key || last.table !== S.table || last.fixtures !== S.fixtures) {
      const rows = S.club === d.club ? Y.mods.recq.rows(d) : [];
      const reports = new Set(entries(Y.mcStore(d)?.list).filter(m=>(m.mineHome == null ? m.home===d.club || m.away===d.club : (m.mineHome?m.home:m.away)===d.club)).map(m=>String(m.id)));
      last = {d,key,table:S.table,fixtures:S.fixtures,all:collect(d,S,rows,fate,reports)};
    }
    const all = last.all.filter(g=>g.n);
    if (!all.length) {
      const n = last.all[0]?.missing, nav = slot.parentElement?.querySelector(':scope > nav .ch button:not([aria-current])');
      slot.style.cssText = 'flex:none;margin:8px auto 12px;padding:0 20px;font-size:clamp(14px,.85vw,19px);font-weight:600;text-align:center;word-break:keep-all' + (nav ? ';color:' + getComputedStyle(nav).color : '');
      slot.textContent = n ? '리그 '+n+'경기의 점수가 없어 시즌 지문을 그리지 못했어요.' : '리그 첫 경기 점수가 남으면 시즌 지문이 생겨요.';
      return;
    }
    slot.style.cssText = ''; slot.className = 'sp-book sp-enter';
    let at = 0;
    function paint(i) {
      at=i; slot.innerHTML=card(all[i])+gallery(all,i);
    }
    paint(0);
    const peek = e => {
      const line = e.target.closest('[data-sp-game]'); if (!line) return;
      const m = all[at].a[+line.dataset.spGame];
      slot.querySelector('.sp-peek').textContent = info(m);
    };
    slot.onpointerover = slot.onfocusin = peek;
    slot.onkeydown = e => {
      if ((e.key==='Enter'||e.key===' ') && e.target.matches('[data-sp-game]')) {
        e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}));
      }
    };
    slot.onclick = e => {
      const pick = e.target.closest('[data-sp-pick]'), line=e.target.closest('[data-sp-game]'), btn=e.target.closest('.sp-save');
      if (pick) {
        slot.classList.remove('sp-enter'); paint(+pick.dataset.spPick);
        slot.querySelector('[aria-current=true]').focus({preventScroll:true});slot.scrollIntoView({block:'nearest'});
      } else if (btn) save(slot,all[at],png,btn);
      else if (line) {
        const m=all[at].a[+line.dataset.spGame];
        if (m.id!=null) {
          const go=document.createElement('button');go.type='button';go.dataset.mcsel=m.id;go.hidden=true;
          slot.appendChild(go);go.click();go.remove();
        } else {
          slot.querySelector('.sp-selected')?.classList.remove('sp-selected');line.classList.add('sp-selected');
          slot.querySelector('.sp-peek').textContent=info(m)+' · 점수만 남은 경기예요.';
        }
      }
    };
  }
  Y.mods.sprint = {collect,ring,card,mount};
})();
