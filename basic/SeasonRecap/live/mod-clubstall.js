/* Yagobi — club-stall-v1 (jacob 12-26 "셋 다"): Y코인 상점 › 구단 매점, the first page of the old 가계부.
   It tells the coins of a match as a day at the club shop: the shirts of whoever played well sell more. The till is the match pay
   mod-fanchat's econSettle already gave (sh.last / sh.log); this page only splits that amount into lines and hands out nothing.
   기념 상품 (club-goods-v1) is the one thing made here; its sales are paid with the match, in mod-fanchat gdSell.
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
  // ── club-goods-v1 (jacob 12-26 "넷 다 만들기", sheet 4): a goal worth keeping becomes a product. 400 Y to make, sold at five matches
  // (mod-fanchat gdSell: win 130, draw 100, loss 80 Y, so never a loss), one at a time; sold out, it hangs in the 트로피룸.
  // A hat-trick gives a T-shirt, a title a scarf, any other goal a poster: FM's own picture of the goal, or the player's shirt without one.
  var COST = 400, N = 5, GCSS = '.gds{position:relative;display:block;flex:none;width:176px;padding:8px 8px 12px;background:#f6f1e4;color:#231b17;box-shadow:0 6px 18px rgba(0,0,0,.6);transform:rotate(-1.5deg);box-sizing:border-box}.gds:nth-child(even){transform:rotate(1.2deg)}.gds>i{position:relative;display:grid;place-items:center;height:158px;overflow:hidden;background:var(--gc,#33507d)}.gds>i::before{content:"";position:absolute;inset:0;background:linear-gradient(160deg,rgba(0,0,0,.18),rgba(0,0,0,.62))}.gds>i svg{position:relative;width:78%;max-height:92%;filter:drop-shadow(0 4px 8px rgba(0,0,0,.45))}.gds>i img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}'
    + '.gds.gdo>i{background:#d9d2c3}.gds.gdo>i::before{display:none}.gds>b{display:block;margin-top:8px;font-size:18px;line-height:1.25;font-weight:800;color:#231b17;overflow-wrap:anywhere}.gds>small{display:block;font-size:13px;line-height:1.35;color:#4f4238;overflow-wrap:anywhere}'
    + '.gdb{display:flex;gap:24px;align-items:center;margin-top:14px;padding:20px 22px;border-radius:14px;background:var(--plate,#1a1b1f);border:var(--stroke,1px solid #34373e)}.gdb>div{flex:1;min-width:0}#ys2 .gdb em{font-size:15px;font-weight:700}#ys2 .gdb h3{margin:2px 0 3px;font-size:23px;line-height:1.3;font-weight:800;overflow-wrap:anywhere}#ys2 .gdb p{margin:0;font-size:15px;line-height:1.5;color:var(--sub,#c4c8d0)}'
    + '.gdm{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px;margin:14px 0}.gdm span{padding:7px 4px;border-radius:8px;background:rgba(255,255,255,.06);text-align:center;font-size:14px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gdm b{display:block;min-height:1.35em;font-size:17px}.gdm .w{background:rgba(255,201,77,.18)}'
    + '.gdt{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 10px;font-size:16px}#ys2 .gdt b{font-size:23px;color:var(--gold,#ffc94d)}.gdt span:last-child{margin-left:auto;font-size:15px;color:var(--sub,#c4c8d0)}#ys2 .gdg{margin-top:14px;min-height:44px;padding:0 20px;border-radius:8px;background:var(--gold,#f0b13c);color:#1b1405;font-size:16px;font-weight:800}#ys2 .gdg:hover{filter:brightness(1.08)}'
    + '.gdn{margin-top:20px;padding:20px 22px;border-radius:14px;background:var(--plate,#1a1b1f);border:var(--stroke,1px solid #34373e)}#ys2 .gdn h3{margin:0 0 12px;font-size:17px}.gdn .gds{width:100%;transform:none;padding:0;background:none;box-shadow:none;color:var(--ink,#f2f3f5)}.gdn .gds>i{border-radius:8px}.gdn .gds>:is(b,small){color:inherit}.gdn .gds>b{font-size:17px}#ys2 .gdn p{margin:4px 0 0;font-size:14.5px;line-height:1.5;color:var(--sub,#c4c8d0)}'
    + '#ys2 .stl-c .gd{margin:0 -10px;padding:9px 10px;background:#f3d78c}'
    + '.gdw{margin:0 0 14px;padding:16px 20px 22px;border-radius:12px;background:linear-gradient(#3a2d27,#2a201b);color:#f3ead6}.gdw h3{margin:0 0 16px;font-size:16px;color:#f3ead6}.gdw h3 small{margin-left:8px;font-size:13px;font-weight:500;color:#d8ccb4}.gdw>div{display:flex;flex-wrap:wrap;gap:20px}'
    + '@container stl (max-width:560px){.gdb{flex-direction:column;align-items:stretch}.gdb>.gds{align-self:center}.gdm{gap:4px}.gdm span{font-size:13px}}';
  function gcss() { if (document.getElementById('gds-css')) return; var s = document.createElement('style'); s.id = 'gds-css'; s.textContent = GCSS; document.head.appendChild(s); }
  function mine(s) { var k = Y.shop.__x.career(); return (s.goods || []).filter(function (g) { return g.c === k; }); }
  function selling(s) { return mine(s).filter(function (g) { return g.r.length < N; })[0]; }
  function sum(g) { return g.r.reduce(function (a, r) { return a + r.v; }, 0); }

  // The goal of a match that is worth a poster: the winner, then the last equaliser, then the opener, then any goal of ours.
  function goalOf(d, g) {
    var r = (Y.mcStore(d).list || []).filter(function (x) { return day(x.date) === day(g.date) && (Y.cleanName(x.home || '') === Y.cleanName(g.opp) || Y.cleanName(x.away || '') === Y.cleanName(g.opp)); })[0], us = 0, ts = 0, L = [];
    if (!r) return null;
    var home = r.mineHome != null ? !!r.mineHome : r.home === d.club;
    (r.ev || []).filter(function (e) { return e && e.k === 'goal'; }).sort(function (a, b) { return (parseInt(a.t, 10) || 0) - (parseInt(b.t, 10) || 0); }).forEach(function (e) {
      if (!!e.home !== home) { ts++; return; }
      us++; if (!e.who || e.og) return;
      var late = parseInt(e.t, 10) >= 85, win = g.gf > g.ga && us === g.ga + 1 && ts <= g.ga, even = g.gf === g.ga && us === g.gf && ts === g.ga;
      L.push({ who: e.who, m: parseInt(e.t, 10) || 0, us: us, ts: ts, home: home, rank: win ? 3 : even ? 2 : us === 1 && !ts ? 1 : 0, what: win ? (late ? '극장골' : '결승골') : even ? (late ? '극장 동점골' : '동점골') : us === 1 && !ts ? '선제골' : '골' });
    });
    return L.sort(function (a, b) { return b.rank - a.rank || b.m - a.m; })[0] || null;
  }
  // The one product that can be made now, or null. A match gives one product only.
  function next(s) {
    var d = Y.state && Y.state.data; if (!d) return null;
    var made = {}; mine(s).forEach(function (g) { made[g.id] = 1; });
    var cup = (d.trophies || []).filter(function (t) { return t && t.name && (t.seasons || []).indexOf(d.season) >= 0 && !made['t|' + t.name + '|' + d.season]; })[0], base = { c: Y.shop.__x.career(), cc: col(d), r: [] };
    if (cup) return Object.assign(base, { id: 't|' + cup.name + '|' + d.season, k: '머플러', who: '우승', t: cup.name + ' 우승 머플러', h: cup.name, s: d.season + ' 우승', club: d.club });
    var L = []; try { L = (Y.perfAll(d).games || []).filter(function (g) { return g && !g.multi && g.res && g.ps && day(g.date) <= day(d.gameDate) && !/친선|friendl/i.test(String(g.comp || '')); }); } catch (e) { }
    L = L.sort(function (a, b) { return day(a.date) < day(b.date) ? 1 : -1; }).slice(0, N).filter(function (g) { return !made[day(g.date) + '|' + g.opp]; });
    var num = function (n) { var p = (d.squad || []).filter(function (p) { return Y.cleanName(p.name) === Y.cleanName(n); })[0]; return p ? p.number : ''; };
    var item = function (g, k, n, what, o) { var w = Y.lastName(Y.cleanName(n)); return Object.assign(base, { id: day(g.date) + '|' + g.opp, k: k, who: w, t: w + ' ' + what + ' ' + k, h: w, n: num(n), s: g.opp + '전 ' + g.gf + '–' + g.ga }, o); };
    for (var i = 0; i < L.length; i++) { var hat = L[i].ps.filter(function (x) { return x.g >= 3; })[0]; if (hat) return item(L[i], '티셔츠', hat.n, hat.g > 3 ? hat.g + '골' : '해트트릭', { g: hat.g }); }
    for (i = 0; i < Math.min(3, L.length); i++) {
      var b = goalOf(d, L[i]), any = b ? null : L[i].ps.filter(function (x) { return x.g > 0; }).sort(function (a, c) { return c.g - a.g; })[0];
      if (any) return item(L[i], '포스터', any.n, '골', {});
      if (!b) continue;
      var ph = (Y.goalPhos ? Y.goalPhos(d, L[i].date) : []).filter(function (x) { return (x.side === 'h') === b.home && +x.hs === (b.home ? b.us : b.ts) && +x.as === (b.home ? b.ts : b.us); })[0];
      return item(L[i], '포스터', b.who, b.what, { m: b.m, p: ph ? ph.n : undefined });
    }
    return null;
  }
  // Runs inside the shop's one save (mod-shop2 tx): the coins leave and the product stands in the stall together.
  function make(s, g, per) {
    if (selling(s) || mine(s).some(function (x) { return x.id === g.id; })) return false;
    var raw = COST * per; if (s.earned - s.spent < raw) return false;
    s.spent += raw; s.x3 = s.x3 || {}; s.x3.log = [{ k: 'goods', pr: raw, at: Date.now(), nm: g.t }].concat(s.x3.log || []).slice(0, 40);
    s.goods = (s.goods || []).concat(g); return true;
  }
  function tee(g) { return Y.shirtSvg('', '', '#f7f5ef').replace('</svg>', '<g text-anchor="middle" font-family="Arial,sans-serif" font-weight="900" fill="' + (/^#[0-9a-f]{6}$/i.test(g.cc) ? g.cc : '#33507d') + '"><text x="20" y="25" font-size="11">' + (+g.g || 3) + '</text><text x="20" y="29.5" font-size="' + Math.min(3.4, 24 / Math.max(1, g.h.length)).toFixed(1) + '">' + esc(g.h.toUpperCase()) + '</text></g></svg>'); }
  function scarf(g) {
    var c = /^#[0-9a-f]{6}$/i.test(g.cc) ? g.cc : '#33507d', b = '', x; for (x = 0; x < 15; x++) b += '<path d="M' + (5 + x * 1.55) + ' 113v7M' + (73.3 + x * 1.55) + ' 113v7" stroke="' + (x % 2 ? '#f7f5ef' : c) + '" stroke-width="1.1"/>';
    return '<svg viewBox="0 0 100 124" aria-hidden="true">' + b + '<path d="M4 114V34C4 12 24 4 50 4s46 8 46 30v80H72V40c0-8-9-12-22-12s-22 4-22 12v74z" fill="' + c + '"/><path d="M4 100h24v5H4zM72 100h24v5H72zM4 90h24v3H4zM72 90h24v3H72z" fill="#f7f5ef"/>'
      + '<path id="gds-a" d="M12 34C14 20 30 15 50 15s36 5 38 19" fill="none"/><text font-size="' + Math.min(8.5, 95 / Math.max(6, (g.club || '').length + 1)).toFixed(1) + '" font-weight="800" fill="#f7f5ef" text-anchor="middle"><textPath href="#gds-a" startOffset="50%">' + esc(g.club || '') + '</textPath></text></svg>';
  }
  function pic(g, sub) {
    return '<span class="gds' + (g.k === '포스터' ? '' : ' gdo') + '" style="--gc:' + esc(g.cc || '') + '"><i>' + (g.k === '티셔츠' ? tee(g) : g.k === '머플러' ? scarf(g) : Y.shirtSvg(g.h, g.n, g.cc, 1) + (g.p ? '<img src="/img/goal/' + String(g.p).split('/').map(encodeURIComponent).join('/') + '" alt="" loading="lazy" decoding="async" data-gdp>' : '')) + '</i><b>' + esc(g.h) + (g.m ? ' ' + g.m + '′' : '') + '</b><small>' + esc(sub || g.s) + '</small></span>';
  }
  document.addEventListener('error', function (e) { var t = e.target; if (t && t.matches && t.matches('img[data-gdp]')) t.remove(); }, true);   // the picture was cleared away: the shirt under it shows
  var RULE = '이기면 130 Y, 비기면 100 Y, 져도 80 Y어치가 팔려요.';
  function goodsMain(s, d) {
    var g = selling(s), n, h = '';
    if (g) {
      for (var i = 0; i < N; i++) { var r = g.r[i], up = i === g.r.length && (d.next || [])[0]; h += r ? '<span class="' + r.w + '">' + esc(r.o) + ' ' + { w: '승', d: '무', l: '패' }[r.w] + '<b>' + r.v + ' Y</b></span>' : '<span>' + (up && up.opp ? esc(up.opp) + '<b>다음</b>' : '경기 ' + (i + 1) + '<b></b>') + '</span>'; }
      return '<div class="gdb">' + pic(g) + '<div><em>지금 파는 기념 상품</em><h3>' + esc(g.t) + '</h3><p>' + RULE + '</p><div class="gdm">' + h + '</div><div class="gdt"><span>지금까지</span><b>' + num(sum(g)) + ' Y</b><span>다 팔면 적어도 ' + COST + ' Y가 돌아와요</span></div></div></div>';
    }
    n = next(s); if (!n) return '';
    return '<div class="gdb">' + pic(n) + '<div><em>만들 수 있는 기념 상품</em><h3>' + esc(n.t) + '</h3><p>다섯 경기 동안 팔아요. ' + RULE + (mine(s).length ? '' : '<br>다 팔면 트로피룸 벽에 걸려요.') + '</p><button type="button" class="gdg" data-do="goods">' + COST + ' Y로 만들기</button></div></div>';
  }
  function goodsSide(s) { var n = selling(s) && next(s); return n ? '<div class="gdn"><h3>다음에 만들 상품</h3>' + pic(n).replace('<b>' + esc(n.h) + (n.m ? ' ' + n.m + '′' : '') + '</b><small>' + esc(n.s) + '</small>', '<b>' + esc(n.t) + '</b><small>' + esc(n.s) + '</small>') + '<p>지금 상품을 다 팔면 ' + COST + ' Y로 만들 수 있어요.</p></div>' : ''; }
  // 트로피룸: what is sold out hangs here
  function wall() {
    var X = Y.shop && Y.shop.__x, s = X && X.shop(), L = s ? mine(s).filter(function (g) { return g.r.length >= N; }).reverse() : []; if (!L.length) return '';
    gcss(); return '<section class="gdw" aria-label="기념 상품"><h3>기념 상품<small>매점에서 다 팔고 건 것</small></h3><div>' + L.slice(0, 12).map(function (g) { return pic(g, '다섯 경기, ' + num(sum(g)) + ' Y'); }).join('') + '</div></section>';
  }
  // s = the shop ledger, per = ledger units in one Y
  function html(s, per) {
    css(); gcss(); var d = Y.state && Y.state.data; if (!d) return '';
    var S = sales(d), now = S[0], was = S[1], last = s.last && !s.last.rp ? s.last : null, log = (s.log || []).filter(function (r) { return r && !r.pot && !r.qr; }), sq = {}, sea = {}, c = col(d);
    (d.squad || []).forEach(function (p) { sq[Y.cleanName(p.name)] = p; });
    S.forEach(function (x) { Object.keys(x.by).forEach(function (n) { sea[n] = (sea[n] || 0) + x.by[n]; }); });
    var g = now && now.g, vs = function (r) { return r.opp + '전 ' + r.gf + '–' + r.ga + (r.res === 'W' ? ' 승리' : r.res === 'L' ? ' 패배' : ' 무승부'); };
    var rack = now ? Object.keys(now.by).sort(function (a, b) { return now.by[b] - now.by[a]; }).slice(0, 4).map(function (n) {
      var p = sq[n] || {}, diff = was && was.by[n] != null ? now.by[n] - was.by[n] : 0;
      return '<div title="' + esc(n) + '">' + Y.shirtSvg(Y.lastName(n), p.number, c, 1) + '<b>' + num(now.by[n]) + '<small>장</small></b><span class="' + (diff > 0 ? 'up' : '') + '">' + (diff > 0 ? '▲ ' + num(diff) : diff < 0 ? '▼ ' + num(-diff) : '&nbsp;') + '</span></div>';
    }).join('') : '';
    var top = Object.keys(sea).sort(function (a, b) { return sea[b] - sea[a]; }).slice(0, 5), box = goodsMain(s, d), max = sea[top[0]] || 1;
    var same = last && g && day(String(last.id || '').split('|')[0]) === day(g.date), paid = Math.round((last ? last.pa || (last.base || 0) + (last.rb || 0) + (last.gk || 0) : 0) / per), prev = log[1], gd = last && last.gd;
    var slip = paid > 0 ? '<aside class="stl-c"><h4>' + esc((d.club || '') + ' 매점') + '</h4><p>' + esc(day(String(last.id || '').split('|')[0]).replace(/-/g, '.') + ' · ' + (last.opp || '') + '전') + '</p>'
      + till(paid, same ? g : { res: String(last.res || '').toUpperCase(), home: last.home, ps: [] }, same ? now.all : 0).map(function (r) { return '<div><span>' + esc(r[0]) + (r[2] ? '<small>' + esc(r[2]) + '</small>' : '') + '</span><b>+' + num(r[1]) + ' Y</b></div>'; }).join('')
      + (gd ? '<div class="gd"><span>' + esc(gd.n + ' ' + gd.k) + ' ' + num(gd.v * 2) + '장</span><b>+' + num(gd.v) + ' Y</b></div>' : '')
      + '<div class="t"><span>이날 수입</span><b>' + num(paid + (gd ? gd.v : 0)) + ' Y</b></div>' + (prev && prev.total ? '<small>지난 경기 ' + esc((prev.opp || '') + '전 ' + String(prev.sc || '').replace('-', '–')) + ' 때는 ' + num(prev.total / per + (prev.gd || 0)) + ' Y</small>' : '') + '</aside>'
      : '<aside class="stl-c"><h4>' + esc((d.club || '') + ' 매점') + '</h4><p>아직 영수증이 없어요</p><div><span>다음 경기가 끝나면 그날 수입이 여기에 찍혀요.</span></div></aside>';
    if (box) top = top.slice(0, 3);
    return '<div class="stl" style="--cc:' + c + '"><p class="stl-s">잘한 선수의 유니폼이 더 팔려요.' + (g ? ' ' + esc(vs(g)) : '') + '</p><div class="stl-g"><div>'
      + '<div class="stl-r' + (red(d) ? ' red' : '') + '"><h3>' + (g ? '지난 경기에 많이 팔린 유니폼' : '유니폼 판매대') + '</h3>' + (rack ? '<div class="stl-j">' + rack + '</div>' : '<p>첫 경기를 치르면 많이 팔린 유니폼이 걸려요.</p>') + '</div>' + box
      + (top.length ? '<div class="stl-l"><h3>이번 시즌 판매 순위</h3>' + top.map(function (n, i) { return '<div><b>' + (i + 1) + '. ' + esc(Y.lastName(n)) + '</b><i style="width:' + Math.max(3, Math.round(sea[n] * 100 / max)) + '%"></i><em>' + num(sea[n]) + '장</em></div>'; }).join('') + '</div>' : '')
      + '</div><div>' + slip + goodsSide(s) + '</div></div></div>';
  }
  Y.mods.clubstall = { html: html, wall: wall, next: next, make: make, COST: COST, _till: till, _sales: sales };
})();
