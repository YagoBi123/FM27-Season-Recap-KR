// No transfer or squad rows are materialized while the corresponding section is closed.
(function(Y){
  'use strict';
  function panel(d,id,api){
    const {state,esc,faceHtml,cleanName,korDate,clubLogo,tfNet,posName,num,lastName,
      safeCard,loanOutCard,signingReportCard,leagueWindowCard}=api;
    if(id==='league')return safeCard(()=>leagueWindowCard(d));
    const m=d.market, players=d.squad||[];
    function dealsCard() {
      var ins = (m && m.arrivals || []).filter(function (t) { return t.player; }), outs = (m && m.departures || []).filter(function (t) { return t.player; });
      if (!ins.length && !outs.length) return '<div class="card"><h3>이적 목록</h3><p class="empty">이번 시즌 영입·방출이 없어요.</p></div>';
      var F = state.dlF || 'all', S = state.dlS || 'date';
      var kind = function (t) { return t.loan ? 'loan' : t.free || !(t.amount > 0) ? 'free' : 'fee'; };
      var cnt = function (L, k) { return L.filter(function (t) { return kind(t) === k; }).length; };
      var maxA = Math.max.apply(null, ins.concat(outs).map(function (t) { return t.amount || 0; }).concat([1]));
      var sortF = function (L) { return L.filter(function (t) { return F === 'all' || kind(t) === F; }).sort(function (x, y) { return S === 'fee' ? (y.amount || 0) - (x.amount || 0) : String(y.date || '').localeCompare(String(x.date || '')); }); };
      var row = function (t, incoming) {
        var k = kind(t), pill = k === 'loan' ? '<span class="pill">임대</span>' : k === 'free' ? '<span class="pill good">자유</span>' : '<span class="pill gold">' + esc(t.fee || sgMoney(t.amount)) + '</span>';
        var sq = incoming ? (d.squad || []).filter(function (q) { return (t.id != null && q.id === t.id) || cleanName(q.name) === cleanName(t.player); })[0] : null;
        return '<div class="dl-row"' + (sq ? ' data-pid="' + esc(sq.name) + '"' : '') + '>' + faceHtml(t.id, t.player, 'face sm') + '<span class="dl-who"><b>' + esc(cleanName(t.player)) + '</b><em>' + esc(korDate(t.date)) + '</em></span><span class="dl-club">' + (incoming ? '←' : '→') + ' ' + clubLogo(t.clubId) + '<span>' + esc(t.club || '') + '</span></span>'
          + '<span class="dl-amt"><i class="' + (incoming ? 'in' : 'out') + '" style="width:' + (k === 'fee' ? Math.max(4, Math.round((t.amount || 0) * 100 / maxA)) : 0) + '%"></i></span>' + pill + '</div>';
      };
      var col = function (title, L, incoming, total) {
        var shown = sortF(L);
        return '<div class="dl-col"><h4>' + title + ' <small>' + L.length + '건' + (total ? ' · ' + esc(total) : '') + '</small></h4>' + (shown.length ? shown.map(function (t) { return row(t, incoming); }).join('') : '<p class="empty">해당 거래가 없어요.</p>') + '</div>';
      };
      var tiles = '<div class="dl-sum"><span class="dl-t out"><small>지출 · 영입 ' + ins.length + '건</small><b>' + esc(m.paid || m.arrivalsTotal || '–') + '</b></span><span class="dl-t in"><small>수입 · 방출 ' + outs.length + '건</small><b>' + esc(m.received || m.departuresTotal || '–') + '</b></span>'
        + '<span class="dl-t ' + tfNet(d, m.netRaw).cls + '" title="' + tfNet(d, m.netRaw).sub + '"><small>이적 수지</small><b>' + (m.net ? esc(tfNet(d, m.netRaw).v) : '–') + '</b></span><span class="dl-t"><small>종류</small><b class="sm">이적료 ' + (cnt(ins, 'fee') + cnt(outs, 'fee')) + ' · 임대 ' + (cnt(ins, 'loan') + cnt(outs, 'loan')) + ' · 자유 ' + (cnt(ins, 'free') + cnt(outs, 'free')) + '</b></span></div>';
      var ctl = '<div class="dl-ctl"><span class="seg small">' + [['all', '전체'], ['fee', '이적료'], ['loan', '임대'], ['free', '자유 이적']].map(function (o) { return '<button type="button" data-dlf="' + o[0] + '" class="' + (F === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</span><span class="seg small">' + [['date', '최근순'], ['fee', '금액순']].map(function (o) { return '<button type="button" data-dls="' + o[0] + '" class="' + (S === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</span></div>';
      return '<div class="card dl-card"><h3>💼 이적 목록<small>이번 시즌 · 막대는 이적료 크기</small></h3>' + tiles + ctl + '<div class="dl-cols">' + col('영입', ins, true, m.arrivalsTotal) + col('방출', outs, false, m.departuresTotal) + '</div></div>';
    }
    if(id==='deals')return '<div style="margin-bottom:14px">' + safeCard(function () { return signingReportCard(d); }) + '</div>' + safeCard(dealsCard);
    var ages = players.filter(function (p) { return p.age; }), avgAge = ages.length ? ages.reduce(function (a, p) { return a + p.age; }, 0) / ages.length : 0;
    // Age profile
    var buckets = [['U21', 0, 21], ['22–24', 22, 24], ['25–29', 25, 29], ['30+', 30, 99]];
    var maxB = 1, agesHtml = buckets.map(function (b) { var list = players.filter(function (p) { return p.age >= b[1] && p.age <= b[2]; }); maxB = Math.max(maxB, list.length); return { b: b, list: list }; }).map(function (x) {
      return '<div class="agerow2"><span class="al"><b>' + x.b[0] + '</b><small>' + x.list.length + '명</small></span><div class="ag-faces">' + x.list.sort(function (a, c) { return (c.minutes || 0) - (a.minutes || 0); }).map(function (p) { return '<span class="ag-f" data-pid="' + esc(p.name) + '" title="' + esc(cleanName(p.name) + ' · ' + p.age + '세 · ' + (posName(p.pos) || '') + ' · ' + num(p.minutes || 0) + '분') + '">' + faceHtml(p.id, p.name, 'face sm') + '<i>' + esc(lastName(cleanName(p.name))) + '</i></span>'; }).join('') + '</div><div class="agebar ag-share"><i style="width:' + Math.round(x.list.length * 100 / maxB) + '%"></i></div></div>';
    }).join('');
    // Wage ladder
    var paid = players.filter(function (p) { return p.wage; }).sort(function (a, b) { return b.wage - a.wage; }).slice(0, 8), wagesHtml = '';
    if (paid.length) {
      var topWage = paid[0].wage;
      wagesHtml = '<div class="card"><h3>주급 순위<small>상위 ' + paid.length + '명</small></h3><div class="wages">' + paid.map(function (p, i) {
        return '<div class="wrow" data-pid="' + esc(p.name) + '"><span class="lr">' + (i + 1) + '</span><span class="player">' + faceHtml(p.id, p.name) + '<span>' + esc(p.name) + '</span></span><div class="agebar"><i style="width:' + Math.max(3, Math.round(p.wage * 100 / topWage)) + '%"></i></div><b>' + esc(p.wageText || '£' + num(p.wage)) + '</b></div>';
      }).join('') + '</div></div>';
    }
    // v5.16.9: a 2×2 grid so the cards beside each other share one height.
    var loanH = safeCard(function () { return loanOutCard(d); });
    return '<div class="mk-g3">' + (wagesHtml || '') + '<div class="card"><h3>나이 구성<small>평균 ' + (avgAge ? num(avgAge, 1) + '세' : '–') + ' · 얼굴에 마우스를 올리면 이름</small></h3>' + agesHtml + '</div>' + (loanH || '') + '</div>';
  }
  Y.mods.marketfold={panel};
})(window.YG);
