// Club → shirt history. Keep the tracking and awards in the main data loop.
(function (Y) {
  'use strict';
  const esc = Y.esc;
  function shApps(h) { return Object.keys(h.seas || {}).reduce(function (t, k) { return t + (h.seas[k].a || 0); }, 0); }
  function history(d, {shirtsAll, retNums, shGoals, NUM_LORE, cleanName, faceHtml, lastName, v6On}) {
    const state = Y.state;
    const historyRoom = document.body.classList.contains('yg5') ? '결산·커리어' : '기록실';
    var C = (shirtsAll(d).clubs || {})[d.club] || {}, nums = Object.keys(C).map(Number).sort(function (a, b) { return a - b; });
    if (!nums.length) return '<div class="card"><h3>🔢 등번호 계보</h3><p class="empty">선수 명단에서 등번호를 확인하면 번호별로 기록이 쌓여요.</p>' + (v6On() ? '<div class="ch6-shl"><button type="button" data-v6tab="trophy">🏛️ 레전드 · 명예의 전당<small>' + historyRoom + ' ›</small></button></div>' : '') + '</div>';   // ch6-fix-v1
    var wears = {}; (d.squad || []).forEach(function (p) { if (+p.number > 0) wears[cleanName(p.name)] = +p.number; });
    var cursed = nums.slice().sort(function (a, b) { return C[b].length - C[a].length; })[0], selN = state.chNum && C[state.chNum] ? state.chNum : (C[10] ? 10 : C[9] ? 9 : nums[0]);
    var RN = retNums(d);
    var tiles = nums.map(function (n) {
      var hs = C[n], cur = hs[hs.length - 1], legend = hs.length > 1 ? hs.slice().sort(function (a, b) { return shGoals(b) - shGoals(a) || shApps(b) - shApps(a); })[0] : null;
      var worn = wears[cur.n] === n;
      if (v6On()) { var cz = n === cursed && C[n].length >= 3; return '<button type="button" class="sh-tile' + (n === selN ? ' on' : '') + (worn ? '' : ' vacant') + (hs.length > 1 ? ' ch6-st' : '') + (cz ? ' cursed' : '') + '" data-chnum="' + n + '" aria-pressed="' + (n === selN) + '" title="' + esc(hs.map(function (h) { return h.n; }).join(' → ') + (cz ? ' · 주인이 가장 자주 바뀐 번호 (' + C[n].length + '명)' : '') + (RN[String(n)] ? ' · ' + RN[String(n)] + '의 영구결번 (야고비 기록)' : '')) + '"><b>' + n + (RN[String(n)] ? ' 🔒' : '') + '</b><span>' + (worn ? esc(lastName(cur.n)) : '주인 없음') + '</span>' + (hs.length > 1 ? '<small>주인 ' + hs.length + '명</small>' : '') + '</button>'; }   // club6-v1: number strip, colour only where the number has a story
      return '<button type="button" class="sh-tile' + (n === selN ? ' on' : '') + (worn ? '' : ' vacant') + (n === cursed && C[n].length >= 3 ? ' cursed' : '') + '" data-chnum="' + n + '"' + (RN[String(n)] ? ' style="border-color:var(--uic3_17_1, #e9c46a)" title="' + esc(RN[String(n)]) + '의 영구결번 · 야고비 기록 (FM에서 이 번호를 비워 두면 지켜져요)"' : '') + '><b>' + n + (RN[String(n)] ? ' 🔒' : '') + '</b>' + faceHtml(cur.id, cur.n, 'face') + '<span>' + (worn ? esc(lastName(cur.n)) : '주인 없음') + '</span><small>' + (worn ? (hs.length > 1 ? '주인 ' + hs.length + '명' : '첫 주인') : '마지막 ' + esc(lastName(cur.n))) + (legend && (legend !== cur || !worn) && worn ? ' · 전설 ' + esc(lastName(legend.n)) : '') + '</small></button>';
    }).join('');
    var hs = C[selN], top = hs.slice().sort(function (a, b) { return shGoals(b) - shGoals(a) || shApps(b) - shApps(a); })[0];
    var tl = hs.slice().reverse().map(function (h, i) {
      var seas = Object.keys(h.seas || {}).sort(), cur = i === 0, apps = shApps(h), gl = shGoals(h);
      return '<div class="sh-row' + (cur && wears[h.n] === selN ? ' cur' : '') + '" data-pid="' + esc(h.n) + '">' + faceHtml(h.id, h.n, 'face') + '<div><b>' + esc(h.n) + (cur && wears[h.n] === selN ? ' <i>현재</i>' : '') + (h === top && hs.length > 1 ? ' <i class="gold">🏛️ 이 번호의 전설</i>' : '') + (apps < 10 && !cur ? ' <i class="sad">짧은 인연</i>' : '') + '</b><small>' + esc(h.pos || '') + ' · ' + esc(seas[0] || '') + (seas.length > 1 ? ' ~ ' + esc(seas[seas.length - 1]) : '') + (h.moved ? ' · ' + h.moved + '번으로 변경' : '') + '</small></div><span>' + apps + '경기 · ' + gl + '골</span></div>';
    }).join('');
    if (v6On()) { var cp = selN + '번의 역사 (' + (d.club || '') + ')\n' + hs.map(function (h) { return '- ' + h.n + ' · ' + Object.keys(h.seas || {}).sort().join(', ') + ' · ' + shApps(h) + '경기 ' + shGoals(h) + '골'; }).join('\n');
      var holder = (d.squad || []).filter(function (p) { return +p.number === +selN && cleanName(p.name) === hs[hs.length - 1].n; });
      var today = '';
      if (holder.length === 1) {
        var wearer = holder[0], figures = [['출전',wearer.apps,'경기'],['득점',wearer.goals,'골'],['도움',wearer.assists,'개'],['출전 시간',wearer.minutes,'분']].filter(function (x) {
          return x[1] != null && Number.isFinite(+x[1]) && +x[1]>=0 && !(x[0] === '출전 시간' && wearer.apps > 0 && !+x[1]);
        });
        if (figures.length) today = '<p class="note"><b>이번 시즌 · ' + esc(wearer.name) + '</b>　' + figures.map(function (x) { return x[0] + ' ' + (+x[1]).toLocaleString('ko-KR') + x[2]; }).join(' · ') + '</p>';
      }
      return '<style>.shirt-pair{display:grid;gap:14px;grid-template-columns:1fr;max-width:1560px;margin:auto;align-items:start}'
        + '.shirt-pair>.card{min-width:0;margin:0}.shirt-pair .sh-row{flex-wrap:wrap;gap:8px}.shirt-pair .sh-row>div{min-width:0;overflow-wrap:anywhere}'
        + '.shirt-pair .ch6-shl button small,.shirt-pair .ch6-nums small{font-size:11px}.shirt-pair .ch6-shl{flex-wrap:wrap}'
        + '.shirt-pair .sh-row>span{white-space:nowrap;font-variant-numeric:tabular-nums}.shirt-pair .ch6-nums .sh-tile:focus-visible{outline:2px solid var(--acc)}'
        + '@media(min-width:1180px){.shirt-pair{grid-template-columns:1.12fr 1fr}.shirt-pair .ch6-shl button{min-width:0}}'
        + '</style><div class="shirt-pair"><div class="card"><h3>🔢 등번호 계보<small>번호를 누르면 역사가 보여요 · 색이 있는 번호는 주인이 바뀌었어요</small></h3><div class="sh-grid ch6-nums">' + tiles + '</div></div>'
        + '<div class="card"><h3>' + selN + '번의 역사' + (NUM_LORE[selN] ? '<small>' + NUM_LORE[selN] + '</small>' : '') + '</h3>' + (C[selN].length >= 3 && selN === cursed ? '<p class="sh-curse">👻 저주받은 번호? 이 번호를 거쳐 간 선수만 ' + C[selN].length + '명이에요.</p>' : '') + '<div class="sh-tl">' + tl + '</div>' + today
        + '<div class="ch6-shl"><button type="button" data-v6tab="trophy">🏛️ 레전드 · 명예의 전당<small>' + historyRoom + ' ›</small></button><button type="button" data-ch6copy="' + esc(cp) + '">📋 이 번호 역사 복사<small>커뮤니티 글</small></button></div></div></div>'; }
    return '<div class="card"><h3>👕 등번호 계보<small>Yagobi가 지켜본 시즌부터 기록돼요 · 번호를 누르면 역사가 보여요</small></h3><div class="sh-grid">' + tiles + '</div></div>'
      + '<div class="card"><h3>' + selN + '번의 역사' + (NUM_LORE[selN] ? '<small>' + NUM_LORE[selN] + '</small>' : '') + '</h3>' + (C[selN].length >= 3 && selN === cursed ? '<p class="sh-curse">👻 저주받은 번호? 이 번호를 거쳐 간 선수만 ' + C[selN].length + '명이에요.</p>' : '') + '<div class="sh-tl">' + tl + '</div></div>';
  }
  Y.mods.shirts = {history};
})(window.YG);
