f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read(); n0=len(s)
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
# season goal: forecast chips + marker of the likeliest finish
rep("""    var cells = rows.map(function (r) { return '<i class="' + (r.zone ? 'z-' + esc(r.zone) : '') + (r.mine ? ' me' : '')""","""    var simMe = null, likely = null, odds = '';
    try { simMe = (getSim(d) || []).filter(function (r) { return r.mine; })[0] || null; } catch (e) { simMe = null; }
    if (simMe && simMe.probs && simMe.probs.length) {
      var mxp = Math.max.apply(null, simMe.probs); likely = simMe.probs.indexOf(mxp) + 1;
      var ch = [['예상 최종', likely + '위', likely < s.position ? 'up' : likely > s.position ? 'dn' : '']]; if (simMe.exp != null) ch.push(['예상 승점', num(simMe.exp, 0) + '점', '']);
      if ((simMe.probs[0] || 0) >= 0.01) ch.push(['우승', pct(simMe.probs[0]), 'gold']);
      ['up', 'europe', 'playoff', 'europe2', 'europe3'].some(function (z) { var p = (simMe.zones || {})[z] || 0; if (p >= 0.03 && zoneLabel(z)) { ch.push([zoneLabel(z), pct(p), 'up']); return true; } return false; });
      if (((simMe.zones || {}).down || 0) >= 0.03) ch.push(['강등', pct(simMe.zones.down), 'dn']);
      odds = '<div class="tg-odds">' + ch.map(function (c) { return '<span class="' + c[2] + '"><em>' + esc(c[0]) + '</em><b>' + esc(c[1]) + '</b></span>'; }).join('') + '</div>';
    }
    var cells = rows.map(function (r) { return '<i class="' + (r.zone ? 'z-' + esc(r.zone) : '') + (r.mine ? ' me' : '') + (likely === r.pos && !r.mine ? ' lk' : '')""")
rep("""<div class="tg-bar">' + cells + '</div><p>' + bits.join(' · ') + '</p></div>';""","""<div class="tg-bar">' + cells + '</div><p>' + bits.join(' · ') + '</p>' + odds + '</div>';""")
# to-do: more things worth acting on
rep("""    var inj = (d.squad || []).filter(function (p) { return p.injured; }).length; if (inj) add('🩹', '부상 ' + inj + '명', 'squad');""","""    var inj = (d.squad || []).filter(function (p) { return p.injured; }).length; if (inj) add('🩹', '부상 ' + inj + '명', 'squad');
    try { var soon = (d.squad || []).filter(function (p) { if (!p || !p.contract || !d.gameDate) return false; var n = daysBetween(d.gameDate, p.contract); return n != null && n >= 0 && n <= 200; }).length; if (soon) add('📝', '계약 만료 임박 ' + soon + '명', 'squad'); } catch (e) { }
    try { var dk = (deckAll(d).decks || {})[deckId(d)], pk2 = dk && dk.picks ? Object.keys(dk.picks).filter(function (k) { return dk.picks[k]; }).length : 0; if (pk2 < 11 && (cardsAll(d).cards || []).length) add('🃏', pk2 ? '시즌 덱 빈자리 ' + (11 - pk2) + '곳' : '시즌 덱 꾸리기', 'deck'); } catch (e) { }
    try { var idays = (d.youth || {}).intakeDays; if (idays != null && idays >= 0 && idays <= 45) add('🌱', '유스 입단 D-' + idays, 'youth'); } catch (e) { }""")
rep("""    var wxDef = '🌈 전승 · ☀️ 맑음 · ⛅ 구름 · 🌧️ 비 · 🌫️ 무승 · 🌪️ 전패 — 달에 마우스를 올려 보세요';""","""    var wxDef = '🌈 전승 · ☀️ 맑음 · ⛅ 구름 · 🌧️ 비 · 🌫️ 무승 · 🌪️ 전패 — 달에 마우스를 올려 보세요';
    try {
      var wxBest = null, wxCur = d.gameDate ? d.gameDate.slice(0, 7) : '';
      wxOrder.forEach(function (k) { var q = wxM[k], n = q.w + q.d + q.l, pp = n ? (q.w * 3 + q.d) / n : 0; if (n >= 2 && (!wxBest || pp > wxBest.pp)) wxBest = { k: k, pp: pp, q: q }; });
      var tot = wxOrder.reduce(function (t, k) { var q = wxM[k]; t.w += q.w; t.d += q.d; t.l += q.l; return t; }, { w: 0, d: 0, l: 0 });
      wxDef = (wxBest ? '최고의 달 ' + (+wxBest.k.slice(5)) + '월 (' + wxBest.q.w + '승 ' + wxBest.q.d + '무 ' + wxBest.q.l + '패) · ' : '') + '시즌 전체 ' + tot.w + '승 ' + tot.d + '무 ' + tot.l + '패 · 달에 마우스를 올리면 자세히';
    } catch (e) { }""")
rep("""return '<span class="k' + kd[2] + '" data-wxtip=""","""return '<span class="k' + kd[2] + (d.gameDate && d.gameDate.slice(0, 7) === k ? ' cur' : '') + '" data-wxtip=""")
open(f,'w',encoding='utf-8').write(s); print(n0,len(s))
