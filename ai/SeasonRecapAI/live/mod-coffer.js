/* 야고비 6.2 · 이적시장 💷 구단 금고 (mod-coffer.js, coffer-v1; 6.2 확장팩 ⑤, jacob 12-11 "골 2D까지 4개 다")
 * mod-kit '💰 영입하면 얼마 남나' 카드 안에 들어간다 (같은 카드, 계산기는 아래에 그대로). 카드 제목이 '💷 구단 금고'가 된다.
 * 숫자는 전부 DLL이 FM 재정 화면에서 읽은 값 (d.finance: 잔고 · 잔고 기록 · 수입/지출 항목 · 주급 · 다음 시즌 예산).
 *   지금 잔고 / 시즌 시작 대비 · 평소 한 달(이적 있던 달 빼고, 중앙값) · 시즌 끝 예상 잔고(지금 흐름대로) · 주급 ÷ 수입(이적료 빼고)
 *   달마다 늘고 준 돈 막대 · 다음 시즌 주급 한도(FM이 정했으면 그 값, 아니면 참고 추정 3가지) + 여름 계약 끝나는 선수 주급
 * 읽기 · 안내만. 시작할 때는 불러오지 않는다 (mod-kit이 재정 숫자가 있을 때만 부른다). 저장 값: yagobi.coffer.sc (고른 시나리오).
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.coffer) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { } return null; }
  function rate() { try { return Y.moneyRate ? Y.moneyRate(Y.state && Y.state.data) || 0 : 0; } catch (e) { return 0; } }
  // £ saves: one decimal up to £100M so the four boxes read the same way (moneyRawD rounds £12.6M to £13M); 원 saves: the app's own 원 text
  function money(v) { if (v == null || isNaN(v)) return '–'; if (Y.moneyRawD && rate()) try { return Y.moneyRawD(v); } catch (e) { } var a = Math.abs(v), s = v < 0 ? '−' : ''; return s + '£' + (a >= 1e6 ? (a >= 1e8 ? Math.round(a / 1e6) : (a / 1e6).toFixed(1)) + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'K' : Math.round(a)); }
  function sg(v) { if (v == null || isNaN(v)) return '–'; var m = money(Math.abs(v)); return (v < 0 ? '−' : v > 0 ? '+' : '') + m; }
  function cls(v) { return v < 0 ? 'cf-bad' : v > 0 ? 'cf-ok' : ''; }
  function dnum(s) { var t = Date.parse(String(s || '').slice(0, 10)); return isNaN(t) ? null : Math.round(t / 864e5); }
  function ym(s) { return String(s || '').slice(0, 7); }
  function med(a) { if (!a.length) return null; var b = a.slice().sort(function (x, y) { return x - y; }), h = b.length >> 1; return b.length % 2 ? b[h] : (b[h - 1] + b[h]) / 2; }
  var TR = /transfer|player sale|sell[- ]?on|loan fee|이적|선수 판매|셀온|임대료/i;

  function seasonEnd(d) { var m = String(d.season || '').match(/\d{4}\/(\d{2,4})/); if (!m) return null; var y = m[1].length === 2 ? '20' + m[1] : m[1]; return y + '-06-30'; }
  function dealMonths(d) {
    var o = {}, mk = d.market || {};
    (mk.arrivals || []).concat(mk.departures || []).forEach(function (t) { if (t && !t.loan && +t.amount > 0 && t.date) o[ym(t.date)] = 1; });
    return o;
  }
  // 달마다: 그 달 마지막 잔고 − 앞 달 마지막 잔고 (첫 달은 시즌 시작 잔고에서)
  function months(d) {
    var f = d.finance || {}, h = f.hist || [], start = f.start ? ym(f.start) : '', by = {}, keys = [];
    h.forEach(function (p) { var k = ym(p[0]); if (!k || +p[1] !== +p[1]) return; if (!(k in by)) keys.push(k); by[k] = +p[1]; });
    keys.sort(); var out = [], prev = null, deals = dealMonths(d);
    keys.forEach(function (k) {
      if (start && k < start) { prev = by[k]; return; }
      var base = prev != null ? prev : (f.balStart != null && (!start || k === start) ? +f.balStart : null);
      if (base != null) out.push({ k: k, v: by[k] - base, deal: !!deals[k] });
      prev = by[k];
    });
    return out.slice(-12);
  }
  function model(d) {
    var f = d.finance; if (!f || f.bal == null) return null;
    var mo = months(d), plain = mo.filter(function (m) { return !m.deal; }).map(function (m) { return m.v; });
    var typ = mo.length < 2 ? null : med(plain.length >= 2 ? plain : mo.map(function (m) { return m.v; }));
    var end = seasonEnd(d), now = dnum(d.gameDate), left = end && now != null ? Math.max(0, (dnum(end) - now) / 30.44) : null;
    var proj = typ != null && left != null && mo.length >= 2 ? f.bal + typ * left : null;
    var red = null; if (f.bal >= 0 && typ != null && typ < 0) { var mm = f.bal / -typ; if (left != null && mm < left) red = Math.max(1, Math.round(mm)); }
    // 주급 ÷ 수입 (이적료 빼고, 1년치로)
    var inc = null, how = '';
    if (f.incs && f.incs.length) inc = f.incs.reduce(function (a, r) { return a + (TR.test(String(r[0])) ? 0 : Math.max(0, +r[1] || 0)); }, 0); else if (f.inc != null) inc = +f.inc;
    var el = f.start && now != null ? now - dnum(f.start) : null, yr = null;
    if (inc != null && el != null && el >= 90) { yr = inc / el * 365; how = '이번 시즌 ' + Math.round(el / 30.44) + '달 수입으로'; }
    else if (f.prevInc != null && +f.prevInc > 0) { yr = +f.prevInc; how = '지난 시즌 수입으로 (이적료 포함)'; }
    var wages = f.wages != null ? +f.wages : null, ratio = wages != null && yr > 0 ? Math.round(wages * 52 / yr * 100) : null;
    return { f: f, mo: mo, typ: typ, proj: proj, red: red, end: end, ratio: ratio, how: how, wages: wages };
  }

  function bars(mo) {
    if (mo.length < 2) return '<p class="cf-sub">한 달 넘게 지나면 달마다 막대가 생겨요.</p>';
    // scale on ordinary months so one big transfer month doesn't flatten the rest (it is clipped and labelled)
    var pl = mo.filter(function (m) { return !m.deal; }), mx = Math.max.apply(null, (pl.length >= 2 ? pl : mo).map(function (m) { return Math.abs(m.v); })) * 1.3 || 1;
    return '<div class="cf-bars">' + mo.map(function (m) {
      var h = Math.max(2, Math.min(34, Math.round(Math.abs(m.v) / mx * 34))), up = m.v >= 0;
      return '<div class="cf-b" title="' + esc(m.k + ' ' + sg(m.v) + (m.deal ? ' · 이적 있던 달' : '')) + '"><div class="cf-bw"><i class="cf-bz"></i><i class="cf-bv ' + (up ? 'cf-up' : 'cf-dn') + (m.deal ? ' cf-deal' : '') + '" style="' + (up ? 'bottom:36px' : 'top:36px') + ';height:' + h + 'px"></i></div>'
        + '<small>' + (+m.k.slice(5)) + '월</small><small class="cf-n ' + cls(m.v) + '">' + sg(m.v) + '</small></div>';
    }).join('') + '</div>';
  }
  var SC = [['keep', '그대로', 1, 1], ['up', '올라가면', 1.25, 1.4], ['down', '내려가면', 0.6, 0.7]];
  function nextHtml(d, M) {
    var f = M.f, wb = f.wageBudget != null ? +f.wageBudget : null, w = M.wages || 0;
    var sq = (d.squad || []).filter(function (p) { return +p.wage > 0; }), endY = M.end ? M.end.slice(0, 4) : null;
    var exp = endY ? sq.filter(function (p) { return String(p.contract || '').slice(0, 4) === endY; }) : [], expW = exp.reduce(function (a, p) { return a + (+p.wage || 0); }, 0);
    var keep = w - expW, body;
    if (f.nextWage != null && +f.nextWage > 0) {
      var nx = +f.nextWage;
      body = 'FM이 정한 다음 시즌 주급 한도 <b>' + money(nx) + '/주</b>' + (wb ? ' <span class="cf-sub">(지금 ' + money(wb) + ')</span>' : '')
        + (exp.length ? '<br>여름 계약 끝나는 <b>' + exp.length + '명</b> 주급 <b>' + money(expW) + '/주</b>가 비어요' : '')
        + '<br>새로 쓸 수 있는 주급 <b class="' + cls(nx - keep) + '">약 ' + money(nx - keep) + '/주</b>';
      return '<div class="cf-k cf-next"><small>다음 시즌 주급, 어디까지 쓸 수 있나</small><div class="cf-nb">' + body + '</div></div>';
    }
    if (!wb) return '';
    var sel = ls('yagobi.coffer.sc') || 'keep', s = SC.filter(function (x) { return x[0] === sel; })[0] || SC[0];
    var lo = wb * s[2], hi = wb * s[3], rng = function (a, b) { return Math.round(a / 1e3) === Math.round(b / 1e3) ? money(a) : money(a) + '–' + money(b); };
    body = (s[0] === 'keep' ? '주급 한도 그대로 <b>' + money(wb) + '/주</b>' : '주급 한도 ' + money(wb) + ' → <b>약 ' + rng(lo, hi) + '/주</b>') + (s[0] === 'keep' ? '' : ' <span class="cf-ex">참고 추정 · 보드가 정함</span>')
      + (exp.length ? '<br>여름 계약 끝나는 <b>' + exp.length + '명</b> 주급 <b>' + money(expW) + '/주</b>가 비어요' : '')
      + '<br>새로 쓸 수 있는 주급 <b class="' + cls(lo - keep) + '">' + (s[0] === 'keep' ? '' : '약 ') + rng(lo - keep, hi - keep) + '/주</b>';
    return '<div class="cf-k cf-next"><small>다음 시즌 주급, 어디까지 쓸 수 있나</small><div class="cf-chips">' + SC.map(function (x) { return '<button type="button" class="cf-chip' + (x[0] === s[0] ? ' on' : '') + '" data-cfsc="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'
      + '<div class="cf-nb">' + body + '</div><p class="cf-sub">FM이 다음 시즌 예산을 정하면 그 숫자가 먼저 나와요.</p></div>';
  }
  function html(d) {
    var M = model(d); if (!M) return '';
    var f = M.f, ch = f.balStart != null ? f.bal - f.balStart : null;
    var big = M.mo.filter(function (m) { return m.deal; }).sort(function (a, b) { return Math.abs(b.v) - Math.abs(a.v); })[0];
    var k1 = '<div class="cf-k"><small>지금 잔고</small><b class="' + (f.bal < 0 ? 'cf-bad' : '') + '">' + money(f.bal) + '</b>' + (ch != null ? '<i>시즌 시작 ' + money(f.balStart) + ' → <span class="' + cls(ch) + '">' + sg(ch) + '</span></i>' : '') + '</div>';
    var k2 = '<div class="cf-k"><small>평소 한 달 <span class="cf-ex">이적 빼고</span></small><b class="' + cls(M.typ) + '">' + (M.typ != null ? sg(M.typ) : '–') + '</b><i>' + (big ? (+big.k.slice(5)) + '월엔 이적으로 ' + sg(big.v) : M.typ == null ? '한 달 지나면 보여요' : '잔고 기록의 중앙값') + '</i></div>';
    var endM = M.end ? (+M.end.slice(5, 7)) + '월' : '';
    var k3 = '<div class="cf-k"><small>시즌 끝' + (endM ? '(' + endM + ')' : '') + ' 예상 잔고</small><b class="' + (M.proj != null && M.proj < 0 ? 'cf-bad' : '') + '">' + (M.proj != null ? money(M.proj) : '–') + '</b><i class="' + (M.red ? 'cf-bad' : M.proj != null ? 'cf-ok' : '') + '">'
      + (M.red ? '이대로면 약 ' + M.red + '달 뒤 적자로 넘어가요' : M.proj == null ? '두 달쯤 지나면 계산돼요' : f.bal < 0 ? '지금 적자예요' : '적자로 넘어갈 걱정 없음') + '</i></div>';
    var r = M.ratio, rc = r == null ? '' : r >= 70 ? 'cf-bad' : r >= 55 ? 'cf-warn' : 'cf-ok';
    var k4 = '<div class="cf-k"><small>주급 ÷ 수입 <span class="cf-ex">이적료 빼고</span></small><b class="' + rc + '">' + (r != null ? r + '% <span class="cf-l">' + (r >= 70 ? '너무 높음' : r >= 55 ? '적정 상한' : '안정') + '</span>' : '–') + '</b>'
      + (r != null ? '<div class="cf-meter"><i style="width:' + Math.min(100, r) + '%"></i><em style="left:55%"></em><em style="left:70%"></em></div>' : '')
      + '<i>' + (r != null ? '55% 아래 안정 · 70% 넘으면 고주급 영입 주의' + (M.how ? ' · ' + esc(M.how) : '') : '수입이 읽히면 계산돼요') + '</i></div>';
    var monthly = '<div class="cf-k"><small>달마다 금고에 들어오고 나간 돈 <span class="cf-ex">점선 = 이적 있던 달</span></small>' + bars(M.mo) + '</div>';
    return '<div class="cf-wrap"><div class="cf-row">' + k1 + k2 + k3 + k4 + '</div><div class="cf-row2">' + monthly + nextHtml(d, M) + '</div></div>';
  }
  function line(d) {
    var M = model(d); if (!M) return '';
    var f = M.f, ch = f.balStart != null ? f.bal - f.balStart : null;
    return ['잔고 <b>' + money(f.bal) + '</b>' + (ch != null ? ' (시즌 시작 대비 <span class="' + cls(ch) + '">' + sg(ch) + '</span>)' : ''), M.typ != null ? '평소 한 달 <b class="' + cls(M.typ) + '">' + sg(M.typ) + '</b>' : '', M.ratio != null ? '주급 ÷ 수입 <b>' + M.ratio + '%</b>' : ''].filter(Boolean).join(' · ');
  }
  var css = false;
  function addCss() {
    if (css) return; css = true; var s = document.createElement('style'); s.id = 'cf-css';
    s.textContent = [
      '.cf-wrap{margin:0 0 10px}',
      '.cf-row{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.cf-row2{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:8px;margin-top:8px}',
      '@media (max-width:1100px){.cf-row{grid-template-columns:repeat(2,minmax(0,1fr))}.cf-row2{grid-template-columns:1fr}}',
      '.cf-k{background:var(--panel2,rgba(var(--uin24r, 127, 127, 127), .06));border:1px solid var(--line);border-radius:8px;padding:8px 10px;min-width:0}',
      '.cf-k>small{display:block;color:var(--muted);font-size:12px;font-weight:600}.cf-k>b{display:block;font-size:20px;font-weight:800;font-variant-numeric:tabular-nums;margin:2px 0}',
      '.cf-k>i{display:block;font-style:normal;color:var(--muted);font-size:12px;line-height:1.45}.cf-l{font-size:13px;font-weight:700}',
      '.cf-ex{font-size:11px;font-weight:600;color:var(--muted);border:1px solid var(--line);border-radius:6px;padding:0 5px;margin-left:3px}',
      '.cf-ok{color:var(--ok,var(--uic5_14_1, #3fbf7f))}.cf-bad{color:var(--bad,var(--uic1_13_2, #e5604f))}.cf-warn{color:var(--warn,var(--uic2_16_1, #f5a524))}',
      '.cf-meter{position:relative;height:6px;border-radius:3px;background:var(--line);margin:3px 0 4px;overflow:hidden}.cf-meter i{position:absolute;left:0;top:0;bottom:0;background:currentColor;border-radius:3px}',
      '.cf-k>b.cf-ok+.cf-meter{color:var(--ok,var(--uic5_14_1, #3fbf7f))}.cf-k>b.cf-warn+.cf-meter{color:var(--warn,var(--uic2_16_1, #f5a524))}.cf-k>b.cf-bad+.cf-meter{color:var(--bad,var(--uic1_13_2, #e5604f))}',
      '.cf-meter em{position:absolute;top:0;bottom:0;width:1px;background:var(--text,var(--uin36, #ddd));opacity:.5}',
      '.cf-bars{display:flex;gap:2px;margin-top:6px}.cf-b{flex:1;min-width:0;display:flex;flex-direction:column;align-items:center;gap:1px}',
      '.cf-bw{position:relative;height:72px;width:100%}.cf-bz{position:absolute;left:0;right:0;top:36px;height:1px;background:var(--line)}',
      '.cf-bv{position:absolute;left:50%;width:min(30px,56%);transform:translateX(-50%);border-radius:3px}.cf-up{background:var(--ok,var(--uic5_14_1, #3fbf7f))}.cf-dn{background:var(--bad,var(--uic1_13_2, #e5604f))}.cf-deal{opacity:.55;outline:1px dashed currentColor}',
      '.cf-b small{color:var(--muted);font-size:11px;white-space:nowrap}.cf-b .cf-n{font-variant-numeric:tabular-nums;font-size:11px}',
      '.cf-chips{display:flex;gap:6px;margin:6px 0}.cf-chip{font:inherit;font-size:12px;padding:2px 10px;border-radius:12px;border:1px solid var(--line);background:transparent;color:inherit;cursor:pointer}.cf-chip.on{background:var(--acc,var(--uic9_12_2, #3d7eff));border-color:var(--acc,var(--uic9_12_2, #3d7eff));color:var(--bg,var(--uin7, #111))}',
      '.cf-nb{font-size:13px;line-height:1.7}.cf-sub{color:var(--muted);font-size:12px;margin:4px 0 0}'
    ].join('');
    document.head.appendChild(s);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cfsc]'); if (!b) return;
    e.preventDefault(); ls('yagobi.coffer.sc', b.getAttribute('data-cfsc'));
    try { if (Y.mods.kit && Y.mods.kit.finPaint) Y.mods.kit.finPaint(); } catch (er) { }
  });
  Y.mods.coffer = { html: function (d) { try { addCss(); return html(d); } catch (e) { return ''; } }, line: function (d) { try { return line(d); } catch (e) { return ''; } }, model: model, has: function (d) { return !!(d && d.finance && d.finance.bal != null); } };
})();
