// yu5-form-v1: loaded on demand only. Shared per-snapshot rating index, no polling.
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
const Y = window.YG,esc = Y.esc;
const styles =[];
function css(text){styles.push(text);}
function empty(text){return '<p class="yu5-empty">' + esc(text)+ '</p>';}
function early(d){
return !(d?.status?.played >= 3 || d?.recent?.length >= 3 ||
(d?.fixtures ||[]).filter(f => f && /^[WDL]$/.test(f.r)).length >= 3);
}
  // yu5-form-pro: one scale and a small type system shared by the five lazy views.
  function tone(r){
return !(r > 0)? 'yu5-na':'yu5-t' +(r >= 7.5 ? 5:r >= 7.1 ? 4:r >= 6.8 ? 3:r >= 6.5 ? 2:1);
}
function proHead(kicker,title,rightHtml = '',tagHtml = ''){
return '<div class="yu5-head"><div class="yu5-title"><span class="yu5-kicker">' + esc(kicker)+
'</span><strong>' + esc(title)+ '</strong></div>' + tagHtml + '<div class="yu5-extra">' + rightHtml + '</div></div>';
}
function proFoot(leftHtml,rightHtml = ''){
return '<div class="yu5-foot"><span>' + leftHtml + '</span><span>' + rightHtml + '</span></div>';
}
function proStat(label,value,cls = ''){
return '<div class="yu5-stat"><small>' + esc(label)+ '</small><b class="' + esc(cls)+ '">' + esc(value)+ '</b></div>';
}
function proDelta(x,decimals = 2,unit = ''){
if(!Number.isFinite(x))return '';
const v = Math.abs(x).toFixed(decimals),sign = +v ? Math.sign(x):0;
return '<span class="yu5-delta' +(sign > 0 ? ' yu5-up">▲ +':sign < 0 ? ' yu5-down">▼ −':'">')+ v + esc(unit)+ '</span>';
}
css(`
    .yu5-empty{margin:6px 0 10px;color:var(--muted);font-size:13px;line-height:1.5}
    .yu5-pro,.yu5-player{
      --yp-bg:var(--panel);--yp-soft:var(--soft);--yp-m:var(--muted);--yp-fg:var(--ink);
      --yp-a:var(--acc);--yp-t:var(--acc-t,var(--acc));--yp-l:var(--hair,rgba(255,255,255,.08));
      --yp-green:color-mix(in srgb,var(--ok) 85%,var(--ink));--yp-red:color-mix(in srgb,var(--bad) 88%,var(--ink));
      --yp-hot:var(--on-acc,#17130e);--yp-cold:var(--ink);
      --yp-h1:color-mix(in srgb,var(--yp-bg) 89%,var(--yp-a));--yp-h2:color-mix(in srgb,var(--yp-bg) 76%,var(--yp-a));
      --yp-h3:color-mix(in srgb,var(--yp-bg) 61%,var(--yp-a));--yp-h4:color-mix(in srgb,var(--yp-bg) 18%,var(--yp-a));
      --yp-h5:color-mix(in srgb,var(--yp-a) 78%,white);
      font-family:YgLatin,Pretendard,"Noto Sans KR","Malgun Gothic",sans-serif;font-variant-numeric:tabular-nums;
      font-size:13px;line-height:1.38;min-width:0;color:var(--yp-fg)
    }
    html[data-uiskin="claude-classic"]:not([data-theme="light"]) .yu5-pro{
      --yp-h1:#403b32;--yp-h2:#655236;--yp-h3:#83662f;--yp-h4:#cd9940;--yp-h5:#ffcc68;
      --yp-l:rgba(255,255,255,.08);--yp-t:var(--acc);--yp-cold:#fff8e7;--yp-hot:var(--on-acc,#14100a)
    }
    html[data-theme="light"] .yu5-pro{--yp-h3:color-mix(in srgb,var(--yp-bg) 60%,var(--yp-a));--yp-h4:color-mix(in srgb,var(--yp-a) 73%,#131313);--yp-h5:color-mix(in srgb,var(--yp-a) 52%,#131313);--yp-hot:white;--yp-l:rgba(15,23,42,.1)}
    :is(.yu5-pro,.yu5-player) .yu5-t1{background:var(--yp-h1);color:var(--yp-cold)}
    :is(.yu5-pro,.yu5-player) .yu5-t2{background:var(--yp-h2);color:var(--yp-cold)}
    :is(.yu5-pro,.yu5-player) .yu5-t3{background:var(--yp-h3);color:var(--yp-cold)}
    :is(.yu5-pro,.yu5-player) .yu5-t4{background:var(--yp-h4);color:var(--yp-hot)}
    :is(.yu5-pro,.yu5-player) .yu5-t5{background:var(--yp-h5);color:var(--yp-hot)}
    :is(.yu5-pro,.yu5-player) .yu5-na{background:var(--bg);color:var(--yp-m)}
    .yu5-pro .yu5-head,.yu5-pro .yu5-extra,.yu5-pro .yu5-stat,.yu5-pro .yu5-foot{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px}
    .yu5-pro .yu5-head{position:relative;min-height:64px;padding:12px 16px;border-bottom:1px solid var(--yp-l);background:linear-gradient(110deg,color-mix(in srgb,var(--yp-fg) 2%,transparent),transparent 65%)}
    .yu5-pro .yu5-head:before{content:"";position:absolute;inset:12px auto 12px 0;width:3px;background:var(--yp-a)}
    .yu5-pro .yu5-title{display:grid;gap:3px;text-align:left}
    .yu5-pro .yu5-kicker{font-size:11px;line-height:1.2;letter-spacing:.14em;text-transform:uppercase;font-weight:800;color:var(--yp-t)}
    .yu5-pro .yu5-title strong{font-size:18px;line-height:1.28;letter-spacing:-.04em;font-weight:800;color:var(--yp-fg)}
    .yu5-pro .yu5-extra{margin-left:auto;text-align:right;justify-content:flex-end}
    .yu5-pro .yu5-stat{gap:8px;white-space:nowrap}
    .yu5-pro .yu5-stat+.yu5-stat{border-left:1px solid var(--yp-l);padding-left:12px}
    .yu5-pro .yu5-stat small,.yu5-pro .yu5-extra small{font-size:11px;font-weight:400;color:var(--yp-m)}
    .yu5-pro .yu5-stat b{font-size:18px;letter-spacing:-.025em;font-weight:800;color:var(--yp-fg)}
    .yu5-pro .yu5-delta{font-size:11px;font-weight:600;text-align:right;white-space:nowrap;color:var(--yp-m)}
    .yu5-pro .yu5-up{color:var(--yp-green)}.yu5-pro .yu5-down{color:var(--yp-red)}
    .yu5-pro .yu5-foot{justify-content:space-between;padding:8px 16px;min-height:36px;border-top:1px solid var(--yp-l);font-size:11px;color:var(--yp-m);background:color-mix(in srgb,var(--bg) 30%,var(--yp-bg))}
    .yu5-pro .yu5-foot>span:last-child{text-align:right;margin-left:auto}
    .yu5-pro .yu5-foot b{color:var(--yp-fg)}
  `);
const displayRating = r => r.toFixed(tone(+r.toFixed(1))=== tone(r)? 1:2);
const validId = id => id != null && id !== '' && String(id)!== '0';
const keyOf = p => validId(p.id)? String(p.id):'@' + Y.cleanName(p.name);
const snapshots = new WeakMap();
function ratings(d){
const stamp =[d.version,d.gameDate,d.career,d.club,d.season].join('|');
const prev = snapshots.get(d);
if(prev && prev.stamp === stamp)return prev;
const byId = new Map(),rows = new Map(),ids = new Map(),names = new Map(),sched = new Map();
const dict =()=> Object.create(null);
const form = dict(),formG = dict(),mom = dict(),cs = dict(),A = dict(),subOn = dict();
const day = s => String(s || '').slice(0,10);
const clean = s => Y.cleanName(s || '');
for(const p of d.squad ||[]){
const n = clean(p.name);
names.set(n,names.has(n)? null:p);
if(validId(p.id))ids.set(String(p.id),p);
}
function identify(id,name){
if(!validId(id))return names.get(clean(name));
const p = ids.get(String(id)),other = names.get(clean(name));
return p ||(other && !validId(other.id)? other:null);
}
    // Keep a column even if nobody received a rating. Never backfill a missing
    // team match with an older appearance. A replay must match the new result.
    function slot(g){
const date = day(g.date), opp = clean(g.opp);
      if (!date || !opp || (d.gameDate && date > day(d.gameDate)) || (d.clubJoined && date < day(d.clubJoined))) return;
      const k = date + '|' + opp;
      let t = sched.get(k);
      if (t && ['gf','ga','home'].some(f => t[f] != null && g[f] != null && +t[f] !== +g[f])) return;
      if (!t) sched.set(k, t = { date, opp, home:g.home, gf:g.gf, ga:g.ga, comp:g.comp, league:g.league ?? g.lg, line:new Map() });
      else if (t.home == null) t.home = g.home;
      return t;
    }
    for (const g of Y.seasonGames(d) || []) if (g && /^[WDL]$/.test(g.res)) slot(g);
    // sideBoards' original perf deltas win. Multi-match deltas cannot be assigned.
    for (const g of Y.perfAll(d)?.games || []) {
      if (!g || g.multi) continue;
      const t = slot(g);
      if (!t || t.perf) continue;
      t.perf = true;
      let best;
      for (const x of g.ps || []) {
        if (!x) continue;
        const p = identify(x.id, x.n), n = clean(x.n);
        if (p) {
          const k = keyOf(p);
          if (!rows.has(k)) rows.set(k, []);
          rows.get(k).push({ g, x });
          if (x.r > 0 && x.r <= 10) t.line.set(k, { r:+x.r, m:x.m || 0 });
          if (+g.ga === 0 && x.m >= 60 && (p.keeper || p.line === 1)) cs[n] = (cs[n] || 0) + 1;
        }
        if (x.r > 0 && (!best || x.r > best.r)) best = x;
      }
      if (best) mom[best.n] = (mom[best.n] || 0) + 1;
    }
    // The archive is career-wide. Restrict undated-season records to known fixtures.
    for (const r of Y.mcStore(d)?.list || []) {
      if (!r || !r.date || r.live || (r.season && d.season && r.season !== d.season)) continue;
      const mh = r.mineHome != null ? !!r.mineHome : r.home === d.club;
      if ((mh ? r.home : r.away) !== d.club) continue;
      const opp = mh ? r.away : r.home, date = day(r.date);
      if (!sched.has(date + '|' + clean(opp)) && !(d.season && d.season === r.season && r.hs != null && r.as != null)) continue;
      const t = slot({date, opp, home:mh, gf:mh ? r.hs : r.as, ga:mh ? r.as : r.hs, comp:r.comp});
      if (!t || t.filed) continue;
      t.filed = true;
      for (const m of (mh ? r.hMen : r.aMen) || []) {
        if (!m || !m.name) continue;
        const n = clean(m.name), p = identify(m.id, n);
        if (p && m.rating > 0 && m.rating <= 10 && !t.line.has(keyOf(p))) t.line.set(keyOf(p), { r:+m.rating, m:0 });
        if (!t.perf) continue;
        const a = A[n] || (A[n] = { kp:0, tk:0, ps:0, ok:0, xg:0, g:0, xn:0 });
        a.kp += +m.keyPasses || 0; a.tk += (+m.tackles || 0) + (+m.interceptions || 0);
        a.ps += +m.passes || 0; a.ok += +m.passesOk || 0;
        if (m.xg != null) { a.xg += +m.xg || 0; a.g += +m.goals || 0; a.xn++; }
        (subOn[date] || (subOn[date] = dict()))[n] = m.on != null && !isNaN(m.on) ? 1 : 0;
      }
    }
    const matches = Array.from(sched.values()).sort((a,b) => a.date.localeCompare(b.date));
    for (let i = matches.length - 1; i >= 0; --i) {
      const t = matches[i];
      const lg = t.league !== false && !/컵|cup|코파|코퍼|포칼|쿠프|타사|베커|왕배|황배|copa|coppa|pokal|coupe|ta[cç]a|beker|kupa|puchar|trophy|shield|챔피언스|유로파|컨퍼런스|champions|europa|conference/i.test(t.comp || '');
      for (const [k,x] of t.line) {
        if (!byId.has(k)) byId.set(k, new Array(matches.length));
        byId.get(k)[i] = x.r;
        (form[k] || (form[k] = [])).push(x.r);
        (formG[k] || (formG[k] = [])).push({d:t.date, lg, m:x.m});
      }
      delete t.line;
    }
    const result = { stamp, matches, byId, rows, form, formG, mom, cs, A, subOn, keyOf };
    snapshots.set(d, result);
    return result;
  }
  function leaders(d, players, render, fallback) {
    return render(d, players, ratings(d)) || fallback(players, ['rating','goals','assists','ga','mins','p90']);
  }
  // Short presentation names only. Identity, logos and tooltips always use the full name.
  // Transliteration for common Korean display names. A name with no known code keeps its own initials.
  const clubCodes = new Map([
    ['브래드포드시티','BFD'],['브래드퍼드시티','BFD'],['아스날','ARS'],['아스널','ARS'],['아스톤빌라','AVL'],['애스턴빌라','AVL'],
    ['본머스','BOU'],['브렌트퍼드','BRE'],['브렌트포드','BRE'],['브라이턴','BHA'],['브라이튼','BHA'],['첼시','CHE'],
    ['크리스탈팰리스','CRY'],['에버턴','EVE'],['에버튼','EVE'],['풀럼','FUL'],['리버풀','LIV'],['리즈유나이티드','LEE'],
    ['뉴캐슬','NEW'],['뉴캐슬유나이티드','NEW'],['노팅엄포레스트','NFO'],['노팅엄포리스트','NFO'],['선덜랜드','SUN'],
    ['토트넘','TOT'],['토트넘홋스퍼','TOT'],['웨스트햄','WHU'],['웨스트햄유나이티드','WHU'],['울버햄튼','WOL']
  ]);
  function short(opp) {
    const name = String(opp || '').trim().replace(/^(A?FC|CF|SC)\s+/i,'').replace(/\s+(A?FC|CF|SC)$/i,'');
    const compact = name.replace(/\s+/g,'');
    if (!compact) return '–';
    if (clubCodes.has(compact)) return clubCodes.get(compact);
    if (/^맨체스터|^Manchester/i.test(compact)) {
      if (/시티|City/i.test(compact)) return 'MCI';
      if (/유나이티드|United|Utd/i.test(compact)) return 'MUN';
    }
    return Array.from(compact.toUpperCase()).slice(0,3).join('');
  }
  let collapsed = false, expanded = false, regulars = false, span = 8;   // span: 8 = the last eight matches, 0 = the whole season (tabs-49-v1: one rating table, two lengths)
  const meanOf = a => a.length ? a.reduce((x,y) => x+y, 0) / a.length : null;
  function formTrace(series, ref, lo, hi) {
    const x = i => 4 + 80 * i / (series.length - 1);
    const y = v => +(21 - (v - lo) * 18 / (hi - lo)).toFixed(1);
    const paths = [], dots = [];
    let last = -1;
    series.forEach((v,i) => {
      if (!Number.isFinite(v)) return;
      const px = +x(i).toFixed(1);
      paths.push((last === i - 1 && last >= 0 ? 'L' : 'M') + px + ' ' + y(v));
      if (!series[i-1] && !series[i+1]) dots.push('<circle cx="' + px + '" cy="' + y(v) + '" r="1.6"/>');
      last = i;
    });
    if (last < 0) return '';
    return '<svg width="88" height="24" viewBox="0 0 88 24" aria-hidden="true" fill="currentColor">' +
      (ref == null ? '' : '<path d="M1 ' + y(ref) + 'h86" stroke="currentColor" stroke-opacity=".36" stroke-dasharray="2 3"/>') +
      '<path d="' + paths.join(' ') + '" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linejoin="round"/>' +
      dots.join('') + '<circle cx="' + x(last).toFixed(1) + '" cy="' + y(series[last]) + '" r="2.5" stroke="var(--yp-bg)"/></svg>';
  }
  function grid(d) {
    if (Y.matchOn?.()) return empty('경기 후에 최근 폼을 확인할 수 있어요.');
    const {matches,byId} = ratings(d), recent = matches.slice(-8);
    if (recent.length < 3) return empty('3경기를 치르면 선수별 폼을 볼 수 있어요.');
    const all = [];
    for (const p of d.squad || []) {
      const line = byId.get(keyOf(p))?.slice(-8);
      if (!line) continue;
      const values = line.filter(Number.isFinite);
      if (values.length) all.push({p,line,avg:meanOf(values),n:values.length,base:p.rating > 0 && p.rating <= 10 ? +p.rating : null});
    }
    if (!all.length) return empty('아직 최근 경기의 선수 평점이 없어요.');
    all.sort((a,b) => (b.p.minutes || 0) - (a.p.minutes || 0));
    const starters = all.filter(a => a.p.minutes >= 450);
    const active = regulars && starters.length > 0, list = active ? starters : all;
    const refs = list.map(r => r.base).filter(Number.isFinite), base = meanOf(refs);
    const series = recent.map((_,i) => meanOf(list.map(r => r.line[i]).filter(Number.isFinite)));
    const sample = series.filter(Number.isFinite);
    const numbers = refs.concat(...list.map(r => r.line.filter(Number.isFinite)));
    const low = Math.min(...numbers) - .15, high = Math.max(...numbers) + .15;
    const title = m => esc([m.date,m.opp,m.home == null ? '' : m.home ? '홈' : '원정',
      m.gf != null && m.ga != null ? (m.home === false ? [m.ga,m.gf] : [m.gf,m.ga]).join(' – ') : ''].filter(Boolean).join(' · '));
    const head = recent.map(m => '<div role="columnheader" title="' + title(m) + '"><div class="yu5-fo">' +
      (Y.teamLogo?.(d,m.opp,'yu5-fcrest') || '') + esc(short(m.opp)) + '</div><small>' +
      esc(m.date.slice(5,10).replace('-','.')) + (m.home == null ? '' : m.home ? ' · H' : ' · A') + '</small></div>').join('');
    function row({p,line,avg,n,base}) {
      const ratings642 = line.filter(Number.isFinite);
      const cells = recent.map((m,i) => {
        const r = line[i];
        return '<span role="cell" class="' + tone(r) + '" title="' + title(m) + (r ? ' · ' + r.toFixed(2) : ' · 평점 없음') + '">'
          + (r ? displayRating(r) : '–') + '</span>';
      }).join('');
      const name = p ? '<div role="rowheader"><small>' + (p.number > 0 ? esc(p.number) : '') + '</small><button type="button" data-pid="' + esc(p.name) + '"'
        + (validId(p.id) ? ' data-puid="' + esc(p.id) + '"' : '') + '>' + esc(Y.cleanName(p.name)) + '</button></div>'
        + '<small role="cell">' + esc(fmtPos642(p.pos) || '') + '</small><div role="cell" class="yu5-fmin">' +
        (Number.isFinite(p.minutes) ? p.minutes.toLocaleString('ko-KR') : '–') + '</div>'
        : '<div role="cell" class="yu5-flabel">표본 평균</div><span role="cell"></span><div role="cell" class="yu5-fmin">n=' + list.length + '</div>';
      return '<div class="yu5-frow' + (p ? '' : ' yu5-fsum') + '" role="row">' + name + cells +
        '<b role="cell" title="' + n + '경기 평균">' + avg.toFixed(2) + '</b><div role="cell" title="' +
        (base == null ? '비교할 시즌 평점 없음">–' : '시즌 평균 ' + base.toFixed(2) + '">' + proDelta(avg - base)) +
        '</div><div role="cell" class="yu5-ftrend" data-sort="' + (ratings642.length > 1 ? ratings642.at(-1) - ratings642[0] : '') + '">' + formTrace(line,base,low,high) + '</div></div>';
    }
    const more = list.length - 16;
    const key = '<span class="yu5-fkey">' + ['&lt; 6.5','6.5 이상','6.8 이상','7.1 이상','7.5+'].map((t,i) =>
      '<i class="yu5-t' + (i+1) + '"></i>' + t).join('') + '<i class="yu5-na"></i>평점 없음</span>';
    const filter = starters.length > 0 && starters.length < all.length
      ? '<button type="button" class="yu5-fcut" title="시즌 출전 시간 450분 이상인 선수만 보기" aria-pressed="' + active + '">450분 이상</button>' : '';
    const seg = '<span class="yu5-fseg" role="group" aria-label="기간">' + [[8,'최근 ' + recent.length + '경기'],[0,'시즌 전체']].map(x =>
      '<button type="button" class="yu5-fspan" data-span="' + x[0] + '" aria-pressed="' + (span === x[0]) + '">' + x[1] + '</button>').join('') + '</span>';
    if (!span) return '<details class="card yu5-form yu5-pro"' + (collapsed ? '' : ' open') + '><summary>' +
      proHead('선수단 폼','시즌 전체 평점','<span class="yu5-fop"></span>') + '</summary><div class="yu5-fmeta">' + seg + '<span>경기 이름을 누르면 경기 리포트가 열려요</span></div><div class="yu5-fall">' + Y.modPiece('deep','grass',[d,true]) + '</div></details>';
    return '<details class="card yu5-form yu5-pro"' + (collapsed ? '' : ' open') + '><summary>' +
      proHead('선수단 폼','최근 ' + recent.length + '경기 폼',key + '<span class="yu5-fop"></span>') + '</summary>' +
      '<div class="yu5-fmeta">' + seg + filter + '<span>선수　<b>' + list.length + '명</b></span>' +
      (base == null ? '' : '<span>시즌 평균 평점　<b>' + base.toFixed(2) + '</b>' + (refs.length < list.length ? ' (' + refs.length + '명)' : '') + '</span>') +
      '<span>이전 → 최근　·　H 홈　A 원정</span></div>' +
      '<div role="table" aria-label="선수별 최근 경기 평점" style="--yu5-count:' + recent.length + '">' +
      '<div role="row" class="yu5-frow yu5-fhead"><div role="columnheader">등번호　선수</div><div role="columnheader">위치</div><div role="columnheader" class="yu5-fmin">출전(분)</div>' +
      head + '<div role="columnheader">평균</div><div role="columnheader">시즌 대비</div><div role="columnheader" title="최근 평점에서 첫 평점을 뺀 값">평점 추이</div></div>' +
      list.slice(0,16).map(row).join('') + (more > 0 ? '<div role="rowgroup"' + (expanded ? '' : ' hidden') + '>' + list.slice(16).map(row).join('') + '</div>' : '') +
      row({line:series,avg:meanOf(sample),n:sample.length,base:refs.length === list.length ? base : null}) + '</div>' +
      proFoot('FM 선수 기록 · ' + (active ? '시즌 450분 이상 · ' : '') + '평점 없는 경기 제외',
        '점선은 시즌 평점　·　시즌 대비 = 최근 평균 − 시즌 평점' +
        (more > 0 ? '<button type="button" class="yu5-fmore" aria-expanded="' + expanded + '" data-label="더 보기 · ' + more + '명">' + (expanded ? '접기' : '더 보기 · ' + more + '명') + '</button>' : '')) + '</details>';
  }
  document.addEventListener('toggle', ev => {
    if (ev.target.matches?.('.yu5-form') && ev.target.isConnected) collapsed = !ev.target.open;
  }, true);
  document.addEventListener('click', ev => {
    const btn = ev.target.closest?.('.yu5-form :is(.yu5-fmore,.yu5-fcut,.yu5-fspan)');
    if (!btn) return;
    const card = btn.closest('.yu5-form');
    if (btn.classList.contains('yu5-fspan')) {
      if (!Y.state?.data || Y.matchOn?.()) return;
      span = +btn.dataset.span; collapsed = false;
      const host = card.parentNode;
      card.outerHTML = grid(Y.state.data);
      host.querySelector('.yu5-fspan[data-span="' + span + '"]')?.focus({preventScroll:true});
      return;
    }
    if (btn.classList.contains('yu5-fcut')) {
      if (!Y.state?.data || Y.matchOn?.()) return;
      regulars = btn.getAttribute('aria-pressed') !== 'true';
      expanded = collapsed = false;
      const host = card.parentNode;
      card.outerHTML = grid(Y.state.data);
      host.querySelector('.yu5-fcut')?.focus({preventScroll:true});
      return;
    }
    const group = card.querySelector('[role=rowgroup]');
    expanded = group.hidden;
    group.hidden = !expanded;
    btn.setAttribute('aria-expanded', String(expanded));
    btn.textContent = expanded ? '접기' : btn.dataset.label;
  });
  css(`
    .yu5-form.card.yu5-pro{min-width:0;margin-bottom:12px;padding:0!important;container:yu5-form / inline-size}
    .yu5-form>summary{list-style:none;cursor:pointer}
    .yu5-form>summary::-webkit-details-marker{display:none}
    .yu5-form .yu5-fop:after{content:"펼치기 ▾"}
    .yu5-form[open] .yu5-fop:after{content:"접기 ▴"}
    .yu5-form .yu5-fop,.yu5-form .yu5-fkey,.yu5-form .yu5-fmeta,.yu5-form .yu5-fhead,.yu5-form .yu5-frow small{font-size:11px;font-weight:400;color:var(--yp-m)}
    .yu5-form .yu5-fkey,.yu5-form .yu5-fmeta{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
    .yu5-form .yu5-fkey i{width:12px;height:12px;margin-left:5px}
    .yu5-form .yu5-fmeta{padding:5px 16px;gap:16px;min-height:38px;border-bottom:1px solid var(--yp-l)}
    .yu5-form .yu5-fmeta b{font-size:13px;color:var(--yp-fg)}
    .yu5-form .yu5-fmeta>span:last-child{margin-left:auto}
    .yu5-form .yu5-frow{display:grid;grid-template-columns:minmax(174px,2.95fr) 42px 68px repeat(var(--yu5-count),minmax(0,1fr)) 54px 78px 94px;align-items:center;gap:3px;text-align:right;min-height:clamp(25px,3.3vh,32px);padding:2px 12px;border-bottom:1px solid var(--yp-l)}
    .yu5-form .yu5-frow>[role=rowheader],.yu5-form .yu5-fhead>div:first-child{display:flex;align-items:center;gap:10px;text-align:left}
    .yu5-form [role=rowheader] small{flex:none;width:22px;text-align:right}
    .yu5-form .yu5-frow button,.yu5-form .yu5-fmore,.yu5-form .yu5-fcut{padding:0;min-height:0;white-space:normal;line-height:1.38;background:none;border:none;box-shadow:none;border-radius:0;color:var(--yp-fg);font-family:inherit;font-size:13px;font-weight:600;cursor:pointer;overflow-wrap:anywhere;text-align:left}
    .yu5-form .yu5-fmore{color:var(--yp-t);font-size:11px;margin-left:16px}
    .yu5-form .yu5-fcut{padding:4px 10px;font-size:11px;border:1px solid var(--yp-l)}
    .yu5-form .yu5-fseg{display:inline-flex;border:1px solid var(--yp-l);border-radius:6px;overflow:hidden}
    .yu5-form .yu5-fseg button{padding:5px 12px;min-height:0;border:0;border-radius:0;background:none;box-shadow:none;color:var(--yp-m);font-size:12px;font-weight:700}
    .yu5-form .yu5-fseg button[aria-pressed=true]{background:color-mix(in srgb,var(--yp-a) 18%,transparent);color:var(--yp-fg)}
    .yu5-form .yu5-fall{padding:12px 16px 16px}
    .yu5-form .yu5-fcut[aria-pressed=true]{border-color:var(--yp-t);color:var(--yp-t);background:color-mix(in srgb,var(--yp-a) 10%,transparent)}
    .yu5-form .yu5-frow button:hover,.yu5-form .yu5-fmore:hover,.yu5-form .yu5-fcut:hover{text-decoration:underline}
    .yu5-form .yu5-fmin{padding-right:10px;color:var(--yp-m)}
    .yu5-form .yu5-frow>span[role=cell]{text-align:center;line-height:clamp(20px,2.6vh,26px);font-weight:600}
    .yu5-form .yu5-fhead{min-height:48px;background:color-mix(in srgb,var(--bg) 40%,var(--yp-bg))}
    .yu5-form .yu5-fhead>div:has(>.yu5-fo),.yu5-form .yu5-fhead>div:last-child{text-align:center}
    .yu5-form .yu5-fo{display:flex;align-items:center;justify-content:center;gap:3px;color:var(--yp-fg);font-weight:800}
    .yu5-form .yu5-fcrest{width:14px;height:16px;object-fit:contain}
    .yu5-form .yu5-ftrend svg{display:block;margin:auto;width:100%;height:clamp(18px,2.4vh,24px);color:var(--yp-m)}
    .yu5-form .yu5-frow:has(>[role=rowheader]):is(:hover,:focus-within),.yu5-form .yu5-fsum{background:color-mix(in srgb,var(--yp-a) 6%,var(--yp-bg));box-shadow:inset 3px 0 var(--yp-a)}
    .yu5-form .yu5-frow:is(:hover,:focus-within) button,.yu5-form .yu5-frow:is(:hover,:focus-within) svg,.yu5-form .yu5-fsum svg,.yu5-form .yu5-flabel{color:var(--yp-t)}
    .yu5-form .yu5-fsum{border:0;min-height:36px}
    .yu5-form .yu5-flabel{text-align:left;padding-left:32px;font-weight:800}
    @container yu5-form (max-width:970px){.yu5-form .yu5-frow{grid-template-columns:minmax(144px,2.9fr) 32px 56px repeat(var(--yu5-count),minmax(0,1fr)) 44px 65px 78px;padding-inline:8px}.yu5-form .yu5-fmin{padding-right:4px}}
    @container yu5-form (max-width:850px){.yu5-form .yu5-frow{grid-template-columns:minmax(127px,2.8fr) 32px 52px repeat(var(--yu5-count),minmax(0,1fr)) 42px 62px}.yu5-form .yu5-frow>:last-child,.yu5-form .yu5-fcrest{display:none}}
    @container yu5-form (max-width:700px){.yu5-form .yu5-frow{grid-template-columns:minmax(110px,3fr) repeat(var(--yu5-count),minmax(0,1fr)) 40px}.yu5-form .yu5-frow>:is(:nth-child(2),:nth-child(3),:nth-last-child(2)){display:none}.yu5-form .yu5-fhead small{display:none}}
  `);

  // yu5-matches-pro: official games are newest first in LiveHub. Always show the home score on the left.
  function matches(d, rankBand) {
    const scoreOK = v => Number.isInteger(v) && v >= 0;
    const past = (d.recent || []).filter(g => g && g.opp && !g.friendly && scoreOK(g.gf) && scoreOK(g.ga) && /^[WDL]$/.test(g.res)).slice(0, 6).reverse();
    if (early(d) || past.length < 3) return '<div class="yu5-matches">' + empty('공식전을 3경기 치르면 결과와 일정이 보여요.') + '</div>';
    const next = (d.next || []).filter(g => g && g.opp).slice(0, 5), table = d.table || [];
    const isLeague = g => !g.friendly && g.league !== false && (g.comp ? Y.mcLeagueMatch(d, g) : g.league === true);
    const venue = g => g.home == null ? '장소 미정' : g.home ? '홈' : '원정';
    const count = { W: 0, D: 0, L: 0 };
    let gf = 0, ga = 0, pts = 0, leagueGames = 0;
    const own = d.club || '';
    function side(team) {
      const name = Y.cleanName(team);
      return '<span class="yu5-mclub" title="' + esc(name) + '">' + (team ? Y.teamLogo(d, team, 'yu5-mcrest') : '')
        + '<b>' + esc(name ? short(name) : '우리 팀') + '</b></span>';
    }
    const ours = side(own);
    function result(g) {
      count[g.res]++;
      gf += g.gf; ga += g.ga;
      // Never assign points to knockouts or friendlies.
      const league = isLeague(g);
      if (league) { ++leagueGames; pts += g.res === 'W' ? 3 : g.res === 'D' ? 1 : 0; }
      const opp = side(g.opp), home = g.home !== false;
      const score = (home ? [g.gf, g.ga] : [g.ga, g.gf]).join(' – ');
      const resultKo = g.penWin ? '승부차기 승' : g.penLoss ? '승부차기 패' : Y.resKo(g);
      const title = [g.date, venue(g), g.comp, g.stage, home ? own : g.opp, score, home ? g.opp : own, resultKo].filter(Boolean).join(' · ');
      const comp = league && g.comp === d.division ? '리그' : g.comp;
      const meta = [Y.md(g.date), g.home == null ? '장소 미정' : comp].filter(Boolean).join(' · ');
      return '<li class="yu5-mtile yu5-m' + g.res + '" title="' + esc(title) + '" aria-label="' + esc(title) + '">'
        + '<div class="yu5-mmeta"><span>' + esc(meta) + '</span><b class="yu5-msq">' + (g.penWin || g.penLoss ? esc(Y.resKo(g)) : g.res) + '</b></div>'
        + '<div class="yu5-mscore">' + (home ? ours : opp) + '<strong>' + score + '</strong>' + (home ? opp : ours) + '</div></li>';
    }
    let hasRank = false;
    function fixture(g) {
      const league = isLeague(g);
      const row = league && table.find(r => r && r.team === g.opp);
      const ranked = row && row.played !== 0 && table.length >= 6 && Number.isInteger(row.pos) && row.pos > 0 && row.pos <= table.length;
      // Reuse nextThree's venue adjustment. The rail itself shows the unadjusted league position.
      const band = ranked && g.home != null ? rankBand(row.pos, table.length, g.home) : null;
      const tone = band ? band[0] : 'na';
      const difficulty = band ? ({ h: '높음', m: '보통', e: '낮음' })[tone] : league ? '평가 보류' : g.friendly ? '친선전' : '난이도 제외';
      const place = ranked ? row.pos + '위' : league ? '순위 미정' : g.comp || '';
      const title = [g.date, venue(g), g.opp, g.comp, g.stage, ranked ? place : '', difficulty].filter(Boolean).join(' · ');
      const date = [Y.md(g.date), venue(g)].filter(Boolean).join('　');
      const name = Y.cleanName(g.opp), code = short(name);
      if (ranked) hasRank = true;
      const rail = ranked ? ' style="--yu5-slot:' + (100 / table.length) + '%;--yu5-at:' + ((row.pos - .5) * 100 / table.length) + '%"' : '';
      return '<li class="yu5-mtile yu5-m' + tone + '" title="' + esc(title) + '">'
        + '<div class="yu5-mmeta"><span>' + esc(date) + '</span><b>' + difficulty + '</b></div>'
        + '<div class="yu5-mteam">' + Y.teamLogo(d, g.opp, 'yu5-mcrest') + '<b>' + esc(code) + '</b>'
        + (name.toUpperCase() !== code ? '<span>' + esc(name) + '</span>' : '')
        + '<b class="yu5-mpos">' + esc(place) + '</b></div>'
        + '<div class="yu5-mrail" aria-hidden="true"' + rail + '>' + (ranked ? '<i></i>' : '') + '</div></li>';
    }
    function strip(heading, sub, hint, items, kind) {
      return '<div class="yu5-mrow"><div class="yu5-mheading"><b>' + heading + '</b><span>' + sub + '</span><span>' + hint + '</span></div>'
        + '<ol class="yu5-m' + kind + '" aria-label="' + heading + '">' + items + '</ol></div>';
    }
    const results = past.map(result).join(''), upcoming = next.map(fixture).join('');
    const record = count.W + '승 ' + count.D + '무 ' + count.L + '패　·　' + gf + '득점 ' + ga + '실점';
    const axis = hasRank ? '상대 순위　1위 <i class="yu5-maxis"></i> ' + table.length + '위　·　리그만' : '';
    const st = d.status || {};
    let summary = '', sample = 'FM 공식전 기록 · 최근 ' + past.length + '경기';
    if (leagueGames) {
      const avg = pts / leagueGames;
      summary = proStat('리그 ' + leagueGames + '경기', pts + '점') + proStat('경기당 승점', avg.toFixed(2));
      if (st.played > 0 && Number.isFinite(st.ppg)) summary += '<div class="yu5-mdelta">' + proDelta(avg - st.ppg) + '<small>시즌 대비</small></div>';
      sample += ' · 리그 승점 ' + pts + ' / ' + (3 * leagueGames);
    } else summary = proStat('최근 공식전', past.length + '경기') + proStat('득실차', (gf > ga ? '+' : '') + (gf - ga));
    return '<section class="card yu5-matches yu5-pro" aria-label="일정과 결과">'
      + proHead('경기', '일정과 결과', summary)
      + strip('최근 결과', record, past.every(g => g.home != null) ? '왼쪽 홈　/　오른쪽 원정' : '장소 미정은 우리 팀 점수 먼저', results, 'past')
      + (next.length ? strip('다음 ' + next.length + '경기 난이도', '상대 순위와 홈·원정 반영', axis, upcoming, 'next')
        : empty('다음 경기 일정이 아직 없어요.'))
      + proFoot(sample, 'W 승　D 무　L 패' + (hasRank ? '　·　세로선은 순위 중앙' : '')) + '</section>';
  }
  css(`
    .yu5-matches{order:-1;min-width:0;margin-bottom:12px}
    .yu5-matches.card.yu5-pro{padding:0!important}
    .yu5-matches .yu5-mdelta{display:grid;justify-items:end;gap:2px;line-height:1.25}
    .yu5-matches .yu5-mdelta small,.yu5-matches .yu5-mheading,.yu5-matches .yu5-mmeta,.yu5-matches .yu5-mteam span{color:var(--yp-m);font-size:11px;font-weight:400}
    .yu5-matches .yu5-mrow{padding:0 16px}
    .yu5-matches .yu5-mheading,.yu5-matches .yu5-mmeta,.yu5-matches .yu5-mteam{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
    .yu5-matches .yu5-mheading{justify-content:flex-start;min-height:40px;padding:8px 0;line-height:1.35}
    .yu5-matches .yu5-mheading b{font-size:13px;font-weight:800;color:var(--yp-fg);padding-left:10px;line-height:1;border-left:3px solid var(--yp-a)}
    .yu5-matches .yu5-mheading span:last-child{margin-left:auto}
    .yu5-matches .yu5-mrow ol{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(144px,100%),1fr));gap:8px;list-style:none;margin:0;padding:0}
    .yu5-matches .yu5-mrow .yu5-mnext{grid-template-columns:repeat(auto-fit,minmax(min(172px,100%),1fr))}
    .yu5-matches .yu5-mtile{--yu5-band:var(--yp-m);min-width:0;display:grid;align-content:space-between;gap:6px;padding:8px 12px 10px;line-height:1.3;overflow-wrap:anywhere;background:var(--yp-soft);color:var(--yp-fg)}
    .yu5-matches .yu5-mpast .yu5-mtile{border-top:2px solid color-mix(in srgb,var(--yu5-band) 72%,var(--yp-bg))}
    .yu5-matches .yu5-mW,.yu5-matches .yu5-me{--yu5-band:var(--yp-green)}
    .yu5-matches .yu5-mL,.yu5-matches .yu5-mh{--yu5-band:var(--yp-red)}
    .yu5-matches .yu5-mm{--yu5-band:var(--yp-t)}
    .yu5-matches .yu5-mmeta{flex-wrap:nowrap;gap:4px}
    .yu5-matches .yu5-mmeta b{font-weight:600;color:var(--yu5-band);flex:none}
    .yu5-matches .yu5-mmeta .yu5-msq{min-width:18px;padding-inline:3px;line-height:18px;text-align:center;font-weight:800;background:color-mix(in srgb,var(--yu5-band) 24%,var(--yp-bg));color:color-mix(in srgb,var(--yu5-band) 56%,var(--yp-fg))}
    .yu5-matches .yu5-mscore{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;text-align:center;gap:4px}
    .yu5-matches .yu5-mscore strong{white-space:nowrap;font-size:18px;font-weight:800;letter-spacing:0}
    .yu5-matches .yu5-mclub{display:grid;justify-items:center;gap:2px;font-size:11px;line-height:1.35}
    .yu5-matches .yu5-mclub b{letter-spacing:.02em;font-weight:800}
    .yu5-matches .yu5-mcrest{flex:none;width:20px;height:20px;object-fit:contain}
    .yu5-matches .yu5-mnext .yu5-mtile{gap:10px;padding-bottom:12px}
    .yu5-matches .yu5-mteam{justify-content:start;gap:6px;font-size:13px}
    .yu5-matches .yu5-mteam b{font-weight:800}
    .yu5-matches .yu5-mteam span{flex:1 1 46px;word-break:keep-all}
    .yu5-matches .yu5-mpos{margin-left:auto;text-align:right;font-size:13px;max-width:50%}
    .yu5-matches .yu5-mrail,.yu5-matches .yu5-maxis{display:block;position:relative;height:4px;background:color-mix(in srgb,var(--yp-fg) 22%,var(--yp-soft))}
    .yu5-matches .yu5-mrail{background-image:repeating-linear-gradient(to right,transparent 0 calc(var(--yu5-slot,5%) - 2px),var(--yp-soft) calc(var(--yu5-slot,5%) - 2px) var(--yu5-slot,5%)),linear-gradient(to right,color-mix(in srgb,var(--yu5-band) 55%,transparent) var(--yu5-at,0%),transparent var(--yu5-at,0%))}
    .yu5-matches .yu5-maxis{display:inline-block;width:56px;vertical-align:middle;margin:0 4px}
    .yu5-matches .yu5-maxis:before,.yu5-matches .yu5-mrail i:before{content:"";position:absolute;left:50%;width:1px;height:8px;top:-2px;background:var(--yp-m)}
    .yu5-matches .yu5-mrail i:after{content:"";position:absolute;left:var(--yu5-at);transform:translateX(-50%);top:-3px;width:clamp(3px,calc(var(--yu5-slot) - 2px),8px);height:10px;background:var(--yu5-band)}
    .yu5-matches .yu5-foot{margin-top:16px}
    .yu5-matches .yu5-empty{margin:12px 16px}
  `);

  // yu5-player-pro: reuse the squad index, plotting rated appearances in date order.
  function playerTrend(d, p) {
    const { matches, byId } = ratings(d), points = [];
    (byId.get(keyOf(p)) || []).forEach((r, i) => {
      const m = matches[i];
      if (!m || !Number.isFinite(r) || r <= 0 || r > 10) return;
      const where = m.home == null ? '' : m.home ? '홈' : '원정';
      points.push({ r, code: esc(short(m.opp || '')), tip: esc([m.date, m.opp, where, '평점 ' + r.toFixed(2)].filter(Boolean).join(' · ')) });
    });
    const n = points.length;
    if (n < 3) return '';
    const recent = points.slice(-8), mean = a => a.reduce((s, t) => s + t.r, 0) / a.length;
    const avg = mean(recent), hasSeason = p.rating > 0 && p.rating <= 10;
    const ref = hasSeason ? +p.rating : mean(points), refName = hasSeason ? '시즌 평균' : '기록 평균';
    const kpi = proStat('최근 평균', avg.toFixed(2)) + (hasSeason ? proDelta(avg - ref, 2) : '');
    const heading = proHead('선수 폼', '최근 ' + recent.length + '경기 평점', kpi);
    const chips = recent.map(t => '<span title="' + t.tip + '" aria-label="' + t.tip + '"><b class="' + tone(t.r) + '">'
      + displayRating(t.r) + '</b><small>' + t.code + '</small></span>').join('');
    // Include the FM reference off the recorded range. Even a flat series needs a non-zero axis.
    const values = points.map(t => t.r);
    let lo = Math.floor(Math.min(ref, ...values)), hi = Math.ceil(Math.max(ref, ...values));
    if (lo === hi) { lo = Math.max(0, lo - 1); hi = Math.min(10, hi + 1); }
    const x = i => 28 + i * 333 / (n - 1), y = v => 39 - 32 * (v - lo) / (hi - lo);
    const rules = [lo, (lo + hi) / 2, hi].map(v => '<path d="M28 ' + y(v) + 'h333" stroke="var(--yp-l)"/>'
      + '<text x="24" y="' + (y(v) + 4) + '" text-anchor="end">' + v.toFixed(1) + '</text>').join('');
    const line = [], dots = points.map((t, i) => {
      const cx = x(i).toFixed(1), cy = y(t.r).toFixed(1);
      line.push(cx + ',' + cy);
      return '<circle cx="' + cx + '" cy="' + cy + '" r="' + (i === n - 1 ? 3.4 : 2.5)
        + '" fill="' + (i === n - 1 ? 'var(--yp-a)' : 'transparent') + '"><title>' + t.tip + '</title></circle>';
    });
    const ticks = [0, Math.round((n - 1) / 3), Math.round(2 * (n - 1) / 3), n - 1];
    const labels = [...new Set(ticks)].map(i => '<span style="left:' + (x(i) / 4).toFixed(1) + '%">' + (i + 1) + (i === n - 1 ? '경기' : '') + '</span>').join('');
    const last = points[n - 1].r, desc = '시즌 평점 흐름 · ' + n + '경기 · ' + refName + ' ' + ref.toFixed(2) + ' · 최근 ' + last.toFixed(2);
    const svg = '<svg class="yu5-p-line" viewBox="0 0 400 46" role="img" aria-label="' + desc + '">'
      + rules + '<path d="M28 ' + y(ref).toFixed(1) + 'h333" stroke="var(--yp-m)" stroke-dasharray="3 4"/>'
      + '<polyline points="' + line.join(' ') + '" fill="none" stroke="var(--yp-a)" stroke-width="1.8" stroke-linejoin="round"/>'
      + dots.join('') + '<text class="yu5-p-last" x="369" y="' + (y(last) + 4).toFixed(1) + '">' + last.toFixed(1) + '</text></svg>';
    return '<div class="yu5-p-trend">' + heading + '<div class="yu5-p-chips">' + chips + '</div>'
      + '<div class="yu5-p-plot">' + svg + '<div class="yu5-p-ticks" aria-hidden="true">' + labels + '</div></div>'
      + proFoot('FM 선수 기록 · 평점 ' + n + '경기', '<i class="yu5-p-dash"></i>' + refName + ' <b>' + ref.toFixed(2) + '</b>') + '</div>';
  }

  // yu5-player-pro: use Stats room columns, sample gates, per-90 and % conversions.
  // Keep this team-only block independent of any future league comparison.
  function playerRanks(d, p, cats, value, format) {
    const keeper = q => Y.dkKey(q) === 'GK';
    const gk = keeper(p), squad = (d.squad || []).filter(q => q && q.name);
    const byKey = new Map(), names = new Map(), cols = new Map();
    squad.forEach(q => {
      const name = Y.cleanName(q.name);
      names.set(name, (names.get(name) || 0) + 1);
    });
    ((d.stats && d.stats.players) || []).forEach(row => {
      if (!row || !row.s) return;
      const k = keyOf(row);
      byKey.set(k, byKey.has(k) ? null : row.s);
    });
    const rows = squad.filter(q => keeper(q) === gk && !q.loanedOut && q.minutes >= 90).map(q => {
      const k = keyOf(q), name = Y.cleanName(q.name), unique = names.get(name) === 1;
      const s = byKey.has(k) && (unique || k[0] !== '@') ? byKey.get(k) : unique && byKey.get('@' + name);
      return { q, s: s || {}, mins: q.minutes, goals: q.goals, assists: q.assists, rating: q.rating, starts: q.starts };
    });
    const me = rows.find(r => r.q === p);
    if (!me || rows.length < 2) return '';
    cats.forEach(c => c.cols.forEach(col => cols.set(col.k, col)));
    cols.set('rating', { k: 'rating', t: '평균 평점', sq: 1, d: 2 });
    cols.set('starts', { k: 'starts', t: '선발', sq: 1 });
    const picks = {
      ST: ['goals', 'sotp', 'hdp'], CB: ['tkc', 'int', 'hdp'], GK: ['svp', 'sv', 'cs'],
      FB: ['crc', 'tkc', 'int'], DM: ['int', 'tkc', 'pcp'], CM: ['pcp', 'kp', 'prog'],
      AM: ['kp', 'cc', 'assists'], W: ['assists', 'drb', 'kp']
    };
    const pos = Y.dkKey(p), group = gk ? 'GK' : (picks[p.group] && p.group) || ({ LB: 'FB', RB: 'FB', CDM: 'DM', CAM: 'AM', RW: 'W', LW: 'W' }[pos] || pos);
    const keys = new Set([...(picks[group] || picks.CM), 'rating', 'mins', 'starts']);
    const bars = [], gates = new Set();
    for (const k of keys) {
      const c = cols.get(k), per90 = k === 'goals' || k === 'assists' || k === 'sv';
      if (!c) continue;
      const get = r => {
        if (c.minN && !(r.s[c.minN[0]] >= c.minN[1])) return null;
        if ((k === 'sotp' && r.s.sot == null) || (k === 'hdp' && r.s.hdc == null)) return null;
        const v = value(r, c, per90);
        return Number.isFinite(v) && v >= 0 && !(c.pct && v > 100) && !(k === 'rating' && (!v || v > 10)) ? v : null;
      };
      const mine = get(me);
      if (mine == null) continue;
      const vals = rows.map(get).filter(v => v != null);
      if (vals.length < 2) continue;
      const rank = 1 + vals.filter(v => v > mine).length, tied = vals.filter(v => v === mine).length > 1;
      // Both the bar and the mean tick share a value axis; ranks use the unrounded observations.
      const mean = vals.reduce((s, v) => s + v, 0) / vals.length;
      const max = c.pct ? 100 : k === 'rating' ? 10 : Math.max(1, Math.ceil(Math.max(...vals)));
      const unit = c.pct ? '%p' : k === 'mins' ? '분' : '', digits = c.pct ? 1 : (per90 || k === 'rating') ? 2 : 1;
      const label = (k === 'sotp' ? '슈팅 정확도' : k === 'mins' ? '출전 시간' : c.t) + (per90 ? ' / 90분' : '');
      const number = c.pct ? mine.toFixed(1) + '%' : k === 'mins' ? mine + '분' : format(mine, c, per90);
      const average = mean.toFixed(digits) + (c.pct ? '%' : unit);
      const gate = c.minN && (c.minN[2] + ' ' + c.minN[1] + '회 이상');
      if (gate) gates.add(gate);
      const tip = [label, gate, vals.length + '명 중 ' + (tied ? '공동 ' : '') + rank + '위',
        '막대 0–' + max + (c.pct ? '%' : unit), '평균 ' + average].filter(Boolean).join(' · ');
      const place = '<span class="yu5-p-place">' + (tied ? '<small>공동</small>' : '') + '<b>' + rank + '위</b><small>/ ' + vals.length + '명</small></span>';
      const track = '<div class="yu5-p-track" aria-hidden="true"><i style="width:' + (100 * mine / max).toFixed(2)
        + '%"></i><u style="left:' + (100 * mean / max).toFixed(2) + '%"></u></div>';
      bars.push('<div class="yu5-p-row" title="' + esc(tip) + '">' + place
        + '<div class="yu5-p-measure"><div><span>' + esc(label) + '</span><b>' + esc(number)
        + '</b><small>평균 ' + esc(average) + '</small></div>' + track + '</div>' + proDelta(mine - mean, digits, unit) + '</div>');
      if (bars.length === 3) break;
    }
    if (!bars.length) return '';
    const key = '<span class="yu5-p-legend"><i></i>비교군 평균</span><span class="yu5-p-vs">평균 대비</span>';
    const foot = 'FM 선수 통계 · ' + (gk ? '골키퍼' : '필드 선수') + ' 90분 이상';
    return '<div class="yu5-p-ranks">' + proHead('순위', '팀 안 순위', key) + bars.join('')
      + proFoot(foot, gates.size ? esc([...gates].join(' · ')) : '높을수록 상위') + '</div>';
  }

  // yu5-player-pro: condition and sharpness are public percentages already in the squad snapshot.
  function readyStats(d) {
    const pct = n => Number.isFinite(n) && n >= 0 && n <= 100;
    const sample = (d.squad || []).filter(p => p && pct(p.cond) && pct(p.sharp));
    if (!sample.length) return null;
    return { sample, c:meanOf(sample.map(p => p.cond)), s:meanOf(sample.map(p => p.sharp)) };
  }
  function playerReady(d, p) {
    const data = readyStats(d);
    if (!data || !data.sample.includes(p)) return '';
    const bar = (label,v,mean) => '<div class="yu5-p-fitline"><span>' + label + '</span><div class="yu5-p-track" title="선수단 평균 ' +
      mean.toFixed(1) + '%"><i style="width:' + v + '%"></i><u style="left:' + mean + '%"></u></div><b>' + v + '%</b></div>';
    return '<section class="yu5-pro yu5-p-fit"><b>경기 준비 상태</b>' + bar('체력', p.cond, data.c) +
      bar('경기 감각', p.sharp, data.s) + '<small>세로선은 선수단 평균　n=' + data.sample.length + '</small></section>';
  }
  function player(d, p, cats, value, format) {
    if (!p || !d || (Y.matchOn && Y.matchOn())) return '';
    const trend = playerTrend(d, p);
    const bars = (trend || (!early(d) && p.apps >= 3)) && playerRanks(d, p, cats, value, format);
    return '<section class="yu5-player yu5-pro">' + (trend || empty('평점이 3경기 쌓이면 흐름을 보여요.'))
      + (bars || (trend ? empty('비교할 동료의 기록이 더 필요해요.') : '')) + '</section>' + (trend ? playerReady(d, p) : '');
  }

  css(`
  #drawer.dp-wide #drawerCard.drawer-card .dp-board:has(>.yu5-player){
    grid-template-columns:minmax(248px,.73fr) minmax(0,1fr) minmax(0,1.22fr);
    grid-template-areas:"hero kpi rings" "hero radar player" "val radar chase" "bars bars bars";
    grid-template-rows:auto auto 1fr auto
  }
  @media(min-width:1081px){
    #drawer.dp-wide #drawerCard.drawer-card .dp-board:has(>.yu5-p-fit){
      grid-template-areas:"hero kpi rings" "hero radar player" "fit radar player" "val . chase" "bars bars bars";
      grid-template-rows:auto auto auto auto auto
    }
    .dp-board>section.yu5-p-fit{grid-area:fit}
  }
  .dp-board>section.yu5-p-fit{display:grid;align-content:center;align-self:start;gap:10px;border-radius:2px;padding:14px}
  .yu5-p-fit .yu5-p-fitline{display:grid;grid-template-columns:53px 1fr 40px;align-items:center;gap:8px;font-size:11px;color:var(--yp-m)}
  .yu5-p-fit .yu5-p-fitline b{font-size:13px;color:var(--yp-fg);text-align:right}
  .yu5-p-fit small{display:block;font-size:11px;color:var(--yp-m);text-align:right}
  #drawer.dp-wide .dp-board:has(>.yu5-player.yu5-pro) .dp-rings{align-self:stretch;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:16px}
  /* Keep the existing meter values, labels and tooltips, in the compact profile only. */
  #drawer.dp-wide .dp-board:has(>.yu5-player.yu5-pro)>:is(.dp-hero,.dp-radar,.dp-kpi,.dp-rings,.dp-chase){border-radius:2px}
  #drawer.dp-wide .dp-board:has(>.yu5-player.yu5-pro) .dp-hero{min-height:0;align-self:start}
  #drawer.dp-wide .dp-board:has(>.yu5-p-fit) .dp-hero{align-self:stretch}
  #drawer.dp-wide .dp-board:has(>.yu5-p-fit) .dp-hero :is(img,.pd-face){margin:16px auto;background:var(--soft);border-radius:2px;width:128px;height:128px}
  #drawer.dp-wide .dp-board:has(>.yu5-p-fit) .dp-hero :is(dt,dd){padding:5px 0;border-top:1px solid var(--hair,var(--line))}
  #drawer.dp-wide .dp-board:has(>.yu5-player.yu5-pro) .dp-hero h2{font-size:20px;max-width:calc(100% - 68px)}
  #drawer.dp-wide .dp-board:has(>.yu5-player.yu5-pro) .dp-no{font-size:36px}
  #drawer.dp-wide .dp-board:has(>.yu5-player.yu5-pro) .dp-ring{grid-template-columns:minmax(0,1fr);align-content:center;justify-items:stretch;text-align:right;gap:6px}
  #drawer.dp-wide .dp-board:has(>.yu5-player.yu5-pro) .dp-ring span{grid-area:1/1;font-size:11px}
  #drawer.dp-wide .dp-board:has(>.yu5-player.yu5-pro) .dp-ring b{grid-area:2/1;font-size:18px}
  #drawer.dp-wide .dp-board:has(>.yu5-player.yu5-pro) .dp-ring meter{grid-area:3/1;height:4px;width:100%;border-radius:0;background:linear-gradient(to right,var(--acc) calc(var(--p)*1%),var(--line) 0)}
  .dp-board>section.yu5-player.yu5-pro{grid-area:player;display:grid;gap:10px;min-width:0;margin:0;padding:0;border:0;background:none;box-shadow:none;container-type:inline-size}
  .yu5-player .yu5-p-trend,.yu5-player .yu5-p-ranks{min-width:0;background:var(--yp-bg);border:1px solid var(--yp-l);border-radius:2px}
  .yu5-player.yu5-pro .yu5-head{min-height:52px;padding:8px 14px;gap:8px}
  .yu5-player.yu5-pro .yu5-title strong{font-size:18px}
  .yu5-player.yu5-pro .yu5-foot{min-height:30px;padding:6px 12px;gap:4px 8px;flex-wrap:wrap;font-size:11px}
  .yu5-player .yu5-foot b{color:var(--yp-fg);margin-left:4px}
  .yu5-player .yu5-p-chips{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px;padding:10px 12px 6px}
  .yu5-player .yu5-p-chips>span{display:grid;gap:4px;text-align:center;min-width:0}
  .yu5-player .yu5-p-chips b{font-size:13px;line-height:25px;font-weight:800}
  .yu5-player .yu5-p-chips small{color:var(--yp-m);font-size:11px;line-height:14px;letter-spacing:.02em;font-weight:600;overflow-wrap:anywhere}
  .yu5-player .yu5-p-plot{max-width:400px;width:calc(100% - 24px);margin:0 auto 6px}
  .yu5-player .yu5-p-line{display:block;width:100%;max-width:400px;height:auto;max-height:46px}
  .yu5-player .yu5-p-line text{fill:var(--yp-m);font-family:inherit;font-size:11px}
  .yu5-player .yu5-p-line .yu5-p-last{fill:var(--yp-t);font-weight:800}
  .yu5-player .yu5-p-ticks{height:15px;line-height:15px;position:relative;font-size:11px;color:var(--yp-m)}
  .yu5-player .yu5-p-ticks span{position:absolute;transform:translateX(-50%);white-space:nowrap}
  .yu5-player .yu5-p-dash{display:inline-block;width:12px;border-top:1px dashed currentColor;margin-right:6px;vertical-align:middle}
  .yu5-player .yu5-p-legend,.yu5-player .yu5-p-vs{font-size:11px;color:var(--yp-m);font-weight:600}
  .yu5-player .yu5-p-vs{border-left:1px solid var(--yp-l);padding-left:12px}
  .yu5-player .yu5-p-legend i{display:inline-block;background:var(--yp-fg);width:2px;height:10px;vertical-align:middle;margin-right:6px}
  .yu5-player .yu5-p-row{display:grid;grid-template-columns:78px minmax(0,1fr) 76px;gap:10px;align-items:center;margin:0 12px;min-height:50px;line-height:1.35;padding:8px 0;box-sizing:border-box;font-size:13px;text-align:right}
  .yu5-player .yu5-p-row+.yu5-p-row{border-top:1px solid var(--yp-l)}
  .yu5-player .yu5-p-row small{font-size:11px;font-weight:400;white-space:nowrap;color:var(--yp-m)}
  .yu5-player .yu5-p-place{display:flex;align-items:baseline;gap:0 4px;flex-wrap:wrap;white-space:nowrap;text-align:left}
  .yu5-player .yu5-p-place b{font-size:18px;font-weight:800}
  .yu5-player .yu5-p-measure>div:first-child{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;margin-bottom:7px}
  .yu5-player .yu5-p-measure span{font-weight:600;margin-right:auto;text-align:left}
  .yu5-player .yu5-p-measure b{font-weight:800}
  :is(.yu5-player,.yu5-p-fit) .yu5-p-track{position:relative;height:6px;background:color-mix(in srgb,var(--yp-fg) 14%,var(--yp-bg))}
  :is(.yu5-player,.yu5-p-fit) .yu5-p-track i{display:block;height:100%;background:var(--yp-a)}
  :is(.yu5-player,.yu5-p-fit) .yu5-p-track u{position:absolute;height:12px;width:2px;top:-3px;transform:translateX(-1px);background:var(--yp-fg);box-shadow:0 0 0 1px var(--yp-bg)}
  .yu5-player .yu5-p-row>.yu5-delta{font-size:11px;justify-self:end;white-space:nowrap}
  @container(max-width:414px){
    .yu5-player .yu5-p-row{grid-template-columns:66px minmax(0,1fr) 68px;gap:8px}
    .yu5-player.yu5-pro .yu5-head,.yu5-player.yu5-pro .yu5-foot{padding-inline:10px}
    .yu5-player .yu5-p-chips{gap:2px;padding-inline:8px}
    .yu5-player .yu5-p-chips small{letter-spacing:0}
  }

  @media(max-width:1080px){
    .dp-board>section.yu5-p-fit{grid-column:1/-1}
    #drawer.dp-wide #drawerCard.drawer-card .dp-board:has(>.yu5-player){grid-template-columns:repeat(2,minmax(0,1fr));grid-template-areas:"hero kpi" "hero rings" "radar player" "radar chase" "val val" "bars bars";grid-template-rows:none}
  }
  @media(max-width:860px){
    #drawer.dp-wide #drawerCard.drawer-card .dp-board:has(>.yu5-player){grid-template-columns:minmax(0,1fr);grid-template-areas:"hero" "kpi" "rings" "radar" "player" "val" "chase" "bars"}
  }`);

  // yu5-training-pro: use only paired percentages from the pre-match squad snapshot.
  function trReadiness(d) {
    const data = readyStats(d);
    if (!data) return '';
    const { sample, c, s } = data, count = sample.length;
    const low = sample.slice().sort((a, b) => a.cond - b.cond || a.sharp - b.sharp).slice(0, 3);
    const groups = new Map();
    for (const p of sample) {
      const k = p.cond + '/' + p.sharp;
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(p);
    }
    // Choose independent ticks per axis. Keep 100% visible even if the whole team is fit.
    const step = k => {
      const min = sample.reduce((n, p) => Math.min(n, p[k]), 100);
      return [2, 5, 10, 15, 20, 25].find(t => 100 - 4 * t <= min);
    };
    const dx = step('cond'), dy = step('sharp');
    const X = v => +(258 - (100 - v) * 56 / dx).toFixed(2);
    const Yp = v => +(22 + (100 - v) * 24 / dy).toFixed(2);
    const txt = (x, y, t, anchor = 'middle') => '<text x="' + x + '" y="' + y + '" text-anchor="' + anchor + '">' + esc(String(t)) + '</text>';
    const line = (x, y, u, v) => '<line x1="' + x + '" x2="' + u + '" y1="' + y + '" y2="' + v + '"/>';
    let graph = txt(4, 11, '경기 감각 (%)', 'start') + txt(317, 135, '체력 (%)', 'end');
    for (let i = 0; i <= 4; i++) {
      const a = 100 - dx * i, b = 100 - dy * i;
      graph += line(X(a), 22, X(a), 118) + txt(X(a), 135, a) + line(34, Yp(b), 258, Yp(b)) + txt(24, Yp(b) + 4, b, 'end');
    }
    graph += '<g class="yu5-trmeans">' + line(X(c), 18, X(c), 118) + line(34, Yp(s), 258, Yp(s)) + '</g>';
    const tags = [];
    for (const group of groups.values()) {
      const p = group[0], x = X(p.cond), y = Yp(p.sharp), n = group.length, hot = group.some(q => low.includes(q));
      const title = group.map(q => q.name).join(', ') + ' · 체력 ' + p.cond + '% · 경기 감각 ' + p.sharp + '%';
      const grouped = n > 1 && !sample.some(q => (q.cond !== p.cond || q.sharp !== p.sharp) &&
        Math.abs(X(q.cond)-x) < 11 && Math.abs(Yp(q.sharp)-y) < 11);
      const r = grouped ? (n < 10 ? 8 : 10) : (hot ? 3.8 : n > 1 ? 3.5 : 2.4);
      graph += '<g class="yu5-trdot' + (hot ? ' yu5-trwatch' : '') + '"><title>' + esc(title) + '</title><circle cx="' + x + '" cy="' + y + '" r="' + r + '"/>' +
        (grouped ? txt(x, y + 3.5, n) : '') + '</g>';
      if (hot && n === 1 && p.name) {
        const last = String(p.name).trim().split(/\s+/).pop();
        // Label only when the text fits beside the actual point without masking the other observations.
        const width = Array.from(last).reduce((n,ch) => n + (ch.charCodeAt(0) < 128 ? 7.5 : 11), 0);
        for (const [side,dy] of [[1,-6],[-1,-6],[1,14],[-1,14]]) {
          const u = x + 8 * side, v = y + dy, left = side < 0 ? u - width : u, right = left + width;
          if (v < 20 || v > 119 || left < 29 || right > 314 || width > 70) continue;
          if (tags.some(t => Math.abs(t.v - v) < 14 && left < t.right + 3 && right > t.left - 3)) continue;
          if (sample.some(q => q !== p && X(q.cond) > left - 8 && X(q.cond) < right + 8 &&
            Yp(q.sharp) > v - 18 && Yp(q.sharp) < v + 10)) continue;
          tags.push({left,right,v,text:txt(u,v,last,side > 0 ? 'start' : 'end')});
          break;
        }
      }
    }
    const rows = low.map(p => {
      const attrs = p.name ? ' data-pid="' + esc(p.name) + '"' + (validId(p.id) ? ' data-puid="' + esc(String(p.id)) + '"' : '') : '';
      return '<div class="yu5-trrow"' + attrs + '><span title="' + esc(p.name || '') + '"><small>' + esc(fmtPos642(p.pos) || '') + '</small>' +
        esc(p.name || '–') + '</span><b>' + p.cond + '%</b>' + proDelta(p.cond - c, 1, '%p') + '<b>' + p.sharp + '%</b></div>';
    }).join('');
    return '<section class="yu5-trpanel yu5-trready">' + proHead('준비 상태', '선수단 상태', '<small>n=' + count + '</small>') +
      '<div class="yu5-travgs">' + proStat('평균 체력', c.toFixed(1) + '%') + proStat('평균 경기 감각', s.toFixed(1) + '%') + '</div>' +
      '<svg class="yu5-trscatter" role="img" aria-label="체력과 경기 감각 분포 · 점선은 선수단 평균" viewBox="0 0 320 140">' + graph +
      '<g class="yu5-trtags">' + tags.map(t => t.text).join('') + '</g></svg>' +
      '<div class="yu5-trtable"><div class="yu5-trrow yu5-trcols"><b>체력 하위 ' + low.length + '명</b><span>체력</span><span>평균 대비</span><span>경기 감각</span></div>' + rows + '</div>' +
      proFoot('FM 선수단 · ' + count + '명', '점선은 평균 · 숫자는 인원수') + '</section>';
  }
  // yu5-training-v1: one view-only week. Relative bar heights are not measured workload.
  function training(d) {
    const week = (d.training?.week || []).slice(0, 7);
    const text = x => /^\d+$/.test(String(x?.session || '').trim()) ? '' : String(x?.session || '').trim();
    const base = Date.parse(String(d.gameDate || '').slice(0, 10));
    const day = 86400000, days = '일월화수목금토';
    const fixtures = new Map();
    for (const g of [...(d.next || []), ...(d.recent || [])]) {
      const at = Date.parse(String(g?.date || '').slice(0, 10));
      if (Number.isFinite(at)) fixtures.set(at, g);
    }
    // FM often gives numeric session IDs only. Keep the existing rolling seven-day forecast then.
    const named = week.some(x => text(x) || x?.intensity != null);
    const scheduled = named || week.some(x => x?.opponent);
    if (!scheduled && (!Number.isFinite(base) || !Array.from(fixtures.keys()).some(x => x >= base - day && x <= base + 7 * day))) return '<div class="yu5-week-empty">이번 주 훈련 일정이 아직 없어요.</div>';
    let today = scheduled ? week.findIndex(x => x?.today) : 0;
    if (today < 0 && Number.isFinite(base)) {
      const wd = new Date(base).getUTCDay();
      today = week.findIndex(x => String(x?.day || '').startsWith(days[wd]));
      if (today < 0) today = week.some(x => x?.past) ? week.filter(x => x?.past).length : (wd + 6) % 7;
    }
    function load(x, s) {
      if (/휴식|휴무|\brest\b|day off/i.test(s)) return [8, 'rest', '완전 휴식'];
      if (/준비|대비|prep/i.test(s)) return [35, 'low', '경기 준비'];
      if (/회복|recover/i.test(s)) return [30, 'low', '회복'];
      const level = String(x.intensity ?? s).trim();
      let h = 60;
      if (/^\d+(?:\.\d+)?%?$/.test(level)) {
        const n = parseFloat(level);
        h = Math.max(8, Math.min(95, Math.round(n <= 1 && !level.endsWith('%') ? n * 100 : n)));
      } else if (/고강도|높|강함|강훈련|(?:^|\s)강$|high|heavy|intense/i.test(level)) h = 82;
      else if (/저강도|낮|약함|가벼|(?:^|\s)약$|light|low/i.test(level)) h = 38;
      const label = h > 70 ? '강' : h < 45 ? '약' : '보통';
      return [h, h > 70 ? 'high' : h < 45 ? 'low' : 'mid', s && s.length <= 6 && s !== '훈련' && /[가-힣]/.test(s) ? s : '훈련 ' + label];
    }
    let games = 0, rests = 0, total = 0;
    const waiting = early(d);
    // tr-once-v1 (PC 12-23 버밍엄: '수 WHU A, 목 WHU ?, 토 번리 H, 일 번리 ?', four matches in a week with two): FM's training week
    //   can name the opponent on another cell than the fixture's own date. A fixture FM lists by date is the match; the same
    //   opponent named on a neighbouring training cell is not a second one.
    const same = n => String(n || '').replace(/\s+/g, '').toLowerCase();
    const dated = new Set(); for (let i = 0; i < 7; i++) { const f = fixtures.get(base + (i - today) * day); if (f?.opp) dated.add(same(f.opp)); }
    const cells = Array.from({ length: 7 }, (_, i) => {
      const x = scheduled && week[i] || {}, at = base + (i - today) * day;
      const dt = new Date(at), date = Number.isFinite(at) ? days[dt.getUTCDay()] + ' ' + dt.getUTCDate() : x.day || '–';
      const g = fixtures.get(at), s = text(x);
      const echo = !g && !!x.opponent && dated.has(same(x.opponent));
      const match = !!(g || (x.opponent && !echo) || (!echo && /^(경기|경기일|match(?: day)?)$/i.test(s)));
      const opp = String(g?.opp || x.opponent || '경기');
      const home = g?.home ?? x.home;
      const side = home === true ? 'H' : home === false ? 'A' : '?';
      const named1 = j => scheduled && week[j]?.opponent && !(dated.has(same(week[j].opponent)) && !fixtures.has(base + (j - today) * day));
      const after = fixtures.has(at - day) || named1(i - 1);
      const before = fixtures.has(at + day) || named1(i + 1);
      const session = s || (x.intensity != null ? '훈련' : after ? '완전 휴식' : before ? '경기 준비' : '훈련');
      const [height, kind, label] = match ? [100, 'game', opp] : load(x, session);
      if (match) games++;
      if (kind === 'rest') rests++;
      const info = match ? [opp, {H:'홈', A:'원정', '?':'장소 미정'}[side], g?.comp, s] : [label, s !== label && s, x.intensity];
      const title = [date, i === today && '오늘', ...info, '상대 강도 ' + height].filter(Boolean).join(' · ');
      total += height;
      const crest = match && opp !== '경기' && !waiting ? Y.teamLogo?.(d, opp, 'yu5-trcrest') || '' : '';
      const caption = match ? crest + esc(short(opp)) + ' · ' + side : esc(label);
      return '<div role="listitem" class="yu5-tday yu5-t' + kind + (x.past ? ' yu5-tpast' : '') + '"' +
        (i === today ? ' aria-current="date"' : '') + ' title="' + esc(title) + '" aria-label="' + esc(title) + '">' +
        (waiting ? '' : '<div class="yu5-ttrack" aria-hidden="true"><i style="height:' + height + '%"><b>' + height + '</b></i></div>') +
        '<span class="yu5-trdate">' + esc(date) + (i === today ? ' 오늘' : '') + '</span><strong>' + caption + '</strong></div>';
    }).join('');
    const strip = '<div class="yu5-tweek" role="list" aria-label="이번 주 일정">' + cells + '</div>';
    if (waiting) return '<details class="yu5-training yu5-pro"><summary class="yu5-empty">3경기 후 강도 표시 · 이번 주 일정 보기</summary>' + strip + '</details>';
    const avg = (total / 7).toFixed(1);
    const ticks = [0, 25, 50, 75, 100].map(n => '<span style="bottom:' + n + '%">' + n + '</span>').join('');
    const axes = '<div aria-hidden="true" class="yu5-traxis">' + ticks + '<i style="bottom:' + avg + '%"></i></div>';
    const key = '<div class="yu5-trkey"><span class="yu5-tgame">경기</span><span>훈련</span><span class="yu5-tlow">준비·회복</span>' +
      '<span class="yu5-trest">휴식</span><span class="yu5-trmean">평균 ' + avg + '</span></div>';
    const source = named ? 'FM 훈련 일정' : 'FM 경기 일정';
    const readiness = trReadiness(d);
    return '<div class="yu5-training yu5-pro"><div class="yu5-trpair' + (readiness ? '' : ' yu5-trsolo') + '">' +
      '<section class="yu5-trpanel yu5-trload">' +
      proHead('훈련 강도', '이번 주 훈련 강도', proStat('주간 평균', avg) + proStat('경기', games + '회')) + key +
      '<div class="yu5-trchart">' + axes + strip + '</div>' +
      '<div class="yu5-trnote"><b>주간 구성</b>훈련·준비 ' + (7 - games - rests) + '일　경기 ' + games + '일　완전 휴식 ' + rests + '일</div>' +
      proFoot(source + ' · 7일 · 경기일 100 기준 상대 강도 추정', 'H 홈　A 원정') +
      '</section>' + readiness + '</div></div>';
  }
  css(`
    @media(min-width:1500px) {
      #view-training.view.view[data-trt="week"]:has(>.trn-wk .yu5-trready):has(>.trn-chk) { grid-template-columns:minmax(0,2fr) minmax(336px,1fr) }
    }
    .yu5-training.yu5-pro { container:yu5-tr / inline-size; --yu5-trfill:color-mix(in srgb,var(--yp-fg) 68%,var(--yp-bg)); min-width:0 }
    .yu5-training > summary { color:var(--yp-m); cursor:pointer; font-size:13px }
    .yu5-training .yu5-trpair { display:grid; grid-template-columns:minmax(0,1fr) minmax(316px,35%); gap:12px }
    .yu5-training .yu5-trsolo { grid-template-columns:minmax(0,1fr) }
    .yu5-training .yu5-trpanel { display:flex; min-width:0; flex-direction:column; border:1px solid var(--yp-l); background:var(--yp-bg) }
    .yu5-training .yu5-trpanel .yu5-foot { margin-top:auto; font-size:11px }
    .yu5-training .yu5-trkey,.yu5-training .yu5-travgs,.yu5-training .yu5-trnote { display:flex; align-items:center; flex-wrap:wrap; gap:4px 12px; padding:8px 12px }
    .yu5-training .yu5-trkey { min-height:40px; color:var(--yp-m); font-size:11px }
    .yu5-training .yu5-trkey span { display:flex; gap:5px; align-items:center }
    .yu5-training .yu5-trkey span:before { content:""; width:11px; height:11px; background:var(--yu5-trfill) }
    .yu5-training .yu5-trkey .yu5-trmean { margin-left:auto }
    .yu5-training .yu5-trkey .yu5-trmean:before { width:14px; height:0; border-top:1px dashed currentColor }
    .yu5-training .yu5-tgame { --yu5-trfill:repeating-linear-gradient(125deg,var(--yp-a) 0 4px,color-mix(in srgb,var(--yp-a) 65%,var(--yp-bg)) 4px 6px) }
    .yu5-training .yu5-tlow { --yu5-trfill:color-mix(in srgb,var(--yp-fg) 44%,var(--yp-bg)) }
    .yu5-training .yu5-trest { --yu5-trfill:color-mix(in srgb,var(--yp-fg) 27%,var(--yp-bg)) }
    .yu5-training .yu5-trchart { position:relative; margin:0 12px 8px 42px; --yu5-bar:clamp(116px,14vh,158px) }
    .yu5-training .yu5-traxis { position:absolute; top:28px; left:0; right:0; height:var(--yu5-bar); pointer-events:none }
    .yu5-training .yu5-traxis span { position:absolute; right:0; width:100%; height:0; border-top:1px solid var(--yp-l); text-indent:-30px; line-height:0; color:var(--yp-m); font-size:11px }
    .yu5-training .yu5-traxis i { position:absolute; width:100%; left:0; height:0; border-top:1px dashed var(--yp-m); z-index:1 }
    .yu5-training .yu5-tweek { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:2px }
    .yu5-training .yu5-tday { text-align:center; min-width:0; padding:28px 2px 8px; overflow-wrap:anywhere }
    details.yu5-training .yu5-tday { padding-top:4px }
    .yu5-training .yu5-tday[aria-current] { box-shadow:inset 0 0 0 1px var(--yp-a); background:color-mix(in srgb,var(--yp-a) 5%,transparent) }
    .yu5-training .yu5-ttrack { display:flex; justify-content:center; align-items:flex-end; height:var(--yu5-bar) }
    .yu5-training .yu5-ttrack i { display:block; width:44%; max-width:52px; position:relative; background:var(--yu5-trfill); font-style:normal }
    .yu5-training .yu5-ttrack b { position:absolute; inset:auto -12px calc(100% + 4px); white-space:nowrap; background:var(--yp-bg); text-align:center; color:var(--yp-fg); font-size:13px; font-weight:800; line-height:1.3; z-index:2 }
    .yu5-training .yu5-trdate { display:block; margin:8px 0 4px; font-size:11px; color:var(--yp-m); font-weight:600 }
    .yu5-training .yu5-tday[aria-current] .yu5-trdate,.yu5-training .yu5-tgame b { color:var(--yp-t) }
    .yu5-training .yu5-tpast .yu5-ttrack i { opacity:.72 }
    .yu5-training .yu5-tday strong { display:flex; flex-wrap:wrap; justify-content:center; align-items:center; font-size:13px; line-height:1.35; color:var(--yp-fg); font-weight:600 }
    .yu5-training .yu5-trcrest { display:inline-block; width:15px; height:15px; object-fit:contain; vertical-align:middle; margin-right:3px }
    .yu5-training .yu5-trnote { background:var(--yp-soft); margin:auto 12px 12px; font-size:13px; color:var(--yp-m) }
    .yu5-training .yu5-trnote b { color:var(--yp-fg) }
    .yu5-training .yu5-travgs { background:var(--yp-soft); justify-content:space-between; min-height:40px }
    .yu5-training .yu5-travgs .yu5-stat { gap:6px; padding:0; border:none }
    .yu5-training .yu5-trscatter { width:calc(100% - 16px); height:clamp(130px,15vh,170px); margin:8px auto; display:block; flex:none }
    .yu5-training .yu5-trscatter line { stroke:var(--yp-l) }
    .yu5-training .yu5-trscatter .yu5-trmeans line { stroke:var(--yp-m); stroke-dasharray:3 4 }
    .yu5-training .yu5-trscatter text { fill:var(--yp-m); font-size:11px; font-family:inherit }
    .yu5-training .yu5-trdot circle { fill:var(--yp-m); stroke:var(--yp-bg); stroke-width:1px }
    .yu5-training .yu5-trdot text { font-weight:800; fill:var(--yp-bg) }
    .yu5-training .yu5-trwatch circle { fill:var(--yp-t) }
    .yu5-training .yu5-trtags text { fill:var(--yp-fg); stroke:var(--yp-bg); stroke-width:3; paint-order:stroke; font-weight:600; pointer-events:none }
    .yu5-training .yu5-trtable { margin:0 12px 8px }
    .yu5-training .yu5-trrow { display:grid; grid-template-columns:minmax(0,1fr) 38px 74px 54px; min-height:29px; align-items:center; border-top:1px solid var(--yp-l); font-size:13px; text-align:right }
    .yu5-training .yu5-trrow > :first-child { text-align:left; line-height:1.35; overflow-wrap:anywhere; padding:4px 4px 4px 0 }
    .yu5-training .yu5-trrow small { font-size:11px; color:var(--yp-m); padding-right:5px }
    .yu5-training .yu5-trcols { color:var(--yp-m); font-size:11px }
    .yu5-training .yu5-trcols b { color:var(--yp-fg); font-size:13px }
    .yu5-training .yu5-trrow[data-pid] { cursor:pointer }
    .yu5-training .yu5-trrow[data-pid]:hover { background:var(--yp-soft) }
    @container yu5-tr (max-width:930px) {
      .yu5-training .yu5-trpair { gap:8px }
      .yu5-training .yu5-tday strong { font-size:11px }
      .yu5-training .yu5-trcrest { width:12px; height:12px }
      .yu5-training .yu5-trpanel .yu5-head,.yu5-training .yu5-trpanel .yu5-foot { padding-inline:10px }
    }
    @container yu5-tr (max-width:765px) {
      .yu5-training .yu5-trpair { grid-template-columns:minmax(0,1fr) }
    }
  `);

  // yu5-ach-pro: keep the filtered goalsAll order, rewards and delegated actions.
  function ach(d, list, sources) {
    if (!list || !list.length) return empty('이 기간에 걸린 목표가 없어요.');
    const closed = g => g.st === 'ok' || g.st === 'fail';
    const ratio = g => Number.isFinite(g.pct) ? Math.min(1, Math.max(0, g.pct)) : null;
    const values = list.filter(g => !closed(g) && ratio(g) != null).map(ratio).sort((a, b) => a - b);
    const n = values.length, mid = n >> 1;
    const median = n < 2 ? null : 50 * (values[mid] + values[(n - 1) >> 1]);
    const mark = median == null ? '' : '<i class="yu5-atick" style="left:' + median + '%" title="진행률 중앙값 ' + Math.round(median) + '%"></i>';
    const text = v => String(v ?? '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s{2,}/g, ' ').trim();
    function reward(g) {
      if (!g.rw || g.rw === '—' || g.src === 'ach') return '';
      // Replace symbolic rewards with their names, not a new estimate of the payout.
      const grade = { '🥇':'금', '🥈':'은', '🥉':'동', '💜':'전설', '⭐':'별' };
      return text(String(g.rw).replace(/^<i class="ycn"><\/i>/, 'Y코인 ').replace(/^[🥇🥈🥉💜⭐]/u, icon => grade[icon] + ' '));
    }
    function milestone(g) {
      // Only strip the producer's two formatting tags. Escape the entire result on output.
      const entities = { amp:'&', lt:'<', gt:'>', quot:'"', '#39':"'" };
      const plain = s => s.replace(/<\/?b>/g, '').replace(/&(amp|lt|gt|quot|#39);/g, (_, key) => entities[key]);
      const raw = String(g.name), rem = /\s*<em>([^<]*)<\/em>\s*$/.exec(raw);
      const target = raw.replace(/\s*<em>[^<]*<\/em>\s*$/, '').replace(g.pid ? /^<b>[^<]*<\/b>\s*/ : /^팀\s+/, '');
      const person = validId(g.puid) && (d.squad || []).find(p => p && String(p.id) === String(g.puid));
      const badge = g.pid ? (person?.number > 0 ? '<span class="yu5-ano">#' + esc(person.number) + '</span>' : '')
        : d.club && Y.teamLogo ? Y.teamLogo(d, d.club, 'yu5-acrest') : '';
      return { badge, name: g.pid || d.club, target: plain(target).replace(/까지$/, ''), left: rem ? plain(rem[1]) + ' 남음' : '' };
    }
    const cards = list.map((g, at) => {
      const ok = g.st === 'ok', fail = g.st === 'fail', settled = closed(g);
      const fraction = ok ? 1 : fail ? null : ratio(g);
      const mile = g.src === 'mile' && g.html ? milestone(g) : null;
      const type = sources?.[g.src]?.[1] || '목표';
      const name = mile ? mile.name || mile.target : text(g.name);
      const detail = [g.sub, g.note].map(text).filter(Boolean).join(' · ');
      const info = text(g.src === 'ach' && g.sub ? g.sub : g.txt || (g.src === 'chk' ? '지금 챙길 일' : ''));
      const status = ok ? '달성' : fail ? '실패' : g.st === 'risk' ? '고비' : '';
      const meta = [mile?.name && mile.target, fraction != null && /^\d+%$/.test(info) ? '' : info, reward(g)].filter(Boolean);
      const action = g.act && /^data-[a-z]+="[\w-]+"$/.test(g.act[1])
        ? '<button type="button" class="ghost" ' + g.act[1] + '>' + esc(text(g.act[0])) + '</button>' : '';
      const link = g.pid && !action;
      const face = at < 3 && fraction != null && !settled && g.pid && Y.faceHtml ? '<span class="yu5-aface">' + Y.faceHtml(g.puid, g.pid) + '</span>' : '';   // ach-near-v1
      const top = '<span class="yu5-atop">' + face + (mile?.badge || '') + '<b>' + esc(name) + '</b><small>' + esc(type) + '</small></span>';
      const title = detail && detail !== info && !link
        ? '<details><summary>' + top + '</summary><div>' + esc(detail) + '</div></details>' : top;
      const readout = '<span class="yu5-aread">' + meta.map(v => '<span>' + esc(v) + '</span>').join('') + '</span>';
      const right = (mile?.left || (status && !info.includes(status))) ? '<small>' + esc(mile?.left || status) + '</small>' : '';
      const percent = fraction == null ? '' : '<strong>' + Math.min(fraction < 1 ? 99 : 100, Math.round(fraction * 100)) + '%</strong>';
      const bar = fraction == null ? '' : '<span aria-hidden="true" class="yu5-abar"><i style="width:' + (fraction * 100) + '%"></i>'
        + (settled ? '' : mark) + '</span>';
      return '<div role="listitem"' + (at < 3 && fraction != null && !settled ? ' class="yu5-near"' : '') + '>' + (link ? '<button type="button" data-pid="' + esc(g.pid) + '"' + (validId(g.puid) ? ' data-puid="' + esc(g.puid) + '"' : '') : '<div')
        + ' class="yu5-acard' + (settled ? ' yu5-aend' : '') + (ok ? ' yu5-aok' : fail || g.st === 'risk' ? ' yu5-awarn' : '') + '">'
        + title + '<span class="yu5-aline">' + readout + right + percent + action + '</span>' + bar + (link ? '</button>' : '</div>') + '</div>';
    });
    const legend = median == null ? '' : '<i class="yu5-akey"></i>진행 중인 목표의 중앙값　n=' + n + '　<b>' + Math.round(median) + '%</b>';
    const panel = '<div class="yu5-pro yu5-aobj"><div class="yu5-ach" role="list" aria-label="목표 · 달성 임박순">' + cards.join('') + '</div>'
      + proFoot('FM 기록 · 야고비 목표　' + list.length + '개', legend) + '</div>';
    return early(d) ? '<details class="yu5-aearly"><summary>3경기 전 · 목표와 공약 보기</summary>' + panel + '</details>' : panel;
  }
  css(`
    /* yu5-ach-pro: scope the broadcast label and compact period controls to the full goals card. */
    #view-ach .gl-row:has(.yu5-ach) .ach-sum>h3{flex-wrap:wrap;row-gap:3px;height:auto}
    #view-ach .gl-row:has(.yu5-ach) .ach-sum>h3>small{flex:1 1 100%;text-align:left!important;overflow:visible!important;white-space:normal!important;text-overflow:clip!important}
    #view-ach .glcard:has(.yu5-ach)>h2{display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:8px;position:relative;min-height:53px;padding:18px 0 10px 16px;margin:0 0 12px;border-bottom:1px solid var(--hair,var(--line));font-size:18px;font-weight:800;line-height:1.35}
    #view-ach .glcard:has(.yu5-ach)>h2::before{content:"시즌 목표";display:block;position:absolute;left:16px;top:0;font-family:inherit;font-size:11px;font-weight:800;line-height:1.2;letter-spacing:.14em;color:var(--acc-t,var(--acc));width:auto;height:auto;background:none}
    #view-ach .glcard:has(.yu5-ach)>h2::after{content:"";position:absolute;left:0;top:1px;bottom:11px;width:3px;background:var(--acc)}
    #view-ach .glcard:has(.yu5-ach)>h2 small{font-size:11px;font-weight:600;color:var(--muted);white-space:normal;text-align:right;overflow:visible;font-variant-numeric:tabular-nums}
    #view-ach .glcard:has(.yu5-ach)>.gl-sc{gap:4px 0;margin:0 0 12px}
    #view-ach .glcard:has(.yu5-ach)>.gl-sc button{border:1px solid var(--line);border-radius:0;margin-right:-1px;background:transparent;color:var(--muted);padding:6px 12px;font:inherit;font-size:11px;font-weight:600}
    #view-ach .glcard:has(.yu5-ach)>.gl-sc button b{font-weight:800}
    #view-ach .glcard:has(.yu5-ach)>.gl-sc button:is(.on,:hover){position:relative;color:var(--acc-t,var(--acc));border-color:rgba(var(--acc-rgb),.48);background:rgba(var(--acc-rgb),.1)}
    .yu5-aearly>summary{color:var(--muted);font-size:13px;cursor:pointer;margin-bottom:6px}
    .yu5-aobj{container-type:inline-size}
    .yu5-aobj .yu5-ach{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}
    @media (max-width:1279.98px){#view-ach .glcard:has(.yu5-ach){order:-1}}
    @media (max-width:1299.98px){.yu5-aobj .yu5-ach{grid-template-columns:repeat(2,minmax(0,1fr))}}
    .yu5-ach .yu5-acard{display:flex;flex-direction:column;align-items:stretch;justify-content:space-between;gap:10px;width:100%;height:100%;min-height:90px;padding:12px;min-width:0;text-align:left;border:1px solid var(--yp-l);border-radius:2px;background:var(--yp-soft);color:var(--yp-fg);font-size:13px;font-weight:400;line-height:1.35;font-variant-numeric:tabular-nums}
    .yu5-ach button.yu5-acard:hover,.yu5-ach .yu5-acard:focus-within,.yu5-ach .yu5-acard:has(summary:hover){border-color:var(--yp-a)}
    .yu5-ach .yu5-atop,.yu5-ach .yu5-aline{display:flex;align-items:center;gap:8px;min-width:0;overflow-wrap:anywhere}
    .yu5-ach .yu5-acrest{object-fit:contain;width:20px;height:20px}
    .yu5-ach .yu5-ano{white-space:nowrap;flex:none;font-size:11px;color:var(--yp-m);padding-right:8px;border-right:1px solid var(--yp-l);font-weight:600}
    .yu5-ach .yu5-atop b{font-size:13px;font-weight:800;flex:1;word-break:keep-all}.yu5-ach .yu5-atop:has(.yu5-aface) small{display:none}
    .yu5-ach .yu5-acard small{color:var(--yp-m);font-size:11px;font-weight:400;flex:none}
    .yu5-ach .yu5-aread{display:flex;align-items:baseline;gap:4px 8px;flex:1;flex-wrap:wrap;min-width:0;color:var(--yp-m);font-size:11px}
    .yu5-ach .yu5-aread span:first-child{font-size:13px;font-weight:600;color:var(--yp-fg)}
    .yu5-ach .yu5-aread span+span{border-left:1px solid var(--yp-l);padding-left:8px}
    .yu5-ach .yu5-aline strong{font-size:18px;font-weight:800;line-height:1.2;text-align:right;min-width:3em}
    .yu5-ach .yu5-abar{display:block;position:relative;width:100%;height:4px;background:color-mix(in srgb,var(--yp-fg) 17%,transparent)}
    .yu5-ach .yu5-abar i:first-child{display:block;height:100%;background:linear-gradient(90deg,color-mix(in srgb,var(--yp-a) 72%,var(--yp-bg)),var(--yp-a))}
    .yu5-ach .yu5-atick,.yu5-aobj .yu5-akey{display:inline-block;vertical-align:middle;width:1px;height:10px;background:var(--yp-fg);margin-right:6px}
    .yu5-ach .yu5-atick{position:absolute;top:-3px;margin:0;box-shadow:0 0 0 1px var(--yp-soft)}
    .yu5-ach .yu5-acard summary{cursor:pointer;list-style:none}
    .yu5-ach .yu5-acard summary::-webkit-details-marker{display:none}
    .yu5-ach summary .yu5-atop::after,.yu5-ach button .yu5-atop::after{content:"";width:5px;height:5px;border:solid var(--yp-m);border-width:1px 1px 0 0;transform:rotate(45deg);margin-right:2px}
    .yu5-ach details[open] .yu5-atop::after{transform:rotate(135deg)}
    .yu5-ach .yu5-acard details>div{border-top:1px solid var(--yp-l);padding-top:8px;margin-top:8px;overflow-wrap:anywhere;color:var(--yp-m);font-size:11px}
    .yu5-ach .yu5-acard .ghost{flex:none;padding:4px 8px;font-size:11px;font-weight:600;border-radius:2px;white-space:nowrap;color:var(--yp-t)}
    .yu5-ach .yu5-aend{color:var(--yp-m);background:var(--yp-bg)}.yu5-ach .yu5-aend .yu5-aread span:first-child{color:var(--yp-m)}
    .yu5-ach .yu5-aok strong,.yu5-ach .yu5-aok .yu5-aread span:first-child{color:var(--yp-green)}
    .yu5-ach .yu5-aok .yu5-abar i:first-child{background:var(--yp-green)}
    .yu5-ach .yu5-awarn .yu5-aline{color:var(--yp-red)}
    .yu5-ach .yu5-awarn .yu5-abar i:first-child{background:var(--yp-red)}
    @container (max-width:870px){.yu5-ach .yu5-acard{padding:10px;gap:8px}.yu5-ach .yu5-aline{gap:6px}.yu5-ach .yu5-aline strong{min-width:auto}}
    @container (max-width:520px){.yu5-aobj .yu5-ach{grid-template-columns:1fr}}
  `);
  const sheet = document.createElement('style');
  sheet.id = 'yu5-style';
  sheet.textContent = styles.join('\n');
  if (!document.getElementById(sheet.id)) document.head.appendChild(sheet);
  Y.mods.yu5 = { grid, leaders, matches, player, playerRows: (d, p) => ratings(d).rows.get(keyOf(p)) || [], training, ach };
})();
