/* GPT-93 W-1 · Information window and merged player-board story renderer. Bound once on demand by app.js. */
(function () {
  'use strict';
  window.YG.mods.noteview = function (hooks) {
  const {
    GF_MS, GSL_ROT, GS_MS, cleanName, esc, faceHtml, gs4Enabled, gsMax, gsPct, gsPnCss, gsQuiet, gsSlim,
    gsStorySizeOn, gsTone, gsZoom, isOverlay, lastName, logoSrc, mcMinute, mnMineHome, num, ovNoteBeat, sbxCol,
    state, requestNote
  } = hooks;

  var GT_EN = { '리그': 'LEAGUE', '순위': 'LIVE TABLE', '기록': 'RECORD', '구단': 'RECORD', '이정표': 'RECORD', '교체': 'SUBS', '경고': 'CARDS', '퇴장': 'RED CARD', '숫자': 'STATS', '경기 숫자': 'STATS', '시즌': 'SEASON', '영입': 'SIGNING', '감독': 'MANAGER', '흐름': 'FLOW', '후반': '2ND HALF', '폼': 'FORM', '팬': 'FANS', '컵': 'CUP', '체력': 'FITNESS', '징크스': 'JINX', '노트': 'NOTE', '전반': '1ST HALF', '이달': 'AWARD', '약속': 'PROMISE', '신문': 'PRESS', '목표': 'TARGET', '스타일': 'STYLE', '선수단': 'SQUAD', '부상': 'INJURY', '효과': 'IMPACT', '선수': 'PLAYER', '상대': 'OPPONENT', '전적': 'H2H', '상대 전적': 'H2H', '분위기': 'MOOD', '보드': 'BOARD', '미션': 'MISSION', '라이벌': 'RIVAL', '다음': 'NEXT', '일정': 'FIXTURE', '관중': 'CROWD', '레이스': 'MVP RACE', '다른 곳': 'SCORES', '다른 구장': 'SCORES', '타구장': 'SCORES', '오늘': 'MATCH', '경기': 'MATCH', '전망': 'MATCH', '정보': 'INFO', 'xG 흐름': 'XG RACE', '기억': 'MEMORY', '작년': 'LAST YEAR', '페이스': 'PACE', '주인공': 'STAR', '경계': 'DANGER', '복귀': 'RETURN', '순간': 'MOMENT', '내 카드': 'MY CARD', '주의': 'ALERT' };   /* label-v1 + storysize-v1: small English caps over each Korean label */
  GT_EN['지금'] = 'LIVE';
  /* storysize-v1 (GEMINI-62, jacob picked 이야기 카드 A 480×64): one fixed 480×64 box for every info-board card in gt & gsT2 (gsL2 stays 34px):
     88px club-colour tag + 2px gold bottom bar · 274px two-line middle (sans tabular numbers in every skin) · 118px right picture always filled */

  var GS_SZ_SANS = 'Pretendard,"Pretendard Variable","Noto Sans CJK KR","Noto Sans KR","Malgun Gothic",-apple-system,BlinkMacSystemFont,sans-serif';
  var GS_SZ_B = 'html body .gs.gs-live.gt.gt-sz.gt-sz.gt-sz.gt-sz.gt-sz.gt-sz';
  var GS_SZ_CSS = ('&,& *{box-sizing:border-box!important;font-family:' + GS_SZ_SANS + '!important;--os-num:' + GS_SZ_SANS + '!important;font-variant-numeric:tabular-nums!important;font-feature-settings:"tnum" 1!important}'
    + '&{--pn-bg:linear-gradient(180deg,rgba(20,21,26,.98),rgba(13,14,18,.98));--pn-tx:#f0f2f5;--pn-mu:#a8aeb8;--pn-mu2:#9ea5b1;--pn-ac:#f2b134;--pn-ln:rgba(255,255,255,.11);--pn-trk:#2b2e36;--pn-dot:rgba(255,255,255,.22);--pn-up:#6fdc93;--pn-dn:#ff808a;--pn-cut:#ff808a;--pn-bad:#ff808a;--pn-sh:0 8px 22px rgba(0,0,0,.48),inset 0 0 0 1px rgba(255,255,255,.1);--pn-sbg:rgba(255,255,255,.055);--pn-onbg:rgba(242,177,52,.15);width:480px!important;min-width:480px!important;max-width:480px!important;height:64px!important;min-height:64px!important;max-height:64px!important;display:flex!important;flex-direction:row!important;align-items:stretch!important;padding:0!important;margin:0!important;border:0!important;border-radius:5px!important;clip-path:none!important;overflow:hidden!important;position:relative!important;background:var(--pn-bg)!important;color:var(--pn-tx)!important;box-shadow:var(--pn-sh)!important;gap:0!important}'
    + 'html body.ysk-ovset-night @{--pn-bg:repeating-linear-gradient(0deg,rgba(120,200,255,.035) 0 1px,transparent 1px 3px),linear-gradient(180deg,#0d1626,#0a1020);--pn-tx:#e4f1fb;--pn-mu:#9db4c8;--pn-mu2:#9db4c8;--pn-ac:#6fd0ff;--pn-ln:rgba(111,208,255,.26);--pn-trk:rgba(111,208,255,.15);--pn-dot:rgba(111,208,255,.26);--pn-sbg:rgba(111,208,255,.08);--pn-onbg:rgba(111,208,255,.16);--pn-sh:0 8px 22px rgba(0,0,0,.5),inset 0 0 0 1px rgba(111,208,255,.32)}'
    + 'html body.ysk-ovset-hall @{--pn-bg:linear-gradient(180deg,#1c1916,#121010);--pn-tx:#f3ead6;--pn-mu:#cbbd9c;--pn-mu2:#cbbd9c;--pn-ac:#e2be68;--pn-ln:rgba(214,178,94,.3);--pn-trk:rgba(214,178,94,.16);--pn-dot:rgba(214,178,94,.28);--pn-sbg:rgba(214,178,94,.08);--pn-onbg:rgba(214,178,94,.18);--pn-sh:0 8px 22px rgba(0,0,0,.55),inset 0 0 0 1.5px rgba(214,178,94,.46)}'
    + 'html body.ysk-ovset-terrace @{--pn-bg:#17101a;--pn-tx:#fbefe8;--pn-mu:#d9c6c9;--pn-mu2:#d9c6c9;--pn-ac:var(--os-c2,#f2b632);--pn-ln:rgba(255,255,255,.16);--pn-trk:rgba(255,255,255,.13);--pn-dot:rgba(255,255,255,.22);--pn-sbg:rgba(255,255,255,.06);--pn-onbg:rgba(242,182,50,.16);--pn-sh:0 8px 22px rgba(0,0,0,.5),inset 0 0 0 1px rgba(255,255,255,.18)}'
    + 'html body.ysk-ovset-chalk @{--pn-bg:#17271f;--pn-tx:#f3f6ef;--pn-mu:#c3cfbf;--pn-mu2:#c3cfbf;--pn-ac:#ffd86b;--pn-ln:rgba(234,240,230,.26);--pn-trk:rgba(234,240,230,.15);--pn-dot:rgba(234,240,230,.24);--pn-sbg:rgba(234,240,230,.07);--pn-onbg:rgba(255,216,107,.16);--pn-sh:0 8px 22px rgba(0,0,0,.5),inset 0 0 0 1.5px rgba(234,240,230,.3)}'
    + 'html body.ysk-ovset-led @{--pn-bg:radial-gradient(rgba(255,176,0,.08) 1px,transparent 1.5px) 0 0/4px 4px,#050505;--pn-tx:#ffe8b0;--pn-mu:#ffcf73;--pn-mu2:#ffcf73;--pn-ac:#ffb000;--pn-ln:#3a2a10;--pn-trk:#261b0a;--pn-dot:#4a3410;--pn-sbg:#140d04;--pn-onbg:rgba(255,176,0,.18);--pn-sh:0 8px 22px rgba(0,0,0,.6),inset 0 0 0 1px #3a2a10}'
    + 'html body.ysk-ovset-paper @{--pn-bg:radial-gradient(rgba(0,0,0,.05) 1px,transparent 1.3px) 0 0/4px 4px,#efe9dc;--pn-tx:#16130f;--pn-mu:#4a4238;--pn-mu2:#4a4238;--pn-ac:#a80d26;--pn-ln:rgba(22,19,15,.18);--pn-trk:rgba(22,19,15,.12);--pn-dot:rgba(22,19,15,.24);--pn-up:#14532d;--pn-dn:#9f1d1d;--pn-cut:#9f1d1d;--pn-bad:#9f1d1d;--pn-sbg:rgba(22,19,15,.06);--pn-onbg:rgba(168,13,38,.1);--pn-sh:0 4px 14px rgba(0,0,0,.22),inset 0 0 0 1.5px #16130f;text-shadow:none!important}'
    + 'html body.ysk-ovset-day @{--pn-bg:#f6f8fb;--pn-tx:#0f1b2d;--pn-mu:#3d4d63;--pn-mu2:#3d4d63;--pn-ac:#a50e29;--pn-ln:rgba(15,27,45,.15);--pn-trk:rgba(15,27,45,.11);--pn-dot:rgba(15,27,45,.22);--pn-up:#14532d;--pn-dn:#a50e29;--pn-cut:#a50e29;--pn-bad:#a50e29;--pn-sbg:rgba(15,27,45,.055);--pn-onbg:rgba(165,14,41,.1);--pn-sh:0 4px 14px rgba(0,0,0,.2),inset 0 0 0 1px #c3cedc;text-shadow:none!important}'
    + '& .gt-tab{width:88px!important;min-width:88px!important;max-width:88px!important;height:64px!important;flex:0 0 88px!important;padding:0 4px 0 8px!important;margin:0!important;border:0!important;border-bottom:2px solid #f2b134!important;box-shadow:none!important;transform:none!important;clip-path:polygon(0 0,100% 0,88% 100%,0 100%)!important;background:linear-gradient(105deg,var(--pn-c1,#6d1a26),var(--pn-c2,#4a111b))!important;display:flex!important;flex-direction:column!important;justify-content:center!important;align-items:flex-start!important;gap:1px!important;overflow:hidden!important;position:relative!important}'
    + 'html body:not(.ysw-ovset):not([class*="ysk-ovtop-"]) @{--pn-bg:rgba(14,15,19,.92);border-left:4px solid var(--pn-c1,#6d1a26)!important;border-radius:6px!important}'   /* info-a-v1 (jacob 12-15 01:06 KST picked 정보창 A 방송 유리판): flat see-through base + club-colour edge */
    + '& .gt-tab{width:84px!important;min-width:84px!important;max-width:84px!important;flex:0 0 84px!important;clip-path:none!important;border-bottom:0!important}html body:not(.ysw-ovset):not([class*="ysk-ovtop-"]) @ .gt-tab{background:linear-gradient(160deg,var(--pn-c1,#6d1a26),var(--pn-c2,#4a111b))!important}'
    + '& .gt-side{background:rgba(255,255,255,.04)!important}& .gt-pic{border-left:0!important}& .gt-v em,& .gt-v b{font-size:22px!important}'
    + '&.pin .gt-tab{padding-top:12px!important}& .gt-tab::after,& .gt-tab i,& .gt-s,& .gt-side::before,& .gt-nv em{display:none!important}'
    + '& .gt-tab s{display:block!important;order:0!important;font-size:10.3px!important;font-weight:900!important;font-style:normal!important;letter-spacing:.04em!important;line-height:1.15!important;color:var(--pn-kic,#e7c4c9)!important;text-decoration:none!important;white-space:nowrap!important;overflow:hidden!important;max-width:100%!important;text-shadow:none!important}'
    + '& .gt-tab s.sm{font-size:9.8px!important;font-weight:800!important;letter-spacing:-.025em!important}'
    + '& .gt-tab b{display:block!important;order:1!important;font-size:13.5px!important;font-weight:900!important;letter-spacing:-.01em!important;line-height:1.2!important;color:#fff!important;text-shadow:none!important;white-space:nowrap!important;overflow:hidden!important;max-width:100%!important}'
    + '& .gt-tab b.sm{font-size:12px!important}'
    + '& .gt-tab u{position:absolute!important;left:8px!important;top:3px!important;right:auto!important;bottom:auto!important;font-size:9.5px!important;font-weight:800!important;line-height:1!important;color:#ffe9a8!important;text-decoration:none!important;text-shadow:none!important}'
    + 'html body.ysk-ovset-night @ .gt-tab{background:linear-gradient(105deg,#123a63,#0c2642)!important;border-bottom-color:#6fd0ff!important}html body.ysk-ovset-night @ .gt-tab s{color:#9fe1ff!important}'
    + 'html body.ysk-ovset-hall @ .gt-tab{background:linear-gradient(105deg,#2d2519,#1c1710)!important;border-bottom-color:#e2be68!important}html body.ysk-ovset-hall @ .gt-tab s{color:#e8cf8e!important}'
    + 'html body.ysk-ovset-terrace @ .gt-tab{background:repeating-linear-gradient(-45deg,var(--os-c1,#8a1538) 0 10px,color-mix(in srgb,var(--os-c1,#8a1538) 70%,#000) 10px 20px)!important;border-bottom-color:var(--os-c2,#f2b632)!important}html body.ysk-ovset-terrace @ .gt-tab s{color:#ffe7b0!important}'
    + 'html body.ysk-ovset-chalk @ .gt-tab{background:linear-gradient(105deg,#21382c,#17271f)!important;border-bottom-color:#ffd86b!important}html body.ysk-ovset-chalk @ .gt-tab s{color:#d7e4d3!important}'
    + 'html body.ysk-ovset-led @ .gt-tab{background:#160b00!important;border-bottom-color:#ffb000!important}html body.ysk-ovset-led @ .gt-tab s{color:#ffcf73!important;text-shadow:none!important}html body.ysk-ovset-led @ .gt-tab b{color:#ffb000!important}'
    + 'html body.ysk-ovset-paper @ .gt-tab{background:#a80d26!important;border-bottom-color:#16130f!important}html body.ysk-ovset-paper @ .gt-tab s{color:#ffe4e6!important}'
    + 'html body.ysk-ovset-day @ .gt-tab{background:#0f1b2d!important;border-bottom-color:#a50e29!important}html body.ysk-ovset-day @ .gt-tab s{color:#b8cce8!important}'
    + '& .gt-mid{flex:1 1 0%!important;min-width:0!important;height:64px!important;padding:7px 10px!important;margin:0!important;display:flex!important;flex-direction:column!important;justify-content:center!important;align-items:stretch!important;gap:0!important;overflow:hidden!important;background:none!important}'
    + '& .gt-bx{display:flex!important;flex-direction:column!important;justify-content:center!important;gap:3px!important;min-width:0!important;width:100%!important;overflow:hidden!important}'
    + '& .gt-k,& .gt-k>b{display:block!important;font-size:11px!important;font-weight:700!important;line-height:1.2!important;color:var(--pn-mu,#a8aeb8)!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;margin:0!important;padding:0!important;background:none!important;border:0!important;box-shadow:none!important;height:auto!important;width:100%!important;text-shadow:none!important}'
    + '& .gt-v{display:block!important;font-size:14px!important;font-weight:800!important;line-height:1.18!important;color:var(--pn-tx,#f0f2f5)!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;-webkit-line-clamp:unset!important;text-shadow:none!important;min-width:0!important;width:100%!important;margin:0!important;padding:0!important;background:none!important}'
    + '& .gt-v em,& .gt-v b{font-style:normal!important;font-size:20px!important;font-weight:900!important;line-height:1!important;color:var(--pn-ac,#f2b134)!important;border:0!important;text-shadow:none!important}'
    + '& .gt-v.sm{font-size:13px!important}& .gt-v.sm em,& .gt-v.sm b{font-size:17px!important}'
    + '& .gt-v.xs{font-size:12px!important}& .gt-v.xs em,& .gt-v.xs b{font-size:14.5px!important}'
    + '& .gt-v em.bad{color:var(--pn-bad,#ff808a)!important}'
    + '& .gt-v .up,& .gt-v .nx-up{font-size:12.5px!important;font-weight:900!important;color:var(--pn-up,#6fdc93)!important;margin-left:3px}'
    + '& .gt-v .dn,& .gt-v .nx-up.dn{font-size:12.5px!important;font-weight:900!important;color:var(--pn-dn,#ff808a)!important;margin-left:3px}'
    + '& .gt-side{flex:0 0 118px!important;width:118px!important;min-width:118px!important;max-width:118px!important;height:64px!important;min-height:64px!important;max-height:64px!important;padding:0!important;margin:0!important;border:0!important;overflow:hidden!important;display:flex!important;flex-direction:row!important;align-items:stretch!important;position:relative!important;opacity:1!important}'
    + '& .gt-pic{width:118px!important;min-width:118px!important;max-width:118px!important;height:64px!important;min-height:64px!important;max-height:64px!important;flex:0 0 118px!important;padding:8px 4px 3px!important;margin:0!important;border-left:1px solid var(--pn-ln,rgba(255,255,255,.11))!important;display:flex!important;align-items:center!important;justify-content:center!important;overflow:hidden!important;position:relative!important}'
    + '& .gt-pic.gt-pic-xr{padding:8px 0!important}'
    + '& :is(.nx-blb,.nx-cap,.nx-lad div,.nx-fbdg,.nx-chip,.nx-chips.c6 .nx-chip,.nx-rtx span,.nx-kv span,.nx-kv i){font-size:10.5px!important}'
    + '& :is(.nx-blb,.nx-cap,.nx-rtx span,.nx-kv span){color:var(--pn-mu)!important}& :is(.nx-blb b,.nx-mk){color:var(--pn-tx)!important}& :is(.nx-lad div,.nx-kv i){color:var(--pn-mu2)!important}'
    + '&[data-gk="note:othergoal"] :is(.gt-tab s,.gt-tab u,.nx-lad div,.nx-lad div *){font-size:11px!important}'
    + '& .nx-lad div{height:16px;line-height:16px;gap:4px}& :is(.nx-lad span,.nx-lad u,.nx-lad i){color:inherit!important}& .nx-lad span{min-width:13px}& .nx-lad u{flex:1;max-width:none}& .nx-lad i{margin-left:auto;font-weight:800}& .nx-lad .me,& .nx-lad .me *{color:var(--pn-ac,#f2b134)!important;font-weight:900}& .nx-lad .cut,& .nx-lad .cut *{color:var(--pn-cut,#e05263)!important}'
    + '& :is(.nx-fr,.nx-face,.nx-fr svg.nx-rarc){width:40px;height:40px}& .nx-face.ring,& .nx-rsvg{width:36px;height:36px}& .nx-fside{margin-left:6px}& .nx-mk{margin-left:5px;font-size:15px}& .nx-mk.plus,& .nx-fbdg.plus{color:var(--pn-bad)!important}& .nx-mk.star,& .nx-fbdg{color:var(--pn-ac)!important;text-shadow:none}& .nx-mk.star{font-size:14px}& .nx-mk.inl{margin-left:0;font-size:12px}& .nx-rtx b{font-size:13.5px}& .nx-kv b{font-size:14px}'
    + '& .nx-chip{color:#fff!important}& .nx-chips.c6{gap:1.5px}& .nx-chips.c6 .nx-chip{width:16px;height:17px}& .nx-chip.w{background:#157a40!important}& .nx-chip.d{background:#525760!important}& .nx-chip.l{background:#b82e40!important}'
    + '& .gt-xr{display:flex;align-items:center;justify-content:center;width:118px!important;min-width:118px!important;max-width:118px!important;height:48px!important;overflow:hidden}& .gt-xr svg{display:block;width:118px!important;height:48px!important;flex:none}'
    + '& .gt-xr polyline{fill:none;stroke-width:2.1;stroke-linejoin:round;stroke-linecap:round}& .gt-xr polyline.u{stroke:var(--pn-ac)!important}& .gt-xr polyline.t{stroke:var(--pn-mu2)!important;stroke-width:1.6}'
    + '& .gt-xr circle.u{fill:var(--pn-ac)!important;stroke:rgba(0,0,0,.45);stroke-width:1.2}& .gt-xr circle.t{fill:var(--pn-mu)!important;stroke:rgba(0,0,0,.45);stroke-width:1.2}& .gt-xr line.m{stroke:var(--pn-ln)!important;stroke-width:1;stroke-dasharray:2 2}'
    + '& .gt-ots{width:100%;display:flex;flex-direction:column;gap:4px;justify-content:center;min-width:0}'
    + '& .gt-och{display:flex;align-items:center;justify-content:space-between;gap:2px;height:22px;padding:0 4px;border-radius:4px;background:var(--pn-sbg);font-size:10.5px;font-weight:800;color:var(--pn-tx)!important;overflow:hidden;white-space:nowrap}'
    + '& .gt-och u{text-decoration:none;overflow:hidden;text-overflow:ellipsis;min-width:0;letter-spacing:-.02em;color:var(--pn-tx)!important;font-weight:700}& .gt-och b{flex:none;font-weight:900;color:var(--pn-ac)!important;font-size:11px}'
    + '& .gt-ycp{display:flex;align-items:center;justify-content:center;gap:6px;width:100%;min-width:0}& .gt-yc2{position:relative;width:30px;height:26px;flex:none}'
    + '& .gt-yc2 i{position:absolute;top:2px;width:15px;height:21px;border-radius:2.5px;background:linear-gradient(160deg,#ffe14d,#eab308);box-shadow:0 1px 3px rgba(0,0,0,.4),inset 0 0 0 1px rgba(0,0,0,.32);display:block}& .gt-yc2 i.c1{left:1px;transform:rotate(-9deg)}& .gt-yc2 i.c2{left:12px;transform:rotate(8deg)}'
    + '& .gt-yct{display:flex;flex-direction:column;justify-content:center;min-width:0;line-height:1.15}& .gt-yct b{font-size:13px;font-weight:900;color:var(--pn-ac)!important;white-space:nowrap}& .gt-yct span{font-size:10.5px;font-weight:700;color:var(--pn-mu)!important;white-space:nowrap}'
    + '& .gt-stk3{width:100%;display:flex;flex-direction:column;gap:2px;justify-content:center;min-width:0}'
    + '& .gt-sch{display:flex;align-items:center;justify-content:space-between;gap:4px;height:16px;line-height:1;padding:0 5px;border-radius:3px;background:var(--pn-sbg);font-size:10.5px;font-weight:700;color:var(--pn-mu)!important;overflow:hidden;white-space:nowrap}'
    + '& .gt-sch span{flex:none;font-weight:800;color:var(--pn-mu)!important}& .gt-sch b{overflow:hidden;text-overflow:ellipsis;min-width:0;color:var(--pn-tx)!important;font-weight:800}& .gt-sch.bad:not(.on) b{color:var(--pn-dn)!important}'
    + '& .gt-sch.on{background:var(--pn-onbg);border-left:2.5px solid var(--pn-ac)!important;padding-left:5px!important;box-shadow:none!important}& .gt-sch.on span,& .gt-sch.on b{color:var(--pn-ac)!important;font-weight:900}'
    + '& .gt-dots{position:absolute!important;right:6px!important;top:3px!important;display:flex!important;gap:3px!important;z-index:3!important;transition:opacity .12s}'
    + '& .gt-dots i{width:4px!important;height:4px!important;border-radius:50%!important;background:var(--pn-dot)!important;display:block!important;cursor:pointer}& .gt-dots i.on{background:var(--pn-ac)!important;width:9px!important;border-radius:2px!important}'
    + '&:hover .gt-dots,html.gswin #ovRoot:hover @ .gt-dots{opacity:0!important}'
    + '& .gt-nv{position:absolute!important;right:4px;top:2.5px!important;bottom:auto!important;left:auto!important;width:auto!important;height:22px!important;display:flex!important;flex-direction:row!important;align-items:center!important;gap:2px!important;padding:0!important;border:0!important;background:none!important;opacity:0;pointer-events:none;transition:opacity .15s;z-index:9!important}'
    + 'html.gswin #ovRoot:has(.gsx) @ .gt-nv{top:2.5px!important;right:27px!important}html.gswin #ovRoot:has(.gsx.gsg) @ .gt-nv{top:2.5px!important;right:51px!important}'   /* storypolish-v1: ‹ › side by side left of ⚙ in top row, ≥20×20, hover-only, never under ✕ */
    + '&:hover .gt-nv,html.gswin #ovRoot:hover @ .gt-nv{opacity:1!important;pointer-events:auto!important}'
    + '& .gt-nv i{flex:0 0 22px!important;width:22px!important;min-width:22px!important;height:22px!important;min-height:22px!important;display:inline-flex!important;align-items:center!important;justify-content:center!important;font-style:normal!important;font-size:14px!important;font-weight:900!important;line-height:1!important;color:#cfd8e2!important;background:rgba(10,14,22,.86)!important;box-shadow:inset 0 0 0 1px rgba(255,255,255,.15)!important;border-radius:6px!important;cursor:pointer!important}'
    + '& .gt-nv i:hover{background:#2e2e2e!important;color:#f2b134!important}'
    + '& .gt-pg{position:absolute!important;left:88px!important;right:0!important;bottom:0!important;height:2px!important;display:flex!important;gap:2px!important;pointer-events:none!important;z-index:2}'
    + '& .gt-pg>i{flex:1;background:var(--pn-trk)!important;position:relative;overflow:hidden}&.pin .gt-pg>i.now{background:var(--pn-ac)!important}& .gt-pg>i.on{background:var(--pn-trk)!important;opacity:.6}'
    // 13 CSS px stays above 12 at the normal 720p zoom (0.93). Keep the host rectangle fixed.
    + '& :is(.gt-tab b.sm,.gt-tab u,.gt-k,.gt-k>b,.gt-v.xs,.gt-yct span,.gt-sch,.gt-och,.nx-cap,.nx-lad div,.nx-lad u,.nx-kv span,.nx-kv i,.nx-rtx span,.nx-chip){font-size:13px!important}'
    // The parent already enters. A second translate on the full-width label clips its trailing edge.
    + '&.gt2.gt-in .g2-hd b{animation:none!important}'
    + '& .gt-mid{padding:4px 9px!important}& .gt-bx{gap:2px!important}& .gt-v em,& .gt-v b{line-height:1.22!important}'
    + '& .gt-v.wrap,& .gt-v.wrap em,& .gt-v.wrap b{font-size:13px!important;line-height:17px!important;white-space:normal!important;word-break:keep-all;overflow-wrap:anywhere}& .gt-v.wrap{display:-webkit-box!important;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden!important;max-height:34px!important}'
    + '& .gt-side .gt-pic :is(.nx-cap,.nx-kv span,.nx-kv i,.nx-rtx span,.nx-chip){font-size:13px!important}'
    + '& .gt-side:has(.gt-booked),& .gt-pic:has(.gt-booked){flex:0 0 232px!important;width:232px!important;min-width:232px!important;max-width:232px!important}'
    + '& .gt-booked{display:grid;width:100%;padding-inline:6px;gap:1px;color:var(--pn-tx);font-size:13px;line-height:16px}'
    + '& .gt-booked>span{display:flex;justify-content:space-between;align-items:center;gap:4px}& .gt-booked b{flex:none;color:var(--pn-ac)}'
    + '& .gt-och{padding-inline:3px;gap:1px}& .gt-sch{padding-inline:3px;gap:2px;line-height:16px}& .gt-sch b{letter-spacing:-.035em}'
    + '& .nx-lad div{gap:2px}& .nx-lad u{letter-spacing:-.035em}& .gt-tab s{line-height:1.35!important}'
    + 'html body .gs.gs-live.gt.g2l .g2l-in{align-items:center;gap:6px}html body .gs.gs-live.gt.g2l :is(.g2l-in>b,.g2l-s){font-size:13px}'
    + 'html body .gs.gs-live.gt.g2l .g2l-in.tight{display:block;white-space:normal;line-height:15px;letter-spacing:-.025em}'
    + 'html body .gs.gs-live.gt.g2l .tight :is(.g2l-v,.g2l-s){font-size:13px;white-space:normal;overflow-wrap:anywhere;word-break:keep-all}'
    + 'html body .gs.gs-live.gt.g2l .tight s,html body .gs.gs-live.gt.g2l .tight b{margin-right:5px}'
    + 'html body .gs.gs-live.gt.g2l .tight .g2l-v:before{content:"";display:block}html body .gs.gs-live.gt.g2l .tight .g2l-s{margin-left:5px}'
    + 'html body .gs.gs-live.gt.g2l .tight+.g2-r{position:absolute;right:8px;top:2px}'
    + 'html body .gs.gs-live.gt.g2l.g2l.g2l{height:34px!important;min-height:34px!important;max-height:34px!important}').replace(/&/g, GS_SZ_B).replace(/@/g, GS_SZ_B.slice(10));

  function gsStoryCss() {
    try {
      gsPnCss();
      if (!document.getElementById('storysize-css')) {
        var st = document.createElement('style'); st.id = 'storysize-css'; st.textContent = GS_SZ_CSS; document.head.appendChild(st);
      }
      if (!state.pnCssOn && isOverlay) {
        requestNote();
      }
    } catch (e) { }
  }
  function gsHexOf(c) {
    var s = String(c || '').trim();
    var h = /^#([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(s);
    if (h) { var x = h[1]; return '#' + (x.length === 3 ? x[0] + x[0] + x[1] + x[1] + x[2] + x[2] : x).toLowerCase(); }
    var m = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s);
    if (!m) return '';
    var hx = function (n) { n = Math.max(0, Math.min(255, +n || 0)); return (n < 16 ? '0' : '') + n.toString(16); };
    return '#' + hx(m[1]) + hx(m[2]) + hx(m[3]);
  }
  function gsClubTh(cu, ct) {
    var hc = gsHexOf(cu) || gsHexOf(state.data && state.data.color) || '', ho = gsHexOf(ct) || '';
    var PM = window.YG && YG.mods && YG.mods.pnote;
    if (PM && PM._theme) { try { return PM._theme(hc, ho); } catch (e) { } }
    var srgb = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    var lum = function (r, g, b) { return 0.2126 * srgb(r) + 0.7152 * srgb(g) + 0.0722 * srgb(b); };
    var hex = function (r, g, b) { var f = function (v) { v = Math.max(0, Math.min(255, Math.round(v))); return (v < 16 ? '0' : '') + v.toString(16); }; return '#' + f(r) + f(g) + f(b); };
    var rgbOf = function (s) { if (!/^#[0-9a-f]{6}$/i.test(s)) return null; var n = parseInt(s.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
    var or0 = rgbOf(ho), opp = '#6a6f78';
    if (or0 && ho !== '#4a5568') {
      var oL = lum(or0[0], or0[1], or0[2]);
      opp = oL < 0.07 ? hex(or0[0] + (255 - or0[0]) * 0.32, or0[1] + (255 - or0[1]) * 0.32, or0[2] + (255 - or0[2]) * 0.32) : hex(or0[0], or0[1], or0[2]);
    }
    var rgb = rgbOf(hc);
    if (!rgb || hc === '#7a1f3d' || hc === '#6d1a26') return { c1: '#6d1a26', c2: '#4a111b', kic: '#e7c4c9', bar: '#c2384a', opp: opp };
    var r = rgb[0], g = rgb[1], b = rgb[2], L = lum(r, g, b);
    if (Math.max(r, g, b) - Math.min(r, g, b) < 18 && L > 0.45) return { c1: '#2d323e', c2: '#1c2028', kic: '#d6dce6', bar: '#949fb1', opp: opp };
    if (L < 0.015) return { c1: '#282b34', c2: '#181a20', kic: '#d4d8e1', bar: '#7c8596', opp: opp };
    var cr = r, cg = g, cb = b;
    if (L > 0.075) {
      var lo = 0, hi = 1;
      for (var it = 0; it < 12; it++) { var md = (lo + hi) / 2; if (lum(r * md, g * md, b * md) > 0.075) hi = md; else lo = md; }
      cr = r * lo; cg = g * lo; cb = b * lo;
    }
    var kr = 204 + r * 0.2, kg = 204 + g * 0.2, kb = 204 + b * 0.2;
    while (lum(kr, kg, kb) < 0.58) { kr += (255 - kr) * 0.25; kg += (255 - kg) * 0.25; kb += (255 - kb) * 0.25; }
    var br = L < 0.09 ? r + (255 - r) * 0.28 : r, bg = L < 0.09 ? g + (255 - g) * 0.28 : g, bb = L < 0.09 ? b + (255 - b) * 0.28 : b;
    return { c1: hex(cr, cg, cb), c2: hex(cr * 0.67, cg * 0.67, cb * 0.67), kic: hex(kr, kg, kb), bar: hex(br, bg, bb), opp: opp };
  }
  function gsPicHtml(pic, th, l1Plain) {
    if (!pic || !pic.type) pic = { type: 'kv', k: '정보', v: 'LIVE', sub: '' };
    var PM = window.YG && YG.mods && YG.mods.pnote;
    if (PM && PM._pic) { try { return PM._pic(pic, th, l1Plain); } catch (e) { } }
    var t = pic.type;
    if (t === 'bar') {
      var a = Math.max(0, +pic.a || 0), b = Math.max(0, +pic.b || 0), sum = a + b;
      var wa = sum > 0 ? (a === 0 ? 6 : b === 0 ? 94 : Math.min(88, Math.max(12, Math.round(a / sum * 100)))) : 50;
      var la = pic.la != null ? String(pic.la) : '', lb = pic.lb != null ? String(pic.lb) : '', cap = pic.cap != null ? String(pic.cap) : '';
      var showTop = (la || lb) && (!cap || (la && String(l1Plain || '').indexOf(la) < 0));
      return '<div class="nx-pbar">' + (showTop ? '<div class="nx-blb"><b>' + esc(la) + '</b><span>' + esc(lb) + '</span></div>' : '')
        + '<div class="nx-btrk"><i style="width:' + wa + '%;background:' + th.bar + '"></i><i style="width:' + (100 - wa) + '%;background:' + th.opp + '"></i></div>'
        + (cap ? '<div class="nx-cap">' + esc(cap) + '</div>' : (!showTop && (la || lb) ? '<div class="nx-cap">' + esc(la + ' : ' + lb) + '</div>' : '')) + '</div>';
    }
    if (t === 'ladder') {
      var hasCut = !!(pic.cut && (pic.cut.label || pic.cut.pos != null));
      // lad-3row-v1 (Fable S-1): 3 rows max in 64 px (2 + cut line, or 3); keep our row in view
      var lr = (pic.rows || []).slice(), lmax = hasCut ? 2 : 3, lme = -1;
      for (var li = 0; li < lr.length; li++) if (lr[li] && lr[li].me) { lme = li; break; }
      var lst = lme < 0 ? 0 : Math.max(0, Math.min(lme - 1, lr.length - lmax));
      var rows = lr.slice(lst, lst + lmax).map(function (r) {
        return '<div class="' + (r && r.me ? 'me' : '') + '"><span>' + esc(r && r.pos != null ? String(r.pos) : '') + '</span><u title="' + esc(r && r.name || '') + '">' + esc(gsClubLabel(r && r.name, 5)) + '</u>' + (r && r.pts != null ? '<i>' + esc(String(r.pts)) + '</i>' : '') + '</div>';
      });
      if (hasCut) rows.push('<div class="cut"><span>' + esc(pic.cut.pos != null ? String(pic.cut.pos) : '') + '</span><u>' + esc(pic.cut.label || '강등선') + '</u>' + (pic.cut.pts != null ? '<i>' + esc(String(pic.cut.pts)) + '</i>' : '') + '</div>');
      return '<div class="nx-lad">' + rows.join('') + '</div>';
    }
    if (t === 'face') {
      var hasR = pic.ring != null && !isNaN(+pic.ring), rv = hasR ? Math.max(0, Math.min(1, +pic.ring)) : 0;
      var mk = pic.mark === '+' ? 'plus' : pic.mark === '★' ? 'star' : '', capF = pic.cap != null ? String(pic.cap) : '';
      var fIn = pic.id != null && pic.id !== '' ? (typeof faceHtml === 'function' ? faceHtml(pic.id, pic.name || '', 'pnt-fimg') : '<img class="pnt-fimg" src="/img/face/' + esc(String(pic.id)) + '" alt="" onerror="this.style.display=\'none\'">') : '';
      if (hasR) {
        var rc = mk === 'plus' ? '#e5484d' : 'var(--pn-ac,#f2b134)', C = 2 * Math.PI * 18.5, off = (C * (1 - rv)).toFixed(1);
        var rsvg = '<svg class="nx-rarc" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18.5" fill="none" stroke="var(--pn-trk,#2b2e35)" stroke-width="2.2"/><circle cx="20" cy="20" r="18.5" fill="none" stroke="' + rc + '" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="' + C.toFixed(1) + '" stroke-dashoffset="' + off + '" transform="rotate(-90 20 20)"/></svg>';
        var bdg = mk ? '<i class="nx-fbdg ' + mk + '">' + (mk === 'plus' ? '✚' : '★') + '</i>' : '';
        return '<div class="nx-fw"><div class="nx-fr">' + rsvg + '<div class="nx-face ring">' + fIn + '</div>' + bdg + '</div>'
          + '<div class="nx-fside"><div class="nx-btrk"><i style="width:' + Math.round(rv * 100) + '%;background:' + rc + '"></i></div>' + (capF ? '<div class="nx-cap">' + esc(capF) + '</div>' : '') + '</div></div>';
      }
      var mkH = mk === 'plus' ? '<span class="nx-mk plus">✚</span>' : mk === 'star' ? '<span class="nx-mk star">★</span>' : '';
      var rH = mkH && capF ? '<div class="nx-fside">' + mkH.replace('nx-mk ', 'nx-mk inl ') + '<div class="nx-cap">' + esc(capF) + '</div></div>' : mkH ? mkH : capF ? '<div class="nx-fside"><div class="nx-cap">' + esc(capF) + '</div></div>' : '';
      return '<div class="nx-fw' + (!mkH && !capF ? ' solo' : '') + '"><div class="nx-face' + (mk ? ' ' + mk : '') + '">' + fIn + '</div>' + rH + '</div>';
    }
    if (t === 'chips') {
      var L = (pic.list || []).slice(0, 6);
      return '<div class="nx-chwrap"><div class="nx-chips' + (L.length >= 6 ? ' c6' : '') + '">' + L.map(function (x) {
        var u = String(x || '').toUpperCase(), cls = (u === 'W' || u === '승') ? 'w' : (u === 'D' || u === '무') ? 'd' : 'l';
        return '<span class="nx-chip ' + cls + '">' + (cls === 'w' ? '승' : cls === 'd' ? '무' : '패') + '</span>';
      }).join('') + '</div>' + (pic.cap ? '<div class="nx-cap">' + esc(pic.cap) + '</div>' : '') + '</div>';
    }
    if (t === 'gauge') {
      var gv = Math.max(0, Math.min(100, +pic.v || 0));
      var gcol = pic.tone === 'g' ? 'linear-gradient(90deg,#157a40,#34c769)' : pic.tone === 'y' ? 'var(--pn-ac,#f2b134)' : pic.tone === 'r' ? '#e5484d' : 'linear-gradient(90deg,#f2b134,#e5484d)';
      return '<div class="nx-pbar"><div class="nx-btrk"><i style="width:' + Math.round(gv) + '%;background:' + gcol + '"></i></div>' + (pic.cap ? '<div class="nx-cap">' + esc(pic.cap) + '</div>' : '') + '</div>';
    }
    if (t === 'ring') {
      var qv = Math.max(0, Math.min(1, +pic.v || 0)), R0 = 15.5, C0 = 2 * Math.PI * R0, off0 = (C0 * (1 - qv)).toFixed(1);
      var big = pic.big != null ? String(pic.big) : Math.round(qv * 100) + '%';
      return '<div class="nx-rw"><svg class="nx-rsvg" viewBox="0 0 38 38" aria-hidden="true"><circle cx="19" cy="19" r="' + R0 + '" fill="none" stroke="var(--pn-trk,#2b2e35)" stroke-width="3.6"/><circle cx="19" cy="19" r="' + R0 + '" fill="none" stroke="var(--pn-ac,#f2b134)" stroke-width="3.6" stroke-linecap="round" stroke-dasharray="' + C0.toFixed(1) + '" stroke-dashoffset="' + off0 + '" transform="rotate(-90 19 19)"/></svg>'
        + '<div class="nx-rtx"><b>' + esc(big) + '</b>' + (pic.cap ? '<span>' + esc(pic.cap) + '</span>' : '') + '</div></div>';
    }
    return '<div class="nx-kv">' + (pic.k ? '<span>' + esc(pic.k) + '</span>' : '') + '<b>' + esc(pic.v != null ? String(pic.v) : '–') + '</b>' + (pic.sub ? '<i>' + esc(pic.sub) + '</i>' : '') + '</div>';
  }
  function gsCutOf(rows) {
    try {
      var d = state.data, tb = (d && d.table) || []; if (tb.length < 6) return null;
      var cuts = {}, zones = false;
      tb.forEach(function (r, idx) {
        if (!r || !r.team) return;
        var pos = r.pos > 0 ? +r.pos : idx + 1, z = r.zone;
        if (z) zones = true;
        if (z === 'up' || z === 'playoff' || z === 'down') cuts[z] = cuts[z] == null ? pos : (z === 'down' ? Math.min : Math.max)(cuts[z], pos);
      });
      if (!zones) {
        if (tb.length === 24 && /championship|챔피언십/i.test(String((d && d.division) || ''))) cuts = { up: 2, playoff: 6, down: 22 };
        else if (tb.length >= 18) cuts = { up: 1, down: tb.length - 2 };
      }
      var me = (rows || []).filter(function (r) { return r && r.me; })[0] || (rows || [])[0];
      if (!me) return null;
      var best = Infinity, out = null;
      Object.keys(cuts).forEach(function (z) {
        var cpos = cuts[z];
        if ((rows || []).some(function (r) { return +r.pos === +cpos; })) return;
        var row = tb.filter(function (x, k) { return (x && x.pos > 0 ? +x.pos : k + 1) === cpos; })[0];
        if (!row) return;
        var pts = +row.points || 0, dist = Math.abs(pts - (+me.pts || 0)) * 100 + Math.abs(cpos - (+me.pos || 0));
        if (dist < best) { best = dist; out = { pos: cpos, label: z === 'down' ? '강등선' : z === 'playoff' ? 'PO선' : '승격선', pts: pts }; }
      });
      return out;
    } catch (e) { return null; }
  }
  function gsStrPx(s, fs) {
    var w = 0; s = String(s || '');
    for (var i = 0; i < s.length; i++) {
      var c = s.charCodeAt(i), ch = s.charAt(i);
      if (c === 32) w += fs * 0.28;
      else if ((c >= 0xAC00 && c <= 0xD7A3) || (c >= 0x3130 && c <= 0x318F) || (c >= 0x4E00 && c <= 0x9FFF)) w += fs * 0.93;
      else if (ch === '·' || ch === ':' || ch === '.' || ch === ',' || ch === '′' || ch === "'") w += fs * 0.36;
      else w += fs * 0.61;
    }
    return w;
  }
  // Narrow supplementary columns use conventional short names. Keep both ends when no alias exists.
  function gsClubLabel(name, n) {
    var full = String(name || '').trim(), v = full.replace(/\s+(?:시티|타운|원더러스|로버스|애슬레틱|카운티|FC|AFC)$/i, '') || full;
    var shorts = {'웨스트 브로미치 앨비언':'웨스트브롬','토트넘 홋스퍼':'토트넘','노팅엄 포리스트':'노팅엄','크리스털 팰리스':'팰리스','맨체스터 시티':'맨시티','맨체스터 유나이티드':'맨유'};
    v = Object.prototype.hasOwnProperty.call(shorts,full) ? shorts[full] : v;
    if (gsStrPx(v,13) <= n * 13) return v;
    var small = {'울버햄프턴':'울브스','웨스트브롬':'WBA','브래드포드':'BFD'};
    if (Object.prototype.hasOwnProperty.call(small,v)) return small[v];
    var a = v.split(/\s+/);
    if (a.length > 1 && /^[a-z]/i.test(v)) return a.map(function (x) { return x.charAt(0); }).join('').toUpperCase();
    return v.slice(0,n-1) + v.slice(-1);
  }
  function gsResultTxt(t) {
    return String(t || '').replace(/(\d+)경기 연속 무승부/g,'$1연속 무').replace(/무패 (\d+)경기/g,'$1경기 무패');
  }
  function gsTrimSafe(s, maxPx, fs, addDots) {
    s = String(s || '').replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
    if (!s || gsStrPx(s, fs) <= maxPx) return s;
    var s1 = (s.split(/(?<=[.。!?])\s/)[0] || s).replace(/^(요약하자면|전체적으로|종합하면)[,，]?\s*/, '');
    if (s1 !== s) { s = s1.replace(/[.。]$/, ''); if (gsStrPx(s, fs) <= maxPx) return s; }
    var p = s.replace(/\s*\([^)]*\)\s*$/, '').trim();
    if (p && p !== s) { s = p; if (gsStrPx(s, fs) <= maxPx) return s; }
    var d1 = Math.max(s.indexOf(' — '), s.indexOf(' - '));
    if (d1 > 6) { var sd = s.slice(0, d1).trim(); if (gsStrPx(sd, fs) <= maxPx) return sd + (addDots ? '…' : ''); s = sd; }
    while (s.indexOf(' · ') > 0 && gsStrPx(s, fs) > maxPx) s = s.replace(/\s*·\s*[^·]+$/, '').trim();
    if (gsStrPx(s, fs) <= maxPx) return s + (addDots ? '…' : '');
    var ws = s.split(' ');
    while (ws.length > 1 && gsStrPx(ws.join(' ') + (addDots ? '…' : ''), fs) > maxPx) ws.pop();
    s = ws.join(' ').replace(/[,，·—\-\s]+$/, '');
    while (s.length > 2 && gsStrPx(s + (addDots ? '…' : ''), fs) > maxPx) {
      if (/\d$/.test(s)) s = s.replace(/[\d.,:%+\/-]+$/, '').trim();
      else s = s.slice(0, -1).trim();
    }
    return s.replace(/[,，·—\-\s]+$/, '') + (addDots ? '…' : '');
  }
  function gsFitV(v, maxPx) {
    var plain = function (x) { return String(x || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"); };
    v = String(v || '').trim();
    var cnt = 0;
    v.replace(/<em\b[^>]*>[\s\S]*?<\/em>/gi, function (a) { cnt++; return a; });
    if (cnt > 1) {
      var idx = 0;
      v = v.replace(/<em\b[^>]*>([\s\S]*?)<\/em>/gi, function (all, inn) { idx++; return idx === 1 ? all : inn; });
    }
    if (!/<em\b/i.test(v) && !/<b\b/i.test(v)) {
      var pv = plain(v).trim();
      if (/\d/.test(pv)) v = v.replace(/(\d+(?:[.,–\-]\d+)?(?:%|km|골|도움|위|경기|명|회|점|번|일|주|개월|분|′|연승|연패)?)/, '<em>$1</em>');
      else if (pv && pv.length <= 12) v = '<em>' + esc(pv) + '</em>';
    }
    var est = function (html, emFs, txFs) {
      var w = 0, re = /<(?:em|b)\b[^>]*>([\s\S]*?)<\/(?:em|b)>|<span class="(?:up|dn|nx-up)[^"]*">([\s\S]*?)<\/span>/gi, last = 0, m;
      while ((m = re.exec(html))) {
        var pre = plain(html.slice(last, m.index));
        if (pre) w += gsStrPx(pre, txFs);
        if (m[1] != null) w += gsStrPx(plain(m[1]), emFs);
        else if (m[2] != null) w += gsStrPx(plain(m[2]), 12.5) + 4;
        last = m.index + m[0].length;
      }
      var tail = plain(html.slice(last));
      if (tail) w += gsStrPx(tail, txFs);
      return w;
    };
    var cls = '';
    if (est(v, 20, 14) > maxPx) cls = est(v, 17, 13) <= maxPx ? ' sm' : ' xs';
    var emFs = cls === ' xs' ? 14.5 : cls === ' sm' ? 17 : 20, txFs = cls === ' xs' ? 12 : cls === ' sm' ? 13 : 14;
    if (est(v, emFs, txFs) <= maxPx && plain(v).length <= 34) return { v: v, vc: cls };
    if (/^\s*<em(\b[^>]*)>([\s\S]*?)<\/em>\s*$/i.test(v)) {
      var m0 = /^\s*<em(\b[^>]*)>([\s\S]*?)<\/em>\s*$/i.exec(v);
      return { v: '<em' + m0[1] + '>' + esc(gsTrimSafe(m0[2], Math.min(maxPx, 236), emFs, true)) + '</em>', vc: cls };
    }
    var emM = /([\s\S]*?)(<em\b[^>]*>[\s\S]*?<\/em>)([\s\S]*)/i.exec(v);
    if (emM) {
      var pre0 = plain(emM[1]).trim(), core = emM[2], post = emM[3];
      var upM = /<span class="(?:up|dn|nx-up)[^"]*">[^<]*<\/span>/i.exec(post);
      var postP = plain(post.replace(/<span class="(?:up|dn|nx-up)[^"]*">[^<]*<\/span>/gi, '')).replace(/\s+/g, ' ').trim();
      var coreW = est(core + (upM ? upM[0] : ''), emFs, txFs);
      if (pre0 && coreW + gsStrPx(pre0, txFs) + 6 > maxPx) pre0 = gsTrimSafe(pre0, Math.max(28, maxPx - coreW - 10), txFs, false);
      var rem = maxPx - coreW - (pre0 ? gsStrPx(pre0, txFs) + 6 : 0) - 5;
      if (postP) postP = rem > 22 ? gsTrimSafe(postP, rem, txFs, true) : '';
      return { v: (pre0 ? esc(pre0) + ' ' : '') + core + (postP ? ' ' + esc(postP) : '') + (upM ? ' ' + upM[0] : ''), vc: cls };
    }
    return { v: esc(gsTrimSafe(v, Math.min(maxPx, 236), txFs, true)), vc: cls };
  }
  function gsSynthNkPic(N, tg, k, v, sub) {
    var plain = function (s) { return String(s || '').replace(/<[^>]+>/g, '').trim(); };
    if (N.pic && N.pic.type) return N.pic;
    var g = String(N.g || ''), pv = plain(v), ps = plain(sub);
    var vq = /<b class="nx-big">([^<]*)<\/b><div class="nx-bar"><div>([\s\S]*?)<\/div><p><i style="width:(\d+)%[\s\S]*?<b class="nx-big">([^<]*)<\/b>/.exec(g);
    if (vq) {
      var vt = (/^([^\d]+?)\s*\d/.exec(plain(N.l1 || '')) || [])[1] || plain(N.t || tg);
      vt = vt.trim().split(' ')[0].slice(0, 6);
      return { type: 'bar', a: +vq[3] || 50, b: Math.max(0, 100 - (+vq[3] || 50)), la: plain(vq[1]), lb: plain(vq[4]), cap: vt ? vt + ' ' + plain(vq[1]) + ' : ' + plain(vq[4]) : plain(vq[1]) + ' : ' + plain(vq[4]) };
    }
    if (N.pr && +N.pr.to > 0) {
      var hit0 = g.match(/(?:\/img\/face\/|data-id=["'])(\d+)/), nm0 = plain((/<em[^>]*>([^<]+)<\/em>/.exec(v) || [])[1] || N.t || '');
      var b0 = +N.pr.from || 0, rv0 = Math.max(0, Math.min(1, ((+N.pr.v || 0) - b0) / Math.max(1, +N.pr.to - b0)));
      if (hit0 || (nm0 && !/^\d/.test(nm0))) return { type: 'face', id: hit0 ? +hit0[1] : null, name: nm0, ring: rv0, cap: (+N.pr.v || 0) + ' / ' + (N.pr.lab || N.pr.to), mark: '' };
      return { type: 'ring', v: rv0, big: String(+N.pr.v || 0), cap: '목표 ' + (N.pr.lab || N.pr.to) };
    }
    if (g.indexOf('nx-dots') >= 0) {
      var dl = [], dm, dre = /<i class="(w|d|l)">/gi;
      while ((dm = dre.exec(g))) dl.push(dm[1].toUpperCase());
      if (dl.length) return { type: 'chips', list: dl.slice(-6), cap: '최근 ' + Math.min(6, dl.length) + '경기' };
    }
    if (g.indexOf('nx-gauge') >= 0) {
      var gm = /width:(\d+)%/.exec(g), gv0 = gm ? +gm[1] : 50;
      return { type: 'gauge', v: gv0, cap: gv0 + (/팬|분위기/.test(tg) ? ' / 100' : '%'), tone: /체력/.test(tg) && gv0 < 62 ? 'r' : '' };
    }
    if (g.indexOf('nx-pie') >= 0) {
      var pm2 = /0 (\d+(?:\.\d+)?)%[^>]*><span>([^<]*)<\/span>/.exec(g);
      if (pm2) return { type: 'ring', v: (+pm2[1] || 0) / 100, big: plain(pm2[2]), cap: plain(k || tg).slice(0, 10) };
    }
    if (g.indexOf('nx-rk') >= 0) {
      var rl = [], rm, rre = /<div class="([^"]*)"><b>([^<]*)<\/b><span>([^<]*)<\/span><u[^>]*><\/u><i>([^<]*)<\/i><\/div>/g;
      while ((rm = rre.exec(g))) rl.push({ pos: plain(rm[2]), name: plain(rm[3]), pts: plain(rm[4]), me: rm[1] === 'me' });
      if (rl.length) return { type: 'ladder', rows: rl.slice(0, 4) };
    }
    var fHit = g.match(/(?:\/img\/face\/|data-id=["'])(\d+)/);
    if (fHit || g.indexOf('<!--ph-->') > 0 || /부상|복귀|주인공|교체|선수/.test(tg)) {
      var emN = plain((/<em[^>]*>([^<]+)<\/em>/.exec(v) || [])[1] || ''), pName = (!/^\d/.test(emN) && emN) || plain(k).split(' · ')[0] || tg;
      var pid = fHit ? +fHit[1] : null;
      if (pid == null && state.data && Array.isArray(state.data.squad)) {
        var sqM = state.data.squad.filter(function (q) { return q && q.name && (cleanName(q.name) === pName || lastName(q.name) === pName); })[0];
        if (sqM && sqM.id != null) pid = sqM.id;
      }
      var mk = /부상|복귀/.test(tg + ' ' + plain(k)) ? '+' : /주인공|이달|레이스/.test(tg) ? '★' : '';
      var cap0 = /부상/.test(tg + ' ' + plain(k)) ? (ps.match(/\d+\s*(?:주|개월|일)/) || ['부상 소식'])[0] : (pv.match(/평점\s*\d+(?:\.\d+)?|\d+골/) || [plain(tg)])[0];
      if (pid != null || !/^\d/.test(pName)) return { type: 'face', id: pid, name: pName, ring: null, mark: mk, cap: cap0 };
    }
    var pctM = /(\d{1,3})%/.exec(pv);
    if (pctM && +pctM[1] <= 100) return { type: 'ring', v: +pctM[1] / 100, big: pctM[1] + '%', cap: (ps || plain(k) || tg).slice(0, 10) };
    var wdlM = /(\d+)승\s*(\d+)무\s*(\d+)패/.exec(pv);
    if (wdlM) {
      var wl = [], wi;
      for (wi = 0; wi < Math.min(3, +wdlM[1]); wi++) wl.push('W');
      for (wi = 0; wi < Math.min(2, +wdlM[2]); wi++) wl.push('D');
      for (wi = 0; wi < Math.min(3, +wdlM[3]); wi++) wl.push('L');
      if (wl.length) return { type: 'chips', list: wl.slice(0, 5), cap: plain(tg) };
    }
    if (Array.isArray(N.s) && N.s[1]) return { type: 'kv', k: plain(N.s[0] || tg), v: plain(N.s[1]), sub: plain(N.s[2] || '') };
    var numM = /(\d+(?:[.,]\d+)?(?:\s*(?:골|도움|위|경기|명|점|회|번|연승|연패|km|%))?)/.exec(pv);
    return { type: 'kv', k: plain(tg || '중계 노트'), v: numM ? numM[1] : plain(k || tg).slice(0, 7) || 'LIVE', sub: (ps || plain(k) || '이번 경기').slice(0, 11) };
  }
  function gsSkinHtml(c, oneLn) {
    var P = c.pages || []; if (!P.length) return ''; var i = c.i >= 0 && c.i < P.length ? c.i : 0, p = P[i], T = c.tm || {}; ovNoteBeat(p);
    if (p.nk && p.nk.sf && !oneLn && gsStorySizeOn() && window.YG && YG.pnSubformHtml) {
      if (!c.sfHtml) {
        gsStoryCss();
        var sfTh = gsClubTh(T.cu || '', T.ct || '');
        c.sfHtml = YG.pnSubformHtml(p.nk, '--pn-c1:' + sfTh.c1 + ';--pn-c2:' + sfTh.c2 + ';--pn-kic:' + sfTh.kic + ';');
      }
      return c.sfHtml;
    }
    var okc = function (v) { return /^(#[0-9a-f]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/i.test(String(v || '')); }, cub = gsTone(T.cu), cv = (okc(T.cu) ? '--cu:' + T.cu + ';' : '') + (okc(T.ct) ? '--ct:' + T.ct + ';' : '') + (cub ? '--cub:' + cub + ';' : '');
    var cr = function (u) { return /^\/img\/(club\/\d+|crest\?v=[\w%.\-]*)$/.test(String(u || '')) ? '<img class="gt-cr" src="' + u + '" alt="" onerror="this.style.display=\'none\'">' : ''; };
    var plain = function (s) { return String(s || '').replace(/<[^>]+>/g, ''); }, f2 = function (x, v) { return x.d ? num(v, x.d) : String(v); };
    var TG = { '주인공': ['⭐', '주인공'], '상대 경계': ['⚠', '경계'], '구단 기록': ['🏛', '구단'], '이정표': ['🎖', '이정표'], '복귀': ['🩹', '복귀'], '부상': ['🩹', '부상'], '지난 시즌': ['🔙', '작년'], '이벤트': ['✨', '순간'], '리그': ['🏆', '리그'], '순위': ['🏆', '순위'], '기록': ['⚽', '기록'], '연속 기록': ['🔥', '기록'], '교체': ['🔁', '교체'], '경고': ['🟨', '경고'], '퇴장': ['🟥', '퇴장'], '주의보': ['⚠', '주의'], '경기 숫자': ['📊', '숫자'], '경기 전망': ['📈', '전망'], '시즌': ['📅', '시즌'], '영입': ['✍', '영입'], '감독': ['🧑‍💼', '감독'], '흐름': ['📈', '흐름'], '폼': ['📋', '폼'], '팬': ['📣', '팬'], '컵': ['🏆', '컵'], '체력': ['🔋', '체력'], '징크스': ['🧿', '징크스'], '중계 노트': ['📺', '노트'], '내 카드': ['📌', '내 카드'], '전반': ['⏱', '전반'], '후반': ['⏱', '후반'], '이달의 선수': ['⭐', '이달'], '약속': ['🤝', '약속'], '신문': ['📰', '신문'], '시즌 목표': ['🎯', '목표'], '스타일': ['🧭', '스타일'], '선수단': ['👥', '선수단'], '선수 효과': ['✨', '효과'], '선수 노트': ['📝', '선수'], '상대팀': ['🆚', '상대'], '상대 전적': ['🆚', '전적'], '분위기': ['🌡', '분위기'], '보드': ['🏛', '보드'], '미션': ['🎯', '미션'], '라이벌': ['🔥', '라이벌'], '다음 경기': ['📅', '다음'], '일정': ['📅', '일정'], '관중': ['🏟', '관중'], 'MVP 레이스': ['⭐', '레이스'], '오늘의 기억': ['📅', '기억'], '클럽 득점 순위': ['⚽', '기록'], '작년 이맘때': ['🔁', '작년'], '시즌 비교': ['🔁', '작년'], '감독 이정표': ['🧢', '감독'], '기록 도전': ['🎯', '기록'], '시즌 페이스': ['📈', '페이스'] };
    if (!gsStorySizeOn()) {
      var split = function (seg) { var a = Math.max(0, +seg[0] || 0), b = Math.max(0, +seg[2] || 0), t = a + b, w = t > 0 ? Math.min(88, Math.max(12, a / t * 100)) : 50; return '<span class="gt-sp"><i class="a" style="width:' + w.toFixed(1) + '%"></i><i class="b" style="width:' + (100 - w).toFixed(1) + '%"></i></span>'; };
      var duoRow = function (a, k, b) { return '<span class="gt-lab">' + cr(T.lu) + '<b>' + a + '</b><em>' + k + '</em><b>' + b + '</b>' + cr(T.lt) + '</span>'; };
      var nkFix = 0, tri = '', ic = '📺', lb = '정보', k = '', v = '', sub = '', side = '', ph = '';
      if (p.nk) { var N0 = p.nk, tg0 = plain(N0.tag), tgv0 = TG[tg0]; ic = tgv0 ? tgv0[0] : '📺'; lb = tgv0 ? tgv0[1] : (tg0.split(' ')[0] || '노트').slice(0, 4); k = N0.t || ''; v = N0.l1 || ''; sub = N0.l2 || ''; var ng0 = String(N0.g || ''), phI0 = ng0.indexOf('<!--ph-->'); if (phI0 > 0 && ng0.indexOf('<div class="nx-ph"') === 0) { ph = ng0.slice(0, phI0); ng0 = ng0.slice(phI0 + 9); } if (/^<div class="nx-ph nx-ic">[^<]*<\/div>$/.test(ng0) && plain(v).length > 13) ng0 = ''; side = ng0 ? '<span class="gt-g">' + ng0 + '</span>' : '';
        var vq0 = /<b class="nx-big">([^<]*)<\/b><div class="nx-bar"><div>([\s\S]*?)<\/div><p><i style="width:(\d+)%[\s\S]*?<b class="nx-big">([^<]*)<\/b>/.exec(ng0);
        if (vq0) { var vt0 = (/^([^\d]+?)\s*\d/.exec(plain(N0.l1 || '')) || [])[1] || plain(N0.t || ''); vt0 = vt0.trim(); if (T.us && vt0.indexOf(String(T.us).split(' ')[0]) === 0) vt0 = plain(N0.t || '').split(' ')[0]; if (vt0.replace(/\s+/g, '').length > 5) vt0 = vt0.split(' ')[0].slice(0, 5);
          side = duoRow(esc(plain(vq0[1])), esc(vt0), esc(plain(vq0[4]))) + split([+vq0[3], 0, 100 - (+vq0[3])]); if (plain(vq0[2])) { k = vq0[2]; if (sub && (plain(sub).indexOf(plain(k)) >= 0 || plain(k).indexOf(plain(sub)) >= 0)) sub = ''; } }
        if (!plain(v) && sub) { v = sub; sub = ''; }
        if (k && plain(v).replace(/\s+/g, '').indexOf(plain(k).replace(/\s+/g, '')) === 0) k = '';
        if (!side && N0.pic && N0.pic.type) { try { var PM0 = window.YG && YG.mods && YG.mods.pnote; if (PM0 && PM0._pic) { gsPnCss();
          var thP0 = PM0._theme ? PM0._theme(T.cu || '', T.ct || '') : { bar: '#f2b134', opp: '#5b606b' }; side = '<span class="gt-pic">' + PM0._pic(N0.pic, thP0, plain(v)) + '</span>'; if (N0.pic.type === 'face') ph = ''; nkFix = 1; } } catch (e) { } } }
      else if (p.bar) { var B0 = p.bar, bk0 = String(B0.k).split(' · <b>'), bw0 = plain(bk0[1] || ''); ic = '📈'; lb = p.t === 'half' ? '후반' : '흐름'; k = plain(bk0[0]); v = /^우리가 /.test(bw0) ? '<em>우리가</em> ' + esc(bw0.slice(4)) : /^상대가 /.test(bw0) ? '<em class="bad">상대가</em> ' + esc(bw0.slice(4)) : esc(bw0);
        var la0 = /small/.test(B0.a) ? plain(B0.a).replace(/^\S+\s*/, '') : plain(B0.a), lbb0 = /small/.test(B0.b) ? plain(B0.b).replace(/^\S+\s*/, '') : plain(B0.b); side = duoRow(la0, /small/.test(B0.a) ? '슈팅' : '기대 득점', lbb0) + split(B0.seg); }
      else if (p.t === 'rank' && p.chips && p.chips.length) { var on0 = p.chips.filter(function (x) { return x.on; })[0] || p.chips[0], ot0 = p.chips.filter(function (x) { return x !== on0; }); ic = '🏆'; lb = '순위'; k = on0.k; v = '<em>' + on0.v.replace(/^(\d+위)/, '$1</em>') + (/^\d+위/.test(on0.v) ? '' : '</em>'); sub = ot0.map(function (x) { return x.k + ' ' + plain(x.v); }).join(' · ');
        if (p.rows && p.rows.length >= 2) side = '<span class="gt-tb">' + p.rows.map(function (r) { return '<span class="' + (r.me ? 'me' : '') + '"><b>' + r.pos + '</b>' + cr(r.logo) + '<u>' + esc(r.team) + '</u><i>' + r.pts + '</i></span>'; }).join('') + '</span>'; }
      else if (p.t === 'stake' && p.tri) { ic = '🔥'; lb = '오늘'; tri = '<span class="gt-tri" data-gpin="1">' + p.tri.map(function (x) { return '<span class="' + (x.on ? 'on' : '') + (x.bad ? ' bad' : '') + '"><small>' + x.k + '</small><b>' + x.v + '</b>' + (x.s ? '<u>' + x.s + '</u>' : '') + '</span>'; }).join('') + '</span>'; }
      else if (p.t === 'stake' && p.chips && p.chips.length) { var s00 = p.chips.filter(function (x) { return x.on; })[0] || p.chips[0], so0 = p.chips.filter(function (x) { return x !== s00; }); ic = '🔥'; lb = '오늘'; k = s00.k; v = '<em>' + s00.v + '</em>'; sub = so0.map(function (x) { return x.k + ' ' + x.v; }).join(' · ');
        if (p.form && p.form.length) side = '<span class="gt-fk">최근 ' + (p.form.length + 1) + '경기</span><span class="gt-fm">' + p.form.map(function (r) { return '<i class="' + (r === 'W' ? 'w' : r === 'D' ? 'd' : 'l') + '">' + (r === 'W' ? '승' : r === 'D' ? '무' : '패') + '</i>'; }).join('') + '<i class="q">?</i></span>'; }
      else if (p.t === 'card' && p.chips && p.chips.length) { ic = '🟨'; lb = '경고'; k = p.talk3 || '한 장 더면 퇴장'; v = p.chips.map(function (x) { return x.v; }).join(' · '); side = '<span class="gt-yc">' + p.chips.map(function () { return '<i></i>'; }).join('') + '</span>'; }
      else if (p.chips) { ic = '🏟'; lb = '다른 곳'; k = plain(p.ck || '다른 경기장'); v = p.chips[0] ? p.chips[0].k.replace(' : ', ' <em>' + p.chips[0].v + '</em> ') : ''; side = p.chips.length > 1 ? '<span class="gt-ot">' + p.chips.slice(1).map(function (x) { return '<span>' + x.k.replace(' : ', ' <b>' + x.v + '</b> ') + '</span>'; }).join('') + '</span>' : ''; }
      else if (p.race) { var R0 = p.race, Wd0 = 150, Hd0 = 40, xm0 = Math.max(90, R0.min || 0), ym0 = 0; R0.pts.forEach(function (q) { ym0 = Math.max(ym0, +q[1] || 0, +q[2] || 0); }); ym0 = Math.max(1, ym0) * 1.12;
        var X0 = function (t) { return (Math.max(0, Math.min(xm0, t)) / xm0 * (Wd0 - 6) + 3).toFixed(1); }, Yv0 = function (v) { return (Hd0 - 3 - (+v || 0) / ym0 * (Hd0 - 8)).toFixed(1); }, ln0 = function (k) { var o = [], pv = null; R0.pts.forEach(function (q) { if (pv != null) o.push(X0(q[0]) + ',' + Yv0(pv)); o.push(X0(q[0]) + ',' + Yv0(q[k])); pv = q[k]; }); return o.join(' '); }, at0 = function (k, mn) { var v = 0; R0.pts.forEach(function (q) { if (q[0] <= mn) v = q[k]; }); return v; };
        var dots0 = function (L, k, cl) { return (L || []).filter(function (mn) { return R0.pts.length && mn >= R0.pts[0][0]; }).map(function (mn) { return '<circle class="' + cl + '" cx="' + X0(mn) + '" cy="' + Yv0(at0(k, mn)) + '" r="3.2"/>'; }).join(''); };
        ic = '📈'; lb = 'xG 흐름'; k = '지금까지 쌓인 득점 기회'; v = p.v; sub = p.s;
        side = '<span class="gt-xr"><svg width="' + Wd0 + '" height="' + Hd0 + '" viewBox="0 0 ' + Wd0 + ' ' + Hd0 + '" aria-hidden="true"><line class="m" x1="' + X0(45) + '" y1="2" x2="' + X0(45) + '" y2="' + (Hd0 - 2) + '"/><polyline class="t" points="' + ln0(2) + '"/><polyline class="u" points="' + ln0(1) + '"/>' + dots0(R0.gt, 2, 't') + dots0(R0.gu, 1, 'u') + '</svg><span class="gt-xl"><b>우리</b><i>상대</i></span></span>'; }
      else if (p.mid) { var M0 = p.mid, la20 = +M0.a > +M0.b, lb20 = +M0.b > +M0.a; ic = '📊'; lb = '숫자'; k = M0.k; v = '<span class="gt-duo">' + cr(T.lu) + (la20 ? '<em>' : '<span>') + f2(M0, M0.a) + (la20 ? '</em>' : '</span>') + '<small>:</small>' + (lb20 ? '<em class="bad">' : '<span>') + f2(M0, M0.b) + (lb20 ? '</em>' : '</span>') + cr(T.lt) + '</span>';
        side = '<span class="gt-cs">' + (M0.cells || []).map(function (x) { return '<span><b>' + f2(x, x.a) + (x.u || '') + '</b><em>' + x.k + '</em><b>' + f2(x, x.b) + (x.u || '') + '</b></span>'; }).join('') + '</span>'; }
      else { k = ''; v = p.l1 || ''; sub = p.l2 || ''; }
      var trim1 = function (h, n) { var t = plain(h).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim(); if (t.length <= n) return h; t = (t.split(/(?<=[.。!?])\s/)[0] || t).replace(/^(요약하자면|전체적으로|종합하면)[,，]?\s*/, ''); if (t.length <= n) return esc(t.replace(/[.。]$/, '')); var c0 = t.slice(0, n - 1), cm = Math.max(c0.lastIndexOf(', '), c0.lastIndexOf(' — '), c0.lastIndexOf(' - ')), sp = c0.lastIndexOf(' '); return esc((cm > n * 0.5 ? c0.slice(0, cm) : sp > n * 0.6 ? c0.slice(0, sp) : c0).replace(/[,，·—\-\s]+$/, '')) + '…'; };
      v = trim1(v, 34); sub = trim1(sub, 34); k = trim1(k, 20);
      var vl0 = plain(v).length, vc0 = vl0 > 22 ? ' xs' : vl0 > 15 ? ' sm' : '', W0 = Math.min(580, gsMax()), pin0 = !!c.pin; if (p.race && vl0 > 9) vc0 = W0 < 520 || vl0 > 13 ? ' xs' : ' sm';
      if (!side) vc0 = vl0 > 30 ? ' xs' : vl0 > 22 ? ' sm' : '';
      if (ph && side) vc0 = vl0 > 19 ? ' xs' : vl0 > 11 ? ' sm' : '';
      if (tri) side = '';
      if (oneLn) return gsL2(c, P, i, p, T, cv, { k: k, v: v, sub: sub, lb: lb, pin: pin0, tri: tri });
      if (!gsSlim() && !/(^|\s)ysk-ovset-/.test((document.body && document.body.className) || '')) return gsT2(c, P, i, p, T, cv, cr, { k: k, v: v, sub: sub, side: side, ph: ph, tri: tri, lb: lb, pin: pin0 });
      return '<div class="gs gs-live gt gbc' + (nkFix ? ' gt-nk' : '') + (tri ? ' gt-t3' : '') + (p.cls || '') + (pin0 ? ' pin' : '') + (side ? '' : ' wide') + (W0 < 520 ? ' nar' : '') + '" data-gk="' + esc(p.t + (p.nk && p.nk.id ? ':' + p.nk.id : '')) + '"' + gsLbAt(lb, c) + ' style="' + cv + 'width:max-content;max-width:' + Math.min(W0 + 24, Math.floor(900 / gsZoom())) + 'px;min-width:' + Math.min(W0, 380) + 'px">'
        + '<span class="gt-tab" data-gpin="1" title="누르면 이 쪽에 고정"><s>' + (GT_EN[lb] || 'INFO') + '</s><i>' + ic + '</i><b>' + esc(lb) + '</b>' + (pin0 ? '<u>📌 고정</u>' : '') + '</span>'
        + (tri ? tri : '<span class="gt-mid' + (ph ? ' hp' : '') + '" data-gpin="1">' + ph + '<span class="gt-bx">' + (k || (sub && gsSlim()) ? '<span class="gt-k">' + k + (sub && gsSlim() ? '<span class="gt-ks">' + (k ? ' · ' : '') + sub + '</span>' : '') + '</span>' : '') + '<span class="gt-v' + vc0 + '">' + v + '</span>' + (sub ? '<span class="gt-s">' + sub + '</span>' : '') + '</span></span>')
        + (side ? '<span class="gt-side">' + side + '</span>' : '')
        + (P.length > 1 ? '<span class="gt-nv"><i data-gnav="-1">‹</i><em>' + (i + 1) + '/' + P.length + '</em><i data-gnav="1">›</i></span>' : '')
        + (P.length > 1 ? '<span class="gt-pg">' + P.map(function (q, j) { return '<i class="' + (j < i ? 'on' : j === i ? 'now' : '') + '">' + (j === i && !pin0 && c.pa ? '<i class="gt-pr" data-pa="' + (+c.pa || 0) + '"></i>' : '') + '</i>'; }).join('') + '</span>' : '') + '</div>';
    }
    gsStoryCss();
    var th = gsClubTh(T.cu || (p.nk && p.nk._col) || '', T.ct || (p.nk && p.nk._opp) || '');
    var cVars = cv + '--pn-c1:' + th.c1 + ';--pn-c2:' + th.c2 + ';--pn-kic:' + th.kic + ';--pn-bar:' + th.bar + ';--pn-opp:' + th.opp + ';';
    var lb2 = '정보', en = 'INFO', k2 = '', v2 = '', sub2 = '', picH = '', picCls = '', kd = 'gen', triL2 = '', pin = !!c.pin;
    if (p.nk) {
      var N = p.nk, tg = plain(N.tag || '중계 노트').trim() || '중계 노트', tgv = TG[tg];
      kd = N.pr && +N.pr.to > 0 ? 'rec' : 'nk';
      lb2 = tgv ? tgv[1] : (tg.split(' ')[0] || '노트').slice(0, 4);
      if (N.id === 'injury' || N._id === 'injury' || (tg === '선수단' && /부상/.test(plain(N.t || '')))) lb2 = '부상';
      en = GT_EN[lb2] || GT_EN[tg] || 'NOTE';
      k2 = plain(N.t || ''); v2 = String(N.l1 || ''); sub2 = plain(N.l2 || '');
      var vq = /<b class="nx-big">([^<]*)<\/b><div class="nx-bar"><div>([\s\S]*?)<\/div><p><i style="width:(\d+)%[\s\S]*?<b class="nx-big">([^<]*)<\/b>/.exec(String(N.g || ''));
      if (vq && plain(vq[2])) { k2 = plain(vq[2]); if (sub2 && (sub2.indexOf(k2) >= 0 || k2.indexOf(sub2) >= 0)) sub2 = ''; }
      if (!plain(v2) && sub2) { v2 = esc(sub2); sub2 = ''; }
      if (k2 && plain(v2).replace(/\s+/g, '').indexOf(k2.replace(/\s+/g, '')) === 0) k2 = '';
      if (!k2 && sub2) { k2 = sub2; sub2 = ''; }
      else if (k2 && sub2 && k2.length <= 8 && k2.length + sub2.length <= 20 && plain(v2).indexOf(sub2) < 0) { k2 = k2 + ' · ' + sub2; sub2 = ''; }
      if (!k2) k2 = tg;
      var picN = gsSynthNkPic(N, tg, k2, v2, sub2);
      picH = gsPicHtml(picN, th, plain(v2));
    } else if (p.bar) {
      var B = p.bar, bk = String(B.k).split(' · <b>'), bw = plain(bk[1] || '');
      kd = 'flow'; lb2 = p.t === 'half' ? '후반' : '흐름'; en = GT_EN[lb2];
      k2 = plain(bk[0]) || (p.t === 'half' ? '후반 흐름' : '최근 흐름');
      v2 = /^우리가 /.test(bw) ? '<em>우리가</em> ' + esc(bw.slice(4)) : /^상대가 /.test(bw) ? '<em class="bad">상대가</em> ' + esc(bw.slice(4)) : '<em>' + esc(bw || '팽팽해요') + '</em>';
      var la = /small/.test(B.a) ? plain(B.a).replace(/^\S+\s*/, '') : plain(B.a), lbb = /small/.test(B.b) ? plain(B.b).replace(/^\S+\s*/, '') : plain(B.b);
      var seg = B.seg || [1, 0, 1], unitB = /small/.test(B.a) ? '슈팅 ' : 'xG ';
      picH = gsPicHtml({ type: 'bar', a: +seg[0] || 0, b: +seg[2] || 0, la: '', lb: '', cap: unitB + la + ' : ' + lbb }, th, plain(v2));
    } else if (p.t === 'rank' && p.chips && p.chips.length) {
      var on = p.chips.filter(function (x) { return x.on; })[0] || p.chips[0], ot = p.chips.filter(function (x) { return x !== on; });
      kd = 'rank'; lb2 = '순위'; en = 'LIVE TABLE';
      var onK = plain(on.k || '');
      k2 = /결과와 상관없이/.test(onK) ? '결과와 상관없이' : '이대로 끝나면';
      v2 = '<em>' + String(on.v || '').replace(/^(\d+위)/, '$1</em>') + (/^\d+위/.test(String(on.v || '')) ? '' : '</em>');
      sub2 = ot.map(function (x) { return plain(x.k) + ' ' + plain(x.v); }).join(' · ');
      var ladRows = (p.rows && p.rows.length) ? p.rows.slice(0, 3).map(function (r) { return { pos: r.pos, name: plain(r.team), pts: r.pts, me: !!r.me }; })
        : p.chips.slice(0, 3).map(function (ch) { return { pos: plain(ch.v).replace(/[^0-9]/g, '') || '·', name: plain(ch.k).replace(/\s*·\s*지금/, ''), pts: plain(ch.v).replace(/\s*[▲▼]\d+/, ''), me: !!ch.on }; });
      var cutR = p.cut || ((p.rows && p.rows.length) ? gsCutOf(ladRows) : null);
      picH = gsPicHtml({ type: 'ladder', rows: ladRows.map(function (r) { return Object.assign({},r,{ name:gsClubLabel(r.name,5) }); }), cut: cutR }, th, plain(v2));
    } else if (p.t === 'stake' && ((p.tri && p.tri.length) || (p.chips && p.chips.length))) {
      var stL = (p.tri && p.tri.length) ? p.tri : p.chips, sOn = stL.filter(function (x) { return x.on; })[0] || stL[0];
      kd = 'stake'; lb2 = '오늘'; en = 'MATCH';
      triL2 = p.tri ? '1' : '';
      var sSub = sOn && sOn.s ? plain(sOn.s) : '';
      k2 = '오늘 걸린 기록' + (sOn && sOn.k ? ' · 지금 ' + plain(sOn.k).replace(/\s*·\s*지금/, '') : '');
      if (sSub && k2.length + sSub.length <= 20) k2 += ' (' + sSub + ')';
      v2 = '<em' + (sOn && sOn.bad ? ' class="bad"' : '') + '>' + esc(plain(sOn ? sOn.v : '')) + '</em>' + (sSub && k2.indexOf(sSub) < 0 ? ' · ' + esc(sSub) : '');
      if (p.form && p.form.length && !(p.tri && p.tri.length)) {
        picH = gsPicHtml({ type: 'chips', list: p.form.slice(-5), cap: '최근 ' + p.form.length + '경기' }, th, plain(v2));
      } else {
        picH = '<div class="gt-stk3">' + stL.slice(0, 3).map(function (x) {
          var xk = plain(x.k || ''), sl = /^이기/.test(xk) ? '승' : /^비기/.test(xk) ? '무' : /^지/.test(xk) ? '패' : xk.slice(0, 2);
          return '<div class="gt-sch' + (x.on ? ' on' : '') + (x.bad ? ' bad' : '') + '"><span>' + esc(sl) + '</span><b>' + esc(gsResultTxt(plain(x.v))) + '</b></div>';
        }).join('') + '</div>';
      }
    } else if (p.t === 'card' && ((p.chips && p.chips.length) || (p.rows && p.rows.length))) {
      var cList = (p.rows && p.rows.length) ? p.rows.map(function (r) { return { n: plain(r.n), mn: r.mn }; }) : p.chips.map(function (x) { return { n: plain(x.v), mn: null }; });
      kd = 'card'; lb2 = '경고'; en = 'CARDS';
      k2 = (p.talk3 || '한 장 더면 퇴장') + (cList.length === 1 && cList[0].mn != null ? ' · ' + cList[0].mn + '′ 경고' : '');
      v2 = cList.length === 1 ? '<em>' + esc(cList[0].n) + '</em>' : '<em>' + cList.length + '명</em> · ' + cList.map(function (x) { return esc(x.n); }).join(' · ');
      picH = '<div class="gt-ycp"><span class="gt-yc2"><i class="c1"></i><i class="c2"></i></span><div class="gt-yct"><b>' + cList.length + '명</b><span>퇴장 주의</span></div></div>';
    } else if (p.t === 'other' || p.chips) {
      kd = 'other'; lb2 = '다른 구장'; en = 'SCORES';
      k2 = plain(p.ck || '다른 경기장');
      var shO = function (s) { return gsClubLabel(plain(s), 3); };
      var mapCh = function (ch) {
        var pts = plain(ch.k).split(/\s*:\s*/), hN = shO(pts[0] || ''), aN = shO(pts[1] || '');
        return { pair: hN + (aN ? '·' + aN : ''), full: plain(ch.k).replace(/\s*:\s*/, ' <em>' + esc(plain(ch.v)) + '</em> '), sc: plain(ch.v), tm: '' };
      };
      var oRows = (p.rows && p.rows.length) ? p.rows.slice(0, 3).map(function (r) {
        var longPair = gsStrPx(plain(r.h) + plain(r.a), 14) > 193;
        return { pair: shO(r.h) + '·' + shO(r.a), title: plain(r.h) + ' · ' + plain(r.a), full: esc(longPair ? gsClubLabel(plain(r.h), 6) : plain(r.h)) + ' <em>' + esc(String(r.hs)) + '–' + esc(String(r.as)) + '</em> ' + esc(longPair ? gsClubLabel(plain(r.a), 6) : plain(r.a)), sc: r.hs + '–' + r.as, tm: plain(r.tm || '') };
      }) : (p.chips || []).slice(0, 3).map(mapCh);
      if (oRows.length < 3 && p.chips && p.chips.length > oRows.length) oRows = oRows.concat(p.chips.slice(oRows.length, 3).map(mapCh));
      v2 = oRows[0] ? oRows[0].full : '<em>LIVE</em>';
      var ch2 = oRows.slice(1, 3);
      if (!ch2.length) ch2 = [{ pair: oRows[0] && oRows[0].tm === 'FT' ? '타구장 종료' : '타구장 단독', sc: (oRows[0] && oRows[0].tm) || 'LIVE' }];
      picH = '<div class="gt-ots">' + ch2.map(function (g0) { return '<div class="gt-och"><u title="' + esc(g0.title || g0.pair) + '">' + esc(g0.pair) + '</u><b>' + esc(g0.sc) + '</b></div>'; }).join('') + '</div>';
    } else if (p.race) {
      var R = p.race, Wd = 118, Hd = 48, xm = Math.max(90, R.min || 0), ym = 0;
      (R.pts || []).forEach(function (q) { ym = Math.max(ym, +q[1] || 0, +q[2] || 0); }); ym = Math.max(1, ym) * 1.15;
      var X = function (t) { return (Math.max(0, Math.min(xm, t)) / xm * (Wd - 14) + 7).toFixed(1); };
      var Yv = function (val) { return (Hd - 6 - (+val || 0) / ym * (Hd - 15)).toFixed(1); };
      var ln = function (ki) { var o = [], pv = null; (R.pts || []).forEach(function (q) { if (pv != null) o.push(X(q[0]) + ',' + Yv(pv)); o.push(X(q[0]) + ',' + Yv(q[ki])); pv = q[ki]; }); return o.join(' '); };
      var at = function (ki, mn) { var val = 0; (R.pts || []).forEach(function (q) { if (q[0] <= mn) val = q[ki]; }); return val; };
      var gDots = function (L, ki, cl) { return (L || []).filter(function (mn) { return R.pts && R.pts.length && mn >= R.pts[0][0]; }).map(function (mn) { return '<circle class="' + cl + '" cx="' + X(mn) + '" cy="' + Yv(at(ki, mn)) + '" r="2.6"/>'; }).join(''); };
      kd = 'race'; lb2 = 'xG 흐름'; en = 'XG RACE';
      sub2 = plain(p.s || '');
      k2 = sub2 ? '득점 기회 · ' + sub2 : '지금까지 쌓인 득점 기회';
      v2 = String(p.v || '기회는 비슷해요');
      picCls = ' gt-pic-xr';
      picH = '<span class="gt-xr"><svg width="118" height="48" viewBox="0 0 118 48" aria-hidden="true"><line class="m" x1="' + X(45) + '" y1="5" x2="' + X(45) + '" y2="43"/><polyline class="t" points="' + ln(2) + '"/><polyline class="u" points="' + ln(1) + '"/>' + gDots(R.gt, 2, 't') + gDots(R.gu, 1, 'u') + '</svg></span>';
    } else if (p.mid) {
      var M = p.mid, ma = +M.a || 0, mb = +M.b || 0, cells = M.cells || [], c2 = cells[0] || null;
      kd = 'stat'; lb2 = '숫자'; en = 'STATS';
      k2 = plain(M.k || '경기 숫자') + (cells[2] && cells[2].a !== '–' ? ' · ' + plain(cells[2].k) + ' ' + f2(cells[2], cells[2].a) + (cells[2].u || '') : '');
      v2 = ma >= mb ? '<em>' + f2(M, M.a) + (M.u || '') + '</em> : ' + f2(M, M.b) + (M.u || '') : f2(M, M.a) + (M.u || '') + ' : <em class="bad">' + f2(M, M.b) + (M.u || '') + '</em>';
      var ba = ma + mb > 0 ? ma : (c2 && (+c2.a || 0) + (+c2.b || 0) > 0 ? +c2.a || 0 : 1);
      var bb = ma + mb > 0 ? mb : (c2 && (+c2.a || 0) + (+c2.b || 0) > 0 ? +c2.b || 0 : 1);
      var capS = c2 ? plain(c2.k) + ' ' + f2(c2, c2.a) + (c2.u || '') + ' : ' + f2(c2, c2.b) + (c2.u || '') : plain(M.k || '합계') + ' ' + f2(M, M.a) + ' : ' + f2(M, M.b);
      picH = gsPicHtml({ type: 'bar', a: ba, b: bb, la: '', lb: '', cap: capS }, th, plain(v2));
    } else {
      kd = 'gen'; lb2 = '정보'; en = 'INFO';
      k2 = plain(p.l2 || '경기 정보'); v2 = String(p.l1 || '<em>LIVE</em>'); sub2 = plain(p.l2 || '');
      picH = gsPicHtml({ type: 'kv', k: '경기 상황', v: c.mn ? c.mn + '′' : 'LIVE', sub: plain(T.us || '') }, th, plain(v2));
    }
    var kFit = gsTrimSafe(k2 || lb2, 246, 13, true);
    var vFit = gsFitV(v2, 248);
    if (oneLn) return gsL2(c, P, i, p, T, cv, { k: esc(k2 || lb2), v: v2, sub: esc(sub2), lb: lb2, pin: pin, tri: triL2 });
    // Use the duplicate count's space for one booking per row, retaining the minute.
    if (kd === 'card' && cList.length > 1) {
      vFit = { v:'<em>' + cList.length + '명</em> 경고', vc:'' };
      picH = '<div class="gt-booked">' + cList.slice(0,3).map(function (x) {
        return '<span>' + esc(x.n) + (x.mn == null ? '' : '<b>' + esc(String(x.mn)) + '′</b>') + '</span>';
      }).join('') + '</div>';
    } else if (vFit.v.indexOf('…') >= 0 || gsStrPx(plain(v2),13) > 223) {
      vFit = { vc:' wrap', v: gsStrPx(plain(v2),13) > 430 ? esc(gsTrimSafe(plain(v2), 430, 13, true)) : v2 };   /* Fable c63 FIX-1: two rows at most, then … (bd-short-v1) */
    }
    var szData = { kd: kd, en: en, lb: lb2, k: kFit, v: vFit.v, vc: vFit.vc, picH: picH, picCls: picCls, pin: pin, cVars: cVars };
    if (!gsSlim() && !/(^|\s)ysk-ovset-/.test((document.body && document.body.className) || '')) return gsT2(c, P, i, p, T, cVars, cr, szData);
    var enCls = en.length >= 8 ? ' class="sm"' : '', lbCls = gsStrPx(lb2, 13.5) > 54 ? ' class="sm"' : '';
    var dotsH = P.length > 1 ? '<span class="gt-dots">' + P.map(function (q, j) { return '<i data-gp="' + j + '"' + (j === i ? ' class="on"' : '') + '></i>'; }).join('') + '</span>' : '';
    return '<div class="gs gs-live gt gbc gt-sz gt-nk' + (p.cls || '') + (pin ? ' pin' : '') + '" data-gk="' + esc(p.t + (p.nk && p.nk.id ? ':' + p.nk.id : '')) + '"' + gsLbAt(lb, c) + ' style="' + cVars + '">'
      + '<span class="gt-tab" data-gpin="1" title="누르면 이 쪽에 고정"><s' + enCls + '>' + esc(en) + '</s><b' + lbCls + '>' + esc(lb2) + '</b>' + (pin ? '<u>📌 고정</u>' : '') + '</span>'
      + '<span class="gt-mid" data-gpin="1"><span class="gt-bx"><span class="gt-k">' + esc(kFit) + '</span><span class="gt-v' + vFit.vc + '">' + vFit.v + '</span></span></span>'
      + '<span class="gt-side"><span class="gt-pic' + picCls + '">' + picH + '</span></span>'
      + dotsH
      + (P.length > 1 ? '<span class="gt-nv"><i data-gnav="-1">‹</i><em>' + (i + 1) + '/' + P.length + '</em><i data-gnav="1">›</i></span>' : '')
      + (P.length > 1 ? '<span class="gt-pg">' + P.map(function (q, j) { return '<i class="' + (j < i ? 'on' : j === i ? 'now' : '') + '">' + (j === i && !pin && c.pa ? '<i class="gt-pr" data-pa="' + (+c.pa || 0) + '"></i>' : '') + '</i>'; }).join('') + '</span>' : '') + '</div>';
  }
  /* shop9-ov2-v1 (coin shop round 2): the info card says what kind of page it is (data-glb = its Korean label: 교체 · 경고 …) and whether it is the
     kick-off minute (data-gko), so a worn overlay part can give that one moment its look. Nothing reads them without a part. */
  function gsLbAt(lb, c) { var m = c && c.mn != null ? +c.mn : NaN; return ' data-glb="' + esc(String(lb || '')) + '"' + (m >= 0 && m <= 2 ? ' data-gko="1"' : ''); }
  /* pp-merge-v1 B: the same page as one 34-px line (English caps · title · amber number · short line · minute · dots), for the 선수 기록 판's head */
  function gsL2(c, P, i, p, T, cv, o) {
    var plain = function (s) { return String(s || '').replace(/<[^>]+>/g, ''); };
    var N = p.nk, en = GT_EN[o.lb] || 'INFO', t0 = N ? plain(N.tag) : plain(o.lb), k0 = plain(o.k), ti = k0 || t0, v = String(o.v || ''), sub = plain(o.sub);
    if (p.t === 'rank') { en = 'LIVE TABLE'; ti = '이대로 끝나면'; }
    else if (p.mid) { en = 'MATCH STATS'; v = v.replace(/<small>:<\/small>/g, ' : '); }
    else if (p.t === 'other') en = 'AROUND';
    else if (p.t === 'card') en = 'DISCIPLINE';
    if (o.tri && p.tri) { v = p.tri.map(function (x) { return esc(plain(x.k).replace(/^이기면/,'승').replace(/^비기면/,'무').replace(/^지면/,'패')) + ' <em>' + esc(gsResultTxt(plain(x.v))) + '</em>'; }).join(' · '); ti = t0; }
    v = v.replace(/<(?!\/?em\b)[^>]*>/g, '');
    if (sub && (ti.indexOf(sub) >= 0 || plain(v).indexOf(sub) >= 0)) sub = '';
    if (p.t === 'race' && p.s) ti = plain(p.s);
    ti = ti.replace('다른 경기장 · 순위 경쟁 팀','순위 경쟁 팀').replace('한 장 더면 퇴장 · ','퇴장 주의 · ');
    if (p.t === 'card' && p.rows && p.rows.length > 1) {
      ti = '한 장 더면 퇴장 · ' + p.rows.length + '명';
      var all = p.rows.map(function (r) { return plain(r.n); });
      if (gsStrPx(all.join(' · '),13) > 303) {
        var shorter = all.map(function (n) { return n.replace(/^([A-Za-z])[^-]+-/, '$1.-'); });
        if (new Set(shorter).size === all.length) all = shorter;
      }
      v = esc(all.join(' · '));
    }
    /* Fable c63 FIX-1: the one-line card keeps a width trim (34 px tall, two rows at most) */
    var trimT = function (t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, n - 1).replace(/[\s·]+$/, '') + '…'; };
    ti = trimT(ti, 16); if (plain(v).length > 40) v = esc(trimT(plain(v), 40)); if (sub && plain(v).length + sub.length > 52) sub = trimT(sub, Math.max(8, 52 - plain(v).length));
    var tight = gsStrPx(ti + plain(v) + sub, 14) > 144;
    var dots = P.length > 1 ? '<span class="g2-dt">' + P.map(function (q, j) { return '<i data-gp="' + j + '"' + (j === i ? ' class="on"' : '') + '></i>'; }).join('') + '</span>' : '';
    return '<div class="gs gs-live gt g2l' + (p.cls || '') + (o.pin ? ' pin' : '') + '" data-gk="' + esc(p.t + (N && N.id ? ':' + N.id : '')) + '"' + gsLbAt(o.lb, c) + ' style="' + cv + '">'
      + '<span class="g2l-in' + (tight ? ' tight' : '') + '" data-gpin="1" title="누르면 이 카드에 고정"><s>' + en + '</s><b>' + esc(ti) + '</b><em class="g2l-v">' + v + '</em>' + (sub ? '<span class="g2l-s">' + esc(sub) + '</span>' : '') + '</span>'
      + '<span class="g2-r">' + (o.pin ? '<u>고정</u>' : '') + (c.mn ? '<em>' + c.mn + '′</em>' : '') + dots + '</span>'
      + (P.length > 1 && !o.pin && c.pa ? '<span class="g2-pr"><i class="gt-pr" data-pa="' + (+c.pa || 0) + '"></i></span>' : '') + '</div>';
  }
  /* ic2-v1 + storysize-v1: when storysize is on, gsT2 shares the exact 480×64 frame (88px left tag · 274px two-line mid · 118px right picture) */
  function gsT2(c, P, i, p, T, cv, cr, o) {
    if (o && o.picH != null && gsStorySizeOn()) {
      var N2 = p.nk, enCls2 = o.en.length >= 8 ? ' class="sm"' : '', lbCls2 = gsStrPx(o.lb, 13.5) > 54 ? ' class="sm"' : '';
      var dots2 = P.length > 1 ? '<span class="gt-dots g2-dt">' + P.map(function (q, j) { return '<i data-gp="' + j + '"' + (j === i ? ' class="on"' : '') + '></i>'; }).join('') + '</span>' : '';
      return '<div class="gs gs-live gt gbc gt2 gt-sz g2-' + (o.kd || 'gen') + (p.cls || '') + (o.pin ? ' pin' : '') + '" data-gk="' + esc(p.t + (N2 && N2.id ? ':' + N2.id : '')) + '" style="' + (o.cVars || cv) + '">'
        + '<span class="gt-tab" data-gpin="1" title="누르면 이 카드에 고정"><s' + enCls2 + '>' + esc(o.en) + '</s><b' + lbCls2 + '>' + esc(o.lb) + '</b>' + (o.pin ? '<u>📌 고정</u>' : '') + '</span>'
        + '<span class="gt-mid g2-bd" data-gpin="1"><span class="gt-bx g2-tx"><span class="gt-k g2-hd"><b>' + esc(o.k) + '</b></span><b class="gt-v' + o.vc + '">' + o.v + '</b></span></span>'
        + '<span class="gt-side g2-sd"><span class="gt-pic' + (o.picCls || '') + '">' + o.picH + '</span></span>'
        + dots2
        + (P.length > 1 ? '<span class="gt-nv g2-nv"><i data-gnav="-1">‹</i><em>' + (i + 1) + '/' + P.length + '</em><i data-gnav="1">›</i></span>' : '')
        + (P.length > 1 ? '<span class="gt-pg g2-pr">' + P.map(function (q, j) { return '<i class="' + (j < i ? 'on' : j === i ? 'now' : '') + '">' + (j === i && !o.pin && c.pa ? '<i class="gt-pr" data-pa="' + (+c.pa || 0) + '"></i>' : '') + '</i>'; }).join('') + '</span>' : '') + '</div>';
    }
    var plain = function (s) { return String(s || '').replace(/<[^>]+>/g, ''); }, N = p.nk, en = GT_EN[o.lb] || 'INFO', ti = '', bd = '', kd = '';
    var fx = function (x, v) { return (x.d ? num(v, x.d) : String(v)) + (x.u || ''); }, trimT = function (t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length <= n ? t : t.slice(0, n - 1).replace(/[\s·]+$/, '') + '…'; };
    if (p.t === 'rank' && p.rows && p.rows.length && p.chips && p.chips.length > 1) { var on = p.chips.filter(function (x) { return x.on; })[0] || p.chips[0], ov = String(on.v), ps = /^(\d+)위/.exec(plain(ov)), mv = /class="(up|dn)">[▲▼](\d+)/.exec(ov);
      kd = 'rank'; ti = '이대로 끝나면 · 리그 순위'; en = 'LIVE TABLE';
      bd = '<span class="g2-big"><b>' + esc(ps ? ps[1] : plain(ov)) + '<small>위</small></b><span class="' + (mv ? mv[1] : 'dm') + '">' + (mv ? (mv[1] === 'up' ? '▲' : '▼') + mv[2] + ' · ' : '') + esc(plain(on.k).replace(/\s*·\s*지금/, '')) + '</span></span>'
        + '<span class="g2-tb">' + p.rows.slice(0, 3).map(function (r) { return '<span class="' + (r.me ? 'me' : '') + '"><em>' + r.pos + '</em>' + (cr(r.logo) || '<i class="g2-cd"></i>') + '<u>' + esc(r.team) + '</u><b>' + r.pts + '</b></span>'; }).join('') + '</span>'; }
    else if (p.mid) { var M = p.mid, rows = [M].concat(M.cells || []).slice(0, 3); kd = 'stat'; ti = '경기 숫자'; en = 'MATCH STATS';
      bd = '<span class="g2-st">' + rows.map(function (x) { var a = Math.max(0, +x.a || 0), b = Math.max(0, +x.b || 0), t = a + b, wa = t > 0 ? a / t * 100 : 50; return '<span><b class="a">' + fx(x, x.a) + '</b><i class="L"><i style="width:' + wa.toFixed(0) + '%"></i></i><em>' + plain(x.k) + '</em><i class="R"><i style="width:' + (100 - wa).toFixed(0) + '%"></i></i><b>' + fx(x, x.b) + '</b></span>'; }).join('') + '</span>'; }
    else if (p.t === 'flow' && p.mo && p.mo.filter(function (v) { return v != null; }).length >= 3) { var mo = p.mo, mx = 0.05, n = mo.length, end = n * 5, wd = p.cls === ' bad' ? '상대' : p.cls === ' even' ? '팽팽' : '우리'; mo.forEach(function (v) { if (v != null) mx = Math.max(mx, Math.abs(v)); }); kd = 'flow'; ti = p.talk3 || '경기 흐름 · 5분 단위'; en = 'MOMENTUM';
      var off = Math.max(0, Math.ceil((c.mn || end) / 5) * 5 - end), gl = function (L, cl) { return (L || []).filter(function (t) { return t > off; }).map(function (t) { return '<s class="' + cl + '" style="left:' + Math.min(99, (t - off) / Math.max(5, end) * 100).toFixed(1) + '%"><i>' + t + '′</i></s>'; }).join(''); };
      bd = '<span class="g2-fl"><span class="g2-fb">' + mo.map(function (v) { var h = v == null ? 0 : Math.max(2, Math.round(Math.abs(v) / mx * 28)); return '<i>' + (v == null ? '' : '<b class="' + (v >= 0 ? 'u' : 't') + '" style="height:' + h + 'px"></b>') + '</i>'; }).join('') + gl(p.gm && p.gm.u, 'u') + gl(p.gm && p.gm.t, 't') + '</span><span class="g2-fw">최근 ' + (p.sp || 10) + '분<b class="' + (wd === '상대' ? 'bad' : wd === '팽팽' ? 'dm' : '') + '">' + wd + '</b></span></span>'; }
    else if (p.t === 'other' && p.rows && p.rows.length) { kd = 'other'; ti = '다른 경기' + (p.me != null && p.rows[0].near <= 3 ? ' · 순위 경쟁 팀' : ''); en = 'AROUND';
      bd = '<span class="g2-ot">' + p.rows.slice(0, 2).map(function (r) { var tag = p.me == null ? '' : r.near <= 1 ? '바로 옆' : r.near <= 3 ? '경쟁' : ''; return '<span><em>' + esc(r.tm) + '</em><u class="h">' + (r.ph != null ? '<small>' + r.ph + '</small>' : '') + esc(r.h) + '</u><b>' + r.hs + '–' + r.as + '</b><u>' + esc(r.a) + (r.pa != null ? '<small>' + r.pa + '</small>' : '') + '</u><i>' + tag + '</i></span>'; }).join('') + '</span>'; }
    else if (p.t === 'card' && p.rows && p.rows.length) { var Y = p.rows; kd = 'card'; en = 'DISCIPLINE'; ti = p.talk3 || '경고 관리'; // talk3-board
      if (Y.length === 1) { var y = Y[0]; bd = '<span class="g2-fc">' + (y.id != null ? '<img src="/img/face/' + y.id + '" alt="" onerror="this.remove()">' : '') + '<i></i></span><span class="g2-cx"><b>' + (y.pos ? '<small>' + esc(y.pos) + '</small>' : '') + esc(y.n) + '</b><span>' + (y.mn != null ? y.mn + '′ 경고' : '경고 1장') + (c.mn && c.mn < 90 ? ' · 남은 시간 약 ' + (90 - c.mn) + '분' : '') + '</span><em>한 장 더 받으면 퇴장</em></span>'; }
      else bd = '<span class="g2-cdn"><em>한 장 더 받으면 퇴장</em><span>' + Y.map(function (y) { return '<span><i></i><b>' + esc(y.n) + '</b>' + (y.mn != null ? '<small>' + y.mn + '′</small>' : '') + '</span>'; }).join('') + '</span></span>'; }
    else if (N && N.pr && N.pr.to > 0) { var pr = N.pr, b0 = +pr.from || 0, w = Math.max(4, Math.min(100, ((+pr.v || 0) - b0) / Math.max(1, pr.to - b0) * 100)); kd = 'rec'; en = 'RECORD WATCH'; ti = plain(N.tag) + (N.t ? ' · ' + plain(N.t) : '');
      bd = (o.ph ? '<span class="g2-ph">' + o.ph + '</span>' : '') + '<span class="g2-rc"><span class="g2-rt"><b>' + (+pr.v || 0) + '</b><span>' + o.v + '</span></span><span class="g2-trk"><i style="width:' + w.toFixed(0) + '%"></i></span><span class="g2-rl"><span>' + b0 + '</span><span>' + esc(pr.lab || String(pr.to)) + '</span></span></span>'; }
    if (!kd) { var t0 = N ? plain(N.tag) : plain(o.lb), k0 = plain(o.k); ti = !k0 ? t0 : k0.indexOf(t0) === 0 ? k0 : t0 + ' · ' + k0;
      var vl = plain(o.v).length, sd = !!o.side, vz = sd ? (vl > 14 ? 'xs' : vl > 10 ? 'sm' : '') : (vl > 22 ? 'xs' : vl > 15 ? 'sm' : ''); bd = o.tri ? o.tri : (o.ph ? '<span class="g2-ph">' + o.ph + '</span>' : '') + '<span class="g2-tx"><b class="' + vz + '">' + o.v + '</b>' + (o.sub ? '<span>' + o.sub + '</span>' : '') + '</span>' + (o.side ? '<span class="g2-sd">' + o.side + '</span>' : ''); }
    var dots = P.length > 1 ? '<span class="g2-dt">' + P.map(function (q, j) { return '<i data-gp="' + j + '"' + (j === i ? ' class="on"' : '') + '></i>'; }).join('') + '</span>' : '';
    return '<div class="gs gs-live gt gbc gt2 g2-' + (kd || 'gen') + (p.cls || '') + (o.pin ? ' pin' : '') + (o.tri && !kd ? ' gt-t3' : '') + '" data-gk="' + esc(p.t + (N && N.id ? ':' + N.id : '')) + '"' + gsLbAt(o.lb, c) + ' style="' + cv + '">'
      + '<span class="gt-tab g2-hd" data-gpin="1" title="누르면 이 카드에 고정"><s>' + en + '</s><b>' + esc(trimT(ti, 26)) + '</b><span class="g2-r">' + (o.pin ? '<u>고정</u>' : '') + (c.mn ? '<em>' + c.mn + '′</em>' : '') + dots + '</span></span>'
      + '<span class="g2-bd" data-gpin="1">' + bd + '</span>'
      + (P.length > 1 ? '<span class="gt-nv g2-nv"><i data-gnav="-1">‹</i><i data-gnav="1">›</i></span>' : '')
      + (P.length > 1 && !o.pin && c.pa ? '<span class="g2-pr"><i class="gt-pr" data-pa="' + (+c.pa || 0) + '"></i></span>' : '') + '</div>';
  }

  function gs4View(sh,d,now) {
    if (!gs4Enabled() || sh.ovc || sh.preko) return null;   // preko card keeps its own html
    var Y = window.YG, M = Y && Y.mods && Y.mods.pnote, R = M && M.opta4;
    if (!R) {
      if (Y) requestNote();
      return null;
    }
    gsPnCss();
    var C = state.gslC || {}, live = sh.kind === 'live', p = live && sh.pages[sh.i], tm = sh.tm || {};
    if (live && !p) return null;
    if (p) ovNoteBeat(p);
    var mn = sh.mn != null ? sh.mn : live ? mcMinute(d.liveMatch.match) : sh.min;
    var start = live ? sh.pa || C.pAt || 0 : sh.at || 0, ms = sh.kind === 'ft' ? GF_MS : GS_MS;
    var m = d && d.liveMatch && d.liveMatch.match, nk = p && p.nk;
    var them = p ? nk ? nk.them || nk._cat === 'opp' : (p.t === 'flow' || p.t === 'half') && p.cls === ' bad'
      : sh.var ? sh.ours : sh.ours === false;
    var home = m && (mnMineHome(d,m) !== !!them), side = them ? 'ct' : 'cu';
    var col = (m && (home ? m.hcol : m.acol)) || tm[side] || (C.tm || {})[side] || (them ? '#4a5568' : d && d.color);
    if (p && p.t === 'other' && p.rows && p.rows[0]) {
      var game = p.rows[0], away = game.hs < game.as, crest = away ? game.al : game.hl;
      col = (away ? game.acol : game.hcol) || (crest != null && sbxCol(logoSrc(crest))) || '#334563';
    }
    if (live) {
      ms = p.t === 'rank' ? (mn >= 75 && C.clip4 ? 6e5 : GSL_ROT + 4000) : GSL_ROT;
      if (C.pend) { start = C.tAt; ms = 3000; }
      if (C.hold > now) ms = Math.max(ms, C.hold - start);
      if (!sh.pa || sh.pin) ms = 0;
    } else {
      if (sh.smp && !sh.at) ms = 0;
    }
    var key = (live ? 'L4|' + p.t + ':' + (p.nk && p.nk.id || '') : sh.smp && !sh.at ? 'mv4' : 'g4|' + (sh.kind || 'goal'))
      + '|' + (live ? C.id || '' : start);
    // Ask only for the selected graphic. A late script patches the existing card on its next frame.
    if (M.picture && !sh.smp && nk && nk.pic) M.picture(nk);
    var mineHome = m && mnMineHome(d,m), club = (m && (mineHome ? m.hcol : m.acol)) || tm.cu || d && d.color;
    var opp = (m && (mineHome ? m.acol : m.hcol)) || tm.ct;
    var stamp = [key,start,ms,!!sh.pin,!!Y.pn6Art,club,opp,live && sh.pages.length,sh.i,col,mn,sh.who,sh.ast,sh.n,sh.today,sh.sub,sh.p1,sh.mean,sh.og].join('|'), cache = state.gs4Memo;
    if (cache && cache.p === p && cache.stamp === stamp) {
      if (!sh.smp && !nk && M.picture && !Y.pn6Art && cache.model && cache.model.needsArt) M.picture(cache.model);
      return cache;
    }
    var opts = {sample:!!sh.smp,key:key,col:col,club:club,opp:opp,match:m,mineHome:mineHome,them:m && (mineHome?m.away:m.home),min:mn,n:live ? sh.pages.length : 0,i:sh.i,pin:sh.pin,canPin:live && !gsQuiet(),start:start,ms:ms};
    if (p && p.t === 'rank' && p.rows) opts.cut = gsCutOf(p.rows);
    if (!live) {
      if (sh.p1 != null && Number.isFinite(sh.p1)) opts.win = gsPct(sh.p1);
      if (sh.who && !sh.smp) opts.name = lastName(sh.who);
    }
    var model = p ? R.live(p,sh,d,opts) : R.moment(sh,opts);
    return state.gs4Memo = {p:p,stamp:stamp,key:key,model:model,renderer:R};
  }

  return { gs4View, gsSkinHtml, gsL2 };
  };
})();
