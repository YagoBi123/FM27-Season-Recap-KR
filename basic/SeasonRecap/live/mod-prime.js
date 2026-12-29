/* 기록실 › 역대 선수 › 선수의 전성기. Use individual appearances, not club fixtures.
   Integer hundredths keep equal windows equal. No season boundary, live feed or mutable store. */
(function () {
  'use strict';
  const Y = window.YG;
  if (!Y || Y.mods.prime) return;
  const N = 10, SIZE = 60;
  const esc = v => Y.esc(String(v ?? ''));
  const day = v => String(v || '').slice(0,10);
  const date = s => day(s).replace(/-/g,'.');
  const list = v => Array.isArray(v) ? v : [];
  const name = v => String(v || '').trim();
  const points = r => +r > 0 && +r <= 10 ? Math.round(+r * 100) : null;
  const fmt = n => (n / 100).toFixed(n % 10 ? 2 : 1);
  const mean = p => (p.best / (N * 100)).toFixed(2);
  const who = (id,n) => id == null ? 'n:' + n : 'i:' + String(id);
  const range = p => date(p.games[p.start].date) + ' ~ ' + date(p.end);
  function build(d, rows) {
    const now = day(d.gameDate), players = new Map(), names = new Map(), squad = new Set();
    const games = rows.filter(r => r && d.club && (!r.club || d.club === r.club) && r.date &&
      /^\d{4}-\d\d-\d\d$/.test(now) && day(r.date) <= now);
    function remember(id,n) {
      if (id == null || !n) return;
      const k = who(id,n);
      if (!names.has(n)) names.set(n, k);
      else if (names.get(n) !== k) names.set(n, false);
    }
    for (const r of games) for (const a of list(r.men)) remember(a?.m?.id, name(a?.n || a?.m?.name));
    for (const a of list(d.squad)) if (a?.name) {
      const n = name(a.name);
      remember(a.id,n);
      squad.add(who(a.id,n));
    }
    let gap = 0, unknown = 0, ambiguous = 0, unrated = 0;
    for (const r of games) {
      const men = list(r.men);
      if (!men.length) { gap++; unknown++; continue; }
      // Resolve duplicates before any rating enters a rolling window. A later invalidation
      // of the tail cannot undo a false personal best on the tenth appearance.
      const unique = new Map();
      for (const a of men) {
        const m = a?.m, n = name(a?.n || m?.name), v = points(m?.rating);
        if (!m || !n) continue;
        // An unused substitute is absent, an unrated appearance breaks the run.
        if (v == null && a.sub && m.on == null && !(a.min > 0) && !(m.passes > 0 || m.goals > 0 || m.assists > 0 || m.shots > 0)) continue;
        const k = m.id != null ? who(m.id,n) : names.get(n) ?? who(null,n);
        if (k === false) {
          for (const p of players.values()) if (p.n === n) p.gap = -1;
          ambiguous++; continue;
        }
        unique.set(k, unique.has(k) ? null : {m, n, v});
      }
      for (const [k, item] of unique) {
        if (!item) {
          if (players.has(k)) players.get(k).gap = -1;
          ambiguous++; continue;
        }
        const {m, n, v} = item;
        let p = players.get(k);
        if (!p) {
          p = { k, n, id:m.id, games:[], gap, tail:0, sum:0, best:0, start:-1, end:'', rated:0 };
          players.set(k,p);
        }
        p.id ??= m.id;
        p.n = n;
        if (p.gap !== gap || v == null) { p.tail = 0; p.sum = 0; }
        const cut = p.gap !== gap;
        p.gap = gap;
        p.games.push({ v, date:day(r.date), opp:r.opp, home:r.home, gf:r.gf, ga:r.ga, id:r.id, cut });
        if (v == null) { unrated++; continue; }
        p.rated++;
        p.tail++;
        p.sum += v;
        if (p.tail > N) p.sum -= p.games[p.games.length - N - 1].v;
        if (p.tail >= N && p.sum > p.best) {
          p.best = p.sum;
          p.start = p.games.length - N;
          p.end = day(r.date);
        }
      }
    }
    const ranked = [], waiting = [];
    for (const p of players.values()) {
      if (p.gap !== gap) { p.tail = 0; p.sum = 0; }
      const member = squad.has(p.k) || names.get(p.n) !== false && squad.has(who(null,p.n));
      p.now = member && p.tail >= N && p.sum === p.best;
      p.need = Math.max(0,N-p.tail);
      p.same = names.get(p.n) === false;
      (p.best ? ranked : waiting).push(p);
    }
    ranked.sort((a,b) => b.best-a.best || a.end.localeCompare(b.end) || a.n.localeCompare(b.n));
    waiting.sort((a,b) => a.need-b.need || b.rated-a.rated || a.n.localeCompare(b.n));
    const all = ranked.concat(waiting);
    all.forEach((p,i) => { p.i = i; });
    return { club:d.club, count:games.length, all, ranked, waiting, current:ranked.filter(p => p.now), unknown, ambiguous, unrated };
  }

  function portrait(p) {
    // A kept match may hold another number for him: the squad's own number is the one FM's pictures use.
    const own = list(Y.state?.data?.squad).filter(a => a?.name && name(a.name) === p.n), id = own.length === 1 && own[0].id != null ? own[0].id : p.id;
    const photo = Y.faceHtml && /^\d+$/.test(String(id)) ? Y.faceHtml(id,p.n,'ypm-photo') : '';
    return '<span class="ypm-face" aria-hidden="true">' + esc(Array.from(p.n)[0]) + photo + '</span>';
  }
  const label = p => esc(p.n) + (p.same && p.id != null ? ' <small>· ' + esc(p.id) + '</small>' : '');
  const badge = p => p.now ? '<em class="ypm-now">지금이 전성기</em>' : '';
  function describe(g) {
    return date(g.date) + ' · ' + (g.opp || '상대 미상') + (g.home == null ? '' : g.home ? ' (홈)' : ' (원정)') +
      (g.gf == null || g.ga == null ? '' : ' ' + g.gf + ':' + g.ga) + ' · ' + (g.v == null ? '평점 없음' : '평점 ' + fmt(g.v));
  }
  function center(p) {
    return Math.max(0,Math.min(p.games.length - SIZE, p.best ? p.start - 25 : p.games.length - SIZE));
  }
  function chart(p, from) {
    const start = from == null ? center(p) : Math.max(0,Math.min(from,p.games.length-SIZE));
    const a = p.games.slice(start,start+SIZE), hi = start + a.length, best = p.start;
    const lo = Math.min(5, ...a.filter(g => g.v != null).map(g => Math.max(0,Math.floor(g.v/100)-0.5)));
    const at = v => ((v - lo) * 100 / (10-lo)).toFixed(3) + '%';
    const band = a.map((g,i) => {
      const j = start+i, on = best >= 0 && j >= best && j < best+N, text = esc(describe(g));
      return '<button type="button" class="ypm-bar' + (on?' is-top':'') + (g.cut?' is-cut':'') +
        '" data-ypm-game="' + j + '" title="' + text + '" aria-label="' + text + '">' +
        (g.v == null ? '<span>×</span>' : '<i style="height:' + at(g.v/100) + '"></i>') + '</button>';
    }).join('');
    const levels = [9,8,7,6,5,4,3,2,1].filter(x => x > lo + .2 && (lo >= 4 || x%2===0))
      .map(v=>'<div class="ypm-rule" style="bottom:' + at(v) + '"><span>' + v + '</span></div>').join('');
    const top = a.reduce((k,g,i) => {
      const peak = best >= 0 && start+i >= best && start+i < best + N;
      const wasPeak = best >= 0 && start+k >= best && start+k < best + N;
      return peak && !wasPeak || peak===wasPeak && (g.v||0) > (a[k].v||0) ? i : k;
    },0);
    return '<section class="card ypm-main" data-ypm-start="' + start + '"><div class="ypm-header"><div class="ypm-who">' +
      portrait(p) + '<div><h3>' + label(p) + badge(p) + '</h3><span>' +
      (p.best ? range(p) : '평점이 이어진 최근 ' + p.tail + '경기') + '</span></div></div>' +
      '<div class="ypm-score">' + (p.best ? '가장 좋았던 10경기 평균 <strong>' + mean(p) + '</strong>' :
        '10경기까지 <strong>' + p.need + '경기</strong> 더') + '</div></div>' +
      '<div class="ypm-scroll"><div class="ypm-plot" style="min-width:' + Math.max(180,a.length * 11) + 'px">' +
      levels + band + '</div></div>' +
      '<div class="ypm-controls"><div><span>출전 ' + (start+1) + ' ~ ' + hi + '번째</span>' +
      (p.games.length > SIZE ?
        '<button type="button" data-ypm-slide="-30"' + (!start?' disabled':'') + '>이전</button>' +
        '<button type="button" data-ypm-slide="peak">전성기</button>' +
        '<button type="button" data-ypm-slide="30"' + (hi>=p.games.length?' disabled':'') + '>다음</button>' : '') +
      '</div><output aria-live="polite">' + esc(describe(a[top])) + '</output></div></section>';
  }
  function scores(p) {
    if (!p.best) return '<span class="ypm-needed">평점이 이어진 최근 ' + p.tail + '경기</span>';
    return '<span class="ypm-strip">' + p.games.slice(p.start,p.start+N).map(g =>
      '<i class="' + (g.v>=800?'hot':g.v>=700?'mid':'') + '" title="' + esc(describe(g)) + '">' + fmt(g.v) + '</i>'
    ).join('') + '</span>';
  }
  function row(p,sel) {
    return '<button type="button" class="ypm-entry" data-ypm-pick="' + p.i + '" aria-pressed="' + (sel===p) + '">' +
      '<span class="ypm-order">' + (p.best?p.i+1:'') + '</span>' + portrait(p) + '<span class="ypm-name"><b>' + label(p) +
      '</b>' + badge(p) + '</span><span class="ypm-dates">' + (p.best?range(p):'평점 있는 출전 ' + p.rated + '경기') +
      '</span>' + scores(p) + '<strong>' + (p.best?mean(p):p.need+'경기 더') + '</strong></button>';
  }
  const tabs = z => [
    ['rank','역대 순위',z.ranked], ['now','지금이 전성기',z.current], ['wait','10경기까지',z.waiting]
  ];
  function render(z,ui = fresh()) {
    const head='<header class="ypm-header"><div><h2>선수의 전성기</h2><p>' + esc(z.club) +
      ' · 야고비가 본 ' + z.count + '경기에서 선수마다 가장 좋았던 10경기를 찾아요.</p></div><nav>' +
      '<button type="button" data-nav="trophy@stat2">통산 순위 ›</button>' +
      (Y.matchOn?.() ? '' : '<button type="button" data-ypm-grow>시즌 결산의 선수 성장 ›</button>') +
      '</nav></header>';
    const out = h => '<div class="ypm">' + head + h + '</div>';
    if (!z.all.length) return out('<section class="card"><h3>선수별 출전 기록을 기다리고 있어요</h3><p>' +
      (z.unknown?'점수만 남은 경기는 평점을 확인할 수 없어요. ':'') +
      '평점이 10경기 이어지면 첫 순위가 나와요.</p></section>');
    const options = tabs(z), active = options.find(t=>t[0]===ui.tab && t[2].length) || options.find(t=>t[2].length);
    const pool = active[2], p = pool.find(x=>x.i===ui.i) || pool[0];
    ui.tab = active[0]; ui.i = p.i;
    const buttons = options.filter(t=>t[2].length).map(([k,n,a])=>'<button type="button" data-ypm-tab="' + k +
      '" aria-pressed="' + (k===ui.tab) + '">' + n + ' ' + a.length + '</button>').join('');
    const notes = ['평점이 없는 출전에서 끊고, 같은 평균이면 먼저 이룬 선수가 위예요.'];
    if (z.unrated) notes.push('×는 평점이 없는 출전이에요.');
    if (z.unknown) notes.push('선수 명단이 없는 ' + z.unknown + '경기 앞뒤는 잇지 않았어요.');
    if (z.ambiguous) notes.push('선수 구분이 어려운 기록 ' + z.ambiguous + '건도 끊었어요.');
    return out(chart(p,ui.start) + '<section class="card ypm-rank"><div class="ypm-header"><div class="ypm-filters">' +
      buttons + '</div><span>' + (p.best?'한 칸이 한 경기 평점이에요. 선수를 누르면 위에서 볼 수 있어요.':'앞으로 더 필요한 연속 출전 수예요.') +
      '</span></div>' + pool.slice(0,ui.n).map(x => row(x,p)).join('') +
      (pool.length>ui.n?'<button class="ypm-more" type="button" data-ypm-more>선수 더 보기 · ' + (pool.length-ui.n) + '명 남음</button>':'') +
      '<p>' + notes.join(' ') + '</p></section>');
  }

  function style() {
    if (document.getElementById("ypm-style")) return;
    const e = document.createElement("style"); e.id = "ypm-style";
    e.textContent = `
.ypm{--yp-a:var(--acc-t,var(--acc));font-size:15px;display:grid;gap:14px;grid-template-columns:minmax(0,1fr);color:var(--ink);line-height:1.45;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.ypm .ypm-header,.ypm .ypm-who,.ypm nav,.ypm .ypm-filters,.ypm .ypm-controls,.ypm .ypm-controls>div{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.ypm .ypm-header,.ypm .ypm-controls{justify-content:space-between}
.ypm h2,.ypm p,.ypm .ypm-who h3{margin:0}
.ypm h2{font-size:26px;font-weight:850;letter-spacing:-.03em}
.ypm p,.ypm-header>span,.ypm-who div>span,.ypm-controls,.ypm-score,.ypm-dates,.ypm-needed{font-size:14px;color:var(--muted)}
.ypm .ypm-main,.ypm .ypm-rank{padding:18px clamp(14px,2vw,28px)}
.ypm .ypm-who{gap:14px;flex-wrap:nowrap}
.ypm .ypm-who h3{display:flex;gap:9px;align-items:center;flex-wrap:wrap;font-size:21px}
.ypm .ypm-who h3::before{display:none}
.ypm .ypm-who h3 small,.ypm .ypm-name small{font-size:13px;color:var(--muted)}
.ypm .ypm-face{position:relative;display:grid;place-items:center;overflow:hidden;background:var(--soft);color:var(--yp-a);border-radius:50%;width:38px;height:38px;font-size:16px;font-weight:750;flex:none}
.ypm .ypm-who .ypm-face{width:54px;height:54px;font-size:23px}
.ypm .ypm-face .ypm-photo{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:var(--soft)}
.ypm .ypm-face .initials{display:none!important}
.ypm .ypm-score strong{font-size:32px;color:var(--yp-a);margin-left:10px;font-weight:850;line-height:1;vertical-align:middle}
.ypm button{cursor:pointer;color:inherit;font:inherit;background:none;appearance:none;border:0}
.ypm nav button,.ypm .ypm-filters button,.ypm .ypm-controls button,.ypm .ypm-more{padding:7px 13px;font-size:14px;background:var(--panel);border:1px solid var(--line);border-radius:var(--r);font-weight:650}
.ypm .ypm-filters button[aria-pressed=true]{background:var(--acc);color:var(--on-acc);border-color:var(--acc)}
.ypm button:hover:not(:disabled){border-color:var(--acc)}
.ypm button:focus-visible{outline:2px solid var(--acc);outline-offset:1px;z-index:1}
.ypm button:disabled{opacity:.45;cursor:default}
.ypm .ypm-scroll{overflow-x:auto;padding:10px 3px 4px 32px}
.ypm .ypm-plot{height:clamp(165px,21vh,245px);display:flex;position:relative;isolation:isolate;border-bottom:1px solid var(--line);margin-bottom:6px}
.ypm .ypm-rule{position:absolute;left:0;right:0;height:1px;background:var(--line);pointer-events:none;z-index:-1}
.ypm .ypm-rule span{position:absolute;right:calc(100% + 12px);transform:translateY(-50%);font-size:13px;color:var(--muted)}
.ypm .ypm-bar{flex:1;position:relative;display:flex;align-items:flex-end;justify-content:center;min-width:0;padding:0;height:100%;border-radius:0}
.ypm .ypm-bar i{display:block;width:58%;max-width:38px;min-height:3px;background:color-mix(in srgb,var(--muted) 64%,transparent);border-radius:min(3px,var(--r)) min(3px,var(--r)) 0 0}
.ypm .ypm-bar.is-top{background:color-mix(in srgb,var(--acc) 13%,transparent);box-shadow:inset 0 3px 0 var(--acc)}
.ypm .ypm-bar.is-top i{background:var(--acc)}
.ypm .ypm-bar.is-cut{border-left:1px dashed var(--muted)}
.ypm .ypm-bar:is(:hover,:focus-visible){background:var(--soft);outline:2px solid var(--yp-a);outline-offset:0;z-index:1}
.ypm .ypm-bar:is(:hover,:focus-visible) i{background:var(--ink)}
.ypm .ypm-bar span{color:var(--muted);font-size:14px}
.ypm .ypm-controls button{padding:4px 9px;font-size:13px}
.ypm output{font-size:14px;color:var(--ink);font-weight:650}
.ypm .ypm-rank .ypm-header{padding-bottom:13px}
.ypm .ypm-entry{width:100%;display:grid;gap:12px;align-items:center;text-align:left;padding:9px 10px;border-top:1px solid var(--line);grid-template-columns:32px 38px minmax(125px,1fr) minmax(175px,1.18fr) minmax(360px,2.7fr) 85px}
.ypm .ypm-entry[aria-pressed=true],.ypm .ypm-entry:hover{background:color-mix(in srgb,var(--acc) 8%,transparent);box-shadow:inset 3px 0 var(--acc)}
.ypm .ypm-entry strong{text-align:right;font-size:18px}
.ypm .ypm-entry .ypm-order{font-size:17px;color:var(--yp-a);font-weight:800;text-align:center}
.ypm .ypm-name{display:flex;flex-wrap:wrap;align-items:center;gap:3px 7px}
.ypm .ypm-name b{font-size:16px;min-width:0}
.ypm .ypm-now{color:var(--yp-a);font-size:13px;font-style:normal;font-weight:700}
.ypm .ypm-now::before{content:"";display:inline-block;width:6px;height:6px;border-radius:50%;background:currentColor;vertical-align:middle;margin-right:5px}
.ypm .ypm-strip{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:4px}
.ypm .ypm-strip i{display:grid;place-items:center;font-size:14px;line-height:29px;font-weight:750;font-style:normal;background:var(--soft);border-radius:min(5px,var(--r))}
.ypm .ypm-strip .mid{background:color-mix(in srgb,var(--acc) 26%,var(--panel))}
.ypm .ypm-strip .hot{background:var(--acc);color:var(--on-acc)}
.ypm .ypm-rank p{border-top:1px solid var(--line);padding-top:12px;font-size:13px}
.ypm .ypm-more{display:block;margin:8px auto 15px}
@media(max-width:1060px){.ypm .ypm-entry{grid-template-columns:24px 38px 1fr 86px;gap:6px 10px}.ypm .ypm-entry strong{grid-row:1;grid-column:4}.ypm .ypm-entry :is(.ypm-dates,.ypm-needed,.ypm-strip){grid-column:3/-1}.ypm .ypm-strip i{font-size:13px}}
@media(max-width:560px){.ypm .ypm-entry :is(.ypm-strip,.ypm-dates,.ypm-needed){grid-column:1/-1}.ypm .ypm-strip{gap:2px;grid-template-columns:repeat(5,1fr)}.ypm .ypm-entry{padding:9px 3px}.ypm .ypm-score strong{font-size:23px}}
`;
    document.head.appendChild(e);
  }
  const fresh = () => ({tab:'rank',n:6,i:null,start:null});
  let memo, ui = fresh();
  const ids = new WeakMap();
  let next = 0;
  function key(d) {
    const entry = Y.records?.legacy?.get?.(Y.careerKey(d,'matches'));
    if (entry && !ids.has(entry)) ids.set(entry,++next);
    const m = d.lastMatch || {};
    return JSON.stringify([d.career,d.club,d.season,day(d.gameDate),m.done,m.date,m.hs,m.as,d.recent?.length,d.status?.played,
      list(d.squad).map(p=>p && (p.id ?? p.name)),entry && ids.get(entry)]);
  }
  function html(d) {
    style();
    if (!Y.mods.recq) {
      Y.loadMod('recq', () => {
        const w = document.getElementById('ypm-load');
        if (w && Y.mods.recq) w.outerHTML = html(Y.data?.() || d);
      }, () => {
        const w = document.getElementById('ypm-load');
        if (w) w.textContent = '출전 기록을 불러오지 못했어요. 다시 열어 주세요.';
      });
      if (!Y.mods.recq) return '<div class="card" id="ypm-load">출전 기록을 모으고 있어요.</div>';
    }
    if (key(d) !== memo?.k) {
      const z = build(d,Y.mods.recq.rows(d));
      memo = {k:key(d),z};
      ui = fresh();
    }
    return render(memo.z,ui);
  }
  function inspect(b) {
    const area = b.closest('.ypm-main'), p = memo?.z.all[ui.i], g = p?.games[+b.dataset.ypmGame];
    if (area && g) area.querySelector('output').textContent = describe(g);
  }
  function hover(e) {
    if (e.target.classList?.contains('ypm-bar')) inspect(e.target);
  }
  document.addEventListener('mouseover', hover);
  document.addEventListener('focusin', hover);
  document.addEventListener('click', e => {
    const b = e.target.closest?.('.ypm button');
    if (!b || !memo) return;
    const root = b.closest('.ypm'), z = memo.z, a = b.dataset;
    if ('ypmGrow' in a) return Y.reviewOpen('grow','live');
    if ('ypmGame' in a) return inspect(b);
    if ('ypmSlide' in a) {
      const panel = root.querySelector('.ypm-main');
      ui.start = a.ypmSlide === 'peak' ? null : +panel.dataset.ypmStart + Number(a.ypmSlide);
      panel.outerHTML = chart(z.all[ui.i],ui.start);
      root.querySelector('[data-ypm-slide="' + a.ypmSlide + '"]')?.focus({preventScroll:true});
      return;
    }
    let focus;
    if ('ypmMore' in a) {
      const pool = tabs(z).find(t=>t[0]===ui.tab)[2];
      focus = '[data-ypm-pick="' + pool[ui.n].i + '"]';
      ui.n += 12;
    } else if ('ypmTab' in a) {
      ui = fresh();
      ui.tab = a.ypmTab;
      focus = '[data-ypm-tab][aria-pressed=true]';
    } else if ('ypmPick' in a) {
      ui.i = Number(a.ypmPick);
      ui.start = null;
      focus = '[data-ypm-pick][aria-pressed=true]';
    } else return;
    const box = document.createElement('div');
    box.innerHTML = render(z,ui);
    const next = box.firstElementChild;
    root.replaceWith(next);
    next.querySelector(focus)?.focus({preventScroll:true});
    if ('ypmPick' in a && next.getBoundingClientRect().top < 0) next.scrollIntoView({block:'start'});
  });
  Y.mods.prime = {build,html,render};
})();
