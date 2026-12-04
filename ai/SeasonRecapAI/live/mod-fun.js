/* Yagobi v5.25 — 재미 묶음 (mod-fun.js)
   · 📅 역사 속 오늘: once a game day, a line from 1–5 seasons ago (±3 days) out of the career match log; 그때 vs 지금.
   · ▦ 시즌 빙고: 25 cells drawn at the season's start (free centre), scored after matches only; lines pay Y코인.
   · ⚔ 더비 위크: the big-match card turns into a board in the 7 days before a derby; 자존심 걸기 pays more, never costs.
   · 🃏 감독 커리어 카드: a grade worked out from visible records only, a nickname, front + back, one card a season.
   Reads only what 야고비 already keeps (match log, ratings log, match centre records, press, squad, table).
   Nothing runs during a match; ticks only when the dashboard is read. Text comes from YG.words (mod-words.js). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.fun) return;
  var esc = Y.esc, num = Y.num || function (n) { return String(n); };
  var W = null; function words(cb) { if (Y.words) { W = Y.words; if (cb) cb(); return; } Y.loadMod('words', function () { W = Y.words; if (cb) cb(); }); }
  // pieces drawn before the words arrived are redrawn in place (no whole-screen rerender: perf gate 12-04)
  var PEND = [], pendN = 0;
  function pw(fn) { return function () { var a = arguments; if (W) return fn.apply(null, a); var h = ''; try { h = fn.apply(null, a); } catch (e) { } var id = 'yzw' + (++pendN); PEND.push({ id: id, fn: fn, a: a }); return '<div id="' + id + '" style="display:contents">' + h + '</div>'; }; }
  words(function () { setTimeout(function () { var L = PEND; PEND = []; L.forEach(function (p) { var el = document.getElementById(p.id); if (!el) return; var h = ''; try { h = p.fn.apply(null, p.a); } catch (e) { } el.outerHTML = h; }); }, 0); });

  // ── helpers ──────────────────────────────────────────────
  function key(d) { return Y.careerKey(d, 'fun'); }
  var STC = { k: '', s: null };
  function store(d) { var k = key(d); if (STC.k === k && STC.s) return STC.s; var s = Y.loadJson(k, null); if (!s || typeof s !== 'object') s = {}; s.bingo = s.bingo || {}; s.derby = s.derby || {}; s.mcard = s.mcard || { seasons: {} }; s.today = s.today || {}; STC.k = k; STC.s = s; return s; }
  var REV = 0;
  function save(d) { REV++; try { Y.saveJson(key(d), store(d)); } catch (e) { } }
  // idle cost (perf gate 12-04): a dashboard piece is drawn again only when the day, the last result or our own store changed
  var MEMO = {};
  function dkey(d) { var r = (d.recent || [])[0]; return [d.club, d.gameDate, r ? r.date + r.res : '', (d.status || {}).played, REV, W ? 1 : 0].join('|'); }
  function mm(name, fn, ex) { return function () { var a = arguments, d = a[0]; if (!d) return fn.apply(null, a); var k = dkey(d) + '|' + (ex ? ex(a) : ''), M = MEMO[name]; if (M && M.k === k) return M.h; var h = fn.apply(null, a); MEMO[name] = { k: k, h: h }; return h; }; }
  function dt(s) { var p = String(s || '').slice(0, 10).split('-'); return p.length === 3 ? Date.UTC(+p[0], +p[1] - 1, +p[2]) : NaN; }
  function days(a, b) { return Math.round((dt(b) - dt(a)) / 864e5); }
  function ymdKo(s) { var p = String(s || '').split('-'); return p.length === 3 ? p[0] + '년 ' + (+p[1]) + '월 ' + (+p[2]) + '일' : esc(s || ''); }
  function mdKo(s) { var p = String(s || '').split('-'); return p.length === 3 ? (+p[1]) + '월 ' + (+p[2]) + '일' : ''; }
  function ln(n) { try { return Y.lastName(n); } catch (e) { var p = String(n || '').split(' '); return p[p.length - 1]; } }
  function cn(n) { try { return Y.cleanName(n); } catch (e) { return String(n || ''); } }
  function log(d) { try { return Y.recordMatches(d) || []; } catch (e) { return []; } }
  function perf(d) { try { return (Y.perfAll(d).games || []); } catch (e) { return []; } }
  function mcl(d) { try { return Y.mcStore(d).list || []; } catch (e) { return []; } }
  function press(d) { try { return Y.pressAll(d); } catch (e) { return { list: [], st: { n: 0, t: {} } }; } }
  function rival(d) { var r = d.extras && d.extras.rival; return r && r.team ? r.team : ''; }
  function isFriendly(c) { return /친선|friendly/i.test(String(c || '')); }
  function isLeague(m) { return m.league === true || (m.league !== false && /리그|league|division|championship|premier/i.test(String(m.comp || '')) && !/컵|cup|trophy|shield/i.test(String(m.comp || ''))); }
  function perMatch() { var v = 0; try { v = Y.shop && Y.shop.perMatch ? Y.shop.perMatch() : 0; } catch (e) { } return Math.max(300, v || 0); }
  function grant(n, why) { var go = function () { try { if (Y.shop && Y.shop.grant) Y.shop.grant(n, why); } catch (e) { } }; if (Y.shop && Y.shop.grant) go(); else Y.loadMod('fanchat', go); }
  function toast(ic, t, s) { try { Y.toast(ic, t, s, 'club'); } catch (e) { } }
  function mcRec(d, date) { return mcl(d).filter(function (r) { return r && String(r.date || '').slice(0, 10) === date; })[0] || null; }
  function recMineHome(d, r) { return r.mineHome != null ? !!r.mineHome : r.home === d.club; }
  // goal moments of a stored match (match-centre events when the match was watched live): [{t, us}]
  function goalsOf(d, r) { if (!r || !r.ev) return []; var mh = recMineHome(d, r); return r.ev.filter(function (e) { return e.k === 'goal'; }).map(function (e) { return { t: +e.t || 0, us: e.home === mh }; }); }
  function redUs(d, r) { if (!r || !r.ev) return false; var mh = recMineHome(d, r); return r.ev.some(function (e) { return e.k === 'red' && e.home === mh; }); }
  function seasonStart(d) { var sg = []; try { sg = Y.seasonGames(d); } catch (e) { } return sg.length ? sg[0].date : String(d.gameDate || '').slice(0, 10); }

  // ── CSS (one block, injected once) ─────────────────────────
  var CSS = [
    '.yz-td{display:flex;align-items:center;gap:12px;padding:9px 14px;border:1px solid var(--line);border-left:3px solid var(--acc);border-radius:10px;background:var(--panel);margin-bottom:12px}',
    '.yz-td .yz-k{flex:none;font-size:11px;font-weight:800;letter-spacing:.04em;color:var(--acc-t,var(--acc));text-transform:uppercase}',
    '.yz-td b{font-size:14px;font-weight:800;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '.yz-td small{color:var(--faint);font-size:12px;white-space:nowrap}',
    '.yz-td .yz-sp{margin-left:auto;display:flex;gap:6px;flex:none}',
    '.yz-btn{padding:5px 11px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-size:12.5px;font-weight:700}',
    '.yz-btn:hover{border-color:rgba(var(--acc-rgb),.7)}.yz-btn.p{background:var(--acc);border-color:var(--acc);color:var(--on-acc)}.yz-btn:disabled{opacity:.45;cursor:default}',
    '.yz-x{width:28px;padding:5px 0;text-align:center}',
    '.yz-ov{position:fixed;inset:0;z-index:90;background:rgba(5,8,13,.72);display:grid;place-items:center;padding:20px}',
    '.yz-box{width:min(1040px,100%);max-height:calc(100vh - 40px);overflow:auto;background:var(--bg2,#0e1520);border:1px solid var(--line);border-radius:14px;padding:16px 18px;position:relative}',
    '.yz-box>h2{margin:0 0 12px;font-size:18px;font-weight:900;display:flex;align-items:baseline;gap:10px}.yz-box>h2 small{font-size:12px;color:var(--faint);font-weight:600}',
    '.yz-close{position:absolute;right:12px;top:12px}',
    '.yz-g3{display:grid;grid-template-columns:1fr 1.2fr .9fr;gap:12px}.yz-g2{display:grid;grid-template-columns:1.3fr 1fr;gap:12px}',
    '@media (max-width:980px){.yz-g3,.yz-g2{grid-template-columns:1fr}}',
    '.yz-c{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:12px 14px;min-width:0}',
    '.yz-c h3{margin:0 0 9px;font-size:13.5px;font-weight:800;display:flex;align-items:baseline;gap:8px}.yz-c h3 small{color:var(--faint);font-weight:600;font-size:11.5px}.yz-c h3 .r{margin-left:auto}',
    '.yz-lbl{font-size:11px;color:var(--faint);font-weight:700}',
    '.yz-tabs{display:flex;gap:4px}.yz-tabs button{padding:3px 10px;border-radius:7px;border:1px solid var(--line);background:none;color:var(--muted);font-size:12px;font-weight:800}.yz-tabs button.on{background:var(--acc);border-color:var(--acc);color:var(--on-acc)}',
    '.yz-score{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:12px;padding:8px 0}.yz-score .s{font-size:32px;font-weight:900;letter-spacing:-.02em;font-variant-numeric:tabular-nums}',
    '.yz-score .t{display:flex;flex-direction:column;align-items:center;gap:4px;font-weight:800;font-size:13px;min-width:0;text-align:center;line-height:1.25}.yz-score img{width:30px;height:30px;object-fit:contain}',
    '.yz-tbl{width:100%;border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums}.yz-tbl th{font-size:11px;color:var(--faint);font-weight:700;padding:4px 6px;border-bottom:1px solid var(--line);text-align:center}.yz-tbl td{padding:5px 6px;border-bottom:1px solid var(--hair);text-align:center}.yz-tbl td:first-child,.yz-tbl th:first-child{text-align:left;color:var(--muted)}',
    '.yz-up{color:var(--ok)}.yz-dn{color:var(--bad)}',
    '.yz-mem{display:flex;gap:10px;align-items:baseline;padding:7px 0;border-bottom:1px solid var(--hair)}.yz-mem:last-child{border:0}.yz-mem .d{flex:none;width:64px;font-size:11px;color:var(--faint);font-weight:700}.yz-mem b{font-size:13px}.yz-mem small{display:block;color:var(--faint);font-size:11.5px}',
    '.yz-chip{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:800;padding:1px 7px;border-radius:5px;border:1px solid var(--line);background:var(--soft);color:var(--muted)}.yz-chip.a{color:var(--acc-t,var(--acc));border-color:rgba(var(--acc-rgb),.4);background:rgba(var(--acc-rgb),.1)}.yz-chip.g{color:#7fe0ad;border-color:rgba(63,191,127,.35);background:rgba(63,191,127,.1)}.yz-chip.r{color:#ff9d90;border-color:rgba(229,96,79,.35);background:rgba(229,96,79,.1)}',
    // bingo
    '.yz-bg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}',
    '.yz-cell{min-height:70px;border:1px solid var(--line);border-radius:8px;background:var(--bg2,#0e1520);padding:7px 8px;display:flex;flex-direction:column;justify-content:space-between;gap:5px;position:relative;min-width:0}',
    '.yz-cell b{font-size:12px;line-height:1.3;padding-right:12px}.yz-cell small{font-size:10.5px;color:var(--faint);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.yz-cell.on{background:rgba(63,191,127,.1);border-color:rgba(63,191,127,.45)}.yz-cell.on:after{content:"";position:absolute;right:8px;top:9px;width:7px;height:7px;border-radius:50%;background:var(--ok)}',
    '.yz-cell.ln{background:rgba(var(--acc-rgb),.12);border-color:rgba(var(--acc-rgb),.7)}.yz-cell.ln:after{background:var(--acc)}',
    '.yz-cell.rc{box-shadow:inset 0 0 0 1px #4c8dff;border-color:#4c8dff}',
    '.yz-cell.fr{background:var(--soft)}.yz-cell.end b:before{content:"시즌 끝 · ";color:var(--faint);font-weight:700;font-size:10.5px}',
    '.yz-cell .pg{height:3px;border-radius:2px;background:var(--soft);overflow:hidden}.yz-cell .pg i{display:block;height:100%;background:#4c8dff}',
    '.yz-cell[data-yzrr]{cursor:pointer}.yz-cell[data-yzrr]:hover{border-color:#4c8dff}',
    '.yz-mini{display:grid;grid-template-columns:repeat(5,9px);gap:3px;flex:none}.yz-mini i{width:9px;height:9px;border-radius:2px;background:var(--soft)}.yz-mini i.on{background:var(--ok)}.yz-mini i.ln{background:var(--acc)}.yz-mini i.rc{background:#4c8dff}',
    '.yz-bgc{display:flex;align-items:center;gap:14px;cursor:pointer}.yz-bgc .n{font-size:24px;font-weight:900;line-height:1;font-variant-numeric:tabular-nums}.yz-bgc .yz-lbl{display:block;margin-top:3px}',
    // derby
    '.yz-dw{padding:0;overflow:hidden}.yz-dw-band{display:flex;align-items:center;gap:16px;padding:12px 16px;border-bottom:1px solid var(--line);background:linear-gradient(100deg,rgba(var(--acc-rgb),.12),transparent 45%)}',
    '.yz-lg{width:28px;height:28px;object-fit:contain;flex:none}.yz-lg.big{width:56px;height:56px}.yz-dw-band .yz-lg{width:40px;height:40px}.yz-dw-band .k{font-size:11px;font-weight:800;letter-spacing:.06em;color:var(--acc-t,var(--acc))}.yz-dw-band h2{margin:1px 0 0;font-size:19px;font-weight:900}.yz-dw-band p{margin:0;color:var(--muted);font-size:12px}',
    '.yz-dd{display:flex;gap:4px;margin-left:auto}.yz-dd i{font-style:normal;min-width:34px;padding:3px 5px;text-align:center;border-radius:6px;background:var(--soft);font-size:11px;font-weight:800;color:var(--faint);white-space:nowrap}.yz-dd i.p{color:var(--muted)}.yz-dd i.on{background:var(--acc);color:var(--on-acc)}',
    '.yz-dw-body{display:grid;grid-template-columns:1fr 1.15fr 1fr;gap:0}.yz-dw-body>div{padding:12px 14px;border-right:1px solid var(--hair);min-width:0}.yz-dw-body>div:last-child{border:0}',
    '@media (max-width:1180px){.yz-dw-body{grid-template-columns:1fr 1fr}.yz-dw-body>div:nth-child(2){border-right:0}.yz-dw-body>div:last-child{grid-column:1/-1;border-top:1px solid var(--hair)}}',
    '@media (max-width:760px){.yz-dw-body{grid-template-columns:1fr}.yz-dw-body>div{border-right:0;border-top:1px solid var(--hair)}.yz-dd{display:none}}',
    '.yz-dw h4{margin:0 0 8px;font-size:12.5px;font-weight:800}.yz-dw h4 small{color:var(--faint);font-weight:600;margin-left:6px}',
    '.yz-split{display:flex;height:20px;border-radius:5px;overflow:hidden;font-size:11px;font-weight:900;color:#fff}.yz-split span{display:grid;place-items:center;min-width:0}',
    '.yz-kv{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;text-align:center;margin-top:10px}.yz-kv b{display:block;font-size:20px;font-weight:900;line-height:1.1;font-variant-numeric:tabular-nums}',
    '.yz-form{display:flex;gap:3px}.yz-form i{font-style:normal;width:17px;height:17px;border-radius:4px;display:grid;place-items:center;font-size:10px;font-weight:900;color:#fff}.yz-form .W{background:var(--win)}.yz-form .D{background:var(--draw)}.yz-form .L{background:var(--loss)}',
    '.yz-tn{display:flex;gap:8px;padding:6px 0;border-bottom:1px solid var(--hair);font-size:12.5px}.yz-tn:last-of-type{border:0}.yz-tn em{flex:none;font-style:normal;font-size:11px;color:var(--faint);font-weight:700;width:30px}.yz-tn b{display:block;font-size:11.5px;color:#ff9d90}',
    '.yz-paper{margin-top:8px;padding:7px 10px;border-radius:6px;background:#f2ede2;color:#1b1b1b}.yz-paper small{display:block;font:700 10.5px/1.3 Georgia,"Batang",serif;border-bottom:1px solid #1b1b1b;padding-bottom:2px}.yz-paper b{display:block;font-size:14.5px;font-weight:900;margin-top:3px;letter-spacing:-.02em}',
    '.yz-bet{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:7px 10px;margin-bottom:5px;border-radius:8px;border:1px solid var(--line);background:var(--bg2,#0e1520);color:var(--ink)}.yz-bet b{font-size:12.5px}.yz-bet small{display:block;font-size:11px;color:var(--faint)}.yz-bet .m{margin-left:auto;font-size:12px;font-weight:900;color:var(--acc-t,var(--acc))}',
    '.yz-bet.on{border-color:var(--acc);background:rgba(var(--acc-rgb),.08)}.yz-bet:disabled{cursor:default}',
    // manager card
    '.yz-mc-wrap{display:grid;grid-template-columns:280px 280px minmax(0,1fr);gap:14px;align-items:start}@media (max-width:1100px){.yz-mc-wrap{grid-template-columns:280px minmax(0,1fr)}.yz-mc-wrap>.yz-side{grid-column:1/-1}}@media (max-width:640px){.yz-mc-wrap{grid-template-columns:1fr}}',
    '.yz-mc{height:410px;border-radius:12px;padding:16px;background:linear-gradient(180deg,#18212f,#0d131d);border:1px solid var(--tier,#8b95a5);box-shadow:inset 0 0 0 1px rgba(255,255,255,.04);display:flex;flex-direction:column;color:#eef2f8}',
    '.yz-mc .m-ovr{font-size:46px;font-weight:900;line-height:.9;color:var(--tier)}.yz-mc .m-tier{font-size:10.5px;font-weight:800;letter-spacing:.14em;color:var(--tier)}',
    '.yz-mc .m-face{width:92px;height:92px;border-radius:50%;margin:16px auto 8px;display:grid;place-items:center;font-size:30px;font-weight:900;color:var(--tier);border:1.5px solid var(--tier);background:#1c2636}',
    '.yz-mc .m-nm{text-align:center;font-size:18px;font-weight:900}.yz-mc .m-nick{text-align:center;color:var(--tier);font-weight:800;font-size:13px}.yz-mc .m-why{text-align:center;color:#8592a6;font-size:11px}',
    '.yz-mc .m-st{margin-top:auto;display:grid;grid-template-columns:1fr 1fr;gap:3px 16px}.yz-mc .m-st div{display:flex;justify-content:space-between;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.07);font-size:12.5px;color:#aab6c8}.yz-mc .m-st b{color:#eef2f8;font-size:14px;font-variant-numeric:tabular-nums}',
    '.yz-mcb{height:410px;border-radius:12px;padding:12px 13px;background:#ebe6d9;color:#1d1d1d;border:1px solid #c9bfa8;display:flex;flex-direction:column;font-variant-numeric:tabular-nums}',
    '.yz-mcb .h{display:flex;align-items:baseline;border-bottom:2px solid #1d1d1d;padding-bottom:3px}.yz-mcb .h b{font-size:15px}.yz-mcb .h span{margin-left:auto;font-size:10.5px}',
    '.yz-mcb table{width:100%;border-collapse:collapse;font-size:10.5px;margin-top:6px}.yz-mcb th{background:#1d1d1d;color:#ebe6d9;padding:3px 2px;font-size:9.5px;font-weight:700}.yz-mcb td{padding:3px 2px;text-align:center;border-bottom:1px solid #d3cab3}.yz-mcb td:first-child{text-align:left}',
    '.yz-mcb .f{font-size:10.5px;line-height:1.55;margin-top:7px;border-top:1px solid #1d1d1d;padding-top:5px}.yz-mcb .f b{font-weight:800}',
    '.yz-mcb .ft{margin-top:auto;font-size:9.5px;text-align:center;color:#666}',
    '.yz-mini-c{width:84px;height:118px;border-radius:8px;border:1px solid var(--tier,#33445e);background:#141c28;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11px;color:var(--muted)}.yz-mini-c b{font-size:22px;color:var(--tier,#eef2f8)}',
    '.yz-mini-c.no{border-style:dashed;color:var(--faint)}',
    '.yz-nick{display:flex;flex-wrap:wrap;gap:6px}.yz-nick button{padding:4px 9px;border-radius:7px;border:1px solid var(--line);background:var(--bg2,#0e1520);color:var(--muted);font-size:12px;font-weight:700}.yz-nick button.on{border-color:var(--acc);color:var(--acc-t,var(--acc));background:rgba(var(--acc-rgb),.08)}',
    '.yz-near{display:grid;grid-template-columns:minmax(0,1.2fr) 70px minmax(0,1fr);gap:8px;align-items:center;padding:4px 0;border-top:1px solid var(--hair);font-size:12px}.yz-near span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yz-near i{height:4px;border-radius:2px;background:var(--soft);overflow:hidden}.yz-near i b{display:block;height:100%;background:#4c8dff}.yz-near small{color:var(--faint);font-size:11px;text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.pc-q p .pc-rep{font-style:normal}.pc-rep u{text-decoration:none;color:var(--bad);margin-left:3px;font-weight:800}.pc-mem{display:inline-block;font-style:normal;font-size:11px;font-weight:800;color:#9cc0ff;border:1px solid rgba(76,141,255,.35);background:rgba(76,141,255,.1);border-radius:5px;padding:0 6px;margin:0 6px 0 0;vertical-align:1px}',
    '.pc-fx2{display:flex;gap:10px;font-style:normal;font-size:11px;margin-top:3px;color:var(--faint);font-weight:700}.pc-fx2 b{font-weight:800;color:var(--muted)}.pc-fx2 b.up{color:var(--ok)}.pc-fx2 b.down{color:var(--bad)}.pc-fx2 i{font-style:normal}',
    // stage: 결번식 · 퍼레이드 (calm broadcast graphic)
    '.yz-stov{background:rgba(3,5,9,.86);z-index:95}.yz-stbox{width:min(980px,100%);padding:22px 26px;background:#0b1018;border-color:rgba(233,196,106,.28)}',
    '.yz-stk{display:flex;align-items:center;gap:12px;font-size:11px;font-weight:800;letter-spacing:.2em;color:#e9c46a;text-transform:uppercase}.yz-stk i{flex:1;height:1px;background:linear-gradient(90deg,rgba(233,196,106,.7),rgba(233,196,106,.1));transform-origin:left;animation:yzLine 1.1s ease-out both}',
    '.yz-sthero{display:flex;align-items:center;gap:26px;margin:18px 0 14px;animation:yzRise .9s .35s ease-out both}',
    '.yz-bignum{font-size:150px;line-height:.82;font-weight:900;color:transparent;-webkit-text-stroke:1.5px #e9c46a;font-variant-numeric:tabular-nums;min-width:150px;text-align:center}',
    '.yz-sthn{display:flex;flex-direction:column;gap:4px;min-width:0}.yz-sthn>b{font-size:32px;font-weight:900;line-height:1.1}.yz-sthn>small{font-size:12.5px;color:var(--faint);letter-spacing:.04em}.yz-sthn>em{font-style:normal;font-size:14px;color:#e9c46a;margin-top:4px}',
    '.yz-stface .face{width:64px;height:64px;border-radius:50%;margin-bottom:4px}.yz-stcrest{width:96px;height:96px;object-fit:contain}.yz-parw{font-size:40px!important;letter-spacing:-.01em}',
    '.yz-stnums{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));border-top:1px solid rgba(255,255,255,.1);border-bottom:1px solid rgba(255,255,255,.1);animation:yzFade .6s 1.2s ease-out both}',
    '.yz-stnums span{padding:10px 12px;display:flex;flex-direction:column;gap:2px}.yz-stnums span+span{border-left:1px solid rgba(255,255,255,.07)}.yz-stnums b{font-size:26px;font-weight:900;font-variant-numeric:tabular-nums}.yz-stnums b em{font-style:normal;font-size:14px;color:var(--faint);margin-left:1px}.yz-stnums small{font-size:11px;color:var(--faint);font-weight:700}',
    '.yz-stcols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start;margin-top:14px;animation:yzFade .6s 1.6s ease-out both}@media (max-width:820px){.yz-stcols{grid-template-columns:minmax(0,1fr)}.yz-bignum{font-size:96px;min-width:96px}}',
    '.yz-stcols h4{margin:0 0 6px;font-size:12px;font-weight:800;color:var(--muted)}.yz-stcols h4 small{font-weight:600;color:var(--faint);margin-left:6px}',
    '.yz-stm{display:grid;grid-template-columns:20px minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 0;border-top:1px solid rgba(255,255,255,.06);font-size:13px}.yz-stm i{font-style:normal}.yz-stm span{font-weight:700}.yz-stm small{color:var(--faint)}',
    '.yz-paper{background:#ebe6d9;color:#1d1d1d;border-radius:6px;padding:11px 13px;font-family:Georgia,"Noto Serif KR",serif}.yz-paper small{display:block;font-size:10.5px;letter-spacing:.06em;border-bottom:1px solid #1d1d1d;padding-bottom:4px;margin-bottom:6px;font-family:inherit}.yz-paper b{display:block;font-size:19px;line-height:1.25}.yz-paper p{font-size:12.5px;line-height:1.55;margin:6px 0 0}',
    '.yz-squad{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}.yz-squad span{display:grid;grid-template-columns:22px minmax(0,1fr);column-gap:6px;padding:4px 6px;border-radius:6px;background:rgba(255,255,255,.03)}.yz-squad i{grid-row:span 2;font-style:normal;font-weight:900;color:#e9c46a;font-size:12px;align-self:center;text-align:right}.yz-squad b{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yz-squad small{font-size:10.5px;color:var(--faint)}',
    '.yz-rx{display:grid;grid-template-columns:64px minmax(0,1fr);gap:8px;padding:6px 0;border-top:1px solid rgba(255,255,255,.06);font-size:13px}.yz-rx small{color:var(--faint);font-size:11px;font-weight:700}',
    '.yz-unl{display:flex;flex-wrap:wrap;gap:6px}.yz-unl span{font-size:11.5px;padding:3px 8px;border-radius:6px;border:1px solid rgba(233,196,106,.35);color:#e9c46a}',
    '.yz-stft{display:flex;align-items:center;gap:14px;justify-content:space-between;margin-top:16px;padding-top:10px;border-top:1px solid rgba(255,255,255,.08);font-size:11.5px;color:var(--faint);animation:yzFade .5s 2s ease-out both}',
    '.yz-stft .yz-btn{flex-shrink:0;white-space:nowrap}',
    '@keyframes yzLine{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes yzRise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}@keyframes yzFade{from{opacity:0}to{opacity:1}}',
    '@media (prefers-reduced-motion:reduce){.yz-stk i,.yz-sthero,.yz-stnums,.yz-stcols,.yz-stft{animation:none}}',
    '.yz-ret{display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:9px 12px;margin:0 0 10px;border:1px solid rgba(233,196,106,.35);border-radius:10px;background:rgba(233,196,106,.04);font-size:12.5px}.yz-ret>b{font-size:14px}.yz-ret small{color:var(--faint)}',
    '.yz-num{font-style:normal;display:inline-block;min-width:24px;margin-right:6px;padding:0 5px;border:1px solid var(--warn);border-radius:5px;color:var(--warn);text-align:center;font-weight:900}',
    '.yz-vote{flex:0 1 160px;height:4px;border-radius:2px;background:var(--hair);overflow:hidden}.yz-vote i{display:block;height:100%;background:#e9c46a}.yz-pct{font-variant-numeric:tabular-nums}',
    '.yz-retn{margin-left:auto;cursor:help;font-size:11px}.yz-ret.dec .yz-retn{margin-left:0}',
    '.yz-btn.pri{border-color:var(--warn);color:var(--warn)}',
    '.yz-wallg{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}.yz-wc{text-align:left;padding:9px 11px;border-radius:9px;border:1px solid rgba(233,196,106,.35);background:rgba(255,255,255,.02);color:var(--text);display:flex;flex-direction:column;gap:2px;cursor:pointer}.yz-wc small{font-size:10.5px;color:var(--faint)}.yz-wc b{font-size:14px}.yz-wc b em{font-style:normal;color:var(--warn)}.yz-wc span{font-size:11.5px;color:var(--muted)}.yz-wc:hover{border-color:#e9c46a}',
    '.yz-srow{display:grid;grid-template-columns:64px minmax(0,1fr) 30px 40px;gap:8px;align-items:center;padding:3px 0;font-size:12px}.yz-srow small{color:var(--faint);font-size:11px}.yz-srow i{height:5px;border-radius:3px;background:rgba(255,255,255,.06);overflow:hidden}.yz-srow u{display:block;height:100%;background:#e9c46a;opacity:.75}.yz-srow b{text-align:right;font-variant-numeric:tabular-nums}.yz-srow em{font-style:normal;color:var(--faint);font-size:11px}',
    // card sets · awakened
    '.yz-setg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}@media (max-width:1500px){.yz-setg{grid-template-columns:minmax(0,1fr)}}',
    '.yz-set{border:1px solid var(--line);border-radius:10px;padding:10px 11px;background:rgba(255,255,255,.015)}.yz-set.done{border-color:rgba(233,196,106,.55)}',
    '.yz-set-h{display:flex;align-items:baseline;gap:8px}.yz-set-h b{font-size:13.5px}.yz-set-n{margin-left:auto;font-size:17px;font-weight:900;font-variant-numeric:tabular-nums}.yz-set-n small{font-size:11px;color:var(--faint);font-weight:700}.yz-set-h em{font-style:normal;font-size:11px;font-weight:800;color:var(--warn)}',
    '.yz-set-bar{height:3px;border-radius:2px;background:var(--hair);margin:6px 0 8px;overflow:hidden}.yz-set-bar i{display:block;height:100%;background:var(--acc)}.yz-set.done .yz-set-bar i{background:#e9c46a}',
    '.yz-sls{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}@media (max-width:760px){.yz-sls{grid-template-columns:repeat(3,minmax(0,1fr))}}',
    '.yz-sl{border:1px dashed var(--line);border-radius:7px;padding:5px 6px;min-height:58px;display:flex;flex-direction:column;gap:1px;min-width:0;color:var(--faint)}.yz-sl i{font-style:normal;font-size:14px;opacity:.45}.yz-sl b{font-size:11.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yz-sl small{font-size:10.5px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.yz-sl.on{border-style:solid;border-color:rgba(var(--acc-rgb),.45);background:rgba(var(--acc-rgb),.06);color:var(--text)}.yz-sl.on i{opacity:1}.yz-sl.on small{color:var(--muted)}',
    '.yz-set-tot{font-size:12px;font-weight:800;color:var(--muted);margin-left:6px}',
    '.yz-aws{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}',
    '.yz-aw{position:relative;border-radius:11px;padding:11px 12px;background:linear-gradient(160deg,#1a1f2e,#11151f);border:1px solid transparent;background-clip:padding-box;box-shadow:0 0 0 1px rgba(233,196,106,.5),inset 0 1px 0 rgba(255,255,255,.05)}',
    '.yz-aw::before{content:"";position:absolute;inset:0;border-radius:11px;pointer-events:none;background:linear-gradient(115deg,transparent 30%,rgba(201,182,255,.10) 45%,rgba(233,196,106,.12) 55%,transparent 70%)}',
    '.yz-aw-h{display:flex;justify-content:space-between;align-items:baseline}.yz-aw-h span{font-size:10px;font-weight:900;letter-spacing:.18em;color:#e9c46a}.yz-aw-h small{font-size:10.5px;color:var(--faint)}',
    '.yz-aw>b{display:block;font-size:16px;font-weight:900;margin-top:4px}.yz-aw-s{display:block;font-size:11px;color:var(--faint);margin-bottom:6px}',
    '.yz-aw-m{display:grid;grid-template-columns:18px minmax(0,1fr) auto;gap:6px;align-items:center;padding:4px 0;border-top:1px solid rgba(255,255,255,.06);font-size:12px}.yz-aw-m i{font-style:normal}.yz-aw-m span{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yz-aw-m small{color:var(--faint);font-size:10.5px}',
    '.yz-aw-near{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline;margin-top:10px;padding-top:8px;border-top:1px solid var(--hair);font-size:12px}.yz-aw-near>b{font-size:11.5px;color:var(--muted)}.yz-aw-near small{color:var(--faint)}',
    '.yz-hint{color:var(--faint);font-size:11.5px;margin:6px 0 0}'
  ].join('\n');
  function css() { if (document.getElementById('yz-css')) return; var s = document.createElement('style'); s.id = 'yz-css'; s.textContent = CSS; document.head.appendChild(s); }
  css();

  // ════ 📅 역사 속 오늘 ════════════════════════════════════
  var TD_LINES = [
    'W+derby+late|{opp} 더비에서 {min}분 결승골로 {sc} 승리했어요.',
    'W+derby|라이벌 {opp:을/를} {sc}로 눌렀어요.',
    'L+derby|{opp} 더비에서 {sc}로 졌어요. 아직 잊지 않았죠.',
    'W+late|{min}분 결승골로 {opp:을/를} {sc}로 이겼어요.',
    'W+comeback|{opp}에게 먼저 맞고도 {sc}로 뒤집었어요.',
    'W+big|{opp:을/를} {sc}로 크게 이겼어요.',
    'W+big|{opp}전 {sc} 대승이 있던 날이에요.',
    'W+final|{comp} 결승에서 {opp:을/를} 꺾었어요.',
    'L+final|{comp} 결승에서 {opp}에게 졌어요.',
    'W+clean+away|{opp} 원정에서 {sc} 무실점 승리.',
    'W+clean|{opp:을/를} {sc}로 막고 이겼어요.',
    'W+star|{star:이/가} 빛난 {opp}전 {sc} 승리.',
    'W+away|{opp} 원정에서 {sc}로 이겼어요.',
    'W|{opp}전 {sc} 승리가 있었어요.',
    'W|이맘때 {opp:을/를} {sc}로 잡았어요.',
    'D+late|{opp}전 막판 동점골로 {sc}.',
    'D|{opp:와/과} {sc}로 비겼어요.',
    'L+big|{opp}에게 {sc}로 크게 졌어요. 그날 이후 많이 달라졌죠.',
    'L+blown|{opp}전 리드를 지키지 못하고 {sc}로 졌어요.',
    'L|{opp}에게 {sc}로 졌던 날이에요.',
    'first|{club}에서 감독님의 첫 경기가 있었어요. {opp}전 {sc}.'
  ];
  function matchTags(d, m) {
    var t = {}; t[m.res] = 1; t[m.home ? 'home' : 'away'] = 1;
    if (Math.abs(m.gf - m.ga) >= 3) t.big = 1; if (m.ga === 0 && m.res === 'W') t.clean = 1;
    if (m.opp === rival(d)) t.derby = 1;
    if (/결승|final/i.test(m.comp || '') && !/준결승|semi/i.test(m.comp || '')) t.final = 1;
    var r = mcRec(d, m.date), G = goalsOf(d, r);
    if (G.length) {
      var last = G[G.length - 1], first = G[0];
      if (m.res === 'W' && last.us && last.t >= 85 && m.gf - m.ga === 1) { t.late = 1; t.min = last.t; }
      if (m.res === 'D' && last.us && last.t >= 85) { t.late = 1; t.min = last.t; }
      if (m.res === 'W' && !first.us) t.comeback = 1;
      if (m.res === 'L' && first.us) t.blown = 1;
    }
    if (r && r.potm) t.starN = cn(r.potm);
    return t;
  }
  function tdScore(t, m) { return (t.derby ? 6 : 0) + (t.final ? 6 : 0) + (t.late ? 4 : 0) + (t.comeback ? 4 : 0) + (t.big ? 3 : 0) + (t.first ? 5 : 0) + (m.res === 'W' ? 2 : m.res === 'L' ? 0.5 : 1) + (t.clean ? 1 : 0); }
  // every memory near this calendar day: 1–5 seasons back (±3 days); in the first season, a month back
  function tdFind(d) {
    var now = String(d.gameDate || '').slice(0, 10); if (!/^\d{4}-\d\d-\d\d$/.test(now)) return [];
    var L = log(d).filter(function (m) { return m && m.date && m.date < now && !isFriendly(m.comp); }), out = [];
    var firstOf = {}; L.forEach(function (m) { if (!firstOf[m.club]) firstOf[m.club] = m; });
    L.forEach(function (m) {
      var gap = days(m.date, now), yrs = Math.round(gap / 365.25), off = Math.abs(gap - yrs * 365.25);
      var agoTxt = null, k = 0;
      if (yrs >= 1 && yrs <= 5 && off <= 3.5) { agoTxt = yrs + '년 전'; k = yrs; }
      if (!agoTxt) return;
      var t = matchTags(d, m); if (firstOf[m.club] === m) t.first = 1;
      out.push({ m: m, t: t, ago: agoTxt, k: k, s: tdScore(t, m) - k * 0.2 });
    });
    if (!out.length && !L.some(function (m) { return days(m.date, now) >= 330; })) {
      L.forEach(function (m) { var gap = days(m.date, now); if (gap >= 27 && gap <= 33) { var t = matchTags(d, m); if (firstOf[m.club] === m) t.first = 1; out.push({ m: m, t: t, ago: '한 달 전', k: 0, s: tdScore(t, m) }); } });
    }
    // press quotes from a year ago (what was said), as extra memories
    try {
      press(d).list.forEach(function (e) {
        if (!e.done || !e.head || !e.date) return; var gap = days(e.date, now), yrs = Math.round(gap / 365.25);
        if (yrs >= 1 && yrs <= 5 && Math.abs(gap - yrs * 365.25) <= 3.5) out.push({ press: e, ago: yrs + '년 전', k: yrs, s: 1.5 });
      });
    } catch (e) { }
    try { var S0 = store(d); Object.keys(S0.parade || {}).forEach(function (k) { var P = S0.parade[k]; if (!P || !P.date || P.club !== d.club) return; var gap = days(P.date, now), yrs = Math.round(gap / 365.25);
        if (yrs >= 1 && yrs <= 5 && Math.abs(gap - yrs * 365.25) <= 3.5) out.push({ sp: P.title + ' 확정. ' + (P.pts != null ? '승점 ' + P.pts + ', ' : '') + P.w + '승 ' + P.dr + '무 ' + P.l + '패로 해낸 그날', par: k, ago: yrs + '년 전', k: yrs, s: 20 }); });
      Object.keys((S0.ret && S0.ret.done) || {}).forEach(function (n0) { var R = S0.ret.done[n0]; if (!R || !R.date || R.club !== d.club) return; var gap = days(R.date, now), yrs = Math.round(gap / 365.25);
        if (yrs >= 1 && yrs <= 5 && Math.abs(gap - yrs * 365.25) <= 3.5) out.push({ sp: n0 + '번이 ' + R.n + '의 번호로 영원히 남은 날', ret: n0, ago: yrs + '년 전', k: yrs, s: 18 }); }); } catch (e) { }
    out.sort(function (a, b) { return b.s - a.s; });
    return out;
  }
  function tdLine(d, x) {
    if (!W) return '';
    if (x.sp) return x.sp;
    if (x.press) return '기자회견 · ' + x.press.head;
    var m = x.m, t = x.t, V = { ago: x.ago, opp: m.opp, sc: m.gf + '-' + m.ga, comp: m.comp || '', min: t.min || '', star: t.starN ? ln(t.starN) : '', club: m.club || d.club };
    var tg = {}; Object.keys(t).forEach(function (k) { if (t[k] && k !== 'min' && k !== 'starN') tg[k] = 1; }); if (t.starN) tg.star = 1;
    return W.fill(W.picker({ chan: 'today', id: m.date + '|' + m.opp, tags: tg })(TD_LINES), V, true);
  }
  function tdPick(d) {
    var S = store(d), now = String(d.gameDate || '').slice(0, 10);
    if (S.today.date === now && S.today.c) return S.today;
    var L = tdFind(d); if (!L.length) { S.today = { date: now, c: null }; return S.today; }
    var best = L.filter(function (x) { return x.sp; })[0] || L.filter(function (x) { return x.m; })[0] || L[0];
    S.today = { date: now, c: best.m ? { date: best.m.date, opp: best.m.opp } : best.sp ? { par: best.par || '', ret: best.ret || '' } : { press: best.press.id }, line: tdLine(d, best), ago: best.ago, hid: false };
    save(d); return S.today;
  }
  function tdStrip(d) {
    if (!W) return '';
    var T = tdPick(d); if (!T || !T.c || T.hid || !T.line) return '';
    var m = T.c.date ? log(d).filter(function (x) { return x.date === T.c.date && x.opp === T.c.opp; })[0] : null;
    return '<div class="yz-td"><span class="yz-k">' + esc(T.ago) + ' 오늘</span><b title="' + esc(T.line) + '">' + esc(T.line) + '</b>' + (m ? '<small>' + ymdKo(m.date) + ' · ' + esc(m.comp || '') + '</small>' : '') + '<span class="yz-sp">' + (m ? '<button type="button" class="yz-btn" data-yztd="open">그날 기록</button>' : T.c.par ? '<button type="button" class="yz-btn" data-yzpar="' + esc(T.c.par) + '">그날 카드</button>' : T.c.ret ? '<button type="button" class="yz-btn" data-yzret="' + esc(T.c.ret) + '">결번식 다시 보기</button>' : '') + '<button type="button" class="yz-btn yz-x" data-yztd="x" title="오늘은 숨기기" aria-label="숨기기">✕</button></span></div>';
  }
  function finalOf(d, season, club) { var L = (d.seasonLines || []).filter(function (s) { return s.season === season && (!club || !s.club || cn(s.club) === cn(club) || true); }); return L[0] || null; }
  function lineOfSeason(L) { return L ? { pos: L.pos, ppg: L.played ? (L.points / L.played) : null, gf: L.played ? L.gf / L.played : null, ga: L.played ? L.ga / L.played : null, fin: true } : null; }
  function nowLine(d) { var s = d.status || {}; return s.played ? { pos: s.position, ppg: s.points / s.played, gf: s.goalsFor / s.played, ga: s.goalsAgainst / s.played } : null; }
  function tdPop(d, which) {
    var L = tdFind(d).filter(function (x) { return x.m; }); if (!L.length) return;
    var yrs = []; L.forEach(function (x) { if (yrs.indexOf(x.ago) < 0) yrs.push(x.ago); });
    var cur = which && yrs.indexOf(which) >= 0 ? which : (store(d).today.ago && yrs.indexOf(store(d).today.ago) >= 0 ? store(d).today.ago : yrs[0]);
    var pick = L.filter(function (x) { return x.ago === cur; })[0], m = pick.m, r = mcRec(d, m.date);
    var mineHome = m.home, us = { n: m.club || d.club, logo: '' }, them = { n: m.opp };
    var logo = function (team) { try { return Y.teamLogo(d, team, 'yz-lg'); } catch (e) { return ''; } };
    var left = mineHome ? us.n : them.n, right = mineHome ? them.n : us.n, ls = mineHome ? m.gf : m.ga, rs = mineHome ? m.ga : m.gf;
    var box = '<div class="yz-lbl">' + ymdKo(m.date) + ' · ' + esc(m.comp || '') + ' · ' + (m.home ? '홈' : '원정') + '</div>'
      + '<div class="yz-score"><div class="t">' + logo(left) + esc(left) + '</div><div class="s">' + ls + ' - ' + rs + '</div><div class="t">' + logo(right) + esc(right) + '</div></div>'
      + (r && r.scorers ? '<p class="yz-hint" style="margin:0 0 6px">득점 · ' + esc(String(r.scorers)) + '</p>' : '')
      + '<div style="display:flex;gap:6px;flex-wrap:wrap">' + (r && r.potm ? '<span class="yz-chip a">MOM ' + esc(ln(r.potm)) + (r.potmRating ? ' ' + num(r.potmRating, 1) : '') + '</span>' : '') + (pick.t.derby ? '<span class="yz-chip r">더비</span>' : '') + (pick.t.late ? '<span class="yz-chip">' + pick.t.min + '분 결승골</span>' : '') + (pick.t.comeback ? '<span class="yz-chip g">역전승</span>' : '') + (r && r.att ? '<span class="yz-chip">관중 ' + num(r.att) + '</span>' : '') + '</div>';
    // 그때 (that season, final) vs 지금 (this season so far)
    var then = lineOfSeason(finalOf(d, m.season)), nw = nowLine(d), same = m.season === d.season;
    var row = function (lab, a, b, fmt, lowGood) { if (a == null || b == null) return ''; var df = b - a, good = lowGood ? df < 0 : df > 0; return '<tr><td>' + lab + '</td><td>' + fmt(a) + '</td><td><b>' + fmt(b) + '</b></td><td class="' + (Math.abs(df) < 1e-9 ? '' : good ? 'yz-up' : 'yz-dn') + '">' + (Math.abs(df) < 1e-9 ? '–' : (df > 0 ? '▲' : '▼') + fmt(Math.abs(df))) + '</td></tr>'; };
    var f1 = function (x) { return num(x, 2); };
    var rowPos = function (a, b) { if (a == null || b == null) return ''; var df = a - b; return '<tr><td>리그 순위</td><td>' + a + '위</td><td><b>' + b + '위</b></td><td class="' + (df > 0 ? 'yz-up' : df < 0 ? 'yz-dn' : '') + '">' + (df ? Math.abs(df) + '계단 ' + (df > 0 ? '↑' : '↓') : '–') + '</td></tr>'; };
    var xiThen = [], kept = 0;
    if (r) { var men = (recMineHome(d, r) ? r.hMen : r.aMen) || []; xiThen = men.slice(0, 11).map(function (p) { return cn(p && p.name); }).filter(Boolean); var sq = {}; (d.squad || []).forEach(function (p) { sq[cn(p.name)] = 1; }); kept = xiThen.filter(function (n) { return sq[n]; }).length; }
    var cmp = !same && then && nw ? '<table class="yz-tbl"><tr><th></th><th>' + esc(m.season) + ' (최종)</th><th>지금</th><th></th></tr>' + rowPos(then.pos, nw.pos) + row('경기당 승점', then.ppg, nw.ppg, f1) + row('경기당 득점', then.gf, nw.gf, f1) + row('경기당 실점', then.ga, nw.ga, f1, true) + (xiThen.length >= 9 ? '<tr><td>그날 선발 중 남은 선수</td><td colspan="2"><b>' + xiThen.length + '명 중 ' + kept + '명</b></td><td></td></tr>' : '') + '</table>'
      : '<p class="yz-hint">' + (same ? '같은 시즌이라 비교는 시즌이 끝난 뒤에 보여요.' : '그 시즌 최종 기록이 아직 없어요.') + '</p>';
    var others = tdFind(d).filter(function (x) { return x !== pick && !(x.m && x.m === m); }).slice(0, 5);
    var oth = others.length ? others.map(function (x) { if (x.press) return '<div class="yz-mem"><span class="d">' + esc(x.ago) + '<br>' + mdKo(x.press.date) + '</span><div><b>' + esc(x.press.head) + '</b><small>기자회견 · ' + esc(x.press.opp || '') + '</small></div></div>'; var mm = x.m; return '<div class="yz-mem"><span class="d">' + esc(x.ago) + '<br>' + mdKo(mm.date) + '</span><div><b>' + esc(mm.opp) + ' ' + mm.gf + '-' + mm.ga + ' ' + ({ W: '승', D: '무', L: '패' }[mm.res] || '') + '</b><small>' + esc(mm.comp || '') + (mm.club && mm.club !== d.club ? ' · ' + esc(mm.club) + ' 시절' : '') + '</small></div></div>'; }).join('') : '<p class="yz-hint">이 주에 다른 기록은 아직 없어요.</p>';
    var html = '<h2>' + esc(cur) + ' 오늘<small>' + esc(store(d).today.line || '') + '</small></h2><button type="button" class="yz-btn yz-x yz-close" data-yzclose="1" aria-label="닫기">✕</button>'
      + '<div class="yz-g3"><div class="yz-c"><h3>그날의 경기' + (yrs.length > 1 ? '<span class="r yz-tabs">' + yrs.map(function (y) { return '<button type="button" data-yztdy="' + esc(y) + '" class="' + (y === cur ? 'on' : '') + '">' + esc(y) + '</button>'; }).join('') + '</span>' : '') + '</h3>' + box + '</div>'
      + '<div class="yz-c"><h3>그때 vs 지금<small>' + (same ? '' : '그 시즌 최종 · 이번 시즌 지금까지') + '</small></h3>' + cmp + '</div>'
      + '<div class="yz-c"><h3>이 주의 다른 기억</h3>' + oth + '</div></div>';
    openOv('yz-td-ov', html);
  }
  function openOv(id, html) {
    var o = document.getElementById(id); if (!o) { o = document.createElement('div'); o.id = id; o.className = 'yz-ov'; o.setAttribute('role', 'dialog'); document.body.appendChild(o); o.addEventListener('click', function (e) { if (e.target === o || (e.target.closest && e.target.closest('[data-yzclose]'))) closeOv(id); }); }
    o.innerHTML = '<div class="yz-box">' + html + '</div>';
    if (!o._k) { o._k = function (e) { if (e.key === 'Escape') closeOv(id); }; document.addEventListener('keydown', o._k); }
  }
  function closeOv(id) { var o = document.getElementById(id); if (!o) return; if (o._k) document.removeEventListener('keydown', o._k); o.remove(); }

  // ════ ▦ 시즌 빙고 ═════════════════════════════════════════
  // ctx is worked out once per tick from the season's games.
  function bgCtx(d) {
    var from = seasonStart(d), SG = []; try { SG = Y.seasonGames(d).filter(function (m) { return !isFriendly(m.comp); }); } catch (e) { }
    var P = perf(d).filter(function (g) { return g.date >= from && !isFriendly(g.comp); });
    var R = mcl(d).filter(function (r) { return r.date && String(r.date).slice(0, 10) >= from && !isFriendly(r.comp); });
    var sq = d.squad || [], st = d.status || {}, rec = d.records || {}, games = Math.max(10, ((+st.size || 20) - 1) * 2);
    var tbl = {}; (d.table || []).forEach(function (t) { tbl[t.team] = t.pos; });
    return { d: d, SG: SG, P: P, R: R, sq: sq, st: st, rec: rec, games: games, tbl: tbl, from: from, k: games / 38, ended: !!d.seasonComplete || (st.played && st.size && st.played >= games) };
  }
  function run(list, f) { var b = 0, c = 0; list.forEach(function (m) { if (f(m)) { c++; if (c > b) b = c; } else c = 0; }); return b; }
  function sc(n, k) { return Math.max(1, Math.round(n * k)); }
  var BG = [
    { id: 'hat', t: '해트트릭', n: 1, v: function (c) { return c.P.filter(function (g) { return (g.ps || []).some(function (x) { return x.g >= 3; }); }).length; } },
    { id: 'cs3', t: '3경기 연속 무실점', n: 3, v: function (c) { return run(c.SG, function (m) { return m.ga === 0; }); } },
    { id: 'late', t: '85분 이후 결승골', n: 1, v: function (c) { return c.R.filter(function (r) { var G = goalsOf(c.d, r); if (!G.length) return false; var l = G[G.length - 1], us = G.filter(function (g) { return g.us; }).length, th = G.length - us; return l.us && l.t >= 85 && us - th === 1; }).length; } },
    { id: 'ten', t: '퇴장 나와도 승리', n: 1, v: function (c) { return c.R.filter(function (r) { var mh = recMineHome(c.d, r), w = mh ? r.hs > r['as'] : r['as'] > r.hs; return w && redUs(c.d, r); }).length; } },
    { id: 'away3', t: '원정 3연승', n: 3, v: function (c) { return run(c.SG.filter(function (m) { return !m.home; }), function (m) { return m.res === 'W'; }); } },
    { id: 'youth', t: '유스 2명 1군 데뷔', n: 2, v: function (c) { var y = (c.d.youth || {}).debuts; return Array.isArray(y) ? y.length : +y || 0; } },
    { id: 'derby', t: '라이벌전 승리', n: 1, v: function (c) { var rv = rival(c.d); return rv ? c.SG.filter(function (m) { return m.opp === rv && m.res === 'W'; }).length : 0; }, ok: function (d) { return !!rival(d); } },
    { id: 'comeback', t: '먼저 맞고 역전승', n: 1, v: function (c) { return c.R.filter(function (r) { var G = goalsOf(c.d, r); if (G.length < 2 || G[0].us) return false; var us = G.filter(function (g) { return g.us; }).length; return us > G.length - us; }).length; } },
    { id: 'g15', t: function (n) { return '한 선수 리그 ' + n + '골'; }, n: function (c) { return sc(15, c.k); }, v: function (c) { return Math.max.apply(null, c.sq.map(function (p) { return p.goals || 0; }).concat([0])); }, who: function (c) { var p = c.sq.slice().sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); })[0]; return p ? ln(p.name) : ''; } },
    { id: 'w10', t: '1-0 승리 4번', n: 4, v: function (c) { return c.SG.filter(function (m) { return m.gf === 1 && m.ga === 0; }).length; } },
    { id: 'cup3', t: '컵 대회 3승', n: 3, v: function (c) { return c.SG.filter(function (m) { return !isLeague(m) && m.res === 'W'; }).length; } },
    { id: 'win4', t: '4연승', n: 4, v: function (c) { return Math.max(+c.rec.longestWin || 0, run(c.SG, function (m) { return m.res === 'W'; })); } },
    { id: 'g5', t: '한 경기 5골', n: 1, v: function (c) { return c.SG.filter(function (m) { return m.gf >= 5; }).length; } },
    { id: 'dl', t: '마감 직전 영입', n: 1, v: function (c) { return ((c.d.market || {}).arrivals || []).filter(function (t) { var md = String(t.date || '').slice(5, 10); return t.date >= c.from && /^(08-(29|30|31)|09-0[12]|01-(29|30|31)|02-0[12])$/.test(md); }).length; } },
    { id: 'a10', t: function (n) { return '한 선수 ' + n + '도움'; }, n: function (c) { return sc(10, c.k); }, v: function (c) { return Math.max.apply(null, c.sq.map(function (p) { return p.assists || 0; }).concat([0])); }, who: function (c) { var p = c.sq.slice().sort(function (a, b) { return (b.assists || 0) - (a.assists || 0); })[0]; return p ? ln(p.name) : ''; } },
    { id: 'prophet', t: '기자회견 예언 적중', n: 1, v: function (c) { return press(c.d).list.filter(function (e) { return e.kind === 'pre' && e.verdict && e.vmood > 0 && e.date >= c.from; }).length; } },
    { id: 'home8', t: function (n) { return '홈 ' + n + '경기 연속 무패'; }, n: function (c) { return sc(8, c.k); }, v: function (c) { return run(c.SG.filter(function (m) { return m.home; }), function (m) { return m.res !== 'L'; }); } },
    { id: 'vet', t: '33세 이상 선수 골', n: 1, v: function (c) { return c.P.filter(function (g) { return (g.ps || []).some(function (x) { return x.age >= 33 && x.g > 0; }); }).length; } },
    { id: 'cs10', t: function (n) { return '클린시트 ' + n + '번'; }, n: function (c) { return sc(10, c.k); }, v: function (c) { return Math.max(+c.rec.cleanSheets || 0, c.SG.filter(function (m) { return m.ga === 0; }).length); } },
    { id: 'r9', t: '평점 9.0 이상', n: 1, v: function (c) { return c.P.filter(function (g) { return (g.ps || []).some(function (x) { return x.r >= 9; }); }).length; } },
    { id: 'big3', t: '3골 차 이상 승리', n: 1, v: function (c) { return c.SG.filter(function (m) { return m.gf - m.ga >= 3; }).length; } },
    { id: 'unb8', t: function (n) { return n + '경기 연속 무패'; }, n: function (c) { return sc(8, c.k); }, v: function (c) { return Math.max(+c.rec.longestUnbeaten || 0, run(c.SG, function (m) { return m.res !== 'L'; })); } },
    { id: 'teen', t: '19세 이하 선수 골', n: 1, v: function (c) { return c.P.filter(function (g) { return (g.ps || []).some(function (x) { return x.age && x.age <= 19 && x.g > 0; }); }).length; } },
    { id: 'spread', t: '골 넣은 선수 10명', n: 10, v: function (c) { return c.sq.filter(function (p) { return p.goals > 0; }).length; } },
    { id: 'top4', t: '상위 4팀 상대 승리', n: 1, v: function (c) { return c.SG.filter(function (m) { return m.res === 'W' && c.tbl[m.opp] && c.tbl[m.opp] <= 4; }).length; } },
    { id: 'brace', t: '한 경기 2골 5번', n: 5, v: function (c) { var n = 0; c.P.forEach(function (g) { (g.ps || []).forEach(function (x) { if (x.g >= 2) n++; }); }); return n; } },
    { id: 'nolose2', t: '2연패 없이 시즌 끝', n: 1, end: true, v: function (c) { return run(c.SG, function (m) { return m.res === 'L'; }) >= 2 ? -1 : c.ended ? 1 : 0; } },
    { id: 'pos', t: function (n) { return '리그 ' + n + '위 이내'; }, end: true, n: function (c, s) { return s.posN || Math.max(1, Math.round((+c.st.size || 20) / 2)); }, v: function (c, s) { var p = +c.st.position || 99, n = s.posN || 10; return c.ended ? (p <= n ? 1 : -1) : 0; }, now: function (c) { return c.st.position ? '지금 ' + c.st.position + '위' : ''; } },
    { id: 'goals', t: function (n) { return '리그 ' + n + '골'; }, n: function (c) { return sc(60, c.k); }, v: function (c) { return +c.st.goalsFor || 0; } }
  ];
  function bgDef(id) { return BG.filter(function (b) { return b.id === id; })[0]; }
  function bgSeasonKey(d) { return String(d.club || '') + '|' + String(d.season || ''); }
  function bgBoard(d, c) {
    var S = store(d), k = bgSeasonKey(d), B = S.bingo[k];
    if (B && B.cells && B.cells.length === 25) return B;
    var seed = W ? W.seed(k + (d.career || '')) : 7, pool = BG.filter(function (b) { return !b.ok || b.ok(d); }).map(function (b, i) { return { b: b, r: (seed * (i + 13) * 2654435761 >>> 0) % 1000 }; }).sort(function (a, b) { return a.r - b.r; }).map(function (x) { return x.b.id; });
    var pick = pool.slice(0, 24);
    // the season-end cells sit in the corners, so they decide the corner bonus
    var lastLine = (d.seasonLines || []).filter(function (x) { return !x.current && x.played; }).slice(-1)[0], size = +(d.status || {}).size || 20;
    var posN = lastLine && lastLine.division === d.division ? Math.max(1, Math.min(size, lastLine.pos - 2)) : Math.max(1, Math.round(size / 2));
    var cells = pick.slice(0, 12).concat(['free']).concat(pick.slice(12, 24));
    B = S.bingo[k] = { cells: cells, made: d.gameDate, posN: posN, paid: 0, rr: {}, done: {} };
    // keep only this and the previous season
    var ks = Object.keys(S.bingo); if (ks.length > 3) ks.slice(0, ks.length - 3).forEach(function (x) { delete S.bingo[x]; });
    save(d); return B;
  }
  function bgState(d) {
    var c = bgCtx(d), B = bgBoard(d, c), out = [];
    B.cells.forEach(function (id, i) {
      if (id === 'free') { out.push({ i: i, id: id, free: 1, on: 1, t: '개막', sub: '무료 칸' }); return; }
      var b = bgDef(id); if (!b) { out.push({ i: i, id: id, on: 0, t: '–', sub: '' }); return; }
      var n = typeof b.n === 'function' ? b.n(c, B) : b.n, v = 0; try { v = b.v(c, B); } catch (e) { v = 0; }
      var on = B.done[id] ? 1 : b.end ? (v > 0 ? 1 : 0) : (v >= n ? 1 : 0);
      if (on && !B.done[id]) { B.done[id] = d.gameDate || 1; B.dirty = 1; }
      var t = typeof b.t === 'function' ? b.t(n) : b.t, sub = '';
      if (on) sub = B.done[id] && B.done[id] !== 1 ? mdKo(B.done[id]) + ' 달성' : '달성';
      else if (b.end) sub = v < 0 ? '실패' : (b.now ? b.now(c) : '시즌 끝에 판정');
      else sub = (b.who && v > 0 ? b.who(c) + ' ' : '') + Math.max(0, v) + ' / ' + n;
      out.push({ i: i, id: id, on: on, fail: b.end && v < 0, end: !!b.end, t: t, sub: sub, p: !on && !b.end && n > 1 ? Math.min(1, Math.max(0, v) / n) : 0 });
    });
    var LINES = []; for (var r = 0; r < 5; r++) { LINES.push([0, 1, 2, 3, 4].map(function (x) { return r * 5 + x; })); LINES.push([0, 1, 2, 3, 4].map(function (x) { return x * 5 + r; })); }
    LINES.push([0, 6, 12, 18, 24]); LINES.push([4, 8, 12, 16, 20]);
    var lines = 0, reach = [], inLine = {};
    LINES.forEach(function (L, li) { var miss = L.filter(function (i) { return !out[i].on; }); if (!miss.length) { lines++; L.forEach(function (i) { inLine[i] = 1; }); } else if (miss.length === 1 && !out[miss[0]].fail) reach.push({ cell: miss[0], line: li }); });
    out.forEach(function (x) { x.ln = inLine[x.i] ? 1 : 0; x.rc = reach.some(function (r) { return r.cell === x.i; }) ? 1 : 0; });
    var corners = [0, 4, 20, 24].filter(function (i) { return out[i].on; }).length, n = out.filter(function (x) { return x.on; }).length;
    return { B: B, cells: out, lines: lines, reach: reach, corners: corners, n: n };
  }
  function lineName(li) { return li < 10 ? (li % 2 === 0 ? (Math.floor(li / 2) + 1) + '행' : (Math.floor(li / 2) + 1) + '열') : '대각선'; }
  // pay for new lines (first three at a match's pay each, later ones at half), the blackout at five
  function bgPay(d) {
    var G = bgState(d), B = G.B, paid = B.paid || 0;
    if (G.lines > paid) {
      var y = 0; for (var l = paid + 1; l <= G.lines; l++) y += Math.round(perMatch() * (l <= 3 ? 1 : 0.5));
      B.paid = G.lines; save(d); grant(y, '시즌 빙고');
      toast('▦', '빙고 ' + G.lines + '줄', 'Y코인 +' + num(y) + (G.reach.length ? ' · 한 칸 남은 줄 ' + G.reach.length + '개' : ''));
    }
    if (G.n === 25 && !B.all) { B.all = d.gameDate || 1; save(d); var y2 = perMatch() * 5; grant(y2, '시즌 빙고 25칸'); toast('▦', '빙고판 전부 채움', '칭호 "빙고 마스터" · Y코인 +' + num(y2)); }
    if (G.corners === 4 && !B.cor) { B.cor = 1; save(d); var y3 = perMatch(); grant(y3, '빙고 모서리'); toast('▦', '빙고 모서리 4칸', 'Y코인 +' + num(y3)); }
    if (B.dirty) { delete B.dirty; save(d); }
    // a reach is told once a cell
    var said = B.said = B.said || {}; G.reach.forEach(function (r) { var c = G.cells[r.cell]; if (!said[c.id]) { said[c.id] = 1; save(d); toast('▦', '빙고 리치 · ' + lineName(r.line), '"' + c.t + '" 한 칸이면 줄 완성'); } });
  }
  function bgCells(G, rr) {
    return '<div class="yz-bg">' + G.cells.map(function (x) {
      var cls = 'yz-cell' + (x.free ? ' fr' : '') + (x.on ? ' on' : '') + (x.ln ? ' ln' : '') + (x.rc && !x.on ? ' rc' : '') + (x.end ? ' end' : '');
      var can = rr && !x.on && !x.free && !x.end;
      return '<div class="' + cls + '"' + (can ? ' data-yzrr="' + x.i + '" title="눌러서 이 칸 바꾸기"' : '') + '><b>' + esc(x.t) + '</b><small class="' + (x.fail ? 'yz-dn' : '') + '">' + esc(x.sub) + '</small>' + (x.p ? '<div class="pg"><i style="width:' + Math.round(x.p * 100) + '%"></i></div>' : '') + '</div>';
    }).join('') + '</div>';
  }
  function bgMonth(d) { return String(d.gameDate || '').slice(0, 7); }
  function bgView(d) {
    if (!W) return '<div class="card"><p class="empty">불러오는 중…</p></div>';
    var G = bgState(d), B = G.B, can = !B.rr[bgMonth(d)] && !d.seasonComplete, rrOn = !!ST.rr && can;
    var pm = perMatch(), rows = [['빙고 1줄', '경기 보수 ×1', G.lines >= 1], ['빙고 2줄', '+ ×1', G.lines >= 2], ['빙고 3줄', '+ ×1', G.lines >= 3], ['4줄부터', '줄마다 ×0.5', G.lines >= 4], ['모서리 4칸', '+ ×1', !!B.cor], ['25칸 전부', '×5 · 칭호', !!B.all]];
    return '<div class="yz-g2"><div class="yz-c"><h3>' + esc(String(d.season || '')) + ' 시즌 빙고<small>' + esc(d.club || '') + ' · 경기가 끝난 뒤에만 채점</small><span class="r" style="display:flex;gap:6px"><span class="yz-chip a">빙고 ' + G.lines + '줄</span><span class="yz-chip">' + G.n + ' / 25</span></span></h3>' + bgCells(G, rrOn)
      + (rrOn ? '<p class="yz-hint">바꿀 칸을 누르세요 · 다시 누르면 취소</p>' : '') + '</div>'
      + '<div style="display:grid;gap:12px;align-content:start"><div class="yz-c"><h3>보상<small>Y코인 · 게임 속 화폐 · 한 경기 보수 ' + num(pm) + '</small></h3><table class="yz-tbl"><tr><th>달성</th><th>보상</th><th></th></tr>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + (r[2] ? '<span class="yz-chip g">받음</span>' : '') + '</td></tr>'; }).join('') + '</table></div>'
      + '<div class="yz-c"><h3>한 칸 남은 줄<small>채우면 줄 완성</small></h3>' + (G.reach.length ? G.reach.slice(0, 4).map(function (r) { var c = G.cells[r.cell]; return '<div class="yz-mem"><span class="d">' + lineName(r.line) + '</span><div><b>' + esc(c.t) + '</b><small>' + esc(c.sub) + '</small></div></div>'; }).join('') : '<p class="yz-hint">아직 없어요.</p>') + '</div>'
      + '<div class="yz-c" style="display:flex;align-items:center;gap:10px"><div><b style="font-size:13px">칸 바꾸기</b><p class="yz-hint" style="margin:2px 0 0">한 달에 한 번 · 시즌 끝 판정 칸은 못 바꿔요</p></div><button type="button" class="yz-btn' + (rrOn ? ' p' : '') + '" data-yzrrgo="1" style="margin-left:auto"' + (can ? '' : ' disabled') + '>' + (can ? (rrOn ? '취소' : '이번 달 1번') : '이번 달은 썼어요') + '</button></div></div></div>';
  }
  function bgReroll(d, i) {
    var G = bgState(d), B = G.B, x = G.cells[i]; if (!x || x.on || x.free || x.end || B.rr[bgMonth(d)]) return;
    var used = {}; B.cells.forEach(function (id) { used[id] = 1; }); Object.keys(B.gone || {}).forEach(function (id) { used[id] = 1; });
    var c = bgCtx(d), cand = BG.filter(function (b) { if (used[b.id] || b.end || (b.ok && !b.ok(d))) return false; var n = typeof b.n === 'function' ? b.n(c, B) : b.n, v = 0; try { v = b.v(c, B); } catch (e) { } return v < n; });
    if (!cand.length) { toast('▦', '바꿀 칸이 없어요', '남은 후보가 없어요'); return; }
    var nb = cand[(W ? W.seed(d.gameDate + i) : i) % cand.length];
    B.gone = B.gone || {}; B.gone[B.cells[i]] = 1; B.cells[i] = nb.id; B.rr[bgMonth(d)] = 1; save(d); ST.rr = 0;
  }
  function bgCard(d) {
    if (!W) return '';
    var G = bgState(d);
    return '<div class="card yz-bgcard"><h3>시즌 빙고<small>' + G.n + ' / 25칸</small></h3><div class="yz-bgc" data-yzgo="bingo" title="눌러서 빙고판 보기"><div class="yz-mini">' + G.cells.map(function (x) { return '<i class="' + (x.ln ? 'ln' : x.on ? 'on' : x.rc ? 'rc' : '') + '"></i>'; }).join('') + '</div>'
      + '<div><span class="n">' + G.lines + '<small style="font-size:13px;color:var(--faint)">줄</small></span><span class="yz-lbl">' + (G.reach.length ? '한 칸 남은 줄 ' + G.reach.length + '개' : '빙고판 보기 →') + '</span></div>'
      + '</div>' + (function () { var near = G.cells.filter(function (x) { return !x.on && x.p > 0; }).sort(function (a, b) { return (b.rc - a.rc) || (b.p - a.p); }).slice(0, 3); return near.length ? '<div style="margin-top:8px">' + near.map(function (x) { return '<div class="yz-near"><span>' + esc(x.t) + '</span><i><b style="width:' + Math.round(x.p * 100) + '%"></b></i><small>' + esc(x.sub) + '</small></div>'; }).join('') + '</div>' : ''; })() + '</div>';
  }

  // ════ ⚔ 더비 위크 ═════════════════════════════════════════
  var TAUNT = [
    'lastL|지난번 {last} 기억나? 이번에도 똑같이 해 줄게',
    'lastL|{club} 팬들 아직도 그 경기 얘기하면 조용해지던데 ㅋ',
    'lastW|지난번 {last}? 운 좋았지. 두 번은 없다',
    'lastW|그 경기 하나로 몇 달을 우려먹냐',
    'wrun|{run}연승? 하위권만 잡은 거잖아',
    'wrun|연승 기록 이번 주에 끝내 줄게',
    'lrun|요즘 폼 보니까 걱정이 안 되네',
    'lrun|감독 경질설 돌던데 더비 끝나고 짐 싸는 거 아님?',
    'quote|너네 감독이 "{quote}"래 ㅋㅋ 캡처 완료',
    'quote|"{quote}" 이 말 경기 끝나고도 할 수 있나 보자',
    'home|원정석 꽉 채워서 간다. 홈에서 지면 얼마나 아플까',
    'away|우리 홈에 오는 거 무섭지 않냐',
    'top|순위표 위에 있다고 다가 아니지',
    'low|강등권 걱정이나 해',
    '이 동네 주인이 누군지 이번 주말에 다시 알려 줄게',
    '더비는 순위 상관없다. 우리가 이긴다',
    '{opp} 팬들은 일주일 전부터 목 풀고 있다',
    '이번 주는 출근길도 우리 색깔이다',
    '너네 유니폼 색 보기만 해도 피곤함',
    '스코어 예측: 우리 2, 너네 0. 끝'
  ];
  var RPAPER = [
    'lastW|"{opp} 복수의 날" 지난 패배 설욕 노린다',
    'lastL|"{club}? 지난번처럼만 하면 된다"',
    'wrun|"{club} 연승? 더비는 다르다"',
    '"이 도시의 주인은 하나" 더비 D-{dd}',
    '"{opp} 감독, 필승 선언" 선수단 결의',
    '"원정석 매진" {opp} 팬들 대이동'
  ];
  var BETS = [['win', '이기기만', '라이벌전 보너스', 1.5], ['clean', '무실점 승리', '성공하면 상대 팬 사과문', 2.5], ['two', '2골 차 이상 승리', '실패하면 상대 팬이 사흘 놀려요 · 코인은 그대로', 4]];
  function dwKey(g) { return g.date + '|' + g.opp; }
  function dwLog(d, opp) { return log(d).filter(function (m) { return m.opp === opp && !isFriendly(m.comp); }); }
  function dwBoard(d, bm, extra) {
    if (!W) return '';
    var g = bm.g, opp = g.opp, L = dwLog(d, opp), S = store(d), st = S.derby[dwKey(g)] || {};
    var w = 0, dr = 0, l = 0, gf = 0, ga = 0; L.forEach(function (m) { if (m.res === 'W') w++; else if (m.res === 'L') l++; else dr++; gf += m.gf; ga += m.ga; });
    var n = Math.max(1, L.length), last = L[L.length - 1], big = L.filter(function (m) { return m.res === 'W'; }).sort(function (a, b) { return (b.gf - b.ga) - (a.gf - a.ga); })[0];
    var runNow = 0, rr = null; L.slice().reverse().some(function (m) { if (rr === null) rr = m.res === 'W' ? 'W' : 'X'; if ((m.res === 'W') === (rr === 'W')) { runNow++; return false; } return true; });
    var s9 = d.status || {}, tags = {}; if (last) tags[last.res === 'L' ? 'lastL' : last.res === 'W' ? 'lastW' : 'lastD'] = 1; if ((+s9.winRun || 0) >= 3) tags.wrun = 1; if (/LL$/.test(String(s9.form || ''))) tags.lrun = 1; tags[g.home ? 'home' : 'away'] = 1;
    var tbl = {}; (d.table || []).forEach(function (t) { tbl[t.team] = t.pos; }); if (s9.position && tbl[opp] && s9.position < tbl[opp]) tags.top = 1; if (s9.position && s9.size && s9.position > s9.size - 4) tags.low = 1;
    var quote = ''; try { var pq = press(d).list.filter(function (e) { return e.done && e.club === d.club && /bold|provoke/.test(e.tone) && e.head && days(e.date, d.gameDate) <= 35; }).slice(-1)[0]; if (pq) { var qq = (pq.qs || []).filter(function (q) { return q.pick >= 0 && /bold|provoke/.test(q.o[q.pick].tone); })[0]; quote = qq ? qq.o[qq.pick].t : ''; } } catch (e) { }
    if (quote) tags.quote = 1;
    var dd = Math.max(0, bm.days), V = { opp: opp, club: shortClub(d.club), last: last ? last.gf + '-' + last.ga : '', run: s9.winRun || '', quote: quote, dd: dd };
    // the taunts of the week: one more each day (seeded per day so the list grows, never reshuffles)
    var shown = Math.min(4, 8 - dd), feed = [];
    for (var i = 0; i < shown; i++) { var day = 7 - i; if (day < dd) break; var pk = W.picker({ chan: 'derby.fan', id: dwKey(g) + '|' + day, tags: tags }); feed.push({ day: day, who: fanNick(opp, day), t: W.fill(pk(TAUNT), V) }); }
    feed.reverse();
    var paperL = W.fill(W.picker({ chan: 'derby.paper', id: dwKey(g), tags: tags })(RPAPER), V);
    var foe = dwFoe(d, opp);
    var pills = ''; for (var x = 7; x >= 0; x--) pills += '<i class="' + (x === dd ? 'on' : x > dd ? 'p' : '') + '">' + (x === 0 ? 'D-DAY' : 'D-' + x) + '</i>';
    var logo = function (t) { try { return Y.teamLogo(d, t, 'yz-lg'); } catch (e) { return ''; } };
    var bet = st.bet || '', locked = dd === 0 && Y.matchOn && Y.matchOn();
    var revenge = last && last.res === 'L';
    var odds = extra && extra.o ? '<span class="yz-chip">승리 확률 ' + Math.round(extra.o.win * 100) + '%</span>' : '';
    return '<div class="card yz-dw" data-yzdw="' + esc(dwKey(g)) + '"><div class="yz-dw-band">' + logo(d.club) + '<div style="min-width:0"><div class="k">DERBY WEEK · ' + (g.home ? '홈' : '원정') + '</div><h2>' + esc(shortClub(d.club)) + ' <span style="color:var(--faint);font-weight:600">vs</span> ' + esc(opp) + '</h2><p>' + esc(g.comp || '') + ' · ' + mdKo(g.date) + (tbl[opp] ? ' · 상대 ' + tbl[opp] + '위' : '') + '</p></div>' + logo(opp)
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-left:8px">' + (revenge ? '<span class="yz-chip r">복수전 · 지난 맞대결 ' + last.gf + '-' + last.ga + ' 패</span>' : '') + odds + '</div><div class="yz-dd">' + pills + '</div></div>'
      + '<div class="yz-dw-body"><div><h4>맞대결 기록<small>야고비가 본 경기 · 커리어 전체</small></h4>'
      + (L.length ? '<div class="yz-split"><span style="width:' + (w * 100 / n) + '%;background:#2f6fe0">' + (w ? w + '승' : '') + '</span><span style="width:' + (dr * 100 / n) + '%;background:var(--draw)">' + (dr ? dr + '무' : '') + '</span><span style="width:' + (l * 100 / n) + '%;background:#c94434">' + (l ? l + '패' : '') + '</span></div>'
        + '<div class="yz-kv"><div><b>' + gf + '<small style="font-size:12px;color:var(--faint)">:' + ga + '</small></b><span class="yz-lbl">득 : 실</span></div><div><b>' + L.length + '</b><span class="yz-lbl">경기</span></div><div><b>' + (big ? big.gf + '-' + big.ga : '–') + '</b><span class="yz-lbl">최다 점수 차 승</span></div></div>'
        + '<div style="display:flex;align-items:center;gap:8px;margin-top:10px"><span class="yz-lbl">최근 5번</span><span class="yz-form">' + L.slice(-5).map(function (m) { return '<i class="' + m.res + '">' + m.res + '</i>'; }).join('') + '</span><span class="yz-lbl">← 오래된 순</span></div>'
        : '<p class="yz-hint">야고비가 본 맞대결이 아직 없어요. 이번이 첫 기록이에요.</p>')
      + (foe ? '<div style="margin-top:10px"><span class="yz-lbl">상대 경계 1호</span><div style="font-size:12.5px;margin-top:3px"><b>' + esc(foe.n) + '</b> <span style="color:var(--faint)">우리 상대로 ' + foe.g + '골</span></div></div>' : '') + '</div>'
      + '<div><h4>상대 팬 도발<small>하루에 하나씩 쌓여요</small></h4>' + feed.map(function (f) { return '<div class="yz-tn"><em>D-' + f.day + '</em><div><b>' + esc(f.who) + '</b>' + f.t + '</div></div>'; }).join('')
      + '<div class="yz-paper"><small>' + esc(opp) + ' 크로니클 · 상대 지역판</small><b>' + paperL + '</b></div></div>'
      + '<div><h4>자존심 걸기<small>하나만 · 실패해도 코인은 그대로</small></h4>' + BETS.map(function (b) { return '<button type="button" class="yz-bet' + (bet === b[0] ? ' on' : '') + '" data-yzbet="' + b[0] + '"' + (locked || st.done ? ' disabled' : '') + '><div><b>' + b[1] + '</b><small>' + b[2] + '</small></div><span class="m">×' + b[3] + '</span></button>'; }).join('')
      + '<div class="yz-lbl" style="margin-top:6px">이기면</div><div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:4px">' + (revenge ? '<span class="yz-chip a">복수 성공 배지</span>' : '') + '<span class="yz-chip a">더비 승리 카드</span><span class="yz-chip g">Y코인 ' + num(Math.round(perMatch() * (bet ? BETS.filter(function (b) { return b[0] === bet; })[0][3] : 1.5))) + '</span></div></div></div></div>';
  }
  var FANP = ['원정석', '골목', '{o}토박이', '{o}만세', 'since19', '북쪽스탠드', '{o}원정대', '시즌권'];
  function fanNick(opp, i) { var s = (W ? W.seed(opp + i) : i), p = FANP[s % FANP.length].replace('{o}', shortClub(opp)); return p + ((Math.imul(s, 2654435761) >>> 0) % 90 + 10); }
  function shortClub(n) { n = String(n || ''); var p = n.split(' '); return p.length > 1 && p[p.length - 1].length >= 3 ? p[p.length - 1] : n; }
  function dwFoe(d, opp) { var by = {}; mcl(d).forEach(function (r) { var mh = recMineHome(d, r), them = mh ? r.away : r.home; if (them !== opp) return; ((mh ? r.aMen : r.hMen) || []).forEach(function (p) { if (p && p.name && p.goals > 0) by[cn(p.name)] = (by[cn(p.name)] || 0) + p.goals; }); }); var best = null; Object.keys(by).forEach(function (k) { if (!best || by[k] > best.g) best = { n: k, g: by[k] }; }); return best && best.g >= 2 ? best : null; }
  // after the derby: settle the bet, a revenge note, three days of taunts after a loss
  function dwTick(d) {
    var rv = rival(d); if (!rv) return; var S = store(d), ch = false;
    log(d).filter(function (m) { return m.opp === rv && days(m.date, d.gameDate) >= 0 && days(m.date, d.gameDate) <= 10; }).forEach(function (m) {
      var k = m.date + '|' + m.opp, st = S.derby[k] = S.derby[k] || {}; if (st.done) return;
      var prev = dwLog(d, rv).filter(function (x) { return x.date < m.date; }).slice(-1)[0];
      var ok = st.bet === 'clean' ? m.res === 'W' && m.ga === 0 : st.bet === 'two' ? m.res === 'W' && m.gf - m.ga >= 2 : m.res === 'W';
      var mult = ok ? (BETS.filter(function (b) { return b[0] === (st.bet || 'win'); })[0] || BETS[0])[3] : m.res === 'W' ? 1.5 : 0;
      st.done = d.gameDate; st.res = m.res; st.sc = m.gf + '-' + m.ga; st.ok = ok ? 1 : 0; st.rev = prev && prev.res === 'L' && m.res === 'W' ? 1 : 0; ch = true;
      if (mult > 0) { var y = Math.round(perMatch() * mult); st.y = y; grant(y, '더비 위크'); }
      toast(m.res === 'W' ? '⚔' : '·', m.res === 'W' ? (st.rev ? '복수 성공 · ' : '더비 승리 · ') + m.gf + '-' + m.ga : '더비 ' + (m.res === 'D' ? '무승부' : '패배') + ' · ' + m.gf + '-' + m.ga, st.bet && st.bet !== 'win' ? (ok ? '자존심 걸기 성공' : '자존심 걸기 실패 · 코인은 그대로') + (st.y ? ' · Y코인 +' + num(st.y) : '') : st.y ? 'Y코인 +' + num(st.y) : '');
    });
    var ks = Object.keys(S.derby); if (ks.length > 30) ks.sort().slice(0, ks.length - 30).forEach(function (k) { delete S.derby[k]; });
    if (ch) save(d);
  }
  // the week after a lost derby: a short band of the rival fans' jokes
  function dwAfter(d) {
    if (!W) return ''; var rv = rival(d); if (!rv) return ''; var S = store(d);
    var m = log(d).filter(function (x) { return x.opp === rv && days(x.date, d.gameDate) >= 0 && days(x.date, d.gameDate) <= 3; }).slice(-1)[0]; if (!m) return '';
    var st = S.derby[m.date + '|' + m.opp] || {};
    var L = m.res === 'L' ? ['{opp} 팬: 사흘 동안은 이 얘기만 할 거임 ㅋ', '{opp} 팬: 더비 {sc}, 액자에 걸었다', '{opp} 팬: 다음 맞대결까지 조용히 있어라'] : m.res === 'W' && st.ok && st.bet === 'clean' ? ['{opp} 팬 사과문: 무실점으로 진 건 인정합니다. 이번 주는 조용히 있겠습니다', '{opp} 팬 사과문: 큰소리친 거 취소합니다'] : m.res === 'W' ? ['{opp} 팬: 운이 좋았네… 다음엔 없다', '{opp} 팬: …더비 얘기는 하지 말자'] : [];
    if (!L.length) return '';
    var t = W.fill(W.picker({ chan: 'derby.after', id: m.date + '|' + m.opp })(L), { opp: rv, sc: m.gf + '-' + m.ga });
    return '<div class="yz-td" style="border-left-color:' + (m.res === 'L' ? 'var(--bad)' : 'var(--ok)') + '"><span class="yz-k" style="color:' + (m.res === 'L' ? 'var(--bad)' : 'var(--ok)') + '">더비 ' + (m.res === 'W' ? (st.rev ? '복수 성공' : '승리') : m.res === 'D' ? '무승부' : '그 후') + '</span><b>' + t + '</b><small>' + esc(rv) + ' ' + m.gf + '-' + m.ga + '</small></div>';
  }

  // ════ 🃏 감독 커리어 카드 ══════════════════════════════════
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function scale(x, lo, hi) { return Math.round(clamp(45 + (x - lo) / (hi - lo) * 50, 40, 99)); }
  function mcStats(d) {
    var L = log(d).filter(function (m) { return !isFriendly(m.comp); }), n = L.length;
    var w = L.filter(function (m) { return m.res === 'W'; }).length, dr = L.filter(function (m) { return m.res === 'D'; }).length;
    var gf = 0, ga = 0; L.forEach(function (m) { gf += m.gf; ga += m.ga; });
    var lines = (d.seasonLines || []).filter(function (s) { return s.played; });
    if (lines.length) { var tp = 0, tg = 0, ta = 0, tw = 0, td = 0; lines.forEach(function (s) { tp += s.played; tg += s.gf; ta += s.ga; tw += s.won; td += s.drawn; }); if (tp > n) { n = tp; gf = tg; ga = ta; w = tw; dr = td; } }
    var gpg = n ? gf / n : 1.3, apg = n ? ga / n : 1.3, ppg = n ? (w * 3 + dr) / n : 1.3;
    var youthN = 0; try { var y = (d.youth || {}).debuts; youthN = Array.isArray(y) ? y.length : +y || 0; } catch (e) { }
    var sq = d.squad || [], mins = 0, ym = 0; sq.forEach(function (p) { if (p.minutes > 0) { mins += p.minutes; if (p.age && p.age <= 21) ym += p.minutes; } });
    var buys = 0, bsum = 0; try { (Y.gradeSignings ? Y.gradeSignings(d) : []).forEach(function (x) { if (x.key !== 'wait' && x.key !== 'gone') { buys++; bsum += x.score || 0; } }); } catch (e) { }
    var P = press(d), pn = P.st.n || 0, hit = P.st.hit || 0, back = P.st.back || 0;
    var rv = rival(d), RL = rv ? L.filter(function (m) { return m.opp === rv; }) : [], rw = RL.filter(function (m) { return m.res === 'W'; }).length, rl = RL.filter(function (m) { return m.res === 'L'; }).length;
    var tro = +d.trophyTotal || (d.trophies || []).reduce(function (a, t) { return a + (t.seasons || []).length; }, 0);
    var promo = (d.careerSeasons || []).filter(function (s) { return /승격/.test(s.outcome || ''); }).length;
    var st = {
      att: scale(gpg, 0.8, 2.3), def: scale(-apg, -1.9, -0.6), yth: scale(youthN * 4 + (mins ? ym / mins * 100 : 0), 0, 40),
      xfr: buys ? scale(bsum / buys, -2, 3) : 60, tlk: scale(Math.min(pn, 60) / 60 * 2 + hit - back * 0.5, 0, 5), riv: RL.length ? scale((rw - rl) / RL.length, -0.6, 0.6) : 60
    };
    var base = (st.att + st.def) * 0.25 + st.yth * 0.1 + st.xfr * 0.1 + st.tlk * 0.05 + st.riv * 0.05 + scale(ppg, 0.9, 2.3) * 0.2;
    var ovr = Math.round(clamp(base + Math.min(8, tro * 1.5) + Math.min(4, promo * 2), 40, 99));
    return { st: st, ovr: ovr, n: n, w: w, d: dr, l: n - w - dr, gf: gf, ga: ga, ppg: ppg, gpg: gpg, apg: apg, youthN: youthN, tro: tro, promo: promo, pn: pn, hit: hit, rw: rw, rl: rl, RL: RL.length, buys: buys };
  }
  function tierOf(o) { return o >= 85 ? ['LEGEND', '#c9b6ff'] : o >= 75 ? ['GOLD', '#e9c46a'] : o >= 65 ? ['SILVER', '#c3cbd6'] : ['BRONZE', '#cf9466']; }
  function nickList(d, M) {
    var c = shortClub(d.club), out = [];
    if (M.st.xfr >= 75) out.push([c + '의 연금술사', '영입 성적이 좋아요']);
    if (M.youthN >= 3 || M.st.yth >= 75) out.push(['유스 아빠', '유스 데뷔 ' + M.youthN + '명']);
    if (M.st.def >= 75) out.push(['통곡의 벽', '경기당 실점 ' + num(M.apg, 2)]);
    if (M.st.att >= 75) out.push(['공격 축구 신봉자', '경기당 ' + num(M.gpg, 2) + '골']);
    if (M.hit >= 2) out.push(['예언가', '기자회견 예언 적중 ' + M.hit + '번']);
    if (M.RL >= 3 && M.rw > M.rl) out.push(['더비의 사나이', '라이벌전 ' + M.rw + '승 ' + M.rl + '패']);
    if (M.tro >= 3) out.push(['우승 청부사', '트로피 ' + M.tro + '개']);
    if (M.promo >= 1) out.push(['승격 전문가', '승격 ' + M.promo + '번']);
    var late = 0; try { mcl(d).forEach(function (r) { var G = goalsOf(d, r); var l = G[G.length - 1]; if (l && l.us && l.t >= 88) late++; }); } catch (e) { } if (late >= 3) out.push(['극장골 장인', '88분 이후 골로 끝난 경기 ' + late + '번']);
    var one = log(d).filter(function (m) { return m.gf === 1 && m.ga === 0; }).length; if (one >= 6) out.push(['1-0 장인', '1-0 승리 ' + one + '번']);
    if (!out.length) out.push([c + '의 감독', '기록이 쌓이면 별명이 생겨요']);
    return out;
  }
  function mgrName(d) { var n = ''; try { n = (d.manager && (d.manager.name || d.manager)) || d.managerName || ''; } catch (e) { } return String(n || '감독'); }
  function initials(n) { var p = String(n || '').trim().split(/\s+/); return p.length > 1 ? (p[0].charAt(0) + p[p.length - 1].charAt(0)).toUpperCase() : String(n || 'M').slice(0, 2); }
  function mcSnap(d) {
    // keep one card a season (the grade at the season's end; the current season updates until then)
    var S = store(d), M = mcStats(d), sea = String(d.season || ''); if (!sea) return M;
    var cur = S.mcard.seasons[sea]; if (!cur || !cur.fixed) { S.mcard.seasons[sea] = { o: M.ovr, club: shortClub(d.club), fixed: d.seasonComplete ? 1 : 0 }; if (!cur || cur.o !== M.ovr || (d.seasonComplete && !cur.fixed)) save(d); }
    return M;
  }
  function mcView(d) {
    var M = mcSnap(d), S = store(d), T = tierOf(M.ovr), nicks = nickList(d, M), pick = nicks.filter(function (x) { return x[0] === S.mcard.nick; })[0] || nicks[0], name = mgrName(d);
    var lab = [['att', '공격'], ['def', '수비'], ['yth', '육성'], ['xfr', '이적'], ['tlk', '입담'], ['riv', '라이벌']];
    var front = '<div class="yz-mc" style="--tier:' + T[1] + '"><div style="display:flex;align-items:flex-start"><div><div class="m-ovr">' + M.ovr + '</div><div class="m-tier">MANAGER · ' + T[0] + '</div></div><div style="margin-left:auto;text-align:right">' + (function () { try { return Y.teamLogo(d, d.club, 'yz-lg'); } catch (e) { return ''; } })() + '<div class="yz-lbl" style="margin-top:4px">' + esc(String(d.season || '')) + '</div></div></div>'
      + '<div class="m-face">' + (name === '감독' ? (function () { try { return Y.teamLogo(d, d.club, 'yz-lg big'); } catch (e) { return ''; } })() || 'M' : esc(initials(name))) + '</div><div class="m-nm">' + esc(name === '감독' ? shortClub(d.club) + ' 감독' : name) + '</div><div class="m-nick">"' + esc(pick[0]) + '"</div><div class="m-why">' + esc(pick[1]) + '</div>'
      + '<div class="m-st">' + lab.map(function (x) { return '<div><span>' + x[1] + '</span><b>' + M.st[x[0]] + '</b></div>'; }).join('') + '</div></div>';
    var lines = (d.seasonLines || []).filter(function (s) { return s.played; }).slice(-7), cs = d.careerSeasons || [];
    var tw = 0, td = 0, tl = 0; lines.forEach(function (s) { tw += s.won; td += s.drawn; tl += s.lost; });
    var div = function (s) { return esc(String(s.division || '').replace(/프리미어 ?리그|Premier League/, 'PL').replace(/EFL /, '').replace(/챔피언십|Championship/, 'CH').replace(/리그 원|League One/, 'L1').replace(/리그 투|League Two/, 'L2').slice(0, 6)); };
    var best = null; log(d).forEach(function (m) { var s = (m.gf - m.ga) + (m.opp === rival(d) ? 2 : 0); if (m.res === 'W' && (!best || s > best.s)) best = { m: m, s: s }; });
    var most = (d.squad || []).slice().sort(function (a, b) { return (b.apps || 0) - (a.apps || 0); })[0];
    var pq = press(d).list.filter(function (e) { return e.done && e.head && e.verdict && e.vmood > 0; }).slice(-1)[0];
    var back = '<div class="yz-mcb"><div class="h"><b>' + esc(name === '감독' ? shortClub(d.club) + ' 감독' : name) + '</b><span>감독 커리어</span></div><div style="font-size:10.5px;margin:5px 0 0">' + esc((cs.length ? cs.map(function (s) { return s.club; }).filter(function (c, i, a) { return a.indexOf(c) === i; }).join(' → ') : d.club || '')) + ' · 트로피 ' + M.tro + ' · 승격 ' + M.promo + '</div>'
      + '<table><tr><th>시즌</th><th>리그</th><th>순위</th><th>승</th><th>무</th><th>패</th><th>승률</th></tr>' + lines.map(function (s) { return '<tr><td>' + esc(String(s.season).replace(/^20/, '').replace('/20', '-').replace('/', '-')) + '</td><td>' + div(s) + '</td><td>' + (s.pos || '') + '</td><td>' + s.won + '</td><td>' + s.drawn + '</td><td>' + s.lost + '</td><td>' + (s.played ? (s.won / s.played).toFixed(3).replace(/^0/, '') : '') + '</td></tr>'; }).join('')
      + (lines.length > 1 ? '<tr><td><b>통산</b></td><td></td><td></td><td><b>' + tw + '</b></td><td><b>' + td + '</b></td><td><b>' + tl + '</b></td><td><b>' + ((tw + td + tl) ? (tw / (tw + td + tl)).toFixed(3).replace(/^0/, '') : '') + '</b></td></tr>' : '') + '</table>'
      + '<div class="f">' + (best ? '<b>명경기</b> ' + esc(best.m.opp) + ' ' + best.m.gf + '-' + best.m.ga + ' (' + esc(String(best.m.date).slice(0, 7).replace('-', '.')) + ')<br>' : '') + (most ? '<b>최다 출전</b> ' + esc(ln(most.name)) + ' ' + (most.apps || 0) + '경기 (이번 시즌)<br>' : '') + '<b>경기당</b> 득점 ' + num(M.gpg, 2) + ' · 실점 ' + num(M.apg, 2) + ' · 승점 ' + num(M.ppg, 2) + '<br>' + (M.RL ? '<b>라이벌전</b> ' + M.rw + '승 ' + (M.RL - M.rw - M.rl) + '무 ' + M.rl + '패<br>' : '') + (pq ? '<b>말말말</b> "' + esc(pq.head.slice(0, 38)) + '" (적중)' : '<b>기자회견</b> ' + M.pn + '번') + '</div>'
      + '<div class="ft">보이는 기록으로만 계산 · 숨은 능력치 안 씀</div></div>';
    var seas = Object.keys(S.mcard.seasons).sort().slice(-6);
    var coll = seas.map(function (k) { var x = S.mcard.seasons[k], t = tierOf(x.o); return '<div class="yz-mini-c" style="--tier:' + t[1] + '"><b>' + x.o + '</b><span>' + esc(k.replace(/^20/, '').replace('/20', '-')) + '</span><span style="font-size:10px;color:var(--faint)">' + (x.fixed ? t[0] : '진행 중') + '</span></div>'; }).join('') + '<div class="yz-mini-c no"><b>?</b><span>다음 시즌</span></div>';
    var side = '<div class="yz-side" style="display:grid;gap:12px;align-content:start"><div class="yz-c"><h3>시즌 카드<small>시즌이 끝나면 그 시즌 등급으로 고정</small></h3><div style="display:flex;gap:8px;flex-wrap:wrap">' + coll + '</div></div>'
      + '<div class="yz-c"><h3>별명<small>기록이 바뀌면 후보도 바뀌어요</small></h3><div class="yz-nick">' + nicks.map(function (x) { return '<button type="button" data-yznick="' + esc(x[0]) + '" class="' + (x === pick ? 'on' : '') + '" title="' + esc(x[1]) + '">' + esc(x[0]) + '</button>'; }).join('') + '</div></div>'
      + '<div class="yz-c"><h3>등급 계산<small>보이는 기록만</small></h3><table class="yz-tbl"><tr><td>공격 · 수비</td><td style="text-align:left">경기당 득점 · 실점 (커리어)</td></tr><tr><td>육성</td><td style="text-align:left">유스 데뷔 · 21세 이하 출전 시간</td></tr><tr><td>이적</td><td style="text-align:left">영입 성적표 평균</td></tr><tr><td>입담</td><td style="text-align:left">기자회견 수 · 예언 적중</td></tr><tr><td>라이벌</td><td style="text-align:left">라이벌전 승패</td></tr><tr><td>종합</td><td style="text-align:left">위 + 경기당 승점 + 트로피 · 승격 보너스</td></tr></table></div></div>';
    return '<div class="yz-mc-wrap">' + front + back + side + '</div>';
  }

  // ── wiring ────────────────────────────────────────────────

  // ── B 카드 세트 · 각성: themed sets over the card album's kinds (any player of this club, whole career) and the
  //    awakened player (three different big moments, 희귀도 4+). Nothing is spent or removed; a set pays once.
  var SETS = [
    ['drama', '극장의 순간', ['winner', 'closer', 'sixpointer', 'thriller', 'clutch', 'lastday']],
    ['derby', '더비 영웅', ['derby', 'derby2', 'revenge', 'nemesis', 'bigkiller', 'giant']],
    ['academy', '아카데미 출신', ['academy', 'youthgoal', 'teen', 'youngstar', 'wonderkid', 'youngest']],
    ['glory', '영광의 시즌', ['summit', 'champ', 'champion', 'survivor', 'perfectsea', 'invincible']],
    ['gloves', '골문의 주인', ['keeper0', 'wall', 'saves', 'cleandebut', 'glove', 'spider']],
    ['market', '이적 시장의 승자', ['loanstar', 'bigsign', 'freebie', 'loanperm', 'provedfee', 'homecoming']],
    ['days', '달력 속 경기', ['newyear', 'valentine', 'kidsday', 'halloween', 'xmas', 'boxing']],
    ['history', '클럽의 역사', ['caps50', 'year3', 'goals50', 'team100', 'hero', 'icon']]
  ];
  function setsData(d) {
    var A = Y.cardsAll ? Y.cardsAll(d) : { list: [] }, T = Y.CARD_T || {}, mine = (A.list || []).filter(function (c) { return c && c.club === d.club && T[c.t]; });
    var by = {}; mine.forEach(function (c) { (by[c.t] = by[c.t] || []).push(c); });
    var sets = SETS.map(function (S) { var slots = S[2].filter(function (t) { return T[t]; }).map(function (t) { var L = by[t] || []; return { t: t, T: T[t], c: L[L.length - 1] || null, n: L.length }; });
      return { id: S[0], name: S[1], slots: slots, got: slots.filter(function (x) { return x.c; }).length }; });
    var pl = {}; mine.forEach(function (c) { if (!c.n || T[c.t].rar < 4 || c.t === 'shame') return; var P = pl[c.n] = pl[c.n] || { n: c.n, ts: {}, all: 0 }; if (!P.ts[c.t] || String(c.sea) > String(P.ts[c.t].sea)) P.ts[c.t] = c; });
    mine.forEach(function (c) { if (pl[c.n]) pl[c.n].all++; });
    var aw = Object.keys(pl).map(function (k) { var P = pl[k], L = Object.keys(P.ts).map(function (t) { return P.ts[t]; }).sort(function (a, b) { return T[b.t].rar - T[a.t].rar || String(b.sea).localeCompare(String(a.sea)); }); return { n: P.n, m: L, all: P.all }; })
      .sort(function (a, b) { return b.m.length - a.m.length || b.all - a.all; });
    return { sets: sets, aw: aw.filter(function (x) { return x.m.length >= 3; }), near: aw.filter(function (x) { return x.m.length === 2; }).slice(0, 4), total: mine.length };
  }
  function setsPay(d, D) {
    var S = store(d); S.sets = S.sets || {}; var club = String(d.club || ''), done = S.sets[club] = S.sets[club] || {}, aw = S.awk = S.awk || {}, ch = 0;
    D.sets.forEach(function (x) { if (x.got >= x.slots.length && x.slots.length && !done[x.id]) { done[x.id] = String(d.gameDate || '').slice(0, 10); ch = 1; var n = perMatch() * 3; grant(n, '세트 완성 · ' + x.name); toast('🧩', '세트 완성 · ' + x.name, '카드 ' + x.slots.length + '장 · ' + n.toLocaleString('ko-KR') + ' Y코인'); } });
    D.aw.forEach(function (p) { var k = club + '|' + p.n; if (!aw[k]) { aw[k] = String(d.gameDate || '').slice(0, 10); ch = 1; toast('✦', p.n + ' 각성', '서로 다른 큰 순간 ' + p.m.length + '장 · 카드 앨범 › 세트·각성'); } });
    if (ch) save(d); return done;
  }
  function setsTick(d) { var S = store(d), day = String(d.gameDate || '').slice(0, 10); if (S.setsDay === day) return; S.setsDay = day; setsPay(d, setsData(d)); save(d); }
  function setsView(d) {
    css(); var D = setsData(d), done = setsPay(d, D), full = D.sets.filter(function (x) { return done[x.id]; }).length, S = store(d), aw = S.awk || {};
    var slot = function (x) { return x.c ? '<div class="yz-sl on" title="' + esc(x.T.ko + ' · ' + (x.T.how || '')) + '"><i>' + esc(x.T.icon || '') + '</i><b>' + esc(x.T.ko) + '</b><small>' + esc(ln(x.c.n)) + ' · ' + esc(String(x.c.sea || '')) + (x.n > 1 ? ' · ' + x.n + '장' : '') + '</small></div>'
      : '<div class="yz-sl" title="' + esc(x.T.how || '') + '"><i>' + esc(x.T.icon || '') + '</i><b>' + esc(x.T.ko) + '</b><small>' + esc(x.T.how || '') + '</small></div>'; };
    var setH = D.sets.map(function (x) { var dn = done[x.id], n = x.slots.length; return '<div class="yz-set' + (dn ? ' done' : '') + '"><div class="yz-set-h"><b>' + esc(x.name) + '</b><span class="yz-set-n">' + x.got + '<small>/' + n + '</small></span>' + (dn ? '<em>완성 · ' + esc(mdKo(dn)) + '</em>' : '') + '</div>'
      + '<div class="yz-set-bar"><i style="width:' + Math.round(x.got / n * 100) + '%"></i></div><div class="yz-sls">' + x.slots.map(slot).join('') + '</div></div>'; }).join('');
    var awH = D.aw.map(function (p) { var k = String(d.club || '') + '|' + p.n; return '<div class="yz-aw"><div class="yz-aw-h"><span>AWAKENED</span><small>' + (aw[k] ? esc(mdKo(aw[k])) : '') + '</small></div><b>' + esc(p.n) + '</b><small class="yz-aw-s">카드 ' + p.all + '장 · 큰 순간 ' + p.m.length + '가지</small>'
      + p.m.slice(0, 3).map(function (c) { var T = Y.CARD_T[c.t]; return '<div class="yz-aw-m"><i>' + esc(T.icon || '') + '</i><span>' + esc(T.ko) + '</span><small>' + esc(String(c.sea || '')) + '</small></div>'; }).join('') + '</div>'; }).join('');
    var nearH = D.near.length ? '<div class="yz-aw-near"><b>각성까지 1장</b>' + D.near.map(function (p) { return '<span>' + esc(ln(p.n)) + ' <small>' + p.m.map(function (c) { return esc(Y.CARD_T[c.t].ko); }).join(' · ') + '</small></span>'; }).join('') + '</div>' : '';
    return '<div class="card yz-sets-c"><h3>✦ 각성 선수<small>한 선수가 서로 다른 큰 순간(희귀도 4 이상) 카드를 3가지 모으면 · 원래 카드는 그대로 남아요</small></h3>'
      + (awH ? '<div class="yz-aws">' + awH + '</div>' : '<p class="empty">아직 각성한 선수가 없어요.</p>') + nearH + '</div>'
      + '<div class="card yz-sets-c"><h3>🧩 세트 컬렉션 <span class="yz-set-tot">' + full + ' / ' + D.sets.length + ' 완성</span><small>주제가 같은 카드 6장 · 선수는 누구든 · 완성하면 ' + (perMatch() * 3).toLocaleString('ko-KR') + ' Y코인 한 번</small></h3><div class="yz-setg">' + setH + '</div></div>';
  }

  // ── C 영구결번 · D 퍼레이드: one calm stage (broadcast lower-third feel, no confetti). A short CSS intro (~2.5 s):
  //    a hairline draws, the number or the word rises, then the facts. Reduced motion skips it. Never during a match.
  function stage(id, html) { css(); openOv(id, '<div class="yz-stg">' + html + '</div>'); var o = document.getElementById(id); if (o) { o.classList.add('yz-stov'); var b = o.querySelector('.yz-box'); if (b) b.classList.add('yz-stbox'); } }
  function fmtN(n) { return (+n || 0).toLocaleString('ko-KR'); }
  function sznSpan(a, b) { return a === b ? a : String(a).slice(0, 4) + ' – ' + b; }
  function leadsPush(outlet, head, date) { try { var L = JSON.parse(localStorage.getItem('yagobi.outlets.leads') || '{}') || {}; L.list = (L.list || []).filter(function (x) { return !(x.date === date && x.outlet === outlet && x.src === 'fun'); }); L.list.push({ date: date, outlet: outlet, head: String(head).slice(0, 60), src: 'fun' }); if (L.list.length > 30) L.list = L.list.slice(-30); localStorage.setItem('yagobi.outlets.leads', JSON.stringify(L)); } catch (e) { } }
  function bigCards(d, n) { try { var A = Y.cardsAll(d), T = Y.CARD_T || {}, by = {}; (A.list || []).forEach(function (c) { if (c && c.club === d.club && cn(c.n) === cn(n) && T[c.t] && c.t !== 'shame' && c.t !== 'bye') { if (!by[c.t] || String(c.sea) > String(by[c.t].sea)) by[c.t] = c; } });
    return Object.keys(by).map(function (t) { return by[t]; }).sort(function (a, b) { return T[b.t].rar - T[a.t].rar || String(b.sea).localeCompare(String(a.sea)); }).slice(0, 4).map(function (c) { return { ic: T[c.t].icon || '', t: T[c.t].ko, s: c.sea }; }); } catch (e) { return []; } }
  // C: a player of 200+ club games (the 레전드관 record) who leaves (not on loan) → 3 game days of fan vote → the manager decides.
  function retTick(d) {
    var S = store(d), R = S.ret = S.ret || { seen: {}, c: {}, done: {} }, club = String(d.club || ''), now = String(d.gameDate || '').slice(0, 10), ch = 0;
    if (R.day === now) return; R.day = now;
    var all = []; try { all = Y.lgAll ? Y.lgAll(d) : []; } catch (e) { }
    var num = {}; (d.squad || []).forEach(function (p) { if (p.number) num[cn(p.name)] = p.number; });
    var first = !R.init; R.init = 1; ch = 1;
    all.forEach(function (p) {
      if (p.apps < 200) return; var k = club + '|' + cn(p.n);
      if (p.cur) { R.seen[k] = { n: cn(p.n), id: p.id, num: num[cn(p.n)] || (R.seen[k] && R.seen[k].num) || null, at: now }; return; }
      var sn = R.seen[k]; if (!sn || first || R.c[k] || (p.gone && p.gone.loan)) return;
      var tro = (p.trophies || []).length;
      var pct = Math.round(clamp(62 + (p.apps - 200) / 8 + p.goals / 8 + p.assists / 12 + tro * 2.5 + (p.seasons || []).length, 55, 97));
      R.c[k] = { k: k, n: cn(p.n), num: sn.num, apps: p.apps, goals: p.goals, assists: p.assists, tro: tro, span: sznSpan(p.first, p.last), seasons: (p.seasons || []).length, rows: (p.seasons || []).slice(-10).map(function (s0) { var v = (p.rows || {})[s0] || []; return [s0, v[0] || 0, v[1] || 0]; }), pos: p.pos || '', id: p.id, start: now, pct: pct, st: 'vote', club: club, to: p.gone && p.gone.to || '' };
      delete R.seen[k];
      toast('🗳', cn(p.n) + ' 영구결번 팬 투표', '클럽 ' + p.apps + '경기 · 3일 동안 투표 · 대시보드에서 결정');
    });
    // a retired number back on a shirt in FM: say it once
    Object.keys(R.done).forEach(function (n0) { var D0 = R.done[n0]; if (D0.club !== club || D0.worn) return; var w = (d.squad || []).filter(function (p) { return String(p.number) === String(n0) && cn(p.name) !== D0.n; })[0]; if (w) { D0.worn = cn(w.name); toast('🔒', '결번된 ' + n0 + '번을 ' + ln(w.name) + ' 선수가 달았어요', 'FM 선수 화면에서 번호를 바꾸면 결번이 지켜져요'); } });
    if (ch) save(d);
  }
  function retStrip(d) {
    var R = store(d).ret; if (!R) return ''; var now = String(d.gameDate || '').slice(0, 10), club = String(d.club || '');
    return Object.keys(R.c).map(function (k) { var c = R.c[k]; if (c.club !== club || c.st === 'no' || c.st === 'yes') return ''; var dd = days(c.start, now), left = Math.max(0, 3 - dd), pr = Math.min(1, (dd + 1) / 3), pct = Math.round(50 + (c.pct - 50) * pr);
      if (left > 0) return '<div class="yz-ret"><span class="yz-k">영구결번 투표</span><b>' + (c.num ? '<em class="yz-num">' + esc(c.num) + '</em>' : '') + esc(c.n) + '</b><small>' + c.apps + '경기 · ' + c.goals + '골 · ' + esc(c.span) + '</small><span class="yz-vote"><i style="width:' + pct + '%"></i></span><b class="yz-pct">' + pct + '%</b><small>찬성 · D-' + left + '</small><small class="yz-retn" title="야고비 안의 기록과 연출이에요. 게임 속 등번호는 그대로이고, FM에서 이 번호를 새 선수에게 주지 않으면 결번이 지켜져요.">ⓘ 야고비 기록 · FM 번호는 그대로</small></div>';
      return '<div class="yz-ret dec"><span class="yz-k">투표 마감</span><b>' + (c.num ? '<em class="yz-num">' + esc(c.num) + '</em>' : '') + esc(c.n) + '</b><small>팬 찬성 <b>' + c.pct + '%</b> · ' + c.apps + '경기 · ' + c.goals + '골</small><span class="yz-sp"><button type="button" class="yz-btn pri" data-yzretdo="yes|' + esc(k) + '">' + (c.num ? c.num + '번 ' : '') + '영구결번</button><button type="button" class="yz-btn" data-yzretdo="no|' + esc(k) + '">번호 그대로 두기</button></span><small class="yz-retn" title="야고비 안의 기록과 연출이에요. 게임 속 등번호는 그대로이고, FM에서 이 번호를 새 선수에게 주지 않으면 결번이 지켜져요.">ⓘ 야고비 기록 · FM 번호는 그대로</small></div>'; }).join('');
  }
  function retDo(d, k, yes) {
    var S = store(d), c = S.ret && S.ret.c[k]; if (!c) return; c.st = yes ? 'yes' : 'no'; c.end = String(d.gameDate || '').slice(0, 10);
    if (yes) { var key = c.num ? String(c.num) : c.n; S.ret.done[key] = { n: c.n, k: k, num: c.num, apps: c.apps, goals: c.goals, assists: c.assists, tro: c.tro, span: c.span, seasons: c.seasons, rows: c.rows || [], pos: c.pos, id: c.id, pct: c.pct, date: c.end, club: c.club, to: c.to };
      leadsPush('chron', d.club + ', ' + (c.num ? c.num + '번을 ' : '') + c.n + '에게 영원히', c.end); save(d); retShow(d, key); } else save(d);
    rer();
  }
  function retShow(d, key) {
    var R = store(d).ret, c = R && R.done[key]; if (!c) return; var hl = bigCards(d, c.n), club = esc(d.club || '');
    var face = ''; try { face = Y.faceHtml ? Y.faceHtml(c.id, c.n, 'face') : ''; } catch (e) { }
    stage('yz-retov', '<div class="yz-stk"><span>' + club + '</span><i></i><span>영구결번</span></div>'
      + '<div class="yz-sthero"><div class="yz-bignum">' + esc(c.num || '★') + '</div><div class="yz-sthn">' + (face ? '<span class="yz-stface">' + face + '</span>' : '') + '<b>' + esc(c.n) + '</b><small>' + esc([c.pos, c.span, c.seasons + '시즌'].filter(Boolean).join(' · ')) + '</small><em>' + (c.num ? esc(c.num) + '번은 이제 누구도 달지 않습니다' : '클럽이 그의 이름을 남깁니다') + '</em></div></div>'
      + '<div class="yz-stnums"><span><b>' + fmtN(c.apps) + '</b><small>경기</small></span><span><b>' + fmtN(c.goals) + '</b><small>골</small></span><span><b>' + fmtN(c.assists) + '</b><small>도움</small></span><span><b>' + fmtN(c.tro) + '</b><small>트로피</small></span><span><b>' + c.pct + '<em>%</em></b><small>팬 찬성</small></span></div>'
      + '<div class="yz-stcols"><div>' + (function () { var rw = c.rows || [], mx = Math.max.apply(null, [1].concat(rw.map(function (r) { return r[1]; })));
          return (rw.length ? '<h4>시즌별 출전</h4>' + rw.map(function (r) { return '<div class="yz-srow"><small>' + esc(r[0]) + '</small><i><u style="width:' + Math.round(r[1] / mx * 100) + '%"></u></i><b>' + r[1] + '</b><em>' + (r[2] ? r[2] + '골' : '') + '</em></div>'; }).join('') : '')
            + (hl.length ? '<h4 style="margin-top:10px">함께한 순간</h4>' + hl.map(function (h) { return '<div class="yz-stm"><i>' + esc(h.ic) + '</i><span>' + esc(h.t) + '</span><small>' + esc(h.s) + '</small></div>'; }).join('') : ''); })() + '</div>'
      + '<div class="yz-paper"><small>' + club + ' 크로니클 · 특별판 · ' + esc(ymdKo(c.date)) + '</small><b>' + esc(d.club || '') + ', ' + (c.num ? esc(c.num) + '번을 ' : '') + esc(c.n) + '에게 영원히</b><p>' + esc(c.span) + ', ' + fmtN(c.apps) + '경기. 팬 ' + c.pct + '%가 찬성했고 감독이 결정했다. ' + (c.to ? '그는 이제 ' + esc(c.to) + '에서 뛰지만, ' : '') + '이 번호의 마지막 주인은 그로 남는다.</p></div></div>'
      + '<div class="yz-stft"><span><b>FM 안은 바뀌지 않아요.</b> 결번은 야고비 안의 기록과 연출이에요(게임 데이터는 건드리지 않아요). FM에서 ' + (c.num ? esc(c.num) + '번을 ' : '이 번호를 ') + '새 선수에게 주지 않으면 결번이 지켜져요. 레전드관과 등번호 계보에 🔒로 남고, 누가 그 번호를 달면 비서가 알려 줘요.</span><button type="button" class="yz-btn" data-yzclose>닫기</button></div>');
  }
  // D: title / promotion clinched (checkClinch) or a cup won (checkNewTrophies) → once, never during a match.
  function paradeKey(o) { return String(o.season || '') + '|' + o.kind + '|' + String(o.comp || ''); }
  function parade(d, o) {
    o = o || {}; var S = store(d); S.parade = S.parade || {}; o.season = o.season || d.season; var k = paradeKey(o);
    if (o.kind === 'cup' && Object.keys(S.parade).some(function (q) { var P = S.parade[q]; return P.season === o.season && P.kind === 'title' && (String(o.comp).indexOf(P.comp) >= 0 || P.comp.indexOf(String(o.comp)) >= 0); })) return true;
    if (S.parade[k] && S.parade[k].shown) return true;
    var st = d.status || {}, me = (d.table || []).filter(function (r) { return r.mine; })[0] || {}, sq = (d.squad || []).filter(function (p) { return p.name && (p.apps || 0) > 0 && !p.loanedOut; }).sort(function (a, b) { return (b.apps || 0) - (a.apps || 0); }).slice(0, 18);
    var title = o.kind === 'title' ? (o.comp || '리그') + ' 우승' : o.kind === 'promo' ? (o.comp || '리그') + ' 승격' : (o.comp || '컵') + ' 우승';
    var P = S.parade[k] = S.parade[k] || { k: k, kind: o.kind, comp: String(o.comp || ''), season: o.season, club: d.club, date: String(d.gameDate || '').slice(0, 10), title: title,
      pos: st.position || me.pos || null, pts: me.points != null ? me.points : st.points, w: me.won != null ? me.won : st.won || 0, dr: me.drawn != null ? me.drawn : st.drawn || 0, l: me.lost != null ? me.lost : st.lost || 0, gf: me.gf != null ? me.gf : st.goalsFor, ga: me.ga != null ? me.ga : st.goalsAgainst,
      men: sq.map(function (p) { return { n: cn(p.name), id: p.id, a: p.apps || 0, g: p.goals || 0, num: p.number || '' }; }), shown: 0 };
    if (o.kind === 'cup') { P.pts = null; P.w = P.dr = P.l = 0; }
    save(d);
    if (Y.matchOn && Y.matchOn()) return true;   // the next tick after the match shows it
    P.shown = 1; save(d); paradeShow(d, k);
    leadsPush('any', d.club + ', ' + title, P.date);
    return true;
  }
  function paradeShow(d, k) {
    var P = (store(d).parade || {})[k]; if (!P) return; css(); var club = esc(P.club || d.club || '');
    var crest = d.hasCrest ? '<img class="yz-stcrest" src="/img/crest?v=' + encodeURIComponent(P.club || d.club || '') + '" alt="" onerror="this.remove()">' : '';
    var V = { club: P.club, comp: P.comp, n: P.w }, tg = {}; tg[P.kind] = 1;
    var rx = W ? [W.say({ chan: 'parade.fan', id: k, tags: tg }, PAR_FAN, V, true), W.say({ chan: 'parade.press', id: k, tags: tg }, PAR_PRESS, V, true), W.say({ chan: 'parade.rival', id: k, tags: tg }, PAR_RIVAL, V, true)] : [];
    var nums = P.kind === 'cup' ? '' : '<div class="yz-stnums"><span><b>' + (P.pos || '–') + '<em>위</em></b><small>' + (d.seasonComplete ? '최종 순위' : '확정 때 순위') + '</small></span><span><b>' + (P.pts != null ? P.pts : '–') + '</b><small>승점</small></span><span><b>' + P.w + '-' + P.dr + '-' + P.l + '</b><small>승-무-패</small></span><span><b>' + (P.gf != null ? P.gf + ':' + P.ga : '–') + '</b><small>득실</small></span></div>';
    stage('yz-parov', '<div class="yz-stk"><span>' + club + '</span><i></i><span>' + esc(P.season || '') + '</span></div>'
      + '<div class="yz-sthero par">' + crest + '<div class="yz-sthn"><small>' + esc(P.kind === 'promo' ? 'PROMOTED' : 'CHAMPIONS') + ' · ' + esc(ymdKo(P.date)) + '</small><b class="yz-parw">' + esc(P.title) + '</b><em>' + (P.kind === 'cup' ? '결승에서 이겼어요' : '남은 경기와 상관없이 확정됐어요') + '</em></div></div>' + nums
      + '<div class="yz-stcols"><div><h4>단체 카드 <small>이번 시즌 출전 순 · 트로피 룸에 남아요</small></h4><div class="yz-squad">' + P.men.map(function (m) { return '<span><i>' + esc(m.num || '') + '</i><b>' + esc(ln(m.n)) + '</b><small>' + m.a + '경기' + (m.g ? ' · ' + m.g + '골' : '') + '</small></span>'; }).join('') + '</div></div>'
      + '<div><h4>그날의 반응</h4>' + rx.map(function (t, i) { return '<div class="yz-rx"><small>' + ['팬', '신문 1면', '라이벌 팬'][i] + '</small><span>' + esc(t) + '</span></div>'; }).join('') + '<h4 style="margin-top:12px">남는 것</h4><div class="yz-unl"><span>트로피 룸 · 단체 카드 전시</span><span>1년 뒤 역사 속 오늘</span><span>카드 앨범 · 영광의 시즌 세트</span></div></div></div>'
      + '<div class="yz-stft"><span>경기 중에는 뜨지 않아요 · 설정 › 팝업 › 트로피에서 끌 수 있어요</span><button type="button" class="yz-btn" data-yzclose>닫기</button></div>');
  }
  function paradeWall(d) {
    var S = store(d), L = Object.keys(S.parade || {}).map(function (k) { return S.parade[k]; }).filter(function (P) { return P.club === d.club; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var R = S.ret && S.ret.done || {}, RL = Object.keys(R).map(function (n) { return [n, R[n]]; }).filter(function (x) { return x[1].club === d.club; });
    if (!L.length && !RL.length) return ''; css();
    return '<div class="card yz-wall"><h3>퍼레이드와 결번<small>확정된 날의 단체 카드와 영구결번 · 누르면 그날 화면</small></h3><div class="yz-wallg">'
      + L.map(function (P) { return '<button type="button" class="yz-wc" data-yzpar="' + esc(P.k) + '"><small>' + esc(P.season) + ' · ' + esc(mdKo(P.date)) + '</small><b>' + esc(P.title) + '</b><span>' + (P.kind === 'cup' ? '' : P.w + '승 ' + P.dr + '무 ' + P.l + '패 · ') + P.men.length + '명</span></button>'; }).join('')
      + RL.map(function (x) { return '<button type="button" class="yz-wc ret" data-yzret="' + esc(x[0]) + '"><small>영구결번 · ' + esc(ymdKo(x[1].date)) + '</small><b><em>' + esc(x[1].num || '') + '</em> ' + esc(x[1].n) + '</b><span>' + x[1].apps + '경기 · ' + x[1].goals + '골</span></button>'; }).join('') + '</div></div>';
  }
  function paradeTick(d) { var S = store(d); Object.keys(S.parade || {}).forEach(function (k) { var P = S.parade[k]; if (P && !P.shown && P.club === d.club) { P.shown = 1; save(d); paradeShow(d, k); } }); }
  var PAR_FAN = ['title|이 순간을 몇 년이나 기다렸냐 진짜', 'title|{club} 우승 ㅠㅠ 오늘은 다 같이 운다', 'promo|올라간다! 다음 시즌은 한 단계 위에서', 'promo|승격 확정 ㅠㅠ 시즌권 바로 갱신함', 'cup|{comp} 트로피 들었다 오늘 잠 못 잠', 'cup|결승 이긴 거 아직도 실감 안 남', 'title|우승 확정 날 같이 본 사람들 평생 기억함', 'promo|이 팀 응원하길 잘했다 진짜', 'cup|우리 팀이 트로피 드는 걸 내 눈으로 봤다', '오늘은 그냥 다 좋다'];
  var PAR_PRESS = ['title|{club}, 정상에 서다', 'title|{n}승의 시즌, {club}의 이름으로 끝나다', 'promo|{club}, 한 계단 위로', 'promo|승격의 밤, {club}가 증명했다', 'cup|{club}, {comp} 정상', 'cup|트로피는 {club}의 것', 'title|올 시즌의 주인은 {club}', 'promo|{club}의 시즌, 승격으로 완성', 'cup|{comp}, 마지막에 웃은 건 {club}', '{club}의 날'];
  var PAR_RIVAL = ['title|인정은 한다. 올해는 너희 해', 'promo|올라가서 고생 좀 해 봐라', 'cup|컵 하나로 너무 좋아하지 마라', 'title|내년에도 그럴 줄 알지?', 'title|운이 좋았다고 해 두자', 'promo|위에서 보자. 아니 밑에서 보겠네', 'promo|한 시즌 만에 내려오지나 마라', 'cup|결승 운 좋았다', '…축하는 안 한다'];
  var ST = { rr: 0 };
  function rer() { try { Y.rerender(); } catch (e) { } }
  document.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return; var d = Y.data && Y.data(); if (!d) return;
    var b = t.closest('[data-yztd]'); if (b) { e.preventDefault(); if (b.getAttribute('data-yztd') === 'x') { store(d).today.hid = true; save(d); rer(); } else tdPop(d); return; }
    b = t.closest('[data-yztdy]'); if (b) { e.preventDefault(); tdPop(d, b.getAttribute('data-yztdy')); return; }
    b = t.closest('[data-yzgo]'); if (b) { e.preventDefault(); try { Y.navGo(b.getAttribute('data-yzgo')); } catch (er) { Y.go(b.getAttribute('data-yzgo')); } return; }
    b = t.closest('[data-yzrrgo]'); if (b && !b.disabled) { e.preventDefault(); ST.rr = ST.rr ? 0 : 1; rer(); return; }
    b = t.closest('[data-yzrr]'); if (b && ST.rr) { e.preventDefault(); bgReroll(d, +b.getAttribute('data-yzrr')); rer(); return; }
    b = t.closest('[data-yzbet]'); if (b && !b.disabled) { e.preventDefault(); e.stopPropagation(); var card = b.closest('[data-yzdw]'), k = card && card.getAttribute('data-yzdw'); if (!k) return; var S = store(d), st = S.derby[k] = S.derby[k] || {}; if (st.done) return; var v = b.getAttribute('data-yzbet'); st.bet = st.bet === v ? '' : v; save(d); rer(); return; }
    b = t.closest('[data-yzretdo]'); if (b) { e.preventDefault(); var pa = b.getAttribute('data-yzretdo').split('|'); retDo(d, pa.slice(1).join('|'), pa[0] === 'yes'); return; }
    b = t.closest('[data-yzret]'); if (b) { e.preventDefault(); retShow(d, b.getAttribute('data-yzret')); return; }
    b = t.closest('[data-yzpar]'); if (b) { e.preventDefault(); paradeShow(d, b.getAttribute('data-yzpar')); return; }
    b = t.closest('[data-yznick]'); if (b) { e.preventDefault(); store(d).mcard.nick = b.getAttribute('data-yznick'); save(d); rer(); return; }
  }, true);
  function tick(d) {
    if (!d || !d.club) return; if (Y.matchOn && Y.matchOn()) return;   // never during a match
    var tk = dkey(d); if (ST.tk === tk && Date.now() - (ST.tt || 0) < 120000) return; ST.tk = tk; ST.tt = Date.now();
    STC.k = ''; // re-read the store (another window may have written)
    var go = function () { try { tdPick(d); } catch (e) { Y.diag('fun.today', e); } try { bgPay(d); } catch (e) { Y.diag('fun.bingo', e); } try { dwTick(d); } catch (e) { Y.diag('fun.derby', e); } try { mcSnap(d); } catch (e) { Y.diag('fun.mcard', e); } try { setsTick(d); } catch (e) { Y.diag('fun.sets', e); } try { retTick(d); } catch (e) { Y.diag('fun.ret', e); } try { paradeTick(d); } catch (e) { Y.diag('fun.parade', e); } };
    if (W) go(); else words(go);
  }
  function top(d) { var h = ''; try { h += dwAfter(d); } catch (e) { Y.diag('fun.after', e); } try { h += retStrip(d); } catch (e) { Y.diag('fun.ret', e); } try { h += tdStrip(d); } catch (e) { Y.diag('fun.strip', e); } return h; }
  Y.mods.fun = { tick: tick, top: pw(mm('top', top)), bingoCard: pw(mm('bgc', bgCard)), bingo: pw(bgView), derby: pw(mm('dw', dwBoard, function (a) { var g = a[1] && a[1].g; return g ? g.date + g.opp : ''; })), mcard: pw(mcView), today: tdPop, sets: setsView, parade: parade, wall: paradeWall, retired: function (d) { var S = store(d); return (S.ret && S.ret.done) || {}; } };
})();
