// Ctrl+K · only upcoming fixtures and the meeting summaries attached to them.
(function (Y) {
  'use strict';
  if (!Y?.find || Y.mods.fxfind) return;
  const esc = Y.esc, list = a => Array.isArray(a) ? a.filter(Boolean) : [];
  const day = v => {
    const t = String(v || '').slice(0, 10);
    return /^[1-9]\d{3}-\d\d-\d\d$/.test(t) && Number.isFinite(Date.parse(t)) &&
      new Date(t).toISOString().slice(0, 10) === t ? t : '';
  };
  const venue = g => g.home === true ? '홈' : g.home === false ? '원정' : '장소 미정';
  const integer = (n,signed=false) => (typeof n === 'number' || typeof n === 'string') &&
    (signed ? /^-?\d+$/ : /^\d+$/).test(n) && Number.isSafeInteger(+n);
  const key = g => JSON.stringify([g.date, g.opp, g.home, g.comp]);
  const owner = d => JSON.stringify([d.career, d.club, d.season]);
  // Keep the row index in sync with yg5match.model(), including undated fixtures.
  const games = d => list(d.next).filter(g => g.opp && (!g.date || !d.gameDate || g.date >= String(d.gameDate).slice(0, 10)));
  const live = d => {
    const m = d.liveMatch?.match || list(d.liveMatch?.scores).find(g => g.mine && g.live && !g.done);
    return m && (m.live || m.done);
  };
  function result(g) {
    if (!integer(g.gf) || !integer(g.ga)) return '점수 미확인';
    return g.gf + '–' + g.ga + ' ' + ({ W:'승', L:'패', D:'무' }[g.res] ||
      (+g.gf > +g.ga ? '승' : +g.gf < +g.ga ? '패' : '무'));
  }
  function jump(id, scope, summary) {
    const locate = d => d && owner(d) === scope ? games(d).findIndex(x => key(x) === id) : -1;
    const d = Y.state.data, i = locate(d);
    if (i < 0) return Y.toast?.('📅', '일정이 바뀌었어요', '다시 검색해 주세요.', false, true);
    const target = i === 0 && !summary && !live(d) ? 'game' : 'matches', shell = Y.mods.yg5;
    if (!shell?.go(target)) return Y.navGo(target);
    // Wait for the route and the lazy match shell. Never use yesterday's index.
    requestAnimationFrame(() => Y.loadMod('yg5match', () => requestAnimationFrame(() => {
      const idx = locate(Y.state.data);
      if (idx < 0 || shell.route().key !== target) return;
      const root = document.querySelector('#y5Match');
      root?.querySelector('.ym-return')?.click();
      const row = () => root?.querySelector('[data-ym-date="' + idx + '"]');
      if (target === 'matches' && row()?.getAttribute('aria-pressed') === 'false') row().click();
      const b = row();
      b?.scrollIntoView({block:'nearest'});
      b?.focus({preventScroll:true});
      if (summary) Y.toast?.('⚽', '맞대결 요약', summary, false, true);
    })));
  }

  // mod-find has already folded punctuation, whitespace and accents.
  function dateTerms(iso) {
    if (!iso) return [];
    const [y,m,d] = iso.split('-'), terms = [y, y+'년', y+m+d, m+d];
    for (const mm of new Set([m,+m])) {
      terms.push(mm+'월');
      for (const dd of new Set([d,+d])) {
        terms.push(dd+'일', mm+'월'+dd+'일', y+'년'+mm+'월'+dd+'일', mm+'/'+dd, y+'/'+mm+'/'+dd);
      }
    }
    return terms;
  }
  function item(f, g, sub, action, prior, scope) {
    const iso = day(g.date), terms = dateTerms(iso), where = venue(g), past = g !== f;
    const opp = String(f.opp), label = opp+' · '+where, id = key(f);
    const name = Y.find._norm(opp), initials = Y.find._cho(name), comp = Y.find._norm(g.comp);
    const summary = past ? iso.replaceAll('-', '.')+' · '+label+' · '+action : '';
    return {
      g:'경기', t:[label, iso, g.comp, past?'맞대결':'예정'].join(' · '),
      fxScore(q) {
        if (terms.includes(q) || q === name || (q.length>1 && q === initials)) return 105;
        if (name.startsWith(q) || (q.length >= 2 && (name.includes(q) || (/^[ㄱ-ㅎ]+$/.test(q) && initials.includes(q))))) return 88;
        if (name.includes(q) || (/^[ㄱ-ㅎ]+$/.test(q) && initials.includes(q))) return 50;
        return comp.includes(q) || where === q || (past && q === '맞대결') ? 60 : 0;
      },
      fxRow(i, on, query) {
        const stamp = iso ? iso.slice(5).replace('-', '.')+'<small>'+iso.slice(0,4)+'</small>' : '미정';
        const extra = prior && /\d/.test(query) ?
          '<span class="yff-last">직전 맞대결　'+esc(prior)+'</span>' : '';
        return '<button type="button" class="yf-it yff'+(on?' on':'')+'" data-yfi="'+i+'">'+
          '<span class="yff-day">'+stamp+'</span><span class="yff-main"><b>'+esc(label)+'</b>'+
          '<small>'+esc(sub)+'</small></span><strong>'+esc(action)+'</strong>'+extra+'</button>';
      },
      go() { jump(id, scope, summary); }
    };
  }
  function entries(d) {
    const out = [], history = new Map(), seen = new Set(), today = day(d.gameDate);
    const scope = owner(d), table = list(d.table), early = Y.mods.yg5?.beforeLeague(d);
    games(d).forEach((f, i) => {
      if (seen.has(key(f))) return;
      seen.add(key(f));
      const rank = !early && table.find(t => t.team === f.opp);
      const until = day(f.date);
      const past = list(f.meetings).filter(g => day(g.date) && !g.replay && !g.multi &&
        (!today || day(g.date) <= today) && (!until || day(g.date) < until))
        .sort((a,b) => day(b.date).localeCompare(day(a.date)));
      const last = past[0];
      const sub = [f.comp || '대회 미정', integer(rank?.pos) && +rank.pos > 0 && rank.pos+'위',
        integer(rank?.points,true) && rank.points+'점',
        !last && (f.meetings?.length ? '맞대결 미확인' : '맞대결 기록 없음')].filter(Boolean).join(' · ');
      const prior = last && [day(last.date).replaceAll('-', '.'), venue(last), result(last)].join('　');
      out.push(item(f, f, sub, i === 0 && !live(d) ? '경기 준비 ↗' : '일정 열기 ↗', prior, scope));
      for (const g of past) {
        const k = JSON.stringify([f.opp, key(g)]);
        if (history.has(k)) continue;
        const note = [g === last ? '직전 맞대결' : '맞대결', g.comp, '요약'].filter(Boolean).join(' · ');
        history.set(k, item(f, g, note, result(g), null, scope));
      }
    });
    return out.concat([...history.values()]);
  }
  Y.esCss('fxfindCss', 'v6-fxfind.css');
  Y.find.add(entries);
  Y.mods.fxfind = { entries };
})(window.YG);
