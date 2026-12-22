// cast-desk-v1 (jacob 12-22 14:46–14:49 KST 시안 'A 중계석' · "상대선수대신 리그순위표" · 아래 자리 = 상대 눈여겨볼 선수):
// 매치센터 › 경기 중, 배치 '중계석'. One screen without scrolling at 2203×1390: the big board keeps its place, its two flanks
// carry 승리 확률 and 이대로 끝나면; under it a match-long event line, a six-number strip, then three columns —
// 우리 선수 (pitch · list · 교체 체크) | 경기 흐름 · 타임라인 · 최근 10분 | 순위표 탭 · 상대 눈여겨볼 선수.
// Nothing new is read from FM and nothing runs on a timer: every piece is drawn from the match data the desk already has,
// inside the desk's own render. The first minutes (no numbers yet) show what is known before kick-off instead of empty boxes.
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.cast) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var cn = Y.cleanName || function (s) { return String(s || ''); };
  function last(n) { n = cn(n || ''); var p = n.split(' '); return p[p.length - 1] || n; }
  function f1(v) { return v == null || isNaN(v) ? '–' : (+v).toFixed(1); }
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
    /* pitch (lies on its side: our goal left, attack right) */
    + '.cst-pitch{position:relative;height:244px;margin:8px 12px 2px;border-radius:8px;border:2px solid #3d6b52;background:repeating-linear-gradient(90deg,#1d4a36 0 9.09%,#1a4331 9.09% 18.18%)}'
    + '.cst-pitch:before{content:"";position:absolute;left:50%;top:0;bottom:0;border-left:2px solid rgba(255,255,255,.2)}'
    + '.cst-pitch:after{content:"";position:absolute;left:50%;top:50%;width:96px;height:96px;margin:-48px;border-radius:50%;border:2px solid rgba(255,255,255,.2)}'
    + '.cst-pl{position:absolute;transform:translate(-50%,-50%);text-align:center;z-index:2;width:118px;pointer-events:none}'
    + '.cst-pl .rt{position:relative;display:inline-flex;align-items:center;justify-content:center;min-width:44px;height:24px;padding:0 5px;border-radius:6px;font-size:16.5px;font-weight:900;color:#fff;box-shadow:0 3px 8px rgba(0,0,0,.5),0 0 0 2px rgba(255,255,255,.85)}'
    + '.cst-pl .nm{display:block;font-size:12.5px;line-height:15px;font-weight:800;color:#fff;margin-top:2px;text-shadow:0 1px 3px #000,0 0 6px #000;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
    + '.cst-pl .cd{display:block;width:44px;height:3px;border-radius:2px;background:rgba(0,0,0,.5);margin:1px auto 0;overflow:hidden}.cst-pl .cd i{display:block;height:4px}'
    + '.cst-pl .ic{position:absolute;right:-9px;top:-9px;min-width:18px;height:18px;border-radius:9px;background:#fff;color:#111;font-size:11px;font-weight:900;line-height:18px;padding:0 4px}'
    + '.cst-pl .yc{position:absolute;left:-7px;top:-6px;width:10px;height:14px;border-radius:2px;background:#ffd24a}.cst-pl .yc.rd{background:#e0594b}'
    + '.cst-pl.star .rt{box-shadow:0 0 0 3px var(--g),0 0 14px color-mix(in srgb,var(--g) 80%,transparent)}.cst-pl.tired .nm{color:#ffab9e}'
    + '.cst-rt.hi,.cst-pl .rt.hi{background:#1f9d63}.cst-rt.mid,.cst-pl .rt.mid{background:#2e7d57}.cst-rt.lo,.cst-pl .rt.lo{background:#5a5f66}.cst-rt.bad,.cst-pl .rt.bad{background:#c2452f;color:#fff!important}.cst-rt.na,.cst-pl .rt.na{background:#33373d;color:#aaa}'
    + '.cst-c.ok{background:#2fae72;color:#2fae72}.cst-c.wa{background:#e9a11f;color:#e9a11f}.cst-c.bad{background:#e0594b;color:#e0594b}.cst-c.na{background:#555;color:#777}'
    /* rows */
    + '.cst-row{display:grid;align-items:center;height:29px;padding:0 12px;border-bottom:1px solid rgba(255,255,255,.055);font-size:14.5px;column-gap:9px;min-width:0}'
    + '.cst-row>*{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.cst-row.th{height:26px;font-size:12px;color:var(--muted,#868686);font-weight:700}'
    + '.cst-row .p{font-size:11.5px;color:var(--muted,#868686);font-weight:800}.cst-row b{font-weight:750}.cst-row em{font-style:normal;color:var(--muted,#b4b4b4);font-size:13px}'
    + '.cst-row.bad{background:linear-gradient(90deg,rgba(224,89,75,.22),transparent 70%);box-shadow:inset 4px 0 0 #e0594b}'
    + '.cst-row.top{background:linear-gradient(90deg,color-mix(in srgb,var(--g) 17%,transparent),transparent 70%);box-shadow:inset 4px 0 0 var(--g)}'
    + '.cst-men .cst-row{grid-template-columns:52px minmax(86px,150px) minmax(0,1fr) 84px 40px 46px 44px}'
    + '.cst-opp .cst-row{grid-template-columns:52px minmax(90px,1fr) minmax(0,1fr) 46px}'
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
    + '.cst-wp{display:flex;height:10px;border-radius:5px;overflow:hidden;gap:2px}.cst-wp i{display:block;min-width:2px}.cst-wp .w{background:var(--club-acc,var(--acc,#e7ae52))}.cst-wp .d{background:#666}.cst-wp .l{background:#7f9bc0}'
    + '.cst-wpt{display:flex;justify-content:space-between;font-size:12px;font-weight:800}.cst-wpt .l{color:#a9c0df}.cst-wpt .d{color:#999}'
    /* right column: the desk's own tab row and table sit in our column (이대로 끝나면 is on the board's right flank, so its line under the title goes) */
    + '.cst .cst-col .gr-top,.cst .cst-col .gr-leg{display:none}.cst .cst-col .gm-race.full .gm-rr{min-height:0;height:22px}.cst .cst-col .gm-race.full .gm-rr.gr-hd{height:22px}'
    + '.cst-col .dk-ltab{margin:0}.cst-col>.dk-card{margin:0}'
    + '@media (max-width:1700px){.cst-g{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cst-g>.cst-col:nth-child(3){grid-column:1/-1;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}.cst-g>.cst-col:nth-child(3)>.dk-ltab,.cst-g>.cst-col:nth-child(3)>.dk-ltab+:last-child{grid-column:1/-1}.cst-strip .n b{font-size:22px}.cst-strip>div{padding:6px 10px 8px}}'
    + '@media (max-width:1420px){.cst-strip{grid-template-columns:repeat(3,1fr)}.cst-strip>div:nth-child(-n+3){border-bottom:1px solid var(--line,#303030)}.cst-men .cst-row{grid-template-columns:46px minmax(80px,130px) minmax(0,1fr) 60px 38px 44px 40px}}'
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
    + '.cft-gl{padding:4px 14px 10px}.cft-g1{display:grid;grid-template-columns:52px 1fr auto;gap:10px;align-items:center;padding:8px 8px;border-radius:8px;margin-top:4px}'
    + '.cft-g1.us{background:linear-gradient(90deg,color-mix(in srgb,var(--us) 26%,transparent),transparent 85%)}.cft-g1 .m{font-size:21px;font-weight:900;text-align:right}.cft-g1 b{font-size:18px;font-weight:850}.cft-g1.op b{color:var(--op2);font-size:16px}'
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
  function stat(P, home, k) { var s = home ? P.st.hStats : P.st.aStats; return s && s[k] != null && !isNaN(s[k]) ? +s[k] : null; }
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
  function strip(P, early, O) {
    var meR = !P.mh, tiles = '', int = function (v) { return v == null ? '–' : String(Math.round(v)); }, pc = function (v) { return v == null ? '–' : Math.round(v) + '%'; }, x2 = function (v) { return v == null ? '–' : (+v).toFixed(2); };
    if (early) {
      // nothing counted yet: what the season says about the two sides (table + the pre-match model), home on the left as on the board
      var hr = tableRow(P, P.mh), ar = tableRow(P, !P.mh), per = function (r, k) { return r && +r.played > 0 ? (+r[k] || 0) / +r.played : null; }, fp = function (r) { var f = String(r && r.form || '').slice(-5), s = 0; for (var i = 0; i < f.length; i++) s += f[i] === 'W' ? 3 : f[i] === 'D' ? 1 : 0; return f ? s : null; };
      var xr = O ? (P.mh ? [O.R[0], O.R[1]] : [O.R[1], O.R[0]]) : [null, null], wr = O ? (P.mh ? [O.w, O.l] : [O.l, O.w]) : [null, null];
      tiles = duo(hr && hr.pos != null ? +hr.pos : null, ar && ar.pos != null ? +ar.pos : null, meR, '리그 순위', function (v) { return v == null ? '–' : v + '위'; }, '시즌').replace(/flex:[\d.]+/g, 'flex:.5')
        + duo(per(hr, 'points'), per(ar, 'points'), meR, '경기당 승점', x2, '시즌') + duo(per(hr, 'gf'), per(ar, 'gf'), meR, '경기당 득점', x2, '시즌') + duo(per(hr, 'ga'), per(ar, 'ga'), meR, '경기당 실점', x2, '시즌')
        + duo(fp(hr), fp(ar), meR, '최근 5경기 승점', int, '') + duo(xr[0], xr[1], meR, '예상 xG', x2, '경기 전');
    } else {
      var g = function (k) { return [stat(P, true, k), stat(P, false, k)]; }, T = [['TotalPossession', '점유율', pc], ['TotalShots', '슈팅', int], ['ShotsOnTarget', '유효 슈팅', int], ['ExpectedGoals', 'xG', x2], ['ChancesCreated', '만든 기회', int], ['PassCompletionPercentage', '패스 성공', pc]];
      tiles = T.map(function (t) { var v = g(t[0]); return v[0] == null && v[1] == null ? '<div><div class="n"><b>–</b><label>' + t[1] + '</label><b>–</b></div><div class="cst-duo"><i class="l" style="flex:.5"></i><i class="r" style="flex:.5"></i></div></div>' : duo(v[0], v[1], meR, t[1], t[2], ''); }).join('');
    }
    return '<div class="cst-strip">' + tiles + '</div>';
  }
  function pitch(P, men, id, early) {
    var by = {}; men.forEach(function (p) { by[cn(p.name)] = p; });
    var re = /class="mx-p[^"]*"[^>]*?left:([\d.]+)%;top:([\d.]+)%[^>]*?data-pid="([^"]*)"/g, mm, h = '', n = 0, best = null;
    men.forEach(function (p) { if (p.rating != null && (!best || p.rating > best.rating)) best = p; });
    var tx = document.createElement('textarea');
    while ((mm = re.exec(P.shape || ''))) {
      tx.innerHTML = mm[3]; var p = by[cn(tx.value)]; if (!p) continue; n++;
      var x = Math.max(7, Math.min(93, 100 - (+mm[2]))), y = Math.max(15, Math.min(83, 50 + (+mm[1] - 50) * .92)), k = posOf(P, p), tired = p.cond != null && p.cond <= 65;
      h += '<div class="cst-pl' + (p === best && !early && p.rating >= 7.5 ? ' star' : '') + (tired ? ' tired' : '') + '" style="left:' + x.toFixed(1) + '%;top:' + y.toFixed(1) + '%"><span class="rt ' + (p.rating == null ? 'na' : rc(p.rating)) + '">' + (p.rating == null ? esc(String(posLbl(k) || '·').replace(/\s*\(.*/, '')) : f1(p.rating))
        + (p.goals > 0 ? '<span class="ic">⚽' + (p.goals > 1 ? p.goals : '') + '</span>' : p.assists > 0 ? '<span class="ic">A</span>' : '') + (p.yellow || p.red ? '<span class="yc' + (p.red ? ' rd' : '') + '"></span>' : '') + '</span>'
        + '<span class="nm">' + esc(last(p.name)) + '</span>' + (p.cond != null ? '<span class="cd"><i class="cst-c ' + cc(p.cond) + '" style="width:' + Math.max(4, Math.min(100, p.cond)) + '%"></i></span>' : '') + '</div>';
    }
    return n >= 7 ? '<div class="cst-pitch">' + h + '</div>' : '';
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
  var OPP = { all: false };
  function oppCard(P) {
    var L = ((P.mh ? P.m.aMen : P.m.hMen) || []).filter(function (p) { return p && p.name && !(p.off != null && !isNaN(p.off)) && p._mtOff !== true; }), rated = L.filter(function (p) { return p.rating != null; });
    if (!L.length) return '';
    var S = rated.slice().sort(function (a, b) { return b.rating - a.rating; }), show;
    if (OPP.all) show = L.slice(0, 11);
    else { show = S.slice(0, 3); L.forEach(function (p) { if (show.length < 4 && (p.yellow || p.red) && show.indexOf(p) < 0) show.push(p); }); if (show.length < 4 && S[3]) show.push(S[3]); if (!show.length) show = L.slice(0, 4); }
    var danger = S[0] && (S[0].rating >= 7.5 || S[0].goals > 0) ? S[0] : null, nm = P.mh ? P.m.away : P.m.home;
    return '<div class="cst-card cst-opp"><div class="cst-hd"><b>상대 눈여겨볼 선수</b><small>' + esc(nm || '') + (OPP.all ? '' : ' · 평점 높은 순') + '</small><div class="r"><button type="button" class="cst-btn" data-cstopp="1">' + (OPP.all ? '줄여 보기' : '상대 11명 ▸') + '</button></div></div>'
      + show.map(function (p) {
        var k = posOf(P, p), n = note(p, 2) || (p.yellow ? '경고' : '');
        return '<div class="cst-row' + (p === danger ? ' bad' : '') + '" title="' + esc(cn(p.name)) + '"><span class="p">' + esc(posLbl(k)) + '</span><b>' + esc(last(p.name)) + (p.yellow || p.red ? '<i class="cst-y' + (p.red ? ' rd' : '') + '"></i>' : '') + (p === danger ? '<span class="cst-tag">위험</span>' : '') + '</b><em>' + esc(n || '–') + '</em><span style="text-align:center"><span class="cst-rt ' + rc(p.rating) + '">' + f1(p.rating) + '</span></span></div>';
      }).join('') + '</div>';
  }
  // the last ten minutes, from the flow points the desk already keeps (home side first, as on the board)
  function last10(P) {
    var pts = (P.L.pts || []).filter(function (p) { return p && p.t != null; }), n = pts.length; if (n < 2) return '';
    var z = pts[n - 1], a = null; for (var i = n - 2; i >= 0; i--) { if (z.t - pts[i].t >= 10) { a = pts[i]; break; } }
    if (!a) { if (z.t - pts[0].t < 6) return ''; a = pts[0]; }
    var span = Math.round(z.t - a.t), d = function (k) { return z[k] != null && a[k] != null ? Math.max(0, +z[k] - +a[k]) : null; }, meR = !P.mh;
    var cell = function (lbl, h, w, f) { if (h == null || w == null) return ''; var c = h === w ? ['z', 'z'] : h > w ? [meR ? 'o' : 'u', 'z'] : ['z', meR ? 'u' : 'o']; return '<div><label>' + lbl + '</label><b><span class="' + c[0] + '">' + f(h) + '</span><i>:</i><span class="' + c[1] + '">' + f(w) + '</span></b></div>'; };
    var int = function (v) { return String(Math.round(v)); }, x2 = function (v) { return (+v).toFixed(2); };
    var h = cell('슈팅', d('hh'), d('ah'), int) + cell('xG', d('hx'), d('ax'), x2) + cell('만든 기회', d('hc'), d('ac'), int) + cell('골', d('hs'), d('as'), int);
    if (!h) return '';
    return '<div class="cst-hd in"><b>최근 ' + span + '분</b><small>' + Math.round(a.t) + "'~" + Math.round(z.t) + "' · " + esc(P.m.home || '') + ' : ' + esc(P.m.away || '') + '</small></div><div class="cst-t4">' + h + '</div>';
  }
  function preBox(P, O) {
    var m = P.m, opp = P.mh ? m.away : m.home, me = tableRow(P, true), th = tableRow(P, false), c = [];
    var nx = (P.d.next || []).filter(function (x) { return x && x.opp && (x.opp === opp || String(opp).indexOf(x.opp) === 0 || String(x.opp).indexOf(opp) === 0); })[0], mt = nx && nx.meetings && nx.meetings[0];
    if (mt) c.push('<div><label>직전 맞대결</label><b>' + (mt.gf | 0) + '<i>–</i>' + (mt.ga | 0) + ' ' + (mt.res === 'W' ? '승' : mt.res === 'L' ? '패' : '무') + '</b><small>' + esc(String(mt.date || '').replace(/-/g, '.')) + (mt.home != null ? ' · ' + (mt.home ? '홈' : '원정') : '') + '</small></div>');
    if (O) try { var p0 = Y.winAt(O.R, 0, 0, 0, 0, 0, null, null); if (p0 && p0.length === 3 && !isNaN(p0[0])) O = { w: p0[0], d: p0[1], l: p0[2], R: O.R }; } catch (e) { }   // pre-odds-v1: before the match means 0-0 at 0', not the odds now
    if (O) c.push('<div><label>경기 전 예상 (우리 : 상대)</label><b><span class="u">' + O.R[0].toFixed(1) + '</span><i>:</i><span class="o">' + O.R[1].toFixed(1) + '</span></b><small>승 ' + Math.round(O.w * 100) + '% · 무 ' + Math.round(O.d * 100) + '% · 패 ' + Math.round(O.l * 100) + '%</small></div>');
    if (th && +th.played > 0) c.push('<div><label>상대 ' + esc(opp || '') + '</label><b>' + (th.pos != null ? th.pos + '위' : '–') + '</b><small>경기당 ' + ((+th.gf || 0) / +th.played).toFixed(1) + '골 · 실점 ' + ((+th.ga || 0) / +th.played).toFixed(1) + (th.form ? ' · ' + esc(String(th.form).slice(-5).replace(/W/g, '승').replace(/D/g, '무').replace(/L/g, '패')) : '') + '</small></div>');
    if (me && +me.played > 0) c.push('<div><label>우리 팀</label><b>' + (me.pos != null ? me.pos + '위' : '–') + ' · ' + (me.points | 0) + '점</b><small>경기당 ' + ((+me.gf || 0) / +me.played).toFixed(1) + '골 · 실점 ' + ((+me.ga || 0) / +me.played).toFixed(1) + (me.form ? ' · ' + esc(String(me.form).slice(-5).replace(/W/g, '승').replace(/D/g, '무').replace(/L/g, '패')) : '') + '</small></div>');
    return c.length ? '<div class="cst-t4 two">' + c.join('') + '</div>' : '';
  }
  function flankL(P, O) {
    if (!O) return '';
    var cap = function (v) { return Math.max(1, Math.min(98, Math.round(v * 100))); }, w = cap(O.w), l = cap(O.l), dr = Math.max(1, 100 - w - l);   // never 100% while the ball is rolling
    return '<div class="cst-fk"><h4>승리 확률</h4><div class="big">' + w + '%<em>우리</em></div><div class="cst-wp"><i class="w" style="flex:' + Math.max(1, w) + '"></i><i class="d" style="flex:' + Math.max(1, dr) + '"></i><i class="l" style="flex:' + Math.max(1, l) + '"></i></div>'
      + '<div class="cst-wpt"><span>승 ' + w + '</span><span class="d">무 ' + dr + '</span><span class="l">패 ' + l + '</span></div><p>점수 · 남은 시간 · xG · 퇴장으로 계산</p></div>';
  }
  function flankR(P) {
    var pj = null; try { var m = P.m; pj = Y.liveProj ? Y.liveProj(P.d, m, +(P.mh ? m.hs : m['as']) || 0, +(P.mh ? m['as'] : m.hs) || 0) : null; } catch (e) { pj = null; }
    var T = pj && pj.T, me = T ? T.filter(function (r) { return r && r.mine; })[0] : null; if (!me) return '';
    var base = tableRow(P, true), mv = base && base.pos != null ? base.pos - me.pos : 0, i = T.indexOf(me), up = T[i - 1], dn = T[i + 1];
    return '<div class="cst-fk"><h4>이대로 끝나면</h4><div class="big">' + me.pos + '위' + (mv > 0 ? '<em class="up">▲' + mv + '</em>' : mv < 0 ? '<em class="dn">▼' + (-mv) + '</em>' : '') + '</div>'
      + (up ? '<p>위 <b>' + esc(up.team) + '</b> ' + (up.points - me.points ? (up.points - me.points) + '점 차' : '승점 같음') + '</p>' : '<p><b>선두</b></p>') + (dn ? '<p>아래 <b>' + esc(dn.team) + '</b> ' + (me.points - dn.points ? (me.points - dn.points) + '점 차' : '승점 같음') + '</p>' : '') + '</div>';
  }

  // P: { d, m, mh, L:{pts,ev}, st (stats for the picked range), efHead, min, shape, flowHead, flow, xg, tl, watch, right, table (bool), co }
  function desk(P) {
    css();
    var m = P.m, id = [m.date || '', m.home || '', m.away || ''].join('|'), men = onPitch(Y.mcMarkCopy ? Y.mcMarkCopy(P.mh ? m.hMen : m.aMen) : (P.mh ? m.hMen : m.aMen));
    var O = odds(P), noNum = stat({ st: m }, true, 'TotalShots') == null && stat({ st: m }, false, 'TotalShots') == null, early = (P.min || 0) < 4 || noNum, quiet = (P.L.pts || []).length < 3;
    var rated = men.filter(function (p) { return p.rating != null; }), subs = (P.m.hMen && men.filter(function (p) { return p.on != null || p._cameOn; }).length) || 0;
    var c1 = '<div class="cst-card cst-men"><div class="cst-hd"><b>우리 선수</b><small>' + esc([P.d.formation || '', '교체 ' + subs + '명', rated.length ? '평균 ' + (rated.reduce(function (a, p) { return a + (+p.rating); }, 0) / rated.length).toFixed(1) : ''].filter(Boolean).join(' · ')) + '</small></div>'
      + pitch(P, men, id, early) + menRows(P, men, id)
      + (P.watch ? '<div class="cst-sub">' + P.watch + '</div>' : '<div class="cst-sub calm">' + (rated.length ? '지금은 바꿀 선수가 없어요 · 체력 72% 이하, 경고, 낮은 평점이면 여기에 떠요' : '평점은 3분쯤부터 나와요 · 지친 선수와 교체 후보는 이 자리에 떠요') + '</div>') + '</div>';
    var tlOn = (P.L.ev || []).length > 0, pre = quiet ? preBox(P, O) : '';
    var c2 = '<div class="cst-card">'
      + (pre ? '<div class="cst-hd"><b>' + ((P.min || 0) > 8 ? '오늘의 두 팀' : '경기 시작') + '</b><small>흐름 그래프는 ' + ((P.min || 0) > 8 ? '기록이 조금 더 모이면' : '몇 분 뒤부터') + ' 이 자리에 그려져요</small></div>' + pre
        : '<div class="cst-hd"><b>경기 흐름</b><small>위로 솟으면 우리가, 아래로 꺼지면 상대가 몰아친 시간' + (P.xg ? ' · 오른쪽은 누적 xG' : '') + '</small></div><div class="' + (P.xg ? 'cst-two' : '') + '"><div class="cst-flow">' + (P.flow || '') + '</div>'
          + (P.xg ? '<div class="cst-flow">' + P.xg + '</div>' : '') + '</div>')
      + '<div class="cst-hd in"><b>타임라인</b><small>최근 장면이 위</small></div>' + (tlOn ? '<div class="cst-tl mtc-tl">' + (P.tl || '') + '</div>' : '<div class="cst-wait">아직 큰 장면이 없어요. 골, 카드, 교체가 나오면 여기에 쌓여요.</div>')
      + (quiet ? '' : last10(P)) + '</div>';
    // cast-mem-v1: big pieces go through the match-centre block patcher, so a clock tick alone does not parse them into a throwaway tree every second.
    var blk = function (key, h) { var mt = P.block && /^<div class="([^"]*)">([\s\S]*)<\/div>$/.exec(h); return mt ? P.block(key, mt[1], mt[2]) : h; };
    var c3 = (P.right || '') + (P.table ? blk('copp', oppCard(P)) : '');
    c1 = blk('cmen', c1); c2 = blk('cflow', c2);
    return { l: flankL(P, O), r: flankR(P), body: '<div class="cst-body"><div class="cst-top">' + evLine(P) + (early ? '<small>기록은 첫 장면부터 채워져요</small>' : (P.efHead || '')) + '</div>' + blk('cstrip', strip(P, early, O)) + '<div class="cst-g"><div class="cst-col">' + c1 + '</div><div class="cst-col">' + c2 + '</div><div class="cst-col">' + c3 + '</div></div></div>' };
  }
  // ── full time: A 결과 한 장 (jacob 12-22). P = { d, r, mh, ev, wait, board, R, U, head, good, fix, plan, flow, pitch, top5, tl, share, extra, full } ──
  function ftDesk(P) {
    css();
    var r = P.r, d = P.d, mh = !!P.mh, ev = (P.ev || []).filter(function (e) { return e && e.t != null && !isNaN(e.t); });
    var Q = { d: d, m: r, st: r, mh: mh, L: { ev: ev }, min: 96 };
    var goals = ev.filter(function (e) { return e.k === 'goal'; }).sort(function (a, b) { return a.t - b.t; });
    var sc = goals.length ? '<div class="cft-sc">' + goals.map(function (e) { var us = !!e.home === mh; return '<span class="' + (us ? 'us' : 'op') + '">⚽ ' + esc(last(e.who || '')) + ' ' + Math.round(e.t) + "'" + (e.ast ? '<small>도움 ' + esc(last(e.ast)) + '</small>' : '') + '</span>'; }).join('') + '</div>' : '';
    var hasSt = !!(r.hStats || r.aStats), top = (P.board || '') + (ev.length ? '<div class="cst-top">' + evLine(Q) + '</div>' : '')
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
      mom = '<div class="cft-mom" data-pid="' + esc(best.name) + '"><div class="ph">' + (face || esc(last(best.name).charAt(0))) + '</div><div class="tx"><span class="tag">우리 팀 오늘의 선수</span><h3>' + esc(last(best.name)) + '</h3><p>' + esc(note(best, 3) || '') + (bx != null && Math.abs(bx) >= 0.3 ? ' · 평소보다 ' + (bx > 0 ? '▲' : '▼') + Math.abs(bx).toFixed(1) : '') + '</p></div><div class="big">' + f1(best.rating) + '</div></div>'; }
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
    return '<div class="cst cft">' + top + '<div class="cst-g"><div class="cst-col">' + c1 + '</div><div class="cst-col">' + c2 + '</div><div class="cst-col">' + c3 + '</div></div></div>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-cstopp]'); if (!b) return; OPP.all = !OPP.all; try { Y.castRedraw && Y.castRedraw(); } catch (er) { } });
  Y.mods.cast = { desk: desk, ft: ftDesk };
})(window.YG);
