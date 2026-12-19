/* Yagobi — 📒 Y코인 기록 (ycl-v1, 놀이터 · Y코인 상점). Loaded only when the 📒 기록 button is pressed.
   Per match (last 10): what came in (경기 정산) and the prediction bet (+ 적중 / − 실패), then the last purchases.
   Reads only what the shop already keeps (YG.shop.hist()); writes nothing. Y코인 is virtual, never real money. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.shop || !Y.shop.hist || (Y.mods && Y.mods.ycoinlog)) return;
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var CSS = '#ycl-ov{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:rgba(var(--uin5r, 5, 8, 16), .6)}'
    + '.ycl-c{width:min(620px,94vw);max-height:86vh;display:flex;flex-direction:column;background:linear-gradient(160deg,var(--uin10, #1a2238),var(--uin8, #0e1322));border:1px solid rgba(var(--uic3_18_1r, 255, 215, 106), .45);border-radius:16px;color:var(--uin38, #e8ecf6);box-shadow:0 24px 60px rgba(0,0,0,.6)}'
    + '.ycl-h{display:flex;align-items:baseline;gap:10px;padding:14px 18px 8px}.ycl-h b{font-size:16px}.ycl-h small{color:var(--uin27, #8b96b3)}.ycl-h button{margin-left:auto;background:none;border:0;color:var(--uin27, #8b96b3);font-size:16px;cursor:pointer}'
    + '.ycl-k{display:flex;gap:18px;padding:0 18px 10px;font-size:12.5px;color:var(--uin27, #8b96b3)}.ycl-k b{color:var(--uic3_18_1, #ffd76a);font-size:14px;margin-left:4px}'
    + '.ycl-b{overflow-y:auto;padding:0 18px 14px}.ycl-b h4 small{font-size:11px}.ycl-b h4{margin:10px 0 4px;font-size:12px;color:var(--uin27, #8b96b3);font-weight:700}'
    + '.ycl-t{width:100%;border-collapse:collapse;font-size:13px}.ycl-t td,.ycl-t th{padding:6px 4px;border-bottom:1px solid rgba(255,255,255,.07);text-align:left;white-space:nowrap}.ycl-t th{font-size:11px;color:var(--uin27, #8b96b3);font-weight:600}'
    + '.ycl-t td.n,.ycl-t th.n{text-align:right;font-variant-numeric:tabular-nums}.ycl-t .w{color:var(--uic5_16_2, #4ade80)}.ycl-t .l{color:var(--uic1_14_2, #f87171)}.ycl-t .d{color:var(--uin35, #cbd5e1)}.ycl-t .o{max-width:150px;overflow:hidden;text-overflow:ellipsis}'
    + '.ycl-e{color:var(--uin27, #8b96b3);font-size:12.5px;padding:8px 0}';
  function css() { if (document.getElementById('ycl-css')) return; var st = document.createElement('style'); st.id = 'ycl-css'; st.textContent = CSS; document.head.appendChild(st); }
  function html() {
    var H = Y.shop.hist(); if (!H) return '<div class="ycl-c"><div class="ycl-h"><b>📒 Y코인 기록</b><button data-yclx="1">✕</button></div><p class="ycl-e" style="padding:0 18px 16px">아직 기록이 없어요.</p></div>';
    var w = function (n) { return '<i class="ycn"></i>' + Math.round((+n || 0) / H.per).toLocaleString('ko-KR'); };
    var rows = H.log.map(function (g) {
      var p = String(g.sc || '').split('-').map(Number), r = p[0] > p[1] ? 'w' : p[0] < p[1] ? 'l' : 'd';
      var b = H.bets.filter(function (x) { return x.day === g.day && x.opp === g.opp; })[0], bt = '–';
      if (b && b.amt > 0 && (b.pick !== b.res || b.odds >= 1)) {
        // Match the existing dpSettle / predSettle rounding. A refunded stake is not profit.
        var net = b.pick !== b.res ? -b.amt : b.q ? Math.round(b.amt * (b.odds - 1) / 1000) * 1000 : Math.round(b.amt * b.odds / 1000) * 1000 - b.amt;
        bt = net > 0 ? '<span class="w">+' + w(net) + '</span>' : net < 0 ? '<span class="l">−' + w(-net) + '</span>' : w(0);
      }
      return '<tr><td>' + esc(String(g.day || '').slice(5).replace('-', '.')) + '</td><td class="o" title="' + esc(g.opp) + '">' + esc(g.opp) + '</td><td class="' + r + '">' + esc(g.sc) + '</td><td>' + esc(g.comp || '') + '</td><td class="n">+' + w(g.total) + '</td><td class="n">' + bt + '</td></tr>';
    }).join('');
    var buys = H.buys.map(function (x) { var dt = new Date(x.at); return '<tr><td>' + (dt.getMonth() + 1) + '.' + dt.getDate() + '</td><td class="o" title="' + esc(x.nm) + '">' + esc(x.nm) + '</td><td class="n l">−' + w(x.pr) + '</td></tr>'; }).join('');
    return '<div class="ycl-c"><div class="ycl-h"><b>📒 Y코인 기록</b><small>최근 ' + H.log.length + '경기 · 가상 화폐</small><button data-yclx="1" aria-label="닫기">✕</button></div>'
      + Y.modPiece('ideas3', 'shopTotals', [H.earned, H.spent, H.wallet, H.per, true]) + '<div class="ycl-b">'
      + '<h4>경기별</h4>' + (rows ? '<table class="ycl-t"><tr><th>날짜</th><th>상대</th><th>결과</th><th>대회</th><th class="n">정산</th><th class="n">예측 손익</th></tr>' + rows + '</table>' : '<p class="ycl-e">아직 정산한 경기가 없어요.</p>')
      + ybet(H, w)
      + '<h4>최근 산 것 <small style="font-weight:400">· 실제 날짜</small></h4>' + (buys ? '<table class="ycl-t">' + buys + '</table>' : '<p class="ycl-e">아직 산 게 없어요.</p>') + '</div></div>';
  }
  // 🎫 YagoBet: the last 10 slips — 건 것, 결과, 딴 것 (yb-nolimit-v1: wins go to the wallet)
  function ybet(H, w) { var L = H.ybet || []; if (!L.length) return ''; var S = H.ybS || {}, LB = ['홈승', '무', '원정승'];
    var rows = L.map(function (q) { var dt = String(q.id || '').split('|')[0].slice(5, 10).replace('-', '.'), r = q.res === 'w' ? '<span class="w">적중</span>' : q.res === 'c' ? '<span class="d">조기 정산</span>' : q.res === 'l' ? '<span class="l">빗나감</span>' : '<span class="d">돌려받음</span>';
      var lost = q.free ? 0 : q.res === 'l' ? q.amt : q.res === 'c' ? Math.max(0, q.amt - (q.co || 0)) : 0, v = q.win ? '<span class="w">+' + w(q.win) + '</span>' : lost ? '<span class="l">−' + w(lost) + '</span>' : '–';
      return '<tr><td>' + esc(dt) + '</td><td class="o" title="' + esc((q.legs || []).map(function (l) { return l.h + '–' + l.a + ' ' + LB[l.k]; }).join(' · ')) + '">' + q.n + '경기 ×' + (+q.odds || 1).toFixed(2) + (q.free ? ' 🎁' : '') + '</td><td>' + r + '</td><td class="n">' + (q.free ? '무료' : w(q.amt)) + '</td><td class="n">' + v + '</td></tr>'; }).join('');
    return '<h4>🎫 YagoBet <small style="font-weight:400">· 이번 시즌 ' + (S.hits || 0) + '/' + (S.slips || 0) + '장 적중 · 손익 <b class="' + (S.net > 0 ? 'w' : S.net < 0 ? 'l' : 'd') + '">' + ((S.net || 0) > 0 ? '+' : (S.net || 0) < 0 ? '−' : '') + Math.abs(S.net || 0).toLocaleString('ko-KR') + '</b></small></h4><table class="ycl-t"><tr><th>날짜</th><th>슬립</th><th>결과</th><th class="n">건 것</th><th class="n">손익</th></tr>' + rows + '</table>'; }
  function close() { var o = document.getElementById('ycl-ov'); if (o) o.remove(); }
  function open() { css(); close(); var o = document.createElement('div'); o.id = 'ycl-ov'; o.innerHTML = html(); document.body.appendChild(o);
    o.addEventListener('click', function (e) { if (e.target === o || (e.target.closest && e.target.closest('[data-yclx]'))) close(); }); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.getElementById('ycl-ov')) { e.stopImmediatePropagation(); close(); } }, true);
  Y.mods = Y.mods || {}; Y.mods.ycoinlog = { open: open, close: close };
})();
