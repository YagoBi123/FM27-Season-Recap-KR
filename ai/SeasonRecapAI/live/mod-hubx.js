/* Yagobi next major — 화면 점검 2차 (jacob 12-04 "다 적용해주고"). Loaded lazily by modPiece.
   · strip   🎯 다음 경기 허브: 다음 경기 카드 아래에 승·무·패 확률 · 이 경기에 걸린 것 · 이후 4경기 난이도 (다음 일정 카드를 대신해요)
   · pred    🔮 대시보드 시즌 예측 작게: 확률 4칸 + 우리 팀 바로 위·아래 (전체는 시즌 전망)
   · tac     🧠 지금 전술: 전술 연구실의 지금 전술 + 그 포메이션으로 치른 경기 성적
   Reads only what 야고비 already keeps. The stake (이기면/비기면/지면) is worked out once per table + fixture after the
   screen is drawn (3 × 2000 runs, idle time), memory only. Nothing runs during a match. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !window.YG_IN) return;
  var H = window.YG_IN(), esc = H.esc, num = H.num;
  var CSS = '.hx{font-variant-numeric:tabular-nums}'
    + '.hx-odds{display:flex;height:9px;border-radius:5px;overflow:hidden;margin:10px 0 3px;background:var(--line)}.hx-odds i{display:block;height:100%}.hx-odds .w{background:var(--uic5_14_1, #3fbf7f)}.hx-odds .d{background:var(--uin27, #8b95a5)}.hx-odds .l{background:var(--uic1_13_2, #e5604f)}'
    + '.hx-ol{display:flex;justify-content:space-between;font-size:12px;color:var(--muted)}.hx-ol b{color:var(--ink);font-weight:800}'
    + '.hx-stk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:9px 0 0}.hx-stk>div{background:var(--soft);border:1px solid var(--line);border-radius:9px;padding:6px 9px;min-width:0}'
    + '.hx-stk small{display:block;font-size:11.5px;color:var(--muted)}.hx-stk b{font-size:15px;font-weight:800;white-space:nowrap}.hx-stk em{font-style:normal;font-size:11.5px;color:var(--muted);margin-left:4px;white-space:nowrap}'
    + '.hx-stk .w b{color:var(--uic5_14_1, #3fbf7f)}.hx-stk .l b{color:var(--uic1_13_2, #e5604f)}.hx-cap{font-size:12px;color:var(--muted);margin:9px 0 4px;display:flex;gap:8px;align-items:baseline}.hx-cap span{margin-left:auto;font-size:11.5px}'
    + '.hx-fx{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:5px}.hx-fx>div{background:var(--soft);border:1px solid var(--line);border-top:3px solid var(--c);border-radius:8px;padding:5px 8px;min-width:0;cursor:default}'
    + '.hx-fx small{display:block;font-size:11px;color:var(--muted);white-space:nowrap}.hx-fx b{display:block;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hx-fx em{font-style:normal;font-size:11.5px;color:var(--muted)}'
    + '.hx-act{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:9px}.hx-act .linkbtn{font-size:12px}'
    + '.hx-pt{display:grid;grid-template-columns:auto repeat(4,minmax(0,1fr));gap:6px;align-items:stretch;margin-bottom:8px}.hx-pt .lk{padding:2px 6px 0 0}.hx-pt .lk small{display:block;font-size:11.5px;color:var(--muted)}.hx-pt .lk b{font-size:24px;font-weight:900;line-height:1.1}'
    + '.hx-pt .z{background:var(--soft);border:1px solid var(--line);border-radius:9px;padding:5px 8px;min-width:0}.hx-pt .z small{display:block;font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hx-pt .z b{font-size:16px;font-weight:800}'
    + '.hx-pt .z i{display:block;height:4px;border-radius:2px;background:var(--line);margin-top:3px;overflow:hidden}.hx-pt .z i u{display:block;height:100%;background:var(--zc)}'
    + '.hx-tb{width:100%;border-collapse:collapse;font-size:13px}.hx-tb th{font-size:11.5px;color:var(--muted);font-weight:650;text-align:center;padding:4px 5px;border-bottom:1px solid var(--line)}.hx-tb td{text-align:center;padding:5px;border-bottom:1px solid var(--line);white-space:nowrap}'
    + '.hx-tb th:first-child,.hx-tb td:first-child{text-align:left}.hx-tb tr.me td{background:rgba(var(--uic1_12_2r, 224, 49, 43), .10);font-weight:800}.hx-tb .up{color:var(--uic5_14_1, #3fbf7f)}.hx-tb .dn{color:var(--uic1_13_2, #e5604f)}'
    + '.hx-k4{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:8px 0}.hx-k4>div{background:var(--soft);border:1px solid var(--line);border-radius:9px;padding:5px 8px;min-width:0}.hx-k4 small{display:block;font-size:11px;color:var(--muted);white-space:nowrap}.hx-k4 b{font-size:15px;font-weight:800}.hx-k4 em{display:block;font-style:normal;font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.hx-sq{display:flex;gap:4px;align-items:center;font-size:12px;color:var(--muted)}.hx-sq i{display:inline-flex;width:19px;height:19px;border-radius:4px;align-items:center;justify-content:center;color:#fff;font-style:normal;font-size:11px;font-weight:800}.hx-sq .W{background:var(--uic5_12_1, #1d9152)}.hx-sq .D{background:var(--uin23, #6b7a90)}.hx-sq .L{background:var(--uic1_11_2, #c8352a)}'
    + '.hx-tn{display:flex;align-items:center;gap:8px;margin-bottom:4px}.hx-tn b{font-size:14.5px}.hx-tn .pl{margin-left:auto;font-size:11.5px;color:var(--muted)}'
    + '@media(max-width:560px){.hx-pt{grid-template-columns:repeat(2,minmax(0,1fr))}.hx-pt .lk{grid-column:1/-1}.hx-k4{grid-template-columns:repeat(2,minmax(0,1fr))}}';
  function css() { if (document.getElementById('hx-css')) return; var s = document.createElement('style'); s.id = 'hx-css'; s.textContent = CSS; document.head.appendChild(s); }
  function pc(p) { return H.pctText(p); }   // cons-pct-v1: one percent format
  function days(a, b) { var x = Date.parse(a), y = Date.parse(b); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 864e5); }
  function md(s) { var m = String(s || '').match(/\d{4}-(\d\d)-(\d\d)/); return m ? (+m[1]) + '.' + (+m[2]) : ''; }
  var O = { stake: {} };

  // ═════ 🎯 다음 경기 허브 ═════
  function odds(d, g) { try { return Y.matchOdds(Y.strengths(d), Y.myTeamName(d), g.opp, g.home); } catch (e) { return null; } }
  function stakeKey(d, g) { return (d.table || []).map(function (r) { return r.team + ':' + r.played + ':' + r.points; }).join('|') + '#' + g.date + g.opp; }
  function target(me) {
    var zs = Object.keys(me.zones || {}).filter(function (z) { return z !== 'down' || (me.zones.down || 0) >= 0.03; });
    // the goal that is most in the balance: the zone whose chance is closest to a coin toss
    zs.sort(function (a, b) { var pa = me.zones[a], pb = me.zones[b]; return Math.min(pb, 1 - pb) - Math.min(pa, 1 - pa); });
    // stake-zone-v1 (PC 197: 20th place showed 우승 0% for all three): a zone at 0 % is never 'in the balance'; when every zone is
    // settled (0 or 100 %) the one we are in (highest chance, e.g. 강등 99%+) is shown instead of the first 0 % one.
    var live = zs.filter(function (z) { return (me.zones[z] || 0) >= 0.01; });
    if (!live.length) return '';
    var top = live.slice().sort(function (a, b) { return me.zones[b] - me.zones[a]; })[0], z0 = live[0], p0 = me.zones[z0];
    return p0 > 0.01 && p0 < 0.99 ? z0 : top;
  }
  // stake-slice-v1 (Fable final review 12-09: the first visit to 매치센터 froze 0.28 s, 1.4 s on a PC busy with FM): the three
  //   what-if seasons (이기면 · 비기면 · 지면) ran back to back in one task. Now one per idle slice, so the window keeps answering.
  function runStake(d, g, k) {
    var res = {}, left = ['W', 'D', 'L'];
    O.stakeBusy = O.stakeBusy || {}; if (O.stakeBusy[k]) return; O.stakeBusy[k] = 1;
    var later = function (f) { if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 600 }); else setTimeout(f, 60); };
    var done = function () {
      delete O.stakeBusy[k]; O.stake[k] = res;
      var el = document.querySelector('[data-hxstake="' + (window.CSS && CSS.escape ? CSS.escape(k) : k) + '"]');
      if (el) el.outerHTML = stakeHtml(d, k);
    };
    (function step() {
      var r = left.shift();
      if (!r) { done(); return; }
      try { res[r] = H.whatIf(d, g.opp, g.home, r); } catch (e) { res = {}; done(); return; }   // cons-whatif-v1: one calculator
      later(step);
    })();
  }
  function stakeHtml(d, k) {
    var R = O.stake[k], me = ((H.getSim(d) || []).filter(function (x) { return x.mine; })[0]) || null;
    if (!R) return '<div class="hx-stk" data-hxstake="' + esc(k) + '"><div><small>이기면</small><b>…</b></div><div><small>비기면</small><b>…</b></div><div><small>지면</small><b>…</b></div></div>';
    if (!R.W || !R.L || !me) return '';
    var z = target(me); if (!z) return '';
    var now = me.zones[z] || 0, lab = H.zoneLabel(z) || z;
    var so = H.sameOut ? H.sameOut(d, ['W', 'D', 'L'].map(function (r) { return pc((R[r] && R[r].zones && R[r].zones[z]) || 0); })) : null;   // same-out-v1
    if (so) return '<div class="hx-stk one"><div><small>결과와 상관없이</small><b>' + (so.z === z && so.sure ? so.sure : esc(lab) + ' ' + so.v) + '</b><em>이 경기 결과로는 안 바뀌어요</em></div></div>';
    var sw = Math.round(Math.abs(((R.W.zones && R.W.zones[z]) || 0) - ((R.L.zones && R.L.zones[z]) || 0)) * 100);   // nm-swing-v1 (GPT idea 4): how much this one game moves it
    return (sw >= 1 ? '<p class="hx-swing">이기느냐 지느냐로 ' + esc(lab) + ' 확률 <b>' + sw + '%p</b> 차이</p>' : '') + '<div class="hx-stk" title="' + esc(lab) + ' 확률 지금 ' + pc(now) + ' · 이 경기 결과만 바꿔 다시 시뮬레이션">' + [['W', '이기면', 'w'], ['D', '비기면', ''], ['L', '지면', 'l']].map(function (o) {
      var v = (R[o[0]] && R[o[0]].zones && R[o[0]].zones[z]) || 0, dv = Math.round((v - now) * 100);
      return '<div class="' + o[2] + '"><small>' + o[1] + '</small><b>' + esc(lab) + ' ' + pc(v) + '</b><em>' + (dv > 0 ? '+' : '') + dv + '%p</em></div>';
    }).join('') + '</div>';
  }
  function strip(d, paper) {
    css();
    var N = (d.next || []), g = N[0]; if (!g) return '';
    var o = odds(d, g), h = '<div class="hx">';
    if (o) h += '<div class="hx-odds" title="양 팀 이번 시즌 득실로 계산한 확률"><i class="w" style="width:' + (o.win * 100).toFixed(1) + '%"></i><i class="d" style="width:' + (o.draw * 100).toFixed(1) + '%"></i><i class="l" style="width:' + (o.loss * 100).toFixed(1) + '%"></i></div>'
      + '<div class="hx-ol"><span>승 <b>' + Math.round(o.win * 100) + '%</b></span><span>무 <b>' + Math.round(o.draw * 100) + '%</b></span><span>패 <b>' + Math.round(o.loss * 100) + '%</b></span></div>';
    if (g.league !== false && (d.table || []).length && d.status && d.status.remaining) {
      var k = stakeKey(d, g);
      if (!O.stake[k] && !(O.stakeBusy && O.stakeBusy[k])) { var go = function () { runStake(d, g, k); }; if (window.requestIdleCallback) requestIdleCallback(go, { timeout: 1500 }); else setTimeout(go, 120); }
      h += stakeHtml(d, k);
    }
    var F = N.slice(0, 5);
    if (F.length > 1) {
      var gap = days(F[0].date, F[1].date);
      h += '<div class="hx-cap">앞으로 ' + F.length + '경기 · 색 = 우리 승리 확률<span>' + (gap != null && gap > 0 ? '그다음 경기는 ' + gap + '일 뒤' : '') + '</span></div><div class="hx-fx">' + F.map(function (x) {
        var q = odds(d, x), w = q ? q.win : null, c = w == null ? 'var(--line)' : w >= 0.5 ? '#1d9152' : w >= 0.33 ? '#c9a106' : '#c8352a';
        var row = (d.table || []).filter(function (r) { return r.team === x.opp; })[0];
        return '<div style="--c:' + c + '" title="' + esc((x.comp || '') + (x.stage ? ' · ' + x.stage : '')) + '"><small>' + md(x.date) + ' · ' + (x.home ? '홈' : '원정') + '</small><b>' + esc(x.opp) + '</b><em>' + (row ? row.pos + '위 · ' : '') + (w != null ? '승 ' + Math.round(w * 100) + '%' : esc(x.comp || '')) + '</em></div>';
      }).join('') + '</div>';
    }
    h += '<div class="hx-act">' + (paper || '') + '<button type="button" class="linkbtn" data-goto="tactic">🧠 맞춤 전술 →</button><button type="button" class="linkbtn" data-goto="predict">🔮 시즌 전망 →</button></div>';
    return h + '</div>';
  }

  // ═════ 🔮 시즌 예측 (대시보드) ═════
  function pred(d) {
    css();
    var sim = H.getSim(d); if (!sim || !sim.length) return '';
    var order = sim.slice().sort(function (a, b) { return b.exp - a.exp; }), me = order.filter(function (r) { return r.mine; })[0]; if (!me) return '';
    var colz = { champion: '#f0b23c', up: '#3fbf7f', europe: '#5aa2ff', europe2: '#a78bfa', europe3: '#2fb3a6', playoff: '#c9a106', down: '#e5604f' };
    var zs = ['champion', 'up', 'europe', 'europe2', 'europe3', 'playoff', 'down'].filter(function (z) { return me.zones[z] != null && H.zoneLabel(z); }).slice(0, 4);
    var tiles = zs.map(function (z) { var p = me.zones[z] || 0; return '<div class="z" style="--zc:' + colz[z] + '"><small>' + esc(H.zoneLabel(z)) + '</small><b style="color:' + colz[z] + '">' + pc(p) + '</b><i><u style="width:' + Math.round(p * 100) + '%"></u></i></div>'; }).join('');
    var i = order.indexOf(me), rows = order.slice(Math.max(0, Math.min(order.length - 3, i - 1)), Math.max(0, Math.min(order.length - 3, i - 1)) + 3);
    var z1 = zs.filter(function (z) { return z !== 'champion' && z !== 'down'; })[0] || zs[0];
    var tb = '<table class="hx-tb"><thead><tr><th>예상 순위</th><th>지금</th><th>예상 승점</th>' + (z1 ? '<th>' + esc(H.zoneLabel(z1)) + '</th>' : '') + '</tr></thead><tbody>' + rows.map(function (r) {
      var mv = (r.pos || 0) - (order.indexOf(r) + 1);
      return '<tr class="' + (r.mine ? 'me' : '') + '"><td><b>' + (order.indexOf(r) + 1) + '</b> ' + esc(r.team) + '</td><td>' + (r.pos || '–') + '위' + (mv ? ' <small class="' + (mv > 0 ? 'up' : 'dn') + '">' + (mv > 0 ? '▲' : '▼') + Math.abs(mv) + '</small>' : '') + '</td><td>' + Math.round(r.exp) + '</td>' + (z1 ? '<td>' + pc(r.zones[z1] || 0) + '</td>' : '') + '</tr>';
    }).join('') + '</tbody></table>';
    return '<div class="card predw hx-pred hx"><h3>🔮 시즌 예측<small>' + esc(simLabel()) + ' 시뮬레이션 · <button type="button" class="linkbtn" data-goto="predict">전체 →</button></small></h3>'
      + '<div class="hx-pt"><div class="lk"><small>가장 유력</small><b>' + me.likely + '위</b></div>' + tiles + '</div>' + tb + '</div>';
  }
  function simLabel() { var r = (H.state && H.state.simRuns) || 10000; return r >= 10000 ? '1만 번' : r + '번'; }

  // ═════ 🧠 지금 전술 ═════
  function digits(f) { var m = String(f || '').match(/\d(?:\s*-\s*\d){2,4}/); return m ? m[0].replace(/\s/g, '') : ''; }
  function tac(d) {
    css();
    var s = H.loadJson(H.careerKey(d, 'tactic'), null), t = s && s.cur; if (!t || !t.form) return '';
    var L = []; try { L = (H.mcStore(d).list || []).filter(function (r) { return r && r.date && r.hs != null && r.form && !H.isFriendlyComp(r.comp); }); } catch (e) { L = []; }
    var f0 = digits(t.form), mine = L.filter(function (r) { var f = digits(r.form); return f && (f === f0 || f.indexOf(f0) === 0 || f0.indexOf(f) === 0); });
    var mh = function (r) { return r.mineHome != null ? !!r.mineHome : r.home === d.club; };
    var w = 0, dr = 0, l = 0, gf = 0, ga = 0, xf = 0, xa = 0, xn = 0, pos = 0, pn = 0, seq = [];
    mine.forEach(function (r) {
      var h = mh(r), a = +(h ? r.hs : r['as']) || 0, b = +(h ? r['as'] : r.hs) || 0, sa = h ? r.hStats : r.aStats, sb = h ? r.aStats : r.hStats;
      gf += a; ga += b; if (a > b) { w++; seq.push('W'); } else if (a < b) { l++; seq.push('L'); } else { dr++; seq.push('D'); }
      if (sa && sb && sa.ExpectedGoals != null) { xf += +sa.ExpectedGoals || 0; xa += +sb.ExpectedGoals || 0; xn++; }
      if (sa && sa.TotalPossession != null) { pos += +sa.TotalPossession || 0; pn++; }
    });
    var n = mine.length, other = {}; L.forEach(function (r) { var f = digits(r.form); if (f && f !== f0) other[f] = (other[f] || 0) + 1; });
    var oth = Object.keys(other).sort(function (a, b) { return other[b] - other[a]; })[0];
    var k = n ? [['이 포메이션으로', n + '경기', w + '승 ' + dr + '무 ' + l + '패'], ['경기당 득점', num(gf / n, 2), xn ? 'xG ' + num(xf / xn, 2) : ''], ['경기당 실점', num(ga / n, 2), xn ? 'xGA ' + num(xa / xn, 2) : ''], ['점유', pn ? Math.round(pos / pn) + '%' : '–', '평균']]
      : [['이 포메이션으로', '0경기', '경기마다 기록돼요'], ['경기당 득점', '–', ''], ['경기당 실점', '–', ''], ['점유', '–', '']];
    return '<div class="card hx hx-tac" data-go="tactic" title="눌러서 전술 연구실로"><h3>🧠 지금 전술<small><button type="button" class="linkbtn" data-goto="tactic">전술 연구실 →</button></small></h3>'
      + '<div class="hx-tn"><b>' + esc(t.name || t.form) + '</b><span class="pl">' + esc(t.form) + (d.formation && digits(d.formation) && digits(d.formation) !== f0 ? ' · FM 지금 ' + esc(digits(d.formation)) : '') + '</span></div>'
      + '<div class="hx-k4">' + k.map(function (x) { return '<div><small>' + x[0] + '</small><b>' + x[1] + '</b><em>' + esc(x[2]) + '</em></div>'; }).join('') + '</div>'
      + (seq.length ? '<div class="hx-sq"><span>최근</span>' + seq.slice(-8).map(function (c) { return '<i class="' + c + '">' + { W: '승', D: '무', L: '패' }[c] + '</i>'; }).join('') + (oth ? '<span style="margin-left:auto">' + esc(oth) + ' ' + other[oth] + '경기</span>' : '') + '</div>' : '')
      + '</div>';
  }

  Y.mods.hubx = { strip: strip, pred: pred, tac: tac };
})();
