// cast-desk-v1 (jacob 12-22 시안 'A 중계석') → big-pitch-v1 (jacob 12-23 19:36 KST 시안 'A 큰 경기장'): 매치센터 › 경기 중, 배치 '큰 경기장'.
// The board and the match flow are one wide picture (the board keeps its own module; html.mcbig only dresses it), under it
// 경기 기록 + 누적 xG | 우리 선수 on a big pitch (face, 체력 ring, rating, today's note · 표 · 상대 11명) | 순위표 tabs + 타임라인.
// Nothing new is read from FM and nothing runs on a timer: every piece is drawn from the match data the desk already has,
// inside the desk's own render. The first minutes (no numbers yet) show what is known before kick-off instead of empty boxes.
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.cast) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var cn = Y.cleanName || function (s) { return String(s || ''); };
  function last(n) { n = cn(n || ''); var p = n.split(' '); return p[p.length - 1] || n; }
  function f1(v) { return v == null || isNaN(v) ? '–' : (+v).toFixed(1); }
  // rt-zero-v1: FM reports 0 until it has rated a player; that is 'no rating yet', not a red 0.0
  function noZero(L) { return (L || []).map(function (p) { return p && p.rating != null && !(+p.rating > 0) ? Object.assign({}, p, { rating: null }) : p; }); }
  function rc(r) { return r == null ? 'na' : r >= 7.5 ? 'hi' : r >= 7 ? 'mid' : r >= 6.5 ? 'lo' : 'bad'; }   // cons-rt-v1 borders
  function cc(c) { return c == null ? 'na' : c > 72 ? 'ok' : c > 65 ? 'wa' : 'bad'; }                          // mcWatch borders (72 · 65)

  var CSS = ''
    + '.cft{--us:var(--club-acc,var(--acc,#e7ae52));--op:#7f9bc0;--op2:#a9c0df;--g:var(--acc,#e7ae52)}.cst-body{margin-top:8px!important;--us:var(--club-acc,var(--acc,#e7ae52));--op:#7f9bc0;--op2:#a9c0df;--g:var(--acc,#e7ae52);display:grid;gap:10px}'
    + '.cst-body *{box-sizing:border-box}'
    /* event line */
    + '.cst-top{display:flex;align-items:flex-end;gap:16px}.cst-top .ef-seg{display:flex;gap:4px;flex:none;margin-bottom:8px}.cst-top .ef-seg-btn{font-size:12px;padding:3px 10px;white-space:nowrap}.cst-top>small{flex:none;font-size:12px;color:var(--muted,#8a8a8a);margin-bottom:12px}.cst-ev{position:relative;height:42px;margin:0 6px;flex:1;min-width:0}'
    + '.cst-ev .b{position:absolute;left:0;right:0;top:25px;height:6px;border-radius:3px;background:rgba(255,255,255,.09)}'
    + '.cst-ev .b i{position:absolute;left:0;top:0;bottom:0;border-radius:3px;background:linear-gradient(90deg,color-mix(in srgb,var(--g) 70%,#000),var(--g));box-shadow:0 0 10px color-mix(in srgb,var(--g) 55%,transparent)}'
    + '.cst-ev s{position:absolute;top:33px;font-size:11px;color:var(--muted,#8a8a8a);text-decoration:none;transform:translateX(-50%)}'
    + '.cst-ev .e{position:absolute;top:0;transform:translateX(-50%);height:21px;padding:0 8px;border-radius:11px;font-size:12px;font-weight:800;line-height:21px;white-space:nowrap;color:#fff;max-width:200px;overflow:hidden;text-overflow:ellipsis}'
    + '.cst-ev .e.us{background:var(--us)}.cst-ev .e.op{background:#4c6384}.cst-ev .e.y{background:#3a3320;color:#ffd24a;box-shadow:inset 0 0 0 1px #6b5a1a}.cst-ev .e.r{background:#7a1f1f}.cst-ev.two{height:62px}.cst-ev.two .b{top:45px}.cst-ev.two s{top:53px}.cst-ev .e.lo{top:22px}.cst-ev .e.mi{padding:0 5px}.cst-ev .ht{color:var(--ink,#ddd)}'
    /* strip */
    + '.cst-strip{display:grid;grid-template-columns:repeat(6,1fr);border-radius:10px;border:1px solid var(--line,#303030);background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.01));overflow:hidden}'
    + '.cst-strip>div{padding:5px 16px 9px;border-right:1px solid var(--line,#303030);min-width:0}.cst-strip>div:last-child{border-right:0}'
    + '.cst-strip .n{display:flex;justify-content:space-between;align-items:center;height:38px;gap:6px}'
    + '.cst-strip .n b{font-size:28px;font-weight:900;letter-spacing:-.8px;color:#8f8f8f;font-variant-numeric:tabular-nums}.cst-strip .n b.w{color:var(--ink,#f0f0f0)}.cst-strip .n b.w.u{color:color-mix(in srgb,var(--us) 70%,#fff)}.cst-strip .n b.w.o{color:var(--op2)}'
    + '.cst-strip label{font-size:13px;font-weight:700;color:var(--muted,#c0c0c0);text-align:center;white-space:nowrap}.cst-strip label em{font-style:normal;color:var(--g);margin-right:4px}'
    + '.cst-duo{display:flex;height:7px;gap:3px;margin-top:4px}.cst-duo i{display:block;border-radius:2px;min-width:3px}.cst-duo.z i{background:rgba(255,255,255,.1)!important;box-shadow:none!important}.cst-duo .l{background:linear-gradient(90deg,#5d7799,#a9c0df)}.cst-duo .r{background:linear-gradient(90deg,#5d7799,#a9c0df)}.cst-duo .me{background:linear-gradient(90deg,color-mix(in srgb,var(--us) 65%,#fff),var(--us));box-shadow:0 0 9px color-mix(in srgb,var(--us) 50%,transparent)}'
    /* columns */
    + '.cst-g{display:grid;grid-template-columns:minmax(0,760fr) minmax(0,730fr) minmax(0,620fr);gap:12px;align-items:start}'
    + '.cst-col{display:grid;gap:12px;min-width:0}'
    + '.cst-card{border-radius:10px;border:1px solid var(--line,#303030);background:linear-gradient(180deg,rgba(255,255,255,.04),rgba(255,255,255,.012));overflow:hidden;min-width:0}'
    + '.cst-hd{display:flex;align-items:center;gap:10px;height:38px;padding-right:12px;background:linear-gradient(90deg,color-mix(in srgb,var(--g) 15%,transparent),transparent 45%);border-bottom:1px solid var(--line,#303030)}'
    + '.cst-hd:before{content:"";width:6px;align-self:stretch;background:linear-gradient(180deg,color-mix(in srgb,var(--g) 80%,#fff),var(--g))}'
    + '.cst-hd b{font-size:17px;font-weight:850;letter-spacing:-.2px;white-space:nowrap}.cst-hd small{font-size:12.5px;color:var(--muted,#8a8a8a);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cst-hd .r{margin-left:auto;display:flex;gap:5px;flex:none}'
    + '.cst-hd.in{border-top:1px solid var(--line,#303030)}'
    + '.cst-btn{height:26px;padding:0 10px;border-radius:6px;border:0;font:inherit;font-size:12.5px;font-weight:700;color:var(--muted,#b4b4b4);background:rgba(255,255,255,.07);cursor:pointer}.cst-btn.on{background:var(--g);color:#1d1403}'
    + '.cst-rt.hi{background:#1f9d63}.cst-rt.mid{background:#2e7d57}.cst-rt.lo{background:#5a5f66}.cst-rt.bad{background:#c2452f;color:#fff!important}.cst-rt.na{background:#33373d;color:#aaa}'
    + '.cst-c.ok{background:#2fae72;color:#2fae72}.cst-c.wa{background:#e9a11f;color:#e9a11f}.cst-c.bad{background:#e0594b;color:#e0594b}.cst-c.na{background:#555;color:#777}'
    /* rows */
    + '.cst-row{display:grid;align-items:center;height:29px;padding:0 12px;border-bottom:1px solid rgba(255,255,255,.055);font-size:14.5px;column-gap:9px;min-width:0}'
    + '.cst-row>*{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.cst-row.th{height:26px;font-size:12px;color:var(--muted,#868686);font-weight:700}'
    + '.cst-row .p{font-size:11.5px;color:var(--muted,#868686);font-weight:800}.cst-row b{font-weight:750}.cst-row em{font-style:normal;color:var(--muted,#b4b4b4);font-size:13px}'
    + '.cst-row.bad{background:linear-gradient(90deg,rgba(224,89,75,.22),transparent 70%);box-shadow:inset 4px 0 0 #e0594b}'
    + '.cst-row.top{background:linear-gradient(90deg,color-mix(in srgb,var(--g) 17%,transparent),transparent 70%);box-shadow:inset 4px 0 0 var(--g)}'
    + '.cst-men .cst-row{grid-template-columns:52px minmax(86px,150px) minmax(0,1fr) 84px 40px 46px 44px}'
    + '.cst-opp .cst-row{grid-template-columns:52px minmax(120px,230px) 46px minmax(0,1fr)}'
    + '.cst-cb{height:7px;border-radius:2px;background:rgba(255,255,255,.1);position:relative;overflow:hidden}.cst-cb i{position:absolute;left:0;top:0;bottom:0;border-radius:2px}'
    + '.cst-cn{font-weight:800;font-size:13.5px;background:none!important}'
    + '.cst-rt{display:inline-flex;align-items:center;justify-content:center;width:42px;height:24px;border-radius:5px;font-weight:900;font-size:14.5px;color:#fff}'
    + '.cst-up{color:#5fd39c;font-weight:800;font-size:12.5px}.cst-dn{color:#ff8e7e;font-weight:800;font-size:12.5px}.cst-fl{color:var(--muted,#777);font-size:12.5px}'
    + '.cst-y{display:inline-block;width:9px;height:13px;border-radius:2px;background:#ffd24a;vertical-align:-1px;margin-left:5px}.cst-y.rd{background:#e0594b}'
    + '.cst-tag{display:inline-block;height:19px;line-height:19px;padding:0 6px;border-radius:4px;font-size:11px;font-weight:900;background:#e0594b;color:#fff;margin-left:6px;vertical-align:1px}'
    + '.cst-sub{margin:8px 12px 10px;border-radius:8px;border:1px solid #5a2a24;background:linear-gradient(180deg,rgba(224,89,75,.15),rgba(224,89,75,.03));padding:6px 10px 8px}'
    + '.cst-sub h4{margin:0 0 4px!important;font-size:13.5px!important;display:flex;align-items:baseline;gap:8px}.cst-sub h4 small{font-size:12px;font-weight:600;color:var(--muted,#b4b4b4)}.cst-sub .msl-rule{grid-column:1/-1;padding:0 0 1px}.cst .mfl-cap{display:none}.cst .mfl-plot .now.late em{left:auto;right:5px}.cst-sub .mtc-subl{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:5px 8px}.cst-sub .mtc-subl>.msl{margin:0}.cst-sub .mtc-subl>.msl:only-child{grid-column:1/-1}.cst-sub.calm{border-color:var(--line,#303030);background:rgba(255,255,255,.025);font-size:13.5px;color:var(--muted,#b4b4b4);padding:9px 12px}'
    /* middle */
    + '.cst-flow{padding:8px 12px 6px;min-width:0}.cst-flow>h4{display:none}.cst-two{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cst-two>div+div{border-left:1px solid var(--line,#303030)}'
    + '.cst-tl{padding:2px 12px 6px;max-height:190px;overflow:auto}'
    + '.cst-t4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;padding:10px 12px}'
    + '.cst-t4>div{border-radius:8px;background:rgba(255,255,255,.04);border:1px solid var(--line,#303030);padding:8px 10px;min-width:0}'
    + '.cst-t4 label{display:block;font-size:12.5px;color:var(--muted,#b4b4b4);font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.cst-t4 b{display:block;font-size:22px;font-weight:900;line-height:30px;white-space:nowrap}.cst-t4 b i{font-style:normal;color:#666;margin:0 3px}.cst-t4 b .o{color:var(--op2)}.cst-t4 b .u{color:color-mix(in srgb,var(--us) 70%,#fff)}.cst-t4 b .z{color:#999}'
    + '.cst-t4 small{display:block;font-size:12px;color:var(--muted,#8a8a8a);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.cst-t4.two{grid-template-columns:1fr 1fr}'
    + '.cst-wait{margin:0 12px 10px;padding:9px 12px;border-radius:8px;background:rgba(57,197,179,.07);box-shadow:inset 4px 0 0 #39c5b3;font-size:13.5px;line-height:20px;color:var(--ink,#ddd)}'
    /* board flanks */
    + '.cst-fk{display:flex;flex-direction:column;justify-content:center;gap:7px;height:100%;padding:4px 6px;min-width:0}'
    + '.cst-fk h4{margin:0!important;font-size:13px!important;font-weight:800;color:rgba(238,242,248,.66)}'
    + '.cst-fk .big{font-size:26px;font-weight:900;letter-spacing:-.6px;line-height:30px;white-space:nowrap}.cst-fk .big em{font-style:normal;font-size:14px;margin-left:6px}.cst-fk .big em.up{color:#5fd39c}.cst-fk .big em.dn{color:#ff8e7e}'
    + '.cst-fk p{margin:0;font-size:12.5px;line-height:18px;color:rgba(238,242,248,.66);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cst-fk p b{color:var(--ink,#eee)}'
    /* right column: the desk's own tab row and table sit in our column (이대로 끝나면 is on the board's right flank, so its line under the title goes) */
    + '.cst .cst-col .gr-top,.cst .cst-col .gr-leg{display:none}.cst .cst-col .gm-race.full .gm-rr{min-height:0;height:22px}.cst .cst-col .gm-race.full .gm-rr.gr-hd{height:22px}'
    + '.cst-col .dk-ltab{margin:0}.cst-col>.dk-card{margin:0}'
    + '@media (max-width:1700px){.cst-g{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cst-g>.cst-col:nth-child(3){grid-column:1/-1;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}.cst-g>.cst-col:nth-child(3)>.dk-ltab,.cst-g>.cst-col:nth-child(3)>.dk-ltab+:last-child{grid-column:1/-1}.cst-strip .n b{font-size:22px}.cst-strip>div{padding:6px 10px 8px}}'
    + '@media (max-width:1420px){.cst-strip{grid-template-columns:repeat(3,1fr)}.cst-strip>div:nth-child(-n+3){border-bottom:1px solid var(--line,#303030)}.cst-men .cst-row{grid-template-columns:46px minmax(80px,130px) minmax(0,1fr) 60px 38px 44px 40px}}'
    // ── big-pitch-v1 ──
    + '.cbig{--us:var(--sbhc,var(--club-acc,#4c8dff));--op:var(--sbac,#8a94a6);margin-top:0!important;gap:14px}.cbig.aw{--us:var(--sbac,var(--club-acc,#4c8dff));--op:var(--sbhc,#8a94a6)}'
    + '.cbig{--ust:color-mix(in srgb,var(--us) 62%,var(--ink,#fff));--opt:color-mix(in srgb,var(--op) 62%,var(--ink,#fff))}.cbig .u{color:var(--ust)}.cbig .o{color:var(--opt)}'
    + '.cb-flow{position:relative;border-radius:14px;padding:4px 26px 8px;background:var(--panel,#1a1a1a)}'
    + '.cb-fh{display:flex;align-items:baseline;gap:12px;font-size:14px;font-weight:700}.cb-fh .x{margin-left:auto;display:flex;gap:14px;align-items:baseline;font-size:20px;font-weight:900;font-variant-numeric:tabular-nums}.cb-fh small{font-size:12px;font-weight:600;color:var(--muted,#8a8a8a)}'
    + '.cb-w{margin:8px 14px 12px;font-size:14px;color:var(--muted,#b4b4b4)}.cb-flow .cst-t4{padding:10px 0 0}'
    + '#view-game .cb-flow .mfl{display:block;margin:0;padding:0;border:0;background:none}.cb-flow .mfl-side,.cb-flow .mfl-cap{display:none!important}'
    + '#view-game .cb-flow .mfl-plot{height:clamp(108px,9vh,130px);margin:0;background:none;border:0}#view-game .cb-flow .mfl-plot svg{position:absolute;left:0;top:17px;width:100%;height:calc(100% - 34px)}'
    + '.cb-flow .su0{stop-color:var(--flu,var(--us))!important;stop-opacity:1!important}.cb-flow .su1{stop-color:var(--flu,var(--us))!important;stop-opacity:.35!important}.cb-flow .st0{stop-color:var(--flt,var(--op))!important;stop-opacity:1!important}.cb-flow .st1{stop-color:var(--flt,var(--op))!important;stop-opacity:.35!important}'
    // flow-wear-v1: a flow graph bought in the shop coloured only the small xG words in this layout; the graph itself takes its two colours here
    + 'mono #f3f4f6 #6b7280;neon #ff3dbd #00e5ff;sunset #ff7a18 #8b5cf6;ice #38bdf8 #e0f2fe;forest #22c55e #a3a3a3;royal #a78bfa #fbbf24;candy #f472b6 #60a5fa;plasma #e879f9 #22d3ee;rainbow #f472b6 #38bdf8;laser #ff1744 #9ca3af;myst #d8b4fe #7c3aed;nmatch #e879f9 #22d3ee;poster #1d4ed8 #dc2626;emblem #4ade80 #fbbf24'.split(';').map(function (r) { r = r.split(' '); return 'body.ysk-flow-' + r[0] + '{--flu:' + r[1] + ';--flt:' + r[2] + '}'; }).join('')
    + 'body[class*="ysk-flow-"] #view-game .cb-flow .ln.us{stroke:var(--flu)!important;opacity:.95;stroke-width:2.2px}body[class*="ysk-flow-"] #view-game .cb-flow .ln.them{stroke:var(--flt)!important;opacity:.95;stroke-width:2.2px}body.ysk-flow-poster #view-game .cb-flow .mfl-plot :is(b,b *,small,em):not(.now *){color:#1f2937!important;text-shadow:none!important}'
    + '#view-game .cb-flow .ln{stroke:var(--ink,#fff)!important;stroke-width:1.6px;opacity:.5;filter:none!important}'
    + '#view-game .cb-flow .mfl-plot u{font-size:12px;color:var(--muted,#8a8a8a)}'
    + '#view-game .cb-flow .cbf-m{position:absolute;width:0;height:0;transform:none;margin:0;padding:0;background:none;border:0;box-shadow:none;z-index:4;font-size:15px;line-height:18px;font-weight:900;color:var(--ink,#fff)}'
    + '#view-game .cb-flow .cbf-m.us{top:9px;bottom:auto}#view-game .cb-flow .cbf-m.them{top:auto;bottom:27px}'
    + '#view-game .cb-flow .cbf-m>i{position:absolute;left:-8px;top:-8px;width:16px;height:16px;border-radius:50%;background:var(--us)}#view-game .cb-flow .cbf-m.them>i{background:var(--op)}'
    + '#view-game .cb-flow .cbf-m.yellow>i,#view-game .cb-flow .cbf-m.red>i{left:-5px;top:-7px;width:10px;height:14px;border-radius:2px;background:#f7c92e}#view-game .cb-flow .cbf-m.red>i{background:#d0392c}'
    + '#view-game .cb-flow .cbf-m.goal:after{content:"";position:absolute;left:-1px;width:2px;height:clamp(34px,3.4vh,48px);background:var(--us)}#view-game .cb-flow .cbf-m.goal.us:after{top:0}#view-game .cb-flow .cbf-m.goal.them:after{bottom:0;background:var(--op)}'
    + '#view-game .cb-flow .cbf-m>span{position:absolute;left:14px;top:-9px;white-space:nowrap}#view-game .cb-flow .cbf-m.lf>span{left:auto;right:14px}#view-game .cb-flow .cbf-m.yellow>span,#view-game .cb-flow .cbf-m.red>span{font-size:12px;font-weight:600;color:var(--muted,#b4b4b4)}'
    + '.cb-g{display:grid;grid-template-columns:minmax(300px,440fr) minmax(0,1090fr) minmax(360px,520fr);gap:14px;align-items:stretch}'
    + '.cb-g>.cst-col{display:flex;flex-direction:column;gap:14px;min-width:0}.cb-g>.cst-col>*{margin:0}.cbig .cst-card{padding-bottom:12px}'
    + '.cbig .cst-card,.cbig .dk-card{border:0;border-radius:14px;background:var(--panel,#1a1a1a);box-shadow:none}'
    + '.cbig .cst-hd{height:auto;min-height:42px;padding:8px 16px 4px;border:0;background:none}.cbig .cst-hd:before{display:none}.cbig .cst-hd small{font-size:13px}.cbig .cst-btn{height:30px;font-size:13px;border-radius:8px;background:none}.cbig .cst-btn.on{background:var(--soft,rgba(127,127,127,.18));color:var(--ink,#fff)}'
    + '.cb-bars{padding:0 16px;display:flex;flex-direction:column;gap:3px;flex:1;justify-content:space-between}.cb-bars .n{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.cb-bars .n b{font-size:17px;font-weight:700;color:var(--muted,#8f8f8f);font-variant-numeric:tabular-nums;min-width:52px}.cb-bars .n b:last-child{text-align:right}.cbig .cb-bars .n b.w{color:var(--ink,#fff);font-weight:900}.cb-bars label{font-size:14px;color:var(--muted,#b4b4b4)}.cb-bars label em{font-style:normal;margin-right:4px}'
    + '.cb-bars .cst-duo{height:8px;gap:4px}.cb-bars .cst-duo i{border-radius:4px;background:var(--op);box-shadow:none}.cb-bars .cst-duo i.me{background:var(--us);box-shadow:none}'
    + '.cb-seg{padding:0 16px 10px;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;font-size:12px;color:var(--muted,#8a8a8a)}.cb-seg .ef-seg{display:flex;gap:4px}'
    + '.cb-l>.cst-card:first-child{flex:1;display:flex;flex-direction:column}.cb-x{padding:12px 16px!important}#view-game .cb-x .mxg{margin:0;padding:0;border:0;background:none}#view-game .cb-x .ln.us{stroke:var(--us)!important}#view-game .cb-x .ln.them{stroke:var(--op)!important}#view-game .cb-x .mxg-h .us{color:var(--ust)}#view-game .cb-x .mxg-h .them{color:var(--opt)}'
    + '.cb-men{display:flex;flex-direction:column;flex:1}'
    + '.cbp-w{position:relative;flex:1;min-height:var(--ph);margin:4px 14px 0;border-radius:10px;overflow:hidden;--gr:#1f5139;--gr2:#1b4833;background:repeating-linear-gradient(90deg,var(--gr) 0 10%,var(--gr2) 10% 20%);color:#fff}'
    + 'html[data-theme="light"] .cbp-w{--gr:#d9ebdf;--gr2:#cfe4d6;color:var(--ink,#111)}'
    + '.cbp-l{position:absolute;inset:2.5% 1.2%;border:2px solid currentColor;opacity:.28;background:linear-gradient(currentColor,currentColor) 50% 0/2px 100% no-repeat}.cbp-l:before,.cbp-l:after{content:"";position:absolute;top:21%;bottom:21%;width:13.5%;border:2px solid currentColor}.cbp-l:before{left:-2px}.cbp-l:after{right:-2px}'
    + '.cbp{position:absolute;transform:translate(-50%,-34%);width:150px;text-align:center;cursor:pointer;--f:clamp(46px,calc(var(--ph)*.138),78px)}'
    + '.cbp-r{position:relative;width:var(--f);height:var(--f);margin:0 auto;padding:4px;border-radius:50%;--k:#2fae72;background:conic-gradient(var(--k) calc(var(--c)*1%),rgba(127,127,127,.35) 0)}.cbp-r.wa{--k:#e9a11f}.cbp-r.bad{--k:#e0594b}.cbp-r.na{--k:#777}.cbp-r.op{--k:var(--op)}'
    + '#view-game .cbp-r>.cbp-f{width:100%;height:100%;margin:0;border:0;border-radius:50%;object-fit:cover;background:var(--panel,#222);box-shadow:none}#view-game .cbp-r>.cbp-f:not([hidden]){display:grid;place-items:center;overflow:hidden}'
    + '.cbp-r .cst-rt{position:absolute;right:-20px;bottom:-4px;width:40px;font-size:16px;box-shadow:0 0 0 2px var(--gr)}'
    + '.cbp.star .cbp-r{box-shadow:0 0 0 4px color-mix(in srgb,var(--g) 75%,transparent)}'
    + '.cbp>b{display:block;margin-top:4px;font-size:15px;line-height:19px;font-weight:700;white-space:nowrap}.cbp>em{display:block;font-style:normal;font-size:12.5px;line-height:16px;opacity:.82;white-space:nowrap}'
    + '@media (max-height:1340px){.cbp>b{font-size:13.5px;line-height:16px;margin-top:2px}.cbp>em{font-size:11.5px;line-height:14px}.cbp-r .cst-rt{width:36px;height:21px;font-size:14px}}'
    + '.cb-rows{flex:1;padding:0 4px;display:flex;flex-direction:column}.cb-rows .cst-row{flex:1;min-height:34px;font-size:15.5px}.cb-rows .cst-row.th{flex:none}'
    + '.cbig .cst-sub{margin:12px 14px 0;border:0;background:var(--soft,rgba(127,127,127,.1))}'
    + '.cb-t{flex:1;display:flex;flex-direction:column}.cb-t .cst-tl{flex:1 1 0;min-height:150px;max-height:none}.cb-ss{display:flex;gap:10px;align-items:baseline;padding:8px 16px 0;font-size:13px;color:var(--muted,#b4b4b4)}.cb-ss p{margin:0}.cb-ss b{color:var(--ink,#eee)}'
    + '@media (max-width:1540px){.cb-g{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cb-c{grid-column:1/-1;grid-row:1}}'
    + '.cbp .cst-y{display:inline-block!important}'
    + '.cbig .cst-tl{align-content:start}'
    /* glance-v1 (jacob 12-25 '너무 한눈에 안 들어와'): the first minutes keep the empty chart low and the six season rows together */
    + '.cb-flow.q{padding-bottom:6px}.cb-flow.q .cb-w{margin:2px 0 4px}.cb-flow.q .cb-fh>.u{display:none}'
    + '.cb-bars.e{flex:none;gap:14px;justify-content:flex-start}.cb-pre{margin-top:auto;padding:14px 16px 0}.cb-pre>small{font-size:12px;color:var(--muted,#8a8a8a)}.cb-pre .cst-t4.two{padding:6px 0 0;grid-template-columns:1fr}.cb-pre .cst-t4 b{font-size:18px;line-height:26px}.cb-pre .cst-t4 small{white-space:normal}'
    + '#view-game .cbp-r>.cbp-no{background:color-mix(in srgb,var(--op) 45%,var(--panel,#222));font-size:calc(var(--f)*.42);font-weight:900;line-height:1;color:var(--ink,#fff)}'
    + '.cbig .cst-sub .mtc-subl{grid-template-columns:repeat(auto-fit,minmax(215px,1fr))}'
    + '#view-game .cb-x .mfl-plot{height:104px}.cb-bars .n{line-height:20px}.cb-bars .n b,.cb-bars label{line-height:20px}.cb-bars .cst-duo{margin-top:2px;height:7px}'
    + '.cbig{--ph:clamp(410px,calc(100vh - 850px),690px)}html[data-uiskin="claude-white"] .cbig{--ph:clamp(410px,calc(100vh - 960px),600px)}'
    /* more-v1 (jacob 12-25 '밑에 정보들 더 넣기') */
    + '.cb-more{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:14px}.cb-more.n4{grid-template-columns:repeat(4,minmax(0,1fr))}.cb-more.n3{grid-template-columns:repeat(3,minmax(0,1fr))}.cb-more.n2{grid-template-columns:repeat(2,minmax(0,1fr))}.cb-more.n1{grid-template-columns:1fr}.cb-more .cst-card{margin:0;display:flex;flex-direction:column;min-width:0}'
    + '.cbm-ld,.cbm-op{flex:1;display:flex;flex-direction:column;justify-content:space-between;padding:0 16px}.cbm-ld>div,.cbm-op>div{display:grid;align-items:center;gap:8px;min-height:27px;font-size:14px;border-top:1px solid var(--hair,rgba(127,127,127,.18))}.cbm-ld>div:first-child,.cbm-op>div:first-child{border-top:0}'
    + '.cbm-ld>div{grid-template-columns:auto minmax(0,1fr) auto minmax(0,1fr) auto}.cbm-ld b{font-size:15px;font-weight:700;color:var(--muted,#b4b4b4);font-variant-numeric:tabular-nums;min-width:26px}.cbm-ld b.w{color:var(--ink,#fff);font-weight:900}.cbm-ld .r{text-align:right}.cbm-ld span,.cbm-op b,.cbm-op em{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cbm-ld label{font-size:13px;color:var(--muted,#b4b4b4)}'
    + '.cbm-op>div{grid-template-columns:28px minmax(0,auto) minmax(0,1fr) 42px;min-height:32px}.cbm-op>div>i{font-style:normal;font-weight:800;font-size:13px;color:var(--opt,var(--muted));text-align:center}.cbm-op b{font-size:15px}.cbm-op em{font-style:normal;font-size:13px;color:var(--muted,#b4b4b4)}'
    + '.cbm-q{flex:1;display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:8px;padding:2px 16px 0;min-height:150px}.cbm-q>div{display:grid;grid-template-rows:1fr 22px 1fr;border-radius:8px;min-height:0}.cbm-q>.on{background:var(--soft,rgba(127,127,127,.12))}.cbm-q>.no{opacity:.45}.cbm-q span{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-height:0;gap:2px}.cbm-q span.o{flex-direction:column-reverse}.cbm-q span i{display:block;width:62%;min-height:2px;border-radius:3px;background:var(--us);flex:0 1 auto}.cbm-q span.o i{background:var(--op)}.cbm-q small{font-size:12px;line-height:15px;font-variant-numeric:tabular-nums;color:var(--ink,#ddd);flex:none}.cbm-q label{display:flex;justify-content:center;align-items:center;gap:3px;font-size:12px;color:var(--muted,#b4b4b4);white-space:nowrap}.cbm-q label em{font-style:normal;font-size:11px}'
    + '#view-game .cb-o .gm-sc{margin:0;padding:12px 16px 0;border:0}.cb-o .gm-s{font-size:14px}'
    + '@media (max-width:1899px){.cb-more.n5{grid-template-columns:repeat(6,minmax(0,1fr))}.cb-more.n5>*{grid-column:span 2}.cb-more.n5>:nth-child(n+4){grid-column:span 3}}'
    + '@media (max-width:1540px){.cb-more.n4,.cb-more.n3{grid-template-columns:repeat(2,minmax(0,1fr))}}'
    + '.cbig.mo{--ph:clamp(430px,calc(100vh - 960px),690px)}@media (max-height:1460px){.cbig.mo .cbp>b{font-size:13.5px;line-height:16px;margin-top:2px}.cbig.mo .cbp>em{font-size:11.5px;line-height:14px}.cbig.mo .cbp-r .cst-rt{width:36px;height:21px;font-size:14px}}html[data-uiskin="claude-white"] .cbig.mo{--ph:clamp(430px,calc(100vh - 1070px),600px)}'
    + '#view-game .cbig .dk-card{border:0!important;border-radius:14px!important}.cbig .cb-bars .n b.w{color:var(--ink,#fff)!important}'
    + '@media (max-width:1700px){#view-game .cbig .gr-wdl,#view-game .cbig .gr-sub{display:none!important}#view-game .cbig .gm-rr{grid-template-columns:18px 20px 20px minmax(0,1fr) 38px 26px 32px 28px!important}}'
    + '.cb-flow:not(:has(.mfl-plot)) .cb-fh>.u{visibility:hidden}'
    + '#view-game .cb-flow .mk.sub{font-size:0!important;opacity:1!important}#view-game .cb-flow .mk.sub:before{content:"교체";font-size:11px;font-weight:700;color:var(--muted,#b4b4b4)}#view-game .cb-flow .mk.sub small{font-size:11px!important;margin-left:3px}'
    /*board*/
    + 'body.mcbig{--cbP:var(--panel,#1a1a1a);--cbI:var(--ink,#fff);--cbM:var(--muted,#b4b4b4)}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh-wrap{margin:0!important;gap:0}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh{--hh:var(--sbhc,#4c8dff);--aa:var(--sbac,#8a94a6);position:relative;overflow:hidden;margin:0!important;padding:12px 28px 10px!important;border:0!important;border-radius:14px 14px 0 0!important;box-shadow:none!important;color:var(--cbI,#fff);background:linear-gradient(90deg,color-mix(in srgb,var(--hh) 30%,var(--cbP,#1a1a1a)) 0,var(--cbP,#1a1a1a) 40% 60%,color-mix(in srgb,var(--aa) 30%,var(--cbP,#1a1a1a)) 100%)!important}'
    + 'body.mcbig .cb-flow{border-radius:0 0 14px 14px;background:linear-gradient(90deg,color-mix(in srgb,var(--sbhc,#4c8dff) 30%,var(--cbP,#1a1a1a)) 0,var(--cbP,#1a1a1a) 40% 60%,color-mix(in srgb,var(--sbac,#8a94a6) 30%,var(--cbP,#1a1a1a)) 100%)}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh :is(.sbfm-bg,.sbfm-top,.sbfm-inf){display:none!important}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-meta{position:absolute;left:28px;right:28px;bottom:12px;z-index:3;display:flex;align-items:center;pointer-events:none;margin:0!important;padding:0!important;width:auto;height:auto;gap:6px;border:0!important;background:none!important}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-meta>*{pointer-events:auto}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-meta .sbh-gs{margin-right:auto!important;display:flex!important;flex:0 1 auto}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-meta .ls2{height:26px;padding:0 9px;border:0!important;background:color-mix(in srgb,var(--cbI,#fff) 8%,transparent)!important;font-size:12px;font-weight:600;color:var(--cbM,#b4b4b4)}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-main.sbh-main{background:none!important;box-shadow:none!important;border:0!important;border-radius:0!important;min-height:0!important;margin:0!important;grid-template-columns:minmax(172px,15%) minmax(0,1fr) auto minmax(0,1fr) minmax(172px,15%)!important;grid-template-rows:auto!important;column-gap:0!important;align-items:start!important}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-main>*{grid-row:1!important}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-fl{border:0!important;background:none!important;box-shadow:none!important;padding:0!important;height:auto!important;border-radius:0!important;overflow:visible!important;align-self:start!important}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-fl .cst-fk{justify-content:flex-start;padding:0;gap:6px;height:auto}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-fl.r .cst-fk{align-items:flex-end;text-align:right}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .cst-fk h4,body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .cst-fk p{color:var(--cbM,#b4b4b4)!important;font-weight:600}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .cst-fk p{font-size:14px;line-height:20px}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .cst-fk p b{color:var(--cbI,#fff)!important;font-size:15px}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .cst-fk .big{font-size:38px;line-height:44px;color:var(--cbI,#fff)!important}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .cst-fk .big em{font-weight:700;font-size:16px;margin-left:8px}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .cst-fk .bt{display:flex;align-items:center;gap:8px}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .cst-fk .bt b{font-size:18px}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-tm.sbh-tm{margin:0!important;padding:0 clamp(12px,1.2vw,26px)!important;overflow:visible;box-shadow:none!important;color:var(--cbI,#fff)!important;align-self:start!important}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-tm:before,body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-tm:after{display:none!important}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-nm{font-size:clamp(22px,1.75vw,40px)!important;font-weight:850!important;line-height:1.15!important;letter-spacing:-.8px;color:var(--cbI,#fff)!important;text-shadow:none!important}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-tm :is(.sbh-ts,.sbh-sl,.sbh-sl b){color:var(--cbI,#fff)!important;text-shadow:none!important}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-cr,body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-cr :is(img,.ini){width:clamp(72px,5.2vw,116px)!important;height:clamp(72px,5.2vw,116px)!important}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-ctr{padding:0 10px!important;display:flex!important;flex-direction:column;align-items:center}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-sc{order:0;transform:none!important;padding:0!important;background:none!important;box-shadow:none!important;color:var(--cbI,#fff)!important;font-size:clamp(70px,5.1vw,112px)!important;font-weight:850!important;line-height:1!important;letter-spacing:-3px}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-sc :is(u,b){transform:none!important;color:inherit!important;font-weight:inherit!important;text-shadow:none!important;line-height:1!important}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-sc b{font-size:.42em!important;font-weight:300!important;opacity:.6;margin:0 .3em}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-clk{order:1;position:static!important;margin:2px 0 0!important;background:none!important;clip-path:none!important;color:var(--cbI,#fff)!important;font-size:22px!important;font-weight:850}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-clk em{color:inherit!important;font-size:inherit!important}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-co{width:fit-content;max-width:calc(100% - 240px);margin:6px auto 0!important;padding:7px 12px 7px 10px!important;border:0!important;border-radius:40px!important;flex-wrap:nowrap!important;gap:10px!important;height:auto!important;align-items:center;background:color-mix(in srgb,var(--cbI,#fff) 9%,var(--cbP,#1a1a1a))!important;font-size:15px}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-co .sbh-cox{position:static!important;order:9;margin:0 0 0 6px;transform:none!important}'
    + 'body.mcbig #sbSlim.sbs-pulse .sbh:after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(100deg,transparent 30%,color-mix(in srgb,var(--cbI,#fff) 28%,transparent) 50%,transparent 70%);animation:mcbS 1.3s both}@keyframes mcbS{from{transform:translateX(-100%)}to{transform:translateX(100%)}}@media (prefers-reduced-motion:reduce){body.mcbig #sbSlim.sbs-pulse .sbh:after{display:none}}'
    + 'body.mcbig #main#main #view-game .mtc-live.cst{padding:0;margin:0;border:0;background:none;box-shadow:none;overflow:visible}body.mcbig #main #sbSlim{margin-bottom:0!important}body.mcbig #sbSlim#sbSlim#sbSlim .sbh-wrap{padding-bottom:0!important}'
    + '@media (max-width:1540px){body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-main.sbh-main{grid-template-columns:204px minmax(0,1fr) auto minmax(0,1fr) 204px!important}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-tm.sbh-tm{padding:0 14px!important}}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-cap{background:color-mix(in srgb,var(--cbI,#fff) 12%,transparent)!important;box-shadow:none!important;color:var(--cbI,#fff)!important}'
    + 'body.mcbig #view-game .gm-top.gm-top.gm-top{margin:0!important;border:0!important;border-radius:0!important}'
    + '@media (max-width:1900px){body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-meta{position:static;order:0;justify-content:center;min-height:0!important}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-meta .sbh-gs{margin:0 auto 6px!important}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-meta .sbh-gs:empty{display:none!important}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-meta .ls2{position:absolute;right:28px;bottom:12px}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-meta .ls2+.ls2{right:112px}}'
    /* co-room-v1 (PC 12-23, half-time): a long 비서 line keeps clear of the buttons at the bottom right (2, or 3 at half-time) */
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-co{max-width:calc(100% - 380px)}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh:has(.pz) .sbh-co{max-width:calc(100% - 640px)}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-co>span{-webkit-line-clamp:7}'
    + '@media (max-width:1900px){body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-meta .ls2.pz{right:172px}}'
    + '@media (max-width:1540px){body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-co.sbh-co{max-width:100%;margin-bottom:36px!important}}'
    + '@media (min-width:1901px){body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh:has(.sbh-gs>*) .sbh-co{max-width:calc(100% - 1010px)}}'
    + '@media (min-width:1901px){body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh:has(.sbh-gs>*):has(.pz) .sbh-co{max-width:calc(100% - 830px);position:relative;left:96px}}'
    + 'html[data-uiskin=claude-note] body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-nm{font-size:clamp(22px,1.5vw,40px)!important}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-sl{overflow:visible!important}'
    + 'body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-co>*{flex:none}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-co>span{flex:0 1 auto}body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-co .co-av{min-width:26px}'
    + 'html[data-theme=light][data-uiskin=claude-classic] body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-co>span{color:#23262d!important}html[data-theme=light][data-uiskin=claude-classic] body.mcbig #sbSlim#sbSlim#sbSlim#sbSlim .sbh .sbh-co .co-nx{color:#704300!important}'   // the big board is light here, so its 비서 line needs dark letters
    // ── full time (cast-ft-v1): the same frame after the whistle ──
    + '.cft{display:grid;gap:12px;min-width:0}.cft .cst-g{grid-template-columns:minmax(0,760fr) minmax(0,730fr) minmax(0,620fr)}'
    + '.cft-sc{display:flex;flex-wrap:wrap;justify-content:center;gap:6px 18px;font-size:15px;font-weight:800;margin:-4px 0 0}.cft-sc span.op{color:var(--op2)}.cft-sc small{font-weight:600;color:var(--muted,#b4b4b4);font-size:13px;margin-left:4px}'
    + '.cft-wait{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-height:42px;padding:6px 14px;border-radius:10px;border:1px solid rgba(242,177,52,.45);background:linear-gradient(90deg,rgba(242,177,52,.18),rgba(242,177,52,.04));font-size:14.5px;font-weight:800}'
    + '.cft-wait u{width:10px;height:10px;border-radius:50%;background:var(--g);box-shadow:0 0 10px var(--g);animation:cftp 1.6s ease-in-out infinite}@keyframes cftp{50%{opacity:.35}}.cft-wait small{font-weight:600;font-size:13px;color:var(--muted,#b4b4b4)}'
    + '.cft-mom{display:flex;gap:14px;align-items:center;padding:12px 14px;background:linear-gradient(100deg,rgba(242,177,52,.20),rgba(242,177,52,0) 70%);min-width:0}'
    + '.cft-mom .ph{width:84px;height:84px;border-radius:50%;flex:none;overflow:hidden;box-shadow:0 0 0 3px var(--g),0 0 20px rgba(242,177,52,.45);background:#2b2b2b;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:900}'
    + '.cft-mom .ph>*{width:84px!important;height:84px!important;border-radius:50%;object-fit:cover}.cft-mom .tx{min-width:0;flex:1}'
    + '.cft-mom .tag{display:inline-block;font-size:11px;font-weight:900;background:var(--g);color:#1d1403;border-radius:4px;padding:1px 7px;margin-bottom:3px}'
    + '.cft-mom h3{margin:0;font-size:27px;line-height:31px;font-weight:900;letter-spacing:-.6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.cft-mom p{margin:2px 0 0;font-size:13.5px;color:var(--ink,#ddd)}'
    + '.cft-mom .big{font-size:48px;font-weight:900;color:var(--g);letter-spacing:-2px;flex:none}'
    + '.cft .cst-row.f{grid-template-columns:50px minmax(90px,1fr) minmax(0,1.2fr) 44px 58px;height:31px}.cft .cst-row.f small.in{font-size:10.5px;font-weight:800;background:#1f7a52;color:#fff;border-radius:3px;padding:1px 5px;margin-left:5px}'
    + '.cft .cst-row.f.out{opacity:.72}.cft .dv{font-size:12.5px;font-weight:800;white-space:nowrap}.cft .dv.up{color:#2fae72}.cft .dv.dn{color:#e0594b}.cft .dv.eq{color:var(--muted,#777);font-weight:600}'
    + '.cft-gr{display:flex;gap:14px;align-items:center;padding:12px 14px}.cft-gr .g{width:76px;height:76px;border-radius:12px;flex:none;display:flex;align-items:center;justify-content:center;font-size:44px;font-weight:900;background:linear-gradient(180deg,#f7c455,#e9a11f);color:#1d1403}'
    + '.cft-gr .t{min-width:0;font-size:16px;line-height:23px;font-weight:700}.cft-gr .t small{display:block;font-size:12.5px;color:var(--muted,#b4b4b4);font-weight:600;margin-top:2px}.cft-gr .t .coach-box,.cft-gr .t>div{margin:0}'
    + '.cft-two{display:grid;grid-template-columns:1fr 1fr;gap:10px;padding:0 14px 12px}.cft-two>div{padding:9px 12px;border-radius:6px;font-size:14px;line-height:21px}.cft-two h5{margin:0 0 3px;font-size:13px;font-weight:900}.cft-two p{margin:0}'
    + '.cft-two .ok{box-shadow:inset 4px 0 0 #2fae72;background:rgba(47,174,114,.08)}.cft-two .fx{box-shadow:inset 4px 0 0 #e9a11f;background:rgba(233,161,31,.08)}'
    + '.cft-pad{padding:10px 14px 12px;min-width:0}.cft-pad>h4:first-child,.cft-pad .mtc-review>h4{display:none}'
    + '.cst-g.two{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cst-g.two>.cst-col:last-child{grid-column:auto!important}.cft-bare{margin:10px 0 0;padding:9px 14px;border-radius:8px;background:var(--soft,rgba(127,127,127,.12));font-size:13.5px;color:var(--muted,#b4b4b4)}'
    + '.cft-gl{padding:4px 14px 10px}.cft-g1{display:grid;grid-template-columns:52px 1fr auto;gap:10px;align-items:center;padding:8px 8px;border-radius:8px;margin-top:4px}'
    + '.cft-g1.us{background:linear-gradient(90deg,color-mix(in srgb,var(--us) 26%,transparent),transparent 85%)}.cft-g1 .m{font-size:21px;font-weight:900;text-align:right}.cft-g1 b{font-size:18px;font-weight:850}.cft-g1.op b{color:var(--op2);font-size:16px}'
    + 'body.own-shell :is(.cft,.cst-body){--op:#5b7699;--op2:#3f5f8c}body.own-shell :is(.cst-strip .n b.w.u,.cst-t4 b .u){color:var(--us)}'
    + '.cft-g1 small{display:block;font-size:13px;color:var(--muted,#b4b4b4)}.cft-g1 .sc{padding:2px 9px;border-radius:5px;background:rgba(127,127,127,.22);font-weight:900;font-size:14px}'
    + '.cft-tb{padding:4px 0 2px}.cft-tb .r{display:grid;grid-template-columns:34px minmax(0,1fr) 38px 44px 46px;align-items:center;height:30px;padding:0 14px;font-size:14.5px;border-bottom:1px solid rgba(255,255,255,.055)}'
    + '.cft-tb .r.me{background:linear-gradient(90deg,rgba(242,177,52,.22),transparent);box-shadow:inset 3px 0 0 var(--g);font-weight:800}.cft-tb .r b{font-weight:800}.cft-tb .r em{font-style:normal;color:var(--muted,#999);font-size:13px;text-align:right}.cft-tb .r strong{text-align:right;font-size:15.5px}'
    + '.cft-tb p{margin:0;padding:8px 14px 10px;font-size:13.5px;color:var(--muted,#b4b4b4)}'
    + '.cft details{margin:0 14px 10px}.cft details>summary{cursor:pointer;font-size:13.5px;font-weight:700;color:var(--muted,#b4b4b4);padding:4px 0}'
    + '.cft-more{display:flex;gap:10px;flex-wrap:wrap;padding:12px 14px}.cft-more>*{flex:1 1 150px}'
    + '.cft .cst-col>*{grid-column:auto!important;grid-row:auto!important;min-width:0;margin:0!important}.cft .cr-plan{margin:0}.cft .cr-plan>h5{display:none}.cft .cr-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0}'
    + '.gx-cft .gmd-sb .mtc-meta,.gx-cft .gmd-sb .gmd-lastc,.gx-cft .gmd-sb .sbh-tl,.gx-cft .gmd-sb .sbh-st{display:none!important}.cft .cst-card>details{margin:0 14px 10px}.cft-pit>*{margin-left:auto!important;margin-right:auto!important}.cft-pit .mtc-pitch{margin-left:auto;margin-right:auto}.gx-cft .gmd-sb .sbfm-top{margin-bottom:12px}.gx-cft .gmd-sb .gm-lasth{margin-top:4px}.cft-two>div{align-content:start}.cft-gr .g.g-B{background:linear-gradient(180deg,#4fc58d,#2fae72)}.cft-gr .g.g-C{background:linear-gradient(180deg,#a9c0df,#7f9bc0)}.cft-gr .g.g-D,.cft-gr .g.g-F{background:linear-gradient(180deg,#e0705f,#b8412f);color:#fff}.cft .cst-row.f.nd{grid-template-columns:50px minmax(90px,1fr) minmax(0,1.2fr) 44px}'
    + '@media (min-width:1101px) and (max-width:1700px){.cft .cst-g>.cst-col:nth-child(3)>.s642{grid-row:span 3!important}}'
    + '@media (max-width:1700px){.cft .cst-g{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cft .cst-g>.cst-col:nth-child(3){grid-column:1/-1;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}}'
    + '@media (max-width:1100px){.cft .cst-g,.cft .cst-g>.cst-col:nth-child(3){grid-template-columns:minmax(0,1fr)}.cft-two{grid-template-columns:1fr}}';
  function css() { if (document.getElementById('cst-css')) return; var s = document.createElement('style'); s.id = 'cst-css'; s.textContent = CSS; document.head.appendChild(s); }

  // ---- data ----
  var GRP = { GK: 0, SW: 1, CB: 1, LB: 1, RB: 1, LWB: 1, RWB: 1, CDM: 2, DM: 2, CM: 3, LM: 3, RM: 3, CAM: 4, AM: 4, LW: 4, RW: 4, ST: 5, CF: 5 };
  function posOf(P, p) {
    var k = '';
    try { k = (Y.mcBitPos && Y.mcBitPos(p)) || ''; } catch (e) { }
    if (!k) { var n = cn(p.name), lu = (P.d.lineup || []).filter(function (x) { return x && cn(x.name) === n; })[0]; if (lu && lu.pos) k = lu.pos; }
    if (!k) { var sq = (P.d.squad || []).filter(function (x) { return x && cn(x.name) === cn(p.name); })[0]; if (sq && sq.pos) k = String(sq.pos).split(/[ ,/]/)[0]; }
    try { if (k && Y.posName) k = Y.posName(k) || k; } catch (e) { }
    return k;
  }
  function posLbl(k) { try { return k && Y.fm642 ? Y.fm642(k) : (k || ''); } catch (e) { return k || ''; } }
  function onPitch(L) { return (L || []).filter(function (p) { return p && p.name && !p.gone && p._mtOff !== true && !(p.off != null && !isNaN(p.off)) && !p.red; }); }
  function note(p, max) {
    var b = [];
    if (p.goals > 0) b.push('골 ' + p.goals); if (p.assists > 0) b.push('도움 ' + p.assists); if (p.saves > 0) b.push('선방 ' + p.saves);
    if (p.shots > 0) b.push('슛 ' + p.shots); if (p.keyPasses > 0) b.push('키패스 ' + p.keyPasses); if (p.dribbles > 2) b.push('돌파 ' + p.dribbles); if (p.tackles > 0) b.push('태클 ' + p.tackles);
    if (p.passes >= 10 && b.length < (max || 2)) b.push('패스 ' + Math.round((p.passesOk || 0) / p.passes * 100) + '%');
    return b.slice(0, max || 2).join(' · ');
  }
  // rating now against about five minutes ago (kept in memory for this match only)
  var TR = { id: '', by: {} };
  function trend(id, min, p) {
    if (TR.id !== id) { TR.id = id; TR.by = {}; }
    if (p.rating == null || min == null) return 0;
    var k = cn(p.name), A = TR.by[k] || (TR.by[k] = []), z = A[A.length - 1];
    if (!z || z[0] !== min) { A.push([min, +p.rating]); if (A.length > 14) A.shift(); }
    var ref = null; for (var i = A.length - 1; i >= 0; i--) { if (min - A[i][0] >= 5) { ref = A[i]; break; } }
    if (!ref && A.length > 1 && min - A[0][0] >= 3) ref = A[0];
    return ref ? Math.round((+p.rating - ref[1]) * 10) / 10 : 0;
  }
  function stat(P, home, k) { var s = home ? P.st.hStats : P.st.aStats, h = P.st.hStats || {}, a = P.st.aStats || {};
    if (k === 'ChancesCreated' && !+h[k] && !+a[k] && (+h.TotalShots || 0) + (+a.TotalShots || 0) >= 5) return null;   // as mcSt in app.js: FM sent no figure
    return s && s[k] != null && !isNaN(s[k]) ? +s[k] : null; }
  function tableRow(P, mine) {
    var T = P.d.table || [], m = P.m, lg = mine ? (P.mh ? m.homeLogo : m.awayLogo) : (P.mh ? m.awayLogo : m.homeLogo), nm = mine ? (P.mh ? m.home : m.away) : (P.mh ? m.away : m.home);
    return T.filter(function (r) { return r && (mine ? r.mine : false); })[0] || (lg != null ? T.filter(function (r) { return r && r.logo === lg; })[0] : null) || T.filter(function (r) { return r && r.team === nm; })[0] || null;
  }
  function odds(P) {
    try {
      if (!Y.winRates || !Y.winAt) return null;
      var m = P.m, R = Y.winRates(P.d, m, P.mh), u = +(P.mh ? m.hs : m['as']) || 0, t = +(P.mh ? m['as'] : m.hs) || 0, ru = 0, rt = 0;
      (P.mh ? m.hMen : m.aMen || []).forEach(function (p) { if (p && p.red) ru++; }); (P.mh ? m.aMen : m.hMen || []).forEach(function (p) { if (p && p.red) rt++; });
      var xu = stat({ st: m }, P.mh, 'ExpectedGoals'), xt = stat({ st: m }, !P.mh, 'ExpectedGoals'), a = Y.winAt(R, Math.min(94, P.min || 0), u, t, ru, rt, xu, xt != null ? xt : null);
      return a && a.length === 3 && !isNaN(a[0]) ? { w: a[0], d: a[1], l: a[2], R: R } : null;
    } catch (e) { return null; }
  }

  // ---- pieces ----
  function evLine(P) {
    var min = Math.max(0, Math.min(P.min || 0, 96)), W = 96, x = function (t) { return Math.max(2, Math.min(98, t / W * 100)); }, lane = [-9, -9], two = false, px1 = 100 / Math.max(700, Math.min(1900, (window.innerWidth || 1600) - 330));   // ev-lane-v1: two rows above the bar; a chip with no room in either keeps only its sign (name in the tooltip)
    var E = (P.L.ev || []).filter(function (e) { return e && e.t != null && !isNaN(e.t) && /^(goal|red|yellow)$/.test(e.k || ''); }).sort(function (a, b) { return a.t - b.t; }).slice(-12);
    var h = E.map(function (e) {
      var us = !!e.home === !!P.mh, px = x(+e.t), nm = last(e.who || ''), hw = Math.min(200, (/[가-힣]/.test(nm) ? 13 : 7.6) * nm.length + (e.k === 'goal' ? 58 : 34)) / 2 * px1, i = px - hw > lane[0] ? 0 : px - hw > lane[1] ? 1 : -1, mini = i < 0;
      if (mini) { hw = 12 * px1; i = px - hw > lane[0] ? 0 : px - hw > lane[1] ? 1 : lane[0] <= lane[1] ? 0 : 1; px = Math.min(98.5, Math.max(px, lane[i] + hw)); } px = Math.max(hw, Math.min(100 - hw, px)); lane[i] = px + hw + 4 * px1; var lo = i === 1; if (lo) two = true;
      var cls = e.k === 'goal' ? (us ? 'us' : 'op') : e.k === 'red' ? 'r' : 'y', ic = e.k === 'goal' ? '⚽ ' : '■ ';
      return '<span class="e ' + cls + (lo ? ' lo' : '') + (mini ? ' mi' : '') + '" style="left:' + px.toFixed(1) + '%" title="' + esc((e.who || '') + ' ' + Math.round(e.t) + "'" + (e.ast ? ' · 도움 ' + e.ast : '')) + '">' + (mini ? ic.trim() : ic + (e.k === 'goal' ? Math.round(e.t) + "' " : '') + esc(nm)) + '</span>';
    }).join('');
    return '<div class="cst-ev' + (two ? ' two' : '') + '"><div class="b"><i style="width:' + (min / W * 100).toFixed(1) + '%"></i></div>' + h
      + [0, 15, 30, 45, 60, 75, 90].map(function (t) { return '<s style="left:' + (t / W * 100).toFixed(1) + '%">' + (t === 45 ? 'HT' : t + "'") + '</s>'; }).join('') + '</div>';
  }
  function duo(a, b, meRight, lbl, fmt, pre) {
    var t = (a || 0) + (b || 0), fa = t > 0 ? (a || 0) / t : .5, eq = a === b, lw = a > b, rw = b > a;
    return '<div><div class="n"><b class="' + (eq || lw ? 'w ' : '') + (meRight ? 'o' : 'u') + '">' + fmt(a) + '</b><label>' + (pre ? '<em>' + pre + '</em>' : '') + lbl + '</label><b class="' + (eq || rw ? 'w ' : '') + (meRight ? 'u' : 'o') + '">' + fmt(b) + '</b></div>'
      + '<div class="cst-duo' + (t > 0 ? '' : ' z') + '"><i class="l' + (meRight ? '' : ' me') + '" style="flex:' + fa.toFixed(3) + '"></i><i class="r' + (meRight ? ' me' : '') + '" style="flex:' + (1 - fa).toFixed(3) + '"></i></div></div>';
  }
  function tiles(P, early, O, all) {
    var meR = !P.mh, out = '', int = function (v) { return v == null ? '–' : String(Math.round(v)); }, pc = function (v) { return v == null ? '–' : Math.round(v) + '%'; }, x2 = function (v) { return v == null ? '–' : (+v).toFixed(2); };
    if (early) {
      // nothing counted yet: what the season says about the two sides (table + the pre-match model), home on the left as on the board
      var hr = tableRow(P, P.mh), ar = tableRow(P, !P.mh), per = function (r, k) { return r && +r.played > 0 ? (+r[k] || 0) / +r.played : null; }, fp = function (r) { var f = String(r && r.form || '').slice(-5), s = 0; for (var i = 0; i < f.length; i++) s += f[i] === 'W' ? 3 : f[i] === 'D' ? 1 : 0; return f ? s : null; };
      var xr = O ? (P.mh ? [O.R[0], O.R[1]] : [O.R[1], O.R[0]]) : [null, null], wr = O ? (P.mh ? [O.w, O.l] : [O.l, O.w]) : [null, null];
      out = duo(hr && hr.pos != null ? +hr.pos : null, ar && ar.pos != null ? +ar.pos : null, meR, '리그 순위', function (v) { return v == null ? '–' : v + '위'; }, '시즌').replace(/flex:[\d.]+/g, 'flex:.5')
        + duo(per(hr, 'points'), per(ar, 'points'), meR, '경기당 승점', x2, '시즌') + duo(per(hr, 'gf'), per(ar, 'gf'), meR, '경기당 득점', x2, '시즌') + duo(per(hr, 'ga'), per(ar, 'ga'), meR, '경기당 실점', x2, '시즌')
        + duo(fp(hr), fp(ar), meR, '최근 5경기 승점', int, '') + duo(xr[0], xr[1], meR, '예상 xG', x2, '경기 전');
    } else {
      var g = function (k) { return [stat(P, true, k), stat(P, false, k)]; }, T = [['TotalPossession', '점유율', pc], ['TotalShots', '슈팅', int], ['ShotsOnTarget', '유효 슈팅', int], ['ExpectedGoals', 'xG', x2], ['ChancesCreated', '만든 기회', int], ['PassCompletionPercentage', '패스 성공', pc]].concat(all ? [['Corners', '코너킥', int], ['FoulsMade', '파울', int], ['Offsides', '오프사이드', int], ['TackleCompleted', '태클 성공', int]] : []);
      out = T.map(function (t) { var v = g(t[0]); if (all && t[0] !== 'ShotsOnTarget' && T.indexOf(t) > 5 && v[0] == null && v[1] == null) return ''; return v[0] == null && v[1] == null ? '<div><div class="n"><b>–</b><label>' + t[1] + '</label><b>–</b></div><div class="cst-duo z"><i class="l" style="flex:.5"></i><i class="r" style="flex:.5"></i></div></div>' : duo(v[0], v[1], meR, t[1], t[2], ''); }).join('');
    }
    return out;
  }
  function strip(P, early, O) { return '<div class="cst-strip">' + tiles(P, early, O) + '</div>'; }
  // our eleven on a pitch lying on its side (our goal left). The places come from the desk's own shape (mcShapeHtml).
  function sqOf(P, p) { var n = cn(p.name); return (P.d.squad || []).filter(function (x) { return x && cn(x.name) === n; })[0] || {}; }
  function pitch(P, men, shape, opp) {
    var by = {}, best = null, re = /class="mx-p[^"]*"[^>]*?left:([\d.]+)%;top:([\d.]+)%[^>]*?data-pid="([^"]*)"/g, mm, h = '', n = 0, tx = document.createElement('textarea');
    men.forEach(function (p) { by[cn(p.name)] = p; if (p.rating != null && (!best || p.rating > best.rating)) best = p; });
    while ((mm = re.exec(shape || ''))) {
      tx.innerHTML = mm[3]; var p = by[cn(tx.value)]; if (!p) continue; n++;
      var x = Math.max(6.5, Math.min(91, 7 + (90 - mm[2]) / 72 * 82)), y = Math.max(13, Math.min(83, 48 + (mm[1] - 50) * .95)), id = p.id != null ? p.id : sqOf(P, p).id, face = '';
      if (!opp) try { face = Y.faceHtml(id, p.name, 'cbp-f'); } catch (e) { }
      h += '<div class="cbp' + (p === best && p.rating >= 7.5 ? ' star' : '') + '" data-pid="' + esc(p.name) + '" title="' + esc(cn(p.name) + (!opp && p.cond != null ? ' · 체력 ' + Math.round(p.cond) + '%' : '')) + '" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%">'
        + '<div class="cbp-r ' + (opp ? 'op' : cc(p.cond)) + '" style="--c:' + (opp ? 100 : p.cond == null ? 0 : Math.round(p.cond)) + '">' + (face || '<span class="cbp-f cbp-no">' + esc(opp && p.no != null ? p.no : last(p.name).charAt(0)) + '</span>') + '<span class="cst-rt ' + rc(p.rating) + '">' + f1(p.rating) + '</span></div>'
        + '<b>' + esc(last(p.name)) + (p.yellow ? '<i class="cst-y"></i>' : '') + (p._inj ? '<span class="cst-tag">부상</span>' : '') + '</b><em>' + (esc(note(p, 2)) || '&nbsp;') + '</em></div>';
    }
    return n >= 7 ? '<div class="cbp-w"><i class="cbp-l"></i>' + h + '</div>' : '';
  }
  function menRows(P, men, id) {
    var best = null; men.forEach(function (p) { if (p.rating != null && (!best || p.rating > best.rating)) best = p; });
    var L = men.map(function (p, i) { var k = posOf(P, p); return { p: p, k: k, g: GRP[k] != null ? GRP[k] : 3, i: i }; }).sort(function (a, b) { return a.g - b.g || a.i - b.i; });
    return '<div class="cst-row th"><span>자리</span><span>선수</span><span>오늘 기록</span><span>체력</span><span></span><span style="text-align:center">평점</span><span>변화</span></div>'
      + L.map(function (o) {
        var p = o.p, tr = trend(id, P.min, p), bad = (p.cond != null && p.cond <= 65) || p._inj, c = cc(p.cond);
        return '<div class="cst-row' + (bad ? ' bad' : p === best && p.rating >= 7.5 ? ' top' : '') + '" data-pid="' + esc(p.name) + '" title="' + esc(cn(p.name)) + '"><span class="p">' + esc(posLbl(o.k)) + '</span><b>' + esc(last(p.name)) + (p.yellow ? '<i class="cst-y"></i>' : '') + (p._inj ? '<span class="cst-tag">부상</span>' : '') + '</b><em>' + esc(note(p, 2) || '–') + '</em>'
          + (p.cond != null ? '<div class="cst-cb"><i class="cst-c ' + c + '" style="width:' + Math.max(3, Math.min(100, p.cond)) + '%"></i></div><span class="cst-cn cst-c ' + c + '">' + Math.round(p.cond) + '%</span>' : '<span></span><span></span>')
          + '<span style="text-align:center"><span class="cst-rt ' + rc(p.rating) + '">' + f1(p.rating) + '</span></span>' + (tr >= .1 ? '<span class="cst-up">▲' + tr.toFixed(1) + '</span>' : tr <= -.1 ? '<span class="cst-dn">▼' + (-tr).toFixed(1) + '</span>' : '<span class="cst-fl">–</span>') + '</div>';
      }).join('');
  }
  var VK = 'yagobi.v6.bigview';
  function view() { try { var v = localStorage.getItem(VK); return v === 'list' || v === 'opp' ? v : 'pitch'; } catch (e) { return 'pitch'; } }
  function setView(v) { try { localStorage.setItem(VK, v); } catch (e) { } }
  function oppMen(P) { return noZero(onPitch(P.mh ? P.m.aMen : P.m.hMen)); }
  function top1(L) { return L.filter(function (p) { return p.rating != null; }).sort(function (a, b) { return b.rating - a.rating; })[0] || null; }
  function oppRows(P, L) {
    var t = top1(L), danger = t && (t.rating >= 7.5 || t.goals > 0) ? t : null;
    return L.map(function (p, i) { var k = posOf(P, p); return { p: p, k: k, g: GRP[k] != null ? GRP[k] : 3, i: i }; }).sort(function (a, b) { return a.g - b.g || a.i - b.i; }).map(function (o) {
      var p = o.p;
      return '<div class="cst-row' + (p === danger ? ' bad' : '') + '" title="' + esc(cn(p.name)) + '"><span class="p">' + esc(posLbl(o.k)) + '</span><b>' + esc(last(p.name)) + (p.yellow || p.red ? '<i class="cst-y' + (p.red ? ' rd' : '') + '"></i>' : '') + (p === danger ? '<span class="cst-tag">위험</span>' : '') + '</b><span style="text-align:center"><span class="cst-rt ' + rc(p.rating) + '">' + f1(p.rating) + '</span></span><em>' + esc(note(p, 3) || '') + '</em></div>';
    }).join('');
  }
  // 경기 흐름, wide: the desk's own chart (mcFlow) with its goals as named pins. Ours stand on top, theirs hang below; a name with no room keeps the pin.
  function flow(P) {
    var E = P.L.ev || [], px1 = 100 / Math.max(700, (window.innerWidth || 1600) - 180);
    // goal-name-v1 (PC 12-23: a card in the goal's minute took its place, 'Vicente' lost its first letter): goals claim their room first, cards take what is left
    var RE = /<b class="mk (goal|yellow|red) (us|them)" style="left:([\d.]+)%" data-t="([^"]*)"([^>]*)>([\s\S]*?)<\/b>/g, held = { us: [], them: [] }, who = {}, at = [];
    var box = function (k, sd, x, t) {
      var id = k + sd + t, e = E.filter(function (v) { return v && v.k === k && String(v.t) === t && (!!v.home === !!P.mh) === (sd === 'us'); })[who[id] = (who[id] == null ? -1 : who[id]) + 1] || {};
      var nm = last(e.who || ''), g = k === 'goal', w = ((/[가-힣]/.test(nm) ? 15 : 9) * nm.length + (g ? 44 : 16)) * px1, lf = x + w > 98;
      return { nm: nm, lf: lf, l: lf ? x - w : x - px1 * 8, z: lf ? x + px1 * 8 : x + w };
    };
    var free = function (sd, b) { return b.nm && !held[sd].some(function (h) { return b.l < h[1] + px1 * 4 && h[0] < b.z + px1 * 4; }); };
    [true, false].forEach(function (goals) {
      var n = -1; (P.flow || '').replace(RE, function (a, k, sd, x, t) {
        n++; if ((k === 'goal') !== goals) return a;
        var b = box(k, sd, +x, t), near = !goals && held[sd].some(function (h) { return h[2] && Math.abs(h[2] - +x) < px1 * 15; });
        b.room = free(sd, b) && !near; b.near = near; held[sd].push(b.room ? [b.l, b.z, goals ? +x : 0] : [+x - px1 * 8, +x + px1 * 8, goals ? +x : 0]); at[n] = b; return a;
      });
    });
    var n = -1;
    return (P.flow || '').replace(RE, function (a, k, sd, x, t, rest) {
      var b = at[++n];
      return '<b class="mk cbf-m ' + k + ' ' + sd + (b.lf ? ' lf' : '') + '" style="left:' + x + '%' + (b.near ? ';margin-left:-17px' : '') + '" data-t="' + t + '"' + rest + '><i></i>' + (b.room ? '<span>' + esc(b.nm) + (k === 'goal' ? ' ' + Math.round(+t) + "'" : '') + '</span>' : '') + '</b>';
    });
  }
  function season(P, men) {
    var by = {}; men.forEach(function (p) { by[cn(p.name)] = p; });
    var one = function (k, u) { var b = null; (P.d.squad || []).forEach(function (p) { if (!p || !p.name) return; var v = (+p[k] || 0) + (+((by[cn(p.name)] || {})[k]) || 0); if (v > 0 && (!b || v > b.v)) b = { n: p.name, v: v }; }); return b ? '<b>' + esc(last(b.n)) + '</b> ' + b.v + u : ''; };
    var h = [one('goals', '골'), one('assists', '도움')].filter(Boolean).join(' · ');
    return h ? '<div class="cb-ss"><span>시즌 득점·도움</span><p>' + h + '</p></div>' : '';
  }
  function preBox(P, O) {
    var m = P.m, opp = P.mh ? m.away : m.home, me = tableRow(P, true), th = tableRow(P, false), c = [];
    var nx = (P.d.next || []).filter(function (x) { return x && x.opp && (x.opp === opp || String(opp).indexOf(x.opp) === 0 || String(x.opp).indexOf(opp) === 0); })[0], mt = nx && nx.meetings && nx.meetings[0];
    if (mt) c.push('<div><label>직전 맞대결</label><b>' + (mt.gf | 0) + '<i>–</i>' + (mt.ga | 0) + ' ' + (mt.res === 'W' ? '승' : mt.res === 'L' ? '패' : '무') + '</b><small>' + esc(String(mt.date || '').replace(/-/g, '.')) + (mt.home != null ? ' · ' + (mt.home ? '홈' : '원정') : '') + '</small></div>');
    if (th && +th.played > 0) c.push('<div><label>상대 ' + esc(opp || '') + '</label><b>' + (th.pos != null ? th.pos + '위' : '–') + '</b><small>경기당 ' + ((+th.gf || 0) / +th.played).toFixed(1) + '골 · 실점 ' + ((+th.ga || 0) / +th.played).toFixed(1) + (th.form ? ' · ' + esc(String(th.form).slice(-5).replace(/W/g, '승').replace(/D/g, '무').replace(/L/g, '패')) : '') + '</small></div>');
    if (me && +me.played > 0) c.push('<div><label>우리 팀</label><b>' + (me.pos != null ? me.pos + '위' : '–') + ' · ' + (me.points | 0) + '점</b><small>경기당 ' + ((+me.gf || 0) / +me.played).toFixed(1) + '골 · 실점 ' + ((+me.ga || 0) / +me.played).toFixed(1) + (me.form ? ' · ' + esc(String(me.form).slice(-5).replace(/W/g, '승').replace(/D/g, '무').replace(/L/g, '패')) : '') + '</small></div>');
    return c.length ? '<div class="cst-t4 two">' + c.join('') + '</div>' : '';
  }
  // The board's two sides. Left: the match and the best man of each side. Right: where we would stand if it ended now
  // (no win %: jacob 12-08 '승리 확률 out everywhere', 12-22 '예상말고').
  function flankL(P, men, opp) {
    var m = P.m, dt = /(\d{4})-(\d\d)-(\d\d)/.exec(String(m.date || P.d.gameDate || '')), line = [m.comp || '', dt ? (+dt[2]) + '월 ' + (+dt[3]) + '일' : '', P.mh ? '홈' : '원정'].filter(Boolean).join(' · ');
    var row = function (l, p) { return p ? '<p class="bt">' + l + ' <b>' + esc(last(p.name)) + '</b><span class="cst-rt ' + rc(p.rating) + '">' + f1(p.rating) + '</span></p>' : ''; };
    return '<div class="cst-fk"><h4>' + esc(line) + '</h4>' + row('우리 최고', top1(men)) + row('상대 최고', top1(opp)) + '</div>';
  }
  function flankR(P) {
    var pj = null; try { var m = P.m; pj = Y.liveProj ? Y.liveProj(P.d, m, +(P.mh ? m.hs : m['as']) || 0, +(P.mh ? m['as'] : m.hs) || 0) : null; } catch (e) { pj = null; }
    var T = pj && pj.T, me = T ? T.filter(function (r) { return r && r.mine; })[0] : null; if (!me) return '';
    var base = tableRow(P, true), mv = base && base.pos != null ? base.pos - me.pos : 0, i = T.indexOf(me), up = T[i - 1], dn = T[i + 1], gap = function (n) { return n ? n + '점 차' : '승점 같음'; };
    return '<div class="cst-fk"><h4>이대로 끝나면</h4><div class="big">' + me.pos + '위' + (mv > 0 ? '<em class="up">▲' + mv + '</em>' : mv < 0 ? '<em class="dn">▼' + (-mv) + '</em>' : '<em>그대로</em>') + '<em>' + (me.points | 0) + '점</em></div>'
      + '<p>' + (up ? '위 <b>' + esc(up.team) + '</b> ' + gap(up.points - me.points) : '<b>선두</b>') + '</p>' + (dn ? '<p>아래 <b>' + esc(dn.team) + '</b> ' + gap(me.points - dn.points) + '</p>' : '') + '</div>';
  }

  // more-v1 (jacob 12-25 22:53 '위 배치는 같게하고 밑에 정보들 더 넣기'): cards under the desk with what the match read already carries and no
  // other box here shows: the best man of each side per count, the men to watch over there, xG by quarter, the finer team numbers, the other grounds.
  function moreLead(P) {
    var H = P.m.hMen || [], A = P.m.aMen || [], num = function (v) { return v == null || isNaN(v) ? 0 : +v; }, x = function (k) { return function (p) { return num((p.x || {})[k]); }; }, f = function (k) { return function (p) { return num(p[k]); }; };
    var top = function (L, g) { var b = null; L.forEach(function (p) { if (!p || !p.name) return; var v = g(p); if (v > 0 && (!b || v > b.v)) b = { n: last(p.name), v: v }; }); return b; };
    var R = [['슈팅', f('shots')], ['키패스', f('keyPasses')], ['성공한 패스', f('passesOk')], ['볼 되찾기', x('PossessionWon')], ['공중볼 따냄', f('aerialOk')], ['뛴 거리', f('km'), 1]].map(function (r) {
      var h = top(H, r[1]), a = top(A, r[1]); if (!h && !a) return '';
      var t = function (o) { return o ? (r[2] ? o.v.toFixed(1) + 'km' : o.v) : '–'; }, w = h && a ? (h.v > a.v ? 1 : a.v > h.v ? 2 : 0) : h ? 1 : 2;
      return '<div><b class="' + (w === 1 ? 'w' : '') + '">' + t(h) + '</b><span>' + (h ? esc(h.n) : '') + '</span><label>' + r[0] + '</label><span class="r">' + (a ? esc(a.n) : '') + '</span><b class="r' + (w === 2 ? ' w' : '') + '">' + t(a) + '</b></div>';
    }).filter(Boolean);
    return R.length < 3 ? '' : '<div class="cst-hd"><b>부문별 1위</b><small>' + esc(P.m.home || '') + ' · ' + esc(P.m.away || '') + '</small></div><div class="cbm-ld">' + R.join('') + '</div>';
  }
  function moreOpp(P, opp) {
    var L = opp.filter(function (p) { return p.rating != null; }).sort(function (a, b) { return (b.goals || 0) - (a.goals || 0) || b.rating - a.rating || (b.shots || 0) - (a.shots || 0); }).slice(0, 5); if (L.length < 3) return '';
    return '<div class="cst-hd"><b>눈여겨볼 상대</b><small>골과 평점 순</small></div><div class="cbm-op">' + L.map(function (p) {
      return '<div><i>' + esc(p.no != null ? p.no : posLbl(posOf(P, p))) + '</i><b>' + esc(last(p.name)) + (p.yellow ? '<i class="cst-y"></i>' : '') + '</b><em>' + esc(note(p, 3) || '') + '</em><span class="cst-rt ' + rc(p.rating) + '">' + f1(p.rating) + '</span></div>'; }).join('') + '</div>';
  }
  function moreQuarter(P) {
    var S = P.L.pts || [], now = P.min || 0, T = function (q) { return q.hf === 1 ? Math.min(q.t || 0, 45) : q.t || 0; };   // first-half added time stays in 30–45
    if (S.length && S[S.length - 1].hf === 1) now = Math.min(now, 44.9); if (S.length < 3) return '';
    // cumulative xG at a minute; null when this window was not read near that minute (야고비 opened mid-match)
    var at = function (t) { if (t <= 0) return [0, 0]; var b = null; S.forEach(function (p) { if (T(p) <= t) b = p; }); return b && t - T(b) <= 4 ? [+(P.mh ? b.hx : b.ax) || 0, +(P.mh ? b.ax : b.hx) || 0] : null; };
    var Q = [0, 15, 30, 45, 60, 75].map(function (a, i) { var z = i === 5 ? 200 : a + 15, o = { a: a, b: a + 15, on: now >= a && now < z, u: null, t: null }; if (now <= a && a) return o; var s = at(a), e = now < z ? at(now) : at(z); if (s && e) { o.u = Math.max(0, e[0] - s[0]); o.t = Math.max(0, e[1] - s[1]); }
      var g = function (us) { return (P.L.ev || []).filter(function (v) { return v && v.k === 'goal' && (!!v.home === !!P.mh) === us && (i === 0 || T(v) > a) && T(v) <= z; }).length; }; o.gu = g(true); o.gt = g(false); return o; });
    if (!Q.some(function (q) { return q.u != null; })) return '';
    var mx = .25; Q.forEach(function (q) { mx = Math.max(mx, q.u || 0, q.t || 0); });
    var bar = function (v, c) { return '<span class="' + c + '">' + (v == null ? '' : '<small>' + v.toFixed(2) + '</small><i style="height:' + Math.round(v / mx * 100) + '%"></i>') + '</span>'; }, ball = function (n) { return n ? '<em>⚽' + (n > 1 ? n : '') + '</em>' : ''; };
    return '<div class="cst-hd"><b>15분마다 만든 기회</b><small>xG · 위가 우리</small></div><div class="cbm-q">' + Q.map(function (q) { return '<div class="' + (q.on ? 'on' : '') + (q.u == null ? ' no' : '') + '">' + bar(q.u, 'u') + '<label>' + (q.gu ? '<b class="u">' + ball(q.gu) + '</b>' : '') + q.a + '–' + q.b + "'" + (q.gt ? '<b class="o">' + ball(q.gt) + '</b>' : '') + '</label>' + bar(q.t, 'o') + '</div>'; }).join('') + '</div>';
  }
  function moreStats(P) {
    var int = function (v) { return v == null ? '–' : String(Math.round(v)); }, km = function (v) { return v == null ? '–' : Math.round(v) + 'km'; }, r2 = function (v) { return v == null ? '–' : (+v).toFixed(2); }, meR = !P.mh, S = { st: P.m };
    var R = [['FinalThirdPasses', '상대 진영 패스', int], ['ProgressivePasses', '앞으로 찌른 패스', int], ['CrossesCompleted', '크로스 성공', int], ['ShotsBlockedDefending', '몸으로 막은 슛', int], ['DistanceRan', '팀이 뛴 거리', km], ['AverageRatingFloat', '팀 평균 평점', r2]].map(function (t) { var h = stat(S, true, t[0]), a = stat(S, false, t[0]); return !h && !a ? '' : duo(h, a, meR, t[1], t[2], ''); }).filter(Boolean);
    return R.length < 3 ? '' : '<div class="cst-hd"><b>더 자세한 기록</b><small>경기 전체</small></div><div class="cb-bars">' + R.join('') + '</div>';
  }
  var MO = { k: '', c: [] };   // worked out once per match minute (and on a goal): distance and passes move on every read, and nobody reads them by the second
  function more(P, opp, card) {
    var m = P.m, k = [m.date, m.home, m.away, m.hs, m['as'], P.min, (P.L.ev || []).length, P.mh, !!P.oth, P.oth && P.d && P.d.liveMatch ? (P.d.liveMatch.scores || []).map(function (x) { return x ? x.hs + '-' + x['as'] : ''; }).join() : ''].join('|');   // the other grounds move without our match moving (PC 12-25: 0-0 here, 1-0 in the table)
    if (MO.k !== k) MO = { k: k, c: [['cbmld', moreLead(P)], ['cbmop', moreOpp(P, opp)], ['cbmq', moreQuarter(P)], ['cbmst', moreStats(P)], ['cboth', P.oth ? P.oth() : '']] };
    var C = MO.c.filter(function (c) { return c[1]; });
    return C.length ? '<div class="cb-more n' + C.length + '">' + C.map(function (c) { return card(c[0], 'cst-card' + (c[0] === 'cboth' ? ' cb-o' : ''), c[1]); }).join('') + '</div>' : '';
  }

  // P: { d, m, mh, L:{pts,ev}, st (stats for the picked range), efHead, min, shape, flow, xg, tl, watch, right, block }
  function ownLive(P, over) {
    var t = null; try { t = Y.ownUi && Y.ownUi() && Y.mods[document.documentElement.getAttribute('data-uiskin')]; return t && t.live ? t.live(P, over) || '' : ''; } catch (e) { return ''; }
  }
  function desk(P) {
    css();
    var m = P.m, id = [m.date || '', m.home || '', m.away || ''].join('|'), men = noZero(onPitch(Y.mcMarkCopy ? Y.mcMarkCopy(P.mh ? m.hMen : m.aMen) : (P.mh ? m.hMen : m.aMen))), opp = oppMen(P);
    var O = odds(P), noNum = stat({ st: m }, true, 'TotalShots') == null && stat({ st: m }, false, 'TotalShots') == null, early = (P.min || 0) < 4 || noNum, quiet = (P.L.pts || []).length < 3;
    var rated = men.filter(function (p) { return p.rating != null; }), subs = men.filter(function (p) { return p.on != null || p._cameOn; }).length;
    // cast-mem-v1: big pieces go through the match-centre block patcher, so a clock tick alone does not parse them into a throwaway tree every second.
    var card = function (key, cls, h) { return P.block ? P.block(key, cls, h) : '<div class="' + cls + '">' + h + '</div>'; };
    var us = P.mh ? m.home : m.away, xu = stat({ st: m }, P.mh, 'ExpectedGoals'), xo = stat({ st: m }, !P.mh, 'ExpectedGoals'), x2 = function (v) { return v == null ? '–' : (+v).toFixed(2); }, pre = early ? preBox(P) : '';
    var hero = card('cbflow', 'cb-flow' + (quiet ? ' q' : ''), '<div class="cb-fh"><b class="u">↑ ' + esc(us || '우리 팀') + ' 쪽이 밀어붙인 시간</b>' + (xu != null || xo != null ? '<span class="x"><small>xG</small><b class="' + (P.mh ? 'u' : 'o') + '">' + x2(P.mh ? xu : xo) + '</b><b class="' + (P.mh ? 'o' : 'u') + '">' + x2(P.mh ? xo : xu) + '</b></span>' : '') + '</div>'
      + (quiet ? '<p class="cb-w">흐름 그래프는 기록이 조금 더 모이면 이 자리에 그려져요.</p>' : flow(P)));
    var own = ownLive(P); if (own) hero = card('cbflow', 'cb-flow cplv', own);   // comp-set-v1: a competition theme draws the board and the flow as one picture of its own
    var V = view(), vb = function (v, t) { return '<button type="button" class="cst-btn' + (V === v ? ' on' : '') + '" aria-pressed="' + (V === v) + '" data-cstview="' + v + '">' + t + '</button>'; }, pt = V === 'pitch' ? pitch(P, men, P.shape) : V === 'opp' ? pitch(P, opp, P.oshape, true) : '';
    var mid = '<div class="cst-hd"><b>' + (V === 'opp' ? '상대 선수' : '우리 선수') + '</b><small>' + (V === 'opp' ? esc((P.mh ? m.away : m.home) || '')  : esc([(/data-ip="([^"]*)"/.exec(P.shape || '') || [])[1] || (function () { try { return Y.liveShape && Y.liveShape(P.d); } catch (e) { return null; } })() /* cast-shape-v1 (PC 12-23 M5: 큰 경기장 said 4-2-3-1, the season's most used, while 3+3 · 기본 · 하프타임 said today's 4-3-3) */ || P.d.formation || '', rated.length ? '평균 ' + (rated.reduce(function (a, p) { return a + (+p.rating); }, 0) / rated.length).toFixed(1) : '', '교체 ' + subs + '명'].filter(Boolean).join(' · ')) + (pt ? ' · 얼굴 둘레가 체력' : '')) + '</small><div class="r">' + vb('pitch', '경기장') + vb('list', '표') + (opp.length ? vb('opp', '상대 ' + opp.length + '명') : '') + '</div></div>'
      + (V === 'opp' && opp.length && !pt ? '<div class="cb-rows cst-opp">' + oppRows(P, opp) + '</div>' : pt || '<div class="cb-rows cst-men">' + menRows(P, men, id) + '</div>')
      + (P.watch ? '<div class="cst-sub">' + P.watch + '</div>' : '<div class="cst-sub calm">' + (rated.length ? '지금은 바꿀 선수가 없어요. 체력 72% 이하, 경고, 낮은 평점이면 여기에 떠요.' : '평점은 3분쯤부터 나와요. 지친 선수와 교체 후보는 이 자리에 떠요.') + '</div>');
    var st = '<div class="cst-hd"><b>경기 기록</b>' + (early ? '<small>첫 장면 전까지는 시즌 기록</small>' : '') + '</div>' + (early ? '' : '<div class="cb-seg">' + (P.efHead || '') + '</div>') + '<div class="cb-bars' + (early ? ' e' : '') + '">' + tiles(P, early, O, true) + '</div>' + (pre ? '<div class="cb-pre"><small>경기 전 기록</small>' + pre + '</div>' : '');
    var tl = '<div class="cst-hd"><b>타임라인</b><small>최근 장면이 위</small></div>' + ((P.L.ev || []).length ? '<div class="cst-tl mtc-tl">' + (P.tl || '') + '</div>' : '<p class="cb-w">아직 골, 카드, 교체가 없어요.</p>') + season(P, men);
    var mo = early ? '' : more(P, opp, card);
    return { l: flankL(P, men, opp), r: flankR(P), body: '<div class="cst-body cbig' + (P.mh ? '' : ' aw') + (mo ? ' mo' : '') + '">' + hero + '<div class="cb-g"><div class="cst-col cb-l">' + card('cbst', 'cst-card', st) + (P.xg ? card('cbxg', 'cst-card cb-x', P.xg) : '') + '</div><div class="cst-col cb-c">' + card('cmen', 'cst-card cb-men', mid) + '</div><div class="cst-col cb-r">' + (P.right || '') + card('cbtl', 'cst-card cb-t', tl)+ '</div></div>' + mo + '</div>' };
  }
  // ── full time: A 결과 한 장 (jacob 12-22). P = { d, r, mh, ev, wait, board, R, U, head, good, fix, plan, flow, pitch, top5, tl, share, extra, full } ──
  function ftDesk(P) {
    css();
    var r = P.r, d = P.d, mh = !!P.mh, ev = (P.ev || []).filter(function (e) { return e && e.t != null && !isNaN(e.t); });
    var Q = { d: d, m: r, st: r, mh: mh, L: { ev: ev }, min: 96 };
    var goals = ev.filter(function (e) { return e.k === 'goal'; }).sort(function (a, b) { return a.t - b.t; });
    var sc = goals.length ? '<div class="cft-sc">' + goals.map(function (e) { var us = !!e.home === mh; return '<span class="' + (us ? 'us' : 'op') + '">⚽ ' + esc(last(e.who || '')) + ' ' + Math.round(e.t) + "'" + (e.ast ? '<small>도움 ' + esc(last(e.ast)) + '</small>' : '') + '</span>'; }).join('') + '</div>' : '';
    var hasSt = !!(r.hStats || r.aStats), own = ownLive(Q, true), top = (own ? '<div class="cb-flow cplv">' + own + '</div>' : P.board || '') + (ev.length ? '<div class="cst-top">' + evLine(Q) + '</div>' : '')
      + (P.wait ? '<div class="cft-wait"><u></u>FM에서 최종 기록을 받는 중이에요<small>지금 숫자와 평점은 경기 끝날 때의 마지막 값이에요 · 비서 평가와 평소 대비는 도착하면 이 자리에서 바로 채워져요</small></div>' : '')
      + (hasSt ? strip(Q, false, null) : '');
    // players: best first, the men who went off last
    var men = ((mh ? r.hMen : r.aMen) || []).filter(function (p) { return p && p.name; }), U = P.U || {};
    var gone = function (p) { return p._mtOff === true || (p.off != null && !isNaN(p.off)); }, came = function (p) { return !!p._cameOn || (p.on != null && !isNaN(p.on) && +p.on > 0); };
    var L = men.slice().sort(function (a, b) { return (gone(a) ? 1 : 0) - (gone(b) ? 1 : 0) || (b.rating || 0) - (a.rating || 0); });
    var best = men.filter(function (p) { return p.rating != null; }).sort(function (a, b) { return b.rating - a.rating; })[0];
    var hasU = P.wait || men.some(function (p) { return p.rating != null && U[cn(p.name)] != null; });   // no usual rating for anyone yet → no column of dashes
    var dv = function (p) { if (!hasU) return ''; if (P.wait) return '<span class="dv eq">받는 중</span>'; var u = U[cn(p.name)], x = p.rating != null && u != null ? p.rating - u : null; return x == null ? '<span class="dv eq">–</span>' : x >= 0.3 ? '<span class="dv up" title="평소 ' + f1(u) + '">▲' + x.toFixed(1) + '</span>' : x <= -0.3 ? '<span class="dv dn" title="평소 ' + f1(u) + '">▼' + (-x).toFixed(1) + '</span>' : '<span class="dv eq" title="평소 ' + f1(u) + '">평소대로</span>'; };
    var mom = '';
    if (best) { var face = ''; try { var q = (d.squad || []).filter(function (x) { return x && cn(x.name) === cn(best.name); })[0] || {}; face = Y.faceHtml ? Y.faceHtml(best.id != null ? best.id : q.id, best.name, 'face') : ''; } catch (e) { face = ''; }
      var bu = U[cn(best.name)], bx = !P.wait && bu != null ? best.rating - bu : null;
      mom = '<div class="cft-mom" data-pid="' + esc(best.name) + '"><div class="ph">' + (face || esc(last(best.name).charAt(0))) + '</div><div class="tx"><span class="tag">우리 팀 MOM</span><h3>' + esc(last(best.name)) + '</h3><p>' + esc(note(best, 3) || '') + (bx != null && Math.abs(bx) >= 0.3 ? ' · 평소보다 ' + (bx > 0 ? '▲' : '▼') + Math.abs(bx).toFixed(1) : '') + '</p></div><div class="big">' + f1(best.rating) + '</div></div>'; }
    var rows = L.length ? '<div class="cst-row f th' + (hasU ? '' : ' nd') + '"><span>자리</span><span>선수</span><span>오늘 기록</span><span>평점</span>' + (hasU ? '<span>평소 대비</span>' : '') + '</div>' + L.map(function (p) {
      var k = posOf(Q, p);
      return '<div class="cst-row f' + (gone(p) ? ' out' : '') + (hasU ? '' : ' nd') + '" data-pid="' + esc(p.name) + '"><span class="p">' + esc(posLbl(k) || '') + '</span><b>' + esc(last(p.name)) + (p.red ? '<i class="cst-y rd"></i>' : p.yellow ? '<i class="cst-y"></i>' : '') + (came(p) ? '<small class="in">교체</small>' : '') + '</b><em>' + esc(note(p, 2) || (gone(p) ? '교체로 나감' : '')) + '</em><span class="cst-rt ' + rc(p.rating) + '">' + f1(p.rating) + '</span>' + dv(p) + '</div>'; }).join('') : '';
    var c1 = (mom || rows ? '<div class="cst-card"><div class="cst-hd"><b>오늘의 선수와 평점</b><small>' + (P.wait ? '경기 끝 무렵 기록' : hasU ? '평소 평점과 비교' : '평점 높은 순 · 교체로 나간 선수는 아래') + '</small></div>' + mom + rows + '</div>' : '')
      + (P.top5 || '') + (P.extra3 || '');   // 평점 해설 sits with the ratings; the third column was twice as long as the others
    // flow · coach · next
    var R = P.R, co = '';
    if (R && !P.wait) co = '<div class="cst-card"><div class="cst-hd"><b>비서 평가</b><small>결과 · xG · 유효 슈팅 · 평균 평점 (' + esc(R.sc) + '점)</small></div><div class="cft-gr"><div class="g g-' + esc(String(R.grade || '').charAt(0)) + '">' + esc(R.grade || '') + '</div><div class="t">' + (P.head || '') + '</div></div>'
      + '<div class="cft-two"><div class="ok"><h5>잘된 것</h5>' + ((P.good || []).length ? P.good.map(function (t) { return '<p>' + t + '</p>'; }).join('') : '<p>눈에 띄게 좋았던 부분은 없어요.</p>') + '</div><div class="fx"><h5>고칠 것</h5>' + ((P.fix || []).length ? P.fix.map(function (t) { return '<p>' + t + '</p>'; }).join('') : '<p>크게 고칠 건 없어요.</p>') + '</div></div>' + (P.full || '') + '</div>';
    else co = '<div class="cst-card"><div class="cst-hd"><b>비서 평가</b></div><div class="cst-wait" style="margin-top:10px">평가를 쓰는 중이에요. 최종 기록이 오면 등급과 잘된 것, 고칠 것이 여기에 떠요.</div></div>';
    var c2 = (P.flow ? '<div class="cst-card"><div class="cst-hd"><b>경기 흐름</b><small>위로 솟으면 우리가, 아래로 꺼지면 상대가 몰아친 시간</small></div><div class="cst-flow">' + P.flow + '</div></div>' : '') + co
      + (P.plan ? '<div class="cst-card"><div class="cst-hd"><b>다음 경기를 위해</b></div><div class="cft-pad">' + P.plan + '</div></div>' : '') + '\u0001';
    // goals (the analysis card already lists them with its 2D replay buttons; ours only when that card is absent) · table · shape
    var gl = P.extra ? P.extra + (P.tl ? '<div class="cst-card"><details style="margin-top:8px"><summary>카드 · 교체까지 전체 타임라인</summary><div class="cst-tl mtc-tl">' + P.tl + '</div></details></div>' : '') : goals.length ? '<div class="cst-card"><div class="cst-hd"><b>득점 장면</b></div><div class="cft-gl">' + goals.map(function (e) { var us = !!e.home === mh; return '<div class="cft-g1 ' + (us ? 'us' : 'op') + '"><span class="m">' + Math.round(e.t) + "'</span><div><b>" + esc(e.who ? last(e.who) : (us ? '' : (mh ? r.away : r.home) || '상대')) + '</b>' + (e.ast ? '<small>도움 ' + esc(last(e.ast)) + '</small>' : '') + '</div>' + (e.sc ? '<span class="sc">' + esc(String(e.sc).replace('-', '–')) + '</span>' : '') + '</div>'; }).join('') + '</div>'
      + (P.tl ? '<details><summary>카드 · 교체까지 전체 타임라인</summary><div class="cst-tl mtc-tl">' + P.tl + '</div></details>' : '') + '</div>' : (P.tl ? '<div class="cst-card"><div class="cst-hd"><b>타임라인</b></div><div class="cst-tl mtc-tl">' + P.tl + '</div></div>' : '');
    var T = (d.table || []).filter(function (t) { return t && t.team; }), mi = -1, tb = ''; T.forEach(function (t, i) { if (t.mine) mi = i; }); if (mi < 0) T.forEach(function (t, i) { if (mi < 0 && cn(t.team) === cn(d.club)) mi = i; });
    if (mi >= 0 && P.league !== false) { var a = Math.max(0, Math.min(mi - 2, T.length - 6)), S = T.slice(a, a + 6), me = T[mi], up = T[mi - 1], dn = T[mi + 1], gap = function (x) { var g = Math.abs((+x.points || 0) - (+me.points || 0)); return g ? g + '점 차' : '승점 같음'; };
      tb = '<div class="cst-card"><div class="cst-hd"><b>순위</b><small>' + (P.wait ? '최종 결과가 오면 바뀔 수 있어요' : '이 경기 뒤') + '</small></div><div class="cft-tb">' + S.map(function (t) { return '<div class="r' + (t === me ? ' me' : '') + '"><b>' + esc(t.pos) + '</b><span>' + esc(t.team) + '</span><em>' + esc(t.played != null ? t.played : '') + '</em><em>' + (t.gf != null && t.ga != null ? ((t.gf - t.ga) > 0 ? '+' : '') + (t.gf - t.ga) : '') + '</em><strong>' + esc(t.points != null ? t.points : '') + '</strong></div>'; }).join('')
        + '<p>' + esc(me.pos) + '위' + (up ? ' · 위 ' + esc(up.team) + '와 ' + gap(up) : '') + (dn ? ' · 아래 ' + esc(dn.team) + '와 ' + gap(dn) : '') + '</p></div></div>'; }
    c2 = c2.replace('\u0001', P.pitch ? '<div class="cst-card"><div class="cft-pad cft-pit">' + P.pitch + '</div></div>' : ''); var c3 = gl + tb;   // three columns of about the same length
    // ft-bare-v1 (jacob 12-25: the left third empty): FM kept only the score of this match, so two columns and one line that says so
    var bare = !c1 && !P.wait ? '<p class="cft-bare">' + (P.flow ? '이 경기는 선수 평점이 남아 있지 않아요.' : '이 경기는 점수만 남아 있어요. 선수 평점과 경기 흐름 기록은 없어요.') + '</p>' : '';
    return '<div class="cst cft">' + top + bare + '<div class="cst-g' + (c1 ? '' : ' two') + '">' + (c1 ? '<div class="cst-col">' + c1 + '</div>' : '') + '<div class="cst-col">' + c2 + '</div><div class="cst-col">' + c3 + '</div></div></div>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-cstview]'); if (!b) return; setView(b.getAttribute('data-cstview')); try { Y.castRedraw && Y.castRedraw(); } catch (er) { } });
  Y.mods.cast = { desk: desk, ft: ftDesk };
})(window.YG);
