/* 야고비 6.0.1 · sch-race-v1 (jacob 12-10 시안 A '시즌 레이스'): 매치센터 › 일정 · 리포트 › 배치: 시즌 레이스.
   Loaded only when that layout is picked (app.js schApply). One panel on top of the same page, from data the page already has:
   남은 경기 (d.next; 난이도 = 상대 리그 순위, no win %), 최근 결과 띠 (d.recent), 시즌 숫자판 (d.table + d.status).
   jacob 12-10: the season-flow bar graph from the mockup was hard to read → replaced by the result strip + numbers. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var CSS = [
    '.sch-race{order:-2;display:flex;flex-direction:column;gap:16px;padding:16px 18px}.sch-race h4{display:flex;align-items:baseline;gap:8px;margin:0 0 10px;font-size:14px}.sch-race h4 small{font-size:12px;font-weight:600;color:var(--faint)}',
    '.sr-fx{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.sr-c{position:relative;padding:12px 14px;border-radius:12px;background:var(--soft);border:1px solid var(--line);min-width:0}',
    '.sr-c.now{border-color:var(--acc);background:color-mix(in srgb,var(--acc) 12%,var(--soft))}.sr-c small{display:block;font-size:12px;color:var(--muted)}.sr-c b{display:block;margin:4px 0 2px;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding-right:44px}',
    '.sr-ha{position:absolute;top:10px;right:10px;font-size:11px;font-weight:900;padding:2px 8px;border-radius:999px;background:var(--line);color:var(--ink)}.sr-ha.h{background:var(--acc);color:#fff}.sr-tight{color:var(--warn,var(--uic2_15_2, #f59e0b));font-weight:700}',
    '.sr-lv{display:flex;gap:3px;margin-top:9px}.sr-lv i{flex:1;height:6px;border-radius:3px;background:var(--line)}.sr-lv.l1 i:nth-child(-n+1),.sr-lv.l2 i:nth-child(-n+2){background:var(--uic5_14_2, #22c55e)}.sr-lv.l3 i:nth-child(-n+3){background:var(--uic2_15_2, #f59e0b)}.sr-lv.l4 i:nth-child(-n+4),.sr-lv.l5 i{background:var(--uic1_13_2, #ef4444)}.sr-lvt{font-size:11.5px;color:var(--muted);margin-top:4px}',
    '.sr-row{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr);gap:16px}',
    '.sr-rs{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px}.sr-r{flex:1 0 92px;min-width:92px;padding:9px 10px;border-radius:10px;background:var(--soft);border-top:4px solid var(--draw,var(--uin22, #6b7280));text-align:center}.sr-r.W{border-top-color:var(--win,var(--uic5_13_2, #16a34a))}.sr-r.L{border-top-color:var(--loss,var(--uic1_12_2, #dc2626))}',
    '.sr-r em{display:block;font-style:normal;font-size:12px;font-weight:800;color:var(--muted)}.sr-r.W em{color:var(--win,var(--uic5_13_2, #16a34a))}.sr-r.L em{color:var(--loss,var(--uic1_12_2, #dc2626))}.sr-r b{display:block;font-size:19px;font-weight:900;margin:2px 0}.sr-r span{display:block;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sr-r small{font-size:11px;color:var(--faint)}',
    '.sr-sum{font-size:12.5px;color:var(--muted);margin-top:8px}.sr-sum b{color:var(--ink)}',
    '.sr-nums{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.sr-n{padding:10px 12px;border-radius:10px;background:var(--soft)}.sr-n small{display:block;font-size:11.5px;color:var(--muted)}.sr-n b{display:block;font-size:22px;font-weight:900;line-height:1.2}.sr-n i{font-style:normal;font-size:11.5px;color:var(--muted)}',
    '@media (max-width:1100px){.sr-row{grid-template-columns:1fr}}'
  ].join('\n');
  function css() { if (document.getElementById('schrace-css')) return; var s = document.createElement('style'); s.id = 'schrace-css'; s.textContent = CSS; document.head.appendChild(s); }
  function dn(s) {
    var day = String(s || '').slice(0,10), t = Date.parse(day);
    return Number.isFinite(t) && new Date(t).toISOString().slice(0,10) === day ? t / 864e5 : null;
  }
  function md(s) { var m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(s || '')); return m && dn(s) != null ? (+m[1]) + '.' + (+m[2]) : '날짜 미정'; }
  function rows(a) { return Array.isArray(a) ? a.filter(Boolean) : []; }
  function scored(g) { return g && [g.gf,g.ga].every(n => Number.isSafeInteger(n) && n >= 0); }
  function venue(g) { return g.home === true ? '홈' : g.home === false ? '원정' : '장소 미정'; }

  function fixtures(d) {
    var today = dn(d.gameDate), prev = today, table = rows(d.table);
    var nx = rows(d.next).filter(g => !g.res && (today == null || dn(g.date) == null || dn(g.date) >= today)).slice(0,5);
    if (!nx.length) return '';
    var size = d.status?.size || table.length;
    var LV = ['', '쉬운 편', '해볼 만', '보통', '어려운 편', '가장 어려움'];
    return '<div><h4>남은 경기<small>난이도 = 상대 리그 순위 · 막대가 길수록 위쪽 팀</small></h4><div class="sr-fx">' + nx.map(function (f, i) {
      var friendly = f.friendly || /친선|friendly/i.test(f.comp || '');
      var league = !friendly && (f.league === true || (f.league == null && f.comp && f.comp === d.division));
      var r = league && !/^(pre|preseason)$/.test(d.phase) && table.find(x => x.team === f.opp && Number.isInteger(x.pos) && x.pos > 0 && x.pos <= size);
      var lv = r ? Math.max(1, Math.min(5, 5 - Math.floor((r.pos - 1) / (size / 5)))) : 0;
      var note = friendly ? '친선 경기' : league ? '리그 순위 미확인' : f.league === false ? '리그 외 경기' : '순위 미확인';
      var t = dn(f.date), dd = today != null && t != null ? t - today : null, gap = prev != null && t != null ? t - prev : null; prev = t;
      var when = dd != null ? (dd <= 0 ? '오늘' : 'D-' + dd) : '';   // fx-dn-v1 (screens-up ②): D-N for every game, not 'N일 뒤' from the game before
      var tight = i > 0 && gap != null && gap > 0 && gap <= 3, last = rows(f.meetings).find(scored);
      return '<div class="sr-c' + (i === 0 ? ' now' : '') + '"><span class="sr-ha' + (f.home ? ' h' : '') + '">' + venue(f) + '</span><small>' + esc(md(f.date)) + (when ? ' · ' + when : '') + (tight ? ' · <span class="sr-tight">빡빡</span>' : '') + '</small><b>' + esc(f.opp || '상대 미정') + '</b><small>'
        + (r ? r.pos + '위' + (r.pos === size ? ' · 최하위' : '') : esc(f.comp || (league ? d.division : '') || '대회 미정')) + (last ? ' · 지난 맞대결 ' + last.gf + '-' + last.ga : '') + '</small>'
        + (lv ? '<div class="sr-lv l' + lv + '"><i></i><i></i><i></i><i></i><i></i></div><div class="sr-lvt">' + LV[lv] + '</div>' : '<div class="sr-lvt" style="margin-top:9px">' + note + '</div>') + '</div>';
    }).join('') + '</div></div>';
  }

  function strip(d) {
    var rc = rows(d.recent).filter(g => scored(g) && /^[WDL]$/.test(g.res)).slice(0, 8); if (!rc.length) return '';
    var w = 0, dr = 0, l = 0, gf = 0, ga = 0; rc.forEach(function (g) { if (g.res === 'W') w++; else if (g.res === 'L') l++; else dr++; gf += +g.gf || 0; ga += +g.ga || 0; });
    var run = 0, rr = rc[0] && rc[0].res; for (var i = 0; i < rc.length && rc[i].res === rr; i++) run++;
    var runT = run >= 2 ? (rr === 'W' ? run + '연승 중' : rr === 'L' ? run + '연패 중' : run + '경기 연속 무') : '';
    return '<div><h4>최근 결과<small>왼쪽이 오래된 경기 · 맨 오른쪽이 지난 경기</small></h4><div class="sr-rs">' + rc.slice().reverse().map(function (g) {
      return '<div class="sr-r ' + esc(g.res) + '"><em>' + (g.res === 'W' ? '승' : g.res === 'L' ? '패' : '무') + '</em><b>' + esc(g.gf) + '-' + esc(g.ga) + '</b><span>' + esc(g.opp || '상대 미확인') + '</span><small>' + esc(md(g.date)) + ' · ' + venue(g) + '</small></div>';
    }).join('') + '</div><p class="sr-sum">최근 ' + rc.length + '경기 <b>' + w + '승 ' + dr + '무 ' + l + '패</b> · ' + gf + '득 ' + ga + '실' + (runT ? ' · <b>' + runT + '</b>' : '') + '</p></div>';
  }

  function nums(d) {
    var T = rows(d.table).filter(r => Number.isInteger(r.pos) && r.pos > 0 && Number.isInteger(r.points) && r.team);
    var me = T.find(r => r.mine), st = d.status || {};
    if (/^(pre|preseason)$/.test(d.phase) || (!me && !(st.position > 0 && Number.isInteger(st.points)))) return '';
    var pos = me ? me.pos : st.position, size = st.size || T.length, pts = me ? me.points : st.points, pl = me ? me.played : st.played;
    var won = me ? me.won : st.won, drn = me ? me.drawn : st.drawn, lost = me ? me.lost : st.lost, gf = me ? me.gf : st.goalsFor, ga = me ? me.ga : st.goalsAgainst;
    var gap = '', gapS = '', stat = x => Number.isInteger(x) ? x : '–';
    var rival = me && T.find(t => t.pos === (pos === 1 ? 2 : 1));
    if (rival) { gap = (pts > rival.points ? '+' : '') + (pts-rival.points) + '점'; gapS = (pos === 1 ? '2위 ' : '선두 ') + rival.team + '와'; }
    var n = function (k, v, sub) { return '<div class="sr-n"><small>' + k + '</small><b>' + v + '</b>' + (sub ? '<i>' + sub + '</i>' : '') + '</div>'; };
    return '<div><h4>시즌 숫자판<small>리그 순위표 그대로</small></h4><div class="sr-nums">'
      + n('순위', stat(pos) + '위', size ? stat(size) + '팀 중' : '') + n('승점', stat(pts), Number.isInteger(pl) && pl > 0 ? '경기당 ' + (pts / pl).toFixed(2) : '') + n('승 · 무 · 패', stat(won) + '-' + stat(drn) + '-' + stat(lost), pl ? stat(pl) + '경기' : '')
      + n('득점 · 실점', stat(gf) + ' : ' + stat(ga), Number.isInteger(gf) && Number.isInteger(ga) ? '득실 ' + (gf - ga > 0 ? '+' : '') + (gf - ga) : '') + (gap ? n('승점 차', gap, esc(gapS)) : '') + (st.remaining != null ? n('남은 리그 경기', stat(st.remaining), '') : '')
      + '</div></div>';
  }

  function apply(box, d) {
    css(); if (!box || !d) return;
    var old = box.querySelector('.sch-race'); if (old) old.remove();
    var f = fixtures(d), s = strip(d), n = nums(d); if (!f && !s && !n) return;
    var el = document.createElement('div'); el.className = 'card sch-race';
    el.innerHTML = f + (s || n ? '<div class="sr-row">' + (s || '<div></div>') + (n || '') + '</div>' : '');
    box.insertBefore(el, box.firstChild);
  }
  Y.mods = Y.mods || {}; Y.mods.schrace = { apply: apply };
})();
