/* Yagobi — club-stall-v1 (jacob 12-26 "셋 다"): Y코인 상점 › 구단 매점, the first page of the old 가계부.
   It tells the coins of a match as a day at the club shop: the shirts of whoever played well sell more. The till is the match pay
   mod-fanchat's econSettle already gave (sh.last / sh.log); this page only splits that amount into lines and hands out nothing.
   Sales are worked out from the line-up numbers yagobi.perf keeps, so the same match always sells the same. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, num = function (n) { return Math.round(n || 0).toLocaleString('ko-KR'); };
  var CSS = '#ys2 .stl{container:stl/inline-size;margin-bottom:4px}#ys2 .ys2-books:has(>.stl){max-width:1180px;grid-template-columns:repeat(auto-fit,minmax(min(100%,430px),1fr));align-items:start}#ys2 .ys2-books>:is(h2,.stl){grid-column:1/-1}#ys2 .ys2-books:has(>.stl) .ys2-panel h3{font-size:19px;margin:0 0 6px}#ys2 .stl-s{margin:-6px 0 16px;font-size:16px;color:var(--sub,#c4c8d0)}.stl-g{display:grid;grid-template-columns:minmax(0,1fr) 320px;gap:20px;align-items:start}.stl-g>*{min-width:0}'
    + '.stl-r{position:relative;border-radius:14px;padding:18px 20px 20px;background:linear-gradient(180deg,rgba(0,0,0,.45),rgba(0,0,0,.72)),#2b2523 center/cover;color:#fff}.stl-r.red{background-image:linear-gradient(180deg,rgba(0,0,0,.42),rgba(0,0,0,.68)),url(/np-boots.webp)}#ys2 .stl-r h3{margin:0 0 12px;font-size:18px;font-weight:750;color:#fff}'
    + '.stl-j{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;border-top:6px solid #96754c}.stl-j>div{text-align:center;position:relative;padding-top:14px;min-width:0}.stl-j>div::before{content:"";position:absolute;left:50%;top:0;width:3px;height:24px;background:#d0a56d}.stl-j svg{position:relative;display:block;width:100%;max-width:170px;margin:auto;filter:drop-shadow(0 8px 10px rgba(0,0,0,.55))}'
    + '.stl-j b{display:block;margin-top:8px;font-size:23px;line-height:1.25;font-weight:800;color:#fff}.stl-j b small{font-size:14px;font-weight:650;margin-left:2px}.stl-j span{font-size:14px;font-weight:650;color:#e3e3e6}.stl-j span.up{color:#ffd06b}'
    + '.stl-l{margin-top:14px;padding:16px 20px;border-radius:14px;background:var(--plate,#1a1b1f);border:var(--stroke,1px solid #34373e)}#ys2 .stl .stl-l h3{margin:0 0 6px;font-size:17px}.stl-l div{display:grid;grid-template-columns:minmax(110px,150px) minmax(0,1fr) 80px;gap:12px;align-items:center;min-height:38px;font-size:15px}.stl-l b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.stl-l i{min-width:4px;display:block;height:9px;border-radius:5px;background:var(--cc)}.stl-l em{font-style:normal;color:inherit;text-align:right;font-weight:700;font-variant-numeric:tabular-nums}'
    + '.stl-c{padding:22px 22px 30px;background:#f6f2e8;color:#1f1b17;font-size:15px;clip-path:polygon(0 0,100% 0,100% calc(100% - 9px),95% 100%,90% calc(100% - 9px),85% 100%,80% calc(100% - 9px),75% 100%,70% calc(100% - 9px),65% 100%,60% calc(100% - 9px),55% 100%,50% calc(100% - 9px),45% 100%,40% calc(100% - 9px),35% 100%,30% calc(100% - 9px),25% 100%,20% calc(100% - 9px),15% 100%,10% calc(100% - 9px),5% 100%,0 calc(100% - 9px))}#ys2 .stl-c h4{margin:0;text-align:center;font-size:19px;font-weight:800;color:#1f1b17}#ys2 .stl-c p{display:block;margin:3px 0 14px;text-align:center;font-size:14px;color:#554b42}'
    + '.stl-c div{display:flex;justify-content:space-between;gap:10px;padding:9px 0;border-top:1px dashed #a3988a;font-weight:600}.stl-c div b{white-space:nowrap;font-weight:750;font-variant-numeric:tabular-nums}.stl-c small{display:block;margin-top:1px;font-size:13px;font-weight:500;color:#5a5047}.stl-c .t{margin-top:4px;border-top:2px solid #1f1b17;font-size:20px;font-weight:800}.stl-c .t b{font-weight:850}'
    + '@container stl (max-width:820px){.stl-g{grid-template-columns:1fr}.stl-j b{font-size:19px}}';
  function css() { if (document.getElementById('stl-css')) return; var s = document.createElement('style'); s.id = 'stl-css'; s.textContent = CSS; document.head.appendChild(s); }
  function day(s) { return String(s || '').slice(0, 10); }
  function col(d) { return /^#[0-9a-f]{6}$/i.test(d.color || '') ? d.color : '#33507d'; }
  function red(d) { var c = col(d), r = parseInt(c.slice(1, 3), 16), g = parseInt(c.slice(3, 5), 16), b = parseInt(c.slice(5, 7), 16); return r > 70 && r > g * 1.6 && r > b * 1.35; }

  // Shirts one player sells on one match day: minutes on the pitch, then goals, assists and the rating; a home crowd buys more.
  function shirts(d, g, x) {
    if (!x || !(x.m > 0)) return 0;
    var crowd = Math.max(1500, Math.min(80000, +((d.crowd || {}).average) || 9000)), base = 6 + Math.sqrt(crowd) * .16;
    var f = Math.min(1, x.m / 60) * .8 + 1.5 * Math.min(4, x.g || 0) + .8 * Math.min(3, x.a || 0) + Math.max(0, (x.r || 0) - 6.7) * .8 + (Y.seedOf(x.n) % 7) / 20;
    return Math.round(base * f * (g.home ? 1 : .65) * (g.res === 'W' ? 1.15 : g.res === 'L' ? .7 : 1));
  }
  function sales(d) {
    var L = []; try { L = (Y.perfAll(d).games || []).filter(function (g) { return g && !g.multi && g.ps && g.ps.length && day(g.date) <= day(d.gameDate); }); } catch (e) { }
    return L.sort(function (a, b) { return day(a.date) < day(b.date) ? 1 : -1; }).map(function (g) { var by = {}, t = 0; g.ps.forEach(function (x) { by[x.n] = shirts(d, g, x); t += by[x.n]; }); return { g: g, by: by, all: t }; });
  }
  // The till: whole coins, and the lines always add up to what the match really paid.
  function till(paid, g, n) {
    var won = g && g.res === 'W', best = g && (g.ps || []).filter(function (x) { return x.g >= 2; }).sort(function (a, b) { return b.g - a.g; })[0], rows = [], rest = paid;
    var put = function (name, part, sub) { var v = Math.round(paid * part); if (v > 0) { rest -= v; rows.push([name, v, sub]); } };
    if (won) put('승리 머플러', .15); if (best) put('기념 엽서', .1, Y.lastName(best.n) + ' ' + best.g + '골 기념'); put(g && g.home === false ? '원정 응원 용품' : '경기 날 간식', .25);
    rows.unshift(['유니폼' + (n ? ' ' + num(n) + '장' : ''), rest]); return rows;
  }
  // s = the shop ledger, per = ledger units in one Y
  function html(s, per) {
    css(); var d = Y.state && Y.state.data; if (!d) return '';
    var S = sales(d), now = S[0], was = S[1], last = s.last && !s.last.rp ? s.last : null, log = (s.log || []).filter(function (r) { return r && !r.pot && !r.qr; }), sq = {}, sea = {}, c = col(d);
    (d.squad || []).forEach(function (p) { sq[Y.cleanName(p.name)] = p; });
    S.forEach(function (x) { Object.keys(x.by).forEach(function (n) { sea[n] = (sea[n] || 0) + x.by[n]; }); });
    var g = now && now.g, vs = function (r) { return r.opp + '전 ' + r.gf + '–' + r.ga + (r.res === 'W' ? ' 승리' : r.res === 'L' ? ' 패배' : ' 무승부'); };
    var rack = now ? Object.keys(now.by).sort(function (a, b) { return now.by[b] - now.by[a]; }).slice(0, 4).map(function (n) {
      var p = sq[n] || {}, diff = was && was.by[n] != null ? now.by[n] - was.by[n] : 0;
      return '<div title="' + esc(n) + '">' + Y.shirtSvg(Y.lastName(n), p.number, c, 1) + '<b>' + num(now.by[n]) + '<small>장</small></b><span class="' + (diff > 0 ? 'up' : '') + '">' + (diff > 0 ? '▲ ' + num(diff) : diff < 0 ? '▼ ' + num(-diff) : '&nbsp;') + '</span></div>';
    }).join('') : '';
    var top = Object.keys(sea).sort(function (a, b) { return sea[b] - sea[a]; }).slice(0, 5), max = sea[top[0]] || 1;
    var same = last && g && day(String(last.id || '').split('|')[0]) === day(g.date), paid = Math.round((last ? last.pa || (last.base || 0) + (last.rb || 0) + (last.gk || 0) : 0) / per), prev = log[1];
    var slip = paid > 0 ? '<aside class="stl-c"><h4>' + esc((d.club || '') + ' 매점') + '</h4><p>' + esc(day(String(last.id || '').split('|')[0]).replace(/-/g, '.') + ' · ' + (last.opp || '') + '전') + '</p>'
      + till(paid, same ? g : { res: String(last.res || '').toUpperCase(), home: last.home, ps: [] }, same ? now.all : 0).map(function (r) { return '<div><span>' + esc(r[0]) + (r[2] ? '<small>' + esc(r[2]) + '</small>' : '') + '</span><b>+' + num(r[1]) + ' Y</b></div>'; }).join('')
      + '<div class="t"><span>이날 수입</span><b>' + num(paid) + ' Y</b></div>' + (prev && prev.total ? '<small>지난 경기 ' + esc((prev.opp || '') + '전 ' + String(prev.sc || '').replace('-', '–')) + ' 때는 ' + num(prev.total / per) + ' Y</small>' : '') + '</aside>'
      : '<aside class="stl-c"><h4>' + esc((d.club || '') + ' 매점') + '</h4><p>아직 영수증이 없어요</p><div><span>다음 경기가 끝나면 그날 수입이 여기에 찍혀요.</span></div></aside>';
    return '<div class="stl" style="--cc:' + c + '"><p class="stl-s">잘한 선수의 유니폼이 더 팔려요.' + (g ? ' ' + esc(vs(g)) : '') + '</p><div class="stl-g"><div>'
      + '<div class="stl-r' + (red(d) ? ' red' : '') + '"><h3>' + (g ? '지난 경기에 많이 팔린 유니폼' : '유니폼 판매대') + '</h3>' + (rack ? '<div class="stl-j">' + rack + '</div>' : '<p>첫 경기를 치르면 많이 팔린 유니폼이 걸려요.</p>') + '</div>'
      + (top.length ? '<div class="stl-l"><h3>이번 시즌 판매 순위</h3>' + top.map(function (n, i) { return '<div><b>' + (i + 1) + '. ' + esc(Y.lastName(n)) + '</b><i style="width:' + Math.max(3, Math.round(sea[n] * 100 / max)) + '%"></i><em>' + num(sea[n]) + '장</em></div>'; }).join('') + '</div>' : '')
      + '</div>' + slip + '</div></div>';
  }
  Y.mods.clubstall = { html: html, _till: till, _sales: sales };
})();
