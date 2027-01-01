// 큰 승리를 빼면 (bigwin-v1, jacob 01-01 "1번과 2번 만들기"): 시즌 결산 › 순위. Goals a league game, without the two games with the most goals, and the middle game.
(function () {
  'use strict';
  const Y = window.YG, E = Y.esc, LEAST = 10;
  // The season's league games with both scores known. One row a day: the log and the fixtures can both hold a game.
  function games(S) {
    const d = Y.state.data; if (!S || !S.club || !S.season || !d) return [];
    const all = S._rvArchived ? (Y.recordMatches(d) || []).filter(g => g.club === S.club && g.season === S.season) : Y.seasonGames(S) || [], day = {};
    for (const g of all) if (g && g.date && (g.lg === true || g.league === true) && g.gf != null && g.ga != null && g.gf !== '' && Number.isInteger(+g.gf)) day[String(g.date).slice(0, 10)] = g;
    return Object.keys(day).sort().map(k => day[k]);
  }
  function build(S) {
    const L = games(S), n = L.length; if (n < LEAST) return null;
    const by = L.slice().sort((a, b) => b.gf - a.gf || (b.gf - b.ga) - (a.gf - a.ga)), top = by.slice(0, 2), sum = L.reduce((t, g) => t + +g.gf, 0), two = +top[0].gf + +top[1].gf;
    if (!sum) return null;
    const mid = (+by[n >> 1].gf + +by[(n - 1) >> 1].gf) / 2, bins = Array(+by[0].gf + 1).fill(0); L.forEach(g => bins[+g.gf]++);
    const played = S.table && (S.table.find(r => r && r.mine) || {}).played;
    if (+played > 0 && n > +played) return null;   // more games than the table has: something counted twice, say nothing
    return { n, sum, top, two, avg: sum / n, rest: (sum - two) / (n - 2), mid, bins, played: +played > n ? +played : n };
  }
  function html(S) {
    const z = build(S); if (!z) return '';
    const f = v => v.toFixed(2), leans = z.avg - z.rest >= .15, hot = z.top.map(g => +g.gf), most = Math.max(...z.bins);
    const say = leans ? '두 경기에서 ' + z.two + '골을 몰아 넣었어요. 나머지 ' + (z.n - 2) + '경기는 경기당 ' + f(z.rest) + '골이에요.' : '큰 승리에 기대지 않았어요. 두 경기를 빼도 경기당 ' + f(z.rest) + '골이에요.';
    const num = (t, v, c) => '<div><span style="display:block;font-size:13px;opacity:.78">' + t + '</span><b style="font-size:30px;line-height:1.25' + (c ? ';border-bottom:4px solid #e0703a' : '') + '">' + v + '</b></div>';
    const bars = z.bins.map((b, i) => { const h = hot.filter(x => x === i).length, px = k => Math.round(k / most * 120);
      return '<div style="flex:1 1 0;max-width:64px;min-width:0;text-align:center" title="' + i + '골 넣은 경기 ' + b + '번"><b style="font-size:13px">' + (b || '') + '</b>' + (h ? '<i style="display:block;height:' + Math.max(5, px(h)) + 'px;background:#e0703a;border-radius:4px 4px ' + (b > h ? '0 0' : '4px 4px') + '"></i>' : '') + (b > h ? '<i style="display:block;height:' + Math.max(4, px(b - h)) + 'px;background:var(--rv-bar,#518fde);border-radius:' + (h ? '0 0 4px 4px' : '4px') + '"></i>' : '') + '<span style="display:block;font-size:13px;margin-top:5px;white-space:nowrap">' + i + '골</span></div>'; }).join('');
    const line = g => '<div style="display:flex;gap:12px;padding:8px 0;border-top:1px solid #8a98b755"><span style="opacity:.78;white-space:nowrap">' + +String(g.date).slice(5, 7) + '월 ' + +String(g.date).slice(8, 10) + '일</span><span style="flex:1;min-width:0;overflow-wrap:anywhere">' + E(g.opp || '상대 모름') + (g.home == null ? '' : g.home ? ' 홈' : ' 원정') + '</span><b>' + +g.gf + '–' + +g.ga + '</b></div>';
    return '<section class="da-box" data-yg-extra="bigwin" style="grid-column:1/-1;min-width:0"><header><b>큰 승리를 빼면</b></header>'
      + '<div class="da-in" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,370px),1fr));gap:20px 36px;padding:20px;font-size:14px;line-height:1.45;font-variant-numeric:tabular-nums;word-break:keep-all">'
      + '<div style="min-width:0"><strong style="display:block;font-size:20px;line-height:1.4">' + say + '</strong><div style="display:flex;flex-wrap:wrap;gap:12px 28px;margin:16px 0">' + num('경기당 득점', f(z.avg)) + num('두 경기를 빼면', f(z.rest), 1) + num('보통 경기', (z.mid % 1 ? z.mid.toFixed(1) : z.mid) + '골') + '</div>' + z.top.map(line).join('') + '</div>'
      + '<div style="align-self:end;min-width:0"><div style="display:flex;align-items:flex-end;gap:8px">' + bars + '</div><p style="margin:12px 0 0;font-size:13px;opacity:.78">리그 ' + (z.played > z.n ? z.played + '경기 가운데 기록이 있는 ' : '') + z.n + '경기를 넣은 골 수로 나눴어요. 주황은 가장 많이 넣은 두 경기, 보통 경기는 골 수로 줄 세운 가운데 값이에요.</p></div></div></section>';
  }
  Y.mods.bigwin = { build, html };
})();
