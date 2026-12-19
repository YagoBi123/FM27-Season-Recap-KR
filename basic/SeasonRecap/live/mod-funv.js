/* Yagobi — 재미 묶음의 큰 화면들 (mod-funv.js): 지난 오늘 팝업, 빙고판, 감독 카드, 카드 세트·각성, 결번식, 퍼레이드, 트로피룸 전시.
   mod-fun.js (대시보드 조각과 기록)만 늘 올라오고, 이 파일은 화면을 열 때만 불러와요 (무게 점검 12-04). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.mods.fun || Y.mods.funv) return;
  var K = Y.mods.fun._, esc = Y.esc, num = Y.num || function (n) { return String(n); };
  var ST = K.ST, V = K.V, bgMonth = K.bgMonth, bgState = K.bgState, cn = K.cn, days = K.days, goalsOf = K.goalsOf, key = K.key, lineName = K.lineName, ln = K.ln, log = K.log, mcRec = K.mcRec, mcSnap = K.mcSnap, mcl = K.mcl, mdKo = K.mdKo, mm = K.mm, parade = K.parade, perMatch = K.perMatch, press = K.press, recMineHome = K.recMineHome, rival = K.rival, setsData = K.setsData, setsPay = K.setsPay, shortClub = K.shortClub, store = K.store, tdFind = K.tdFind, tick = K.tick, top = K.top, ymdKo = K.ymdKo, css = K.css;
  var CSS = [
    '.yz-ov{position:fixed;inset:0;z-index:90;background:rgba(var(--uin5r, 5, 8, 13), .72);display:grid;place-items:center;padding:20px}',
    '.yz-box{width:min(1040px,100%);max-height:calc(100vh - 40px);overflow:auto;background:var(--bg2,var(--uin8, #0e1520));border:1px solid var(--line);border-radius:14px;padding:16px 18px;position:relative}',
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
    '.yz-chip{display:inline-flex;align-items:center;gap:4px;font-size:11px;font-weight:800;padding:1px 7px;border-radius:5px;border:1px solid var(--line);background:var(--soft);color:var(--muted)}.yz-chip.a{color:var(--acc-t,var(--acc));border-color:rgba(var(--acc-rgb),.4);background:rgba(var(--acc-rgb),.1)}.yz-chip.g{color:var(--uic5_17_1, #7fe0ad);border-color:rgba(var(--uic5_14_1r, 63, 191, 127), .35);background:rgba(var(--uic5_14_1r, 63, 191, 127), .1)}.yz-chip.r{color:var(--uic1_16_1, #ff9d90);border-color:rgba(var(--uic1_13_2r, 229, 96, 79), .35);background:rgba(var(--uic1_13_2r, 229, 96, 79), .1)}',
    '.yz-bg{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:6px}',
    '.yz-cell{min-height:70px;border:1px solid var(--line);border-radius:8px;background:var(--bg2,var(--uin8, #0e1520));padding:7px 8px;display:flex;flex-direction:column;justify-content:space-between;gap:5px;position:relative;min-width:0}',
    '.yz-cell b{font-size:13px;line-height:1.3;padding-right:10px;word-break:keep-all;overflow-wrap:anywhere}.yz-cell small{font-size:12.5px;color:var(--muted);line-height:1.3;overflow-wrap:anywhere}',
    '.yz-cell.on{background:rgba(var(--uic5_14_1r, 63, 191, 127), .1);border-color:rgba(var(--uic5_14_1r, 63, 191, 127), .45)}.yz-cell.on:after{content:"";position:absolute;right:8px;top:9px;width:7px;height:7px;border-radius:50%;background:var(--ok)}',
    '.yz-cell.ln{background:rgba(var(--acc-rgb),.12);border-color:rgba(var(--acc-rgb),.7)}.yz-cell.ln:after{background:var(--acc)}',
    '.yz-cell.rc{box-shadow:inset 0 0 0 1px var(--uic9_13_2, #4c8dff);border-color:var(--uic9_13_2, #4c8dff)}',
    '.yz-cell.fr{background:var(--soft)}.yz-cell.end b:before{content:"시즌 끝 · ";color:var(--faint);font-weight:700;font-size:11px}',
    '.yz-cell .pg{height:3px;border-radius:2px;background:var(--soft);overflow:hidden}.yz-cell .pg i{display:block;height:100%;background:var(--uic9_13_2, #4c8dff)}',
    '#view-bingo button.yz-cell[data-yzrr]{cursor:pointer;text-align:left;white-space:normal;font-family:inherit;color:inherit;border:2px dashed #588ad4;padding:6px 7px}#view-bingo button.yz-cell[data-yzrr]:is(:hover,:focus-visible){outline:2px solid currentColor;outline-offset:1px;border-style:solid}',
    '.yz-mc-wrap{display:grid;grid-template-columns:280px 300px minmax(0,1fr);gap:14px;align-items:start;max-width:1520px;margin:auto}@media (max-width:1100px){.yz-mc-wrap{grid-template-columns:280px minmax(0,1fr)}.yz-mc-wrap>.yz-side{grid-column:1/-1}}@media (max-width:640px){.yz-mc-wrap{grid-template-columns:1fr}}',
    '.yz-mc{min-height:410px;overflow-wrap:anywhere;border-radius:12px;padding:16px;background:linear-gradient(180deg,var(--uin10, #18212f),var(--uin7, #0d131d));border:1px solid var(--tier,var(--uin27, #8b95a5));box-shadow:inset 0 0 0 1px rgba(255,255,255,.04);display:flex;flex-direction:column;color:var(--uin38, #eef2f8)}',
    '.yz-mc .m-ovr{font-size:46px;font-weight:900;line-height:.9;color:var(--tier)}.yz-mc .m-tier{font-size:11px;font-weight:800;letter-spacing:.14em;color:var(--tier)}',
    '.yz-mc .m-face{width:92px;height:92px;border-radius:50%;margin:16px auto 8px;display:grid;place-items:center;font-size:30px;font-weight:900;color:var(--tier);border:1.5px solid var(--tier);background:var(--uin11, #1c2636)}',
    '.yz-mc .m-nm{text-align:center;font-size:18px;font-weight:900}.yz-mc .m-nick{text-align:center;color:var(--tier);font-weight:800;font-size:13px}.yz-mc .m-why{text-align:center;color:var(--uin26, #8592a6);font-size:11px}',
    '.yz-mc .m-st{margin-top:auto;display:grid;grid-template-columns:1fr 1fr;gap:3px 16px}.yz-mc .m-st div{display:flex;justify-content:space-between;padding:3px 0;border-bottom:1px solid rgba(255,255,255,.07);font-size:12.5px;color:var(--uin31, #aab6c8)}.yz-mc .m-st b{color:var(--uin38, #eef2f8);font-size:14px;font-variant-numeric:tabular-nums}',
    '.yz-mcb{min-height:410px;overflow-wrap:anywhere;border-radius:12px;padding:12px 13px;background:var(--uin37, #ebe6d9);color:var(--uin9, #1d1d1d);border:1px solid var(--uin32, #c9bfa8);display:flex;flex-direction:column;font-variant-numeric:tabular-nums}',
    '.yz-mcb .h{display:flex;align-items:baseline;border-bottom:2px solid var(--uin9, #1d1d1d);padding-bottom:3px}.yz-mcb .h b{font-size:15px}.yz-mcb .h span{margin-left:auto;font-size:11px}',
    '.yz-mcb table{width:100%;border-collapse:collapse;font-size:11px;margin-top:6px}.yz-mcb table th{background:var(--uin9, #1d1d1d)!important;color:var(--uin37, #ebe6d9)!important;padding:3px 2px!important;font-size:11px!important;font-weight:700}.yz-mcb table td{padding:3px 2px!important;font-size:11px!important;text-align:center;border-bottom:1px solid var(--uin34, #d3cab3)}.yz-mcb td:first-child{text-align:left}',
    '.yz-mcb .f{font-size:11px;line-height:1.55;margin-top:7px;border-top:1px solid var(--uin9, #1d1d1d);padding-top:5px}.yz-mcb .f b{font-weight:800}',
    '.yz-mcb .ft{margin-top:auto;font-size:12px;text-align:center;color:inherit;word-break:keep-all}',
    '#view-mcard .yz-mcb{height:auto;min-height:410px}#view-mcard .yz-mcb :is(table td,table th,.f,.h span){font-size:12px!important}',
    '.yz-mini-c{width:84px;height:118px;border-radius:8px;border:1px solid var(--tier,var(--uin15, #33445e));background:var(--uin9, #141c28);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:11.5px;color:var(--uin31, #aab4c4)}.yz-mini-c b{font-size:22px;color:var(--tier,var(--uin38, #eef2f8))}',
    '.yz-mini-c.no{border-style:dashed;color:var(--uin26, #8693a6)}',
    '.yz-nick{display:flex;flex-wrap:wrap;gap:6px}.yz-nick button{padding:4px 9px;border-radius:7px;border:1px solid var(--line);background:var(--bg2,var(--uin8, #0e1520));color:var(--muted);font-size:12px;font-weight:700}.yz-nick button.on{border-color:var(--acc);color:var(--acc-t,var(--acc));background:rgba(var(--acc-rgb),.08)}',
    '.yz-stov{background:rgba(var(--uin5r, 3, 5, 9), .86);z-index:95}.yz-stbox{width:min(1080px,100%);padding:24px 28px;background:var(--uin7, #0b1018);border-color:rgba(var(--uic3_17_1r, 233, 196, 106), .28)}',
    '.yz-stk{display:flex;align-items:center;gap:12px;font-size:11px;font-weight:800;letter-spacing:.2em;color:var(--uic3_17_1, #e9c46a);text-transform:uppercase}.yz-stk i{flex:1;height:1px;background:linear-gradient(90deg,rgba(var(--uic3_17_1r, 233, 196, 106), .7),rgba(var(--uic3_17_1r, 233, 196, 106), .1));transform-origin:left;animation:yzLine 1.1s ease-out both}',
    '.yz-sthero{display:flex;align-items:center;gap:26px;margin:18px 0 14px;animation:yzRise .9s .35s ease-out both}',
    '.yz-bignum{font-size:150px;line-height:.82;font-weight:900;color:transparent;-webkit-text-stroke:1.5px var(--uic3_17_1, #e9c46a);font-variant-numeric:tabular-nums;min-width:150px;text-align:center}',
    '.yz-sthn{display:flex;flex-direction:column;gap:4px;min-width:0}.yz-sthn>b{font-size:32px;font-weight:900;line-height:1.1}.yz-sthn>small{font-size:12.5px;color:var(--faint);letter-spacing:.04em}.yz-sthn>em{font-style:normal;font-size:14px;color:var(--uic3_17_1, #e9c46a);margin-top:4px}',
    '.yz-stface .face{width:64px;height:64px;border-radius:50%;margin-bottom:4px}.yz-stcrest{width:96px;height:96px;object-fit:contain}.yz-parw{font-size:40px!important;letter-spacing:-.01em}',
    '.yz-stnums{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));border-top:1px solid rgba(255,255,255,.1);border-bottom:1px solid rgba(255,255,255,.1);animation:yzFade .6s 1.2s ease-out both}',
    '.yz-stnums span{padding:10px 12px;display:flex;flex-direction:column;gap:2px}.yz-stnums span+span{border-left:1px solid rgba(255,255,255,.07)}.yz-stnums b{font-size:26px;font-weight:900;font-variant-numeric:tabular-nums}.yz-stnums b em{font-style:normal;font-size:14px;color:var(--faint);margin-left:1px}.yz-stnums small{font-size:11px;color:var(--faint);font-weight:700}',
    '.yz-stcols{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start;margin-top:14px;animation:yzFade .6s 1.6s ease-out both}@media (max-width:820px){.yz-stcols{grid-template-columns:minmax(0,1fr)}.yz-bignum{font-size:96px;min-width:96px}}',
    '.yz-stcols h4{margin:0 0 7px;font-size:13px;font-weight:800;color:var(--muted)}.yz-stcols h4 small{font-weight:600;color:var(--faint);margin-left:6px}',
    '.yz-stm{display:grid;grid-template-columns:20px minmax(0,1fr) auto;gap:8px;align-items:center;padding:6px 0;border-top:1px solid rgba(255,255,255,.06);font-size:13px}.yz-stm i{font-style:normal}.yz-stm span{font-weight:700}.yz-stm small{color:var(--faint)}',
    '.yz-spaper{background:var(--uin37, #ebe6d9);color:var(--uin9, #1d1d1d);border-radius:6px;padding:11px 13px;font-family:Georgia,"Noto Serif KR",serif}.yz-spaper small{display:block;font-size:11px;letter-spacing:.06em;border-bottom:1px solid var(--uin9, #1d1d1d);padding-bottom:4px;margin-bottom:6px;font-family:inherit}.yz-spaper b{display:block;font-size:19px;line-height:1.25}.yz-spaper p{font-size:12.5px;line-height:1.55;margin:6px 0 0}',
    '.yz-squad{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px}.yz-squad span{display:grid;grid-template-columns:26px minmax(0,1fr);column-gap:8px;padding:6px 8px;border-radius:6px;background:rgba(255,255,255,.05)}.yz-squad i{grid-row:span 2;font-style:normal;font-weight:900;color:var(--uic3_17_1, #e9c46a);font-size:15px;align-self:center;text-align:right}.yz-squad b{font-size:14px;color:var(--ink,#fff);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yz-squad small{font-size:12px;color:var(--muted)}',
    '.yz-rx{display:grid;grid-template-columns:70px minmax(0,1fr);gap:8px;padding:7px 0;border-top:1px solid rgba(255,255,255,.06);font-size:14px}.yz-rx small{color:var(--faint);font-size:12px;font-weight:700}',
    '.yz-unl{display:flex;flex-wrap:wrap;gap:6px}.yz-unl span{font-size:11.5px;padding:3px 8px;border-radius:6px;border:1px solid rgba(var(--uic3_17_1r, 233, 196, 106), .35);color:var(--uic3_17_1, #e9c46a)}',
    '.yz-stft{display:flex;align-items:center;gap:14px;justify-content:space-between;margin-top:16px;padding-top:10px;border-top:1px solid rgba(255,255,255,.08);font-size:11.5px;color:var(--faint);animation:yzFade .5s 2s ease-out both}',
    '.yz-stft .yz-btn{flex-shrink:0;white-space:nowrap}',
    '@keyframes yzLine{from{transform:scaleX(0)}to{transform:scaleX(1)}}@keyframes yzRise{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}@keyframes yzFade{from{opacity:0}to{opacity:1}}',
    '@media (prefers-reduced-motion:reduce){.yz-stk i,.yz-sthero,.yz-stnums,.yz-stcols,.yz-stft{animation:none}}',
    '.yz-wallg{display:grid;grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:8px}.yz-wc{text-align:left;padding:9px 11px;border-radius:9px;border:1px solid rgba(var(--uic3_17_1r, 233, 196, 106), .35);background:rgba(255,255,255,.02);color:var(--text);display:flex;flex-direction:column;gap:2px;cursor:pointer}.yz-wc small{font-size:11px;color:var(--faint)}.yz-wc b{font-size:14px}.yz-wc b em{font-style:normal;color:var(--warn)}.yz-wc span{font-size:11.5px;color:var(--muted)}.yz-wc:hover{border-color:var(--uic3_17_1, #e9c46a)}',
    '.yz-srow{display:grid;grid-template-columns:64px minmax(0,1fr) 30px 40px;gap:8px;align-items:center;padding:3px 0;font-size:12px}.yz-srow small{color:var(--faint);font-size:11px}.yz-srow i{height:5px;border-radius:3px;background:rgba(255,255,255,.06);overflow:hidden}.yz-srow u{display:block;height:100%;background:var(--uic3_17_1, #e9c46a);opacity:.75}.yz-srow b{text-align:right;font-variant-numeric:tabular-nums}.yz-srow em{font-style:normal;color:var(--faint);font-size:11px}',
    '.yz-setg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}@media (max-width:1500px){.yz-setg{grid-template-columns:minmax(0,1fr)}}',
    '.yz-set{border:1px solid var(--line);border-radius:10px;padding:10px 11px;background:rgba(255,255,255,.015)}.yz-set.done{border-color:rgba(var(--uic3_17_1r, 233, 196, 106), .55)}',
    '.yz-set-h{display:flex;align-items:baseline;gap:8px}.yz-set-h b{font-size:13.5px}.yz-set-n{margin-left:auto;font-size:17px;font-weight:900;font-variant-numeric:tabular-nums}.yz-set-n small{font-size:11px;color:var(--faint);font-weight:700}.yz-set-h em{font-style:normal;font-size:11px;font-weight:800;color:var(--warn)}',
    '.yz-set-bar{height:3px;border-radius:2px;background:var(--hair);margin:6px 0 8px;overflow:hidden}.yz-set-bar i{display:block;height:100%;background:var(--acc)}.yz-set.done .yz-set-bar i{background:var(--uic3_17_1, #e9c46a)}',
    '.yz-sls{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}@media (max-width:760px){.yz-sls{grid-template-columns:repeat(3,minmax(0,1fr))}}',
    '.yz-sl{border:1px dashed var(--line);border-radius:7px;padding:5px 6px;min-height:58px;display:flex;flex-direction:column;gap:1px;min-width:0;color:var(--faint)}.yz-sl i{font-style:normal;font-size:14px;opacity:.45}.yz-sl b{font-size:11.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yz-sl small{font-size:11px;line-height:1.3;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
    '.yz-sl.on{border-style:solid;border-color:rgba(var(--acc-rgb),.45);background:rgba(var(--acc-rgb),.06);color:var(--text)}.yz-sl.on i{opacity:1}.yz-sl.on small{color:var(--muted)}',
    '.yz-set-tot{font-size:12px;font-weight:800;color:var(--muted);margin-left:6px}',
    '.yz-aws{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}',
    '.yz-aw{position:relative;border-radius:11px;padding:11px 12px;background:linear-gradient(160deg,var(--uin10, #1a1f2e),var(--uin8, #11151f));border:1px solid transparent;background-clip:padding-box;box-shadow:0 0 0 1px rgba(var(--uic3_17_1r, 233, 196, 106), .5),inset 0 1px 0 rgba(255,255,255,.05)}',
    '.yz-aw::before{content:"";position:absolute;inset:0;border-radius:11px;pointer-events:none;background:linear-gradient(115deg,transparent 30%,rgba(var(--uic10_16_1r, 201, 182, 255), .10) 45%,rgba(var(--uic3_17_1r, 233, 196, 106), .12) 55%,transparent 70%)}',
    '.yz-aw-h{display:flex;justify-content:space-between;align-items:baseline}.yz-aw-h span{font-size:10px;font-weight:900;letter-spacing:.18em;color:var(--uic3_17_1, #e9c46a)}.yz-aw-h small{font-size:11px;color:var(--faint)}',
    '.yz-aw>b{display:block;font-size:16px;font-weight:900;margin-top:4px}.yz-aw-s{display:block;font-size:11px;color:var(--faint);margin-bottom:6px}',
    '.yz-aw-m{display:grid;grid-template-columns:18px minmax(0,1fr) auto;gap:6px;align-items:center;padding:4px 0;border-top:1px solid rgba(255,255,255,.06);font-size:12px}.yz-aw-m i{font-style:normal}.yz-aw-m span{font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.yz-aw-m small{color:var(--faint);font-size:11px}',
    '.yz-aw-near{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:baseline;margin-top:10px;padding-top:8px;border-top:1px solid var(--hair);font-size:12px}.yz-aw-near>b{font-size:11.5px;color:var(--muted)}.yz-aw-near small{color:var(--faint)}'
  ].join('\n');
  function vcss() { if (document.getElementById('yzv-css')) return; var s = document.createElement('style'); s.id = 'yzv-css'; s.textContent = CSS; document.head.appendChild(s); }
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
  function bgCells(G, rr) {
    return '<div class="yz-bg">' + G.cells.map(function (x) {
      var cls = 'yz-cell' + (x.free ? ' fr' : '') + (x.on ? ' on' : '') + (x.ln ? ' ln' : '') + (x.rc && !x.on ? ' rc' : '') + (x.end ? ' end' : '');
      var can = rr && !x.on && !x.free && !x.end;
      return (can ? '<button type="button"' : '<div') + ' class="' + cls + '"' + (can ? ' data-yzrr="' + x.i + '" title="눌러서 이 칸 바꾸기"' : '') + '><b>' + esc(x.t) + '</b><small class="' + (x.fail ? 'yz-dn' : '') + '">' + esc(x.sub) + '</small>' + (x.p ? '<span class="pg"><i style="width:' + Math.round(x.p * 100) + '%"></i></span>' : '') + (can ? '</button>' : '</div>');
    }).join('') + '</div>';
  }
  function bgProgress(G) {
    // Mirror the board's row/column numbering. The centre never supplies a date.
    const lines = Array.from({length:12}, (_, i) => {
      const cells = G.cells.filter(c => {
        const row = Math.floor(c.i / 5), col = c.i % 5;
        return i === 10 ? row === col : i === 11 ? row + col === 4 : (i % 2 ? col : row) === Math.floor(i / 2);
      });
      const left = cells.filter(c => !c.on);
      const dates = cells.filter(c => !c.free && c.on).map(c => G.B.done[c.id])
        .filter(v => /^\d{4}-\d{2}-\d{2}/.test(v)).map(v => v.slice(0,10)).sort();
      return {name:lineName(i) + (i === 10 ? ' ↘' : i === 11 ? ' ↙' : ''), left, date:dates.pop() || ''};
    });
    const near = lines.filter(l => l.left.length && !l.left.some(c => c.fail || c.t === '–'))
      .sort((a,b) => a.left.length - b.left.length);
    const made = lines.filter(l => !l.left.length).sort((a,b) => b.date.localeCompare(a.date));
    const row = (label, detail) => '<div style="display:grid;grid-template-columns:6.8em minmax(0,1fr);gap:8px;padding:8px 0;border-top:1px solid var(--line);font-size:clamp(13px,.8vw,17px);line-height:1.55;overflow-wrap:anywhere"><b>'+label+'</b><div>'+detail+'</div></div>';
    const tasks = near.slice(0, G.reach.length || 2).map(l => row(l.name+' · '+(5-l.left.length)+'/5',
      l.left.map(c => '<div>'+ (Math.floor(c.i/5)+1)+'행 '+(c.i%5+1)+'열 · <b>'+esc(c.t)+'</b> '+esc(c.sub)+'</div>').join(''))).join('');
    const recent = made.slice(0,4).map(l => row(l.name, l.date ? mdKo(l.date)+' 완성' : '완성 날짜가 남아 있지 않아요.')).join('');
    return '<div class="yz-c"><h3>'+(G.reach.length ? '한 칸 남은 줄' : '진행 중인 줄')+'</h3>'+
      (tasks || (G.n === 25 ? '모든 칸을 채웠어요.' : '더 완성할 수 있는 줄이 없어요.'))+'</div>'+
      '<div class="yz-c"><h3>최근 완성한 줄</h3>'+(recent || '한 줄을 완성하면 여기에 기록이 남아요.')+'</div>';
  }
  function bgView(d) {
    if (!K.W()) return '<div class="card"><p class="empty">불러오는 중…</p></div>';
    var G = bgState(d), B = G.B, can = !B.rr[bgMonth(d)] && !d.seasonComplete, rrOn = !!ST.rr && can;
    var pm = perMatch(), yc = function (x) { return '+' + num(Math.round(pm * x)); }, rows = [['빙고 1줄', yc(1), G.lines >= 1], ['빙고 2줄', yc(1), G.lines >= 2], ['빙고 3줄', yc(1), G.lines >= 3], ['4줄째부터', '줄마다 ' + yc(0.5), G.lines >= 4], ['모서리 4칸', yc(1), !!B.cor], ['25칸 전부', yc(5) + ' · 칭호 빙고 마스터', !!B.all]];   // bg-rw-v1: real amounts, no '+ ×1'
    return '<div class="yz-g2"><div class="yz-c"><h3>' + esc(String(d.season || '')) + ' 시즌 빙고<small>' + esc(d.club || '') + ' · 경기가 끝난 뒤에만 채점</small><span class="r" style="display:flex;gap:6px"><span class="yz-chip a">빙고 ' + G.lines + '줄</span><span class="yz-chip">' + G.n + ' / 25</span></span></h3>' + (rrOn ? '<p class="yz-hint" style="margin:6px 0;font-size:13px">점선 칸을 누르면 바로 바뀌어요. 그만두려면 ‘선택 취소’를 누르면 돼요.</p>' : '') + bgCells(G, rrOn) + '</div>'
      + '<div style="display:grid;gap:12px;align-content:start"><div class="yz-c"><h3>보상<small>Y코인 · 게임 속 화폐 · 한 경기 보수 ' + num(pm) + '</small></h3><table class="yz-tbl"><tr><th>달성</th><th>보상</th><th></th></tr>' + rows.map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + (r[2] ? '<span class="yz-chip g">받음</span>' : '') + '</td></tr>'; }).join('') + '</table></div>'
      + '<div class="yz-c" style="display:flex;align-items:center;gap:10px"><div><b style="font-size:13px">칸 바꾸기</b><p class="yz-hint" style="margin:2px 0 0">한 달에 한 번 · 시즌 끝 판정 칸은 못 바꿔요</p></div><button type="button" class="yz-btn' + (rrOn ? ' p' : '') + '" data-yzrrgo="1" style="flex:none" aria-pressed="' + rrOn + '"' + (can ? '' : ' disabled') + '>' + (can ? (rrOn ? '선택 취소' : '바꿀 칸 고르기') : (d.seasonComplete ? '시즌 종료' : '이번 달은 썼어요')) + '</button></div></div>' + bgProgress(G) + '</div>';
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
  function mcView(d) {
    var M = mcSnap(d), S = store(d), T = tierOf(M.ovr), nicks = nickList(d, M), pick = nicks.filter(function (x) { return x[0] === S.mcard.nick; })[0] || nicks[0], name = mgrName(d);
    var lab = [['att', '공격'], ['def', '수비'], ['yth', '육성'], ['xfr', '이적'], ['tlk', '입담'], ['riv', '라이벌']];
    var front = '<div class="yz-mc" style="--tier:' + T[1] + '"><div style="display:flex;align-items:flex-start"><div><div class="m-ovr">' + M.ovr + '</div><div class="m-tier">MANAGER · ' + T[0] + '</div></div><div style="margin-left:auto;text-align:right">' + (function () { try { return Y.teamLogo(d, d.club, 'yz-lg'); } catch (e) { return ''; } })() + '<div class="yz-lbl" style="margin-top:4px">' + esc(String(d.season || '')) + '</div></div></div>'
      + '<div class="m-face">' + (name === '감독' ? (function () { try { return Y.teamLogo(d, d.club, 'yz-lg big'); } catch (e) { return ''; } })() || 'M' : esc(initials(name))) + '</div><div class="m-nm">' + esc(name === '감독' ? shortClub(d.club) + ' 감독' : name) + '</div><div class="m-nick">"' + esc(pick[0]) + '"</div><div class="m-why">' + esc(pick[1]) + '</div>'
      + '<div class="m-st">' + lab.map(function (x) { return '<div><span>' + x[1] + '</span><b>' + M.st[x[0]] + '</b></div>'; }).join('') + '</div></div>';
    var lines = (d.seasonLines || []).filter(function (s) { return s.played; }), cs = d.careerSeasons || [];
    // mc-now-v1: a first season (or a save whose history has no line yet) still gets its row, from the live table
    var fromTable = false;
    try {
      var st0 = d.status || {}, row = st0;
      if (+st0.played > 0 && !lines.some(function (s) { return s.season === d.season; })) {
        var complete = function (r) {
          return r && +r.played === +st0.played && [r.won, r.drawn, r.lost].every(function (n) {
            return n != null && n !== '' && Number.isInteger(+n) && +n >= 0;
          }) && +r.won + +r.drawn + +r.lost === +r.played;
        };
        if (!complete(row)) {
          var mine = (Array.isArray(d.table) ? d.table : []).filter(function (r) { return r && r.mine && complete(r); });
          if (mine.length === 1) { row = mine[0]; fromTable = true; }
        }
        if (complete(row)) lines.push({ season: d.season, division: d.division, pos: row.pos || st0.position, won: +row.won, drawn: +row.drawn, lost: +row.lost, played: +row.played, current: 1 });
      }
    } catch (e) { }
    var limited = lines.length > 7;
    lines = lines.slice(-7);
    var waiting = !lines.some(s => s.season === d.season);
    var tw = 0, td = 0, tl = 0; lines.forEach(function (s) { tw += s.won; td += s.drawn; tl += s.lost; });
    var div = function (s) { return esc(String(s.division || '').replace(/프리미어 ?리그|Premier League/, 'PL').replace(/EFL /, '').replace(/챔피언십|Championship/, 'CH').replace(/리그 원|League One/, 'L1').replace(/리그 투|League Two/, 'L2').slice(0, 6)); };
    var best = null; log(d).forEach(function (m) { var s = (m.gf - m.ga) + (m.opp === rival(d) ? 2 : 0); if (m.res === 'W' && (!best || s > best.s)) best = { m: m, s: s }; });
    var most = (d.squad || []).slice().sort(function (a, b) { return (b.apps || 0) - (a.apps || 0); })[0];
    var pq = press(d).list.filter(function (e) { return e.done && e.head && e.verdict && e.vmood > 0; }).slice(-1)[0];
    var back = '<div class="yz-mcb"><div class="h"><b>' + esc(name === '감독' ? shortClub(d.club) + ' 감독' : name) + '</b><span>감독 커리어</span></div><div style="font-size:11px;margin:5px 0 0">' + esc((cs.length ? cs.map(function (s) { return s.club; }).filter(function (c, i, a) { return a.indexOf(c) === i; }).join(' → ') : d.club || '')) + ' · 트로피 ' + M.tro + ' · 승격 ' + M.promo + '</div>'
      + '<table><tr><th>시즌</th><th>리그</th><th>순위</th><th>승</th><th>무</th><th>패</th><th>승률</th></tr>' + lines.map(function (s) { return '<tr' + (s.season === d.season ? ' style="font-style:italic" title="진행 중인 시즌"' : '') + '><td>' + esc(String(s.season).replace(/^20/, '').replace('/20', '-').replace('/', '-')) + '</td><td>' + div(s) + '</td><td>' + (s.pos || '') + '</td><td>' + s.won + '</td><td>' + s.drawn + '</td><td>' + s.lost + '</td><td>' + (s.played ? (100 * s.won / s.played).toFixed(1) + '%' : '') + '</td></tr>'; }).join('')
      + (waiting ? '<tr><td colspan="7" style="text-align:center">이번 시즌 기록 대기 중</td></tr>' : '')
      + (lines.length > 1 ? '<tr><td colspan="3"><b>' + (limited ? '최근 7시즌' : '통산') + '</b></td><td><b>' + tw + '</b></td><td><b>' + td + '</b></td><td><b>' + tl + '</b></td><td><b>' + ((tw + td + tl) ? (100 * tw / (tw + td + tl)).toFixed(1) + '%' : '') + '</b></td></tr>' : '') + '</table>'
      + '<div class="f">' + (best ? '<b>명경기</b> ' + esc(best.m.opp) + ' ' + best.m.gf + '-' + best.m.ga + ' (' + esc(String(best.m.date).slice(0, 7).replace('-', '.')) + ')<br>' : '') + (most ? '<b>최다 출전</b> ' + esc(ln(most.name)) + ' ' + (most.apps || 0) + '경기 (이번 시즌)<br>' : '') + '<b>경기당</b> 득점 ' + num(M.gpg, 2) + ' · 실점 ' + num(M.apg, 2) + ' · 승점 ' + num(M.ppg, 2) + '<br>' + (M.RL ? '<b>라이벌전</b> ' + M.rw + '승 ' + (M.RL - M.rw - M.rl) + '무 ' + M.rl + '패<br>' : '') + (pq ? '<b>말말말</b> "' + esc(pq.head.slice(0, 38)) + '" (적중)' : '<b>기자회견</b> ' + M.pn + '번') + '</div>'
      + '<div class="ft">' + (fromTable ? '이번 시즌 승·무·패는 리그 순위표 기준' : '보이는 기록으로만 계산 · 숨은 능력치 안 씀') + '</div></div>';
    var seas = Object.keys(S.mcard.seasons).sort().slice(-6);
    var coll = seas.map(function (k) { var x = S.mcard.seasons[k], t = tierOf(x.o); return '<div class="yz-mini-c" style="--tier:' + t[1] + '"><b>' + x.o + '</b><span>' + esc(k.replace(/^20/, '').replace('/20', '-')) + '</span><span style="font-size:11px;color:var(--uin26, #8693a6)">' + (x.fixed ? t[0] : '진행 중') + '</span></div>'; }).join('') + '<div class="yz-mini-c no"><b>?</b><span>다음 시즌</span></div>';
    var side = '<div class="yz-side" style="display:grid;gap:12px;align-content:start"><div class="yz-c"><h3>시즌 카드<small>시즌이 끝나면 등급이 정해져요</small></h3><div style="display:flex;gap:8px;flex-wrap:wrap">' + coll + '</div></div>'
      + '<div class="yz-c"><h3>별명<small>기록이 바뀌면 후보도 바뀌어요</small></h3><div class="yz-nick">' + nicks.map(function (x) { return '<button type="button" data-yznick="' + esc(x[0]) + '" class="' + (x === pick ? 'on' : '') + '" title="' + esc(x[1]) + '">' + esc(x[0]) + '</button>'; }).join('') + '</div></div>'
      + '<div class="yz-c"><h3>등급 계산<small>보이는 기록만</small></h3><table class="yz-tbl"><tr><td>공격 · 수비</td><td style="text-align:left">경기당 득점 · 실점 (커리어)</td></tr><tr><td>육성</td><td style="text-align:left">유스 데뷔 · 21세 이하 출전 시간</td></tr><tr><td>이적</td><td style="text-align:left">영입 성적표 평균</td></tr><tr><td>입담</td><td style="text-align:left">기자회견 수 · 예언 적중</td></tr><tr><td>라이벌</td><td style="text-align:left">라이벌전 승패</td></tr><tr><td>종합</td><td style="text-align:left">위 + 경기당 승점 + 트로피 · 승격 보너스</td></tr></table></div></div>';
    return '<div class="yz-mc-wrap">' + front + back + side + '</div>';
  }

  function setsView(d) {
    css(); var D = setsData(d), done = setsPay(d, D, !store(d).setsDay), full = D.sets.filter(function (x) { return done[x.id]; }).length, S = store(d), aw = S.awk || {};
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

  function stage(id, html) { css(); openOv(id, '<div class="yz-stg">' + html + '</div>'); var o = document.getElementById(id); if (o) { o.classList.add('yz-stov'); var b = o.querySelector('.yz-box'); if (b) b.classList.add('yz-stbox'); } }
  function fmtN(n) { return (+n || 0).toLocaleString('ko-KR'); }
  function bigCards(d, n) { try { var A = Y.cardsAll(d), T = Y.CARD_T || {}, by = {}; (A.list || []).forEach(function (c) { if (c && c.club === d.club && cn(c.n) === cn(n) && T[c.t] && c.t !== 'shame' && c.t !== 'bye') { if (!by[c.t] || String(c.sea) > String(by[c.t].sea)) by[c.t] = c; } });
    return Object.keys(by).map(function (t) { return by[t]; }).sort(function (a, b) { return T[b.t].rar - T[a.t].rar || String(b.sea).localeCompare(String(a.sea)); }).slice(0, 4).map(function (c) { return { ic: T[c.t].icon || '', t: T[c.t].ko, s: c.sea }; }); } catch (e) { return []; } }
  // C: a player of 200+ club games (the 레전드관 record) who leaves (not on loan) → 3 game days of fan vote → the manager decides.
  function retShow(d, key) {
    var R = store(d).ret, c = R && R.done[key]; if (!c) return; var hl = bigCards(d, c.n), club = esc(d.club || '');
    var face = ''; try { face = Y.faceHtml ? Y.faceHtml(c.id, c.n, 'face') : ''; } catch (e) { }
    stage('yz-retov', '<div class="yz-stk"><span>' + club + '</span><i></i><span>영구결번</span></div>'
      + '<div class="yz-sthero"><div class="yz-bignum">' + esc(c.num || '★') + '</div><div class="yz-sthn">' + (face ? '<span class="yz-stface">' + face + '</span>' : '') + '<b>' + esc(c.n) + '</b><small>' + esc([c.pos, c.span, c.seasons + '시즌'].filter(Boolean).join(' · ')) + '</small><em>' + (c.num ? esc(c.num) + '번은 이제 누구도 달지 않습니다' : '클럽이 그의 이름을 남깁니다') + '</em></div></div>'
      + '<div class="yz-stnums"><span><b>' + fmtN(c.apps) + '</b><small>경기</small></span><span><b>' + fmtN(c.goals) + '</b><small>골</small></span><span><b>' + fmtN(c.assists) + '</b><small>도움</small></span><span><b>' + fmtN(c.tro) + '</b><small>트로피</small></span><span><b>' + c.pct + '<em>%</em></b><small>팬 찬성</small></span></div>'
      + '<div class="yz-stcols"><div>' + (function () { var rw = c.rows || [], mx = Math.max.apply(null, [1].concat(rw.map(function (r) { return r[1]; })));
          return (rw.length ? '<h4>시즌별 출전</h4>' + rw.map(function (r) { return '<div class="yz-srow"><small>' + esc(r[0]) + '</small><i><u style="width:' + Math.round(r[1] / mx * 100) + '%"></u></i><b>' + r[1] + '</b><em>' + (r[2] ? r[2] + '골' : '') + '</em></div>'; }).join('') : '')
            + (hl.length ? '<h4 style="margin-top:10px">함께한 순간</h4>' + hl.map(function (h) { return '<div class="yz-stm"><i>' + esc(h.ic) + '</i><span>' + esc(h.t) + '</span><small>' + esc(h.s) + '</small></div>'; }).join('') : ''); })() + '</div>'
      + '<div class="yz-spaper"><small>' + club + ' 크로니클 · 특별판 · ' + esc(ymdKo(c.date)) + '</small><b>' + esc(d.club || '') + ', ' + (c.num ? esc(c.num) + '번을 ' : '') + esc(c.n) + '에게 영원히</b><p>' + esc(c.span) + ', ' + fmtN(c.apps) + '경기. 팬 ' + c.pct + '%가 찬성했고 감독이 결정했다. ' + (c.to ? '그는 이제 ' + esc(c.to) + '에서 뛰지만, ' : '') + '이 번호의 마지막 주인은 그로 남는다.</p></div></div>'
      + '<div class="yz-stft"><span><b>FM 안은 바뀌지 않아요.</b> 결번은 야고비 안의 기록과 연출이에요(게임 데이터는 건드리지 않아요). FM에서 ' + (c.num ? esc(c.num) + '번을 ' : '이 번호를 ') + '새 선수에게 주지 않으면 결번이 지켜져요. 레전드관과 등번호 계보에 🔒로 남고, 누가 그 번호를 달면 비서가 알려 줘요.</span><button type="button" class="yz-btn" data-yzclose>닫기</button></div>');
  }
  // D: title / promotion clinched (checkClinch) or a cup won (checkNewTrophies) → once, never during a match.
  function paradeShow(d, k, ok) {
    if (ok && !ok()) return;
    var P = (store(d).parade || {})[k]; if (!P) return; css(); var club = esc(P.club || d.club || '');
    var crest = d.hasCrest ? '<img class="yz-stcrest" src="/img/crest?v=' + encodeURIComponent(P.club || d.club || '') + '" alt="" onerror="this.remove()">' : '';
    var V = { club: P.club, comp: P.comp, n: P.w }, tg = {}; tg[P.kind] = 1;
    var rx = K.W() ? [K.W().say({ chan: 'parade.fan', id: k, tags: tg }, PAR_FAN, V, true), K.W().say({ chan: 'parade.press', id: k, tags: tg }, PAR_PRESS, V, true), K.W().say({ chan: 'parade.rival', id: k, tags: tg }, PAR_RIVAL, V, true)] : [];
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
  var PAR_FAN = ['title|이 순간을 몇 년이나 기다렸냐 진짜', 'title|{club} 우승 ㅠㅠ 오늘은 다 같이 운다', 'promo|올라간다! 다음 시즌은 한 단계 위에서', 'promo|승격 확정 ㅠㅠ 시즌권 바로 갱신함', 'cup|{comp} 트로피 들었다 오늘 잠 못 잠', 'cup|결승 이긴 거 아직도 실감 안 남', 'title|우승 확정 날 같이 본 사람들 평생 기억함', 'promo|이 팀 응원하길 잘했다 진짜', 'cup|우리 팀이 트로피 드는 걸 내 눈으로 봤다', '오늘은 그냥 다 좋다'];
  var PAR_PRESS = ['title|{club}, 정상에 서다', 'title|{n}승의 시즌, {club}의 이름으로 끝나다', 'promo|{club}, 한 계단 위로', 'promo|승격의 밤, {club}가 증명했다', 'cup|{club}, {comp} 정상', 'cup|트로피는 {club}의 것', 'title|올 시즌의 주인은 {club}', 'promo|{club}의 시즌, 승격으로 완성', 'cup|{comp}, 마지막에 웃은 건 {club}', '{club}의 날'];
  var PAR_RIVAL = ['title|인정은 한다. 올해는 너희 해', 'promo|올라가서 고생 좀 해 봐라', 'cup|컵 하나로 너무 좋아하지 마라', 'title|내년에도 그럴 줄 알지?', 'title|운이 좋았다고 해 두자', 'promo|위에서 보자. 아니 밑에서 보겠네', 'promo|한 시즌 만에 내려오지나 마라', 'cup|결승 운 좋았다', '…축하는 안 한다'];
  Y.mods.funv = { tdPop: function () { css(); vcss(); return tdPop.apply(null, arguments); }, bgView: function () { css(); vcss(); return bgView.apply(null, arguments); }, mcView: function () { css(); vcss(); return mcView.apply(null, arguments); }, setsView: function () { css(); vcss(); return setsView.apply(null, arguments); }, retShow: function () { css(); vcss(); return retShow.apply(null, arguments); }, paradeShow: function () { css(); vcss(); return paradeShow.apply(null, arguments); }, paradeWall: function () { css(); vcss(); return paradeWall.apply(null, arguments); } };
})();
