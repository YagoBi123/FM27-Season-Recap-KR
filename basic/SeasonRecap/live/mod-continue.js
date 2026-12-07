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
    c.textContent = '.yfm-b{display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:9.5px;line-height:1;font-style:normal;white-space:nowrap;flex:none;letter-spacing:-.03em;width:20px;height:15px;border-radius:4px;margin-right:6px;vertical-align:-2px;color:#fff;background:linear-gradient(160deg,#2b2f3a,#11131a);box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),inset 0 -2px 0 rgb(var(--acc-rgb,229 96 79))}';
    document.head.appendChild(c); })();
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc;
  var CFG = 'yagobi.cont', LOG = 'yagobi.cont.log';
  var S = { run: false, mode: null, seqBefore: 0, poll: null, last: null, d: null, warned: 0, shownSeq: 0, menu: false };

  function cfg() { var c = Y.loadJson(CFG, null) || {}; return { target: c.target === 'eve' ? 'eve' : 'matchday', pc: false, pt: c.pt !== false, watch: c.watch !== false, quiet: c.quiet === true, wait: c.wait !== false }; }
  function setOpt(k, v) { var c = Y.loadJson(CFG, null) || {}; c[k] = v; Y.saveJson(CFG, c); syncOpts(); }
  function setTarget(t) { var c = Y.loadJson(CFG, null) || {}; c.target = t; Y.saveJson(CFG, c); }
  function jos(w, a, b) { try { return Y.jos(w, a, b); } catch (e) { return w + a; } }
  function cname() { try { return Y.coachName(); } catch (e) { return '비서'; } }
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
      '.yfw{display:flex;align-items:center;gap:10px;position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:880;width:max-content;max-width:calc(100vw - 24px);box-shadow:0 8px 24px rgba(0,0,0,.35);padding:7px 8px 7px 12px;border-radius:10px;background:color-mix(in srgb,var(--panel,#141a24) 86%,#f0b23c);border:1px solid rgba(240,178,60,.55);color:var(--ink);max-width:min(980px,calc(100vw - 24px))}.yfw-ask{background:rgba(88,166,255,.12);border-color:rgba(88,166,255,.5)}',
      '.yfw-ic{font-size:18px;line-height:1}.yfw-tx{display:grid;gap:1px;min-width:0;flex:1}.yfw-tx b{font-size:13.5px;font-weight:800}.yfw-tx small{font-size:12px;line-height:1.4;color:var(--ink);opacity:.85}.yfw-tx em{font-style:normal;font-weight:700}',
      '.yfw kbd{display:inline-block;padding:0 6px;border-radius:5px;border:1px solid currentColor;font:700 11px/16px inherit;opacity:.95}',
      '.yfw-go{flex:none;height:32px;padding:0 12px;border-radius:8px;border:0;background:#f0b23c;color:#1a1300;font-weight:800;font-size:12.5px;cursor:pointer;white-space:nowrap}.yfw-ask .yfw-go{background:#58a6ff;color:#04111f}',
      '.yfw-x{flex:none;width:32px;height:32px;border-radius:8px;border:1px solid transparent;background:transparent;color:var(--muted);font-size:14px;cursor:pointer}.yfw-x:hover{border-color:var(--line,#8884)}',
      '@media (max-width:760px){.yfw-tx small{display:none}}',
      '.yct-lab{margin:2px 6px 6px;font-size:11.5px;color:var(--muted);display:flex;align-items:center;gap:4px}.yct-lab .yg-lab{margin-left:0}',
      '.yg-lab{display:inline-flex;align-items:center;gap:2px;margin-left:6px;padding:1px 7px;border-radius:999px;font-style:normal;font-size:10.5px;font-weight:800;line-height:16px;letter-spacing:0;color:#d8b4fe;background:#a855f722;border:1px solid #a855f766;white-space:nowrap;vertical-align:1px;cursor:help}',
      '.yct{display:inline-flex;align-items:center;gap:6px;margin-right:4px}',
      '.yct button{height:34px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:800;font-size:13.5px;padding:0 12px;cursor:pointer;display:inline-flex;align-items:center;gap:6px;white-space:nowrap}',
      '.yct button:hover{border-color:rgba(var(--acc-rgb),.7)}',
      '.yct .yct-go{background:rgba(var(--acc-rgb),.18);border-color:rgba(var(--acc-rgb),.75)}',
      '.yct .yct-go kbd{font:700 10.5px/1 inherit;padding:3px 5px;border-radius:5px;background:rgba(255,255,255,.1);color:var(--muted)}',
      '.yct .yct-run{position:relative;padding-right:30px}.yct .yct-run .dd{position:absolute;right:0;top:0;bottom:0;width:26px;border-left:1px solid var(--line);display:flex;align-items:center;justify-content:center;color:var(--muted)}',
      '.yct .yct-run small{color:var(--muted);font-weight:700}',
      '.yct .yct-stop{background:rgba(229,96,79,.16);border-color:#e5604f}',
      '.yct .spin{width:12px;height:12px;border-radius:50%;border:2px solid rgba(var(--acc-rgb),.35);border-top-color:rgb(var(--acc-rgb));animation:yctspin .8s linear infinite}',
      '@keyframes yctspin{to{transform:rotate(360deg)}}',
      '.yct-menu{position:fixed;z-index:120;min-width:250px;background:var(--panel);border:1px solid var(--line);border-radius:12px;box-shadow:0 18px 40px -14px #000;padding:6px}',
      '.yct-menu button{display:flex;width:100%;gap:10px;align-items:center;text-align:left;background:none;border:0;color:var(--ink);padding:9px 10px;border-radius:8px;cursor:pointer;font-size:13.5px}',
      '.yct-menu button:hover,.yct-menu button.on{background:var(--soft)}.yct-menu small{display:block;color:var(--muted);font-size:12px;margin-top:2px}',
      '.ycb{position:fixed;z-index:110;top:calc(var(--toph,65px) + 10px);right:18px;width:390px;max-width:calc(100vw - 36px);background:var(--panel);border:1px solid rgba(var(--acc-rgb),.55);border-radius:16px;box-shadow:0 20px 44px -16px #000;padding:14px 14px 12px;animation:ycbin .22s ease-out}',
      '@keyframes ycbin{from{opacity:0;transform:translateY(-8px)}}',
      '.ycb.stop{border-color:#f0b23c}.ycb .hd{display:flex;gap:10px;align-items:center}.ycb .hd .co-av{flex:none}',
      '.ycb .hd b{font-size:14.5px}.ycb .hd small{display:block;color:var(--muted);font-size:12px;margin-top:1px}.ycb .hd .x{margin-left:auto;background:none;border:0;color:var(--muted);font-size:16px;cursor:pointer;padding:4px}',
      '.ycb .say{position:relative;margin:10px 0 0;background:var(--soft);border-radius:12px;padding:10px 12px;font-size:14px;line-height:1.5}',
      '.ycb .say:before{content:"";position:absolute;left:14px;top:-6px;border:6px solid transparent;border-top:0;border-bottom-color:var(--soft)}',
      '.ycb ul{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:6px;max-height:300px;overflow:auto}',
      '.ycb li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 8px;padding:8px 10px;border:1px solid var(--line);border-radius:10px}',
      '.ycb li.stop{border-color:#f0b23c;background:rgba(240,178,60,.08)}',
      '.ycb li b{font-size:13.5px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ycb li i{font-style:normal;font-size:11.5px;font-weight:800;padding:2px 7px;border-radius:999px;background:rgba(240,178,60,.18);color:#f0b23c;align-self:start}',
      '.ycb li span{grid-column:1/-1;color:var(--muted);font-size:12.5px;line-height:1.4;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      '.ycb li em{grid-column:1/-1;font-style:normal;font-size:12px;font-weight:800;color:#e5604f}',
      '.ycb .more{color:var(--muted);font-size:12px;margin-top:6px}',
      '.ycb .act{display:flex;gap:8px;justify-content:flex-end;margin-top:10px}.ycb .act button{height:32px;border-radius:9px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:700;padding:0 12px;cursor:pointer}',
      '.ycb .act .pri{background:rgba(var(--acc-rgb),.2);border-color:rgba(var(--acc-rgb),.7)}',
      '.ycb .act{flex-wrap:wrap}.ycb .act button{white-space:nowrap;padding:0 10px}',
      '.ycb .act .fm{margin-right:auto;background:rgba(240,178,60,.16);border-color:rgba(240,178,60,.7);display:inline-flex;align-items:center;gap:6px}',
      /* run panel (경기 날까지 / 경기 전날까지): stays on top while FM moves on */
      '.ycp{position:fixed;z-index:111;top:calc(var(--toph,65px) + 10px);right:18px;width:336px;max-width:calc(100vw - 36px);background:var(--panel);border:1px solid var(--line);border-radius:14px;box-shadow:0 18px 40px -18px rgba(0,0,0,.85);overflow:hidden;font-size:13px;animation:ycbin .22s ease-out}',
      '.ycp.yp-stop{border-color:rgba(240,178,60,.7)}.ycp.yp-ok{border-color:rgba(61,196,125,.6)}',
      '.ycp .yp-ph{display:flex;align-items:center;gap:8px;padding:9px 10px 0 12px}',
      '.ycp .yp-ph .yp-md{font-size:11.5px;font-weight:800;letter-spacing:.02em;color:var(--muted);display:flex;align-items:center;gap:6px}',
      '.ycp .yp-dot{width:7px;height:7px;border-radius:50%;background:rgb(var(--acc-rgb));box-shadow:0 0 0 0 rgba(var(--acc-rgb),.6);animation:ycppulse 1.4s ease-out infinite}',
      '.ycp.yp-stop .yp-dot{background:#f0b23c;animation:none}.ycp.yp-ok .yp-dot{background:#3dc47d;animation:none}',
      '@keyframes ycppulse{70%{box-shadow:0 0 0 7px rgba(var(--acc-rgb),0)}100%{box-shadow:0 0 0 0 rgba(var(--acc-rgb),0)}}',
      '.ycp .yp-ph .yp-sp{margin-left:auto;display:flex;gap:4px}',
      '.ycp .yp-ib{height:26px;min-width:26px;padding:0 8px;border-radius:7px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-size:12px;font-weight:800;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:4px}',
      '.ycw .yp-ib{height:32px;min-width:34px;font-size:13px}.ycw .yp-pl .yp-ib{height:32px}',   /* qa522-v1: bigger 접기 / ✕ */
      '.ycp .yp-ib:hover{border-color:rgba(var(--acc-rgb),.7)}.ycp .yp-ib.yp-pz{background:rgba(229,96,79,.14);border-color:rgba(229,96,79,.7)}',
      '.ycp .yp-dt{display:grid;grid-template-columns:auto 1fr auto;align-items:end;gap:8px;padding:6px 12px 0}',
      '.ycp .yp-dt .yp-a b,.ycp .yp-dt .yp-c b{display:block;font-size:19px;font-weight:900;letter-spacing:-.02em;font-variant-numeric:tabular-nums;line-height:1.05}',
      '.ycp .yp-dt small{display:block;font-size:11px;color:var(--muted);font-weight:700;margin-top:2px}',
      '.ycp .yp-dt .yp-c{text-align:right}.ycp .yp-dt .yp-c b{color:rgb(var(--acc-rgb))}',
      '.ycp .yp-dt .yp-m{align-self:center;text-align:center;color:var(--muted);font-size:11px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ycp .yp-bar{display:flex;gap:3px;padding:8px 12px 10px}.ycp .yp-bar i{flex:1;height:5px;border-radius:3px;background:var(--soft)}',
      '.ycp .yp-bar i.yp-on{background:rgb(var(--acc-rgb))}.ycp .yp-bar i.yp-now{background:rgb(var(--acc-rgb));animation:ycpblink 1s ease-in-out infinite alternate}',
      '.ycp.yp-stop .yp-bar i.yp-now{background:#f0b23c;animation:none}',
      '@keyframes ycpblink{to{opacity:.35}}',
      '.ycp .yp-cnt{display:flex;gap:10px;padding:0 12px 8px;font-size:11.5px;color:var(--muted);font-weight:700}.ycp .yp-cnt b{color:var(--ink);font-variant-numeric:tabular-nums}.ycp .yp-cnt .yp-w b{color:#f0b23c}',
      '.ycp .yp-fd{border-top:1px solid var(--line);max-height:252px;overflow:auto;scrollbar-width:thin}.ycp.yp-fin .yp-fd{max-height:176px}',
      '.ycp .yp-dh{position:sticky;top:0;z-index:1;padding:4px 12px;font-size:10.5px;font-weight:800;color:var(--muted);background:var(--soft);backdrop-filter:blur(6px)}',
      '.ycp .yp-r{display:grid;grid-template-columns:38px minmax(0,1fr) auto;gap:0 8px;align-items:center;padding:6px 12px 6px 10px;border-bottom:1px solid var(--line);border-left:2px solid transparent}',
      '.ycp .yp-r.yp-new{animation:ycprow .35s ease-out}@keyframes ycprow{from{opacity:0;transform:translateX(10px)}}',
      '.ycp .yp-r.yp-hot{border-left-color:#f0b23c;background:rgba(240,178,60,.07)}',
      '.ycp .yp-r .yp-t{font-size:11px;color:var(--muted);font-variant-numeric:tabular-nums;font-weight:700}',
      '.ycp .yp-r .yp-w{min-width:0}.ycp .yp-r .yp-w small{display:block;font-size:10.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ycp .yp-r .yp-w b{display:block;font-size:12.5px;font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ycp .yp-chip{font-size:10px;font-weight:800;padding:2px 6px;border-radius:5px;border:1px solid currentColor;white-space:nowrap;line-height:1.2;opacity:.95}',
      '.ycp .yp-emp{padding:14px 12px;color:var(--muted);font-size:12px;text-align:center}',
      '.ycp .yp-ft{border-top:1px solid var(--line);padding:9px 12px 10px;display:grid;gap:8px}',
      '.ycp .yp-ft .yp-sy{display:flex;gap:8px;align-items:flex-start;font-size:12.5px;line-height:1.45}.ycp .yp-ft .yp-sy .co-av{flex:none;width:26px;height:26px}',
      '.ycp .yp-ft .yp-sy em{font-style:normal;font-weight:800;color:#f0b23c}.ycp.yp-ok .yp-ft .yp-sy em{color:#3dc47d}',
      '.ycp .yp-ft .yp-bt{display:flex;gap:6px;justify-content:flex-end}.ycp .yp-ft .yp-bt button{height:28px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-weight:800;font-size:12px;padding:0 10px;cursor:pointer}',
      '.ycp .yp-ft .yp-bt .yp-pri{background:rgba(var(--acc-rgb),.2);border-color:rgba(var(--acc-rgb),.7)}',
      '.ycp .yp-hl{display:flex;flex-wrap:wrap;align-items:center;gap:7px;margin:0 12px 8px;padding:5px 9px;border-radius:8px;background:rgba(61,196,125,.1);color:#3dc47d;font-size:11.5px;font-weight:800}',
      '.ycp .yp-hl small{flex-basis:100%;font-weight:600;color:var(--muted);font-size:11px;line-height:1.35}',
      '.ycp .yp-hb{width:12px;height:10px;flex:none;background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 20%27%3E%3Cpath d=%27M0 10h6l2-6 4 12 3-8 2 2h7%27 fill=%27none%27 stroke=%27black%27 stroke-width=%273%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 20%27%3E%3Cpath d=%27M0 10h6l2-6 4 12 3-8 2 2h7%27 fill=%27none%27 stroke=%27black%27 stroke-width=%273%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E") center/contain no-repeat;animation:ycphb 1.1s ease-in-out infinite}',
      '@keyframes ycphb{0%,100%{transform:scale(1);opacity:.75}15%{transform:scale(1.25);opacity:1}30%{transform:scale(1)}}',
      '.ycp.yp-slow .yp-hl{background:rgba(240,178,60,.12);color:#f0b23c}.ycp.yp-slow .yp-hb{animation-duration:2s}',
      '.ycp.yp-bad{border-color:rgba(229,96,79,.8)}.ycp.yp-bad .yp-hl{background:rgba(229,96,79,.14);color:#e5604f}.ycp.yp-bad .yp-hb{animation:none}.ycp.yp-bad .yp-dot{background:#e5604f;animation:none}',
      '.ycp.yp-pill{width:auto;border-radius:999px;animation:none}',
      '.ycp .yp-fmw{margin:-2px 12px 8px;padding:5px 9px;border-radius:8px;background:rgba(240,178,60,.12);color:#f0b23c;font-size:11.5px;font-weight:800}',
      '.ycw .yw-al{margin:6px 12px;padding:8px 10px;border-radius:9px;background:rgba(229,83,75,.16);border:1px solid rgba(229,83,75,.6);display:grid;gap:2px}.ycw .yw-al b{color:#ff7b72;font-size:13px}.ycw .yw-al small{font-size:11.5px;color:var(--ink);opacity:.85;line-height:1.4}',
      '.ycw .yp-c b{color:var(--muted)!important;font-size:18px}',
      '.ycw .yw-hot{margin:0 12px 6px;padding:6px 10px;border-radius:9px;background:rgba(240,178,60,.14);color:#f0b23c;font-size:12px;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.yct-sep{height:1px;background:var(--line);margin:6px 4px}',
      '.yct-opt{display:flex;gap:9px;align-items:center;padding:8px 10px;border-radius:8px;cursor:pointer;max-width:300px}.yct-opt:hover{background:var(--soft)}',
      '.yct-opt .yct-oi{font-size:15px;flex:none}.yct-opt .yct-ot{flex:1;min-width:0}.yct-opt b{display:block;font-size:13px}.yct-opt small{display:block;color:var(--muted);font-size:11.5px;line-height:1.4;margin-top:2px}',
      '.yct-opt input{position:absolute;opacity:0;pointer-events:none}.yct-opt .yct-sw{flex:none;width:34px;height:20px;border-radius:10px;background:var(--line);position:relative;transition:background .15s}',
      '.yct-opt .yct-sw::after{content:"";position:absolute;left:3px;top:3px;width:14px;height:14px;border-radius:50%;background:#fff;transition:left .15s}',
      '.yct-opt input:checked+.yct-sw{background:rgb(var(--acc-rgb))}.yct-opt input:checked+.yct-sw::after{left:17px}',
      '.ycp .yp-pt{border-top:1px solid var(--line);padding:8px 12px;display:grid;gap:5px;background:rgba(240,178,60,.06)}',
      '.ycp .yp-pt0{display:flex;gap:6px;align-items:baseline;font-size:12px;background:none}.ycp .yp-pt0 span{font-weight:800}.ycp .yp-pt0 small{margin-left:auto;color:var(--muted);font-size:11px}',
      '.ycp .yp-ph2{display:flex;align-items:baseline;gap:8px}.ycp .yp-ph2 span{font-weight:800;font-size:12.5px;color:#f0b23c}.ycp .yp-ph2 small{color:var(--muted);font-size:11px;margin-left:auto}',
      '.ycp .yp-pr{display:grid;grid-template-columns:auto auto auto 1fr;gap:2px 6px;align-items:center;font-size:12px;padding:4px 7px;border-radius:7px;background:var(--soft);border-left:3px solid #f0b23c}',
      '.ycp .yp-pr2{border-left-color:#e5534b}.ycp .yp-pr small{grid-column:1/-1;color:var(--muted);font-size:11px;line-height:1.35;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.ycp .yp-pa{font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:5px;background:rgba(var(--acc-rgb),.16);color:var(--ink)}.ycp .yp-pp{background:rgba(229,83,75,.18)}',
      '.ycp .yp-pm{font-size:11px;color:var(--muted)}.ycp .yp-ptip{font-size:11.5px;color:var(--ink);opacity:.85}',
      '.yct-menu .yct-warn{margin:4px 6px 4px;padding:8px 10px;border-radius:8px;background:rgba(240,178,60,.12);color:#f0b23c;font-size:12px;line-height:1.45;max-width:260px}',
      '.yct .yct-run.fmw:after{content:"";position:absolute;top:-3px;right:-3px;width:9px;height:9px;border-radius:50%;background:#f0b23c;box-shadow:0 0 0 2px var(--bg,#0b0f17)}',
      '.ycp .yp-ft .yp-bt .yp-fm{margin-right:auto;background:rgba(240,178,60,.16);border-color:rgba(240,178,60,.7)}',
      '.ycp .yp-ph{cursor:grab;user-select:none}.ycp .yp-pb{cursor:grab}.ycp.yp-drag,.ycp.yp-drag *{cursor:grabbing!important;user-select:none}.ycp.yp-drag{box-shadow:0 26px 50px -16px rgba(0,0,0,.9);transition:none}',
      '.ycp .yp-pl{display:flex;align-items:center;gap:4px;padding:4px 4px 4px 4px}',
      '.ycp .yp-pb{display:flex;align-items:center;gap:7px;background:none;border:0;color:var(--ink);cursor:pointer;padding:3px 6px 3px 8px;font-size:12.5px;font-weight:700;white-space:nowrap;border-radius:999px}',
      '.ycp .yp-pb:hover{background:var(--soft)}.ycp .yp-pb b{font-weight:900;font-variant-numeric:tabular-nums}.ycp .yp-pb i{font-style:normal;color:rgb(var(--acc-rgb));font-weight:900;font-size:11.5px}',
      '.ycp .yp-pb em{font-style:normal;font-size:11.5px;color:#3dc47d;font-weight:800;max-width:190px;overflow:hidden;text-overflow:ellipsis}.ycp .yp-pb u{text-decoration:none;color:var(--muted);font-size:11px}',
      '.ycp .yp-pb .yp-hb{color:#3dc47d}.ycp.yp-slow .yp-pb em,.ycp.yp-slow .yp-pb .yp-hb,.ycp.yp-stop .yp-pb em{color:#f0b23c}.ycp.yp-bad .yp-pb em,.ycp.yp-bad .yp-pb .yp-hb{color:#e5604f}',
      '.ycp .yp-pl .yp-ib{border-radius:999px;height:26px}',
      '@media (max-width:1000px){.yct .yct-run small{display:none}}'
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
    if (!d || !d.club || wonly()) { box.hidden = true; return; }
    box.hidden = false;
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
      + (nx ? '<button type="button" class="yct-run' + (fmOn() ? ' fmw' : '') + '" data-yct="run" title="' + esc((t === 'eve' ? '경기 전날' : '경기 날') + '까지 진행해요. ' + (cfg().quiet ? '소식은 모아 두고 FM이 답을 기다릴 때만 멈춰요' : '우려·불만·제안·부상처럼 확인할 소식이 오면 멈춰요') + (fmOn() ? '\n⚠️ ' + FM_TIP : '')) + '">' + lbl + (sub ? ' <small>' + esc(sub) + '</small>' : '') + '<span class="dd" data-yct="menu">▾</span></button>' : ''));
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
    m.innerHTML = '<p class="yct-lab">' + '<i class="yg-lab" title="실험 기능 · 아직 다듬는 중이에요 (설정 → 🧪 실험 기능)">🧪 실험</i>' + ' FM 날짜 진행은 실험 기능이에요</p><button type="button" data-t="matchday" class="' + (t === 'matchday' ? 'on' : '') + '">⏩<div>경기 날까지<small>' + esc(opp) + (nx ? ' · ' + esc(md(nx.date)) : '') + ' 아침에 멈춰요</small></div></button>'
      + '<button type="button" data-t="eve" class="' + (t === 'eve' ? 'on' : '') + '">🌙<div>경기 전날까지<small>하루 전에 멈춰서 준비할 시간을 둬요</small></div></button>'
      + (fmOn() ? '<p class="yct-warn">⚠️ ' + esc(FM_TIP) + '</p>' : '')
      + '<div class="yct-sep"></div>' + optRows('yct');
    var r = anchor.getBoundingClientRect(); m.style.top = (r.bottom + 6) + 'px'; m.style.left = Math.max(8, r.right - 260) + 'px';
    document.body.appendChild(m);
    m.addEventListener('change', onOpt);
    m.addEventListener('click', function (ev) { var x = ev.target.closest('[data-t]'); if (!x) return; setTarget(x.getAttribute('data-t')); m.remove(); drawCtl(); go(x.getAttribute('data-t')); });
    setTimeout(function () { document.addEventListener('click', function off(ev) { if (!m.contains(ev.target)) { m.remove(); document.removeEventListener('click', off); } }); }, 0);
  }

  // ── talking to the mod ──
  function go(mode) {
    if (S.run) return;
    var d = S.d; if (!d || !d.club) return;
    if (liveNow(d) && mode !== 'press') { say({ state: 'stopped', reason: '경기 중' }, true); return; }
    S.run = true; S.mode = mode; S.seqBefore = S.last && S.last.seq || 0; drawCtl();
    var ob = document.querySelector('.ycb'); if (ob) ob.remove(); var ow = document.querySelector('.ycw'); if (ow) ow.remove(); WT.shown = false;
    var op = document.querySelector('.ycp:not(.ycw)'); if (op) op.remove();
    P.start = d.gameDate; P.seq = -3; P.lastDate = null; P.moveAt = 0;
    if (mode === 'matchday' || mode === 'eve') { var nx0 = next(d); panel({ mode: mode, state: 'running', seq: -2, start: d.gameDate, date: d.gameDate, target: nx0 && (mode === 'eve' ? ymdAdd(nx0.date, -1) : nx0.date), items: [] }, false); }
    post(mode).then(function (j) {
      if (!j || !j.ok) throw 0;
      poll();
    }).catch(function () {
      S.run = false; drawCtl(); var pp = document.querySelector('.ycp:not(.ycw)'); if (pp) pp.remove();
      if (Date.now() - S.warned > 8000) { S.warned = Date.now(); try { Y.toast('▶', '진행', '다음 야고비 업데이트(FM을 끈 뒤 설치)부터 돼요'); } catch (er) { } }
    });
  }
  function post(mode) {
    return fetch('/api/continue', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: mode, pc: cfg().pc, quiet: cfg().quiet }) }).then(function (r) { if (!r.ok) throw 0; return r.json(); });
  }
  function poll() {
    clearTimeout(S.poll);
    fetch('/api/continue', { cache: 'no-store' }).then(function (r) { return r.json(); }).then(function (st) {
      if (!st) throw 0;
      var mine = (st.seq || 0) > S.seqBefore;
      if (mine) { S.last = st; }
      if (mine && st.state !== 'running') { S.run = false; drawCtl(); done(st); return; }
      if (mine) { drawCtl(); panel(st, false); }
      S.poll = setTimeout(poll, 450);
    }).catch(function () { S.poll = setTimeout(poll, 1200); });
  }
  // A page opened while a run goes on (or after F5) picks it up.
  function peek() {
    fetch('/api/continue', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (st) {
      if (!st) return; S.last = st; S.shownSeq = st.seq || 0;
      if (st.state === 'running') { S.run = true; S.mode = st.mode; S.seqBefore = (st.seq || 1) - 1; drawCtl(); panel(st, false); poll(); }
    }).catch(function () { });
  }

  // ── the 비서's bubble ──
  // FM's flow states, in the words of its own screens.
  var SCREEN = { Messages: '받은 메시지', NextUnreadMessage: '안 읽은 메시지', Portal: '받은 메시지', NewsAggregator: '뉴스', NewsForYou: '뉴스', Fixtures: '경기 일정', Results: '경기 결과',
    LatestScores: '다른 경기 결과', CompetitionHub: '대회', CompetitionOverview: '대회 개요', TransferHub: '이적 센터', ManagerVacancies: '감독 공석', AroundTheWorld: '세계 소식', DataHub: '데이터 허브',
    YouthSetup: '유소년 설정', Training: '훈련', SquadNumbers: '등번호 정하기', PenaltyTakers: '키커 지정', Tactics: '전술', TeamNews: '팀 소식', SubmitTeam: '선발 명단', NeedAction: '확인 필요' };
  function screenOf(st) { var w = String(st.reason || '').split(' · ')[1] || ''; return SCREEN[w] || ''; }
  function stuckLine(st) { var n = screenOf(st) || (String(st.reason || '').split(' · ')[1] || '').replace(/[^A-Za-z]/g, ''); return 'FM에 ' + (n ? '"' + n + '" 화면' : '확인할 화면') + '이 떠 있어서 멈췄어요. FM에서 확인하고 다시 ▶ 진행을 눌러 주세요.'; }
  var WHY_TIP = { '선수 우려': '우려는 미루면 불만이 돼요', '선수 불만': '빨리 대화하는 게 좋아요', '선수 실망': '한마디 해 주는 게 좋아요', '대화 요청': '면담을 기다리고 있어요', '면담 요청': '면담을 기다리고 있어요', '약속': '약속은 기한을 꼭 지켜야 해요', '출전 시간': '출전 시간 얘기는 불만으로 번지기 쉬워요' };
  function done(st) {
    if (S.mode === 'press' && st.state !== 'pressed' && st.reason === '경기 중') { try { Y.toast('▶', '진행', '경기 중 진행은 다음 야고비 업데이트(FM 재시작)부터 돼요'); } catch (e) { } return; }
    if (st.mode === 'open') return; // FM에서 처리하기: FM comes to the front instead
    if (st.state === 'pressed') { try { Y.toast('▶', '진행', 'FM에서 계속을 눌렀어요'); } catch (e) { } return; }
    try { var L = Y.loadJson(LOG, null) || []; L.push({ at: Date.now(), st: st.state, r: st.reason, date: st.date, n: (st.items || []).length, items: (st.items || []).slice(0, 8) }); Y.saveJson(LOG, L.slice(-30)); } catch (e) { }
    if (st.mode === 'matchday' || st.mode === 'eve') panel(st, true); else say(st, false);
    try { if (Y.rerender) Y.rerender(); } catch (e) { }
  }
  function say(st, quick) {
    var d = S.d || {}, items = st.items || [], stops = items.filter(function (i) { return i.stop; }), nx = next(d);
    var reason = String(st.reason || '').split(' · ')[0], head = '', tip = '', isStop = st.state === 'stopped' || st.state === 'failed' || st.state === 'blocked';
    var day = st.date ? md(st.date) : '';
    if (st.state === 'blocked') head = reason || '지금은 진행할 수 없어요.';
    else if (st.state === 'arrived') head = st.mode === 'eve' ? '내일이 ' + (nx ? nx.opp + '전' : '경기') + '이에요. 오늘 준비 마무리해요 🌙' : '경기 날이에요! ' + (nx ? '오늘 ' + nx.opp + '전' + '이에요 ⚽' : '');
    else if (reason.indexOf('확인할 소식') === 0 && stops.length) {
      var f = stops[0], who = f.from || '누군가';
      head = '감독님, 여기서 멈췄어요. ' + jos(who, '이', '가') + ' 보낸 소식이에요' + (f.why ? ' (' + f.why + ')' : '') + '.';
      tip = WHY_TIP[f.why] || (f.respond ? '답장이 필요해요.' : '');
      if (f.deadline && /\d/.test(f.deadline)) tip = (tip ? tip + ' ' : '') + '기한: ' + f.deadline;
    }
    else if (reason === 'FM이 답을 기다려요') head = 'FM이 답을 기다리고 있어요' + (st.fmTask ? ': ' + st.fmTask : '') + '. FM에서 처리하면 이어서 갈게요.';
    else if (reason === '경기 중') head = '경기가 진행 중이라 멈췄어요.';
    else if (reason === '선발 명단 확인') head = '선발 명단을 확인할 차례예요. FM에서 명단을 정해 주세요.';
    else if (reason === '멈춤 요청') head = '알겠어요, 여기서 멈출게요.' + (day ? ' 오늘은 ' + day + '이에요.' : '');
    else if (reason === 'FM이 진행하지 않아요') head = 'FM이 다음 날로 넘어가지 않아요' + (st.fmReason ? ' (' + st.fmReason + ')' : '') + '. FM 화면을 한 번 봐 주세요.';
    else if (reason === '기자회견' || reason === '팀 토크' || reason === '인터뷰') head = jos(reason, '이', '가') + ' 기다리고 있어서 멈췄어요. FM에서 마치면 이어서 갈게요.';
    else if (reason === '경기') head = '경기 차례라 멈췄어요. FM에서 경기를 시작해 주세요 ⚽';
    else if (reason === 'FM이 화면을 계속 보여 줘요' || reason === 'FM이 바빠요') head = reason === 'FM이 바빠요' ? 'FM이 아직 처리 중이라 멈췄어요. 잠시 뒤 다시 ▶ 진행을 눌러 주세요.' : stuckLine(st);
    else if (isStop) head = (reason || '멈췄어요') + (st.fmReason ? ' (' + st.fmReason + ')' : '') + '.';
    else head = items.length ? (day ? day + ' ' : '') + '새 소식 ' + items.length + '개예요.' : '새 소식은 없어요.' + (day ? ' ' + day + '로 넘어왔어요.' : '');
    if (!isStop && stops.length && st.state !== 'stopped') { var s0 = stops[0]; tip = '이건 꼭 보세요: ' + jos(s0.from || s0.title || '소식', '이', '가') + ' 보낸 ' + (s0.why || '소식') + (s0.deadline ? ' (기한 ' + s0.deadline + ')' : '') + '.'; }
    var show = items.slice().sort(function (a, b) { return (b.stop ? 1 : 0) - (a.stop ? 1 : 0); }), more = Math.max(0, show.length - 5);
    var list = show.slice(0, 5).map(function (i) {
      return '<li class="' + (i.stop ? 'stop' : '') + '"><b>' + esc(i.title || i.task || '소식') + '</b>' + (i.why && i.stop ? '<i>' + esc(i.why) + '</i>' : '<i style="visibility:hidden">·</i>')
        + '<span>' + esc((i.from ? i.from + ' · ' : '') + (i.body || '')) + '</span>' + (i.deadline ? '<em>⏰ ' + esc(i.deadline) + '</em>' : '') + '</li>';
    }).join('');
    var canGoOn = isStop && st.mode && st.mode !== 'step' && reason !== '경기 중' && st.state !== 'blocked';
    var fmBtn = isStop && reason !== '멈춤 요청' && reason !== '경기 중' && reason !== 'FM이 바빠요';
    var old = document.querySelector('.ycb'); if (old) old.remove();
    var b = document.createElement('div'); b.className = 'ycb' + (isStop ? ' stop' : '');
    b.innerHTML = '<div class="hd">' + av() + '<div><b>' + esc(cname()) + '</b><small>' + (st.mode === 'step' ? '▶ 진행' : st.mode === 'eve' ? '🌙 경기 전날까지' : st.mode === 'matchday' ? '⏩ 경기 날까지' : '진행') + (st.steps ? ' · ' + st.steps + '일 진행' : '') + (day ? ' · ' + day : '') + '</small></div><button type="button" class="x" aria-label="닫기">✕</button></div>'
      + '<div class="say">' + esc(head) + (tip ? '<br><b>' + esc(tip) + '</b>' : '') + '</div>'
      + (list ? '<ul>' + list + '</ul>' : '') + (more ? '<div class="more">+ ' + more + '개 더 · FM 받은 편지함에서 볼 수 있어요</div>' : '')
      + (canGoOn || fmBtn ? '<div class="act">' + (fmBtn ? '<button type="button" class="fm" data-ycb="fm">' + YFMB + (reason === '선발 명단 확인' ? 'FM에서 명단 정하기' : 'FM에서 확인하기') + '</button>' : '') + (reason === '선발 명단 확인' ? '<button type="button" data-ycb="squad" title="컨디션·폼·출전 시간을 야고비 스쿼드에서 보고 FM에서 명단을 정해요">👥 스쿼드 보기</button>' : '') + (canGoOn ? '<button type="button" data-ycb="close">확인했어요</button>' : '') + (canGoOn ? '<button type="button" class="pri" data-ycb="go">그래도 계속 ' + (st.mode === 'eve' ? '🌙' : '⏩') + '</button>' : '') + '</div>' : '');
    document.body.appendChild(b);
    b.querySelector('.x').onclick = function () { b.remove(); };
    b.addEventListener('click', function (e) { var x = e.target.closest('[data-ycb]'); if (!x) return; b.remove(); var k = x.getAttribute('data-ycb'); if (k === 'go') go(st.mode); if (k === 'squad') { try { Y.navGo('squad'); } catch (er) { } } if (k === 'fm') { var f = stops[0]; fmOpen(f && f.id ? f : null, !(f && f.id)); } });
    if (!isStop && !stops.length) setTimeout(function () { if (b.parentNode) { b.style.transition = 'opacity .4s'; b.style.opacity = '0'; setTimeout(function () { b.remove(); }, 450); } }, items.length ? 9000 : quick ? 4000 : 5000);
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
  function setTitle(st, final) {
    try {
      if (P.title == null) P.title = document.title;
      if (final || !st) { if (P.title != null) document.title = P.title; P.title = null; return; }
      // legends QA 12-03: no title change per day any more (it froze Yagobi's window during 진행); the panel shows the date.
    } catch (e) { }
  }


  function panel(st, final) {
    if (!st || (st.mode !== 'matchday' && st.mode !== 'eve')) return;
    if (P.seq !== st.seq) { P.seq = st.seq; P.seen = {}; if (st.start) P.start = st.start; else if (!P.start) P.start = (S.d && S.d.gameDate) || st.date; }
    var start = st.start || P.start, cur = st.date || start, d = S.d || {}, nx = next(d, cur);
    var target = st.target || (nx && nx.date) || cur;
    var span = Math.max(0, days(start, target) || 0), total = Math.max(1, span), done = span === 0 ? total : Math.max(0, Math.min(total, days(start, cur) || 0)), left = Math.max(0, days(cur, target) || 0);
    var items = st.items || [], hot = items.filter(function (i) { return i.stop; });
    var reason = String(st.reason || '').split(' · ')[0], stopped = final && st.state !== 'arrived', ok = final && st.state === 'arrived';
    var hl = health(st, final);
    var p = document.querySelector('.ycp:not(.ycw)');
    if (!p) { p = document.createElement('div'); p.className = 'ycp'; document.body.appendChild(p); p.addEventListener('click', onPanel, true); drag(p); }
    p.className = 'ycp' + (hl && hl.k !== 'ok' ? ' yp-' + hl.k : '') + (stopped ? ' yp-stop' : '') + (ok ? ' yp-ok' : '') + (final ? ' yp-fin' : '') + (pmin() ? ' yp-pill' : '') + (P.dragging ? ' yp-drag' : '');
    var label = st.mode === 'eve' ? '🌙 경기 전날까지' : '⏩ 경기 날까지';
    var stateTxt = final ? (ok ? '도착' : st.state === 'failed' ? '오류' : '멈춤') : '진행 중';
    if (hl && hl.k === 'bad') stateTxt = '응답 없음';
    setTitle(st, final);
    var fdOld = p.querySelector('.yp-fd'), keep = fdOld ? fdOld.scrollTop : 0;
    var bar = '';
    for (var k = 0; k < total; k++) bar += '<i class="' + (k < done || ok ? 'yp-on' : k === done ? 'yp-now' : '') + '"></i>';
    var opp = nx ? esc(nx.opp) + (nx.home === false ? ' 원정' : nx.home === true ? ' 홈' : '') : '';
    // feed: newest first, grouped by day
    var rows = '', lastDay = null, list = items.slice().reverse().sort(function (a, b) { var da = a.date || '', db = b.date || ''; if (da !== db) return da < db ? 1 : -1; return (b.time || '').localeCompare(a.time || ''); });
    list.forEach(function (i) {
      var day = i.date || cur;
      if (day !== lastDay) { lastDay = day; rows += '<div class="yp-dh">' + esc(md(day)) + (wd(day) ? ' (' + wd(day) + ')' : '') + '</div>'; }
      var c = cat(i), key = i.id || i.title, fresh = key && !P.seen[key];
      if (key) P.seen[key] = 1;
      rows += '<div class="yp-r' + (i.stop ? ' yp-hot' : '') + (fresh ? ' yp-new' : '') + '"><span class="yp-t">' + esc(i.time || '') + '</span>'
        + '<div class="yp-w"><small>' + esc(i.from || '') + (i.stop && i.why ? ' · ' + esc(i.why) : '') + '</small><b>' + esc(i.title || i.task || '소식') + '</b></div>'
        + '<span class="yp-chip" style="color:' + c.c + '">' + esc(c.l) + '</span></div>';
    });
    var foot = '';
    if (final) {
      var line, f = hot[0];
      if (ok) line = '<em>' + (st.mode === 'eve' ? '경기 전날 도착' : '경기 날 도착') + '</em> ' + (nx ? esc(nx.opp) + '전 준비할 시간이에요.' : '준비할 시간이에요.');
      else if (reason.indexOf('확인할 소식') === 0 && f) line = '<em>' + esc(f.why || '확인할 소식') + '</em> ' + esc(jos(f.from || '누군가', '이', '가')) + ' 보낸 소식이라 멈췄어요. ' + esc(WHY_TIP[f.why] || (f.respond ? '답장이 필요해요.' : 'FM에서 확인해 주세요.')) + (f.deadline && /\d/.test(f.deadline) ? ' <em>기한 ' + esc(f.deadline) + '</em>' : '');
      else if (reason === '멈춤 요청') line = '<em>일시정지</em> 여기서 멈췄어요. 이어서 갈 땐 계속을 눌러요.';
      else if (reason === '선발 명단 확인') line = '<em>선발 명단</em> FM에서 명단을 정하면 이어서 갈게요.';
      else if (reason === 'FM이 답을 기다려요') line = '<em>FM 응답 필요</em> ' + esc(st.fmTask || 'FM 화면을 한 번 봐 주세요.');
      else if (reason === '기자회견') line = '<em>기자회견</em> ' + (cfg().pc ? '수석코치에게 맡기지 못했어요. FM에서 직접 처리해 주세요.' : 'FM에서 마치면 이어서 갈게요. ⏩ 메뉴에서 "기자회견은 수석코치에게 맡기기"를 켤 수 있어요.');
      else if (reason === 'FM이 화면을 계속 보여 줘요') line = '<em>FM 화면 확인</em> ' + esc(stuckLine(st));
      else line = '<em>' + esc(reason || '멈춤') + '</em>' + (st.fmReason ? ' ' + esc(st.fmReason) : '');
      if (!ok && left === 0 && st.state === 'stopped' && st.mode === 'matchday') line += ' <em>오늘이 경기 날</em>이라 진행은 여기까지예요.';
      var canGo = !ok && st.state !== 'blocked' && reason !== '경기 중' && reason !== '선발 명단 확인' && reason !== '경기' && left > 0;
      var fmTask = /^(FM이 답을 기다려요|선발 명단 확인|기자회견|팀 토크|인터뷰|경기|FM이 화면을 계속 보여 줘요|FM이 진행하지 않아요)$/.test(reason);
      P.fmItem = f && f.id ? f : null; P.fmTask = fmTask;
      foot = '<div class="yp-ft"><div class="yp-sy">' + av() + '<div>' + line + '</div></div><div class="yp-bt">' + (!ok && (P.fmItem || fmTask) ? '<button type="button" class="yp-fm" data-ycp="fm" title="FM에서 바로 그 메시지(화면)를 열어요">' + YFMB + 'FM에서 처리하기</button>' : '') + (reason === '선발 명단 확인' ? '<button type="button" data-ycp="squad" title="컨디션·폼·출전 시간을 야고비 스쿼드에서 봐요">👥 스쿼드 보기</button>' : '') + '<button type="button" data-ycp="close">' + (ok ? '좋아요' : '확인했어요') + '</button>'
        + (canGo ? '<button type="button" class="yp-pri" data-ycp="go">계속 ' + (st.mode === 'eve' ? '🌙' : '⏩') + '</button>' : '') + '</div></div>';
    }
    p.innerHTML = '<div class="yp-ph"><span class="yp-md"><span class="yp-dot"></span>' + label + ' · ' + stateTxt + '<i class="yg-lab" title="실험 기능 · 아직 다듬는 중이에요 (설정 → 🧪 실험 기능)">🧪 실험</i>' + '</span><span class="yp-sp">'
      + '<button type="button" class="yp-ib" data-ycp="min" title="작게 접어요 (상태는 계속 보여요)">— 접기</button>'
      + (final ? '<button type="button" class="yp-ib" data-ycp="close" title="닫기">✕</button>'
        : '<button type="button" class="yp-ib yp-pz" data-ycp="pause" title="여기서 멈춰요 (스페이스바)">⏸ 멈추기</button>')
      + '</span></div>'
      + '<div class="yp-dt"><div class="yp-a"><b>' + mdShort(cur) + '</b><small>' + (wd(cur) ? wd(cur) + '요일' : '') + ' · 오늘</small></div><div class="yp-m">' + (opp ? 'vs ' + opp : '') + '<br>' + (left > 0 ? 'D-' + left : st.mode === 'eve' ? '전날' : 'D-DAY') + '</div>'
      + '<div class="yp-c"><b>' + mdShort(target) + '</b><small>' + (st.mode === 'eve' ? '경기 전날' : '경기 날') + (wd(target) ? ' · ' + wd(target) : '') + '</small></div></div>'
      + '<div class="yp-bar">' + bar + '</div>'
      + (hl ? '<div class="yp-hl" title="' + esc(hl.tip || '') + '"><span class="yp-hb"></span>' + esc(hl.t) + (hl.k === 'bad' ? '<small>' + esc(hl.tip) + '</small>' : '') + '</div>' : '')
      + (!final && fmOn() ? '<div class="yp-fmw">⚠️ FM 자동 진행이 켜져 있어요 · FM 환경 설정에서 꺼 주세요</div>' : '')
      + '<div class="yp-cnt"><span>진행 <b>' + (st.steps != null ? st.steps : 0) + '</b>일</span><span>소식 <b>' + items.length + '</b></span>' + (hot.length ? '<span class="yp-w">확인 필요 <b>' + hot.length + '</b></span>' : '') + '</div>'
      + '<div class="yp-fd">' + (rows || '<div class="yp-emp">' + (final ? '새 소식이 없었어요' : 'FM이 다음 날로 넘어가는 중…') + '</div>') + '</div>' + (final ? ptSection(st, nx) : '') + foot;
    if (pmin()) {
      // Folded: one small pill that still shows it is alive (heartbeat), the dates, and why it stopped.
      var short = final ? (ok ? '도착 ⚽' : (hot[0] && hot[0].why) || reason || '멈춤') : hl ? hl.t.replace(' 하루 넘김', '') : '진행 중';
      p.innerHTML = '<div class="yp-pl"><button type="button" class="yp-pb" data-ycp="min" title="펼치기"><span class="yp-dot"></span>' + (st.mode === 'eve' ? '🌙' : '⏩')
        + ' <b>' + mdShort(cur) + '</b> → ' + mdShort(target) + ' <i>' + (left > 0 ? 'D-' + left : 'D-DAY') + '</i>'
        + (!final && hl ? '<span class="yp-hb"></span>' : '') + '<em>' + esc(short) + '</em><u>▾</u></button>'
        + (final ? '<button type="button" class="yp-ib" data-ycp="close" title="닫기">✕</button>' : '<button type="button" class="yp-ib yp-pz" data-ycp="pause" title="여기서 멈춰요 (스페이스바)">⏸</button>') + '</div>';
      if (!P.dragging) place(p);
      return;
    }
    var fdNew = p.querySelector('.yp-fd'); if (fdNew && keep) fdNew.scrollTop = keep;
    if (!P.dragging) place(p);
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
  function onPanel(e) {
    if (P.justDragged && Date.now() - P.justDragged < 300) { e.stopPropagation(); e.preventDefault(); return; }
    var b = e.target.closest('[data-ycp]'); if (!b) return;
    var k = b.getAttribute('data-ycp'), p = document.querySelector('.ycp:not(.ycw)');
    if (k === 'pause') { b.disabled = true; b.textContent = '멈추는 중…'; post('stop'); return; }
    if (k === 'min') { setPmin(!pmin()); if (S.last) panel(S.last, false); return; }
    if (k === 'close') { if (p) p.remove(); setTitle(null, true); return; }
    if (k === 'squad') { try { Y.navGo('squad'); } catch (er) { } return; }
    if (k === 'fm') { b.disabled = true; b.textContent = 'FM 여는 중…'; fmOpen(P.fmTask ? null : P.fmItem, P.fmTask).then(function () { setTimeout(function () { b.disabled = false; b.innerHTML = YFMB + 'FM에서 처리하기'; }, 1500); }); return; }
    if (k === 'go') { var m = S.last && S.last.mode; if (p) p.remove(); if (m) go(m); }
  }

  // ── Space = one step (FM's own key), outside a live match ──
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' && e.key !== ' ') return;
    var t = e.target, tag = t && t.tagName;
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || (t && t.isContentEditable)) return;
    var d = S.d; if (!d || !d.club || liveNow(d) || wonly()) return; // in a match Space is FM's play/pause (mod-subs)
    if (document.querySelector('.cc-ov, .modal, .ov-modal, dialog[open]')) return;
    e.preventDefault();
    if (S.run) { post('stop'); return; }
    go('step');
  });

  // ── options: 기자회견 맡기기 (off by default) · 출전 시간 확인 — in the ⏩ menu and in ⚙️ 설정 ──
  // v5.19.0: 기자회견 맡기기 is not built yet (waits for a recording of FM's own event), so it is hidden and always off.
  var OPTS = [
    // ['pc', '🎤', '기자회견은 수석코치에게 맡기기', '자동 진행 중 기자회견이 오면 멈추지 않고 FM의 "수석코치 보내기"처럼 맡기고 계속 가요 · 기본은 꺼짐'],
    ['quiet', '📥', '소식에는 멈추지 않기', '우려 · 부상 · 보고 같은 소식은 모아 두었다가 도착하면 한 번에 보여 줘요 · FM이 직접 답을 기다릴 때만 멈춰요 · 기본은 꺼짐'], // run-quiet-v1 (idle QA U16: A매치 휴식기)
    ['watch', '👀', 'FM 자동 진행 지켜보기', 'FM에서 직접 진행할 때 날짜와 새 메시지를 야고비에 보여줘요 · 보기만 하고 FM에는 아무것도 보내지 않아요'],
    ['wait', '⏸', 'FM이 기다릴 때 알려주기', '야고비를 보는 동안 FM이 1분 넘게 "계속"을 기다리면 아래쪽에 작은 줄로 알려줘요 · FM에는 아무것도 보내지 않아요'],   // fmwait-v1
    ['pt', '⏱', '경기 전 출전 시간 확인', '경기 전날·당일에 도착하면, 이번에 빠지면 출전 시간 불만으로 번질 선수를 알려줘요']
  ];
  function optRows(kind) {
    var c = cfg();
    return OPTS.filter(function (o) { return !wonly() || o[0] === 'watch' || o[0] === 'wait'; }).map(function (o) {
      return kind === 'ns' || kind === 'st'
        ? '<label class="ns-row' + (kind === 'st' ? ' st-tog" title="' + esc(o[3]) + '" data-sttxt="' + esc((o[2] + ' ' + o[3]).toLowerCase()) : '') + '"><span class="ns-ic">' + o[1] + '</span><span><b>' + o[2] + '</b><small>' + o[3] + '</small></span><input type="checkbox" data-ycopt="' + o[0] + '"' + (c[o[0]] ? ' checked' : '') + '><i class="ns-sw"></i></label>'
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
      if (slot) { slot.classList.add('ycs-sec'); slot.innerHTML = optRows('st'); if (wonly()) { var sh = ov.querySelector('#st-cont .st-sh'); if (sh) { var h3 = sh.querySelector('h3'), sm = sh.querySelector('small'); if (h3) h3.textContent = '👀 FM 진행'; if (sm) sm.textContent = 'FM에서 직접 진행할 때 날짜 · 멈춤 · 새 메시지를 보여줘요'; } } slot.addEventListener('change', function (ev) { onOpt(ev); if (ov.__stRefresh) ov.__stRefresh(); }); if (ov.__stRefresh) ov.__stRefresh(); return; }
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
  function watchTick() {
    var d = S.d, el = document.querySelector('.ycw');
    if (!d || !d.club || S.run || !cfg().watch || liveNow(d)) { if (el) el.remove(); WT.shown = false; WT.date = d && d.gameDate || WT.date;
      // date-sync-v3 (블랙번 7/13: top bar stayed on 7/11 while FM said 7/13): FM's date is still read, slowly, with the watch strip off
      // or while 야고비 runs its own continue, so the top bar never needs the strip to follow FM.
      try { var n3 = Date.now(); if (d && d.club && !liveNow(d) && !document.hidden && n3 - WT.fmAt > 8000) { WT.fmAt = n3; fetch('/api/continue/fm', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.known) { WT.fm = j; dateSync(S.d, Date.now()); } }).catch(function () { }); } } catch (e) { }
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
    if (now - WT.fmAt > (WT.shown ? 2500 : 6000)) {
      WT.fmAt = now;
      fetch('/api/continue/fm', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
        if (!j || !j.known) return; WT.fm = j; FMT.soft = !!j.soft; FMT.forced = !!j.forced;
        if (j.processing && !WT.shown && now - WT.closedAt > 15000 && (FMT.soft || FMT.forced || WT.moveAt)) { WT.shown = true; WT.start = WT.start || WT.date; }
      }).catch(function () { });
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
  // ── fmwait-v1 (FM코리아 12-05: "야고비 안에서 노느라 스페이스바를 안 누르니까 진행이 잘 안 됨") ──
  // While the manager reads 야고비, FM sits on its "계속" button and the days do not move. After a minute of that (야고비
  // in front, FM not working, same date) a slim line under the top bar says so, in plain words: press Space in FM.
  // Read only: nothing is sent to FM. The button only puts the FM window in front (the same as the half-time checklist's
  // "FM으로"); the Space press stays the manager's own. ✕ hides it for 20 minutes; 설정 › FM 진행 turns it off.
  var FW = { since: 0, date: null, st: null, snooze: 0, fm: null, at: 0, key: '' };
  var FW_ASK = /^(NeedAction|NeedHumanManager|NeedHumanManagerAndSaving|PressConference|TeamTalk|FullTimeTeamTalk|TunnelInterview|SubmitTeam|TeamNews|Tactics)$/;
  var FW_WHAT = { PressConference: '기자회견', TeamTalk: '팀 토크', FullTimeTeamTalk: '팀 토크', TunnelInterview: '인터뷰', SubmitTeam: '선발 명단', TeamNews: '선발 명단', Tactics: '선발 명단' };
  var FW_MINI = /[?&](mini|overlay)=1/.test(location.search);
  function fwTick() {
    var d = S.d, now = Date.now();
    if (FW_MINI || !d || !d.club || !cfg().wait || S.run || liveNow(d) || document.hidden || !document.hasFocus() || now < FW.snooze) { FW.since = 0; fwDraw(null); return; }
    // FM's state: the 👀 panel's read when it is fresh, otherwise one small read of our own every 5 s.
    var fm = WT.fm && FW.fm ? ((WT.fm.at || 0) >= (FW.fm.at || 0) ? WT.fm : FW.fm) : (WT.fm || FW.fm);
    if ((!fm || now - (fm.at || 0) > 8000) && now - FW.at > 5000) {
      FW.at = now;
      fetch('/api/continue/fm', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.known) FW.fm = j; }).catch(function () { });
    }
    var st = fm && fm.known && !fm.processing ? String(fm.state || '') : '', kind = st === 'CanContinue' ? 'go' : FW_ASK.test(st) ? 'ask' : null;
    if (!kind || !fm.date) { FW.since = 0; fwDraw(null); return; }
    if (fm.date !== FW.date || st !== FW.st || !FW.since) { FW.date = fm.date; FW.st = st; FW.since = now; }
    var wait = now - FW.since;
    fwDraw(wait >= 60000 ? kind : null, wait, st);
  }
  function fwDraw(kind, ms, st) {
    var el = document.getElementById('yfw');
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
    var hurt = function (p) { return p && (p.injured || inj[p.name]); }, xi = (d.lineup || []).map(function (x) { return by[x.name] || { name: x.name, pos: x.pos }; });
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
      p.innerHTML = '<div class="yp-pl"><button type="button" class="yp-pb" data-ycw="min" title="펼치기"><span class="yp-dot"></span>👀 <b>' + mdShort(cur) + '</b>' + (nx && left != null ? ' <i>' + (left > 0 ? 'D-' + left : 'D-DAY') + '</i>' : '')
        + (busy ? '<span class="yp-hb"></span>' : '') + '<em>' + esc(hot.length ? '확인 필요 ' + hot.length : st) + '</em><u>▾</u></button><button type="button" class="yp-ib" data-ycw="close" title="닫기">✕</button></div>';
      if (!P.dragging) place(p); return;
    }
    var fdOld = p.querySelector('.yp-fd'), keep = fdOld ? fdOld.scrollTop : 0;
    var rows = '', lastDay = null;
    var stopKey = stopFor ? fm.state + '|' + cur : null;
    if (stopKey && WT.toldStop !== stopKey && WT.days > 0) { WT.toldStop = stopKey; try { Y.toast('⏸', 'FM 진행이 멈췄어요', (scr ? '"' + scr + '" 화면' : 'FM 화면') + '을 확인해 주세요'); } catch (er) { } }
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
      + '<div class="yp-cnt"><span>넘어간 날 <b>' + WT.days + '</b>일</span><span>새 메시지 <b>' + WT.items.length + '</b></span>' + (hot.length ? '<span class="yp-w">확인 필요 <b>' + hot.length + '</b></span>' : '') + '</div>'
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
    if (S.run || !S.last || !S.last.date || !d) return;
    var moved = d.gameDate && (days(S.last.date, d.gameDate) || 0) > 0;
    if (!moved && !liveNow(d)) return;
    var p = document.querySelector('.ycp:not(.ycw)'); if (p) { p.remove(); setTitle(null, true); }
    var b = document.querySelector('.ycb'); if (b) b.remove();
  }
  Y.mods.cont = {
    press: function () { go('press'); }, // ht-go-v1: the 경기 중 재개 button at half-time
    tick: function (d) {
      S.d = d; css(); fmTimers(false);
      if (!started) { started = true; peek(); settingsHook(); setInterval(function () { try { stale(S.d); } catch (e) { } }, 4000); setInterval(function () { try { watchTick(); } catch (e) { } try { fwTick(); } catch (e) { } }, 1000); }
      stale(d);
      drawCtl();
    },
    go: go, _state: S, _say: say, _panel: panel, _P: P
  };
})();
