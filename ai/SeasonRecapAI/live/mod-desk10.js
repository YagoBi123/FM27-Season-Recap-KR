/* Yagobi 6 — desk10-v1: jacob's 'Addon 21–27' package (12-09), each idea moved into the room that already holds it.
   No screen of its own and none of the package's pictures (fixed drawings that can't belong to a real save).
   21 내 중계 카드   → 설정 › 실험실 › 📺 중계 노트: 📌 내 카드 rules (mod-pnote shows them; this file only edits them + replays them
                      on the last 10 match records so the manager sees how often a rule would have shown)
   22 동선 겹쳐보기  → 경기 리포트 › 🗺️ 실제로 선 자리 › 두 선수 tab (lives in mod-viz: it is that card's numbers)
   23 이름 가리고 영입 → 이적시장 › 스카우트 › 📋 영입 보드: 🙈 이름 가리고 비교 (up to 3 board players, numbers only; pick, then reveal)
   24 승격 멤버 동창회 → 카드 앨범 › 👋 작별: 🎓 승격 멤버 동창회 (who played that promotion season and where they are now)
   25 기념 매치볼    → 트로피룸 › 👕 유니폼·매치볼: ⚽ 기념 매치볼 진열장 (hat-tricks, comebacks, late winners… from the match records)
   26 시즌 개막일 봉투 → 🤝 감독 공약 page: ✉️ 개막일 봉투 (three private guesses + a line, sealed until the season ends; no coins)
   27 카드 인쇄소    → 카드 앨범: 🖨 카드 인쇄 (A4, 3 × 3 at 63 × 88 mm, fronts then backs mirrored for long-edge duplex)
   'Addon 30–33' (12-09): 30 출전 시간 예산 → 선수단 › 스쿼드 under 🔄 다음 3경기 (budget) · 31 추천 복기 → 스카우트 › 추천 (review: lock today's
   top 10, read the same men later) · 32 세 컷 → the card pop-up scene (mod-desk9 comicPng) · 33 골 자수 → 기록실 ⚽ 시즌 골 지도 (mod-viz).
   Reads 야고비's own stores; writes careerKey(d,'desk10') {env, print, bud, rv} and 'yagobi.pnote.my'. Nothing here talks to FM. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.desk10)) return;
  var esc = Y.esc;
  var CSS = '.d10{margin:12px 0;padding:12px 14px;border:1px solid var(--line);border-radius:14px;background:var(--panel)}.d10 h3{margin:0;font-size:15px;display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.d10 h3 small{font-size:12px;font-weight:600;color:var(--muted)}'
    + '.d10-note{margin:8px 0 0;font-size:12px;color:var(--muted);line-height:1.5}.d10-btn{padding:5px 10px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-size:13px;font-weight:700;cursor:pointer}.d10-btn.p{background:var(--acc);border-color:var(--acc);color:var(--acc-ink, var(--on-acc, #fff))}.d10-btn:disabled{opacity:.5;cursor:default}'
    + '.d10 select,.d10 input[type=text],.d10 input[type=number]{font:inherit;font-size:13px;padding:4px 7px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink)}'
    // 21 rules
    + '.d10r{margin:4px 0 10px;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:var(--soft);max-width:860px}.d10r h4{margin:0 0 6px;font-size:14px;display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.d10r h4 small{font-size:12px;font-weight:600;color:var(--muted)}'
    + '.d10r-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13px;color:var(--ink);padding:5px 0;border-top:1px dashed var(--line)}.d10r-row:first-of-type{border-top:0}.d10r-row select{font:inherit;font-size:13px;padding:2px 6px;border-radius:7px;border:1px solid var(--line);background:var(--panel);color:var(--ink)}.d10r-row .x{margin-left:auto;border:0;background:none;color:var(--muted);cursor:pointer;font-size:13px;padding:2px 6px}'
    + '.d10r-pv{display:grid;grid-template-columns:minmax(0,320px) minmax(0,1fr);gap:12px;align-items:start;margin-top:8px}.d10r-rp{font-size:13px;color:var(--ink);line-height:1.5}.d10r-rp b{font-variant-numeric:tabular-nums}.d10r-ch{display:flex;flex-wrap:wrap;gap:4px;margin-top:4px}.d10r-ch span{font-size:12px;padding:1px 7px;border-radius:999px;border:1px solid var(--line);background:var(--panel);font-variant-numeric:tabular-nums}.d10r-ch span.on{border-color:var(--acc);font-weight:700}'
    + '.d10-nx{background:var(--uin8, #0e1729);color:#fff;border-radius:0 0 12px 12px;overflow:hidden;font-feature-settings:"tnum";border:1px solid var(--uic9_7_0, #2c3d5e);border-top:0}.d10-nx .hd{display:flex;height:22px;font-size:12px;font-weight:900;background:var(--uin10, #16213a)}.d10-nx .hd .c{background:var(--uic3_17_1, #ffcf4a);color:var(--uin8, #1b1400);padding:0 14px 0 9px;display:flex;align-items:center;clip-path:polygon(0 0,100% 0,calc(100% - 7px) 100%,0 100%)}.d10-nx .hd .t{flex:1;display:flex;align-items:center;padding:0 6px;color:var(--uin34, #c9d2e3);white-space:nowrap;overflow:hidden}.d10-nx .hd .m{display:flex;align-items:center;padding:0 8px;color:var(--uic3_17_1, #ffcf4a)}'
    + '.d10-nx .bd{display:flex;align-items:center;gap:10px;padding:8px 12px;min-height:44px}.d10-nx .ic{width:36px;height:36px;border-radius:50%;box-shadow:0 0 0 2px var(--uic3_17_1, #ffcf4a);display:flex;align-items:center;justify-content:center;font-size:18px;flex:none}.d10-nx .big{font-size:19px;font-weight:900;min-width:40px;text-align:center}.d10-nx .l1{font-size:15px;font-weight:800}.d10-nx .l2{font-size:12px;color:var(--uin30, #9fb0cc)}.d10-nx em{font-style:normal;color:var(--uic3_17_1, #ffcf4a)}'
    + '@media (max-width:760px){.d10r-pv{grid-template-columns:1fr}}'
    // 23 blind
    + '.d10b-g{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:10px;max-width:980px}.d10b-c{border:1px solid var(--line);border-radius:12px;padding:10px 12px;background:var(--soft);display:flex;flex-direction:column;gap:6px}.d10b-c.on{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc) inset}'
    + '.d10b-l{display:flex;align-items:baseline;gap:8px}.d10b-l b{font:italic 800 30px Georgia,serif;line-height:1;color:var(--acc)}.d10b-l small{font-size:12px;color:var(--muted)}.d10b-c dl{margin:0;display:grid;grid-template-columns:1fr auto;gap:3px 10px;font-size:13px}.d10b-c dt{color:var(--muted)}.d10b-c dd{margin:0;text-align:right;font-weight:800;font-variant-numeric:tabular-nums}.d10b-c dd.best{color:var(--win)}'
    + '.d10b-id{border-top:1px dashed var(--line);padding-top:6px;font-size:13px;display:flex;gap:8px;align-items:center}.d10b-id b{font-size:14px}.d10b-id small{display:block;color:var(--muted);font-size:12px}.d10b-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px}'
    + '@media (max-width:760px){.d10b-g{grid-template-columns:1fr}}'
    // 24 reunion
    + '.d10u-l{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;margin-top:10px;max-width:1100px}.d10u-r{display:grid;grid-template-columns:40px minmax(0,1fr);gap:10px;align-items:center;padding:8px 10px;border-radius:12px;border:1px solid var(--line);background:var(--soft)}'
    + '.d10u-r b{font-size:14px}.d10u-r small{display:block;font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}.d10u-now{display:inline-block;margin-top:3px;font-size:12px;font-weight:800;padding:1px 7px;border-radius:999px;border:1px solid var(--line)}.d10u-now.in{border-color:var(--win);color:var(--win)}.d10u-now.out{border-color:var(--acc);color:var(--ink)}'
    + '.d10u-sum{display:flex;gap:16px;flex-wrap:wrap;margin-top:8px;font-size:13px}.d10u-sum b{font-size:18px;font-variant-numeric:tabular-nums}'
    // 25 balls
    + '.d10m-w{display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:16px;margin-top:10px;align-items:start}.d10m-st{display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px 12px 12px;border-radius:14px;background:radial-gradient(120% 90% at 50% 20%,color-mix(in srgb,var(--acc) 22%,var(--panel)),var(--panel));border:1px solid var(--line)}'
    + '.d10-ball{width:150px;height:150px;border-radius:50%;position:relative;background:none;box-shadow:0 14px 22px -10px rgba(0,0,0,.55)}.d10-ball svg{position:absolute;inset:0;width:100%;height:100%}'
    + '.d10-ball.sm{width:44px;height:44px;box-shadow:0 5px 8px -5px rgba(0,0,0,.5)}.d10m-plq{text-align:center}.d10m-plq b{display:block;font-size:16px}.d10m-plq .sc{font:900 30px Georgia,serif;font-variant-numeric:tabular-nums;letter-spacing:1px}.d10m-plq small{display:block;font-size:12px;color:var(--muted)}'
    + '.d10m-gl{list-style:none;margin:6px 0 0;padding:0;font-size:13px;text-align:left;width:100%}.d10m-gl li{display:flex;gap:8px;padding:2px 0;border-bottom:1px dashed var(--line)}.d10m-gl li i{font-style:normal;width:30px;color:var(--muted);font-variant-numeric:tabular-nums}'
    + '.d10m-l{display:grid;gap:8px;grid-template-columns:repeat(auto-fill,minmax(min(100%,380px),1fr))}.d10m-i{display:grid;grid-template-columns:44px minmax(0,1fr) auto;gap:10px;align-items:center;padding:6px 10px;border-radius:12px;border:1px solid var(--line);background:var(--soft);cursor:pointer;text-align:left;color:var(--ink);font:inherit}.d10m-i.on{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc) inset}.d10m-i b{font-size:14px}.d10m-i small{display:block;font-size:12px;color:var(--muted)}.d10m-i .sc{font-weight:900;font-variant-numeric:tabular-nums}'
    + '@media (max-width:760px){.d10m-w{grid-template-columns:1fr}}'
    // 26 envelope
    + '.d10e-env{position:relative;max-width:620px;margin-top:10px;padding:18px 20px 16px;border-radius:12px;background:linear-gradient(160deg,color-mix(in srgb,var(--uin36, #e9dcc0) 82%,var(--panel)),color-mix(in srgb,var(--uin32, #cdbb94) 80%,var(--panel)));color:var(--uin10, #2b2316);border:1px solid var(--uic3_14_0, #b8a37a);box-shadow:0 10px 20px -14px rgba(0,0,0,.6)}'
    + '.d10e-sealed:before{content:"";position:absolute;left:0;right:0;top:0;height:46%;background:linear-gradient(to bottom right,transparent 49.5%,rgba(var(--uin16r, 90, 70, 40), .18) 50%) left/50% 100% no-repeat,linear-gradient(to bottom left,transparent 49.5%,rgba(var(--uin16r, 90, 70, 40), .18) 50%) right/50% 100% no-repeat;border-radius:12px 12px 0 0;pointer-events:none}'
    + '.d10e-seal{position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);width:58px;height:58px;border-radius:50%;background:radial-gradient(circle at 40% 35%,var(--uic1_11_1, #b3453c),var(--uic1_8_1, #7a1f1a) 70%);box-shadow:0 3px 6px rgba(0,0,0,.35);display:flex;align-items:center;justify-content:center;color:var(--uic3_18_0, #f3d9b0);font:900 15px Georgia,serif}'
    + '.d10e-env .in{position:relative;display:grid;gap:8px}.d10e-env label{display:grid;grid-template-columns:120px minmax(0,1fr);gap:8px;align-items:center;font-size:13px;font-weight:700}.d10e-env select,.d10e-env input{background:var(--uin39, #fbf6ea)!important;color:var(--uin10, #2b2316)!important;border-color:var(--uic3_14_0, #b8a37a)!important}.d10e-env .t{font:italic 700 15px Georgia,serif;margin:0}.d10e-env small{color:var(--uin17, #5b4c33);font-size:12px}'
    + '.d10e-sealed{min-height:150px;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;gap:4px}.d10e-sealed b{font-size:15px}'
    + '.d10e-tb{width:100%;max-width:620px;border-collapse:collapse;margin-top:10px;font-size:13px;font-variant-numeric:tabular-nums}.d10e-tb th,.d10e-tb td{padding:6px 8px;border-bottom:1px solid var(--line);text-align:center}.d10e-tb th:first-child,.d10e-tb td:first-child{text-align:left;color:var(--muted);font-weight:700}.d10e-tb td.ok{color:var(--win);font-weight:800}.d10e-q{margin:8px 0 0;font:italic 600 14px Georgia,serif;color:var(--ink)}'
    // 27 print
    + '.d10p-ov .tw-box{max-width:1080px;width:calc(100vw - 48px)}.d10p-w{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:16px;align-items:start}.d10p-sheet{background:#fff;border-radius:6px;padding:14px;aspect-ratio:210/297;max-height:calc(100vh - 160px);align-content:center;box-sizing:border-box;box-shadow:0 6px 18px rgba(0,0,0,.25);display:grid;grid-template-columns:repeat(3,126px);grid-auto-rows:176px;gap:6px;justify-content:center}'
    + '.d10p-s{width:126px;height:176px;overflow:hidden;position:relative;border:1px dashed var(--uin33, #c8c8c8);border-radius:4px;cursor:pointer;background:var(--uin39, #f3f3f3);color:var(--uin13, #333);font-size:11px;display:flex;align-items:center;justify-content:center}.d10p-s.on{outline:3px solid var(--acc);outline-offset:1px}.d10p-s :is(.ycard,.yfc){transform:scale(.6,.5867);transform-origin:top left;position:absolute;left:0;top:0;width:210px!important;height:300px!important;--u:2.1px;border-radius:0!important;pointer-events:none}'
    + '.d10p-bk{width:100%;height:100%;box-sizing:border-box;padding:9px 8px;display:flex;flex-direction:column;gap:3px;background:linear-gradient(170deg,var(--uin10, #1d2436),var(--uin8, #0f1422));color:var(--uin38, #e9eef4);font-size:11px;line-height:1.3}.d10p-bk b{font-size:13px}.d10p-bk i{font-style:normal;color:var(--uic3_17_1, #ffcf4a);font-weight:800}.d10p-bk q{margin:auto 0;text-align:center;font:italic 600 12px Georgia,serif;color:#fff}.d10p-bk u{text-decoration:none;font-size:11px;color:var(--uin30, #9fb0cc);border-top:1px solid var(--uic9_7_0, #2c3d5e);padding-top:3px}'
    + '.d10p-side{display:grid;gap:8px;font-size:13px}.d10p-side dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:3px 10px;font-size:13px}.d10p-side dt{color:var(--muted)}.d10p-side dd{margin:0;text-align:right;font-weight:700}.d10p-side select,.d10p-side input{width:100%;box-sizing:border-box;font-size:13px;padding:5px 7px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink)}'
    + '.d10p-side label{display:grid;gap:3px;font-size:12px;font-weight:700;color:var(--muted)}.d10p-seg{display:flex;gap:4px}.d10p-seg button{flex:1}'
    + '@media (max-width:900px){.d10p-w{grid-template-columns:1fr}}'
    + '.d10g-chips{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}.d10g-chip{display:grid;gap:1px;text-align:left;padding:5px 10px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);cursor:pointer;font:inherit}.d10g-chip b{font-size:13px}.d10g-chip small{font-size:12px;color:var(--muted);font-variant-numeric:tabular-nums}.d10g-chip.on{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc) inset}.d10g-chip.lo small{color:var(--acc)}.d10g-chip.hi small{color:var(--loss, var(--uic1_13_2, #e5533d))}.d10g-chip.ok small{color:var(--win)}'
    + '.d10g-msg{margin:8px 0 6px;font-size:13px}.d10g-msg .ok{color:var(--win);font-weight:800}.d10g-msg .hi{color:var(--acc);font-weight:800}.d10g-l{display:grid;gap:4px;max-width:820px}.d10g-r{display:grid;grid-template-columns:minmax(0,1.4fr) auto minmax(80px,1fr);gap:12px;align-items:center;padding:5px 8px;border-radius:9px;border:1px solid var(--line)}.d10g-r.over{border-color:var(--acc)}'
    + '.d10g-r.hl{border-color:var(--acc)!important;background:color-mix(in srgb,var(--acc) 12%,var(--soft))!important}.v6fmt-pair .d10g-l{grid-template-columns:minmax(0,1fr)!important;max-width:none}.v6fmt-pair .d10-bu{margin:0}'
    + '.d10g-r b{font-size:13px}.d10g-r small{display:block;font-size:12px;color:var(--muted)}.d10g-ctl{display:flex;align-items:center;gap:6px}.d10g-ctl b{min-width:58px;text-align:center;font-variant-numeric:tabular-nums}.d10g-ctl .d10-btn{width:30px;padding:3px 0}.d10g-bar{height:8px;border-radius:5px;background:var(--soft);border:1px solid var(--line);overflow:hidden}.d10g-bar i{display:block;height:100%;background:var(--acc)}'
    + '.d10-rv summary{cursor:pointer;font-size:14px}.d10-rv summary small{font-size:12px;color:var(--muted);font-weight:600}.d10v-top{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px;font-size:13px}.d10v-tb{width:100%;max-width:820px;border-collapse:collapse;margin-top:8px;font-size:13px;font-variant-numeric:tabular-nums}.d10v-tb th,.d10v-tb td{padding:5px 8px;border-bottom:1px solid var(--line);text-align:center}.d10v-tb th{font-size:12px;color:var(--muted)}.d10v-tb .l{text-align:left}.d10v-tb td small{display:block;font-size:12px;color:var(--muted)}.d10v-tb td.up{color:var(--win);font-weight:800}.d10v-tb td.dn{color:var(--acc);font-weight:800}'
    + '#d10-print{display:none}'
    + '@media print{@page{size:A4 portrait;margin:0}html.d10-printing body>*:not(#d10-print){display:none!important}html.d10-printing #d10-print{display:block!important}html.d10-printing,html.d10-printing body{background:#fff!important;margin:0!important;padding:0!important}'
    + '#d10-print .pg{width:210mm;height:296mm;display:grid;grid-template-columns:repeat(3,63mm);grid-auto-rows:88mm;justify-content:center;align-content:center;page-break-after:always;break-after:page;-webkit-print-color-adjust:exact;print-color-adjust:exact}'
    + '#d10-print .pc{width:63mm;height:88mm;overflow:hidden;position:relative;outline:.2mm dashed var(--uin32, #bbb);outline-offset:-.1mm}#d10-print .pc :is(.ycard,.yfc){position:absolute;left:0;top:0;width:210px!important;height:300px!important;--u:2.1px;transform:scale(1.13,1.109);transform-origin:top left;box-shadow:none!important;border-radius:0!important}#d10-print .pc .d10p-bk{font-size:3mm;padding:4mm}#d10-print .pc .d10p-bk b{font-size:4mm}#d10-print .pc .d10p-bk q{font-size:3.4mm}#d10-print .pc .d10p-bk u{font-size:2.6mm}}';
  function css() { if (document.getElementById('d10-css')) return; var s = document.createElement('style'); s.id = 'd10-css'; s.textContent = CSS; document.head.appendChild(s); }
  css();

  function IN() { return window.YG_IN ? window.YG_IN() : null; }
  function key(d) { return Y.careerKey(d, 'desk10'); }
  function st(d) { var s = Y.loadJson(key(d), {}) || {}; ['env', 'print', 'bud'].forEach(function (k) { if (!s[k] || typeof s[k] !== 'object') s[k] = {}; }); if (!Array.isArray(s.rv)) s.rv = []; return s; }
  function put(d, s) { Y.saveJson(key(d), s); }
  function cn(n) { return Y.cleanName ? Y.cleanName(n || '') : String(n || ''); }
  function ln(n) { n = cn(n); var p = n.split(' '); return p[p.length - 1] || n; }
  function day(s) { return String(s || '').slice(0, 10); }
  function dt(s) { return day(s).replace(/-/g, '.'); }
  function D() { return (Y.state && Y.state.data) || null; }
  function face(d, n, id) { var p = (d.squad || []).filter(function (x) { return cn(x.name) === n; })[0]; return Y.faceHtml ? Y.faceHtml(id != null ? id : p && p.id, n, 'face sm', p ? 'me' : null) : ''; }
  function friendly(c) { var I = IN(); try { return !!(I && I.isFriendlyComp && I.isFriendlyComp(c)); } catch (e) { return false; } }
  // our club's finished match records, newest first (same reading as desk9)
  function recs(d) {
    var I = IN(), S = null; try { S = I && I.mcStore ? I.mcStore(d) : null; } catch (e) { S = null; }
    var L = (S && Array.isArray(S.list) ? S.list : []).concat(S && Array.isArray(S.later) ? S.later : []);
    var out = L.filter(function (r) { return r && r.date && (r.home === d.club || r.away === d.club) && r.hs != null && r['as'] != null && !isNaN(+r.hs) && !isNaN(+r['as']) && !(S.live && S.live.id === r.id && !(S.live.done)); })
      .map(function (r) { var h = r.mineHome != null ? !!r.mineHome : r.home === d.club; return { r: r, h: h, opp: h ? r.away : r.home, gf: +(h ? r.hs : r['as']), ga: +(h ? r['as'] : r.hs), date: day(r.date), comp: r.comp || '', id: [r.date || '', r.home || '', r.away || ''].join('|') }; })
      .sort(function (a, b) { return b.date.localeCompare(a.date); });
    return Y.pastOnly ? Y.pastOnly(d, out) : out;   // past-only-v2: reports set aside after an older save was loaded stay out until the game gets there
  }
  function goals(M) {
    var ev = (M.r.ev || []).filter(function (e) { return e && e.k === 'goal' && e.t != null; }).slice().sort(function (a, b) { return a.t - b.t; }), f = 0, a = 0;
    return ev.map(function (e) { var ours = !!e.home === M.h; var b = [f, a]; if (ours) f++; else a++; return { t: e.t, ours: ours, who: cn(e.who || ''), ast: e.ast ? cn(e.ast) : '', og: !!e.og, before: b, after: [f, a] }; });
  }
  // a record whose goal minutes are all known (or 0-0)
  function timed(M) { var G = goals(M); return M.gf + M.ga === 0 || (G.length === M.gf + M.ga) ? G : null; }
  var LA = {};
  function redraw(sec, fn) { var a = LA[sec]; if (!a) return; var el = document.querySelector('.d10-' + sec); if (!el) return; var t = document.createElement('div'); t.innerHTML = fn.apply(null, a); if (t.firstChild) el.replaceWith(t.firstChild); }

  // ═════ ㉑ 내 중계 카드: the rule editor (설정 › 실험실 › 📺 중계 노트) ═════
  var FROM = [45, 60, 70, 75, 80, 85];
  function rulesL() { var M = Y.loadJson('yagobi.pnote.my', {}) || {}; return (Array.isArray(M.L) ? M.L : []).slice(0, 3); }
  function rulesSave(L) { Y.saveJson('yagobi.pnote.my', { L: L.slice(0, 3) }); }
  function sitOk(k, us, th) { var g = us - th; return k === 'any' || (k === 'lead1' && g === 1) || (k === 'lead' && g > 0) || (k === 'level' && g === 0) || (k === 'behind1' && g === -1) || (k === 'behind' && g < 0); }
  // when the rule would have shown in a past match: the first minute from 'from' to 90 where the score fits (the card window's
  // own pauses aside). Only matches whose goal minutes are all known.
  function replay(d, R) {
    var out = [], skip = 0; recs(d).filter(function (M) { return !friendly(M.comp); }).slice(0, 10).forEach(function (M) {
      var G = timed(M); if (!G) { skip++; return; }
      var at = null; for (var m = Math.max(2, +R.from || 0); m <= 90 && at == null; m++) { var us = 0, th = 0; G.forEach(function (g) { if (g.t <= m) { if (g.ours) us++; else th++; } }); if (sitOk(R.sit, us, th)) at = m; }
      out.push({ M: M, at: at });
    });
    return { L: out, skip: skip };
  }
  function rules() {
    css(); var P = Y.mods.pnote && Y.mods.pnote._my; if (!P) return '';
    var L = rulesL(), d = D();
    var sel = function (i, k, o, v) { return '<select data-d10r="' + i + ':' + k + '" aria-label="' + (i + 1) + '번 카드 ' + ({ from: '시작 시간', sit: '상황', show: '보여 줄 숫자' }[k] || k) + '">' + o.map(function (x) { return '<option value="' + esc(String(x[0])) + '"' + (String(v) === String(x[0]) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select>'; };
    var sitO = Object.keys(P.sit).map(function (k) { return [k, P.sit[k][0]]; }), showO = Object.keys(P.show).map(function (k) { return [k, P.show[k][0]]; });
    var rows = L.map(function (R, i) { return '<div class="d10r-row"><input type="checkbox" data-d10r="' + i + ':on"' + (R.on === 0 ? '' : ' checked') + ' aria-label="' + (i + 1) + '번 카드 켜기"> ' + sel(i, 'from', FROM.map(function (m) { return [m, m + '분']; }), R.from) + '부터 '
      + sel(i, 'sit', sitO, R.sit) + ' 이면 ' + sel(i, 'show', showO, R.show) + ' 보여 주기<button type="button" class="x" data-d10rx="' + i + '" aria-label="' + (i + 1) + '번 카드 지우기" title="지우기">✕</button></div>'; }).join('');
    var R0 = L.filter(function (r) { return r.on !== 0; })[0], pv = '';
    if (R0 && P.sit[R0.sit] && P.show[R0.show]) {
      var rp = d ? replay(d, R0) : { L: [], skip: 0 }, hit = rp.L.filter(function (x) { return x.at != null; });
      pv = '<div class="d10r-pv"><div><div class="d10-nx"><div class="hd"><span class="c">내 카드</span><span class="t">' + esc(P.sit[R0.sit][0]) + ' · ' + R0.from + '′부터</span><span class="m">' + (hit[0] ? hit[0].at : R0.from) + '′</span></div><div class="bd"><span class="ic">📌</span><div><div class="l1">' + esc(P.sit[R0.sit][1]) + '</div><div class="l2">' + esc(P.show[R0.show][0]) + ' <em>(경기 때 숫자)</em></div></div></div></div></div>'
        + '<div class="d10r-rp">' + (rp.L.length ? '1번 카드 · 지난 ' + rp.L.length + '경기에 이 규칙이 있었다면 <b>' + hit.length + '경기</b>에서 뜰 조건이었어요.' + (hit.length ? '<div class="d10r-ch">' + rp.L.map(function (x) { return '<span class="' + (x.at != null ? 'on' : '') + '" title="' + esc(dt(x.M.date) + ' ' + cn(x.M.opp) + ' ' + x.M.gf + '-' + x.M.ga) + '">' + esc(x.M.date.slice(5).replace('-', '/')) + ' ' + (x.at != null ? x.at + '′' : '—') + '</span>'; }).join('') + '</div>' : '') : '경기 기록이 쌓이면 지난 경기에서 몇 번 떴을지 보여 드려요.')
        + (rp.skip ? '<p class="d10-note" style="margin-top:4px">골 시간이 남지 않은 ' + rp.skip + '경기는 뺐어요.</p>' : '') + '</div></div>';
    }
    return '<div class="d10r"><h4>📌 내 카드<small>정한 때에 내가 고른 숫자를 띄워요 · 3개까지 · 경기마다 한 번 · 다른 카드보다 먼저</small></h4>' + (rows || '<p class="d10-note" style="margin:0">예: "75분부터 · 한 골 차 리드 이면 · 최근 10분 상대 슈팅" → 잠글지 정할 때 바로 봐요.</p>')
      + (L.length < 3 ? '<button type="button" class="d10-btn" data-d10radd style="margin-top:6px">+ 내 카드 만들기</button>' : '') + pv + '</div>';
  }
  function rulesRedraw() { var w = document.querySelector('[data-d10my]'); if (w) w.innerHTML = rules(); }

  // ═════ ㉓ 이름 가리고 비교 (영입 보드) ═════
  var BL = { keys: '', pick: '', open: 0, order: null };
  var BL_ROWS = [['minutes', '출전 시간', function (v) { return Math.round(v).toLocaleString() + '분'; }], ['rating', '평균 평점', function (v) { return v.toFixed(2); }], ['g90', '골 / 90분', function (v) { return v.toFixed(2); }], ['a90', '도움 / 90분', function (v) { return v.toFixed(2); }],
    ['kp90', '키패스 / 90분', function (v) { return v.toFixed(1); }], ['prog90', '전진 패스 / 90분', function (v) { return v.toFixed(1); }], ['xgp90', '기대 득점 / 90분', function (v) { return v.toFixed(2); }], ['tkp', '태클 성공률', function (v) { return Math.round(v) + '%'; }], ['int90', '가로채기 / 90분', function (v) { return v.toFixed(1); }], ['aer', '공중볼 승률', function (v) { return Math.round(v) + '%'; }], ['svp', '선방률', function (v) { return Math.round(v) + '%'; }]];
  function blind(d, C) {
    css(); C = (C || []).filter(function (x) { return x && x.k && x.minutes > 0; });
    var g0 = C[0] && C[0].group, same = C.filter(function (x) { return x.group === g0; }), L = (same.length >= 2 ? same : C).slice(0, 3);
    var head = '<h3>🙈 이름 가리고 비교<small>영입 보드 후보 ' + L.length + '명 · 이름·나이·소속·주급을 가리고 기록만 봐요</small></h3>';
    if (L.length < 2) return '<div class="d10 d10-bl">' + head + '<p class="d10-note">출전 기록이 있는 후보가 보드에 2명 이상 있으면 여기서 이름을 가리고 비교할 수 있어요.</p></div>';
    var ks = L.map(function (x) { return x.k; }).join(','); if (BL.keys !== ks) { BL.keys = ks; BL.pick = ''; BL.open = 0; BL.order = null; }
    if (!BL.order || BL.order.length !== L.length) { BL.order = L.map(function (x, i) { return i; }); for (var q = BL.order.length - 1; q > 0; q--) { var j = Math.floor(Math.random() * (q + 1)), z = BL.order[q]; BL.order[q] = BL.order[j]; BL.order[j] = z; } }   // not the board's order
    var O = BL.order.map(function (i) { return L[i]; }).filter(Boolean);
    LA.bl = [d, C];
    var rows = BL_ROWS.filter(function (r) { return O.filter(function (x) { return x[r[0]] != null && !isNaN(+x[r[0]]); }).length >= 2; });
    var top = {}; rows.forEach(function (r) { var v = O.map(function (x) { return x[r[0]] != null ? +x[r[0]] : -1; }); top[r[0]] = Math.max.apply(null, v); });
    var col = function (x, i) {
      var L0 = 'ABC'.charAt(i), on = BL.pick === x.k;
      return '<div class="d10b-c' + (on ? ' on' : '') + '"><div class="d10b-l"><b>' + L0 + '</b><small>' + esc(x.posKo || '') + '</small></div><dl>' + rows.map(function (r) { var v = x[r[0]]; return '<dt>' + r[1] + '</dt><dd class="' + (v != null && +v === top[r[0]] && rows.length ? 'best' : '') + '">' + (v != null && !isNaN(+v) ? r[2](+v) : '—') + '</dd>'; }).join('') + '</dl>'
        + (BL.open ? '<div class="d10b-id">' + (Y.faceHtml ? Y.faceHtml(x.id, x.name, 'face sm', x.clubId != null ? x.clubId : null) : '') + '<div><b>' + esc(x.name) + '</b><small>' + esc([x.age ? x.age + '세' : '', x.club || ''].filter(Boolean).join(' · ')) + '</small><small>주급 ' + esc(x.wage || '–') + ' · 몸값 ' + esc(x.money || '–') + '</small></div></div><button type="button" class="d10-btn" data-scp="' + esc(x.k) + '">선수 보기 ›</button>'
          : '<button type="button" class="d10-btn' + (on ? ' p' : '') + '" data-d10bp="' + esc(x.k) + '" aria-pressed="' + on + '">' + (on ? '✓ 고른 후보' : '이 후보 고르기') + '</button>') + '</div>';
    };
    var picked = O.filter(function (x) { return x.k === BL.pick; })[0];
    return '<div class="d10 d10-bl">' + head + '<div class="d10b-g">' + O.map(col).join('') + '</div>'
      + '<div class="d10b-top">' + (BL.open ? '<b style="font-size:13.5px">' + (picked ? '고른 후보: ' + esc(picked.name) + ' (' + 'ABC'.charAt(O.indexOf(picked)) + ')' : '') + '</b><button type="button" class="d10-btn" data-d10bx>다시 가리기</button>'
        : '<button type="button" class="d10-btn p" data-d10bo' + (BL.pick ? '' : ' disabled') + '>후보 신원 공개 ›</button><button type="button" class="d10-btn" data-d10bs>순서 섞기</button><small style="font-size:12px;color:var(--muted)">' + (BL.pick ? '' : '한 명을 먼저 고르면 공개할 수 있어요') + '</small>') + '</div>'
      + '<p class="d10-note">초록 숫자 = 그 줄에서 가장 좋은 기록 · 기록은 지난 경기들의 공개 숫자예요 (출전 300분이 안 되면 90분당 숫자는 비어요). 이름을 몰라도 같은 기준으로 보려고 가려요.</p></div>';
  }

  // ═════ ㉔ 승격 멤버 동창회 (카드 앨범 › 👋 작별) ═════
  var RU = { sea: '' };
  function reunion(d, S) {
    css(); LA.ru = [d, S];
    var club = d.club, CS = (d.careerSeasons || []).filter(function (s) { return s && cn(s.club) === cn(club) && /승격|우승/.test(s.outcome || ''); });
    if (!CS.length) return '';
    CS.sort(function (a, b) { return String(b.season).localeCompare(String(a.season)); });
    var sea = RU.sea && CS.some(function (s) { return s.season === RU.sea; }) ? RU.sea : CS[0].season, row = CS.filter(function (s) { return s.season === sea; })[0];
    var M = {}, PL = ((d.past || {}).players) || [], cards = (S && S.list) || [];
    PL.forEach(function (p) { (p.c || []).forEach(function (c) { if (c && c[0] === sea && cn(c[2]) === cn(club) && (+c[4] || 0) >= 5) M[cn(p.name)] = { n: cn(p.name), id: p.id, apps: +c[4] || 0, g: +c[5] || 0, a: +c[6] || 0, P: p }; }); });
    cards.forEach(function (c) { if (c && c.club === club && c.sea === sea && c.t !== 'bye' && c.n && !M[c.n]) M[c.n] = { n: c.n, id: c.id, cards: 0 }; if (c && c.club === club && c.sea === sea && M[c.n] && M[c.n].cards != null) M[c.n].cards++; });
    var sq = {}; (d.squad || []).forEach(function (p) { sq[cn(p.name)] = p; });
    var bye = {}; cards.forEach(function (c) { if (c && c.t === 'bye' && c.club === club) bye[c.n] = c; });
    var L = Object.keys(M).map(function (k) { var m = M[k], now, cls = '';
      if (sq[k]) { now = '지금도 우리 팀' + (sq[k].apps ? ' · 이번 시즌 ' + sq[k].apps + '경기' : ''); cls = 'in'; }
      else if (bye[k]) { now = '떠남 · ' + (String(bye[k].note || '').split('·')[0].trim() || (bye[k].sea ? bye[k].sea + ' 시즌' : '')); cls = 'out'; }
      else { var last = m.P && (m.P.c || []).slice().sort(function (a, b) { return (+b[1] || 0) - (+a[1] || 0); })[0]; var lent = ((d.market || {}).loanedOut || []).some(function (n) { return cn(n) === k; }), past = last && last[0] !== d.season && !lent;
        now = lent ? '임대 나가 있음' : last && cn(last[2]) !== cn(club) ? '지금 ' + cn(last[2]) + ' (' + last[0] + ')' : past ? '떠남 · ' + last[0] + ' 시즌까지' : '소식 없음'; cls = lent ? 'in' : past || last && cn(last[2]) !== cn(club) ? 'out' : ''; }
      return { m: m, now: now, cls: cls }; }).sort(function (a, b) { return (b.m.apps ? 1 : 0) - (a.m.apps ? 1 : 0) || (b.m.apps || 0) - (a.m.apps || 0) || (b.m.cards || 0) - (a.m.cards || 0); });
    var stay = L.filter(function (x) { return x.cls === 'in'; }).length;
    var seg = CS.length > 1 ? '<div class="seg small" style="margin-top:8px">' + CS.map(function (s) { return '<button type="button" data-d10ru="' + esc(s.season) + '" class="' + (s.season === sea ? 'on' : '') + '">' + esc(s.season) + '</button>'; }).join('') + '</div>' : '';
    return '<div class="d10 d10-ru"><h3>🎓 ' + (/승격/.test(row.outcome || '') ? '승격' : '우승') + ' 멤버 동창회<small>' + esc(sea) + ' · ' + esc(row.division || '') + ' ' + esc(row.position || '') + ' · ' + esc(row.outcome || '') + '</small></h3>' + seg
      + '<div class="d10u-sum"><span>그때 멤버 <b>' + L.length + '</b>명</span><span>지금도 남은 <b>' + stay + '</b>명</span><span>떠난 <b>' + L.filter(function (x) { return x.cls === 'out'; }).length + '</b>명</span>' + (L.filter(function (x) { return !x.cls; }).length ? '<span>소식 없음 <b>' + L.filter(function (x) { return !x.cls; }).length + '</b>명</span>' : '') + '</div>'
      + Y.modPiece('tide', 'last', [d, sea])   // lastman-v1
      + (L.length ? '<div class="d10u-l">' + L.slice(0, 40).map(function (x) { var m = x.m; return '<div class="d10u-r">' + face(d, m.n, m.id) + '<div><b>' + esc(m.n) + '</b><small>' + (m.apps ? esc(sea) + ' · ' + m.apps + '경기 ' + m.g + '골 ' + m.a + '도움' : '카드로 확인 · 그 시즌 카드 ' + (m.cards || 1) + '장') + '</small><span class="d10u-now ' + x.cls + '">' + esc(x.now) + '</span></div></div>'; }).join('') + '</div>'
        : '<p class="d10-note">그 시즌 선수 기록이 아직 없어요. 선수 커리어 기록이나 카드가 쌓이면 채워져요.</p>')
      + '<p class="d10-note">그 시즌 5경기 이상 뛴 선수 (선수 커리어 기록) + 그 시즌 카드를 받은 선수 · 떠난 방식은 👋 작별 카드에서 읽어요.</p></div>';
  }

  // ═════ ㉕ 기념 매치볼 (트로피룸 › 👕 유니폼·매치볼) ═════
  // ball-real-v1 (jacob 12-11 '공좀 진짜 공처럼'): a real football — the 12 pentagons and 20 hexagons of a truncated icosahedron
  //   projected onto the sphere (curved seams), lit from the top left; drawn by a dev script, no outside art
  var BALL = '<svg viewBox="0 0 100 100" aria-hidden="true" class="yball"><defs><radialGradient id="ybS" cx="36%" cy="30%" r="75%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-opacity=".28" style="stop-color:var(--uin10, #1b2233)"/><stop offset="1" stop-opacity=".6" style="stop-color:var(--uin7, #0b1020)"/></radialGradient><clipPath id="ybC"><circle cx="50" cy="50" r="46"/></clipPath></defs><circle cx="50" cy="50" r="46" style="fill:var(--uin39, #f4f5f7)"/><g clip-path="url(#ybC)" stroke-width=".8" stroke-linejoin="round" style="stroke:var(--uin28, #9aa1ad)"><path fill="none" d="M91.0 31.6 89.4 28.3 87.6 25.1 85.6 22.0 83.3 19.1 80.8 16.5 78.5 15.0 75.9 13.8 73.1 12.8 70.2 12.0 67.3 11.5 66.8 13.1 66.3 14.9 65.6 17.0 64.8 19.3 63.9 21.7 66.2 24.4 68.4 27.3 70.4 30.4 72.4 33.6 74.1 36.8 77.2 37.7 80.1 38.6 82.9 39.6 85.4 40.7 87.6 41.8 88.8 39.6 89.7 37.5 90.4 35.4 90.8 33.4ZM32.3 18.6 34.9 19.5 37.7 20.7 40.6 22.0 43.5 23.6 46.5 25.2 49.9 24.2 53.5 23.3 57.1 22.6 60.6 22.0 63.9 21.7 64.8 19.3 65.6 17.0 66.3 14.9 66.8 13.1 67.3 11.5 64.6 9.6 61.9 8.0 59.0 6.7 56.0 5.6 53.1 4.9 49.6 5.0 46.1 5.4 42.5 6.1 39.0 7.1 35.7 8.4 34.8 9.9 34.0 11.7 33.3 13.8 32.8 16.1ZM78.7 72.6 81.4 70.3 83.9 67.8 86.2 65.1 88.2 62.4 89.9 59.7 90.0 56.2 89.8 52.6 89.3 48.9 88.6 45.3 87.6 41.8 85.4 40.7 82.9 39.6 80.1 38.6 77.2 37.7 74.1 36.8 72.2 39.3 70.0 41.8 67.7 44.5 65.3 47.1 62.9 49.7 63.5 53.4 64.1 57.0 64.6 60.7 64.9 64.2 65.2 67.6 68.2 68.9 71.0 70.0 73.8 71.0 76.4 71.9ZM65.2 67.6 64.9 64.2 64.6 60.7 64.1 57.0 63.5 53.4 62.9 49.7 59.6 48.3 56.2 46.8 52.7 45.4 49.2 43.9 45.8 42.6 42.8 44.6 39.7 46.8 36.7 49.0 33.8 51.1 31.0 53.3 31.2 56.9 31.6 60.6 32.1 64.3 32.7 67.8 33.3 71.1 36.6 72.9 40.0 74.5 43.5 76.0 47.0 77.2 50.4 78.3 53.4 76.5 56.5 74.5 59.5 72.3 62.4 70.0ZM17.5 29.3 17.0 32.5 16.6 35.9 16.5 39.5 16.6 43.1 16.9 46.6 19.3 47.9 22.0 49.3 24.9 50.6 27.9 52.0 31.0 53.3 33.8 51.1 36.7 49.0 39.7 46.8 42.8 44.6 45.8 42.6 45.9 39.0 46.0 35.4 46.1 31.8 46.3 28.4 46.5 25.2 43.5 23.6 40.6 22.0 37.7 20.7 34.9 19.5 32.3 18.6 29.1 20.3 25.9 22.3 22.9 24.5 20.1 26.8ZM84.7 19.8 82.9 17.8 81.1 16.1 79.2 14.5 77.4 13.1 75.7 11.8 76.8 12.6 78.0 13.5 79.0 14.3 80.0 15.3 80.8 16.5 83.3 19.1 85.6 22.0 87.6 25.1 89.4 28.3 91.0 31.6 92.4 33.7 93.6 36.0 94.5 38.3 95.1 40.7 95.5 43.2 95.3 42.3 95.2 41.3 95.0 40.4 94.8 39.4 94.5 38.3 93.3 34.5 91.7 30.6 89.7 26.8 87.4 23.2ZM35.7 8.4 39.0 7.1 42.5 6.1 46.1 5.4 49.6 5.0 53.1 4.9 54.1 4.4 55.1 4.3 56.1 4.4 57.1 4.6 58.1 4.7 55.6 4.3 53.0 4.1 50.3 4.0 47.4 4.1 44.5 4.3 40.5 5.0 36.5 6.0 32.7 7.4 29.2 9.0 25.9 10.8 25.3 11.2 24.7 11.6 24.1 12.0 23.5 12.4 22.9 12.8 25.2 11.4 27.6 10.3 30.2 9.4 32.9 8.7ZM72.3 86.3 73.6 87.0 74.7 87.4 75.7 87.6 76.5 87.5 77.1 87.2 79.7 85.1 82.3 82.8 84.7 80.2 86.9 77.5 88.8 74.7 90.4 72.0 91.8 69.2 93.0 66.4 94.0 63.5 94.7 60.5 94.3 60.5 93.6 60.4 92.7 60.2 91.4 60.0 89.9 59.7 88.2 62.4 86.2 65.1 83.9 67.8 81.4 70.3 78.7 72.6 77.8 75.7 76.7 78.6 75.4 81.5 73.9 84.0ZM94.5 38.3 94.8 39.4 95.0 40.4 95.2 41.3 95.3 42.3 95.5 43.2 95.9 46.6 96.0 50.1 95.9 53.7 95.4 57.2 94.7 60.5 94.0 63.5 93.0 66.4 91.8 69.2 90.4 72.0 88.8 74.7 88.8 74.7 88.8 74.7 88.8 74.7 88.8 74.7 88.8 74.7 90.7 71.5 92.4 67.8 93.9 63.8 95.0 59.3 95.8 54.7 96.0 50.8 95.9 47.3 95.6 44.0 95.1 41.0ZM5.2 39.5 6.0 36.5 7.0 33.6 8.3 30.8 9.9 28.2 11.7 25.7 13.5 22.8 15.5 20.0 17.8 17.3 20.3 14.9 22.9 12.8 23.5 12.4 24.1 12.0 24.7 11.6 25.3 11.2 25.9 10.8 23.6 12.4 21.1 14.2 18.7 16.3 16.2 18.8 13.8 21.6 11.4 25.0 9.3 28.6 7.6 32.2 6.3 35.8 5.3 39.2 5.3 39.2 5.3 39.3 5.3 39.3 5.2 39.4ZM46.8 95.9 50.4 96.0 54.0 95.8 57.8 95.3 61.4 94.6 65.0 93.5 67.6 92.5 70.2 91.3 72.6 90.1 74.9 88.7 77.1 87.2 76.5 87.5 75.7 87.6 74.7 87.4 73.6 87.0 72.3 86.3 69.0 87.5 65.6 88.5 62.0 89.2 58.4 89.7 54.8 89.9 52.3 91.3 49.7 92.5 47.1 93.4 44.6 94.0 42.1 94.3 43.0 95.0 43.9 95.5 44.8 95.7 45.8 95.8ZM42.1 94.3 44.6 94.0 47.1 93.4 49.7 92.5 52.3 91.3 54.8 89.9 54.0 88.1 53.1 86.0 52.2 83.6 51.3 81.0 50.4 78.3 47.0 77.2 43.5 76.0 40.0 74.5 36.6 72.9 33.3 71.1 30.5 72.3 27.8 73.4 25.2 74.3 22.8 75.0 20.6 75.5 21.1 78.2 21.8 80.8 22.7 83.1 23.8 85.3 25.0 87.1 28.1 89.1 31.5 90.8 35.0 92.2 38.5 93.4ZM4.7 56.8 5.2 57.6 6.1 58.4 7.3 59.1 8.8 59.8 10.5 60.4 11.2 57.7 12.3 55.0 13.6 52.2 15.1 49.4 16.9 46.6 16.6 43.1 16.5 39.5 16.6 35.9 17.0 32.5 17.5 29.3 15.9 28.3 14.5 27.4 13.3 26.7 12.4 26.1 11.7 25.7 9.9 28.2 8.3 30.8 7.0 33.6 6.0 36.5 5.2 39.5 4.6 42.8 4.1 46.3 4.0 49.9 4.2 53.4ZM8.0 68.8 9.7 72.2 11.7 75.4 13.9 78.5 16.3 81.3 18.9 83.9 19.9 84.8 21.0 85.7 22.1 86.4 23.5 86.9 25.0 87.1 23.8 85.3 22.7 83.1 21.8 80.8 21.1 78.2 20.6 75.5 18.2 72.8 15.9 69.9 13.8 66.8 12.0 63.6 10.5 60.4 8.8 59.8 7.3 59.1 6.1 58.4 5.2 57.6 4.7 56.8 5.0 59.2 5.5 61.7 6.2 64.1 7.1 66.5Z"/><path d="M62.9 49.7 65.3 47.1 67.7 44.5 70.0 41.8 72.2 39.3 74.1 36.8 72.4 33.6 70.4 30.4 68.4 27.3 66.2 24.4 63.9 21.7 60.6 22.0 57.1 22.6 53.5 23.3 49.9 24.2 46.5 25.2 46.3 28.4 46.1 31.8 46.0 35.4 45.9 39.0 45.8 42.6 49.2 43.9 52.7 45.4 56.2 46.8 59.6 48.3ZM58.1 4.7 57.1 4.6 56.1 4.4 55.1 4.3 54.1 4.4 53.1 4.9 56.0 5.6 59.0 6.7 61.9 8.0 64.6 9.6 67.3 11.5 70.2 12.0 73.1 12.8 75.9 13.8 78.5 15.0 80.8 16.5 80.0 15.3 79.0 14.3 78.0 13.5 76.8 12.6 75.7 11.8 72.5 9.9 69.0 8.1 65.4 6.7 61.8 5.5ZM95.5 43.2 95.1 40.7 94.5 38.3 93.6 36.0 92.4 33.7 91.0 31.6 90.8 33.4 90.4 35.4 89.7 37.5 88.8 39.6 87.6 41.8 88.6 45.3 89.3 48.9 89.8 52.6 90.0 56.2 89.9 59.7 91.4 60.0 92.7 60.2 93.6 60.4 94.3 60.5 94.7 60.5 95.4 57.2 95.9 53.7 96.0 50.1 95.9 46.6ZM72.6 90.1 76.5 87.6 80.2 84.7 83.5 81.5 86.4 78.2 88.8 74.7 88.8 74.7 88.8 74.7 88.8 74.7 88.8 74.7 88.8 74.7 86.9 77.5 84.7 80.2 82.3 82.8 79.7 85.1 77.1 87.2 74.9 88.7 72.6 90.1 70.2 91.3 67.6 92.5 65.0 93.5 66.3 93.0 67.7 92.4 69.3 91.8 70.9 91.0ZM20.6 75.5 22.8 75.0 25.2 74.3 27.8 73.4 30.5 72.3 33.3 71.1 32.7 67.8 32.1 64.3 31.6 60.6 31.2 56.9 31.0 53.3 27.9 52.0 24.9 50.6 22.0 49.3 19.3 47.9 16.9 46.6 15.1 49.4 13.6 52.2 12.3 55.0 11.2 57.7 10.5 60.4 12.0 63.6 13.8 66.8 15.9 69.9 18.2 72.8ZM72.3 86.3 73.9 84.0 75.4 81.5 76.7 78.6 77.8 75.7 78.7 72.6 76.4 71.9 73.8 71.0 71.0 70.0 68.2 68.9 65.2 67.6 62.4 70.0 59.5 72.3 56.5 74.5 53.4 76.5 50.4 78.3 51.3 81.0 52.2 83.6 53.1 86.0 54.0 88.1 54.8 89.9 58.4 89.7 62.0 89.2 65.6 88.5 69.0 87.5ZM11.7 25.7 12.4 26.1 13.3 26.7 14.5 27.4 15.9 28.3 17.5 29.3 20.1 26.8 22.9 24.5 25.9 22.3 29.1 20.3 32.3 18.6 32.8 16.1 33.3 13.8 34.0 11.7 34.8 9.9 35.7 8.4 32.9 8.7 30.2 9.4 27.6 10.3 25.2 11.4 22.9 12.8 20.3 14.9 17.8 17.3 15.5 20.0 13.5 22.8ZM18.9 83.9 21.0 85.7 23.3 87.4 25.7 89.1 28.4 90.6 31.2 92.0 34.3 93.2 37.5 94.3 40.7 95.0 43.8 95.6 46.8 95.9 45.8 95.8 44.8 95.7 43.9 95.5 43.0 95.0 42.1 94.3 38.5 93.4 35.0 92.2 31.5 90.8 28.1 89.1 25.0 87.1 23.5 86.9 22.1 86.4 21.0 85.7 19.9 84.8ZM4.7 56.8 4.2 53.4 4.0 49.9 4.1 46.3 4.6 42.8 5.2 39.5 5.2 39.4 5.3 39.3 5.3 39.3 5.3 39.2 5.3 39.2 4.5 43.0 4.1 47.0 4.0 51.3 4.3 55.5 5.1 59.8 5.6 61.9 6.1 63.8 6.7 65.6 7.4 67.3 8.0 68.8 7.1 66.5 6.2 64.1 5.5 61.7 5.0 59.2Z" style="fill:var(--uin10, #1d2230)"/></g><circle cx="50" cy="50" r="46" fill="url(#ybS)"/><ellipse cx="35" cy="27" rx="12" ry="7" fill="#fff" opacity=".35" transform="rotate(-30 35 27)"/><circle cx="50" cy="50" r="46" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="1"/></svg>';
  var MB = { sel: '' };
  function ballsOf(d) {
    var R = recs(d).filter(function (M) { return !friendly(M.comp); }), out = [], seen = {};
    var RANK = { ht: 5, late: 4, cb: 3, first: 2, big: 1 };   // one ball a match: the biggest reason names it, the rest go on its plaque
    var add = function (M, k, title, why) { var o = seen[M.id], r = RANK[k.replace(/^ht.*/, 'ht')] || 0; if (!o) { o = seen[M.id] = { M: M, k: k, title: title, why: why, r: r, tags: [title] }; out.push(o); return; } if (o.tags.indexOf(title) < 0) o.tags.push(title); if (r > o.r) { o.k = k; o.title = title; o.why = why; o.r = r; } };
    R.slice().reverse().forEach(function (M, i, A) {
      var G = timed(M) || [], by = {};   // comebacks / late winners / hat-tricks only when every goal minute is known
      G.forEach(function (g) { if (g.ours && !g.og && g.who) by[g.who] = (by[g.who] || 0) + 1; });
      Object.keys(by).forEach(function (n) { if (by[n] >= 3) add(M, 'ht' + n, ln(n) + ' ' + (by[n] >= 4 ? by[n] + '골' : '해트트릭'), n + ' 혼자 ' + by[n] + '골'); });
      if (M.gf > M.ga && G.some(function (g) { return g.before[1] > g.before[0]; })) add(M, 'cb', '역전승', '먼저 지고 있다가 뒤집은 경기');
      var lw = G.filter(function (g) { return g.ours && g.t >= 88 && g.after[0] > g.after[1] && g.before[0] <= g.before[1]; }).pop(); if (lw && M.gf > M.ga) add(M, 'late', lw.t + '′ 결승골', (lw.who ? ln(lw.who) + ' · ' : '') + '끝나기 직전에 이긴 경기');
      if (M.gf > M.ga && !A.slice(0, i).some(function (x) { return x.gf > x.ga; })) add(M, 'first', '기록된 첫 승', '야고비가 기록한 ' + cn(d.club) + '의 첫 승리');
    });
    var big = R.filter(function (M) { return M.gf - M.ga >= 3; }).sort(function (a, b) { return (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf; })[0]; if (big) add(big, 'big', '최다 점수 차 승리', (big.gf - big.ga) + '골 차 승리');
    out.forEach(function (o) { o.more = o.tags.length - 1; });   // the other reasons sit on the plaque; the list only counts them
    return out.sort(function (a, b) { return b.M.date.localeCompare(a.M.date); }).slice(0, 12);
  }
  function sco(M) { return M.gf + '-' + M.ga + (M.gf > M.ga ? ' 승' : M.gf < M.ga ? ' 패' : ' 무'); }   // one score format: ours first, then the result
  function balls(d) {
    css(); LA.mb = [d];
    var L = ballsOf(d), head = '<h3>⚽ 기념 매치볼 진열장<small>경기 기록에서 골랐어요 · 해트트릭 · 역전승 · 극장 결승골 · 첫 승 · 최다 점수 차</small></h3>';
    if (!L.length) return '<div class="d10 d10-mb">' + head + '<p class="d10-note">해트트릭이나 역전승 같은 경기가 나오면 그 경기의 공이 여기 놓여요. 처음부터 본 경기만 골 시간이 남아서 고를 수 있어요.</p></div>';
    var s = L.filter(function (x) { return x.M.id === MB.sel; })[0] || L[0], M = s.M, G = goals(M);
    var gl = G.filter(function (g) { return g.ours; }).map(function (g) { return '<li><i>' + g.t + '′</i><span>' + esc(g.og ? '자책골' : ln(g.who) || '?') + (g.ast ? ' <small style="display:inline;color:var(--muted)">(' + esc(ln(g.ast)) + ')</small>' : '') + '</span></li>'; }).join('');
    return '<div class="d10 d10-mb">' + head + '<div class="d10m-w"><div class="d10m-st"><div class="d10-ball">' + BALL + '</div><div class="d10m-plq"><b>' + esc(s.title) + '</b>' + (s.tags && s.tags.length > 1 ? '<small>' + esc(s.tags.filter(function (t) { return t !== s.title; }).join(' · ')) + '</small>' : '') + '<div class="sc">' + sco(M) + '</div><small>' + esc(dt(M.date)) + ' · ' + (M.h ? '홈' : '원정') + ' · ' + esc(cn(M.opp)) + '</small><small>' + esc(M.comp) + '</small></div>'
      + (gl ? '<ul class="d10m-gl">' + gl + '</ul>' : '') + '<button type="button" class="d10-btn" data-mcsel="' + esc(M.id) + '">📰 경기 리포트</button></div>'
      + '<div class="d10m-l" role="listbox" aria-label="매치볼">' + L.map(function (x) { var on = x === s; return '<button type="button" role="option" aria-selected="' + on + '" class="d10m-i' + (on ? ' on' : '') + '" data-d10mb="' + esc(x.M.id) + '"><span class="d10-ball sm">' + BALL + '</span><span><b>' + esc(x.title) + '</b><small>' + esc(dt(x.M.date)) + ' · ' + esc(cn(x.M.opp)) + ' · ' + esc(x.why) + (x.more ? ' · 그 밖에 ' + x.more + '개' : '') + '</small></span><span class="sc">' + sco(x.M) + '</span></button>'; }).join('') + '</div></div></div>';
  }

  // ═════ ㉖ 시즌 개막일 봉투 (🤝 감독 공약 page) ═════
  function envKey(d, sea) { return cn(d.club) + '|' + (sea || d.season || ''); }
  function sealOpen(d) { var t = d.status || {}, z = +t.size || 20, g = t.remaining != null && (+t.played || 0) + (+t.remaining || 0) > 0 ? (+t.played || 0) + (+t.remaining || 0) : Math.max(10, (z - 1) * 2); return (+t.played || 0) <= Math.ceil(g / 4) && !d.seasonComplete && d.phase !== 'review'; }
  function ended(d, sea) { return sea !== d.season || !!d.seasonComplete || d.phase === 'review'; }
  function actual(d, sea) {
    var r = { pos: null, pts: null, top: null };
    if (sea === d.season) { var me = (d.table || []).filter(function (x) { return x && x.mine; })[0]; if (me) { r.pos = +me.pos || null; r.pts = me.points != null ? +me.points : null; } var t = (d.squad || []).slice().sort(function (a, b) { return (b.goals || 0) - (a.goals || 0); })[0]; if (t && t.goals) { r.top = [cn(t.name), t.goals]; r.tops = (d.squad || []).filter(function (p) { return (p.goals || 0) === t.goals; }).map(function (p) { return cn(p.name); }); } }
    else { var cs = (d.careerSeasons || []).filter(function (s) { return s && s.season === sea && cn(s.club) === cn(d.club); })[0]; if (cs) r.pos = parseInt(cs.position, 10) || null; var best = null; (((d.past || {}).players) || []).forEach(function (p) { (p.c || []).forEach(function (c) { if (c && c[0] === sea && cn(c[2]) === cn(d.club) && (!best || (+c[5] || 0) > best[1])) best = [cn(p.name), +c[5] || 0]; }); }); if (best && best[1]) r.top = best; }
    return r;
  }
  function envelope(d) {
    css(); LA.ev = [d];
    var s = st(d), k = envKey(d), E = s.env[k], size = (d.table || []).length || +((d.status || {}).size) || 24;
    var head = '<h3>✉️ 시즌 개막일 봉투<small>나만 보는 예상 세 가지 · 시즌이 끝나야 열려요 · 공약 코인 · 신문 기사에는 영향이 없어요</small></h3>', body = '';
    if (!E || !E.at) {
      if (!sealOpen(d)) body = '<p class="d10-note">이번 시즌 봉투는 리그 4분의 1까지만 봉인할 수 있어요. 다음 시즌 프리시즌에 다시 써 보세요.</p>';
      else { var f = E || {}, sq = (d.squad || []).filter(function (p) { return p && p.name; }).sort(function (a, b) { return (b.goals || 0) - (a.goals || 0) || String(a.name).localeCompare(String(b.name)); });
        body = '<div class="d10e-env"><div class="in"><p class="t">' + esc(d.season || '') + ' 시즌이 끝나면 열어 볼 것.</p>'
          + '<label>최종 리그 순위 <select data-d10e="pos"><option value="">고르기</option>' + Array.apply(null, { length: size }).map(function (_, i) { return '<option value="' + (i + 1) + '"' + (+f.pos === i + 1 ? ' selected' : '') + '>' + (i + 1) + '위</option>'; }).join('') + '</select></label>'
          + '<label>팀 최다 득점 <select data-d10e="top"><option value="">고르기</option>' + sq.map(function (p) { var n = cn(p.name); return '<option value="' + esc(n) + '"' + (f.top === n ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></label>'
          + '<label>시즌 승점 <input type="number" min="0" max="140" data-d10e="pts" value="' + (f.pts != null ? esc(f.pts) : '') + '" placeholder="예: 80"></label>'
          + '<label>미래의 나에게 <input type="text" maxlength="80" data-d10e="note" value="' + esc(f.note || '') + '" placeholder="한 줄 (80자까지)"></label>'
          + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button type="button" class="d10-btn p" data-d10seal' + (f.pos && f.top && f.pts != null && f.pts !== '' ? '' : ' disabled') + '>봉투 봉인하기</button><small>봉인하면 시즌이 끝날 때까지 바꿀 수 없어요.</small></div></div></div>'; }
    } else if (!E.open || !ended(d, d.season)) {
      body = '<div class="d10e-env d10e-sealed"><span class="d10e-seal" aria-hidden="true">Y</span><div class="in"><b>' + esc(d.season || '') + ' 봉투 · 봉인됨</b><small>' + esc(dt(E.at)) + ' 봉인 · 예상 세 가지 + 한 줄</small>'
        + (ended(d, d.season) ? '<button type="button" class="d10-btn p" data-d10open>봉투 열기</button>' : '<small>시즌이 끝나면 여기서 열 수 있어요.</small>') + '</div></div>';
    } else body = opened(d, d.season, E);
    var past = Object.keys(s.env).filter(function (x) { return x !== k && x.indexOf(cn(d.club) + '|') === 0 && s.env[x].at; }).sort().reverse().slice(0, 4);
    var pastH = past.map(function (x) { var sea = x.split('|')[1], E2 = s.env[x]; return E2.open ? '<details class="d10e-past"><summary style="cursor:pointer;font-size:13px;font-weight:700;margin-top:8px">' + esc(sea) + ' 봉투</summary>' + opened(d, sea, E2) + '</details>' : '<p class="d10-note">' + esc(sea) + ' 봉투가 아직 안 열렸어요 <button type="button" class="d10-btn" data-d10open="' + esc(sea) + '">열기</button></p>'; }).join('');
    return '<div class="d10 d10-ev">' + head + body + pastH + '</div>';
  }
  function opened(d, sea, E) {
    var A = E.res || actual(d, sea), ok = function (b) { return b ? ' class="ok"' : ''; };
    var rows = [['최종 리그 순위', E.pos ? E.pos + '위' : '—', A.pos ? A.pos + '위' : '—', A.pos && +E.pos === A.pos], ['팀 최다 득점', E.top || '—', A.top ? ((A.tops && A.tops.length > 1 ? A.tops.join(' · ') : A.top[0]) + ' ' + A.top[1] + '골') : '—', A.top && (E.top === A.top[0] || (A.tops || []).indexOf(E.top) >= 0)], ['시즌 승점', E.pts != null ? E.pts + '점' : '—', A.pts != null ? A.pts + '점' : '—', A.pts != null && Math.abs(+E.pts - A.pts) <= 3]];
    var hit = rows.filter(function (r) { return r[3]; }).length, of = A.pts == null ? 2 : 3;
    return '<table class="d10e-tb"><thead><tr><th>' + esc(sea) + '</th><th>개막일 예상</th><th>실제</th></tr></thead><tbody>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + esc(r[1]) + '</td><td' + ok(r[3]) + '>' + esc(r[2]) + (r[3] ? ' ✓' : '') + '</td></tr>'; }).join('') + '</tbody></table>'
      + '<p class="d10-note">맞힌 것 ' + hit + ' / ' + of + (of === 2 ? ' (승점은 기록이 없어요)' : ' · 승점은 ±3점까지 맞힌 걸로 봐요') + (A.pos == null ? ' · 실제 순위를 아직 못 읽었어요' : '') + ' · 시즌 중에 팀을 떠난 선수의 골은 못 세요</p>' + (E.note ? '<p class="d10e-q">“' + esc(E.note) + '” <small style="font-size:12px;color:var(--muted);font-style:normal;font-family:inherit">' + esc(dt(E.at)) + '의 나</small></p>' : '');
  }
  function envFill() { var d = D(); if (!d) return; var w = document.querySelector('[data-d10env]'); if (!w) return; w.innerHTML = envelope(d); }

  // ═════ ㉗ 카드 인쇄소 (카드 앨범 › 🖨) ═════
  var PR = { H: null, side: 'front', at: 0 };
  function prCards(H) { var T = H.CARD_T || {}; return (H.list || []).filter(function (c) { return c && c.k && c.t !== 'bye' && T[c.t]; }).sort(function (a, b) { return (T[b.t].rar - T[a.t].rar) || String(b.date || '').localeCompare(String(a.date || '')); }); }
  function prSel(d, H) { var s = st(d), all = prCards(H), byK = {}; all.forEach(function (c) { byK[c.k] = c; }); var sel = (s.print.sel || []).filter(function (k) { return byK[k]; }); var who = {}; sel.forEach(function (k) { who[byK[k].n] = 1; }); all.forEach(function (c) { if (sel.length < 9 && sel.indexOf(c.k) < 0 && !who[c.n]) { sel.push(c.k); who[c.n] = 1; } }); all.forEach(function (c) { if (sel.length < 9 && sel.indexOf(c.k) < 0) sel.push(c.k); }); return sel.slice(0, 9).map(function (k) { return byK[k]; }); }
  function back(d, c, H, prn) { var T = (H.CARD_T || {})[c.t] || {}, s = st(d), line = (s.print.back || {})[c.k] || '';
    return '<div class="d10p-bk"><b>' + esc(c.n) + '</b><span><i>' + esc((T.icon || '') + ' ' + (T.ko || c.t)) + '</i></span><span>' + esc(cn(c.club)) + '</span><span>' + esc(c.sea || '') + ' · ' + esc(dt(c.date)) + '</span>' + (line ? '<q>' + esc(line) + '</q>' : prn ? '<q></q>' : '<q style="opacity:.55">뒷면 한 줄</q>') + '<u>야고비 · ' + esc(String(c.note || T.how || '').slice(0, 60)) + '</u></div>'; }
  function front(c, H) { return String(H.cardHtml(c, H.S) || '').replace(/ data-ycard="[^"]*"/g, ''); }
  function prHtml(d) {
    var H = PR.H, L = prSel(d, H), all = prCards(H), T = H.CARD_T || {}, s = st(d), cur = L[PR.at] || L[0];
    var lab = function (c) { var t = T[c.t] || {}; return (t.icon || '') + ' ' + (t.ko || c.t) + ' · ' + c.n + ' · ' + (c.sea || ''); };
    var sheet = L.map(function (c, i) { return '<div class="d10p-s' + (i === PR.at ? ' on' : '') + '" data-d10ps="' + i + '" role="button" tabindex="0" aria-label="' + (i + 1) + '번 칸 · ' + esc(c.n) + '">' + (PR.side === 'front' ? front(c, H) : back(d, c, H)) + '</div>'; }).join('');
    return '<div class="d10p-w"><div><div class="d10p-sheet">' + sheet + '</div><p class="d10-note" style="text-align:center">A4 한 장 · ' + (PR.side === 'front' ? '앞면' : '뒷면 (양면 인쇄 때 좌우가 뒤집혀 나가요)') + '</p></div>'
      + '<div class="d10p-side"><dl><dt>용지</dt><dd>A4 세로</dd><dt>카드 크기</dt><dd>63 × 88 mm</dd><dt>배치</dt><dd>3 × 3 · ' + L.length + '장</dd></dl>'
      + '<div class="d10p-seg seg small"><button type="button" data-d10pside="front" class="' + (PR.side === 'front' ? 'on' : '') + '">앞면</button><button type="button" data-d10pside="back" class="' + (PR.side === 'back' ? 'on' : '') + '">뒷면</button></div>'
      + (cur ? '<label>' + (PR.at + 1) + '번 칸 카드<select data-d10pc="' + PR.at + '">' + all.slice(0, 200).map(function (c) { return '<option value="' + esc(c.k) + '"' + (c.k === cur.k ? ' selected' : '') + '>' + esc(lab(c)) + '</option>'; }).join('') + '</select></label>'
        + '<label>뒷면에 적을 한 줄<input type="text" maxlength="40" data-d10pb="' + esc(cur.k) + '" value="' + esc((s.print.back || {})[cur.k] || '') + '" placeholder="40자까지"></label>' : '')
      + '<button type="button" class="d10-btn p" data-d10pgo>🖨 양면 PDF 저장 / 인쇄</button>'
      + '<p class="d10-note" style="margin:0">인쇄 창에서 <b>A4 세로 · 실제 크기(100%) · 양면(긴 쪽 넘김) · 머리글/바닥글 끄기</b>를 고르세요. 1쪽 앞면, 2쪽 뒷면이에요.</p></div></div>';
  }
  function printOpen(d, S, H) {
    css(); PR.H = { cardHtml: H.cardHtml, CARD_T: H.CARD_T, list: H.list, S: S }; PR.at = 0; PR.side = 'front';
    var old = document.querySelector('.d10p-ov'); if (old) old.remove();
    var back0 = document.activeElement, ov = document.createElement('div'); ov.className = 'tw-ov d10p-ov';
    ov.innerHTML = '<div class="tw-box" role="dialog" aria-modal="true" aria-label="카드 인쇄"><button type="button" class="tw-x" aria-label="닫기">✕</button><h2 style="margin:0 0 10px;font-size:18px">🖨 내 카드 인쇄<small style="font-size:12.5px;color:var(--muted);font-weight:600;margin-left:8px">진짜 카드처럼 잘라 쓰는 양면 시트</small></h2><div class="d10p-body">' + prHtml(d) + '</div></div>';
    document.body.appendChild(ov);
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey, true); try { if (back0 && back0.focus) back0.focus(); } catch (e) { } };
    var onKey = function (e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } else if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute && e.target.getAttribute('data-d10ps') != null) { e.preventDefault(); e.target.click(); } };
    document.addEventListener('keydown', onKey, true);
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.closest('.tw-x')) close(); });
    var x = ov.querySelector('.tw-x'); if (x) x.focus();
  }
  function prRedraw(focusSel) { var b = document.querySelector('.d10p-ov .d10p-body'), d = D(); if (!b || !d) return; b.innerHTML = prHtml(d); if (focusSel) { var f = b.querySelector(focusSel); if (f) f.focus(); } }
  function prGo() {
    var d = D(); if (!d || !PR.H) return; var L = prSel(d, PR.H), H = PR.H, pad = L.slice(); while (pad.length < 9) pad.push(null);
    var rows = [pad.slice(0, 3), pad.slice(3, 6), pad.slice(6, 9)];
    var fr = rows.map(function (r) { return r.map(function (c) { return '<div class="pc">' + (c ? front(c, H) : '') + '</div>'; }).join(''); }).join('');
    var bk = rows.map(function (r) { return r.slice().reverse().map(function (c) { return '<div class="pc">' + (c ? back(d, c, H, 1) : '') + '</div>'; }).join(''); }).join('');   // long-edge flip: each row mirrored
    var P = document.getElementById('d10-print'); if (P) P.remove(); P = document.createElement('div'); P.id = 'd10-print'; P.innerHTML = '<div class="pg">' + fr + '</div><div class="pg">' + bk + '</div>'; document.body.appendChild(P);
    document.documentElement.classList.add('d10-printing');
    var done = function () { document.documentElement.classList.remove('d10-printing'); var p = document.getElementById('d10-print'); if (p) p.remove(); window.removeEventListener('afterprint', done); };
    window.addEventListener('afterprint', done); setTimeout(function () { try { window.print(); } catch (e) { done(); } }, 60);
  }

  // ═════ ㉚ 출전 시간 예산 (선수단 › 스쿼드, under 🔄 다음 3경기 선발 계획) ═════
  // The manager's own plan, not FM's: the next N league games × 90 minutes for each place of the usual XI, shared out by hand
  // in steps of 90. Stored per formation + N in careerKey 'desk10'.bud. Nothing is sent to FM.
  var GK_ = { GK: '골키퍼', CB: '센터백', FB: '풀백', DM: '수비형 미드', CM: '중앙 미드', AM: '공격형 미드', W: '윙어', ST: '스트라이커' };
  var NEAR = { GK: ['GK'], CB: ['CB', 'DM', 'FB'], FB: ['FB', 'W', 'CB'], DM: ['DM', 'CM', 'CB'], CM: ['CM', 'DM', 'AM'], AM: ['AM', 'CM', 'W'], W: ['W', 'AM', 'ST', 'FB'], ST: ['ST', 'W', 'AM'] };
  function gof(p, pos) { var g = p && p.group; if (g && NEAR[g]) return g; var q = String(pos || (p && p.pos) || '').toUpperCase().replace(/\s+/g, '');
    if (/GK/.test(q)) return 'GK'; if (/^(CDM|DM|DMC)/.test(q)) return 'DM'; if (/^(CB|DC|SW)/.test(q)) return 'CB'; if (/^(LB|RB|DL|DR|LWB|RWB|WB)/.test(q)) return 'FB'; if (/^(CAM|AMC)$/.test(q)) return 'AM'; if (/^(LW|RW|AML|AMR|LM|RM|ML|MR)/.test(q)) return 'W'; if (/^(ST|CF|STC|FC)/.test(q)) return 'ST'; return 'CM'; }
  var BU = { g: '', hl: '' };
  // bud-side-v1 (jacob 12-10 '선수 목록이랑 같이'): the budget sits beside 선수 목록 (FM 순서) (mod-rooms pairs them); a row picked
  //   there opens that man's place here and marks his line.
  function budPick(name) { var d = D(); if (!d) return; var C = budCtx(d); if (!C) return; var k = cn(name), p = C.sq[k]; if (!p) return;
    var g = C.xi[k] || gof(p); if (!C.cap[g]) g = (NEAR[g] || []).filter(function (x) { return C.cap[x]; })[0] || C.g; BU.g = g; BU.hl = k; redraw('bu', budget); }
  function budCtx(d) {
    var N = Math.min(10, (d.next || []).filter(function (g) { return g && g.date && !friendly(g.comp) && g.league !== false; }).length || 0); if (N < 1) return null;
    var sq = {}; (d.squad || []).forEach(function (p) { if (p && p.name && !p.loanedOut) sq[cn(p.name)] = p; });
    var cap = {}, xi = {}; (d.lineup || []).forEach(function (x) { var p = sq[cn(x && x.name)]; if (!p) return; var g = gof(p, x.pos); cap[g] = (cap[g] || 0) + 1; xi[cn(p.name)] = g; });
    if (Object.keys(xi).length < 8) return null;
    var key0 = d.formation || '-', s = st(d), B = s.bud[key0], A = B && B.n === N && B.a || null;   // a plan made for another number of games starts again
    if (A) Object.keys(A).forEach(function (n) { if (!sq[n]) delete A[n]; });   // sold / loaned out: their minutes leave the plan
    if (!A) { A = {}; Object.keys(xi).forEach(function (n) { A[n] = {}; A[n][xi[n]] = N * 90; }); }
    var G = Object.keys(cap).sort(function (a, b) { return ['GK', 'CB', 'FB', 'DM', 'CM', 'AM', 'W', 'ST'].indexOf(a) - ['GK', 'CB', 'FB', 'DM', 'CM', 'AM', 'W', 'ST'].indexOf(b); });
    var g = cap[BU.g] ? BU.g : G.filter(function (x) { return x !== 'GK'; })[0] || G[0]; BU.g = g;
    return { N: N, cap: cap, sq: sq, xi: xi, key: key0, A: A, G: G, g: g, at: B && B.n === N ? B.at : null };
  }
  function budget(d) {
    css(); var C = budCtx(d); LA.bu = [d]; if (!C) return '';
    var G = C.G, g = C.g, max = C.N * 90;
    var tot = function (gg) { return Object.keys(C.A).reduce(function (t, n) { return t + ((C.A[n] || {})[gg] || 0); }, 0); }, pTot = function (n) { var o = C.A[n] || {}; return Object.keys(o).reduce(function (t, k) { return t + (o[k] || 0); }, 0); };
    var chip = function (gg) { var t = tot(gg), c = C.cap[gg] * max, cls = t === c ? 'ok' : t < c ? 'lo' : 'hi'; return '<button type="button" data-d10bg="' + gg + '" class="d10g-chip ' + cls + (gg === g ? ' on' : '') + '" aria-pressed="' + (gg === g) + '"><b>' + esc(GK_[gg] || gg) + (C.cap[gg] > 1 ? ' ×' + C.cap[gg] : '') + '</b><small>' + t.toLocaleString() + ' / ' + c.toLocaleString() + '분</small></button>'; };
    var cand = Object.keys(C.sq).filter(function (n) { var p = C.sq[n], pg = gof(p); return (C.A[n] && C.A[n][g]) || pg === g || (NEAR[pg] || []).indexOf(g) >= 0 && NEAR[g].indexOf(pg) >= 0; })
      .sort(function (a, b) { return ((C.A[b] || {})[g] || 0) - ((C.A[a] || {})[g] || 0) || (C.sq[b].apps || 0) - (C.sq[a].apps || 0); }).slice(0, 10);
    var t0 = tot(g), c0 = C.cap[g] * max, msg = t0 === c0 ? '딱 맞아요' : t0 < c0 ? (c0 - t0) + '분이 비어요' : (t0 - c0) + '분 넘쳐요';
    var rows = cand.map(function (n) { var v = (C.A[n] || {})[g] || 0, pt = pTot(n), over = pt > max, other = Object.keys(C.A[n] || {}).filter(function (k) { return k !== g && C.A[n][k]; }).map(function (k) { return (GK_[k] || k) + '에 ' + C.A[n][k] + '분 배정'; }).join(' · ');
      return '<div class="d10g-r' + (over ? ' over' : '') + (BU.hl && n === BU.hl ? ' hl' : '') + '"><span><b>' + esc(n) + '</b><small>' + esc(GK_[gof(C.sq[n])] || '') + (other ? ' · ' + esc(other) : '') + (over ? ' · 전체 ' + pt + '분 (최대 ' + max + ')' : pt >= max ? ' · 이미 ' + max + '분 다 찼어요' : '') + '</small></span>'
        + '<span class="d10g-ctl"><button type="button" class="d10-btn" data-d10bm="' + esc(n) + '" data-v="-90" aria-label="' + esc(n) + ' 90분 빼기"' + (v ? '' : ' disabled') + '>−</button><b>' + v + '분</b><button type="button" class="d10-btn" data-d10bm="' + esc(n) + '" data-v="90" aria-label="' + esc(n) + ' 90분 더하기"' + (pt >= max ? ' disabled' : '') + '>+</button></span>'
        + '<span class="d10g-bar"><i style="width:' + Math.min(100, v / max * 100).toFixed(0) + '%"></i></span></div>'; }).join('');
    return '<div class="d10 d10-bu"><h3>⏱ 출전 시간 예산<small>남은 리그 ' + C.N + '경기 · 자리마다 ' + max + '분 × 사람 수 · 90분 단위 · 내 계획일 뿐 FM에는 안 보내요</small></h3>'
      + '<div class="d10g-chips">' + G.map(chip).join('') + '</div><p class="d10g-msg"><b>' + esc(GK_[g] || g) + '</b> ' + t0.toLocaleString() + ' / ' + c0.toLocaleString() + '분 · <span class="' + (t0 === c0 ? 'ok' : 'hi') + '">' + msg + '</span></p>'
      + '<div class="d10g-l">' + rows + '</div><div style="display:flex;gap:8px;margin-top:8px;align-items:center;flex-wrap:wrap"><button type="button" class="d10-btn" data-d10breset>주전 기준으로 다시</button><small style="font-size:12px;color:var(--muted)">' + (C.at ? esc(dt(C.at)) + '에 짠 계획 · ' : '처음엔 지금 주전 11명이 자기 자리 ' + max + '분씩 · ') + ' 연장 · 부상 · 징계는 안 셉니다.</small></div></div>';
  }

  // ═════ ㉛ 추천 복기 (이적시장 › 스카우트 › 추천, under the list) ═════
  // 📌 locks today's top 10 for this place (names + their public numbers that day). Later the same men's numbers are read again from
  // the scouting pool, so the lock itself never changes (later games don't leak into what was recommended). Up to 12 locks.
  var RV = { i: 0, cur: null };
  function review(d, X) {
    css(); RV.cur = X; LA.rv = [d, X];
    var s = st(d), L = s.rv.filter(function (r) { return r && r.club===d.club && day(r.at)<=day(d.gameDate) && Array.isArray(r.rows); }), i = Math.min(RV.i, Math.max(0, L.length - 1)), R = L[i];
    var same = s.rv.some(function (r) { return r && r.club===d.club && r.at === d.gameDate && r.sk === X.sk && r.purpose === X.purpose; }), lockB = '<button type="button" class="d10-btn" data-d10rvlock>' + (same ? '📌 오늘 목록으로 다시 잠그기' : '📌 오늘 추천 잠그기') + '</button>';
    if(Y.matchOn()||document.body.classList.contains('hts-on'))return '';
    lockB=Y.modPiece('slreview','controls',[d,X,lockB,s.rv,R]);
    var head = '<summary><b>🗓 추천 복기</b> <small>오늘 목록을 잠가 두고, 반 시즌쯤 뒤에 그 선수들이 실제로 어땠는지 봐요 · 잠근 목록 ' + L.length + '개</small></summary>';
    if (!R) return '<details class="d10 d10-rv" open>' + head + '<p class="d10-note">' + esc(X.slot) + ' · ' + esc(X.purpose) + ' 추천을 최대 10명까지 잠가요. 상위 5명의 이후 기록은 이적 장부에서 확인해요.</p><div style="margin-top:8px">' + lockB + '</div></details>';
    var ago = d.gameDate && R.at ? Math.round((Date.parse(d.gameDate) - Date.parse(R.at)) / 864e5) : null;
    var newSea = R.sea && R.sea !== d.season;   // FM's season numbers start again: no differences across a season change
    var rows = R.rows.map(function (r, j) { var n = X.now ? X.now(r[0]) : null, dm = n && !newSea ? n[2] - r[2] : null, dr = n && !newSea && n[6] != null && r[6] != null ? n[6] - r[6] : null;
      return '<tr><td>' + (j + 1) + '위</td><td class="l"><b>' + esc(r[1]) + '</b><small>' + esc(n && n[7] && cn(n[7]) !== cn(r[7]) ? cn(r[7]) + ' → ' + cn(n[7]) : cn(r[7])) + '</small></td><td>' + (r[6] != null ? (+r[6]).toFixed(2) : '—') + '</td><td>' + (n ? (n[6] != null ? (+n[6]).toFixed(2) : '—') : '<small>목록에 없음</small>') + '</td>'
        + '<td class="' + (dr == null ? '' : dr >= 0.1 ? 'up' : dr <= -0.1 ? 'dn' : '') + '">' + (dr == null ? '—' : (dr > 0 ? '+' : '') + dr.toFixed(2)) + '</td><td>' + (newSea ? (n ? '새 시즌 ' + Math.round(n[2]).toLocaleString() + '분' : '—') : dm == null ? '—' : (dm >= 0 ? '+' : '') + Math.round(dm).toLocaleString() + '분') + '</td></tr>'; }).join('');
    var seen = R.rows.filter(function (r) { return X.now && X.now(r[0]); }).length;
    return '<details class="d10 d10-rv" open>' + head + '<div class="d10v-top">' + (L.length > 1 ? '<select data-d10rvsel aria-label="잠근 목록">' + L.map(function (r, j) { return '<option value="' + j + '"' + (j === i ? ' selected' : '') + '>' + esc(dt(r.at)) + ' · ' + esc(r.slot) + ' · ' + esc(r.purpose) + '</option>'; }).join('') + '</select>' : '<b>' + esc(dt(R.at)) + ' · ' + esc(R.slot) + ' · ' + esc(R.purpose) + '</b>') + lockB + '</div>'
      + '<p class="d10-note">' + (ago != null ? '잠근 지 ' + ago + '일' + (ago < 120 ? ' · 아직 일러요, 반 시즌(약 120일) 지나면 더 잘 보여요' : '') + ' · ' : '') + (newSea ? '그 뒤 시즌이 바뀌어서 지금 숫자는 새 시즌 것이에요 · ' : '') + '지금 다시 찾은 선수 ' + seen + ' / ' + R.rows.length + '명 (FM 목록에서 빠진 선수는 기록을 못 읽어요)</p>'
      + '<table class="d10v-tb"><thead><tr><th>그때 순위</th><th class="l">선수</th><th>그때 평점</th><th>지금 평점</th><th>평점 변화</th><th>그 뒤 출전</th></tr></thead><tbody>' + rows + '</tbody></table></details>';
  }

  // ═════ events ═════
  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return; var b, d = D();
    if ((b = t.closest('[data-d10radd]'))) { var L = rulesL(); if (L.length < 3) { L.push({ from: 75, sit: 'lead1', show: 'oppShots10', on: 1 }); rulesSave(L); } rulesRedraw(); var f = document.querySelector('[data-d10r="' + (L.length - 1) + ':from"]'); if (f) f.focus(); return; }
    if ((b = t.closest('[data-d10rx]'))) { var L2 = rulesL(); L2.splice(+b.getAttribute('data-d10rx'), 1); rulesSave(L2); rulesRedraw(); var f2 = document.querySelector('[data-d10radd]'); if (f2) f2.focus(); return; }
    if (!d) return;
    if ((b = t.closest('[data-d10bp]'))) { BL.pick = BL.pick === b.getAttribute('data-d10bp') ? '' : b.getAttribute('data-d10bp'); redraw('bl', blind); var f3 = document.querySelector('[data-d10bp="' + (window.CSS && CSS.escape ? CSS.escape(b.getAttribute('data-d10bp')) : '') + '"]'); if (f3) f3.focus(); return; }
    if (t.closest('[data-d10bo]')) { if (BL.pick) { BL.open = 1; redraw('bl', blind); var f4 = document.querySelector('[data-d10bx]'); if (f4) f4.focus(); } return; }
    if (t.closest('[data-d10bx]')) { BL.open = 0; BL.pick = ''; redraw('bl', blind); return; }
    if (t.closest('[data-d10bs]')) { var o = (BL.order || []).slice(); for (var i = o.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), x = o[i]; o[i] = o[j]; o[j] = x; } BL.order = o; redraw('bl', blind); var f5 = document.querySelector('[data-d10bs]'); if (f5) f5.focus(); return; }
    if ((b = t.closest('[data-d10ru]'))) { RU.sea = b.getAttribute('data-d10ru'); redraw('ru', reunion); return; }
    if ((b = t.closest('[data-d10mb]'))) { MB.sel = b.getAttribute('data-d10mb'); redraw('mb', balls); var f6 = document.querySelector('[data-d10mb="' + (window.CSS && CSS.escape ? CSS.escape(MB.sel) : '') + '"]'); if (f6) f6.focus(); return; }
    if (t.closest('[data-d10seal]')) { var s = st(d), k = envKey(d), E = s.env[k] || {}; if (!E.pos || !E.top || E.pts == null || E.pts === '') return; E.at = d.gameDate || new Date().toISOString().slice(0, 10); s.env[k] = E; put(d, s); envFill(); try { Y.toast('✉️', '봉투를 봉인했어요', '시즌이 끝나면 감독 공약 페이지에서 열 수 있어요'); } catch (er) { } return; }
    if ((b = t.closest('[data-d10open]'))) { var s2 = st(d), k2 = envKey(d, b.getAttribute('data-d10open') || d.season); if (s2.env[k2] && s2.env[k2].at) { var sea2 = k2.split('|')[1]; s2.env[k2].open = 1; if (!s2.env[k2].res) s2.env[k2].res = actual(d, sea2); put(d, s2); envFill(); } return; }   // the result is kept as it was on the day it opened
    if ((b = t.closest('[data-d10bg]'))) { BU.g = b.getAttribute('data-d10bg'); redraw('bu', budget); var fb = document.querySelector('[data-d10bg="' + BU.g + '"]'); if (fb) fb.focus(); return; }
    if ((b = t.closest('[data-d10bm]'))) { var C = budCtx(d); if (!C) return; var n = b.getAttribute('data-d10bm'), dv = +b.getAttribute('data-v'), g = C.g; var A = C.A; A[n] = A[n] || {}; A[n][g] = Math.max(0, (A[n][g] || 0) + dv); if (!A[n][g]) delete A[n][g]; var s7 = st(d); s7.bud[C.key] = { a: A, n: C.N, at: d.gameDate }; put(d, s7); BU.g = g; redraw('bu', budget); var fm = document.querySelector('[data-d10bm="' + (window.CSS && CSS.escape ? CSS.escape(n) : n) + '"][data-v="' + dv + '"]:not([disabled])') || document.querySelector('[data-d10bm="' + (window.CSS && CSS.escape ? CSS.escape(n) : n) + '"]:not([disabled])'); if (fm) fm.focus(); return; }
    if (t.closest('[data-d10breset]')) { var C2 = budCtx(d); if (!C2) return; var s8 = st(d); delete s8.bud[C2.key]; put(d, s8); redraw('bu', budget); return; }
    if (t.closest('[data-d10rvlock]') && RV.cur) return Y.mods.slreview?.lock(d,RV.cur,t.closest('[data-d10rvlock]'),function(){RV.i=0;redraw('rv',review);});
    if ((b = t.closest('[data-d10ps]'))) { PR.at = +b.getAttribute('data-d10ps'); prRedraw('[data-d10ps="' + PR.at + '"]'); return; }
    if ((b = t.closest('[data-d10pside]'))) { PR.side = b.getAttribute('data-d10pside'); prRedraw('[data-d10pside="' + PR.side + '"]'); return; }
    if (t.closest('[data-d10pgo]')) { prGo(); return; }
  });
  document.addEventListener('input', function (e) { var t = e.target; if (!t || !t.getAttribute || !/^(pts|note)$/.test(t.getAttribute('data-d10e') || '')) return; var ev = document.createEvent('Event'); ev.initEvent('change', true, true); t.dispatchEvent(ev); });   // seal button wakes while typing
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.getAttribute) return; var a, d = D();
    if ((a = t.getAttribute('data-d10r'))) { var p = a.split(':'), L = rulesL(), R = L[+p[0]]; if (!R) return; if (p[1] === 'on') R.on = t.checked ? 1 : 0; else R[p[1]] = p[1] === 'from' ? +t.value : t.value; rulesSave(L); rulesRedraw(); var f = document.querySelector('[data-d10r="' + a + '"]'); if (f) f.focus(); try { Y.toast('📌', '내 카드를 바꿨어요', '지금부터 적용돼요'); } catch (er) { } return; }
    if (!d) return;
    if ((a = t.getAttribute('data-d10e'))) { var s = st(d), k = envKey(d), E = s.env[k] || {}; if (E.at) return; E[a] = a === 'pts' ? (t.value === '' ? null : Math.max(0, Math.min(140, Math.round(+t.value)))) : a === 'pos' ? (+t.value || '') : t.value.slice(0, 80); s.env[k] = E; put(d, s); var btn = document.querySelector('[data-d10seal]'); if (btn) btn.disabled = !(E.pos && E.top && E.pts != null && E.pts !== ''); return; }
    if ((a = t.getAttribute('data-d10pc')) != null && PR.H) { var s2 = st(d), L2 = prSel(d, PR.H).map(function (c) { return c.k; }), i = +a, j = L2.indexOf(t.value); if (j >= 0 && j !== i) L2[j] = L2[i]; L2[i] = t.value; s2.print.sel = L2; put(d, s2); prRedraw('[data-d10pc]'); return; }
    if (t.getAttribute('data-d10rvsel') != null) { RV.i = +t.value; redraw('rv', review); var fr = document.querySelector('[data-d10rvsel]'); if (fr) fr.focus(); return; }
    if ((a = t.getAttribute('data-d10pb'))) { var s3 = st(d); s3.print.back = s3.print.back || {}; var v = t.value.trim().slice(0, 40); if (v) s3.print.back[a] = v; else delete s3.print.back[a]; put(d, s3); if (PR.side === 'back') prRedraw('[data-d10pb]'); return; }
  });

  Y.mods = Y.mods || {}; Y.mods.desk10 = {
    leaveScout() {
      delete LA.bl; delete LA.rv;
      BL={keys:'',pick:'',open:0,order:null}; RV={i:0,cur:null};
    },
    budget: budget, budPick: budPick, review: review, rules: rules, blind: blind, reunion: reunion, balls: balls, envelope: envelope, envFill: envFill, printOpen: printOpen, _balls: ballsOf, _replay: replay };
})();
