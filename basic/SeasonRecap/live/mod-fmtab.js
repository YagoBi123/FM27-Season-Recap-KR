/* Yagobi 6 — FM-order tables (mod-fmtab.js), loaded on demand with loadMod('fmtab'). Nothing runs at startup.
   jacob 2026-12-04: screens people know from FM keep FM's column order, short names and zone colours, and Yagobi
   adds what FM does not show. These extras are ▲▼ since the last round, the last 5, the projected finish, a one-line
   gap summary, a win chance for each fixture, and contract or injury notes.
   YG.mods.fmtab.table(kind, d, opts) → HTML ('' outside body.v6). kind: 'league' | 'squad' | 'fixtures'.
     opts.around = N   league: only N rows either side of us (plus the top and the zone edges), for small cards.
     opts.limit = N    fixtures: rows per list.
   Numbers come only from the shared ones (one calculator). The projected finish uses the app's cached getSim(d) (YG_IN) and a fixture's win
   chance uses YG.winRates/winAt at minute 0 (league games). Where those are not exported the column is simply left out, and this file does
   no maths of its own. ▲▼ compares with the table kept from before our last game (localStorage yagobi.fmtab.prev, ~1KB). */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y)return;
function esc(s){return String(s == null ? '':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function on(){return document.body.classList.contains('v6');}
var ZC ={champion:'#e8c547',up:'#36c98a',europe:'#4f8dff',europe2:'#8c6cff',europe3:'#2bb5b0',playoff:'#f0a040',down:'#ff5a5a'};
var ZN ={champion:'우승',up:'자동 승격',europe:'유럽 대항전',europe2:'유럽 대항전 2',europe3:'유럽 대항전 3',playoff:'플레이오프',down:'강등'};
var ORDER =['champion','up','europe','europe2','europe3','playoff','','down'];

  var CSS =[
'body.v6 .fmt-sq .ap{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}body.v6 .fmt-sq td.ap b{font-weight:inherit;display:inline-block;min-width:2ch;text-align:right}body.v6 .fmt-sq .ap i{display:inline-block;width:4.2ch;margin-left:3px;text-align:left;font-style:normal;color:var(--faint)}body.v6 .fmt-sq th.ap{padding-right:calc(4.2ch + 11px)}',
'body.v6 .fmt{width:100%;border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums}',
'body.v6 .fmt th{font-size:11px;font-weight:700;color:var(--faint);text-align:right;padding:5px 6px;border-bottom:1px solid var(--line);white-space:nowrap}',
'body.v6 .fmt td{padding:0 6px;height:28px;text-align:right;border-bottom:1px solid var(--hair);white-space:nowrap}',
'body.v6 .fmt :is(th,td).l{text-align:left}',
'body.v6 .fmt td.z{width:3px;padding:0}body.v6 .fmt td.z i{display:block;width:3px;height:20px;border-radius:2px}',
'body.v6 .fmt td.ps{width:34px;color:var(--muted);font-weight:700;text-align:left}',
'body.v6 .fmt td.ps em{font-style:normal;font-size:9.5px;margin-left:3px}',
'body.v6 .fmt .up{color:var(--ok)}body.v6 .fmt .dn{color:var(--bad)}',
'.fcr{position:relative;display:inline-grid;place-items:center;width:18px;height:18px;margin:-3px 7px -3px 0;vertical-align:middle}.fcr img{position:absolute;inset:0;width:18px;height:18px;object-fit:contain}.fcr i{font-style:normal;width:16px;height:16px;border-radius:50%;display:grid;place-items:center;font-size:9px;font-weight:800;background:var(--soft);color:var(--muted)}',
'body.v6 .fmt td.tm{font-weight:600;max-width:180px;overflow:hidden;text-overflow:ellipsis}',
'body.v6 .fmt td.pt{font-weight:800;color:var(--ink)}',
'body.v6 .fmt.fmt tbody tr.me td{background:rgba(var(--acc-rgb),.12)}body.v6 .fmt tr.me td.tm{font-weight:800}',
'body.v6 .fmt tr.cut td{border-bottom:1px dashed var(--faint)}',
'body.v6 .fmt tr.gap td{height:14px;text-align:center;color:var(--faint);font-size:10px}',
'body.v6 .fmt .fm{display:inline-flex;gap:2px}body.v6 .fmt .fm b{width:15px;height:15px;line-height:15px;text-align:center;font-size:9px;font-weight:800;color:#fff;border-radius:2px}',
'body.v6 .fmt .fm .W{background:var(--win)}body.v6 .fmt .fm .D{background:var(--draw)}body.v6 .fmt .fm .L{background:var(--loss)}',
'body.v6 .fmt td.pj{color:var(--faint)}body.v6 .fmt td.pj b{color:var(--ink)}',
    'body.v6 .fmt .tg{font-size:10.5px;font-weight:700;margin-left:6px}',
    'body.v6 .fmt td.rs b{display:inline-block;min-width:44px;text-align:center;font-weight:800;padding:1px 0;border-radius:3px;color:#fff}',
    'body.v6 .fmt .rt{display:inline-block;min-width:32px;text-align:center;font-weight:750;padding:1px 0;border-radius:3px;background:var(--soft)}',
    'body.v6 .fmt .rt.g{color:var(--ok)}body.v6 .fmt .rt.h{background:var(--ok);color:var(--uin7, #06140c)}',
    'body.v6 .fmt-n{display:flex;flex-wrap:wrap;gap:4px 14px;font-size:11.5px;color:var(--muted);padding:7px 2px 0}',
    'body.v6 .fmt-n span{display:inline-flex;align-items:center;gap:5px}body.v6 .fmt-n i{display:inline-block;width:3px;height:11px;border-radius:2px}',
    'body.v6 .fmt-n b{color:var(--ink)}body.v6 .fmt-n .r{margin-left:auto}',
    'body.v6 :is(.fmt-fx,.fmt-rs) td.tm{width:34%}',
    '.fmt-one tr.fx-mon td{padding:7px 8px 5px;font-size:12px;font-weight:800;color:var(--acc);background:var(--soft);border-top:1px solid var(--line)}.fmt-one tr.fx-past td{opacity:.9}.fmt-one tr.fx-next td{background:color-mix(in srgb,var(--acc) 10%,transparent);font-weight:700}',
    '.fx-rk{display:inline-block;margin-left:7px;padding:0 6px;border-radius:4px;font-size:11px;font-weight:800;background:var(--soft);color:var(--muted);vertical-align:1px}.fx-when{font-size:12px;color:var(--muted)}.fmt-one tr.fx-next .fx-when{color:var(--acc);font-weight:800}.fx-tight{color:var(--warn,var(--uic2_15_2, #f59e0b));font-weight:700}',
    'body.v6 .fmt-h{font-size:12px;font-weight:800;color:var(--muted);margin:12px 0 2px}',
    '.fx1-wrap{display:flex;flex-wrap:wrap;gap:12px 16px;align-items:flex-start}.fx1-wrap>.fmt-one{flex:0 1 auto;width:auto;min-width:min(100%,520px)}.fx1-wrap>.fx1-side{flex:1 1 260px;min-width:240px}body.v6 .fmt-one td.tm{width:auto;white-space:nowrap}.fmt-one td,.fmt-one th{padding-right:18px}',
    '.fx-ha{display:inline-block;min-width:32px;box-sizing:border-box;text-align:center;font-size:11px;font-weight:700;padding:0 4px;border-radius:3px;background:var(--soft);color:var(--muted)}.fx-ha.h{background:color-mix(in srgb,var(--acc) 18%,transparent);color:var(--acc)}',
    '.fx1-side{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}.fx1-b{display:flex;flex-direction:column;gap:3px;padding:9px 11px;border:1px solid var(--line);border-radius:8px;background:var(--soft);min-width:0}',
    '.fx1-b small{font-size:11px;color:var(--muted);font-weight:700}.fx1-b b{font-size:14px;font-weight:800;color:var(--ink)}.fx1-b b.big{font-size:22px;line-height:1.1}.fx1-b>span{font-size:12px;color:var(--muted)}.fx1-b em{font-style:normal;font-size:11.5px;color:var(--muted)}',
    '.fx1-run{display:flex;gap:3px}.fx1-run i{font-style:normal;width:22px;height:20px;display:grid;place-items:center;border-radius:3px;font-size:11px;font-weight:800;color:#fff;background:var(--draw)}.fx1-run i.W{background:var(--win)}.fx1-run i.L{background:var(--loss)}',
    '.fx1-ld span{display:flex;gap:6px;align-items:baseline;font-size:12.5px;color:var(--muted)}.fx1-ld span i{font-style:normal;font-size:11px;min-width:28px}.fx1-ld span b{font-size:13px}',
    '@media (max-width:1100px){.fx1-wrap>.fmt-one{width:100%}}'
  ].join('\n');
  function css() { if (document.getElementById('fmtab-css')) return; var s = document.createElement('style'); s.id = 'fmtab-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ▲▼: positions from before our last game. Saved when the number of games we have played changes. */
  function moves(d, rows) {
    var me = rows.filter(function (r) { return r.mine; })[0], key = 'yagobi.fmtab.prev', P = null;
    try { P = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { P = null; }
    var tag = (d.season || '') + '|' + (d.division || ''), cur = {};
    rows.forEach(function (r) { cur[r.team] = r.pos; });
    if (!P || P.tag !== tag) P = { tag: tag, played: me ? me.played : 0, now: cur, prev: null };
    else if (me && me.played !== P.played) P = { tag: tag, played: me.played, now: cur, prev: P.now };
    else P.now = cur;
    try { localStorage.setItem(key, JSON.stringify(P)); } catch (e) { }
    return P.prev || {};
  }
  function sim(d) { try { var g = typeof Y.getSim === 'function' ? Y.getSim : (typeof window.YG_IN === 'function' ? (window.YG_IN() || {}).getSim : null); return g ? g(d) : null; } catch (e) { return null; } }   // the same cached season sim as 시즌 예측
  function form(f, n) { f = String(f || '').slice(-(n || 5)).split('');   /* fmt-form-v1 (jacob 12-13: last two wins showed as 패): FM's form string is oldest first (newest at the end), like everywhere else */ return '<span class="fm" title="왼쪽이 오래된 경기">' + f.map(function (c) { return '<b class="' + c + '">' + (c === 'W' ? '승' : c === 'D' ? '무' : '패') + '</b>'; }).join('') + '</span>'; }

  function league(d, o) {
    var rows = (d.table || []).map(function (r) { var o = {}; for (var k in r) o[k] = r[k]; o.zone = r.zone || ''; return o; }).sort(function (a, b) { return a.pos - b.pos; });
    if (!rows.length) return '';
    var prev = moves(d, rows), S = sim(d), likely = {};
    (S || []).forEach(function (r) { likely[r.team] = r.likely; });
    var hasSim = !!S, me = rows.filter(function (r) { return r.mine; })[0];
    var show = rows;
    if (o.around && me) {
      var keep = {}; rows.forEach(function (r, i) { if (i < 1 || Math.abs(r.pos - me.pos) <= o.around || (r.pos < me.pos && ((rows[i + 1] && rows[i + 1].zone !== r.zone) || (rows[i - 1] && rows[i - 1].zone !== r.zone)))) keep[r.pos] = 1; });
      show = rows.filter(function (r) { return keep[r.pos]; });
    }
    var cols = 11 + (hasSim ? 1 : 0) + 1, last = 0;
    var h = '<table class="fmt fmt-lg"><thead><tr><th></th><th class="l">순위</th><th class="l">팀</th><th>경기</th><th>승</th><th>무</th><th>패</th><th>득점</th><th>실점</th><th>득실</th><th>승점</th><th class="l">최근 5</th>' + (hasSim ? '<th title="야고비 시즌 전망(1만 번 시뮬레이션)에서 가장 많이 나온 최종 순위">예상</th>' : '') + '</tr></thead><tbody>';
    show.forEach(function (r, i) {
      if (last && r.pos > last + 1) h += '<tr class="gap"><td colspan="' + cols + '">· · ·</td></tr>';
      last = r.pos;
      var nx = rows[rows.indexOf(r) + 1], cut = nx && nx.zone !== r.zone;
      var was = prev[r.team], mv = was && was !== r.pos ? (was > r.pos ? '<em class="up" title="' + was + '위에서">▲</em>' : '<em class="dn" title="' + was + '위에서">▼</em>') : '';
      var lk = likely[r.team], gd = r.gd != null ? r.gd : (r.gf - r.ga);
      h += '<tr class="' + (r.mine ? 'me ' : '') + (cut ? 'cut' : '') + '"><td class="z">' + (ZC[r.zone] ? '<i style="background:' + ZC[r.zone] + '" title="' + esc(ZN[r.zone] || '') + '"></i>' : '') + '</td>' +
        '<td class="ps">' + r.pos + mv + '</td><td class="l tm">' + cr(r.logo, r.team) + esc(r.team) + '</td><td>' + r.played + '</td><td>' + r.won + '</td><td>' + r.drawn + '</td><td>' + r.lost + '</td><td>' + r.gf + '</td><td>' + r.ga + '</td><td>' + (gd > 0 ? '+' : '') + gd + '</td><td class="pt">' + r.points + '</td>' +
        '<td class="l">' + form(r.form) + '</td>' + (hasSim ? '<td class="pj">' + (lk ? (lk === r.pos ? lk + '위' : '<b>' + lk + '위</b>') : '–') + '</td>' : '') + '</tr>';
    });
    h += '</tbody></table>';
    // legend + one-line gap summary (points only, no forecast maths here)
    var zs = []; rows.forEach(function (r) { if (r.zone && zs.indexOf(r.zone) < 0) zs.push(r.zone); });
    var gapTx = '';
    if (me) {
      var better = null, worse = null;
      for (var i = me.pos - 2; i >= 0; i--) if (rows[i].zone !== me.zone && ORDER.indexOf(rows[i].zone) < ORDER.indexOf(me.zone || '')) { better = rows[i]; break; }
      for (var j = me.pos; j < rows.length; j++) if (rows[j].zone !== me.zone) { worse = rows[j]; break; }
      var a = [];
      if (better) a.push((ZN[better.zone] ? ZN[better.zone] + '권' : better.pos + '위') + '까지 승점 <b>' + Math.max(0, better.points - me.points) + '</b>');
      else if (me.pos > 1) a.push('1위와 승점 <b>' + (rows[0].points - me.points) + '</b> 차');
      if (worse) a.push(worse.pos + '위와 <b>' + (me.points - worse.points > 0 ? '+' : '') + (me.points - worse.points) + '</b>');
      if (likely[me.team]) a.push('예상 최종 <b>' + likely[me.team] + '위</b>');
      gapTx = a.join(' · ');
    }
    h += '<div class="fmt-n">' + zs.map(function (z) { return '<span><i style="background:' + ZC[z] + '"></i>' + esc(ZN[z]) + '</span>'; }).join('') + (gapTx ? '<span class="r">우리 · ' + gapTx + '</span>' : '') + '</div>';
    return h;
  }

  function yrs(c) { var m = /^(\d{4})-(\d{2})/.exec(String(c || '')); return m ? m[1] + '.' + m[2] : '–'; }
  function soon(c, d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(c || '')), g = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(d.gameDate || '')); if (!m || !g) return false; return (new Date(+m[1], +m[2] - 1, +m[3]) - new Date(+g[1], +g[2] - 1, +g[3])) / 864e5 < 365; }
  function rt(v) { return v ? '<span class="rt ' + (v >= 7.5 ? 'h' : v >= 7 ? 'g' : '') + '">' + v.toFixed(2) + '</span>' : '–'; }
  function value(p) { return p.valueMin && p.valueMax ? (p.valueMin === p.valueMax ? p.valueMin : p.valueMin + ' – ' + p.valueMax) : (p.valueMin || p.valueMax || '–'); }
  function squad(d) {
    var ps = (d.squad || []).slice(); if (!ps.length) return '';
    var cm = (window.YG && window.YG.capaView) ? window.YG.capaView(d) : 0, cc = function (v) { var c = v == null ? '' : v >= 160 ? 'c5' : v >= 140 ? 'c4' : v >= 120 ? 'c3' : v >= 100 ? 'c2' : 'c1'; return '<td>' + (v == null ? '–' : '<span class="capa ' + c + '">' + v + '</span>') + '</td>'; };   // capa-scout-v1: 🧪 CA/PA 보기 (기본 꺼짐)
    ps.sort(function (a, b) { return (Y.fmRank642 ? Y.fmRank642(a.pos || a.poss) - Y.fmRank642(b.pos || b.poss) : a.line - b.line) || ((a.number || 99) - (b.number || 99)); });
    var h = ((window.YG && window.YG.capaSeg && window.YG.capaSeg(d)) || '').replace('class="seg sq-capav"', 'class="seg sq-capav fmt-capav"') + '<table class="fmt fmt-sq"><thead><tr><th class="l">위치</th><th class="l">이름</th><th>나이</th><th class="ap" title="FM처럼 선발 (교체로 나온 경기)">출전</th><th>골</th><th>도움</th><th>평균 평점</th>' + (cm ? '<th title="게임 속 숨은 현재 능력 (실험) · 설정에서 켠 동안만">CA</th>' + (cm >= 2 ? '<th title="게임 속 숨은 잠재 능력 (실험) · 설정에서 켠 동안만">PA</th>' : '') : '') + '<th>가치</th><th>계약 만료</th><th class="l">알림</th></tr></thead><tbody>';
    ps.forEach(function (p) {
      var note = [];
      if (p.injured) note.push('<span class="dn">부상</span>');
      if (soon(p.contract, d)) note.push('<span class="dn">계약 1년 이내</span>');
      if (p.apps && p.minutes / Math.max(1, p.apps) < 30) note.push('<span>교체 위주</span>');
      h += '<tr><td class="l" style="color:var(--faint);font-weight:700;font-size:11px">' + esc(fmtPos642(p.pos) || '') + '</td><td class="l tm">' + esc(p.name) + '</td><td>' + (p.age || '–') + '</td><td class="ap">' + (function () { var a0 = +p.apps || 0, st = p.starts != null ? Math.min(+p.starts || 0, a0) : a0, sb = a0 - st; return '<b>' + st + '</b><i>' + (sb > 0 ? '(' + sb + ')' : '') + '</i>'; })() + '</td><td>' + (p.goals || 0) + '</td><td>' + (p.assists || 0) + '</td><td>' + rt(p.apps ? p.rating : 0) + '</td>' + (cm ? cc(p.ca) + (cm >= 2 ? cc(p.pa) : '') : '') + '<td>' + esc(value(p)) + '</td><td style="' + (soon(p.contract, d) ? 'color:var(--bad);font-weight:700' : 'color:var(--muted)') + '">' + yrs(p.contract) + '</td><td class="l" style="font-size:11px">' + note.join(' · ') + '</td></tr>';
    });
    return h + '</tbody></table>';
  }

  // small crest from the user's FM logo pack (/img/club/<id>); no logo → first letter badge. Opponents are looked up in the table.
  function cr(id, name) { return '<span class="fcr"><i>' + esc(String(name || '?').charAt(0)) + '</i>' + (id != null ? '<img src="/img/club/' + encodeURIComponent(id) + '" alt="" loading="lazy" onerror="this.remove()">' : '') + '</span>'; }
  function logoOf(d, team) { var r = (d.table || []).filter(function (x) { return x.team === team; })[0]; return r && r.logo != null ? r.logo : null; }
  function md(s) { var m = /^\d{4}-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? +m[1] + '.' + (+m[2]) : '';   /* cons-date-v1 */ }
  // kick-off chance from the ONE model in app.js (YG.winRates/winAt); league games only, like the 경기 중 %
  function odds(d, f) {
    try {
      if (typeof Y.fxOdds === 'function') return Y.fxOdds(d, f);
      if (typeof Y.matchOdds === 'function' && typeof Y.strengths === 'function') { var us0 = typeof Y.myTeamName === 'function' ? Y.myTeamName(d) : d.club, o0 = us0 && f.opp ? Y.matchOdds(Y.strengths(d) || { map: {} }, us0, f.opp, !!f.home) : null; if (o0) return { win: o0.win, draw: o0.draw, loss: o0.loss }; }   // cons-odds-v1 (6.0.1): same pre-match % as 홈 · 신문 · 매치데이
      if (typeof Y.winRates !== 'function' || typeof Y.winAt !== 'function' || f.league === false) return null;
      var us = typeof Y.myTeamName === 'function' ? Y.myTeamName(d) : d.club; if (!us || !f.opp) return null;
      var m = f.home ? { home: us, away: f.opp } : { home: f.opp, away: us }, a = Y.winAt(Y.winRates(d, m, !!f.home), 0, 0, 0, 0, 0, null, null);
      return { win: a[0], draw: a[1], loss: a[2] };
    } catch (e) { return null; }
  }
  // fx-one-v1 (jacob 12-10 시안 C 'FM 일정표+', 6.0.1): 매치센터 › 일정 · 리포트 gets one table like FM's schedule: the last 3 results then the
  //   coming games, grouped by month, opponent's league place beside the name, days between games (≤3 days flagged). Numbers from d.recent / d.next / d.table only.
  function rankOf(d, team) { var r = (d.table || []).filter(function (x) { return x.team === team; })[0]; return r ? r.pos : null; }
  function dnum(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5 : null; }
  function fxOne(d, o) {
    var past = (d.recent || []).slice(0, 3).reverse(), nx = (d.next || []).slice(0, o.limit || 6); if (!past.length && !nx.length) return '';
    var today = dnum(d.gameDate), prev = null, mon = '', h = '<table class="fmt fmt-fx fmt-one"><thead><tr><th class="l">날짜</th><th class="l">대회</th><th class="l">상대</th><th class="l">장소</th><th class="l">결과 · 남은 날</th><th class="l">메모</th></tr></thead><tbody>';
    var monRow = function (s) { var m = /^\d{4}-(\d{2})/.exec(String(s || '')), k = m ? +m[1] + '월' : ''; if (k && k !== mon) { mon = k; h += '<tr class="fx-mon"><td class="l" colspan="6">' + k + '</td></tr>'; } };
    var rk = function (t) { var r = rankOf(d, t); return r ? '<span class="fx-rk">' + r + '위</span>' : ''; };
    past.forEach(function (g) { monRow(g.date); prev = dnum(g.date); var c = g.res === 'W' ? 'var(--win)' : g.res === 'L' ? 'var(--loss)' : 'var(--draw)';
      h += '<tr class="fx-past"><td class="l" style="color:var(--muted)">' + md(g.date) + '</td><td class="l" style="color:var(--muted)">' + esc(g.comp || '') + '</td><td class="l tm">' + cr(g.logo != null ? g.logo : logoOf(d, g.opp), g.opp) + esc(g.opp) + (g.league !== false ? rk(g.opp) : '') + '</td><td class="l"><span class="fx-ha' + (g.home ? ' h' : '') + '">' + (g.home ? '홈' : '원정') + '</span></td><td class="rs l"><b class="rsb ' + g.res + '" style="background:' + c + '"><i>' + (g.res === 'W' ? '승' : g.res === 'L' ? '패' : '무') + '</i>' + g.gf + '-' + g.ga + '</b></td><td class="l"></td></tr>'; });   // fx-wide-v1: no '지난 경기' filler
    nx.forEach(function (f, i) { monRow(f.date); var t = dnum(f.date), gap = prev != null && t != null ? t - prev : null, dd = today != null && t != null ? t - today : null, mt = (f.meetings || [])[0];
      var when = dd != null ? (dd <= 0 ? '오늘' : 'D-' + dd) : '';   /* fx-dn-v1 (screens-up ②): every coming game counts from today; the gap to the game before was 'N일 뒤' in the same column and read as days from today */   // a short gap still shows in 메모 as '⚠ N일 만에 또 경기'
      var memo = [mt ? '지난 맞대결 <b class="' + (mt.res === 'W' ? 'up' : mt.res === 'L' ? 'dn' : '') + '">' + mt.gf + '-' + mt.ga + '</b> ' + md(mt.date) : '', gap != null && gap <= 3 && i > 0 ? '<span class="fx-tight">⚠ ' + gap + '일 만에 또 경기</span>' : ''].filter(Boolean).join(' · ');
      h += '<tr' + (i === 0 ? ' class="fx-next"' : '') + '><td class="l"' + (i ? ' style="color:var(--muted)"' : '') + '>' + md(f.date) + '</td><td class="l" style="color:var(--muted)">' + esc(f.comp || '') + '</td><td class="l tm">' + cr(logoOf(d, f.opp), f.opp) + esc(f.opp) + (f.league !== false ? rk(f.opp) : '') + '</td><td class="l"><span class="fx-ha' + (f.home ? ' h' : '') + '">' + (f.home ? '홈' : '원정') + '</span></td><td class="l"><span class="fx-when">' + when + '</span></td><td class="l" style="font-size:12px">' + (memo || '<span style="color:var(--faint)">–</span>') + '</td></tr>'; prev = t; });
    h += '</tbody></table>';
    var side = ''; try { side = fxSide(d, nx); } catch (e) { side = ''; }
    return side ? '<div class="fx1-wrap">' + h + side + '</div>' : h;
  }
  // fx-wide-v1 (jacob 12-10 '가로줄이고 한눈에 … 빈자리에 다른 정보', '최소 50퍼는 줄일 수 있을 듯'): the table keeps only the width it needs and
  //   the freed right half shows what helps read the run: our place, the last five, the next three opponents' places and the squad's leaders.
  function fxSide(d, nx) {
    var us = typeof Y.myTeamName === 'function' ? Y.myTeamName(d) : d.club, T = d.table || [], me = T.filter(function (x) { return x.team === us; })[0], box = [];
    var pts = function (r) { return r && (r.pts != null ? r.pts : r.points); };
    if (me && me.pos) {
      var up = T.filter(function (x) { return x.pos === me.pos - 1; })[0], dn = T.filter(function (x) { return x.pos === me.pos + 1; })[0], gap = [];
      if (up && pts(up) != null && pts(me) != null) gap.push('위 팀과 ' + (pts(up) - pts(me)) + '점');
      if (dn && pts(dn) != null && pts(me) != null) gap.push('아래와 ' + (pts(me) - pts(dn)) + '점');
      box.push('<div class="fx1-b"><small>리그 순위</small><b class="big">' + me.pos + '위</b>' + (pts(me) != null ? '<span>' + pts(me) + '점</span>' : '') + (gap.length ? '<em>' + gap.join(' · ') + '</em>' : '') + '</div>');
    }
    var r5 = (d.recent || []).slice(0, 5).reverse();
    if (r5.length) {
      var w = r5.filter(function (g) { return g.res === 'W'; }).length, dr = r5.filter(function (g) { return g.res === 'D'; }).length, gf = 0, ga = 0; r5.forEach(function (g) { gf += +g.gf || 0; ga += +g.ga || 0; });
      box.push('<div class="fx1-b"><small>최근 ' + r5.length + '경기</small><span class="fx1-run">' + r5.map(function (g) { return '<i class="' + g.res + '" title="' + esc(md(g.date) + ' ' + g.opp + ' ' + g.gf + '-' + g.ga) + '">' + (g.res === 'W' ? '승' : g.res === 'L' ? '패' : '무') + '</i>'; }).join('') + '</span><em>' + w + '승 ' + dr + '무 ' + (r5.length - w - dr) + '패 · 득실 ' + gf + '-' + ga + '</em></div>');
    }
    var n3 = (nx || []).slice(0, 3).map(function (f) { return f.league !== false ? rankOf(d, f.opp) : null; }).filter(function (x) { return x; });
    if (n3.length) { var avg = n3.reduce(function (a, b) { return a + b; }, 0) / n3.length, n = T.length || 24, lvl = avg <= n / 3 ? '어려운 편' : avg <= n * 2 / 3 ? '보통' : '해볼 만한 편';
      box.push('<div class="fx1-b"><small>다음 ' + n3.length + '경기 상대</small><b>' + n3.map(function (x) { return x + '위'; }).join(' · ') + '</b><em>평균 ' + Math.round(avg) + '위 · ' + lvl + '</em></div>'); }
    // fx-side-one-v1 (screens-up ②): the squad leaders box (득점 · 도움 · 평점 1위) left the 일정 side: 홈 and 선수단 already show it, and it says nothing about the games ahead
    return box.length ? '<aside class="fx1-side">' + box.join('') + '</aside>' : '';
  }
  function fixtures(d, o) {
    if (o.one) return fxOne(d, o);
    var lim = o.limit || 8, nx = (d.next || []).slice(0, lim), rc = (d.recent || []).slice(0, lim), h = '';
    if (nx.length) {
      var anyOdds = nx.some(function (f) { return !!odds(d, f); });
      h += '<div class="fmt-h">다가오는 경기</div><table class="fmt fmt-fx"><thead><tr><th class="l">날짜</th><th class="l">대회</th><th class="l">상대</th><th class="l">장소</th>' + (anyOdds ? '<th title="야고비 계산기">이길 확률</th>' : '') + '<th class="l">지난 맞대결</th></tr></thead><tbody>' +
        nx.map(function (f) {
          var q = odds(d, f), mt = (f.meetings || [])[0];
          return '<tr><td class="l" style="color:var(--muted)">' + md(f.date) + '</td><td class="l" style="color:var(--muted)">' + esc(f.comp || '') + '</td><td class="l tm">' + cr(logoOf(d, f.opp), f.opp) + esc(f.opp) + '</td><td class="l">' + (f.home ? '홈' : '원정') + '</td>' + (anyOdds ? '<td>' + (q && q.win != null ? Math.round(q.win * 100) + '%' : '–') + '</td>' : '') + '<td class="l">' + (mt ? '<b class="' + (mt.res === 'W' ? 'up' : mt.res === 'L' ? 'dn' : '') + '">' + mt.gf + '-' + mt.ga + '</b> <span style="color:var(--faint)">' + md(mt.date) + ' ' + (mt.home ? '홈' : '원정') + '</span>' : '<span style="color:var(--faint)">–</span>') + '</td></tr>';
        }).join('') + '</tbody></table>';
    }
    if (rc.length) {
      h += '<div class="fmt-h">지난 결과</div><table class="fmt fmt-rs"><thead><tr><th class="l">날짜</th><th class="l">대회</th><th class="l">상대</th><th class="l">장소</th><th class="l">결과</th></tr></thead><tbody>' +
        rc.map(function (g) { var c = g.res === 'W' ? 'var(--win)' : g.res === 'L' ? 'var(--loss)' : 'var(--draw)'; return '<tr><td class="l" style="color:var(--muted)">' + md(g.date) + '</td><td class="l" style="color:var(--muted)">' + esc(g.comp || '') + '</td><td class="l tm">' + cr(logoOf(d, g.opp), g.opp) + esc(g.opp) + '</td><td class="l">' + (g.home ? '홈' : '원정') + '</td><td class="rs l"><b class="rsb ' + g.res + '" style="background:' + c + '"><i>' + (g.res === 'W' ? '승' : g.res === 'L' ? '패' : '무') + '</i>' + g.gf + '-' + g.ga + '</b></td></tr>'; }).join('') + '</tbody></table>';
    }
    return h;
  }

  function table(kind, d, opts) {
    if (!on() || !d) return '';
    css();
    try { return kind === 'league' ? league(d, opts || {}) : kind === 'squad' ? squad(d) : kind === 'fixtures' ? fixtures(d, opts || {}) : ''; }
    catch (e) { try { console.warn('fmtab', e); } catch (x) { } return ''; }
  }
  Y.mods = Y.mods || {};
  Y.mods.fmtab = { table: table };
})();
