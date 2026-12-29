/* Only the 시즌 머플러 home requests this module. No polling and no private match notes. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.scarf) return;
  const E = Y.esc, labels = {W:'승',D:'무',L:'패',U:'기록 없음',N:'남은 경기'};
  const iso = v => {
    const d = String(v || '').slice(0,10);
    return /^\d{4}-\d\d-\d\d$/.test(d) && Number.isFinite(Date.parse(d)) && new Date(d).toISOString().startsWith(d) ? d : '';
  };
  const result = r => /^[WDL]$/.test(r) ? r : '';
  const score = n => Number.isInteger(n) && n >= 0;
  const list = v => Array.isArray(v) ? v.filter(Boolean) : [];
  // LiveHub.BuildCalendar supplies dated league fixtures. Chart rounds can survive a gap in the calendar.
  // With no date in a chart row we never borrow a rival or a score from a different row.
  function games(d) {
    const now = iso(d.gameDate), chart = d.chart || {}, rounds = new Map();
    for (const q of list(chart.rounds)) {
      if (Number.isInteger(q.round) && q.round > 0 && q.round <= 90)
        rounds.set(q.round, rounds.has(q.round) ? 'U' : result(q.res) || 'U');
    }
    const fixtures = list(d.fixtures).filter(g => g.l && !g.friendly && (!g.season || g.season === d.season) && (!g.club || g.club === d.club));
    const rows = fixtures.map(f => {
      const day = iso(f.d), future = day && now && day > now, pair = score(f.gf) && score(f.ga);
      const fromScore = pair ? f.gf > f.ga ? 'W' : f.gf < f.ga ? 'L' : 'D' : '';
      const r = result(f.r), known = fromScore;
      const conflict = r && known && r !== known;
      const k = future ? 'N' : conflict ? 'U' : r || known || (day && now && day >= now && !f.r ? 'N' : 'U');
      return {day, k, conflict, opp:f.o || '', site:f.h === true?'홈':f.h === false?'원정':'', sc:pair && !future && !conflict ? f.gf+' – '+f.ga : ''};
    });
    if (rows.every(g => g.day)) rows.sort((a,b) => a.day.localeCompare(b.day));
    const count = n => Number.isInteger(n) && n >= 0 && n <= 90 ? n : 0;
    const played = Math.max(count(d.status?.played), ...rounds.keys(), 0);
    const past = rows.filter(g => g.k !== 'N'), next = rows.filter(g => g.k === 'N');
    const remaining = count(d.status?.remaining);
    const total = Math.min(90, Math.max(count(chart.length), rows.length, played + next.length, played + remaining));
    if (played > past.length && played + next.length <= total) {
      const dated = Array.from({length:played}, (_,i) => ({k:rounds.get(i+1) || 'U'}));
      // Match the result sequence from each end. Attach details only when both agree on the slot.
      function align(dir) {
        let j = dir > 0 ? 0 : played-1;
        const idx = [];
        for (let i = dir > 0 ? 0 : past.length-1; past[i]; i+=dir) {
          while (dated[j] && dated[j].k!=='U' && past[i].k!=='U' && past[i].k!==dated[j].k) j+=dir;
          if (!dated[j]) return null;
          idx[i]=j; j+=dir;
        }
        return idx;
      }
      const a=align(1), b=align(-1);
      if (a && b) past.forEach((g,i) => {
        if (a[i]===b[i]) dated[a[i]] = {...g,k:g.k==='U' && !g.conflict ? dated[a[i]].k : g.k};
      });
      if (!rounds.size) dated.splice(0,past.length,...past);
      rows.splice(0,rows.length,...dated,...next);
    } else if (past.length === played && past.every((g,i) => g.k==='U' || !rounds.has(i+1) || rounds.get(i+1)===g.k)) {
      past.forEach((g,i) => { if (g.k==='U' && !g.conflict && rounds.has(i+1)) g.k=rounds.get(i+1); });
    }
    while (rows.length < total) rows.push({k:rows.length < played || d.seasonComplete ? 'U' : 'N'});
    return rows;
  }
  function yarn(d) {
    const m = /^#?([a-f0-9]{6})$/i.exec(d.color || '');
    const base = m ? '#'+m[1] : '#13594e';
    const lum = base.slice(1).match(/../g).reduce((n,h,i) => {
      const v = parseInt(h,16)/255;
      return n + [.2126,.7152,.0722][i] * (v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
    },0);
    return {base, thread:lum > .179 ? '#000000' : '#ffffff'};
  }
  function describe(g,i) {
    return [(i+1)+'번째 경기', g.day?.replace(/-/g,'.'), g.opp, g.site, g.sc, labels[g.k]].filter(Boolean).join(' · ');
  }
  function home(d) {
    if (!d.club) return '';
    const rows = games(d), n = rows.length, {base,thread} = yarn(d);
    const count = k => rows.filter(g => g.k === k).length, known = n-count('N')-count('U');
    const legend = ['W','D','L','N','U'].map(k => '<span><i class="yf-t yf-'+k+'" aria-hidden="true">'+(k==='U'?'?':'')+'</i>'+labels[k]+' '+count(k)+'</span>').join('');
    const heading = '<div class="yf-h"><h2>시즌 머플러</h2><span>'+E([d.season,d.division].filter(Boolean).join(' · '))+'</span>'+
      (n ? '<b>결과 '+known+' / '+n+'경기</b>' : '')+'</div>';
    const start = Math.max(0,rows.map(g=>!!result(g.k)).lastIndexOf(true));
    const cells = rows.map((g,i) => '<button type="button" class="yf-t yf-'+g.k+'" tabindex="'+(i===start?0:-1)+'" aria-pressed="false" aria-label="'+E(describe(g,i))+'" data-yf="'+i+'">'+(g.k==='U'?'?':'')+'</button>').join('');
    return '<section class="yf" aria-label="리그 시즌 머플러" style="--y-team:'+base+';--y-thread:'+thread+';--y-n:'+n+';--y-half:'+Math.ceil(n/2)+'">'+heading+
      (n ? '<div class="yf-knit" role="toolbar" aria-label="경기를 고르세요"><div class="yf-grid">'+cells+'</div></div>'+
      '<div class="yf-info"><div class="yf-key">'+legend+'</div><small>칸을 누르거나 방향키로 기록을 봐요.</small></div>'+
      '<div class="yf-detail" role="status" aria-live="polite"></div>' : '<p>리그 일정이 들어오면 첫 칸부터 보여요.</p>')+'</section>';
  }
  function choose(b, move) {
    const root=b.closest('.yf'), all=[...root.querySelectorAll('[data-yf]')], open=move || b.getAttribute('aria-pressed')!=='true';
    all.forEach(x=>{x.tabIndex=x===b?0:-1;x.setAttribute('aria-pressed',String(open && x===b));});
    root.querySelector('.yf-detail').textContent=open?b.getAttribute('aria-label'):'';
    if (move) b.focus();
  }
  document.addEventListener('click', e => {
    const b=e.target.closest?.('.yf [data-yf]'); if (b) choose(b,false);
  });
  document.addEventListener('keydown', e => {
    const b=e.target.closest?.('.yf [data-yf]');
    if (!b || e.altKey || e.ctrlKey || e.metaKey) return;
    if (!['Home','End','ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Escape'].includes(e.key)) return;
    const all=b.parentElement.children, i=+b.dataset.yf;
    const cols=getComputedStyle(b.parentElement).gridTemplateColumns.split(' ').length;
    const j={Home:0,End:all.length-1,ArrowRight:i+1,ArrowLeft:i-1,ArrowUp:i-cols,ArrowDown:i+cols}[e.key];
    if (e.key==='Escape' && b.getAttribute('aria-pressed')==='true') choose(b,false);
    else if (Number.isInteger(j)) { if (all[j]) choose(all[j],true); }
    else return;
    e.preventDefault(); e.stopPropagation();
  },true);

  // A self-contained strip also survives the recap's SVG/canvas export. Never load a skin for a recap.
  function mini(d, card) {
    if (document.documentElement.dataset.uiskin!=='gpt-scarf') return;
    const rows=games(d); if (!rows.length) return;
    const {base,thread}=yarn(d), w=444/rows.length;
    const glyph={W:'M2 13L8 3',D:'M1 6H9M1 10H9',L:'M2 3L8 13M2 13L8 3',N:''};
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 444 24');svg.setAttribute('aria-hidden','true');
    svg.style.cssText='position:absolute;left:48px;top:735px;width:444px;height:24px';
    svg.innerHTML='<rect width="444" height="24" rx="3" fill="'+base+'"/>'+rows.map((g,i)=>
      '<g transform="translate('+(w*i)+' 4) scale('+(w/10)+' 1)" fill="'+thread+'">'+
      (g.k==='U'?'<text x="5" y="13" font-size="14" text-anchor="middle">?</text>':'<path d="'+glyph[g.k]+'" stroke="'+thread+'" stroke-width="1.6" fill="none"/>')+'</g>').join('');
    card.append(svg);
  }
  Y.mods.scarf={home,mini};
})(window.YG);
