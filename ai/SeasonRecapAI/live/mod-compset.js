/* comp-day-v1: the 대회 큰 세트 page of the coin shop. One place for what it is, its price and its switches (jacob 12-25 23:5x "큰? 세트로 하나만들까",
   12-26 00:06 "첫날만 무료라고 넣자"). The money is moved by mod-shop2.js (compBuy); which look is worn, and when, by mod-compday.js. */
(function () {
  'use strict';
  var Y = window.YG, M = Y && Y.mods && Y.mods.compday; if (!M || Y.mods.compset) return;
  // comp-one-v1 (jacob 12-26 15:05 KST "전부 이대로 만들기"): one competition by itself. What was paid for it comes off the big set later.
  // The Premier League and the Champions League are the overlay sets isle and nova: the same price, the same receipt.
  var ONE = { liga: 9000, bund: 9000, seri: 9000, uel: 9000, ecl: 6000, fa: 6000, lc: 5000, cdr: 5000, dfb: 5000, cit: 5000, shield: 3000, sce: 3000, dsc: 3000, sci: 3000 }, SET = { epl: 'ovset.isle', ucl: 'ovset.nova' };
  var PRICE = 45000, GROUPS = [['lg', '리그'], ['eu', '유럽 대회'], ['cup', '나라별 컵'], ['sup', '나라별 슈퍼컵']];
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fmt(n) { return Math.round(n || 0).toLocaleString('ko-KR') + ' Y'; }
  function data() { return Y.state && Y.state.data || {}; }
  function of(g) { return Object.keys(M.COMP).filter(function (k) { return M.COMP[k][1] === g; }); }
  function on(own) { var c = M.cfg(); return own ? c.on === 1 : c.on !== 0; }
  function sw(op, val, state, name, off) { return '<button type="button" class="cps-sw" role="switch" aria-checked="' + !!state + '" aria-label="' + esc(name) + '" data-do="' + op + '" data-val="' + esc(val) + '"' + (off ? ' disabled' : '') + '><i></i></button>'; }

  var CSS = '#ys2 .cps{display:grid;gap:16px;max-width:1560px;padding-top:18px}#ys2 .cps h2{margin:0;font-size:1.7em}#ys2 .cps p{margin:0;line-height:1.55}#ys2 .cps small,#ys2 .cps .d{color:var(--sub);font-size:.92em}'
    + '#ys2 .cps-top{display:flex;align-items:flex-end;justify-content:space-between;gap:20px 32px;flex-wrap:wrap}#ys2 .cps-top>div:first-child{flex:1 1 420px;display:grid;gap:8px}#ys2 .cps-pay{display:grid;gap:6px;justify-items:end;text-align:right}#ys2 .cps-pay b{font-size:1.6em}#ys2 .cps-pay .ys2-btn{min-width:180px}'
    + '#ys2 .cps u,#ys2 .cps-ban u{text-decoration:none;justify-self:start;background:#1b7f3b;color:#fff;font-weight:800;font-size:.86em;border-radius:6px;padding:3px 10px;white-space:nowrap}'
    + '#ys2 .cps-main{display:flex;align-items:center;gap:16px;padding:14px 18px;border-radius:12px;background:var(--plate,#20262d)}#ys2 .cps-main>div{flex:1;min-width:0}#ys2 .cps-main b{font-size:1.12em}'
    + '#ys2 .cps-g{display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:12px;align-items:start}#ys2 .cps-c{border-radius:12px;background:var(--plate,#20262d);padding:6px 16px 10px}#ys2 .cps-r{display:flex;align-items:center;gap:10px;min-height:54px;border-top:1px solid var(--rule,#ffffff1f)}#ys2 .cps-r:first-child{border:0;font-weight:800}'
    + '#ys2 .cps-r>span{flex:1;min-width:0}#ys2 .cps-r em{display:block;color:var(--sub);font-weight:500;font-size:.8em;line-height:1.3}#ys2 .cps-r em.f{color:var(--mint);font-weight:700}#ys2 .cps-r svg{flex:none}#ys2 .cps-b{flex:none;min-height:34px;padding:0 10px;border:1px solid #8a6a33;color:var(--gold);font-weight:800;white-space:nowrap}#ys2 .cps-b:disabled{border-color:#4a4f55;background:none;color:var(--sub)}'
    + '#ys2 .cps-sw{flex:none;position:relative;width:46px;height:26px;border-radius:13px;border:1px solid #8b929a;background:transparent;padding:0;cursor:pointer}#ys2 .cps-sw i{position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#8b929a;transition:left .12s}#ys2 .cps-sw[aria-checked=true]{background:#1b7f3b;border-color:#1b7f3b}#ys2 .cps-sw[aria-checked=true] i{left:23px;background:#fff}#ys2 .cps-sw:disabled{opacity:.45;cursor:default}'
    + '#ys2 .cps-ban{display:flex;align-items:center;gap:8px 16px;flex-wrap:wrap;width:100%;text-align:left;border-radius:12px;padding:12px 16px;margin:0 0 12px;background:var(--plate,#20262d);border:1px solid var(--rule,#ffffff24)}#ys2 .cps-ban b{font-size:1.15em}#ys2 .cps-ban span{flex:1 1 260px;color:var(--sub)}#ys2 .cps-ban strong{white-space:nowrap}'
    + '@media(max-width:760px){#ys2 .cps-pay{justify-items:start;text-align:left}}@media(prefers-reduced-motion:reduce){#ys2 .cps-sw i{transition:none}}';
  function css() { if (document.getElementById('cpsCss')) return; var s = document.createElement('style'); s.id = 'cpsCss'; s.textContent = CSS; document.head.appendChild(s); }

  function view(q) {
    css();
    var own = q.own, any1 = own || Object.keys(M.COMP).some(function (k) { return M.single(data(), k); }), c = M.cfg(), all = on(any1), tried = M.tried(), at = String(data().career || '') + '|' + String(data().gameDate || '').slice(0, 10), now = M.now(), sale = M.sale();
    var row = function (id) {
      var C = M.COMP[id], mine = own || M.single(data(), id), o = !mine && q.one(id), free = !mine && (!tried[id] || tried[id] === at), there = M.READY[C[2]];
      return '<div class="cps-r">' + (Y.mods.compart ? Y.mods.compart.svg(id, 38) : '') + '<span>' + esc(C[0]) + (now === id ? '<em class="f">' + (mine ? '지금 이 모습' : '오늘 무료') + '</em>' : own ? '' : mine ? '<em class="f">갖고 있어요</em>' : free ? '<em class="f">첫날 무료</em>' : '<em>첫날 지남</em>') + '</span>'
        + (mine || !sale ? '' : '<button type="button" class="cps-b" data-do="cp-buy" data-val="' + id + '" aria-label="' + esc(C[0]) + ' 사기 ' + fmt(o.due) + '"' + (o.need || o.blocked ? ' disabled title="' + esc(o.blocked || fmt(o.need) + ' 부족해요') + '"' : '') + '>' + fmt(o.due) + '</button>') + sw('cp-one', id, all && !c.off[id] && there, C[0], !all || !there) + '</div>';
    };
    return '<section class="cps"><div class="cps-top"><div>' + (own ? '' : '<u>첫날만 무료</u>') + '<h2>대회 큰 세트</h2><p>한 경기가 끝나면 다음 날부터 야고비 테마와 오버레이가 다음 경기의 대회 모습으로 함께 바뀌어요.</p>'
      + (own ? '' : '<p class="d">대회마다 첫 경기 날 하루는 무료예요. 아래에서 하나씩 사도 되고, 산 값은 나중에 큰 세트에서 빠져요.</p>') + '</div><div class="cps-pay">'
      + (own ? '<b class="ys2-mint">갖고 있어요</b>' : '<b>' + fmt(q.due) + '</b>' + (q.credit ? '<small>' + fmt(q.list) + '에서 이미 산 값 ' + fmt(q.credit) + '를 뺐어요</small>' : '')
        + '<button type="button" class="ys2-btn ys2-primary" data-do="cp-buy" data-val="all"' + (q.need || q.blocked || !sale ? ' disabled' : '') + '>전부 받기</button><small>' + (!sale ? '준비 중이에요' : q.blocked ? esc(q.blocked) : q.need ? fmt(q.need) + ' 부족해요' : '산 뒤 ' + fmt(q.wallet - q.due) + ' 남아요') + '</small>') + '</div></div>'
      + '<div class="cps-main"><div><b>대회에 맞춰 바꾸기</b><p class="d">' + (all ? any1 ? own ? '다음 경기의 대회를 따라 바뀌어요. 경기 중에는 바뀌지 않아요.' : '산 대회는 다음 경기를 따라 바뀌고, 나머지는 첫 경기 날에만 바뀌어요.' : '아직 안 산 동안에는 첫 경기 날에만 바뀌어요.' : any1 ? !own && c.on !== 0 ? '꺼져 있어요. 안 산 대회의 무료 첫날에만 바뀌어요.' : '꺼져 있어요. 늘 쓰던 모습 그대로예요.' : '꺼져 있어요. 무료인 첫날에도 안 바뀌어요.') + '</p></div>' + sw('cp-all', '', all, '대회에 맞춰 바꾸기') + '</div>'
      + '<div class="cps-g">' + GROUPS.map(function (g) { var L = of(g[0]), any = L.some(function (k) { return !c.off[k] && M.READY[M.COMP[k][2]]; }); return '<div class="cps-c"><div class="cps-r"><span>' + g[1] + '</span>' + sw('cp-group', g[0], all && any, g[1] + ' 전체', !all || !L.some(function (k) { return M.READY[M.COMP[k][2]]; })) + '</div>' + L.map(row).join('') + '</div>'; }).join('') + '</div>'
      + '<p class="d">그래픽 폴더에 대회 로고와 트로피가 있으면 그것을 먼저 보여 줘요.</p></section>';
  }
  function banner(q) {
    css();
    return '<button type="button" class="cps-ban" data-do="go" data-val="comp">' + (q.own ? '' : '<u>첫날만 무료</u>') + '<b>대회 큰 세트</b><span>다음 경기의 대회 모습으로 바뀌어요. 16개를 하나씩 살 수도 있어요.</span><strong>' + (q.own ? '설정 보기' : fmt(q.due)) + '</strong></button>';
  }
  function act(op, val) {
    var c = M.cfg(), own = Object.keys(M.COMP).some(function (k) { return M.owned(data(), k); });
    if (op === 'cp-all') c.on = on(own) ? 0 : 1;
    else if (op === 'cp-one' && M.COMP[val]) { if (c.off[val]) delete c.off[val]; else c.off[val] = 1; }
    else if (op === 'cp-group') { var L = of(val), any = L.some(function (k) { return !c.off[k]; }); L.forEach(function (k) { if (any) c.off[k] = 1; else delete c.off[k]; }); }
    else return;
    M.set(c);
  }
  Y.mods.compset = { PRICE: PRICE, ONE: ONE, SET: SET, view: view, banner: banner, act: act, sale: M.sale, bought: function () { var c = M.cfg(); c.on = 1; M.set(c); } };
})();
