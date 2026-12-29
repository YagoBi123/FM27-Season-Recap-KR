/* 닮은 경기 · the existing result window owns the tab, keyboard and match-report links. */
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || !Y.mods || Y.mods.twin) return;
  const e = Y.esc, day = x => String(x || '').slice(0,10);
  const valid = s => /^\d{4}-\d\d-\d\d$/.test(s);
  const name = x => String(Y.cleanName ? Y.cleanName(x || '') : x || '').trim();
  const number = x => typeof x === 'number' || typeof x === 'string' && x.trim() ?
    (Number.isFinite(+x) && +x >= 0 ? +x : null) : null;
  const integer = x => Number.isSafeInteger(number(x)) ? +x : null;
  const venue = r => r.neutral || Y.neutralCup && Y.neutralCup(r.comp || '') ? '중립' :
    r.home === true ? '홈' : r.home === false ? '원정' : '';
  const metrics = r => {
    const st = r.st || {}, pos = number(st.TotalPossession);
    return { pos:pos > 0 && pos < 100 ? pos : null, shots:integer(st.TotalShots),
      xg:number(st.ExpectedGoals), against:number(r.ot && r.ot.ExpectedGoals) };
  };

  // Prefer official added time. An equal-minute goal by each side cannot establish who led.
  function sequence(r) {
    if (!r || !Array.isArray(r.ev)) return null;
    const gf = integer(r.gf), ga = integer(r.ga);
    if (gf == null || ga == null || r.ev.length !== gf + ga) return null;
    const events = r.timeline && r.timeline.events;
    const raw = Array.isArray(events) && events.filter(x => x && x.k === 'goal');
    const source = raw || r.ev;
    if (source.length !== r.ev.length) return null;
    const goals = [];
    for (const x of source) {
      if (!x || !integer(x.t) || (raw ? typeof x.home : typeof x.us) !== 'boolean') return null;
      const added = /^(45|90|105|120)\s*\+\s*(\d+)/.exec(x.tx || '');
      // A live tick can mark first-half stoppage with hf even when the text is absent.
      const first = !added && x.hf === 1 && +x.t > 45;
      const t = added ? +added[1] : first ? 45 : +x.t, plus = added ? +added[2] : first ? +x.t-45 : 0;
      if (t > 150 || plus > 60) return null;
      goals.push({t, plus, label:t + (plus ? '+'+plus : '') + '′',
        us:raw ? x.home === r.home : x.us, who:name(x.who), order:t * 100 + plus});
    }
    goals.sort((a,b) => a.order - b.order);
    if (goals.filter(x => x.us).length !== gf ||
        goals.some((x,i) => i && x.order === goals[i-1].order && x.us !== goals[i-1].us)) return null;
    return {r, gf, ga, goals, order:goals.map(x => x.us ? 'U' : 'T').join(''), venue:venue(r), stats:metrics(r)};
  }

  function distance(a,b) {
    const gaps = a.goals.map((x,i) => {
      const y = b.goals[i];
      return Math.abs(x.t - y.t) + Math.abs(x.plus - y.plus);
    });
    const max = Math.max(0,...gaps), mean = gaps.reduce((s,n) => s+n,0) / (gaps.length || 1);
    const common = a.goals.length < 2;
    if (max > (common ? 9 : 20) || mean > 13) return null;
    const gap = k => a.stats[k] == null || b.stats[k] == null ? null : Math.abs(a.stats[k]-b.stats[k]);
    const pos = gap('pos'), shots = gap('shots'), own = gap('xg'), other = gap('against');
    const xg = own == null ? null : other == null ? own : (own + other) / 2;
    const known = [pos,shots,xg].filter(n => n != null).length;
    if (known < 2 || common && (known < 3 || other == null)) return null;
    if (pos > (common ? 5 : 14) || shots > (common ? 3 : 8) || Math.max(own,other) > (common ? .45 : 1.15) + 1e-8) return null;
    // Missing comparisons never earn a perfect match. These are internal costs, not percentages.
    const cost = mean/12 + max/40 + (a.venue && a.venue === b.venue ? 0 : .35)
      + (pos == null ? .6 : pos/16) + (shots == null ? .6 : shots/10)
      + (xg == null ? .7 : xg/1.25 + (other == null ? .12 : 0));
    return cost <= (common ? 1.85 : 2.7) ? {cost, max, pos, shots} : null;
  }

  function choose(current, rows, d) {
    if (!current || current.fast || !Array.isArray(rows) || !d || !d.club || !valid(day(current.date)) ||
        !valid(day(d.gameDate)) || day(current.date) > day(d.gameDate) ||
        current.club && current.club !== d.club || current.career && current.career !== d.career) return null;
    const a = sequence(current);
    if (!a) return null;
    let best = null, count = 0, uncertain = false;
    const seen = new Set();
    for (const r of rows) {
      if (!r || r.fast || !valid(day(r.date)) || day(r.date) >= day(current.date) ||
          r.club && r.club !== d.club || r.career && r.career !== d.career || !r.opp) continue;
      const key = [day(r.date),r.opp,r.home].join('|');
      if (seen.has(key)) continue;
      const b = sequence(r);
      if (!b) {
        if (integer(r.gf) === a.gf && integer(r.ga) === a.ga) uncertain = true;
        continue;
      }
      seen.add(key);
      // A log without a report does not count towards the "first" threshold.
      if (r.id) count++;
      if (a.gf - a.ga !== b.gf - b.ga || a.order !== b.order) continue;
      uncertain = true; // Same order, even if the statistics are too far apart.
      if (!r.id) continue; // The chosen game must open a full match report.
      const gap = distance(a,b);
      if (!gap) continue;
      if (!best || gap.cost < best.gap.cost || gap.cost === best.gap.cost && r.date > best.b.r.date)
        best = {a, b, gap};
    }
    if (best) return best;
    return !uncertain && a.goals.length > 1 && count >= 30 ? {a, first:count} : null;
  }
  function words({a,b,gap}) {
    // A comeback can straddle regulation and extra time. Qualify both goals or neither.
    const period = z => z.goals[1].t <= 45 ? '' : z.goals[2].t <= 90 ? '후반에 ' :
      z.goals[1].t > 90 && z.r.timeline?.extra ? '연장에 ' : '';
    let lead = '';
    if (!a.order) lead = '두 경기 모두 득점과 실점이 없었어요.';
    else if (a.order === 'TUU') lead = '두 경기 모두 먼저 실점하고 ' + (period(a) === period(b) ? period(a) : '') + '두 골로 뒤집었어요.';
    else if (a.order === 'UTU') lead = '두 경기 모두 동점을 내준 뒤 결승골을 넣었어요.';
    else if (a.order === 'UT') lead = '두 경기 모두 먼저 넣고 동점을 내줬어요.';
    else if (a.order === 'TU') lead = '두 경기 모두 먼저 내주고 따라잡았어요.';
    else if (a.order === 'U') lead = '두 경기 모두 한 골을 끝까지 지켰어요.';
    else if (a.order === 'T') lead = '두 경기 모두 한 골만 내주고 졌어요.';
    else if (!a.ga) lead = '두 경기 모두 실점 없이 ' + a.gf + '골을 넣었어요.';
    else if (!a.gf) lead = '두 경기 모두 한 골도 넣지 못하고 ' + a.ga + '골을 내줬어요.';
    else lead = '두 경기 모두 ' + (a.goals[0].us ? '우리가' : '상대가') + ' 먼저 넣었고 골 순서도 같아요.';
    const facts = [];
    if (a.goals.length) facts.push(gap.max ? '골 시간은 최대 ' + gap.max + '분 차이예요.' : '골 시간까지 같아요.');
    if (gap.pos != null && gap.shots != null) {
      const percent = +gap.pos.toFixed(1);
      if (!percent && !gap.shots) facts.push('점유율과 슛 수도 같아요.');
      else if (percent && gap.shots) facts.push('점유율은 ' + percent + '%p, 슛은 ' + gap.shots + '개 차이예요.');
      else facts.push(percent ? '슛 수는 같고 점유율은 ' + percent + '%p 차이예요.' : '점유율은 같고 슛은 ' + gap.shots + '개 차이예요.');
    }
    return [lead,facts.join(' ')];
  }
  const dateText = x => day(x).replace(/-/g,'.');
  const at = (x,end) => (3 + 94 * Math.min(1,(x.t+x.plus/60)/end)).toFixed(2) + '%';
  const displayName = x => x.who ? (Y.lastName ? Y.lastName(x.who) : x.who) : (x.us ? '득점' : '실점');
  function timeline(z) {
    if (!z.goals.length) return '<span class="tt-zero">득점과 실점 없음</span>';
    const end = z.r.timeline?.extra || z.goals.some(x => x.t > 90) ? 120 : 90;
    const tight = z.goals.some((g,i) => z.goals.slice(0,i).some(v => v.us === g.us && (g.t-v.t)/end < .21));
    let us = 0, them = 0;
    const marks = [], labels = [];
    for (const g of z.goals) {
      if (g.us) us++; else them++;
      const title = g.label + ' ' + (g.us ? '득점' : '실점') + (g.who ? ' · ' + g.who : '') + ' · ' + us + ' : ' + them;
      const cls = g.us ? 'u' : 't', x = at(g,end);
      marks.push('<span class="tt-ball ' + cls + '" style="left:' + x + '" title="' + e(title) + '"></span>');
      labels.push('<span class="tt-goal ' + cls + '" title="' + e(title) + '"' +
        (tight ? '' : ' style="left:clamp(45px,'+x+',calc(100% - 45px))"') + '><b>' + e(g.label) + '</b> ' + e(tight ? (g.us ? '득점' : '실점') : displayName(g)) + '</span>');
    }
    return '<span class="tt-line' + (tight ? ' packed' : '') + '"><span class="tt-axis"><i style="left:' + at({t:45,plus:0},end) +
      '" title="전반 종료"></i>' + marks.join('') + '</span>' + labels.join('') + '</span>';
  }
  function game(z,old) {
    const r = z.r, desc = [dateText(r.date),z.venue].filter(Boolean).join(' · ');
    const marker = old ? '<button type="button" class="tt-game old" data-mcsel="' + e(r.id) + '">' : '<div class="tt-game">';
    return marker + '<span class="tt-head"><span class="tt-who">' + (old ? '지난 경기' : '이번 경기') + '</span>' +
      '<strong title="' + e(r.opp) + '">' + e(r.opp) + '</strong><b>' + z.gf + ' : ' + z.ga + '</b><span>' + e(desc) + '</span>' +
      (old ? '<span class="tt-link">기록 열기 ›</span>' : '') + '</span>' + timeline(z) + (old ? '</button>' : '</div>');
  }
  function comparison(a,b) {
    const fmt = (k,v) => k === 'pos' ? +v.toFixed(1)+'%' : k === 'shots' ? v+'개' : v.toFixed(2);
    const labels = {pos:'점유율',shots:'슛',xg:'기대 득점',against:'상대 기대 득점'};
    const cells = Object.keys(labels).filter(k=>a.stats[k]!=null && b.stats[k]!=null).map(k => {
      const x = a.stats[k], y = b.stats[k], mx = Math.max(x,y,.01);
      const bar = v => '<span><i style="width:'+(100*v/mx).toFixed(1)+'%"></i></span>';
      return '<div><b>' + fmt(k,x) + '</b>' + bar(x) + '<span>' + labels[k] + '</span>' + bar(y) + '<b>' + fmt(k,y) + '</b></div>';
    });
    return '<div class="tt-grid"><div class="tt-caption"><span>이번 경기</span><span>지난 경기</span></div>'+cells.join('')+'</div>';
  }
  function html(p) {
    if (!p) return '';
    const [lead, reason] = p.first ? ['처음 있는 흐름이에요.', '골 순서가 남은 지난 ' + p.first + '경기에서 이 순서는 나온 적이 없어요.'] : words(p);
    const intro = '<div class="tt-intro"><h4>' + e(lead) + '</h4><p>' + e(reason) + '</p></div>';
    let body = '<div class="tt-key"><span>우리 점수부터 표시해요</span><b>득점</b><b>실점</b></div>' + game(p.a,false);
    if (p.b) body += game(p.b,true) + comparison(p.a,p.b);
    else {
      let us = 0, them = 0;
      body += '<ol class="tt-steps">' + p.a.goals.map(x => {
        if (x.us) us++; else them++;
        return '<li><b>' + e(x.label) + '</b><span>' + (x.us ? '득점' : '실점') + '</span><span>' + e(x.who) +
          '</span><strong>' + us + ' : ' + them + '</strong></li>';
      }).join('') + '</ol>';
    }
    return '<div class="tt-inner">' + intro + body + '</div>';
  }
  function style() {
    if (document.getElementById('tt-css')) return;
    const s = document.createElement('style');
    s.id = 'tt-css'; s.textContent = `
.fe .fe-tabs:has([data-fe-p=twin]){flex-wrap:wrap;row-gap:3px}
.fe .fe-tabs [data-fe-p=twin]{position:relative}
.fe .fe-tabs [data-fe-p=twin]::after{content:"";position:absolute;top:6px;right:-8px;width:5px;height:5px;border-radius:50%;background:var(--fg)}
.fe .fe-twin{container-type:inline-size;word-break:keep-all;font-size:15px;line-height:1.45;--tt-a:#f4bd4e;--tt-b:#ec7868}
.fe .tt-inner{display:grid;gap:12px;padding:16px 3px 12px;min-width:0}
.fe .tt-intro{padding:0 0 0 14px;border-left:3px solid var(--fg)}
.fe .tt-intro h4{font-size:19px;line-height:1.35;font-weight:800;color:inherit;text-wrap:balance}
.fe .tt-intro p{font-size:14px;color:var(--fs);margin-top:4px}
.fe .tt-key,.fe .tt-head{display:flex;align-items:center;gap:12px;font-size:14px}
.fe .tt-key{font-size:13px;color:var(--fs);margin-bottom:-6px}
.fe .tt-key>span{margin-right:auto}
.fe .tt-key b{display:flex;align-items:center;gap:6px;color:inherit}
.fe .tt-key b:before{content:"";display:inline-block;background:var(--tt-a);width:10px;height:10px;border-radius:50%}
.fe .tt-key b:last-child:before{transform:rotate(45deg);background:var(--tt-b);border-radius:1px;width:9px;height:9px}
.fe .tt-game{display:block;width:100%;min-width:0;border:1px solid var(--fl);border-radius:9px;padding:11px 16px 8px;color:inherit;background:color-mix(in srgb,currentColor 3%,transparent);text-align:left;line-height:1.45;box-sizing:border-box}
.fe button.tt-game.old{background:color-mix(in srgb,var(--fg) 6%,transparent);border-color:color-mix(in srgb,var(--fg) 35%,transparent)}
.fe button.tt-game.old:hover{border-color:var(--fg);background:color-mix(in srgb,var(--fg) 12%,transparent)}
.fe button.tt-game.old:focus-visible{outline:2px solid var(--fg);outline-offset:1px}
.fe .tt-head{white-space:nowrap;min-width:0}
.fe .tt-head .tt-who{font-weight:650;color:var(--fs)}
.fe .tt-head strong{min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:17px;color:inherit}
.fe .tt-head>b{font-size:19px;line-height:1;font-weight:850}
.fe .tt-head>b+span{margin-left:auto;color:var(--fs);font-size:13px}
.fe .tt-head .tt-link{font-size:14px;font-weight:750;border-bottom:1px solid currentColor}
.fe .tt-line{display:block;position:relative;height:65px;margin-top:4px;font-size:13px;color:inherit}
.fe .tt-axis{position:absolute;left:0;right:0;top:50%;height:2px;background:color-mix(in srgb,currentColor 32%,transparent)}
.fe .tt-axis i{position:absolute;top:-6px;width:2px;height:14px;background:var(--fs)}
.fe .tt-ball{position:absolute;top:1px;width:13px;height:13px;background:var(--tt-a);border-radius:50%;transform:translate(-50%,-50%);box-shadow:0 0 0 2px #15181f}
.fe .tt-ball.t{width:11px;height:11px;background:var(--tt-b);border-radius:2px;transform:translate(-50%,-50%) rotate(45deg)}
.fe .tt-goal{position:absolute;top:1px;width:90px;text-align:center;white-space:nowrap;text-overflow:ellipsis;overflow:hidden;transform:translateX(-50%);font-weight:500}
.fe .tt-goal.t{top:auto;bottom:0}
.fe .tt-goal b{font-weight:800}
.fe .tt-line.packed{height:auto;display:flex;flex-wrap:wrap;gap:4px 13px;padding-top:24px}
.fe .packed .tt-axis{top:10px}
.fe .packed .tt-goal{position:static;transform:none;width:auto;padding-left:6px;border-left:3px solid var(--tt-a)}
.fe .packed .tt-goal.t{border-left-color:var(--tt-b)}
.fe .tt-zero{display:block;padding:9px 0 5px;color:var(--fs);font-size:14px}
.fe .tt-grid>div{display:grid;grid-template-columns:60px 1fr 110px 1fr 60px;align-items:center;gap:12px;text-align:center;font-size:14px;padding:6px 3px}
.fe .tt-grid>div.tt-caption{display:flex;justify-content:space-between;color:var(--fs);font-size:13px;font-weight:650;border-bottom:1px solid var(--fl);padding-top:0}
.fe .tt-grid b{font-size:16px;text-align:left}
.fe .tt-grid b:last-child{text-align:right}
.fe .tt-grid b+span,.fe .tt-grid span:nth-child(4){height:6px;background:color-mix(in srgb,currentColor 10%,transparent);border-radius:6px;overflow:hidden}
.fe .tt-grid i{display:block;height:100%;border-radius:6px;background:var(--fg)}
.fe .tt-grid b+span i{margin-left:auto;background:color-mix(in srgb,currentColor 68%,transparent)}
.fe .tt-steps{padding:0;margin:0;list-style:none}
.fe .tt-steps li{display:grid;grid-template-columns:62px 55px 1fr auto;gap:10px;align-items:center;padding:10px 4px;border-top:1px solid var(--fl);overflow-wrap:anywhere}
@media (max-height:855px){.fe .tt-inner{gap:9px;padding-top:12px}.fe .tt-game{padding:7px 14px 5px}.fe .tt-grid>div{padding-block:4px}}
@container (max-width:505px){
 .fe .tt-head{flex-wrap:wrap;gap:4px 10px}.fe .tt-head>b+span{flex-basis:100%;margin-left:0}
 .fe .tt-grid>div{grid-template-columns:50px 1fr 96px 1fr 50px;gap:6px;font-size:13px}
 .fe .tt-line{height:auto;display:flex;flex-wrap:wrap;gap:4px 13px;padding-top:24px}
 .fe .tt-line .tt-axis{top:10px}.fe .tt-line .tt-goal{position:static;transform:none;width:auto;padding-left:5px;border-left:3px solid var(--tt-a)}
 .fe .tt-line .tt-goal.t{border-left-color:var(--tt-b)}
}`;
    document.head.appendChild(s);
  }

  function latest(d,g,rows) {
    const date = day(g.date), gf = integer(g.gf), ga = integer(g.ga);
    const match = rows.find(x => x.date === date && name(x.opp) === name(g.opp) && x.gf === gf && x.ga === ga);
    if (match && match.ev && match.st && match.ot && sequence(match)) return match;
    // The full card may have a final, live-sourced timeline before the archive does.
    const full = Y.ftRec && Y.ftRec(d,g), r = full && full.rec;
    if (!r || !Array.isArray(r.ev) || day(r.date) !== date) return match;
    const home = full.mh;
    if (name(home ? r.home : r.away) !== name(d.club) || name(home ? r.away : r.home) !== name(g.opp) ||
        integer(home ? r.hs : r.as) !== gf || integer(home ? r.as : r.hs) !== ga) return match;
    const current = {date, opp:g.opp, comp:g.comp, home, gf, ga,
      st:(home ? r.hStats : r.aStats) || match?.st, ot:(home ? r.aStats : r.hStats) || match?.ot,
      ev:r.ev.filter(x=>x && x.k === 'goal'), timeline:{events:r.ev,extra:!!(r.aet || r.extraTime)}};
    return sequence(current) ? current : match;
  }

  const memo = new WeakMap();
  function dock(box,d,g,show) {
    const owner = box._fe?.d;
    if (!g || g.fast || !d || !d.club || !owner || owner.club !== d.club || owner.career !== d.career ||
        !valid(day(g.date)) || day(g.date) > day(d.gameDate) || !g.opp ||
        integer(g.gf) == null || integer(g.ga) == null || box.classList.contains('mr-fast')) return;
    const card = box.querySelector('.fe'), tabs = card?.querySelector('.fe-tabs'), body = card?.querySelector('.fe-body');
    if (!tabs || !body || body.querySelector('.fe-twin')) return;
    const key = JSON.stringify([d.career,d.club,g.date,g.home,g.opp,g.gf,g.ga]);
    let item = memo.get(box);
    if (!item || item.key !== key || item.wait && item.wait !== body) {
      const Q = Y.mods.recq, rows = (Q.timed || Q.rows)(d), current = latest(d,g,rows);
      // The app already refills this pane when a detailed report arrives. A missing
      // timeline may be retried on that refill, but a decision is made just once.
      if (!sequence(current)) { memo.set(box,{key,wait:body}); return; }
      const result = choose(current,rows,d);
      item = {key,content:html(result)};
      if (!result && !current.st) item.wait = body;
      memo.set(box,item);
    }
    if (!item.content) return;
    style();
    const empty = !tabs.querySelector('[data-fe-p]');
    const tab = document.createElement('button');
    tab.type='button'; tab.setAttribute('role','tab'); tab.setAttribute('data-fe-p','twin'); tab.textContent='닮은 경기';
    const pane = document.createElement('div');
    pane.className='fe-p fe-twin'; pane.hidden=true; pane.setAttribute('data-fe-pg','twin');
    pane.setAttribute('role','tabpanel'); pane.setAttribute('aria-label','닮은 경기'); pane.innerHTML=item.content;
    const link = pane.querySelector('[data-mcsel]');
    if (link) link.addEventListener('click', ev => {
      const live = Y.state?.data || d;
      if (live.club !== d.club || live.career !== d.career || day(live.gameDate) < day(g.date)) {
        ev.stopPropagation(); ev.preventDefault(); return;
      }
      // Let the normal delegated data-mcsel handler select the archived report.
      const close = box.closest('.pms')?.querySelector('.pms-ok') || box.querySelector('.cb-x');
      if (close) close.click();
    });
    tabs.appendChild(tab); body.appendChild(pane);
    show(card, empty && !card._feP ? 'twin' : undefined);
  }
  Y.mods.twin = {choose, html, dock};
})();
