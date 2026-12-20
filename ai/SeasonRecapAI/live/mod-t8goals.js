/* Album stories from finished match events. No poll hooks, card grants or betting actions. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.t8goals) return;
  const esc = Y.esc;
  const clean = n => String(Y.cleanName(n || '') || '').trim();
  const short = n => Y.lastName(n) || n;
  const when = g => g.date.slice(5).replace('-', '.') + ' · ' + g.opp + (g.home ? ' 홈' : ' 원정');
  const minute = g => g.min == null ? (g.count || 1) + '골' : esc(g.min) + '′';
  const time = e => /^\d{1,3}\+\d{1,2}$/.test(e.tx) ? e.tx :
    /^\d{1,3}(\+\d{1,2})?$/.test(e.t) ? String(e.t) : null;
  const side = p => p.no || p.n.split(/\s+/).map(s => s.charAt(0)).join('').slice(0, 2).toUpperCase();
  const pairKey = (a, b) => JSON.stringify([a.id, b.id].sort());
  const rgb = s => /^#[a-f\d]{6}$/i.test(s) ? s : '#852635';
  const style = () => Y.esCss('t8GoalsCss', 'v6-t8goals.css');

  // The match archive is career-wide. Join only full names with an unambiguous album identity.
  function evidence(d, cards) {
    const people = new Map(), ids = new Map(), ambiguous = new Set();
    for (const c of cards?.list || []) {
      if (!c || c.club !== d.club || c.sea !== d.season || !c.k || !c.id || !clean(c.n)) continue;
      const n = clean(c.n), id = String(c.id), p = people.get(n);
      if (p && p.id !== id) ambiguous.add(n);
      if (ids.has(id) && ids.get(id) !== n) { ambiguous.add(n); ambiguous.add(ids.get(id)); }
      ids.set(id, n);
      if (!p || c.t === 'base') people.set(n, {id, n, k:c.k});
    }
    const squad = new Map();
    for (const p of d.squad || []) {
      const n = clean(p?.name);
      if (squad.has(n) || (p?.id && people.has(n) && String(p.id) !== people.get(n).id)) ambiguous.add(n);
      squad.set(n, p);
    }
    for (const n of ambiguous) people.delete(n);

    const goals = [], archive = Y.mcStore(d), used = new Set(), players = new Map();
    for (const r of archive.list || []) {
      if (!r?.id || !r.comp || !r.date || !r.home || !r.away || r.home === r.away || r.friendly ||
          r.replay || r.multi || r.done === false || (r.live && !r.done) || used.has(r.id) ||
          Y.isFriendlyComp(r.comp) || (r.club && r.club !== d.club) || (r.season && r.season !== d.season) ||
          r.id !== [r.date, r.home, r.away].join('|') || !/^\d+$/.test(r.hs) || !/^\d+$/.test(r.as)) continue;
      const date = r.date.slice(0, 10), home = r.home === d.club;
      const live = d.liveMatch?.match;
      if ((archive.live?.id === r.id && !archive.live.done) ||
          (live?.live && !live.done && [live.date, live.home, live.away].join('|') === r.id) ||
          (!home && r.away !== d.club) || (r.mineHome != null && !!r.mineHome !== home) ||
          !Number.isFinite(Date.parse(date)) || new Date(date).toISOString().slice(0, 10) !== date ||
          date > d.gameDate || date < d.clubJoined || Y.lfSeasonOf(date) !== d.season) continue;
      used.add(r.id);
      const gf = +(home ? r.hs : r.as), ga = +(home ? r.as : r.hs);
      const opp = home ? r.away : r.home, men = (home ? r.hMen : r.aMen) || [];
      const who = name => {
        const n = clean(name), p = people.get(n);
        if (!p) return null;
        const mp = men.filter(x => x && clean(x.name) === n);
        if (mp.length > 1 || (mp[0]?.id && String(mp[0].id) !== p.id)) return null;
        const no = mp[0]?.no || mp[0]?.number;
        return {...p, no: /^[1-9]\d{0,2}$/.test(no) ? String(no) : ''};
      };
      if (!gf || gf > 99 || !Array.isArray(men)) continue;
      const game = {fixture:r.id, date, home, opp, gf, ga, comp:r.comp,
        league:r.league !== false && r.comp === d.division && !/플레이\s*오프|play[\s-]?off/i.test(r.stage)};
      const events = (r.ev || []).filter(e => e?.k === 'goal' && e.home != null && !!e.home === home);
      const scores = events.filter(e => !e.void && !e.cancelled && !e.canceled);
      const valid = n => /^\d+$/.test(n);
      const total = key => men.reduce((n,p) => n + (valid(p?.[key]) ? +p[key] : 0), 0);
      players.set(r.id, who);
      // A final report can have no live timeline. Keep one entry per scorer,
      // never infer a minute, an assist, or the order of their goals.
      if (!events.length) {
        if (total('goals') !== gf) continue;
        for (const p of men) {
          if (!valid(p?.goals) || !+p.goals) continue;
          const scorer = who(p.name);
          if (scorer) goals.push({...game, min:null, scorer, count:+p.goals});
        }
        continue;
      }
      // app.js can fill who/ast from stat deltas. Require the official incident
      // sequence and matching final totals. Assists can still land on a nearby
      // goal, even with inc set, so exclude that whole three-minute window.
      if (scores.length !== gf || scores.some(e => !e.inc || !e.who) ||
          total('goals') !== scores.filter(e => !e.og).length) continue;
      const confirmed = (p, stat, field) => {
        const row = men.find(x => x && clean(x.name) === p.n);
        return valid(row?.[stat]) && +row[stat] === scores.filter(e => !e.og && clean(e[field]) === p.n).length;
      };
      const assists = total('assists') <= gf;
      for (const e of scores) {
        if (e.og) continue;
        const scorer = who(e.who);
        if (!scorer || !confirmed(scorer,'goals','who')) continue;
        const min = time(e), helper = assists && !e.pen && who(e.ast);
        const isolated = min && scores.every(x => x === e || Math.abs(parseInt(time(x),10) - parseInt(min,10)) > 3);
        const assist = isolated && helper && helper.id !== scorer.id && confirmed(helper,'assists','ast') ? helper : null;
        goals.push({...game, min, scorer, assist});
      }
    }
    goals.sort((a, b) => a.date.localeCompare(b.date) || parseInt(a.min, 10) - parseInt(b.min, 10));
    return {goals, players, squad};
  }

  function pairs(goals) {
    const found = new Map(), first = new Map();
    for (const g of goals) {
      if (!g.assist) continue;
      const a = g.assist, b = g.scorer, key = pairKey(a, b);
      if (found.has(key)) continue;
      const route = JSON.stringify([a.id,b.id]), prior = first.get(JSON.stringify([b.id,a.id]));
      if (!first.has(route)) first.set(route, g);
      if (prior && prior.date !== g.date) found.set(key, {key, scenes:[prior,g]});
    }
    return Array.from(found.values()).reverse();
  }

  // A purchased scarf keeps its two real source events even after the matches age out.
  function duos(d, goals) {
    const options = new Map(), shop = Y.mods.t8shop;
    function add(sea, pair, scenes, kept) {
      const key = JSON.stringify([sea,pair]);
      options.set(key, {key, sea, pair, scenes, kept});
    }
    for (const r of pairs(goals)) add(d.season, r.key, r.scenes, false);
    if (shop) for (const item of shop.list('scarf', true)) {
      const scenes = item.value?.scenes;
      if (!Array.isArray(scenes) || scenes.length !== 2) continue;
      const [a,b] = scenes;
      if (!scenes.every(g => g?.date && g.date <= d.gameDate && g.scorer?.id && g.scorer.n && g.assist?.id && g.assist.n) ||
          a.date === b.date || a.scorer.id === b.scorer.id ||
          a.scorer?.id !== b.assist.id || b.scorer?.id !== a.assist.id || pairKey(a.scorer,b.scorer) !== item.key) continue;
      add(item.sea, item.key, scenes, true);
    }
    return Array.from(options.values());
  }

  function tenGoals({goals, squad}) {
    const found = new Map();
    for (const g of goals) {
      const n = g.scorer.n, p = squad.get(n);
      if (!p || !(p.apps >= 1) || !Number.isInteger(+p.goals) || p.goals < 1) continue;
      if (!found.has(n)) found.set(n, {key:n, total:+p.goals, count:0, scenes:[]});
      found.get(n).count += g.count || 1;
      found.get(n).scenes.push(g);
    }
    // Partial history remains useful. Never assign a particular goal number to an incomplete sequence.
    return Array.from(found.values()).filter(x => x.count <= x.total)
      .sort((a, b) => Math.abs(a.total - 10) - Math.abs(b.total - 10) || b.count - a.count);
  }

  function picks(d, s, {goals, players}) {
    const found = [], ck = Y.ybx_?.ck(), saved = s?.ybB?.[ck], seen = new Set();
    if (!ck) return found;
    for (const q of s?.ybBook?.log || []) {
      if (!q || q.sea !== d.season || q.kind !== 'b' || q.cup || !/^[wl]$/.test(q.res) || q.replay || !q.key) continue;
      let fixture = q.fixture, name = q.scorer;
      // Before scorer fields were kept, only the last slip can still carry the full leg.
      if (!name && saved?.done && !saved.cup && saved.res === q.res && saved.sea === q.sea &&
          saved.legs?.some(l => l.m === 'S' && /^[wl]$/.test(l.r)) &&
          q.key === [ck, 'b', saved.fid, saved.at].join('|')) {
        fixture = saved.fid; name = saved.top;
      }
      const predicted = players.get(fixture)?.(name);
      if (!fixture || !predicted || seen.has(fixture) || !q.key.startsWith([ck,'b',fixture,''].join('|'))) continue;
      const scenes = goals.filter(g => g.league && g.fixture === fixture && g.date === q.day && g.comp === q.comp);
      if (!scenes.length) continue;
      seen.add(fixture);
      found.push({key:q.key, predicted, scenes});
    }
    return found;
  }

  function items(ctx) {
    const {d, cards, s} = ctx;
    if (!d?.club || !d.season || !d.gameDate) return [];
    const facts = evidence(d, cards), out = [];
    function add(id, rows, draw) {
      if (!rows.length) return;
      const find = key => rows.find(row => row.key === key);
      out.push({id, match:value => !!find(value),
        forCard:card => id === 'duo' && rows.find(r => r.sea === card.sea &&
          r.scenes.some(g => g.scorer.id === String(card.id) && g.scorer.n === clean(card.n))),
        render(c) {
        style();
        const row = find(c.v.value) || rows[0];
        c.v.value = row.key;
        return draw(c, row, rows);
      }, bind(c) { bind(c, find(c.v.value), rows); }});
    }
    add('duo', duos(d, facts.goals), duo);
    add('ten', tenGoals(facts), ten);
    add('pick', picks(d, s, facts), pick);
    return out;
  }

  function choose(rows, row, label, text) {
    if (rows.length < 2) return '';
    return '<select class="t8-select t8g-choose" data-g-select aria-label="' + label + '">' +
      rows.map((r,i) => '<option value="' + i + '"' + (r === row ? ' selected' : '') + '>' + esc(text(r)) + '</option>').join('') + '</select>';
  }
  function shirt(p) {
    return '<span class="t8g-kit" aria-hidden="true"><i></i><b>' + esc(side(p)) + '</b></span>';
  }
  function card(p, role, available = true) {
    const action = available ? 'data-ycard="' + esc(p.k) + '"' : 'disabled';
    return '<button type="button" ' + action + ' class="t8g-card" aria-label="' + esc(p.n) +
      (available ? ' 선수 카드 보기' : ' 보관된 카드가 없어요') + '">' +
      shirt(p) + '<span>' + esc(p.n) + '</span><small>' + role + (available ? ' ↗' : ' · 카드 없음') + '</small></button>';
  }
  function report(g) {
    return '<button type="button" class="t8-btn" data-mcsel="' + esc(g.fixture) + '">경기 리포트 ↗</button>';
  }
  function weave(a, b, club) {
    const edge = p => '<i>' + esc(side(p)) + '</i>';
    return '<div class="t8g-knit"><div>' + edge(a) + '<strong>' + esc(club) + '</strong>' + edge(b) + '</div></div>';
  }
  function duo(c, r, rows) {
    const {d,v} = c, shop = Y.mods.t8shop;
    const q = shop?.quote('scarf', r.pair, r.sea), pos = v.scene || 0, g = r.scenes[pos];
    const a = r.scenes[0].scorer, b = r.scenes[1].scorer;
    const available = p => (c.cards?.list || []).some(x => x?.k === p.k && x.club === d.club &&
      x.sea === r.sea && String(x.id) === p.id);
    const left = v.left || q?.value?.left || b.id;
    const hue = rgb(q?.value?.color || d.color);
    const preview = shop ? '<div class="t8g-scarf"><div><b>둘이 짠 머플러</b><button type="button" class="t8g-link" data-g-order>⇄ 양쪽 바꾸기</button></div>' +
      weave(left === a.id ? a : b, left === a.id ? b : a, d.club) + shop.checkout(q) + '</div>' : '';
    r.quote = q;
    r.purchase = {left, color:hue, scenes:r.scenes};
    const steps = r.scenes.map((x,i) => '<button type="button" class="t8g-step" data-g-scene="' + i +
      '" aria-pressed="' + (pos === i) + '"><small>' + esc(when(x)) + ' · ' + minute(x) + '</small><b>' +
      esc(short(x.assist.n)) + ' <i>→</i> ' + esc(short(x.scorer.n)) + '</b></button>').join('');
    return '<div class="t8-grid t8g-duo" style="--kit:' + hue + '"><section class="t8g-board">' +
      choose(rows,r,'두 선수 선택',x => x.sea + ' · ' + x.scenes.map(g => short(g.scorer.n)).join(' × ') + (x.kept ? ' · 소장' : '')) +
      '<div class="t8g-focus">' + (r.sea !== d.season ? esc(r.sea) + ' · ' : '') + esc(g.comp) + ' · ' + esc(when(g)) + '</div><div class="t8g-pair">' +
      card(g.assist, '도움', available(g.assist)) + '<span aria-hidden="true">→</span>' +
      card(g.scorer, g.min == null ? '득점' : minute(g) + ' 골', available(g.scorer)) + '</div>' +
      '<button type="button" class="t8-btn" data-g-scene="' + (1-pos) + '">↻ 카드 뒤집기 · ' + (pos + 1) + ' / 2</button></section>' +
      '<section class="t8g-stack">' + steps + preview + '</section></div>';
  }

  function ten(c, r, rows) {
    const player = r.scenes[0].scorer, grouped = new Map();
    for (const g of r.scenes) {
      if (!grouped.has(g.fixture)) grouped.set(g.fixture, []);
      grouped.get(g.fixture).push(g);
    }
    const lines = Array.from(grouped.values()).map(list => {
      const g = list[0];
      return '<div class="t8g-game"><div><b>' + esc(when(g)) + '</b><small>' + esc(g.comp) + ' · ' + g.gf + '–' + g.ga + '</small></div>' +
        '<span>' + list.map(x => '<button type="button" data-ycard="' + esc(x.scorer.k) + '" aria-label="' +
          esc(x.scorer.n) + ' ' + minute(x) + ' 카드 보기">' + minute(x) + ' ↗</button>').join('') + '</span>' + report(g) + '</div>';
    }).join('');
    return '<div class="t8-grid t8g-ten" style="--kit:' + rgb(c.d.color) + '"><section class="t8g-board">' +
      choose(rows,r,'선수 선택',x => x.key + ' · ' + x.total + '골') + card(player, '선수 카드') +
      '<div class="t8g-progress"><b>시즌 10골</b><strong>' + Math.min(r.total,10) + ' / 10' + (r.total >= 10 ? ' 달성' : '') +
      '</strong></div><div class="t8g-bar" aria-hidden="true">' + Array.from({length:10},(_,i) => '<i class="' +
      (i < r.total ? 'lit' : '') + '"></i>').join('') + '</div></section>' +
      '<section class="t8-panel"><h3 class="t8-title">이번 시즌 ' + r.total + '골 중 <span class="t8-num">' +
      r.count + '골 확인</span></h3><p class="t8-sub">기록이 남은 ' + grouped.size +
      '경기예요. 득점 장면을 누르면 선수 카드가 열려요.</p><div class="t8g-list">' + lines + '</div></section></div>';
  }

  function pick(c, r, rows) {
    const pos = c.v.scene || 0, g = r.scenes[pos], right = g.scorer;
    const option = choose(rows,r,'경기 선택',x => when(x.scenes[0]));
    return '<div class="t8-grid t8g-pick" style="--kit:' + rgb(c.d.color) + '"><section class="t8g-board">' +
      '<div class="t8g-focus">' + esc(g.comp) + ' · ' + esc(when(g)) + '</div><div class="t8g-pair">' +
      card(r.predicted, '예상한 선수') + '<span aria-hidden="true">·</span>' + card(right, '실제 득점자') + '</div>' +
      '<div class="t8g-focus">' + esc(c.d.club) + ' ' + g.gf + ' – ' + g.ga + ' ' + esc(g.opp) + '</div></section>' +
      '<section class="t8-panel">' + option + '<h3 class="t8-title">그날의 득점 장면</h3>' +
      '<p class="t8-sub">득점 장면을 고르면 두 선수의 카드를 함께 볼 수 있어요.</p>' +
      '<div class="t8g-list">' + r.scenes.map((x,i) => '<button type="button" class="t8g-step" data-g-scene="' +
        i + '" aria-pressed="' + (pos === i) + '"><small>' + minute(x) + (x.assist ? ' · 도움 ' + esc(x.assist.n) : '') +
        '</small><b>' + esc(x.scorer.n) + '</b></button>').join('') + '</div>' + report(g) + '</section></div>';
  }

  function bind(c, row, rows) {
    const {root, v, refresh} = c;
    root.querySelector('[data-g-select]')?.addEventListener('change', e => {
      v.value = rows[+e.target.value].key;
      v.left = ''; v.scene = 0;
      refresh();
    });
    root.querySelectorAll('[data-g-scene]').forEach(b => b.addEventListener('click', () => {
      v.scene = +b.dataset.gScene;
      refresh();
    }));
    root.querySelectorAll('[data-ycard],[data-mcsel]').forEach(b => b.addEventListener('click', () => c.close()));
    if (!row?.quote) return;
    root.querySelector('[data-g-order]').addEventListener('click', () => {
      v.left = row.scenes.find(g => g.scorer.id !== row.purchase.left).scorer.id;
      refresh();
    });
    root.querySelector('[data-t8buy]')?.addEventListener('click', async e => {
      const button = e.currentTarget;
      button.disabled = true;
      try {
        const result = await Y.mods.t8shop.buy(row.quote, row.purchase, d => {
          const cards = Y.cardsAll(d);
          const fresh = duos(d, evidence(d, cards).goals).find(r => r.key === row.key);
          return !!fresh && JSON.stringify(fresh.scenes) === JSON.stringify(row.scenes);
        });
        if (!button.isConnected) return;
        refresh();
        const message = result.ok ? '두 선수의 머플러를 간직했어요.' : result.why;
        if (!result.ok && !document.getElementById('t8-stage')) Y.toast('🧣', '머플러를 만들지 못했어요', message);
        else c.say(message);
      } finally { button.disabled = false; }
    });
  }
  Y.mods.t8goals = {items};
})(window.YG);
