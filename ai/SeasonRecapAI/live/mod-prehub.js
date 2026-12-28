/* 야고비 6.0.1 · pre-hub-v1 (jacob 12-10 시안 '경기 전 프리뷰'): 다음 경기 › 배치: 프리뷰 허브.
   Loaded only when that layout is picked (app.js preApply). app.js already drew the hub's frame with the existing cards (예상 선발 pitch,
   상대 분석, 이 경기에 걸린 것, 경기 전 확인); this fills the three new pieces from data the page already has:
   hero (crests from the user's own FM logo folder, place · points · form, D-day, chips), 팀 비교 radar (league table only) and 득점 비교.
   No win-% block (jacob doesn't use it), no new calculator, no brand words, no opponent player data (FM doesn't show it before the game). */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y)return;
var esc = Y.esc || function(s){return String(s == null ? '':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});};
var CSS =[
'.pre-hub{display:flex;flex-direction:column;gap:14px}',
'.ph-hero{position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:center;gap:20px;padding:20px 26px 16px;border-radius:14px;border:1px solid var(--line);overflow:hidden;background:linear-gradient(100deg,color-mix(in srgb,var(--phc,var(--uic9_8_1, #2d4a8a)) 34%,var(--panel)) 0%,var(--panel) 46%,var(--panel) 54%,color-mix(in srgb,var(--uin16,#3b4558) 26%,var(--panel)) 100%)}',
'.ph-tm{display:flex;align-items:center;gap:16px;min-width:0}.ph-tm.a{flex-direction:row-reverse;text-align:right}',
'.ph-cr{flex:none;width:84px;height:84px;display:grid;place-items:center}.ph-cr img{width:84px;height:84px;object-fit:contain}.ph-cr i{width:76px;height:76px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:30px;font-weight:900;background:var(--soft);color:var(--ink)}',
'.ph-nm{min-width:0}.ph-nm b{display:block;font-size:27px;font-weight:900;line-height:1.15;word-break:keep-all}.ph-nm span{display:block;margin-top:4px;font-size:13px;color:var(--muted)}.ph-nm span em{font-style:normal;color:var(--ink);font-weight:800}',
'.ph-fm{display:flex;gap:4px;margin-top:8px}.ph-tm.a .ph-fm{justify-content:flex-end}.ph-fm i{width:21px;height:21px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:800;color:#fff;background:var(--uin22, #6b7280)}.ph-fm i.w{background:var(--uic5_13_2, #16a34a)}.ph-fm i.l{background:var(--uic1_12_2, #dc2626)}',
'.ph-ctr{text-align:center}.ph-vs{font-size:15px;font-weight:900;letter-spacing:.2em;color:var(--faint)}.ph-dd{font-size:44px;font-weight:900;line-height:1.05;font-variant-numeric:tabular-nums}.ph-ctr small{display:block;font-size:12px;color:var(--muted);margin-top:2px}',
'.ph-chips{grid-column:1/-1;display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:4px}.ph-chips span{font-size:12px;padding:4px 11px;border-radius:999px;border:1px solid var(--line);background:color-mix(in srgb,var(--panel) 70%,transparent);color:var(--muted)}.ph-chips span b{color:var(--ink)}',
'.ph-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr) minmax(0,1.1fr);gap:14px;align-items:start}',
'.ph-mid,.ph-side{display:flex;flex-direction:column;gap:14px;min-width:0}.ph-side>.card,.ph-mid>.card,.ph-grid>.card{margin:0!important}',
'.ph-grid .card>h4{display:flex;align-items:baseline;gap:8px;margin:0 0 10px;font-size:14px}.ph-grid .card>h4 small{font-size:12px;min-width:0;font-weight:600;color:var(--faint)}',
'.ph-rd{display:grid;grid-template-columns:minmax(0,1fr) 150px;gap:12px;align-items:center}.ph-rd svg{width:100%;height:auto;max-height:280px}',
'.ph-rd svg text{font-size:11.5px;fill:var(--muted)}.ph-rl{display:flex;flex-direction:column;gap:5px;font-size:12px}.ph-rl div{display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:baseline;border-bottom:1px solid var(--line);padding-bottom:4px}.ph-rl span{color:var(--muted)}.ph-rl b{color:var(--phc2,var(--uic9_13_1, #5b8def))}.ph-rl em{font-style:normal;color:var(--muted);font-weight:700}',
'.ph-key{display:flex;gap:14px;font-size:12px;color:var(--muted);margin-top:6px}.ph-key i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px;vertical-align:-1px}',
'.ph-scr{display:flex;flex-direction:column;gap:8px}.ph-sp{display:grid;grid-template-columns:22px minmax(0,1fr) auto;gap:10px;align-items:center;padding:8px 10px;border-radius:10px;background:var(--soft);cursor:pointer}',
    '.ph-sp>i{font-style:normal;font-weight:900;color:var(--faint);text-align:center}.ph-sp b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ph-sp small{font-size:12px;color:var(--muted)}.ph-sp u{display:block;height:5px;margin-top:5px;border-radius:3px;background:var(--line);text-decoration:none;overflow:hidden}.ph-sp u s{display:block;height:100%;background:var(--phc2,var(--uic9_13_1, #5b8def))}',
    '.ph-sp>em{font-style:normal;font-size:22px;font-weight:900}.ph-sp>em small{font-size:11px;font-weight:700;margin-left:2px}',
    '.ph-op{margin-top:2px;padding:9px 12px;border-radius:10px;border:1px dashed var(--line);font-size:13px;color:var(--muted)}.ph-op b{color:var(--ink)}',
    '@media (max-width:1400px){.ph-grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.ph-side{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(420px,1fr))}}',
    '@media (max-width:900px){.ph-grid{grid-template-columns:minmax(0,1fr)}.ph-hero{grid-template-columns:1fr;text-align:center}.ph-tm,.ph-tm.a{flex-direction:column;text-align:center}.ph-fm,.ph-tm.a .ph-fm{justify-content:center}.ph-rd{grid-template-columns:1fr}}',
    '.ph-p{height:500px!important}.ph-board .ph-p{height:680px!important}',
    /* 매치데이 프로그램 */
    '.ph-prog .ph-hero{background:linear-gradient(115deg,color-mix(in srgb,var(--phc,var(--uic0_8_1, #8a1d3f)) 70%,#000) 0%,color-mix(in srgb,var(--phc,var(--uic0_8_1, #8a1d3f)) 85%,var(--panel)) 36%,var(--panel) 62%,color-mix(in srgb,var(--uin16,#3b4558) 60%,var(--panel)) 100%);padding:28px 34px 18px}',
    '.ph-prog .ph-hero:before{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(115deg,rgba(255,255,255,.035) 0 2px,transparent 2px 14px)}',
    '.ph-prog .ph-nm b{font-size:32px}.ph-prog .ph-cr,.ph-prog .ph-cr img{width:96px;height:96px}.ph-prog .ph-dd{font-size:58px}',
    '.ph-tag{display:inline-block;margin-bottom:6px;padding:3px 11px;border-radius:4px;font-size:12px;font-weight:900;letter-spacing:.06em;background:var(--uic3_13_2,#f5a623);color:var(--uin9, #2a1405)}',
    '.ph-head{grid-column:1/-1;position:relative;display:flex;align-items:baseline;gap:22px;margin-top:10px;padding-top:12px;border-top:1px solid color-mix(in srgb,var(--ink) 18%,transparent)}.ph-head span{font-size:13px;color:var(--muted);flex:none}.ph-head em{font-style:normal;font-size:24px;font-weight:900;font-family:Georgia,serif;line-height:1.25}.ph-head small{margin-left:auto;font-size:13px;color:var(--muted)}',
    '.ph-prog .ph-l>.ph-story>.card{height:auto}.ph-prog .ph-story .stx-vo{display:none}.ph-prog .ph-mid>.card{margin:0!important}',
    '.ph-prog .ph-grid{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr) minmax(0,1fr)}.ph-story>.card{margin:0!important;height:100%}',
    '.ph-watch .ph-w2{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:10px}.ph-w2>div{min-width:0}.ph-wp{display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:12px;background:var(--soft);margin-bottom:8px;cursor:pointer;min-width:0}.ph-wp>i{flex:none;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:900;font-size:13px;color:#fff;background:var(--phc,var(--uic0_8_1, #8a1d3f))}.ph-wp.op>i{background:var(--uin16,#3b4558)}',
    '.ph-wp>div{min-width:0;flex:1}.ph-wp b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ph-wp small{font-size:12px;color:var(--muted)}.ph-wp>em{flex:none;font-style:normal;font-size:19px;font-weight:900}.ph-w2 h5{margin:0 0 8px;font-size:12px;color:var(--faint)}.ph-wn{font-size:12px;color:var(--muted);padding:8px 2px}.ph-wp.tm{cursor:default}.ph-wp.tm>i{font-size:12px}.ph-wp>em small{font-size:11px;font-weight:700;color:var(--muted);margin-left:1px}',
    /* 작전 보드 */
    '.ph-board.ph-cl .ph-side .oc-sw{display:none}',
    '.ph-board .ph-grid{grid-template-columns:minmax(280px,.8fr) minmax(0,2fr) minmax(280px,.85fr)}.ph-board .ph-hero{padding:16px 24px 12px}.ph-board .ph-nm b{font-size:23px}.ph-board .ph-cr,.ph-board .ph-cr img{width:64px;height:64px}.ph-board .ph-dd{font-size:34px}',
    '.ph-board .ph-xi{display:flex;flex-direction:column}.ph-board .ph-xi>h4{order:-2}.ph-calls{order:-1;display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px}.ph-calls div{padding:9px 12px;border-radius:10px;font-size:13px;line-height:1.45;border:1px solid;background:var(--soft)}.ph-calls .g{border-color:var(--uic3_13_2,#f5a623)}.ph-calls .b{border-color:var(--uic9_13_2,#4c8dff)}.ph-calls h5{margin:0 0 3px;font-size:12px}',
    '@media (max-width:1400px){.ph-prog .ph-grid,.ph-board .ph-grid{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.ph-board .ph-xi{grid-column:1/-1;order:-1}.ph-prog .ph-side{grid-column:1/-1}}',
    'html[data-theme="light"] .ph-prog .ph-hero{background:linear-gradient(115deg,color-mix(in srgb,var(--phc,var(--uic0_8_1, #8a1d3f)) 22%,var(--panel)) 0%,var(--panel) 60%,color-mix(in srgb,var(--uin16,#3b4558) 14%,var(--panel)) 100%)}',
    'html[data-theme="light"] .ph-hero{background:linear-gradient(100deg,color-mix(in srgb,var(--phc,var(--uic9_8_1, #2d4a8a)) 16%,var(--panel)) 0%,var(--panel) 46%,var(--panel) 54%,color-mix(in srgb,var(--uin16,#3b4558) 12%,var(--panel)) 100%)}'
  ].join('\n');
  function css() { if (document.getElementById('prehub-css')) return; var s = document.createElement('style'); s.id = 'prehub-css'; s.textContent = CSS; document.head.appendChild(s); }
  function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, '').replace(/fc$|afc$/, ''); }
  function same(a, b) { var x = norm(a), y = norm(b); return !!x && !!y && (x === y || x.indexOf(y) === 0 || y.indexOf(x) === 0); }
  function dayN(a, b) { var p = function (s) { var m = String(s || '').match(/(\d{4})-(\d{2})-(\d{2})/); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null; }; var x = p(a), y = p(b); return x != null && y != null ? Math.round((y - x) / 864e5) : null; }
  function md(s) { var m = String(s || '').match(/\d{4}-(\d{2})-(\d{2})/); return m ? (+m[1]) + '/' + (+m[2]) : ''; }
  function form(f) { return String(f || '').toUpperCase().replace(/[^WDL]/g, '').slice(-5).split('').map(function (c) { return '<i class="' + (c === 'W' ? 'w' : c === 'L' ? 'l' : 'd') + '">' + (c === 'W' ? '승' : c === 'L' ? '패' : '무') + '</i>'; }).join(''); }
  function formPts(f) { return String(f || '').toUpperCase().replace(/[^WDL]/g, '').slice(-5).split('').reduce(function (a, c) { return a + (c === 'W' ? 3 : c === 'D' ? 1 : 0); }, 0); }
  function crest(id, name) { var src = null; try { src = Y.logoSrc ? Y.logoSrc(id, name) : null; } catch (e) { } var ini = esc(String(name || '?').trim().charAt(0)); return '<span class="ph-cr">' + (src ? '<img src="' + esc(src) + '" alt="" onerror="this.outerHTML=\'<i>' + ini + '</i>\'">' : '<i>' + ini + '</i>') + '</span>'; }

  function hero(d, nx, me, op, lay, root) {
    var dd = dayN(Y.topDate ? Y.topDate(d) : d.gameDate, nx.date), st = d.status || {};
    var mePos = me ? me.pos : st.position, mePts = me ? me.points : st.points, meForm = (st.form || (me && me.form) || '');
    var last = (nx.meetings || []).slice(-1)[0];
    var chips = [(nx.home ? '<b>홈</b> 경기' : '<b>원정</b> 경기'), nx.comp ? esc(nx.comp) : '', nx.date ? esc(md(nx.date)) : '',
      last ? '지난 맞대결 <b>' + (last.res === 'W' ? '승' : last.res === 'L' ? '패' : '무') + ' ' + esc(last.gf) + '-' + esc(last.ga) + '</b> (' + esc(md(last.date)) + (last.home ? ' 홈' : ' 원정') + ')' : '',
      d.leagueObjective ? '이사회 목표 <b>' + esc(typeof d.leagueObjective === 'string' ? d.leagueObjective : (d.leagueObjective.text || d.leagueObjective.label || '')) + '</b>' : ''].filter(function (x) { return x && !/<b><\/b>$/.test(x); });
    var tm = function (side, name, id, pos, pts, f) { return '<div class="ph-tm ' + side + '">' + crest(id, name) + '<div class="ph-nm"><b>' + esc(name) + '</b><span>' + (pos ? '<em>' + esc(pos) + '위</em>' : '') + (pts != null ? ' · 승점 <em>' + esc(pts) + '</em>' : '') + '</span><div class="ph-fm">' + form(f) + '</div></div></div>'; };
    var H = tm('h', d.club, me ? me.logo : null, mePos, mePts, meForm), A = tm('a', nx.opp, nx.logo != null ? nx.logo : op ? op.logo : null, op ? op.pos : null, op ? op.points : null, op ? op.form : '');
    if (!nx.home) { var t = H; H = A.replace('ph-tm a', 'ph-tm h'); A = t.replace('ph-tm h', 'ph-tm a'); }
    var stx = root && root.querySelector('.stx-dir'), stT = stx ? stx.textContent : '', tag = '', head = '';
    if (lay === 'prog') { tag = (stx && [].some.call(stx.querySelectorAll('.stx-tag'), function (t) { return /^(라이벌|더비)$/.test(t.textContent.trim()); })) ? '라이벌전 · DERBY DAY' : 'MATCH DAY';   /* ph-derby-v1 (PC 197: DERBY DAY vs 사수올로): only a 라이벌 story item, not the word anywhere */ var vo = stx ? stx.querySelectorAll('.stx-vo > div') : []; var tx = function (el) { var c = el.cloneNode(true), e = c.querySelector('em'); if (e) e.remove(); return c.textContent.trim(); };
      if (vo.length) head = '<div class="ph-head"><span>내일 신문 1면</span><em>"' + esc(tx(vo[0])) + '"</em>' + (vo[1] ? '<small>🎙 비서 · ' + esc(tx(vo[1])) + '</small>' : '') + '</div>'; }
    return H + '<div class="ph-ctr">' + (tag ? '<span class="ph-tag">' + tag + '</span>' : '') + '<div class="ph-vs">VS</div><div class="ph-dd">' + (dd === 0 ? '오늘' : dd > 0 ? 'D-' + dd : '—') + '</div><small>' + (dd === 0 ? '킥오프 전' : dd > 0 ? '경기까지 ' + dd + '일' : '') + '</small></div>' + A + '<div class="ph-chips">' + chips.map(function (c) { return '<span>' + c + '</span>'; }).join('') + '</div>' + head;
  }

  var AX = [['경기당 득점', function (r) { return r.gf / r.played; }, 2], ['적게 실점', function (r) { return -r.ga / r.played; }, 2], ['경기당 승점', function (r) { return r.points / r.played; }, 2],
    ['최근 5경기', function (r) { return formPts(r.form); }, 0], ['득실차', function (r) { return r.gd; }, 0], ['승률', function (r) { return r.won / r.played; }, 0]];
  function radar(d, me, op, T) {
    if (!me || !op) return '<h4>팀 비교<small>리그 순위표가 있을 때 그려요</small></h4>';
    var ok = T.filter(function (r) { return r && r.played > 0; }); if (ok.length < 4) return '';
    var V = AX.map(function (a) { var vals = ok.map(a[1]), lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals), f = function (r) { return hi > lo ? (a[1](r) - lo) / (hi - lo) : .5; }; return [.15 + .85 * f(me), .15 + .85 * f(op)]; });
    var cx = 150, cy = 128, R = 92, n = AX.length, pt = function (i, v) { var t = -Math.PI / 2 + i * 2 * Math.PI / n; return [cx + Math.cos(t) * R * v, cy + Math.sin(t) * R * v]; };
    var poly = function (k) { return V.map(function (v, i) { return pt(i, v[k]).map(function (x) { return x.toFixed(1); }).join(','); }).join(' '); };
    var g = ''; [.25, .5, .75, 1].forEach(function (s) { g += '<polygon points="' + AX.map(function (a, i) { return pt(i, s).join(','); }).join(' ') + '" style="fill:none;stroke:var(--line);stroke-width:1"/>'; });
    AX.forEach(function (a, i) { var p = pt(i, 1), q = pt(i, 1.2); g += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '" style="stroke:var(--line)"/><text x="' + q[0].toFixed(1) + '" y="' + (q[1] + 4).toFixed(1) + '" text-anchor="' + (Math.abs(q[0] - cx) < 8 ? 'middle' : q[0] > cx ? 'start' : 'end') + '">' + a[0] + '</text>'; });
    var svg = '<svg viewBox="-24 0 348 256" role="img" aria-label="팀 비교">' + g + '<polygon points="' + poly(1) + '" style="fill:rgba(var(--uin35r, 207, 214, 224), .16);stroke:var(--muted);stroke-width:2;stroke-dasharray:5 3"/><polygon points="' + poly(0) + '" style="fill:color-mix(in srgb,var(--phc2,var(--uic9_13_1, #5b8def)) 30%,transparent);stroke:var(--phc2,var(--uic9_13_1, #5b8def));stroke-width:2.6"/></svg>';
    var fmt = function (a, r) { var v = a[1](r); if (a[0] === '적게 실점') return (-v).toFixed(2); if (a[0] === '승률') return Math.round(v * 100) + '%'; if (a[0] === '득실차') return (v > 0 ? '+' : '') + v; if (a[0] === '최근 5경기') return v + '점'; return v.toFixed(a[2]); };
    var L = AX.map(function (a) { return '<div><span>' + (a[0] === '적게 실점' ? '경기당 실점' : a[0]) + '</span><b>' + fmt(a, me) + '</b><em>' + fmt(a, op) + '</em></div>'; }).join('');
    return '<h4>팀 비교<small>리그 ' + ok.length + '팀 안에서 위치 · 바깥일수록 좋아요</small></h4><div class="ph-rd">' + svg + '<div class="ph-rl">' + L + '</div></div><div class="ph-key"><span><i style="background:var(--phc2,var(--uic9_13_1, #5b8def))"></i>' + esc(d.club) + '</span><span><i style="background:var(--muted)"></i>' + esc(op.team) + '</span></div>';
  }

  function scorers(d, op, T) {
    var S = (d.squad || []).filter(function (p) { return p && (+p.goals || 0) > 0; }).sort(function (a, b) { return (b.goals - a.goals) || ((b.assists || 0) - (a.assists || 0)); }).slice(0, 3);
    if (!S.length) return '';
    var top = +S[0].goals || 1;
    var h = '<h4>득점 비교<small>우리 득점 TOP ' + S.length + ' · 이번 시즌</small></h4><div class="ph-scr">' + S.map(function (p, i) { var g = +p.goals || 0, ap = +p.apps || 0; return '<div class="ph-sp" data-pid="' + esc(p.name) + '"><i>' + (i + 1) + '</i><div><b>' + esc(p.name) + '</b><small>' + esc(fmtPos642(p.pos) || '') + ' · ' + ap + '경기 · 도움 ' + (+p.assists || 0) + (ap ? ' · 경기당 ' + (g / ap).toFixed(2) + '골' : '') + '</small><u><s style="width:' + Math.round(g / top * 100) + '%"></s></u></div><em>' + g + '<small>골</small></em></div>'; }).join('') + '</div>';
    if (op && op.played) { var rk = T.slice().sort(function (a, b) { return b.gf - a.gf; }).indexOf(op) + 1; h += '<div class="ph-op">' + esc(op.team) + ' 팀 득점 <b>' + op.gf + '골</b> (경기당 ' + (op.gf / op.played).toFixed(2) + ' · 리그 ' + rk + '위) · 상대 선수 기록은 FM이 경기 전에 보여 주지 않아요</div>'; }
    return h;
  }

  function watch(d, h, op) {
    var sq = (d.squad || []).filter(function (p) { return p && +p.rating > 0 && (+p.apps || 0) >= 5; }).sort(function (a, b) { return b.rating - a.rating; }).slice(0, 3);
    var ini = function (n) { var w = String(n || '').trim().split(/\s+/); return esc(((w[0] || '').charAt(0) + (w.length > 1 ? w[w.length - 1].charAt(0) : '')).toUpperCase()); };
    var us = sq.map(function (p) { return '<div class="ph-wp" data-pid="' + esc(p.name) + '"><i>' + ini(p.name) + '</i><div><b>' + esc(p.name) + '</b><small>' + esc(fmtPos642(p.pos) || '') + ' · ' + (+p.goals || 0) + '골 ' + (+p.assists || 0) + '도움</small></div><em>' + (+p.rating).toFixed(1) + '</em></div>'; }).join('');
    var om = h.querySelectorAll('.gmd-opp .oc-men span'), them = [].map.call(om, function (sp) { var b = sp.querySelector('b'), r = sp.querySelector('i'), n = b ? b.textContent : ''; return '<div class="ph-wp op"><i>' + ini(n) + '</i><div><b>' + esc(n) + '</b><small>주의할 선수</small></div><em>' + esc(r ? r.textContent : '') + '</em></div>'; }).slice(0, 3).join('');
    // ph-watch-v2 (PC 12-10: right half empty when FM shows no opponent players): the opponent column falls back to the team's own numbers
    var tl = '';
    if (!them && op && +op.played) { var P = +op.played, row = function (ic, b, sm, em) { return '<div class="ph-wp op tm"><i>' + ic + '</i><div><b>' + b + '</b><small>' + sm + '</small></div><em>' + em + '</em></div>'; };
      var fp = formPts(op.form), fn = String(op.form || '').replace(/[^WDLwdl]/g, '').slice(-5).length;
      them = row('위', esc(op.team), '리그 ' + esc(op.pos) + '위 · 승점 ' + esc(op.points), esc(op.pos) + '<small>위</small>')
        + row('득', '경기당 득점', P + '경기 ' + (+op.gf || 0) + '골', ((+op.gf || 0) / P).toFixed(1))
        + row('실', '경기당 실점', P + '경기 ' + (+op.ga || 0) + '실점', ((+op.ga || 0) / P).toFixed(1))
        + (fn ? row('폼', '최근 ' + fn + '경기', '승점 ' + fp + ' / ' + fn * 3, fp) : '');
      tl = '상대는 팀 숫자 (FM이 상대 선수를 아직 안 보여 줘요)'; }
    if (!us && !them) return '';
    return '<h4>오늘 지켜볼 선수<small>우리 시즌 평점 TOP 3 · ' + (tl || '상대 주의할 선수') + '</small></h4><div class="ph-w2"><div><h5>우리</h5>' + (us || '<p class="ph-wn">기록이 쌓이면 보여요</p>') + '</div><div><h5>' + (tl ? '상대 · 팀 숫자' : '상대') + '</h5>' + (them || '<p class="ph-wn">FM이 상대 선수 기록을 보여 줄 때 떠요</p>') + '</div></div>';
  }
  function calls(h) {
    var g = [].map.call(h.querySelectorAll('.gmd-opp .oc-sw .good p'), function (p) { return esc(p.textContent); }), b = [].map.call(h.querySelectorAll('.gmd-opp .oc-sw .bad p'), function (p) { return esc(p.textContent); });
    if (!g.length && !b.length) return '';
    return (g.length ? '<div class="g"><h5>상대 강점 · 막아야 할 것</h5>' + g.join('<br>') + '</div>' : '') + (b.length ? '<div class="b"><h5>상대 약점 · 노릴 곳</h5>' + b.join('<br>') + '</div>' : '');
  }
  function apply(h, d) {
    css(); if (!h || !d) return;
    var opp = h.getAttribute('data-prehub') || '', nx = (d.next || []).filter(function (x) { return x && same(x.opp, opp); })[0] || (d.next || [])[0]; if (!nx) return;
    var T = (d.table || []).filter(Boolean), me = T.filter(function (r) { return r.mine; })[0] || T.filter(function (r) { return same(r.team, d.club); })[0] || null, op = T.filter(function (r) { return same(r.team, nx.opp); })[0] || null;
    if (d.color) { h.style.setProperty('--phc', d.color); h.style.setProperty('--phc2', 'color-mix(in srgb,' + d.color + ' 55%,#8fb4ff)'); }
    var set = function (k, html) { var e = h.querySelector('[data-ph="' + k + '"]'); if (!e) return; if (html) e.innerHTML = html; else e.remove(); };
    var lay = h.getAttribute('data-lay') || 'hub', root = h.closest('.view') || document;
    set('hero', hero(d, nx, me, op, lay, root)); set('radar', radar(d, me, op, T)); set('sc', scorers(d, op, T)); set('watch', watch(d, h, op)); var cl = calls(h); set('calls', cl); h.classList.toggle('ph-cl', !!cl && lay === 'board'); if (cl && lay === 'board') [].forEach.call(h.querySelectorAll('.ph-side .gmd-opp > h4 > small'), function (sm) { sm.textContent = sm.textContent.indexOf('주의할 선수') >= 0 ? '주의할 선수 · 강점·약점은 피치 위' : '강점·약점은 피치 위'; });   // calls-one-v1 (Fable final): 강점·약점 once, on the pitch
    var sl = h.querySelector('[data-ph="story"]'), sx = root.querySelector('.stx-dir'); if (sl) { if (sx) sl.appendChild(sx); else sl.remove(); }
    h.setAttribute('data-ph-done', '1');
  }
  Y.mods = Y.mods || {}; Y.mods.prehub = { apply: apply };
})();
