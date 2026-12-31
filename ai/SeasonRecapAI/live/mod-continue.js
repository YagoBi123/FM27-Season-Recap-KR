/* Yagobi v5.19 — ▶ 진행: FM's own Continue from Yagobi.
   - Space (outside a live match, not while typing) or the ▶ 진행 button = one FM continue step.
   - ⏩ 경기 날 / 🌙 경기 전날: keeps continuing until that day, and stops by itself when FM wants an answer or a new
     inbox item looks like it needs the manager (concerns 우려 · complaints 불만 · promises · offers · contracts · injuries ·
     board · media · meetings). The mod decides that (ContinueWrite.Judge); this page shows why it stopped.
   - After every step the 비서 sums up the day's new inbox items in a speech bubble.
   The mod sends only FM's own continue event (/api/continue). Choice of target lives in localStorage 'yagobi.cont'. */
(function () {
  'use strict';
  // Our own small "FM" monogram for buttons that go to FM (no official logo or artwork is ever bundled).
  var YFMB = '<i class="yfm-b" aria-hidden="true">FM</i>';
  (function () { if (document.getElementById('yfm-b-css')) return; var c = document.createElement('style'); c.id = 'yfm-b-css';
    c.textContent = '.yfm-b{display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:9.5px;line-height:1;font-style:normal;white-space:nowrap;flex:none;letter-spacing:-.03em;width:20px;height:15px;border-radius:4px;margin-right:6px;vertical-align:-2px;color:#fff;background:linear-gradient(160deg,var(--uin12, #2b2f3a),var(--uin8, #11131a));box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),inset 0 -2px 0 rgb(var(--acc-rgb,229 96 79))}';
    document.head.appendChild(c); })();
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var CFG = 'yagobi.cont', LOG = 'yagobi.cont.log';
  var S = { run: false, mode: null, seqBefore: 0, poll: null, last: null, d: null, warned: 0, shownSeq: 0, menu: false };

  // watch-hide-v1 (jacob 12-08 00:57 KST '지켜보기도 빼자'): the 👀 FM 진행 지켜보기 panel/pill and its option are shelved in 6, like 창 전환 (WINSW_HIDE);
  //   code kept, flip to false to bring it back. The ⏸ 'FM이 기다릴 때 알려주기' strip is separate and stays.
  var WATCH_HIDE = true;
  function cfg() { var c = Y.loadJson(CFG, null) || {}; return { target: c.target === 'eve' ? 'eve' : 'matchday', pc: false, pt: c.pt !== false, watch: !WATCH_HIDE && c.watch !== false, quiet: c.quiet === true, auto: c.auto !== false, wait: c.wait !== false }; }
  function setOpt(k, v) { var c = Y.loadJson(CFG, null) || {}; c[k] = v; Y.saveJson(CFG, c); syncOpts(); }
  function setTarget(t) { var c = Y.loadJson(CFG, null) || {}; c.target = t; Y.saveJson(CFG, c); }
  function jos(w, a, b) { try { return Y.jos(w, a, b); } catch (e) { return w + a; } }
  function av() { try { return Y.coachAv('sm') || ''; } catch (e) { return ''; } }
  function liveNow(d) { try { var m = d && d.liveMatch && d.liveMatch.match; return !!(m && m.live && !m.done); } catch (e) { return false; } }
  function md(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? (+m[2]) + '월 ' + (+m[3]) + '일' : ''; }
  function days(a, b) { var x = Date.parse(a), y = Date.parse(b); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 86400000); }
  function ymdAdd(iso, n) { var t = Date.parse(iso); if (isNaN(t)) return iso; var x = new Date(t + n * 86400000); return x.toISOString().slice(0, 10); }
  function next(d, cur) { cur = cur || (d && d.gameDate); var n = (d && d.next || []).filter(function (g) { if (!g || !g.date || !g.opp) return false; var k = cur ? days(String(cur).slice(0, 10), String(g.date).slice(0, 10)) : null; return k == null || k >= 0; })[0]; return n || null; }   // dday-v1 (5.23.2): a fixture already behind the date (FM's list not yet moved on) is skipped

  // ── CSS (own block; the theme tokens follow dark / light) ──
  function css() {
    if (document.getElementById('ycont-css')) return;
    var st = document.createElement('style'); st.id = 'ycont-css';
    st.textContent = [
      '.yfw{display:flex;align-items:center;gap:10px;position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:880;width:max-content;max-width:calc(100vw - 24px);box-shadow:0 8px 24px rgba(0,0,0,.35);padding:7px 8px 7px 12px;border-radius:10px;background:color-mix(in srgb,var(--panel,var(--uin9, #141a24)) 86%,var(--uic3_16_1, #f0b23c));border:1px solid rgba(var(--uic3_16_1r, 240, 178, 60), .55);color:var(--ink);max-width:min(980px,calc(100vw - 24px))}.yfw-ask{background:rgba(var(--uic8_14_1r, 88, 166, 255), .12);border-color:rgba(var(--uic8_14_1r, 88, 166, 255), .5)}',
      '.yfw-ic{font-size:18px;line-height:1}.yfw-tx{display:grid;gap:1px;min-width:0;flex:1}.yfw-tx b{font-size:14px;font-weight:800}.yfw-tx small{font-size:12px;line-height:1.4;color:var(--ink);opacity:.85}.yfw-tx em{font-style:normal;font-weight:700}',
      '.yfw kbd{display:inline-block;padding:0 6px;border-radius:5px;border:1px solid currentColor;font:700 11px/16px inherit;opacity:.95}',
      '.yfw-go{flex:none;height:32px;padding:0 12px;border-radius:8px;border:0;background:var(--uic3_16_1, #f0b23c);color:var(--uin8, #1a1300);font-weight:800;font-size:13px;cursor:pointer;white-space:nowrap}.yfw-ask .yfw-go{background:var(--uic8_14_1, #58a6ff);color:var(--uin7, #04111f)}',
      '.yfw-x{flex:none;width:32px;height:32px;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--muted);font-size:14px;cursor:pointer}.yfw-x:hover{border-color:var(--line,#8884)}',
      '@media (max-width:760px){.yfw-tx small{display:none}}',
      '.yct-lab{margin:2px 6px 6px;font-size:11.5px;color:var(--muted);display:flex;align-items:center;gap:4px}.yct-lab .yg-lab{margin-left:0}',
      'body.yc-low .ycd,body.yc-low .ycbar,body.yc-low .ycpill{z-index:60!important}',
      '.yg-lab{display:inline-flex;align-items:center;gap:2px;margin-left:6px;padding:1px 7px;border-radius:999px;font-style:normal;font-size:11px;font-weight:800;line-height:16px;letter-spacing:0;color:var(--uic10_17_1, #d8b4fe);background:#a855f722;border:1px solid #a855f766;white-space:nowrap;vertical-align:1px;cursor:help}',
      '.yct{display:inline-flex;align-items:center;gap:6px;margin-right:4px}',
      '.yct button{height:34px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:800;font-size:13.5px;padding:0 12px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}',
      '.yct button:hover{border-color:rgba(var(--acc-rgb),.7)}',
      '.yct .yct-go{background:rgba(var(--acc-rgb),.18);border-color:rgba(var(--acc-rgb),.75)}',
      '.yct .yct-go kbd{font:700 10.5px/1 inherit;padding:3px 5px;border-radius:5px;background:rgba(255,255,255,.1);color:var(--muted)}',
      '.yct .yct-run{position:relative;padding-right:30px}.yct .yct-run .dd{position:absolute;right:0;top:0;bottom:0;width:26px;border-left:1px solid var(--line);display:flex;align-items:center;justify-content:center;color:var(--muted)}',
      '.yct .yct-run small{color:var(--muted);font-weight:700}',
      '.yct .yct-stop{background:rgba(var(--uic1_13_2r, 229, 96, 79), .16);border-color:var(--uic1_13_2, #e5604f)}',
      '.yct .spin{width:12px;height:12px;border-radius:50%;border:2px solid rgba(var(--acc-rgb),.35);border-top-color:rgb(var(--acc-rgb));animation:yctspin .8s linear infinite}',
      '@keyframes yctspin{to{transform:rotate(360deg)}}',
      '.yct-menu{position:fixed;z-index:120;min-width:250px;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:0 18px 40px -14px #000;padding:6px}',
      '.yct-menu button{display:flex;width:100%;gap:10px;align-items:center;text-align:left;background:none;border:0;color:var(--ink);padding:9px 10px;border-radius:8px;cursor:pointer;font-size:13.5px}',
      '.yct-menu button:hover,.yct-menu button.on{background:var(--soft)}.yct-menu small{display:block;color:var(--muted);font-size:12px;margin-top:2px}',
      '@keyframes ycbin{from{opacity:0;transform:translateY(-8px)}}',
      /* run panel (경기 날까지 / 경기 전날까지): stays on top while FM moves on */
      '.ycp{position:fixed;z-index:111;top:calc(var(--toph,65px) + 10px);right:18px;width:336px;max-width:calc(100vw - 36px);background:var(--panel);border:1px solid var(--line);border-radius:14px;box-shadow:0 18px 40px -18px rgba(0,0,0,.85);overflow:hidden;font-size:13px;animation:ycbin .22s ease-out}',
      '.ycp.yp-stop{border-color:rgba(var(--uic3_16_1r, 240, 178, 60), .7)}.ycp.yp-ok{border-color:rgba(var(--uic5_15_1r, 61, 196, 125), .6)}',
      '.ycp .yp-ph{display:flex;align-items:center;gap:8px;padding:9px 10px 0 12px}',
      '.ycp .yp-ph .yp-md{font-size:11.5px;font-weight:800;letter-spacing:.02em;color:var(--muted);display:flex;align-items:center;gap:6px}',
      '.ycp .yp-dot{width:7px;height:7px;border-radius:50%;background:rgb(var(--acc-rgb));box-shadow:0 0 0 0 rgba(var(--acc-rgb),.6);animation:ycppulse 1.4s ease-out infinite}',
      '.ycp.yp-stop .yp-dot{background:var(--uic3_16_1, #f0b23c);animation:none}.ycp.yp-ok .yp-dot{background:var(--uic5_15_1, #3dc47d);animation:none}',
      '@keyframes ycppulse{70%{box-shadow:0 0 0 7px rgba(var(--acc-rgb),0)}100%{box-shadow:0 0 0 0 rgba(var(--acc-rgb),0)}}',
      '.ycp .yp-ph .yp-sp{margin-left:auto;display:flex;gap:4px}',
      '.ycp .yp-ib{height:26px;min-width:26px;padding:0 8px;border-radius:7px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-size:12px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px}',
      '.ycw .yp-ib{height:32px;min-width:34px;font-size:13px}.ycw .yp-pl .yp-ib{height:32px}',   /* qa522-v1: bigger 접기 / ✕ */
      '.ycp .yp-ib:hover{border-color:rgba(var(--acc-rgb),.7)}.ycp .yp-ib.yp-pz{background:rgba(var(--uic1_13_2r, 229, 96, 79), .14);border-color:rgba(var(--uic1_13_2r, 229, 96, 79), .7)}',
      '.ycp .yp-dt{display:grid;grid-template-columns:auto 1fr auto;align-items:end;gap:8px;padding:6px 12px 0}',
      '.ycp .yp-dt .yp-a b,.ycp .yp-dt .yp-c b{display:block;font-size:19px;font-weight:900;letter-spacing:-.02em;font-variant-numeric:tabular-nums;line-height:1.05}',
      '.ycp .yp-dt small{display:block;font-size:11px;color:var(--muted);font-weight:700;margin-top:2px}',
      '.ycp .yp-dt .yp-c{text-align:right}.ycp .yp-dt .yp-c b{color:rgb(var(--acc-rgb))}',
      '.ycp .yp-dt .yp-m{align-self:center;text-align:center;color:var(--muted);font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ycp .yp-bar{display:flex;gap:3px;padding:8px 12px 10px}.ycp .yp-bar i{flex:1;height:5px;border-radius:3px;background:var(--soft)}',
      '.ycp .yp-bar i.yp-on{background:rgb(var(--acc-rgb))}.ycp .yp-bar i.yp-now{background:rgb(var(--acc-rgb));animation:ycpblink 1s ease-in-out infinite alternate}',
      '.ycp.yp-stop .yp-bar i.yp-now{background:var(--uic3_16_1, #f0b23c);animation:none}',
      '@keyframes ycpblink{to{opacity:.35}}',
      '.ycp .yp-cnt{display:flex;gap:10px;padding:0 12px 8px;font-size:11.5px;color:var(--muted);font-weight:700}.ycp .yp-cnt b{color:var(--ink);font-variant-numeric:tabular-nums}.ycp .yp-cnt .yp-w b{color:var(--uic3_16_1, #f0b23c)}',
      '.ycp .yp-fd{border-top:1px solid var(--line);max-height:252px;overflow:auto;scrollbar-width:thin}.ycp.yp-fin .yp-fd{max-height:176px}',
      '.ycp .yp-dh{position:sticky;top:0;z-index:1;padding:4px 12px;font-size:10.5px;font-weight:800;color:var(--muted);background:var(--soft);backdrop-filter:blur(6px)}',
      '.ycp .yp-r{display:grid;grid-template-columns:38px minmax(0,1fr) auto;gap:0 8px;align-items:center;padding:6px 12px 6px 10px;border-bottom:1px solid var(--line);border-left:2px solid transparent}',
      '.ycp .yp-r.yp-new{animation:ycprow .35s ease-out}@keyframes ycprow{from{opacity:0;transform:translateX(10px)}}',
      '.ycp .yp-r.yp-hot{border-left-color:var(--uic3_16_1, #f0b23c);background:rgba(var(--uic3_16_1r, 240, 178, 60), .07)}',
      '.ycp .yp-r .yp-t{font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums;font-weight:700}',
      '.ycp .yp-r .yp-w{min-width:0}.ycp .yp-r .yp-w small{display:block;font-size:10.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ycp .yp-r .yp-w b{display:block;font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ycp .yp-chip{font-size:10px;font-weight:800;padding:2px 6px;border-radius:5px;border:1px solid currentColor;white-space:nowrap;line-height:1.2;opacity:.95}',
      '.ycp .yp-emp{padding:14px 12px;color:var(--muted);font-size:12px;text-align:center}',
      '.ycp .yp-ft{border-top:1px solid var(--line);padding:9px 12px 10px;display:grid;gap:8px}',
      '.ycp .yp-ft .yp-sy{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.45}.ycp .yp-ft .yp-sy .co-av{flex:none;width:26px;height:26px}',
      '.ycp .yp-ft .yp-sy em{font-style:normal;font-weight:800;color:var(--uic3_16_1, #f0b23c)}.ycp.yp-ok .yp-ft .yp-sy em{color:var(--uic5_15_1, #3dc47d)}',
      '.ycp .yp-ft .yp-bt{display:flex;gap:6px;justify-content:flex-end}.ycp .yp-ft .yp-bt button{height:28px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:800;font-size:12px;padding:0 10px;cursor:pointer}',
      '.ycp .yp-ft .yp-bt .yp-pri{background:rgba(var(--acc-rgb),.2);border-color:rgba(var(--acc-rgb),.7)}',
      '.ycp .yp-hl{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin:0 12px 8px;padding:5px 9px;border-radius:8px;background:rgba(var(--uic5_15_1r, 61, 196, 125), .1);color:var(--uic5_15_1, #3dc47d);font-size:11.5px;font-weight:800}',
      '.ycp .yp-hl small{flex-basis:100%;font-weight:600;color:var(--muted);font-size:11px;line-height:1.35}',
      '.ycp .yp-hb{width:12px;height:10px;flex:none;background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 20%27%3E%3Cpath d=%27M0 10h6l2-6 4 12 3-8 2 2h7%27 fill=%27none%27 stroke=%27black%27 stroke-width=%273%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 20%27%3E%3Cpath d=%27M0 10h6l2-6 4 12 3-8 2 2h7%27 fill=%27none%27 stroke=%27black%27 stroke-width=%273%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E") center/contain no-repeat;animation:ycphb 1.1s ease-in-out infinite}',
      '@keyframes ycphb{0%,100%{transform:scale(1);opacity:.75}15%{transform:scale(1.25);opacity:1}30%{transform:scale(1)}}',
      '.ycp.yp-slow .yp-hl{background:rgba(var(--uic3_16_1r, 240, 178, 60), .12);color:var(--uic3_16_1, #f0b23c)}.ycp.yp-slow .yp-hb{animation-duration:2s}',
      '.ycp.yp-bad{border-color:rgba(var(--uic1_13_2r, 229, 96, 79), .8)}.ycp.yp-bad .yp-hl{background:rgba(var(--uic1_13_2r, 229, 96, 79), .14);color:var(--uic1_13_2, #e5604f)}.ycp.yp-bad .yp-hb{animation:none}.ycp.yp-bad .yp-dot{background:var(--uic1_13_2, #e5604f);animation:none}',
      '.ycp.yp-pill{width:auto;border-radius:999px;animation:none}',
      '.ycp .yp-fmw{margin:-2px 12px 8px;padding:5px 9px;border-radius:8px;background:rgba(var(--uic3_16_1r, 240, 178, 60), .12);color:var(--uic3_16_1, #f0b23c);font-size:11.5px;font-weight:800}',
      '.ycw .yw-al{margin:6px 12px;padding:8px 10px;border-radius:9px;background:rgba(var(--uic1_13_2r, 229, 83, 75), .16);border:1px solid rgba(var(--uic1_13_2r, 229, 83, 75), .6);display:grid;gap:2px}.ycw .yw-al b{color:var(--uic1_15_2, #ff7b72);font-size:13px}.ycw .yw-al small{font-size:11.5px;color:var(--ink);opacity:.85;line-height:1.4}',
      '.ycw .yp-c b{color:var(--muted)!important;font-size:18px}',
      '.ycw .yw-hot{margin:0 12px 6px;padding:6px 10px;border-radius:9px;background:rgba(var(--uic3_16_1r, 240, 178, 60), .14);color:var(--uic3_16_1, #f0b23c);font-size:12px;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.yct-sep{height:1px;background:var(--line);margin:6px 4px}',
      '.yct-opt{display:flex;gap:9px;align-items:center;padding:8px 10px;border-radius:8px;cursor:pointer;max-width:300px}.yct-opt:hover{background:var(--soft)}',
      '.yct-opt .yct-oi{font-size:15px;flex:none}.yct-opt .yct-ot{flex:1;min-width:0}.yct-opt b{display:block;font-size:13px}.yct-opt small{display:block;color:var(--muted);font-size:11.5px;line-height:1.4;margin-top:2px}',
      '.yct-opt input{position:absolute;opacity:0;pointer-events:none}.yct-opt .yct-sw{flex:none;width:34px;height:20px;border-radius:10px;background:var(--line);position:relative;transition:background .15s}',
      '.yct-opt .yct-sw::after{content:"";position:absolute;left:3px;top:3px;width:14px;height:14px;border-radius:50%;background:#fff;transition:left .15s}',
      '.yct-opt input:checked+.yct-sw{background:rgb(var(--acc-rgb))}.yct-opt input:checked+.yct-sw::after{left:17px}',
      '.ycp .yp-pt{border-top:1px solid var(--line);padding:8px 12px;display:grid;gap:5px;background:rgba(var(--uic3_16_1r, 240, 178, 60), .06)}',
      '.ycp .yp-pt0{display:flex;gap:6px;align-items:baseline;font-size:12px;background:none}.ycp .yp-pt0 span{font-weight:800}.ycp .yp-pt0 small{margin-left:auto;color:var(--muted);font-size:11px}',
      '.ycp .yp-ph2{display:flex;align-items:baseline;gap:8px}.ycp .yp-ph2 span{font-weight:800;font-size:12.5px;color:var(--uic3_16_1, #f0b23c)}.ycp .yp-ph2 small{color:var(--muted);font-size:11px;margin-left:auto}',
      '.ycp .yp-pr{display:grid;grid-template-columns:auto auto auto 1fr;gap:2px 6px;align-items:center;font-size:12px;padding:4px 7px;border-radius:7px;background:var(--soft);border-left:3px solid var(--uic3_16_1, #f0b23c)}',
      '.ycp .yp-pr2{border-left-color:var(--uic1_13_2, #e5534b)}.ycp .yp-pr small{grid-column:1/-1;color:var(--muted);font-size:11px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ycp .yp-pa{font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:5px;background:rgba(var(--acc-rgb),.16);color:var(--ink)}.ycp .yp-pp{background:rgba(var(--uic1_13_2r, 229, 83, 75), .18)}',
      '.ycp .yp-pm{font-size:11px;color:var(--muted)}.ycp .yp-ptip{font-size:11.5px;color:var(--ink);opacity:.85}',
      '.yct-menu .yct-warn{margin:4px 6px 4px;padding:8px 10px;border-radius:8px;background:rgba(var(--uic3_16_1r, 240, 178, 60), .12);color:var(--uic3_16_1, #f0b23c);font-size:12px;line-height:1.45;max-width:260px}',
      '.yct .yct-run.fmw:after{content:"";position:absolute;top:-3px;right:-3px;width:9px;height:9px;border-radius:50%;background:var(--uic3_16_1, #f0b23c);box-shadow:0 0 0 2px var(--bg,var(--uin7, #0b0f17))}',
      '.ycp .yp-ft .yp-bt .yp-fm{margin-right:auto;background:rgba(var(--uic3_16_1r, 240, 178, 60), .16);border-color:rgba(var(--uic3_16_1r, 240, 178, 60), .7)}',
      '.ycp .yp-ph{cursor:grab;user-select:none}.ycp .yp-pb{cursor:grab}.ycp.yp-drag,.ycp.yp-drag *{cursor:grabbing!important;user-select:none}.ycp.yp-drag{box-shadow:0 26px 50px -16px rgba(0,0,0,.9);transition:none}',
      '.ycp .yp-pl{display:flex;align-items:center;gap:4px;padding:4px 4px 4px 4px}',
      '.ycp .yp-pb{display:flex;align-items:center;gap:7px;background:none;border:0;color:var(--ink);cursor:pointer;padding:3px 6px 3px 8px;font-size:12.5px;font-weight:700;white-space:nowrap;border-radius:999px}',
      '.ycp .yp-pb:hover{background:var(--soft)}.ycp .yp-pb b{font-weight:900;font-variant-numeric:tabular-nums}.ycp .yp-pb i{font-style:normal;color:rgb(var(--acc-rgb));font-weight:900;font-size:11.5px}',
      '.ycp .yp-pb em{font-style:normal;font-size:11.5px;color:var(--uic5_15_1, #3dc47d);font-weight:800;max-width:190px;overflow:hidden;text-overflow:ellipsis}.ycp .yp-pb u{text-decoration:none;color:var(--muted);font-size:11px}',
      '.ycp .yp-pb .yp-hb{color:var(--uic5_15_1, #3dc47d)}.ycp.yp-slow .yp-pb em,.ycp.yp-slow .yp-pb .yp-hb,.ycp.yp-stop .yp-pb em{color:var(--uic3_16_1, #f0b23c)}.ycp.yp-bad .yp-pb em,.ycp.yp-bad .yp-pb .yp-hb{color:var(--uic1_13_2, #e5604f)}',
      '.ycp .yp-pl .yp-ib{border-radius:999px;height:26px}',
      '@media (max-width:1000px){.yct .yct-run small{display:none}}',
      /* 진행 데스크 (desk-v1) */
      '.ycd{width:740px;max-width:calc(100vw - 24px);max-height:calc(100vh - var(--toph,65px) - 24px);display:flex;flex-direction:column;font-size:13.5px}',
      '.ycd .ycd-body{display:grid;grid-template-columns:minmax(0,1fr) 280px;min-height:0;flex:1;align-items:stretch}',
      '.ycd .ycd-l{display:flex;flex-direction:column;min-height:0;border-right:1px solid var(--line);padding:10px 0 0}',
      '.ycd .ycd-r{padding:10px 12px 10px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;min-width:0}.ycd .ycd-rt{display:flex;flex-direction:column;gap:8px}',
      '.ycd .ycd-nx{display:flex;align-items:baseline;gap:6px;min-width:0;margin:0 10px 0 14px;font-size:12px;color:var(--muted);font-weight:700;white-space:nowrap;overflow:hidden}.ycd .ycd-nx b{color:var(--ink);font-size:14px;font-weight:900}.ycd .ycd-nx small{font-size:11.5px;overflow:hidden;text-overflow:ellipsis}',
      '.ycd .ycd-nx em{font-style:normal;font-size:16px;font-weight:900;color:var(--uic1_14_2, #ff6b5e);font-variant-numeric:tabular-nums;margin-left:4px}.ycd .ycd-nx em.ycd-dday{font-size:14px}',
      '.ycd .ycd-fh{padding:0 12px 6px;font-size:12px;font-weight:800;color:var(--muted)}.ycd .ycd-fh small{font-weight:600;margin-left:6px;font-size:11px}',
      '.ycd .ycd-fd{max-height:none;flex:0 0 auto}.ycd .ycd-fd.ycd-more-on{max-height:300px;overflow:auto}.ycd .ycd-fd2{max-height:170px}.ycd .ycd-more{display:block;width:100%;border:0;background:none;padding:7px 12px;color:var(--muted);font-size:12px;font-weight:700;text-align:center;cursor:pointer}.ycd .ycd-more:hover{color:var(--ink);background:var(--soft)}.ycd .ycd-ft{display:flex;align-items:center}.ycd .ycd-ft .ycd-more{width:auto;flex:1}.ycd .ycd-ft .ycd-ibl{flex:0 0 auto;color:rgb(var(--acc-rgb))}',
      '.ycd .yp-r{grid-template-columns:40px minmax(0,1fr) auto;padding:5px 12px;align-items:center}.ycd .yp-r[data-ycdi]{cursor:pointer}.ycd .yp-r[data-ycdi]:hover{background:var(--soft)}',
      '.ycd .yp-r .yp-w{display:flex;align-items:baseline;gap:8px}.ycd .yp-r .yp-w b{font-size:13px;flex:1 1 auto;min-width:0}.ycd .yp-r .yp-w small{order:2;flex:0 1 auto;max-width:42%;font-size:11px}.ycd .yp-r .yp-t{font-size:11px}',
      '.ycd .yp-dh{font-size:11.5px;padding:5px 12px}',
      '.ycd-pill{font-size:11px;font-weight:800;padding:2px 7px;border-radius:6px;white-space:nowrap}.ycd-hold{background:rgba(var(--uic3_16_1r, 240, 178, 60), .2);color:var(--uic3_16_1, #f0b23c)}.ycd-skip{background:var(--soft);color:var(--muted);border:1px solid var(--line)}',
      '.ycd .ycd-emp{margin:auto 16px;padding:26px 10px;text-align:center;color:var(--muted);font-size:13px;line-height:1.6}.ycd .ycd-emp b{display:block;color:var(--ink);font-size:14px;margin-bottom:4px}',
      '.ycd kbd,.ycbar kbd{font:800 10.5px/1 inherit;padding:3px 6px;border-radius:5px;background:rgba(255,255,255,.14);color:inherit;opacity:.9}',
      '.ycd .ycd-next{display:flex;align-items:center;gap:10px;background:var(--soft);border-radius:12px;padding:10px 12px}.ycd .ycd-next>div{flex:1;min-width:0}',
      '.ycd .ycd-next small{display:block;color:var(--muted);font-size:11.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ycd .ycd-next b{display:block;font-size:15.5px;font-weight:900;margin:2px 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ycd .ycd-next em{font-style:normal;font-size:26px;font-weight:900;color:var(--uic1_14_2, #ff6b5e);font-variant-numeric:tabular-nums;letter-spacing:-.02em}',
      '.ycd .ycd-days{display:flex;gap:5px}.ycd .ycd-day{flex:1;min-width:0;text-align:center;background:var(--soft);border:2px solid transparent;border-radius:9px;padding:5px 2px}',
      '.ycd .ycd-day small{display:block;font-size:11px;color:var(--muted);font-weight:700}.ycd .ycd-day b{display:block;font-size:13.5px;font-weight:900;font-variant-numeric:tabular-nums}.ycd .ycd-day em{display:block;font-style:normal;font-size:11px;color:var(--muted);min-height:14px;white-space:nowrap}',
      '.ycd .ycd-today{border-color:rgba(var(--uic8_13_1r, 91, 155, 213), .9)}.ycd .ycd-run{animation:ycpblink 1s ease-in-out infinite alternate}.ycd .ycd-match{border-color:var(--uic1_13_2, #e5604f);background:rgba(var(--uic1_13_2r, 229, 96, 79), .12)}.ycd .ycd-match em{color:var(--uic1_15_1, #ff8a7d);font-weight:800}.ycd .ycd-tgt{box-shadow:0 0 0 2px rgba(var(--acc-rgb),.5) inset}.ycd .ycd-gap{flex:.5;color:var(--muted);display:flex;align-items:center;justify-content:center;background:none}',
      '.ycd .ycd-ctl{display:grid;gap:6px}.ycd .ycd-ctl button{height:38px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:800;font-size:13.5px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap}',
      '.ycd .ycd-ctl button:hover:not(:disabled){border-color:rgba(var(--acc-rgb),.7)}.ycd .ycd-ctl button:disabled{opacity:.4;cursor:default}.ycd .ycd-ctl small{color:var(--muted);font-weight:700}',
      '.ycd .ycd-big{height:40px!important;font-size:14.5px!important;background:rgb(var(--acc-rgb))!important;border-color:rgb(var(--acc-rgb))!important;color:var(--on-acc,var(--uin8, #1a1407))!important}.ycd .ycd-stopb{background:rgba(var(--uic1_13_2r, 229, 96, 79), .85)!important;border-color:var(--uic1_13_2, #e5604f)!important}',
      '.ycd .ycd-two{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ycd .ycd-hl{margin:0}',
      '.ycd .ycd-cnt{display:flex;gap:12px;font-size:12px;color:var(--muted);font-weight:700}.ycd .ycd-cnt b{color:var(--ink)}.ycd .ycd-cnt .ycd-w b{color:var(--uic3_16_1, #f0b23c)}',
      '.ycd .ycd-lv{border-top:1px solid var(--line);padding-top:8px;display:grid;gap:6px}.ycd .ycd-lvh{display:flex;align-items:center;gap:8px}.ycd .ycd-lvh .ycd-seg{flex:1}.ycd .ycd-lvh b{font-size:12.5px}',
      '.ycd .ycd-lnk{margin-left:auto;background:none;border:0;color:var(--muted);font-size:12px;font-weight:700;cursor:pointer;padding:2px 4px}.ycd .ycd-lnk:hover{color:var(--ink)}',
      '.ycd .ycd-seg{display:flex;background:var(--soft);border-radius:9px;padding:3px;gap:3px}.ycd .ycd-seg button{flex:1;height:30px;border:0;border-radius:7px;background:none;color:var(--muted);font-weight:800;font-size:12.5px;cursor:pointer}',
      '.ycd .ycd-seg button.on{background:rgba(var(--uic8_13_1r, 91, 155, 213), .9);color:var(--uin7, #0c0e11)}.ycd .ycd-seg small{font-size:10.5px;font-weight:700;opacity:.8}.ycd .ycd-lvs{color:var(--muted);font-size:11.5px;line-height:1.4}',
      '.ycd .ycd-rules{display:grid;grid-template-columns:1fr 1fr;gap:4px}.ycd .ycd-rule{display:flex;align-items:center;gap:4px;justify-content:space-between;background:var(--soft);border-radius:8px;padding:5px 8px;font-size:12px;cursor:pointer;position:relative}',
      '.ycd .ycd-rule input{position:absolute;opacity:0;pointer-events:none}.ycd .ycd-rule .yct-sw{flex:none;width:30px;height:18px;border-radius:9px;background:var(--line);position:relative}.ycd .ycd-rule .yct-sw::after{content:"";position:absolute;left:3px;top:3px;width:12px;height:12px;border-radius:50%;background:#fff;transition:left .15s}',
      '.ycd .ycd-rule input:checked+.yct-sw{background:rgb(var(--acc-rgb))}.ycd .ycd-rule input:checked+.yct-sw::after{left:15px}.ycd .ycd-lock{cursor:default}.ycd .ycd-lock em{font-style:normal;font-size:10.5px;color:var(--muted)}',
      '.ycd .ycd-card{margin:0 10px 10px;border:2px solid var(--uic3_16_1, #f0b23c);background:rgba(var(--uic3_16_1r, 240, 178, 60), .07);border-radius:12px;padding:11px 12px;display:grid;gap:6px;animation:ycbin .2s ease-out}',
      '.ycd .ycd-card.ycd-ok{border-color:var(--uic5_15_1, #3dc47d);background:rgba(var(--uic5_15_1r, 61, 196, 125), .07)}.ycd .ycd-card.ycd-pz{border-color:var(--line);background:var(--soft)}',
      '.ycd .ycd-ck{display:flex;align-items:center;color:var(--uic3_16_1, #f0b23c);font-weight:800;font-size:12px}.ycd .ycd-ok .ycd-ck{color:var(--uic5_15_1, #3dc47d)}.ycd .ycd-nav{margin-left:auto;display:flex;align-items:center;gap:4px;color:var(--muted)}',
      '.ycd .ycd-nav button{width:24px;height:22px;border-radius:6px;border:1px solid var(--line);background:var(--soft);color:var(--ink);cursor:pointer;font-weight:800}',
      '.ycd .ycd-open{background:var(--soft)}.ycd .ycd-msg{padding:8px 14px 12px 54px;border-bottom:1px solid var(--line);background:var(--soft);font-size:13px;line-height:1.6}.ycd .ycd-msg p{margin:0 0 8px;max-height:220px;overflow:auto}',
      '.ycd .ycd-acts{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin-bottom:8px}.ycd .ycd-acts i{font-style:normal;color:var(--muted);font-size:11.5px;font-weight:800;margin-right:2px}.ycd .ycd-acts span{font-size:12px;font-weight:700;padding:3px 8px;border-radius:7px;border:1px solid var(--line);background:var(--panel)}.ycd .ycd-acts span.rec{border-color:var(--uic5_15_1, #3dc47d);color:var(--uic5_15_1, #3dc47d)}',
      '.ycd .ycd-fm2{height:28px;border-radius:8px;border:1px solid rgba(var(--uic3_16_1r, 240, 178, 60), .6);background:rgba(var(--uic3_16_1r, 240, 178, 60), .14);color:var(--ink);font-weight:800;font-size:12px;padding:0 10px;cursor:pointer;display:inline-flex;align-items:center}',
      '.ycd .ycd-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--uic8_13_1, #5b9bd5);margin-right:6px;vertical-align:2px}.ycd .ycd-unread b{font-weight:900}',
      '.ycd .ycd-mut{color:var(--muted);font-size:11.5px}.ycd .ycd-next em.ycd-dday{font-size:20px}.ycd .ycd-ti{font-size:16px;font-weight:900;line-height:1.35}',
      '.ycd .ycd-ln{display:grid;grid-template-columns:52px minmax(0,1fr);gap:6px;font-size:13px;line-height:1.5}.ycd .ycd-ln i{font-style:normal;color:var(--muted);font-size:11.5px;font-weight:800;padding-top:2px}.ycd .ycd-due{color:var(--uic1_15_2, #ff7b6f);font-weight:800}',
      '.ycd .ycd-bt{display:flex;flex-wrap:wrap;gap:6px;margin-top:4px}.ycd .ycd-bt button{height:32px;border-radius:9px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:800;font-size:12.5px;padding:0 10px;cursor:pointer;display:inline-flex;align-items:center;gap:5px;white-space:nowrap}',
      '.ycd .ycd-bt .ycd-go{margin-left:auto;background:var(--uic5_15_1, #3dc47d);border-color:var(--uic5_15_1, #3dc47d);color:var(--uin7, #0c0e11)}.ycd .ycd-bt .ycd-fm{background:rgba(var(--uic3_16_1r, 240, 178, 60), .14);border-color:rgba(var(--uic3_16_1r, 240, 178, 60), .6)}',
      '.ycd .yp-pt{margin:4px -12px -11px;border-radius:0 0 10px 10px}',
      '@media (max-width:820px){.ycd .ycd-body{grid-template-columns:1fr}.ycd .ycd-l{border-right:0;border-bottom:1px solid var(--line)}.ycd .ycd-fd{height:200px}}',
      '.ycbar.ycbar-info{cursor:pointer;padding:0 12px!important;gap:9px;height:38px;box-sizing:border-box}.ycbar.ycbar-info:hover{border-color:rgba(var(--acc-rgb),.6)}.ycbar.ycbar-info .ycbar-tk{color:var(--ink)}.ycbar-info .ycbar-tk u{text-decoration:none;color:var(--muted);margin-right:6px;font-variant-numeric:tabular-nums}.ycbar-info .ycd-dot{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--uic8_13_1, #5b9bd5);margin-right:5px;vertical-align:1px}',
      '.ycbar-un{white-space:nowrap;font-size:11.5px;font-weight:800;color:var(--uic8_13_1, #5b9bd5)}.ycbar-op{color:var(--muted)}.ycbar-rn{white-space:nowrap;font-size:12px;font-weight:800;color:var(--uic5_15_1, #3dc47d)}.ycbar.ycbar-hot{border-color:rgba(var(--uic3_16_1r, 240, 178, 60), .7)!important;background:rgba(var(--uic3_16_1r, 240, 178, 60), .1)!important}.ycbar-why{font-style:normal;font-weight:900;color:var(--uic3_16_1, #f0b23c);margin-right:6px}',
      '.ycpill{position:fixed;right:18px;bottom:18px;z-index:111;background:var(--panel);border:1px solid var(--line);border-top:2px solid var(--uic8_13_1, #5b9bd5);border-radius:999px;padding:5px 6px 5px 14px;box-shadow:0 16px 34px -14px rgba(0,0,0,.85);font-size:12.5px;display:grid;gap:4px;animation:ycbin .2s ease-out}',
      '.ycpill.ycp-big{border-radius:16px;width:350px;box-sizing:border-box;padding:7px 8px 7px 12px}.ycpill.ycp-hot{border-top-color:var(--uic3_16_1, #f0b23c)}.ycpill.ycp-running{border-top-color:var(--uic5_15_1, #3dc47d)}',
      '.ycp-r1{display:flex;align-items:center;gap:6px}.ycp-dt{font-size:14px;white-space:nowrap}.ycp-dt small{color:var(--muted);font-weight:700}.ycp-nx{font-weight:800;color:var(--uic1_14_2, #ff6b5e);white-space:nowrap;flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;margin-right:2px}',
      '.ycpill button{height:30px;min-width:30px;border-radius:999px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:800;font-size:12.5px;padding:0 8px;cursor:pointer;white-space:nowrap;flex-shrink:0}.ycpill button kbd{font:700 10px/1 inherit;padding:2px 4px;border-radius:4px;background:rgba(255,255,255,.2);margin-left:3px}',
      '.ycpill .ycp-go{background:rgb(var(--acc-rgb));border-color:rgb(var(--acc-rgb));color:var(--on-acc,var(--uin8, #1a1407));padding:0 11px}.ycpill .ycp-pz{background:rgba(var(--uic1_13_2r, 229, 96, 79), .9);border-color:var(--uic1_13_2, #e5604f);color:#fff}.ycpill .ycp-ok{background:var(--uic5_15_1, #3dc47d);border-color:var(--uic5_15_1, #3dc47d);color:var(--uin9, #06210f)}',
      '.ycp-un{font-size:11.5px;font-weight:800;color:var(--uic8_13_1, #5b9bd5);white-space:nowrap}.ycp-r2{display:flex;align-items:center;gap:7px;border-top:1px solid var(--line);padding-top:4px;min-width:0}.ycp-r2+.ycp-r2{border-top:0;padding-top:0}.ycp-r2 u{text-decoration:none;color:var(--muted);font-variant-numeric:tabular-nums;font-size:11.5px}',
      '.ycp-r2 span{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ycp-r2 .ycd-dot{display:inline-block;width:6px;height:6px;border-radius:50%;background:var(--uic8_13_1, #5b9bd5);margin-right:5px;vertical-align:2px}.ycp-mut{color:var(--muted)}',
      '.ycp-why em{font-style:normal;font-weight:900;color:var(--uic3_16_1, #f0b23c);white-space:nowrap}.ycp-why span{font-weight:700}.ycp-why u{color:var(--uic3_16_1, #f0b23c)}.ycp-run em{font-style:normal;color:var(--uic5_15_1, #3dc47d);font-weight:800;white-space:nowrap}.ycp-run span{color:var(--muted)}',
      '.ycp-bar{display:inline-flex;gap:3px}.ycp-bar i{width:14px;height:5px;border-radius:3px;background:var(--line)}.ycp-bar i.on{background:var(--uic5_15_1, #3dc47d)}',
      '.ycd .ycd-shp{display:inline-flex;background:var(--soft);border-radius:8px;padding:2px;gap:2px;margin-right:4px}.ycd .ycd-shp button{border:0;background:none;color:var(--muted);font-weight:800;font-size:11.5px;padding:3px 8px;border-radius:6px;cursor:pointer}.ycd .ycd-shp button.on{background:rgb(var(--acc-rgb));color:#fff}',
      '.ycd.ycd-xl .ycd-nx{display:none}.ycd.ycd-xl .yp-ph{flex-wrap:nowrap}.ycd.ycd-xl .yp-md{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:1}.ycd .yp-ph .yp-ib,.ycd .ycd-shp button{white-space:nowrap}.ycd.ycd-xl{left:auto!important;right:0!important;bottom:0!important;width:400px!important;max-height:none!important;border-radius:14px 0 0 0!important;transform:none!important}.ycd.ycd-xl .ycd-body{display:flex;flex-direction:column}.ycd.ycd-xl .ycd-r{order:-1;flex:0 0 auto;justify-content:flex-start;border-bottom:1px solid var(--line)}.ycd.ycd-xl .ycd-l{border-right:0;flex:1 1 auto;overflow:auto}.ycd.ycd-xl .ycd-nx small{display:none}.ycd.ycd-xl .ycd-fd,.ycd.ycd-xl .ycd-fd.ycd-more-on{max-height:none}',
      'body.ycbar-top.ycbar-btn .top .yct{display:none}.ycbar.ycbar-intop{box-shadow:none;border-top-width:1px;padding:3px 6px 3px 2px;border-radius:11px;background:var(--soft)}.ycbar.ycbar-intop .ycbar-tk{flex:1 1 auto;min-width:0;display:block;max-width:none}.ycbar>*:not(.ycbar-tk){flex-shrink:0}',
      '.ycbar{position:fixed;z-index:111;display:flex;align-items:center;gap:8px;max-width:calc(100vw - 16px);width:max-content;background:var(--panel);border:1px solid var(--line);border-top:2px solid rgba(var(--uic8_13_1r, 91, 155, 213), .9);border-radius:12px;box-shadow:0 14px 34px -14px rgba(0,0,0,.85);padding:6px 8px 6px 4px;font-size:13px;animation:ycbin .2s ease-out}',
      '.ycbar.ycbar-drag{cursor:grabbing;user-select:none}.ycbar-grip{cursor:grab;color:var(--muted);font-size:16px;padding:2px 5px;user-select:none}.ycbar-dt{white-space:nowrap;font-variant-numeric:tabular-nums}.ycbar-dt small{color:var(--muted);font-weight:700}',
      '.ycbar-nx{font-size:12px;font-weight:800;padding:3px 8px;border-radius:7px;background:rgba(var(--uic1_13_2r, 229, 96, 79), .14);color:var(--uic1_15_1, #ff8a7d);white-space:nowrap}',
      '.ycbar-tk{color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:300px;font-size:12.5px}@media (max-width:1450px){.ycbar-tk{max-width:180px}}@media (max-width:1200px){.ycbar-tk{display:none}}',
      '.ycbar button{height:30px;min-width:32px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:800;font-size:13px;padding:0 9px;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;gap:5px}',
      '.ycbar .ycbar-go{background:rgb(var(--acc-rgb));border-color:rgb(var(--acc-rgb));color:var(--on-acc,var(--uin8, #1a1407))}.ycbar .ycbar-pz{background:rgba(var(--uic1_13_2r, 229, 96, 79), .85);border-color:var(--uic1_13_2, #e5604f);color:#fff}.ycbar .spin{width:12px;height:12px;border-radius:50%;border:2px solid rgba(var(--acc-rgb),.35);border-top-color:rgb(var(--acc-rgb));animation:yctspin .8s linear infinite;flex:none}'
    ].join('\n');
    document.head.appendChild(st);
  }

  // ── header controls ──
  function ctl() {
    var box = document.getElementById('yct');
    if (!box) {
      var host = document.querySelector('.top .state'); if (!host) return null;
      box = document.createElement('span'); box.id = 'yct'; box.className = 'yct';
      var before = document.getElementById('gameDate'); host.insertBefore(box, before || host.firstChild);
      box.addEventListener('click', onClick);
    }
    return box;
  }
  // v5.19.1: the bar is drawn on every data tick; replacing the buttons between a mouse press and release swallowed the
  // click (⏩ 경기 날 sometimes did nothing). Only touch the DOM when the markup really changed.
  function setHtml(box, h) { if (box._yh === h) return; box._yh = h; box.innerHTML = h; }
  // Watch-only (a build where 진행 is still an experiment): 👀 watching FM's own continue, nothing that sends to FM.
  function wonly() { try { return !!(Y.mods.cont && Y.mods.cont.watchOnly); } catch (e) { return false; } }
  function drawCtl() {
    var box = ctl(), d = S.d; if (!box) return;
    if (!d || !d.club || wonly()) { if (!box.hidden) box.hidden = true; return; }
    if (box.hidden) box.hidden = false;
    // In a match: one press of FM's own continue (half-time, a stoppage, after a highlight). Space stays FM's play/pause.
    if (liveNow(d)) { setHtml(box, '<button type="button" class="yct-go" data-yct="press" title="FM의 계속 버튼을 한 번 눌러요 (하프타임 · 경기 중단 · 하이라이트 뒤)">' + (S.run ? '<span class="spin"></span>' : '') + '▶ 진행</button>'); return; }
    if (S.run) {
      var st = S.last || {}, n = st.steps || 0;
      setHtml(box, '<button type="button" class="yct-stop" data-yct="stop" title="진행을 멈춰요"><span class="spin"></span>' + (S.mode === 'step' ? '진행 중…' : '⏹ 멈추기 <small>· ' + (n ? n + '일째' : '시작') + '</small>') + '</button>');
      return;
    }
    var gd0 = d.gameDate; try { var Ys = Y.state; if (Ys && Ys.fmDate && Date.now() - (Ys.fmDateAt || 0) < 120000 && Ys.fmDate > String(gd0 || '').slice(0, 10)) gd0 = Ys.fmDate; } catch (e) { }
    var nx = next(d), dd = nx ? days(gd0, nx.date) : null, t = cfg().target;
    var lbl = t === 'eve' ? '🌙 경기 전날' : '⏩ 경기 날', sub = nx && dd != null ? (dd <= 0 ? '오늘' : 'D-' + dd) : '';
    setHtml(box, '<button type="button" class="yct-go" data-yct="step" title="FM에서 계속을 한 번 눌러요 (스페이스바)">▶ 진행 <kbd>Space</kbd></button>'
      + (nx ? '<button type="button" class="yct-run' + (fmOn() ? ' fmw' : '') + '" data-yct="run" title="' + esc((t === 'eve' ? '경기 전날' : '경기 날') + '까지 진행해요. ' + '멈춤 단계: ' + (LVN[lvl()] ? LVN[lvl()][0] : '직접 고름') + (fmOn() ? '\n⚠️ ' + FM_TIP : '')) + '">' + lbl + (sub ? ' <small>' + esc(sub) + '</small>' : '') + '<span class="dd" data-yct="menu">▾</span></button>' : ''));
  }
  function onClick(e) {
    var b = e.target.closest('[data-yct]'); if (!b) return;
    var k = b.getAttribute('data-yct');
    if (k === 'menu') { e.stopPropagation(); menu(b); return; }
    if (k === 'stop') { post('stop'); return; }
    if (k === 'step') { go('step'); return; }
    if (k === 'press') { go('press'); return; }
    if (k === 'run') { go(cfg().target); return; }
  }
  function menu(anchor) {
    fmTimers(true);
    var old = document.querySelector('.yct-menu'); if (old) { old.remove(); return; }
    var d = S.d, nx = next(d), t = cfg().target, opp = nx ? nx.opp + '전' : '다음 경기';
    var m = document.createElement('div'); m.className = 'yct-menu';
    m.innerHTML = '<button type="button" data-desk="1">📅<div>진행 데스크 열기<small>달력 · 날짜별 소식 · 멈춤 단계</small></div></button><button type="button" data-t="matchday" class="' + (t === 'matchday' ? 'on' : '') + '">⏩<div>경기 날까지<small>' + esc(opp) + (nx ? ' · ' + esc(md(nx.date)) : '') + ' 아침에 멈춰요</small></div></button>'
      + '<button type="button" data-t="eve" class="' + (t === 'eve' ? 'on' : '') + '">🌙<div>경기 전날까지<small>하루 전에 멈춰서 준비할 시간을 둬요</small></div></button>'
      + (fmOn() ? '<p class="yct-warn">⚠️ ' + esc(FM_TIP) + '</p>' : '')
      + '<div class="yct-sep"></div>' + optRows('yct');
    var r = anchor.getBoundingClientRect(); m.style.top = (r.bottom + 6) + 'px'; m.style.left = Math.max(8, r.right - 260) + 'px';
    document.body.appendChild(m);
    m.addEventListener('change', onOpt);
    m.addEventListener('click', function (ev) { if (ev.target.closest('[data-desk]')) { m.remove(); setDock('desk'); deskRedraw(); return; } var x = ev.target.closest('[data-t]'); if (!x) return; setTarget(x.getAttribute('data-t')); m.remove(); drawCtl(); go(x.getAttribute('data-t')); });
    setTimeout(function () { document.addEventListener('click', function off(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('click', off); } }); }, 0);
  }

  // ── talking to the mod ──
  function go(mode, resume) {
    if (S.run) return;
    // late-tap-v1 (PC 12-06: a tap made while the window hung arrived 20 s later and moved FM a second day): a click or
    // Space that waited more than 1.5 s to reach the page is dropped; the user presses again if they still want it.
    var ev = window.event; if (ev && ev.timeStamp && (ev.type === 'click' || ev.type === 'keydown') && performance.now() - ev.timeStamp > 1500) { try { Y.toast('⏸', '진행 안 함', '화면이 잠깐 멈춘 사이에 누른 거라 넘겼어요. 다시 눌러 주세요'); } catch (e) { } return; }
    var d = S.d; if (!d || !d.club) return;
    if (liveNow(d) && mode !== 'press') { try { Y.toast('▶', '진행', '경기가 진행 중이에요. 경기 중에는 FM에서 진행해요'); } catch (e) { } return; }
    if (!resume) accReset(mode, d.gameDate);
    S.run = true; S.mode = mode; S.seqBefore = S.last && S.last.seq || 0; drawCtl();
    var ob = document.querySelector('.ycb'); if (ob) ob.remove(); var ow = document.querySelector('.ycw'); if (ow) ow.remove(); WT.shown = false;
    P.seq = -3; P.lastDate = null; P.moveAt = 0; DK.si = 0; DK.canGo = false;
    if (mode !== 'press') { if (dock() === 'off') setDock('desk'); var nx0 = next(d); desk({ mode: mode, state: 'running', seq: -2, start: d.gameDate, date: d.gameDate, target: nx0 && mode !== 'step' ? (mode === 'eve' ? ymdAdd(nx0.date, -1) : nx0.date) : null, items: [] }, false); }
    // run-layer-v1 (win-v2): FM gets the keyboard BEFORE it starts working and keeps it for the whole run; 야고비 stays
    // on screen as a layer above it (no activation passes back and forth while FM processes: that was where the window
    // stalled on 12-06). The window answers within a moment; without an answer (no window program, an older one) the
    // run goes on as before.
    (mode === 'press' ? Promise.resolve(null) : runLayer()).then(function () { return post(mode); }).then(function (j) {
      if (!j || !j.ok) throw 0;
      poll();
    }).catch(function () {
      S.run = false; drawCtl(); deskIdle();
      if (Date.now() - S.warned > 8000) { S.warned = Date.now(); try { Y.toast('▶', '진행', 'FM과 아직 연결되지 않았어요. FM을 켠 뒤 다시 눌러 주세요'); } catch (er) { } }
    });
  }
  var RL = { at: 0, keepAt: 0 };
  function runLayer() {
    RL.at = Date.now();
    try { if (Y.win && Y.win.v2() && !Y.winUi && Y.loadMod) Y.loadMod('winui'); } catch (e) { }
    try { if (Y.win && Y.win.v2()) return Y.win.ask('layer:run', 1200).then(function (o) { if (o && !o.ok) host('log:[진행] FM이 키보드를 못 받은 채 진행 (앞 창 ' + (o.fg || '?') + ')'); return o; }); } catch (e) { }
    return Promise.resolve(null);
  }
  // The layer lives while a run goes on and for 10 minutes after the last step (so day after day by Space never passes
  // the keyboard around); after that 야고비 is an ordinary window again, in place, until the next ▶.
  function runKeep() {
    var now = Date.now();
    if (!(Y.win && Y.win.v2()) || now - RL.keepAt < 2000) return;
    var st = Y.win.state(); if (st.m !== 'layer' || st.why !== 'run') return;
    if (S.run) RL.at = now;
    if (now - RL.at > 600000 || liveNow(S.d) || !document.querySelector('.ycd, .ycbar, .ycpill')) { if (!S.run) { RL.keepAt = now; Y.win.send('free'); } return; }
    RL.keepAt = now; Y.win.send('keep');
  }
  function post(mode) {
    return fetch('/api/continue', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: mode, pc: cfg().pc, quiet: false }) }).then(function (r) { if (!r.ok) throw 0; return r.json(); });
  }
  function poll() {
    clearTimeout(S.poll);
    fetch('/api/continue', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (st) {
      if (!st) throw 0;
      var mine = (st.seq || 0) > S.seqBefore;
      if (mine) { S.last = st; }
      if (mine && st.state !== 'running') { S.run = false; RL.at = Date.now(); drawCtl(); done(st); return; }
      if (mine && st.mode !== 'press') { drawCtl(); desk(st, false); }
      try { runKeep(); } catch (e) { }
      S.poll = setTimeout(poll, 700);
    }).catch(function () { S.poll = setTimeout(poll, 1200); });
  }
  // A page opened while a run goes on (or after F5) picks it up.
  function peek() {
    fetch('/api/continue', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (st) {
      if (!st) return; S.last = st; S.shownSeq = st.seq || 0;
      if (st.state === 'running') { S.run = true; S.mode = st.mode; S.seqBefore = (st.seq || 1) - 1; accReset(st.mode, st.start); drawCtl(); desk(st, false); poll(); }
    }).catch(function () { });
  }

  // ── the 비서's bubble ──
  // FM's flow states, in the words of its own screens.
  var SCREEN = { Messages: '받은 메시지', NextUnreadMessage: '안 읽은 메시지', Portal: '받은 메시지', NewsAggregator: '뉴스', NewsForYou: '뉴스', Fixtures: '경기 일정', Results: '경기 결과',
    LatestScores: '다른 경기 결과', CompetitionHub: '대회', CompetitionOverview: '대회 개요', TransferHub: '이적 센터', ManagerVacancies: '감독 공석', AroundTheWorld: '세계 소식', DataHub: '데이터 허브',
    YouthSetup: '유소년 설정', Training: '훈련', SquadNumbers: '등번호 정하기', PenaltyTakers: '키커 지정', Tactics: '전술', TeamNews: '팀 소식', SubmitTeam: '선발 명단', NeedAction: '확인 필요' };
  function screenOf(st) { var w = String(st.reason || '').split(' · ')[1] || ''; return SCREEN[w] || ''; }
  var WHY_TIP = { '선수 우려': '우려는 미루면 불만이 돼요', '선수 불만': '빨리 대화하는 게 좋아요', '선수 실망': '한마디 해 주는 게 좋아요', '대화 요청': '면담을 기다리고 있어요', '면담 요청': '면담을 기다리고 있어요', '약속': '약속은 기한을 꼭 지켜야 해요', '출전 시간': '출전 시간 얘기는 불만으로 번지기 쉬워요' };
  function done(st) {
    if (S.mode === 'press' && st.state !== 'pressed' && st.reason === '경기 중') { try { Y.toast('▶', '진행', '경기 중에는 FM에서 진행해 주세요'); } catch (e) { } return; }
    if (st.mode === 'open') return; // FM에서 처리하기: FM comes to the front instead
    if (st.state === 'pressed') { try { Y.toast('▶', '진행', 'FM에서 계속을 눌렀어요'); } catch (e) { } return; }
    // 멈춤 3단계: the mod stops on every item it flags; items the chosen level lets pass are written down as 넘김 and the
    // run goes on by itself (concerns, complaints, promises and dated messages always stop).
    var reason = String(st.reason || '').split(' · ')[0], run = st.mode === 'matchday' || st.mode === 'eve';
    if (run && st.state === 'stopped' && reason.indexOf('확인할 소식') === 0) {
      var its = annot(st.items), kept = its.filter(function (i) { return i.keep; }), tgt = st.target, left = tgt && st.date ? days(st.date, tgt) : 0;
      if (!kept.length && its.some(function (i) { return i.skip; }) && (left || 0) > 0 && A.resumes < 30) {
        A.prev = A.prev.concat(its); A.prevSteps += st.steps || 0; A.resumes++;
        setTimeout(function () { go(st.mode, true); }, 250); return;
      }
    }
    try { var L = Y.loadJson(LOG, null) || []; L.push({ at: Date.now(), st: st.state, r: st.reason, date: st.date, n: (st.items || []).length, items: (st.items || []).slice(0, 8) }); Y.saveJson(LOG, L.slice(-30)); } catch (e) { }
    // A stop or the arrival always shows the whole desk, also when it was folded to the bar.
    if (st.state !== 'stopped' || reason !== '멈춤 요청') DK.force = (cfg().auto || dock() === 'desk') && (st.state === 'arrived' || st.state === 'stopped' || st.state === 'failed' || st.state === 'blocked');
    if (st.mode === 'step' && st.state === 'done' && !annot(st.items).some(function (i) { return i.keep; })) DK.force = false;
    desk(st, true);
    setTimeout(function () { inboxSync(true); }, 1500);
    try { if (Y.rerender) Y.rerender(); } catch (e) { }
  }
  // "FM에서 처리하기": open that message (or the screen FM waits for) in FM, then bring FM to the front.
  function host(msg) { try { if (window.chrome && window.chrome.webview) { window.chrome.webview.postMessage(msg); return true; } } catch (e) { } return false; }
  function fmFront() { try { if (Y.fmFront) return Y.fmFront(); } catch (e) { } return host('pop:fm'); }
  function fmOpen(item, fmTask) {
    var J = function (url, body) { return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); };
    var front = function () { setTimeout(fmFront, 350); };
    if (item && item.id) return J('/api/inbox/open', { id: String(item.id) }).then(front, function () { fmFront(); });
    if (fmTask) return J('/api/continue', { mode: 'open' }).then(front, function () { fmFront(); });
    fmFront(); return Promise.resolve();
  }
  Y.fmOpen = fmOpen;

  // ── run panel: date → target, a day bar, and the inbox as FM fills it, while a run goes on ──
  var CATS = [
    [/선수 불만|선수 우려|선수 실망|대화 요청|면담|불만|우려|실망|unhapp|concern/i, '선수', '#f0b23c'],
    [/부상|회복|의료|injur/i, '의료', '#e5604f'],
    [/이적|제안|입찰|계약|임대|offer|bid|contract|loan/i, '이적', '#ff8a3d'],
    [/이사회|구단주|재정|예산|board|financ/i, '이사회', '#a78bfa'],
    [/대표팀|소집|국가대표|대회|조 추첨|international/i, '대회', '#f472b6'],
    [/조언|전술|스태프|스탭|advice/i, '스탭 조언', '#eab308'],
    [/스카우트|스카우팅|scout/i, '스카우트', '#2dd4bf'],
    [/훈련|training/i, '훈련', '#38bdf8'],
    [/채용|지휘봉|선임|경질|사임|부임|appoint/i, '채용', '#4ade80'],
    [/기자|언론|프리뷰|인터뷰|루머|헤드라인|제외|press|media|rumou?r/i, '언론', '#e879f9'],
    [/경기|상대|대진|u-?2[13]|리저브|match|fixture/i, '경기', '#60a5fa']
  ];
  function cat(i) {
    var tg = String(i.tag || '').trim();
    var txt = (i.why || '') + ' ' + (i.task || '') + ' ' + (i.title || '') + ' ' + (tg.length && tg.length < 12 && !/^[\d.\-]+$/.test(tg) ? tg : '');
    for (var k = 0; k < CATS.length; k++) if (CATS[k][0].test(txt)) return { l: CATS[k][1], c: CATS[k][2] };
    if (tg && tg.length <= 8 && !/^[\d.\-]+$/.test(tg)) return { l: tg, c: '#94a3b8' };
    return { l: '소식', c: '#94a3b8' };
  }
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  function wd(iso) { var t = Date.parse(iso); return isNaN(t) ? '' : WD[new Date(t).getUTCDay()]; }
  function mdShort(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || ''); return m ? (+m[2]) + '/' + (+m[3]) : '–'; }
  function pmin() { try { return !!(Y.loadJson(CFG, null) || {}).pmin; } catch (e) { return false; } }
  function setPmin(v) { var c = Y.loadJson(CFG, null) || {}; c.pmin = !!v; Y.saveJson(CFG, c); }
  var P = { seen: {}, start: null, seq: -1, lastDate: null, moveAt: 0, title: null };

  // Health: is the run really moving? The page times the last day change itself (works with any mod version).
  function health(st, final) {
    if (final) return null;
    var now = Date.now();
    if (st.date && st.date !== P.lastDate) { P.lastDate = st.date; P.moveAt = now; }
    if (!P.moveAt) P.moveAt = now;
    var sec = Math.max(0, Math.round((now - P.moveAt) / 1000)), ph = st.phase;
    if (sec >= 45) return { k: 'bad', t: sec + '초째 날짜 그대로예요', tip: 'FM 화면에 팝업이나 확인 창이 떠 있는지 봐 주세요. ⏸ 멈추기로 세울 수 있어요.' };
    if (sec >= 18) return { k: 'slow', t: ph === 'processing' ? 'FM이 처리 중 · ' + sec + '초' : 'FM 응답 기다리는 중 · ' + sec + '초', tip: 'FM이 하루를 계산할 때 가끔 오래 걸려요.' };
    var what = ph === 'processing' ? 'FM이 하루 계산 중' : ph === 'inbox' ? '새 소식 읽는 중' : ph === 'pressing' ? '계속 누르는 중' : '진행 중';
    return { k: 'ok', t: what + ' · ' + (sec <= 1 ? '방금' : sec + '초 전') + ' 하루 넘김' };
  }


  // ── 진행 데스크 (A + 멈춤 3단계, jacob 12-06): one place between matches. Right: next match, the days up to it,
  // ▶ 하루 진행 · ⏩ 경기 날까지 · 🌙 전날까지 and how often to stop. Left: the days' news as FM brings them in (each
  // step adds its day on top, like FM's inbox), or, when something needs the manager, one stop card in that spot.
  // Folded it becomes a thin movable bar (▶ / Space still work); a stop or the arrival opens the desk again.
  var LV = { all: { offer: 1, inj: 1, contract: 1, board: 1, media: 1, other: 1 }, mid: { offer: 1, inj: 1, contract: 1, board: 1, media: 0, other: 1 }, fast: { offer: 0, inj: 0, contract: 0, board: 0, media: 0, other: 0 } };
  var LVN = { all: ['꼼꼼히', '확인할 만한 소식이면 다 멈춰요'], mid: ['보통', '언론 소식만 넘기고 나머지는 멈춰요'], fast: ['빠르게', '꼭 필요한 것(우려·불만·약속·기한)만 멈춰요'] };
  var RULES = [['offer', '💰', '이적 제의'], ['inj', '🩹', '부상'], ['contract', '📝', '계약·재계약'], ['board', '🏛', '이사회·회의'], ['media', '📰', '언론·기자회견'], ['other', '📌', '그 밖의 중요한 일']];
  function lvl() { var c = Y.loadJson(CFG, null) || {}; if (c.lvl === 'all' || c.lvl === 'mid' || c.lvl === 'fast' || c.lvl === 'own') return c.lvl; return c.quiet ? 'fast' : 'mid'; }
  function rules() { var c = Y.loadJson(CFG, null) || {}, l = lvl(); if (l !== 'own') return LV[l]; var r = {}, o = c.rules || {}; RULES.forEach(function (x) { r[x[0]] = o[x[0]] == null ? LV.mid[x[0]] : o[x[0]] ? 1 : 0; }); return r; }
  var LOCK = /선수 불만|선수 우려|선수 실망|면담 요청|대화 요청|약속|출전 시간|이적 요청|답장 필요|기한 있음/;
  function kindOf(i) {
    var w = i.why || '';
    if (i.respond || (i.deadline && /\d/.test(i.deadline)) || LOCK.test(w)) return 'lock';
    if (/이적 제안|^제안/.test(w)) return 'offer'; if (/계약/.test(w)) return 'contract'; if (/부상/.test(w)) return 'inj';
    if (/이사회|회의|미팅|분위기|징계/.test(w)) return 'board'; if (/언론/.test(w)) return 'media'; return 'other';
  }
  function annot(list) { var r = rules(); return (list || []).map(function (i) { var k = i.stop ? kindOf(i) : null, keep = !!i.stop && (k === 'lock' || !!r[k]); i.keep = keep; i.skip = !!i.stop && !keep; return i; }); }
  // What one press of ▶ / ⏩ / 🌙 added up to (a run the level let go on is several runs of the mod).
  var A = { prev: [], prevSteps: 0, resumes: 0, mode: null, start: null };
  function accReset(mode, start) { A.prev = []; A.prevSteps = 0; A.resumes = 0; A.mode = mode; A.start = start; }
  // The feed on the left: every day's news since the desk began, newest day on top (kept for this session, 80 at most).
  var F = { list: [], keys: {} };
  function feedAdd(list) { (list || []).forEach(function (i) { var k = (i.id || '') + '|' + (i.title || '') + '|' + (i.date || ''); if (F.keys[k]) return; F.keys[k] = 1; F.list.push(i); }); if (F.list.length > 80) F.list = F.list.slice(-80); feedSave(); }
  // fd-save-v1 (jacob 12-06 "ㅇㅇ"): the list survives a 야고비 restart, one list per career (Y.careerKey → save-as/new-club ids follow the app's rules).
  // Kept small: last 80, body cut to 240 chars (the full text comes back from FM's inbox when it is still there).
  function feedKey(d) { try { return d && Y.careerKey ? Y.careerKey(d, 'contfeed') : ''; } catch (e) { return ''; } }
  function feedLoad(d) {
    var k = feedKey(d); if (!k || F.k === k) return; F.k = k; F.list = []; F.keys = {};
    var L = Y.loadJson(k, null); if (!Array.isArray(L)) return;
    L.forEach(function (i) { if (!i || typeof i !== 'object') return; var kk = (i.id || '') + '|' + (i.title || '') + '|' + (i.date || ''); if (F.keys[kk]) return; F.keys[kk] = 1; i.old = 1; F.list.push(i); });
  }
  function feedSave() {
    if (!F.k || F.t) return;
    F.t = setTimeout(function () {
      F.t = 0; if (!F.k) return;
      try { Y.saveJson(F.k, F.list.slice(-80).map(function (i) { var o = {}; ['id', 'title', 'from', 'time', 'date', 'tag', 'why', 'stop', 'keep', 'skip', 'deadline', 'respond', 'unread'].forEach(function (f) { if (i[f] != null && i[f] !== false && i[f] !== '') o[f] = i[f]; }); if (i.body) o.body = String(i.body).slice(0, 240); if (Array.isArray(i.acts) && i.acts.length) o.acts = i.acts.slice(0, 5).map(function (a) { return { t: a.t, rec: a.rec ? 1 : 0 }; }); return o; })); } catch (e) { }
    }, 2000);
  }
  // FM's inbox mirror (read only): unread messages FM holds show in the feed too, and a click opens the whole text here.
  // /api/inbox is the mod's own read of FM's inbox (new + unread, body up to 4000 chars, FM's answer buttons as acts).
  var IB = { at: 0, by: {}, date: null, want: true };
  function ageDays(a) { var m = /(\d+)\s*일/.exec(a || ''); return m ? +m[1] : /주/.test(a || '') ? 7 : 0; }
  function inboxSync(force) {
    var now = Date.now(), cur = (WT.fm && WT.fm.date) || (S.d && S.d.gameDate) || '';
    if (S.run || (!force && (now - IB.at < 10000 || (IB.date === cur && !IB.want)))) return;   // only once per FM day (or after a step), never during a run: the read runs on FM's own thread
    IB.at = now; IB.date = cur; IB.want = false;
    fetch('/api/inbox', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.items) return; var base = String(j.date || (S.d && S.d.gameDate) || '').slice(0, 10), add = [];
      j.items.forEach(function (i) {
        if (!i || !i.id) return; IB.by[i.id] = i;
        var old = F.list.filter(function (x) { return x.id === i.id; })[0];
        if (old) { old.unread = !i.read; if (!old.body || old.body.length < (i.body || '').length) old.body = i.body; if (i.acts) old.acts = i.acts; return; }
        if (i.read) return;
        add.push({ id: i.id, title: i.title, from: i.from, body: i.body, time: i.time, tag: i.tag, why: i.stop ? i.why : null, stop: !!i.stop, keep: false, skip: false, deadline: i.deadline, respond: i.respond, acts: i.acts, unread: true, date: base && ageDays(i.age) ? ymdAdd(base, -ageDays(i.age)) : base });
      });
      if (add.length) feedAdd(add);
      deskRedraw();
    }).catch(function () { });
  }
  function dock() { var c = Y.loadJson(CFG, null) || {}; return c.dock === 'desk' || c.dock === 'off' || c.dock === 'pill' ? c.dock : 'bar'; }
  function big(k) { var c = Y.loadJson(CFG, null) || {}; return !!(c.big && c.big[k]); }
  function setBig(k, v) { var c = Y.loadJson(CFG, null) || {}; c.big = c.big || {}; c.big[k] = !!v; Y.saveJson(CFG, c); }
  function stripMode() { return document.body.classList.contains('v6'); }   // 야고비 6: the strip is information only (the top bar keeps ▶ 진행 · ⏩)
  function setDock(v) { var c = Y.loadJson(CFG, null) || {}; c.dock = v; Y.saveJson(CFG, c); DK.force = false; }
  var DK = { si: 0, force: false, rulesOpen: false, canGo: false, goMode: null, st: null, fin: false };
  var TIP = { '선수 우려': '대화로 약속하거나(출전 늘리기 등) 이유를 설명해요. 미루면 불만으로 바뀌어요.', '선수 불만': '빨리 면담해서 이유를 듣고 답해 주세요.', '선수 실망': '한마디 해 주는 게 좋아요. FM에서 대화를 열어요.',
    '대화 요청': '면담을 기다리고 있어요. FM에서 대화를 시작해요.', '면담 요청': '면담을 기다리고 있어요. FM에서 대화를 시작해요.', '약속': '약속은 기한 안에 꼭 지켜야 해요.', '출전 시간': '다음 경기 명단에 넣거나 이유를 설명해 주세요.',
    '이적 요청': '보내 줄지, 붙잡을지 FM에서 답해요.', '이적 제안': '받을지, 거절할지, 협상할지 FM에서 답해요.', '제안': '받을지, 거절할지 FM에서 답해요.', '계약': '계약 조건을 보고 FM에서 답해요.',
    '부상': '의료진 보고를 보고 명단에서 빼거나 쉬게 해요.', '이사회': '이사회가 보낸 내용을 확인해요.', '회의': 'FM에서 회의를 열어요.', '팀 미팅': 'FM에서 팀 미팅을 열어요.', '언론': '기자회견·인터뷰는 FM에서 진행하거나 수석코치에게 맡겨요.',
    '답장 필요': 'FM에서 이 메시지에 답장해요.', '기한 있음': '기한 안에 FM에서 처리해요.', '중요': 'FM에서 메시지를 열어 확인해요.' };
  function rankOf(d) { var me = (d && d.table || []).filter(function (r) { return r.mine; })[0]; if (!me) return ''; var p = me.pts != null ? me.pts : me.points; return me.pos + '위' + (p != null ? ' · ' + p + '점' : ''); }
  function compOf(nx) { var c = String(nx && (nx.comp || nx.competition) || '').trim(); return c.length > 14 ? c.slice(0, 13) + '…' : c; }
  // The stop card: why it stopped, what to do, by when, and the buttons, in one place.
  function askItem() {   // newest unread inbox message that wants an answer (IB.by = the last /api/inbox read)
    var L = Object.keys(IB.by).map(function (k) { return IB.by[k]; }).filter(function (i) { return i && !i.read && (i.respond || i.stop); });
    return L.sort(function (a, b) { return String(b.date || b.time || '').localeCompare(String(a.date || a.time || '')); })[0] || null;
  }
  function stopInfo(st) {
    var reason = String(st.reason || '').split(' · ')[0], nx = next(S.d, st.date), run = st.mode === 'matchday' || st.mode === 'eve';
    var left = st.target && st.date ? days(st.date, st.target) : 0, canGo = run && (left || 0) > 0;
    if (st.state === 'arrived') return { arrive: true, k: st.mode === 'eve' ? '🌙 경기 전날' : '⚽ 경기 날', ti: st.mode === 'eve' ? '내일이 ' + (nx ? nx.opp + '전' : '경기') + '이에요' : '오늘 ' + (nx ? nx.opp + '전' : '경기') + '이에요', todo: st.mode === 'eve' ? '전술·명단을 미리 정해 두면 좋아요.' : 'FM에서 명단을 확인하고 경기를 시작해요.', squad: true };
    var kept = annot(st.items).filter(function (i) { return i.keep; });
    if (reason.indexOf('확인할 소식') === 0 && kept.length) {
      var n = kept.length, i = kept[Math.min(DK.si, n - 1)];
      return { k: i.why || '확인할 소식', ti: i.title || i.task || '소식', from: i.from, why: (i.body || '').replace(/\s+/g, ' ').slice(0, 140) || (i.from ? window.YG.jos(i.from, '이', '가') + ' 보낸 소식이에요.' : ''), todo: TIP[i.why] || (i.respond ? 'FM에서 답장해요.' : 'FM에서 메시지를 열어 확인해요.'), due: i.deadline && /\d/.test(i.deadline) ? i.deadline : '', item: i, n: n, canGo: canGo, choices: Array.isArray(i.choices) ? i.choices.slice(0, 5) : (i.id && IB.by[i.id] && IB.by[i.id].acts || []).map(function (a) { return (a.t || '') + (a.rec ? ' (추천)' : ''); }).filter(Boolean).slice(0, 5) };
    }
    if (st.state === 'done' || st.state === 'arrived') return null;
    if (reason === '멈춤 요청') return { paused: true, k: '⏸ 일시정지', ti: '여기서 멈췄어요', todo: '이어서 가려면 계속을 눌러요.', canGo: canGo };
    var fmTask = /^(FM이 답을 기다려요|선발 명단 확인|기자회견|팀 토크|인터뷰|경기|FM이 화면을 계속 보여 줘요|FM이 진행하지 않아요)$/.test(reason);
    var o = { k: reason || '멈춤', ti: reason || '멈췄어요', task: fmTask, canGo: false };
    if (reason === 'FM이 답을 기다려요') {   // ask-name-v1 (PC 12-06: the card said only '응답 필요'): name the message FM waits on
      o.k = 'FM 응답 필요'; var ft = String(st.fmTask || '').trim(), gen = !ft || /^(응답 필요|답변 요망|FM이 답을 기다려요|즉시)$/.test(ft), ask = gen ? askItem() : null;
      o.ti = ask ? ask.title : gen ? 'FM이 답을 기다리는 메시지가 있어요' : ft; if (ask) { o.from = ask.from; o.item = ask; o.due = /\d/.test(String(ask.deadline || '')) ? String(ask.deadline) : ''; if (ask.acts && ask.acts.length) o.choices = ask.acts.map(function (a) { return a.t + (a.rec ? ' ★' : ''); }); }
      o.todo = 'FM에서 답하면 이어서 갈 수 있어요.'; }
    else if (reason === '선발 명단 확인') { o.k = '선발 명단'; o.ti = '선발 명단을 정할 차례예요'; o.why = lineupWhy(S.d); o.todo = 'FM에서 명단을 정하고 계속을 눌러요.'; o.squad = true; }
    else if (reason === '기자회견' || reason === '팀 토크' || reason === '인터뷰') { o.k = reason; o.ti = jos(reason, '이', '가') + ' 기다리고 있어요'; o.todo = 'FM에서 마치면 이어서 갈 수 있어요.'; }
    else if (reason === '경기') { o.k = '⚽ 경기'; o.ti = '경기 차례예요'; o.todo = 'FM에서 경기를 시작해 주세요.'; }
    else if (reason === 'FM이 화면을 계속 보여 줘요') { o.k = 'FM 화면 확인'; o.ti = (screenOf(st) ? '"' + screenOf(st) + '" 화면이 떠 있어요' : 'FM에 확인할 화면이 떠 있어요'); o.todo = 'FM에서 확인하고 다시 ▶ 진행을 눌러요.'; }
    else if (reason === 'FM이 진행하지 않아요') { o.k = 'FM 확인'; o.ti = 'FM이 다음 날로 넘어가지 않아요'; o.why = st.fmReason || ''; o.todo = 'FM 화면에 팝업이나 확인 창이 있는지 봐 주세요.'; }
    else if (reason === 'FM이 바빠요') { o.k = 'FM 처리 중'; o.ti = 'FM이 아직 하루를 계산하고 있어요'; o.todo = '잠시 뒤 다시 ▶ 진행을 눌러요.'; o.task = false; }
    else if (reason === '경기 중') { o.k = '경기 중'; o.ti = '경기가 진행 중이에요'; o.todo = '경기 중에는 FM에서 진행해요.'; o.task = false; }
    else { o.why = st.fmReason || ''; o.todo = 'FM 화면을 한 번 확인해 주세요.'; }
    return o;
  }
  function tiles(cur, nx, st) {
    if (!cur) return '';
    var md0 = nx ? String(nx.date).slice(0, 10) : null, N = md0 ? days(cur, md0) : 0, list = [];
    if (md0 == null || N == null || N <= 0) list = [0]; else if (N <= 6) { for (var k = 0; k <= N; k++) list.push(k); } else list = [0, 1, 2, null, N - 1, N];
    var tgt = st && st.target ? days(cur, st.target) : null, run = S.run && st && st.mode !== 'step';
    return '<div class="ycd-days">' + list.map(function (k) {
      if (k == null) return '<div class="ycd-day ycd-gap">⋯</div>';
      var iso = ymdAdd(cur, k), isM = md0 && k === N, isE = md0 && k === N - 1 && N >= 1;
      var cls = 'ycd-day' + (k === 0 ? ' ycd-today' + (run ? ' ycd-run' : '') : '') + (isM ? ' ycd-match' : '') + (tgt != null && k === tgt && run ? ' ycd-tgt' : '');
      return '<div class="' + cls + '"><small>' + wd(iso) + '</small><b>' + mdShort(iso) + '</b><em>' + (isM ? '⚽ 경기' : k === 0 ? '오늘' : isE ? '🌙 전날' : '') + '</em></div>';
    }).join('') + '</div>';
  }
  function feedHtml(list, cur, lim) {
    if (!list.length) return '<div class="ycd-emp"><b>아직 소식이 없어요</b>▶ 하루 진행이나 <kbd>Space</kbd>를 누르면 그날 소식이 여기에 하나씩 올라와요</div>';
    var rows = '', lastDay = null, sorted = list.slice().sort(function (a, b) { var da = a.date || '', db = b.date || ''; if (da !== db) return da < db ? 1 : -1; return (b.time || '').localeCompare(a.time || ''); });
    var L = lim == null ? 5 : lim, all = sorted.length, more = DK.more ? Math.min(all, 40) : Math.min(all, L);
    sorted.slice(0, more).forEach(function (i) {
      var day = i.date || cur; if (day !== lastDay) { lastDay = day; rows += '<div class="yp-dh">' + esc(md(day)) + (wd(day) ? ' (' + wd(day) + ')' : '') + '</div>'; }
      var c = cat(i), key = (i.id || '') + '|' + (i.title || ''), fresh = !P.seen[key]; P.seen[key] = 1;
      var pill = i.keep ? '<span class="ycd-pill ycd-hold">⏸ 멈춤</span>' : i.skip ? '<span class="ycd-pill ycd-skip" title="멈춤 단계에 따라 넘겼어요">넘김</span>' : '<span class="yp-chip" style="color:' + c.c + '">' + esc(c.l) + '</span>';
      var open = DK.open === key, ib = i.id && IB.by[i.id], body = (ib && ib.body && ib.body.length > (i.body || '').length ? ib.body : i.body) || '', acts = (ib && ib.acts) || i.acts || [];
      rows += '<div class="yp-r' + (i.keep ? ' yp-hot' : '') + (fresh ? ' yp-new' : '') + (open ? ' ycd-open' : '') + (i.unread ? ' ycd-unread' : '') + '" data-ycdx="' + esc(key) + '"' + (open ? '' : ' title="누르면 내용을 펼쳐요"') + '><span class="yp-t">' + esc(i.time || '') + '</span>'
        + '<div class="yp-w"><small>' + esc(i.from || '') + (i.stop && i.why ? ' · ' + esc(i.why) : '') + '</small><b>' + (i.unread ? '<i class="ycd-dot" title="FM에서 안 읽음"></i>' : '') + esc(i.title || i.task || '소식') + '</b></div>' + pill + '</div>'
        + (open ? '<div class="ycd-msg">' + (body ? '<p>' + esc(body).replace(/\n+/g, '<br>') + '</p>' : '<p class="ycd-mut">내용은 FM에서 볼 수 있어요.</p>')
          + (acts.length ? '<div class="ycd-acts"><i>FM에서 고를 답</i>' + acts.slice(0, 5).map(function (a) { return '<span class="' + (a.rec ? 'rec' : '') + '">' + esc(a.t || '') + (a.rec ? ' · 추천' : '') + '</span>'; }).join('') + '</div>' : '')
          + (i.id ? '<button type="button" class="ycd-fm2" data-ycdi="' + esc(i.id) + '">' + YFMB + 'FM에서 열기 ↗</button>' : '') + '</div>' : '');
    });
    var ibv = !!document.getElementById('view-inbox');
    if (all > L || ibv) rows += '<div class="ycd-ft">' + (all > L ? '<button type="button" class="ycd-more" data-ycd="more">' + (DK.more ? '접기 ▴' : L ? '더 보기 · ' + (all - more) + '개 ▾' : '지나간 소식 ' + all + '개 보기 ▾') + '</button>' : '<span></span>') + (ibv ? '<button type="button" class="ycd-more ycd-ibl" data-ycd="inbox" title="홈 › 받은 편지함: FM 받은 편지함 전체를 크게 봐요">📬 받은 편지함 전체 ›</button>' : '') + '</div>';
    return rows;
  }
  function cardHtml(o) {
    if (o.arrive) return '<div class="ycd-card ycd-ok"><div class="ycd-ck"><span>' + esc(o.k) + '</span></div><div class="ycd-ti">' + esc(o.ti) + '</div><div class="ycd-ln"><i>할 일</i><span>' + esc(o.todo) + '</span></div>'
      + ptSection(DK.st || {}, next(S.d, (DK.st || {}).date)) + '<div class="ycd-bt"><button type="button" data-ycd="squad">👥 스쿼드 보기</button><button type="button" data-ycd="fmfront">' + YFMB + 'FM으로 가기</button><button type="button" class="ycd-go" data-ycd="ack">좋아요</button></div></div>';
    var nav = o.n > 1 ? '<span class="ycd-nav"><button type="button" data-ycd="prev" aria-label="이전">‹</button>' + (Math.min(DK.si, o.n - 1) + 1) + ' / ' + o.n + '<button type="button" data-ycd="nextc" aria-label="다음">›</button></span>' : '';
    return '<div class="ycd-card' + (o.paused ? ' ycd-pz' : '') + '"><div class="ycd-ck"><span>⏸ 여기서 멈췄어요 · ' + esc(o.k) + '</span>' + nav + '</div><div class="ycd-ti">' + esc(o.ti) + '</div>'
      + (o.from ? '<div class="ycd-ln"><i>보낸 사람</i><span>' + esc(o.from) + '</span></div>' : '')
      + (o.why ? '<div class="ycd-ln"><i>왜</i><span>' + esc(o.why) + '</span></div>' : '')
      + (o.todo ? '<div class="ycd-ln"><i>할 일</i><span>' + esc(o.todo) + '</span></div>' : '')
      + (o.choices && o.choices.length ? '<div class="ycd-ln"><i>FM 답</i><span>' + o.choices.map(esc).join(' · ') + ' <small class="ycd-mut">(FM에서 골라요)</small></span></div>' : '')
      + (o.due ? '<div class="ycd-ln"><i>기한</i><span class="ycd-due">⏰ ' + esc(o.due) + '</span></div>' : '')
      + '<div class="ycd-bt">' + (o.item || o.task ? '<button type="button" class="ycd-fm" data-ycd="fm">' + YFMB + (o.squad ? 'FM에서 명단 정하기' : 'FM에서 열기') + ' ↗</button>' : '') + (o.squad ? '<button type="button" data-ycd="squad">👥 스쿼드</button>' : '')
      + '<button type="button" data-ycd="ack">' + (o.canGo ? '나중에' : '확인했어요') + '</button>' + (o.canGo ? '<button type="button" class="ycd-go" data-ycd="go">확인, 계속 ' + (DK.goMode === 'eve' ? '🌙' : '⏩') + ' <kbd>Space</kbd></button>' : '') + '</div></div>';
  }
  function lvlHtml() {
    var l = lvl(), r = rules();
    return '<div class="ycd-lv"><div class="ycd-lvh"><b>멈춤</b><div class="ycd-seg" title="' + esc(l === 'own' ? '직접 고른 규칙이에요' : LVN[l][1]) + '">' + ['all', 'mid', 'fast'].map(function (k) { return '<button type="button" data-ycdl="' + k + '" class="' + (l === k ? 'on' : '') + '">' + LVN[k][0] + (k === 'mid' ? ' ★' : '') + '</button>'; }).join('') + '</div><button type="button" class="ycd-lnk" data-ycd="rules">' + (DK.rulesOpen ? '규칙 ▴' : '규칙 ▾') + '</button></div>'
      + (DK.rulesOpen ? '<small class="ycd-lvs">' + (l === 'own' ? '직접 고른 규칙이에요' : LVN[l][1]) + '</small>' : '')
      + (DK.rulesOpen ? '<div class="ycd-rules"><span class="ycd-rule ycd-lock">😟 우려·불만·약속<em>항상 🔒</em></span><span class="ycd-rule ycd-lock">⏰ 기한·답장 필요<em>항상 🔒</em></span>'
        + RULES.map(function (x) { return '<label class="ycd-rule">' + x[1] + ' ' + x[2] + '<input type="checkbox" data-ycdr="' + x[0] + '"' + (r[x[0]] ? ' checked' : '') + '><i class="yct-sw"></i></label>'; }).join('') + '</div>' : '') + '</div>';
  }
  function deskIdle() { desk(S.last && !S.run && DK.fin ? DK.st : null, DK.fin); }
  function desk(st, final) {
    var d = S.d; if (!d || !d.club) return;
    var hideAll = liveNow(d) || dock() === 'off' && !DK.force && !S.run;
    var el = document.querySelector('.ycd'), bar = document.querySelector('.ycbar');
    var pl = document.querySelector('.ycpill');
    if (hideAll) { if (el) el.remove(); if (bar) bar.remove(); if (pl) pl.remove(); topSync(); return; }
    if (st) { DK.st = st; DK.fin = !!final; }
    st = DK.st && (S.run || DK.fin) ? DK.st : null; final = !!st && DK.fin && !S.run;
    var cur = (st && st.date) || (function () { var g = d.gameDate; try { var Ys = Y.state; if (Ys && Ys.fmDate && Date.now() - (Ys.fmDateAt || 0) < 120000 && Ys.fmDate > String(g || '').slice(0, 10)) g = Ys.fmDate; } catch (e) { } return String(g || '').slice(0, 10); })();
    try { var gNow = String((Y.topDate ? Y.topDate(d) : d.gameDate) || '').slice(0, 10); if (gNow && (!cur || gNow > cur)) cur = gNow; } catch (e) { }   // yc-day-v1 (PC 12-09 볼턴전 날 '다음 D-1'): a finished run's date is never older than FM's own date
    var nx = next(d, cur), dd = nx ? days(cur, nx.date) : null;
    var curItems = st ? annot(st.items) : [], view = A.prev.concat(curItems);
    if (final && st) { feedAdd(view); }
    var feed = final ? F.list : F.list.concat(view);
    var info = final && st ? stopInfo(st) : null;
    DK.canGo = !!(info && info.canGo); DK.goMode = st && st.mode;
    var steps = A.prevSteps + (st && st.steps || 0), skipped = view.filter(function (i) { return i.skip; }).length, held = view.filter(function (i) { return i.keep; }).length;
    var showBar = dock() === 'bar' && !DK.force;
    var showPill = dock() === 'pill' && !DK.force;
    if (showPill) { if (el) el.remove(); if (bar) { bar.remove(); topSync(); } drawPill(d, st, final, cur, nx, dd, view, steps, info); return; }
    if (pl) pl.remove();
    if (showBar) { if (el) el.remove(); drawBar(d, st, final, cur, nx, dd, view, steps, info); return; }
    if (bar) bar.remove(); topSync();
    var hl = S.run && st && st.mode !== 'step' ? health(st, false) : null;
    var state = S.run ? (st && st.mode === 'step' ? '하루 넘기는 중' : '진행 중') : info && !info.arrive ? '멈춤' : info && info.arrive ? '도착' : '대기';
    var ctrls = S.run
      ? '<button type="button" class="ycd-big ycd-stopb" data-ycd="pause">⏸ 멈추기 <kbd>Space</kbd></button>' + (hl ? '<div class="yp-hl ycd-hl"><span class="yp-hb"></span>' + esc(hl.t) + '</div>' : '')
      : '<button type="button" class="ycd-big" data-ycd="step">▶ 하루 진행 <kbd>Space</kbd></button><div class="ycd-two">'
        + '<button type="button" data-ycd="matchday"' + (nx && dd > 0 ? '' : ' disabled') + '>⏩ 경기 날까지' + (nx && dd > 0 ? ' <small>D-' + dd + '</small>' : '') + '</button>'
        + '<button type="button" data-ycd="eve"' + (nx && dd > 1 ? '' : ' disabled') + '>🌙 전날까지</button></div>';
    var cnt = !steps && !view.length ? '' : '<div class="ycd-cnt"><span>진행 <b>' + steps + '</b>일</span><span>소식 <b>' + view.length + '</b></span>' + (skipped ? '<span>넘김 <b>' + skipped + '</b></span>' : '') + (held ? '<span class="ycd-w">멈춤 <b>' + held + '</b></span>' : '') + '</div>';
    var leftHtml = info ? cardHtml(info) + (DK.more ? '<div class="ycd-fh">지나간 소식</div>' : '') + '<div class="yp-fd ycd-fd ycd-fd2' + (DK.more ? ' ycd-more-on' : '') + '">' + feedHtml(feed, cur, 0) + '</div>'
      : '<div class="ycd-fh">날짜별 소식 <small>최신 5개 · 누르면 내용이 펼쳐져요</small></div><div class="yp-fd ycd-fd' + (DK.more ? ' ycd-more-on' : '') + '">' + feedHtml(feed, cur, big('desk') ? 30 : 5) + '</div>';
    var nxt = nx ? '<span class="ycd-nx" title="' + esc(d.club + (rankOf(d) ? ' · ' + rankOf(d) : '')) + '">다음 경기 <b>' + esc(nx.opp) + (nx.home === false ? ' 원정' : nx.home === true ? ' 홈' : '') + '</b>' + (compOf(nx) ? '<small>' + esc(compOf(nx)) + ' · ' + esc(md(nx.date)) + '</small>' : '<small>' + esc(md(nx.date)) + '</small>') + (dd != null ? '<em' + (dd > 0 ? '>D-' + dd : ' class="ycd-dday">D-DAY') + '</em>' : '') + '</span>' : '<span class="ycd-nx"><small>다음 경기 일정 없음</small></span>';
    var html = '<div class="yp-ph"><span class="yp-md"><span class="yp-dot"></span>📅 진행 · ' + state + '</span>' + nxt + '<span class="yp-sp">'
      + '<span class="ycd-shp" title="진행 모양 바꾸기 · ⚙ 설정 › 진행에서도 바꿔요">' + [['bar', '띠'], ['desk', '패널'], ['pill', '알약']].map(function (x) { var on = DK.force && dock() !== 'desk' ? x[0] === 'desk' : dock() === x[0]; return '<button type="button" data-ycshape="' + x[0] + '" class="' + (on ? 'on' : '') + '">' + x[1] + '</button>'; }).join('') + '</span>'
      + '<button type="button" class="yp-ib" data-ycd="size" title="' + (big('desk') ? '원래 크기로' : '오른쪽에 세로로 크게') + '">' + (big('desk') ? '⇱ 작게' : '⇲ 크게') + '</button>'
      + (S.run ? '' : '<button type="button" class="yp-ib" data-ycd="close" title="닫기 (위쪽 ▶ 진행으로 다시 열려요)">✕</button>') + '</span></div>'
      + '<div class="ycd-body"><div class="ycd-l">' + leftHtml + '</div><div class="ycd-r">'
      + '<div class="ycd-rt">' + tiles(cur, nx, st) + '<div class="ycd-ctl">' + ctrls + '</div>' + cnt + '</div>' + (!S.run && fmOn() ? '<div class="yp-fmw">⚠️ FM 자동 진행이 켜져 있어요 · FM 환경 설정에서 꺼 주세요</div>' : '') + lvlHtml() + '</div></div>';
    if (!el) { el = document.createElement('div'); el.className = 'ycp ycd' + (big('desk') ? ' ycd-xl' : ''); document.body.appendChild(el); el.addEventListener('click', onDesk, true); el.addEventListener('change', onDeskChange); drag(el); }
    el.className = 'ycp ycd' + (big('desk') ? ' ycd-xl' : '') + (info && !info.arrive ? ' yp-stop' : '') + (info && info.arrive ? ' yp-ok' : '') + (hl && hl.k !== 'ok' ? ' yp-' + hl.k : '') + (P.dragging ? ' yp-drag' : '');
    if (el.__h !== html) { var fd = el.querySelector('.ycd-fd'), keep = fd ? fd.scrollTop : 0; el.innerHTML = html; el.__h = html; var fd2 = el.querySelector('.ycd-fd'); if (fd2 && keep) fd2.scrollTop = keep; }
    if (!P.dragging && !big('desk')) place(el);
    if (big('desk')) { var tb0 = document.querySelector('.top'); el.style.top = Math.round(tb0 ? tb0.getBoundingClientRect().bottom : 66) + 'px'; el.style.left = 'auto'; el.style.right = '0'; }
  }
  // Folded: a thin bar, movable by its grip (spot remembered; double-click the grip or ⚙ 설정 puts it back).
  function drawBar(d, st, final, cur, nx, dd, view, steps, info) {
    var b = document.querySelector('.ycbar');
    if (!b) { b = document.createElement('div'); b.className = 'ycbar'; document.body.appendChild(b); b.addEventListener('click', onDesk, true); barDrag(b); }
    var last = (view.length ? view : F.list).slice(-3).reverse().map(function (i) { return (i.keep ? '⏸ ' : '') + (i.title || '소식'); }).join(' · ');
    var mid = S.run ? '<span class="spin"></span><b>' + (st && st.mode === 'step' ? '하루 넘기는 중' : '진행 중 · ' + steps + '일째') + '</b>' + (last ? '<span class="ycbar-tk">📰 ' + esc(last) + '</span>' : '')
      : '<span class="ycbar-tk">' + (last ? '📰 ' + esc(last) : '▶ 또는 Space를 누르면 FM이 하루 넘어가요') + '</span>';
    var html = '<span class="ycbar-grip" title="끌어서 옮기기 · 두 번 누르면 처음 자리로">⠿</span><b class="ycbar-dt">' + mdShort(cur) + ' <small>(' + wd(cur) + ')</small></b>'
      + (nx && dd != null ? '<span class="ycbar-nx">' + esc(nx.opp) + ' ' + (dd > 0 ? 'D-' + dd : 'D-DAY') + '</span>' : '') + mid
      + (S.run ? '<button type="button" class="ycbar-pz" data-ycd="pause">⏸ 멈추기</button>'
        : '<button type="button" class="ycbar-go" data-ycd="step" title="FM에서 하루 진행 (Space)">▶ <kbd>Space</kbd></button>' + (nx && dd > 0 ? '<button type="button" data-ycd="matchday" title="경기 날까지 진행 (중요한 소식에서 멈춰요)">⏩ 경기 날</button>' : ''))
      + '<button type="button" data-ycd="unfold" title="진행 데스크로 펼치기">▲ 펼치기</button>' + (S.run ? '' : '<button type="button" data-ycd="close" title="닫기 (위쪽 ▶ 진행으로 다시 열려요)">✕</button>');
    if (stripMode()) {   // strip-v2 (jacob 12-06 "가운데 상단에는 받은편지함 내용이랑 날짜, 경기 디데이 정도"): information only, a click opens the panel
      var all = view.concat(F.list), un = F.list.filter(function (i) { return i.unread; }).length, top = all.slice(-1)[0], hot = info && !info.arrive;
      if (view.length) top = view.slice(-1)[0]; else { var srt = F.list.slice().sort(function (a1, b1) { var x = (a1.date || '') + (a1.time || ''), y = (b1.date || '') + (b1.time || ''); return x < y ? 1 : -1; }); top = srt[0]; }
      html = '<b class="ycbar-dt">' + mdShort(cur) + ' <small>(' + wd(cur) + ')</small></b>'
        + (nx && dd != null ? '<span class="ycbar-nx">' + esc(nx.opp) + ' ' + (dd > 0 ? 'D-' + dd : 'D-DAY') + '</span>' : '')
        + (S.run ? '<span class="spin"></span><span class="ycbar-rn">' + (st && st.mode === 'step' ? '하루 넘기는 중' : steps + '일째') + '</span>' : '')
        + '<span class="ycbar-tk">' + (hot ? '<em class="ycbar-why">⏸ ' + esc(info.k || '멈춤') + '</em>' + esc(info.ti || '') : top ? '📬 ' + (top.unread ? '<i class="ycd-dot"></i>' : '') + '<u>' + esc(top.time || '') + '</u>' + esc(top.title || '소식') : '📬 ▶ 진행이나 Space를 누르면 FM 소식이 여기 떠요') + '</span>'
        + (un > 1 ? '<span class="ycbar-un">안 읽음 ' + un + '</span>' : '') + '<span class="ycbar-op">▾</span>';
      b.classList.add('ycbar-info'); b.classList.toggle('ycbar-hot', !!hot); b.setAttribute('data-ycd', 'unfold'); b.title = '누르면 진행 패널이 열려요';
    } else { b.classList.remove('ycbar-info', 'ycbar-hot'); b.removeAttribute('data-ycd'); b.title = ''; }
    if (b.__h !== html) { b.innerHTML = html; b.__h = html; }
    if (!BD.on) barPlace(b);
  }
  // pill-v1 (jacob 12-06 "알약 … 지금 상태랑 좀 키운 상태 두 개"): bottom-right, small = one line, big = two lines (+ latest news / run progress / why it stopped).
  function drawPill(d, st, final, cur, nx, dd, view, steps, info) {
    var p = document.querySelector('.ycpill');
    if (!p) { p = document.createElement('div'); p.className = 'ycpill'; document.body.appendChild(p); p.addEventListener('click', onDesk, true); }
    var bg = big('pill'), hot = info && !info.arrive, un = F.list.filter(function (i) { return i.unread; }).length;
    var srt = view.length ? view.slice().reverse() : F.list.slice().sort(function (a1, b1) { var x = (a1.date || '') + (a1.time || ''), y = (b1.date || '') + (b1.time || ''); return x < y ? 1 : -1; });
    var btn = S.run ? '<button type="button" class="ycp-pz" data-ycd="pause">⏸ 멈추기</button>'
      : hot && DK.canGo ? '<button type="button" class="ycp-ok" data-ycd="go">확인·계속 <kbd>Space</kbd></button>'
      : '<button type="button" class="ycp-go" data-ycd="step" title="하루 진행 (Space)">▶ <kbd>Space</kbd></button>' + (nx && dd > 0 ? '<button type="button" data-ycd="matchday" title="경기 날까지">⏩</button>' : '');
    var row1 = '<div class="ycp-r1"><b class="ycp-dt">' + mdShort(cur) + ' <small>' + wd(cur) + '</small></b>' + (nx && dd != null ? '<span class="ycp-nx">' + esc(nx.opp) + ' ' + (dd > 0 ? 'D-' + dd : 'D-DAY') + '</span>' : '<span class="ycp-nx"></span>')
      + btn + (!bg && un ? '<span class="ycp-un" title="FM에서 안 읽은 메시지">📬 ' + un + '</span>' : '') + '<button type="button" data-ycd="psize" title="' + (bg ? '작게' : '크게') + '">' + (bg ? '⤡' : '⤢') + '</button><button type="button" data-ycd="unfold" title="진행 패널 열기">▴</button></div>';
    var row2 = '';
    if (bg) {
      if (hot) row2 = '<div class="ycp-r2 ycp-why"><em>⏸ ' + esc(info.k || '멈춤') + '</em><span>' + esc(info.ti || '') + '</span>' + (info.due ? '<u>⏰ ' + esc(info.due) + '</u>' : '') + '</div>';
      else if (S.run) { var tot = st && st.target ? Math.max(1, days(st.start || cur, st.target)) : 1, dn = Math.min(tot, steps); row2 = '<div class="ycp-r2 ycp-run"><span class="ycp-bar">' + Array.apply(null, Array(Math.min(tot, 10))).map(function (_, i) { return '<i class="' + (i < dn ? 'on' : '') + '"></i>'; }).join('') + '</span><em>진행 중 ' + steps + '일</em><span>' + esc((srt[0] || {}).title || '') + '</span></div>'; }
      else row2 = srt.slice(0, 2).map(function (i, n) { return '<div class="ycp-r2"><u>' + esc(i.time || '') + '</u><span>' + (i.unread ? '<i class="ycd-dot"></i>' : '') + esc(i.title || '소식') + '</span>' + (n === 0 && un > 1 ? '<b class="ycp-un">+' + (un - 1) + '</b>' : '') + '</div>'; }).join('') || '<div class="ycp-r2"><span class="ycp-mut">▶ 하루 진행하면 그날 소식이 여기 떠요</span></div>';
    }
    var html = row1 + row2;
    p.className = 'ycpill' + (bg ? ' ycp-big' : '') + (hot ? ' ycp-hot' : '') + (S.run ? ' ycp-running' : '');
    if (p.__h !== html) { p.innerHTML = html; p.__h = html; }
  }
  var BD = { on: false };
  function barPos() { try { return (Y.loadJson(CFG, null) || {}).barPos || null; } catch (e) { return null; } }
  // bar-dodge-v1 (PC 12-06: the strip covered the dashboard's Y코인 chip): at the default place, a button, link or chip under
  // the strip pushes it down below that row (twice at most). A dragged strip stays where the user put it.
  function barDodge(b) {
    for (var n = 0; n < 2; n++) {
      var r = b.getBoundingClientRect(), low = 0;
      if (!r.width) return;
      for (var x = r.left + 8; x < r.right; x += 36) {
        [r.top + 3, r.top + r.height / 2, r.bottom - 3].forEach(function (y) {
          var L = document.elementsFromPoint(x, y) || [];
          for (var i = 0; i < L.length; i++) {
            var e = L[i]; if (b.contains(e) || e === document.body || e === document.documentElement) continue;
            var c = e.closest && e.closest('button, a, input, select, [role=button], [class*=coin], [class*=chip], .pill, .badge');
            if (c && !b.contains(c)) { var cr = c.getBoundingClientRect(); if (cr.height < 120) low = Math.max(low, cr.bottom); }
            break;   // only the topmost element under the strip counts
          }
        });
      }
      if (!low || low <= r.top) return;
      b.style.top = Math.round(low + 6) + 'px';
    }
  }
  function barPlace(b) {
    var ps = barPos(); if (!b) return;
    if (!ps && barTop(b)) return;
    b.classList.remove('ycbar-intop'); topSync();
    if (!ps) { var tb = document.querySelector('.top'), th = tb ? tb.getBoundingClientRect().bottom : 66, sb = document.querySelector('.side, nav.side, #side'), sl = sb ? Math.max(0, sb.getBoundingClientRect().right) : 0; b.style.width = ''; b.style.transform = 'translateX(-50%)'; b.style.bottom = 'auto'; b.style.top = Math.round(th + 10) + 'px'; b.style.left = Math.round(sl + (window.innerWidth - sl) / 2) + 'px'; barDodge(b); return; }   // jacob 12-06: top centre, in the empty strip under the top bar
    var w = b.offsetWidth || 600, h = b.offsetHeight || 44, W = window.innerWidth, H = window.innerHeight;
    b.style.transform = 'none'; b.style.bottom = 'auto';
    b.style.left = Math.max(6, Math.min(W - w - 6, ps.x * W)) + 'px'; b.style.top = Math.max(6, Math.min(H - h - 6, ps.y * H)) + 'px';
  }
  // bar-top-v1 (jacob 12-06 "v6 기준", "가운데 상단 비어있는 곳"): in 야고비 6 the folded bar sits INSIDE the top bar, in the empty
  // space between the club name and the right-hand buttons; the top bar's own ▶ 진행 / ⏩ buttons hide meanwhile (same buttons, no doubles).
  // Too narrow (< 380px free) → falls back to the strip under the top bar. Dragging it out keeps the old free placement.
  function topSync() { var on = !!document.querySelector('.ycbar.ycbar-intop'); if (document.body.classList.contains('ycbar-top') !== on) document.body.classList.toggle('ycbar-top', on); }
  function barTop(b) {
    if (!document.body.classList.contains('v6')) return false;
    var tb = document.querySelector('.top'), br = tb && tb.querySelector('.brand'), st = tb && tb.querySelector('.state'); if (!br || !st) return false;
    var was = document.body.classList.contains('ycbar-top'); document.body.classList.add('ycbar-top');   // measure with the top-bar buttons hidden
    var T = tb.getBoundingClientRect(), L = br.getBoundingClientRect().right + 16, Rr = st.getBoundingClientRect().left - 16, gap = Rr - L;
    if (gap < 380) { if (!was) document.body.classList.remove('ycbar-top'); return false; }
    b.classList.add('ycbar-intop'); var w = Math.min(gap, 720); b.style.width = w + 'px'; b.style.transform = 'none'; b.style.bottom = 'auto';
    b.style.left = Math.round(L + (gap - w) / 2) + 'px'; b.style.top = Math.round(T.top + (T.height - (b.offsetHeight || 40)) / 2) + 'px';
    topSync(); return true;
  }
  function barReset() { var c = Y.loadJson(CFG, null) || {}; delete c.barPos; delete c.pos; Y.saveJson(CFG, c); var b = document.querySelector('.ycbar'); if (b) barPlace(b); var p = document.querySelector('.ycd'); if (p) place(p); }
  function barDrag(b) {
    var s = null;
    b.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || e.target.closest('button')) return;
      var r = b.getBoundingClientRect(); s = { x: e.clientX, y: e.clientY, l: r.left, t: r.top, id: e.pointerId, moved: false };
    });
    window.addEventListener('pointermove', function (e) {
      if (!s || e.pointerId !== s.id) return;
      var dx = e.clientX - s.x, dy = e.clientY - s.y; if (!s.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!s.moved) { s.moved = true; BD.on = true; b.classList.add('ycbar-drag'); try { b.setPointerCapture(s.id); } catch (er) { } }
      var W = window.innerWidth, H = window.innerHeight, w = b.offsetWidth, h = b.offsetHeight;
      b.style.transform = 'none'; b.style.bottom = 'auto';
      b.style.left = Math.max(6, Math.min(W - w - 6, s.l + dx)) + 'px'; b.style.top = Math.max(6, Math.min(H - h - 6, s.t + dy)) + 'px';
    });
    window.addEventListener('pointerup', function (e) {
      if (!s || e.pointerId !== s.id) return;
      if (s.moved) { var r = b.getBoundingClientRect(), c = Y.loadJson(CFG, null) || {}; c.barPos = { x: +(r.left / window.innerWidth).toFixed(4), y: +(r.top / window.innerHeight).toFixed(4) }; Y.saveJson(CFG, c); P.justDragged = Date.now(); b.classList.remove('ycbar-drag'); }
      BD.on = false; s = null;
    });
    b.addEventListener('dblclick', function (e) { if (e.target.closest('.ycbar-grip')) barReset(); });
    window.addEventListener('resize', function () { var x = document.querySelector('.ycbar'); if (x) barPlace(x); });
  }
  function onDeskChange(e) {
    var k = e.target && e.target.getAttribute && e.target.getAttribute('data-ycdr'); if (!k) return;
    var c = Y.loadJson(CFG, null) || {}, r = rules(); r[k] = e.target.checked ? 1 : 0; c.rules = r; c.lvl = 'own';
    var same = ['all', 'mid', 'fast'].filter(function (l) { return RULES.every(function (x) { return !!LV[l][x[0]] === !!r[x[0]]; }); })[0]; if (same) c.lvl = same;
    Y.saveJson(CFG, c); deskRedraw();
  }
  function deskRedraw() { var el = document.querySelector('.ycd'); if (el) el.__h = null; desk(null, DK.fin); }
  function onDesk(e) {
    if (P.justDragged && Date.now() - P.justDragged < 300) { e.stopPropagation(); e.preventDefault(); return; }
    var lv = e.target.closest('[data-ycdl]'); if (lv) { var c = Y.loadJson(CFG, null) || {}; c.lvl = lv.getAttribute('data-ycdl'); delete c.quiet; Y.saveJson(CFG, c); try { Y.toast('⏸', '멈춤: ' + LVN[c.lvl][0], LVN[c.lvl][1]); } catch (er) { } deskRedraw(); return; }
    var fb = e.target.closest('[data-ycdi]'); if (fb) { fmOpen({ id: fb.getAttribute('data-ycdi') }, false); return; }
    var row = e.target.closest('[data-ycdx]'); if (row) { var kx = row.getAttribute('data-ycdx'); DK.open = DK.open === kx ? null : kx; deskRedraw(); return; }
    var sh = e.target.closest('[data-ycshape]'); if (sh) { var v = sh.getAttribute('data-ycshape'), keep = DK.fin; setDock(v); DK.fin = keep; if (v !== 'desk' && keep && DK.st && stopInfo(DK.st) && !stopInfo(DK.st).arrive) DK.fin = keep; deskRedraw(); try { Y.toast('📅', '진행 모양: ' + ({ bar: '띠', desk: '패널', pill: '알약' })[v], v === 'desk' ? '언제든 머리줄에서 바꿔요' : '띠·알약을 누르면 패널이 열려요'); } catch (er) { } return; }
    var b = e.target.closest('[data-ycd]'); if (!b) return;
    var k = b.getAttribute('data-ycd'), o = DK.fin && DK.st ? stopInfo(DK.st) : null;
    if (k === 'step' || k === 'matchday' || k === 'eve') { DK.fin = false; DK.force = false; if (k !== 'step') setTarget(k); go(k); return; }
    if (k === 'pause') { b.disabled = true; b.textContent = '멈추는 중…'; post('stop'); return; }
    if (k === 'go') { var m = DK.goMode; DK.fin = false; DK.force = false; if (m) go(m, false); return; }
    if (k === 'fold') { setDock('bar'); deskRedraw(); return; }
    if (k === 'unfold') { if (stripMode() || dock() === 'pill') { DK.force = true; } else setDock('desk'); deskRedraw(); return; }
    if (k === 'size') { setBig('desk', !big('desk')); var e0 = document.querySelector('.ycd'); if (e0) e0.remove(); deskRedraw(); return; }
    if (k === 'psize') { setBig('pill', !big('pill')); var p0 = document.querySelector('.ycpill'); if (p0) p0.__h = null; deskRedraw(); return; }
    if (k === 'close' && DK.force && dock() !== 'desk' && dock() !== 'off') { DK.force = false; DK.fin = false; deskRedraw(); return; }
    if (k === 'close') { setDock('off'); DK.fin = false; deskRedraw(); try { Y.toast('📅', '진행 데스크를 닫았어요', '위쪽 ▶ 진행이나 Space를 누르면 다시 열려요'); } catch (er) { } return; }
    if (k === 'ack') { DK.fin = false; DK.force = false; DK.si = 0; deskRedraw(); return; }
    if (k === 'rules') { DK.rulesOpen = !DK.rulesOpen; deskRedraw(); return; }
    if (k === 'more') { DK.more = !DK.more; deskRedraw(); return; }
    if (k === 'prev' || k === 'nextc') { DK.si = Math.max(0, DK.si + (k === 'prev' ? -1 : 1)); if (o && o.n) DK.si = Math.min(o.n - 1, DK.si); deskRedraw(); return; }
    if (k === 'squad') { try { Y.navGo('squad'); } catch (er) { } return; }
    if (k === 'inbox') { try { Y.navGo('inbox'); } catch (er) { } return; }
    if (k === 'fmfront') { fmFront(); return; }
    if (k === 'fm') { b.disabled = true; var t0 = b.innerHTML; b.textContent = 'FM 여는 중…'; fmOpen(o && o.item && o.item.id ? o.item : null, !!(o && o.task)).then(function () { setTimeout(function () { b.disabled = false; b.innerHTML = t0; }, 1500); }); return; }
  }
  // Drag anywhere (header or the folded pill); the spot is remembered and kept on screen.
  function ppos() { try { return (Y.loadJson(CFG, null) || {}).pos || null; } catch (e) { return null; } }
  function place(p) {
    var ps = ppos(); if (!p) return;
    if (!ps) { p.style.left = ''; p.style.top = ''; p.style.right = ''; return; }
    var w = p.offsetWidth || 336, h = p.offsetHeight || 40, W = window.innerWidth, H = window.innerHeight;
    var x = Math.max(8, Math.min(W - w - 8, ps.x)), y = Math.max(8, Math.min(H - Math.min(h, 120) - 8, ps.y));
    p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.right = 'auto';
  }
  function drag(p) {
    var st = null;
    p.addEventListener('pointerdown', function (e) {
      if (e.button !== 0) return;
      var t = e.target, onPill = t.closest('.yp-pb'), onHead = t.closest('.yp-ph');
      if (!onPill && (!onHead || t.closest('button'))) return;
      var r = p.getBoundingClientRect();
      st = { x: e.clientX, y: e.clientY, l: r.left, t: r.top, moved: false, id: e.pointerId };
    });
    window.addEventListener('pointermove', function (e) {
      if (!st || e.pointerId !== st.id) return;
      var dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
      if (!st.moved) { st.moved = true; P.dragging = true; p.classList.add('yp-drag'); try { p.setPointerCapture(st.id); } catch (er) { } }
      var W = window.innerWidth, H = window.innerHeight, w = p.offsetWidth, h = p.offsetHeight;
      var x = Math.max(8, Math.min(W - w - 8, st.l + dx)), y = Math.max(8, Math.min(H - Math.min(h, 120) - 8, st.t + dy));
      p.style.left = x + 'px'; p.style.top = y + 'px'; p.style.right = 'auto';
    });
    window.addEventListener('pointerup', function (e) {
      if (!st || e.pointerId !== st.id) return;
      if (st.moved) {
        var r = p.getBoundingClientRect(), c = Y.loadJson(CFG, null) || {}; c.pos = { x: Math.round(r.left), y: Math.round(r.top) }; Y.saveJson(CFG, c);
        P.justDragged = Date.now(); P.dragging = false; p.classList.remove('yp-drag');
      }
      st = null;
    });
    p.addEventListener('dblclick', function (e) { if (!e.target.closest('.yp-ph') || e.target.closest('button')) return; var c = Y.loadJson(CFG, null) || {}; delete c.pos; Y.saveJson(CFG, c); place(p); }); // back to the corner
    window.addEventListener('resize', function () { place(p); });
  }
  // ── Space = one step (FM's own key), outside a live match; on a stop card it means "확인, 계속" ──
  function spaceOk() {
    var d = S.d; if (!d || !d.club || liveNow(d) || wonly()) return false; // in a match Space is FM's play/pause (mod-subs)
    return !document.querySelector('.cc-ov, .modal, .ov-modal, dialog[open], .ns-ov');
  }
  function spaceGo() {
    if (S.run) { post('stop'); return; }
    if (DK.fin && DK.canGo && DK.goMode) { var m = DK.goMode; DK.fin = false; DK.force = false; go(m, false); return; }
    DK.fin = false; DK.force = false; go('step');
  }
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' && e.key !== ' ') return;
    var t = e.target, tag = t && t.tagName;
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || (t && t.isContentEditable)) return;
    if (!spaceOk()) return;
    e.preventDefault();
    spaceGo();
  });
  // run-layer-v1: while 야고비 is a layer over FM the keyboard is FM's, so the window hands Space over itself (only while
  // the mouse is over 야고비). Same checks and the same step as the key above.
  window.yWinKey = function (k) {
    if (k !== 'space') return;
    var a = document.activeElement, tag = a && a.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable) || !spaceOk()) return;
    spaceGo();
  };

  // ── options: 기자회견 맡기기 (off by default) · 출전 시간 확인 — in the ⏩ menu and in ⚙️ 설정 ──
  // v5.19.0: 기자회견 맡기기 is not built yet (waits for a recording of FM's own event), so it is hidden and always off.
  var OPTS = [
    // ['pc', '🎤', '기자회견은 수석코치에게 맡기기', '자동 진행 중 기자회견이 오면 멈추지 않고 FM의 "수석코치 보내기"처럼 맡기고 계속 가요 · 기본은 꺼짐'],
    ['watch', '👀', 'FM 자동 진행 지켜보기', 'FM에서 직접 진행할 때 날짜와 새 메시지를 야고비에 보여줘요 · 보기만 하고 FM에는 아무것도 보내지 않아요'],
    ['auto', '📅', '멈추면 진행 패널 자동으로 열기', '띠나 알약으로 둬도 우려 · 기한 같은 일로 멈추면 패널이 저절로 열려요 · 확인하고 Space를 누르면 원래 모양으로 돌아가요'],
    ['wait', '⏸', 'FM이 기다릴 때 알려주기', '야고비를 보는 동안 FM이 "계속"을 1분 넘게 기다리면 아래에 작게 알려줘요'],   // fmwait-v1
    ['pt', '⏱', '경기 전 출전 시간 확인', '경기 전날·당일에 도착하면, 이번에 빠지면 출전 시간 불만으로 번질 선수를 알려줘요']
  ];
  function optRows(kind) {
    var c = cfg();
    return OPTS.filter(function (o) { return (!wonly() || o[0] === 'watch' || o[0] === 'wait') && !(WATCH_HIDE && o[0] === 'watch'); }).map(function (o) {
      return kind === 'ns' || kind === 'st'
        ? '<label class="ns-row' + (kind === 'st' ? ' st-tog" title="' + esc(o[3]) + '" data-sttxt="' + esc((o[2] + ' ' + o[3]).toLowerCase()) : '') + '"><span class="ns-ic">' + o[1] + '</span><span><b>' + o[2] + '</b><small>' + o[3] + '</small>' + (kind === 'st' && o[0] === 'wait' ? '<i class="st-ex">예) \'FM이 기다려요 · 기자회견 · 2분째\'</i>' : '') + '</span><input type="checkbox" data-ycopt="' + o[0] + '"' + (c[o[0]] ? ' checked' : '') + '><i class="ns-sw"></i></label>'
        : '<label class="yct-opt"><span class="yct-oi">' + o[1] + '</span><span class="yct-ot"><b>' + o[2] + '</b><small>' + o[3] + '</small></span><input type="checkbox" data-ycopt="' + o[0] + '"' + (c[o[0]] ? ' checked' : '') + '><i class="yct-sw"></i></label>';
    }).join('');
  }
  function onOpt(ev) {
    var k = ev.target && ev.target.getAttribute && ev.target.getAttribute('data-ycopt'); if (!k) return;
    ev.stopPropagation(); setOpt(k, !!ev.target.checked);
    try { var o9 = OPTS.filter(function (o) { return o[0] === k; })[0]; Y.toast(o9 ? o9[1] : '⏱', o9 ? o9[2] : '진행', ev.target.checked ? (k === 'pc' ? '켰어요 · 자동 진행 중 기자회견은 수석코치가 가요' : '켰어요') : '껐어요'); } catch (e) { }
  }
  function syncOpts() {
    var c = cfg();
    [].forEach.call(document.querySelectorAll('[data-ycopt]'), function (i) { i.checked = !!c[i.getAttribute('data-ycopt')]; });
    drawCtl();
  }
  // ⚙️ 설정: a "자동 진행" section is added to the settings window whenever it opens.
  function settingsHook() {
    var add = function (ov) {
      if (!ov || ov.querySelector('.ycs-sec') || ov.classList.contains('dg-ov')) return;
      // v5.19 설정 hub: its own ▶ 진행 section has a slot; the switches go in as tiles and the hub recounts.
      var slot = ov.querySelector('.st-cont-slot');
      if (slot) { slot.classList.add('ycs-sec'); slot.innerHTML = optRows('st') + (wonly() ? '' : '<button type="button" class="ns-row st-tog ycs-reset" data-sttxt="진행 띠 데스크 위치 처음으로"><span class="ns-ic">↺</span><span><b>진행 띠·데스크 위치 처음으로</b><small>옮겨 둔 진행 띠와 진행 데스크를 처음 자리로 돌려요</small></span></button>'); slot.addEventListener('click', function (ev) { if (ev.target.closest('.ycs-reset')) { barReset(); try { Y.toast('↺', '진행 띠', '처음 자리로 돌렸어요'); } catch (er) { } } }); if (wonly()) { var sh = ov.querySelector('#st-cont .st-sh'); if (sh) { var h3 = sh.querySelector('h3'), sm = sh.querySelector('small'); if (h3) h3.textContent = '👀 FM 진행'; if (sm) sm.textContent = 'FM에서 직접 진행할 때 날짜 · 멈춤 · 새 메시지를 보여줘요'; } } slot.addEventListener('change', function (ev) { onOpt(ev); if (ov.__stRefresh) ov.__stRefresh(); }); if (ov.__stRefresh) ov.__stRefresh(); return; }
      var box = ov.querySelector('.ns-box'); if (!box) return;
      var h = [].filter.call(box.querySelectorAll('h3'), function (x) { return /선수 정보/.test(x.textContent); })[0] || box.querySelector('.ns-tip');
      var sec = document.createElement('div'); sec.className = 'ycs-sec';
      sec.innerHTML = (wonly() ? '<h3>FM 진행 <small class="ns-fh">FM에서 직접 진행할 때</small></h3>' : '<h3>자동 진행 <small class="ns-fh">⏩ 경기 날까지 · 🌙 경기 전날까지</small></h3>') + optRows('ns');
      if (h) box.insertBefore(sec, h); else box.appendChild(sec);
      sec.addEventListener('change', onOpt);
    };
    add(document.querySelector('.ns-ov'));
    try { new MutationObserver(function (ms) { ms.forEach(function (m) { [].forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1 && n.classList.contains('ns-ov')) add(n); }); }); }).observe(document.body, { childList: true }); } catch (e) { }
  }

  // ── 출전 시간: who would turn a playing-time worry into a complaint if left out of this match ──
  // FM's own words (PlayingTimeHappinessLongText) decide; the level number only orders them.
  var PT_BAD = /불만|불행|화가|실망|분노|참지/, PT_WARN = /우려|걱정|더 (많|자주)|부족|원하|기대에|못 미|아쉬|줄어/;
  var PT_ROLE = /핵심|주전|중요|정기|레귤러|로테이션|스타/;
  function ptRisk(list) {
    return (list || []).map(function (p) {
      var t = p.text || '', l = parseInt(p.lvl, 10), k = PT_BAD.test(t) ? 2 : PT_WARN.test(t) ? 1 : !t && !isNaN(l) && l < 0 ? 1 : 0;
      if (k && +p.promises > 0) k = 2;
      return { p: p, k: k, l: isNaN(l) ? 0 : l, role: PT_ROLE.test(p.agreed || '') };
    }).filter(function (x) { return x.k > 0 && (x.role || x.k === 2); }).sort(function (a, b) { return b.k - a.k || a.l - b.l; });
  }
  function ptSection(st, nx) {
    if (!cfg().pt || !st.playtime || !st.playtime.length) return '';
    if (nx && (window.YG && YG.isFriendlyComp ? YG.isFriendlyComp(nx.comp || nx.competition) : /친선|friendl/i.test(nx.comp || nx.competition || ''))) return '';
    var r = ptRisk(st.playtime), rows = r.slice(0, 4).map(function (x) {
      var p = x.p;
      return '<div class="yp-pr' + (x.k === 2 ? ' yp-pr2' : '') + '"><b>' + esc(p.name) + '</b>' + (p.agreed ? '<span class="yp-pa">' + esc(p.agreed) + '</span>' : '') + (+p.promises > 0 ? '<span class="yp-pa yp-pp">약속 ' + esc(p.promises) + '</span>' : '')
        + '<small>' + esc((p.text || '출전 시간에 아쉬움이 있어요').replace(/\s+/g, ' ')) + '</small></div>';
    }).join('');
    if (!r.length) return '<div class="yp-pt yp-pt0"><span>⏱ 출전 시간</span> 걱정할 선수는 없어요 <small>' + st.playtime.length + '명 확인</small></div>';
    return '<div class="yp-pt"><div class="yp-ph2"><span>⏱ 출전 시간 주의 <b>' + r.length + '</b>명</span><small>이번에도 빠지면 불만이 될 수 있어요</small></div>' + rows
      + (r.length > 4 ? '<div class="yp-pm">+ ' + (r.length - 4) + '명 더</div>' : '') + '<div class="yp-ptip">명단에 넣거나 교체로라도 뛰게 해 주세요.</div></div>';
  }

  // ── 👀 watching FM's own continue (read only) ──
  // When the manager runs FM's own continue (or its auto-continue) with 야고비 on top: today's date, whether FM is
  // working or waiting, and the messages that come in. Nothing is sent to FM; the inbox is read only after a day has
  // moved and FM is not busy, at most every 8 s, so the reading never competes with FM's own day.
  var WT = { date: null, start: null, days: 0, moveAt: 0, seen: null, items: [], fm: null, fmAt: 0, ibAt: 0, ibWant: false, shown: false, closedAt: 0, idleAt: 0 };
  function dateSync(d, now) {
    var busy = WT.fm && WT.fm.processing;
    try { var fd = WT.fm && WT.fm.date && String(WT.fm.date).slice(0, 10), dd0 = d.gameDate && String(d.gameDate).slice(0, 10); if (fd && dd0 && /^\d{4}-\d\d-\d\d$/.test(fd)) { try { var Ys = Y.state; if (Ys && (Ys.fmDate !== fd || now - (Ys.fmDateAt || 0) > 30000)) { Ys.fmDate = fd; Ys.fmDateAt = now; var ge = document.getElementById('gameDate'), p3 = fd.split('-'), tx = p3[0] + '.' + (+p3[1]) + '.' + (+p3[2]); if (ge && fd > dd0 && ge.textContent !== tx) { ge.textContent = tx; ge.hidden = false; drawCtl(); try { if (Y.rerender) Y.rerender(); } catch (e4) { } } } } catch (e3) { } } /* date-sync-v2: top bar + D-chip follow FM at once */
      if (!busy && !S.run && !liveNow(d) && fd && dd0 && (days(dd0, fd) || 0) >= 1 && now - (WT.rfAt || 0) > 20000) { WT.rfAt = now; fetch('/api/refresh', { method: 'POST', cache: 'no-store' }).catch(function () { }); try { if (Y.state) Y.state.seenVersion = 0; } catch (e2) { } }   /* PC p154: a read FM had already published sat unseen until F5: take the newest on the next poll too */ } catch (e) { }
  }
  // pol-home-v2 (Fable 12-07 '알림 알약이 탭 줄 위에 떠 있어요'): the folded watch pill at its default place (top right) sits over the
  //   end of 6's tab row and hid the room's ? button. body.ycw-dock tells v6-base.css to keep that space free; a pill the user dragged keeps its place.
  function dockMark() { var p = document.querySelector('.ycw'), on = !!(p && p.classList.contains('yp-pill') && !ppos()); if (document.body.classList.contains('ycw-dock') !== on) document.body.classList.toggle('ycw-dock', on); }
  function watchTick() {
    var d = S.d, el = document.querySelector('.ycw');
    if (!d || !d.club || S.run || !cfg().watch || liveNow(d) || document.querySelector('.ycd, .ycbar, .ycpill')) { if (el) el.remove(); WT.shown = false; WT.date = d && d.gameDate || WT.date;
      // date-sync-v3 (블랙번 7/13: top bar stayed on 7/11 while FM said 7/13): FM's date is still read, slowly, with the watch strip off
      // or while 야고비 runs its own continue, so the top bar never needs the strip to follow FM.
      try { var n3 = Date.now(); if (d && d.club && !liveNow(d) && !document.hidden && n3 - WT.fmAt > 8000) { WT.fmAt = n3; fetch('/api/continue/fm', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.known) { j.at = Date.now(); WT.fm = j; dateSync(S.d, Date.now()); } else WT.fmNo = Date.now(); }).catch(function () { WT.fmNo = Date.now(); }); } } catch (e) { }
      return; }
    // FM's own date when the mod reports it (the dashboard's data can lag a day or two while FM runs on its own).
    var now = Date.now(), g = (WT.fm && WT.fm.date) || d.gameDate;
    if (WT.fm && WT.fm.date && !WT.fmSeen) { WT.fmSeen = true; if (!WT.shown) WT.date = WT.fm.date; } // switching source is not a day moved
    if (!WT.seen && !WT.seeding) { WT.seeding = true; watchInbox(); } // what is already in the inbox is not news
    if (g && WT.date && g !== WT.date && (days(WT.date, g) || 0) > 0) {
      if (!WT.shown) { WT.start = WT.date; WT.days = 0; WT.items = []; }
      WT.days += days(WT.date, g) || 1; WT.moveAt = now; WT.ibWant = true;
      if (now - WT.closedAt > 15000) WT.shown = true;
    }
    if (g) WT.date = g;
    // FM's own state, cheap: one read of its continue module per ask.
    // fm-one-read-v1 (queue D2: /api/continue/fm 17번/분 while nothing is shown): the answer has no time of its own, so the ⏸ strip never saw
    //   this read as fresh and asked again every 5 s. Each answer is stamped here and shared; a minimised window asks every 20 s.
    if (now - WT.fmAt > (WT.shown ? 2500 : document.hidden ? 20000 : 6000)) {
      WT.fmAt = now;
      fetch('/api/continue/fm', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (!j || !j.known) { WT.fmNo = Date.now(); return; } j.at = Date.now(); WT.fm = j; FMT.soft = !!j.soft; FMT.forced = !!j.forced;   // fm-no-read-v1: an answer of 'FM not known' is shared too, see the ⏸ strip's read
        if (j.processing && !WT.shown && now - WT.closedAt > 15000 && (FMT.soft || FMT.forced || WT.moveAt)) { WT.shown = true; WT.start = WT.start || WT.date; }
      }).catch(function () { WT.fmNo = Date.now(); });
    }
    var busy = WT.fm && WT.fm.processing;
    // date-sync-v1 (idle QA 12-04: top bar 10.20 while FM and this panel said 10/23): FM moved on but the dashboard's own read did not.
    // Once FM is not busy, ask for one read (at most every 60 s), so the dates, the 이적 장부 and the D-DAY lines catch up.
    dateSync(d, now);
    if (WT.shown && WT.ibWant && !busy && !liveNow(d) && now - WT.ibAt > 8000) { WT.ibAt = now; WT.ibWant = false; watchInbox(); }
    // Quiet for 3 minutes and FM not working: it goes away by itself.
    var waits = WT.fm && WT.fm.state && !/^(CanContinue|Processing|Waiting|Saving)$/.test(WT.fm.state);
    if (WT.shown && !busy && !waits && WT.moveAt && now - WT.moveAt > 180000) { WT.shown = false; }
    if (!WT.shown) { if (el) el.remove(); WT.autoMin = WT.keepOpen = false; WT.foldKey = null; return; }   // qa522-v1
    watchDraw();
  }
  function watchInbox() {
    var take = function (j) {
      if (!j || !j.items) return; try { if (Y.xferLearn) Y.xferLearn(j); } catch (e) { } // xfer-dl-v1
      var first = !WT.seen; if (first) WT.seen = {}; WT.seeding = false;
      // wt-press-v1 (㊸: 'Johnson, 의욕에 대한 불안감을 일축' — a press story where he brushes it off — came up as '선수 우려'): a title that
      // says the worry was dismissed or denied is 언론 news, nothing to answer
      j.items.forEach(function (i) { if (i && !i.respond && /선수 (우려|불만|실망)/.test(i.why || '') && /일축|부인|반박|해명|dismiss|denies|deny|brush/i.test(i.title || '')) { i.why = '언론'; i.stop = false; } });
      j.items.forEach(function (i) { var k = i.id || i.title; if (!k || WT.seen[k]) return; WT.seen[k] = 1; if (!first && !i.read) WT.items.push(i); });
      // wt-read-v1 (블랙번 8/7 ㊸: '확인할 메시지 49' while FM showed 0 unread): a message read in FM since leaves the 확인 count
      try { var rd = {}; j.items.forEach(function (i) { if (i && i.read) rd[i.id || i.title] = 1; }); WT.items = WT.items.filter(function (i) { return !rd[i.id || i.title]; }); } catch (e) { }
      watchDraw();
    };
    // The first answer is the last read; ask again a moment later for the one FM just finished.
    fetch('/api/inbox', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      take(j); setTimeout(function () { fetch('/api/inbox', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(take).catch(function () { }); }, 3000);
    }).catch(function () { });
  }
  // pop-under-v1 (PC 12-06: '2027년 1월 정리' opened UNDER the panel): while one of 야고비's own full-screen popups is up,
  // the desk, strip and pill drop below it (popup rule: no overlaps); they come back when it closes.
  var lowL = {}; function lowList(c) { return lowL[c] || (lowL[c] = document.getElementsByClassName(c)); } function lowHas(c) { return lowList(c).length > 0; }
  function lowTick() {
    var on = lowHas('tw-ov') || lowHas('rw-ov') || lowHas('wn-ov') || lowHas('packpop'); if (!on) { var ce = lowList('celebrate'); for (var ci = 0; ci < ce.length && !on; ci++) on = !ce[ci].classList.contains('out'); }   // pop-live-v1: live class lists, same test as '.tw-ov, .rw-ov, .wn-ov, .packpop, .celebrate:not(.out)'
    if (document.body.classList.contains('yc-low') !== on) document.body.classList.toggle('yc-low', on);
  }
  // ── fmwait-v1 (FM코리아 12-05: "야고비 안에서 노느라 스페이스바를 안 누르니까 진행이 잘 안 됨") ──
  // While the manager reads 야고비, FM sits on its "계속" button and the days do not move. After a minute of that (야고비
  // in front, FM not working, same date) a slim line under the top bar says so, in plain words: press Space in FM.
  // Read only: nothing is sent to FM. The button only puts the FM window in front (the same as the half-time checklist's
  // "FM으로"); the Space press stays the manager's own. ✕ hides it for 20 minutes; 설정 › FM 진행 turns it off.
  var FW = { since: 0, date: null, st: null, snooze: 0, fm: null, at: 0, key: '' };
  var FW_ASK = /^(NeedAction|NeedHumanManager|NeedHumanManagerAndSaving|PressConference|TeamTalk|FullTimeTeamTalk|TunnelInterview|SubmitTeam|TeamNews|Tactics)$/;
  var FW_WHAT = { PressConference: '기자회견', TeamTalk: '팀 토크', FullTimeTeamTalk: '팀 토크', TunnelInterview: '인터뷰', SubmitTeam: '선발 명단', TeamNews: '선발 명단', Tactics: '선발 명단' };
  var FW_MINI = /[?&](mini|overlay)=1/.test(location.search);
  // fw-desk-v1: with the 진행 desk/strip/pill on screen, Space in 야고비 itself moves FM on and stops are shown there → no second strip.
  // winui-v1 ①: with the new window program (win-v2) FM's state goes to the one chip in the top bar (mod-winui: 기다림 · 진행 가능 ·
  // 처리 중) and the strip at the bottom is not drawn; an older Yagobi.exe or a browser keeps the strip.
  function fwFeed(o) {
    var k = o ? o.kind + '|' + (o.what || '') + '|' + (o.min || '') : ''; if (k === FW.uiKey) return; FW.uiKey = k;
    if (Y.winUi) { Y.winUi.fm(o); return; }
    if (o && Y.loadMod) Y.loadMod('winui', function () { FW.uiKey = null; });
  }
  function fwTick() {
    var d = S.d, now = Date.now(), v2 = !FW_MINI && !Y.winSwHide && !!(Y.win && Y.win.v2 && Y.win.v2()),   // shelf-v1 (jacob 12-07): with the window switch shelved the ⏸ strip is back, no chip
        layered = v2 && Y.win.layered();
    var hasDesk = !wonly() && !!document.querySelector('.ycd, .ycbar, .ycpill');
    if (FW_MINI || !d || !d.club || liveNow(d) || document.hidden || !(document.hasFocus() || layered)) { FW.since = 0; fwDraw(null); fwFeed(null); return; }
    var strip = !v2 && cfg().wait && !S.run && !hasDesk && now >= FW.snooze;
    if (!v2 && !strip) { FW.since = 0; fwDraw(null); return; }
    // FM's state: the 👀 panel's read when it is fresh, otherwise one small read of our own every 5 s.
    var fm = WT.fm && FW.fm ? ((WT.fm.at || 0) >= (FW.fm.at || 0) ? WT.fm : FW.fm) : (WT.fm || FW.fm);
    // fm-no-read-v1 (queue D3): with FM closed or at its menu the 👀 read comes back 'not known', so this one asked again every 5 s on top of it (17 a minute for nothing). A fresh 'not known' counts as an answer.
    if ((!fm || now - (fm.at || 0) > 9500) && now - FW.at > 5000 && now - (WT.fmNo || 0) > 9500) {
      FW.at = now;
      fetch('/api/continue/fm', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.known) { if (!j.at) j.at = Date.now(); FW.fm = j; } }).catch(function () { });
    }
    var busy = !!S.run || !!(fm && fm.known && fm.processing && now - (fm.at || 0) < 12000);
    var st = fm && fm.known && !fm.processing ? String(fm.state || '') : '', kind = st === 'CanContinue' ? 'go' : FW_ASK.test(st) ? 'ask' : null;
    if (!kind || !fm.date) { FW.since = 0; fwDraw(null); fwFeed(v2 && busy ? { kind: 'busy' } : null); return; }
    if (fm.date !== FW.date || st !== FW.st || !FW.since) { FW.date = fm.date; FW.st = st; FW.since = now; }
    var wait = now - FW.since;
    if (v2) {
      var min = Math.max(1, Math.floor(wait / 60000));
      fwDraw(null);
      fwFeed(busy ? { kind: 'busy' } : kind === 'go' && hasDesk ? { kind: 'ready' } : !cfg().wait ? null : kind === 'ask' ? { kind: 'ask', what: FW_WHAT[st] || '' } : wait >= 60000 ? { kind: 'go', min: min } : null);
      return;
    }
    fwDraw(wait >= 60000 ? kind : null, wait, st);
  }
  function fwDraw(kind, ms, st) {
    var el = document.getElementById('yfw');
    // fm-chip-v1 (UI redo 공통 틀): under 6 FM's wait goes to the top bar's one status chip (app.js setLive) instead of this line
    try { var w0 = kind ? { kind: kind, what: FW_WHAT[st] || '', min: Math.max(1, Math.floor(ms / 60000)) } : null, o0 = Y.fmWaitNow || null; Y.fmWaitNow = w0;
      if (JSON.stringify(o0) !== JSON.stringify(w0) && Y.liveRepaint) Y.liveRepaint();
      if (kind && document.body.classList.contains('v6')) { if (el) el.remove(); FW.key = ''; return; } } catch (e) { }
    if (!kind) { if (el) el.remove(); FW.key = ''; return; }
    var min = Math.max(1, Math.floor(ms / 60000)), key = kind + st + min;
    if (el && FW.key === key) return;
    FW.key = key;
    if (!el) {
      el = document.createElement('div'); el.id = 'yfw'; el.className = 'yfw'; el.setAttribute('role', 'status');
      var top = document.querySelector('header.top');
      if (top && top.parentNode) top.parentNode.insertBefore(el, top.nextSibling); else document.body.insertBefore(el, document.body.firstChild);
      el.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('[data-yfw]'); if (!b) return;
        if (b.getAttribute('data-yfw') === 'fm') { try { if (window.YG && window.YG.fmFront) window.YG.fmFront(); else window.chrome.webview.postMessage('pop:fm'); } catch (e2) { } FW.since = 0; }
        else FW.snooze = Date.now() + 20 * 60000;
        fwDraw(null);
      });
    }
    var canFront = !!(window.chrome && window.chrome.webview);   // Yagobi.exe only ("pop:fm" = the same FM-to-front as mod-pitch's)
    var what = FW_WHAT[st];
    el.className = 'yfw' + (kind === 'ask' ? ' yfw-ask' : '');
    el.innerHTML = '<span class="yfw-ic">' + (kind === 'go' ? '⏸' : '✋') + '</span><span class="yfw-tx"><b>'
      + (kind === 'go' ? 'FM이 기다리고 있어요' : 'FM에서 정할 게 있어요') + '</b><small>'
      + (kind === 'go'
        ? min + '분째 날짜가 그대로예요 · FM 창에서 <kbd>스페이스바</kbd>(또는 오른쪽 위 <em>계속</em>)를 눌러야 다음 날로 넘어가요'
        : 'FM이 ' + (what ? esc(jos(what, '을', '를')) : '감독의 답') + ' 기다리며 멈춰 있어요 · FM 창에서 처리하면 다시 진행돼요')
      + '</small></span>'
      + (canFront ? '<button type="button" class="yfw-go" data-yfw="fm">🎮 FM 창으로 가기</button>' : '')
      + '<button type="button" class="yfw-x" data-yfw="x" title="20분 동안 숨겨요 · 아예 끄려면 ⚙️ 설정 › FM 진행" aria-label="20분 동안 숨기기">✕</button>';
  }
  // qa522-v1: why FM stopped on 선발 명단: injured men in the XI (or injured regulars when no XI is known) + 1-2 fit replacements.
  function lineupWhy(d) {
    if (!d || !d.squad) return '';
    var inj = {}, by = {}, sq = d.squad, ln = Y.lastName || function (n) { return String(n || '').split(' ').slice(-1)[0]; };
    (d.injuries || []).forEach(function (i) { if (i && i.player) inj[i.player] = i; }); sq.forEach(function (p) { by[p.name] = p; });
    var hurt = function (p) { return p && (p.injured || inj[p.name]); }, now = window.YG.xiNow(d), xi = (now.xiSrc === 'fm' ? now.lineup : []).map(function (x) { return by[x.name] || { name: x.name, pos: x.pos }; });
    var bad = xi.length === 11 ? xi.filter(hurt) : sq.filter(function (p) { return hurt(p) && (+p.starts || 0) >= 3; }); if (!bad.length) return '';
    var inXi = {}; xi.forEach(function (p) { inXi[p.name] = 1; });
    return '부상 선수: ' + bad.slice(0, 3).map(function (p) { var i = inj[p.name], alt = sq.filter(function (q) { return q !== p && q.pos === p.pos && !hurt(q) && !inXi[q.name]; }).sort(function (a, b) { return (b.rating || 0) - (a.rating || 0); }).slice(0, 2).map(function (q) { return ln(q.name); });
      return ln(p.name) + (i && i.days != null ? (i.days > 0 ? '(' + i.days + '일)' : '(복귀 임박)') : '') + (alt.length ? ' → ' + alt.join('/') : ''); }).join(', ') + '. 명단에서 빼고 계속을 눌러 주세요.';
  }
  // qa522-v1: the panel folds itself to the pill after a while (or on scroll), so it doesn't sit over the right column.
  function wtFold(stopFor, hot) {
    var now = Date.now(), k = (stopFor ? 's' : '') + hot.length;
    if (WT.foldKey !== k) { WT.foldKey = k; WT.openAt = now; if (stopFor || hot.length) WT.autoMin = false; }
    if (!WT.autoMin && !WT.keepOpen && now - (WT.openAt || now) > (stopFor || hot.length ? 20000 : 10000)) WT.autoMin = true;
    return !!WT.autoMin;
  }
  try { window.addEventListener('wheel', function (e) { if (WT.shown && !WT.keepOpen && !WT.autoMin && !(e.target && e.target.closest && e.target.closest('.ycw'))) WT.autoMin = true; }, { passive: true }); } catch (e) { }
  function watchDraw() {
    var p = document.querySelector('.ycw'), now = Date.now();
    if (!p) { p = document.createElement('div'); p.className = 'ycp ycw'; document.body.appendChild(p); drag(p); p.addEventListener('click', onWatch, true); }
    var fm = WT.fm || {}, busy = !!fm.processing, sec = WT.moveAt ? Math.round((now - WT.moveAt) / 1000) : null;
    var scr = fm.state && SCREEN[fm.state], stopFor = !busy && fm.state && fm.state !== 'CanContinue' && fm.state !== 'Processing' && fm.state !== 'Waiting' && fm.state !== 'Saving';
    var st = busy ? 'FM이 하루 계산 중' : stopFor ? 'FM이 멈춤' + (scr ? ' · ' + scr : '') : 'FM 대기 중';
    var hk = busy || (sec != null && sec < 20) ? 'ok' : stopFor ? 'slow' : 'ok';
    var hot = WT.items.filter(function (i) { return i.stop; });
    var cur = WT.date, nx = next(S.d, cur), opp = nx ? esc(nx.opp) : '', left = nx ? days(cur, nx.date) : null;
    var fold = pmin() || wtFold(stopFor, hot);   // qa522-v1
    p.className = 'ycp ycw' + (hk !== 'ok' ? ' yp-' + hk : '') + (fold ? ' yp-pill' : '');
    if (fold) {
      var stopK2 = stopFor ? fm.state + '|' + cur : null;   /* wt-one-v1: toast only when folded */
      if (stopK2 && WT.toldStop !== stopK2 && WT.days > 0) { WT.toldStop = stopK2; try { Y.toast('⏸', 'FM 진행이 멈췄어요', (scr ? '"' + scr + '" 화면' : 'FM 화면') + '을 확인해 주세요'); } catch (er) { } }
      p.innerHTML = '<div class="yp-pl"><button type="button" class="yp-pb" data-ycw="min" title="펼치기"><span class="yp-dot"></span>👀 <b>' + mdShort(cur) + '</b>' + (nx && left != null ? ' <i>' + (left > 0 ? 'D-' + left : 'D-DAY') + '</i>' : '')
        + (busy ? '<span class="yp-hb"></span>' : '') + '<em>' + esc(hot.length ? '확인 필요 ' + hot.length : st) + '</em><u>▾</u></button><button type="button" class="yp-ib" data-ycw="close" title="닫기">✕</button></div>';
      if (!P.dragging) place(p); return;
    }
    var fdOld = p.querySelector('.yp-fd'), keep = fdOld ? fdOld.scrollTop : 0;
    var rows = '', lastDay = null;
    var stopKey = stopFor ? fm.state + '|' + cur : null;
    if (stopKey) WT.toldStop = stopKey;   /* wt-one-v1: the open window already says it → no toast twice */
    var alertBox = stopFor ? '<div class="yw-al"><b>⏸ FM이 멈췄어요' + (scr ? ' · ' + esc(scr) : '') + '</b><small>' + esc(fm.state === 'NeedAction' ? 'FM이 답을 기다려요 (빨간 확인 필요). FM에서 처리하면 다시 진행돼요.' : (fm.state === 'SubmitTeam' && lineupWhy(S.d)) || 'FM에서 확인하고 계속을 누르면 다시 진행돼요.') + '</small></div>' : '';
    var hotBox = hot.length ? '<div class="yw-hot">⚠️ 확인할 메시지 <b>' + hot.length + '</b> · ' + esc(hot.slice(-2).map(function (i) { return (i.why || '중요') + ' – ' + (i.title || ''); }).join(' / ')) + '</div>' : '';
    WT.items.slice().reverse().forEach(function (i) {
      var day = i.date || cur; if (day !== lastDay) { lastDay = day; rows += '<div class="yp-dh">' + esc(md(day)) + (wd(day) ? ' (' + wd(day) + ')' : '') + '</div>'; }
      var c = cat(i);
      rows += '<div class="yp-r' + (i.stop ? ' yp-hot' : '') + '" data-ycwi="' + esc(i.id || '') + '"><span class="yp-t">' + esc(i.time || '') + '</span><div class="yp-w"><small>' + esc(i.from || '') + (i.stop && i.why ? ' · ' + esc(i.why) : '') + '</small><b>' + esc(i.title || '소식') + '</b></div><span class="yp-chip" style="color:' + c.c + '">' + esc(c.l) + '</span></div>';
    });
    p.innerHTML = '<div class="yp-ph"><span class="yp-md"><span class="yp-dot"></span>👀 FM 진행 지켜보기 · ' + (busy ? '진행 중' : stopFor ? '멈춤' : '대기') + '</span><span class="yp-sp">'
      + '<button type="button" class="yp-ib" data-ycw="min" title="작게 접어요">— 접기</button><button type="button" class="yp-ib" data-ycw="close" title="닫기">✕</button></span></div>'
      + '<div class="yp-dt"><div class="yp-a"><b>' + mdShort(cur) + '</b><small>' + (wd(cur) ? wd(cur) + '요일' : '') + ' · 오늘</small></div><div class="yp-m">' + (opp ? 'vs ' + opp : '') + (nx && left != null ? '<br>' + (left > 0 ? 'D-' + left : 'D-DAY') : '') + '</div>'
      + '<div class="yp-c"><b>' + (WT.start ? mdShort(WT.start) : '–') + '</b><small>지켜본 시작</small></div></div>'
      + (stopFor ? '' : '<div class="yp-hl"><span class="yp-hb"></span>' + esc(st) + (sec != null ? ' · ' + (sec <= 1 ? '방금' : sec + '초 전') + ' 하루 넘김' : '') + '</div>')
      + alertBox + hotBox
      + '<div class="yp-cnt"><span title="' + (WT.start ? esc(md(WT.start)) + '부터 ' : '') + '지켜보는 동안 FM이 넘긴 날 수">지켜본 뒤 <b>' + WT.days + '</b>일 진행</span><span>새 메시지 <b>' + WT.items.length + '</b></span>' + (hot.length ? '<span class="yp-w">확인 필요 <b>' + hot.length + '</b></span>' : '') + '</div>'
      + '<div class="yp-fd">' + (rows || '<div class="yp-emp">새 메시지가 오면 여기에 떠요</div>') + '</div>'
      + '<div class="yp-ft"><div class="yp-sy"><div><em>보기 전용</em> FM에는 아무것도 보내지 않아요.' + (wonly() ? '' : ' 메시지를 누르면 FM에서 열려요.') + '</div></div></div>';
    var fdNew = p.querySelector('.yp-fd'); if (fdNew && keep) fdNew.scrollTop = keep;
    if (!P.dragging) place(p);
  }
  function onWatch(e) {
    if (P.justDragged && Date.now() - P.justDragged < 300) { e.stopPropagation(); e.preventDefault(); return; }
    var b = e.target.closest('[data-ycw]');
    if (b) { var k = b.getAttribute('data-ycw'); if (k === 'min') { if (WT.autoMin && !pmin()) { WT.autoMin = false; WT.keepOpen = true; } else { setPmin(!pmin()); if (!pmin()) WT.keepOpen = true; } watchDraw(); } if (k === 'close') { WT.shown = false; WT.closedAt = Date.now(); var p = document.querySelector('.ycw'); if (p) p.remove(); } return; }
    var r = e.target.closest('[data-ycwi]'); if (!r) return;
    var id = r.getAttribute('data-ycwi'); if (id && !wonly()) fmOpen({ id: id }, false);
  }

  var started = false;
  // FM's own auto-continue timer: it presses continue by itself, which can tangle with a run and skip concerns.
  var FMT = { at: 0, soft: false, forced: false };
  var FM_TIP = 'FM 자동 진행(타이머)이 켜져 있어요. 야고비 진행과 겹치면 우려 소식을 건너뛸 수 있어서, FM 환경 설정에서 끄는 게 안전해요.';
  function fmTimers(force) {
    if (!force && Date.now() - FMT.at < 30000) return;
    FMT.at = Date.now();
    fetch('/api/continue/fm', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j || !j.known) { if (j && !FMT.asked) { FMT.asked = 1; setTimeout(function () { fmTimers(true); }, 1500); } return; }
      var was = FMT.soft || FMT.forced; FMT.soft = !!j.soft; FMT.forced = !!j.forced;
      if ((FMT.soft || FMT.forced) !== was) { try { var bx = document.getElementById('yct'); if (bx) bx._yh = null; } catch (e) { } drawCtl(); }
    }).catch(function () { });
  }
  function fmOn() { return FMT.soft || FMT.forced; }
  // A stop card / finished panel belongs to the day it stopped on: once FM has moved on (the manager carried on in
  // FM) or a match is on, it is old news and closes by itself.
  function stale(d) {
    if (S.run || !DK.fin || !DK.st || !DK.st.date || !d) return;
    var moved = d.gameDate && (days(DK.st.date, d.gameDate) || 0) > 0;
    if (!moved && !liveNow(d)) return;
    DK.fin = false; DK.force = false; deskRedraw();   // the manager carried on in FM: the card is old news
    var b = document.querySelector('.ycb'); if (b) b.remove();
  }
  Y.mods.cont = {
    press: function () { go('press'); }, // ht-go-v1: the 경기 중 재개 button at half-time
    tick: function (d) {
      S.d = d; css(); fmTimers(false); feedLoad(d);
      if (!started) { started = true; peek(); settingsHook(); setInterval(function () { try { stale(S.d); } catch (e) { } }, 4000); setInterval(function () { try { watchTick(); } catch (e) { } try { fwTick(); } catch (e) { } try { dockMark(); } catch (e) { } try { lowTick(); } catch (e) { } try { runKeep(); } catch (e) { } }, 1000); }
      stale(d);
      drawCtl();
      if (!wonly() && !S.run) { desk(null, DK.fin); if (document.querySelector('.ycd, .ycbar, .ycpill')) inboxSync(false); }
    },
    go: go, _state: S, _desk: desk, _P: P, _F: F
  };
})();
