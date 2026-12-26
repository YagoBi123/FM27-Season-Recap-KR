/* Yagobi 6 — 재미 기능 2탄 Top 3 (mod-tale.js, jacob 12-05 "다넣어줘")
   · ⚑ 오늘의 징크스 · 저주 깨기  (경기 › 경기 리포트, 접힌 카드 + 오늘 홈 놀이터 줄)
   · ✎ 선수 서사                 (선수단 › 스쿼드, 접힌 카드)
   · ▲ 기록 추격전               (기록 › 팀 기록, 접힌 카드)
   Reads only what 야고비 already keeps: the career match log (recordMatches), the season ratings log (perfAll),
   the match-centre records (mcStore), the club ledger (lgAll), squad and fixtures. No hidden values, nothing written to FM.
   Work happens once per FM day (memo on day + last result), never during a match. News goes to the 🔔 알림함 only
   (dev rule 6: 놀이터 소식은 토스트 없이). Store: careerKey 'tale' (세이브 창고 moves it like any other career key). */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y || Y.mods.tale)return;
var esc = Y.esc,num = Y.num || function(n){return String(n);};
  // ── helpers ──────────────────────────────────────────────
  function key(d){return Y.careerKey(d,'tale');}
var STC ={k:'',s:null};
function store(d){var k = key(d);if(STC.k === k && STC.s)return STC.s;var s = Y.loadJson(k,null);if(!s || typeof s !== 'object')s ={};s.jx = s.jx ||{};s.ch = s.ch ||{};s.arc = s.arc ||{};STC.k = k;STC.s = s;return s;}
var REV = 0;
function save(d){REV++;try{Y.saveJson(key(d),store(d));}catch(e){}}
var MEMO ={};
function dkey(d){var r =(d.recent ||[])[0],n =(d.next ||[])[0];return[d.club, d.season, d.gameDate, r ? r.date + r.res + r.gf + r.ga : '', n ? n.date + n.opp : '', (d.squad || []).length, REV].join('|'); }
  function mm(name, fn) { return function (d, x) { if (!d) return ''; var k = dkey(d) + '|' + (x || ''), M = MEMO[name]; if (M && M.k === k) return M.h; var h = fn(d, x); MEMO[name] = { k: k, h: h }; return h; }; }
  function cn(n) { try { return Y.cleanName(n); } catch (e) { return String(n || ''); } }
  function ln(n) { try { return Y.lastName(n); } catch (e) { var p = String(n || '').split(' '); return p[p.length - 1]; } }
  function jo(w, a, b) { try { return Y.jos(w, a, b); } catch (e) { return w + a; } }
  function mlog(d) { try { return (Y.recordMatches(d) || []).filter(function (m) { return m && m.date && (!m.club || m.club === d.club); }); } catch (e) { return []; } }
  function games(d) { try { return (Y.perfAll(d).games || []).slice().reverse(); } catch (e) { return []; } }   // oldest first
  function mcl(d) { try { var J = d.clubJoined || ''; return (Y.mcStore(d).list || []).filter(function (r) { return !(J && r && String(r.date || '').slice(0, 10) < J); }); } catch (e) { return []; } }   // club-join-v1
  function legends(d) { try { return Y.lgAll ? Y.lgAll(d) || [] : []; } catch (e) { return []; } }
  function isFriendly(c) { return (window.YG && YG.isFriendlyComp ? YG.isFriendlyComp(c) : /친선|friendl/i.test(String(c || ''))); }
  function isLeague(m) { return m.league === true || m.lg === true || (m.league !== false && m.lg !== false && /리그|league|division|championship|premier|챔피언십|프리미어/i.test(String(m.comp || '')) && !/컵|cup|코파|코퍼|포칼|쿠프|타사|베커|왕배|황배|copa|coppa|pokal|coupe|ta[cç]a|beker|kupa|puchar|trophy|shield|플레이오프|play-?off/i.test(String(m.comp || ''))); }
  function note(ic, t, s, go) { try { if (Y.onNote) Y.onNote(ic, t, s, go || ''); } catch (e) { } }
  function dt(s) { var p = String(s || '').slice(0, 10).split('-'); return p.length === 3 ? Date.UTC(+p[0], +p[1] - 1, +p[2]) : NaN; }
  function mon(s) { return +String(s || '').slice(5, 7) || 0; }
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function wday(s) { var t = dt(s); return isNaN(t) ? -1 : new Date(t).getUTCDay(); }
  function avg(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : 0; }
  function r1(x) { return (Math.round(x * 10) / 10).toFixed(1); }
  function logo(d, team) { try { return Y.teamLogo ? Y.teamLogo(d, team, 'tz-lg') : ''; } catch (e) { return ''; } }
  function dots(seq) { return '<span class="tz-dots">' + seq.map(function (r) { return '<i class="' + (r === 'W' ? 'w' : r === 'L' ? 'l' : 'd') + '" title="' + (r === 'W' ? '승' : r === 'L' ? '패' : '무') + '"></i>'; }).join('') + '</span>'; }
  function fold(id, cls, sum, body) {
    var open = false; try { open = localStorage.getItem('yagobi.tale.open.' + id) === '1'; } catch (e) { }
    return '<details class="card tz-card ' + cls + '" data-tlfold="' + id + '"' + (open ? ' open' : '') + '><summary>' + sum + '</summary><div class="tz-body">' + body + '</div></details>';
  }

  // ── CSS (once) ───────────────────────────────────────────
  var CSS = [
    '.tz-card{padding:0;margin-top:14px}.tz-card>summary{display:flex;align-items:center;gap:10px;padding:12px 16px;cursor:pointer;list-style:none;min-width:0}.tz-card>summary::-webkit-details-marker{display:none}',
    '.tz-card>summary:after{content:"▾";margin-left:auto;color:var(--faint);font-size:12px;flex:none}.tz-card[open]>summary:after{content:"▴"}.tz-card[open]>summary{border-bottom:1px solid var(--hair)}',
    '.tz-k{flex:none;font-size:11px;font-weight:800;letter-spacing:.06em;color:var(--acc-t,var(--acc));text-transform:uppercase}',
    '.tz-h{font-size:14px;font-weight:800;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.tz-h em{font-style:normal;color:var(--bad)}.tz-h em.g{color:var(--ok)}',
    '.tz-s{color:var(--faint);font-size:12px;white-space:nowrap;flex:none}',
    '.tz-body{padding:12px 16px 14px}.tz-note{margin-top:10px;font-size:12px;color:var(--faint)}',
    '.tz-dots{display:inline-flex;gap:3px;align-items:center;flex:none}.tz-dots i{width:9px;height:9px;border-radius:2px;background:var(--draw,var(--uin23, #6e7787))}.tz-dots i.w{background:var(--win)}.tz-dots i.l{background:var(--loss)}',
    '.tz-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:8px 0;border-top:1px solid var(--hair);font-size:14px}.tz-row:first-child{border-top:0}',
    '.tz-row small{display:block;color:var(--faint);font-size:12px;margin-top:2px}.tz-row b.g{color:var(--ok)}.tz-row b.b{color:var(--bad)}',
    '.tz-cols{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:18px}@media (max-width:1100px){.tz-cols{grid-template-columns:1fr}}',
    '.tz-sub{font-size:12px;font-weight:800;color:var(--muted);margin:0 0 6px}',
    '.tz-paper{margin-top:4px;padding:8px 11px;border-radius:6px;background:var(--uin38, #f2ede2);color:var(--uin8, #16181b)}.tz-paper small{display:block;font:800 11px/1.3 Georgia,"Batang",serif;letter-spacing:.12em;border-bottom:2px solid var(--uin8, #16181b);padding-bottom:3px;margin-bottom:4px}',
    '.tz-paper b{display:block;font-size:15px;font-weight:900;line-height:1.3}.tz-paper span{display:block;font-size:12px;color:var(--uin16, #454545);margin-top:2px}',
    '.tz-lg{width:20px;height:20px;object-fit:contain;flex:none;vertical-align:-5px;margin-right:6px}',
    '.tz-big{display:flex;align-items:baseline;gap:8px;margin:2px 0}.tz-big b{font-size:40px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums}.tz-big span{font-size:14px;color:var(--muted)}',
    '.tz-bar{position:relative;height:9px;border-radius:5px;background:var(--soft);margin:10px 0 5px;overflow:visible}.tz-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:5px;background:linear-gradient(90deg,var(--warn),var(--acc))}',
    '.tz-bar em{position:absolute;top:-4px;bottom:-4px;width:2px;background:var(--ink);right:0}',
    '.tz-lbl{display:flex;justify-content:space-between;gap:10px;font-size:12px;color:var(--faint);font-variant-numeric:tabular-nums}',
    '.tz-gap.far{background:var(--soft);color:var(--muted)}',
    '.tz-tag{display:inline-block;font-size:12px;font-weight:800;padding:1px 7px;border-radius:4px;border:1px solid currentColor;white-space:nowrap}',
    '.tz-tag.up{color:var(--ok)}.tz-tag.dn{color:var(--bad)}.tz-tag.gd{color:var(--warn)}.tz-tag.nt{color:var(--muted)}',
    '.tz-gap{font-size:12px;font-weight:800;padding:2px 7px;border-radius:4px;background:rgba(var(--acc-rgb),.12);color:var(--acc-t,var(--acc));white-space:nowrap;font-variant-numeric:tabular-nums}',
    '.tz-arc{display:flex;gap:12px;align-items:center}.tz-arc .face,.tz-arc .tz-fc{width:48px;height:48px;border-radius:50%;flex:none}.tz-fc{display:grid;place-items:center;background:var(--soft);font-weight:800;color:var(--muted)}',
    '.tz-arc h4{margin:0;font-size:16px;font-weight:800}.tz-arc small{display:block;color:var(--faint);font-size:12px;margin:2px 0 4px}',
    '.tz-spark{height:64px;margin:12px 0 4px;border-bottom:1px solid var(--hair)}.tz-spark svg{display:block;width:100%;height:100%}',
    '.tz-ch{display:grid;grid-template-columns:44px minmax(0,1fr);gap:10px;padding:7px 0;border-top:1px solid var(--hair);font-size:13px;color:var(--muted);line-height:1.45}.tz-ch b{color:var(--ink);font-size:12px}.tz-ch i{font-style:normal;color:var(--warn);font-weight:800}',
    '.tz-pick{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;width:100%;text-align:left;padding:8px 10px;margin-bottom:5px;border-radius:8px;border:1px solid var(--line);background:transparent;color:var(--ink);font-size:13px;align-items:center}',
    '.tz-pick small{display:block;color:var(--faint);font-size:12px;margin-top:1px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tz-pick.on{border-color:var(--acc);background:rgba(var(--acc-rgb),.07)}.tz-pick:hover{border-color:rgba(var(--acc-rgb),.6)}',
    '.tz-empty{color:var(--faint);font-size:13px;padding:4px 0}',
    '.tz-trad{margin-top:14px;padding-top:10px;border-top:1px solid var(--line)}.tz-trad.tz-only{margin-top:0;padding-top:0;border-top:0}.tz-today{margin:0 0 6px;padding:7px 10px;border-radius:8px;background:rgba(var(--acc-rgb),.10);font-size:13px}',
    '.tz-trow{display:grid;grid-template-columns:minmax(120px,170px) minmax(0,1fr) auto;gap:12px;align-items:center;padding:7px 0;border-top:1px solid var(--hair);font-size:14px}.tz-trow.on .tz-tn{color:var(--acc-t,var(--acc))}',
    '.tz-tn{font-weight:700;min-width:0}.tz-tn small{display:block;font-weight:400;color:var(--faint);font-size:12px;margin-top:1px}',
    '.tz-yrs{display:flex;gap:5px;flex-wrap:wrap;min-width:0}.tz-yr{display:inline-block;min-width:50px;text-align:center;padding:2px 5px 3px;border-radius:6px;background:var(--soft);font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums}',
    '.tz-yr b{display:block;font-size:13px;color:var(--ink)}.tz-yr.W{box-shadow:inset 0 -3px 0 var(--win)}.tz-yr.D{box-shadow:inset 0 -3px 0 var(--draw,var(--uin23, #6e7787))}.tz-yr.L{box-shadow:inset 0 -3px 0 var(--loss)}',
    '.tz-yr.now{background:transparent;border:1px dashed var(--acc)}.tz-yr.now b{color:var(--acc-t,var(--acc))}',
    '.tz-st{font-size:12px;font-weight:800;padding:3px 8px;border-radius:6px;white-space:nowrap;background:var(--soft);color:var(--muted)}.tz-st.good{color:var(--ok);background:rgba(var(--uic5_14_2r, 34, 197, 94), .12)}.tz-st.bad{color:var(--bad);background:rgba(var(--uic1_13_2r, 239, 68, 68), .12)}.tz-st.seed{color:var(--ink);font-weight:700}',
    '@container (max-width:560px){.tz-trow{grid-template-columns:1fr auto}.tz-yrs{grid-column:1/-1;grid-row:2}}'
  ].join('');
  function css() { if (document.getElementById('tz-css')) return; var s = document.createElement('style'); s.id = 'tz-css'; s.textContent = CSS; document.head.appendChild(s); }

  // ══ ⚑ 1. 오늘의 징크스 ═══════════════════════════════════
  // A run is the newest results of one kind going back: 'winless' (no W), 'win' (all W), 'unbeaten' (no L), 'loss' (all L).
  function runOf(list) {
    var res = list.map(function (m) { return m.res; }).reverse(), n = { winless: 0, win: 0, unbeaten: 0, loss: 0 }, stop = {};
    res.forEach(function (r) {
      if (!stop.winless) { if (r !== 'W') n.winless++; else stop.winless = 1; }
      if (!stop.win) { if (r === 'W') n.win++; else stop.win = 1; }
      if (!stop.unbeaten) { if (r !== 'L') n.unbeaten++; else stop.unbeaten = 1; }
      if (!stop.loss) { if (r === 'L') n.loss++; else stop.loss = 1; }
    });
    // the strongest story: a long bad run first, then a good one
    if (n.loss >= 3) return { k: 'loss', n: n.loss, bad: 1 };
    if (n.winless >= 3 && n.winless > n.unbeaten - 1) return { k: 'winless', n: n.winless, bad: 1 };
    if (n.win >= 3) return { k: 'win', n: n.win, bad: 0 };
    if (n.unbeaten >= 4) return { k: 'unbeaten', n: n.unbeaten, bad: 0 };
    if (n.winless >= 3) return { k: 'winless', n: n.winless, bad: 1 };
    return null;
  }
  var RUNW = { loss: '연패', winless: '경기 무승', win: '연승', unbeaten: '경기 무패' };
  function runTxt(r) { return r.n + RUNW[r.k]; }
  function jinxList(d, g, base) {
    var L = (base || mlog(d)).filter(function (m) { return !isFriendly(m.comp); }), out = [];
    if (!g || !g.opp) return out;
    var vsAll = L.filter(function (m) { return m.opp === g.opp; }), vsVen = vsAll.filter(function (m) { return !!m.home === !!g.home; });
    var push = function (id, title, list, extra) { var r = runOf(list); if (!r) return; out.push({ id: id, t: title, r: r, seq: list.slice(-Math.min(8, Math.max(r.n, 4))).map(function (m) { return m.res; }), since: list[list.length - r.n].date, w: r.n * (r.bad ? 1.25 : 1) + (extra || 0) }); };
    if (vsVen.length >= 3) push('ven', g.opp + ' ' + (g.home ? '홈' : '원정'), vsVen, 1.5);
    if (vsAll.length >= 3 && vsAll.length > vsVen.length) push('opp', g.opp + ' 상대', vsAll, 0.5);
    var comp = String(g.comp || ''); if (comp && !isLeague(g)) { var cl = L.filter(function (m) { return m.comp === comp; }); if (cl.length >= 4) push('comp', comp, cl, 0); }
    // weekday: last 6 on this weekday, 5 of one kind
    var wd = wday(g.date); if (wd >= 0) { var wl = L.filter(function (m) { return wday(m.date) === wd; }).slice(-6); if (wl.length >= 5) { var w = wl.filter(function (m) { return m.res === 'W'; }).length, l = wl.filter(function (m) { return m.res === 'L'; }).length; if (w >= wl.length - 1 || w === 0) out.push({ id: 'wd', t: WD[wd] + '요일 경기', r: { k: 'wd', n: wl.length, bad: w === 0 ? 1 : 0 }, txt: '최근 ' + wl.length + '경기 ' + w + '승' + (w === 0 ? ' · 나쁜 징크스' : ' · 좋은 징크스'), seq: wl.map(function (m) { return m.res; }), w: w === 0 ? 3.5 : 3 }); } }
    // month across seasons (at least 2 seasons seen)
    var mo = mon(g.date); if (mo) { var ml = L.filter(function (m) { return mon(m.date) === mo && m.season !== d.season; }), ss = {}; ml.forEach(function (m) { ss[m.season] = 1; }); if (Object.keys(ss).length >= 2 && ml.length >= 6) { var mw = ml.filter(function (m) { return m.res === 'W'; }).length, rate = mw / ml.length; if (rate <= 0.2 || rate >= 0.75) out.push({ id: 'mo', t: mo + '월', r: { k: 'mo', n: ml.length, bad: rate <= 0.2 ? 1 : 0 }, txt: '지난 ' + Object.keys(ss).length + '시즌 ' + ml.length + '경기 ' + mw + '승' + (rate <= 0.2 ? ' · ' + mo + '월만 되면' : ' · ' + mo + '월의 팀'), seq: ml.slice(-8).map(function (m) { return m.res; }), w: 2.5 }); } }
    return out.sort(function (a, b) { return b.w - a.w; });
  }
  // a habit of the team, from the match-centre goal order: leads thrown away this season
  function habit(d) {
    var n = 0, of = 0;
    mcl(d).forEach(function (r) { if (!r || !r.ev || String(r.date || '') < seasonStart(d)) return; var mh = r.mineHome != null ? !!r.mineHome : r.home === d.club, us = 0, th = 0, led = false; r.ev.forEach(function (e) { if (e.k !== 'goal') return; if (e.home === mh) us++; else th++; if (us > th) led = true; }); if (!led) return; of++; var won = mh ? r.hs > r.as : r.as > r.hs; if (!won) n++; });
    return n >= 3 ? { n: n, of: of } : null;
  }
  function seasonStart(d) { var L = mlog(d).filter(function (m) { return m.season === d.season; }); return L.length ? L[0].date : String(d.gameDate || '').slice(0, 10); }
  // the rivalry thread's shared lookup (app.js, no load): 'area' alone is not a rival
  function rivTag(d, opp) { try { var r = Y.rivalOf ? Y.rivalOf(d, opp) : null; return r && r.tier && r.tier !== 'area' ? ' · ' + esc(r.name || '라이벌전') : ''; } catch (e) { return ''; } }
  function jinxCard(d) {
    var g = (d.next || [])[0], TR = '';
    try { TR = tradHtml(d, g); } catch (e) { TR = ''; }
    if (!g) return TR ? fold('jinx', 'tz-jinx', '<span class="tz-k">달력</span><span class="tz-h">📅 달력 전통</span><span class="tz-s">시즌을 넘는 같은 날의 기록</span>', TR) : '';
    var J = jinxList(d, g), H = habit(d), S = store(d), broke = (S.jx.broke || []).slice(-3).reverse();
    if (!J.length && !H && !broke.length && !TR) return '';
    var top = J[0], head = top ? (top.txt ? top.t + ' ' + top.txt.split(' · ')[0] : top.t + ' <em class="' + (top.r.bad ? '' : 'g') + '">' + runTxt(top.r) + '</em>') : '';
    var tt = top ? null : tradToday(d, g);
    var sum = '<span class="tz-k">징크스</span><span class="tz-h">' + (top ? head + (top.r.bad ? ' · 오늘 끊을까?' : ' · 이어 갈까?') : tt ? '📅 ' + esc(tt.t) + ' ' + esc(tt.txt) + (tt.bad ? ' · 오늘 끊을까?' : ' · 이어 갈까?') : broke.length ? '깨진 저주 ' + broke.length + '개' : '📅 달력 전통') + '</span><span class="tz-s">다음 경기 ' + esc(g.opp) + (g.home ? ' (홈)' : ' (원정)') + rivTag(d, g.opp) + '</span>';
    var rows = J.slice(0, 4).map(function (j) { return '<div class="tz-row"><span>' + (j.id === 'ven' || j.id === 'opp' ? logo(d, g.opp) : '') + esc(j.t) + ' <b class="' + (j.r.bad ? 'b' : 'g') + '">' + (j.txt ? esc(j.txt.split(' · ')[0]) : runTxt(j.r)) + '</b><small>' + (j.txt ? esc(j.txt.split(' · ')[1] || '') : String(j.since).slice(0, 4) + '년 ' + mon(j.since) + '월부터') + '</small></span>' + dots(j.seq) + '</div>'; }).join('');
    if (H) rows += '<div class="tz-row"><span>먼저 넣고 못 이긴 경기 <b class="b">' + H.n + '번</b><small>이번 시즌 앞서간 ' + H.of + '경기 중 · 끝까지 집중</small></span><span class="tz-s">버릇</span></div>';
    var right = broke.length ? '<p class="tz-sub">깨진 저주</p>' + broke.map(function (b) { return '<div class="tz-paper"><small>THE YAGOBI POST · ' + esc(String(b.date).slice(0, 10)) + '</small><b>' + esc(b.head) + '</b><span>' + esc(b.sub) + '</span></div>'; }).join('') : '<p class="tz-sub">깨는 날</p><p class="tz-empty">나쁜 징크스를 끊으면 그날 신문 1면이 여기에 남아요.</p>';
    var cols = rows || broke.length || !TR ? '<div class="tz-cols"><div>' + (rows || '<p class="tz-empty">이 상대와는 아직 이어진 흐름이 없어요.</p>') + '</div><div>' + right + '</div></div>' : '';   // only the traditions: no empty half
    return fold('jinx', 'tz-jinx', sum, cols + (cols ? TR : TR.replace('class="tz-trad"', 'class="tz-trad tz-only"')) + '<p class="tz-note">야고비가 본 경기 기록으로 찾은 흐름이에요. 친선 경기는 빼요.</p>');
  }
  // after a result: did a run end? (the log before that match vs the match itself)
  function jinxTick(d, S) {
    var L = mlog(d).filter(function (m) { return !isFriendly(m.comp); }), last = L[L.length - 1]; if (!last) return;
    var id = last.date + '|' + last.opp; if (S.jx.last === id) return;
    var first = !S.jx.last; S.jx.last = id; S.jx.broke = S.jx.broke || [];
    if (first) return;   // first look at this career: no news for old matches
    var before = L.slice(0, -1), J = jinxList(d, { opp: last.opp, home: last.home, comp: last.comp, date: last.date }, before).filter(function (j) { return j.id === 'ven' || j.id === 'opp'; });
    var hit = J.filter(function (j) { return j.r.bad && j.r.n >= 3 && last.res === 'W'; })[0], lost = J.filter(function (j) { return !j.r.bad && j.r.k === 'win' && j.r.n >= 4 && last.res === 'L'; })[0];
    if (hit) { var head = hit.r.n + '경기 만에… ' + hit.t + ' 저주 풀렸다', sub = last.gf + '-' + last.ga + ' 승리 · ' + runTxt(hit.r) + ' 끝'; S.jx.broke.push({ date: last.date, head: head, sub: sub }); note('⚑', '저주 해제 · ' + hit.t, sub, 'matches'); }
    else if (lost) { var h2 = hit ? '' : lost.t + ' ' + lost.r.n + '연승 행진 멈췄다'; S.jx.broke.push({ date: last.date, head: h2, sub: last.gf + '-' + last.ga + ' 패배' }); note('⚑', '좋은 징크스 끝 · ' + lost.t, lost.r.n + '연승이 멈췄어요', 'matches'); }
    if (S.jx.broke.length > 12) S.jx.broke = S.jx.broke.slice(-12);
  }
  function jinxNews(d) { var g = (d.next || [])[0]; if (!g) return ''; var top = jinxList(d, g)[0]; if (!top || !top.r.bad || top.id === 'mo' || top.id === 'wd') return ''; return '<button type="button" data-v6tab="matches">⚑ 징크스 · ' + esc(top.t + ' ' + runTxt(top.r)) + '</button>'; }

  // ══ 📅 달력 전통 (재미 3탄 #9, jacob 12-05 "다듬어서 완벽하게") ══════════════
  // Not who/where (that is the jinx) but WHEN: the season opener, Boxing Day, the last league day, each cup's first tie,
  // the season's first rival game. One result a season, laid side by side across seasons. Two in a row = a tradition,
  // one = 🌱 seed. Only seasons 야고비 saw (FM's past records have no dated results). Worked out from the match log only.
  function isLg(m) { return m.lg === true || m.league === true || (m.lg !== false && m.league !== false && /리그|league|division|championship|premier|챔피언십|프리미어|분데스|라리가|세리에|에레디비시/i.test(String(m.comp || '')) && !/컵|cup|코파|코퍼|포칼|쿠프|타사|베커|왕배|황배|copa|coppa|pokal|coupe|ta[cç]a|beker|kupa|puchar|trophy|shield|플레이오프|play-?off/i.test(String(m.comp || ''))); }
  function isCup(m) { return !isLg(m) && !isFriendly(m.comp) && !/플레이오프|play-?off|슈퍼|super|커뮤니티|community/i.test(String(m.comp || '')) && /컵|cup|코파|코퍼|포칼|쿠프|타사|베커|왕배|황배|copa|coppa|pokal|coupe|ta[cç]a|beker|kupa|puchar|trophy|챔피언스|유로파|컨퍼런스|리베르타|아시안/i.test(String(m.comp || '')); }
  function sShort(s) { var m = /^(\d{4})\D?(\d{2,4})?/.exec(String(s || '')); return m ? (m[2] ? m[1].slice(2) + '/' + String(m[2]).slice(-2) : m[1]) : String(s || ''); }
  function md(s) { return String(s || '').slice(5, 10); }
  function isRival(d, opp) { try { var r = Y.rivalOf ? Y.rivalOf(d, opp) : null; return !!(r && r.tier && r.tier !== 'area'); } catch (e) { return false; } }
  function seasonDone(d, s) { return s < String(d.season || '') || (s === d.season && !!d.seasonComplete); }
  // the last league game of our season? (our row has played every game but one)
  function lastLeagueNext(d, g) { if (!g || !isLg(g)) return false; var T = d.table || [], me = T.filter(function (r) { return r.mine; })[0]; if (!me || T.length < 4) return false; var pl = me.played != null ? +me.played : (+me.w || 0) + (+me.d || 0) + (+me.l || 0); return pl > 0 && pl === (T.length - 1) * 2 - 1; }
  var TRD = [
    ['open', '개막전', '리그 첫 경기'], ['box', '박싱데이', '12월 26일 무렵 경기'], ['last', '시즌 최종전', '리그 마지막 경기'],
    ['derby', '시즌 첫 라이벌전', '그 시즌 라이벌과 첫 경기'], ['cup', '', '그 시즌 첫 경기']
  ];
  function tradOf(d, g) {
    var L = mlog(d).filter(function (m) { return !isFriendly(m.comp) && m.season && m.res; }); if (!L.length) return [];
    var bySea = {}; L.forEach(function (m) { (bySea[m.season] = bySea[m.season] || []).push(m); });
    var seas = Object.keys(bySea).sort(), cur = String(d.season || ''), out = [];
    var pick = {
      open: function (A) { return A.filter(isLg)[0]; },
      box: function (A) { return A.filter(function (m) { var x = md(m.date); return x >= '12-26' && x <= '12-28'; })[0]; },
      last: function (A, s) { if (!seasonDone(d, s)) return null; var l = A.filter(isLg); return l[l.length - 1]; },
      derby: function (A) { return A.filter(function (m) { return isRival(d, m.opp); })[0]; }
    };
    var cupNames = {}; L.forEach(function (m) { if (isCup(m)) cupNames[m.comp] = (cupNames[m.comp] || 0) + 1; });
    var cups = Object.keys(cupNames).sort(function (a, b) { return cupNames[b] - cupNames[a]; }).slice(0, 2);
    var today = function (id, comp) {
      if (!g || !g.date) return false; var A = bySea[cur] || [];
      if (id === 'open') return isLg(g) && !A.some(isLg);
      if (id === 'box') { var x = md(g.date); return x >= '12-26' && x <= '12-28' && !A.some(function (m) { var y = md(m.date); return y >= '12-26' && y <= '12-28'; }); }
      if (id === 'last') return lastLeagueNext(d, g);
      if (id === 'derby') return isRival(d, g.opp) && !A.some(function (m) { return isRival(d, m.opp); });
      if (id === 'cup') return g.comp === comp && !A.some(function (m) { return m.comp === comp; });
      return false;
    };
    var make = function (id, name, sub, fn, comp) {
      var hits = seas.map(function (s) { var m = fn(bySea[s], s); return m ? { s: s, m: m } : null; }).filter(Boolean);
      var td = today(id, comp); if (!hits.length && !td) return;
      var res = hits.map(function (h) { return h.m.res; }), n = { win: 0, unb: 0, wl: 0, loss: 0 }, st = {};
      res.slice().reverse().forEach(function (r) {
        if (!st.win) { if (r === 'W') n.win++; else st.win = 1; } if (!st.unb) { if (r !== 'L') n.unb++; else st.unb = 1; }
        if (!st.wl) { if (r !== 'W') n.wl++; else st.wl = 1; } if (!st.loss) { if (r === 'L') n.loss++; else st.loss = 1; }
      });
      var k = n.win >= 2 ? 'win' : n.loss >= 2 ? 'loss' : n.unb >= 2 && n.unb >= n.wl ? 'unb' : n.wl >= 2 ? 'wl' : null, cnt = k ? n[k] : 0;
      var bad = k === 'loss' || k === 'wl', state = k ? (bad ? 'bad' : 'good') : hits.length === 1 ? 'seed' : 'none';
      var txt = k === 'win' ? cnt + '년 연속 승' : k === 'unb' ? '무패 ' + cnt + '년째' : k === 'wl' ? cnt + '년 무승' : k === 'loss' ? cnt + '년 연속 패' : hits.length === 1 ? '🌱 씨앗 1년' : '전통 없음';
      var w = (k ? cnt * (bad ? 1.2 : 1) : 0) + (td ? 3 : 0);
      out.push({ id: id + (comp ? ':' + comp : ''), t: name, sub: sub, hits: hits.slice(-5), state: state, txt: txt, n: cnt, k: k, bad: bad, today: td, w: w });
    };
    TRD.forEach(function (t) { if (t[0] === 'cup') cups.forEach(function (c) { make('cup', c + ' 첫 경기', t[2], function (A) { return A.filter(function (m) { return m.comp === c; })[0]; }, c); }); else make(t[0], t[1], t[2], pick[t[0]]); });
    if (g && isCup(g) && cups.indexOf(g.comp) < 0 && today('cup', g.comp)) out.push({ id: 'cup:' + g.comp, t: g.comp + ' 첫 경기', sub: '그 시즌 첫 경기', hits: [], state: 'none', txt: '첫 기록', n: 0, k: null, bad: false, today: true, w: 2 });
    return out.sort(function (a, b) { return b.w - a.w; });
  }
  // one short line for "오늘" (news, the story line): only a real tradition (two seasons or more) that today's game carries
  function tradToday(d, g) { var t = tradOf(d, g || (d.next || [])[0]).filter(function (x) { return x.today && x.k; })[0]; return t || null; }
  function tradHtml(d, g) {
    var T = tradOf(d, g); if (!T.length) return '';
    var rows = T.slice(0, 5).map(function (t) {
      var chips = t.hits.map(function (h) { var m = h.m; return '<span class="tz-yr ' + m.res + '" title="' + esc(m.date + ' · ' + m.opp + (m.home ? ' (홈) ' : ' (원정) ') + m.gf + '-' + m.ga) + '">' + esc(sShort(h.s)) + '<b>' + m.gf + '-' + m.ga + '</b></span>'; }).join('');
      if (t.today) chips += '<span class="tz-yr now">' + esc(sShort(d.season)) + '<b>오늘</b></span>';
      return '<div class="tz-trow' + (t.today ? ' on' : '') + '"><span class="tz-tn">' + esc(t.t) + '<small>' + esc(t.sub) + '</small></span><span class="tz-yrs">' + chips + '</span><span class="tz-st ' + t.state + '">' + esc(t.txt) + '</span></div>';
    }).join('');
    var td = T.filter(function (t) { return t.today; })[0], head = '';
    if (td) head = '<p class="tz-today">📅 <b>' + (td.k ? '오늘은 ' + esc(td.t) + ', ' + esc(td.txt) + (td.bad ? '를 끊을 날' : '가 걸렸어요') : td.state === 'seed' ? '오늘 ' + esc(td.t) + ': 이기면 ‘' + esc(td.t) + ' 승리’ 전통이 시작돼요' : '오늘 ' + esc(td.t) + ': 첫 기록이 남아요') + '</b></p>';
    return '<div class="tz-trad"><p class="tz-sub">📅 달력 전통</p>' + head + rows + '<p class="tz-note">시즌마다 같은 날의 결과를 이어 붙였어요. 2년 이어지면 전통, 1년은 🌱 씨앗 · 야고비가 본 시즌만 (FM 과거 기록엔 날짜별 결과가 없어요)</p></div>';
  }

  // ══ ▲ 2. 기록 추격전 ═════════════════════════════════════
  // Records of this save as 야고비 saw them (ledger seasons + match log). A record counts only from finished seasons;
  // the current season / run is the chaser.
  function teamSeasons(d) {
    var by = {}; mlog(d).filter(function (m) { return !isFriendly(m.comp); }).forEach(function (m) { var s = m.season || '?'; var o = by[s] || (by[s] = { s: s, n: 0, w: 0, gf: 0, cs: 0, lw: 0 }); o.n++; if (m.res === 'W') o.w++; o.gf += m.gf || 0; if (!m.ga) o.cs++; if (m.res === 'W' && isLeague(m)) o.lw++; });
    return by;
  }
  function bestRun(L, ok) { var best = 0, run = 0, end = null, cur = 0; L.forEach(function (m) { if (ok(m)) { run++; if (run > best) { best = run; end = m; } } else run = 0; }); cur = run; return { best: best, end: end, cur: cur }; }
  // Optional player view uses the very same season marks and club ledger as the record card.
  // Keep the ordinary feed compact: no per-player ranks or milestones in its notifications.
  function chases(d, player) {
    var out = [], cur = d.season, LG = legends(d), sq = d.squad || [];
    var add = function (o) { if (!(o.rec > 0) || !(o.now >= 0)) return; o.pct = Math.min(1.2, o.now / o.rec); out.push(o); };
    if (player) {
      // When opening an archived recap do not count any later seasons. lgAll combines duplicate season entries.
      var year = parseInt(cur, 10);
      LG = LG.map(function (e) {
        var rows = e.rows || {}, keys = Object.keys(rows);
        if (!year || !keys.some(function (k) { return parseInt(k, 10) > year; })) return e;
        var q = { id: e.id, n: e.n, rows: {}, apps: 0, goals: 0, assists: 0 };
        keys.forEach(function (k) {
          if (parseInt(k, 10) > year) return;
          var v = q.rows[k] = rows[k]; q.apps += +v[0] || 0; q.goals += +v[1] || 0; q.assists += +v[2] || 0;
        });
        return q;
      }).filter(function (q) { return q.apps > 0; });
    }
    // player · one season goals / assists (finished seasons only)
    [['goals', 1, '골', '한 시즌 최다골'], ['assists', 2, '도움', '한 시즌 최다 도움']].forEach(function (k) {
      var rec = 0, who = '', sea = ''; LG.forEach(function (p) { Object.keys(p.rows || {}).forEach(function (s) { if (s === cur) return; var v = p.rows[s][k[1]] || 0; if (v > rec) { rec = v; who = p.n; sea = s; } }); });
      var top = player || sq.slice().sort(function (a, b) { return (b[k[0]] || 0) - (a[k[0]] || 0); })[0];
      if (player && !(player[k[0]] > 0)) return;
      if (rec >= 5 && top) add({ id: 's' + k[0], t: k[3], u: k[2], rec: rec, holder: cn(who) + ' ' + sea, now: top[k[0]] || 0, by: cn(top.name), kind: 'p' });
    });
    // player · club career goals / apps (an active player chasing the all-time mark)
    var metrics = [['goals', '골', '통산 최다골'], ['apps', '경기', '통산 최다 출전']];
    if (player) metrics.splice(1, 0, ['assists', '도움', '통산 최다 도움']);
    metrics.forEach(function (k) {
      var all = LG.slice().sort(function (a, b) { return (b[k[0]] || 0) - (a[k[0]] || 0); }), lead = all[0]; if (!lead) return;
      if (player) {
        var me = all.filter(function (e) { return player.id != null && e.id != null && String(player.id) === String(e.id); })[0];
        if (!me && player.name) {
          var byName = all.filter(function (e) { return (player.id == null || e.id == null) && cn(player.name) === cn(e.n); });
          if (byName.length === 1) me = byName[0];
        }
        if (!me || !(me[k[0]] > 0)) return;
        var now = me[k[0]], higher = all.filter(function (e) { return e[k[0]] > now; });
        var target = higher[higher.length - 1], mark = target ? target[k[0]] : now;
        var rank = higher.length + 1, to = 1 + higher.filter(function (e) { return e[k[0]] > mark; }).length;
        add({ id: 'c' + k[0], t: k[0] === 'apps' ? '통산 출전' : k[0] === 'goals' ? '통산 득점' : '통산 도움',
          u: k[1], rec: mark, holder: cn((target || me).n), now: now, by: cn(me.n), rank: rank, to: to, tie: all.some(function (q) { return q !== me && q[k[0]] === now; }), kind: target ? 'p' : 'own' });
        if (k[0] === 'apps') {
          var next = Math.ceil(now / 100) * 100;
          add({ id: 'mapps', t: '구단 ' + next + '경기', u: '경기', rec: next, now: now, by: cn(me.n), kind: 'milestone' });
        }
        return;
      }
      var active = all.filter(function (p) { return sq.some(function (s) { return (p.id != null && s.id === p.id) || cn(s.name) === cn(p.n); }); }), ch = active[0];
      if (!ch) return; if (ch === lead) { var nx = all[1]; if (nx && (nx[k[0]] || 0) > 0) add({ id: 'c' + k[0], t: k[2], u: k[1], rec: lead[k[0]], holder: cn(lead.n) + ' (지금 선수)', now: lead[k[0]], by: cn(lead.n), kind: 'own' }); return; }
      if ((lead[k[0]] || 0) >= (k[0] === 'apps' ? 100 : 20)) add({ id: 'c' + k[0], t: k[2], u: k[1], rec: lead[k[0]], holder: cn(lead.n), now: ch[k[0]] || 0, by: cn(ch.n), kind: 'p' });
    });
    if (player) return out;
    // team · runs (career, this club) and season totals
    var L = mlog(d).filter(function (m) { return !isFriendly(m.comp); });
    if (L.length >= 10) {
      [['unb', '최다 무패 연속', '경기', function (m) { return m.res !== 'L'; }], ['win', '최다 연승', '연승', function (m) { return m.res === 'W'; }]].forEach(function (k) {
        var R = bestRun(L.slice(0, L.length - (bestRun(L, k[3]).cur)), k[3]), now = bestRun(L, k[3]).cur;
        if (R.best >= 4) add({ id: k[0], t: k[1], u: k[2], rec: R.best, holder: R.end ? String(R.end.date).slice(0, 7).replace('-', '년 ') + '월까지' : '', now: now, by: '지금 진행 중', kind: 't' });
      });
      var TS = teamSeasons(d), past = Object.keys(TS).filter(function (s) { return s !== cur && TS[s].n >= 20; }), me = TS[cur];
      if (past.length && me) [['cs', '한 시즌 무실점', '경기'], ['gf', '한 시즌 최다 득점', '골'], ['w', '한 시즌 최다승', '승']].forEach(function (k) {
        var best = past.map(function (s) { return TS[s]; }).sort(function (a, b) { return b[k[0]] - a[k[0]]; })[0];
        if (best && best[k[0]] >= 5) add({ id: 't' + k[0], t: k[1], u: k[2], rec: best[k[0]], holder: best.s + ' 시즌', now: me[k[0]], by: '이번 시즌', kind: 't' });
      });
    }
    // youngest goal (perf log keeps the age at that game)
    var yg = null; perfSeasons(d).forEach(function (P) { (P.games || []).forEach(function (g) { (g.ps || []).forEach(function (x) { if (x.g > 0 && x.age > 0 && (!yg || x.age < yg.age)) yg = { age: x.age, n: x.n, date: g.date }; }); }); });
    if (yg) { var kid = sq.filter(function (p) { return p.age > 0 && p.age < yg.age && !(p.goals > 0) && !/^GK/.test(p.pos || ''); }).sort(function (a, b) { return (b.apps || 0) - (a.apps || 0); })[0]; if (kid) out.push({ id: 'young', t: '최연소 골', u: '세', rec: yg.age, holder: cn(yg.n) + ' ' + yg.age + '세', now: kid.age, by: cn(kid.name) + ' ' + kid.age + '세', kind: 'chance', pct: 0.5 }); }
    return out;
  }
  function perfSeasons(d) { var out = [], seen = {}; try { (d.careerSeasons || []).concat([{ season: d.season, club: d.club }]).forEach(function (c) { if (c.club !== d.club || seen[c.season]) return; seen[c.season] = 1; var P = Y.loadJson('yagobi.perf.' + (d.career ? d.career + '|' : '') + d.club + '|' + c.season, null); if (P && P.games) out.push(P); }); } catch (e) { } return out; }
  function gapTxt(c) { if (c.kind === 'chance') return '기회'; if (c.kind === 'own') return '보유 중'; var g = c.rec - c.now; return g < 0 ? '경신!' : g === 0 ? '타이 · 1' + c.u + ' 더' : g + c.u + ' 남음'; }
  function chaseCard(d) {
    var C = chases(d), S = store(d), done = (S.ch.done || []).slice(-3).reverse();
    var live = C.filter(function (c) { return c.kind !== 'chance' && c.kind !== 'own' && c.pct >= 0.6; }).sort(function (a, b) { return b.pct - a.pct; });
    var rest = C.filter(function (c) { return live.indexOf(c) < 0 && (c.kind === 'chance' || c.kind === 'own' || c.pct >= 0.35); }).sort(function (x, y) { return (y.pct || 0) - (x.pct || 0); }).slice(0, 3), hid = C.length - live.length - rest.length;
    if (!C.length && !done.length) return '';
    var top = live[0];
    var sum = '<span class="tz-k">기록</span><span class="tz-h">' + (top ? esc(top.t) + ' · ' + (top.rec - top.now >= 0 ? '<em class="g">' + esc(gapTxt(top)) + '</em>' : '<em class="g">경신</em>') : '구단 기록 ' + C.length + '개') + '</span><span class="tz-s">이 세이브에서 야고비가 본 기록</span>';
    var big = top ? '<div class="tz-k" style="color:var(--muted)">' + esc(top.t) + ' · ' + esc(top.by) + '</div><div class="tz-big"><b>' + num(top.now) + '</b><span>/ ' + num(top.rec) + top.u + ' · ' + esc(gapTxt(top)) + '</span></div><div class="tz-bar"><i style="width:' + Math.min(100, Math.round(top.pct * 100)) + '%"></i><em></em></div><div class="tz-lbl"><span>' + esc(top.by) + '</span><span>기록 ' + num(top.rec) + ' · ' + esc(top.holder) + '</span></div>' : '';
    var rows = live.slice(top ? 1 : 0, 5).concat(rest).slice(0, 6).map(function (c) { return '<div class="tz-row"><span>' + esc(c.t) + '<small>기록 ' + num(c.rec) + c.u + ' · ' + esc(c.holder) + '</small></span><span style="display:flex;gap:10px;align-items:center"><span class="tz-s">' + esc(c.kind === 'chance' ? c.by : c.kind === 'own' ? c.by : '지금 ' + num(c.now)) + '</span><span class="tz-gap' + (c.kind === 'p' || c.kind === 't' ? (c.rec - c.now <= 2 ? '' : ' far') : ' far') + '">' + esc(gapTxt(c)) + '</span></span></div>'; }).join('') + (hid > 0 ? '<p class="tz-note" style="margin-top:6px">아직 먼 기록 ' + hid + '개는 숨겼어요 (기록의 35%를 넘으면 나와요).</p>' : '');
    var right = done.length ? '<p class="tz-sub">깨진 날</p>' + done.map(function (b) { return '<div class="tz-paper"><small>RECORD · ' + esc(String(b.date).slice(0, 10)) + '</small><b>' + esc(b.head) + '</b><span>' + esc(b.sub) + '</span></div>'; }).join('') : '';
    return fold('chase', 'tz-chase', sum, (big ? big + '<div style="height:10px"></div>' : '') + '<div class="tz-cols"><div>' + (rows || '') + '</div><div>' + (right || '<p class="tz-sub">깨진 날</p><p class="tz-empty">기록이 깨지면 그날이 여기에 남아요.</p>') + '</div></div><p class="tz-note">야고비가 기록을 모은 시즌만 세요. FM 구단 기록 화면과 다를 수 있어요.</p>');
  }
  function chaseTick(d, S) {
    var C = chases(d), seen = S.ch.seen = S.ch.seen || {}, first = !S.ch.init; S.ch.init = 1; S.ch.done = S.ch.done || [];
    C.forEach(function (c) {
      if (c.kind === 'chance' || c.kind === 'own') return;
      var k = c.id + '|' + c.rec, was = seen[k];
      if (c.now > c.rec && !was && !first) { var head = c.t + ' 새 기록 · ' + c.by, sub = num(c.now) + c.u + ' (이전 ' + num(c.rec) + c.u + ' · ' + c.holder + ')'; S.ch.done.push({ date: String(d.gameDate || '').slice(0, 10), head: head, sub: sub }); note('▲', '구단 기록 경신 · ' + c.t, c.by + ' ' + num(c.now) + c.u, 'records'); }
      if (c.now > c.rec) seen[k] = 1;
      else if (!first && c.rec - c.now === 1 && !seen[k + '|1'] && c.kind !== 'chance') { seen[k + '|1'] = 1; note('▲', c.t + ' 타이까지 1' + c.u, c.by + ' · 기록 ' + num(c.rec) + c.u, 'records'); }
    });
    if (S.ch.done.length > 20) S.ch.done = S.ch.done.slice(-20);
  }
  function chaseNews(d) { if (document.body && document.body.classList.contains('v6')) return '';   // cd-one-v1: under 6 the home 이정표 카운트다운 card shows the chase (one number, '경신까지')
    var c = chases(d).filter(function (c) { return c.kind !== 'chance' && c.kind !== 'own' && c.rec - c.now >= 0 && c.rec - c.now <= 2; }).sort(function (a, b) { return (a.rec - a.now) - (b.rec - b.now); })[0]; return c ? '<button type="button" data-v6tab="records">▲ ' + esc(c.t + ' ' + gapTxt(c)) + '</button>' : ''; }

  // ══ ✎ 3. 선수 서사 ═══════════════════════════════════════
  // Per player this season: games in order (perf log), each {date, opp, m, r, g, a}. Arc = a pattern of those.
  function seriesOf(d) {
    var by = {}; games(d).forEach(function (g) { (g.ps || []).forEach(function (x) { var k = cn(x.n); (by[k] = by[k] || []).push({ date: g.date, opp: g.opp, m: x.m || 0, r: x.r || 0, g: x.g || 0, a: x.a || 0, home: g.home }); }); });
    return by;
  }
  function fromClub(d) { var o = {}; try { ((d.market && d.market.arrivals) || []).forEach(function (a) { if (a.player && a.club) o[cn(a.player)] = a.club; }); } catch (e) { } return o; }
  function endsThisSeason(d, c) { var y = +String(d.season || '').slice(0, 4); return c && y && +String(c).slice(0, 4) <= y + 1 && String(c).slice(0, 10) <= (y + 1) + '-07-01'; }
  var ARC = {
    rev: ['부활의 시즌', 'up'], star: ['샛별의 등장', 'up'], rise: ['벤치에서 주전으로', 'up'], fire: ['연속골 행진', 'up'], adapt: ['적응 완료', 'up'],
    home: ['친정에 비수', 'gd'], last: ['마지막 춤', 'gd'], slump: ['긴 터널', 'dn'], lost: ['자리를 잃다', 'dn']
  };
  function arcsOf(d) {
    var SR = seriesOf(d), FROM = fromClub(d), out = [];
    (d.squad || []).forEach(function (p) {
      var k = cn(p.name), L = SR[k] || [], rated = L.filter(function (x) { return x.r > 0; }), n = L.length, kind = null, why = '', w = 0;
      if (n >= 6) {
        var cut = Math.max(3, Math.floor(n / 3)), early = L.slice(0, cut), late = L.slice(-5);
        var er = avg(early.filter(function (x) { return x.r > 0; }).map(function (x) { return x.r; })), lr = avg(late.filter(function (x) { return x.r > 0; }).map(function (x) { return x.r; }));
        var em = avg(early.map(function (x) { return x.m; })), lst = late.filter(function (x) { return x.m >= 60; }).length;
        var run = 0; for (var i = n - 1; i >= 0 && L[i].g > 0; i--) run++;
        if (run >= 3) { kind = 'fire'; why = run + '경기 연속골'; w = 8 + run; }
        else if (er && lr && er <= 6.7 && lr >= 7.15 && lr - er >= 0.5) { kind = 'rev'; why = '평점 ' + r1(er) + ' → ' + r1(lr); w = 7 + (lr - er) * 3; }
        else if (em < 35 && lst >= 4) { kind = (p.age || 30) <= 21 ? 'star' : 'rise'; why = '최근 5경기 선발 ' + lst + '번'; w = 6 + lst; }
        else if (er && lr && er >= 7.05 && lr <= 6.55) { kind = 'slump'; why = '평점 ' + r1(er) + ' → ' + r1(lr); w = 5 + (er - lr) * 3; }
        else if (avg(early.map(function (x) { return x.m; })) >= 70 && late.filter(function (x) { return x.m < 30; }).length >= 4) { kind = 'lost'; why = '최근 5경기 중 4번 벤치'; w = 4; }
        else if (FROM[k] && er && lr && lr - er >= 0.4) { kind = 'adapt'; why = '이적 뒤 평점 ' + r1(er) + ' → ' + r1(lr); w = 4.5; }
      }
      var revenge = FROM[k] && L.filter(function (x) { return x.opp === FROM[k] && x.g > 0; })[0];
      if (revenge && (!kind || w < 9)) { kind = 'home'; why = FROM[k] + '전 골'; w = 9.5; }
      if (!kind && (p.age || 0) >= 33 && endsThisSeason(d, p.contract) && (p.apps || 0) >= 5) { kind = 'last'; why = p.age + '세 · 계약 마지막 시즌'; w = 5.5; }
      if (!kind) return;
      out.push({ k: k, p: p, kind: kind, why: why, w: w, L: L, rated: rated, from: FROM[k] || '' });
    });
    return out.sort(function (a, b) { return b.w - a.w; });
  }
  // chapters: first month, the low point, the latest month (a monthly line each)
  function chapters(a) {
    var by = {}, order = []; a.L.forEach(function (x) { var m = String(x.date).slice(0, 7); if (!by[m]) { by[m] = []; order.push(m); } by[m].push(x); });
    if (!order.length) return [];
    var line = function (m) { var g = by[m], gl = g.reduce(function (s, x) { return s + x.g; }, 0), as = g.reduce(function (s, x) { return s + x.a; }, 0), rr = g.filter(function (x) { return x.r > 0; }).map(function (x) { return x.r; }), st = g.filter(function (x) { return x.m >= 60; }).length;
      var t = (+m.slice(5)) + '월, ' + g.length + '경기 ' + (gl ? gl + '골' : a.p.keeper ? '' : '무득점') + (as ? ' ' + as + '도움' : '') + (rr.length ? '. 평점 ' + r1(avg(rr)) : '') + (st < g.length / 2 ? '. 주로 교체' : '') + '.';
      return { m: m, t: t.replace(/ +\./g, '.').replace(/경기 \./, '경기.'), r: rr.length ? avg(rr) : 0 }; };
    var lines = order.map(line), pick = [lines[0]];
    var low = lines.slice(1, -1).sort(function (x, y) { return (x.r || 9) - (y.r || 9); })[0], hi = lines.slice(1, -1).sort(function (x, y) { return y.r - x.r; })[0];
    var mid = ARC[a.kind][1] === 'dn' ? hi : low; if (mid && pick.indexOf(mid) < 0) pick.push(mid);
    if (lines.length > 1) pick.push(lines[lines.length - 1]);
    return pick.sort(function (x, y) { return x.m.localeCompare(y.m); }).slice(0, 4);
  }
  function spark(a) {
    var R = a.rated.map(function (x) { return x.r; }); if (R.length < 3) return '';
    var sm = R.map(function (_, i) { var s = R.slice(Math.max(0, i - 2), i + 1); return avg(s); }), lo = Math.min.apply(null, sm) - 0.2, hi = Math.max.apply(null, sm) + 0.2, W = 400, H = 64;
    var pts = sm.map(function (v, i) { return [Math.round(i / (sm.length - 1) * W), Math.round(H - 6 - (v - lo) / (hi - lo || 1) * (H - 12))]; });
    var mi = 0, ma = 0; sm.forEach(function (v, i) { if (v < sm[mi]) mi = i; if (v > sm[ma]) ma = i; });
    return '<div class="tz-spark"><svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-label="평점 흐름"><polyline fill="none" stroke="var(--acc)" stroke-width="2.5" vector-effect="non-scaling-stroke" points="' + pts.map(function (p) { return p.join(','); }).join(' ') + '"/></svg></div><div class="tz-lbl"><span>' + esc(String(a.rated[0].date).slice(5).replace('-', '/')) + ' 평점 ' + r1(sm[0]) + '</span><span>최저 ' + r1(sm[mi]) + ' · 최고 ' + r1(sm[ma]) + '</span><span>지금 ' + r1(sm[sm.length - 1]) + '</span></div>';
  }
  var PICK = '';
  function arcCard(d) {
    var A = arcsOf(d); if (!A.length) return '';
    var a = A.filter(function (x) { return x.k === PICK; })[0] || A[0], T = ARC[a.kind];
    var face = ''; try { face = Y.faceHtml(a.p.id, a.p.name, 'face'); } catch (e) { } if (!face) face = '<span class="tz-fc">' + esc(String(a.p.name || '?').split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2)) + '</span>';
    var CH = chapters(a);
    var main = '<div class="tz-arc">' + face + '<div><h4>' + esc(cn(a.p.name)) + '</h4><small>' + esc([fmtPos642(a.p.pos), a.p.age ? a.p.age + '세' : '', (d.season || '') + ' 시즌의 이야기'].filter(Boolean).join(' · ')) + '</small><span class="tz-tag ' + T[1] + '">' + esc(T[0]) + '</span></div></div>' + spark(a)
      + CH.map(function (c, i) { return '<div class="tz-ch"><b>' + (i + 1) + '장</b><span>' + esc(c.t) + (i === CH.length - 1 ? ' <i>지금 여기</i>' : '') + '</span></div>'; }).join('');
    var list = A.slice(0, 6).map(function (x) { var t = ARC[x.kind]; return '<button type="button" class="tz-pick' + (x === a ? ' on' : '') + '" data-tlarc="' + esc(x.k) + '"><span>' + esc(cn(x.p.name)) + '<small>' + esc(x.why) + '</small></span><span class="tz-tag ' + t[1] + '">' + esc(t[0]) + '</span></button>'; }).join('');
    var sum = '<span class="tz-k">Story</span><span class="tz-h">' + esc(ln(a.p.name)) + ' · ' + esc(T[0]) + (A.length > 1 ? ' 외 ' + (A.length - 1) + '명' : '') + '</span><span class="tz-s">이번 시즌 선수들의 이야기</span>';
    return fold('arc', 'tz-arcs', sum, '<div class="tz-cols"><div>' + main + '</div><div><p class="tz-sub">다른 이야기</p>' + list + '</div></div><p class="tz-note">경기별 평점 · 출전 시간 · 골, 나이와 계약처럼 FM에 보이는 기록으로만 정해요.</p>');
  }
  function arcTick(d, S) {
    var A = arcsOf(d), sea = d.season || '', M = S.arc[sea] = S.arc[sea] || {}, first = !S.arc.init; S.arc.init = 1;
    var fresh = A.filter(function (a) { return a.w >= 7 && M[a.k] !== a.kind; })[0];
    A.forEach(function (a) { M[a.k] = a.kind; });
    Object.keys(S.arc).forEach(function (s) { if (s !== sea && s !== 'init' && s < sea && Object.keys(S.arc).length > 4) delete S.arc[s]; });
    if (fresh && !first) note('✎', '선수 서사 · ' + ln(fresh.p.name) + ': ' + ARC[fresh.kind][0], fresh.why, 'squad');
  }

  // ── dash value history (pval): weekly public value-range max per first-team player ──
  function dpDay(v) {
    if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return NaN;
    var t = Date.parse(v);
    return isFinite(t) && new Date(t).toISOString().slice(0, 10) === v ? t / 86400000 : NaN;
  }
  function dpId(p) {
    if (!p || p.id == null || p.loanedOut || p.firstTeam === false) return '';
    var id = String(p.id);
    return /^[a-z0-9_-]+$/i.test(id) && !(id in Object.prototype) && id !== '0' ? id : '';
  }
  function dpMaxText(p) {
    var range = typeof p.valueMax === 'string' && p.valueMax.trim() ? p.valueMax : p.value;
    if (typeof range !== 'string' || /^\s*[-–—]/.test(range)) return '';
    return range.split(/\s*(?:[-–—~～]|\bto\b)\s*/i).pop().trim();
  }
  function dpHistory(d) {
    var s = Y.loadJson(Y.careerKey(d, 'pval'), {});
    return s && typeof s === 'object' && !Array.isArray(s) ? s : {};
  }
  // Called by the existing FM date tick only. Neither opening a drawer nor
  // rendering a chart may append a sample.
  function valueTick(d) {
    var lm = d && d.liveMatch && d.liveMatch.match;
    if (!d || !d.club || !Array.isArray(d.squad) || !d.squad.length || (lm && lm.live && !lm.done) || (Y.matchOn && Y.matchOn())) return;
    var now = dpDay(d.gameDate);
    if (!isFinite(now)) return;
    var s = dpHistory(d), changed = false;
    d.squad.forEach(function (p) {
      var id = dpId(p); if (!id) return;
      var pts = Array.isArray(s[id]) ? s[id] : [], last = pts[pts.length - 1];
      if (last && now - dpDay(last[0]) < 7) return;
      var str = dpMaxText(p); if (!str) return;
      // Preserve Korean compounds like 1억 5천만 원 in the display unit.
      var v = Y.parseMoney(str.replace(/([0-9.,]+)\s*천\s*만/g, function (_, n) { return (+n.replace(/,/g, '') * 1000) + '만'; }));
      if (!(v > 0 && isFinite(v))) return;
      s[id] = pts.slice(-59).concat([[d.gameDate, v]]);
      changed = true;
    });
    // Bounded: drop players whose last sample is over a year old (left the club).
    Object.keys(s).forEach(function (id) { var L = s[id], last = Array.isArray(L) && L[L.length - 1]; if (!last || !(now - dpDay(last[0]) <= 365)) { delete s[id]; changed = true; } });
    if (changed) Y.saveJson(Y.careerKey(d, 'pval'), s);
  }

  // ── tick: once per FM day / new result, never in a match ──
  var LAST = { k: '', t: 0 }, valueDay = '';
  function tick(d) {
    if (!d || !d.club) return; try { if (Y.matchOn && Y.matchOn()) return; } catch (e) { }
    var lm = d.liveMatch && d.liveMatch.match; if (lm && lm.live && !lm.done) return;
    var day = [d.career, d.club, d.gameDate].join('|');
    if (d.gameDate && d.squad && d.squad.length && day !== valueDay) { valueDay = day; try { valueTick(d); } catch (e) { } }
    var k = dkey(d); if (LAST.k === k) return; LAST.k = k; LAST.t = Date.now();
    var S = store(d), before = JSON.stringify([S.jx.last, (S.jx.broke || []).length, S.ch.init, (S.ch.done || []).length, Object.keys(S.ch.seen || {}).length, S.arc[d.season || ''] ? Object.keys(S.arc[d.season]).length : -1, S.arc.init]);
    try { jinxTick(d, S); } catch (e) { } try { chaseTick(d, S); } catch (e) { } try { arcTick(d, S); } catch (e) { }
    var after = JSON.stringify([S.jx.last, (S.jx.broke || []).length, S.ch.init, (S.ch.done || []).length, Object.keys(S.ch.seen || {}).length, S.arc[d.season || ''] ? Object.keys(S.arc[d.season]).length : -1, S.arc.init]);
    if (before !== after || JSON.stringify(S.arc[d.season || '']) !== S._ah) { S._ah = JSON.stringify(S.arc[d.season || '']); save(d); }
  }
  function wrap(fn) { return function (d) { if (!d) return ''; css(); try { tick(d); } catch (e) { } return fn(d); }; }

  document.addEventListener('toggle', function (e) { var t = e.target; if (!t || !t.getAttribute || !t.hasAttribute('data-tlfold')) return; try { localStorage.setItem('yagobi.tale.open.' + t.getAttribute('data-tlfold'), t.open ? '1' : '0'); } catch (er) { } }, true);
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-tlarc]'); if (!b) return;
    PICK = b.getAttribute('data-tlarc'); var box = b.closest('.tz-arcs'), d = Y.state && Y.state.data; if (!box || !d) return;
    var t = document.createElement('div'); t.innerHTML = arcCard(d); var n = t.firstChild; if (n) { n.open = true; box.replaceWith(n); }
  });

  // ══ 🧭 부임 전 · 부임 뒤 (join-cmp-v1, jacob 12-06 21:42 KST season-end list A1: "부임전 전적") ══════════════════
  // In the season a manager joined mid-way, FM's league line (whole season) is split at the join day: the games since come from
  // 야고비's own record, the games before = FM's total − those. Position at the join from the odds history (one point per league game).
  function joinData(d) {
    if (!d || !d.clubJoined || !d.clubJoinSea) return null;
    var me = (d.table || []).filter(function (t) { return t && t.mine; })[0]; if (!me || !(+me.played > 0)) return null;
    var post = []; try { post = (Y.seasonGames(d) || []).filter(function (m) { return m && m.lg !== false && !/컵|cup|코파|코퍼|포칼|쿠프|타사|베커|왕배|황배|copa|coppa|pokal|coupe|ta[cç]a|beker|kupa|puchar|트로피|trophy|플레이오프|play-?off|친선|friendly/i.test(m.comp || '') && m.res; }); } catch (e) { return null; }
    var cnt = function (L) { var o = { p: L.length, w: 0, d: 0, l: 0, gf: 0, ga: 0 }; L.forEach(function (m) { o[m.res === 'W' ? 'w' : m.res === 'D' ? 'd' : 'l']++; o.gf += +m.gf || 0; o.ga += +m.ga || 0; }); o.pts = o.w * 3 + o.d; return o; };
    var B = cnt(post), A = { p: +me.played || 0, w: +me.won || 0, d: +(me.drawn != null ? me.drawn : me.draw) || 0, l: +me.lost || 0, gf: +me.gf || 0, ga: +me.ga || 0 };
    A.pts = me.pts != null ? +me.pts : me.points != null ? +me.points : A.w * 3 + A.d;
    var P = { p: A.p - B.p, w: A.w - B.w, d: A.d - B.d, l: A.l - B.l, gf: A.gf - B.gf, ga: A.ga - B.ga, pts: A.pts - B.pts };
    if (P.p < 0 || P.w < 0 || P.d < 0 || P.l < 0) return null;   // the record holds more than FM's league line: no split
    var pos0 = null; try { var H = Y.oddsHistory(d) || []; H.forEach(function (x) { if (x && x.p <= P.p && x.pos) pos0 = x.pos; }); } catch (e) { }
    return { at: d.clubJoined, pre: P, post: B, pos0: P.p ? pos0 : null, pos: +me.pos || null, size: (d.table || []).length };
  }
  function joinCard(d) {
    var J = joinData(d); if (!J || !J.post.p) return '';
    var per = function (x, k) { return x.p ? x[k] / x.p : null; }, f2 = function (v) { return v == null ? '—' : (Math.round(v * 100) / 100).toFixed(2); };
    var a = per(J.pre, 'pts'), b = per(J.post, 'pts'), up = a != null && b != null ? b - a : null;
    var row = function (lbl, x, y, better) { var c = better == null ? '' : better > 0.004 ? ' g' : better < -0.004 ? ' b' : ''; return '<tr><th>' + lbl + '</th><td>' + x + '</td><td class="tz-jn' + c + '">' + y + '</td></tr>'; };
    var wdl = function (x) { return x.p ? x.w + '승 ' + x.d + '무 ' + x.l + '패' : '—'; };
    var pre = J.pre, post = J.post;
    var tbl = '<table class="tz-jt"><tr><th></th><th>부임 전</th><th>부임 뒤</th></tr>'
      + row('리그 경기', pre.p + '경기', post.p + '경기')
      + row('승 · 무 · 패', wdl(pre), wdl(post))
      + row('경기당 승점', f2(a), f2(b), up)
      + row('경기당 득점', f2(per(pre, 'gf')), f2(per(post, 'gf')), pre.p ? per(post, 'gf') - per(pre, 'gf') : null)
      + row('경기당 실점', f2(per(pre, 'ga')), f2(per(post, 'ga')), pre.p ? per(pre, 'ga') - per(post, 'ga') : null)
      + row('순위', J.pos0 ? J.pos0 + '위 (부임 때)' : '—', J.pos ? J.pos + '위 (지금)' : '—', J.pos0 && J.pos ? J.pos0 - J.pos : null) + '</table>';
    var big = '<div class="tz-big"><b>' + f2(b) + '</b><span>부임 뒤 경기당 승점' + (a != null ? ' · 부임 전 ' + f2(a) : '') + '</span></div>';
    var say = up == null ? '' : up >= 0.3 ? '부임 뒤 확실히 좋아졌어요.' : up >= 0.05 ? '조금 나아졌어요.' : up > -0.05 ? '부임 전과 비슷해요.' : '아직 부임 전보다 승점이 덜 쌓여요.';
    var sum = '<span class="tz-k">Join</span><span class="tz-h">🧭 부임 전 · 부임 뒤' + (a != null ? ' · 경기당 승점 ' + f2(a) + ' → <em class="' + (up >= 0 ? 'g' : '') + '">' + f2(b) + '</em>' : '') + '</span><span class="tz-s">' + esc(String(J.at).replace(/-/g, '.')) + ' 부임</span>';
    // right column: the two paces as bars and where each would end the season (league games = (teams − 1) × 2)
    var tot = J.size >= 4 ? (J.size - 1) * 2 : 0, left = tot ? Math.max(0, tot - pre.p - post.p) : 0, mx = Math.max(a || 0, b || 0, 1);
    var bar = function (lbl, v, cls) { return '<div class="tz-jb"><span>' + lbl + '</span><i><u class="' + cls + '" style="width:' + Math.round((v || 0) / 3 * 100) + '%"></u></i><b>' + f2(v) + '</b></div>'; };
    var side = '<div><p class="tz-sub">경기당 승점 (3점 만점)</p>' + (a != null ? bar('부임 전', a, 'pre') : '') + bar('부임 뒤', b, 'post')
      + (left && b != null ? '<p class="tz-jp">남은 리그 <b>' + left + '경기</b> · 이 페이스면 시즌 끝 약 <b>' + Math.round((J.pre.pts + J.post.pts) + b * left) + '점</b>' + (a != null ? '<br><small>부임 전 페이스였다면 약 ' + Math.round((J.pre.pts + J.post.pts) + a * left) + '점</small>' : '') + '</p>' : '') + '</div>';
    var body = big + '<div class="tz-cols">' + tbl + side + '</div><p class="tz-note">' + (say ? say + ' · ' : '') + '리그만 · 부임 전 = FM 시즌 기록 − 야고비가 저장한 부임 뒤 경기 · 순위 그래프는 분석실 › 시즌 전망</p>';
    var open = true; try { open = localStorage.getItem('yagobi.tale.open.join') !== '0'; } catch (e) { }
    return '<details class="card tz-card tz-joinc" style="margin:0 0 14px" data-tlfold="join"' + (open ? ' open' : '') + '><summary>' + sum + '</summary><div class="tz-body">' + body + '</div></details>';
  }
  CSS += '.tz-jt{width:100%;max-width:560px;border-collapse:collapse;font-size:14px;font-variant-numeric:tabular-nums;margin-top:8px}.tz-jt th,.tz-jt td{padding:6px 8px;border-top:1px solid var(--hair);text-align:right}'
    + '.tz-jb{display:grid;grid-template-columns:56px minmax(0,1fr) 40px;gap:8px;align-items:center;font-size:13px;margin:6px 0}.tz-jb span{color:var(--muted)}.tz-jb i{height:10px;border-radius:5px;background:var(--soft);overflow:hidden}.tz-jb u{display:block;height:100%;border-radius:5px;background:var(--faint)}.tz-jb u.post{background:var(--acc)}.tz-jb b{text-align:right;font-variant-numeric:tabular-nums}'
    + '.tz-jp{margin:12px 0 0;font-size:13px;line-height:1.5}.tz-jp small{color:var(--faint);font-size:12px}'
    + '.tz-jt th:first-child{text-align:left;color:var(--muted);font-weight:700}.tz-jt tr:first-child th{border-top:0;color:var(--faint);font-size:12px}.tz-jt td.tz-jn{font-weight:800}.tz-jt td.g{color:var(--ok)}.tz-jt td.b{color:var(--bad)}';

  Y.mods.tale = {
    valueTick: valueTick,
    tick: tick,
    jinx: wrap(mm('jinx', jinxCard)),
    chases: chases,
    chase: wrap(mm('chase', chaseCard)),
    joinCmp: function (d) { if (!d) return ''; css(); try { return joinCard(d); } catch (e) { return ''; } },   // join-cmp-v1
    arcs: wrap(function (d) { return arcCard(d); }),
    // 야고비 6 오늘 홈 '놀이터 소식' 줄 (mod-rooms news() calls this): short buttons only
    newsItems: function (d) {
      if (!d) return []; try { tick(d); } catch (e) { }
      // 재미 3탄: the story director folds the jinx / record / tradition lines into one '오늘의 줄거리' button
      var P = Y.mods.plot; if (P && P.newsItem) { var one = ''; try { one = P.newsItem(d); } catch (e) { } if (one) return [one]; } else if (Y.loadMod && !(Y.matchOn && Y.matchOn())) { try { Y.loadMod('plot'); } catch (e) { } }
      var out = []; try { var j = jinxNews(d); if (j) out.push(j); } catch (e) { } try { var c = chaseNews(d); if (c) out.push(c); } catch (e) { } return out; },
    // for the newspaper, 비서 and fan chat to quote (later): this season's player stories
    arcsOf: function (d) { try { return arcsOf(d).map(function (a) { return { name: cn(a.p.name), id: a.p.id, tag: ARC[a.kind][0], kind: a.kind, why: a.why }; }); } catch (e) { return []; } },
    tradOf: function (d, g) { try { return tradOf(d, g || (d.next || [])[0]).map(function (t) { return { id: t.id, t: t.t, txt: t.txt, state: t.state, n: t.n, bad: t.bad, today: t.today, seasons: t.hits.length }; }); } catch (e) { return []; } },
    jinxOf: function (d, g) { try { return jinxList(d, g || (d.next || [])[0]).map(function (j) { return { t: j.t, run: j.txt || runTxt(j.r), bad: !!j.r.bad }; }); } catch (e) { return []; } },
    _: { chases: chases, jinxList: jinxList, arcsOf: arcsOf }
  };
})();
